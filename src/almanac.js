(() => {
  const root = document.getElementById('ai-almanac');
  const data = JSON.parse(document.getElementById('aa-data').textContent);
  const $ = selector => root.querySelector(selector);
  const peopleById = new Map(data.people.map(person=>[person.id,person]));
  const byId = new Map([...data.people, ...data.groups].map(item => [item.id,item]));
  const {orgs:groupById,branches,rolesFor,spansFor,touchesYear} = careerIndex(data);
  const min = data.meta.coverageStart, max = data.meta.coverageEnd;
  const kinds = {life:'早年经历',education:'求学 / 教育',work:'机构 / 职业节点',research:'研究成果',founding:'创办机构',product:'产品 / 模型',award:'奖项'};
  let year = max, mode = 'year', selectedLane = null, chartScale = 'detail';
  const pickedSubjects=new Set();
  const yearOf = e => Number(e.date.slice(0,4));
  const escape = safeText;
  const sort = rows => [...rows].sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const name = lane => byId.get(lane).name;
  const canSelect = lane => byId.has(lane) && byId.get(lane).kind!=='publication';
  const restored = () => {
    let state=window.openai?.widgetState;
    if (!window.openai && !state) {
      try { state=JSON.parse(localStorage.getItem('ai-almanac-selection')); } catch {}
    }
    const publicState=state?.modelContent || {};
    if (['people','organizations','all'].includes(publicState.rowKind)) rowKind=publicState.rowKind;
    if (Array.isArray(publicState.subjects)) for(const id of publicState.subjects) {
      if(pickable.has(id)) pickedSubjects.add(id);
    }
    if (publicState.chartScale==='overview') chartScale='overview';
    if (Number.isInteger(publicState.year) && publicState.year<min) {year=min;return;}
    if (Number.isInteger(publicState.year) && publicState.year>=min && publicState.year<=max) year=publicState.year;
    if (['year','person','node'].includes(publicState.mode)) mode=publicState.mode;
    selectedLane=canSelect(publicState.lane)?publicState.lane:null;
    if (mode!=='year' && !selectedLane) mode='year';
  };
  const save = () => {
    const modelContent={year,mode,lane:selectedLane,chartScale,rowKind,subjects:[...pickedSubjects]};
    if (!window.openai) {
      try { localStorage.setItem('ai-almanac-selection',JSON.stringify({modelContent})); } catch {}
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
  const detailScale=()=>chartScale==='detail';
  const playButton = $('#aa-play');
  const archive = root.closest('.rv-archive');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.min(max, Math.max(min, value));
  const milestonesByYear=new Map();
  for(const record of data.events) {
    const y=yearOf(record);
    if(!milestonesByYear.has(y)) milestonesByYear.set(y,[]);
    milestonesByYear.get(y).push(record);
  }
  const recordsWithPerson=(lane,records)=>records.filter(event=>event.lane===lane||(event.paper||event.model)&&event.people?.includes(lane));
  const subjectRecords=(lane,records)=>pickedSubjects.size?recordsForOwner(records,lane,branches):recordsWithPerson(lane,records);
  const recordsFor = (lane,y) => subjectRecords(lane,milestonesByYear.get(y)||[]);
  const institutions=directoryInstitutions(data);
  const primaryIds=primaryInstitutionIds(data.events,institutions,spansFor);
  const allRows=[...data.people,...institutions];
  const pickable=new Map(allRows.map(row=>[row.id,row]));
  const moreInstitutions=$('#aa-more-institutions');
  const rowFilters=[...root.querySelectorAll('[data-row-kind]')];
  const subjectToggle=$('#aa-subject-toggle'), subjectPanel=$('#aa-subject-panel');
  const subjectSearch=$('#aa-subject-search'), subjectResults=$('#aa-subject-results');
  const subjectTags=$('#aa-subject-tags'), subjectClear=$('#aa-subject-clear');
  const subjectOptions=allRows.map(row=>({row,keywords:[row.name,row.label,row.id].filter(Boolean).join(' ').toLowerCase()}));
  const rowPages=$('.aa-pages'), rowCount=$('#aa-row-count');
  const rowPrev=$('#aa-row-prev'), rowNext=$('#aa-row-next');
  let rowKind='people', rowPage=0, rowsPerPage=8, rowRoster=[];
  const rowYears=new Map(allRows.map(row=>{
    const years=new Set();
    for(let y=min;y<=max;y++) {
      const hasRole=rolesFor(row.id,y).length;
      if(hasRole || recordsWithPerson(row.id,milestonesByYear.get(y)||[]).length) years.add(y);
    }
    return [row.id,years];
  }));
  const pickedYears=new Map();
  function yearsFor(id) {
    if(!pickedSubjects.size) return rowYears.get(id);
    if(!pickedYears.has(id)) pickedYears.set(id,new Set([...rowYears.get(id),...recordsForOwner(data.events,id,branches).map(yearOf)]));
    return pickedYears.get(id);
  }
  const rowHeight=44, head=42, tail=30;
  let width=0, slots=8, cell=1, labelWidth=0;
  let position=year, destination=year, arrived=year, frame=0, wheelTimer=0, playing=false;
  let gesture=null, suppressClick=false;
  let track, band, activeColumn, keyboardColumn, columns=[], lastStart=-1, lastNearest=-1, lastFirstTick, lastEndTick;
  // Center the playhead inside the year columns and stop scrolling at the data edges.
  const offsetFor = value => Math.max(0,Math.min(max-min+1-slots,value-min-(slots-1)/2));
  const categoryOf=id=>groupById.has(id)?'organizations':'people';
  const categoryAllows=id=>rowKind==='all'||rowKind===categoryOf(id);
  const rowAllowed = row => categoryAllows(row.id) && (pickedSubjects.size?pickedSubjects.has(row.id):
    categoryOf(row.id)==='people'||moreInstitutions.checked||primaryIds.has(row.id));
  const isPublication = record => byId.get(record.lane).kind==='publication';
  const yearRecords = value => pickedSubjects.size?[...new Set(rowRoster.flatMap(row=>recordsFor(row.id,value)))]:
    (milestonesByYear.get(value)||[]).filter(record=>{
      if(isPublication(record)) return rowKind==='all' || (rowKind==='people' && record.people?.length);
      return rowAllowed(byId.get(record.lane)) || (rowKind==='people' && record.people?.length);
    });
  function updateRoster() {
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
    for(const row of rowRoster) for(const y of yearsFor(row.id)) counts[y-min]++;
    const peak=Math.max(1,...counts);
    activity.replaceChildren(...counts.map((count,index)=>{
      const bar=document.createElement('span');
      bar.dataset.year=String(min+index);
      bar.style.setProperty('--activity',100*count/peak+'%');
      return bar;
    }));
  }
  function displayedRows() {
    const lastPage=Math.max(0,Math.ceil(rowRoster.length/rowsPerPage)-1);
    rowPage=Math.min(rowPage,lastPage);
    const start=rowPage*rowsPerPage;
    const end=Math.min(start+rowsPerPage,rowRoster.length);
    rowPages.hidden=lastPage===0;
    rowPrev.disabled=rowPage===0;
    rowNext.disabled=rowPage===lastPage;
    rowCount.textContent=`${rowKind==='people'?'人物':rowKind==='organizations'?'机构':'主体'} ${end?start+1:0}–${end} / ${rowRoster.length}`;
    $('#aa-no-rows').hidden=rowRoster.length!==0;
    return rowRoster.slice(start,end);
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
  function eventMark(row, y, index) {
    if(!yearsFor(row.id).has(y)) return '';
    const rows=distinctRecords(recordsFor(row.id,y));
    const edges=spansFor(row.id).filter(span=>touchesYear(span,y));
    const roles=rolesFor(row.id,y);
    const orgRow=groupById.has(row.id);
    const mid=head+(index+.5)*rowHeight;
    const descriptions=[...rows.map(e=>e.title),...roles.map(role=>orgRow?`${name(role.person)} · ${role.role}`:`${name(role.org)} · ${role.role}`)];
    const lead=`${name(row.id)} · ${y}`;
    const attrs=`data-lane="${row.id}" data-year="${y}" data-mode="node"`;
    if (!rows.length && !edges.length) {
      const description=escape(`${lead}：${descriptions.join('；')}`);
      return chartLink(`<path class="aa-period-glow" d="M4 ${mid+14}H${cell-4}"/>`,
        0,mid-rowHeight/2,cell,rowHeight,`${attrs} aria-label="${description}" class="aa-period"`,description);
    }
    const record=rows.find(item=>item.branch)||rows[0];
    const change=branches.get(record?.branch);
    const startsHere=span=>span.start.startsWith(String(y)) && !span.continuesAtStart;
    const span=edges.find(item=>startsHere(item) && item.start!==item.end)||edges.find(startsHere)||edges.at(-1);
    const org=groupById.get(change?.to || span?.org);
    const peopleHere=new Set(roles.map(role=>role.person)).size;
    const destinationRole=change?roles.find(role=>role.org===change.to && role.start.startsWith(String(y))):null;
    const [verb,subject]=record?almanacRecordLabel(record,change,row,groupById,destinationRole):
      orgRow?['关联',`${peopleHere} 人`]:almanacRoleLabel(span,y,org);
    const separator=/^[\x00-\x7F]/.test(subject)?' ':'';
    const action=verb+separator+subject;
    const description=escape(`${lead} · ${action}：${descriptions.join('；')}`);
    const canArrive=record || !orgRow && startsHere(span);
    const date=record?.date || span?.start;
    const stamp=date?.length===7?Number(date.slice(5))+'月':date?.length===10?date.slice(5).replace('-','.') : '';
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
    rowsPerPage=width<520?6:8;
    rowPage=Math.floor(firstRow/rowsPerPage);
    slots=detailScale()?(width<370?2:width<520?4:width<740?5:8):max-min+1;
    labelWidth=width<430?119:width<650?137:154;
    cell=(width-labelWidth)/slots;
    buildChart(displayedRows());
  }
  function buildChart(rows,animateArrival=false) {
    const height=head+rows.length*rowHeight+tail;
    const heading=rowKind==='all'?'人物 / 机构':rowKind==='organizations'?'机构':'人物';
    let labels=`<text class="aa-secondary" x="12" y="24">${heading}</text>`, lanes='', years='', affiliations='';
    for (const [index,row] of rows.entries()) {
      const y=head+index*rowHeight, mid=y+rowHeight/2, group=groupById.has(row.id);
      const color=`var(--aa-series-${row.series||2})`;
      affiliations+=group?organizationBands(row.id,mid):affiliationBands(row.id,mid);
      const avatar=group&&!assets[row.id]
        ?`<circle class="aa-symbol-disc" cx="13" cy="13" r="12"/><text class="aa-symbol" x="13" y="17" text-anchor="middle">${escape(row.label[0])}</text>`
        :`<image href="${portraitURL(row)}" width="26" height="26" preserveAspectRatio="xMidYMid slice" clip-path="url(#aa-avatar-clip)"/><circle class="aa-avatar-outline" cx="13" cy="13" r="12.5"/>`;
      lanes+=`<g class="aa-lane${group?' aa-group-lane':''}" style="color:${color}"><path d="M${labelWidth} ${mid}H${width}"/></g>`;
      labels+=chartLink(`<g class="aa-label-avatar" transform="translate(12 ${mid-13})" style="color:${color}">${avatar}</g><text class="${group?'aa-group-label':'aa-name'}" x="46" y="${mid+4}">${escape(fitLabel(row.label,labelWidth-48))}</text>`,0,y,labelWidth-4,rowHeight,`data-lane="${row.id}" data-mode="person" aria-label="${escape(name(row.id))}：查看全部已收录节点"`);
    }
    for (let y=min; y<=max; y++) {
      const first=!detailScale()&&y===min, last=!detailScale()&&y===max;
      const tickX=first?3:last?cell-3:cell/2;
      const align=first?'start':last?'end':'middle';
      const hitWidth=detailScale()?cell:28;
      const hitX=first?0:last?cell-hitWidth:(cell-hitWidth)/2;
      const tickLabel=cy=>`<text class="aa-secondary" text-anchor="${align}" x="${tickX}" y="${cy}">${y}</text>`;
      const title=chartLink(tickLabel(24),hitX,0,hitWidth,head,`data-year="${y}" aria-label="对照 ${y} 年"`);
      const decade=y===min||y===max||y%10===0 && Math.min(y-min,max-y)*cell>=38;
      const marks=detailScale()?eventMark:overviewMark;
      years+=`<g class="aa-column${decade?' aa-decade':''}" data-year="${y}" transform="translate(${(y-min)*cell} 0)">${title}<line class="aa-grid" x1="${cell/2}" x2="${cell/2}" y1="35" y2="${height-tail}"/>${rows.map((r,i)=>marks(r,y,i)).join('')}${tickLabel(height-6)}</g>`;
    }
    const focus=host.contains(document.activeElement)?document.activeElement.dataset:null;
    host.innerHTML=`<svg class="aa-chart${detailScale()?'':' aa-chart--overview'}" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-labelledby="aa-svg-title">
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
      </g>${labels}
    </svg>`;
    track=$('.aa-track'); band=$('.aa-playhead');
    columns=[...host.querySelectorAll('.aa-column')];
    activeColumn=keyboardColumn=null;
    showArrival(animateArrival);
    lastStart=-1;
    lastNearest=Math.round(offsetFor(position));
    paint(position);
    highlight();
    if (focus) [...host.querySelectorAll('a')].find(a=>a.dataset.lane===focus.lane && a.dataset.year===focus.year && a.dataset.mode===focus.mode)?.focus({preventScroll:true});
  }
  function showArrival(animate) {
    const column=columns[arrived-min];
    if(column===activeColumn) return;
    activeColumn?.classList.remove('aa-arrival','aa-enter');
    activeColumn=column;
    column.classList.add('aa-arrival');
    if(animate) column.classList.add('aa-enter');
  }
  function highlight() {
    host.querySelectorAll('[aria-current=true]').forEach(el=>el.removeAttribute('aria-current'));
    columns[year-min].firstElementChild.setAttribute('aria-current','true');
    if (mode==='node') columns[year-min].querySelector(`[data-lane="${selectedLane}"]`)?.setAttribute('aria-current','true');
    if (mode==='person') host.querySelector(`[data-mode="person"][data-lane="${selectedLane}"]`)?.setAttribute('aria-current','true');
    if(!detailScale() && keyboardColumn!==columns[year-min]){
      keyboardColumn?.querySelectorAll('.aa-overview-node').forEach(link=>link.setAttribute('tabindex','-1'));
      keyboardColumn=columns[year-min];
      keyboardColumn.querySelectorAll('.aa-overview-node').forEach(link=>link.setAttribute('tabindex','0'));
    }
  }
  function paint(next, refreshRows=false) {
    const before=position;
    position=clamp(next);
    // A card appears at the tick itself. Reversing between ticks keeps the last reached year.
    const reached=position>before?Math.floor(position):Math.ceil(position);
    const animateArrival=(position>before && reached>arrived) || (position<before && reached<arrived);
    if(animateArrival) arrived=reached;
    const progress=(position-min)/(max-min);
    const offset=offsetFor(position);
    const start=Math.floor(offset), nearest=Math.round(offset);
    if (refreshRows) {buildChart(displayedRows(),animateArrival);return;}
    showArrival(animateArrival);
    track.setAttribute('transform',`translate(${labelWidth-offset*cell} 0)`);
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
        const showTick=detailScale()?i>=firstTick&&i<=endTick:column.classList.contains('aa-decade');
        column.style.visibility=visible?'visible':'hidden';
        column.classList.toggle('aa-cropped-tick',!showTick);
        for (const link of column.querySelectorAll('a')) {
          const readable=link===column.firstElementChild?showTick:
            detailScale()?i>=nearest&&i<nearest+slots:i===year-min;
          link.setAttribute('tabindex',readable?'0':'-1');
        }
      });
      $('#aa-range-label').textContent=`${min+nearest}–${min+nearest+slots-1}`;
      lastNearest=nearest;
      lastStart=start;
      lastFirstTick=firstTick;
      lastEndTick=endTick;
    }
  }
  function setSelection(value,nextMode='year',lane=null,force=false) {
    const next=Math.round(clamp(value));
    if (!force && next===year && nextMode===mode && lane===selectedLane) return;
    year=next; mode=nextMode; selectedLane=lane;
    output.value=year;
    slider.setAttribute('aria-valuetext',year+' 年');
    $('#aa-prev').disabled=$('#aa-earlier').disabled=year===min;
    $('#aa-next').disabled=$('#aa-later').disabled=year===max;
    $('#aa-current').textContent=`${year===max?metaYearLabel():year+' 年'}　·　${yearRecords(year).length} 条记录`;
    highlight();
    renderDetails();
  }
  function scrub(next) {
    paint(next);
    setSelection(arrived);
  }
  function stopMotion() {
    cancelAnimationFrame(frame);
    clearTimeout(wheelTimer);
    wheelTimer=0;
    frame=0;
    if (playing) {
      playing=false;
      playButton.textContent='播放';
      playButton.setAttribute('aria-pressed','false');
    }
    destination=position;
  }
  function settle(target,nextMode='year',lane=null,persist=true) {
    stopMotion();
    const from=position;
    destination=Math.round(clamp(target));
    const distance=destination-from;
    if (nextMode!=='year') setSelection(destination,nextMode,lane);
    const finish=()=>{
      frame=0;
      paint(destination);
      setSelection(destination,nextMode,lane);
      if (persist) save();
    };
    if (reducedMotion.matches || Math.abs(distance)<.002) {finish();return;}
    const duration=Math.min(640,190+Math.abs(distance)*54);
    const start=performance.now();
    function advance(now) {
      const t=Math.min(1,(now-start)/duration);
      if (t>=1) {finish();return;}
      const value=from+distance*(1-(1-t)**3);
      if (nextMode==='year') scrub(value);
      else paint(value);
      frame=requestAnimationFrame(advance);
    }
    frame=requestAnimationFrame(advance);
  }
  function togglePlayback() {
    if (playing) {settle(position); return;}
    stopMotion();
    if (position>=max-.001) scrub(min);
    playing=true;
    playButton.textContent='暂停';
    playButton.setAttribute('aria-pressed','true');
    const from=position, start=performance.now();
    function advance(now) {
      const next=clamp(from+(now-start)/1700);
      scrub(reducedMotion.matches?Math.floor(next):next);
      if (next===max) {settle(max);return;}
      frame=requestAnimationFrame(advance);
    }
    frame=requestAnimationFrame(advance);
  }
  const metaYearLabel=()=>`${max} 年 · 截至 ${data.meta.asOf.slice(5).replace('-',' 月 ')} 日`;
  function sourceLinks(sourceIds) {
    return sourceIds.map(id=>{
      const source=data.sources[id];
      return `<a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer" data-tooltip="${escape(source.title)}">${escape(source.publisher)} ↗${source.access==='index'?'（索引核对）':''}</a>`;
    }).join('');
  }
  function eventHTML(event) {
    const precision={year:'精确到年',month:'精确到月',day:'精确到日'}[event.precision];
    const change=branches.get(event.branch);
    const context=eventParticipantsHTML(event,peopleById);
    const kind=event.model?event.model.name+' · '+event.model.stage:kinds[event.type];
    const artwork=eventArtwork(event,change,change?rolesFor(change.person):[]);
    const owner=isPublication(event)?'':`<div class="aa-owner">${escape(name(event.lane))}</div>`;
    return `<article class="aa-record" data-event="${event.id}"><div class="aa-record-head"><div><div class="aa-date"><time datetime="${escape(event.date)}">${escape(event.date)}</time> · ${precision}</div><h3>${escape(eventDisplayTitle(event,peopleById))}</h3>${owner}</div><img alt="" loading="lazy" src="${assets[artwork]}"></div>${change?branchDiagram(change,groupById):''}<p>${escape(event.summary)}</p>${context}<div class="aa-meta">${escape(kind)}${event.place?' · '+escape(event.place):''}</div><div class="aa-sources">${sourceLinks(event.sourceIds)}</div></article>`;
  }
  function positionsHTML(roles,owner,selectedYear,heading='求学与任职阶段') {
    if(!roles.length) return '';
    const list=roles.map(role=>{
      const heading=owner===role.person?name(role.org):`${name(role.person)} · ${name(role.org)}`;
      return `<li><strong>${escape(heading)}</strong><span>${escape(role.role)}</span><small>${careerRangeLabel(role,selectedYear)}</small><div class="aa-sources">${sourceLinks(role.sourceIds)}</div></li>`;
    }).join('');
    return `${heading?`<div class="aa-section-label">${heading}</div>`:''}<ul class="aa-positions">${list}</ul>`;
  }
  function renderDetails(expand=true) {
    const detail=$('#aa-detail'), title=$('#aa-detail-title');
    $('#aa-note-heading').textContent=mode==='person'?'履历档案':mode==='node'?'节点详情':'年度切片';
    let rows, lead='', html='';
    if(mode==='person' && selectedLane) {
      rows=sort(distinctRecords(subjectRecords(selectedLane,data.events)));
      const roles=rolesFor(selectedLane);
      title.textContent=`${name(selectedLane)} · ${roles.length} 个阶段 · ${rows.length} 条事件`;
      lead=byId.get(selectedLane).description || '';
      html=`<div class="aa-sources"><a href="#directory/${selectedLane}" data-almanac-link>查看单独时间线 ↗</a></div>`+
        positionsHTML(roles,selectedLane)+rows.map(eventHTML).join('');
    } else if(mode==='node' && selectedLane) {
      rows=sort(distinctRecords(recordsFor(selectedLane,year)));
      title.textContent=`${name(selectedLane)} · ${year} 年`;
      html=rows.map(eventHTML).join('')+positionsHTML(rolesFor(selectedLane,year),selectedLane,year);
    } else {
      rows=sort(yearRecords(year));
      title.textContent=`${year} 年 · 同年对照 · ${rows.length} 条记录`;
      const changes=rows.filter(e=>e.branch);
      const industry=rowKind==='people'?[]:rows.filter(e=>groupById.has(e.lane)&&!isPublication(e));
      const personal=rows.filter(e=>!e.branch&&!isPublication(e)&&(rowKind==='people'||!groupById.has(e.lane)));
      const publications=rows.filter(isPublication);
      if (changes.length) html+='<div class="aa-section-label">组织流动</div>'+changes.map(eventHTML).join('');
      if (industry.length) html+='<div class="aa-section-label">组织事件</div>'+industry.map(eventHTML).join('');
      if (personal.length) html+='<div class="aa-section-label">人物事件</div>'+personal.map(eventHTML).join('');
      if (publications.length) html+='<div class="aa-section-label">研究论文</div>'+publications.map(eventHTML).join('');
      const eventPeople=new Set(rows.flatMap(record=>[record.lane,...(record.people||[]),...(record.participants||[]).map(member=>member.person)]));
      const positions=[], continuing=[];
      const roleOwners=pickedSubjects.size?rowRoster:rowKind==='organizations'?[]:data.people;
      const annualRoles=new Set(roleOwners.flatMap(row=>rolesFor(row.id,year)));
      for (const role of annualRoles) {
        const featured=eventPeople.has(role.person)||spansFor(role.person).some(span=>touchesYear(span,year)&&span.roles.includes(role));
        (featured?positions:continuing).push(role);
      }
      html+=positionsHTML(positions,null,year);
      if (continuing.length) html+=`<details class="aa-continuing"${rows.length || positions.length?'':' open'}><summary>延续中的履历 · ${continuing.length} 项</summary>${positionsHTML(continuing,null,year,'')}</details>`;
      if (!rows.length && !positions.length && !continuing.length) lead='这一年暂无此类记录。';
    }
    $('#aa-selection').textContent=lead;
    $('#aa-records').innerHTML=html;
    if(expand && !detail.open) detail.open=true;
  }
  // Convert screen pixels into years using the same scale as the moving track.
  const yearsPerPixel=()=>1/cell;
  const yearAt=x=>min+(x-host.getBoundingClientRect().left-labelWidth)/cell-.5;
  host.addEventListener('dragstart',event=>event.preventDefault());
  host.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0) return;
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
    scrub(detailScale()?gesture.from-dx*yearsPerPixel():yearAt(event.clientX));
  });
  function release(event) {
    if (!gesture || gesture.id!==event.pointerId) return;
    const {velocity,time,dragging}=gesture;
    gesture=null;
    host.classList.remove('aa-dragging');
    if (host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId);
    const coast=detailScale() && dragging && event.type==='pointerup' && !reducedMotion.matches && event.timeStamp-time<90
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
      if(!detailScale() && event.detail && event.clientX-host.getBoundingClientRect().left>=labelWidth) settle(yearAt(event.clientX));
      return;
    }
    event.preventDefault();
    const next=link.dataset.year?Number(link.dataset.year):year;
    settle(next,link.dataset.mode || 'year',link.dataset.lane || null);
    const inspector=$('#aa-detail-anchor');
    inspector.scrollTop=0;
    const bounds=inspector.getBoundingClientRect();
    if (bounds.top<0 || bounds.top>window.innerHeight-180) inspector.scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'});
    $('#aa-detail-title').focus({preventScroll:true});
  });
  host.addEventListener('wheel',event=>{
    if (event.ctrlKey || (!event.shiftKey && Math.abs(event.deltaX)<=Math.abs(event.deltaY))) return;
    const delta=event.deltaX || event.deltaY;
    if (!delta) return;
    event.preventDefault();
    stopMotion();
    const unit=event.deltaMode===1?16:event.deltaMode===2?width:1;
    scrub(position+delta*unit*yearsPerPixel());
    wheelTimer=setTimeout(()=>settle(position),120);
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
    scrub(rulerGesture.valueAt(event.clientX));
  });
  function releaseRuler(event) {
    if (!rulerGesture || rulerGesture.id!==event.pointerId) return;
    if (rulerGesture.dragging) settle(position);
    rulerGesture=null;
  }
  slider.addEventListener('pointerup',releaseRuler);
  slider.addEventListener('lostpointercapture',releaseRuler);
  slider.addEventListener('input',event=>{stopMotion();scrub(Number(event.target.value));});
  slider.addEventListener('change',()=>settle(position));
  function stepBy(delta) {settle(Math.round(frame && !playing?destination:position)+delta);}
  slider.addEventListener('keydown',event=>{
    const steps={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageUp:slots,PageDown:-slots};
    if (Object.hasOwn(steps,event.key)) {event.preventDefault();stepBy(steps[event.key]);}
    if (event.key==='Home' || event.key==='End') {event.preventDefault();settle(event.key==='Home'?min:max);}
  });
  $('#aa-earlier').addEventListener('click',()=>stepBy(-slots));
  $('#aa-later').addEventListener('click',()=>stepBy(slots));
  $('#aa-prev').addEventListener('click',()=>stepBy(-1));
  $('#aa-next').addEventListener('click',()=>stepBy(1));
  playButton.addEventListener('click',togglePlayback);
  function updateScaleControls() {
    for(const button of scaleButtons) button.setAttribute('aria-pressed',String(button.dataset.chartScale===chartScale));
    $('#aa-earlier').hidden=$('#aa-later').hidden=!detailScale();
    $('.aa-overview-key').hidden=detailScale();
  }
  function setScale(value) {
    if(chartScale===value) return;
    stopMotion();
    chartScale=value;
    position=destination=arrived=Math.round(position);
    updateScaleControls();
    measureChart();
    setSelection(position,mode,selectedLane,true);
  }
  for(const button of scaleButtons) button.addEventListener('click',()=>{
    setScale(button.dataset.chartScale);
    save();
  });
  function renderSubjectResults() {
    const terms=subjectSearch.value.trim().toLowerCase().split(/\s+/);
    const matches=subjectOptions.filter(({keywords})=>terms.every(term=>keywords.includes(term)));
    subjectResults.innerHTML=[['people','人物'],['organizations','机构']].map(([category,title])=>{
      const items=matches.filter(({row})=>categoryOf(row.id)===category);
      if(!items.length) return '';
      const choices=items.map(({row})=>`<label><input type="checkbox" data-subject="${escape(row.id)}"${pickedSubjects.has(row.id)?' checked':''}><span>${escape(row.name)}</span></label>`).join('');
      return `<div class="aa-subject-group" role="group" aria-label="${title}"><strong aria-hidden="true">${title}</strong>${choices}</div>`;
    }).join('');
    $('#aa-subject-empty').hidden=matches.length>0;
  }
  function updateFilterControls() {
    for(const filter of rowFilters) filter.setAttribute('aria-pressed',String(filter.dataset.rowKind===rowKind));
    $('#aa-chart-title').textContent={all:'人物与机构',people:'人物',organizations:'机构'}[rowKind];
    $('#aa-institution-filter').hidden=rowKind==='people'||pickedSubjects.size>0;
    const selectionCount=pickedSubjects.size;
    subjectToggle.textContent=selectionCount?`筛选人物与机构 · ${selectionCount}`:'筛选人物与机构';
    $('.aa-subject-selection').hidden=selectionCount===0;
    subjectTags.innerHTML=[...pickedSubjects].map(id=>`<button type="button" data-remove-subject="${escape(id)}" aria-label="移除 ${escape(name(id))}">${escape(pickable.get(id).label||name(id))}<span aria-hidden="true">×</span></button>`).join('');
    for(const input of subjectResults.querySelectorAll('input[data-subject]')) input.checked=pickedSubjects.has(input.dataset.subject);
  }
  function setSubjectPanel(open) {
    subjectPanel.hidden=!open;
    subjectToggle.setAttribute('aria-expanded',String(open));
    if(open) {
      renderSubjectResults();
      subjectSearch.focus({preventScroll:true});
    }
  }
  function updateRows() {
    rowPage=0;
    updateFilterControls();
    updateRoster();
    paint(position,true);
    if(selectedLane && !rowAllowed(byId.get(selectedLane))) setSelection(year,'year',null,true);
    else setSelection(year,mode,selectedLane,true);
  }
  subjectToggle.addEventListener('click',()=>setSubjectPanel(subjectPanel.hidden));
  subjectSearch.addEventListener('input',renderSubjectResults);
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
      if(!categoryAllows(id)) rowKind=pickedSubjects.size===1?categoryOf(id):'all';
    } else pickedSubjects.delete(id);
    updateRows();
    save();
  });
  subjectTags.addEventListener('click',event=>{
    const chip=event.target.closest('[data-remove-subject]');
    if(!chip) return;
    const index=[...pickedSubjects].indexOf(chip.dataset.removeSubject);
    pickedSubjects.delete(chip.dataset.removeSubject);
    updateRows();
    const next=subjectTags.children[Math.min(index,subjectTags.children.length-1)]||subjectToggle;
    next.focus({preventScroll:true});
    save();
  });
  subjectClear.addEventListener('click',()=>{
    pickedSubjects.clear();
    updateRows();
    (subjectPanel.hidden?subjectToggle:subjectSearch).focus({preventScroll:true});
    save();
  });
  moreInstitutions.addEventListener('change',()=>{updateRows();save();});
  for(const filter of rowFilters) filter.addEventListener('click',()=>{
    if(rowKind===filter.dataset.rowKind) return;
    rowKind=filter.dataset.rowKind;
    updateRows();
    save();
  });
  rowPrev.addEventListener('click',()=>{rowPage--;paint(position,true);});
  rowNext.addEventListener('click',()=>{rowPage++;paint(position,true);});
  function suspend() {
    if(!frame && !wheelTimer) return;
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
  const params=new URLSearchParams(location.search);
  const initialYear=Number(params.get('year'));
  if (!archive.hidden && initialYear>=min && initialYear<=max) {year=initialYear; mode='year'; selectedLane=null;}
  if (['detail','overview'].includes(params.get('scale'))) chartScale=params.get('scale');
  position=destination=arrived=year;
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
      if(['detail','overview'].includes(s.chartScale)) setScale(s.chartScale);
      if(Number.isInteger(s.year) && s.year>=min && s.year<=max) {
        const validMode=['year','person','node'].includes(s.mode)?s.mode:'year';
        const lane=canSelect(s.lane)?s.lane:null;
        const nextMode=lane?validMode:'year';
        if (year!==s.year || mode!==nextMode || selectedLane!==lane) settle(s.year,nextMode,lane,false);
      }
    }
  });
})();
