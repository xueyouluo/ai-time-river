import {importPortableResume,exportPortableResume,publicResumeBase,portableLimit} from './resume-portable.mjs';
import {applyResumeOperation,editableResume} from './resume-edit.mjs';

const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
let connection,publicViews;
function database(){
  if(!connection)connection=new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(new Error('当前浏览器不支持本地保存，请换一个浏览器打开'));return;}
    const request=indexedDB.open('time-river-personal',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('resumes',{keyPath:'id'});
    request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();connection=null;};resolve(db);};
    request.onerror=()=>{connection=null;reject(new Error('浏览器无法保存个人数据，请检查是否禁用了网站存储'));};
    request.onblocked=()=>{connection=null;reject(new Error('请关闭其他旧版时间之河页面后重试'));};
  });
  return connection;
}
async function transaction(mode,action){
  const db=await database();return new Promise((resolve,reject)=>{
    const tx=db.transaction('resumes',mode);let result,error;
    tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||new Error('未能保存，可能是浏览器存储空间不足；原数据仍保留'));
    tx.onerror=()=>{};
    try{action(tx.objectStore('resumes'),value=>{result=value;},reason=>{error=reason;tx.abort();});}
    catch(reason){error=reason;tx.abort();}
  });
}
export async function loadPublicResumeViews(){
  if(!publicViews)publicViews=fetch(new URL('./resume-public-data.json',import.meta.url)).then(async response=>{
    if(!response.ok)throw new Error('无法读取公共人物资料，请刷新后重试');return response.json();
  }).catch(error=>{publicViews=null;throw error;});
  return publicViews;
}
export async function listLocalResumes(){
  return transaction('readonly',(store,done)=>{const r=store.getAll();r.onsuccess=()=>done(r.result.map(row=>({id:row.id,name:row.pack.facts.people[0].name,
    count:editableResume(row.pack).length,stage:row.pack.workflow.stage,updatedAt:row.updatedAt})).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)));});
}
export async function readLocalResume(id){
  if(!validId(id))throw new Error('个人数据地址不正确');
  const row=await transaction('readonly',(store,done)=>{const r=store.get(id);r.onsuccess=()=>done(r.result);});
  if(!row)throw new Error('当前浏览器没有这份个人数据。请先导入人生数据或备份文件。');return row;
}
export async function importLocalResume(file,{estimateEarlyLife=false}={}){
  if(!file||!file.size||file.size>portableLimit)throw new Error('请选择不超过 3 MB 的 JSON 数据文件');
  let input;try{input=JSON.parse(await file.text());}catch{throw new Error('文件不是有效的 JSON。请让 Agent 输出纯 JSON 文件，不要附带 Markdown 代码框。');}
  const views=await loadPublicResumeViews(),id=crypto.randomUUID();
  const pack=importPortableResume(input,publicResumeBase(views),{namespace:'resume-local-'+id,estimateEarlyLife});
  const row={id,revision:0,pack,history:[],updatedAt:new Date().toISOString()};
  await transaction('readwrite',(store,done)=>{store.add(row);done(row);});return row;
}
function state(row,base){return {revision:row.revision,pack:row.pack,records:editableResume(row.pack),
  organizations:[...base.groups,...row.pack.facts.groups].filter(org=>org.kind!=='publication'),
  history:row.history.map(item=>({revision:item.revision,label:item.label,savedAt:item.savedAt})).reverse(),
  context:{local:true,requireConfirmation:true,stage:row.pack.workflow.stage,viewBase:'./my-life.html?local='+row.id}};}
export async function localResumeRequest(id,{method='GET',body}={}){
  const views=await loadPublicResumeViews(),base=publicResumeBase(views);
  if(method==='GET')return state(await readLocalResume(id),base);
  if(method!=='PATCH')throw new Error('不支持的编辑操作');
  const {baseRevision,operation}=JSON.parse(body);
  const saved=await transaction('readwrite',(store,done,fail)=>{
    const request=store.get(id);request.onsuccess=()=>{
      try{
        const before=request.result;if(!before)throw new Error('找不到这份数据，请重新导入');
        if(before.revision!==baseRevision)throw new Error('另一处已保存了新版本。请重新加载后再编辑，当前输入尚未覆盖已保存内容。');
        let result;
        if(operation.kind==='confirm-resume'){
          if(!editableResume(before.pack).some(r=>r.date))throw new Error('请先补充至少一条有时间的事件');
          result={pack:{...before.pack,reviewStatus:'user_confirmed',workflow:{stage:'confirmed',confirmedAt:new Date().toISOString()}},label:'确认并加入我的时间之河'};
        }else if(operation.kind==='restore'){
          const previous=before.history.find(row=>row.revision===operation.revision);
          if(!previous)throw new Error('找不到所选历史版本');result={pack:structuredClone(previous.pack),label:'恢复至版本 '+operation.revision};
        }else result=applyResumeOperation(before.pack,operation,base);
        const now=new Date().toISOString(),revision=before.revision+1;
        result.pack.editor={revision,updatedAt:now,label:result.label};
        const next={...before,pack:result.pack,revision,updatedAt:now,history:[...before.history,
          {revision:before.revision,label:before.pack.editor?.label||'最初导入的数据',savedAt:before.updatedAt,pack:before.pack}].slice(-20)};
        store.put(next);done({...next,message:result.label+'，已保存'});
      }catch(error){fail(error);}
    };
  });
  return {...state(saved,base),message:saved.message};
}
export function downloadResumeJSON(pack){
  const url=URL.createObjectURL(new Blob([JSON.stringify(exportPortableResume(pack),null,2)+'\n'],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=(pack.facts.people[0].name.replace(/[\\/:*?"<>|]/g,'')||'我的人生')+'-时间之河.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function deleteLocalResume(id){
  if(!validId(id))throw new Error('个人数据地址不正确');
  await transaction('readwrite',(store,done)=>{store.delete(id);done();});
}
