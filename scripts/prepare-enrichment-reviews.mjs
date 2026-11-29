// This is an editorial command, never part of build. It consumes explicit decisions
// already stored on each researched record; it does not infer sentiment or importance.
import {readFileSync,writeFileSync} from 'node:fs';
import * as facts from '../data/catalog-facts.mjs';
import {eventReviewRows} from '../data/event-reviews.mjs';
import {eventReviewFingerprint} from '../data/event-review-schema.mjs';
const prior=new Map(eventReviewRows.map(row=>[row[0],row]));
const base=new Map(facts.baseEvents.map(event=>[event.id,event]));
const allowed=new Set((process.argv.find(arg=>arg.startsWith('--accept-existing='))||'').split('=').slice(1).join('=').split(',').filter(Boolean));
const changes=facts.events.filter(event=>base.has(event.id)&&prior.get(event.id)?.[4]!==eventReviewFingerprint(event));
for(const event of changes){
 const before=base.get(event.id);
 console.log(JSON.stringify({id:event.id,title:event.paper?.title||event.title,
  previousPeople:before.people,people:event.people,previousOrganizations:before.relatedOrganizations,
  organizations:event.relatedOrganizations,sourceIds:event.sourceIds,authorCount:event.paper?.authors.length}));
}
const missing=changes.filter(event=>!allowed.has(event.id));
if(missing.length)throw Error('Inspect verified author/affiliation/source changes, then explicitly accept IDs: '+missing.map(e=>e.id).join(','));
let reviewText=readFileSync(new URL('../data/event-reviews.mjs',import.meta.url),'utf8');
for(const event of changes){
 const old=prior.get(event.id)[4],next=eventReviewFingerprint(event);
 if(!reviewText.includes(old))throw Error('Existing review fingerprint not found: '+event.id);
 reviewText=reviewText.replace(old,next);
}
const rows=facts.events.filter(event=>!base.has(event.id)).map(event=>{
 const {polarity,intensity,reason}=event.emotion||{};
 if(!['positive','neutral','negative'].includes(polarity)||!Number.isInteger(intensity)||!reason?.trim())throw Error('Missing explicit decision: '+event.id);
 if((polarity==='neutral')!==(intensity===0)||intensity<0||intensity>3)throw Error('Invalid explicit emotion: '+event.id);
 if(!(event.spotlight===false||typeof event.spotlight==='string'&&event.spotlight.trim()))throw Error('Missing major/ordinary decision: '+event.id);
 return [event.id,(polarity==='negative'?-1:1)*intensity,event.spotlight,reason,eventReviewFingerprint(event)];
});
writeFileSync(new URL('../data/event-reviews.mjs',import.meta.url),reviewText);
writeFileSync(new URL('../data/enrichment/reviews.mjs',import.meta.url),
 `// Explicit source-backed decisions, reviewed ${facts.meta.researchedOn}. Not generated during build.\n`+
 '// [event id, signed emotion, major headline or false, editorial reason, fact fingerprint]\n'+
 'export const enrichmentReviewRows=[\n'+rows.map(row=>'  '+JSON.stringify(row)+',').join('\n')+'\n];\n');
writeFileSync(new URL('../data/enrichment/deduplication.json',import.meta.url),JSON.stringify(facts.enrichmentDuplicates,null,2)+'\n');
console.log('Prepared explicit review rows:',rows.length,'; merged shared papers:',facts.enrichmentDuplicates.length);
