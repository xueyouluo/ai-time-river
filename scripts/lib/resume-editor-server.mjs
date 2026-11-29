import {readFile,writeFile,mkdir,open,unlink,rename,readdir} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {curateCatalog} from '../../data/person-selection.mjs';
import {mergeResumeCatalog,resumePublicSnapshot} from './resume-catalog.mjs';
import {projectCatalogViews} from './view-data.mjs';
import {applyResumeOperation,editableResume} from './resume-edit.mjs';
import {resumeDataRuntime} from './resume-runtime.mjs';

const project=fileURLToPath(new URL('../../',import.meta.url));
const revision=pack=>pack.editor?.revision||0;
const send=(res,status,value)=>res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(value));

export async function createResumeEditor(root,{port,context=null,onCommit=null}={}){
  assert(resolve(root).startsWith(resolve(project,'.preview')+sep),'Editing is only available in a private .preview directory');
  let base;
  try{base=resumePublicSnapshot(JSON.parse(await readFile(resolve(root,'private-catalog.json'),'utf8')));}
  catch(error){if(error.code!=='ENOENT')throw error;base=curateCatalog(await import('../../data/catalog.mjs'));}
  const folder=resolve(root,'resume-edits'),history=resolve(folder,'history'),current=resolve(folder,'current.json');
  await mkdir(history,{recursive:true,mode:0o700});
  const seed=resolve(root,'resume-preview.json');
  const load=async()=>{try{return JSON.parse(await readFile(current,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;return JSON.parse(await readFile(seed,'utf8'));}};
  mergeResumeCatalog(base,await load());
  async function versions(){
    const files=(await readdir(history)).filter(name=>/^\d+\.json$/.test(name));
    const entries=await Promise.all(files.map(async name=>{const p=JSON.parse(await readFile(resolve(history,name),'utf8'));return {revision:revision(p),label:p.editor?.label||'最初的解析结果',savedAt:p.editor?.updatedAt||null};}));
    return entries.sort((a,b)=>b.revision-a.revision);
  }
  async function state(){
    const pack=await load();return {revision:revision(pack),pack,records:editableResume(pack),...(context?{context:await context(pack)}:{}),
      organizations:[...base.groups,...pack.facts.groups].filter(org=>org.kind!=='publication'),history:await versions()};
  }
  async function commit(pack,before,label){
    const merged=mergeResumeCatalog(base,pack),{viewData,directoryHistory}=projectCatalogViews(merged);
    pack.editor={revision:revision(before)+1,updatedAt:new Date().toISOString(),label};
    const runtime=resolve(root,'assets/almanac-data.js'),index=resolve(root,'index.html');
    const oldRuntime=await readFile(runtime,'utf8'),oldIndex=await readFile(index,'utf8');
    let oldCurrent=null;try{oldCurrent=await readFile(current,'utf8');}catch(error){if(error.code!=='ENOENT')throw error;}
    const pending=[current+'.next-'+process.pid,runtime+'.next-'+process.pid,index+'.next-'+process.pid];
    const backup=resolve(history,String(revision(before)).padStart(8,'0')+'.json');
    try{await writeFile(backup,JSON.stringify(before,null,2)+'\n',{mode:0o600,flag:'wx'});}catch(error){if(error.code!=='EEXIST')throw error;}
    const script=resumeDataRuntime(viewData,directoryHistory);
    const html=oldIndex.replace(/(<span data-resume-undated-count>)\d+(<\/span>)/,(_,start,end)=>start+pack.undatedRecords.length+end)
      .replace(/(<span data-resume-review-status>)[^<]*(<\/span>)/,(_,start,end)=>start+(pack.reviewStatus==='user_confirmed'?'本人已确认加入':'AI 叙事建议待本人确认')+end);
    try{
      await writeFile(pending[0],JSON.stringify(pack,null,2)+'\n',{mode:0o600,flag:'wx'});
      await writeFile(pending[1],script,{mode:0o600,flag:'wx'});await writeFile(pending[2],html,{mode:0o600,flag:'wx'});
      await rename(pending[0],current);await rename(pending[1],runtime);await rename(pending[2],index);
      if(onCommit)await onCommit(pack);
    }catch(error){
      if(oldCurrent!==null)await writeFile(current,oldCurrent,{mode:0o600});else await unlink(current).catch(()=>{});
      await writeFile(runtime,oldRuntime,{mode:0o600});await writeFile(index,oldIndex,{mode:0o600});throw error;
    }finally{for(const path of pending)await unlink(path).catch(error=>{if(error.code!=='ENOENT')throw error;});}
  }
  const handler=async(req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname;
    if(path.startsWith('/resume-edits/')){res.writeHead(403).end();return true;}
    if(path!=='/api/resume')return false;
    const origin=req.headers.origin;
    if(origin&&origin!==`http://127.0.0.1:${port}`&&origin!==`http://localhost:${port}`){send(res,403,{error:'请从本机预览页面进行编辑'});return true;}
    let lock;
    const unlock=async()=>{if(lock){const held=lock;lock=null;await held.close();await unlink(resolve(root,'.preview.lock'));}};
    try{
      if(req.method==='GET'){send(res,200,await state());return true;}
      if(req.method!=='PATCH'){send(res,405,{error:'不支持的请求方式'});return true;}
      assert(req.headers['content-type']?.startsWith('application/json'),'请使用编辑页面保存');
      const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;assert(size<=131072,'编辑内容过长');chunks.push(chunk);}
      const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      lock=await open(resolve(root,'.preview.lock'),'wx',0o600);await lock.writeFile(JSON.stringify({pid:process.pid,task:'private-resume-edit'}));
      const before=await load();
      if(body.baseRevision!==revision(before)){await unlock();send(res,409,{error:'另一处已保存了新版本。请重新加载后再编辑，当前输入尚未覆盖已保存内容。'});return true;}
      let result;
      if(body.operation?.kind==='confirm-resume'){
        assert(context,'当前履历不需要再次导入');
        assert(editableResume(before).some(record=>record.date),'请先补充至少一条有时间的事件');
        result={pack:{...before,reviewStatus:'user_confirmed',workflow:{stage:'confirmed',confirmedAt:new Date().toISOString()}},label:'确认并加入我的时间之河'};
      }else if(body.operation?.kind==='restore'){
        const selected=body.operation.revision;assert(Number.isInteger(selected)&&selected>=0&&selected<revision(before),'请选择一个历史版本');
        const pack=JSON.parse(await readFile(resolve(history,String(selected).padStart(8,'0')+'.json'),'utf8'));
        assert.equal(pack.document.sha256,before.document.sha256,'历史版本不属于当前简历');
        result={pack,label:'恢复至版本 '+selected};
      }else result=applyResumeOperation(before,body.operation,base);
      await commit(result.pack,before,result.label);
      const saved={...(await state()),message:result.label+'，已保存'};
      // A returned save/conflict must be ready for the next request. Sending
      // before releasing the lock caused intermittent conflicts on quick edits.
      await unlock();send(res,200,saved);
    }catch(error){
      const message=error.code==='EEXIST'?'正在保存其他更改，请稍后重试':String(error.message).replace(/^Invalid resume date: (.+)$/,'时间无效：$1。请填写真实的年、年月或年月日。');
      await unlock();send(res,error.code==='EEXIST'?409:400,{error:message});
    }finally{await unlock();}
    return true;
  };
  // Rebuild display projections after a renderer/data-mapping update without
  // manufacturing a user edit, revision, or new source for unchanged facts.
  handler.refresh=async()=>{
    const lockPath=resolve(root,'.preview.lock'),lock=await open(lockPath,'wx',0o600);
    const runtime=resolve(root,'assets/almanac-data.js'),temporary=runtime+'.next-refresh-'+randomUUID();
    try{
      await lock.writeFile(JSON.stringify({pid:process.pid,task:'private-resume-reproject'}));
      const pack=await load(),{viewData,directoryHistory}=projectCatalogViews(mergeResumeCatalog(base,pack));
      const script=resumeDataRuntime(viewData,directoryHistory);
      await writeFile(temporary,script,{mode:0o600,flag:'wx'});await rename(temporary,runtime);
      return {revision:revision(pack)};
    }finally{await unlink(temporary).catch(error=>{if(error.code!=='ENOENT')throw error;});await lock.close();await unlink(lockPath);}
  };
  return handler;
}
