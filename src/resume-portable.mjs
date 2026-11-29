import {createResumePackage,mergeResumeCatalog,validateResumeDate} from '../scripts/lib/resume-catalog.mjs';
import {addResumeEarlyLife} from '../scripts/lib/resume-early-life.mjs';
import {resumeTimelineViews} from '../scripts/lib/resume-runtime.mjs';

export const portableLimit=3*1024*1024;
const id=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const fields=(value,names)=>Object.fromEntries(names.filter(name=>Object.hasOwn(value,name)).map(name=>[name,value[name]]));
function check(condition,message){if(!condition)throw new Error(message);}
function safeTree(value,depth=0){
  check(depth<24,'数据嵌套过深');
  if(typeof value==='string')check(value.length<=16000,'单段内容过长，请精简后导入');
  if(value&&typeof value==='object')for(const [key,item] of Object.entries(value)){
    check(!['__proto__','constructor','prototype'].includes(key),'数据包含不支持的属性');safeTree(item,depth+1);
  }
}
function array(value,label,max=1000){check(Array.isArray(value)&&value.length<=max,`${label}需要是数组，最多 ${max} 条`);}
function date(value,label){
  validateResumeDate(value);check(Number(value.slice(0,4))>=1800&&Number(value.slice(0,4))<=2100,`${label}年份需在 1800—2100 之间`);
}
function packageShape(pack){
  check(pack?.schemaVersion===2&&pack.visibility==='private','不支持的个人数据版本');
  check(id.test(pack.namespace),'个人数据标识不正确');
  check(pack.document&&Number.isInteger(pack.document.pageCount)&&pack.document.pageCount>=1&&pack.document.pageCount<=100,'资料页数需在 1—100 之间');
  check(pack.facts&&typeof pack.facts==='object','缺少个人事实数据');
  const f=pack.facts;array(f.people,'人物',1);check(f.people.length===1,'每份文件需包含一位本人');
  array(f.groups,'机构',500);array(f.events,'事件');array(f.positions,'区间',500);array(f.careerChanges,'职业转向');
  array(pack.projects,'项目');array(pack.undatedRecords,'待补时间');array(pack.eventReviewRows,'展示建议');
  if(pack.subjectReviewRows!==undefined)array(pack.subjectReviewRows,'机构视角判断',5000);
  check(f.events.length||pack.earlyLife?.events?.length,'请先提供至少一条有日期的事件');
  check(typeof f.sources==='object'&&f.sources&&!Array.isArray(f.sources),'缺少来源');
  check(Object.keys(f.sources).length<=2000,'来源过多');
  f.people=f.people.map(p=>fields(p,['id','name','label','description','visibility']));
  f.groups=f.groups.map(g=>fields(g,['id','name','label','series','visibility']));
  const allIds=new Set();
  for(const row of [...f.people,...f.groups,...f.events,...f.positions,...f.careerChanges]){
    check(typeof row.id==='string'&&id.test(row.id)&&!allIds.has(row.id),'记录标识重复或不正确：'+row.id);allIds.add(row.id);
  }
  for(const person of [...f.people,...f.groups]){
    check(typeof person.name==='string'&&person.name.trim()&&person.name.length<=100,'姓名或机构名称需为 1—100 字');
    check(person.visibility==='private','个人数据需要标为 private');
    if(person.label!==undefined)check(typeof person.label==='string'&&person.label.length<=100,'简称格式不正确');
  }
  for(const [key,source] of Object.entries(f.sources)){
    check(id.test(key),'来源标识不正确');
    f.sources[key]=fields(source,['title','publisher','access','documentId','page','quote','visibility','editedOn']);
  }
  for(const e of [...f.events,...pack.earlyLife?.events||[]]){
    date(e.date,'事件');check(['life','education','work','research','product','founding','award','finance'].includes(e.type),'事件类型不支持');
    for(const key of ['short','title','summary'])check(typeof e[key]==='string'&&(key==='summary'||e[key].trim())&&e[key].length<=(key==='summary'?6000:300),'事件 '+key+' 内容不正确');
    check(!e.people||Array.isArray(e.people)&&e.people.every(p=>p===f.people[0].id),'事件只能属于本人');
    check(!e.relatedOrganizations||Array.isArray(e.relatedOrganizations),'机构引用需为数组');
    check(!e.paper&&!e.model&&!e.participants&&!e.branch&&!e.url,'个人事件请使用说明文字记录，不要附带公共库专用字段');
    if(e.dateEvidence){
      check(e.dateEvidence.kind==='estimated'&&e.precision==='year','个人推算节点仅支持年份估计');
      check(Array.isArray(e.dateEvidence.anchorIds)&&e.dateEvidence.anchorIds.length,'推算节点缺少原始锚点');
      check(typeof e.dateEvidence.basis==='string'&&e.dateEvidence.basis.trim(),'推算节点缺少说明');
      date(e.dateEvidence.rangeStart,'估计下界');date(e.dateEvidence.rangeEnd,'估计上界');
      check(e.dateEvidence.rangeStart<=e.date&&e.date<=e.dateEvidence.rangeEnd,'推算节点超出估计区间');
    }
  }
  for(const p of f.positions){date(p.start,'区间');if(p.end!==null){date(p.end,'区间');check(p.start<=p.end||p.start.startsWith(p.end+'-'),'区间结束早于开始');}check(typeof p.role==='string'&&p.role.trim(),'区间缺少学历或职位');}
  return pack;
}

// Agent output uses the existing extraction contract. Browser backups preserve
// edits, estimates and review fingerprints; neither form contains executable code.
export function importPortableResume(input,base,{namespace,estimateEarlyLife=false,reviewedOn=new Date().toISOString().slice(0,10)}={}){
  check(input&&typeof input==='object'&&!Array.isArray(input),'请选择包含 JSON 对象的数据文件');safeTree(input);
  let pack;
  if(input.format==='time-river-backup'){
    check(input.version===1,'暂不支持这个备份版本');pack=structuredClone(input.package);
  }else if(input.visibility==='private'&&input.facts){pack=structuredClone(input);}
  else{
    check(input.schemaVersion===2,'需要 schemaVersion: 2 的人生数据，请使用网页提供的 Agent 说明重新整理');
    check(typeof input.person?.name==='string'&&input.person.name.trim()&&input.person.name.length<=100,'请填写 person.name（姓名）');
    for(const name of ['events','organizations','positions','projects','careerChanges','undatedRecords','reviews'])array(input[name]||[],name);
    if(input.subjectReviews!==undefined)array(input.subjectReviews,'subjectReviews',5000);
    check(input.events?.length,'需要至少一条有日期的事件；没有时间的内容放入 undatedRecords');
    const extraction={...input};
    for(const name of ['organizations','positions','projects','careerChanges','undatedRecords','reviews'])extraction[name]||=[];
    for(const e of extraction.events){check(e&&typeof e==='object','events 中存在无效事件');date(e.date,'事件');}
    const pageCount=input.document?.pageCount;
    check(Number.isInteger(pageCount)&&pageCount>=1&&pageCount<=100,'请在 document.pageCount 填写来源资料页数（文字资料填 1）');
    pack=createResumePackage(extraction,{namespace,pageCount,baseCatalog:base});
    for(const source of Object.values(pack.facts.sources)){
      source.title=(extraction.document?.title||'本人提供资料')+' · 第 '+source.page+' 页';source.publisher='本人资料';
    }
  }
  pack=packageShape(pack);mergeResumeCatalog(base,pack);
  if(estimateEarlyLife&&!pack.earlyLife?.enabled)pack=addResumeEarlyLife(pack,{reviewedOn});
  // Importing a previously confirmed backup still requires review in this browser.
  pack.reviewStatus='ai_suggested';pack.workflow={stage:'review'};delete pack.editor;
  mergeResumeCatalog(base,pack);return pack;
}

export function exportPortableResume(pack){return {format:'time-river-backup',version:1,package:pack};}
export function publicResumeBase({viewData,directoryHistory}){
  const distinct=(...arrays)=>[...new Map(arrays.flat().map(row=>[row.id,row])).values()];
  return {...viewData,events:distinct(viewData.events,directoryHistory.events),
    positions:distinct(viewData.positions,directoryHistory.positions),careerChanges:distinct(viewData.careerChanges,directoryHistory.careerChanges)};
}
export function personalResumeViews(publicViews,pack,{allYears=false,eventId=null}={}){
  const merged=mergeResumeCatalog(publicResumeBase(publicViews),pack),firstYear=String(merged.meta.displayStart);
  const inView=date=>date>=firstYear,changes=merged.careerChanges.filter(c=>inView(c.date)&&(!c.left||inView(c.left))),branches=new Set(changes.map(c=>c.id));
  const visible=e=>inView(e.date)&&(!e.bioOnly||e.type==='life'&&e.short==='出生');
  const directoryHistory={events:merged.events.filter(e=>!visible(e)||e.branch&&!branches.has(e.branch)),
    positions:merged.positions.filter(p=>!inView(p.start)),careerChanges:merged.careerChanges.filter(c=>!branches.has(c.id))};
  const viewData={...merged,meta:{...merged.meta,coverageStart:merged.meta.displayStart},
    events:merged.events.filter(visible).map(e=>{if(!e.branch||branches.has(e.branch))return e;const {branch,...row}=e;return row;}),
    positions:merged.positions.filter(p=>inView(p.end)).map(p=>inView(p.start)?p:{...p,start:firstYear,continuesAtStart:true}),careerChanges:changes};
  return resumeTimelineViews(viewData,directoryHistory,{allYears,eventId});
}
