import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createResumePackage,mergeResumeCatalog} from './lib/resume-catalog.mjs';
import {addResumeEarlyLife} from './lib/resume-early-life.mjs';
import {applyResumeOperation,editableResume} from './lib/resume-edit.mjs';
import {createResumeEditor} from './lib/resume-editor-server.mjs';

const base={meta:{coverageStart:1980,displayStart:1980,coverageEnd:2026,asOf:'2026-11-26'},people:[],groups:[],sources:{},events:[],positions:[],careerChanges:[],resources:[]};
function fixture(){
  const input={schemaVersion:2,document:{title:'Test resume'},person:{name:'测试用户',birthDate:null},organizations:[{id:'school',name:'测试大学'},{id:'a',name:'测试机构A'},{id:'b',name:'测试机构B'}],sources:{p1:{page:1,quote:'2008—2012 本科；2012-07—2016-05 机构A；2016-05—至今 机构B'}},
    positions:[{id:'study',org:'school',start:'2008',end:'2012',ongoing:false,role:'本科',sourceIds:['p1']},{id:'old-role',org:'a',start:'2012-07',end:'2016-05',ongoing:false,role:'工程师',sourceIds:['p1']},{id:'new-role',org:'b',start:'2016-05',end:null,ongoing:true,role:'研究员',sourceIds:['p1']}],
    projects:[],events:[{id:'admission',date:'2008',precision:'year',type:'education',short:'本科入学',title:'进入测试大学本科学习',summary:'本科入学',relatedOrganizations:['school'],sourceIds:['p1']},
      {id:'first-job',date:'2012-07',precision:'month',type:'work',short:'加入机构A',title:'加入机构A',summary:'工作开始',relatedOrganizations:['a'],sourceIds:['p1']},
      {id:'move',date:'2016-05',precision:'month',type:'work',short:'转入机构B',title:'离开机构A加入机构B',summary:'工作转向',relatedOrganizations:['a','b'],sourceIds:['p1']}],
    careerChanges:[{id:'change',eventId:'move',date:'2016-05',left:'2016-05',from:'a',to:'b',kind:'move',sourceIds:['p1']}],
    undatedRecords:[{title:'待补时间项目',org:'b',summary:'一个没有日期的项目',reason:'日期未列',sourceIds:['p1']}],reviews:[{eventId:'admission',score:0,spotlight:false,reason:'教育起点，普通展示'},{eventId:'first-job',score:1,spotlight:false,reason:'开始工作，普通展示'},{eventId:'move',score:0,spotlight:false,reason:'职业转向，普通展示'}]};
  return addResumeEarlyLife(createResumePackage(input,{namespace:'edit-test',pageCount:1,baseCatalog:base}),{reviewedOn:'2026-11-28'});
}
const data=(title,date,extra={})=>({title,date,type:'life',summary:'本人补充',score:0,highlight:false,estimated:false,...extra});
const apply=(pack,operation)=>applyResumeOperation(pack,operation,base).pack;

test('users can add, edit and delete an event with their own evidence and a valid review',()=>{
  const original=fixture();const added=apply(original,{kind:'save-event',data:data('新的经历','2026-11-28')});
  const event=added.facts.events.find(e=>e.title==='新的经历');assert(event);assert.equal(original.facts.events.length,3);
  assert.equal(added.facts.sources[event.sourceIds[0]].access,'user_input');
  const changed=apply(added,{kind:'save-event',id:event.id,data:data('改名后的经历','2026-11')});
  assert.equal(changed.facts.events.find(e=>e.id===event.id).precision,'month');
  const merged=mergeResumeCatalog(base,changed);assert.equal(merged.meta.publicDataAsOf,'2026-11-26');
  const removed=apply(changed,{kind:'delete-event',id:event.id});assert(!removed.facts.events.some(e=>e.id===event.id));
});

test('undated records can receive a date and dated records can return to pending',()=>{
  const pack=fixture(),pending=editableResume(pack).find(e=>e.origin==='undated');
  const dated=apply(pack,{kind:'save-event',id:pending.id,data:data(pending.title,'2020-04')});
  assert.equal(dated.undatedRecords.length,0);assert(dated.facts.events.some(e=>e.id===pending.id));
  const undated=apply(dated,{kind:'save-event',id:pending.id,data:data(pending.title,'')});
  assert(undated.undatedRecords.some(e=>e.id===pending.id));assert(!undated.facts.events.some(e=>e.id===pending.id));
});

test('editing a career transition updates its referenced move and both employment boundaries',()=>{
  const pack=apply(fixture(),{kind:'save-event',id:'edit-test-move',data:data('转向机构B','2016-06',{type:'work'})});
  assert.equal(pack.facts.careerChanges[0].date,'2016-06');assert.equal(pack.facts.careerChanges[0].left,'2016-06');
  assert.equal(pack.facts.positions.find(p=>p.id==='edit-test-old-role').end,'2016-06');
  assert.equal(pack.facts.positions.find(p=>p.id==='edit-test-new-role').start,'2016-06');
  const deleted=apply(pack,{kind:'delete-event',id:'edit-test-move'});assert.equal(deleted.facts.careerChanges.length,0);
});

test('an admission institution change updates its existing interval even when its date stays the same',()=>{
  const original=fixture(),event=original.facts.events.find(e=>e.id==='edit-test-admission');
  const changed=apply(original,{kind:'save-event',id:event.id,data:data(event.title,event.date,{type:'education',org:'edit-test-org-b',syncInterval:true})});
  assert.equal(changed.facts.positions.find(p=>p.id==='edit-test-study').org,'edit-test-org-b');
  assert.equal(changed.facts.positions.find(p=>p.id==='edit-test-study').start,'2008');
  const separate=apply(original,{kind:'save-event',id:event.id,data:data(event.title,event.date,{type:'education',org:'edit-test-org-b',syncInterval:false})});
  assert.equal(separate.facts.positions.find(p=>p.id==='edit-test-study').org,'edit-test-org-school');
  assert.equal(original.facts.positions.find(p=>p.id==='edit-test-study').org,'edit-test-org-school');
});

test('editing an admission regenerates estimates and removing estimates is persistent',()=>{
  const pack=apply(fixture(),{kind:'save-event',id:'edit-test-admission',data:data('进入测试大学本科学习','2009',{type:'education',org:'edit-test-org-school'})});
  assert.equal(pack.facts.positions[0].start,'2009');assert.equal(pack.earlyLife.events.find(e=>e.short==='出生').date,'1991');
  const removed=apply(pack,{kind:'delete-event',id:'edit-test-estimated-primary'});
  assert(!removed.earlyLife.events.some(e=>e.educationStage==='primary'));
  const next=apply(removed,{kind:'save-event',data:data('另一件事','2020')});
  assert(!next.earlyLife.events.some(e=>e.educationStage==='primary'));
  const noAnchor=apply(next,{kind:'delete-event',id:'edit-test-admission'});assert.equal(noAnchor.earlyLife.events.length,0);
});

test('estimated birth dates can be corrected as estimates or confirmed by the person',()=>{
  const adjusted=apply(fixture(),{kind:'save-event',id:'edit-test-estimated-birth',data:data('出生（估计）','1991',{estimated:true})});
  assert.equal(adjusted.earlyLife.events.find(e=>e.short==='出生').date,'1991');
  const confirmed=apply(adjusted,{kind:'save-event',id:'edit-test-estimated-birth',data:data('出生','1992')});
  const event=confirmed.facts.events.find(e=>e.short==='出生');assert.equal(event.date,'1992');assert(!event.dateEvidence);
  assert(!confirmed.earlyLife.events.some(e=>e.short==='出生'));
  assert.equal(confirmed.earlyLife.events.find(e=>e.educationStage==='primary').date,'1998');
  const original=fixture(),birth=original.earlyLife.events.find(e=>e.short==='出生');
  const clarified=apply(original,{kind:'save-event',id:birth.id,data:data(birth.title,'1992',{summary:birth.summary})});
  const clarifiedBirth=clarified.facts.events.find(e=>e.short==='出生');
  assert(!clarifiedBirth.title.includes('估计'));assert.match(clarifiedBirth.summary,/本人填写/);
});

test('bad dates and impossible intervals leave the original draft unchanged',()=>{
  const pack=fixture(),before=structuredClone(pack);
  assert.throws(()=>apply(pack,{kind:'save-event',data:data('错误日期','2026-02-30')}),/Invalid resume date/);
  assert.throws(()=>apply(pack,{kind:'save-position',id:'edit-test-old-role',data:{org:'edit-test-org-a',start:'2020',end:'2010',role:'工程师',ongoing:false}}),/开始时间不能晚于结束时间/);
  assert.deepEqual(pack,before);
});

test('editing text without a date confirmation flag preserves an untouched estimate and its basis',()=>{
  const pack=fixture(),birth=pack.earlyLife.events.find(e=>e.short==='出生');
  const values={...data('出生记录（估计）',birth.date),summary:birth.summary};delete values.estimated;
  const changed=apply(pack,{kind:'save-event',id:birth.id,data:values});
  const event=changed.earlyLife.events.find(e=>e.id===birth.id);
  assert(event);assert.equal(event.dateEvidence.kind,'estimated');assert.equal(event.dateEvidence.basis,birth.dateEvidence.basis);
  assert.equal(event.dateEvidence.rangeStart,birth.dateEvidence.rangeStart);assert(!changed.facts.events.some(e=>e.id===birth.id));
});

test('entering a replacement date directly replaces an estimate without an extra confirmation field',()=>{
  const pack=fixture(),birth=pack.earlyLife.events.find(e=>e.short==='出生');
  const values={...data(birth.title,'1992-06-15'),summary:birth.summary};delete values.estimated;
  const changed=apply(pack,{kind:'save-event',id:birth.id,data:values});
  const event=changed.facts.events.find(e=>e.id===birth.id);
  assert.equal(event.date,'1992-06-15');assert.equal(event.precision,'day');assert(!event.dateEvidence);
  assert(!event.title.includes('估计'));assert.match(event.summary,/本人填写/);assert.equal(changed.facts.sources[event.sourceIds[0]].access,'user_input');
  assert.equal(changed.earlyLife.events.find(e=>e.educationStage==='primary').date,'1998');
  assert(!changed.earlyLife.events.some(e=>e.id===birth.id));assert.equal(pack.earlyLife.events[0].date,'1990');
});

test('an edited employment end can describe an actual gap or parallel employment',()=>{
  const gap=apply(fixture(),{kind:'save-position',id:'edit-test-old-role',data:{org:'edit-test-org-a',start:'2012-07',end:'2016-04',ongoing:false,role:'工程师',syncEvent:true}});
  assert.equal(gap.facts.careerChanges[0].left,'2016-04');assert.equal(gap.facts.careerChanges[0].date,'2016-05');
  const parallel=apply(fixture(),{kind:'save-position',id:'edit-test-old-role',data:{org:'edit-test-org-a',start:'2012-07',end:'2016-06',ongoing:false,role:'工程师',syncEvent:true}});
  assert.equal(parallel.facts.careerChanges[0].kind,'parallel');assert.equal(parallel.facts.careerChanges[0].left,undefined);
  assert.match(parallel.facts.events.find(e=>e.id==='edit-test-move').title,/并行任职/);
});

test('the local editor persists revisions, rejects stale writes and restores deleted events',async()=>{
  const folder=await mkdtemp(resolve('.preview/resume-editor-test-'));let server;
  try{
    await mkdir(resolve(folder,'assets'));
    await writeFile(resolve(folder,'resume-preview.json'),JSON.stringify(fixture()));
    await writeFile(resolve(folder,'private-catalog.json'),JSON.stringify(mergeResumeCatalog(base,fixture())));
    await writeFile(resolve(folder,'index.html'),'<span data-resume-undated-count>1</span>');
    await writeFile(resolve(folder,'assets/almanac-data.js'),'// original');
    const handler=await createResumeEditor(folder,{port:0});
    server=createServer(async(req,res)=>{if(!await handler(req,res))res.writeHead(404).end();});
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port+'/api/resume';
    const patch=(baseRevision,operation,headers={})=>fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({baseRevision,operation})});
    const first=await(await fetch(url)).json();assert.equal(first.revision,0);
    const added=await(await patch(0,{kind:'save-event',data:data('保留的事件','2020')})).json();assert.equal(added.revision,1);
    const id=added.records.find(e=>e.title==='保留的事件').id;
    assert.equal((await patch(0,{kind:'delete-event',id})).status,409);
    await assert.rejects(readFile(resolve(folder,'.preview.lock')),{code:'ENOENT'});
    assert.equal((await patch(1,{kind:'delete-event',id},{Origin:'https://unrelated.example'})).status,403);
    const deleted=await(await patch(1,{kind:'delete-event',id})).json();assert.equal(deleted.revision,2);assert(!deleted.records.some(e=>e.id===id));
    const restored=await(await patch(2,{kind:'restore',revision:1})).json();assert.equal(restored.revision,3);assert(restored.records.some(e=>e.id===id));
    assert((await readFile(resolve(folder,'assets/almanac-data.js'),'utf8')).includes('保留的事件'));
    const unchanged=await readFile(resolve(folder,'resume-edits/current.json'),'utf8');
    await writeFile(resolve(folder,'assets/almanac-data.js'),'// simulate an older display projection');
    assert.equal((await handler.refresh()).revision,3);
    assert.equal(await readFile(resolve(folder,'resume-edits/current.json'),'utf8'),unchanged);
    assert((await readFile(resolve(folder,'assets/almanac-data.js'),'utf8')).includes('保留的事件'));
    const reopened=await createResumeEditor(folder,{port:0});assert.equal(typeof reopened,'function');
    assert.equal(JSON.parse(await readFile(resolve(folder,'resume-edits/current.json'),'utf8')).editor.revision,3);
  }finally{if(server)await new Promise(resolve=>server.close(resolve));await rm(folder,{recursive:true,force:true});}
});
