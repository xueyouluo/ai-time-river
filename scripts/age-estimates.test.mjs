import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as catalog from '../data/catalog.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {educationAgeEstimates,unresolvedEducationAges,validateEducationAgeEstimates} from '../data/age-estimates.mjs';
const {buildPersonLifeIndex:index,personAgeLabel:age,eventAgeLabel:eventAge}=vm.runInNewContext(
  ['visuals.js','ages.js'].map(file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n')+
  '\n({buildPersonLifeIndex,personAgeLabel,eventAgeLabel});');
const people=new Map(catalog.people.map(person=>[person.id,person]));
const lives=index(catalog.events,people);

test('every visible person missing birth evidence now has a sourced estimate or a recorded gap',()=>{
  const selected=curateCatalog(catalog);
  const missing=selected.people.filter(person=>!age(lives.get(person.id),catalog.meta.asOf));
  assert.deepEqual(missing.map(person=>person.id),['devlin']);
  assert.equal(selected.people.length,49);
  assert.equal(selected.people.filter(p=>lives.get(p.id)?.ageEstimate).length,11);
  for(const person of catalog.people){
    const life=lives.get(person.id);
    if(life?.birth)continue;
    if(!life?.ageEstimate){assert(unresolvedEducationAges[person.id]);continue;}
    const result=age(life,catalog.meta.asOf);
    assert.match(result.text,/^约 \d+ 岁＊$/);
    assert.match(result.note,/依据：/);
    assert.match(result.note,/相差数岁/);
    assert(result.sourceIds.length);
    for(const id of result.sourceIds)assert(catalog.sources[id]);
    assert(!catalog.events.some(e=>e.lane===person.id&&e.short==='出生'));
  }
  assert.deepEqual(catalog.people.filter(p=>!age(lives.get(p.id),catalog.meta.asOf)).map(p=>p.id).sort(),Object.keys(unresolvedEducationAges).sort());
});

test('reviewed degrees and admission dates use their explicit age assumptions, including the three-year Cambridge BA',()=>{
  for(const [id,year,expected] of [['ashish',2002,22],['schulman',2010,22],['jasonwei',2020,22],['dsilver',1997,21],
    ['ian',2009,22],['greg',2008,18],['tombrown',2005,18],['daniela',2009,22],['jared',2001,18]]){
    const life=lives.get(id),value=age(life,String(year));
    assert.equal(value.text,`约 ${expected} 岁＊`,id);
    assert.match(value.note,new RegExp(`${year} 年.*约 ${expected} 岁`));
    assert.equal(age(life,String(year-expected-1)),null);
    assert.equal(age(life,String(year-expected),{birthEvent:true}),null);
  }
  assert.match(age(lives.get('dsilver'),'2026').note,/三年本科/);
  assert.match(age(lives.get('greg'),'2026').note,/间隔年/);
  assert.match(age(lives.get('tombrown'),'2026').note,/索引摘要/);
});

test('newly confirmed birthdays override education evidence, and snapshots never create history records',()=>{
  const before=JSON.stringify(catalog.events);
  for(const id of Object.keys(educationAgeEstimates)){
    const birth={id:'confirmed-'+id,lane:id,type:'life',short:'出生',date:'1980-02-03'};
    for(const records of [[...catalog.events,birth],[birth,...catalog.events].reverse()]){
      const life=index(records,people).get(id);
      assert(!life.ageEstimate);assert.equal(age(life,'2026-11-28').text,'46 岁');
    }
  }
  assert.equal(JSON.stringify(catalog.events),before);
  const scope=curateCatalog(catalog);
  for(const id of ['daniela','jared'])assert(!scope.people.some(p=>p.id===id));
});

test('the event age explains and links each estimated participant without borrowing another person age',()=>{
  const record={lane:'openai',date:'2020-05-28',people:['greg','tombrown','jasonwei','devlin']};
  const result=eventAge(record,lives,people);
  for(const name of ['Brockman','Tom Brown','Jason Wei'])assert(result.text.includes(name));
  assert(!result.text.includes('Devlin'));
  for(const source of ['ageGregHarvard','ageBrownMIT','weiDartmouth'])assert(result.sourceIds.includes(source));
  assert.match(result.note,/Brockman：＊年龄估计/);
  assert.match(result.note,/Tom Brown：＊年龄估计/);
});

test('catalog validation rejects missing, cross-person, inferred-history, or unsourced evidence',()=>{
  assert.doesNotThrow(()=>validateEducationAgeEstimates(catalog));
  for(const [id,ref] of Object.entries(educationAgeEstimates)){
    assert(people.has(id));assert(ref.reviewedOn);assert(ref.basis);
  }
  const record=catalog.events.find(e=>e.id==='alex-toronto-bachelor');
  const check=ref=>validateEducationAgeEstimates({...catalog,people:[{id:'alex',ageEstimateAnchor:ref}]});
  const valid=educationAgeEstimates.alex;
  for(const ref of [{...valid,eventId:'missing'},{...valid,eventId:'wei-dartmouth-grad'},
    {...valid,typicalAge:30},{...valid,basis:''},{...valid,reviewedOn:''},
    {...valid,eventId:undefined,evidence:{date:'2007',title:'Degree',sourceIds:[]}},
    {...valid,eventId:undefined,evidence:{date:'2007',title:'Degree',sourceIds:['missing']}}])assert.throws(()=>check(ref));
  assert.throws(()=>validateEducationAgeEstimates({people:[{id:'alex',ageEstimateAnchor:valid}],sources:catalog.sources,
    events:[{...record,dateEvidence:{kind:'estimated'}}]}));
});
