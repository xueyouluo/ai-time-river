function createCareerRiver({root,people,records,orgs,branches,spansFor,asOf,onSelect,onJump,onRecord}) {
  const map=root.querySelector('.rv-route-map');
  const drawing=root.querySelector('.rv-route-drawing');
  const overlay=root.querySelector('.rv-route-overlay');
  const cursor=root.querySelector('.rv-route-now');
  const beacon=root.querySelector('.rv-route-beacon');
  const selector=root.querySelector('#river-route-person');
  const summary=root.querySelector('.rv-route-changes');
  const history=summary.closest('details');
  const avatar=root.querySelector('.rv-route-person img');
  for(const person of people) selector.append(new Option(person.name.split(' · ')[0],person.id));
  const peopleById=new Map(people.map(person=>[person.id,person]));
  let personId='',spans=[],movements=[],milestones=[],bounds,cursorDate,geometry,mapWidth=0;

  function setPerson(id) {
    if(!peopleById.has(id)||id===personId) return;
    personId=id;
    selector.value=id;
    avatar.src=portraitURL(peopleById.get(id));
    spans=[...spansFor(id)].sort((a,b)=>careerDate(a.start)-careerDate(b.start));
    movements=[...branches.values()].filter(change=>change.person===id).sort((a,b)=>a.date.localeCompare(b.date));
    const authored=records.filter(record=>(record.paper||record.model)&&record.people?.includes(id));
    const linkedSources=new Set(authored.flatMap(record=>record.sourceIds));
    milestones=[...authored,...records.filter(record=>record.lane===id&&!record.branch&&
      !record.sourceIds.some(source=>linkedSources.has(source)))];
    const dates=[...spans.flatMap(span=>[span.start,span.end]),...movements.flatMap(change=>[change.left||change.date,change.date]),...milestones.map(record=>record.date)];
    const firstYear=Math.min(...dates.map(value=>Number(value.slice(0,4))));
    const lastYear=Math.max(...dates.map(value=>Number(value.slice(0,4))));
    bounds={firstYear,lastYear,start:Date.UTC(firstYear,0,1),end:Math.min(Date.UTC(lastYear+1,0,1),careerDate(asOf))};
    summary.replaceChildren();
    for(const change of movements){
      const button=document.createElement('button');
      button.type='button';
      button.dataset.branch=change.id;
      const when=change.left?`${change.left} → ${change.date}`:change.date;
      button.innerHTML=`<time datetime="${change.date}">${when}</time><b>${safeText(orgs.get(change.from).label)} → ${safeText(orgs.get(change.to).label)}</b><small>${branchLabels[change.kind]}</small>`;
      button.setAttribute('aria-label',change.date+'，'+change.title+'，查看事件');
      button.addEventListener('click',()=>onRecord(records.find(record=>record.branch===change.id)));
      summary.append(button);
    }
    history.open=false;
    history.hidden=!movements.length;
    history.querySelector('summary').textContent=`机构变化 · ${movements.length} 次`;
    render();
  }

  function departure(change) {
    if(change.left) return change.left;
    if(change.kind==='parallel'||change.kind==='join') return change.date;
    const endDates=spans.filter(span=>span.org===change.from && careerDate(span.end)<=careerDate(change.date));
    return endDates.map(span=>span.end).sort((a,b)=>careerDate(b)-careerDate(a))[0]||change.date;
  }

  function eventLane(record) {
    const start=careerDate(record.date,'start'),end=careerDate(record.date,'end');
    const active=new Set(spans.filter(span=>careerDate(span.start,'start')<=end && careerDate(span.end,'end')>=start).map(span=>span.org));
    if(active.has(record.lane)) return record.lane;
    return active.size===1?[...active][0]:null;
  }

  function place(element,x,y) {
    element.style.left=x+'px';
    element.style.top=y+'px';
    overlay.append(element);
  }

  function marker(x,y,kind,label,action,caption='') {
    const button=document.createElement('button');
    button.type='button';
    button.className='rv-route-marker';
    button.dataset.kind=kind;
    button.setAttribute('aria-label',label);button.title=label;
    button.append(document.createElement('i'));
    if(caption){
      const text=document.createElement('span');text.textContent=caption;button.append(text);
      if(mapWidth-x<42)button.dataset.align='end';
    }
    button.addEventListener('click',action);
    place(button,x,y);
  }

  function render() {
    if(!bounds) return;
    const width=Math.round(map.getBoundingClientRect().width)||800;
    mapWidth=width;
    const left=width<540?90:146,right=width-(width<540?16:29);
    const plot=Math.max(1,right-left);
    const chronological=[...spans.map(span=>({id:span.org,date:span.start})),...movements.flatMap(change=>[
      {id:change.from,date:departure(change)},{id:change.to,date:change.date}
    ])].sort((a,b)=>careerDate(a.date)-careerDate(b.date));
    const rows=[...new Set(chronological.map(entry=>entry.id))];
    const rowByOrg=new Map(rows.map((id,i)=>[id,i]));
    const rowHeight=width<540?54:57,top=34;
    const axisY=top+rows.length*rowHeight-10,height=axisY+38;
    const scale=time=>left+plot*(time-bounds.start)/(bounds.end-bounds.start);
    const xFor=value=>scale(careerDate(value));
    const yFor=(id,x)=>{
      const i=rowByOrg.get(id);
      return top+i*rowHeight+3*Math.sin((x-left)/plot*Math.PI*3+i*.6);
    };
    const pathAlong=(id,from,to)=>{
      const steps=Math.max(1,Math.ceil(Math.abs(to-from)/14));
      return Array.from({length:steps+1},(_,step)=>{
        const x=from+(to-from)*step/steps;
        return (step?'L':'M')+x.toFixed(2)+' '+yFor(id,x).toFixed(2);
      }).join('');
    };

    map.style.height=height+'px';
    drawing.setAttribute('viewBox',`0 0 ${width} ${height}`);
    overlay.replaceChildren();
    let rails='',threads='',forks='',ticks='';
    for(const orgId of rows){
      const org=orgs.get(orgId);
      const label=document.createElement('span');label.className='rv-route-label';
      label.textContent=width<540?org.label:org.name;
      place(label,0,yFor(orgId,left));
      rails+=`<path class="rv-route-band" data-org="${orgId}" d="${pathAlong(orgId,left,right)}"/>`;
    }

    const decade=bounds.lastYear-bounds.firstYear+1;
    const density=decade/Math.max(2,Math.floor(plot/68));
    const step=[1,2,5,10,20].find(value=>value>=density)||20;
    let lastTick=-Infinity;
    for(let year=bounds.firstYear;year<=bounds.lastYear;year++){
      if(year!==bounds.firstYear&&year!==bounds.lastYear&&year%step!==0)continue;
      const x=scale(Date.UTC(year,0,1));
      if(x-lastTick<38)continue;
      lastTick=x;
      ticks+=`<path class="rv-route-grid" d="M${x} 12V${axisY}"/><text class="rv-route-year" x="${x}" y="${axisY+26}" text-anchor="middle">${year}</text>`;
    }
    const branchEndpoints=new Set();
    const journeys=[];
    for(const change of movements) {
      const fromDate=departure(change);
      const x1=xFor(fromDate),x2=xFor(change.date);
      const y1=yFor(change.from,x1),y2=yFor(change.to,x2);
      const tangent=Math.max(7,Math.min(44,Math.abs(x2-x1)*.54));
      const path=`M${x1} ${y1} C${x1+tangent} ${y1} ${x2-tangent} ${y2} ${x2} ${y2}`;
      forks+=`<path class="rv-route-fork" data-branch="${change.id}" data-from="${change.from}" data-to="${change.to}" data-kind="${change.kind}" d="${path}"/><circle class="rv-route-fork-origin" cx="${x1}" cy="${y1}" r="2.3"/>`;
      branchEndpoints.add(change.from+'/'+fromDate);
      branchEndpoints.add(change.to+'/'+change.date);
      if(x2>x1)journeys.push({start:careerDate(fromDate),end:careerDate(change.date),x1,x2,y1,y2,tangent});
      marker(x2,y2,'branch',change.date+' · '+change.title,()=>onRecord(records.find(record=>record.branch===change.id)),change.date.slice(0,7));
    }
    const occupied=[];
    for(const span of spans){
      const from=xFor(span.start),to=xFor(span.end);
      threads+=`<path class="rv-route-thread" data-org="${span.org}" data-start="${span.start}" data-end="${span.end}" d="${pathAlong(span.org,from,to)}"/>`;
      for(const date of new Set([span.start,span.end])){
        const x=xFor(date),y=yFor(span.org,x);
        occupied.push({x,y});
        if(branchEndpoints.has(span.org+'/'+date))continue;
        const boundary=date===span.start?(span.continuesAtStart?'展示起点':'资料起点'):'资料末点';
        marker(x,y,'boundary',date+' · '+orgs.get(span.org).name+' · '+boundary,()=>onJump(personId,date),date.slice(0,7));
      }
    }
    for(const event of milestones){
      const org=eventLane(event);
      const x=xFor(event.date),y=org?yFor(org,x):axisY;
      const nearby=occupied.some(mark=>Math.abs(mark.x-x)<14&&Math.abs(mark.y-y)<9);
      const caption=occupied.some(mark=>Math.abs(mark.x-x)<42&&Math.abs(mark.y-y)<14)?'':event.short;
      const markerY=nearby?y-13:y;
      if(nearby) threads+=`<path class="rv-route-stem" d="M${x} ${y}V${markerY}"/>`;
      occupied.push({x,y:markerY});
      marker(x,markerY,'event',event.date+' · '+event.title,()=>onRecord(event,personId),caption);
    }
    drawing.innerHTML=`${ticks}<path class="rv-route-axis" d="M${left} ${axisY}H${right}"/>${rails}${threads}${forks}`;
    const intervals=spans.map(span=>({org:span.org,start:careerDate(span.start),end:careerDate(span.end)}));
    geometry={scale,yFor,journeys,intervals};
    syncCursor(cursorDate);
  }

  function syncCursor(date) {
    cursorDate=date;
    const visible=geometry&&date>=bounds.start&&date<=bounds.end;
    cursor.hidden=!visible;
    if(!visible){beacon.hidden=true;return;}
    const x=geometry.scale(date);
    cursor.style.left=x+'px';
    const branch=geometry.journeys.find(change=>date>change.start&&date<change.end);
    if(branch){
      const progress=(date-branch.start)/(branch.end-branch.start);
      const remaining=1-progress;
      const forkX=remaining**3*branch.x1+3*remaining**2*progress*(branch.x1+branch.tangent)
        +3*remaining*progress**2*(branch.x2-branch.tangent)+progress**3*branch.x2;
      const forkY=branch.y1+(branch.y2-branch.y1)*progress**2*(3-2*progress);
      beacon.hidden=false;
      beacon.style.transform=`translate(${forkX}px,${forkY}px)`;
      return;
    }
    const current=geometry.intervals.findLast(interval=>date>=interval.start&&date<=interval.end);
    beacon.hidden=!current;
    if(current)beacon.style.transform=`translate(${x}px,${geometry.yFor(current.org,x)}px)`;
  }

  selector.addEventListener('change',()=>{
    setPerson(selector.value);
    onSelect(selector.value);
  });
  new ResizeObserver(render).observe(map);
  return {setPerson,syncCursor};
}
