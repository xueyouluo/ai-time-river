import assert from 'node:assert/strict';
import {eventReviewFingerprint,validateEventReviews} from '../../data/event-review-schema.mjs';
import {subjectReviewFingerprint} from '../../data/subject-event-review-schema.mjs';
import {resumeSubjectReviewData,validateResumeSubjectReviews} from './resume-subject-reviews.mjs';

export const resumeSchemaVersion=2;
const idPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const types=new Set(['education','work','founding','research','product','award','life','finance']);
// Editing a private preview uses the public data version it was built with.
// Strip its earlier private overlay before merging the latest saved resume.
export function resumePublicSnapshot(snapshot){
  const privatePeople=new Set(snapshot.people.filter(row=>row.visibility==='private').map(row=>row.id));
  const privateGroups=new Set(snapshot.groups.filter(row=>row.visibility==='private').map(row=>row.id));
  const {privateResume,publicDataAsOf,subjectEventReviews,organizationEventScopes,...meta}=snapshot.meta;
  const publicEventIds=new Set(snapshot.events.filter(row=>!privatePeople.has(row.lane)&&!privateGroups.has(row.lane)).map(row=>row.id));
  const publicMap=map=>Object.fromEntries(Object.entries(map||{}).filter(([id])=>publicEventIds.has(id)));
  const reviews=publicMap(subjectEventReviews),scopes=publicMap(organizationEventScopes);
  return {...snapshot,meta:{...meta,asOf:publicDataAsOf||meta.asOf,
    ...(Object.keys(reviews).length?{subjectEventReviews:reviews}:{}),
    ...(Object.keys(scopes).length?{organizationEventScopes:scopes}:{})},
    people:snapshot.people.filter(row=>!privatePeople.has(row.id)),groups:snapshot.groups.filter(row=>!privateGroups.has(row.id)),
    sources:Object.fromEntries(Object.entries(snapshot.sources).filter(([,row])=>row.visibility!=='private')),
    events:snapshot.events.filter(row=>!privatePeople.has(row.lane)&&!privateGroups.has(row.lane)),
    positions:snapshot.positions.filter(row=>!privatePeople.has(row.person)),careerChanges:snapshot.careerChanges.filter(row=>!privatePeople.has(row.person))};
}
const text=(value,label)=>assert(typeof value==='string'&&value.trim(),`Missing ${label}`);
export function validateResumeDate(value){
  assert(typeof value==='string'&&/^\d{4}(-\d{2})?(-\d{2})?$/.test(value),`Invalid resume date: ${value}`);
  const expanded=value.length===4?value+'-01-01':value.length===7?value+'-01':value;
  const date=new Date(expanded+'T00:00:00Z');
  assert(!Number.isNaN(+date)&&date.toISOString().slice(0,10)===expanded,`Invalid resume date: ${value}`);
}
const precision=date=>({4:'year',7:'month',10:'day'})[date.length];
function unique(records,label){
  const ids=new Set();
  for(const record of records){assert(idPattern.test(record.id),`Invalid ${label} ID: ${record.id}`);assert(!ids.has(record.id),`Duplicate ${label} ID: ${record.id}`);ids.add(record.id);}
  return ids;
}

// This is a private extraction contract, not a way to add people to the curated
// public roster. The model proposes editorial choices; it never signs a review.
export function createResumePackage(extraction,{namespace,pageCount,baseCatalog,documentHash=null}){
  assert.equal(extraction.schemaVersion,resumeSchemaVersion,'Unsupported resume schema');
  assert(idPattern.test(namespace),'Invalid private namespace');
  text(extraction.person?.name,'person name');
  if(extraction.person.birthDate!=null)validateResumeDate(extraction.person.birthDate);
  const {organizations,positions,projects,events,careerChanges,undatedRecords,reviews,sources}=extraction;
  for(const [label,value] of Object.entries({organizations,positions,projects,events,careerChanges,undatedRecords,reviews}))assert(Array.isArray(value),`Missing ${label} array`);
  assert(events.length,'Resume has no dated events');
  assert(sources&&typeof sources==='object'&&!Array.isArray(sources),'Missing resume sources');
  const orgIds=unique(organizations,'organization'),eventIds=unique(events,'event');
  unique(positions,'position');unique(careerChanges,'career change');
  const existing=new Map(baseCatalog.groups.map(org=>[org.id,org]));
  const orgMap=new Map(),groups=[];
  for(const org of organizations){
    text(org.name,'organization name');
    if(org.existingId){
      const match=existing.get(org.existingId);
      assert(match&&[match.name,match.label].includes(org.name),`Unconfirmed existing organization match: ${org.name}`);
      orgMap.set(org.id,org.existingId);
    }else{
      const id=namespace+'-org-'+org.id;orgMap.set(org.id,id);
      groups.push({id,name:org.name,label:org.label||org.name,series:2,visibility:'private'});
    }
  }
  const sourceKeys=new Set(Object.keys(sources));assert(sourceKeys.size,'Missing source evidence');
  const sourceId=id=>namespace+'-source-'+id;
  const projectedSources={};
  for(const [id,source] of Object.entries(sources)){
    assert(idPattern.test(id),'Invalid resume source ID');
    assert(Number.isInteger(source.page)&&source.page>=1&&source.page<=pageCount,'Source page outside document');
    text(source.quote,'source quotation');
    projectedSources[sourceId(id)]={title:'本人上传简历 · 第 '+source.page+' 页',publisher:'本人简历',access:'user_document',
      documentId:namespace,page:source.page,quote:source.quote,visibility:'private'};
  }
  function refs(row){
    assert(Array.isArray(row.sourceIds)&&row.sourceIds.length,'Missing sourceIds');
    for(const id of row.sourceIds)assert(sourceKeys.has(id),`Unknown resume source: ${id}`);
    return row.sourceIds.map(sourceId);
  }
  const org=id=>{assert(orgIds.has(id),`Unknown resume organization: ${id}`);return orgMap.get(id);};
  const person=namespace+'-person';
  const facts={people:[{id:person,name:extraction.person.name,label:extraction.person.label||extraction.person.name,
    description:extraction.person.description||'',visibility:'private'}],groups,sources:projectedSources,events:[],positions:[],careerChanges:[]};
  for(const row of events){
    validateResumeDate(row.date);assert.equal(row.precision,precision(row.date),'Date precision mismatch');
    assert(types.has(row.type),`Unsupported event type: ${row.type}`);
    for(const key of ['short','title','summary'])text(row[key],'event '+key);
    assert(!row.lane||row.lane==='self','Resume event must belong to self');
    assert(!row.people||row.people.every(id=>id==='self'),'Other people require explicit identity confirmation');
    const event={id:namespace+'-'+row.id,date:row.date,precision:row.precision,lane:person,type:row.type,
      short:row.short,title:row.title,summary:row.summary,people:[person],
      relatedOrganizations:(row.relatedOrganizations||[]).map(org),sourceIds:refs(row)};
    facts.events.push(event);
  }
  if(extraction.person.birthDate!=null)assert(facts.events.some(event=>event.type==='life'&&event.short==='出生'&&event.date===extraction.person.birthDate),
    'A documented birth date must have a matching sourced birth event');
  for(const row of positions){
    validateResumeDate(row.start);text(row.role,'position role');
    assert(typeof row.ongoing==='boolean','Missing explicit ongoing status');
    if(row.end===null)assert(row.ongoing,'Unknown-ended positions must stay in undatedRecords unless explicitly ongoing');
    else{validateResumeDate(row.end);assert(!row.ongoing,'Ongoing position cannot have a factual end');assert(row.start<=row.end||row.start.startsWith(row.end+'-'),'Position ends before it begins');}
    facts.positions.push({id:namespace+'-'+row.id,person,org:org(row.org),start:row.start,end:row.end,
      ongoing:row.ongoing,role:row.role,sourceIds:refs(row)});
  }
  for(const row of careerChanges){
    assert(eventIds.has(row.eventId),`Unknown career event: ${row.eventId}`);
    assert(['move','parallel','resume','join'].includes(row.kind),'Invalid career change kind');
    validateResumeDate(row.date);
    const event=facts.events.find(e=>e.id===namespace+'-'+row.eventId);
    assert(event.date.startsWith(row.date)||row.date.startsWith(event.date),'Career change date differs from event');
    assert(row.from!==row.to,'Career change must use different organizations');
    if(row.left){validateResumeDate(row.left);assert(row.left<=row.date||row.left.startsWith(row.date+'-'),'Departure after arrival');}
    facts.careerChanges.push({id:namespace+'-'+row.id,eventId:event.id,person,from:org(row.from),to:org(row.to),
      date:row.date,kind:row.kind,short:event.short,title:event.title,summary:event.summary,sourceIds:refs(row),...(row.left?{left:row.left}:{})});
  }
  const rows=reviews.map(row=>{
    assert(eventIds.has(row.eventId),`Unknown reviewed event: ${row.eventId}`);
    return [namespace+'-'+row.eventId,row.score,row.spotlight,row.reason,eventReviewFingerprint(facts.events.find(e=>e.id===namespace+'-'+row.eventId))];
  });
  validateEventReviews(facts.events,rows);
  const pending=undatedRecords.map(row=>{
    text(row.title,'undated title');text(row.reason,'undated reason');
    assert(!row.date&&!row.start&&!row.end,'A pending undated record must not acquire inherited dates');
    return {title:row.title,summary:row.summary||'',reason:row.reason,...(row.org?{org:org(row.org)}:{}),sourceIds:refs(row)};
  });
  const contentAsOf=extraction.document?.contentAsOf??null;if(contentAsOf)validateResumeDate(contentAsOf);
  unique(projects,'project');
  const projectFacts=projects.map(row=>{
    text(row.title,'project title');assert(typeof row.ongoing==='boolean','Missing project ongoing status');
    if(row.start)validateResumeDate(row.start);
    if(row.end){validateResumeDate(row.end);assert(row.start&&row.start<=row.end,'Invalid project interval');}
    assert(!row.ongoing||row.start&&row.end===null,'Ongoing project needs a start and null end');
    assert(row.start||row.end===null&&!row.ongoing,'Undated project must stay unknown');
    return {id:namespace+'-'+row.id,title:row.title,org:org(row.org),start:row.start??null,end:row.end??null,ongoing:row.ongoing,
      requirements:row.requirements||[],achievements:row.achievements||[],sourceIds:refs(row)};
  });
  const pack={schemaVersion:resumeSchemaVersion,visibility:'private',reviewStatus:'ai_suggested',namespace,
    document:{title:extraction.document?.title||'本人上传简历',contentAsOf,pageCount,sha256:documentHash},
    facts,projects:projectFacts,eventReviewRows:rows,undatedRecords:pending,warnings:extraction.warnings||[]};
  assert(extraction.subjectReviews===undefined||Array.isArray(extraction.subjectReviews),'subjectReviews 需要是数组');
  const reviewData=resumeSubjectReviewData(baseCatalog,pack),subjects=new Map(reviewData.groups.map(g=>[g.id,g]));
  pack.subjectReviewRows=(extraction.subjectReviews||[]).map(row=>{
    assert(eventIds.has(row.eventId),'机构判断引用了未知事件：'+row.eventId);
    const subjectId=org(row.subjectId),event=facts.events.find(e=>e.id===namespace+'-'+row.eventId);
    return [event.id,subjectId,row.score,row.reason,row.title,subjectReviewFingerprint(event,subjects.get(subjectId),reviewData)];
  });
  validateResumeSubjectReviews(baseCatalog,pack);
  return pack;
}

export function mergeResumeCatalog(base,pack){
  assert.equal(pack.schemaVersion,resumeSchemaVersion);assert.equal(pack.visibility,'private');
  assert(['ai_suggested','user_confirmed'].includes(pack.reviewStatus),'Invalid private review status');
  validateEventReviews(pack.facts.events,pack.eventReviewRows);
  const facts=pack.facts,derived=pack.earlyLife?.enabled?pack.earlyLife.events:[],derivedReviews=pack.earlyLife?.enabled?pack.earlyLife.eventReviewRows:[];
  const subjectViews=validateResumeSubjectReviews(base,pack);
  const allEvents=[...facts.events,...derived],allReviews=[...pack.eventReviewRows,...derivedReviews];
  const births=allEvents.filter(event=>event.type==='life'&&event.short==='出生');
  const confirmedBirths=births.filter(event=>event.dateEvidence?.kind!=='estimated');
  const birth=(confirmedBirths.length?confirmedBirths:births).reduce((best,event)=>!best||event.date.length>best.date.length?event:best,null);
  const firstPersonal=birth||[...allEvents].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))[0];
  const timelineStart=firstPersonal?{date:firstPersonal.date,eventId:firstPersonal.id,
    kind:birth?(birth.dateEvidence?.kind==='estimated'?'estimated_birth':'birth'):'first_event'}:null;
  const latest=allEvents.reduce((last,event)=>event.date>last?event.date:last,base.meta.asOf);
  const through=latest.length===4?latest+'-12-31':latest.length===7?new Date(Date.UTC(Number(latest.slice(0,4)),Number(latest.slice(5,7)),0)).toISOString().slice(0,10):latest;
  const earliest=Math.min(base.meta.coverageStart,...allEvents.map(event=>Number(event.date.slice(0,4))));
  const displayMeta={...base.meta,publicDataAsOf:base.meta.publicDataAsOf||base.meta.asOf,coverageStart:earliest,
    displayStart:Math.min(base.meta.displayStart,...allEvents.map(event=>Number(event.date.slice(0,4)))),coverageEnd:Number(through.slice(0,4)),asOf:through};
  validateEventReviews(allEvents,allReviews);
  for(const event of derived){
    assert.equal(event.dateEvidence?.kind,'estimated','Early-life nodes must remain estimates');
    assert(event.dateEvidence.anchorIds.every(id=>facts.events.some(anchor=>anchor.id===id&&anchor.lane===event.lane&&anchor.dateEvidence?.kind!=='estimated')),'Invalid early-life estimate anchor');
  }
  const allIds=new Set([...base.people,...base.groups,...base.events].map(item=>item.id));
  for(const row of [...facts.people,...facts.groups,...allEvents]){assert(!allIds.has(row.id),`Private catalog ID collision: ${row.id}`);allIds.add(row.id);}
  for(const id of Object.keys(facts.sources))assert(!Object.hasOwn(base.sources,id),'Private source ID collision');
  const personIds=new Set(facts.people.map(p=>p.id)),orgIds=new Set([...base.groups,...facts.groups].map(g=>g.id));
  const hasSources=row=>{
    assert(Array.isArray(row.sourceIds)&&row.sourceIds.length,'Missing private sourceIds');
    for(const id of row.sourceIds)assert(Object.hasOwn(facts.sources,id),`Unknown private source: ${id}`);
  };
  for(const source of Object.values(facts.sources)){
    assert(['user_document','user_input'].includes(source.access));assert.equal(source.visibility,'private');
    if(source.access==='user_document')assert(Number.isInteger(source.page)&&source.page>=1&&source.page<=pack.document.pageCount,'Invalid private source page');
    text(source.quote,'private source quotation');
  }
  const reviews=new Map(allReviews.map(row=>[row[0],row]));
  const events=allEvents.map(record=>{
    validateResumeDate(record.date);assert(record.date>=String(displayMeta.coverageStart)&&record.date<=displayMeta.asOf,'Resume event outside current display range');
    assert.equal(record.precision,precision(record.date),'Private event precision mismatch');
    assert(personIds.has(record.lane),'Unknown private event person');hasSources(record);
    for(const id of record.relatedOrganizations||[])assert(orgIds.has(id),'Unknown private event organization');
    const [,score,spotlight,reason]=reviews.get(record.id);
    return {...record,emotion:{polarity:score>0?'positive':score<0?'negative':'neutral',intensity:Math.abs(score),reason},spotlight};
  });
  // The factual end remains null in the saved package. This separate display
  // projection clips an open interval to the chart boundary, never a departure.
  const positions=facts.positions.map(role=>{
    assert(personIds.has(role.person)&&orgIds.has(role.org),'Unknown private position owner');
    validateResumeDate(role.start);hasSources(role);
    if(role.end!==null)return {...role};
    assert(role.ongoing,'An unknown end cannot be projected as ongoing');
    const end=pack.document.contentAsOf||displayMeta.asOf;
    assert(role.start<=end,'Ongoing role begins after projection end');
    return {...role,end,sourceEnd:null,endIsDisplayBoundary:true,
      endLabel:pack.document.contentAsOf?'至今（资料截至 '+pack.document.contentAsOf+'）':'至今（简历表述，资料更新时间待确认）'};
  });
  // A personally linked school belongs on its admission node even when the
  // resume has no complete school interval. Project only that event's date
  // range; never infer a graduation date or continuous attendance from it.
  const window=date=>[date.length===4?date+'-01-01':date.length===7?date+'-01':date,
    date.length===4?date+'-12-31':date.length===7?new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7)),0)).toISOString().slice(0,10):date];
  for(const event of events){
    if(!event.userEdited||event.type!=='education'||!event.relatedOrganizations?.length||
      !(event.educationStage||/入学|就读|入读|开始.+学习|进入.+学习/.test(event.short+' '+event.title)))continue;
    const [start,end]=window(event.date);
    for(const org of event.relatedOrganizations){
      if(positions.some(role=>role.person===event.lane&&role.org===org&&window(role.start)[0]<=end&&window(role.end)[1]>=start))continue;
      positions.push({id:event.id+'-node-school-'+org,person:event.lane,org,start:event.date,end:event.date,
        role:event.short+' · 事件关联学校，完整就读区间待补',sourceIds:[...event.sourceIds],visibility:'private',
        displayFromEvent:event.id,eventAffiliation:true,endIsDisplayBoundary:true,sourceEnd:null,
        endLabel:event.date+'（仅此事件的时间范围）'});
    }
  }
  return {...base,meta:{...displayMeta,organizationEventScopes:subjectViews.scopes,
    subjectEventReviews:{...base.meta.subjectEventReviews,...subjectViews.reviews},privateResume:{personIds:facts.people.map(p=>p.id),reviewStatus:pack.reviewStatus,
    timelineStart,
    contentAsOf:pack.document.contentAsOf,estimatedEarlyLifeCount:derived.length,notice:pack.reviewStatus==='user_confirmed'?'私人简历预览 · 本人已确认加入；涨跌为叙事示意':'私人简历预览 · AI 叙事建议尚待本人确认；涨跌为叙事示意'}},
    people:[...base.people,...facts.people],groups:[...base.groups,...facts.groups],sources:{...base.sources,...facts.sources},
    events:[...base.events,...events],positions:[...base.positions,...positions],careerChanges:[...base.careerChanges,...facts.careerChanges]};
}
