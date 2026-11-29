const riverDay=86400000;
const riverYear=365.25*riverDay;
const riverColors=['#59cfff','#ff82b4','#a9e575','#bd9eff','#ff9879','#50dfb7','#89a8ff','#e0d8e9'];
const riverFocusColor='var(--rv-focus)';
const riverClamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const riverEase=value=>value*value*(3-2*value);

function riverScale(start,end,baseRate,windows) {
  const cuts=[...new Set([start,end,...windows.flatMap(window=>[window.start,window.end])])].sort((a,b)=>a-b);
  const intervals=[];
  let x=44;
  for(let i=1;i<cuts.length;i++) {
    const from=cuts[i-1],to=cuts[i];
    const rate=Math.max(baseRate,...windows.filter(window=>window.start<=from&&window.end>=to)
      .map(window=>window.width/(window.end-window.start)));
    intervals.push({from,to,x,rate});
    x+=(to-from)*rate;
  }
  return {
    width:x+44,
    xAt:date=>{
      const part=intervals.findLast(interval=>interval.from<=date)||intervals[0];
      return part.x+(date-part.from)*part.rate;
    },
    timeAt:pixel=>{
      const part=intervals.findLast(interval=>interval.x<=pixel)||intervals[0];
      return riverClamp(part.from+(pixel-part.x)/part.rate,start,end);
    },
  };
}

function riverPersonalOpeningNode(scope,meta,time){
  const personal=meta.privateResume;
  if(personal?.timelineMode!=='life')return null;
  const node=scope.nodes.find(node=>node.record.id===personal.timelineStart?.eventId);
  if(!node)return null;
  if(time===null)return node;
  // Saved navigation stores a month, losing the individual event when several
  // share it. Keep the personal opening visible in that restored month.
  const opening=new Date(node.time),current=new Date(time);
  return current.getUTCFullYear()===opening.getUTCFullYear()&&current.getUTCMonth()===opening.getUTCMonth()?node:null;
}

function buildRiverScope({subjectIds,anchor,events,people,orgs,branches,spansFor,meta,persistentActors=[]}) {
  const persistent=[...new Set(persistentActors)].filter(id=>people.has(id));
  const queryIds=subjectIds.length?[...new Set([...subjectIds,...persistent])]:[];
  if(anchor)anchor=events.find(record=>record.id===(branches.get(anchor.id)?.eventId||anchor.id))||anchor;
  const members=record=>displayParticipants(record,people).map(member=>member.person).filter(person=>people.has(person));
  const related=new Map(events.map(record=>[record.id,members(record)]));
  const organizations=subjectIds.filter(id=>orgs.has(id));
  const org=organizations.length===1?organizations[0]:null;
  const subjects=[...new Set([
    ...persistent,
    ...subjectIds.filter(id=>people.has(id)),
    ...organizations.flatMap(id=>[...new Set(spansFor(id).map(span=>span.person))].slice(0,3))
  ])];
  const ids=new Set(subjects);
  const raw=distinctRecords(queryIds.length?
    [...new Set(queryIds.flatMap(id=>recordsForOwner(events,id,branches)))]:events);
  if(anchor&&!raw.includes(anchor)) raw.push(anchor);
  const foundingRecord=org?raw.find(record=>record.lane===org&&record.type==='founding'):null;
  const foundedOn=foundingRecord?careerDate(foundingRecord.date,'start'):-Infinity;
  const spans=subjects.flatMap(person=>spansFor(person));
  let startYear=!subjectIds.length?meta.coverageStart:
    Math.min(...[...raw.map(record=>record.date),...spans.map(span=>span.start)].map(value=>Number(value.slice(0,4))));
  if(meta.privateResume?.timelineMode==='life')startYear=meta.coverageStart;
  const start=Date.UTC(Number.isFinite(startYear)?startYear:meta.coverageStart,0,1);
  const end=careerDate(meta.asOf);
  const seen=new Set();
  const nodes=raw.map(record=>{
    const persons=(related.get(record.id)||members(record)).filter(person=>ids.has(person));
    const time=careerDate(record.date), change=branches.get(record.branch);
    return {record,persons,time,change};
  }).filter(({record,time})=>time>=start&&time<=end)
    .sort((a,b)=>a.time-b.time||Number(people.has(a.record.lane))-Number(people.has(b.record.lane)))
    .filter(node=>{
      const key=node.record.id;
      if(seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const tracks=subjects.map(person=>{
    const intervals=spansFor(person).map(span=>({
      org:span.org,
      start:Math.max(careerDate(span.start,'start'),span.org===org&&span.start.length<10?foundedOn:-Infinity),
      end:careerDate(span.end,'end'),
    })).filter(span=>span.start<=span.end).sort((a,b)=>a.start-b.start);
    const moves=[...branches.values()].filter(change=>change.person===person).map(change=>{
      const arrive=careerDate(change.date);
      const movable=change.kind==='move'||change.kind==='resume';
      const earlier=movable?intervals.findLast(span=>span.org===change.from&&span.end<arrive):null;
      const sameRole=intervals.some(span=>span.org===change.from&&span.start<=arrive&&span.end>=arrive);
      const depart=change.left?careerDate(change.left):!sameRole&&earlier?earlier.end:arrive;
      return {...change,arrive,depart};
    }).sort((a,b)=>a.arrive-b.arrive);
    const primaryMoves=[...new Map(moves.filter(move=>move.kind==='move'||move.kind==='resume')
      .map(move=>[move.arrive,move])).values()];
    function affiliation(time) {
      const active=intervals.filter(span=>span.start<=time&&span.end>=time);
      const last=primaryMoves.findLast(move=>move.arrive<=time);
      if(last && active.some(span=>span.org===last.to)) return last.to;
      const next=primaryMoves.find(move=>move.arrive>time);
      if(next && active.some(span=>span.org===next.from)) return next.from;
      return active[0]?.org||null;
    }
    const transferAt=time=>primaryMoves.find(move=>move.depart<=time&&move.arrive>time);
    const placement=time=>transferAt(time)?null:affiliation(time);
    const range=[...intervals.flatMap(span=>[span.start,span.end]),...nodes.filter(node=>node.persons.includes(person)).map(node=>node.time)];
    return {person,intervals,moves,primaryMoves,placement,transferAt,first:Math.max(start,Math.min(...range)),
      last:Math.min(end,Math.max(...range))};
  });
  const founding=nodes.find(({record})=>record===foundingRecord);
  const actorCategory=subjectIds.length&&queryIds.length>5?(subjectIds.every(id=>people.has(id))?'people':
    subjectIds.every(id=>orgs.has(id))?'organizations':null):null;
  const requestedPins=[...new Set([...persistent,...subjectIds])];
  return {start,end,nodes,tracks,org,organizations,founding,actorCategory,selectedActors:subjectIds,
    persistentActors:persistent,pinnedActors:requestedPins.length<=5?requestedPins:persistent,
    focus:subjectIds.length===1?subjectIds[0]:null};
}

function createContinuousRiver({root,people,orgs,onSelect,onSeek}) {
  const viewport=root.querySelector('.rv-route-map');
  const world=root.querySelector('.rv-route-world');
  const drawing=root.querySelector('.rv-route-drawing');
  const guides=drawing.querySelector('.rv-route-guides');
  const lines=drawing.querySelector('.rv-route-lines');
  const labels=drawing.querySelector('.rv-route-labels');
  const overlay=root.querySelector('.rv-route-overlay');
  const cursor=root.querySelector('.rv-route-now');
  const roster=root.querySelector('.rv-route-roster');
  const beacons=root.querySelector('.rv-route-beacons');
  const canvas=root.querySelector('.rv-route-flow');
  const ctx=canvas.getContext('2d');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const zoomButtons=[...root.querySelectorAll('[data-river-scale]')];
  let scope,trackColors,geometry,time,highlighted,width=0,drag,zoom='month',guideWindow;
  let flowFrame=0,flowVisible=false,phase=0,drift=0,lastPaint=0;

  function setScope(next) {
    scope=next;
    width=0;
    geometry=null;
    time=scope.start;
    highlighted=null;
    let colorIndex=0;
    trackColors=new Map(scope.tracks.map(({person})=>[person,person===scope.focus?riverFocusColor:riverColors[colorIndex++%riverColors.length]]));
    roster.replaceChildren(...scope.tracks.map(({person})=>{
      const profile=people.get(person);
      const link=document.createElement('a');
      link.href='#directory/'+person;link.dataset.almanacLink='';link.dataset.person=person;
      link.style.setProperty('--trail-color',trackColors.get(person));
      link.toggleAttribute('data-focus',person===scope.focus);
      link.innerHTML=`<img alt="" src="${portraitURL(profile)}"><span><b>${safeText(profile.name.split(' · ')[0])}</b><small></small></span>`;
      return link;
    }));
    roster.hidden=!scope.tracks.length;
    render();
  }

  function makeRails() {
    const intervals=new Map();
    const foundingDate=scope.founding?careerDate(scope.founding.record.date,'start'):scope.start;
    const add=(id,start,end)=>{
      const from=Math.max(start,id===scope.org?foundingDate:scope.start);
      if(end<from||from>scope.end) return;
      if(!intervals.has(id)) intervals.set(id,[]);
      intervals.get(id).push({start:from,end:Math.min(scope.end,end)});
    };
    for(const id of scope.organizations) add(id,id===scope.org?foundingDate:scope.start,scope.end);
    for(const track of scope.tracks) {
      for(const span of track.intervals) add(span.org,span.start,span.end);
      for(const move of track.moves) {
        // Keep documented transfer endpoints even when a source supplies a shorter role interval.
        if(move.arrive<scope.start||move.arrive>scope.end) continue;
        add(move.from,move.depart,move.depart);
        add(move.to,move.arrive,move.arrive);
      }
    }
    const rails=[...intervals].map(([id,parts])=>{
      const spans=[];
      for(const part of parts.sort((a,b)=>a.start-b.start)) {
        const last=spans.at(-1);
        if(last&&part.start<=last.end+riverDay) last.end=Math.max(last.end,part.end);
        else spans.push({...part});
      }
      return {id,spans,start:spans[0].start,end:spans.at(-1).end};
    }).sort((a,b)=>a.start-b.start);
    // Reuse a vertical row only when the institutions' visible ranges do not overlap.
    const slots=[];
    for(const rail of rails) {
      let row=slots.findIndex(end=>end+riverYear*.35<rail.start);
      if(row<0) row=slots.length;
      slots[row]=rail.end;
      rail.row=row;
    }
    return {rails,rows:slots.length};
  }

  function render() {
    if(!scope) return;
    const viewWidth=viewport.clientWidth;
    if(!viewWidth||viewWidth===width) return;
    width=viewWidth;
    const narrow=width<600, rowHeight=narrow?39:44, inset=44;
    const bendDistance=24;
    const bendFor=move=>move.depart===move.arrive?move.depart-65*riverDay:move.depart;
    const windows=scope.tracks.flatMap(track=>track.primaryMoves).filter(move=>move.date.length>4&&
      move.arrive<=scope.end&&move.arrive>scope.start).map(move=>({
        start:Math.max(scope.start,bendFor(move)),end:move.arrive,width:narrow?58:83,
      }));
    const rateByZoom={year:(narrow?116:170)/riverYear,month:(narrow?60:68)/(riverYear/12),day:40/riverDay};
    const rate=Math.max(rateByZoom[zoom],(width-inset*2-2)/Math.max(riverDay,scope.end-scope.start));
    const {width:graphWidth,xAt,timeAt}=riverScale(scope.start,scope.end,rate,windows);
    const {rails,rows}=makeRails();
    const reserved=new Set(trackColors.values());
    const available=riverColors.filter(color=>!reserved.has(color));
    const palette=available.length?available:riverColors;
    const usedUntil=new Map();
    let colorIndex=0;
    const railColors=new Map(rails.map(rail=>{
      if(rail.id===scope.focus) return [rail.id,riverFocusColor];
      const choices=[...palette.slice(colorIndex),...palette.slice(0,colorIndex)];
      const color=choices.find(choice=>(usedUntil.get(choice)??-Infinity)<rail.start)||choices[0];
      usedUntil.set(color,Math.max(usedUntil.get(color)??-Infinity,rail.end));
      colorIndex=(palette.indexOf(color)+1)%palette.length;
      return [rail.id,color];
    }));
    const ownY=index=>22+index*12;
    const railTop=scope.tracks.length?ownY(scope.tracks.length-1)+23:28;
    const yByOrg=new Map(rails.map(rail=>[rail.id,railTop+rail.row*rowHeight]));
    const axisY=railTop+Math.max(0,rows-1)*rowHeight+30, height=axisY+31;
    const orgY=(id,index)=>yByOrg.has(id)?yByOrg.get(id)+(index-(scope.tracks.length-1)/2)*5:ownY(index);
    const trailById=new Map();
    for(const [index,track] of scope.tracks.entries()) {
      const band=time=>orgY(track.placement(time),index);
      const transfers=track.primaryMoves.filter(move=>yByOrg.has(move.from)&&yByOrg.has(move.to))
        .map(move=>({...move,bend:move.depart===move.arrive?
          Math.max(bendFor(move),timeAt(xAt(move.arrive)-bendDistance*1.45)):move.depart}));
      const cuts=[...new Set(track.intervals.flatMap(span=>[span.start,span.end+1]))].sort((a,b)=>a-b);
      const smoothCuts=cuts.filter(cut=>!transfers.some(move=>move.bend<=cut&&cut<=move.arrive+riverDay));
      function base(time) {
        const x=xAt(time);
        const move=transfers.findLast(item=>item.bend<=time&&item.arrive>=time);
        if(move){
          const progress=(x-xAt(move.bend))/Math.max(1,xAt(move.arrive)-xAt(move.bend));
          const from=move.depart===move.arrive?band(move.bend-1):orgY(move.from,index);
          const to=orgY(move.to,index);
          return from+(to-from)*riverEase(progress);
        }
        const next=smoothCuts.find(value=>value>time);
        const previous=smoothCuts.findLast(value=>value<=time);
        if(next!==undefined&&xAt(next)-x<=bendDistance&&track.placement(next)&&track.placement(next)!==track.placement(next-1)){
          const before=Math.max(previous??scope.start,timeAt(xAt(next)-bendDistance));
          const from=band(before),to=band(next);
          return from+(to-from)*riverEase((x-xAt(before))/Math.max(1,xAt(next)-xAt(before)));
        }
        if(previous!==undefined&&x-xAt(previous)<=bendDistance&&!track.placement(previous)&&track.placement(previous-1)){
          const until=Math.min(next===undefined?Infinity:xAt(next),xAt(previous)+bendDistance);
          const from=band(previous-1),to=band(time);
          return from+(to-from)*riverEase((x-xAt(previous))/Math.max(1,until-xAt(previous)));
        }
        return band(time);
      }
      trailById.set(track.person,{...track,index,base,color:trackColors.get(track.person),meetings:[],transfers,cuts});
    }

    // Events sharing participants on the same date share one physical point. Independent events can keep separate points.
    const byTime=new Map();
    for(const node of scope.nodes.filter(node=>!node.change&&node.persons.length>1)){
      if(!byTime.has(node.time)) byTime.set(node.time,[]);
      const groups=byTime.get(node.time);
      const touching=groups.filter(group=>node.persons.some(id=>group.people.has(id)));
      const peopleInMeeting=new Set([...node.persons,...touching.flatMap(group=>[...group.people])]);
      groups.splice(0,groups.length,...groups.filter(group=>!touching.includes(group)),{
        people:peopleInMeeting,nodes:[...touching.flatMap(group=>group.nodes),node],
      });
    }
    const hubByRecord=new Map();
    for(const [date,groups] of byTime) {
      for(const group of groups) {
        const trails=[...group.people].map(id=>trailById.get(id));
        const host=group.nodes.map(node=>yByOrg.get(node.record.lane)).find(Number.isFinite);
        const y=host??trails.reduce((sum,trail)=>sum+trail.base(date),0)/trails.length;
        const meeting={date,x:xAt(date),y};
        for(const trail of trails) trail.meetings.push(meeting);
        for(const node of group.nodes) hubByRecord.set(node.record.id,meeting);
      }
    }
    const gatherDistance=narrow?29:44;
    for(const trail of trailById.values()){
      trail.meetings=trail.meetings.sort((a,b)=>a.date-b.date).map((meeting,i,items)=>({
        ...meeting,
        lead:Math.min(gatherDistance,(meeting.x-(items[i-1]?.x??-Infinity))/2),
        tail:Math.min(gatherDistance,((items[i+1]?.x??Infinity)-meeting.x)/2),
      }));
    }
    function yAt(trail,date) {
      const base=trail.base(date);
      const x=xAt(date);
      const meeting=trail.meetings.reduce((near,item)=>!near||Math.abs(item.x-x)<Math.abs(near.x-x)?item:near,null);
      if(!meeting) return base;
      const reach=date<meeting.date?meeting.lead:meeting.tail;
      const u=riverClamp(Math.abs(x-meeting.x)/reach,0,1);
      return meeting.y+(base-meeting.y)*riverEase(u);
    }
    const bands=[],paths=[],branches=[],stems=[],flowPaths=[],railLabels=[];
    if(!scope.tracks.length&&!scope.organizations.length){
      const y=ownY(0);
      bands.push(`<path class="rv-route-band" d="M${inset} ${y}H${graphWidth-inset}"/>`);
      flowPaths.push({points:[[inset,y],[graphWidth-inset,y]],color:'#64caff',span:7,alpha:.75});
    }
    for(const rail of rails) {
      const y=yByOrg.get(rail.id);
      const appearance=`data-org="${rail.id}"${rail.id===scope.focus?' data-focus':''} style="--trail-color:${railColors.get(rail.id)}"`;
      for(const part of rail.spans) {
        const start=xAt(part.start), end=Math.max(start+3,xAt(part.end));
        bands.push(`<path class="rv-route-band" ${appearance} d="M${start} ${y}H${end}"/>`);
        railLabels.push({start,end,y:y+18,appearance,text:safeText(orgs.get(rail.id).label)});
        const focus=rail.id===scope.focus;
        flowPaths.push({points:[[start,y],[end,y]],color:focus?'#ffd275':railColors.get(rail.id),
          span:focus?6:4,alpha:focus?.67:.37});
      }
    }
    for(const trail of trailById.values()){
      if(trail.last<trail.first) continue;
      const times=new Set([trail.first,trail.last,...trail.meetings.map(meeting=>meeting.date),...trail.cuts,
        ...scope.nodes.filter(node=>node.persons.includes(trail.person)).map(node=>node.time),
        ...trail.transfers.flatMap(move=>[move.bend,move.depart,move.arrive])]);
      // Long, straight spans need no samples. Sample just the bends and confluences at every zoom.
      function sample(from,to){
        const steps=riverClamp(Math.ceil((to-from)/3),2,32);
        for(let i=0;i<=steps;i++) times.add(timeAt(from+(to-from)*i/steps));
      }
      for(const cut of trail.cuts) sample(xAt(cut)-bendDistance,xAt(cut)+bendDistance);
      for(const move of trail.transfers) sample(xAt(move.bend),xAt(move.arrive));
      for(const meeting of trail.meetings){
        sample(meeting.x-meeting.lead,meeting.x);
        sample(meeting.x,meeting.x+meeting.tail);
      }
      const points=[...times].filter(t=>t>=trail.first&&t<=trail.last).sort((a,b)=>a-b).map(t=>[xAt(t),yAt(trail,t)]);
      const path=points.map(([x,y],i)=>(i?'L':'M')+x.toFixed(3)+' '+y.toFixed(3)).join(' ');
      const focus=trail.person===scope.focus;
      paths.push(`<path class="rv-route-thread" data-person="${trail.person}"${focus?' data-focus':''} style="--trail-color:${trail.color}" d="${path}"/>`);
      flowPaths.push({points,color:focus?'#ffd275':trail.color,span:5,alpha:.9});
      for(const move of trail.moves.filter(move=>move.arrive>=scope.start&&move.arrive<=scope.end&&
        (move.kind==='parallel'||move.kind==='join')&&yByOrg.has(move.to))) {
        const x=xAt(move.arrive), y=orgY(move.to,trail.index), from=yAt(trail,move.arrive);
        branches.push(`<path class="rv-route-fork" data-branch="${move.id}" data-from="${move.from}" data-to="${move.to}" style="--trail-color:${trail.color}" d="M${x-24} ${from} Q${x} ${from} ${x} ${y}"/>`);
      }
    }

    const markerNodes=[], occupied=[];
    for(const node of scope.nodes) {
      const {record,time,change}=node;
      const x=xAt(time);
      const trail=trailById.get(change?.person||node.persons[0]);
      const y=hubByRecord.get(record.id)?.y??(trail?(change?orgY(change.to,trail.index):yAt(trail,time)):
        yByOrg.get(record.lane)??yByOrg.get(scope.org)??ownY(0));
      const kind=change?'branch':hubByRecord.has(record.id)?'shared':'event';
      const stack=occupied.filter(point=>Math.abs(point.x-x)<10&&Math.abs(point.y-y)<13).length;
      const markerY=riverClamp(y-(stack?stack*9:0),12,axisY-10);
      const button=document.createElement('button');
      button.type='button';
      button.className='rv-route-marker';
      button.dataset.kind=kind;button.dataset.event=record.id;
      if(record.precision!=='day')button.dataset.approximate='';
      button.style.cssText=`left:${x}px;top:${markerY}px`;
      const color=trail?.color??railColors.get(record.lane)??railColors.get(scope.org);
      if(color&&kind!=='shared') button.style.setProperty('--trail-color',color);
      const dateLabel=eventDateLabel(record);
      button.title=`${dateLabel.text}${dateLabel.note?' '+dateLabel.note:''} · ${eventDisplayTitle(record,people)}`;
      button.setAttribute('aria-label',button.title);
      button.append(document.createElement('i'));
      button.addEventListener('click',()=>onSelect(node,true));
      markerNodes.push(button);
      occupied.push({x,y:markerY});
      if(markerY!==y) stems.push(`<path class="rv-route-stem" d="M${x} ${y}V${markerY}"/>`);
    }
    geometry={xAt,timeAt,trailById,railColors,yAt,axisY,graphWidth,railLabels,flowPaths};
    guideWindow=null;
    world.style.cssText=`width:${graphWidth}px;height:${height}px`;
    drawing.setAttribute('viewBox',`0 0 ${graphWidth} ${height}`);
    lines.innerHTML=`<path class="rv-route-axis" d="M${inset} ${axisY}H${graphWidth-inset}"/>${bands.join('')}${branches.join('')}${paths.join('')}${stems.join('')}`;
    overlay.replaceChildren(...markerNodes);
    delete overlay.dataset.active;
    beacons.replaceChildren(...[...trailById.values()].map(trail=>{
      const dot=document.createElement('i');
      dot.className='rv-route-beacon';dot.style.setProperty('--trail-color',trail.color);
      dot.toggleAttribute('data-focus',trail.person===scope.focus);
      return dot;
    }));
    if(ctx){
      const ratio=Math.min(2,devicePixelRatio||1);
      canvas.style.cssText=`width:${width}px;height:${height}px`;
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
    sync(time??scope.start,highlighted,true);
    drawGuides();
    paintFlow();
  }

  function drawGuides() {
    if(!geometry) return;
    const left=Math.floor(viewport.scrollLeft/160)*160;
    if(guideWindow===left) return;
    guideWindow=left;
    const {xAt,timeAt,axisY,railLabels}=geometry;
    const from=left-160,to=left+width+320;
    const first=new Date(timeAt(from));
    const startOfDay=Math.floor(first.getTime()/riverDay)*riverDay;
    let time=zoom==='day'?startOfDay:Date.UTC(first.getUTCFullYear(),zoom==='month'?first.getUTCMonth():0,1);
    let lastLabel=-Infinity;
    const ticks=[];
    while(time<=scope.end){
      const day=new Date(time),x=xAt(time);
      if(x>to) break;
      if(time>=scope.start){
        const major=zoom==='day'?day.getUTCDate()===1:zoom==='month'?day.getUTCMonth()===0:true;
        const emphasis=major?' data-major':'';
        const iso=day.toISOString();
        const label=zoom==='year'?iso.slice(0,4):zoom==='month'?iso.slice(0,7):iso.slice(5,10);
        ticks.push(`<path class="rv-route-grid"${emphasis} d="M${x} 12V${axisY}"/>`);
        if(x-lastLabel>=(zoom==='day'?37:53)){
          ticks.push(`<text class="rv-route-year"${emphasis} x="${x}" y="${axisY+19}">${label}</text>`);
          lastLabel=x;
        }
      }
      time=zoom==='day'?time+riverDay:Date.UTC(day.getUTCFullYear()+(zoom==='year'?1:0),
        zoom==='month'?day.getUTCMonth()+1:0,1);
    }
    guides.innerHTML=ticks.join('');
    const repeat=riverClamp(width*.45,150,320);
    labels.innerHTML=railLabels.flatMap(({start,end,y,appearance,text})=>{
      const visible=[];
      for(let x=start+Math.max(0,Math.floor((from-start)/repeat))*repeat;x<=Math.min(to,end);x+=repeat){
        visible.push(`<text class="rv-route-org" ${appearance} x="${x+2}" y="${y}">${text}</text>`);
      }
      return visible;
    }).join('');
  }

  function paintFlow() {
    if(!ctx||!geometry) return;
    const {axisY,flowPaths}=geometry;
    ctx.clearRect(0,0,width,axisY+31);
    if(motion.matches) return;
    const scroll=viewport.scrollLeft;
    ctx.globalCompositeOperation='lighter';
    for(const {points,color,span,alpha} of flowPaths){
      const first=points[0][0],last=points.at(-1)[0];
      const from=Math.max(first,scroll-12),to=Math.min(last,scroll+width+12);
      if(to-from<2) continue;
      let index=0;
      const samples=[];
      const steps=Math.ceil((to-from)/5);
      for(let i=0;i<=steps;i++){
        const x=from+(to-from)*i/steps;
        while(index<points.length-2&&points[index+1][0]<=x) index++;
        const [a,ya]=points[index],[b,yb]=points[index+1];
        const y=a===b?yb:ya+(yb-ya)*(x-a)/(b-a);
        const taper=riverClamp(Math.min(x-first,last-x)/15,0,1);
        samples.push({x:x-scroll,y,angle:(x-first)*.058,spread:span*taper});
      }
      ctx.lineJoin='round';
      for(let fiber=0;fiber<5;fiber++){
        const offset=fiber*Math.PI*.4;
        ctx.beginPath();
        for(const {x,y,angle,spread} of samples){
          const wave=Math.sin(angle*.67-phase*2.3+offset)*.68+Math.sin(angle-phase*3.8+offset*.55)*.32;
          ctx.lineTo(x,y+wave*spread);
        }
        ctx.strokeStyle=color;
        ctx.globalAlpha=alpha*(fiber===0?.77:.48);
        ctx.lineWidth=fiber===0?1.5:.8;
        ctx.stroke();
      }
      const spacing=126;
      const lead=((drift-(from-first))%spacing+spacing)%spacing;
      for(let x=from+lead;x<to;x+=spacing){
        const sample=samples[Math.round((x-from)*steps/(to-from))];
        const glow=ctx.createRadialGradient(x-scroll,sample.y,0,x-scroll,sample.y,8);
        glow.addColorStop(0,'#f2fbff');
        glow.addColorStop(.28,color);
        glow.addColorStop(1,'transparent');
        ctx.globalAlpha=alpha;
        ctx.fillStyle=glow;
        ctx.fillRect(x-scroll-8,sample.y-8,16,16);
      }
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }
  function scheduleFlow() {
    const animate=ctx&&flowVisible&&!root.hidden&&!document.hidden&&!motion.matches;
    if(animate&&!flowFrame) flowFrame=requestAnimationFrame(flowTick);
    if(!animate&&flowFrame){
      cancelAnimationFrame(flowFrame);
      flowFrame=0;
      lastPaint=0;
    }
  }
  function flowTick(now) {
    flowFrame=0;
    if(now-lastPaint>=30){
      const elapsed=Math.min(70,now-lastPaint)*.001;
      phase+=elapsed;
      drift+=elapsed*(root.classList.contains('rv-playing')?76:42);
      lastPaint=now;
      paintFlow();
    }
    scheduleFlow();
  }
  new IntersectionObserver(([entry])=>{
    flowVisible=entry.isIntersecting;
    scheduleFlow();
  }).observe(viewport);
  root.closest('.rv-app').addEventListener('almanac:view',scheduleFlow);
  document.addEventListener('visibilitychange',scheduleFlow);
  motion.addEventListener('change',()=>{
    paintFlow();
    scheduleFlow();
  });
  viewport.addEventListener('scroll',()=>{
    drawGuides();
    if(!flowFrame) paintFlow();
  },{passive:true});

  for(const button of zoomButtons) button.addEventListener('click',()=>{
    if(zoom===button.dataset.riverScale) return;
    zoom=button.dataset.riverScale;
    for(const choice of zoomButtons) choice.setAttribute('aria-pressed',String(choice===button));
    width=0;
    render();
  });

  function sync(date,recordId,follow=false) {
    time=date;highlighted=recordId;
    if(!geometry) return;
    const x=geometry.xAt(date);
    cursor.style.left=x+'px';
    if(follow) viewport.scrollLeft=x-width*.42;
    drawGuides();
    if(overlay.dataset.active!==(recordId||'')){
      const old=overlay.querySelector('.rv-lit');old?.classList.remove('rv-lit');
      const current=[...overlay.children].find(marker=>marker.dataset.event===recordId);
      current?.classList.add('rv-lit');
      overlay.dataset.active=recordId||'';
    }
    const trails=[...geometry.trailById.values()];
    for(const [i,trail] of trails.entries()) {
      const dot=beacons.children[i];
      dot.hidden=date<trail.first||date>trail.last;
      if(!dot.hidden) dot.style.transform=`translate(${x}px,${geometry.yAt(trail,date)}px)`;
      const active=trail.placement(date);
      const label=roster.children[i]?.querySelector('small');
      const description=date<trail.first||date>trail.last?'该日期无履历记录':
        active?orgs.get(active).label:trail.transferAt(date)?'转任中':'机构未注明';
      if(label&&label.textContent!==description) {
        label.textContent=description;
        label.style.color=geometry.railColors.get(active)||'';
      }
    }
  }

  viewport.addEventListener('pointerdown',event=>{
    if(!geometry||event.button!==0||event.target.closest('button,a')) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,scroll:viewport.scrollLeft,started:false};
  });
  viewport.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId) return;
    if(!drag.started){
      const x=Math.abs(event.clientX-drag.x),y=Math.abs(event.clientY-drag.y);
      if(Math.max(x,y)<6) return;
      if(y>x){drag=null;return;}
      drag.started=true;
      drag.anchor=riverClamp(geometry.xAt(time)-drag.scroll,0,width);
      viewport.setPointerCapture(event.pointerId);
    }
    viewport.scrollLeft=drag.scroll+drag.x-event.clientX;
    onSeek(geometry.timeAt(viewport.scrollLeft+drag.anchor),false);
  });
  const release=()=>{
    drag=null;
  };
  viewport.addEventListener('pointerup',release);
  viewport.addEventListener('pointercancel',release);
  new ResizeObserver(render).observe(viewport);
  return {setScope,sync,render};
}
