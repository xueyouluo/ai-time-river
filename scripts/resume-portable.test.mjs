import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sha256} from '../src/resume-platform.mjs';
import {importPortableResume,exportPortableResume,personalResumeViews,publicResumeBase} from '../src/resume-portable.mjs';
import {writeResumeBrowserAssets} from './lib/resume-browser-assets.mjs';
import {applyResumeOperation} from './lib/resume-edit.mjs';
const example=JSON.parse(await readFile(new URL('../src/resume-example.json',import.meta.url),'utf8'));
const base={meta:{coverageStart:1980,displayStart:1980,coverageEnd:2026,asOf:'2026-11-26'},people:[],groups:[],sources:{},events:[],positions:[],careerChanges:[],resources:[]};
const options={namespace:'resume-local-test',estimateEarlyLife:true,reviewedOn:'2026-11-29'};
const imported=()=>importPortableResume(structuredClone(example),base,options);
test('portable browser hashes agree with Node for unicode and block boundaries',()=>{
  for(const text of ['', 'abc','人生成长 🪴','a'.repeat(55),'a'.repeat(56),'a'.repeat(64),'大学入学'.repeat(1000)])assert.equal(sha256(text),createHash('sha256').update(text).digest('hex'));
});
test('Agent JSON imports as a private editable draft without changing public data',()=>{
  const before=JSON.stringify(base),input=structuredClone(example),original=JSON.stringify(input),pack=importPortableResume(input,base,options);
  assert.equal(pack.workflow.stage,'review');assert.equal(pack.reviewStatus,'ai_suggested');assert.equal(pack.facts.people[0].label,'林');
  assert.equal(pack.earlyLife.events.length,3);assert(pack.earlyLife.events.every(e=>e.dateEvidence.kind==='estimated'));
  assert.equal(JSON.stringify(base),before);assert.equal(JSON.stringify(input),original);
});
test('the copyable Agent instructions contain a schema example accepted by the real importer',async()=>{
  const skill=await readFile(new URL('../skills/time-river-life/SKILL.md',import.meta.url),'utf8');
  const input=JSON.parse(skill.match(/```json\n([\s\S]*?)\n```/)[1]);
  const pack=importPortableResume(input,base,options),event=pack.facts.events[0],group=pack.facts.groups[0];
  assert.equal(pack.subjectReviewRows.length,1);assert.equal(pack.subjectReviewRows[0][0],event.id);
  assert.equal(pack.subjectReviewRows[0][1],group.id);assert.equal(pack.subjectReviewRows[0][2],0);
});
test('Agent output must have real dates, source references, page count and a review per event',()=>{
  for(const [edit,message] of [
    [e=>{e.events[0].date='1995-02-29';e.events[0].precision='day';},/Invalid resume date/],
    [e=>e.events[0].sourceIds=['missing'],/Unknown resume source/],
    [e=>delete e.document.pageCount,/pageCount/],
    [e=>e.reviews.pop(),/Missing explicit event review/],
    [e=>e.sources['birth-note'].page=2,/Source page/],
    [e=>e.events.push({...e.events[0]}),/Duplicate/],
    [e=>e.positions[0].end='2010',/before it begins/],
  ]){const input=structuredClone(example);edit(input);assert.throws(()=>importPortableResume(input,base,options),message);}
});
test('backup round trips personal edits, intervals and provenance, requiring review again',()=>{
  const pack=imported(),event=pack.facts.events.find(e=>e.short==='开始本科学习');
  const edited=applyResumeOperation(pack,{kind:'save-event',id:event.id,data:{title:'我的大学起点',date:'2014',type:'education',summary:'',score:0,highlight:false,org:event.relatedOrganizations[0]}},base).pack;
  edited.reviewStatus='user_confirmed';edited.workflow={stage:'confirmed'};
  const restored=importPortableResume(exportPortableResume(edited),base,options);
  assert.equal(restored.facts.events.find(e=>e.id===event.id).date,'2014');
  assert.equal(restored.facts.positions[0].start,'2014');assert.equal(restored.workflow.stage,'review');
  assert.deepEqual(restored.facts,edited.facts);assert.deepEqual(restored.earlyLife,edited.earlyLife);
});
test('backup tampering and active public data fields are rejected',()=>{
  let backup=exportPortableResume(imported());backup.package.facts.events[0].date='1994';
  assert.throws(()=>importPortableResume(backup,base,options),/re-review/);
  backup=exportPortableResume(imported());backup.package.facts.events[0].url='javascript:alert(1)';
  assert.throws(()=>importPortableResume(backup,base,options),/公共库专用/);
  assert.throws(()=>importPortableResume(JSON.parse('{"schemaVersion":2,"__proto__":{}}'),base,options),/不支持的属性/);
});
test('private view begins at birth and preserves earlier public records for all-years view',()=>{
  const publicEvent={id:'old-event',date:'1984',lane:'public-person'};
  const views={viewData:{...base,events:[publicEvent]},directoryHistory:{events:[],positions:[],careerChanges:[]}};
  const personal=personalResumeViews(views,imported());assert.equal(personal.viewData.meta.coverageStart,1995);
  assert(!personal.viewData.events.some(e=>e.id==='old-event'));assert(personal.directoryHistory.events.some(e=>e.id==='old-event'));
  assert(personalResumeViews(views,imported(),{allYears:true}).viewData.events.some(e=>e.id==='old-event'));
  assert.equal(publicResumeBase(views).events[0].id,'old-event');
});
test('shipped browser modules validate and edit the same package as Node',async()=>{
  const dir=await mkdtemp(resolve('.preview/resume-browser-test-'));
  try{
    await writeResumeBrowserAssets(dir);
    const browser=await import(pathToFileURL(resolve(dir,'resume-portable.mjs')).href);
    const browserEdit=await import(pathToFileURL(resolve(dir,'resume-edit.mjs')).href);
    const node=imported(),web=browser.importPortableResume(structuredClone(example),base,options);assert.deepEqual(web,node);
    const operation={kind:'save-event',id:node.facts.events[1].id,data:{title:'开始大学生活',date:'2013',type:'education',summary:'本人补充',score:1,highlight:true,spotlight:'新的起点'}};
    // Existing IDs make the result deterministic except the new user-source UUID.
    const result=browserEdit.applyResumeOperation(web,operation,base);
    const round=browser.importPortableResume(exportPortableResume(result.pack),base,options);assert.equal(round.facts.events.find(e=>e.id===operation.id).title,'开始大学生活');
  }finally{await rm(dir,{recursive:true,force:true});}
});
