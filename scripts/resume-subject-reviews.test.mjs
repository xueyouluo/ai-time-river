import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {importPortableResume,exportPortableResume} from '../src/resume-portable.mjs';
import {mergeResumeCatalog,resumePublicSnapshot} from './lib/resume-catalog.mjs';
import {applyResumeOperation} from './lib/resume-edit.mjs';
import {candleConfig} from '../data/candles.mjs';

const base={meta:{coverageStart:1980,displayStart:1980,coverageEnd:2026,asOf:'2026-11-26',
  subjectEventReviews:{'public-event':{a:{score:2,title:'公共事件',reason:'公开判断'}}},organizationEventScopes:{'public-event':{subjects:['a']}}},
  people:[],groups:[{id:'a',name:'甲公司',label:'甲公司',series:2}],sources:{},
  events:[{id:'public-event',lane:'a',date:'2019',precision:'year',type:'product',short:'公共发布',title:'公共发布',summary:'公开事实',sourceIds:[],spotlight:false,
    emotion:{polarity:'positive',intensity:2,reason:'公开判断'}}],positions:[],careerChanges:[],resources:[]};
const options={namespace:'subject-import-test'};
function fixture(){return {
  schemaVersion:2,document:{title:'虚构转职例子',pageCount:1,contentAsOf:null},person:{name:'测试者',label:'测',birthDate:null},
  organizations:[{id:'old-company',name:'甲公司',existingId:'a'},{id:'new-company',name:'乙公司',existingId:null}],
  sources:{note:{page:1,quote:'虚构：测试者在2018年1月至2020年3月担任甲公司研究负责人，2020年3月离开甲公司并加入乙公司负责研究。'}},
  positions:[{id:'old-role',org:'old-company',start:'2018-01',end:'2020-03',ongoing:false,role:'研究负责人',sourceIds:['note']},
    {id:'new-role',org:'new-company',start:'2020-03',end:null,ongoing:true,role:'研究负责人',sourceIds:['note']}],projects:[],
  events:[{id:'move',date:'2020-03',precision:'month',type:'work',short:'转职',title:'离开甲公司，加入乙公司',summary:'研究负责人转职。',relatedOrganizations:['old-company','new-company'],sourceIds:['note']}],
  careerChanges:[{id:'move-change',eventId:'move',date:'2020-03',left:'2020-03',from:'old-company',to:'new-company',kind:'move',sourceIds:['note']}],
  undatedRecords:[],reviews:[{eventId:'move',score:1,spotlight:'转向新的研究团队',reason:'本人主动选择研究方向。'}],
  subjectReviews:[{eventId:'move',subjectId:'old-company',score:-1,title:'研究负责人离开甲公司',reason:'关键人员离开，只作轻度人员变化判断，不推断经营损失。'},
    {eventId:'move',subjectId:'new-company',score:1,title:'乙公司接收研究负责人',reason:'团队补充，不预估未来业绩。'}],warnings:[]};}
const shared=['ages.js','event-dates.js','visuals.js','river/routes.js'].map(name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')).join('\n');
const candles=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const {buildRiverCandleStory}=vm.runInNewContext(shared+'\n'+candles+'\n({buildRiverCandleStory})');
function scores(pack){
  const merged=mergeResumeCatalog(base,pack),eventId=pack.facts.events[0].id;
  return [pack.facts.people[0].id,'a',pack.facts.groups[0].id].map(subject=>{
    const chapter=buildRiverCandleStory(merged,{...candleConfig,subject}).chapters.find(c=>c.eventId===eventId);
    return chapter?.perspective.score;
  });
}

test('Agent transfer imports three independent views and preserves public reviews and original facts',()=>{
  const input=fixture(),before=structuredClone(base),original=structuredClone(input),pack=importPortableResume(input,base,options);
  assert.deepEqual(scores(pack),[1,-1,1]);assert.deepEqual(base,before);assert.deepEqual(input,original);
  const merged=mergeResumeCatalog(base,pack),id=pack.facts.events[0].id;
  assert.equal(merged.events.find(e=>e.id===id).date,'2020-03');assert.equal(pack.facts.events.length,1);
  assert.equal(merged.meta.subjectEventReviews[id].a.title,'研究负责人离开甲公司');
  assert.deepEqual(merged.meta.subjectEventReviews['public-event'],base.meta.subjectEventReviews['public-event']);
  assert.deepEqual(resumePublicSnapshot(merged),base);
});
test('institutional reviews survive portable backups and a change to only the personal score',()=>{
  const pack=importPortableResume(fixture(),base,options),id=pack.facts.events[0].id;
  const changed=applyResumeOperation(pack,{kind:'save-event',id,data:{title:pack.facts.events[0].title,date:'2020-03',type:'work',summary:'研究负责人转职。',score:-2,highlight:false,org:pack.facts.groups[0].id}},base).pack;
  assert.deepEqual(scores(changed),[-2,-1,1]);
  const backup=exportPortableResume(changed),restored=importPortableResume(backup,base,options);
  assert.deepEqual(restored.subjectReviewRows,changed.subjectReviewRows);assert.deepEqual(scores(restored),[-2,-1,1]);
});
test('factual, role and date edits clear affected institutional judgments rather than reusing stale scores',()=>{
  const pack=importPortableResume(fixture(),base,options),id=pack.facts.events[0].id;
  for(const patch of [{date:'2020-04'},{summary:'本人更正：此次担任其他职责。'},{title:'更正后的转职事件'}]){
    const changed=applyResumeOperation(pack,{kind:'save-event',id,data:{title:pack.facts.events[0].title,date:'2020-03',type:'work',summary:'研究负责人转职。',score:1,highlight:false,org:pack.facts.groups[0].id,...patch}},base).pack;
    assert.deepEqual(changed.subjectReviewRows,[]);assert.deepEqual(scores(changed),[1,0,0]);
  }
  const role=pack.facts.positions[0];
  const changed=applyResumeOperation(pack,{kind:'save-position',id:role.id,data:{org:role.org,start:role.start,end:role.end,ongoing:false,role:'本人更正为研究员'}},base).pack;
  assert(!changed.subjectReviewRows.some(row=>row[1]==='a'));
  assert(changed.subjectReviewRows.some(row=>row[1]===pack.facts.groups[0].id));
  const deleted=applyResumeOperation(pack,{kind:'delete-event',id},base).pack;assert.deepEqual(deleted.subjectReviewRows,[]);
});
test('legacy imports and backups remain compatible; unknown institutional impacts stay neutral',()=>{
  const input=fixture();delete input.subjectReviews;
  const pack=importPortableResume(input,base,options);assert.deepEqual(scores(pack),[1,0,0]);
  const backup=exportPortableResume(pack);delete backup.package.subjectReviewRows;
  assert.deepEqual(scores(importPortableResume(backup,base,options)),[1,0,0]);
});
test('duplicate, orphaned, unrelated, personal, malformed and out of range institutional reviews are rejected',()=>{
  for(const edit of [
    e=>e.subjectReviews.push({...e.subjectReviews[0]}),e=>e.subjectReviews[0].eventId='public-event',
    e=>e.subjectReviews[0].subjectId='self',e=>e.subjectReviews[0].score=4,
    e=>e.subjectReviews[0].score='1',e=>e.subjectReviews[0].reason='',e=>e.subjectReviews[0].title='',
    e=>e.subjectReviews[0].title='x'.repeat(161),e=>e.subjectReviews[0].reason='x'.repeat(801),
    e=>e.subjectReviews={},e=>{e.organizations.push({id:'unrelated',name:'无关公司'});e.subjectReviews[0].subjectId='unrelated';},
  ]){const input=fixture();edit(input);assert.throws(()=>importPortableResume(input,base,options));}
});
test('backups bind institution scores to event facts and employment context',()=>{
  for(const edit of [p=>p.subjectReviewRows[0][5]='bad',p=>p.facts.positions[0].role='不同职责',p=>p.facts.careerChanges[0].left='2020-02']){
    const backup=exportPortableResume(importPortableResume(fixture(),base,options));edit(backup.package);
    assert.throws(()=>importPortableResume(backup,base,options),/机构视角|机构判断/);
  }
});
test('an earlier departure is excluded from a later employer event even if supplied as a related background',()=>{
  const input=fixture();input.careerChanges[0].left='2020-02';input.positions[0].end='2020-02';
  assert.throws(()=>importPortableResume(input,base,options),/实际关联机构/);
  input.subjectReviews.shift();const pack=importPortableResume(input,base,options);
  assert.deepEqual(scores(pack),[1,undefined,1]);
});
