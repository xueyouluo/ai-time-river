import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {eventReviewFingerprint} from './event-review-schema.mjs';

export function subjectReviewPairs(data){
  const people=new Map(data.people.map(person=>[person.id,person]));
  const institutions=new Map(data.groups.filter(org=>org.kind!=='publication').map(org=>[org.id,org]));
  const changes=new Map();
  for(const change of data.careerChanges){const id=change.eventId||change.id;if(!changes.has(id))changes.set(id,[]);changes.get(id).push(change);}
  const pairs=new Map();
  for(const event of data.events){
    const ids=new Set([event.lane,...event.people||[],...(event.participants||[]).map(member=>member.person)].filter(id=>people.has(id)));
    const scope=data.meta.organizationEventScopes?.[event.id];
    const related=scope?scope.subjects:institutions.has(event.lane)?[event.lane]:changes.has(event.id)?changes.get(event.id).map(change=>change.to):event.relatedOrganizations||[];
    for(const id of [event.lane,...related])if(institutions.has(id))ids.add(id);
    for(const id of ids)pairs.set(event.id+'|'+id,{event,subject:people.get(id)||institutions.get(id),kind:people.has(id)?'person':'organization'});
  }
  return pairs;
}

export function subjectReviewFingerprint(event,subject,data){
  const people=new Set([event.lane,...event.people||[],...(event.participants||[]).map(member=>member.person)]);
  const institutions=new Set([event.lane,...event.relatedOrganizations||[]]);
  const changes=data.careerChanges.filter(change=>(change.eventId||change.id)===event.id);
  for(const change of changes){people.add(change.person);institutions.add(change.from);institutions.add(change.to);}
  const roles=data.positions.filter(role=>people.has(role.person)&&role.org===subject.id||role.person===subject.id&&institutions.has(role.org))
    .map(({person,org,start,end,role})=>({person,org,start,end,role}));
  return createHash('sha256').update(JSON.stringify({fact:eventReviewFingerprint(event),subject:{id:subject.id,name:subject.name},changes,roles})).digest('hex').slice(0,24);
}

export function validateSubjectEventReviews(data,rows){
  const pairs=subjectReviewPairs(data),seen=new Set();
  for(const row of rows){
    assert(Array.isArray(row)&&row.length===6,'Invalid subject-event review row');
    const [eventId,subjectId,score,reason,title,fingerprint]=row,key=eventId+'|'+subjectId,pair=pairs.get(key);
    assert(pair,'Orphan subject-event review: '+key);assert(!seen.has(key),'Duplicate subject-event review: '+key);seen.add(key);
    assert(Number.isInteger(score)&&score>=-3&&score<=3,'Invalid subject score: '+key);
    assert(typeof reason==='string'&&reason.trim()&&reason.length<=800,'Missing subject reasoning: '+key);
    assert(typeof title==='string'&&title.trim()&&title.length<=160,'Missing subject event title: '+key);
    assert.equal(fingerprint,subjectReviewFingerprint(pair.event,pair.subject,data),'Subject facts or employment context changed; re-review: '+key);
    if(pair.event.dateEvidence?.kind==='estimated'||pair.event.type==='life'&&pair.event.short==='出生')assert.equal(score,0,'Birth and estimates must remain neutral: '+key);
  }
  for(const [key,{event,subject,kind}] of pairs)if(event.lane!==subject.id||kind==='organization')assert(seen.has(key),'Missing independent subject review: '+key);
  const independent=[...pairs.values()].filter(({event,subject})=>event.lane!==subject.id).length;
  return {totalPairs:pairs.size,perspectiveReviews:seen.size,independent,canonical:pairs.size-independent,retainedCanonical:pairs.size-seen.size};
}

export function indexSubjectEventReviews(rows){
  const index={};
  for(const [eventId,subjectId,score,reason,title] of rows){index[eventId]||={};index[eventId][subjectId]={score,reason,title};}
  return index;
}
