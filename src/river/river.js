(() => {
  const root=document.getElementById('time-river');
  const find=selector=>root.querySelector(selector);
  const data=JSON.parse(document.getElementById('aa-data').textContent);
  const {people,groups,sources,meta}=data;
  const events=data.events.filter(record=>!isBirthRecord(record));
  const recordsById=new Map(events.map(record=>[record.id,record]));
  const alexnet=recordsById.get('alexnet-ilsvrc-win');
  const peopleById=new Map(people.map(person=>[person.id,person]));
  const owners=new Map([...people,...groups].map(owner=>[owner.id,owner]));
  const {orgs,branches,rolesFor,spansFor}=careerIndex(data);
  const institutions=directoryInstitutions(data);
  const primaryIds=primaryInstitutionIds(events,institutions,spansFor);
  const selectable=new Set(['all',...people.map(person=>person.id),...institutions.map(owner=>owner.id)]);
  const scrub=find('#river-scrub'), play=find('#river-play'), date=find('#river-date'), status=find('#river-status');
  const subject=find('#river-subject'), period=find('#river-period'), speedSelect=find('#river-speed'), dialog=find('dialog');
  const card=find('.rv-route-card'), eventList=find('#river-event-list');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const precisionText={year:'精确到年',month:'精确到月',day:'精确到日'};
  const ownerName=owner=>owner.name.split(' · ')[0];
  const titleFor=record=>eventDisplayTitle(record,peopleById);
  const artworkFor=record=>{
    const change=branches.get(record.branch);
    return eventArtwork(record,change,change?rolesFor(change.person):[]);
  };
  let scope,segments=[],total=0,position,clock=0,active=null,playing=false,frame=0,lastTick=null;
  const route=createContinuousRiver({root,people:peopleById,orgs,
    onSelect:node=>selectNode(node,true),
    onSeek:(time,follow)=>{setPlaying(false);seek(time,follow);},
  });

  function populate(label,items) {
    const group=document.createElement('optgroup');
    group.label=label;
    for(const owner of items) {
      const option=new Option(ownerName(owner),owner.id);
      if(assets[owner.id]) option.dataset.avatar=assets[owner.id];
      group.append(option);
    }
    subject.append(group);
    return group;
  }
  const eventCohortOption=new Option('','event-team');
  eventCohortOption.hidden=true;
  eventCohortOption.dataset.label='事件参与者';
  subject.append(new Option('全部事件','all'));
  populate('人物',people);
  populate('主要机构',institutions.filter(owner=>primaryIds.has(owner.id)));
  populate('其他机构',institutions.filter(owner=>!primaryIds.has(owner.id))).dataset.extra='';
  const subjectPicker=createRiverPicker(subject,{searchLabel:'搜索人物或机构',moreLabels:{more:'显示更多机构',less:'只看主要机构'}});
  const periodPicker=createRiverPicker(period,{searchLabel:'搜索日期或事件'});
  const speedPicker=createRiverPicker(speedSelect);
  const subjectButton=find('#river-subject-button');
  const previous=find('#river-prev'), next=find('#river-next');

  function setScope(id,selected=null,anchor=null) {
    setPlaying(false);
    scope=buildRiverScope({id,anchor,events,people:peopleById,orgs,branches,spansFor,meta});
    if(anchor){
      eventCohortOption.textContent=titleFor(anchor)+' · 相关人物';
      subject.prepend(eventCohortOption);
    }else eventCohortOption.remove();
    subject.value=id;
    subjectPicker.update();
    subjectButton.toggleAttribute('data-focus',Boolean(scope.focus));
    const legend=find('.rv-route-key');
    legend.hidden=!scope.tracks.length&&!scope.org;
    legend.querySelector('[data-focus]').hidden=!scope.focus;
    legend.querySelector('[data-key=person]').hidden=!scope.tracks.length;
    const profile=find('#river-subject-profile');
    profile.hidden=!owners.has(id);
    if(!profile.hidden) profile.href='#directory/'+id;
    const scopeLabel=subject.selectedOptions[0]?.textContent;
    find('#river-route-title').textContent=scopeLabel;
    const avatar=find('#river-scope-avatar');
    avatar.hidden=!assets[id];
    avatar.toggleAttribute('data-person',peopleById.has(id));
    if(avatar.hidden) avatar.removeAttribute('src');
    else avatar.src=assets[id];
    const arrivalsByDate=new Map();
    for(const node of scope.nodes){
      if(!arrivalsByDate.has(node.time)) arrivalsByDate.set(node.time,[]);
      arrivalsByDate.get(node.time).push(node);
    }
    const stops=[...new Set([scope.start,...arrivalsByDate.keys(),scope.end])].sort((a,b)=>a-b);
    const transfers=scope.tracks.flatMap(track=>track.primaryMoves.filter(move=>move.arrive>move.depart));
    segments=[];
    total=0;
    for(let i=0;i<stops.length;i++){
      const from=stops[i],to=stops[i+1]??from;
      let hold=0;
      const arrivals=(arrivalsByDate.get(from)||[]).map(node=>{
        const offset=hold;
        hold+=node.change||node.persons.length>1||node.record.type==='award'?680:220;
        return {node,offset};
      });
      hold||=220;
      const transfer=transfers.find(move=>move.depart<=from&&move.arrive>=to);
      const transferTravel=transfer?1000*(to-from)/(transfer.arrive-transfer.depart):0;
      const travel=to===from?0:Math.min(2300,Math.max(95,transferTravel,Math.sqrt((to-from)/riverYear)*1050));
      segments.push({from,to,start:total,hold,travel,arrivals});
      total+=hold+travel;
    }
    const options=new Map();
    for(const node of scope.nodes){
      const year=node.record.date.slice(0,4);
      if(!options.has(year)){const group=document.createElement('optgroup');group.label=year;options.set(year,group);}
      options.get(year).append(new Option(`${node.record.date} · ${titleFor(node.record)}`,node.record.id));
    }
    const startOption=new Option('路线起点','start');
    period.replaceChildren(startOption,...options.values());
    period.value='start';
    periodPicker.update();
    scrub.min=0;
    scrub.max=Math.round((scope.end-scope.start)/riverDay);
    find('.rv-route-records span').textContent=`${scope.nodes.length} 条`;
    eventList.replaceChildren(...scope.nodes.map(node=>{
      const item=document.createElement('li'),button=document.createElement('button');
      button.type='button';button.dataset.sceneEvent=node.record.id;
      button.innerHTML=`<time datetime="${node.record.date}">${node.record.date}</time><b>${safeText(titleFor(node.record))}</b>`;
      button.addEventListener('click',()=>selectNode(node,true));
      item.append(button);
      return item;
    }));
    active=undefined;
    route.setScope(scope);
    const startingRecord=selected?scope.nodes.find(node=>node.record.id===selected.id):
      id==='all'?scope.nodes[0]:scope.founding;
    status.textContent=`${new Date(scope.start).getUTCFullYear()}—${new Date(scope.end).getUTCFullYear()} · ${scope.nodes.length} 个节点`;
    if(startingRecord) seek(startingRecord.time,true,startingRecord);
    else seek(scope.start,true);
  }

  function updateCard(node) {
    if(node===active) return;
    active=node;
    card.hidden=!node;
    if(node){
      const {record,persons,change}=node;
      card.dataset.event=record.id;
      card.querySelector('img').src=assets[artworkFor(record)];
      const when=card.querySelector('time');
      when.dateTime=record.date;
      when.textContent=record.date+(record.precision==='day'?'':' · '+precisionText[record.precision]);
      card.querySelector('b').textContent=titleFor(record);
      card.querySelector('small').textContent=change?
        `${orgs.get(change.from).label} → ${orgs.get(change.to).label}`:
        persons.length>1?`${persons.length} 条人物轨迹交汇`:ownerName(owners.get(record.lane));
    }else delete card.dataset.event;
    period.value=node?.record.id||'start';
    periodPicker.update();
  }
  function updateTime(time,follow=true,preferred=null) {
    position=riverClamp(time,scope.start,scope.end);
    const current=preferred||scope.nodes.findLast(node=>node.time<=position)||null;
    updateCard(current);
    route.sync(position,current?.record.id,follow);
    scrub.value=Math.round((position-scope.start)/riverDay);
    const iso=new Date(position).toISOString().slice(0,10);
    const label=current?.time===position?current.record.date:iso;
    if(date.value!==label) date.value=label;
    scrub.setAttribute('aria-valuetext',label);
    previous.disabled=!adjacent(-1);
    next.disabled=!adjacent(1);
  }
  function seek(time,follow=true,preferred=null) {
    const value=riverClamp(time,scope.start,scope.end);
    const segment=segments.findLast(item=>item.from<=value);
    const offset=segment.arrivals.find(arrival=>arrival.node===preferred)?.offset??0;
    clock=segment.start+(value===segment.from?offset:segment.hold+(value-segment.from)/(segment.to-segment.from)*segment.travel);
    updateTime(value,follow,preferred);
    updatePlay();
  }
  function selectNode(node,details=false) {
    setPlaying(false);
    seek(node.time,true,node);
    if(details) showDetail(node.record);
  }
  function adjacent(direction){
    if(active?.time===position) return scope.nodes[scope.nodes.indexOf(active)+direction];
    return direction===1?scope.nodes.find(node=>node.time>position):scope.nodes.findLast(node=>node.time<position);
  }
  function updatePlay() {
    play.setAttribute('aria-pressed',String(playing));
    root.classList.toggle('rv-playing',playing);
    play.querySelector('span').textContent=playing?'暂停':scope&&position>=scope.end?'重播':'播放';
  }
  function setPlaying(on) {
    playing=on;
    lastTick=null;
    if(frame){cancelAnimationFrame(frame);frame=0;}
    updatePlay();
    if(on) frame=requestAnimationFrame(tick);
  }
  function tick(now) {
    frame=0;
    if(lastTick!==null) clock+=Math.min(120,now-lastTick)*Number(speedSelect.value);
    lastTick=now;
    const segment=segments.findLast(item=>item.start<=clock);
    const elapsed=clock-segment.start;
    const progress=segment.travel?riverClamp((elapsed-segment.hold)/segment.travel,0,1):0;
    const time=motion.matches?segment.from:segment.from+(segment.to-segment.from)*progress;
    const arrival=elapsed<segment.hold?segment.arrivals.findLast(item=>item.offset<=elapsed):null;
    updateTime(time,true,arrival?.node);
    if(clock>=total) setPlaying(false);
    else frame=requestAnimationFrame(tick);
  }
  function linkTo(text,url) {
    const a=document.createElement('a');a.textContent=text;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function showDetail(record) {
    setPlaying(false);
    const artwork=artworkFor(record);
    find('.rv-detail-image').src=assets[artwork];
    find('.rv-detail-image').dataset.artwork=artwork;
    find('.rv-detail-meta').textContent=record.date+'　/　'+ownerName(owners.get(record.lane))+' · '+precisionText[record.precision];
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
            setScope(author.person,record);
            subjectButton.focus({preventScroll:true});
            find('.rv-route').scrollIntoView?.({block:'start',behavior:motion.matches?'instant':'smooth'});
          });
        }
        authors.append(tag);
      }
      creditBlock.append(original,authors);
    }
    if(participants) creditBlock.insertAdjacentHTML('beforeend',participants);
    const links=find('.rv-source-links');links.replaceChildren();
    if(confluencePeople(record,peopleById).length){
      const follow=document.createElement('a');
      follow.href='#river-event/'+record.id;
      follow.dataset.almanacLink='';
      follow.textContent='在时间之河跟随参与者 ↗';
      links.append(follow);
    }
    for(const id of record.sourceIds){
      const s=sources[id];
      links.append(linkTo(s.publisher+' · '+s.title+(s.access==='index'?'（索引核对）':'')+' ↗',s.url));
    }
    const credit=find('.rv-image-credit'),c=credits[record.lane];
    credit.textContent='配图为按行为绘制的示意图。';
    if(c){
      credit.append(peopleById.has(record.lane)?' 人物头像来源：':' 机构标志来源：',linkTo(c.author,c.url));
      if(c.license)credit.append(' · ',c.licenseUrl?linkTo(c.license,c.licenseUrl):c.license);
    }
    dialog.showModal();
  }
  find('.rv-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('[data-almanac-link]'))dialog.close();});
  function openRecord(record) {
    const existing=scope.nodes.find(node=>node.record.id===record.id);
    if(existing){selectNode(existing,true);return;}
    const person=displayParticipants(record,peopleById).some(member=>member.person);
    setScope(person?'event-team':'all',record,person?record:null);
    showDetail(record);
  }
  function jumpRecord(record) {
    setScope('event-team',record,record);
  }

  subject.addEventListener('change',()=>setScope(subject.value));
  find('#river-period-button').addEventListener('click',()=>{if(playing)setPlaying(false);});
  period.addEventListener('change',()=>{
    const node=scope.nodes.find(node=>node.record.id===period.value);
    if(node) selectNode(node);
    else{setPlaying(false);seek(scope.start);}
  });
  previous.addEventListener('click',()=>{
    const node=adjacent(-1);
    if(node) selectNode(node);
  });
  next.addEventListener('click',()=>{
    const node=adjacent(1);
    if(node) selectNode(node);
  });
  play.addEventListener('click',()=>{
    if(!playing&&position>=scope.end) seek(scope.start);
    setPlaying(!playing);
  });
  scrub.addEventListener('pointerdown',()=>setPlaying(false));
  scrub.addEventListener('input',()=>{
    setPlaying(false);
    seek(scope.start+Number(scrub.value)*riverDay);
  });
  card.addEventListener('click',()=>{if(active)showDetail(active.record);});

  function applyRoute({id,recordId}) {
    const record=id==='alexnet-team'?alexnet:recordsById.get(recordId);
    if(record) jumpRecord(record);
    else if(selectable.has(id) && id!==subject.value) setScope(id);
    route.render();
  }
  const firstPage=almanacRoute();
  if(firstPage.page==='time-river') applyRoute(firstPage);
  if(!scope) setScope('all');
  root.closest('.rv-app').addEventListener('almanac:view',event=>{
    if(root.hidden) {
      for(const picker of [subjectPicker,periodPicker,speedPicker]) picker.close();
      setPlaying(false);
    }else applyRoute(event.detail);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false);});
  createRecordLibrary(root,events,owners,openRecord);
  if(firstPage.recordId){
    window.addEventListener('load',()=>setTimeout(()=>{
      if(almanacRoute().recordId===firstPage.recordId) find('.rv-head').scrollIntoView({block:'start'});
    }),{once:true});
  }
})();
