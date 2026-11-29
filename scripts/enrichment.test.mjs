import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeEnrichment} from '../data/enrichment/merge.mjs';
const paper=(id,title,lane,authors,extra={})=>({id,date:'2020-01-01',precision:'day',lane,type:'research',short:'发表测试研究',title,summary:'测试',sourceIds:[id],paper:{title,authors,selected:false},...extra});
test('shared papers merge by original identifier and retain verified people, affiliations and original date',()=>{
 const base=paper('old','A Study','university',[{name:'José Doe',person:'doe'},{name:'Jane Roe'}],{people:['doe'],date:'2020',precision:'year'});
 const added=paper('new','A study (updated title)','roe',[{name:'Jose Doe'},{name:'Jane Roe',person:'roe'}],{people:['roe'],relatedOrganizations:['lab']});
 const sources={old:{url:'https://arxiv.org/abs/2001.12345'},new:{url:'https://arxiv.org/pdf/2001.12345v2'}};
 const result=mergeEnrichment([base],[added],sources,[{id:'doe'},{id:'roe'}]);
 assert.equal(result.records.length,1);const record=result.records[0];
 assert.equal(record.id,'old');assert.equal(record.date,'2020');assert.equal(record.precision,'year');
 assert.deepEqual(record.people,['doe','roe']);assert.deepEqual(record.relatedOrganizations,['lab']);
 assert.equal(record.paper.authors[0].name,'José Doe');assert.equal(record.paper.authors[1].person,'roe');
 assert.deepEqual(record.sourceIds,['old','new']);assert.equal(result.deduplicated.length,1);
 assert.equal(base.paper.authors[1].person,undefined,'merge must not mutate source records');
});
test('complete bibliography wins over selected author lists while known identities survive',()=>{
 const base=paper('a','Shared work','one',[{name:'One',person:'one'}],{paper:{title:'Shared work',authors:[{name:'One',person:'one'}],selected:true}});
 const extra=paper('b','Shared Work','two',[{name:'One'},{name:'Two',person:'two'},{name:'Three'}]);
 const {records}=mergeEnrichment([base],[extra],{},[{id:'one'},{id:'two'}]);
 assert.equal(records[0].paper.authors.length,3);assert.equal(records[0].paper.selected,false);
 assert.equal(records[0].paper.authors[0].person,'one');assert.deepEqual(records[0].people,['one','two']);
});
test('unrelated narrative records stay distinct and repeated IDs are errors',()=>{
 const event={id:'a',date:'2020',lane:'one',title:'成立公司'};
 assert.equal(mergeEnrichment([event],[{...event,id:'b'}],{},[]).records.length,2);
 assert.throws(()=>mergeEnrichment([event],[event],{},[]),/Duplicate enrichment ID/);
});
test('older technical reports without bibliography merge with a newly imported copy of that paper',()=>{
 const old={id:'luofuli-deepseek-v2',date:'2024-05-07',precision:'day',lane:'deepseek',type:'research',title:'技术报告公开',sourceIds:['report'],people:['luofuli']};
 const fresh=paper('new-report','DeepSeek-V2','liang',[{name:'Wenfeng Liang',person:'liang'}],{sourceIds:['new-report'],relatedOrganizations:['deepseek']});
 const sources={report:{url:'https://arxiv.org/html/2405.04434'},'new-report':{url:'https://arxiv.org/abs/2405.04434v1'}};
 const {records,deduplicated}=mergeEnrichment([old],[fresh],sources,[{id:'liang'},{id:'luofuli'}]);
 assert.equal(records.length,1);assert.equal(deduplicated.length,1);assert.equal(records[0].id,old.id);
 assert(records[0].people.includes('liang'));assert.equal(records[0].paper.title,'DeepSeek-V2');
 const model={...old,id:'independent-model-release',type:'product'};
 assert.equal(mergeEnrichment([model],[fresh],sources,[{id:'liang'}]).records.length,2,'a release and research report remain distinct stages');
});

import * as catalog from '../data/catalog.mjs';
import {baseEvents} from '../data/catalog-facts.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {loadCoverageContext} from './lib/enrichment-coverage.mjs';
import {readFileSync} from 'node:fs';
const baseline=JSON.parse(readFileSync(new URL('../data/enrichment/baseline.json',import.meta.url),'utf8'));

test('the frozen pre-enrichment benchmark remains a consistent historical snapshot',()=>{
 assert.equal(baseline.people.length,49);
 assert.equal(new Set(baseline.organizations.map(subject=>subject.id)).size,30);
 for(const subject of [...baseline.people,...baseline.organizations]){
  // Historical IDs may have been retired by source consolidation. The frozen
  // ranking/counts stay historical instead of becoming a live deduplication map.
  assert.equal(subject.eventIds.length,subject.visible,subject.id);
  assert.equal(new Set(subject.eventIds).size,subject.visible,subject.id);
  assert.equal(subject.uniqueEventIds.length,subject.uniqueSourced,subject.id);
  assert(subject.uniqueEventIds.every(id=>subject.eventIds.includes(id)),subject.id);
  assert(catalog.people.some(person=>person.id===subject.id)||catalog.groups.some(org=>org.id===subject.id),subject.id);
 }
});

test('coverage keeps honest reviewed minimums and documents gaps after institution attribution fixes',()=>{
 const current=loadCoverageContext(curateCatalog(catalog));
 assert.equal(current.data.people.length,49);
 for(const person of baseline.people){
  const count=current.measure(person.id).uniqueSourced;
  assert(count>=(person.id==='alex'?20:30),person.id+': '+count);
 }
 for(const org of baseline.organizations){
  const count=current.measure(org.id).uniqueSourced;
  // Removing alumni moves and former-employer context exposes genuine gaps.
  // Keep the target at 30; do not pad it with other institutions' events.
  // See docs/organization-event-attribution-review.md and the live coverage report.
  const reviewedMinimum={dnnresearch:2,toronto:25,mit:29}[org.id]??30;
  assert(count>=reviewedMinimum,org.id+': '+count);
 }
 const paperTitles=current.data.events.filter(event=>event.paper).map(event=>event.paper.title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,''));
 assert.equal(new Set(paperTitles).size,paperTitles.length,'one formal paper must not be copied for each author');
});

test('the coverage evidence includes old events newly linked to the subject',()=>{
 const report=JSON.parse(readFileSync(new URL('../data/enrichment/coverage.json',import.meta.url),'utf8'));
 const current=loadCoverageContext(curateCatalog(catalog));
 const canonical=id=>{
  const record=current.data.events.find(event=>event.id===id);
  assert(record,'Missing original occurrence or alias: '+id);return record.id;
 };
 const liang=report.people.find(person=>person.id==='liang');
 assert(liang.addedEventIds.includes(canonical('deepseek2')));
 assert(liang.addedEventIds.includes(canonical('luofuli-deepseek-v3')));
 assert(report.people.find(person=>person.id==='shaoqing').addedEventIds.includes(canonical('jiansun-prize')));
 assert.equal(report.summary.peopleMeetingTarget,48);assert.equal(report.summary.organizationsMeetingTarget,27);
 for(const id of ['toronto','mit']){
  const row=report.organizations.find(org=>org.id===id);
  assert.equal(row.uniqueSourced,current.measure(id).uniqueSourced,id);
  assert.equal(row.remaining,30-row.uniqueSourced,id);assert.equal(row.meetsTarget,false,id);
 }
});
