const branchLabels={move:'转入',parallel:'并行',resume:'回归',join:'加入'};
const safeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function indexSubjectTypes(data) {
  const {people=[],organizations=[]}=data.subjectTypes||{};
  const byId=new Map(),labels=new Map();
  for(const {id,label,subjects} of [...people,...organizations]) {
    byId.set(id,new Set(subjects));
    for(const subject of subjects) labels.set(subject,[...(labels.get(subject)||[]),label]);
  }
  const options=types=>types.map(({id,label})=>`<option value="${safeText(id)}">${safeText(label)}</option>`).join('');
  return {people,organizations,options,matches:(id,type)=>!type||byId.get(type)?.has(id),
    labelsFor:id=>labels.get(id)||[]};
}

function sourceLinkHTML(source,prefix='') {
  if(source.access==='user_input')return `<span title="${safeText(source.title+'：'+source.quote)}">${safeText(prefix+source.publisher+'（私人资料）')}</span>`;
  if(source.access==='user_document')return `<span title="${safeText(source.title+'：'+source.quote)}">${safeText(prefix+source.publisher+' · 第 '+source.page+' 页（私人资料）')}</span>`;
  return `<a href="${safeText(source.url)}" title="${safeText(source.title)}" target="_blank" rel="noopener noreferrer">${safeText(prefix+source.publisher)}${source.access==='index'?'（索引核对）':''} ↗</a>`;
}

function subjectMonogram(person) {
  const label=(person.label||person.name.split(' · ')[0]).trim();
  if(/^\p{Script=Han}/u.test(label)){
    const compound=['欧阳','司马','上官','诸葛','夏侯','东方','皇甫','尉迟','公孙','慕容','司徒','司空'];
    return compound.find(surname=>label.startsWith(surname))||Array.from(label)[0];
  }
  const words=person.name.split(' · ').at(-1).trim().split(/\s+/);
  return (words.length>1?words[0][0]+words.at(-1)[0]:Array.from(words[0]).slice(0,2).join('')).toUpperCase();
}

function portraitURL(person) {
  if(assets[person.id])return assets[person.id];
  const initials=subjectMonogram(person);
  const mark=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#162e4e"/><circle cx="40" cy="40" r="33" fill="none" stroke="#547ca9"/><text x="40" y="48" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="700" fill="#b7daff">${safeText(initials)}</text></svg>`;
  return 'data:image/svg+xml,'+encodeURIComponent(mark);
}

function careerDate(value,edge='point') {
  const [year,month,day]=value.split('-').map(Number);
  const start=Date.UTC(year,(month||1)-1,day||1);
  if(day) return start;
  const end=month?Date.UTC(year,month,1):Date.UTC(year+1,0,1);
  return edge==='start'?start:edge==='end'?end-86400000:(start+end)/2;
}

function careerRangeLabel(role,year) {
  const start=Number(role.start.slice(0,4));
  const inferred=(year>start || role.continuesAtStart && year===start) && year<Number(role.end.slice(0,4));
  return `${role.continuesAtStart?role.start+'（展示起点）':role.start} 至 ${role.endLabel||role.end}${inferred?' · 区间推断':''}`;
}

function careerIndex({groups,positions,careerChanges,meta}) {
  const orgs=new Map(groups.map(org=>[org.id,org]));
  const branches=new Map(careerChanges.map(change=>[change.id,change]));
  branches.institutions=new Set(groups.filter(group=>group.kind!=='publication').map(group=>group.id));
  branches.organizationEventScopes=meta?.organizationEventScopes||{};
  const eventBranches=new Map();
  for(const change of careerChanges)if(change.eventId){
    if(!eventBranches.has(change.eventId))eventBranches.set(change.eventId,[]);
    eventBranches.get(change.eventId).push(change);
  }
  branches.forEvent=id=>eventBranches.get(id)||[];
  const rolesByOwner=new Map();
  for(const role of positions) {
    for(const owner of [role.person,role.org]) {
      if(!rolesByOwner.has(owner)) rolesByOwner.set(owner,[]);
      rolesByOwner.get(owner).push(role);
    }
  }
  const rolesFor=(owner,year='')=>(rolesByOwner.get(owner)||[]).filter(role=>!year||
    (Number(role.start.slice(0,4))<=year && Number(role.end.slice(0,4))>=year));
  const spansByOwner=new Map();
  const byAssociation=new Map();
  for(const role of positions) {
    const key=role.person+'/'+role.org;
    if(!byAssociation.has(key)) byAssociation.set(key,[]);
    byAssociation.get(key).push(role);
  }
  for(const association of byAssociation.values()) {
    const spans=[];
    for(const role of association.sort((a,b)=>careerDate(a.start)-careerDate(b.start))) {
      const previous=spans.at(-1);
      if(previous && careerDate(role.start,'start')<=careerDate(previous.end,'end')+86400000){
        if(careerDate(role.end,'end')>careerDate(previous.end,'end'))previous.end=role.end;
        previous.roles.push(role);
      }else{
        spans.push({...role,roles:[role]});
      }
    }
    for(const span of spans){
      for(const owner of [span.person,span.org]){
        if(!spansByOwner.has(owner))spansByOwner.set(owner,[]);
        spansByOwner.get(owner).push(span);
      }
    }
  }
  const spansFor=owner=>spansByOwner.get(owner)||[];
  const touchesYear=(span,year)=>Number(span.start.slice(0,4))===year||Number(span.end.slice(0,4))===year;
  return {orgs,branches,rolesFor,spansFor,touchesYear};
}

function eventCareerChanges(record,branches,subjectId) {
  const linked=branches.forEvent?branches.forEvent(record.id):[...branches.values()].filter(change=>change.eventId===record.id);
  return [...new Set([branches.get(record.branch),...linked])].filter(change=>change&&(!subjectId||change.person===subjectId));
}

function eventOrganizationSubjects(record,branches){
  const reviewed=branches.organizationEventScopes?.[record.id];
  if(reviewed)return reviewed.subjects;
  // A company's own announcement stays with that company. Shared institutional
  // announcements require an explicit attribution review; links alone are context.
  if(branches.institutions?.has(record.lane))return [record.lane];
  const changes=eventCareerChanges(record,branches);
  if(changes.length)return [...new Set(changes.map(change=>change.to))];
  return record.relatedOrganizations||[];
}

function recordsForOwner(records,id,branches) {
  return records.filter(record=>{
    return record.lane===id || record.people?.includes(id) || record.participants?.some(member=>member.person===id) ||
      eventOrganizationSubjects(record,branches).includes(id);
  });
}

function isBirthRecord(record) {
  return record.type==='life' && record.short==='出生';
}

// The source's short field is an index term, often only a model or school name.
// Build readable captions from the same record rather than a second storyline.
function eventActionText(record){
  if(record.paper){
    if(/教材|书籍/.test(record.short))return record.title;
    const action=record.paper.authors.length>1?'共同发表':'发表';
    const topic=record.short.replace(/^(?:共同)?(?:发表|提出)\s*/,'').replace(/论文$/,'');
    return `${action}${topic}论文 · ${record.paper.title}`;
  }
  let title=record.title;
  if(/(?:论文|预印本)共同作者$/.test(title))return '共同发表'+title.replace(/共同作者$/,'');
  if(record.type==='education'&&/入学（估计）$/.test(title))return title.replace(/(小学|初中|高中|大学)入学（估计）$/,'进入$1学习（估计）');
  if(record.type==='founding'&&/^从 (.+) 到 (.+)$/.test(title))return title.replace(/^从 (.+) 到 (.+)$/,'离开 $1，联合创办 $2');
  if(record.type==='work'&&/^从(.+)到(.+)$/.test(title)&&!/[读任转]/.test(title))return title.replace(/^从(.+)到(.+)$/,'从$1转至$2');
  if(record.type==='product'){
    title=title.replace(/ API API /,' API ');
    if(/权重公开$/.test(title))return '公开 '+title.replace(/公开$/,'');
    if(/首次公告$/.test(title))return '首次公布 '+title.replace(/ 首次公告$/,'');
    if(/(?:私测|家族|访问|正式)公告$/.test(title))return '公布 '+title.replace(/公告$/,'');
    if(/预览$/.test(title)&&!/[布放线]/.test(title))return '公布 '+title;
    if(/正式版$/.test(title)&&!/[布出线上]/.test(title))return '公布 '+title;
  }
  return title;
}

function eventActionLabel(record,people,subjectId=record.lane){
  if(people.has(record.lane)&&record.lane!==subjectId)return eventDisplayTitle(record,people);
  let label=eventActionText(record).split(' · ')[0];
  // Only strip a known focal actor, never an unrelated person named in the event.
  const actor=people.get(record.lane);
  if(actor){
    for(const name of [actor.name,actor.label,...actor.name.split(' · ')].sort((a,b)=>b.length-a.length)){
      if(label.startsWith(name)&&! /^(?:、|与|和|及)/.test(label.slice(name.length).trimStart()))
        label=label.slice(name.length).replace(/^\s*[·，,：:]?\s*/,'');
    }
  }
  // Estimated biography titles use "name · event"; keep their evidence marker.
  if(!label||actor&&[actor.label,...actor.name.split(' · ')].includes(label))return eventActionText(record).split(' · ').slice(1).join(' · ');
  return label;
}

function eventDisplayTitle(record,people) {
  const actor=people.get(record.lane);
  const title=eventActionText(record);
  if(!actor) return title;
  const names=actor.name.split(' · ');
  const words=new Set(title.toLowerCase().match(/[a-z0-9-]+/g)||[]);
  const hasActor=[actor.label,...names].some(name=>title.includes(name) ||
    name.split(' ').some(part=>part.length>=3 && words.has(part.toLowerCase())));
  return hasActor?title:`${names[0]} · ${title}`;
}

function eventEmotion(record){
  if(!record.emotion)throw new Error('Missing explicit event emotion: '+record.id);
  return record.emotion;
}

function eventSubjectPerspective(record,{subjectId,people,meta={}}){
  const decision=meta.subjectEventReviews?.[record.id]?.[subjectId];
  const own=record.lane===subjectId,canonical=eventEmotion(record);
  const score=decision?.score??(own?(canonical.polarity==='negative'?-1:1)*canonical.intensity:0);
  const reason=decision?.reason||(own?canonical.reason:'这条事实与当前主体有关，但尚无针对本主体的涨跌判断，暂按中性展示。');
  return {score,reason,reviewed:Boolean(decision)||own,
    emotion:decision||!own?{polarity:score>0?'positive':score<0?'negative':'neutral',intensity:Math.abs(score),reason}:canonical,
    title:decision?.title||eventDisplayTitle(record,people),label:decision?.title||eventActionLabel(record,people,subjectId),
    kind:people.has(subjectId)?'person':'organization'};
}

function displayParticipants(record,people) {
  const participants=new Map();
  function add({name,person,role}) {
    const displayName=name||people.get(person)?.name;
    const key=person||displayName;
    if(displayName && !participants.has(key)) participants.set(key,{name:displayName,person,role});
  }
  for(const member of record.participants||[]) add(member);
  for(const author of record.paper?.authors||[]) add(author);
  add({person:record.lane});
  for(const person of record.people||[]) add({person});
  return [...participants.values()];
}

function eventRelations(record,{subjectId,people,orgs,branches}){
  const members=displayParticipants(record,people).filter(member=>member.person!==subjectId)
    .map(member=>({id:member.person,kind:'person',name:member.name,label:people.get(member.person)?.label||member.name}));
  const change=branches.get(record.branch);
  const ids=new Set([record.lane,...(record.relatedOrganizations||[]),change?.from,change?.to]);
  const organizations=[...ids].filter(id=>id!==subjectId&&orgs.has(id)&&orgs.get(id).kind!=='publication')
    .map(id=>({id,kind:'organization',name:orgs.get(id).name,label:orgs.get(id).label||orgs.get(id).name}));
  const entities=[...members,...organizations];
  const kind=members.length?(organizations.length?'mixed':'people'):(organizations.length?'organization':'');
  const peopleLabel=record.paper?(record.paper.authors.length>1?'共同研究':'研究作者'):
    (people.has(subjectId)||members.length>1?'人物交汇':'人物关联');
  const label=members.length?peopleLabel:(organizations.length?'机构关联':'');
  const color=kind==='people'?'#c5a2ff':kind==='mixed'?'#adbaff':'#6fd6dd';
  return {entities,kind,label:kind==='mixed'?label+' · 机构关联':label,color};
}

function eventRelationsHTML(relations){
  if(!relations.entities.length)return '';
  return `<span class="kc-relation-label">${safeText(relations.label)}</span>`+relations.entities.map(entity=>{
    const name=safeText(entity.label),icon=entity.kind==='person'?'◉':'◇';
    return entity.id?`<a data-almanac-link href="#directory/${safeText(entity.id)}">${icon} ${name}</a>`:`<span>${icon} ${name}</span>`;
  }).join('');
}

function confluencePeople(record,people) {
  if(record.branch) return [];
  const members=displayParticipants(record,people).filter(member=>member.person);
  return members.length>=2?members:[];
}

function eventParticipantsHTML(record,people) {
  const participants=displayParticipants(record,people);
  if(!participants.length) return '';
  const label=record.paper?(record.paper.selected?'部分作者':'论文作者'):'相关人物';
  const names=participants.map(member=>{
    const name=safeText(member.name);
    const link=member.person?`<a href="#directory/${member.person}" data-almanac-link>${name}</a>`:`<span>${name}</span>`;
    return `<li>${link}${member.role?`<small>${safeText(member.role)}</small>`:''}</li>`;
  });
  return `<div class="event-people"><div>${label}</div><ul aria-label="${label}">${names.join('')}</ul></div>`;
}

// The source catalog stores each event once with all its participants.
// Sharing a date or source alone does not make two records the same event.
function distinctRecords(records) {
  return [...new Map(records.map(record=>[record.id,record])).values()];
}

function directoryInstitutions({groups,positions,events,careerChanges}) {
  const recorded=new Set([...events.flatMap(record=>[record.lane,...(record.relatedOrganizations||[])]),...positions.map(role=>role.org),
    ...careerChanges.flatMap(change=>[change.from,change.to])]);
  return groups.filter(group=>group.kind!=='publication' && recorded.has(group.id));
}

function primaryInstitutionIds(events,institutions,spansFor) {
  const milestones=new Map();
  for(const event of events) milestones.set(event.lane,(milestones.get(event.lane)||0)+1);
  return new Set(institutions.filter(institution=>{
    const people=new Set(spansFor(institution.id).map(span=>span.person));
    return milestones.get(institution.id)>=3 || people.size>=3;
  }).map(institution=>institution.id));
}

function branchGlyph(kind) {
  const path=kind==='parallel'?'M1 15H31 M10 15C18 15 18 5 31 5':'M1 15H10C18 15 18 5 31 5';
  return `<svg width="34" height="20" viewBox="0 0 34 20" aria-hidden="true"><path d="${path}"/><circle cx="10" cy="15" r="2"/><circle cx="31" cy="5" r="2.1"/></svg>`;
}

function branchDiagram(change,orgs) {
  const from=orgs.get(change.from),to=orgs.get(change.to);
  const dates=change.left?`<small class="career-branch-dates">离任或上一阶段结束 ${change.left}　·　新阶段 ${change.date}</small>`:'';
  return `<div class="career-branch" data-kind="${change.kind}"><span>${safeText(from.name)}</span>${branchGlyph(change.kind)}<b>${safeText(to.name)}</b><small>${branchLabels[change.kind]}</small>${dates}</div>`;
}

const studyWording=/入读|就读|读书|读初中|读高中|读本科|攻读|修读|考入|本科阶段|完成.*学业/;
const graduationWording=/毕业(?!后)|获.*学位|取得.*学位|完成.*(博士|本科)阶段/;

function roleArtwork(role) {
  if(role.start===role.end && graduationWording.test(role.role)) return 'graduation';
  if(studyWording.test(role.role) && !/博士后/.test(role.role)) return 'study';
  if(/创办|创立/.test(role.role)) return 'founding';
  if(/兼任|出任|担任|就任|转任|回任|任.*教授|任.*总监/.test(role.role)) return 'appointment';
  return 'joining';
}

function isPaperEvent(record) {
  return !['life','education','award'].includes(record.type)&&!/逝世|去世/.test(record.title)&&
    Boolean(record.paper||/论文|预印本|技术报告/.test(record.model?.stage||record.title));
}

function createTimelineMilestoneFilter(data) {
  const people=new Set(data.people.map(person=>person.id));
  const privatePeople=new Set(data.meta?.privateResume?.personIds);
  const landmarks=new Set(data.paperTimeline?.landmarks);
  const verifiedLeads=new Map(Object.entries(data.paperTimeline?.verifiedLeads||{}));
  const attribution=careerIndex(data).branches;
  return (subjectIds=[])=>{
    const selectedPeople=new Set(subjectIds.filter(id=>people.has(id)));
    const selectedOrganizations=subjectIds.filter(id=>!people.has(id));
    return record=>{
      if(!isPaperEvent(record)||record.branch||privatePeople.has(record.lane))return true;
      const organizationMatch=selectedOrganizations.some(id=>eventOrganizationSubjects(record,attribution).includes(id));
      const personScope=selectedPeople.size>0&&!organizationMatch;
      if(landmarks.has(record.id)){
        return !personScope||Boolean(record.paper?.authors.some(author=>selectedPeople.has(author.person)));
      }
      if(!record.spotlight)return false;
      const leads=verifiedLeads.get(record.id)??(!record.paper?.selected?record.paper?.authors.slice(0,2).map(author=>author.person):null);
      const authorScope=personScope?selectedPeople:people;
      return Boolean(leads?.some(id=>authorScope.has(id)));
    };
  };
}

function eventArtwork(record,change,roles=[]) {
  const title=record.title;
  if(record.type==='life' && /出生/.test(title)) return 'birth';
  if(/逝世|去世/.test(title)) return 'remembrance';
  if(record.type==='award') return 'award';
  if(record.type==='education') return graduationWording.test(title)?'graduation':'study';
  if(isPaperEvent(record)) return 'publication';
  if(record.model || record.type==='product') {
    const stage=record.model?.stage||title;
    if(/权重|开源|代码公开/.test(stage)) return 'open-release';
    if(/预览|私测|早期访问|研究访问/.test(stage)) return 'preview';
    return 'release';
  }
  if(/合并|收购|并购/.test(title)) return 'merger';
  if(/合作|联合培养/.test(title)) return 'collaboration';
  if(/融资|招股|IPO|首次公开发行/.test(title)) return 'finance';
  if(record.type==='founding' || /创办|创立|孵化|组建/.test(title)) return 'founding';
  if(/接任|出任|担任|就任|转任|回任|^任.*顾问/.test(title)) return 'appointment';
  if(change) {
    if(/确认已离开/.test(title)) return 'leaving';
    const destination=roles.find(role=>role.org===change.to && role.start.slice(0,4)===change.date.slice(0,4));
    if(destination && roleArtwork(destination)==='study') return 'study';
    return 'joining';
  }
  if(/离开|离任|卸任|结束.*阶段/.test(title)) return 'leaving';
  if(/加入|接任|任教|CEO|副总裁|任职/.test(title)) return 'joining';
  if(/课程|讲座/.test(title)) return 'study';
  return record.type==='research'?'research':'appointment';
}
