import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as catalog from '../data/catalog.mjs';
import {candleConfig} from '../data/candles.mjs';

const candles=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const shared=['ages.js','event-dates.js','visuals.js','river/routes.js'].map(file=>
  readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const {candleAffiliationAt:at,buildRiverCandleStory:story}=vm.runInNewContext(shared+'\n'+candles+'\n({candleAffiliationAt,buildRiverCandleStory});');
const fixture={people:[{id:'p'},{id:'q'}],groups:[{id:'school',name:'Test University',label:'大学'},
  {id:'lab',name:'Test Lab',label:'研究所'},{id:'company',name:'Test Company',label:'公司'},
  {id:'journal',name:'Journal',kind:'publication'}],careerChanges:[],positions:[
    {person:'p',org:'school',start:'2000-09-01',end:'2004-06-30',role:'本科求学'},
    {person:'p',org:'company',start:'2004-07-01',end:'2006-12-31',role:'工程师'},
    {person:'q',org:'lab',start:'2000',end:'2007',role:'研究员'},
  ]};
const ids=result=>[...result.entities].map(entity=>entity.id);
const event=date=>({id:'event',date,relatedOrganizations:['journal','lab'],people:['p','q']});

test('affiliation uses the selected person and inclusive career boundaries, not related event institutions',()=>{
  assert.deepEqual(ids(at(fixture,'p',event('2004-06-30'))),['school']);
  assert.deepEqual(ids(at(fixture,'p',event('2004-07-01'))),['company']);
  assert.deepEqual(ids(at(fixture,'q',event('2004-07-01'))),['lab']);
  assert.equal(at(fixture,'p',event('2004-07-01')).label,'当时所在');
  assert.equal(at(fixture,'company',event('2004-07-01')),null);
});

test('year-only events show all relevant stages without asserting they were simultaneous',()=>{
  const result=at(fixture,'p',event('2004'));
  assert.equal(result.label,'该年机构');assert.deepEqual(ids(result),['school','company']);
  assert.match(result.title,/不表示同时任职/);
  const approximate=at(fixture,'p',{...event('2004-07'),dateEvidence:{kind:'inferred'}});
  assert.equal(approximate.label,'该阶段机构');
});

test('parallel appointments remain visible and multiple roles at one school do not repeat its name',()=>{
  const data={...fixture,positions:[...fixture.positions,
    {person:'p',org:'lab',start:'2001-01-01',end:'2003-12-31',role:'兼任研究员'},
    {person:'p',org:'school',start:'2001',end:'2003',role:'并行研究'},
  ]};
  const result=at(data,'p',event('2002-05-01'));
  assert.deepEqual(ids(result),['school','lab']);
  assert.equal(result.entities[0].detail.split('；').length,2);
});

test('an explicit move identifies the destination and removes only its previous institution',()=>{
  const data={...fixture,positions:[...fixture.positions,
    {person:'p',org:'school',start:'2000',end:'2005',role:'旧机构的结束日期只精确到年'},
    {person:'p',org:'lab',start:'2003',end:'2006',role:'并行研究'},
  ],careerChanges:[{id:'move',eventId:'event',person:'p',from:'school',to:'company',kind:'move'}]};
  assert.deepEqual(ids(at(data,'p',event('2004-07-01'))),['company','lab']);
  assert.deepEqual(ids(at({...data,positions:[]},'p',event('2004-07-01'))),['company']);
  const parallel={...data,careerChanges:[{...data.careerChanges[0],kind:'parallel'}]};
  assert(ids(at(parallel,'p',event('2004-07-01'))).includes('school'));
});

test('missing career periods stay unknown and a later return does not fill an employment gap',()=>{
  assert.equal(at(fixture,'p',event('2008-01-01')).text,'机构／学校未记录');
  const gap=at(catalog,'jensen',event('2026-11-16'));
  assert.equal(gap.entities.length,0);
  assert.deepEqual(ids(at(catalog,'jensen',event('2026-11-22'))),['nvidia']);
});

test('inexact interval boundaries are qualified even for an exact-day event',()=>{
  const result=at(fixture,'q',event('2000-05-01'));
  assert.equal(result.label,'该阶段机构');assert.match(result.title,/时间范围/);
  assert.equal(at(fixture,'q',event('2002-05-01')).label,'当时所在');
});

test('chapters carry affiliations for the same event date into web playback, seeking and export',()=>{
  const selected=story(catalog,{...candleConfig,subject:'hinton'});
  const google=selected.chapters.find(chapter=>chapter.eventId==='hinton-google');
  assert(google.affiliation.entities.some(entity=>entity.id==='google'));
  assert(google.affiliation.entities.some(entity=>entity.id==='toronto'));
  assert(!google.affiliation.entities.some(entity=>entity.id==='dnnresearch'));
  assert.equal(google.affiliation.text,at(catalog,'hinton',google.record).text);
  assert(story(catalog,{...candleConfig,subject:'dnnresearch'}).chapters.every(chapter=>chapter.affiliation===null));
});
