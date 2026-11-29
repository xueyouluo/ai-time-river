import assert from 'node:assert/strict';
import {subjectReviewFingerprint,indexSubjectEventReviews} from '../../data/subject-event-review-schema.mjs';

// A private import may supply institutional judgments, but may never replace a
// public event's review. Missing judgments remain explicitly neutral at runtime.
export function resumeSubjectReviewData(base,pack){
  const f=pack.facts,scopes={};
  for(const event of f.events){
    const subjects=new Set(event.relatedOrganizations||[]);
    for(const change of f.careerChanges.filter(c=>c.eventId===event.id)){
      subjects.add(change.to);
      if(change.left===change.date)subjects.add(change.from);
      else if(change.left)subjects.delete(change.from);
    }
    scopes[event.id]={subjects:[...subjects]};
  }
  return {...base,meta:{...base.meta,organizationEventScopes:{...base.meta?.organizationEventScopes,...scopes}},
    people:[...base.people||[],...f.people],groups:[...base.groups,...f.groups],
    events:f.events,positions:f.positions,careerChanges:f.careerChanges};
}

export function validateResumeSubjectReviews(base,pack){
  const rows=pack.subjectReviewRows||[];
  assert(Array.isArray(rows)&&rows.length<=5000,'机构视角判断最多 5000 条');
  const data=resumeSubjectReviewData(base,pack),events=new Map(pack.facts.events.map(e=>[e.id,e]));
  const groups=new Map(data.groups.map(g=>[g.id,g])),seen=new Set();
  for(const row of rows){
    assert(Array.isArray(row)&&row.length===6,'机构视角判断格式不正确');
    const [eventId,subjectId,score,reason,title,fingerprint]=row,key=eventId+'|'+subjectId;
    const event=events.get(eventId),subject=groups.get(subjectId);
    assert(event&&subject&&data.meta.organizationEventScopes[eventId].subjects.includes(subjectId),'机构判断只能引用本人的事件及实际关联机构：'+key);
    assert(!seen.has(key),'重复的机构视角判断：'+key);seen.add(key);
    assert(Number.isInteger(score)&&score>=-3&&score<=3,'机构分值须为 -3 到 3 的整数：'+key);
    assert(typeof reason==='string'&&reason.trim()&&reason.length<=800,'机构判断需填写理由（最多 800 字）：'+key);
    assert(typeof title==='string'&&title.trim()&&title.length<=160,'机构事实标题需为 1—160 字：'+key);
    assert.equal(fingerprint,subjectReviewFingerprint(event,subject,data),'机构视角依据已变化，请重新核对：'+key);
    if(event.dateEvidence?.kind==='estimated'||event.type==='life'&&event.short==='出生')assert.equal(score,0,'出生及推算节点的机构判断须为中性');
  }
  return {scopes:data.meta.organizationEventScopes,reviews:indexSubjectEventReviews(rows)};
}

// Source/provenance changes made by the editor when confirming a personal score
// are not new institutional facts. Other factual or role changes invalidate the
// affected institutional judgment rather than silently reusing its old score.
export function refreshResumeSubjectReviews(before,after,base){
  if(!before.subjectReviewRows)return after;
  const oldData=resumeSubjectReviewData(base,before),newData=resumeSubjectReviewData(base,after);
  const oldEvents=new Map(before.facts.events.map(e=>[e.id,e])),newEvents=new Map(after.facts.events.map(e=>[e.id,e]));
  const groups=new Map(newData.groups.map(g=>[g.id,g]));
  const context=(event,subject,data)=>{
    const {sourceIds,originalSourceIds,userEdited,editedOn,...fact}=event;
    return subjectReviewFingerprint(fact,subject,data);
  };
  after.subjectReviewRows=before.subjectReviewRows.flatMap(row=>{
    const [id,subjectId]=row,old=oldEvents.get(id),event=newEvents.get(id),subject=groups.get(subjectId);
    if(!old||!event||!subject||!newData.meta.organizationEventScopes[id].subjects.includes(subjectId))return [];
    if(context(old,subject,oldData)!==context(event,subject,newData))return [];
    return [[...row.slice(0,5),subjectReviewFingerprint(event,subject,newData)]];
  });
  return after;
}
