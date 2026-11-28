import test from 'node:test';
import assert from 'node:assert/strict';
import * as catalog from '../data/catalog.mjs';
import {curateCatalog,personSelection} from '../data/person-selection.mjs';

const selected=curateCatalog(catalog),ids=new Set(selected.people.map(person=>person.id));

test('the final approved selection removes 20 people, retains 49 and enforces the 50-person cap',()=>{
  assert.equal(catalog.people.length-selected.people.length,20);
  assert.equal(selected.people.length,49);
  assert(selected.people.length<=personSelection.targetMax);
  assert.equal(personSelection.pendingRemovals,0);
  const newPeople=['new-person-one','new-person-two'].map(id=>({...catalog.people[0],id}));
  assert.throws(()=>curateCatalog({...catalog,people:[...catalog.people,...newPeople]}),/pending review count/,'Adding people cannot silently exceed the cap');
  for(const id of personSelection.protectedIds){
    assert(ids.has(id),id);
    assert(selected.events.some(event=>event.lane===id),id+' lost its personal history');
  }
  for(const id of personSelection.excludedIds){
    assert(!ids.has(id),id);
    assert(!selected.events.some(event=>event.lane===id),id+' personal events leaked');
    assert(!selected.positions.some(role=>role.person===id),id+' interval leaked');
    assert(!selected.careerChanges.some(change=>change.person===id),id+' career change leaked');
  }
});

test('shared research and institutional history retain names and roles without stale profile links',()=>{
  const shared=catalog.events.filter(event=>!personSelection.excludedIds.includes(event.lane)||Object.hasOwn(personSelection.institutionHistory,event.id));
  assert.equal(selected.events.length,shared.length);
  for(const record of selected.events){
    const original=catalog.events.find(event=>event.id===record.id);
    assert.equal(record.date,original.date);
    assert.equal(record.title,original.title);
    assert.deepEqual(record.emotion,original.emotion);
    assert.equal(record.spotlight,original.spotlight);
    assert.deepEqual(record.paper?.authors.map(author=>author.name),original.paper?.authors.map(author=>author.name));
    for(const member of original.participants||[])assert(record.participants.some(entry=>entry.name===member.name&&entry.role===member.role));
    for(const id of record.people||[])assert(ids.has(id),record.id);
    for(const member of [...record.participants||[],...record.paper?.authors||[]])if(member.person)assert(ids.has(member.person),record.id);
  }
  const transformer=selected.events.find(event=>event.id==='transformer');
  assert(transformer.paper.authors.some(author=>author.name==='Aidan N. Gomez'&&!author.person));
  assert(selected.events.some(event=>event.id==='mistral-start'));
  assert(selected.events.some(event=>event.id==='minimax-m1'));
  for(const [id,name] of [['vgg','Karen Simonyan'],['scaling-laws','Jared Kaplan']]){
    const paper=selected.events.find(event=>event.id===id);
    assert(paper.paper.authors.some(author=>author.name===name&&!author.person),name+' authorship lost or stale');
  }
  for(const [id,lane] of Object.entries(personSelection.institutionHistory)){
    const event=selected.events.find(event=>event.id===id);
    assert.equal(event.lane,lane);
    assert(event.participants.some(member=>member.role==='联合创办人'&&!member.person));
  }
  assert(catalog.people.some(person=>person.id==='gomez'),'Source archive mutated');
  assert(catalog.events.find(event=>event.id==='transformer').paper.authors.some(author=>author.person==='gomez'));
});
