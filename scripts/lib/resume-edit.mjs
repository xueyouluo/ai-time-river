import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {validateResumeDate,mergeResumeCatalog} from './resume-catalog.mjs';
import {eventReviewFingerprint,validateEventReviews} from '../../data/event-review-schema.mjs';
import {addResumeEarlyLife} from './resume-early-life.mjs';
import {validateResumeSubjectReviews,refreshResumeSubjectReviews} from './resume-subject-reviews.mjs';

const types=new Set(['life','education','work','research','product','founding','award','finance']);
const trim=value=>String(value??'').trim();
const precision=date=>({4:'year',7:'month',10:'day'})[date.length];
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});
const uid=pack=>pack.namespace+'-manual-'+randomUUID();
const stage=event=>event.type==='life'&&event.short==='出生'?'birth':event.educationStage||event.id.match(/-estimated-(primary|middle|high)$/)?.[1];
const removeRow=(rows,id)=>rows.filter(row=>row[0]!==id);

export function editableResume(pack){
  const rows=new Map([...pack.eventReviewRows,...pack.earlyLife?.eventReviewRows||[]].map(row=>[row[0],row]));
  return [...pack.facts.events.map(e=>({...e,origin:e.userEdited?'user':'extracted'})),
    ...(pack.earlyLife?.events||[]).map(e=>({...e,origin:e.userEdited?'user-estimate':'estimated'})),
    ...pack.undatedRecords.map((e,i)=>({...e,id:e.id||pack.namespace+'-pending-'+i,type:e.type||'work',date:'',short:e.short||e.title,
      summary:e.summary||'',relatedOrganizations:e.org?[e.org]:[],origin:'undated'}))]
    .map(e=>({...e,score:rows.get(e.id)?.[1]??0,spotlight:rows.get(e.id)?.[2]??false,reviewReason:rows.get(e.id)?.[3]||''}))
    .sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||a.id.localeCompare(b.id));
}

export function refreshResumeEarlyLife(pack){
  if(!pack.earlyLife?.enabled)return pack;
  const previous=pack.earlyLife;
  const refreshed=addResumeEarlyLife(pack,{reviewedOn:today(),schoolSystem:previous.schoolSystem});
  const suppressed=new Set(previous.suppressedStages||[]),manual=new Set(previous.manualEventIds||[]);
  const retained=previous.events.filter(e=>manual.has(e.id)&&!suppressed.has(stage(e))&&
    e.dateEvidence?.anchorIds.every(id=>pack.facts.events.some(anchor=>anchor.id===id)));
  const retainedIds=new Set(retained.map(e=>e.id));
  const generated=refreshed.earlyLife.events.filter(e=>!suppressed.has(stage(e))&&!retainedIds.has(e.id));
  const ids=new Set([...retained,...generated].map(e=>e.id));
  return {...refreshed,earlyLife:{...refreshed.earlyLife,events:[...generated,...retained],
    eventReviewRows:[...refreshed.earlyLife.eventReviewRows.filter(row=>ids.has(row[0])&&!retainedIds.has(row[0])),
      ...previous.eventReviewRows.filter(row=>retainedIds.has(row[0]))],suppressedStages:[...suppressed],manualEventIds:retained.map(e=>e.id)}};
}

function synchronizeBoundaries(pack,old,event){
  if(!old)return;
  const changes=pack.facts.careerChanges.filter(c=>c.eventId===old.id);
  for(const change of changes){
    const oldDate=change.date;change.date=event.date;
    if(change.left===oldDate)change.left=event.date;
    for(const position of pack.facts.positions){
      if(position.person!==event.lane)continue;
      if(position.org===change.to&&position.start===oldDate)position.start=event.date;
      if(position.org===change.from&&position.end===oldDate)position.end=event.date;
    }
  }
  const project=pack.projects.find(p=>p.start===old.date&&old.relatedOrganizations?.includes(p.org)&&
    (old.title.includes(p.title)||old.id.includes(p.id.replace(pack.namespace+'-',''))));
  if(project){project.start=event.date;return;}
  if(!changes.length&&/入学|开始本科|开始研究生|进入.+学习|入职|加入/.test(old.short+' '+old.title)){
    for(const position of pack.facts.positions)if(position.person===event.lane&&old.relatedOrganizations?.includes(position.org)&&position.start===old.date){
      const org=event.relatedOrganizations?.length===1?event.relatedOrganizations[0]:position.org;
      if(position.start===event.date&&position.org===org)continue;
      position.start=event.date;position.org=org;position.originalSourceIds||=position.sourceIds;
      position.sourceIds=[...event.sourceIds];position.userEdited=true;
    }
  }
}

// One user action validates a complete private package before any file changes.
export function applyResumeOperation(original,operation,base){
  validateEventReviews(original.facts.events,original.eventReviewRows);
  validateResumeSubjectReviews(base,original);
  const pack=structuredClone(original),date=today(),person=pack.facts.people[0].id;
  pack.undatedRecords=pack.undatedRecords.map((row,i)=>({...row,id:row.id||pack.namespace+'-pending-'+i}));
  const records=editableResume(pack),old=records.find(r=>r.id===operation.id);
  const oldFacts=pack.facts.events.find(r=>r.id===operation.id);
  const oldDerived=pack.earlyLife?.events.find(r=>r.id===operation.id);
  const knownOrgs=new Set([...base.groups,...pack.facts.groups].map(org=>org.id));
  function source(quote){
    const id=uid(pack)+'-source';pack.facts.sources[id]={title:'本人补充 · '+date,publisher:'本人补充',access:'user_input',visibility:'private',quote,editedOn:date};return id;
  }
  function detach(id){
    pack.facts.events=pack.facts.events.filter(e=>e.id!==id);pack.eventReviewRows=removeRow(pack.eventReviewRows,id);
    pack.facts.careerChanges=pack.facts.careerChanges.filter(c=>c.eventId!==id);
    pack.undatedRecords=pack.undatedRecords.filter(e=>e.id!==id);
    if(pack.earlyLife){pack.earlyLife.events=pack.earlyLife.events.filter(e=>e.id!==id);pack.earlyLife.eventReviewRows=removeRow(pack.earlyLife.eventReviewRows,id);}
  }
  function suppress(event){
    if(!pack.earlyLife)return;
    const key=stage(event);if(key)pack.earlyLife.suppressedStages=[...new Set([...pack.earlyLife.suppressedStages||[],key])];
  }
  let label;
  if(operation.kind==='delete-event'){
    assert(old,'找不到这条事件，请刷新后重试');suppress(old);detach(old.id);label='删除事件：'+old.title;
  }else if(operation.kind==='save-event'){
    const data=operation.data;assert(data&&typeof data==='object','缺少事件内容');
    if(operation.id)assert(old,'这条事件已被删除，请刷新后重试');
    let title=trim(data.title),summary=trim(data.summary)||title;
    const when=trim(data.date);
    // A content-only edit keeps the estimate. Entering a different date is a
    // direct personal correction; the UI needs no extra confirmation checkbox.
    const estimated=typeof data.estimated==='boolean'?data.estimated:old?.dateEvidence?.kind==='estimated'&&when===old.date;
    if(oldDerived&&!estimated){
      title=title.replace(/（估计）|\(估计\)/g,'').trim();
      if(summary===oldDerived.summary)summary='本人填写的'+(oldDerived.short==='出生'?'出生':'入学')+'时间。';
    }
    assert(title&&title.length<=300,'请输入事件名称（最多 300 字）');assert(summary.length<=6000,'事件说明最多 6000 字');
    assert(types.has(data.type),'请选择有效的事件类型');
    if(when)validateResumeDate(when);
    if(estimated)assert(/^\d{4}$/.test(when),'推算时间请只填写年份，例如 1990');
    const score=Number(data.score);assert(Number.isInteger(score)&&score>=-3&&score<=3,'请选择 K 线表现');
    const spotlight=data.highlight?trim(data.spotlight):false;
    assert(spotlight===false||spotlight&&spotlight.length<=60,'突出标题应为 1 到 60 字');
    let organizations=[];
    if(data.organizationName&&trim(data.organizationName)){
      const name=trim(data.organizationName);assert(name.length<=100,'机构名称最多 100 字');
      const existing=[...base.groups,...pack.facts.groups].find(org=>org.name===name);
      const id=existing?.id||uid(pack)+'-org';
      if(!existing)pack.facts.groups.push({id,name,label:name,series:2,visibility:'private'});
      organizations=[id];knownOrgs.add(id);
    }else if(data.org){assert(knownOrgs.has(data.org),'请选择已有机构，或填写新机构名称');organizations=[data.org];}
    const linkedChange=pack.facts.careerChanges.find(change=>change.eventId===old?.id);
    if(linkedChange){
      assert(!data.organizationName&&(!data.org||data.org===linkedChange.to),'职业转向的机构关联请保留原值，或另行新增事件');
      organizations=[...new Set([linkedChange.from,linkedChange.to])];
    }
    const id=old?.id||uid(pack),src=source((when||'时间待补充')+' · '+title+'；'+summary);
    const provenance={userEdited:true,editedOn:date,...(old?{originalSourceIds:old.originalSourceIds||old.sourceIds}:{} )};
    if(!when){
      if(old)suppress(old);detach(id);
      pack.undatedRecords.push({id,title,summary,short:trim(data.short)||title,type:data.type,reason:'本人保留事件，时间待补充',sourceIds:[src],...(organizations[0]?{org:organizations[0]}:{}),...provenance});
    }else{
      const record={id,date:when,precision:precision(when),lane:person,type:data.type,short:trim(data.short)||(old?.title===title?old.short:title),
        title,summary,people:[person],relatedOrganizations:organizations,sourceIds:[src],...provenance};
      if(oldDerived&&!estimated)record.short=record.short.replace(/（估计）|\(估计\)/g,'').trim();
      if(data.type==='life'&&(old?.short==='出生'||/出生/.test(title)))record.short='出生';
      if(estimated){
        const previous=oldDerived?.dateEvidence||oldFacts?.dateEvidence;
        assert(previous?.anchorIds?.length,'新事件请填写本人确认的时间；已有推算节点可以继续保留估计');
        const year=Number(when),isBirth=record.short==='出生';
        record.dateEvidence={...previous,estimateType:isBirth?'birth':'education',rangeStart:when===old.date?previous.rangeStart:String(year-2),rangeEnd:when===old.date?previous.rangeEnd:String(year+2),
          basis:when===old.date?previous.basis:'本人于 '+date+' 调整为约 '+when+' 年；原推算依据：'+previous.basis,sourceIds:[src],reviewedOn:date};
        if(oldDerived?.educationStage)record.educationStage=oldDerived.educationStage;
      }
      const reason='本人于 '+date+' 在编辑页确认此事件的日期、内容与 K 线表现；'+(spotlight===false?'普通展示。':'突出标题：'+spotlight+'。');
      const row=[id,score,spotlight,reason,eventReviewFingerprint(record)];
      if(oldFacts&&data.syncInterval!==false)synchronizeBoundaries(pack,oldFacts,record);
      if(oldDerived&&estimated){
        pack.earlyLife.events=pack.earlyLife.events.filter(e=>e.id!==id);pack.earlyLife.events.push(record);
        pack.earlyLife.eventReviewRows=removeRow(pack.earlyLife.eventReviewRows,id);pack.earlyLife.eventReviewRows.push(row);
        pack.earlyLife.manualEventIds=[...new Set([...pack.earlyLife.manualEventIds||[],id])];
      }else{
        if(oldDerived)suppress(oldDerived);
        pack.facts.events=pack.facts.events.filter(e=>e.id!==id);pack.facts.events.push(record);
        pack.eventReviewRows=removeRow(pack.eventReviewRows,id);pack.eventReviewRows.push(row);
        pack.undatedRecords=pack.undatedRecords.filter(e=>e.id!==id);
      }
    }
    label=(old?'修改':'新增')+'事件：'+title;
  }else if(operation.kind==='save-position'){
    const data=operation.data,previous=pack.facts.positions.find(p=>p.id===operation.id);
    if(operation.id)assert(previous,'找不到这段履历');
    assert(knownOrgs.has(data.org),'请选择学校或机构');
    validateResumeDate(data.start);if(!data.ongoing)validateResumeDate(data.end);
    const role=trim(data.role);assert(role&&role.length<=300,'请填写学历、专业或职位');
    const orgName=[...base.groups,...pack.facts.groups].find(org=>org.id===data.org).name;
    const id=previous?.id||uid(pack),src=source(`${data.start}—${data.ongoing?'至今':data.end} ${orgName} · ${role}`);
    const record={id,person,org:data.org,start:data.start,end:data.ongoing?null:data.end,ongoing:!!data.ongoing,role,sourceIds:[src],userEdited:true};
    pack.facts.positions=pack.facts.positions.filter(p=>p.id!==id);pack.facts.positions.push(record);
    // Editing a boundary also updates an existing start/transfer node, never a project.
    if(previous&&(previous.start!==record.start||previous.org!==record.org)&&data.syncEvent!==false){
      for(const event of pack.facts.events){
        if(event.date!==previous.start||!event.relatedOrganizations?.includes(previous.org)||!/入学|开始本科|开始研究生|进入.+学习|入职|加入/.test(event.short+' '+event.title))continue;
        event.date=record.start;event.precision=precision(record.start);event.originalSourceIds||=event.sourceIds;event.sourceIds=[src];event.userEdited=true;
        if(previous.org!==record.org){
          const oldName=[...base.groups,...pack.facts.groups].find(org=>org.id===previous.org).name;
          event.relatedOrganizations=event.relatedOrganizations.map(id=>id===previous.org?record.org:id);
          for(const field of ['title','short','summary'])event[field]=event[field].replaceAll(oldName,orgName);
        }
        const row=pack.eventReviewRows.find(r=>r[0]===event.id);row[3]='本人修改了对应履历开始时间，并确认原叙事展示设置。';row[4]=eventReviewFingerprint(event);
        for(const change of pack.facts.careerChanges.filter(c=>c.eventId===event.id&&c.to===previous.org)){
          const before=change.date;change.date=record.start;change.to=record.org;if(change.left===before)change.left=record.start;
          for(const position of pack.facts.positions)if(position.org===change.from&&position.end===before)position.end=record.start;
        }
      }
      if(previous.org!==record.org)for(const change of pack.facts.careerChanges.filter(c=>c.from===previous.org&&c.left===previous.end)){
        change.from=record.org;
        const event=pack.facts.events.find(e=>e.id===change.eventId),oldName=[...base.groups,...pack.facts.groups].find(org=>org.id===previous.org).name;
        event.relatedOrganizations=event.relatedOrganizations.map(id=>id===previous.org?record.org:id);
        for(const field of ['title','short','summary'])event[field]=event[field].replaceAll(oldName,orgName);
        event.originalSourceIds||=event.sourceIds;event.sourceIds=[...event.sourceIds,src];event.userEdited=true;
        const row=pack.eventReviewRows.find(row=>row[0]===event.id);row[3]='本人修改了对应任职机构，并确认原叙事展示设置。';row[4]=eventReviewFingerprint(event);
      }
    }
    if(previous&&previous.end!==record.end&&data.syncEvent!==false){
      for(const change of pack.facts.careerChanges.filter(c=>c.person===person&&c.from===record.org&&c.date>=previous.start&&(!previous.end||c.date<=previous.end))){
        const event=pack.facts.events.find(e=>e.id===change.eventId);
        const definiteOverlap=record.ongoing||record.end>change.date&&!record.end.startsWith(change.date+'-');
        if(definiteOverlap){
          change.kind='parallel';delete change.left;
          const destination=[...base.groups,...pack.facts.groups].find(o=>o.id===change.to).name;
          event.title='加入'+destination+'，与'+orgName+'并行任职';event.short='开始并行任职';
        }else{change.left=record.end;if(change.kind==='parallel')change.kind='move';}
        event.originalSourceIds||=event.sourceIds;event.sourceIds=[...new Set([...event.sourceIds,src])];event.userEdited=true;
        event.summary=event.summary+' 本人将此前任职区间的结束调整为'+(record.ongoing?'至今':record.end)+'。';
        const row=pack.eventReviewRows.find(r=>r[0]===event.id);row[3]='本人修改了任职结束时间，确认相应职业流转与原叙事展示设置。';row[4]=eventReviewFingerprint(event);
      }
    }
    label=(previous?'修改':'新增')+'履历：'+role;
  }else if(operation.kind==='delete-position'){
    const previous=pack.facts.positions.find(p=>p.id===operation.id);assert(previous,'找不到这段履历');
    pack.facts.positions=pack.facts.positions.filter(p=>p.id!==operation.id);label='删除履历：'+previous.role;
  }else throw new Error('不支持的编辑操作');

  for(const position of pack.facts.positions){
    validateResumeDate(position.start);if(position.end!==null){validateResumeDate(position.end);assert(position.start<=position.end||position.start.startsWith(position.end+'-'),'开始时间不能晚于结束时间，请同时检查关联履历');}
  }
  const result=refreshResumeSubjectReviews(original,refreshResumeEarlyLife(pack),base);
  for(const change of result.facts.careerChanges){
    assert(change.from!==change.to,'职业转向前后的机构相同，请改为普通调岗事件');
    const event=result.facts.events.find(e=>e.id===change.eventId);assert(event,'职业流转缺少对应事件');
    assert(event.date.startsWith(change.date)||change.date.startsWith(event.date),'事件时间与职业流转不一致');
    if(change.left)assert(change.left<=change.date||change.left.startsWith(change.date+'-'),'职业离开时间不能晚于加入时间');
  }
  mergeResumeCatalog(base,result);
  return {pack:result,label};
}
