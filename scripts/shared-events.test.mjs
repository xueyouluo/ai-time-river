import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as catalog from '../data/catalog.mjs';
import {sharedEvents} from '../data/shared-events.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {projectCatalogViews} from './lib/view-data.mjs';
import {candleConfig} from '../data/candles.mjs';
import {loadCoverageContext} from './lib/enrichment-coverage.mjs';
import {events as pioneerStories} from '../data/enrichment/llm-pioneer-stories.mjs';
import {events as westernStories} from '../data/enrichment/llm-western-stories.mjs';
import {events as chinaStories} from '../data/enrichment/llm-china-stories.mjs';
import {events as researchStories} from '../data/enrichment/llm-research-stories.mjs';

const source=['ages.js','visuals.js','event-dates.js','river/routes.js'].map(file=>
  readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const candles=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const {careerIndex,buildRiverScope,recordsForOwner,eventCareerChanges,buildRiverCandleStory,distinctRecords}=
  vm.runInNewContext(source+'\n'+candles+'\n({careerIndex,buildRiverScope,recordsForOwner,eventCareerChanges,buildRiverCandleStory,distinctRecords});');
const selected=curateCatalog(catalog),{viewData:data}=projectCatalogViews(selected);
const people=new Map(data.people.map(person=>[person.id,person])),index=careerIndex(data);
const scope=(subjectIds,extra={})=>buildRiverScope({subjectIds,events:data.events,people,...index,meta:data.meta,...extra});

test('shared facts exist once in the source and reach every view without display merging',()=>{
  for(const fact of sharedEvents){
    assert.equal(catalog.events.filter(event=>event.id===fact.id).length,1,fact.id);
    const record=selected.events.find(event=>event.id===fact.id);
    if(!record)continue;
    assert.equal(data.events.find(event=>event.id===fact.id),record,fact.id+' was rebuilt for display');
    for(const id of [...record.people,...record.relatedOrganizations]){
      assert.equal(recordsForOwner(data.events,id,index.branches).filter(event=>event.id===fact.id).length,1,fact.id+' / '+id);
      assert.equal(scope([id]).nodes.filter(node=>node.record.id===fact.id).length,1,fact.id+' / '+id);
    }
    assert.equal(scope(record.people).nodes.filter(node=>node.record.id===fact.id).length,1,fact.id+' multiple people');
    assert.equal(scope([]).nodes.filter(node=>node.record.id===fact.id).length,1,fact.id+' all events');
  }
  assert(catalog.events.every(event=>!event.aliasIds&&!event.occurrenceRecords));
});

test('DNNresearch founders each get one founding and one acquisition, with the other participants linked',()=>{
  for(const subject of ['hinton','ilya','alex','dnnresearch']){
    const story=buildRiverCandleStory(data,{...candleConfig,subject});
    for(const id of ['hinton-dnnresearch','hinton-google']){
      const chapters=story.chapters.filter(chapter=>chapter.eventId===id);
      assert.equal(chapters.length,1,subject+' / '+id);
      for(const person of ['hinton','ilya','alex'].filter(id=>id!==subject))
        assert(chapters[0].relations.entities.some(entity=>entity.id===person),subject+' lost '+person);
    }
  }
  assert.equal(scope(['dnnresearch']).nodes.length,2);
  for(const retired of ['ilya-dnn','alex-dnn','ilya-google','alex-google','hinton-turing','hinton-alexnet'])
    assert(!catalog.events.some(event=>event.id===retired),retired+' remains duplicated in source');
});

test('career routes reference the shared event and retain their own date precision',()=>{
  for(const change of catalog.careerChanges.filter(change=>change.eventId)){
    const event=catalog.events.find(event=>event.id===change.eventId);
    assert(event?.people.includes(change.person),change.id);
    assert(event.date.startsWith(change.date)||change.date.startsWith(event.date),change.id);
    assert(!catalog.events.some(record=>record.branch===change.id),change.id+' still generates an event');
    if(people.has(change.person))assert(eventCareerChanges(event,index.branches,change.person).some(route=>route.id===change.id));
  }
  assert.equal(catalog.careerChanges.find(change=>change.id==='ilya-dnn').date,'2012');
  assert.equal(catalog.events.find(event=>event.id==='hinton-dnnresearch').date,'2012-11');
  assert.equal(catalog.careerChanges.find(change=>change.id==='ilya-google').date,'2013-03');
  assert.equal(catalog.events.find(event=>event.id==='hinton-google').date,'2013-03-12');
});

test('participants, bibliography and provenance remain attached to the canonical fact',()=>{
  for(const fact of sharedEvents){
    const event=catalog.events.find(event=>event.id===fact.id);
    assert.deepEqual(event.sourceIds,fact.sourceIds,fact.id);
    assert.deepEqual(event.dateEvidence,fact.dateEvidence,fact.id);
    assert.deepEqual(event.paper,fact.paper,fact.id);
    assert.deepEqual(event.participants,fact.participants,fact.id);
    assert(event.sourceIds.every(id=>catalog.sources[id]?.url.startsWith('https:')),fact.id);
  }
  for(const id of ['jia-tsinghua-entry','shaoqing-ustc-entry']){
    assert.equal(data.events.filter(record=>record.id===id).length,1);
    assert.equal(data.events.find(record=>record.id===id).type,'education');
  }
});

test('old career route anchors resolve through their event relationship without adding a duplicate',()=>{
  for(const id of ['ilya-dnn','alex-dnn','altman-openai','luo-deepseek','jia-tsinghua']){
    const change=index.branches.get(id),nodes=scope([], {anchor:{id}}).nodes;
    assert.equal(nodes.filter(node=>node.record.id===change.eventId).length,1,id);
    assert(!nodes.some(node=>node.record.id===id&&id!==change.eventId),id);
  }
});

test('independent same-day events and announcement versus completion stages stay separate',()=>{
  const events=['first','second','third'].map((id,i)=>({id,date:'2020-01-01',lane:i===2?'hinton':'toronto',
    type:'research',people:['hinton','ilya'],sourceIds:['shared'],
    ...(i===0?{paper:{authors:[],title:'A distinct paper'}}:{})}));
  assert.equal(distinctRecords(events).length,3);
  for(const subjectIds of [[],['hinton'],['hinton','ilya']])
    assert.equal(scope(subjectIds,{events,anchor:events[1]}).nodes.length,3);
  for(const id of ['world-amd','feifei-amd-close','amd-announcement'])assert(data.events.some(record=>record.id===id),id);
});

test('all 101 freshly researched stories and their dates and sources survive consolidation',()=>{
  const stories=[...pioneerStories,...westernStories,...chinaStories,...researchStories];
  assert.equal(stories.length,101);
  for(const story of stories){
    const event=catalog.events.find(event=>event.id===story.id);
    assert(event,story.id);assert.equal(event.date,story.date);assert.equal(event.title,story.title);
    assert(story.sourceIds.every(id=>event.sourceIds.includes(id)),story.id);
  }
});

test('coverage counts the same canonical source events as the product',()=>{
  const coverage=loadCoverageContext(selected);
  for(const subject of [...data.people,...data.groups]){
    const nodes=scope([subject.id]).nodes;
    const actual=coverage.measure(subject.id);
    assert.equal(actual.visible,nodes.length,subject.id);
    assert.equal(actual.uniqueSourced,nodes.filter(node=>node.record.dateEvidence?.kind!=='estimated').length,subject.id);
  }
});
