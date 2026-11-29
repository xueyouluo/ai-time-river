import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as catalog from '../data/catalog.mjs';
import {organizationEventScopes,validateOrganizationEventScopes} from '../data/organization-event-scopes.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {projectCatalogViews} from './lib/view-data.mjs';
import {candleConfig} from '../data/candles.mjs';

const shared=['ages.js','event-dates.js','visuals.js','river/routes.js'].map(name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')).join('\n');
const candles=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const helpers=vm.runInNewContext(shared+'\n'+candles+'\n({careerIndex,recordsForOwner,buildRiverScope,buildRiverCandleStory});');
const selected=curateCatalog(catalog),{viewData:data}=projectCatalogViews(selected);
const index=helpers.careerIndex(data),people=new Map(data.people.map(person=>[person.id,person]));
const eventIds=id=>helpers.recordsForOwner(data.events,id,index.branches).map(e=>e.id);

test('other company founding and product facts never become former employer events',()=>{
  for(const [owner,excluded,events] of [
    ['anthropic','openai',['anthropic-start']],['ssi','openai',['ssi']],
    ['eureka','openai',['karpathy-education']],['thinkingmachines','anthropic',['thinking-machines-launch']],
    ['mistral','deepmind',['mistral-start']],['xiaomi','deepseek',['xiaomi-mimo-v2-flash-report']],
    ['baidu','infoseek',['baidu-founded']],['bytedance','99fang',['bytedance-founded']],
    ['amazon','marianas',['limu-aws']],['meta','google',['enr-llmchina-jia-facebook-entry']],
    ['att','openai',['enr-western-att-ask-launch']],
  ])for(const id of events){assert(eventIds(owner).includes(id),owner+'/'+id);assert(!eventIds(excluded).includes(id),excluded+'/'+id);}
});
test('a confirmed same-period transfer can reach both institutions while the full personal fact stays intact',()=>{
  const original=data.events.find(e=>e.id==='schulman-anthropic');
  assert(eventIds('schulman').includes(original.id));assert(eventIds('anthropic').includes(original.id));assert(eventIds('openai').includes(original.id));
  assert.equal(original.title,'离开 OpenAI，加入 Anthropic');
  for(const change of data.careerChanges){
    const event=data.events.find(e=>e.id===(change.eventId||change.id));if(!event)continue;
    assert(eventIds(change.person).includes(event.id),change.id);
  }
});
test('direct departures, acquisitions and explicit collaborations keep their real institution subjects',()=>{
  for(const [id,owners] of [
    ['altman-leave-2023',['openai']],['hinton-google-end',['google']],['nvidia-dgx-openai',['nvidia','openai']],
    ['hinton-google',['dnnresearch','google']],['deep-rlhf-paper',['openai','deepmind']],
    ['alibaba-m6-paper',['alibaba','tsinghua']],['enr-western-anthropic-google-cloud',['anthropic','google']],
    ['enr-turning-discovery-loop',['discoveryloop','google']],['enr-western-att-ask-launch',['att','microsoft']],
  ])for(const owner of owners)assert(eventIds(owner).includes(id),owner+'/'+id);
});
test('all institution timelines, river scopes and K-line chapters use the same ownership',()=>{
  for(const org of data.groups.filter(g=>g.kind!=='publication')){
    const ids=eventIds(org.id).filter(id=>Number(data.events.find(e=>e.id===id).date.slice(0,4))>=data.meta.coverageStart);
    const river=helpers.buildRiverScope({subjectIds:[org.id],events:data.events,people,...index,meta:data.meta});
    assert.deepEqual(new Set([...river.nodes].map(n=>n.record.id)),new Set([...ids]),org.id);
    if(!ids.length)continue;
    const story=helpers.buildRiverCandleStory(data,{...candleConfig,subject:org.id});
    assert.deepEqual(new Set([...story.chapters].map(c=>c.eventId)),new Set([...ids]),org.id);
  }
});
test('attribution leaves canonical facts, sources, dates and cross-company links untouched',()=>{
  const ssi=data.events.find(e=>e.id==='ssi');assert(ssi.relatedOrganizations.includes('openai'));
  const old=data.events.find(e=>e.id==='anthropic-start');assert(old.relatedOrganizations.includes('openai'));
  for(const scope of Object.values(organizationEventScopes))assert(scope.reason.trim());
  assert.doesNotThrow(()=>validateOrganizationEventScopes(catalog));
  const fixture={...catalog,events:[...catalog.events,{id:'unreviewed-partner-event',lane:'openai',relatedOrganizations:['anthropic']}]};
  assert.throws(()=>validateOrganizationEventScopes(fixture),/Review cross-institution event attribution/);
});
test('future company records cannot inherit a mentioned institution without review',()=>{
  const record={id:'future-company-event',lane:'anthropic',relatedOrganizations:['openai'],date:'2026',people:[]};
  assert.equal(helpers.recordsForOwner([record],'anthropic',index.branches).length,1);
  assert.equal(helpers.recordsForOwner([record],'openai',index.branches).length,0);
});
