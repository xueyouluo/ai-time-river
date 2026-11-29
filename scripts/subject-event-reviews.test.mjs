import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as catalog from '../data/catalog.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {subjectEventReviewRows} from '../data/subject-event-reviews.mjs';
import {subjectReviewPairs,validateSubjectEventReviews,subjectReviewFingerprint} from '../data/subject-event-review-schema.mjs';
import {candleConfig} from '../data/candles.mjs';
const data=curateCatalog(catalog);
const shared=['ages.js','event-dates.js','visuals.js','river/routes.js'].map(name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')).join('\n');
const candles=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const {careerIndex,recordsForOwner,eventSubjectPerspective,buildRiverCandleStory,buildCandleSeries}=vm.runInNewContext(shared+'\n'+candles+'\n({careerIndex,recordsForOwner,eventSubjectPerspective,buildRiverCandleStory,buildCandleSeries})');
const people=new Map(data.people.map(person=>[person.id,person]));
const perspective=(id,subject,source=data)=>eventSubjectPerspective(source.events.find(e=>e.id===id),{subjectId:subject,people,meta:source.meta});

test('every public shared subject has an independent evidence-bound review, matching actual view membership',()=>{
  const result=validateSubjectEventReviews(data,subjectEventReviewRows);assert(result.independent>1800);assert(result.totalPairs>4200);
  const pairs=subjectReviewPairs(data),index=careerIndex(data);
  for(const subject of [...data.people,...data.groups.filter(g=>g.kind!=='publication')]){
    const actual=recordsForOwner(data.events,subject.id,index.branches).map(e=>e.id+'|'+subject.id);
    const reviewed=[...pairs.keys()].filter(key=>key.endsWith('|'+subject.id));
    assert.deepEqual(new Set([...actual]),new Set(reviewed),subject.id);
  }
});
test('Schulman transfer has three independently justified views of one unchanged fact',()=>{
  const own=perspective('schulman-anthropic','schulman'),old=perspective('schulman-anthropic','openai'),next=perspective('schulman-anthropic','anthropic');
  assert.equal(own.score,1);assert.equal(old.score,-1);assert.equal(next.score,1);
  assert.match(old.title,/离开 OpenAI/);assert(!old.title.includes('Anthropic'));assert.match(next.title,/加入 Anthropic/);
  assert.notEqual(old.reason,next.reason);assert.notEqual(own.reason,next.reason);
  for(const subject of ['schulman','openai','anthropic']){
    const chapter=buildRiverCandleStory(data,{...candleConfig,subject}).chapters.find(c=>c.eventId==='schulman-anthropic');
    assert.equal(chapter.record,data.events.find(e=>e.id===chapter.eventId));assert.equal(chapter.date,'2024-08');
  }
});
test('normal departures, acquisitions and personal charity do not inherit a positive or negative company score',()=>{
  assert.equal(perspective('feifei-return','google').score,0);
  assert.equal(perspective('hinton-google-end','google').score,0);
  assert.equal(perspective('feifei-amd-close','worldlabs').score,0);
  assert.equal(perspective('enr-lei-extra-charity-shares','xiaomi').score,0);
  assert(perspective('enr-lei-extra-charity-shares','leijun').score>0);
  assert.equal(perspective('radford-openai','indico').score,0);assert.match(perspective('radford-openai','indico').title,/顾问/);
  assert.equal(perspective('jumper-cambridge-mphil','cambridge').score,0);assert.equal(perspective('jumper-cambridge-mphil','jumper').score,-2);
  assert.equal(perspective('enr-llmchina-tang-research-search','tsinghua').score,0);assert(perspective('enr-llmchina-tang-research-search','tangjie').score<0);
});
test('a model release distinguishes the presenter, development lead and publishing organization',()=>{
  assert.equal(perspective('gpt4','greg').score,1);assert.match(perspective('gpt4','greg').title,/演示/);
  assert.equal(perspective('gpt4','mira').score,2);assert.match(perspective('gpt4','mira').title,/领导/);
  assert.equal(perspective('gpt4','openai').score,3);
});
test('editing the personal interpretation cannot leak into another institution perspective',()=>{
  const changed={...data,events:data.events.map(e=>e.id==='schulman-anthropic'?{...e,emotion:{polarity:'negative',intensity:3,reason:'本人改变了自己的判断'}}:e)};
  assert.equal(perspective('schulman-anthropic','schulman',changed).score,-3);
  assert.deepEqual(perspective('schulman-anthropic','anthropic',changed),perspective('schulman-anthropic','anthropic'));
});
test('missing, duplicate, orphaned or stale perspective reviews cannot be published',()=>{
  assert.throws(()=>validateSubjectEventReviews(data,subjectEventReviewRows.slice(1)),/Missing independent subject review/);
  assert.throws(()=>validateSubjectEventReviews(data,[...subjectEventReviewRows,subjectEventReviewRows[0]]),/Duplicate subject-event review/);
  const changed={...data,events:data.events.map(e=>e.id===subjectEventReviewRows[0][0]?{...e,date:'2026-11-26'}:e)};
  assert.throws(()=>validateSubjectEventReviews(changed,subjectEventReviewRows),/re-review/);
  const row=subjectEventReviewRows.find(r=>r[0]==='schulman-anthropic'&&r[1]==='anthropic'),subject=data.groups.find(g=>g.id==='anthropic'),event=data.events.find(e=>e.id===row[0]);
  const moved={...data,careerChanges:data.careerChanges.map(c=>c.person==='schulman'&&c.to==='anthropic'?{...c,date:'2024-09'}:c)};
  assert.notEqual(subjectReviewFingerprint(event,subject,data),subjectReviewFingerprint(event,subject,moved));
});
test('unreviewed new related subjects stay explicitly neutral, including private imported organizations',()=>{
  const event={id:'private-job',lane:'private-person',title:'入职',short:'入职',summary:'本人填写',date:'2020',emotion:{polarity:'positive',intensity:3,reason:'本人很开心'}};
  const result=eventSubjectPerspective(event,{subjectId:'private-company',people:new Map([['private-person',{name:'本人',label:'本人'}]])});
  assert.equal(result.score,0);assert.equal(result.reviewed,false);assert.match(result.reason,/暂按中性/);
});
test('every final event candle reflects the subject score even after decorative consolidation',()=>{
  for(const subject of ['schulman','openai','anthropic','google','xiaomi','jensen']){
    const story=buildRiverCandleStory(data,{...candleConfig,subject}),bars=buildCandleSeries(story);
    for(const bar of bars.filter(b=>b.key))assert.equal(Math.sign(bar.close-bar.open),Math.sign(story.chapters[bar.chapterIndex].perspective.score),subject+'/'+bar.eventId);
  }
});
