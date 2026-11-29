function buildRiverActorHistory(nodes,pinnedActors,actorsForNode,capacity=5) {
  const pinned=new Set(pinnedActors.slice(0,capacity));
  const roster=new Map([...pinned].map(id=>[id,null]));
  const lastSeen=new Map([...pinned].map(id=>[id,-1]));
  const initial=new Map(roster), frames=[], indexByNode=new Map();
  nodes.forEach((node,index)=>{
    const ids=[...new Set(actorsForNode(node))].slice(0,capacity);
    const protectedIds=new Set([...pinned,...ids]);
    for(const id of ids) {
      if(roster.has(id)) roster.set(id,node);
      lastSeen.set(id,index);
    }
    for(const id of ids) {
      if(roster.has(id)) continue;
      if(roster.size===capacity) {
        const oldest=[...roster.keys()].filter(key=>!protectedIds.has(key))
          .sort((a,b)=>lastSeen.get(a)-lastSeen.get(b))[0];
        if(oldest===undefined) continue;
        roster.delete(oldest);
      }
      roster.set(id,node);
    }
    const ordered=[...ids.filter(id=>roster.has(id)),...[...roster.keys()].filter(id=>!ids.includes(id))]
      .map(id=>[id,roster.get(id)]);
    roster.clear();
    for(const [id,record] of ordered) roster.set(id,record);
    indexByNode.set(node,index);
    frames.push(new Map(roster));
  });
  return {initial,frames,indexByNode};
}

function layoutRiverEventCaptions(points,left,right,{preferredWidth=240,gap=8}={}) {
  const width=Math.min(preferredWidth,right-left);
  return points.map(point=>{
    const columns=point.columns||1,total=columns*width+(columns-1)*gap;
    const start=Math.max(left,Math.min(right-total,(point.groupX??point.x)-width/2));
    return {id:point.id,width,row:point.row||0,left:start+(point.column||0)*(width+gap)};
  });
}

function stackRiverEventCaptions(entries,density,width=240,available=width) {
  const lastByActor=new Map(),groups=[],assignment=new Map();
  const sequence=new Map(entries.map((entry,index)=>[entry,index]));
  for(const entry of entries){
    const actor=entry.ids[0],previous=lastByActor.get(actor);
    let group=previous?.group;
    if(!previous||(entry.position-previous.position)*density>=width+12){
      group={anchor:entry.position,entries:[]};groups.push(group);
    }
    group.entries.push(entry);lastByActor.set(actor,{position:entry.position,group});
  }
  const maxColumns=Math.max(1,Math.floor((available+8)/(width+8)));
  for(const group of groups){
    const columns=Math.min(maxColumns,group.entries.length);
    group.entries.forEach((entry,index)=>{
      const row=Math.floor(index/columns);
      assignment.set(entry,{...entry,captionDepth:index,captionColumn:index%columns,captionColumns:columns,
        captionRow:row,captionRows:Math.ceil(group.entries.length/columns),captionAnchor:group.anchor,
        captionOffsetY:-row*116,captionLayer:entries.length-sequence.get(entry)+4});
    });
  }
  return entries.map(entry=>assignment.get(entry));
}

function riverEventAtEdge(entries,rightPosition,readingPosition) {
  const countAt=position=>{
    let low=0,high=entries.length;
    while(low<high){
      const middle=(low+high)>>>1;
      if(entries[middle].position<=position) low=middle+1;
      else high=middle;
    }
    return low;
  };
  // Admit only the first unread event at the right edge. Its successor must wait
  // until this event's own marker crosses the reading position, even on wide screens.
  const arrived=Math.min(countAt(rightPosition),countAt(readingPosition)+1);
  return entries[arrived-1]?.node??null;
}

function riverSceneAnchor(left,right,beatMode) {
  return beatMode?Math.max(left,right-22):left+(right-left)*.42;
}

function riverActorFrameAtEdge(history,entries,rightPosition,readingPosition) {
  const node=riverEventAtEdge(entries,rightPosition,readingPosition);
  return node?history.frames[history.indexByNode.get(node)]:history.initial;
}

function riverActorMotionAt(transition,elapsed,reduced=false) {
  const progress=reduced?1:Math.max(0,Math.min(1,(elapsed-transition.delay)/transition.duration));
  const eased=progress*progress*(3-2*progress);
  return {y:transition.from+(transition.to-transition.from)*eased,
    alpha:transition.kind==='exit'?1-progress:1,done:progress===1};
}

function riverTopVisibleActor(actors,bottom=Infinity) {
  let top=null;
  for(const actor of actors){
    if(!actor.target||actor.alpha<.008||!Number.isFinite(actor.y)||actor.y>bottom) continue;
    if(!top||actor.y<top.y) top=actor;
  }
  return top;
}

function riverEventDateLabel(record) {
  return eventDateLabel(record);
}

const riverEventIcons = {
  publication:['📄','论文发表'],research:['🔬','科学研究'],
  study:['📚','求学与学习'],graduation:['🎓','毕业与学位'],
  joining:['💼','加入机构'],leaving:['🚪','离开机构'],appointment:['👔','任命与任职'],
  founding:['🚀','创办机构'],collaboration:['🤝','合作'],merger:['🧩','合并与收购'],
  finance:['💰','融资与上市'],award:['🏆','获奖'],
  release:['📦','产品发布'],preview:['👀','预览与测试'],'open-release':['🔓','开源发布'],
  birth:['👶','出生'],remembrance:['🕯️','纪念'],
};

function placeRiverCaptionsNearPoints(points,left,right,{pointGap=24,top=8}={}) {
  return points.map(point=>{
    const width=Math.min(point.width,right-left),height=point.height;
    return {id:point.id,width,height,
      left:Math.max(left,Math.min(right-width,point.preferredLeft??point.x-width/2)),
      top:Math.max(top,point.y-pointGap-height+(point.offsetY||0))};
  });
}

function riverEventArrow(caption,point) {
  if(caption.left>=point.x+12||caption.left+caption.width<=point.x-12){
    const onRight=caption.left>=point.x+12;
    const start={x:onRight?caption.left-2:caption.left+caption.width+2,
      y:Math.max(caption.top+12,Math.min(caption.top+caption.height-12,point.y))};
    const end={x:point.x+(onRight?10:-10),y:point.y};
    const bend=Math.max(10,Math.abs(end.x-start.x)*.42);
    return {start,end,c1:{x:start.x+(onRight?-bend:bend),y:start.y},c2:{x:end.x+(onRight?bend:-bend),y:end.y}};
  }
  const start={x:Math.max(caption.left+12,Math.min(caption.left+caption.width-12,point.x)),y:caption.top+caption.height+3};
  const end={x:point.x,y:point.y-10};
  const bend=Math.max(12,(end.y-start.y)*.42);
  return {start,end,c1:{x:start.x,y:start.y+bend},c2:{x:end.x,y:end.y-bend}};
}

function riverActorsForEvent(node,scope,people,owners,capacity=5) {
  const selected=new Set(scope.selectedActors||[]);
  const persistent=new Set(scope.persistentActors||[]);
  if(scope.actorCategory==='organizations') {
    const personal=displayParticipants(node.record,people).map(member=>member.person).filter(id=>persistent.has(id));
    const organizations=[...new Set([node.record.lane,...(node.record.relatedOrganizations||[]),node.change?.from,node.change?.to])]
      .filter(id=>selected.has(id));
    return [...new Set([...personal,...organizations])].slice(0,capacity);
  }
  let ids=node.change?.person?[node.change.person]:
    displayParticipants(node.record,people).map(member=>member.person).filter(id=>people.has(id));
  if(scope.actorCategory==='people') ids=ids.filter(id=>selected.has(id)||persistent.has(id));
  if(scope.focus&&ids.includes(scope.focus)) ids.unshift(...ids.splice(ids.indexOf(scope.focus),1));
  const lane=node.record.lane;
  if(!ids.length&&scope.actorCategory!=='people'&&owners.get(lane)?.kind!=='publication') ids.push(lane);
  return ids.slice(0,capacity);
}

function createRiverScene({root,people,owners,orgs,lives,artworkFor,onSelect,onSeek,onCadence,onCurrent}) {
  const stage=root.querySelector('.rv-scene');
  const canvas=stage.querySelector('canvas'), ctx=canvas.getContext('2d');
  const actorList=stage.querySelector('.rv-scene-actors'), cardList=stage.querySelector('.rv-scene-events');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=['#52caff','#a394ff','#73dcad','#ff8ab7','#ffc67b'];
  const actorColors=new Map(), actors=new Map(), cards=new Map();
  const captions=new Map(), captionHeights=new Map();
  const captionLefts=new Map();
  const captionRects=new Map();
  const capacity=5;
  let pendingScene=false, roster=[];
  let scope,time,current,zoom='month',layout,frame=0,visible=false,phase=0,lastFrame=0,drag;
  let projection=null,flowOffset=0,tickCache,eventLayout,lastCadence=0;
  let actorHistory=null,captionBand=112;
  let beatPulse=0,beatImpact=0,beatEvent=null;

  function schedule(){
    const live=visible&&!stage.hidden&&!root.hidden&&!document.hidden&&!motion.matches;
    if(live&&!frame) frame=requestAnimationFrame(animate);
    if(!live&&frame){cancelAnimationFrame(frame);frame=0;lastFrame=0;}
  }
  function animate(now){
    frame=0;
    const elapsed=lastFrame?Math.min(42,now-lastFrame):16;
    phase+=elapsed*.00072;
    lastFrame=now;
    if(pendingScene){
      pendingScene=false;
      update(false);
    }
    draw(elapsed);
    schedule();
  }
  function measure(){
    const width=stage.clientWidth,height=stage.clientHeight;
    if(!width||!height) return;
    const narrow=width<620;
    const left=narrow?126:154,right=width-20,axis=height-35;
    const actorTop=captionBand,rowGap=narrow?42:46;
    layout={width,height,left,right,axis,narrow,actorTop,rowGap,bend:rowGap*.32};
    for(const actor of actors.values()){
      if(actor.transition?.kind==='enter'&&actor.transition.elapsed===0){
        actor.transition.from=projection?.beatMode?actor.targetY+26:axis+48;actor.y=actor.transition.from;
      }
    }
    stage.toggleAttribute('data-narrow',narrow);
    cardList.style.clipPath=`inset(0 ${width-right}px 0 ${left}px)`;
    if(ctx){
      const scale=Math.min(2,devicePixelRatio||1);
      canvas.width=width*scale;canvas.height=height*scale;
      ctx.setTransform(scale,0,0,scale,0,0);
    }
    update();
  }
  function rate(){
    const {narrow}=layout;
    if(projection) return projection.densityFor?.(layout.width,zoom)??riverSceneDensity(layout.width,zoom);
    return zoom==='day'?(narrow?64:162)/riverDay:
      zoom==='month'?(narrow?64:154)/(riverYear/12):(narrow?60:148)/riverYear;
  }
  function positionX(value){
    return layout.anchor+(value-(projection?flowOffset:time))*layout.density;
  }
  function timeX(date){
    return positionX(projection?.offsetAtDate(date)??date);
  }
  function eventPosition(node){
    return projection?.eventOffset(node.record.id,node.time)??node.time;
  }
  function sceneActors(node){
    return riverActorsForEvent(node,scope,people,owners,capacity);
  }
  function actorFor(id){
    if(actors.has(id)) return actors.get(id);
    const owner=owners.get(id);
    if(!actorColors.has(id)) actorColors.set(id,colors[actorColors.size%colors.length]);
    const color=actorColors.get(id), link=document.createElement('a');
    link.href='#directory/'+id;link.dataset.almanacLink='';link.dataset.actor=id;
    link.style.setProperty('--actor',color);
    const profile=people.has(id)?portraitURL(owner):assets[id];
    const label=owner.name.split(' · ')[0];
    link.title=label;
    link.innerHTML=(profile?`<img alt="" src="${profile}">`:`<i aria-hidden="true">${safeText(label.slice(0,2))}</i>`)+
      `<span><b>${safeText(label)}</b><span class="rv-scene-age" hidden></span><small></small><em class="rv-parallel-label" hidden>并行任职</em></span>`;
    if(scope.persistentActors?.includes(id)){
      link.setAttribute('data-persistent','');link.title=label+' · 我的简历（常驻）';
      const badge=document.createElement('span');badge.className='rv-personal-label';badge.textContent='我的人生 · 常驻';
      link.querySelector('b').after(badge);
    }
    actorList.append(link);
    const actor={link,color,y:null,alpha:1,target:1,transition:null,seed:actorColors.size*.71,shapeBlend:1};
    actors.set(id,actor);
    return actor;
  }
  function refreshActorAges(){
    if(!Number.isFinite(time))return;
    const date=new Date(time).toISOString().slice(0,10);
    // Departing actors remain visible during their animation too. Keep every
    // visible label on the same date as the playhead, even before the next RAF.
    for(const [id,actor] of actors){
      const age=people.has(id)?personAgeLabel(lives.get(id),date):null;
      const label=actor.link.querySelector('.rv-scene-age');
      label.hidden=!age;
      if(label.textContent!==(age?.text||''))label.textContent=age?.text||'';
      if(label.title!==(age?.title||''))label.title=age?.title||'';
    }
  }
  function setActors(represented){
    const {actorTop,rowGap}=layout;
    const continuing=new Set(roster.filter(id=>represented.has(id)&&actors.has(id)));
    const hasDeparting=[...actors].some(([id,actor])=>actor.target&&!represented.has(id));
    roster=[...represented.keys()];
    const arrivals=roster.filter(id=>!continuing.has(id));
    const usedColors=new Set([...continuing].map(id=>actors.get(id).color));
    for(const [id,actor] of actors) actor.target=Number(represented.has(id));
    roster.forEach((id,index)=>{
      const actor=actorFor(id);
      const node=represented.get(id);
      if(!continuing.has(id)){
        if(usedColors.has(actor.color)){
          actor.color=colors.find(color=>!usedColors.has(color));
          actorColors.set(id,actor.color);
          actor.link.style.setProperty('--actor',actor.color);
        }
        usedColors.add(actor.color);
        actor.y=motion.matches?actorTop+index*rowGap:projection?.beatMode?actorTop+index*rowGap+26:layout.axis+48;
        actor.alpha=1;
        actor.entering=true;
        actor.entryDelay=projection?.beatMode?0:hasDeparting?260:arrivals.indexOf(id)*90;
        actor.transition=null;
        actor.link.dataset.motion='enter';
      }
      actor.target=1;
      actor.targetY=actorTop+index*rowGap;
      const change=node?.change?.person===id?node.change:null;
      actor.rowDelay=hasDeparting?260:0;
      const role=scope.tracks.find(track=>track.person===id)?.placement(time);
      const parallel=change?.kind==='parallel';
      const label=change?`${orgs.get(change.from).label}${parallel?' + ':' → '}${orgs.get(change.to).label}`:orgs.get(role)?.label||'';
      actor.link.querySelector('.rv-parallel-label').hidden=!parallel;
      if(actor.node&&actor.node!==node){
        actor.previousNode=actor.node;
        actor.shapeBlend=0;
      }
      actor.node=node;
      const caption=actor.link.querySelector('small');
      if(caption.textContent!==label){
        caption.textContent=label;
        caption.title=label;
      }
      actor.link.classList.add('rv-scene-active');
      actor.link.removeAttribute('inert');
    });
    refreshActorAges();
    for(const actor of actors.values()){
      if(actor.target) continue;
      if(actor.transition?.kind!=='exit') {
        actor.transition={kind:'exit',from:actor.y,to:layout.axis+48,delay:0,duration:260,elapsed:0};
        actor.link.dataset.motion='exit';
      }
      actor.highlight=false;
      actor.link.removeAttribute('data-current');
      actor.link.classList.remove('rv-scene-active');
      actor.link.setAttribute('inert','');
    }
  }
  function layoutEvents(){
    const {narrow,density}=layout;
    const width=44;
    const available=layout.right-layout.left,captionWidth=Math.min(240,available);
    if(eventLayout?.scope===scope&&eventLayout.projection===projection&&
      eventLayout.width===width&&eventLayout.available===available&&eventLayout.density===density&&eventLayout.narrow===narrow) return eventLayout;
    // Each visible marker receives a matching, independently clickable caption.
    const ordered=scope.nodes.map(node=>({
      node,ids:sceneActors(node),position:eventPosition(node)
    })).sort((a,b)=>a.position-b.position);
    // Stagger consecutive cards once in timeline space, independently of entry animation.
    const entries=stackRiverEventCaptions(ordered,density,captionWidth,available);
    eventLayout={scope,projection,width,captionWidth,available,density,narrow,entries};
    return eventLayout;
  }
  function positionCards(events){
    const {left,right}=layout;
    const half=events.width/2;
    const pins=[],visibleIds=new Set();
    for(const entry of events.entries){
      if(projection?.beatMode&&entry.position>flowOffset+.001)break;
      const x=positionX(entry.position);
      if(x-half<left) continue;
      if(x+half>right) break;
      const {node,ids}=entry;
      if(!ids.some(id=>actors.get(id)?.target)) continue;
      const id=node.record.id;
      const overlap=Math.min(right,x+half)-Math.max(left,x-half);
      const opacity=riverEase(riverClamp(overlap/32,0,1));
      let card=cards.get(id);
      if(!card){
        card=document.createElement('button');
        card.type='button';
        card.className='rv-scene-event';
        card.dataset.event=id;
        const label=riverEventDateLabel(node.record).text+' · '+eventDisplayTitle(node.record,people);
        card.setAttribute('aria-label',label);
        card.title=label;
        card.innerHTML='<i aria-hidden="true"></i>';
        card.addEventListener('click',()=>onSelect(node,true));
        cards.set(id,card);
        cardList.append(card);
        const caption=document.createElement('button');
        caption.type='button';caption.className='rv-scene-caption';caption.dataset.event=id;
        caption.innerHTML='<time></time><img class="rv-scene-artwork" alt="" aria-hidden="true"><b></b><span></span>';
        const {record,change}=node;
        const relation=eventRelations(record,{subjectId:scope.focus||record.lane,people,orgs,
          branches:new Map(change?[[record.branch,change]]:[])});
        caption.dataset.relation=relation.kind;card.dataset.relation=relation.kind;
        if(relation.kind)caption.dataset.relationColor=relation.color;
        const artwork=artworkFor(record),thumbnail=caption.querySelector('img');
        thumbnail.src=assets[artwork];thumbnail.dataset.artwork=artwork;
        thumbnail.width=44;thumbnail.height=44;thumbnail.decoding='async';
        thumbnail.title='事件示意图';
        const when=caption.querySelector('time');
        const dateLabel=riverEventDateLabel(record);
        when.dateTime=record.date;when.textContent=dateLabel.text;
        if(record.dateEvidence) when.title=eventDateEvidenceText(record);
        if(dateLabel.note){
          const note=document.createElement('small');
          note.className='rv-date-precision';note.textContent=dateLabel.note;when.append(note);
        }
        const age=eventAgeLabel(record,lives,people);
        if(age){
          const ageLabel=document.createElement('small');
          ageLabel.className='rv-event-age';ageLabel.textContent=age.text;ageLabel.title=age.title;
          when.append(ageLabel);
        }
        caption.querySelector('b').textContent=eventActionLabel(record,people);
        const [symbol,kind]=riverEventIcons[artwork]||riverEventIcons.research;
        const titleIcon=document.createElement('i');
        titleIcon.className='rv-scene-title-icon';titleIcon.textContent=symbol;
        titleIcon.title=kind;titleIcon.setAttribute('aria-hidden','true');
        caption.querySelector('b').prepend(titleIcon);
        const summary=change?orgs.get(change.from).label+(change.kind==='parallel'?' + ':' → ')+orgs.get(change.to).label:
          record.summary.split(/[。；]/)[0];
        caption.querySelector('span').textContent=(relation.kind?relation.label+' · ':'')+(summary.length>52?summary.slice(0,52)+'…':summary);
        if(relation.kind)caption.title=relation.label+'：'+relation.entities.map(entity=>entity.name).join('、');
        caption.setAttribute('aria-label',kind+'，'+label+(dateLabel.note?'，'+dateLabel.note:'')+(age?'，'+age.text:'')+'，查看详情');
        caption.addEventListener('click',()=>onSelect(node,true));
        captions.set(id,caption);cardList.append(caption);
        if(projection?.beatMode&&!motion.matches)caption.animate([{opacity:0,transform:'translateX(22px) scale(.97)'},{opacity:1,transform:'translateX(0) scale(1)'}],{duration:260,easing:'cubic-bezier(.16,1,.3,1)'});
      }
      const caption=captions.get(id), selected=node===current;
      caption.style.zIndex=entry.captionLayer;
      caption.dataset.stack=entry.captionDepth;
      card.toggleAttribute('data-current',selected);
      caption.toggleAttribute('data-current',selected);
      const color=caption.dataset.relationColor||actors.get(ids.find(id=>actors.get(id)?.target))?.color||'#8edcff';
      card.style.setProperty('--event-color',color);
      caption.style.setProperty('--event-color',color);
      card.style.translate=(x-half)+'px 0';
      card.style.opacity=opacity;
      card.inert=false;
      visibleIds.add(id);
      const actorId=ids.find(id=>actors.get(id)?.target&&actors.get(id).node===node)||ids.find(id=>actors.get(id)?.target);
      pins.push({node,ids,actorId,x,card,opacity,captionRow:entry.captionRow,captionRows:entry.captionRows,captionColumn:entry.captionColumn,
        captionColumns:entry.captionColumns,captionAnchor:entry.captionAnchor,captionOffsetY:entry.captionOffsetY});
    }
    for(const [id,card] of cards){
      if(visibleIds.has(id)) continue;
      card.remove();
      cards.delete(id);
      captions.get(id)?.remove();captions.delete(id);captionHeights.delete(id);captionRects.delete(id);captionLefts.delete(id);
    }
    return pins;
  }

  function currentActors(events){
    actorHistory??=buildRiverActorHistory(scope.nodes,scope.pinnedActors,sceneActors,capacity);
    const readingPosition=projection?flowOffset:time;
    const rightPosition=readingPosition+(layout.right-events.width/2-layout.anchor)/layout.density;
    current=projection?.beatMode?scope.nodes[projection.indexAt(flowOffset)]:riverEventAtEdge(events.entries,rightPosition,readingPosition);
    return current?actorHistory.frames[actorHistory.indexByNode.get(current)]:actorHistory.initial;
  }
  function updateCaptions(){
    const groups=new Map(roster.map(id=>[id,[]])), reserves=new Map(),requiredRows=new Map();
    for(const pin of layout.pins){
      groups.get(pin.actorId)?.push({id:pin.node.record.id,x:pin.x,
        groupX:positionX(pin.captionAnchor),row:pin.captionRow,column:pin.captionColumn,columns:pin.captionColumns});
      requiredRows.set(pin.actorId,Math.max(requiredRows.get(pin.actorId)||1,pin.captionRows));
    }
    for(const [id,points] of groups){
      const specs=layoutRiverEventCaptions(points,layout.left,layout.right), heights=[];
      for(const spec of specs){
        const caption=captions.get(spec.id),width=spec.width+'px';
        if(caption.style.width!==width){caption.style.width=width;captionHeights.delete(spec.id);}
        captionLefts.set(spec.id,spec.left);
      }
      for(const spec of specs){
        if(!captionHeights.has(spec.id)) captionHeights.set(spec.id,captions.get(spec.id).offsetHeight);
        heights[spec.row]=Math.max(heights[spec.row]||0,captionHeights.get(spec.id));
      }
      const rows=requiredRows.get(id)||1;
      const reserve=heights.length?Math.max(...Object.entries(heights).map(([row,height])=>Number(row)*116+height)):0;
      reserves.set(id,heights.length?Math.max(reserve,rows>1?(rows-1)*116+104:0)+24:0);
    }
    captionBand=Math.max(132,(reserves.get(roster[0])||0)+16);
    layout.actorTop=captionBand;
    let rowY=captionBand;
    roster.forEach((id,index)=>{
      if(index) rowY+=Math.max(layout.rowGap,(reserves.get(id)||0)+24);
      const actor=actors.get(id),target=rowY;
      actor.targetY=target;
      if(actor.entering){
        actor.transition={kind:'enter',from:actor.y,to:target,delay:actor.entryDelay,duration:projection?.beatMode?240:900,elapsed:0};
        actor.entering=false;
      }else if(actor.transition?.kind==='enter') actor.transition.to=target;
      else if(Math.abs((actor.transition?.to??actor.y)-target)>.1){
        actor.transition={kind:'shift',from:actor.y,to:target,delay:actor.rowDelay,duration:520,elapsed:0};
        actor.link.dataset.motion='shift';
      }
    });
    const minHeight=rowY+107+'px';
    if(stage.style.minHeight!==minHeight) stage.style.minHeight=minHeight;
  }
  function draw(elapsed=32){
    if(!ctx||!layout?.pins) return;
    const {width,height,left,right,axis,pins}=layout;
    animateActors(elapsed);
    ctx.clearRect(0,0,width,height);
    axisTicks();
    const groups=new Map();
    function getGroup(node){
      if(!groups.has(node)){
        const ids=sceneActors(node).filter(id=>actors.has(id));
        const participants=ids.map(id=>actors.get(id));
        const shared=!node.change&&ids.filter(id=>people.has(id)).length>1;
        const center=participants.length?participants.reduce((sum,actor)=>sum+actor.y,0)/participants.length:axis*.62;
        groups.set(node,{node,ids,shared,center,marker:positionX(eventPosition(node))});
      }
      return groups.get(node);
    }
    function bendAt(actor,id,group,x){
      const y=actor.y;
      if(group.shared&&group.ids.includes(id)){
        return (group.center-y)*riverEase(riverClamp(1-Math.abs(x-group.marker)/132,0,1));
      }
      const change=group?.node.change;
      if(change?.person===id&&(change.kind==='move'||change.kind==='resume')){
        const departure=change.left?timeX(careerDate(change.left)):group.marker-88;
        return layout.bend*riverEase(riverClamp((x-departure)/Math.max(1,group.marker-departure),0,1));
      }
      return 0;
    }
    const splits=node=>node.change?.kind==='parallel'||node.change?.kind==='join';
    function drawFork(actor,id,group,opacity){
      const {marker,node}=group;
      if(opacity<.012||node.change?.person!==id||!splits(node)||marker>=right) return;
      const from=Math.max(left,marker-64);
      const y=actor.y;
      const center=x=>y+layout.bend*riverEase(riverClamp((x-from)/Math.max(1,marker-from),0,1));
      const amplitude=x=>riverClamp(Math.min((x-from)/24,Math.abs(x-marker)/32),0,1)*.4;
      paintRibbon({from,to:right,center,amplitude,color:actor.color,alpha:opacity*.88,seed:actor.seed+.92,strands:9});
    }

    const quiet=1-Math.max(0,...[...actors.values()].map(actor=>actor.alpha));
    if(quiet>.012) paintRibbon({from:left,to:right,center:()=>axis*.65,amplitude:()=>.65,color:'#5d9adb',alpha:.22*quiet,seed:0,strands:6});
    const ribbons=new Map();
    for(const [id,actor] of actors){
      const group=actor.node?getGroup(actor.node):null;
      const previous=actor.previousNode?getGroup(actor.previousNode):null;
      const mix=actor.shapeBlend??1;
      const y=actor.y;
      const center=x=>y+(group?bendAt(actor,id,group,x)*mix:0)+(previous?bendAt(actor,id,previous,x)*(1-mix):0);
      ribbons.set(id,{center,node:actor.node,mix,color:actor.color});
      if(actor.alpha<.008) continue;
      const amplitude=x=>riverClamp(Math.min((x-left)/30,group?Math.abs(x-group.marker)/42+.54*(1-mix):1),0,1)*(layout.narrow ? .33 : .45)*(1+beatPulse*.3);
      const nearAxis=y>axis-65;
      if(nearAxis){
        ctx.save();
        ctx.beginPath();
        ctx.rect(0,0,width,axis-2);
        ctx.clip();
      }
      const emphasis=actor.alpha*(actor.highlight?1:.35);
      paintRibbon({from:left,to:right,center,amplitude,color:actor.color,alpha:emphasis,seed:actor.seed});
      if(previous) drawFork(actor,id,previous,emphasis*(1-mix));
      if(group) drawFork(actor,id,group,emphasis*mix);
      if(nearAxis) ctx.restore();

    }

    const pointViews=pins.map(pin=>{
      const ribbon=ribbons.get(pin.actorId)||pin.ids.map(id=>ribbons.get(id)).find(Boolean);
      const y=ribbon?ribbon.center(pin.x)+(ribbon.node===pin.node&&splits(pin.node)?layout.bend*ribbon.mix:0):axis-13;
      pin.card.style.top=(y-22)+'px';
      pin.card.style.visibility=y>axis-16?'hidden':'visible';
      return {...pin,y,ribbon};
    });
    const placements=placeRiverCaptionsNearPoints(pointViews.map(pin=>({
      id:pin.node.record.id,x:pin.x,y:pin.y,offsetY:pin.captionOffsetY,
      width:parseFloat(captions.get(pin.node.record.id).style.width),height:captionHeights.get(pin.node.record.id),
      preferredLeft:captionLefts.get(pin.node.record.id),
    })),left,right);
    captionRects.clear();
    for(const rect of placements){
      captionRects.set(rect.id,rect);
      const caption=captions.get(rect.id);
      caption.style.left=rect.left+'px';caption.style.top=rect.top+'px';
      caption.style.visibility=rect.top>axis-8?'hidden':'visible';
    }

    ctx.globalCompositeOperation='source-over';
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.max(0,left-12),0,right-left+12,axis-2);
    ctx.clip();
    for(const {node,x,y,ribbon,opacity} of pointViews){
      if(x<left-4||x>right+4) continue;
      if(y>axis-16) continue;
      const caption=captionRects.get(node.record.id);
      if(caption&&y>=captionBand-2){
        const arrow=riverEventArrow(caption,{x,y});
        ctx.strokeStyle=ribbon?.color||'#a9c7e5';
        ctx.lineWidth=1.3;
        ctx.globalAlpha=.65;
        ctx.setLineDash([3,4]);
        ctx.beginPath();ctx.moveTo(arrow.start.x,arrow.start.y);
        ctx.bezierCurveTo(arrow.c1.x,arrow.c1.y,arrow.c2.x,arrow.c2.y,arrow.end.x,arrow.end.y);
        ctx.stroke();ctx.setLineDash([]);
        ctx.globalAlpha=.95;
        const length=Math.hypot(x-arrow.end.x,y-arrow.end.y)||1;
        const ux=(x-arrow.end.x)/length,uy=(y-arrow.end.y)/length;
        ctx.beginPath();ctx.moveTo(arrow.end.x-ux*6-uy*4,arrow.end.y-uy*6+ux*4);
        ctx.lineTo(arrow.end.x,arrow.end.y);ctx.lineTo(arrow.end.x-ux*6+uy*4,arrow.end.y-uy*6-ux*4);ctx.stroke();
      }
      ctx.globalAlpha=opacity;
      ctx.fillStyle='#ffdfab';
      ctx.beginPath();
      ctx.arc(x,y,4,0,Math.PI*2);
      ctx.fill();
      if(node.record.id===beatEvent&&beatPulse>0&&!motion.matches){
        ctx.globalAlpha=beatPulse*.65;ctx.strokeStyle='#ffe9ae';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,8+(1-beatPulse)*14,0,Math.PI*2);ctx.stroke();
      }
      if(node.record.id===beatEvent&&beatImpact>0&&!motion.matches){
        const spread=1-beatImpact,radius=15+spread*55;
        const relationColor=captions.get(node.record.id)?.dataset.relationColor||'#ffe1a0';
        ctx.globalAlpha=beatImpact;
        const light=ctx.createRadialGradient(x,y,0,x,y,60);
        light.addColorStop(0,relationColor+'88');light.addColorStop(.3,relationColor+'33');light.addColorStop(1,relationColor+'00');
        ctx.fillStyle=light;ctx.fillRect(x-60,y-60,120,120);
        ctx.strokeStyle=relationColor;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke();
        ctx.globalAlpha=beatImpact*.4;ctx.beginPath();ctx.arc(x,y,radius*.65,0,Math.PI*2);ctx.stroke();
        ctx.globalAlpha=beatImpact*.8;ctx.lineWidth=2;
        for(let i=0;i<8;i++){const a=i*Math.PI/4,r=14+spread*55;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.lineTo(x+Math.cos(a)*(r+12*beatImpact),y+Math.sin(a)*(r+12*beatImpact));ctx.stroke();}
        ctx.globalAlpha=beatImpact*.24;ctx.fillStyle='#ffe1a0';ctx.fillRect(x-2,5,4,axis-12);
      }
    }
    ctx.restore();
    ctx.globalAlpha=1;
  }

  function update(drawNow=true){
    if(!layout||!scope||time===undefined||stage.hidden||root.hidden) return;
    const {left,right}=layout;
    layout.anchor=riverSceneAnchor(left,right,projection?.beatMode);
    layout.density=rate();
    if(projection&&!projection.beatMode){
      const cadence=riverEntrySpacing(left,right,layout.density);
      if(cadence!==lastCadence){lastCadence=cadence;onCadence?.(cadence);}
    }
    const events=layoutEvents();
    setActors(currentActors(events));
    layout.pins=positionCards(events);
    updateCaptions();
    onCurrent?.(current);
    if(stage.clientHeight!==layout.height){measure();return;}
    if(drawNow&&!frame) draw();
  }
  function calendarTicks(start,end){
    const first=new Date(start);
    const ticks=[];
    const startYear=first.getUTCFullYear(),startMonth=first.getUTCMonth();
    if(zoom==='day'){
      for(let date=Math.ceil(start/riverDay)*riverDay;date<=end;date+=riverDay){
        ticks.push({date,label:new Date(date).toISOString().slice(5,10),primary:true});
      }
    }else{
      const days=zoom==='month'&&projection?[1,8,15,22]:[1];
      const step=zoom==='year'&&!projection?12:1;
      const firstMonth=zoom==='year'&&!projection?0:startMonth;
      for(let month=firstMonth;Date.UTC(startYear,month,1)<=end;month+=step){
        for(const day of days){
          const date=Date.UTC(startYear,month,day);
          if(date<start||date>end) continue;
          const iso=new Date(date).toISOString();
          const primary=zoom==='year'?month%12===0:day===1;
          const label=zoom==='year'&&primary?iso.slice(0,4):day===1?iso.slice(0,7):iso.slice(5,10);
          ticks.push({date,label,primary});
        }
      }
    }
    return ticks;
  }
  function projectedTicks(density){
    if(tickCache?.projection===projection&&tickCache.zoom===zoom&&tickCache.density===density) return tickCache.ticks;
    const candidates=calendarTicks(projection.start,projection.end);
    const primary=[],ticks=[];
    const gap=zoom==='day'?56:76;
    let last=-Infinity;
    for(const tick of candidates){
      tick.offset=projection.offsetAtDate(tick.date);
      if(tick.primary&&(tick.offset-last)*density>=gap){
        primary.push(tick);
        last=tick.offset;
      }
    }
    let nextPrimary=0;
    last=-Infinity;
    for(const tick of candidates){
      if(tick===primary[nextPrimary]){
        nextPrimary++;
      }else if(tick.primary||(tick.offset-last)*density<gap||
        ((primary[nextPrimary]?.offset??Infinity)-tick.offset)*density<gap){
        continue;
      }
      ticks.push(tick);
      last=tick.offset;
    }
    tickCache={projection,zoom,density,ticks};
    return ticks;
  }
  function axisTicks(){
    const {left,right,axis,anchor,density}=layout;
    ctx.textAlign='center';
    ctx.font='11px Menlo, monospace';
    ctx.strokeStyle='#829ec155';ctx.fillStyle='#a3bad6';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(left,axis);ctx.lineTo(right,axis);ctx.stroke();
    const start=(left-anchor)/density,end=(right-anchor)/density;
    const ticks=projection?projectedTicks(density):calendarTicks(time+start,time+end);
    for(const tick of ticks){
      const x=projection?anchor+(tick.offset-flowOffset)*density:timeX(tick.date);
      if(x<left+22) continue;
      if(x>right-22) break;
      ctx.globalAlpha=riverClamp((Math.min(x-left,right-x)-22)/28,0,1);
      ctx.beginPath();ctx.moveTo(x,axis-3);ctx.lineTo(x,axis+4);ctx.stroke();
      ctx.fillText(tick.label,x,axis+20);
    }
    ctx.globalAlpha=1;
  }
  function paintRibbon({from,to,center,amplitude,color,alpha,seed,strands=12}){
    const waveAt=x=>{
      const angle=x*.024+phase*2.4+seed;
      return {angle,swell:Math.sin(angle*.56)*12,spread:amplitude(x)};
    };
    const samples=[];
    for(let x=from;x<to+4;x+=4){
      const at=Math.min(x,to);
      samples.push({x:at,y:center(at),...waveAt(at)});
    }
    ctx.globalCompositeOperation='lighter';
    for(let strand=0;strand<strands;strand++){
      ctx.beginPath();
      for(const {x,y,angle,swell,spread} of samples){
        ctx.lineTo(x,y+spread*(swell+Math.sin(angle+strand*.47)*8));
      }
      ctx.globalAlpha=alpha*(strand%4===0?.74:.34);
      ctx.strokeStyle=color;
      ctx.lineWidth=strand%4===0?1.55:.85;
      ctx.stroke();
    }
    const spacing=142, offset=(spacing-(from+phase*45)%spacing)%spacing;
    for(let x=from+offset;x<to;x+=spacing){
      const {swell,spread}=waveAt(x);
      const y=center(x)+swell*spread;
      const glow=ctx.createRadialGradient(x,y,0,x,y,9);
      glow.addColorStop(0,'#fff');glow.addColorStop(.25,color);glow.addColorStop(1,'transparent');
      const envelope=riverEase(riverClamp(Math.min(x-from,to-x)/32,0,1));
      ctx.globalAlpha=alpha*envelope;ctx.fillStyle=glow;ctx.fillRect(x-9,y-9,18,18);
    }
  }
  function animateActors(elapsed){
    const easing=motion.matches?1:1-Math.exp(-elapsed/248);
    for(const [id,actor] of actors){
      actor.shapeBlend+=(1-actor.shapeBlend)*easing;
      if(actor.shapeBlend>.989) actor.previousNode=null;
      if(actor.transition){
        actor.transition.elapsed+=elapsed;
        const pose=riverActorMotionAt(actor.transition,actor.transition.elapsed,motion.matches);
        actor.y=pose.y;actor.alpha=pose.alpha;
        if(pose.done){
          if(!actor.target){actor.link.remove();actors.delete(id);continue;}
          actor.transition=null;actor.link.dataset.motion='settled';
        }
      }else if(motion.matches) actor.y=actor.targetY;
      actor.link.style.transform=`translateY(calc(${actor.y}px - 50%))`;
    }
    // Follow the visible top wave throughout entry and row-shift animations.
    const top=riverTopVisibleActor(actors.values(),layout.axis-16);
    for(const actor of actors.values()){
      actor.highlight=actor===top;
      actor.link.toggleAttribute('data-current',actor.highlight);
      actor.link.style.opacity=actor.alpha*(actor.highlight?1:.6);
    }
  }
  function sync(nextScope,date,node,scale,nextProjection=null,offset=0){
    if(nextScope!==scope){
      for(const card of cards.values()) card.remove();
      cards.clear();
      for(const caption of captions.values()) caption.remove();
      captions.clear();captionHeights.clear();captionRects.clear();captionLefts.clear();
      for(const actor of actors.values()) actor.link.remove();
      actors.clear();roster=[];actorHistory=null;
    }
    scope=nextScope;time=date;current=node;zoom=scale;
    refreshActorAges();
    projection=nextProjection;flowOffset=offset;
    if(frame) pendingScene=true;
    else update();
  }
  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button,a')||!layout) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,time,projection,flowOffset,density:layout.density,started:false};
  });
  stage.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId) return;
    const delta=event.clientX-drag.x;
    if(!drag.started){
      if(Math.abs(delta)<6) return;
      if(Math.abs(event.clientY-drag.y)>Math.abs(delta)){drag=null;return;}
      drag.started=true;stage.setPointerCapture(event.pointerId);
    }
    const distance=delta/drag.density;
    onSeek(drag.projection?drag.projection.dateAtOffset(drag.flowOffset-distance):drag.time-distance,true);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(name,()=>{drag=null;});
  new ResizeObserver(measure).observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(stage);
  document.addEventListener('visibilitychange',schedule);
  root.closest('.rv-app').addEventListener('almanac:view',()=>{schedule();if(!root.hidden) measure();});
  motion.addEventListener('change',()=>{schedule();draw();});
  return {sync,measure,beat(pulse,impact,id){beatPulse=motion.matches?0:pulse;beatImpact=motion.matches?0:impact;beatEvent=id;root.style.setProperty('--river-beat',String(beatPulse));}};
}
