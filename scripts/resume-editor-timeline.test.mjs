import test from 'node:test';
import assert from 'node:assert/strict';
import {projectResumeTimeline} from '../src/resume-editor-timeline.js';

const row=(id,date)=>({id,date,title:id,type:'life'});
test('vertical fragments sort chronologically, retain all simultaneous events and keep undated records last',()=>{
  const records=[row('pending',''),row('job','2020-09'),row('birth','1990'),row('same-b','2020-09'),row('school','2000'),row('same-a','2020-09'),row('last-year','9999')];
  const before=structuredClone(records),entries=projectResumeTimeline(records);
  assert.deepEqual(entries.map(e=>e.id),['birth','school','job','same-a','same-b','last-year','pending']);
  assert.equal(entries.length,records.length);assert.equal(new Set(entries.map(e=>e.id)).size,records.length);
  assert.equal(entries.find(e=>e.id==='job').date,'2020-09');assert.deepEqual(records,before);
});
test('a live fragment moves to its new year or pending group without changing saved records',()=>{
  const records=[row('a','2000'),row('b','2010'),row('pending','')],before=structuredClone(records);
  const draft={...row('__draft','2020'),replacesId:'a'};
  const entries=projectResumeTimeline(records,{draft});assert.deepEqual(entries.map(e=>e.id),['b','__draft','pending']);assert(entries[1].preview);
  const pending=projectResumeTimeline(records,{draft:{...draft,date:''}});assert.equal(pending[0].id,'b');assert.equal(pending.filter(e=>!e.date).length,2);assert(!pending.some(e=>e.id==='a'));
  const added=projectResumeTimeline(records,{draft:{...row('__draft','2005')}});assert.deepEqual(added.map(e=>e.id),['a','__draft','b','pending']);
  assert.deepEqual(records,before);assert.deepEqual(projectResumeTimeline([]),[]);
});
