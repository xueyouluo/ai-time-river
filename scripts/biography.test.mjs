import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {addEstimatedEducation,biographyBirths,domesticEducationPlan} from '../data/biography-estimates.mjs';
import {events,people,sources} from '../data/catalog.mjs';

const estimated=events.filter(record=>record.dateEvidence?.kind==='estimated');
const labels=vm.runInNewContext(readFileSync(new URL('../src/event-dates.js',import.meta.url),'utf8')+
  '\n({eventDateLabel,eventDatePrecisionLabel,eventDateEvidenceText});');
const persons=[{id:'p',name:'Test Person'}];
const record=(id,date,type='education')=>({id,date,lane:'p',type,short:type==='life'?'出生':'入学',sourceIds:['source']});

test('new birth records retain sourced precision without estimating a birthday',()=>{
  for(const [person,date,source] of biographyBirths){
    const births=events.filter(record=>record.lane===person&&record.type==='life'&&record.short==='出生');
    assert.equal(births.length,1,person);
    assert.equal(births[0].date,date);assert(births[0].sourceIds.includes(source));
    assert(sources[source]?.url);assert(!births[0].dateEvidence);
  }
  assert.equal(events.find(record=>record.id==='yaoshunyu-tencent-birth').date,'1998');
  assert.equal(events.find(record=>record.id==='yaoshunyu-deepmind-birth').date,'1997');
  assert.equal(events.find(record=>record.id==='wanghaifeng-birth').date,'1971-11');
});

test('explicit undergraduate admission anchors take priority over an age-18 assumption',()=>{
  const before=[record('birth','2000','life'),record('college','2017-09')];
  const original=JSON.stringify(before);
  const added=addEstimatedEducation(before,persons,[{person:'p',entry:'college'}]).slice(before.length);
  assert.equal(JSON.stringify(before),original);
  assert.deepEqual(added.map(item=>[item.educationStage,item.date]),[['primary','2005'],['middle','2011'],['high','2014']]);
  assert(added.every(item=>item.dateEvidence.anchorIds[0]==='college'));
  assert(!added.some(item=>item.educationStage==='university'));
});

test('degree-based estimates expose the four-year assumption and use the confirmed degree as anchor',()=>{
  const added=addEstimatedEducation([record('degree','2022')],persons,[{person:'p',degree:'degree'}]).slice(1);
  assert.equal(added.find(item=>item.educationStage==='university').date,'2018');
  assert(added.every(item=>item.dateEvidence.basis.includes('四年本科')));
  assert(added.every(item=>item.dateEvidence.anchorIds[0]==='degree'));
});

test('birth-based estimates use common ages and omit university without evidence of higher education',()=>{
  const added=addEstimatedEducation([record('birth','1990','life')],persons,[{person:'p'}]).slice(1);
  assert.deepEqual(added.map(item=>item.date),['1996','2002','2005']);
  assert.equal(addEstimatedEducation([],persons,[{person:'p'}]).length,0);
  assert.throws(()=>addEstimatedEducation([record('estimate','2018')],persons,[{person:'p',entry:'missing'}]),/Missing education anchor/);
});

test('an estimate cannot become the source for another estimate or replace an explicitly recorded stage',()=>{
  const known=record('school','2006');known.educationStage='primary';
  const result=addEstimatedEducation([record('birth','2000','life'),known],persons,[{person:'p'}]);
  assert(!result.some(item=>item.educationStage==='primary'&&item.dateEvidence?.kind==='estimated'));
  const inferred={...record('estimate','2018'),dateEvidence:{kind:'estimated'}};
  assert.throws(()=>addEstimatedEducation([inferred],persons,[{person:'p',entry:'estimate'}]),/another estimate/);
});

test('domestic school estimates are year-only, visibly qualified, traceable, and never name an unverified school',()=>{
  const domestic=new Set(domesticEducationPlan.map(item=>item.person));
  assert(estimated.length>=80);
  assert(!estimated.some(record=>['andrew','jensen','lisa','hinton'].includes(record.lane)));
  for(const record of estimated){
    const evidence=record.dateEvidence;
    assert(domestic.has(record.lane));assert.equal(record.type,'education');assert.equal(record.precision,'year');
    assert.match(record.date,/^\d{4}$/);assert.match(record.title,/（估计）/);
    assert.equal(record.relatedOrganizations.length,0);
    assert(evidence.rangeStart<=record.date&&record.date<=evidence.rangeEnd);
    assert.match(evidence.basis,/未核实实际入学年份或具体学校/);
    for(const id of evidence.anchorIds){
      const anchor=events.find(item=>item.id===id);
      assert(anchor);assert.equal(anchor.lane,record.lane);assert.notEqual(anchor.dateEvidence?.kind,'estimated');
    }
    for(const id of evidence.sourceIds) assert(sources[id]);
    assert.equal(labels.eventDateLabel(record).text,'约 '+record.date);
    assert.equal(labels.eventDateLabel(record).note,'＊入学年份估计');
    assert.equal(labels.eventDatePrecisionLabel(record),'＊入学年份估计');
    assert.match(labels.eventDateEvidenceText(record),/入学年份估计/);
  }
});

test('real admission records remain in place for early entrants and newly sourced education',()=>{
  assert.equal(events.find(record=>record.id==='yao-rain-tsinghua').date,'2015-09');
  assert(!estimated.some(record=>record.lane==='yaoshunyu-tencent'&&record.educationStage==='university'));
  assert.equal(events.find(record=>record.id==='fuli-bnu-entry').date,'2013');
  assert(!estimated.some(record=>record.lane==='luofuli'&&record.educationStage==='university'));
  assert(people.length===69);
});
