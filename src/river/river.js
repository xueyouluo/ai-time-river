(() => {
  const root=document.getElementById('time-river');
  const find=selector=>root.querySelector(selector);
  const data=JSON.parse(document.getElementById('aa-data').textContent);
  const {people,groups,sources,meta}=data;
  const events=data.events;
  const milestonesFor=createTimelineMilestoneFilter(data);
  const recordsById=new Map(events.map(record=>[record.id,record]));
  for(const change of data.careerChanges)if(change.eventId&&recordsById.has(change.eventId))
    recordsById.set(change.id,recordsById.get(change.eventId));
  const alexnet=recordsById.get('alexnet-ilsvrc-win');
  const peopleById=new Map(people.map(person=>[person.id,person]));
  const history=JSON.parse(document.getElementById('ad-history').textContent);
  const lives=buildPersonLifeIndex([...events,...history.events],peopleById);
  const owners=new Map([...people,...groups].map(owner=>[owner.id,owner]));
  const {orgs,branches,rolesFor,spansFor}=careerIndex(data);
  const institutions=directoryInstitutions(data);
  const selectable=new Set([...people.map(person=>person.id),...institutions.map(owner=>owner.id)]);
  const scrub=find('#river-scrub'), date=find('#river-date'), status=find('#river-status');
  const period=find('#river-period'), dialog=find('dialog');
  const detailScroll=find('.rv-detail-scroll'), detailGrip=find('.rv-detail-grip');
  const narrowDetail=matchMedia('(max-width: 640px)');
  let detailOpener, gripStart=null, gripSwiped=false;
  const card=find('.rv-route-card'), eventList=find('#river-event-list');
  const ownerName=owner=>owner.name.split(' · ')[0];
  const titleFor=record=>eventDisplayTitle(record,peopleById);
  const artworkFor=record=>{
    const change=branches.get(record.branch);
    return eventArtwork(record,change,change?rolesFor(change.person):[]);
  };
  let scope,position,active=null,flowProjection=null;
  let beatProjection=null,beatPlayer=null,beatBoot=0,beatContext=null,beatAnimation=null;
  const beatPlay=find('#river-play'),beatStatus=find('#river-beat-status');
  let presentation='scene',zoom='month';
  const pause=()=>timeline.emit('pause');
  const setDate=(time,follow)=>seek(time,follow);
  const route=createContinuousRiver({root,people:peopleById,orgs,
    onSelect:node=>selectNode(node,true),
    onSeek:setDate,
  });
  const scene=createRiverScene({root,people:peopleById,owners,orgs,lives,artworkFor,
    onSelect:node=>selectNode(node,true),onSeek:setDate,
    onCadence:spacing=>timeline.emit('river-cadence',spacing),
    onCurrent:updateCard,
  });
  const riverTitle=document.getElementById('river-title');
  const presentations=[...root.querySelectorAll('[data-presentation]')];
  for(const button of presentations) button.addEventListener('click',()=>{
    if(presentation===button.dataset.presentation) return;
    presentation=button.dataset.presentation;
    for(const choice of presentations) choice.setAttribute('aria-pressed',String(choice===button));
    updatePresentation();
    updateTime(position,true,active);
    if(presentation==='scene') scene.measure();
    else route.render();
  });
  for(const button of root.querySelectorAll('[data-river-scale]')) button.addEventListener('click',()=>{
    zoom=button.dataset.riverScale;
    if(presentation==='scene') updateTime(position,true,active);
  });

  function updatePresentation(){
    const immersive=presentation==='scene';
    root.dataset.riverPresentation=presentation;
    find('.rv-scene').hidden=!immersive;
    find('.rv-route-window').hidden=immersive;
  }
  updatePresentation();

  const periodPicker=createRiverPicker(period,{searchLabel:'搜索日期或事件',onOpen:pause});
  const previous=find('#river-prev'), next=find('#river-next');

  function updatePlayButton(playing=false,busy=false){
    const label=busy?'正在准备鼓点播放':playing?'暂停':'鼓点播放';
    beatPlay.disabled=busy;
    beatPlay.setAttribute('aria-pressed',String(playing));
    beatPlay.setAttribute('aria-busy',String(busy));
    beatPlay.setAttribute('aria-label',label);
    beatPlay.title=label;
  }

  function stopBeat(){
    beatBoot++;beatPlayer?.stop();
    if(beatContext&&beatContext.state!=='closed')beatContext.close().catch(()=>{});
    beatContext=null;updatePlayButton();
    root.classList.remove('rv-playing','rv-beat-mode');
    beatStatus.hidden=true;beatStatus.textContent='';
  }
  timeline.on('beat-toggle',async()=>{
    if(presentation!=='scene')find('[data-presentation="scene"]').click();
    if(beatPlayer){if(timeline.beatMode)beatPlayer.togglePlayback();else beatPlayer.toggleMode();return;}
    if(!scope.nodes.length){beatStatus.hidden=false;beatStatus.textContent='当前筛选没有可播放的事件。';return;}
    pause();
    const attempt=++beatBoot;
    updatePlayButton(false,true);beatStatus.hidden=false;beatStatus.textContent='正在准备鼓点播放…';
    let audio;
    try{
      audio=new AudioContext();beatContext=audio;const ready=audio.resume();
      const [module]=await Promise.all([import(new URL('./assets/river-beat.mjs',document.baseURI)),ready]);
      if(attempt!==beatBoot)return;
      beatPlayer=module.createRiverBeatPlayer({timeline,getScope:()=>scope,timing:JSON.parse(document.getElementById('kc-data').textContent),
        onProjection:value=>{beatProjection=value;timeline.flowOffset=null;updateTime(position,true,active);},
        onPulse:(pulse,impact,id)=>scene.beat(pulse,impact,id),
        onEvent:()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){beatAnimation?.cancel();beatAnimation=card.animate([{opacity:.5,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:430,easing:'ease-out'});}},
        onState:({mode,playing,busy,message})=>{
          root.classList.toggle('rv-beat-mode',mode);
          root.classList.toggle('rv-playing',playing);
          updatePlayButton(playing,busy);
          beatStatus.hidden=!message;beatStatus.textContent=message;if(!mode)beatAnimation?.cancel();
          if(mode&&busy)find('.rv-route-body').scrollIntoView({block:'start',behavior:'auto'});
        }});
      beatContext=null;beatPlay.disabled=false;await beatPlayer.toggleMode(audio);
    }catch(error){updatePlayButton();beatStatus.hidden=false;beatStatus.textContent='鼓点音乐暂时无法播放，请再次点击重试。';}
    finally{if(attempt===beatBoot)beatPlay.disabled=false;if(beatContext===audio){beatContext=null;if(audio?.state!=='closed')audio?.close().catch(()=>{});}}
  });

  function setScope(ids,selected=null){
    stopBeat();
    const timelineEvents=timeline.includeAllPapers?events:events.filter(milestonesFor(ids));
    scope=buildRiverScope({subjectIds:ids,anchor:selected,events:timelineEvents,people:peopleById,orgs,branches,spansFor,meta,
      persistentActors:meta.privateResume?.personIds||[]});
    const legend=find('.rv-route-key');
    legend.hidden=!scope.tracks.length&&!scope.organizations.length;
    legend.querySelector('[data-focus]').hidden=!scope.focus;
    legend.querySelector('[data-key=person]').hidden=!scope.tracks.length;
    const profile=find('#river-subject-profile');
    profile.hidden=!scope.focus;
    if(scope.focus) profile.href='#directory/'+scope.focus;
    const label=scope.focus?ownerName(owners.get(scope.focus)):ids.length?`已选 ${ids.length} 个主体`:
      timeline.includeAllPapers?'全部事件':'主线事件';
    find('#river-route-title').textContent=label;
    const avatar=find('#river-scope-avatar');
    avatar.hidden=!assets[scope.focus];
    avatar.toggleAttribute('data-person',peopleById.has(scope.focus));
    if(avatar.hidden) avatar.removeAttribute('src');
    else avatar.src=assets[scope.focus];
    timeline.emit('river-records',scope.nodes.map(node=>({id:node.record.id,time:node.time})));
    const options=new Map();
    for(const node of scope.nodes){
      const year=node.record.date.slice(0,4);
      if(!options.has(year)){const group=document.createElement('optgroup');group.label=year;options.set(year,group);}
      const dateLabel=eventDateLabel(node.record);
      options.get(year).append(new Option(`${dateLabel.text}${dateLabel.note?' '+dateLabel.note:''} · ${titleFor(node.record)}`,node.record.id));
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
      const dateLabel=eventDateLabel(node.record);
      button.innerHTML=`<time datetime="${node.record.date}">${safeText(dateLabel.text)}${dateLabel.note?' '+dateLabel.note:''}</time><b>${safeText(titleFor(node.record))}</b>`;
      button.addEventListener('click',()=>selectNode(node,true));
      item.append(button);
      return item;
    }));
    active=undefined;
    route.setScope(scope);
    const startingRecord=scope.nodes.find(node=>node.record.id===(selected?.id||timeline.initialRecordId))||
      riverPersonalOpeningNode(scope,meta,timeline.time);
    timeline.initialRecordId=null;
    status.textContent=`${new Date(scope.start).getUTCFullYear()}—${new Date(scope.end).getUTCFullYear()} · ${scope.nodes.length} 个节点`;
    if(startingRecord) seek(startingRecord.time,true,startingRecord);
    else if(timeline.time===null) seek(scope.start);
    else updateTime(timeline.time);
  }

  function updateCard(node) {
    if(node===active) return;
    active=node;
    card.hidden=!node;
    find('.rv-current-empty').hidden=!!node;
    if(node){
      const {record,persons,change}=node;
      card.dataset.event=record.id;
      card.querySelector('img').src=assets[artworkFor(record)];
      const when=card.querySelector('time');
      when.dateTime=record.date;
      when.textContent=eventDateLabel(record).text+(record.precision==='day'?'':' · '+eventDatePrecisionLabel(record));
      when.title=eventDateEvidenceText(record);
      const age=eventAgeLabel(record,lives,peopleById),ageLabel=card.querySelector('.rv-current-age');
      ageLabel.hidden=!age;ageLabel.textContent=age?.text||'';ageLabel.title=age?.title||'';
      card.querySelector('.rv-current-title').textContent=titleFor(record);
      card.querySelector('.rv-current-summary').textContent=record.summary;
      card.querySelector('.rv-current-people').innerHTML=eventParticipantsHTML(record,peopleById);
      const separator=change?.kind==='parallel'?' + ':' → ';
      const parallelNote=change?.kind==='parallel'?' · 并行任职':'';
      card.querySelector('.rv-current-context').textContent=change?
        `${orgs.get(change.from).label}${separator}${orgs.get(change.to).label}${parallelNote}`:
        persons.length>1?`${persons.length} 条人物轨迹交汇`:ownerName(owners.get(record.lane));
    }else delete card.dataset.event;
    period.value=node?.record.id||'start';
    periodPicker.update();
    previous.disabled=!adjacent(-1);
    next.disabled=!adjacent(1);
  }
  function updateTime(time,follow=true,preferred=null) {
    position=time;
    const current=preferred||scope.nodes.findLast(node=>node.time<=position)||null;
    if(presentation==='scene'){
      const projection=beatProjection??flowProjection;
      const origin=timeline.flowOffset??projection?.startAt(position,timeline.recordIsManual?preferred?.record.id:null);
      scene.sync(scope,position,current,zoom,projection,origin);
    }
    else {updateCard(current);route.sync(position,current?.record.id,follow);}
    const day=String(Math.max(0,Math.min(Number(scrub.max),Math.round((position-scope.start)/riverDay))));
    if(scrub.value!==day) scrub.value=day;
    scrub.style.setProperty('--rv-progress',`${Number(scrub.max)?Number(day)/Number(scrub.max)*100:0}%`);
    const iso=new Date(position).toISOString().slice(0,10);
    if(riverTitle.dataset.month!==iso.slice(0,7)){
      riverTitle.dataset.month=iso.slice(0,7);
      riverTitle.innerHTML=`${iso.slice(0,4)}<small>年</small>${iso.slice(5,7)}<small>月</small>`;
    }
    const label=current?.time===position?eventDateLabel(current.record).text:iso;
    if(date.value!==label) date.value=label;
    if(scrub.getAttribute('aria-valuetext')!==label) scrub.setAttribute('aria-valuetext',label);
    previous.disabled=!adjacent(-1);
    next.disabled=!adjacent(1);
  }
  function seek(time,follow=true,preferred=null) {
    timeline.emit('seek',{time:riverClamp(time,scope.start,scope.end),recordId:preferred?.record.id,follow});
  }
  function selectNode(node,details=false) {
    seek(node.time,true,node);
    if(details) showDetail(node.record);
  }
  function adjacent(direction){
    if(active&&(presentation==='scene'||active.time===position)) return scope.nodes[scope.nodes.indexOf(active)+direction];
    return direction===1?scope.nodes.find(node=>node.time>position):scope.nodes.findLast(node=>node.time<position);
  }
  function linkTo(text,url) {
    const a=document.createElement('a');a.textContent=text;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function setDetailExpanded(expanded) {
    dialog.toggleAttribute('data-expanded',expanded);
    detailGrip.setAttribute('aria-expanded',String(expanded));
    detailGrip.setAttribute('aria-label',expanded?'收起事件详情':'展开事件详情');
    if(!expanded) detailScroll.scrollTop=0;
  }
  function showDrawer() {
    dialog.setAttribute('aria-modal',String(narrowDetail.matches));
    if(narrowDetail.matches) dialog.showModal();
    else dialog.show();
  }
  function closeDetail(restoreFocus=true) {
    if(!dialog.open) return;
    const focused=dialog.contains(document.activeElement);
    dialog.close();
    if(restoreFocus&&focused&&detailOpener?.getClientRects().length)
      detailOpener.focus({preventScroll:true});
  }
  function showDetail(record) {
    pause();
    const focus=document.activeElement;
    if(!dialog.contains(focus)&&focus!==document.body) detailOpener=focus;
    const artwork=artworkFor(record);
    find('.rv-detail-image').src=assets[artwork];
    find('.rv-detail-image').dataset.artwork=artwork;
    find('.rv-detail-meta').textContent=eventDateLabel(record).text+'　/　'+ownerName(owners.get(record.lane))+' · '+eventDatePrecisionLabel(record);
    const age=eventAgeLabel(record,lives,peopleById);
    if(age){
      const ageLabel=document.createElement('div');
      ageLabel.className='rv-detail-age';ageLabel.textContent=age.text;ageLabel.title=age.title;
      find('.rv-detail-meta').append(ageLabel);
    }
    find('#river-detail-title').textContent=eventDisplayTitle(record,peopleById);
    find('.rv-detail-branch').innerHTML=eventCareerChanges(record,branches).map(branch=>branchDiagram(branch,orgs)).join('');
    find('.rv-detail-body p').textContent=record.summary+(record.place?'　地点：'+record.place:'')+
      (record.dateEvidence?'　'+eventDateEvidenceText(record):'')+(age?.note?'　'+age.note:'');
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
        const tag=document.createElement(author.person?'a':'span');
        tag.textContent=author.name;
        if(author.person){
          tag.href='#directory/'+author.person;
          tag.dataset.almanacLink='';
          tag.title=owners.get(author.person).name;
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
    for(const id of new Set([...record.sourceIds,...age?.sourceIds||[]])){
      const s=sources[id];
      if(!s)continue;
      if(['user_document','user_input'].includes(s.access)){
        const label=document.createElement('span');
        label.textContent=s.publisher+(s.access==='user_document'?' · 第 '+s.page+' 页':'')+'（私人资料）';label.title=s.title+'：'+s.quote;
        links.append(label);continue;
      }
      const prefix=age?.sourceIds?.includes(id)?'年龄估算依据 · ':'';
      links.append(linkTo(prefix+s.publisher+' · '+s.title+(s.access==='index'?'（索引核对）':'')+' ↗',s.url));
    }
    const credit=find('.rv-image-credit'),c=credits[record.lane];
    credit.textContent='配图为按行为绘制的示意图。';
    if(c){
      credit.append(peopleById.has(record.lane)?' 人物头像来源：':' 机构标志来源：',linkTo(c.author,c.url));
      if(c.license)credit.append(' · ',c.licenseUrl?linkTo(c.license,c.licenseUrl):c.license);
    }
    setDetailExpanded(false);
    detailScroll.scrollTop=0;
    if(!dialog.open) showDrawer();
    else find('.rv-close').focus({preventScroll:true});
  }
  find('.rv-close').addEventListener('click',()=>closeDetail());
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeDetail();});
  dialog.addEventListener('click',event=>{
    if(event.target===dialog) closeDetail();
    else if(event.target.closest('[data-almanac-link]')&&!(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey))
      closeDetail(false);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!event.defaultPrevented&&dialog.open&&!narrowDetail.matches) {
      event.preventDefault();
      closeDetail();
    }
  });
  narrowDetail.addEventListener('change',()=>{
    if(!dialog.open) return;
    const scroll=detailScroll.scrollTop;
    dialog.close();
    showDrawer();
    detailScroll.scrollTop=scroll;
  });
  detailGrip.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0) return;
    gripStart=event.clientY;
    gripSwiped=false;
    detailGrip.setPointerCapture(event.pointerId);
  });
  detailGrip.addEventListener('pointerup',event=>{
    if(gripStart===null) return;
    const distance=event.clientY-gripStart;
    gripStart=null;
    if(Math.abs(distance)<28) return;
    gripSwiped=true;
    if(distance<0) setDetailExpanded(true);
    else if(dialog.hasAttribute('data-expanded')) setDetailExpanded(false);
    else closeDetail();
  });
  detailGrip.addEventListener('pointercancel',()=>{gripStart=null;gripSwiped=false;});
  detailGrip.addEventListener('click',event=>{
    if(gripSwiped&&event.detail) {gripSwiped=false;return;}
    setDetailExpanded(!dialog.hasAttribute('data-expanded'));
  });
  timeline.on('open-search',()=>closeDetail());
  function followRecord(record){
    const ids=displayParticipants(record,peopleById).map(member=>member.person).filter(id=>selectable.has(id));
    if(!ids.length&&selectable.has(record.lane)) ids.push(record.lane);
    timeline.emit('set-subjects',[...new Set(ids)]);
    setScope(timeline.subjects,record);
  }
  function openRecord(record) {
    const existing=scope.nodes.find(node=>node.record.id===record.id);
    if(existing){selectNode(existing,true);return;}
    if(timeline.includeAllPapers||milestonesFor(timeline.subjects)(record))followRecord(record);
    showDetail(record);
  }

  period.addEventListener('change',()=>{
    const node=scope.nodes.find(node=>node.record.id===period.value);
    if(node) selectNode(node);
    else seek(scope.start);
  });
  previous.addEventListener('click',()=>{
    const node=adjacent(-1);
    if(node) selectNode(node);
  });
  next.addEventListener('click',()=>{
    const node=adjacent(1);
    if(node) selectNode(node);
  });
  scrub.addEventListener('pointerdown',pause);
  scrub.addEventListener('input',()=>seek(scope.start+Number(scrub.value)*riverDay));
  find('.rv-current-open').addEventListener('click',()=>{if(active)showDetail(active.record);});

  let appliedRoute;
  function applyRoute({id,recordId,detailId,year,focus}) {
    const key=detailId?'detail/'+detailId:year?'year/'+year:recordId?'event/'+recordId:id?'subject/'+id:null;
    if(!detailId) closeDetail(false);
    if(detailId&&(key!==appliedRoute||!dialog.open)) {
      const record=recordsById.get(detailId);
      if(record) {
        if(!scope.nodes.some(node=>node.record.id===record.id)) followRecord(record);
        const node=scope.nodes.find(item=>item.record.id===record.id);
        if(node) seek(node.time,true,node);
        else seek(careerDate(record.date));
        showDetail(record);
      }
    }else if(year>=meta.coverageStart&&year<=meta.coverageEnd) {
      if(key!==appliedRoute||focus) {
        const time=Date.UTC(year,0,1);
        if(time<scope.start||time>scope.end) timeline.emit('set-subjects',[]);
        seek(time);
      }
      if(focus) riverTitle.focus({preventScroll:true});
    }else if(key&&key!==appliedRoute){
      const record=id==='alexnet-team'?alexnet:recordsById.get(recordId);
      if(record) followRecord(record);
      else if(selectable.has(id)) timeline.emit('set-subjects',[id]);
      else if(id==='all') timeline.emit('set-subjects',[]);
    }
    appliedRoute=key;
    route.render();
  }
  timeline.on('river-projection',projection=>{flowProjection=projection;});
  timeline.on('subjects',ids=>setScope(ids));
  timeline.on('paper-visibility',()=>setScope(timeline.subjects));
  timeline.on('playback',playing=>root.classList.toggle('rv-playing',playing));
  timeline.on('position',({time,recordId,follow=true})=>{
    if(!scope) return;
    const preferred=recordId?scope.nodes.find(node=>node.record.id===recordId):null;
    updateTime(time,follow,preferred);
  });
  const firstPage=almanacRoute();
  if(!scope&&(firstPage.detailId||firstPage.year)) setScope(timeline.subjects);
  if(firstPage.page==='timeline') applyRoute(firstPage);
  if(!scope) setScope(timeline.subjects);
  root.closest('.rv-app').addEventListener('almanac:view',event=>{
    if(root.hidden){
      closeDetail(false);
      stopBeat();
      periodPicker.close();
    }else applyRoute(event.detail);
  });
  for(const button of presentations)button.addEventListener('click',()=>{if(button.dataset.presentation!=='scene')stopBeat();});
  createRecordLibrary(root,events,owners,openRecord);
})();
