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
  let kind='people', activeId, allInstitutions=false;

  function identity(subject) {
    if(peopleById.has(subject.id)) return `<img class="ad-avatar" src="${portraitURL(subject)}" alt="">`;
    if(assets[subject.id]) return `<img class="ad-avatar ad-logo" src="${assets[subject.id]}" alt="">`;
    return `<span class="ad-avatar ad-symbol" aria-hidden="true">${safeText(subject.label.slice(0,2))}</span>`;
  }

  function renderList() {
    const terms=search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const browsingInstitutions=kind==='institutions' && !terms.length;
    const list=browsingInstitutions&&!allInstitutions?primaryInstitutions:entries[kind];
    scope.hidden=!browsingInstitutions;
    scope.querySelector('span').textContent=allInstitutions?`全部机构 · ${institutions.length} 家`:`主要机构 · ${primaryInstitutions.length} 家`;
    showAll.textContent=allInstitutions?'收起，只看主要机构':`查看全部 ${institutions.length} 家`;
    showAll.setAttribute('aria-expanded',String(allInstitutions));
    const matches=list.filter(item=>{
      const text=[item.id,item.name,item.label,item.description].filter(Boolean).join(' ').toLocaleLowerCase();
      return terms.every(term=>text.includes(term));
    });
    find('.ad-empty').hidden=matches.length>0;
    find('.ad-list').innerHTML=matches.map(subject=>`<li><a class="ad-subject-link" href="#directory/${subject.id}" data-almanac-link>
      ${identity(subject)}<b>${safeText(subject.name)}</b></a>${candleSubjects.has(subject.id)?`<a class="ad-candle-link" href="#candles/${subject.id}" data-almanac-link aria-label="观看${safeText(subject.label)}的经历 K 线">K 线 ↗</a>`:''}</li>`).join('');
  }

  function sourceList(ids) {
    const links=ids.map(id=>{
      const source=data.sources[id];
      return `<a href="${safeText(source.url)}" title="${safeText(source.title)}" target="_blank" rel="noopener noreferrer">${safeText(source.publisher)} ↗</a>`;
    });
    return `<div class="ad-sources">${links.join('')}</div>`;
  }

  function roleEntry(subject,span) {
    const related=subjects.get(subject.id===span.person?span.org:span.person);
    const date=safeText(span.start)+(span.continuesAtStart?'（展示起点）':'');
    const range=span.start===span.end?date:`${date} <span>至</span> ${safeText(span.end)}`;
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
    return `<li class="ad-event" data-event="${record.id}"><div class="ad-date"><time datetime="${safeText(record.date)}">${safeText(dateLabel.text)}</time>${dateLabel.note?' · '+dateLabel.note:''}</div>
      <h2>${safeText(eventDisplayTitle(record,peopleById))}</h2>${path}<p>${safeText(record.summary)}</p>${record.dateEvidence?`<p>${safeText(eventDateEvidenceText(record))}</p>`:''}${eventParticipantsHTML(record,peopleById)}${institutions}${confluence}${sourceList(record.sourceIds)}</li>`;
  }

  function renderProfile(subject) {
    title.textContent=subject.name;
    find('.ad-identity').innerHTML=identity(subject);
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
    const pending=[];
    if(peopleById.has(subject.id)) {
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
    const timeline=[...records.map(record=>({date:record.date,record})),...spans.map(span=>({date:span.start,span}))];
    timeline.sort((a,b)=>a.date.localeCompare(b.date));
    find('.ad-timeline').innerHTML=timeline.map(({record,span})=>record?eventEntry(subject,record):roleEntry(subject,span)).join('');
  }

  function routeChanged({page,id,focus}) {
    if(page!=='directory') return;
    const subject=subjects.get(id);
    index.hidden=!!subject;
    profile.hidden=!subject;
    if(subject && activeId!==id) {renderProfile(subject);activeId=id;}
    if(focus) (subject?title:find('#directory-title')).focus({preventScroll:true});
  }

  for(const button of buttons) {
    const count=button.querySelector('span');
    if(count) count.textContent=entries[button.dataset.directoryKind].length;
    button.addEventListener('click',()=>{
      kind=button.dataset.directoryKind;
      for(const choice of buttons) choice.setAttribute('aria-pressed',String(choice===button));
      renderList();
    });
  }
  showAll.addEventListener('click',()=>{allInstitutions=!allInstitutions;renderList();});
  search.addEventListener('input',renderList);
  renderList();
  root.closest('.rv-app').addEventListener('almanac:view',event=>routeChanged(event.detail));
  routeChanged(almanacRoute());
})();
