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
import {events as careerTurningPoints} from '../data/enrichment/career-turning-points.mjs';

const source=['ages.js','visuals.js','event-dates.js','river/routes.js'].map(file=>
  readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const candles=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const {careerIndex,buildRiverScope,recordsForOwner,eventOrganizationSubjects,eventCareerChanges,buildRiverCandleStory,distinctRecords,isPaperEvent,createTimelineMilestoneFilter}=
  vm.runInNewContext(source+'\n'+candles+'\n({careerIndex,buildRiverScope,recordsForOwner,eventOrganizationSubjects,eventCareerChanges,buildRiverCandleStory,distinctRecords,isPaperEvent,createTimelineMilestoneFilter});');
const selected=curateCatalog(catalog),{viewData:data}=projectCatalogViews(selected);
const people=new Map(data.people.map(person=>[person.id,person])),index=careerIndex(data);
const scope=(subjectIds,extra={})=>buildRiverScope({subjectIds,events:data.events,people,...index,meta:data.meta,...extra});
const milestonesFor=createTimelineMilestoneFilter(data),globalMilestone=milestonesFor();

test('an archived paper stays off the main route and a direct link restores the single shared fact',()=>{
  const paper=data.events.find(event=>event.id==='enr-research-arxiv-1411-4229');
  const people=paper.people;
  const milestones=data.events.filter(milestonesFor(people));
  const filtered=scope(people,{events:milestones});
  assert(!filtered.nodes.some(node=>node.record===paper));
  assert(filtered.nodes.some(node=>node.record.id==='resnet'));
  const anchored=scope(people,{events:milestones,anchor:paper});
  const matches=anchored.nodes.filter(node=>node.record.id===paper.id);
  assert.equal(matches.length,1);
  assert.equal(matches[0].record,paper);
  assert.deepEqual([...matches[0].persons].sort(),[...people].sort());
  assert(scope(people).nodes.some(node=>node.record===paper));
});

test('paper milestones use the selected person’s verified first two authors or an explicit landmark',()=>{
  const events=new Map(data.events.map(record=>[record.id,record]));
  const isMain=(id,subjects)=>milestonesFor(subjects)(events.get(id));
  assert(isMain('mxnet-paper',['limu']),'verified second author of a partially cataloged list');
  assert(isMain('flan-paper',['jasonwei']),'verified first author');
  assert(!isMain('flan-paper',['quoc']),'FLAN coauthor must not inherit Jason Wei’s rank');
  assert(isMain('distbelief',['quoc']),'listed historical exception retains later coauthors');
  assert(!isMain('enr-research-arxiv-2203-12533',['jeff']),'an ordinary later-author paper stays in the library');
  assert(!isMain('enr-research-arxiv-1411-4229',['kaiming']),'reviewing scope still limits how many lead-author papers enter it');
  assert(isMain('flan-paper',['quoc','google']),'mixed groups retain the explicitly selected institution’s milestone');
  const partial={id:'partial-paper',title:'论文公开',type:'research',spotlight:'重要论文',paper:{selected:true,authors:[{person:'quoc'}]}};
  assert(!milestonesFor(['quoc'])(partial),'an excerpt’s position is not proof of author order');
  for(const id of [...data.paperTimeline.landmarks,...Object.keys(data.paperTimeline.verifiedLeads)])
    assert(events.has(id)&&isPaperEvent(events.get(id)),id);
});

test('every public person has matching river and K-line chapters in both paper modes',()=>{
  for(const {id} of data.people){
    const config={...candleConfig,subject:id};
    const main=buildRiverCandleStory(data,{...config,includeAllPapers:false});
    const full=buildRiverCandleStory(data,{...config,includeAllPapers:true});
    const mainRoute=scope([id],{events:data.events.filter(milestonesFor([id]))});
    const fullRoute=scope([id]);
    assert.deepEqual([...main.chapters].map(chapter=>chapter.eventId),[...mainRoute.nodes].map(node=>node.record.id),id);
    assert.deepEqual([...full.chapters].map(chapter=>chapter.eventId),[...fullRoute.nodes].map(node=>node.record.id),id);
  }
});

test('every selectable public subject has a type and people may belong to several',()=>{
  const types=data.subjectTypes;
  assert.deepEqual(new Set(types.people.flatMap(type=>type.subjects)),new Set(people.keys()));
  assert.deepEqual(new Set(types.organizations.flatMap(type=>type.subjects)),
    new Set(data.groups.filter(group=>group.kind!=='publication').map(group=>group.id)));
  assert.deepEqual(types.people.filter(type=>type.subjects.includes('noam')).map(type=>type.id),
    ['research','engineering','entrepreneurship']);
});

test('public profile turning points reference distinct sourced life events of the selected person',()=>{
  const {branches}=careerIndex(selected);
  for(const person of selected.people){
    const ids=data.lifeTurningPoints[person.id];
    assert(ids?.length,person.id);
    assert.equal(new Set(ids).size,ids.length,person.id);
    const events=new Map(recordsForOwner(selected.events,person.id,branches).map(event=>[event.id,event]));
    for(const id of ids){
      const event=events.get(id);
      assert(event?.sourceIds.length,`${person.id} / ${id}`);
      assert(!isPaperEvent(event),id);
      assert.notEqual(event.dateEvidence?.kind,'estimated',id);
    }
  }
});

test('shared facts exist once in the source and reach every view without display merging',()=>{
  for(const fact of sharedEvents){
    assert.equal(catalog.events.filter(event=>event.id===fact.id).length,1,fact.id);
    const record=selected.events.find(event=>event.id===fact.id);
    if(!record)continue;
    assert.equal(data.events.find(event=>event.id===fact.id),record,fact.id+' was rebuilt for display');
    for(const id of [...record.people,...eventOrganizationSubjects(record,index.branches)]){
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

test('new career stories remain in the default timeline with their original dates and sources',()=>{
  const milestones=data.events.filter(globalMilestone);
  const byId=new Map(milestones.map(event=>[event.id,event]));
  for(const story of careerTurningPoints){
    const event=byId.get(story.id);
    assert(event,story.id);
    assert.equal(event.date,story.date);
    assert.deepEqual(event.sourceIds,story.sourceIds);
    assert(!isPaperEvent(event),story.id);
  }
  for(const subject of ['quoc','jeff','discoveryloop'])
    assert.equal(scope([subject],{events:milestones}).nodes.filter(node=>node.record.id==='enr-turning-discovery-loop').length,1,subject);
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
