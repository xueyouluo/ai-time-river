(() => {
  const root=document.getElementById('time-river');
  const find=selector=>root.querySelector(selector);
  const data=JSON.parse(document.getElementById('aa-data').textContent);
  const {events,people,groups,sources,meta}=data;
  const peopleById=new Map(people.map(person=>[person.id,person]));
  const {orgs,branches,rolesFor,spansFor,touchesYear}=careerIndex(data);
  const isOrg=id=>orgs.has(id);
  const owners=new Map([...people,...groups].map(owner=>[owner.id,owner]));
  const institutions=directoryInstitutions(data);
  const primaryIds=primaryInstitutionIds(events,institutions,spansFor);
  const selectable=new Set([...people,...institutions].map(owner=>owner.id));
  const paperLane={id:'research-papers',name:'研究论文',label:'论文',series:3};
  const stage=find('.rv-stage'), canvas=find('canvas'), ctx=canvas.getContext('2d');
  const axis=find('.rv-axis'), scrub=find('#river-scrub'), play=find('#river-play');
  const cursor=find('.rv-cursor'), date=find('#river-date'), status=find('#river-status');
  const subject=find('#river-subject'), period=find('#river-period'), dialog=find('dialog');
  const speedSelect=find('#river-speed');
  const ruler=find('.rv-ruler'), careers=find('.rv-careers'), careerList=find('.rv-career-list');
  const sceneHead=find('.rv-scene-head'), laneHost=find('.rv-lanes');
  const showEvents=find('#river-show-events'), eventList=find('#river-event-list');
  const junctionCard=find('.rv-junction-event'), junctionPin=find('.rv-junction-pin');
  const confluenceNav=find('.rv-junction-nav');
  const [previousConfluence,nextConfluence]=confluenceNav.querySelectorAll('button');
  const sharedEvents=new Map(events.flatMap(record=>{
    const members=confluencePeople(record,peopleById);
    if(!members.length) return [];
    // A shared award can also have a matching entry on each recipient's timeline.
    const key=JSON.stringify([record.date,record.type,[...record.sourceIds].sort(),members.map(member=>member.person).sort()]);
    return [[record.id,{record,members,key}]];
  }));
  let visibleConfluences=[], activeConfluence=null;
  let junction=null;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const precisionText={year:'精确到年',month:'精确到月',day:'精确到日'};
  const hues=[218,195,260,229,204];
  const ownerName=owner=>owner.name.split(' · ')[0];
  function sceneOwner(record) {
    const owner=owners.get(record.lane);
    if(owner.kind!=='publication') return owner;
    const author=record.people?.includes(subject.value)?subject.value:record.people?.[0];
    return owners.get(author)||paperLane;
  }
  function artworkFor(record) {
    const change=branches.get(record.branch);
    return eventArtwork(record,change,change?rolesFor(change.person):[]);
  }
  const shortDate=record=>record.precision==='day'?record.date.slice(5).replace('-','.'):record.date.replace('-','.');
  const labelPeriod=p=>p.key.slice(0,4)+' 年'+(p.key.length>4?' '+Number(p.key.slice(5))+' 月':' · 年度节点');
  function selectConfluence(item) {
    const index=visibleConfluences.indexOf(item);
    activeConfluence=item||null;
    confluenceNav.hidden=visibleConfluences.length<2;
    previousConfluence.disabled=index===0;
    nextConfluence.disabled=index===visibleConfluences.length-1;
    confluenceNav.querySelector('span').textContent=`${index+1} / ${visibleConfluences.length}`;
  }
  function syncConfluence(day,recordId) {
    const date=day===null?scene.stops[0]:day;
    const dated=date===undefined?[]:scene.recordsByDay.get(date)||[];
    const candidates=dated.length?dated:scene.records;
    const unique=new Map();
    const preferred=recordId||activeConfluence?.record.id;
    for(const record of candidates){
      const item=sharedEvents.get(record.id);
      if(item && (!unique.has(item.key)||record.id===preferred)) unique.set(item.key,item);
    }
    // Keep month-only records accessible in the event list without assigning them an exact day.
    const selected=sharedEvents.get(recordId);
    if(selected && scene.records.includes(selected.record)) unique.set(selected.key,selected);
    visibleConfluences=[...unique.values()];
    selectConfluence(visibleConfluences.find(item=>item.record.id===recordId)||
      visibleConfluences.find(item=>item===activeConfluence)||visibleConfluences[0]);
  }
  function stepConfluence(offset) {
    setPlaying(false);
    selectConfluence(visibleConfluences[visibleConfluences.indexOf(activeConfluence)+offset]);
    renderFocus(focusDay);
    updateDate(position);
  }
  previousConfluence.addEventListener('click',()=>stepConfluence(-1));
  nextConfluence.addEventListener('click',()=>stepConfluence(1));
  for(const control of [junctionCard,junctionPin]) {
    control.addEventListener('click',()=>showDetail(activeConfluence.record));
  }
  const grouped=(items,key)=>{
    const map=new Map();
    for(const item of items){const k=key(item);if(!map.has(k))map.set(k,[]);map.get(k).push(item);}
    return map;
  };
  function scopeRoles(id,year) {
    return id==='all'?people.flatMap(person=>rolesFor(person.id,year)):rolesFor(id,year);
  }
  function scopeSpans(id) {
    return id==='all'?people.flatMap(person=>spansFor(person.id)):spansFor(id);
  }
  function makePeriods(records,id) {
    // An undated annual record is a separate period. It is never given January 1 as its event date.
    const ordered=[...records].sort((a,b)=>a.date.localeCompare(b.date));
    const batches=grouped(ordered,e=>e.date.slice(0,7));
    const firstYear=String(meta.coverageStart);
    if (id==='all' && !batches.has(firstYear)) batches.set(firstYear,[]);
    for(const span of scopeSpans(id)){
      for(const edge of [span.start,span.end]){
        const year=edge.slice(0,4);
        if(!batches.has(year))batches.set(year,[]);
      }
    }
    return [...batches].sort(([a],[b])=>a.localeCompare(b)).map(([key,records])=>{
      const recordsByDay=grouped(records.filter(e=>e.precision==='day'),e=>Number(e.date.slice(-2)));
      const stops=[...recordsByDay.keys()];
      const monthLength=key.length===7?new Date(Date.UTC(Number(key.slice(0,4)),Number(key.slice(5)),0)).getUTCDate():0;
      const first=stops.length?Math.max(1,stops[0]-1):0;
      const last=stops.length?(key===meta.asOf.slice(0,7)?Number(meta.asOf.slice(-2)):Math.min(monthLength,stops.at(-1)+1)):1;
      // Compress travel across sparse months but hold each documented day long enough to read it.
      const travel=stops.length?Math.min(2400,6500/(last-first)):4800;
      const hold=1450;
      const arrival=value=>(value-first)*travel+stops.filter(s=>s<value).length*hold;
      return {key,records,stops,recordsByDay,first,last,travel,hold,arrival,duration:arrival(last)+(stops.includes(last)?hold:0)};
    });
  }
  let periods=[],scene,index=0,lanes=[],position=0,clock=0,playing=false,speed=1;
  let focusDay, focusKey=null;
  let width=0,height=0,left=0,span=1,frame=0,lastTime=null,lastPaint=-100,phase=0,visible=true;
  const route=createCareerRiver({
    root,people,records:events,orgs,branches,spansFor,asOf:meta.asOf,
    onJump:(id,date)=>filter(id,date.slice(0,7)),
    onRecord:(record,personId=record.lane)=>{
      filter(personId,record.date.slice(0,7));
      showDetail(record);
    },
  });
  function populate(select,label,items) {
    const group=document.createElement('optgroup'); group.label=label;
    for(const owner of items)group.append(new Option(ownerName(owner),owner.id));
    select.append(group);
    return group;
  }
  subject.append(new Option('全部人物与机构','all'));
  populate(subject,'人物',people);
  populate(subject,'主要机构',institutions.filter(owner=>primaryIds.has(owner.id)));
  populate(subject,'其他机构',institutions.filter(owner=>!primaryIds.has(owner.id))).dataset.extra='';
  const subjectPicker=createRiverPicker(subject,{searchLabel:'搜索人物或机构',moreLabels:{more:'显示更多机构',less:'只看主要机构'}});
  const periodPicker=createRiverPicker(period,{searchLabel:'搜索年份或月份'});
  const speedPicker=createRiverPicker(speedSelect);
  function filter(id,preferred) {
    setPlaying(false);
    subject.value=id;
    subjectPicker.update();
    const profile=find('#river-subject-profile');
    profile.hidden=id==='all';
    if(!profile.hidden) profile.href='#directory/'+id;
    route.setPerson(id);
    const records=id==='all'?events:distinctRecords(recordsForOwner(events,id,branches));
    periods=makePeriods(records,id);
    period.replaceChildren();
    for(const [year,list] of grouped(periods,p=>p.key.slice(0,4))){
      const opt=document.createElement('optgroup');opt.label=year;
      for(const p of list) {
        const label=labelPeriod(p);
        const option=new Option(label+(p.records.length?' · '+p.records.length+' 个节点':''),p.key);
        option.dataset.label=p.key.length===7?label:p.key+' 年';
        opt.append(option);
      }
      period.append(opt);
    }
    const at=periods.findIndex(p=>p.key===preferred);
    const sameYear=preferred?periods.findIndex(p=>p.key===preferred.slice(0,4)):-1;
    const nearestPast=preferred?periods.findLastIndex(p=>p.key<=preferred):-1;
    openScene(at>=0?at:sameYear>=0?sameYear:Math.max(0,nearestPast));
  }
  function linkTo(text,url) {
    const a=document.createElement('a');a.textContent=text;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function showDetail(record) {
    setPlaying(false);
    if(record.precision==='day')seek(Number(record.date.slice(-2)));
    if(sharedEvents.has(record.id)){
      syncConfluence(focusDay,record.id);
      renderFocus(focusDay);
      updateDate(position);
    }
    const artwork=artworkFor(record);
    find('.rv-detail-image').src=assets[artwork];
    find('.rv-detail-image').dataset.artwork=artwork;
    find('.rv-detail-meta').textContent=record.date+'　/　'+ownerName(sceneOwner(record))+' · '+precisionText[record.precision];
    find('#river-detail-title').textContent=eventDisplayTitle(record,peopleById);
    const branch=branches.get(record.branch);
    find('.rv-detail-branch').innerHTML=branch?branchDiagram(branch,orgs):'';
    find('.rv-detail-body p').textContent=record.summary+(record.place?'　地点：'+record.place:'');
    const creditBlock=find('.rv-record-credit');
    creditBlock.replaceChildren();
    const participants=record.paper?'':eventParticipantsHTML(record,peopleById);
    creditBlock.hidden=!(record.paper||record.model||participants);
    if(record.model){
      const stage=document.createElement('p');
      stage.textContent=record.model.name+' · '+record.model.stage;
      creditBlock.append(stage);
    }
    if(record.paper){
      const original=document.createElement('p');original.textContent=record.paper.title;
      const authors=document.createElement('div');authors.className='rv-paper-authors';
      if(record.paper.selected){
        const note=document.createElement('span');note.textContent='部分作者';authors.append(note);
      }
      for(const author of record.paper.authors){
        const tag=document.createElement(author.person?'button':'span');
        tag.textContent=author.name;
        if(author.person){
          tag.type='button';tag.dataset.person=author.person;
          tag.title=owners.get(author.person).name;
          tag.addEventListener('click',()=>{
            dialog.close();
            filter(author.person,record.date.slice(0,7));
            find('#river-subject-button').focus({preventScroll:true});
            find('.rv-route').scrollIntoView?.({block:'start',behavior:motion.matches?'instant':'smooth'});
          });
        }
        authors.append(tag);
      }
      creditBlock.append(original,authors);
    }
    if(participants) creditBlock.insertAdjacentHTML('beforeend',participants);
    const links=find('.rv-source-links');links.replaceChildren();
    for(const id of record.sourceIds){
      const s=sources[id];
      links.append(linkTo(s.publisher+' · '+s.title+(s.access==='index'?'（索引核对）':'')+' ↗',s.url));
    }
    const credit=find('.rv-image-credit'),c=credits[record.lane];
    credit.textContent='配图为按行为绘制的示意图。';
    if(c){
      credit.append(' 头像已裁切：',linkTo(c.author,c.url));
      if(c.license)credit.append(' · ',c.licenseUrl?linkTo(c.license,c.licenseUrl):c.license);
    }
    dialog.showModal();
  }
  find('.rv-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('[data-almanac-link]'))dialog.close();});
  function renderCareers() {
    const year=Number(scene.key.slice(0,4));
    const activePeople=new Set(scene.records.flatMap(record=>[record.lane,...(record.people||[])]));
    const boundarySpans=scopeSpans(subject.value).filter(span=>touchesYear(span,year));
    const roles=scene.key.length===4?scopeRoles(subject.value,year).filter(role=>
      activePeople.has(role.person)||boundarySpans.some(span=>span.roles.includes(role))):[];
    careers.hidden=!roles.length;
    careerList.replaceChildren();
    const groups=[...grouped(roles,role=>role.person)].sort(([a],[b])=>Number(activePeople.has(b))-Number(activePeople.has(a)));
    const cards=groups.map(([id,personRoles])=>{
      const owner=owners.get(id);
      const card=document.createElement('details');
      card.className='rv-career-card';
      const summary=document.createElement('summary');
      const avatar=new Image();avatar.src=portraitURL(owner);avatar.alt='';avatar.className='rv-avatar';
      const label=document.createElement('span');
      const name=document.createElement('b');name.textContent=ownerName(owner);
      const organizations=document.createElement('small');
      organizations.textContent=[...new Set(personRoles.map(role=>orgs.get(role.org).label))].join(' · ');
      const cover=new Image();cover.className='rv-career-art';cover.alt='';
      const featuredRole=personRoles.find(role=>role.start.startsWith(String(year)))||personRoles.at(-1);
      cover.dataset.artwork=roleArtwork(featuredRole);cover.src=assets[cover.dataset.artwork];
      label.append(name,organizations);summary.append(avatar,label,cover);card.append(summary);
      for(const role of personRoles){
        const info=document.createElement('div');info.className='rv-role';
        const roleLabel=document.createElement('p');roleLabel.textContent=orgs.get(role.org).name+' · '+role.role;
        const range=document.createElement('small');range.textContent=careerRangeLabel(role,year);
        const links=document.createElement('div');links.className='rv-role-sources';
        links.append(...role.sourceIds.map(id=>linkTo(sources[id].publisher+' ↗',sources[id].url)));
        info.append(roleLabel,range,links);card.append(info);
      }
      return card;
    });
    careerList.append(...cards.slice(0,3));
    if (cards.length>3) {
      const more=document.createElement('details');more.className='rv-career-more';
      const summary=document.createElement('summary');summary.textContent=`查看其余 ${cards.length-3} 位人物`;
      const list=document.createElement('div');list.className='rv-career-list';list.append(...cards.slice(3));
      more.append(summary,list);careerList.append(more);
    }
    return cards.length;
  }
  function makeLane(owner,record) {
    const el=document.createElement('div');
    el.className='rv-lane';el.dataset.lane=owner.id;
    const publication=owner===paperLane;
    const label=document.createElement(!record?'a':publication?'div':'button');
    label.className='rv-label';
    if(!record){
      label.href='#directory/'+owner.id;
      label.dataset.almanacLink='';
    }else if(!publication) {
      label.type='button';
      label.setAttribute('aria-label','查看'+ownerName(owner)+'的全部记录');
      label.addEventListener('click',()=>filter(owner.id,scene.key));
    }
    const organization=isOrg(owner.id)||publication;
    if(!organization){
      const img=new Image();img.src=portraitURL(owner);img.alt='';img.className='rv-avatar';label.append(img);
    }else{
      const mark=document.createElement('span');mark.className='rv-avatar rv-symbol';
      mark.textContent=owner.label[0];
      label.append(mark);
    }
    const name=document.createElement('span');name.className='rv-name';name.textContent=ownerName(owner);
    if(record){
      const sub=document.createElement('small');sub.textContent=publication?'发表记录':organization?'机构':'人物履历';name.append(sub);
    }
    label.append(name);el.append(label);
    const hue=hues[(owner.series||2)-1]+(organization?0:10);
    if(!record) return {el,label,mark:null,hue};
    const precise=record.precision==='day';
    const pin=document.createElement('span');pin.className='rv-pin';pin.hidden=!precise;pin.setAttribute('aria-hidden','true');
    const card=document.createElement('button');card.className='rv-event';card.type='button';card.dataset.event=record.id;
    card.innerHTML='<img alt=""><span class="rv-caption"><time></time><b></b></span>';
    card.dataset.artwork=artworkFor(record);
    card.querySelector('img').src=assets[card.dataset.artwork];
    const time=card.querySelector('time');
    const precisionHint=precise?'':record.precision==='year'?' · 年度记录':' · 月内记录';
    time.textContent=shortDate(record)+precisionHint;time.dateTime=record.date;
    if(sharedEvents.has(record.id)){
      const badge=document.createElement('span');badge.className='rv-confluence-badge';badge.textContent='交汇';
      time.after(badge);
    }
    if(organization){
      const source=document.createElement('span');source.className='rv-cover-source';
      source.textContent=sources[record.sourceIds[0]].publisher;
      card.append(source);
    }
    const title=eventDisplayTitle(record,peopleById);
    card.querySelector('b').textContent=title;
    const branch=branches.get(record.branch);
    if(branch){
      const path=document.createElement('span');path.className='rv-event-branch';
      path.innerHTML=branchGlyph(branch.kind);
      const movement=document.createElement('span');
      movement.textContent=orgs.get(branch.from).label+' → '+orgs.get(branch.to).label;
      path.append(movement);card.querySelector('.rv-caption').append(path);
    }
    card.setAttribute('aria-label',ownerName(owner)+'，'+record.date+'，'+title+'，查看详情');
    card.addEventListener('click',()=>showDetail(record));el.append(pin,card);
    const mark={record,pin,card,day:precise?Number(record.date.slice(-2)):null};
    return {el,label,mark,hue};
  }
  function toggleEventList(open) {
    eventList.hidden=!open;
    showEvents.setAttribute('aria-expanded',String(open));
    showEvents.textContent=open?'收起事件列表':`查看全部 ${scene.records.length} 条`;
  }
  showEvents.addEventListener('click',()=>toggleEventList(eventList.hidden));
  function renderEventList() {
    toggleEventList(false);
    eventList.replaceChildren(...scene.records.map(record=>{
      const item=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';button.dataset.sceneEvent=record.id;
      button.innerHTML=`<time datetime="${record.date}">${record.date}</time><span><b>${safeText(eventDisplayTitle(record,peopleById))}</b><small>${safeText(ownerName(sceneOwner(record)))}</small></span>`;
      button.addEventListener('click',()=>showDetail(record));
      item.append(button);return item;
    }));
  }
  function renderFocus(day) {
    const maxLanes=(stage.getBoundingClientRect().width || 800)<610?2:3;
    const priority=record=>record.branch?2:record.paper||record.model?1:0;
    const distance=record=>record.precision==='day'?Math.abs(Number(record.date.slice(-2))-day):31;
    const ordered=[...scene.records].sort((a,b)=>(day===null?0:distance(a)-distance(b))||priority(b)-priority(a));
    const featured=new Map();
    for(const record of ordered) {
      const owner=sceneOwner(record).id;
      if(!featured.has(owner)) featured.set(owner,record);
      if(featured.size===maxLanes) break;
    }
    const ownersInOrder=new Set(scene.records.map(record=>sceneOwner(record).id));
    const shared=activeConfluence?.record;
    const records=[...ownersInOrder].map(id=>featured.get(id)).filter(Boolean);
    const displayed=shared?activeConfluence.members.map(member=>({owner:peopleById.get(member.person),record:null})):
      records.map(record=>({owner:sceneOwner(record),record}));
    const key=shared?'shared/'+shared.id:records.map(record=>record.id+'/'+sceneOwner(record).id).join('|');
    if(key===focusKey) return false;
    focusKey=key;
    const previous=new Map(lanes.map(lane=>[(lane.mark?.record.id||'')+'/'+lane.el.dataset.lane,lane]));
    const next=displayed.map(({owner,record})=>previous.get((record?.id||'')+'/'+owner.id)||makeLane(owner,record));
    for(const lane of lanes) if(!next.includes(lane)) lane.el.remove();
    next.forEach((lane,i)=>{
      const current=laneHost.children[i];
      if(current!==lane.el) laneHost.insertBefore(lane.el,current||null);
    });
    lanes=next;
    stage.style.setProperty('--lane-count',lanes.length);
    stage.classList.toggle('rv-junction-mode',!!shared);
    junctionCard.hidden=junctionPin.hidden=!shared;
    if(shared){
      junctionCard.dataset.event=shared.id;
      junctionCard.querySelector('img').src=assets[artworkFor(shared)];
      const time=junctionCard.querySelector('time');
      time.dateTime=shared.date;
      time.textContent=shared.date+(shared.precision==='day'?'':' · '+precisionText[shared.precision]);
      const title=eventDisplayTitle(shared,peopleById);
      junctionCard.querySelector('b').textContent=title;
      const total=displayParticipants(shared,peopleById).length;
      junctionCard.querySelector('small').textContent=`人物交汇 · ${activeConfluence.members.length} 条轨道`+
        (total>activeConfluence.members.length?` · 详情列出 ${total} 人`:'');
      junctionPin.setAttribute('aria-label',title+'，查看事件详情');
    }
    const shown=shared?1:records.length;
    find('.rv-focus-count').textContent=shown<scene.records.length?`显示 ${shown} / ${scene.records.length} 条`:'';
    showEvents.hidden=shown===scene.records.length && eventList.hidden;
    layout();
    return true;
  }
  function openScene(next) {
    index=clamp(next,0,periods.length-1);scene=periods[index];period.value=scene.key;
    periodPicker.update();
    position=scene.first;clock=0;
    const [year,month]=scene.key.split('-');
    find('#river-title').innerHTML=year+'<small>年</small>'+(month?Number(month)+'<small>月</small>':'');
    find('.rv-kicker').textContent=subject.value==='all'?'时间之河':ownerName(owners.get(subject.value))+' · 时间之河';
    find('#river-prev').disabled=index===0;find('#river-next').disabled=index===periods.length-1;
    focusDay=undefined;focusKey=null;
    sceneHead.hidden=stage.hidden=ruler.hidden=!scene.records.length;
    scene.careerCount=renderCareers();
    renderEventList();
    stage.dataset.precision=scene.stops.length?'day':month?'month':'year';
    stage.setAttribute('aria-label',labelPeriod(scene)+'，'+scene.records.length+' 条记录');
    scrub.min=scene.first;scrub.max=scene.last;
    const ticks=find('.rv-ticks');ticks.replaceChildren();
    if(scene.stops.length){
      const tickDays=[...new Set([scene.first,...scene.stops,scene.last])];
      // Close dates are detailed on the cards; avoid colliding labels at narrow widths.
      const labels=tickDays.filter((d,i)=>i===0||i===tickDays.length-1||
        ((d-scene.first)/(scene.last-scene.first)>.16&&(scene.last-d)/(scene.last-scene.first)>.16));
      labels.forEach(d=>{
        const tick=document.createElement('span');tick.style.left=100*(d-scene.first)/(scene.last-scene.first)+'%';
        tick.textContent=month+'.'+String(d).padStart(2,'0');ticks.append(tick);
      });
    }else{
      const note=document.createElement('em');note.textContent=month?'本月记录 · 具体日期未收录':'本年记录 · 具体月日未收录';ticks.append(note);
    }
    updateDate(position);
    if(!playing)play.querySelector('span').textContent='播放';
  }
  const xFor=value=>left+span*(value-scene.first)/(scene.last-scene.first);
  function centerY(i,x) {
    const u=(x-left)/Math.max(width-left,1);
    if(junction){
      const row=(height-junction.top)/lanes.length;
      return junction.top+row*(i+.5)+Math.sin(9*u+i*1.5)*Math.min(5,row*.10);
    }
    const row=height/lanes.length;
    return row*(i+.76)+row*(.11*Math.sin(8*u+i*1.7)+.07*Math.sin(16*u-i*1.2));
  }
  function gatherAt(x) {
    if(!junction) return 1;
    const run=x<junction.x?junction.lead:junction.tail;
    const t=clamp(Math.abs(x-junction.x)/run,0,1);
    return t*t*(3-2*t);
  }
  function sampleLane(i,start) {
    const length=width-start, count=Math.ceil(length/7);
    const xs=Array.from({length:count+1},(_,j)=>start+j/count*length);
    if(junction) xs.splice(xs.findIndex(x=>x>=junction.x),0,junction.x);
    const spine=new Path2D();
    const samples=xs.map((x,j)=>{
      const u=(x-start)/length, blend=gatherAt(x), center=centerY(i,x);
      const y=junction?junction.y+(center-junction.y)*blend:center;
      const thickness=junction?(5+2*Math.sin(15*u+2*i))*blend:
        (9+9*(.5+.5*Math.sin(15*u+2*i)))*Math.min(1,width/460);
      if(j) spine.lineTo(x,y);else spine.moveTo(x,y);
      return {u,x,y,thickness};
    });
    return {spine,samples};
  }
  function layout() {
    const box=stage.getBoundingClientRect(),ruler=axis.getBoundingClientRect();
    if(!box.width || !scene)return;
    width=box.width;height=box.height;left=ruler.left-box.left;span=ruler.width;
    const ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx?.setTransform(ratio,0,0,ratio,0,0);
    const narrow=width<610,row=height/lanes.length;
    const record=activeConfluence?.record;
    junction=null;
    if(record){
      const x=record.precision==='day'?xFor(Number(record.date.slice(-2))):left+span/2;
      const start=left*(narrow?.80:.89);
      const cardWidth=Math.min(narrow?240:346,width-8);
      const cardLeft=clamp(x-cardWidth/2,4,width-cardWidth-4);
      junctionCard.style.left=cardLeft+'px';
      junctionCard.style.width=cardWidth+'px';
      const top=junctionCard.offsetHeight+26;
      const y=(top+height)/2;
      junction={x,y,top,start,lead:Math.max(1,(x-start)*.80),tail:Math.max(1,(width-x)*.86),
        guideX:clamp(x,cardLeft+10,cardLeft+cardWidth-10),guideY:junctionCard.offsetHeight+6};
      junctionPin.style.left=x+'px';
      junctionPin.style.top=y+'px';
      junctionPin.classList.toggle('rv-junction-approximate',record.precision!=='day');
    }
    lanes.forEach((lane,i)=>{
      lane.geometry=sampleLane(i,junction?.start??left*.63);
      if(junction){
        lane.label.style.top=centerY(i,junction.start)+'px';
        return;
      }
      lane.label.style.top=clamp(centerY(i,left*.6),i*row+38,(i+1)*row-38)+'px';
      const mark=lane.mark, fraction=.42+.16*(i%2);
      const pinX=mark.day===null?left+span*fraction:xFor(mark.day),pinY=centerY(i,pinX);
      mark.pin.style.left=pinX+'px';mark.pin.style.top=pinY+'px';
      const cw=Math.min(narrow?166:270,width-left-14);
      const cx=clamp(pinX+(narrow?8:20),left+2,width-cw-4);
      const ch=Math.min(row*.53,narrow?66:105,cw/1.95);
      const cy=Math.max(i*row+2,pinY-ch-(narrow?39:33));
      mark.card.style.cssText=`left:${cx}px;top:${cy}px;width:${cw}px;--image-h:${ch}px`;
      mark.anchor={pinX,pinY,cx,cy:cy+ch};
    });
    draw();
  }
  function draw() {
    if (!ctx || !width) return;
    ctx.clearRect(0,0,width,height);
    if(junction){
      const {x,y,guideX,guideY}=junction;
      ctx.strokeStyle='#a4bbd888';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(guideX,guideY);
      ctx.quadraticCurveTo(x,guideY+12,x,y);
      ctx.stroke();
    }
    // The envelope stays attached to its dated pin. Individual strands twist and drift within it.
    lanes.forEach((lane,i)=>{
      const {spine,samples}=lane.geometry;
      const start=samples[0].x,length=width-start;
      ctx.lineJoin='round';
      const glow=junction?[[14,.04],[8,.12],[3,.26]]:[[26,.04],[16,.08],[7,.14]];
      for(const [weight,alpha] of glow){
        ctx.strokeStyle=`hsla(${lane.hue},100%,62%,${alpha})`;
        ctx.lineWidth=weight;ctx.stroke(spine);
      }
      ctx.globalCompositeOperation='lighter';
      // Translucent strips wrap around the centerline. Brighter edges read as fine optical fibers.
      const edge=(sample,angle)=>sample.y+sample.thickness*(
        .82*Math.sin(11*sample.u+angle+phase*.65)+.48*Math.sin(18*sample.u+angle*.53-phase*.37)
      );
      for(let strip=0;strip<12;strip++){
        const a=strip*Math.PI/6,b=a+Math.PI/6;
        ctx.beginPath();
        for(let j=0;j<samples.length;j++){
          const sample=samples[j];
          if(j)ctx.lineTo(sample.x,edge(sample,a));else ctx.moveTo(sample.x,edge(sample,a));
        }
        for(let j=samples.length-1;j>=0;j--){const sample=samples[j];ctx.lineTo(sample.x,edge(sample,b));}
        ctx.closePath();
        ctx.fillStyle=`hsla(${lane.hue+strip},100%,56%,${.08+.08*(1+Math.cos(a))})`;
        ctx.fill();
      }
      for(let strand=0;strand<18;strand++){
        const offset=strand/17, angle=offset*Math.PI*2;
        ctx.beginPath();
        for(let j=0;j<samples.length;j++){
          const {u,x,y,thickness}=samples[j];
          const dy=thickness*(.82*Math.sin(11*u+angle+phase*.65)+.48*Math.sin(18*u+angle*.53-phase*.37));
          if(j)ctx.lineTo(x,y+dy);else ctx.moveTo(x,y+dy);
        }
        ctx.lineWidth=strand%6===0?1.55:.75;
        ctx.strokeStyle=`hsla(${lane.hue+offset*12},100%,${55+offset*19}%,${strand%6===0?.82:.4})`;
        ctx.stroke();
      }
      for(let k=0;k<5;k++){
        const u=(phase*.052+k*.207+i*.21)%1,x=start+u*length,center=centerY(i,x);
        const y=junction?junction.y+(center-junction.y)*gatherAt(x):center;
        const flare=ctx.createRadialGradient(x,y,0,x,y,8);
        flare.addColorStop(0,'#deefff');flare.addColorStop(.18,`hsla(${lane.hue},100%,76%,.8)`);flare.addColorStop(1,'transparent');
        ctx.fillStyle=flare;ctx.fillRect(x-8,y-8,16,16);
      }
      ctx.globalCompositeOperation='source-over';
      const mark=lane.mark;
      if(mark?.day!=null && mark.anchor){
        const {pinX,pinY,cx,cy}=mark.anchor;
        ctx.strokeStyle='#aec5e68c';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(pinX,pinY);
        ctx.lineTo(cx+4,cy);ctx.stroke();
      }
    });
  }
  function updateDate(value) {
    position=clamp(value,scene.first,scene.last);
    const day=Math.floor(position+1e-7);
    const dated=scene.stops.length>0;
    const nearestStop=scene.stops.findLast(stop=>stop<=day)??null;
    if(nearestStop!==focusDay){focusDay=nearestStop;syncConfluence(focusDay);renderFocus(focusDay);}
    const [year,month]=scene.key.split('-').map(Number);
    route.syncCursor(dated?Date.UTC(year,month-1,1)+(position-1)*86400000:careerDate(scene.key));
    const x=dated && motion.matches && playing?day:position;
    cursor.style.transform=`translateX(${xFor(x)}px)`;
    scrub.value=position;
    const label=dated?scene.key.slice(5)+'.'+String(day).padStart(2,'0'):scene.key.replace('-','.');
    if(date.value!==label)date.value=label;
    const spoken=dated?labelPeriod(scene)+' '+day+' 日':labelPeriod(scene)+' · 阅读进度 '+Math.round(position*100)+'%';
    if(scrub.getAttribute('aria-valuetext')!==spoken)scrub.setAttribute('aria-valuetext',spoken);
    const count=position<day+.55?(scene.recordsByDay.get(day)?.length||0):0;
    const shared=activeConfluence?.record;
    const meetingDay=shared?.precision==='day'?Number(shared.date.slice(-2)):null;
    const meetingActive=meetingDay!==null && position>=meetingDay && position<meetingDay+.55;
    junctionPin.classList.toggle('rv-lit',meetingActive);
    junctionCard.classList.toggle('rv-lit',meetingActive);
    for(const {mark} of lanes){
      if(!mark) continue;
      const active=mark.day!==null && position>=mark.day && position<mark.day+.55;
      if(mark.active!==active){
        mark.active=active; mark.pin.classList.toggle('rv-lit',active);mark.card.classList.toggle('rv-lit',active);
      }
    }
    const totals=[scene.records.length&&scene.records.length+' 个事件',scene.careerCount&&scene.careerCount+' 位人物有履历'].filter(Boolean);
    const message=`第 ${index+1} / ${periods.length} 段　·　${totals.join(' · ')}`+(count?`　·　${label} 有 ${count} 条`:'');
    if(status.textContent!==message)status.textContent=message;
  }
  function playbackPosition(time) {
    let remaining=time;
    for(const stop of scene.stops){
      const start=scene.arrival(stop);
      if(time<start)break;
      if(time<=start+scene.hold)return stop;
      remaining-=scene.hold;
    }
    return Math.min(scene.last,scene.first+remaining/scene.travel);
  }
  function schedule(){
    if(!frame && visible && !root.hidden && !document.hidden && (playing || !motion.matches))frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    const elapsed=lastTime===null?0:Math.max(0,now-lastTime);lastTime=now;
    if(playing){
      clock+=elapsed*speed;
      while(clock>=scene.duration && index<periods.length-1){
        const carry=clock-scene.duration;openScene(index+1);clock=carry;
      }
      updateDate(playbackPosition(clock));
      if(clock>=scene.duration){clock=scene.duration;setPlaying(false);}
    }
    if(!motion.matches && now-lastPaint>=32){
      phase+=Math.min(90,now-lastPaint)*.001;lastPaint=now;draw();
    }
    schedule();
  }
  function atEnd(){return scene && index===periods.length-1 && clock>=scene.duration;}
  function setPlaying(on){
    playing=on;lastTime=null;play.setAttribute('aria-pressed',String(on));
    play.querySelector('span').textContent=on?'暂停':atEnd()?'重播':'播放';schedule();
  }
  function seek(value){
    position=clamp(value,scene.first,scene.last);clock=scene.arrival(position);updateDate(position);
    if(!playing)play.querySelector('span').textContent=atEnd()?'重播':'播放';
  }
  function navigate(next){setPlaying(false);openScene(next);}
  function jumpToConfluence(recordId) {
    const item=sharedEvents.get(recordId);
    if(!item) return false;
    const {record}=item;
    filter('all',record.date.slice(0,7));
    if(record.precision==='day') seek(Number(record.date.slice(-2)));
    syncConfluence(focusDay,recordId);
    renderFocus(focusDay);
    updateDate(position);
    return true;
  }
  subject.addEventListener('change',()=>filter(subject.value,scene.key));
  period.addEventListener('change',()=>navigate(periods.findIndex(p=>p.key===period.value)));
  find('#river-prev').addEventListener('click',()=>navigate(index-1));
  find('#river-next').addEventListener('click',()=>navigate(index+1));
  play.addEventListener('click',()=>{
    if(!playing && atEnd())openScene(0);
    setPlaying(!playing);
  });
  speedSelect.addEventListener('change',e=>{speed=Number(e.target.value);lastTime=null;});
  scrub.addEventListener('pointerdown',()=>setPlaying(false));
  scrub.addEventListener('input',()=>{setPlaying(false);seek(Number(scrub.value));});
  scrub.addEventListener('keydown',event=>{
    const offsets={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1};
    if(!(event.key in offsets) && event.key!=='Home' && event.key!=='End')return;
    event.preventDefault();setPlaying(false);
    const delta=scene.stops.length?1:.1;
    seek(event.key==='Home'?scene.first:event.key==='End'?scene.last:(Math.round(position/delta)+offsets[event.key])*delta);
  });
  let dragging=null;
  stage.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0 || event.target.closest('button,a'))return;
    dragging={id:event.pointerId,x:event.clientX,y:event.clientY,started:false};
  });
  stage.addEventListener('pointermove',event=>{
    if(!dragging || event.pointerId!==dragging.id)return;
    if(!dragging.started){
      const dx=Math.abs(event.clientX-dragging.x),dy=Math.abs(event.clientY-dragging.y);
      if(Math.max(dx,dy)<5)return;
      if(dy>dx){dragging=null;return;}
      dragging.started=true;stage.setPointerCapture(event.pointerId);setPlaying(false);
    }
    const bounds=axis.getBoundingClientRect();
    seek(scene.first+(event.clientX-bounds.left)/bounds.width*(scene.last-scene.first));
  });
  const endDrag=()=>{dragging=null;};
  window.addEventListener('pointerup',endDrag);
  stage.addEventListener('pointercancel',endDrag);
  function suspend(){cancelAnimationFrame(frame);frame=0;setPlaying(false);}
  let linkedSubject;
  root.closest('.rv-app').addEventListener('almanac:view',event=>{
    if(root.hidden) {
      for(const picker of [subjectPicker,periodPicker,speedPicker]) picker.close();
      suspend();
    } else {
      const {id,anchor,recordId}=event.detail;
      if(!jumpToConfluence(recordId)){
        if(selectable.has(id) && id!==subject.value) filter(id,String(meta.coverageStart));
        else if(!id && !anchor && linkedSubject) filter('all',meta.asOf.slice(0,7));
      }
      if(!anchor) linkedSubject=selectable.has(id)?id:undefined;
      if(!renderFocus(focusDay)) layout();
      schedule();
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else schedule();});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();else suspend();}).observe(root);
  motion.addEventListener('change',()=>{updateDate(position);schedule();});
  new ResizeObserver(()=>{if(scene && !renderFocus(focusDay))layout();}).observe(stage);
  createRecordLibrary(root,events,owners,record=>{
    filter('all',record.date.slice(0,7));showDetail(record);
  });
  const initialRoute=almanacRoute();
  linkedSubject=initialRoute.page==='time-river' && selectable.has(initialRoute.id)?initialRoute.id:undefined;
  if(jumpToConfluence(initialRoute.recordId)){
    window.addEventListener('load',()=>setTimeout(()=>{
      if(almanacRoute().recordId===initialRoute.recordId) sceneHead.scrollIntoView({block:'start'});
    }),{once:true});
  }else filter(linkedSubject||'all',linkedSubject?String(meta.coverageStart):meta.asOf.slice(0,7));
})();
