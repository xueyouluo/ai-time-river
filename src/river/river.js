(() => {
  const root=document.getElementById('time-river');
  const find=selector=>root.querySelector(selector);
  const data=JSON.parse(document.getElementById('aa-data').textContent);
  const {people,groups,sources,meta}=data;
  const events=data.events;
  const recordsById=new Map(events.map(record=>[record.id,record]));
  const alexnet=recordsById.get('alexnet-ilsvrc-win');
  const peopleById=new Map(people.map(person=>[person.id,person]));
  const history=JSON.parse(document.getElementById('ad-history').textContent);
  const lives=buildPersonLifeIndex([...events,...history.events],peopleById);
  const owners=new Map([...people,...groups].map(owner=>[owner.id,owner]));
  const {orgs,branches,rolesFor,spansFor}=careerIndex(data);
  const institutions=directoryInstitutions(data);
  const selectable=new Set([...people.map(person=>person.id),...institutions.map(owner=>owner.id)]);
  const scrub=find('#river-scrub'), date=find('#river-date'), status=find('#river-status');
  const period=find('#river-period'), speedSelect=document.getElementById('river-speed'), dialog=find('dialog');
  const card=find('.rv-route-card'), eventList=find('#river-event-list');
  const ownerName=owner=>owner.name.split(' · ')[0];
  const titleFor=record=>eventDisplayTitle(record,peopleById);
  const artworkFor=record=>{
    const change=branches.get(record.branch);
    return eventArtwork(record,change,change?rolesFor(change.person):[]);
  };
  let scope,position,active=null,flowProjection=null;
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
  const speedPicker=createRiverPicker(speedSelect);
  const previous=find('#river-prev'), next=find('#river-next');

  function setScope(ids,selected=null){
    scope=buildRiverScope({subjectIds:ids,anchor:selected,events,people:peopleById,orgs,branches,spansFor,meta});
    const legend=find('.rv-route-key');
    legend.hidden=!scope.tracks.length&&!scope.organizations.length;
    legend.querySelector('[data-focus]').hidden=!scope.focus;
    legend.querySelector('[data-key=person]').hidden=!scope.tracks.length;
    const profile=find('#river-subject-profile');
    profile.hidden=!scope.focus;
    if(scope.focus) profile.href='#directory/'+scope.focus;
    const label=scope.focus?ownerName(owners.get(scope.focus)):ids.length?`已选 ${ids.length} 个主体`:'全部事件';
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
    const startingRecord=selected?scope.nodes.find(node=>node.record.id===selected.id):null;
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
      card.querySelector('.rv-current-emotion').innerHTML=eventEmotionHTML(record);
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
      const origin=timeline.flowOffset??flowProjection?.startAt(position,timeline.recordIsManual?preferred?.record.id:null);
      scene.sync(scope,position,current,zoom,flowProjection,origin);
    }
    else {updateCard(current);route.sync(position,current?.record.id,follow);}
    const day=String(Math.max(0,Math.min(Number(scrub.max),Math.round((position-scope.start)/riverDay))));
    if(scrub.value!==day) scrub.value=day;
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
  function showDetail(record) {
    pause();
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
    find('.rv-detail-emotion').innerHTML=eventEmotionHTML(record);
    const branch=branches.get(record.branch);
    find('.rv-detail-branch').innerHTML=branch?branchDiagram(branch,orgs):'';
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
  function followRecord(record){
    const ids=displayParticipants(record,peopleById).map(member=>member.person).filter(id=>selectable.has(id));
    if(!ids.length&&selectable.has(record.lane)) ids.push(record.lane);
    timeline.emit('set-subjects',[...new Set(ids)]);
    setScope(timeline.subjects,record);
  }
  function openRecord(record) {
    const existing=scope.nodes.find(node=>node.record.id===record.id);
    if(existing){selectNode(existing,true);return;}
    followRecord(record);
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
  function applyRoute({id,recordId}) {
    const key=recordId?'event/'+recordId:id?'subject/'+id:null;
    if(key&&key!==appliedRoute){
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
  timeline.on('playback',playing=>root.classList.toggle('rv-playing',playing));
  timeline.on('position',({time,recordId,follow=true})=>{
    if(!scope) return;
    const preferred=recordId?scope.nodes.find(node=>node.record.id===recordId):null;
    updateTime(time,follow,preferred);
  });
  const firstPage=almanacRoute();
  if(firstPage.page==='timeline') applyRoute(firstPage);
  if(!scope) setScope(timeline.subjects);
  root.closest('.rv-app').addEventListener('almanac:view',event=>{
    if(root.hidden){
      for(const picker of [periodPicker,speedPicker]) picker.close();
    }else applyRoute(event.detail);
  });
  createRecordLibrary(root,events,owners,openRecord);
})();
