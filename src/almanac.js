(() => {
  const root = document.getElementById('ai-almanac');
  const data = JSON.parse(document.getElementById('aa-data').textContent);
  const $ = selector => root.querySelector(selector);
  const milestonesFor=createTimelineMilestoneFilter(data),globalMilestone=milestonesFor();
  const filtersBySubject=new Map();
  function subjectMilestone(id){
    if(!filtersBySubject.has(id))filtersBySubject.set(id,milestonesFor([id]));
    return filtersBySubject.get(id);
  }
  const peopleById = new Map(data.people.map(person=>[person.id,person]));
  const byId = new Map([...data.people, ...data.groups].map(item => [item.id,item]));
  const {orgs:groupById,branches,rolesFor,spansFor,touchesYear} = careerIndex(data);
  const min = data.meta.coverageStart, max = data.meta.coverageEnd;
  const kinds = {life:'早年经历',education:'求学 / 教育',work:'机构 / 职业节点',research:'研究成果',founding:'创办机构',product:'产品 / 模型',award:'奖项',finance:'融资 / 上市'};
  const lastMonth=Number(data.meta.asOf.slice(5,7));
  const monthsIn=y=>y===max?lastMonth:12;
  const personalStart=data.meta.privateResume?.timelineMode==='life'?data.meta.privateResume.timelineStart:null;
  const firstRecord=(personalStart&&data.events.find(record=>record.id===personalStart.eventId))||
    [...data.events].filter(record=>Number(record.date.slice(0,4))>=min).sort((a,b)=>careerDate(a.date)-careerDate(b.date))[0];
  const firstDate=new Date(firstRecord?careerDate(firstRecord.date):Date.UTC(min,0,1));
  let year = firstDate.getUTCFullYear(), month = firstDate.getUTCMonth()+1, mode = 'year', selectedLane = null, chartScale = 'year';
  const pickedSubjects=new Set();
  const yearOf = e => Number(e.date.slice(0,4));
  const escape = safeText;
  const sort = rows => [...rows].sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const name = lane => byId.get(lane).name;
  const canSelect = lane => byId.has(lane) && byId.get(lane).kind!=='publication';
  const selectionKey=data.meta.privateResume?
    'ai-almanac-selection:resume:'+data.meta.privateResume.personIds.join(',')+':'+location.pathname+':'+
      (data.meta.privateResume.timelineMode||'life')+':'+(data.meta.privateResume.timelineStart?.date||''):'ai-almanac-selection';
  const restored = () => {
    let state=window.openai?.widgetState;
    if (!window.openai && !state) {
      try { state=JSON.parse(localStorage.getItem(selectionKey)); } catch {}
    }
    const publicState=state?.modelContent || {};
    if(personalStart&&(!Number.isInteger(publicState.year)||publicState.year<min||publicState.year>max))timeline.initialRecordId=personalStart.eventId;
    timeline.includeAllPapers=publicState.includeAllPapers===true;
    if (['people','organizations','all'].includes(publicState.rowKind)) rowKind=publicState.rowKind;
    if (Array.isArray(publicState.subjects)) for(const id of publicState.subjects) {
      if(pickable.has(id)) pickedSubjects.add(id);
    }
    if(publicState.chartScale==='overview') chartScale='overview';
    if(publicState.scaleVersion===2&&['year','month'].includes(publicState.chartScale)) chartScale=publicState.chartScale;
    if (Number.isInteger(publicState.year) && publicState.year<min) {year=min;return;}
    if (Number.isInteger(publicState.year) && publicState.year>=min && publicState.year<=max) year=publicState.year;
    if (Number.isInteger(publicState.month) && publicState.month>=0) month=Math.min(monthsIn(year),publicState.month);
    if (['year','person','node'].includes(publicState.mode)) mode=publicState.mode;
    selectedLane=canSelect(publicState.lane)?publicState.lane:null;
    if (mode!=='year' && !selectedLane) mode='year';
  };
  const save = () => {
    const modelContent={year,month,mode,lane:selectedLane,chartScale,scaleVersion:2,rowKind,subjects:[...pickedSubjects],
      includeAllPapers:timeline.includeAllPapers};
    if (!window.openai) {
      try { localStorage.setItem(selectionKey,JSON.stringify({modelContent})); } catch {}
      return;
    }
    if (typeof window.openai.setWidgetState!=='function') return;
    try { Promise.resolve(window.openai.setWidgetState({modelContent,privateContent:null})).catch(()=>{}); } catch {}
  };
  const host = $('#aa-chart-host');
  const slider = $('#aa-year');
  slider.min=min;
  slider.max=max;
  const output = $('#aa-year-output');
  const scale = $('.aa-scale');
  const activity=$('.aa-activity'), overviewWindow=$('.aa-window');
  const scaleButtons=[...root.querySelectorAll('[data-chart-scale]')];
  const monthScale=()=>chartScale==='month';
  const monthOf=record=>Number(record.date.slice(5,7));
  const monthLabel=(value=month,y=year)=>value?`${y} 年 ${value} 月`:`${y} 年 · 仅年份`;
  const playButton = document.getElementById('river-play');
  const playLabel = playButton.querySelector('span');
  const rangeLabel = $('#aa-range-label');
  const archive = root.closest('.rv-archive');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const calendarEnd=careerDate(data.meta.asOf);
  let riverRecords=[], playbackPlan, receivingDate=false, riverEventSpacing=0, cadenceFrame=0;
  function publishMonth(position,{recordId=null,reading=false,flowOffset=null}={}){
    const time=timeAtMonthPosition(position);
    timeline.publish(Math.min(calendarEnd,time),{recordId,reading,flowOffset});
  }
  const clamp = value => Math.min(max, Math.max(min, value));
  const allEventsByYear=new Map(), milestonesByYear=new Map();
  for(const record of data.events) {
    const y=yearOf(record);
    if(!allEventsByYear.has(y)) allEventsByYear.set(y,[]);
    allEventsByYear.get(y).push(record);
  }
  const subjectRecords=(lane,records)=>recordsForOwner(records,lane,branches);
  const recordsByYearAndSubject=new Map();
  function recordsFor(lane,y,full=false){
    if(full)return subjectRecords(lane,allEventsByYear.get(y)||[]);
    if(!recordsByYearAndSubject.has(y)) recordsByYearAndSubject.set(y,new Map());
    const records=recordsByYearAndSubject.get(y);
    if(!records.has(lane)){
      const matched=subjectRecords(lane,milestonesByYear.get(y)||[]);
      records.set(lane,timeline.includeAllPapers?matched:matched.filter(subjectMilestone(lane)));
    }
    return records.get(lane);
  }
  const institutions=directoryInstitutions(data);
  const primaryIds=primaryInstitutionIds(data.events,institutions,spansFor);
  const allRows=[...data.people,...institutions];
  const pickable=new Map(allRows.map(row=>[row.id,row]));
  const moreInstitutions=$('#aa-more-institutions');
  const rowFilters=[...root.querySelectorAll('[data-row-kind]')];
  const sharedFilter=selector=>timeline.app.querySelector(selector);
  const subjectToggle=sharedFilter('#aa-subject-toggle'), subjectPanel=sharedFilter('#aa-subject-panel');
  const subjectSearch=sharedFilter('#aa-subject-search'), subjectResults=sharedFilter('#aa-subject-results');
  const subjectTags=sharedFilter('#aa-subject-tags'), subjectClear=sharedFilter('#aa-subject-clear');
  const categorySelections=[...subjectPanel.querySelectorAll('[data-select-category]')];
  const subjectType=sharedFilter('#aa-subject-type'), selectSubjectType=sharedFilter('#aa-subject-select-type');
  const allPapers=sharedFilter('#river-all-papers'), subjectTypes=indexSubjectTypes(data);
  subjectType.innerHTML+=`<optgroup label="人物">${subjectTypes.options(subjectTypes.people)}</optgroup>`+
    `<optgroup label="机构">${subjectTypes.options(subjectTypes.organizations)}</optgroup>`;
  const subjectOptions=allRows.map(row=>({row,keywords:[row.name,row.label,row.id,...subjectTypes.labelsFor(row.id)].filter(Boolean).join(' ').toLowerCase()}));
  for(const option of subjectType.options)option.dataset.count=subjectOptions.filter(({row})=>subjectTypes.matches(row.id,option.value)).length;
  const subjectTypePicker=createRiverPicker(subjectType,{variant:'type',floating:true});
  const rowPages=$('.aa-pages'), rowCount=$('#aa-row-count');
  const rowPrev=$('#aa-row-prev'), rowNext=$('#aa-row-next');
  let rowKind='people', rowPage=0, rowsPerPage=8, rowRoster=[];
  const monthlyRowLimit=5;
  const rosterRecordsByYear=new Map();
  let monthlyRosters=null;
  const activityByYear=new Map(), yearsBySubject=new Map();
  function rebuildMilestones(){
    recordsByYearAndSubject.clear();
    yearsBySubject.clear();
    milestonesByYear.clear();
    activityByYear.clear();
    for(const [y,records] of allEventsByYear){
      const milestones=timeline.includeAllPapers?records:records.filter(globalMilestone);
      milestonesByYear.set(y,milestones);
      activityByYear.set(y,new Set(milestones.flatMap(record=>{
        const change=branches.get(record.branch);
        return [record.lane,...(record.relatedOrganizations||[]),...displayParticipants(record,peopleById).map(member=>member.person),
          change?.from,change?.to].filter(id=>id&&(timeline.includeAllPapers||subjectMilestone(id)(record)));
      })));
    }
  }
  function yearsFor(id) {
    if(yearsBySubject.has(id))return yearsBySubject.get(id);
    const years=new Set();
    for(let y=min;y<=max;y++) {
      if(rolesFor(id,y).length||recordsFor(id,y).length) years.add(y);
    }
    yearsBySubject.set(id,years);
    return years;
  }
  const rowHeight=44, head=42, tail=30;
  let width=0, slots=8, cell=1, labelWidth=0;
  let position=year, destination=year, arrived=year, frame=0, wheelTimer=0, playing=false;
  let gesture=null, suppressClick=false;
  let gestureFrame=0, pendingPosition=null, detailAnimation;
  let track, band, activeColumn, keyboardColumn, columns=[], lastStart=-1, lastNearest=-1, lastFirstTick, lastEndTick;
  let visibleSubjects=new Set();
  // Center the playhead inside the year columns and stop scrolling at the data edges.
  const offsetFor = value => Math.max(0,Math.min(max-min+1-slots,value-min-(chartScale==='year'?Math.floor((slots-1)/2):(slots-1)/2)));
  const categoryOf=id=>groupById.has(id)?'organizations':'people';
  const categoryAllows=id=>rowKind==='all'||rowKind===categoryOf(id);
  const rowAllowed = row => pickedSubjects.size?pickedSubjects.has(row.id):categoryAllows(row.id)&&
    (categoryOf(row.id)==='people'||moreInstitutions.checked||primaryIds.has(row.id));
  const isPublication = record => byId.get(record.lane).kind==='publication';
  const yearRecords = (value,full=false) => pickedSubjects.size?rosterRecords(value,full):
    ((full?allEventsByYear:milestonesByYear).get(value)||[]).filter(record=>{
      if(isPublication(record)) return rowKind==='all' || (rowKind==='people' && record.people?.length);
      return rowAllowed(byId.get(record.lane)) || (rowKind==='people' && record.people?.length);
    });
  function updateRoster() {
    rosterRecordsByYear.clear();
    monthlyRosters=null;
    const rows=allRows.filter(rowAllowed);
    if(rowKind==='all'){
      const people=rows.filter(row=>peopleById.has(row.id));
      const organizations=rows.filter(row=>groupById.has(row.id));
      rowRoster=[];
      for(let i=0;i<Math.max(people.length,organizations.length);i++){
        if(people[i]) rowRoster.push(people[i]);
        if(organizations[i]) rowRoster.push(organizations[i]);
      }
    }else rowRoster=rows;
    const counts=Array(max-min+1).fill(0);
    for(const row of rowRoster) for(const y of yearsFor(row.id)) {
      if(!monthScale()||activityByYear.get(y)?.has(row.id)) counts[y-min]++;
    }
    const peak=Math.max(1,...counts);
    activity.replaceChildren(...counts.map((count,index)=>{
      const bar=document.createElement('span');
      bar.dataset.year=String(min+index);
      bar.style.setProperty('--activity',100*count/peak+'%');
      return bar;
    }));
  }
  function displayedRows() {
    if(monthScale()){
      let rows=rowRoster;
      if(!pickedSubjects.size){
        rows=month?rollingMonthlyRows():rowRoster.filter(row=>
          recordsFor(row.id,year).some(record=>!monthOf(record)));
      }
      return pageRows(rows,pickedSubjects.size?'当前分类没有选中的人物或机构。':monthLabel()+'暂无事件。');
    }
    const active=activityByYear.get(arrived);
    const rows=pickedSubjects.size?rowRoster:rowRoster.filter(row=>active?.has(row.id));
    return pageRows(rows,'当前分类没有选中的人物或机构。');
  }
  function rollingMonthlyRows(){
    if(!monthlyRosters){
      const subjectsByMonth=new Map();
      for(const row of rowRoster){
        for(const y of milestonesByYear.keys()){
          for(const record of recordsFor(row.id,y)){
            const m=monthOf(record);
            if(!m) continue;
            const index=y*12+m-1;
            if(!subjectsByMonth.has(index)) subjectsByMonth.set(index,new Set());
            subjectsByMonth.get(index).add(row);
          }
        }
      }
      const lastEvent=new Map();
      let retained=[];
      // Replay the roster in calendar order so seeking to a month always shows the same people.
      monthlyRosters=[...subjectsByMonth].sort(([a],[b])=>a-b).map(([index,active])=>{
        const entering=[...active].filter(row=>!retained.includes(row));
        const availableToLeave=retained.filter(row=>!active.has(row))
          .sort((a,b)=>lastEvent.get(a)-lastEvent.get(b));
        const removals=Math.max(0,retained.length+entering.length-monthlyRowLimit);
        const leaving=new Set(availableToLeave.slice(0,removals));
        retained=[...retained.filter(row=>!leaving.has(row)),...entering].slice(0,monthlyRowLimit);
        for(const row of active) lastEvent.set(row,index);
        const overflow=entering.filter(row=>!retained.includes(row));
        return {index,retained,overflow};
      });
    }
    const index=monthIndex();
    const latest=monthlyRosters.findLast(entry=>entry.index<=index);
    if(!latest) return [];
    return latest.index===index?[...latest.retained,...latest.overflow]:latest.retained;
  }
  function pageRows(rows,emptyText) {
    const lastPage=Math.max(0,Math.ceil(rows.length/rowsPerPage)-1);
    rowPage=Math.min(rowPage,lastPage);
    const start=rowPage*rowsPerPage;
    const end=Math.min(start+rowsPerPage,rows.length);
    rowPages.hidden=lastPage===0;
    rowPrev.disabled=rowPage===0;
    rowNext.disabled=rowPage===lastPage;
    rowCount.textContent=`${rowKind==='people'?'人物':rowKind==='organizations'?'机构':'主体'} ${end?start+1:0}–${end} / ${rows.length}`;
    $('#aa-no-rows').hidden=rows.length!==0;
    $('#aa-no-rows').textContent=emptyText;
    return rows.slice(start,end);
  }
  function chartLink(content,x,y,w,h,attrs,title='') {
    return `<a href="#aa-detail-anchor" ${attrs}>${title?`<title>${title}</title>`:''}<rect class="aa-hit" x="${x}" y="${y}" width="${w}" height="${h}"/>${content}</a>`;
  }
  function fitLabel(text,available) {
    const characters=[...text];
    const widths=characters.map(char=>/[^\x00-\x7F]/.test(char)?12:7);
    if(widths.reduce((sum,next)=>sum+next,0)<=available) return text;
    let used=11, end=0;
    while(end<widths.length && used+widths[end]<=available) used+=widths[end++];
    return characters.slice(0,end).join('')+'…';
  }
  function eventMark(row, y, index, calendarMonth=null) {
    if(!yearsFor(row.id).has(y)) return '';
    const rows=distinctRecords(recordsFor(row.id,y)).filter(record=>calendarMonth===null||monthOf(record)===calendarMonth);
    if(calendarMonth!==null&&!rows.length) return '';
    const edges=calendarMonth===null?spansFor(row.id).filter(span=>touchesYear(span,y)):[];
    const roles=rolesFor(row.id,y);
    const orgRow=groupById.has(row.id);
    const mid=head+(index+.5)*rowHeight;
    const descriptions=[...rows.map(e=>e.title),...roles.map(role=>orgRow?`${name(role.person)} · ${role.role}`:`${name(role.org)} · ${role.role}`)];
    const lead=`${name(row.id)} · ${y}`;
    const attrs=`data-lane="${row.id}" data-year="${y}" data-mode="node"${calendarMonth===null?'':' data-month="'+calendarMonth+'"'}`;
    if (!rows.length && !edges.length) {
      const description=escape(`${lead}：${descriptions.join('；')}`);
      return chartLink(`<path class="aa-period-glow" d="M4 ${mid+14}H${cell-4}"/>`,
        0,mid-rowHeight/2,cell,rowHeight,`${attrs} aria-label="${description}" class="aa-period"`,description);
    }
    const record=rows.find(item=>item.lane===row.id&&item.branch)||
      rows.find(item=>item.lane===row.id)||rows.find(item=>item.branch)||rows[0];
    const careerChange=record&&(eventCareerChanges(record,branches,row.id)[0]||branches.get(record.branch));
    const change=orgRow||careerChange?.person===row.id?careerChange:undefined;
    const startsHere=span=>span.start.startsWith(String(y)) && !span.continuesAtStart;
    const span=edges.find(item=>startsHere(item) && item.start!==item.end)||edges.find(startsHere)||edges.at(-1);
    const org=groupById.get(change?.to || span?.org);
    const peopleHere=new Set(roles.map(role=>role.person)).size;
    const destinationRole=change?roles.find(role=>role.org===change.to && role.start.startsWith(String(y))):null;
    const [verb,subject]=record?rowRecordLabel(record,change,row,orgRow,destinationRole):
      orgRow?['关联',`${peopleHere} 人`]:almanacRoleLabel(span,y,org);
    const separator=/^[\x00-\x7F]/.test(subject)?' ':'';
    const action=verb+separator+subject;
    const description=escape(`${lead} · ${action}：${descriptions.join('；')}`);
    const canArrive=record || !orgRow && startsHere(span);
    const date=record?.date || span?.start;
    const knownStamp=date?.length===7?Number(date.slice(5))+'月':date?.length===10?date.slice(5).replace('-','.') : '';
    const stamp=knownStamp&&record?.dateEvidence?.kind==='inferred'?'约'+knownStamp+'＊':knownStamp;
    const more=rows.length>1?`+${rows.length-1}`:'';
    const caption=cell>=103?[stamp,more].filter(Boolean).join(' · '):more||stamp;
    const meta=verb.length*11+caption.length*7+24<=cell?caption:'';
    const currentVerb=fitLabel(verb,cell-22);
    const color=row.series||org?.series||2;
    const changeTrack=change?`<path class="aa-change-track" d="M0 ${mid+19}H${cell*.24} C${cell*.46} ${mid+19} ${cell*.45} ${mid+14} ${cell*.64} ${mid+14}H${cell}"/>`:'';
    const card=canArrive?`<g class="aa-event-card" style="--aa-enter-delay:${index*25}ms">
      <rect class="aa-card-bg" x="4" y="${mid-18}" width="${cell-8}" height="31" rx="7"/>
      <text class="aa-card-verb" x="11" y="${subject?mid-6:mid+2}">${escape(currentVerb)}</text>
      ${meta?`<text class="aa-card-meta" x="${cell-10}" y="${mid-6}" text-anchor="end">${escape(meta)}</text>`:''}
      ${subject?`<text class="aa-card-subject" x="11" y="${mid+8}">${escape(fitLabel(subject,cell-22))}</text>`:''}
      <circle class="aa-card-pin" cx="${cell/2}" cy="${mid+15}" r="2.2"/>
    </g>`:'';
    return chartLink(`${changeTrack}<g class="${change?'aa-change':record?'aa-milestone':'aa-affiliation'}${canArrive?' aa-can-arrive':''}" style="--aa-series:var(--aa-series-${color})" aria-hidden="true">
      <g class="aa-quiet-mark"><rect class="aa-mark-bg" x="4" y="${mid-10}" width="${cell-8}" height="20" rx="6"/><circle class="aa-quiet-dot" cx="11" cy="${mid}" r="2"/><text x="17" y="${mid+4}">${escape(fitLabel(action,cell-25))}</text></g>${card}</g>`,
      0,mid-rowHeight/2,cell,rowHeight,`${attrs} aria-label="${description}" data-tooltip="${description}"`);
  }
  function overviewMark(row,y,index) {
    if(!yearsFor(row.id).has(y)) return '';
    const records=distinctRecords(recordsFor(row.id,y));
    const mid=head+(index+.5)*rowHeight;
    const label=escape(`${name(row.id)} · ${y} 年${records.length?` · ${records.length} 条事件`:' · 履历'}`);
    const marker=records.length?`<circle class="aa-overview-dot${records.some(record=>record.branch)?' aa-overview-change':''}"
      cx="${cell/2}" cy="${mid+2}" r="${Math.min(2.9,Math.max(1.2,cell*.32))}"/>`:'';
    return chartLink(marker,0,mid-rowHeight/2,cell,rowHeight,
      `data-lane="${row.id}" data-year="${y}" data-mode="node" class="aa-overview-node" aria-label="${label}"`,label);
  }
  function rowRecordLabel(record,change,row,orgRow,destinationRole){
    const standard=almanacRecordLabel(record,change,row,groupById,destinationRole);
    if(orgRow||record.lane===row.id||change?.person===row.id) return standard;
    const role=record.participants?.find(member=>member.person===row.id)?.role||'';
    const named=role.match(/^(回任|担任|出任|接任|就任)\s*(.+)$/);
    if(named) return [named[1],named[2]];
    if(/贡献名单/.test(role)) return ['贡献',record.model?.name||record.short];
    if(record.paper?.authors.some(author=>author.person===row.id)) return ['署名',record.short];
    return ['相关',record.short||standard[1]];
  }
  function organizationBands(id,mid) {
    const ranges=[];
    const spans=[...spansFor(id)].sort((a,b)=>a.start.localeCompare(b.start));
    for(const span of spans){
      const start=Number(span.start.slice(0,4)),end=Number(span.end.slice(0,4));
      const previous=ranges.at(-1);
      if(previous && start<=previous.end+1) previous.end=Math.max(end,previous.end);
      else ranges.push({start,end});
    }
    const inset=Math.min(3,cell*.12);
    return ranges.map(({start,end})=>
      `<path class="aa-affiliation-line" data-org="${id}" d="M${(start-min)*cell+inset} ${mid+13}H${(end-min+1)*cell-inset}" stroke="var(--aa-series-${groupById.get(id).series})"/>`).join('');
  }
  function affiliationBands(person,mid) {
    const visualRows=[];
    const inset=Math.min(3,cell*.12);
    return [...spansFor(person)].sort((a,b)=>a.start.localeCompare(b.start)).map(span=>{
      const start=Number(span.start.slice(0,4)),end=Number(span.end.slice(0,4));
      const free=visualRows.findIndex(occupiedUntil=>occupiedUntil<start);
      const row=free>=0?free:visualRows.length;
      visualRows[row]=end;
      const y=mid+14+Math.min(row,2)*3;
      return `<path class="aa-affiliation-line" data-person="${person}" data-org="${span.org}" d="M${(start-min)*cell+inset} ${y}H${(end-min+1)*cell-inset}" stroke="var(--aa-series-${groupById.get(span.org).series})"/>`;
    }).join('');
  }
  function measureChart() {
    width=Math.round(host.getBoundingClientRect().width)||736;
    const firstRow=rowPage*rowsPerPage;
    rowsPerPage=monthScale()?monthlyRowLimit:width<520?6:8;
    rowPage=Math.floor(firstRow/rowsPerPage);
    slots=monthScale()?(width<480?3:width<750?5:7):chartScale==='year'?(width<480?2:width<750?3:6):max-min+1;
    labelWidth=width<430?119:width<650?137:154;
    cell=(width-labelWidth)/slots;
    if(monthScale()) renderMonth();
    else buildChart(displayedRows());
  }
  let rowMotion, rowSequence=0;
  const svgElement=name=>document.createElementNS('http://www.w3.org/2000/svg',name);
  function rowParts(svg) {
    const rows=new Map([...svg.querySelectorAll('.aa-row-labels > a[data-lane]')].map((label,index)=>[
      label.dataset.lane,{base:head+index*rowHeight,parts:[{element:label,layer:'labels'}]}
    ]));
    for(const element of svg.querySelectorAll('[data-row-guide]')){
      rows.get(element.dataset.rowGuide)?.parts.push({element,layer:element.dataset.rowLayer});
    }
    const displayed=[...svg.querySelectorAll('.aa-track > .aa-column')];
    const start=Math.max(0,displayed.findIndex(column=>column.style.visibility==='visible')-1);
    for(const column of displayed.slice(start,start+slots+4)){
      for(const element of column.children) {
        if(!element.dataset.lane) continue;
        rows.get(element.dataset.lane)?.parts.push({element,layer:'time',column});
      }
    }
    return rows;
  }
  function rowSnapshot(svg) {
    const rows=rowParts(svg);
    if(!rowMotion) return rows;
    for(const [id,move] of rowMotion.moves){
      const visual=getComputedStyle(move.group);
      const y=move.row.base+(visual.transform==='none'?0:new DOMMatrix(visual.transform).m42);
      const alpha=Number(visual.opacity);
      if(alpha>.01) rows.set(id,{...(rows.get(id)??move.row),y,alpha});
    }
    return rows;
  }
  function animateRoster(previous,svg) {
    rowMotion=null;
    if(!previous) return;
    const current=rowParts(svg);
    const rowBottom=Number(svg.getAttribute('height'))-tail;
    const layer=svgElement('g'), clipped=svgElement('g');
    const labels=svgElement('g'), guides=svgElement('g'), time=svgElement('g'), timeClip=svgElement('g');
    const motionId='aa-row-animation-'+(++rowSequence);
    const clip=svgElement('clipPath'), bounds=svgElement('rect');
    clip.id=motionId;
    bounds.setAttribute('width',width);
    bounds.setAttribute('y',head-2);
    bounds.setAttribute('height',Math.max(4,rowBottom-head+7));
    clip.append(bounds);
    svg.querySelector('defs').append(clip);
    clipped.setAttribute('clip-path','url(#'+motionId+')');
    timeClip.setAttribute('clip-path','url(#aa-viewport)');
    guides.setAttribute('mask','url(#aa-lane-mask)');
    timeClip.append(time);
    clipped.append(guides,timeClip,labels);
    layer.append(clipped);
    layer.setAttribute('aria-hidden','true');
    layer.setAttribute('inert','');
    layer.setAttribute('pointer-events','none');
    layer.dataset.rowTransition='';
    svg.append(layer);
    time.setAttribute('transform',track.getAttribute('transform'));
    const moves=new Map();
    const animations=[];
    const targets={labels,guides,time};
    let entering=0;
    function copyPart(part,group){
      const copy=part.element.cloneNode(true);
      copy.style.visibility='';
      copy.removeAttribute('href');
      copy.removeAttribute('tabindex');
      copy.removeAttribute('data-tooltip');
      copy.removeAttribute('data-arrives');
      copy.removeAttribute('data-row-guide');
      copy.removeAttribute('data-lane');
      if(part.column){
        const column=svgElement('g');
        column.setAttribute('class',part.column.classList.contains('aa-arrival')?'aa-column aa-arrival':'aa-column');
        const ordinal=part.column.dataset.monthOrdinal;
        const at=monthScale()&&ordinal?'translate('+((Number(ordinal)-monthAxisStart)*cell)+' 0)':part.column.getAttribute('transform');
        column.setAttribute('transform',at);
        column.append(copy);
        group.append(column);
      } else group.append(copy);
    }
    const left=[...previous.keys()].filter(id=>!current.has(id));
    for(const id of [...left,...current.keys()]){
      const old=previous.get(id), next=current.get(id), row=next??old;
      const from=old?.y??old?.base??rowBottom+rowHeight*.62;
      const to=next?.base??rowBottom+rowHeight*.94;
      const alphaFrom=old?.alpha??(old?1:0), alphaTo=next?1:0;
      if(Math.abs(from-to)<.1 && Math.abs(alphaFrom-alphaTo)<.01) continue;
      const groups=new Map();
      for(const part of row.parts) {
        if(!groups.has(part.layer)){
          const group=svgElement('g');
          group.dataset.rowActor=id;
          group.dataset.rowAction=next?(old?'shift':'enter'):'leave';
          targets[part.layer].append(group);
          groups.set(part.layer,group);
        }
        copyPart(part,groups.get(part.layer));
        if(next) part.element.style.visibility='hidden';
      }
      const duration=next?(old?440:580):680;
      const delay=next&&!old?75+entering++*30:0;
      const animationOptions={duration,delay,easing:'cubic-bezier(.28,.57,.38,1)',fill:'both'};
      const keyframes=[{transform:'translateY('+(from-row.base)+'px)',opacity:alphaFrom}];
      if(!next) keyframes.push({
        offset:.56,transform:'translateY('+(from+(to-from)*.56-row.base)+'px)',opacity:alphaFrom*.23
      });
      keyframes.push({transform:'translateY('+(to-row.base)+'px)',opacity:alphaTo});
      for(const group of groups.values()) {
        const animation=group.animate(keyframes,animationOptions);
        animations.push(animation.finished.catch(()=>{}));
      }
      if(groups.size) moves.set(id,{row,group:groups.values().next().value});
    }
    const scene={moves,time};
    rowMotion=scene;
    Promise.all(animations).then(()=>{
      if(rowMotion!==scene) return;
      for(const id of moves.keys()){
        for(const part of current.get(id)?.parts??[]) part.element.style.visibility='';
      }
      layer.remove();
      clip.remove();
      rowMotion=null;
    });
  }

  function buildChart(rows,animateArrival=false) {
    const oldChart=host.querySelector('.aa-chart');
    const previous=animateArrival&&monthScale()&&!reducedMotion.matches&&oldChart
      ?rowSnapshot(oldChart):null;
    const height=head+(monthScale()?rowsPerPage:rows.length)*rowHeight+tail;
    const heading=rowKind==='all'?'人物 / 机构':rowKind==='organizations'?'机构':'人物';
    let labels=`<text class="aa-secondary" x="12" y="24">${heading}</text>`, lanes='', years='', affiliations='';
    for (const [index,row] of rows.entries()) {
      const y=head+index*rowHeight, mid=y+rowHeight/2, group=groupById.has(row.id);
      const color=`var(--aa-series-${row.series||2})`;
      affiliations+=`<g data-row-guide="${row.id}" data-row-layer="time">${monthScale()?monthBands(row,mid):group?organizationBands(row.id,mid):affiliationBands(row.id,mid)}</g>`;
      const avatar=group&&!assets[row.id]
        ?`<circle class="aa-symbol-disc" cx="13" cy="13" r="12"/><text class="aa-symbol" x="13" y="17" text-anchor="middle">${escape(row.label[0])}</text>`
        :`<image href="${portraitURL(row)}" width="26" height="26" preserveAspectRatio="xMidYMid slice" clip-path="url(#aa-avatar-clip)"/><circle class="aa-avatar-outline" cx="13" cy="13" r="12.5"/>`;
      lanes+=`<g data-row-guide="${row.id}" data-row-layer="guides" class="aa-lane${group?' aa-group-lane':''}" style="color:${color}"><path d="M${labelWidth} ${mid}H${width}"/></g>`;
      labels+=chartLink(`<g class="aa-label-avatar" transform="translate(12 ${mid-13})" style="color:${color}">${avatar}</g><text class="${group?'aa-group-label':'aa-name'}" x="46" y="${mid+4}">${escape(fitLabel(row.label,labelWidth-48))}</text>`,0,y,labelWidth-4,rowHeight,`data-lane="${row.id}" data-mode="person" aria-label="${escape(name(row.id))}：查看全部已收录节点"`);
    }
    const axis=monthScale()?monthColumns():Array.from({length:max-min+1},(_,index)=>({y:index+min,m:null,index}));
    for (const {y,m,index} of axis) {
      const first=chartScale==='overview'&&y===min, last=chartScale==='overview'&&y===max;
      const tickX=first?3:last?cell-3:cell/2;
      const align=first?'start':last?'end':'middle';
      const hitWidth=chartScale==='overview'?28:cell;
      const hitX=first?0:last?cell-hitWidth:(cell-hitWidth)/2;
      const label=m===null?y:m===1?y+'/01':String(m).padStart(2,'0')+' 月';
      const tickLabel=cy=>`<text class="aa-secondary" text-anchor="${align}" x="${tickX}" y="${cy}">${label}</text>`;
      const title=chartLink(tickLabel(24),hitX,0,hitWidth,head,`data-year="${y}"${m===null?'':' data-month="'+m+'"'} aria-label="对照 ${m===null?y+' 年':monthLabel(m,y)}"`);
      const decade=y===min||y===max||y%10===0 && Math.min(y-min,max-y)*cell>=38;
      const marks=chartScale==='overview'?overviewMark:eventMark;
      const monthTicks=chartScale==='year'?`<g class="aa-month-ticks" aria-hidden="true">${Array.from({length:12},(_,i)=>{
        const x=i*cell/12,major=i%3===0;
        return `<path d="M${x} ${major?29:32}V36 M${x} ${height-tail}v${major?7:4}"/>${major?`<text x="${x+2}" y="39">${i+1}</text>`:''}`;
      }).join('')}</g>`:'';
      years+=`<g class="aa-column${decade?' aa-decade':''}" data-year="${y}"${m===null?'':' data-month-ordinal="'+(y*12+m-1)+'"'} transform="translate(${index*cell} 0)">${title}<line class="aa-grid" x1="${cell/2}" x2="${cell/2}" y1="35" y2="${height-tail}"/>${monthTicks}${rows.map((r,i)=>marks(r,y,i,m)).join('')}${tickLabel(height-6)}</g>`;
    }
    const focus=host.contains(document.activeElement)?document.activeElement.dataset:null;
    visibleSubjects=new Set(rows.map(row=>row.id));
    host.innerHTML=`<svg class="aa-chart aa-chart--${chartScale}${monthScale()&&!rows.length?' aa-empty-month':''}${monthScale()&&!month?' aa-year-precision':''}" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-labelledby="aa-svg-title">
      <title id="aa-svg-title">AI 年表，可左右拖动或通过年份导航浏览</title>
      <defs>
        <clipPath id="aa-viewport"><rect x="${labelWidth}" width="${width-labelWidth}" height="${height}"/></clipPath>
        <clipPath id="aa-avatar-clip"><circle cx="13" cy="13" r="13"/></clipPath>
        <linearGradient id="aa-lane-fade" gradientUnits="userSpaceOnUse" x1="${labelWidth}" x2="${width}"><stop stop-color="white" stop-opacity="0"/><stop offset="10%" stop-color="white"/><stop offset="88%" stop-color="white"/><stop offset="100%" stop-color="white" stop-opacity="0"/></linearGradient>
        <mask id="aa-lane-mask" maskUnits="userSpaceOnUse" x="${labelWidth}" y="0" width="${width-labelWidth}" height="${height}"><rect x="${labelWidth}" width="${width-labelWidth}" height="${height}" fill="url(#aa-lane-fade)"/></mask>
      </defs>
      <g mask="url(#aa-lane-mask)">${lanes}</g>
      <g clip-path="url(#aa-viewport)">
        <g class="aa-playhead" pointer-events="none"><rect class="aa-year-band" width="${cell}" height="${height}"/><path class="aa-needle" d="M${cell/2} 34V${height-tail}"/><circle class="aa-needle-tip" cx="${cell/2}" cy="34" r="2.5"/></g>
        <g class="aa-track"><g aria-hidden="true">${affiliations}</g>${years}</g>
      </g><g class="aa-row-labels">${labels}</g>
      ${monthScale()&&!rows.length?`<text class="aa-month-empty-label" x="${labelWidth+(width-labelWidth)*.5}" y="${head+(height-head-tail)*.46}" text-anchor="middle">这个月暂无事件</text>`:''}
    </svg>`;
    track=$('.aa-track'); band=$('.aa-playhead');
    columns=[...host.querySelectorAll('.aa-column')];
    activeColumn=keyboardColumn=null;
    showArrival(animateArrival);
    lastStart=-1;
    lastNearest=Math.round(offsetFor(position));
    if(monthScale()) paintMonthAxis(monthPosition);
    else paint(position);
    highlight();
    animateRoster(previous,host.querySelector('.aa-chart'));
    if (focus) [...host.querySelectorAll('a')].find(a=>a.dataset.lane===focus.lane && a.dataset.year===focus.year && a.dataset.month===focus.month && a.dataset.mode===focus.mode)?.focus({preventScroll:true});
  }
  function showArrival(animate) {
    const column=monthScale()&&!month?null:columns[monthScale()?monthCellIndex()-monthAxisStart:arrived-min];
    if(column===activeColumn) return;
    activeColumn?.classList.remove('aa-arrival','aa-enter');
    activeColumn=column;
    column?.classList.add('aa-arrival');
    if(animate) column?.classList.add('aa-enter');
  }
  function highlight() {
    host.querySelectorAll('[aria-current=true]').forEach(el=>el.removeAttribute('aria-current'));
    const selected=monthScale()&&!month?null:columns[monthScale()?monthCellIndex()-monthAxisStart:year-min];
    selected?.firstElementChild.setAttribute('aria-current','true');
    if (mode==='node') selected?.querySelector(`[data-lane="${selectedLane}"]`)?.setAttribute('aria-current','true');
    if (mode==='person') host.querySelector(`[data-mode="person"][data-lane="${selectedLane}"]`)?.setAttribute('aria-current','true');
    if(!monthScale() && keyboardColumn!==columns[year-min]){
      keyboardColumn?.querySelectorAll('.aa-overview-node').forEach(link=>link.setAttribute('tabindex','-1'));
      keyboardColumn=columns[year-min];
      keyboardColumn.querySelectorAll('.aa-overview-node').forEach(link=>link.setAttribute('tabindex','0'));
    }
  }
  const eventReadTime=3300;
  let monthAxisStart=0, monthAxisEnd=0, visibleMonthYear=null, lastRenderedMonth=null, monthPosition=null, lastMonthTicks='';
  let monthGesture, monthWheelTimer=0;
  function rosterRecords(y,full=false){
    if(full)return distinctRecords([...new Set(rowRoster.flatMap(row=>recordsFor(row.id,y,true)))]);
    if(!rosterRecordsByYear.has(y)){
      const records=[...new Set(rowRoster.flatMap(row=>recordsFor(row.id,y)))];
      rosterRecordsByYear.set(y,distinctRecords(records));
    }
    return rosterRecordsByYear.get(y);
  }
  const monthRecords=(full=false)=>sort(rosterRecords(year,full).filter(record=>monthOf(record)===month));
  const monthLimit=index=>Math.max(min*12,Math.min(finalMonth,index));
  const monthCellIndex=()=>year*12+Math.max(1,month)-1;
  function monthCoordinate(time) {
    const date=new Date(time);
    const y=date.getUTCFullYear(),m=date.getUTCMonth();
    const length=new Date(Date.UTC(y,m+1,0)).getUTCDate();
    return y*12+m+(date.getUTCDate()-1)/length;
  }
  function monthBands(row,mid){
    const left=monthAxisStart,right=monthAxisStart+axisMonthCount();
    return spansFor(row.id).map((span,index)=>{
      const start=Math.max(left,monthCoordinate(careerDate(span.start,'start')));
      const finish=Math.min(right,monthCoordinate(careerDate(span.end,'end')+86400000));
      if(start>=finish) return '';
      const y=mid+13+((index%3)*3);
      return `<path class="aa-affiliation-line" fill="none" stroke="var(--aa-series-${groupById.get(span.org).series})" d="M${(start-left)*cell} ${y}H${(finish-left)*cell}"/>`;
    }).join('');
  }
  const axisMonthCount=()=>monthAxisEnd-monthAxisStart+1;
  function monthColumns(){
    return Array.from({length:axisMonthCount()},(_,index)=>{
      const value=monthAxisStart+index;
      return {y:Math.floor(value/12),m:value%12+1,index};
    });
  }
  function paintMonthAxis(next){
    if(!monthScale()||!track||!columns.length) return;
    const beforeFirstMonth=playing&&monthAxisStart===min*12 ? .5 : 0;
    const afterLastMonth=playing&&monthAxisEnd===finalMonth?Math.max(0,monthPositionAtTime(calendarEnd)-finalMonth):0;
    monthPosition=Math.max(monthAxisStart-beforeFirstMonth,Math.min(monthAxisEnd+afterLastMonth,next));
    const local=monthPosition-monthAxisStart;
    const offset=Math.max(0,Math.min(columns.length-slots,local-(slots-1)/2));
    const shift=`translate(${labelWidth-offset*cell} 0)`;
    track.setAttribute('transform',shift);
    band.setAttribute('transform',`translate(${labelWidth+(local-offset)*cell} 0)`);
    if(rowMotion) rowMotion.time.setAttribute('transform',shift);
    const windowKey=[Math.floor(offset),Math.ceil(offset+slots),Math.ceil(offset-.29),Math.floor(offset+slots-.71)].join('/');
    if(windowKey===lastMonthTicks) return;
    lastMonthTicks=windowKey;
    for(const [index,column] of columns.entries()){
      const visible=index+1>offset&&index<offset+slots;
      column.style.visibility=visible?'visible':'hidden';
      const partial=index+.5<offset+.21||index+.5>offset+slots-.21;
      column.classList.toggle('aa-cropped-tick',partial);
      for(const link of column.querySelectorAll('a')){
        link.setAttribute('tabindex',visible&&!partial?'0':'-1');
      }
    }
  }
  function setMonthAxisWindow(reference){
    const viewYear=Math.floor(reference/12);
    monthAxisStart=Math.max(min*12,(viewYear-1)*12);
    monthAxisEnd=Math.min(finalMonth,viewYear*12+23);
    lastMonthTicks='';
  }
  function paintMonthPlayback(next){
    if(!monthScale()){
      monthPosition=next;
      paint(clamp((next+.5)/12));
      const index=Math.floor(monthLimit(next+.5)),nextYear=Math.floor(index/12);
      if(nextYear!==year){
        month=index%12+1;
        setSelection(nextYear,'year',null,true);
      }
      return;
    }
    const margin=slots+1;
    if(next>=monthAxisEnd-margin&&monthAxisEnd<finalMonth){
      setMonthAxisWindow(next);
      monthPosition=next;
      buildChart(displayedRows());
    }else paintMonthAxis(next);
    const index=Math.round(monthLimit(next));
    const label=monthLabel(index%12+1,Math.floor(index/12));
    if(rangeLabel.textContent!==label) rangeLabel.textContent=label;
  }
  function renderMonth(){
    const rows=displayedRows();
    const existing=[...visibleSubjects];
    const changed=visibleMonthYear!==null&&(year!==visibleMonthYear||month!==lastRenderedMonth||
      rows.length!==existing.length||rows.some((row,index)=>row.id!==existing[index]));
    visibleMonthYear=year;
    lastRenderedMonth=month;
    if(!playing||!Number.isFinite(monthPosition)) monthPosition=monthCellIndex();
    setMonthAxisWindow(monthPosition);
    buildChart(rows,changed);
    rangeLabel.textContent=monthLabel();
  }
  let monthMoveFrame=0, monthMoveTarget=null;
  function cancelMonthMove(){
    cancelAnimationFrame(monthMoveFrame);
    monthMoveFrame=0;
    monthMoveTarget=null;
    if(monthScale()){
      track?.style.removeProperty('opacity');
      band?.style.removeProperty('opacity');
    }
  }
  function moveMonthAxis(target,commit,arrive){
    cancelMonthMove();
    const start=monthPosition;
    const distance=target-start;
    if(reducedMotion.matches||!Number.isFinite(start)||Math.abs(distance)<.01){
      commit();
      arrive?.();
      return;
    }
    const nearby=target>=monthAxisStart&&target<monthAxisStart+columns.length;
    const direction=Math.sign(distance);
    monthMoveTarget=target;
    const duration=nearby?Math.min(610,305+Math.abs(distance)*55):460;
    const begin=performance.now();
    const ease=value=>(1-Math.cos(Math.PI*value))/2;
    let committed=false;
    function advance(now){
      const progress=Math.min(1,(now-begin)/duration);
      if(!committed&&progress>=(nearby ? .77 : .42)){
        committed=true;
        commit();
      }
      if(nearby) paintMonthAxis(start+distance*ease(progress));
      else {
        // Years outside the current SVG window enter from the same direction as the outgoing months.
        const segment=committed?(progress-.42)/.58:progress/.42;
        const blend=ease(segment);
        const point=committed?target-direction*(1-blend):start+direction*.65*blend;
        const opacity=committed ? .15+.85*blend : 1-.85*blend;
        paintMonthAxis(point);
        track.style.opacity=opacity;
        band.style.opacity=opacity;
      }
      publishMonth(monthPosition);
      if(progress<1) monthMoveFrame=requestAnimationFrame(advance);
      else {
        cancelMonthMove();
        arrive?.();
      }
    }
    monthMoveFrame=requestAnimationFrame(advance);
  }
  function settleMonth(index,lane=null,done){
    stopMotion();
    const value=monthLimit(Math.round(index));
    moveMonthAxis(value,()=>selectMonth(Math.floor(value/12),value%12+1,lane),()=>{
      save();
      done?.();
    });
  }
  host.addEventListener('pointerdown',event=>{
    if(!monthScale()||!event.isPrimary||event.button!==0) return;
    stopMotion();
    clearTimeout(monthWheelTimer);
    monthGesture={id:event.pointerId,x:event.clientX,y:event.clientY,start:monthPosition,moving:false};
    suppressClick=false;
  });
  window.addEventListener('pointermove',event=>{
    if(!monthGesture||event.pointerId!==monthGesture.id||!monthScale()) return;
    const dx=event.clientX-monthGesture.x;
    if(!monthGesture.moving){
      if(Math.abs(dx)<5) return;
      if(Math.abs(event.clientY-monthGesture.y)>Math.abs(dx)){monthGesture=null;return;}
      monthGesture.moving=true;
      suppressClick=true;
      host.setPointerCapture(event.pointerId);
      host.classList.add('aa-dragging');
    }
    paintMonthAxis(monthGesture.start-dx/cell);
    publishMonth(monthPosition);
  });
  function releaseMonth(event){
    if(!monthGesture||event.pointerId!==monthGesture.id) return;
    const moved=monthGesture.moving;
    monthGesture=null;
    host.classList.remove('aa-dragging');
    if(host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId);
    if(moved&&monthScale()) settleMonth(monthPosition);
  }
  window.addEventListener('pointerup',releaseMonth);
  window.addEventListener('pointercancel',releaseMonth);
  host.addEventListener('wheel',event=>{
    if(!monthScale()||event.ctrlKey||(!event.shiftKey&&Math.abs(event.deltaX)<=Math.abs(event.deltaY))) return;
    const delta=event.deltaX||event.deltaY;
    if(!delta) return;
    event.preventDefault();
    stopMotion();
    const factor=event.deltaMode===1?16:event.deltaMode===2?width:1;
    paintMonthAxis(monthPosition+delta*factor/cell);
    publishMonth(monthPosition);
    clearTimeout(monthWheelTimer);
    monthWheelTimer=setTimeout(()=>{if(monthScale()) settleMonth(monthPosition);},120);
  },{passive:false});

  function paint(next, refreshRows=false, forceArrival=false) {
    if(monthScale()){
      position=clamp(next);
      arrived=Math.round(position);
      slider.value=position;
      scale.style.setProperty('--progress',(position-min)/(max-min)*100+'%');
      overviewWindow.style.left=Math.max(0,(position-min-.5)/(max-min))*100+'%';
      overviewWindow.style.width=(1/(max-min)*100)+'%';
      return;
    }
    const before=position;
    position=clamp(next);
    // A card appears at the tick itself. Reversing between ticks keeps the last reached year.
    const reached=position>before?Math.floor(position):Math.ceil(position);
    const reachedAnotherYear=forceArrival?arrived!==Math.round(position):
      (position>before && reached>arrived) || (position<before && reached<arrived);
    if(reachedAnotherYear) {
      arrived=forceArrival?Math.round(position):reached;
      if(!pickedSubjects.size){rowPage=0;refreshRows=true;}
    }
    const progress=(position-min)/(max-min);
    const offset=offsetFor(position);
    const start=Math.floor(offset), nearest=Math.round(offset);
    if (refreshRows) {buildChart(displayedRows());return;}
    showArrival(false);
    track.setAttribute('transform',`translate(${labelWidth-offset*cell} 0)`);
    if(rowMotion) rowMotion.time.setAttribute('transform',track.getAttribute('transform'));
    band.setAttribute('transform',`translate(${labelWidth+(position-min-offset)*cell} 0)`);
    slider.value=position;
    scale.style.setProperty('--progress',progress*100+'%');
    const beginning=Math.max(0,(offset-.5)/(max-min));
    const ending=Math.min(1,(offset+slots-.5)/(max-min));
    overviewWindow.style.left=beginning*100+'%';
    overviewWindow.style.width=(ending-beginning)*100+'%';
    // Keep partial columns visible and limit keyboard navigation to readable columns.
    const tickInset=16/cell;
    const firstTick=Math.ceil(offset-.5+tickInset), endTick=Math.floor(offset+slots-.5-tickInset);
    if (lastStart!==start || nearest!==lastNearest || firstTick!==lastFirstTick || endTick!==lastEndTick) {
      columns.forEach((column,i)=>{
        const visible=i>=start && i<=start+slots;
        const showTick=chartScale==='overview'?column.classList.contains('aa-decade'):i>=firstTick&&i<=endTick;
        column.style.visibility=visible?'visible':'hidden';
        column.classList.toggle('aa-cropped-tick',!showTick);
        for (const link of column.querySelectorAll('a')) {
          const readable=link===column.firstElementChild?showTick:
            monthScale()?i>=nearest&&i<nearest+slots:i===year-min;
          link.setAttribute('tabindex',readable?'0':'-1');
        }
      });
      if(!monthScale()) $('#aa-range-label').textContent=`${min+nearest}–${min+nearest+slots-1}`;
      lastNearest=nearest;
      lastStart=start;
      lastFirstTick=firstTick;
      lastEndTick=endTick;
    }
  }
  function setSelection(value,nextMode='year',lane=null,force=false) {
    const next=Math.round(clamp(value));
    if (!force && next===year && nextMode===mode && lane===selectedLane) return;
    if(monthScale()&&next!==year){
      month=Math.min(month,monthsIn(next));
      rowPage=0;
    }
    const changedPeriod=year!==next||(monthScale()&&lastRenderedMonth!==month);
    year=next; mode=nextMode; selectedLane=lane;
    output.value=year;
    slider.setAttribute('aria-valuetext',year+' 年');
    $('#aa-prev').disabled=year===min;
    $('#aa-next').disabled=year===max;
    $('#aa-earlier').disabled=year===min&&(!monthScale()||month===1);
    $('#aa-later').disabled=year===max&&(!monthScale()||month===lastMonth);
    $('#aa-current').textContent=monthScale()?`${monthLabel()}　·　${monthRecords().length} 条记录`:
      `${year===max?metaYearLabel():year+' 年'}　·　${yearRecords(year).length} 条记录`;
    if(monthScale()) renderMonth();
    else {if(changedPeriod) buildChart(displayedRows());else highlight();}
    renderDetails();
    if(changedPeriod && !reducedMotion.matches){
      detailAnimation?.cancel();
      detailAnimation=$('#aa-detail').animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:190,easing:'cubic-bezier(.24,.72,.32,1)'});
    }
    if(!receivingDate&&!playing&&!monthMoveFrame&&(changedPeriod||timeline.time===null)){
      publishMonth(monthCellIndex());
    }
  }
  function scrub(next) {
    paint(next);
    setSelection(arrived);
  }
  function flushScrub() {
    cancelAnimationFrame(gestureFrame);
    gestureFrame=0;
    if(pendingPosition===null) return;
    const value=pendingPosition;
    pendingPosition=null;
    if(monthScale()) paint(value);
    else scrub(value);
  }
  function gestureScrub(next) {
    if(reducedMotion.matches) {scrub(next);return;}
    pendingPosition=next;
    if(!gestureFrame) gestureFrame=requestAnimationFrame(flushScrub);
  }
  function stopMotion() {
    cancelMonthMove();
    cancelAnimationFrame(frame);
    clearTimeout(wheelTimer);
    wheelTimer=0;
    frame=0;
    if (playing) {
      playing=false;
      playLabel.textContent='播放';
      playButton.setAttribute('aria-pressed','false');
      timeline.emit('playback',false);
      if(chartScale==='year'&&track) paint(year,false,true);
    }
    destination=position;
  }
  function settle(target,nextMode='year',lane=null,persist=true) {
    flushScrub();
    stopMotion();
    const from=position;
    destination=Math.round(clamp(target));
    const distance=destination-from;
    if (nextMode!=='year') setSelection(destination,nextMode,lane);
    const finish=()=>{
      frame=0;
      paint(destination,false,true);
      setSelection(destination,nextMode,lane);
      if (persist) save();
    };
    if (reducedMotion.matches || Math.abs(distance)<.002) {finish();return;}
    const duration=monthScale()?Math.min(380,150+Math.abs(distance)*63):Math.min(640,190+Math.abs(distance)*54);
    const start=performance.now();
    function advance(now) {
      const t=Math.min(1,(now-start)/duration);
      if (t>=1) {finish();return;}
      const value=from+distance*(1-(1-t)**3);
      if(monthScale()||nextMode!=='year') paint(value);
      else scrub(value);
      frame=requestAnimationFrame(advance);
    }
    frame=requestAnimationFrame(advance);
  }
  function togglePlayback() {timeline.emit('beat-toggle');}
  const metaYearLabel=()=>`${max} 年 · 截至 ${data.meta.asOf.slice(5).replace('-',' 月 ')} 日`;
  function sourceLinks(sourceIds) {
    return sourceIds.map(id=>{
      const source=data.sources[id];
      if(['user_document','user_input'].includes(source.access))return sourceLinkHTML(source);
      return `<a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer" data-tooltip="${escape(source.title)}">${escape(source.publisher)} ↗${source.access==='index'?'（索引核对）':''}</a>`;
    }).join('');
  }
  function eventHTML(event) {
    const precision=eventDatePrecisionLabel(event);
    const change=branches.get(event.branch);
    const context=eventParticipantsHTML(event,peopleById);
    const kind=event.model?event.model.name+' · '+event.model.stage:(kinds[event.type]||'公开事件');
    const artwork=eventArtwork(event,change,change?rolesFor(change.person):[]);
    const owner=isPublication(event)?'':`<div class="aa-owner">${escape(name(event.lane))}</div>`;
    const paths=eventCareerChanges(event,branches).map(change=>branchDiagram(change,groupById)).join('');
    return `<article class="aa-record" data-event="${event.id}"><div class="aa-record-head"><div><div class="aa-date"><time datetime="${escape(event.date)}">${escape(eventDateLabel(event).text)}</time> · ${precision}</div><h3>${escape(eventDisplayTitle(event,peopleById))}</h3>${owner}</div><img alt="" loading="lazy" src="${assets[artwork]}"></div>${paths}<p>${escape(event.summary)}</p>${event.dateEvidence?`<p class="aa-meta">${escape(eventDateEvidenceText(event))}</p>`:''}${context}<div class="aa-meta">${escape(kind)}${event.place?' · '+escape(event.place):''}</div><div class="aa-sources">${sourceLinks(event.sourceIds)}</div></article>`;
  }
  function positionsHTML(roles,owner,selectedYear,heading='求学与任职阶段') {
    if(!roles.length) return '';
    const list=roles.map(role=>{
      const heading=owner===role.person?name(role.org):`${name(role.person)} · ${name(role.org)}`;
      return `<li><strong>${escape(heading)}</strong><span>${escape(role.role)}</span><small>${careerRangeLabel(role,selectedYear)}</small><div class="aa-sources">${sourceLinks(role.sourceIds)}</div></li>`;
    }).join('');
    return `${heading?`<div class="aa-section-label">${heading}</div>`:''}<ul class="aa-positions">${list}</ul>`;
  }
  function archivedPapersHTML(rows,isMilestone){
    const papers=rows.filter(record=>!isMilestone(record));
    return papers.length?`<details class="aa-publications"${timeline.includeAllPapers?' open':''}><summary>其他论文与技术报告 · ${papers.length} 条</summary>${papers.map(eventHTML).join('')}</details>`:'';
  }
  function eventSection(label,rows){
    return rows.length?`<div class="aa-section-label">${label}</div>${rows.map(eventHTML).join('')}`:'';
  }
  function representativePapersHTML(rows,isMilestone){
    return eventSection('代表论文与报告',rows.filter(record=>isPaperEvent(record)&&isMilestone(record)));
  }
  function subjectDetailsHTML(rows,lane,positions){
    const ids=new Set(data.lifeTurningPoints?.[lane]);
    const turningPoints=rows.filter(record=>ids.has(record.id));
    const otherEvents=rows.filter(record=>!ids.has(record.id)&&!isPaperEvent(record));
    const isMilestone=subjectMilestone(lane);
    return eventSection('人生转折',turningPoints)+otherEvents.map(eventHTML).join('')+
      positions+representativePapersHTML(rows,isMilestone)+archivedPapersHTML(rows,isMilestone);
  }
  function renderDetails(expand=true) {
    const detail=$('#aa-detail'), title=$('#aa-detail-title');
    $('#aa-note-heading').textContent=mode==='person'?'履历档案':mode==='node'?'节点详情':monthScale()?'月度切片':'年度切片';
    let rows, lead='', html='';
    if(mode==='person' && selectedLane) {
      rows=sort(distinctRecords(subjectRecords(selectedLane,data.events)));
      const roles=rolesFor(selectedLane);
      title.textContent=`${name(selectedLane)} · ${roles.length} 个阶段 · ${rows.length} 条事件`;
      lead=byId.get(selectedLane).description || '';
      html=`<div class="aa-sources"><a href="#directory/${selectedLane}" data-almanac-link>查看单独时间线 ↗</a></div>`+
        subjectDetailsHTML(rows,selectedLane,positionsHTML(roles,selectedLane));
    } else if(mode==='node' && selectedLane) {
      rows=sort(distinctRecords(recordsFor(selectedLane,year,true)));
      if(monthScale()) rows=rows.filter(record=>monthOf(record)===month);
      title.textContent=`${name(selectedLane)} · ${monthScale()?monthLabel():year+' 年'}`;
      html=subjectDetailsHTML(rows,selectedLane,monthScale()?'':positionsHTML(rolesFor(selectedLane,year),selectedLane,year));
    } else {
      rows=monthScale()?monthRecords(true):sort(yearRecords(year,true));
      title.textContent=monthScale()?`${monthLabel()} · ${rows.length} 条记录`:
        `${year} 年 · 同年对照 · ${rows.length} 条记录`;
      const people=pickedSubjects.size?[...pickedSubjects]:[...peopleById.keys()];
      const turningIds=new Set(rowKind==='organizations'?[]:people.flatMap(id=>data.lifeTurningPoints?.[id]||[]));
      const turningPoints=rows.filter(e=>turningIds.has(e.id));
      const changes=rows.filter(e=>e.branch&&!turningIds.has(e.id));
      const otherEvents=rows.filter(e=>!e.branch&&!turningIds.has(e.id)&&!isPaperEvent(e));
      const industry=rowKind==='people'?[]:otherEvents.filter(e=>groupById.has(e.lane));
      const personal=otherEvents.filter(e=>rowKind==='people'||!groupById.has(e.lane));
      html+=eventSection('人生转折',turningPoints)+eventSection('人物经历',personal)+eventSection('组织流动',changes);
      const eventPeople=new Set(rows.filter(record=>!isPaperEvent(record)).flatMap(record=>[record.lane,...(record.people||[]),...(record.participants||[]).map(member=>member.person)]));
      const positions=[], continuing=[];
      const roleOwners=monthScale()?[]:pickedSubjects.size?rowRoster:rowKind==='organizations'?[]:data.people;
      const annualRoles=new Set(roleOwners.flatMap(row=>rolesFor(row.id,year)));
      for (const role of annualRoles) {
        const featured=eventPeople.has(role.person)||spansFor(role.person).some(span=>touchesYear(span,year)&&span.roles.includes(role));
        (featured?positions:continuing).push(role);
      }
      html+=positionsHTML(positions,null,year);
      if (continuing.length) html+=`<details class="aa-continuing"${rows.length || positions.length?'':' open'}><summary>延续中的履历 · ${continuing.length} 项</summary>${positionsHTML(continuing,null,year,'')}</details>`;
      const isMilestone=pickedSubjects.size?milestonesFor([...pickedSubjects]):globalMilestone;
      html+=eventSection('组织事件',industry)+representativePapersHTML(rows.filter(e=>!e.branch),isMilestone)+archivedPapersHTML(rows,isMilestone);
      if (!rows.length && !positions.length && !continuing.length) lead=monthScale()?'这个时间段暂无此类记录。':'这一年暂无此类记录。';
    }
    $('#aa-selection').textContent=lead;
    $('#aa-records').innerHTML=html;
    if(expand && !detail.open) detail.open=true;
  }
  // Convert screen pixels into years using the same scale as the moving track.
  const yearsPerPixel=()=>1/cell;
  const yearAt=x=>min+offsetFor(position)+(x-host.getBoundingClientRect().left-labelWidth)/cell-.5;
  host.addEventListener('dragstart',event=>event.preventDefault());
  host.addEventListener('pointerdown',event=>{
    if (monthScale() || !event.isPrimary || event.button!==0) return;
    stopMotion();
    suppressClick=false;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,from:position,lastX:event.clientX,time:event.timeStamp,velocity:0,dragging:false};
  });
  window.addEventListener('pointermove',event=>{
    if (!gesture || gesture.id!==event.pointerId) return;
    const dx=event.clientX-gesture.x, dy=event.clientY-gesture.y;
    if (!gesture.dragging) {
      if (Math.abs(dx)<5 && Math.abs(dy)<5) return;
      if (Math.abs(dx)<=Math.abs(dy)) {
        gesture=null;
        if (!Number.isInteger(position)) settle(position,mode,selectedLane);
        return;
      }
      gesture.dragging=true;
      suppressClick=true;
      host.setPointerCapture(event.pointerId);
      host.classList.add('aa-dragging');
    }
    const elapsed=Math.max(1,event.timeStamp-gesture.time);
    const speed=(gesture.lastX-event.clientX)*yearsPerPixel()/elapsed;
    gesture.velocity=elapsed>100?0:.6*speed+.4*gesture.velocity;
    gesture.time=event.timeStamp; gesture.lastX=event.clientX;
    gestureScrub(chartScale==='overview'?yearAt(event.clientX):gesture.from-dx*yearsPerPixel());
  });
  function release(event) {
    if (!gesture || gesture.id!==event.pointerId) return;
    flushScrub();
    const {velocity,time,dragging}=gesture;
    gesture=null;
    host.classList.remove('aa-dragging');
    if (host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId);
    const coast=monthScale() && dragging && event.type==='pointerup' && !reducedMotion.matches && event.timeStamp-time<90
      ?Math.max(-2,Math.min(2,velocity*140)):0;
    // A tap on a link is handled by its subsequent click.
    if (dragging || Math.abs(position-Math.round(position))>.001) settle(position+coast);
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  host.addEventListener('click',event=>{
    if (suppressClick && event.detail!==0) {event.preventDefault();return;}
    const link=event.target.closest('a[data-year], a[data-lane]');
    if (!link) {
      if(!monthScale() && event.detail && event.clientX-host.getBoundingClientRect().left>=labelWidth) settle(yearAt(event.clientX));
      return;
    }
    event.preventDefault();
    const next=link.dataset.year?Number(link.dataset.year):year;
    if(monthScale() && link.dataset.month){
      stopMotion();
      const lane=link.dataset.lane||null;
      settleMonth(next*12+Number(link.dataset.month)-1,lane,lane?showInspector:null);
      return;
    }
    settle(next,link.dataset.mode || 'year',link.dataset.lane || null);
    showInspector();
  });
  function showInspector() {
    const inspector=$('#aa-detail-anchor');
    inspector.scrollTop=0;
    const bounds=inspector.getBoundingClientRect();
    if (bounds.top<0 || bounds.top>window.innerHeight-180) inspector.scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'});
    $('#aa-detail-title').focus({preventScroll:true});
  }
  host.addEventListener('wheel',event=>{
    if (monthScale() || event.ctrlKey || (!event.shiftKey && Math.abs(event.deltaX)<=Math.abs(event.deltaY))) return;
    const delta=event.deltaX || event.deltaY;
    if (!delta) return;
    event.preventDefault();
    stopMotion();
    const unit=event.deltaMode===1?16:event.deltaMode===2?width:1;
    gestureScrub((pendingPosition??position)+delta*unit*yearsPerPixel());
    wheelTimer=setTimeout(()=>{flushScrub();settle(position);},120);
  },{passive:false});
  // A press on the ruler glides to its target. Dragging the thumb follows the hand.
  let rulerGesture=null;
  slider.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0) return;
    event.preventDefault();
    slider.focus({preventScroll:true});
    slider.setPointerCapture(event.pointerId);
    const bounds=scale.getBoundingClientRect();
    const valueAt=x=>clamp(min+(x-bounds.left)/bounds.width*(max-min));
    rulerGesture={id:event.pointerId,x:event.clientX,valueAt,dragging:false};
    settle(valueAt(event.clientX));
  });
  slider.addEventListener('pointermove',event=>{
    if (!rulerGesture || rulerGesture.id!==event.pointerId) return;
    if (!rulerGesture.dragging && Math.abs(event.clientX-rulerGesture.x)<3) return;
    rulerGesture.dragging=true;
    stopMotion();
    gestureScrub(rulerGesture.valueAt(event.clientX));
  });
  function releaseRuler(event) {
    if (!rulerGesture || rulerGesture.id!==event.pointerId) return;
    flushScrub();
    if (rulerGesture.dragging) settle(position);
    rulerGesture=null;
  }
  slider.addEventListener('pointerup',releaseRuler);
  slider.addEventListener('lostpointercapture',releaseRuler);
  slider.addEventListener('input',event=>{stopMotion();gestureScrub(Number(event.target.value));});
  slider.addEventListener('change',()=>{flushScrub();settle(position);});
  function stepBy(delta) {settle(Math.round(frame && !playing?destination:position)+delta);}
  slider.addEventListener('keydown',event=>{
    const steps={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageUp:slots,PageDown:-slots};
    if (Object.hasOwn(steps,event.key)) {event.preventDefault();stepBy(steps[event.key]);}
    if (event.key==='Home' || event.key==='End') {event.preventDefault();settle(event.key==='Home'?min:max);}
  });
  const monthIndex=()=>year*12+Math.max(1,month)-1;
  const finalMonth=max*12+lastMonth-1;
  function selectMonth(y,value,lane=null){
    if(y!==year||value!==month) rowPage=0;
    month=value;
    paint(playing&&!monthScale()&&Number.isFinite(monthPosition)?clamp((monthPosition+.5)/12):y);
    setSelection(y,lane?'node':'year',lane,true);
  }
  function goToMonth(index,done){
    const target=monthLimit(Math.round(index));
    moveMonthAxis(target,()=>selectMonth(Math.floor(target/12),target%12+1),done);
  }
  function stepMonth(delta){
    const from=monthMoveTarget??Math.round(monthPosition);
    stopMotion();
    if(!month) selectMonth(year,delta<0?monthsIn(year):1);
    else goToMonth(from+delta,save);
  }
  function playbackReadings(){
    const byTime=new Map(), riverMonths=new Set();
    for(const {id,time} of riverRecords){
      const point=monthPositionAtTime(time);
      if(!byTime.has(point)) byTime.set(point,[]);
      byTime.get(point).push(id);
      riverMonths.add(Math.round(point));
    }
    const monthOnly=new Set();
    for(const y of milestonesByYear.keys()){
      for(const record of rosterRecords(y)){
        const value=monthOf(record);
        if(!value) continue;
        const index=y*12+value-1;
        if(index<=finalMonth&&!riverMonths.has(index)) monthOnly.add(index);
      }
    }
    const last=monthPositionAtTime(calendarEnd);
    const first=min*12-.5;
    const times=[...byTime.keys()].sort((a,b)=>a-b);
    const readings=[];
    for(const [index,point] of times.entries()){
      const month=Math.round(point);
      // Same-date events share a small calendar interval but each get their own readable card time.
      const ids=byTime.get(point);
      const left=Math.max(first,month-.5,point-.14,(point+(times[index-1]??-Infinity))/2);
      const right=Math.min(last,month+.5,point+.14,(point+(times[index+1]??Infinity))/2);
      if(right<=left) continue;
      const width=(right-left)/ids.length;
      ids.forEach((recordId,i)=>readings.push({
        from:left+i*width,to:left+(i+1)*width,duration:eventReadTime,month,recordId
      }));
    }
    for(const month of monthOnly){
      const from=Math.max(first,month-.28),to=Math.min(last,month+.28);
      if(to>from) readings.push({from,to,duration:1700,month,recordId:null});
    }
    return readings.sort((a,b)=>a.from-b.from);
  }
  function playbackFraction(t,startSlope,endSlope){
    return t*(startSlope+t*t*(10-6*startSlope-4*endSlope+
      t*(-15+8*startSlope+7*endSlope+t*(6-3*startSlope-3*endSlope))));
  }

  function refreshPlaybackPlan(){
    const first=min*12-.5, last=monthPositionAtTime(calendarEnd);
    const readings=playbackReadings();
    const previous=playbackPlan?.readings??[];
    if(playbackPlan?.spacing===riverEventSpacing&&readings.length===previous.length&&readings.every((reading,index)=>{
      const prior=previous[index];
      return reading.recordId===prior.recordId&&reading.from===prior.from&&reading.to===prior.to&&reading.duration===prior.duration;
    })) return false;
    const segments=playbackSegments(first,readings,riverEventSpacing);
    const final=segments.at(-1);
    if(!final){
      playbackPlan=null;
      timeline.flowOffset=null;
      timeline.emit('river-projection',null);
      return true;
    }
    const length=final.start+final.duration;
    const eventSegments=new Map(segments.filter(segment=>segment.recordId).map(segment=>[segment.recordId,segment]));
    // River pixel distance follows elapsed playback time, while the almanac keeps calendar time.
    const dateOffsets=new Map();
    function segmentIndex(value,edge){
      let low=0,high=segments.length-1;
      while(low<high){
        const middle=(low+high)>>>1;
        if(value<edge(segments[middle])) high=middle;
        else low=middle+1;
      }
      return low;
    }
    function offsetAtDate(time){
      if(dateOffsets.has(time)) return dateOffsets.get(time);
      const month=monthPositionAtTime(time);
      if(month<first) return (month-first)*1750;
      if(month>=final.to) return length+(month-final.to)*1750;
      const segment=segments[segmentIndex(month,item=>item.to)];
      const fraction=(month-segment.from)/(segment.to-segment.from);
      let progress=fraction;
      if(segment.startSlope!==1||segment.endSlope!==1){
        let low=0,high=1;
        for(let i=0;i<20;i++){
          const mid=(low+high)/2;
          if(playbackFraction(mid,segment.startSlope,segment.endSlope)<fraction) low=mid;
          else high=mid;
        }
        progress=(low+high)/2;
      }
      const offset=segment.start+progress*segment.duration;
      if(Number.isInteger(time)&&time%86400000===0) dateOffsets.set(time,offset);
      return offset;
    }
    function dateAtOffset(offset){
      if(offset<0) return timeAtMonthPosition(first+offset/1750);
      if(offset>=length) return timeAtMonthPosition(final.to+(offset-length)/1750);
      const segment=segments[segmentIndex(offset,item=>item.start+item.duration)];
      const progress=(offset-segment.start)/segment.duration;
      return timeAtMonthPosition(segment.from+(segment.to-segment.from)*
        playbackFraction(progress,segment.startSlope,segment.endSlope));
    }
    const projection={
      start:timeAtMonthPosition(first),end:timeAtMonthPosition(last),offsetAtDate,dateAtOffset,
      eventOffset:(id,time)=>{
        const segment=eventSegments.get(id);
        return segment?riverPlaybackEventOffset(segment):offsetAtDate(time);
      },
      startAt:(time,id)=>eventSegments.get(id)?.start??offsetAtDate(time)
    };
    playbackPlan={readings,segments,length,projection,spacing:riverEventSpacing};
    timeline.flowOffset=null;
    timeline.emit('river-projection',projection);
    return true;
  }

  function playMonths(){
    if(!playbackPlan) refreshPlaybackPlan();
    if(!playbackPlan) return;
    const {segments,length,projection}=playbackPlan;
    const initialTime=timeline.time??timeAtMonthPosition(monthPosition);
    let offset=timeline.flowOffset??projection.startAt(initialTime,timeline.recordIsManual?timeline.recordId:null);
    if(offset>=length-.1){
      offset=segments.find(segment=>segment.month!==undefined)?.start??0;
    }
    let segmentIndex=Math.max(0,segments.findIndex(segment=>offset<segment.start+segment.duration));
    let previousFrame=performance.now(), recordId=timeline.recordId;
    playing=true;
    playLabel.textContent='暂停';
    playButton.setAttribute('aria-pressed','true');
    timeline.emit('playback',true);
    function advance(now){
      const speed=1;
      offset+=Math.min(50,now-previousFrame)*speed;
      previousFrame=now;
      while(segmentIndex<segments.length&&offset>=segments[segmentIndex].start+segments[segmentIndex].duration) segmentIndex++;
      const segment=segments[segmentIndex];
      if(!segment){
        if(!reducedMotion.matches){
          paintMonthPlayback(segments.at(-1).to);
          publishMonth(monthPosition,{recordId,flowOffset:length});
        }
        stopMotion();
        save();
        return;
      }
      const progress=(offset-segment.start)/segment.duration;
      const fraction=playbackFraction(progress,segment.startSlope,segment.endSlope);
      if(!reducedMotion.matches) paintMonthPlayback(segment.from+(segment.to-segment.from)*fraction);
      if(segment.month!==undefined&&(!month||segment.month!==monthIndex())){
        if(reducedMotion.matches) monthPosition=segment.month;
        selectMonth(Math.floor(segment.month/12),segment.month%12+1);
      }
      if(segment.recordId) recordId=segment.recordId;
      if(!reducedMotion.matches){
        publishMonth(monthPosition,{recordId,reading:Boolean(segment.recordId),flowOffset:offset});
      }else if(segment.month!==undefined){
        publishMonth(segment.recordId?segment.from:monthPosition,{
          recordId,reading:Boolean(segment.recordId),flowOffset:segment.start
        });
      }
      frame=requestAnimationFrame(advance);
    }
    frame=requestAnimationFrame(advance);
  }

  $('#aa-earlier').addEventListener('click',()=>monthScale()?stepMonth(-1):stepBy(-slots));
  $('#aa-later').addEventListener('click',()=>monthScale()?stepMonth(1):stepBy(slots));
  $('#aa-prev').addEventListener('click',()=>stepBy(-1));
  $('#aa-next').addEventListener('click',()=>stepBy(1));
  playButton.addEventListener('click',togglePlayback);
  timeline.on('pause',stopMotion);
  timeline.on('river-records',records=>{riverRecords=records;refreshPlaybackPlan();});
  timeline.on('river-cadence',spacing=>{
    if(timeline.beatMode)return;
    if(spacing===riverEventSpacing) return;
    riverEventSpacing=spacing;
    cancelAnimationFrame(cadenceFrame);
    cadenceFrame=requestAnimationFrame(()=>{
      const prior=playbackPlan,wasPlaying=playing;
      const offset=timeline.flowOffset??prior?.projection.startAt(timeline.time,timeline.recordIsManual?timeline.recordId:null);
      if(wasPlaying) stopMotion();
      if(refreshPlaybackPlan()&&playbackPlan&&timeline.time!==null){
        const nextOffset=prior?remapPlaybackOffset(prior.segments,playbackPlan.segments,offset):null;
        const flowOffset=nextOffset??playbackPlan.projection.startAt(timeline.time,timeline.recordIsManual?timeline.recordId:null);
        timeline.publish(playbackPlan.projection.dateAtOffset(flowOffset),{
          recordId:timeline.recordId,manual:timeline.recordIsManual,reading:timeline.reading,flowOffset,follow:false
        });
      }
      if(wasPlaying) playMonths();
    });
  });
  timeline.on('seek',({time,recordId,follow})=>{
    stopMotion();
    const date=new Date(time);
    const nextYear=clamp(date.getUTCFullYear()),nextMonth=Math.min(date.getUTCMonth()+1,monthsIn(nextYear));
    receivingDate=true;
    if(nextYear!==year||nextMonth!==month){
      selectMonth(nextYear,nextMonth);
      save();
    }
    if(monthScale()) paintMonthAxis(monthPositionAtTime(time));
    receivingDate=false;
    timeline.publish(time,{recordId,follow,manual:Boolean(recordId)});
  });
  timeline.on('beat-position',({time,recordId,flowOffset})=>{
    const date=new Date(time),nextYear=clamp(date.getUTCFullYear()),nextMonth=Math.min(date.getUTCMonth()+1,monthsIn(nextYear));
    receivingDate=true;
    if(nextYear!==year||nextMonth!==month)selectMonth(nextYear,nextMonth);
    paintMonthPlayback(monthPositionAtTime(time));receivingDate=false;
    timeline.publish(time,{recordId,reading:true,flowOffset});
  });
  function updateScaleControls() {
    for(const button of scaleButtons) button.setAttribute('aria-pressed',String(button.dataset.chartScale===chartScale));
    $('#aa-earlier').hidden=$('#aa-later').hidden=chartScale==='overview';
    $('#aa-earlier').setAttribute('aria-label',monthScale()?'上一月':'查看更早的一段时间');
    $('#aa-later').setAttribute('aria-label',monthScale()?'下一月':'查看更近的一段时间');
    $('.aa-overview-key').hidden=chartScale!=='overview';
  }
  function setScale(value) {
    if(chartScale===value) return;
    stopMotion();
    if(value==='month'){
      month=Math.min(month,monthsIn(year));
      visibleMonthYear=null;
      rowPage=0;
      mode='year';selectedLane=null;
    }
    chartScale=value;
    position=destination=arrived=Math.round(position);
    updateScaleControls();
    updateRoster();
    if(monthScale()) paint(position);
    measureChart();
    setSelection(position,mode,selectedLane,true);
  }
  for(const button of scaleButtons) button.addEventListener('click',()=>{
    setScale(button.dataset.chartScale);
    save();
  });
  function renderSubjectResults() {
    const terms=subjectSearch.value.trim().toLowerCase().split(/\s+/);
    const matches=subjectOptions.filter(({row,keywords})=>subjectTypes.matches(row.id,subjectType.value)&&terms.every(term=>keywords.includes(term)));
    selectSubjectType.hidden=!subjectType.value;
    subjectResults.innerHTML=[['people','人物'],['organizations','机构']].map(([category,title])=>{
      const items=matches.filter(({row})=>categoryOf(row.id)===category);
      if(!items.length) return '';
      const choices=items.map(({row})=>`<label><input type="checkbox" data-subject="${escape(row.id)}"${pickedSubjects.has(row.id)?' checked':''}><span>${escape(row.name)}</span></label>`).join('');
      return `<div class="aa-subject-group" role="group" aria-label="${title}"><strong aria-hidden="true">${title}</strong>${choices}</div>`;
    }).join('');
    sharedFilter('#aa-subject-empty').hidden=matches.length>0;
  }
  function updateFilterControls() {
    if(pickedSubjects.size){
      const kinds=new Set([...pickedSubjects].map(categoryOf));
      rowKind=kinds.size===1?kinds.values().next().value:'all';
    }
    for(const filter of rowFilters){
      filter.disabled=pickedSubjects.size>0;
      filter.setAttribute('aria-pressed',String(filter.dataset.rowKind===rowKind));
    }
    $('.aa-row-kind').hidden=pickedSubjects.size>0;
    const selectionSummary=$('#aa-filter-context');
    selectionSummary.hidden=pickedSubjects.size===0;
    const peopleCount=[...pickedSubjects].filter(id=>peopleById.has(id)).length;
    const organizationCount=pickedSubjects.size-peopleCount;
    const countSummary=[peopleCount?`${peopleCount} 位人物`:'',organizationCount?`${organizationCount} 家机构`:''].filter(Boolean).join(' · ');
    selectionSummary.querySelector('span').textContent='已选：'+(pickedSubjects.size>5?countSummary:[...pickedSubjects].map(name).join('、'));
    $('#aa-chart-title').textContent={all:'人物与机构',people:'人物',organizations:'机构'}[rowKind];
    $('#aa-institution-filter').hidden=rowKind==='people'||pickedSubjects.size>0;
    const selectionCount=pickedSubjects.size;
    subjectToggle.textContent=selectionCount?`已选 ${selectionCount} 项`:'筛选人物与机构';
    subjectToggle.setAttribute('aria-label',selectionCount?`筛选人物与机构，已选 ${selectionCount} 项`:'筛选人物与机构');
    sharedFilter('.aa-subject-selection').hidden=selectionCount===0;
    subjectTags.innerHTML=selectionCount>5?`<button type="button" data-edit-subjects>${countSummary} · 调整</button>`:
      [...pickedSubjects].map(id=>`<button type="button" data-remove-subject="${escape(id)}" aria-label="移除 ${escape(name(id))}">${escape(pickable.get(id).label||name(id))}<span aria-hidden="true">×</span></button>`).join('');
    for(const button of categorySelections){
      const category=button.dataset.selectCategory;
      const ids=allRows.filter(row=>category==='all'||categoryOf(row.id)===category).map(row=>row.id);
      button.setAttribute('aria-pressed',String(ids.length===selectionCount&&ids.every(id=>pickedSubjects.has(id))));
    }
    for(const input of subjectResults.querySelectorAll('input[data-subject]')) input.checked=pickedSubjects.has(input.dataset.subject);
  }
  function setSubjectPanel(open) {
    if(!open)subjectTypePicker.close();
    subjectPanel.hidden=!open;
    subjectToggle.setAttribute('aria-expanded',String(open));
    if(open) {
      timeline.emit('beat-pause');
      stopMotion();
      renderSubjectResults();
      subjectSearch.focus({preventScroll:true});
    }
  }
  function updateRows() {
    rowPage=0;
    updateFilterControls();
    updateRoster();
    if(!monthScale()) paint(position,true);
    if(selectedLane && !rowAllowed(byId.get(selectedLane))) setSelection(year,'year',null,true);
    else setSelection(year,mode,selectedLane,true);
    const resume=monthScale()&&playing;
    if(!publishSubjects()&&refreshPlaybackPlan()&&timeline.time!==null){
      timeline.publish(timeline.time,{recordId:timeline.recordId,manual:timeline.recordIsManual,reading:timeline.reading});
    }
    if(resume){
      stopMotion();
      playMonths();
    }
  }
  function publishSubjects(){
    const ids=[...pickedSubjects];
    if(ids.length===timeline.subjects.length&&ids.every((id,index)=>id===timeline.subjects[index])) return false;
    timeline.subjects=ids;
    timeline.emit('subjects',ids);
    return true;
  }
  timeline.on('set-subjects',ids=>{
    pickedSubjects.clear();
    for(const id of ids) if(pickable.has(id)) pickedSubjects.add(id);
    updateRows();
    save();
  });
  subjectToggle.addEventListener('click',()=>setSubjectPanel(subjectPanel.hidden));
  document.addEventListener('pointerdown',event=>{
    if(!subjectPanel.hidden&&!subjectPanel.contains(event.target)&&!subjectToggle.contains(event.target)) setSubjectPanel(false);
  });
  $('#aa-filter-reset').addEventListener('click',()=>{
    pickedSubjects.clear();
    updateRows();
    save();
    $('.aa-row-kind button[aria-pressed=true]').focus({preventScroll:true});
  });
  subjectSearch.addEventListener('input',renderSubjectResults);
  subjectType.addEventListener('change',renderSubjectResults);
  function applySubjectSelection(matches){
    stopMotion();
    pickedSubjects.clear();
    for(const row of allRows) if(matches(row)) pickedSubjects.add(row.id);
    subjectSearch.value='';
    renderSubjectResults();
    updateRows();
    save();
  }
  selectSubjectType.addEventListener('click',()=>applySubjectSelection(row=>subjectTypes.matches(row.id,subjectType.value)));
  for(const button of categorySelections) button.addEventListener('click',()=>{
    subjectType.value='';
    subjectTypePicker.update();
    const category=button.dataset.selectCategory;
    applySubjectSelection(row=>category==='all'||categoryOf(row.id)===category);
  });
  allPapers.addEventListener('change',()=>timeline.emit('set-paper-visibility',allPapers.checked));
  timeline.on('set-paper-visibility',includeAll=>{
    if(timeline.includeAllPapers===includeAll)return;
    stopMotion();
    timeline.includeAllPapers=allPapers.checked=includeAll;
    rebuildMilestones();
    updateRows();
    timeline.emit('paper-visibility');
    save();
  });
  subjectPanel.addEventListener('keydown',event=>{
    if(event.key!=='Escape') return;
    event.preventDefault();
    setSubjectPanel(false);
    subjectToggle.focus({preventScroll:true});
  });
  subjectResults.addEventListener('change',event=>{
    const id=event.target.dataset.subject;
    if(event.target.checked) {
      pickedSubjects.add(id);
    } else pickedSubjects.delete(id);
    updateRows();
    save();
  });
  subjectTags.addEventListener('click',event=>{
    if(event.target.closest('[data-edit-subjects]')) {setSubjectPanel(true);return;}
    const chip=event.target.closest('[data-remove-subject]');
    if(!chip) return;
    const index=[...pickedSubjects].indexOf(chip.dataset.removeSubject);
    pickedSubjects.delete(chip.dataset.removeSubject);
    updateRows();
    const next=subjectTags.children[Math.min(index,subjectTags.children.length-1)]||subjectToggle;
    next.focus({preventScroll:true});
    save();
  });
  function clearSubjectSelection(){
    pickedSubjects.clear();
    updateRows();
    (subjectPanel.hidden?subjectToggle:subjectSearch).focus({preventScroll:true});
    save();
  }
  subjectClear.addEventListener('click',clearSubjectSelection);
  subjectPanel.querySelector('[data-clear-subjects]').addEventListener('click',clearSubjectSelection);
  moreInstitutions.addEventListener('change',()=>{updateRows();save();});
  for(const filter of rowFilters) filter.addEventListener('click',()=>{
    if(rowKind===filter.dataset.rowKind) return;
    rowKind=filter.dataset.rowKind;
    updateRows();
    save();
  });
  rowPrev.addEventListener('click',()=>{rowPage--;if(monthScale()) renderMonth();else paint(position,true);});
  rowNext.addEventListener('click',()=>{rowPage++;if(monthScale()) renderMonth();else paint(position,true);});
  function suspend() {
    if(monthMoveFrame){
      const next=monthMoveTarget;
      stopMotion();
      if(monthScale()&&next!==null) selectMonth(Math.floor(next/12),next%12+1);
      return;
    }
    if(!frame && !wheelTimer && !gestureFrame) return;
    if(playing){
      stopMotion();
      save();
      return;
    }
    const target=playing || wheelTimer?Math.round(position):destination;
    stopMotion();
    paint(target);
    setSelection(target,mode,selectedLane);
    save();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) suspend();});
  archive.closest('.rv-app').addEventListener('almanac:view',()=>{
    if(!archive.hidden) return;
    suspend();
    setSubjectPanel(false);
  });
  $('#aa-scope').textContent=`${data.meta.scope} 资料检索日期：${data.meta.researchedOn}。`;
  $('#aa-resources').innerHTML=data.resources.map(r=>`<div class="aa-resource"><a href="${escape(r.url)}" target="_blank" rel="noopener noreferrer">${escape(r.title)} ↗</a><div>${escape(r.kind)} · ${escape(r.note)}</div>${r.license?'<div class="text-muted">'+escape(r.license)+'</div>':''}</div>`).join('');
  $('#aa-image-credits').innerHTML='<div>事件配图为按行为绘制的示意图。人物照片经裁切，机构标志适配为小图标。</div>'+[...data.people,...data.groups].filter(subject=>credits[subject.id]).map(subject=>{
    const credit=credits[subject.id];
    const license=credit.licenseUrl?` · <a href="${escape(credit.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escape(credit.license)}</a>`:credit.license?` · ${escape(credit.license)}`:'';
    return `<div class="aa-resource">${escape(subject.name)} · <a href="${escape(credit.url)}" target="_blank" rel="noopener noreferrer">${escape(credit.author)} ↗</a>${license}</div>`;
  }).join('');
  const yearScale=$('.aa-tick-labels');
  for (const tick of [min,1990,2000,2010,2020,max]) {
    const label=document.createElement('span');
    label.textContent=tick;
    label.style.left=((tick-min)/(max-min)*100)+'%';
    yearScale.append(label);
  }
  restored();
  allPapers.checked=timeline.includeAllPapers;
  rebuildMilestones();
  publishSubjects();
  const params=new URLSearchParams(location.search);
  const initialYear=Number(params.get('year'));
  if (!archive.hidden && initialYear>=min && initialYear<=max) {year=initialYear; mode='year'; selectedLane=null;}
  if(['year','detail','month','overview'].includes(params.get('scale'))) chartScale=params.get('scale')==='detail'?'month':params.get('scale');
  if(params.has('month')&&/^([0-9]|1[012])$/.test(params.get('month'))) month=Number(params.get('month'));
  month=Math.min(month,monthsIn(year));
  position=destination=arrived=year;
  if(monthScale()) paint(year);
  if(selectedLane && !rowAllowed(byId.get(selectedLane))) {mode='year';selectedLane=null;}
  updateFilterControls();
  updateRoster();
  updateScaleControls();
  measureChart();
  setSelection(year,mode,selectedLane,true);
  const observer=new ResizeObserver(()=>{
    const next=Math.round($('#aa-chart-host').getBoundingClientRect().width);
    if(next && next!==width) measureChart();
  });
  observer.observe($('#aa-chart-host'));
  window.addEventListener('openai:set_globals',event=>{
    if(event.detail?.globals?.widgetState) {
      const state=event.detail.globals.widgetState;
      const s=state.modelContent || {};
      if(['year','detail','month','overview'].includes(s.chartScale)) setScale(s.chartScale==='detail'?'month':s.chartScale);
      if(Number.isInteger(s.year) && s.year>=min && s.year<=max) {
        const validMode=['year','person','node'].includes(s.mode)?s.mode:'year';
        const lane=canSelect(s.lane)?s.lane:null;
        const nextMode=lane?validMode:'year';
        if(monthScale()&&Number.isInteger(s.month)&&s.month>=0&&s.month<=monthsIn(s.year)){
          const needsUpdate=year!==s.year||month!==s.month||mode!==nextMode||selectedLane!==lane;
          if(needsUpdate){month=s.month;paint(s.year);setSelection(s.year,nextMode,lane,true);}
        }else if (year!==s.year || mode!==nextMode || selectedLane!==lane) settle(s.year,nextMode,lane,false);
      }
    }
  });
})();
