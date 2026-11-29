(() => {
  const root=document.getElementById('directory');
  const find=selector=>root.querySelector(selector);
  const visible=JSON.parse(document.getElementById('aa-data').textContent);
  const history=JSON.parse(document.getElementById('ad-history').textContent);
  const visibleEvents=new Set(visible.events.map(record=>record.id));
  const data={...visible,
    events:[...new Map([...visible.events,...history.events].map(record=>[record.id,record])).values()],
    positions:[...visible.positions.filter(role=>!role.continuesAtStart),...history.positions],
    careerChanges:[...visible.careerChanges,...history.careerChanges],
  };
  const {orgs,branches,spansFor}=careerIndex(data);
  const peopleById=new Map(data.people.map(person=>[person.id,person]));
  const institutions=directoryInstitutions(data);
  const riverInstitutions=new Set(directoryInstitutions(visible).map(org=>org.id));
  const subjects=new Map([...data.people,...institutions].map(item=>[item.id,item]));
  const candleIndex=careerIndex(visible);
  const candleSubjects=new Set([...subjects.keys()].filter(id=>(peopleById.has(id)||riverInstitutions.has(id))&&
    buildRiverScope({subjectIds:[id],events:visible.events,people:peopleById,...candleIndex,meta:visible.meta}).nodes.length));
  const collator=new Intl.Collator('zh-CN',{sensitivity:'base'});
  const sortNames=(a,b)=>collator.compare(a.name,b.name);
  const entries={people:[...data.people].sort(sortNames),institutions:institutions.sort(sortNames)};
  const primaryIds=primaryInstitutionIds(data.events,institutions,spansFor);
  const primaryInstitutions=institutions.filter(institution=>primaryIds.has(institution.id));
  const index=find('.ad-index'), profile=find('.ad-profile'), search=find('#directory-search');
  const buttons=[...root.querySelectorAll('[data-directory-kind]')];
  const title=find('#directory-profile-title');
  const scope=find('.ad-scope'), showAll=find('#directory-all');
  const typeFilter=find('#directory-type'), subjectTypes=indexSubjectTypes(data);
  const typePicker=createRiverPicker(typeFilter,{variant:'type',floating:true});
  const milestonesFor=createTimelineMilestoneFilter(data);
  const turningPoints=find('.ad-turning-points');
  const representativePapers=find('.ad-representative-papers');
  const publicationArchive=find('.ad-publications');
  let kind='people', activeId, allInstitutions=false;

  function updateTypeOptions(){
    const isPeople=kind==='people';
    const options=subjectTypes.options(isPeople?subjectTypes.people:subjectTypes.organizations);
    typePicker.close();
    typeFilter.innerHTML=`<option value="">${isPeople?'全部人物类型':'全部机构类型'}</option>`+options;
    for(const option of typeFilter.options)option.dataset.count=entries[kind].filter(subject=>subjectTypes.matches(subject.id,option.value)).length;
    typePicker.update();
  }

  function identity(subject) {
    if(peopleById.has(subject.id)) return `<img class="ad-avatar" src="${portraitURL(subject)}" alt="">`;
    if(assets[subject.id]) return `<img class="ad-avatar ad-logo" src="${assets[subject.id]}" alt="">`;
    return `<span class="ad-avatar ad-symbol" aria-hidden="true">${safeText(subject.label.slice(0,2))}</span>`;
  }

  function renderList() {
    const terms=search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const browsingInstitutions=kind==='institutions' && !terms.length&&!typeFilter.value;
    const list=browsingInstitutions&&!allInstitutions?primaryInstitutions:entries[kind];
    scope.hidden=!browsingInstitutions;
    scope.querySelector('span').textContent=allInstitutions?`全部机构 · ${institutions.length} 家`:`主要机构 · ${primaryInstitutions.length} 家`;
    showAll.textContent=allInstitutions?'收起，只看主要机构':`查看全部 ${institutions.length} 家`;
    showAll.setAttribute('aria-expanded',String(allInstitutions));
    const matches=list.filter(item=>{
      const text=[item.id,item.name,item.label,item.description,...subjectTypes.labelsFor(item.id)].filter(Boolean).join(' ').toLocaleLowerCase();
      return subjectTypes.matches(item.id,typeFilter.value)&&terms.every(term=>text.includes(term));
    });
    find('.ad-empty').hidden=matches.length>0;
    find('.ad-list').innerHTML=matches.map(subject=>`<li><a class="ad-subject-link" href="#directory/${subject.id}" data-almanac-link>
      ${identity(subject)}<span><b>${safeText(subject.name)}</b><small class="ad-types">${safeText(subjectTypes.labelsFor(subject.id).join(' · '))}</small></span></a>${candleSubjects.has(subject.id)?`<a class="ad-candle-link" href="#candles/${subject.id}" data-almanac-link aria-label="观看${safeText(subject.label)}的经历 K 线">K 线 ↗</a>`:''}</li>`).join('');
  }

  function sourceList(ids) {
    const links=ids.map(id=>{
      const source=data.sources[id];
      return sourceLinkHTML(source);
    });
    return `<div class="ad-sources">${links.join('')}</div>`;
  }

  function roleEntry(subject,span) {
    const related=subjects.get(subject.id===span.person?span.org:span.person);
    const date=safeText(span.start)+(span.continuesAtStart?'（展示起点）':'');
    const range=span.start===span.end&&!span.endLabel?date:`${date} <span>至</span> ${safeText(span.endLabel||span.end)}`;
    const sourceIds=[...new Set(span.roles.flatMap(role=>role.sourceIds))];
    return `<li class="ad-span"><div class="ad-date">${range}</div><h2><a href="#directory/${related.id}" data-almanac-link>${safeText(related.name)} ↗</a></h2>
      ${span.roles.map(role=>`<p>${safeText(role.role)}</p>`).join('')}${sourceList(sourceIds)}</li>`;
  }

  function eventEntry(subject,record) {
    const path=eventCareerChanges(record,branches,peopleById.has(subject.id)?subject.id:undefined)
      .map(change=>branchDiagram(change,orgs)).join('');
    const confluence=visibleEvents.has(record.id)&&confluencePeople(record,peopleById).length?
      `<a class="ad-confluence-link" href="#river-event/${record.id}" data-almanac-link>在时间之河看交汇 ↗</a>`:'';
    const related=[...new Set([record.lane,...(record.relatedOrganizations||[])])].filter(id=>
      id!==subject.id&&orgs.has(id)&&subjects.has(id));
    const institutions=related.length?`<div class="ad-related"><span>相关机构</span>${related.map(id=>
      `<a href="#directory/${id}" data-almanac-link>${safeText(orgs.get(id).name)} ↗</a>`).join('')}</div>`:'';
    const dateLabel=eventDateLabel(record);
    return `<li class="ad-event" id="ad-event-${safeText(record.id)}" data-event="${safeText(record.id)}" tabindex="-1"><div class="ad-date"><time datetime="${safeText(record.date)}">${safeText(dateLabel.text)}</time>${dateLabel.note?' · '+dateLabel.note:''}</div>
      <h2>${safeText(eventDisplayTitle(record,peopleById))}</h2>${path}<p>${safeText(record.summary)}</p>${record.dateEvidence?`<p>${safeText(eventDateEvidenceText(record))}</p>`:''}${eventParticipantsHTML(record,peopleById)}${institutions}${confluence}${sourceList(record.sourceIds)}</li>`;
  }

  function renderTurningPoints(subject,records) {
    const ids=new Set(data.lifeTurningPoints?.[subject.id]);
    const selected=records.filter(record=>ids.has(record.id)).sort((a,b)=>a.date.localeCompare(b.date));
    turningPoints.hidden=!selected.length;
    turningPoints.querySelector('ol').innerHTML=selected.map(record=>{
      const dateLabel=eventDateLabel(record);
      return `<li><button type="button" data-turning-point="${safeText(record.id)}"><time datetime="${safeText(record.date)}">${safeText(dateLabel.text)}</time><span>${safeText(eventActionLabel(record,peopleById,subject.id))}</span></button></li>`;
    }).join('');
  }

  function renderPapers(container,subject,records,label) {
    container.open=false;
    container.hidden=!records.length;
    container.querySelector('summary').textContent=`${label} · ${records.length} 条`;
    container.querySelector('ol').innerHTML=records.sort((a,b)=>a.date.localeCompare(b.date)).map(record=>eventEntry(subject,record)).join('');
  }

  function renderProfile(subject) {
    title.textContent=subject.name;
    find('.ad-identity').innerHTML=identity(subject);
    const types=find('.ad-profile-types');
    types.textContent=subjectTypes.labelsFor(subject.id).join(' · ');
    types.hidden=!types.textContent;
    const description=find('.ad-profile-description');
    description.textContent=subject.description||'';
    description.hidden=!subject.description;
    const riverLink=find('.ad-river-link');
    riverLink.href='#time-river/'+subject.id;
    riverLink.hidden=!peopleById.has(subject.id)&&!riverInstitutions.has(subject.id);
    const candleLink=find('.ad-profile .ad-candle-link');
    candleLink.href='#candles/'+subject.id;
    candleLink.hidden=!candleSubjects.has(subject.id);
    const records=distinctRecords(recordsForOwner(data.events,subject.id,branches));
    const personal=peopleById.has(subject.id);
    renderTurningPoints(subject,records);
    const pending=[];
    if(personal) {
      if(!records.some(record=>record.lane===subject.id&&isBirthRecord(record))) pending.push('出生日期');
      if(!records.some(record=>record.lane===subject.id&&record.type==='education'&&record.dateEvidence?.kind!=='estimated'&&!record.branch?.includes('education'))) pending.push('求学日期');
    }
    const status=find('.ad-data-status');
    const estimates=records.some(record=>record.lane===subject.id&&record.dateEvidence?.kind==='estimated');
    status.hidden=!pending.length&&!estimates;
    status.textContent=(pending.length?'＊ '+pending.join('、')+'待核实；已有资料照常展示。':'')+
      (estimates?' 标有“入学年份估计”的节点仅按出生资料或已知求学节点推算，具体入学年份和学校尚未核实。':'');
    const educationNotes=find('.ad-education-notes');
    educationNotes.hidden=!subject.educationNotes?.length;
    educationNotes.innerHTML=(subject.educationNotes||[]).map(note=>`<p>${safeText(note.text)}</p>${sourceList(note.sourceIds)}`).join('');
    const spans=spansFor(subject.id);
    const isMilestone=milestonesFor([subject.id]);
    const mainRecords=records.filter(record=>personal?!isPaperEvent(record):isMilestone(record));
    const timeline=[...mainRecords.map(record=>({date:record.date,record})),...spans.map(span=>({date:span.start,span}))];
    timeline.sort((a,b)=>a.date.localeCompare(b.date));
    find('.ad-profile > .ad-timeline').innerHTML=timeline.map(({record,span})=>record?eventEntry(subject,record):roleEntry(subject,span)).join('');
    renderPapers(representativePapers,subject,personal?records.filter(record=>isPaperEvent(record)&&isMilestone(record)):[],
      '代表论文与报告');
    renderPapers(publicationArchive,subject,records.filter(record=>!isMilestone(record)),'其他论文与技术报告');
  }

  function locateRecord(id) {
    const record=root.querySelector('#ad-event-'+CSS.escape(id));
    if(!record) return false;
    const section=record.closest('details');
    if(section) section.open=true;
    record.focus({preventScroll:true});
    record.scrollIntoView({block:'start'});
    return true;
  }

  function routeChanged({page,id,profileEvent,focus}) {
    typePicker.close();
    if(page!=='directory') return;
    const subject=subjects.get(id);
    index.hidden=!!subject;
    profile.hidden=!subject;
    if(subject && activeId!==id) {renderProfile(subject);activeId=id;}
    if(subject&&profileEvent){
      requestAnimationFrame(()=>{if(!root.hidden&&almanacRoute().profileEvent===profileEvent) locateRecord(profileEvent);});
    }else if(focus) (subject?title:find('#directory-title')).focus({preventScroll:true});
  }

  for(const button of buttons) {
    const count=button.querySelector('span');
    if(count) count.textContent=entries[button.dataset.directoryKind].length;
    button.addEventListener('click',()=>{
      if(kind===button.dataset.directoryKind)return;
      kind=button.dataset.directoryKind;
      for(const choice of buttons) choice.setAttribute('aria-pressed',String(choice===button));
      updateTypeOptions();
      renderList();
    });
  }
  showAll.addEventListener('click',()=>{allInstitutions=!allInstitutions;renderList();});
  turningPoints.addEventListener('click',event=>{
    const id=event.target.closest('button[data-turning-point]')?.dataset.turningPoint;
    if(!id)return;
    locateRecord(id);
  });
  search.addEventListener('input',renderList);
  typeFilter.addEventListener('change',renderList);
  updateTypeOptions();
  renderList();
  root.closest('.rv-app').addEventListener('almanac:view',event=>routeChanged(event.detail));
  routeChanged(almanacRoute());
})();
