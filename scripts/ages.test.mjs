import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {events,people} from '../data/catalog.mjs';

const source=['visuals.js','ages.js'].map(file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const {buildPersonLifeIndex:index,personAgeLabel:age,eventAgeLabel:eventAge}=vm.runInNewContext(source+
  '\n({buildPersonLifeIndex,personAgeLabel,eventAgeLabel});');
const life=(date,extra={})=>({birth:{date,...extra}});
const persons=new Map(people.map(person=>[person.id,person]));
const lives=index(events,persons);

test('full birthdays calculate completed years and change on the birthday',()=>{
  assert.equal(age(life('1960-07-08'),'1983-07-07').text,'22 岁');
  assert.equal(age(life('1960-07-08'),'1983-07-08').text,'23 岁');
  assert.equal(age(life('1960-07-08'),'1983-07-09').text,'23 岁');
  assert.equal(age(life('2000-02-29'),'2024-02-28').text,'23 岁');
  assert.equal(age(life('2000-02-29'),'2024-02-29').text,'24 岁');
});

test('partial dates show an estimate when the completed age is uncertain',()=>{
  assert.equal(age(life('1947'),'1983-07-01').text,'约 36 岁');
  assert.equal(age(life('1960-07-08'),'1983').text,'约 23 岁');
  assert.equal(age(life('1960-07-08'),'1983-06').text,'22 岁');
  assert.equal(age(life('1960-07-08'),'1983-07').text,'约 23 岁');
  assert.equal(age(life('1976-10'),'2022-06-14').text,'45 岁');
  assert.match(age(life('1947'),'1983').title,/可能相差 1 岁/);
});

test('inferred dates stay approximate even if the inferred month would settle the age',()=>{
  const target={date:'1983-09',dateEvidence:{kind:'inferred'}};
  assert.equal(age(life('1960-07-08'),target).text,'约 23 岁');
  assert.equal(age(life('1960-07',{dateEvidence:{kind:'inferred'}}),'1983-12-15').text,'约 23 岁');
});

test('estimated school dates keep the age approximate and disclose their wider uncertainty',()=>{
  const target={date:'2006',dateEvidence:{kind:'estimated',rangeStart:'2004',rangeEnd:'2008'}};
  const result=age(life('2000-01-01'),target);
  assert.equal(result.text,'约 6 岁');
  assert.match(result.title,/2004—2008/);assert(!result.title.includes('相差 1 岁'));
});

test('missing birthdays and dates before birth do not invent an age',()=>{
  assert.equal(age(undefined,'2010'),null);
  assert.equal(age({},'2010'),null);
  assert.equal(age(life('1983'),'1982'),null);
  assert.equal(age(life('1983-07-08'),'1983-07-07'),null);
  assert.equal(age(life('1983'),'1983',{birthEvent:true}).text,'0 岁');
});

test('ages do not keep increasing after a recorded death',()=>{
  const person={...life('1976-10'),death:{date:'2022-06-14'}};
  assert.equal(age(person,'2021-01-01').text,'44 岁');
  assert.equal(age(person,'2022-06-14').text,'45 岁');
  assert.equal(age(person,'2026-11-19').text,'享年45 岁');
});

test('the age index includes pre-1980 biographies and excludes institutions',()=>{
  assert.equal(lives.get('hinton').birth.date,'1947');
  assert.equal(lives.get('bengio').birth.date,'1964-03-05');
  assert.equal(lives.get('jiansun').death.date,'2022-06-14');
  assert(!lives.has('openai'));
  assert(!index([{lane:'openai',type:'life',short:'出生',date:'2015'}],persons).has('openai'));
  assert.equal(index([{lane:'openai',type:'life',short:'出生',date:'2015'}],new Map()).size,0);
});

test('birth cards show zero and education cards use the event date, not the playhead date',()=>{
  assert.equal(eventAge(events.find(record=>record.id==='dario-birth'),lives,persons).text,'0 岁');
  const record=events.find(record=>record.id==='lecun-esiee-degree');
  assert.equal(eventAge(record,lives,persons).text,'约 23 岁');
  assert.equal(age(lives.get('lecun'),'1983-06-16').text,'22 岁');
});

test('shared events label each known participant and leave unknown birthdays out',()=>{
  const record={lane:'openai',date:'2020-05-28',people:['altman','dario','brockman']};
  const result=eventAge(record,lives,persons);
  assert.match(result.text,/Altman 35 岁/);
  assert.match(result.text,/Dario Amodei 约 37 岁/);
  assert(!result.text.includes('Brockman'));
  assert.equal(eventAge({lane:'openai',date:'2020'},lives,persons),null);
  const unlinked={lane:'openai',date:'2020',participants:[{person:'hinton'},{name:'Unlinked author'}]};
  assert.match(eventAge(unlinked,lives,persons).text,/Hinton 约 73 岁/);
});

test('unknown birthdays can use a confirmed college admission as an explicitly estimated age anchor',()=>{
  const person=lives.get('leili');
  assert(!person.birth,'An age estimate must not become a birth record');
  assert.equal(person.ageEstimate.eventId,'leili-sjtu');
  assert.equal(age(person,'1990-07-01').text,'约 6 岁＊');
  assert.equal(age(person,'2002-09-01').text,'约 18 岁＊');
  assert.equal(age(person,'2026-11-19').text,'约 42 岁＊');
  assert.match(age(person,'1990').note,/2002 年大学入学时约 18 岁/);
  assert.match(age(person,'1990').title,/出生年份尚未核实/);
  assert.equal(age(person,'1983'),null);
  assert.equal(age(person,'1984',{birthEvent:true}),null);
  assert(!events.some(record=>record.lane==='leili'&&record.type==='life'&&record.short==='出生'));
});

test('degree-based ages use the disclosed age-22 assumption and remain estimates on event cards',()=>{
  const person=lives.get('jiadeng');
  assert(!person.birth);assert.equal(person.ageEstimate.typicalAge,22);
  const result=eventAge(events.find(record=>record.id==='jiadeng-estimated-primary'),lives,persons);
  assert.equal(result.text,'约 6 岁＊');
  assert.match(result.note,/2006 年本科毕业时约 22 岁/);
  assert.match(result.title,/相差数岁/);
});

test('sourced birth dates always override school-age assumptions, regardless of record order',()=>{
  const updated=[...events,{id:'test-verified-birth',lane:'leili',type:'life',short:'出生',date:'1986-02-03'}];
  for(const records of [updated,[...updated].reverse()]){
    const person=index(records,persons).get('yaoshunyu-tencent');
    assert.equal(person.birth.date,'1998');
    assert(!person.ageEstimate);
    assert.equal(age(person,'2015-09').text,'约 17 岁');
    assert(!age(person,'2015-09').note);
    const newlyConfirmed=index(records,persons).get('leili');
    assert(!newlyConfirmed.ageEstimate);
    assert.equal(age(newlyConfirmed,'2002-09-01').text,'16 岁');
  }
});

test('age estimates reject missing, cross-person, or estimated anchors and institutions',()=>{
  const anchor={id:'college',lane:'p',type:'education',date:'2002'};
  const estimated={id:'primary',lane:'p',date:'1990',type:'education',dateEvidence:{kind:'estimated',anchorIds:['college'],ageAnchor:{eventId:'college',typicalAge:18}}};
  const owners=new Map([['p',{id:'p'}]]);
  for(const changed of [null,{...anchor,lane:'other'},{...anchor,type:'job'},
    {...anchor,dateEvidence:{kind:'estimated'}}]){
    assert.equal(age(index([estimated,...(changed?[changed]:[])],owners).get('p'),'1990'),null);
  }
  assert.equal(index([anchor,estimated],new Map()).size,0);
  const person=index([anchor,estimated,{lane:'p',short:'逝世',date:'2020-06-01'}],owners).get('p');
  assert.equal(age(person,'2026').text,'享年约 36 岁＊');
});

test('shared events identify which participants have ages estimated without a known birthday',()=>{
  const result=eventAge({lane:'sjtu',date:'2002',people:['leili','robinli']},lives,persons);
  assert.match(result.text,/李磊 约 18 岁＊/);
  assert.match(result.text,/李彦宏 约 34 岁/);
  assert.match(result.note,/李磊：＊年龄估计/);
  assert(!result.note.includes('李彦宏'));
});


test('Alex uses his sourced 2007 bachelor degree to show explicitly estimated ages without inventing birth or school records',()=>{
  const person=lives.get('alex');
  assert(!person.birth);
  assert.equal(person.ageEstimate.eventId,'alex-toronto-bachelor');
  assert.equal(age(person,'1982'),null);
  assert.equal(age(person,'1985').text,'约 0 岁＊');
  assert.equal(age(person,'2007').text,'约 22 岁＊');
  assert.equal(age(person,'2012-10-12').text,'约 27 岁＊');
  assert.match(age(person,'2012').title,/2007 年本科毕业时约 22 岁/);
  assert.match(eventAge(events.find(record=>record.id==='alexnet-ilsvrc-win'),lives,persons).text,/Krizhevsky 约 27 岁＊/);
  assert(!events.some(record=>record.lane==='alex'&&(record.short==='出生'||record.dateEvidence?.kind==='estimated')));
  assert.equal(age(index([...events].reverse(),persons).get('alex'),'2012').text,'约 27 岁＊');
  const withBirth=index([...events,{lane:'alex',type:'life',short:'出生',date:'1984-04-03'}],persons).get('alex');
  assert(!withBirth.ageEstimate);
  assert.equal(age(withBirth,'2012-10-12').text,'28 岁');
});


test('explicit age anchors must refer to that person and to a real education record',()=>{
  const anchor={id:'bachelor',lane:'p',type:'education',date:'2007'};
  const owners=new Map([['p',{id:'p',ageEstimateAnchor:{eventId:'bachelor',typicalAge:22}}]]);
  for(const records of [[],[{...anchor,lane:'other'}],[{...anchor,type:'work'}],
    [{...anchor,dateEvidence:{kind:'estimated'}}]]){
    assert.equal(age(index(records,owners).get('p'),'2012'),null);
  }
  assert.equal(age(index([anchor],owners).get('p'),'2012').text,'约 27 岁＊');
});
