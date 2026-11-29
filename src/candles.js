function candleAffiliationAt(data,subjectId,record){
  if(!data.people.some(person=>person.id===subjectId))return null;
  // The date on screen is the event date. A year/month describes a range,
  // not an invented instant at the middle of that range.
  const date=record.date,start=careerDate(date,'start'),end=careerDate(date,'end');
  const organizations=new Map(data.groups.filter(org=>org.kind!=='publication').map(org=>[org.id,org]));
  const changes=data.careerChanges.filter(change=>change.person===subjectId&&
    (change.id===record.branch||change.eventId===record.id));
  const departed=new Set(changes.filter(change=>change.kind==='move'||change.kind==='resume').map(change=>change.from));
  const rows=data.positions.filter(role=>role.person===subjectId&&organizations.has(role.org)&&!departed.has(role.org)&&
    careerDate(role.start,'start')<=end&&careerDate(role.end,'end')>=start);
  const entries=new Map();
  for(const role of rows){
    if(!entries.has(role.org))entries.set(role.org,{org:organizations.get(role.org),roles:[],certain:false});
    const entry=entries.get(role.org);entry.roles.push(role);
    entry.certain ||= !role.endIsDisplayBoundary&&careerDate(role.start,'end')<=start&&careerDate(role.end,'start')>=end;
  }
  // A documented arrival can identify the node institution even if the source
  // has no continuous interval. Other event-related institutions cannot do so.
  for(const change of changes){
    if(!entries.has(change.to)&&organizations.has(change.to))
      entries.set(change.to,{org:organizations.get(change.to),roles:[],certain:false});
  }
  const entities=[...entries.values()].map(({org,roles,certain})=>({id:org.id,name:org.name,label:org.label||org.name,certain,
    detail:roles.length?roles.map(role=>`${role.start} 至 ${role.endLabel||role.end}：${role.role}`).join('；'):'职业流转记录中的到达机构'}));
  const uncertain=record.dateEvidence?.kind==='estimated'||record.dateEvidence?.kind==='inferred'||entities.some(entity=>!entity.certain);
  const label=date.length===4?'该年机构':uncertain?'该阶段机构':'当时所在';
  const text=entities.map(entity=>entity.label).join(' · ')||'机构／学校未记录';
  const note=!entities.length?'该事件日期没有覆盖的机构或学校履历，不根据共同作者或事件关联推断任职。':
    uncertain||date.length===4?'按已记录的履历时间范围展示；日期较粗时可能为同年或同月先后经历，不表示同时任职。':'';
  const title=[`事件日期：${date}`,note,...entities.map(entity=>`${entity.name} · ${entity.detail}`)].filter(Boolean).join('\n');
  return {label,text,title,entities};
}

function candleSubjects(data){
  const index=careerIndex(data),people=new Map(data.people.map(person=>[person.id,person]));
  return [...data.people.map(record=>({record,kind:'person'})),...directoryInstitutions(data).map(record=>({record,kind:'organization'}))]
    .map(subject=>({...subject,count:buildRiverScope({subjectIds:[subject.record.id],events:data.events,people,...index,meta:data.meta}).nodes.length}))
    .filter(subject=>subject.count);
}

function buildRiverCandleStory(data,config,historyEvents=[]){
  const people=new Map(data.people.map(person=>[person.id,person]));
  const lives=buildPersonLifeIndex([...data.events,...historyEvents],people);
  const index=careerIndex(data);
  const subjectId=config.subject??config.person;
  const subjectRecord=people.get(subjectId)??index.orgs.get(subjectId);
  if(!subjectRecord)throw new Error('Unknown river subject');
  const scope=buildRiverScope({subjectIds:[subjectId],events:data.events,people,
    orgs:index.orgs,branches:index.branches,spansFor:index.spansFor,meta:data.meta});
  let nodes=scope.nodes;
  if(config.includeAllPapers===false&&people.has(subjectId)){
    const isMilestone=createTimelineMilestoneFilter(data)([subjectId]);
    const main=nodes.filter(node=>isMilestone(node.record));
    if(main.length)nodes=main;
  }
  if(!nodes.length)throw new Error('This subject has no visible river events');
  const cycleBeats=config.beatTimes.length-1,loopStart=config.beatTimes[0],loopEnd=config.beatTimes.at(-1);
  const totalBeats=Math.ceil(nodes.length*8/16)*16;
  const period=loopEnd-loopStart,loops=Math.ceil(totalBeats/cycleBeats);
  const beatTimes=Array.from({length:totalBeats+1},(_,i)=>config.beatTimes[i%cycleBeats]+Math.floor(i/cycleBeats)*period);
  const endingAt=beatTimes.at(-1)+config.duration-config.beatTimes.at(-1);
  const duration=endingAt+3;
  const quantum=4,packets=totalBeats/quantum;
  const units=nodes.map(()=>Math.floor(packets/nodes.length));
  let spare=packets-units.reduce((a,b)=>a+b,0);
  const gaps=nodes.map((node,i)=>({i,gap:Math.max(0,(nodes[i+1]?.time??node.time)-node.time)})).sort((a,b)=>b.gap-a.gap||a.i-b.i);
  for(let i=0;spare>0;i++,spare--)units[gaps[i%gaps.length].i]++;
  let beat=0,value=12;
  const chapters=nodes.map((node,i)=>{
    const record=node.record,perspective=eventSubjectPerspective(record,{subjectId,people,meta:data.meta}),emotion=perspective.emotion;
    const direction={positive:1,negative:-1,neutral:0}[emotion.polarity];
    const delta=[0,6,16,36][emotion.intensity];
    value+=direction*(direction<0?Math.min(value*.68,delta):delta);
    const artwork=eventArtwork(record,node.change,node.change?index.rolesFor(node.change.person):[]);
    const label=perspective.label;
    if(record.spotlight!==false&&!(typeof record.spotlight==='string'&&record.spotlight.trim()))throw new Error('Missing explicit event importance: '+record.id);
    const spotlight=record.spotlight===false?'':record.lane===subjectId?record.spotlight:perspective.title;
    const chapter={eventId:record.id,record,date:record.date,dateLabel:eventDateLabel(record),calendarTime:node.time,
      title:perspective.title,label,caption:record.summary,emotion,perspective,artwork,
      relations:eventRelations(record,{subjectId,people,...index}),
      affiliation:candleAffiliationAt(data,subjectId,record),
      age:people.has(subjectId)?personAgeLabel(lives.get(subjectId),record,{birthEvent:isBirthRecord(record)&&record.lane===subjectId}):null,
      beat,at:beatTimes[beat],value,spotlight};
    beat+=units[i]*quantum;
    return chapter;
  });
  return {...config,subject:subjectId,subjectRecord,kind:people.has(subjectId)?'person':'organization',
    personRecord:people.get(subjectId),chapters,beatTimes,duration,endingAt,loops:Math.max(loops,Math.ceil((duration-loopStart)/period)),loopStart,loopEnd};
}

function candleChapterAt(story,time){
  return Math.max(0,story.chapters.findLastIndex(chapter=>chapter.at<=time+1e-7));
}

function candleSeekMarkers(story,turningPoints=[]){
  const editorial=new Set(turningPoints);
  const candidates=story.chapters.filter(chapter=>(chapter.spotlight||editorial.has(chapter.eventId))&&
    chapter.at>story.duration*.02&&chapter.at<story.duration*.98);
  const rank=chapter=>Number(editorial.has(chapter.eventId))*4+chapter.emotion.intensity;
  candidates.sort((a,b)=>rank(b)-rank(a)||a.at-b.at);
  const markers=[];
  for(const chapter of candidates){
    if(markers.every(marker=>Math.abs(marker.at-chapter.at)>=story.duration*.11)) markers.push(chapter);
    if(markers.length===6) break;
  }
  return markers.sort((a,b)=>a.at-b.at);
}

function buildCandleSeries(story){
  const bars=[];
  // Exactly one candle forms at a time; its successor locks in its OHLC.
  // Small consolidation closes are editorial values, never extra historical events.
  for(let beat=0;beat<story.beatTimes.length-1;beat+=2){
    const start=story.beatTimes[beat];
    const chapterIndex=candleChapterAt(story,start),chapter=story.chapters[chapterIndex];
    const key=chapter.beat===beat;
    const offset=(beat-chapter.beat)/2;
    const seed=[...chapter.eventId].reduce((n,char)=>(n*31+char.charCodeAt(0))>>>0,7);
    const noise=n=>{const wave=Math.sin(seed*.017+n*12.9898)*43758.5453;return (wave-Math.floor(wave))*2-1;};
    const volatility=2+chapter.emotion.intensity*.68;
    const drift=Math.sin(offset*1.7+seed)*volatility+noise(offset)*volatility*.8;
    // Event bodies show the assessed change. Decorative consolidation cannot
    // reverse the direction of a positive, negative or neutral event candle.
    const open=key?(story.chapters[chapterIndex-1]?.value??12):(bars.at(-1)?.close??12);
    const suggested=chapter.value+drift*1.3;
    const direction=open>chapter.value+3?-1:open<chapter.value-3?1:Math.sign(suggested-open)||(noise(offset+19)>=0?1:-1);
    const body=Math.min(6.5,Math.max(Math.abs(suggested-open),1.8+Math.abs(noise(offset+29))*2.4));
    const close=key?chapter.value:Math.max(.01,chapter.value*.45,Math.max(chapter.value-4.6,Math.min(chapter.value+4.6,open+direction*body)));
    const wick=.35+Math.abs(noise(offset+73))*volatility*1.5+Math.abs(close-open)*.08;
    const motion=key?1.2+chapter.emotion.intensity*.7+Math.min(2.5,Math.abs(close-open)*.06):.65+chapter.emotion.intensity*.25;
    bars.push({index:bars.length,chapterIndex,eventId:chapter.eventId,key,
      start,end:beat+2>=story.beatTimes.length-1?(story.endingAt??story.duration):story.beatTimes[beat+2],
      motion,phase:noise(offset+173)*Math.PI,
      open,close,high:Math.max(open,close)+wick+motion,low:Math.max(.01,Math.min(open,close)-wick*(.3+Math.abs(noise(offset+137)))-motion)});
  }
  return bars;
}

function candleMovingAverages(bars){
  return [[5,'#e4c678'],[10,'#78bdc9'],[20,'#ad94d6']].map(([period,color])=>{
    let total=0;const points=[];
    for(let i=0;i<bars.length;i++){
      total+=bars[i].close;
      if(i>=period)total-=bars[i-period].close;
      if(i+1>=period)points.push({index:bars[i].index,value:total/period});
    }
    return {period,color,points,value:points.at(-1)?.value??null};
  });
}

function candleEndingAt(story,time){
  if(story.endingAt===undefined||time<story.endingAt)return null;
  const first=story.chapters[0],last=story.chapters.at(-1);
  return {alpha:Math.max(0,Math.min(1,(time-story.endingAt)/.6)),title:'历程回望',
    subject:story.subjectRecord.label,summary:`${story.chapters.length} 个公开事件`,
    range:`${first.date.slice(0,4)}—${last.date.slice(0,4)}`,
    caption:'每个转折，都有来处。'};
}

function candleFrameAt(story,series,time){
  const clamped=Math.max(0,Math.min(story.duration,time));
  const index=candleChapterAt(story,clamped);
  const bars=series.filter(bar=>bar.start<=clamped).map(bar=>{
    const progress=clamped+1e-7>=bar.end?1:Math.max(0,(clamped-bar.start)/(bar.end-bar.start));
    if(progress===1)return {...bar,progress};
    const age=Math.max(0,clamped-bar.start);
    // The beat gives an immediate attack, followed by visible live price ticks.
    const attack=bar.key?1-(1-Math.min(1,age/.18))**3:progress;
    // Live quotes continue between beats, returning exactly to the authored close.
    const envelope=Math.max(0,Math.min(1,(age-(bar.key ? .18 : 0))/.12,(bar.end-clamped)/.12));
    const tick=envelope*bar.motion*(Math.sin(age*7.7+bar.phase)*.65+Math.sin(age*15.1+bar.phase*.7)*.25);
    const close=Math.max(.01,bar.open+(bar.close-bar.open)*attack+tick);
    const wickProgress=bar.key?Math.min(1,age/.22):progress;
    const high=bar.key?Math.max(bar.open,close,bar.open+(bar.high-bar.open)*wickProgress):
      Math.max(bar.open,close)+(bar.high-Math.max(bar.open,bar.close))*wickProgress;
    const low=bar.key?Math.min(bar.open,close,bar.open+(bar.low-bar.open)*wickProgress):
      Math.min(bar.open,close)-(Math.min(bar.open,bar.close)-bar.low)*wickProgress;
    return {...bar,close,high,low,progress};
  });
  const chapter=story.chapters[index],next=story.chapters[index+1],end=next?.at??story.endingAt??story.duration;
  const beatIndex=story.beatTimes.findLastIndex(at=>at<=clamped);
  const beatAt=story.beatTimes[beatIndex]??0,nextBeat=story.beatTimes[beatIndex+1]??story.duration;
  const light=Math.max(0,1-(clamped-beatAt)/.22);
  return {time:clamped,index,bars,ending:candleEndingAt(story,clamped),liveBar:bars.at(-1),movingAverages:candleMovingAverages(bars),
    chapterProgress:Math.max(0,Math.min(1,(clamped-chapter.at)/(end-chapter.at))),
    beat:Math.max(0,beatIndex+(clamped-beatAt)/Math.max(.001,nextBeat-beatAt)),
    pulse:beatIndex<0?0:Math.max(0,1-(clamped-beatAt)/.1),
    lightPulse:beatIndex<0?0:light*light*(3-2*light)*(beatIndex%4===0?1:.65),
    impact:Math.max(0,1-(clamped-chapter.at)/.28)};
}

function candleLightAt(frame,bar,reduced=false){
  const live=bar.index===frame.liveBar?.index&&bar.progress<1;
  const pulse=reduced?0:frame.lightPulse,impact=reduced?0:frame.impact;
  return {strokeAlpha:live ? .88+pulse*.12:.62+pulse*.26,
    bodyAlpha:live ? .83+pulse*.17:.55+pulse*.23,
    hollowAlpha:live ? .2+pulse*.38+impact*.2:.07+pulse*.13,
    glow:reduced?0:live?3+pulse*9+impact*8:1+pulse*4};
}

function candleSpotlightAt(story,frame,reduced=false){
  const chapter=story.chapters[frame.index],age=frame.time-chapter.at;
  const duration=Math.min(1.85,(story.chapters[frame.index+1]?.at??story.duration)-chapter.at-.12);
  if(!chapter.spotlight||age<0||age>=duration)return {alpha:0,scale:1};
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  return {title:chapter.spotlight,date:chapter.dateLabel.text,
    color:chapter.emotion.polarity==='negative'?'#6dd8b7':chapter.emotion.polarity==='positive'?'#ff806b':'#ead09c',
    alpha:reduced?1:smooth(age/.075)*(1-smooth((age-(duration-.65))/.65)),
    scale:reduced?1:1+.13*(1-smooth(age/.28))};
}

function candleTextLines(text,measure,width,limit=Infinity){
  const lines=[];let line='';
  const words=text.match(/[A-Za-z0-9][A-Za-z0-9._/+’-]*|./gu)||[];
  for(const word of words.flatMap(word=>measure(word)>width?Array.from(word):[word])){
    if(line&&measure((line+word).trimEnd())>width){lines.push(line.trimEnd());line=word.trimStart();}
    else line+=word;
  }
  if(line)lines.push(line);
  if(lines.length>limit){
    lines.length=limit;
    while(lines.at(-1)&&measure(lines.at(-1)+'…')>width)lines[limit-1]=Array.from(lines.at(-1)).slice(0,-1).join('');
    lines[limit-1]+='…';
  }
  return lines;
}

function candleSpotlightLayout(title,width,height,measure){
  const maxWidth=width*.82,minFont=Math.min(22,width*.065);
  let font=Math.min(64,width*.14,height*.26),lines;
  for(;;font--){
    lines=candleTextLines(title,text=>measure(text,font),maxWidth);
    if(font<=minFont||lines.length<=2&&lines.length*font*1.18+40<height*.82)break;
  }
  lines=candleTextLines(title,text=>measure(text,font),maxWidth,3);
  return {font,lines,lineHeight:font*1.18};
}

function candleHaloLayout({left,right,top,bottom,x,y,progress}){
  const room=Math.max(0,Math.min(x-left,right-x,y-top,bottom-y)-3);
  const outer=Math.min(62,room)*(.22+.78*Math.max(0,Math.min(1,progress)));
  return {x,y,inner:outer*.76,outer};
}

function candleCalloutLayout({left,right,top,bottom,width,height,x,high,low,preferAbove}){
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const aboveY=high-height-11,belowY=low+11;
  const fits=y=>y>=top&&y+height<=bottom;
  let above=preferAbove;
  if(!fits(above?aboveY:belowY)){
    if(fits(above?belowY:aboveY))above=!above;
    else above=high-top>=bottom-low;
  }
  const boxX=clamp(x-width/2,left,right-width);
  const boxY=clamp(above?aboveY:belowY,top,bottom-height);
  const pointerX=clamp(x,boxX+7,boxX+width-7),baseY=above?boxY+height:boxY;
  // Keep the arrow outside the label, even when neither side has enough room.
  const tipY=clamp(above?clamp(high-3,baseY,baseY+6):clamp(low+3,baseY-6,baseY),top,bottom);
  return {boxX,boxY,above,pointerX,baseY,tipY};
}

function candleViewportAt(story,series,frame){
  const latest=frame.bars.at(-1),index=latest?.index??0;
  function bounds(last){
    const first=Math.max(0,last-9),visible=series.slice(first,last+1);
    const averages=(frame.movingAverages||[]).flatMap(line=>line.points.filter(point=>point.index>=first&&point.index<=last).map(point=>point.value));
    const low=Math.min(...visible.map(bar=>bar.low),...averages),high=Math.max(...visible.map(bar=>bar.high),...averages);
    const span=Math.max(18,high-low),padding=span*.12;
    return {low:low-padding,high:low+span+padding};
  }
  const previous=bounds(Math.max(0,index-1)),target=bounds(index);
  const t=Math.max(0,Math.min(1,(frame.time-series[index].start)/.22)),ease=t*t*(3-2*t);
  const view={low:previous.low+(target.low-previous.low)*ease,high:previous.high+(target.high-previous.high)*ease};
  // The camera moves throughout each candle rather than jumping on a new event.
  const flow=latest?latest.progress:0;
  view.end=Math.max(5,index+1+flow);view.start=Math.max(0,view.end-9);
  const overview=Math.max(0,Math.min(1,(frame.time-(story.endingAt??story.duration-1.4))/1.1));
  view.start*=1-overview;
  view.end+=(series.length-view.end)*overview;
  const low=Math.min(...series.map(bar=>bar.low)),high=Math.max(...series.map(bar=>bar.high)),padding=(high-low)*.12;
  view.low+=(low-padding-view.low)*overview;view.high+=(high+padding-view.high)*overview;
  return view;
}

function candlePriceTicks(low,high){
  const rough=(high-low)/5,magnitude=10**Math.floor(Math.log10(rough));
  const step=[1,2,2.5,5,10].map(value=>value*magnitude).find(value=>value>=rough);
  const ticks=[];
  for(let i=Math.ceil(low/step);i*step<=high+step*1e-7;i++)ticks.push(Number((i*step).toFixed(8)));
  return ticks;
}

(() => {
  const root=document.getElementById('candles');
  const config=JSON.parse(document.getElementById('kc-data').textContent);
  const data=JSON.parse(document.getElementById('aa-data').textContent);
  const historyEvents=JSON.parse(document.getElementById('ad-history').textContent).events;
  const subjects=candleSubjects(data);
  const initial=almanacRoute().id;
  const storyFor=subject=>buildRiverCandleStory(data,{...config,subject,includeAllPapers:timeline.includeAllPapers},historyEvents);
  let story=storyFor(subjects.some(s=>s.record.id===initial)?initial:config.person);
  const records=new Map(data.events.map(record=>[record.id,record]));
  let series=buildCandleSeries(story);
  const find=selector=>root.querySelector(selector);
  const media=find('.kc-audio'),canvas=find('canvas');
  const play=find('.kc-play'),seek=find('.kc-seek'),status=find('.kc-player-status');
  const seekControl=find('.kc-seek-control'),seekPreview=find('.kc-seek-preview'),seekMarkers=find('.kc-seek-markers');
  const paperToggle=find('#kc-all-papers');
  seek.max=String(story.duration);
  media.src='./assets/'+story.clip;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let person=story.subjectRecord;
  const clock=time=>`${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}`;
  let frameHandle=0,current=-1,endingActive=false,attempt=0,active=false,scrubGesture=null;
  let context,gain,bufferPromise,source,playing=false,offset=0,startedAt=0,muted=false;
  let exportJob=null,exportTime=null,videoURL=null;
  const exportButton=find('.kc-export-start'),exportStatus=find('.kc-export-status');
  const exportPreview=find('.kc-export-preview'),exportLink=find('.kc-export-download'),exportProgress=find('.kc-export-progress');
  const exportSupported=typeof MediaRecorder!=='undefined'&&typeof canvas.captureStream==='function'&&typeof AudioContext!=='undefined';
  const position=()=>exportTime??Math.min(story.duration,offset+(playing?context.currentTime-startedAt:0));
  function updateSubject(){
    person=story.subjectRecord;
    const kind=story.kind==='person'?'人物':'机构';
    paperToggle.checked=timeline.includeAllPapers;
    paperToggle.closest('label').hidden=story.kind!=='person';
    seek.max=String(story.duration);
    find('.kc-person h2').textContent=person.label;
    find('.kc-person p').textContent=person.name.split(' · ').at(-1).toUpperCase();
    find('.kc-person img').src=portraitURL(person);find('.kc-person img').alt=person.label;
    find('.kc-person-tag').textContent=kind+'走势';
    find('.kc-screen').setAttribute('aria-label',person.label+'经历 K 线演示');
    find('.kc-chart-watermark').textContent=subjectMonogram(person);
    find('.kc-source-count').textContent=`与时光之河共用 ${story.chapters.length} 条${kind}事件 · 日期与来源共用，涨跌按当前主体判断`;
    find('.kc-profile-link').href='#directory/'+person.id;
    find('.kc-profile-link').textContent='查看'+person.label+'完整档案 ↗';
    find('.kc-river-profile').href='#time-river/'+person.id;
    find('.kc-first-date').textContent=story.chapters[0].dateLabel.text;
    find('.kc-last-date').textContent=story.chapters.at(-1).dateLabel.text;
    find('.kc-track-length').textContent=`中段鼓点 · ${clock(Math.ceil(story.duration))}${story.loops>1?' · 随事件数量循环延长':''}`;
    find('.kc-chapters').innerHTML=story.chapters.map((chapter,i)=>`<li><button type="button" data-chapter="${i}" aria-current="${i===0}"><span>${String(i+1).padStart(2,'0')}</span><div><b>${safeText(chapter.title)}</b><small>${safeText(chapter.dateLabel.text)} · ${clock(chapter.at)}</small></div></button></li>`).join('');
    const markers=candleSeekMarkers(story,data.lifeTurningPoints?.[story.subject]);
    seekMarkers.replaceChildren(...markers.map(chapter=>{
      const marker=document.createElement('button');
      const label=chapter.dateLabel.text+' · '+chapter.title;
      marker.type='button';
      marker.dataset.seekMarker=chapter.at;
      marker.style.left=(chapter.at/story.duration*100)+'%';
      marker.title=label;
      marker.setAttribute('aria-label','跳到 '+label);
      return marker;
    }));
    seekMarkers.hidden=!markers.length;
    find('.kc-selected-subject').textContent='正在观看：'+person.name;
    find('.kc-chapters').scrollTop=0;current=-1;render();
    if(!exportJob)exportStatus.textContent=exportSupported?`1080 × 1920 竖屏 · 含配乐 · 完整导出约 ${clock(Math.ceil(story.duration))}`:'当前浏览器暂不支持视频导出，请使用新版浏览器。';
    exportButton.disabled=!exportSupported;
  }
  function selectSubject(id,force=false){
    if((!force&&id===story.subject)||!subjects.some(s=>s.record.id===id))return;
    exportJob?.abort(new DOMException('已切换观看对象，导出已停止。','AbortError'));exportTime=null;clearExportResult();
    clearScrub();
    pause();offset=0;story=storyFor(id);series=buildCandleSeries(story);
    updateSubject();sync();status.textContent=force?'已切换论文显示范围，点击播放开始。':'已切换至'+person.label+' · 点击播放开始。';
  }
  function paintChart(frame,surface){
    const target=surface?.canvas??canvas,ctx=target.getContext('2d');
    const width=surface?.width??canvas.clientWidth,height=surface?.height??canvas.clientHeight;
    if(!width||!height)return;
    const ratio=surface?.ratio??Math.min(window.devicePixelRatio||1,2);
    if(target.width!==Math.round(width*ratio)||target.height!==Math.round(height*ratio)){
      target.width=Math.round(width*ratio);target.height=Math.round(height*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
    const view=candleViewportAt(story,series,frame);
    const axisFont=Math.max(8,width*.024),quoteFont=Math.max(9,width*.027);
    ctx.font=`${quoteFont}px Menlo,monospace`;
    const axisWidth=Math.ceil(Math.max(...[view.low,view.high].map(value=>ctx.measureText(value.toFixed(2)).width)))+16;
    const left=8,right=width-axisWidth,top=22,bottom=height-25;
    const priceTicks=candlePriceTicks(view.low,view.high);
    const spotlight=candleSpotlightAt(story,frame,reduced);
    const x=i=>left+(i-view.start+.5)/(view.end-view.start+1)*(right-left);
    const y=value=>bottom-(value-view.low)/(view.high-view.low)*(bottom-top);
    ctx.lineWidth=.6;ctx.strokeStyle='#d7d7bd16';
    for(const value of priceTicks){const yy=y(value);ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();}
    const gridStep=Math.max(1,Math.ceil((view.end-view.start)/16));
    for(let i=Math.ceil(view.start/gridStep)*gridStep;i<=Math.ceil(view.end);i+=gridStep){const xx=x(i);if(xx>right)continue;ctx.beginPath();ctx.moveTo(xx,top);ctx.lineTo(xx,bottom);ctx.stroke();}
    const latest=frame.bars.at(-1);if(!latest)return;
    const live=frame.liveBar??latest;
    const barWidth=Math.min(48,(right-left)/(view.end-view.start+1)*.64);
    const up=live.close>=live.open,liveNeutral=live.key&&story.chapters[live.chapterIndex].emotion.intensity===0;
    const color=liveNeutral?'#d9c48f':up?'#fa796c':'#61c7a9',tone=liveNeutral?'217,196,143':up?'250,121,108':'97,199,169';
    const impact=reduced?0:frame.impact;
    ctx.save();ctx.beginPath();ctx.rect(left,top-12,right-left,bottom-top+13);ctx.clip();
    const glow=ctx.createLinearGradient(0,top,0,bottom);
    glow.addColorStop(0,`rgba(${tone},${.012+impact*.05})`);glow.addColorStop(.5,`rgba(${tone},${.025+impact*.13+frame.pulse*.025})`);glow.addColorStop(1,`rgba(${tone},${.012+impact*.035})`);
    ctx.fillStyle=glow;ctx.fillRect(x(live.index)-barWidth*1.1,top,barWidth*2.2,bottom-top);
    for(const line of frame.movingAverages){
      ctx.beginPath();let begun=false;ctx.strokeStyle=line.color;ctx.lineWidth=1.1;
      for(const point of line.points){
        if(point.index<view.start-1)continue;
        if(!begun){ctx.moveTo(x(point.index),y(point.value));begun=true;}else ctx.lineTo(x(point.index),y(point.value));
      }
      ctx.globalAlpha=.75;ctx.stroke();ctx.globalAlpha=1;
    }
    for(const bar of frame.bars){
      if(bar.index<view.start-1)continue;
      const xx=x(bar.index),rising=bar.close>=bar.open,neutral=bar.key&&story.chapters[bar.chapterIndex].emotion.intensity===0,c=neutral?'#d9c48f':rising?'#fa796c':'#61c7a9';
      const light=candleLightAt(frame,bar,reduced);
      ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=Math.max(1,barWidth*.045);
      ctx.shadowColor=c;ctx.shadowBlur=light.glow;ctx.globalAlpha=light.strokeAlpha;
      ctx.beginPath();ctx.moveTo(xx,y(bar.high));ctx.lineTo(xx,y(bar.low));ctx.stroke();
      const high=Math.min(y(bar.open),y(bar.close)),h=Math.max(1.5,Math.abs(y(bar.open)-y(bar.close)));
      if(rising){ctx.globalAlpha=light.hollowAlpha;ctx.fillRect(xx-barWidth/2,high,barWidth,h);ctx.globalAlpha=light.strokeAlpha;ctx.strokeRect(xx-barWidth/2,high,barWidth,h);}
      else{ctx.globalAlpha=light.bodyAlpha;ctx.fillRect(xx-barWidth/2,high,barWidth,h);}
    }
    ctx.shadowBlur=0;ctx.restore();
    const xx=x(live.index),yy=y(live.close);
    ctx.strokeStyle=`rgba(${tone},.55)`;ctx.setLineDash([3,4]);ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(xx,yy,2+(reduced?0:frame.pulse),0,Math.PI*2);ctx.fill();
    // An event label belongs to the candle that the beat has just triggered.
    const chapter=story.chapters[frame.index],record=records.get(chapter.eventId);
    const keyBar=frame.bars.find(bar=>bar.key&&bar.chapterIndex===frame.index)||latest;
    const keyUp=chapter.emotion.polarity!=='negative',cardDown=!keyUp,neutral=chapter.emotion.polarity==='neutral';
    const keyColor=neutral?'#d9c48f':cardDown?'#61c7a9':'#fa796c';
    const keyX=x(keyBar.index),keyTone=neutral?'217,196,143':cardDown?'97,199,169':'250,121,108';
    const relation=chapter.relations,relationAge=frame.time-chapter.at;
    // Draw over the callout background, but under its text, so no half-ring is hidden.
    function paintRelationHalo(){
      if(!relation.kind||reduced||relationAge<0||relationAge>=.8)return;
      const progress=relationAge/.8,cy=y((keyBar.open+keyBar.close)/2);
      const halo=candleHaloLayout({left,right,top,bottom,x:keyX,y:cy,progress});
      ctx.save();ctx.beginPath();ctx.rect(left,5,right-left,bottom-5);ctx.clip();
      ctx.globalAlpha=(1-progress)*.75;ctx.lineWidth=1.4;
      const colors=relation.kind==='mixed'?['#c5a2ff','#6fd6dd']:[relation.color,relation.color];
      for(const [i,side] of [-1,1].entries()){
        ctx.strokeStyle=colors[i];ctx.shadowColor=colors[i];ctx.shadowBlur=7;
        const start=keyX+side*(20+(1-progress)*75);
        if(relation.kind!=='people'){
          ctx.beginPath();ctx.moveTo(start,cy-18);ctx.lineTo(keyX,cy);ctx.stroke();
          ctx.fillStyle=colors[i];ctx.fillRect(start-2,cy-20,4,4);
        }
        const r=i?halo.outer:halo.inner;ctx.beginPath();
        if(relation.kind==='organization'||relation.kind==='mixed'&&i){
          ctx.moveTo(keyX,cy-r);ctx.lineTo(keyX+r,cy);ctx.lineTo(keyX,cy+r);ctx.lineTo(keyX-r,cy);ctx.closePath();
        }else ctx.arc(keyX,cy,r,0,Math.PI*2);
        ctx.stroke();
      }
      ctx.restore();
    }
    const font=Math.max(12,Math.min(16,width*.039)),dateFont=Math.max(9,Math.min(11,width*.027));
    const padding=9,iconSize=font*1.4,gap=7,lineHeight=Math.ceil(font*1.35),dateHeight=Math.ceil(dateFont*1.4);
    ctx.font=`600 ${font}px 'PingFang SC',sans-serif`;
    const textLimit=Math.max(60,(right-left)*.88-padding*2-iconSize-gap);
    const relationHeight=relation.kind?dateHeight+5:0;
    const maxLines=Math.max(1,Math.min(3,Math.floor((bottom-9-padding*2-4-dateHeight-relationHeight)/lineHeight)));
    const lines=candleTextLines(chapter.label,text=>ctx.measureText(text).width,textLimit,maxLines);
    const titleWidth=Math.max(...lines.map(text=>ctx.measureText(text).width));
    ctx.font=`${dateFont}px Menlo,monospace`;
    const contentWidth=Math.max(titleWidth,ctx.measureText(record.date).width);
    const boxWidth=padding*2+iconSize+gap+contentWidth;
    const boxHeight=padding*2+lines.length*lineHeight+4+dateHeight+relationHeight;
    const placement=candleCalloutLayout({left,right,top:5,bottom:bottom-4,width:boxWidth,height:boxHeight,
      x:keyX,high:y(keyBar.high),low:y(keyBar.low),preferAbove:keyUp});
    const {boxX,boxY,above,pointerX,baseY,tipY}=placement;
    ctx.save();ctx.globalAlpha=(1-spotlight.alpha)*(1-(frame.ending?.alpha??0));ctx.textBaseline='top';ctx.textAlign='left';
    ctx.fillStyle='#0a1018ee';ctx.fillRect(boxX,boxY,boxWidth,boxHeight);
    ctx.strokeStyle=`rgba(${keyTone},.6)`;ctx.strokeRect(boxX,boxY,boxWidth,boxHeight);
    ctx.fillStyle=keyColor;ctx.fillRect(boxX,above?boxY+boxHeight-2:boxY,boxWidth,2);
    paintRelationHalo();
    const [symbol]=riverEventIcons[chapter.artwork]||riverEventIcons.research;
    ctx.font=`${iconSize}px 'Apple Color Emoji','Segoe UI Emoji',sans-serif`;
    ctx.fillText(symbol,boxX+padding,boxY+padding+(lines.length*lineHeight+4+dateHeight-iconSize)/2);
    const textX=boxX+padding+iconSize+gap;
    ctx.font=`600 ${font}px 'PingFang SC',sans-serif`;ctx.fillStyle='#ede9df';
    lines.forEach((text,i)=>ctx.fillText(text,textX,boxY+padding+i*lineHeight));
    ctx.font=`${dateFont}px Menlo,monospace`;ctx.fillStyle='#a4a7a5';
    ctx.fillText(record.date,textX,boxY+padding+lines.length*lineHeight+4);
    if(relation.kind){
      ctx.font=`500 ${dateFont}px 'PingFang SC',sans-serif`;ctx.fillStyle=relation.color;
      ctx.fillText((relation.kind==='people'?'◉ ':relation.kind==='mixed'?'◉ ◇ ':'◇ ')+relation.label,
        boxX+padding,boxY+boxHeight-padding-dateHeight,boxWidth-padding*2);
    }
    if(Math.abs(tipY-baseY)>.5){
      ctx.fillStyle=keyColor;ctx.beginPath();ctx.moveTo(pointerX-4,baseY);ctx.lineTo(pointerX+4,baseY);
      ctx.lineTo(pointerX,tipY);ctx.closePath();ctx.fill();
    }
    ctx.restore();
    if(spotlight.alpha>0){
      const centerX=(left+right)/2,centerY=top+(bottom-top)*.49;
      const family="'Songti SC','Noto Serif SC','STSong',serif";
      const title=candleSpotlightLayout(spotlight.title,right-left,bottom-top,(text,size)=>{
        ctx.font=`900 ${size}px ${family}`;return ctx.measureText(text).width;
      });
      ctx.save();ctx.globalAlpha=spotlight.alpha;
      const veil=ctx.createRadialGradient(centerX,centerY,5,centerX,centerY,width*.7);
      veil.addColorStop(0,'#060b10c9');veil.addColorStop(1,'#060b1040');
      ctx.fillStyle=veil;ctx.fillRect(left,top,right-left,bottom-top);
      ctx.translate(centerX,centerY);ctx.scale(spotlight.scale,spotlight.scale);
      ctx.textAlign='center';ctx.textBaseline='top';
      const titleTop=-title.lines.length*title.lineHeight/2;
      ctx.fillStyle='#ded4bb';ctx.font=`500 ${Math.max(9,width*.025)}px 'PingFang SC',sans-serif`;
      ctx.fillText('重大事件',0,titleTop-24);
      ctx.font=`900 ${title.font}px ${family}`;ctx.fillStyle=spotlight.color;
      ctx.shadowColor=spotlight.color;ctx.shadowBlur=width*.045;
      title.lines.forEach((text,i)=>ctx.fillText(text,0,titleTop+i*title.lineHeight));
      ctx.shadowBlur=0;ctx.fillStyle='#eee9df';ctx.font=`${Math.max(10,width*.029)}px Menlo,'PingFang SC',sans-serif`;
      ctx.fillText(spotlight.date,0,titleTop+title.lines.length*title.lineHeight+14);
      ctx.restore();
    }
    if(frame.ending){
      const ending=frame.ending,cx=(left+right)/2,cy=top+(bottom-top)*.23;
      const panelWidth=Math.min(right-left-20,width*.65),panelHeight=Math.max(78,width*.23);
      ctx.save();ctx.globalAlpha=ending.alpha;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#0a1018e8';ctx.fillRect(cx-panelWidth/2,cy-panelHeight/2,panelWidth,panelHeight);
      ctx.strokeStyle='#e7c78e70';ctx.lineWidth=.7;ctx.strokeRect(cx-panelWidth/2,cy-panelHeight/2,panelWidth,panelHeight);
      ctx.fillStyle='#e7c78e';ctx.fillRect(cx-18,cy-panelHeight/2,36,2);
      ctx.font=`600 ${Math.max(14,width*.044)}px 'PingFang SC',sans-serif`;ctx.fillText(ending.title,cx,cy-panelHeight*.23);
      ctx.fillStyle='#e6e2d6';ctx.font=`${Math.max(10,width*.028)}px 'PingFang SC',sans-serif`;
      ctx.fillText(ending.subject+' · '+ending.summary,cx,cy+panelHeight*.08,panelWidth-18);
      ctx.fillStyle='#9da29f';ctx.font=`${Math.max(9,width*.026)}px Menlo,monospace`;
      ctx.fillText(ending.range,cx,cy+panelHeight*.33);ctx.restore();
    }
    // Keep quotes above event overlays, with the same value and color as the header.
    const quoteHeight=quoteFont+10,quoteY=Math.max(top+quoteHeight/2,Math.min(bottom-quoteHeight/2,yy));
    ctx.save();ctx.textBaseline='middle';ctx.textAlign='right';
    ctx.strokeStyle='#d7d7bd20';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(right,top);ctx.lineTo(right,bottom);ctx.stroke();
    ctx.font=`${axisFont}px Menlo,monospace`;ctx.fillStyle='#8c959b';
    for(const value of priceTicks){
      if(Math.abs(y(value)-quoteY)>quoteHeight/2+axisFont/2+3)ctx.fillText(value.toFixed(2),width-4,y(value));
    }
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(right,quoteY);ctx.lineTo(right+4,quoteY-4);ctx.lineTo(right+4,quoteY+4);ctx.closePath();ctx.fill();
    ctx.fillRect(right+4,quoteY-quoteHeight/2,axisWidth-4,quoteHeight);
    ctx.fillStyle='#081014';ctx.font=`600 ${quoteFont}px Menlo,monospace`;ctx.fillText(live.close.toFixed(2),width-5,quoteY);
    ctx.restore();
    ctx.font=`${Math.max(8,width*.023)}px Menlo,monospace`;ctx.textAlign='center';ctx.fillStyle='#8c908f';
    let labelX=-Infinity,lastYear='';
    for(const bar of frame.bars){
      if(!bar.key||bar.index<view.start||bar.index>view.end)continue;
      const year=records.get(bar.eventId).date.slice(0,4),xx=x(bar.index);
      if(year!==lastYear&&xx-labelX>ctx.measureText(year).width+7){ctx.fillText(year,xx,height-6);labelX=xx;lastYear=year;}
    }
    if(!surface)canvas.setAttribute('aria-label',`${frame.ending?frame.ending.title+'：'+frame.ending.subject+'，'+frame.ending.summary+'，'+frame.ending.range:((spotlight.alpha>0?'重大事件：'+spotlight.title+'。':'')+chapter.label+'，'+record.date)}。当前示意值 ${live.close.toFixed(2)}，数轴范围 ${view.low.toFixed(2)} 至 ${view.high.toFixed(2)}。走势为叙事示意。`);
  }

  function render(){
    const time=position();
    const frame=candleFrameAt(story,series,time),chapter=story.chapters[frame.index];
    if(current!==frame.index||endingActive!==Boolean(frame.ending)){
      current=frame.index;endingActive=Boolean(frame.ending);
      const record=records.get(chapter.eventId);
      const previewDate=seekPreview.querySelector('time');
      previewDate.textContent=frame.ending?.range??chapter.dateLabel.text;
      if(frame.ending) previewDate.removeAttribute('datetime');
      else previewDate.dateTime=record.date;
      seekPreview.querySelector('b').textContent=frame.ending?.title??chapter.title;
      const [symbol,kind]=riverEventIcons[chapter.artwork]||riverEventIcons.research;
      find('.kc-event-icon').textContent=symbol;find('.kc-event-icon').title=kind;
      const artwork=find('.kc-event-artwork');artwork.src=assets[chapter.artwork];artwork.dataset.artwork=chapter.artwork;
      const ageBadge=find('.kc-person-tag');
      ageBadge.textContent=chapter.age?.text||(story.kind==='person'?'人物走势':'机构走势');
      ageBadge.title=chapter.age?`事件发生时年龄：${chapter.age.title}`:'';
      ageBadge.setAttribute('aria-label',chapter.age?`事件发生时年龄：${chapter.age.text}`:ageBadge.textContent);
      find('.kc-year').textContent=chapter.dateLabel.text;
      find('.kc-year').dataset.precision=record.precision;
      const affiliation=find('.kc-affiliation');affiliation.hidden=!chapter.affiliation;
      if(chapter.affiliation){
        affiliation.querySelector('span').textContent=chapter.affiliation.label;
        affiliation.querySelector('strong').textContent=chapter.affiliation.text;
        affiliation.title=chapter.affiliation.title;
      }
      find('.kc-phase').textContent=chapter.label;
      find('.kc-river-link').href='#river-event/'+record.id;
      find('.kc-position').textContent=`${String(current+1).padStart(2,'0')} / ${String(story.chapters.length).padStart(2,'0')}`;
      find('.kc-current h3').textContent=chapter.label;
      find('.kc-current h3').title=chapter.title;
      find('.kc-current p').textContent=chapter.caption;
      find('.kc-current time').textContent=chapter.dateLabel.text;
      find('.kc-current time').dateTime=record.date;
      find('.kc-current time').title=eventDatePrecisionLabel(record);
      find('.kc-event-type').textContent=record.lane===person.id?(story.kind==='person'?'人物事件':'机构事件'):'关联事件';
      find('.kc-evidence h3').textContent=chapter.title;
      find('.kc-evidence p').textContent=record.summary+(chapter.age?.note?'　'+chapter.age.note:'');
      const perspective=find('.kc-perspective'),score=chapter.perspective.score;
      perspective.dataset.tone=chapter.emotion.polarity;
      perspective.querySelector('strong').textContent=(story.kind==='person'?'人物':'机构')+'视角 · '+person.label+' · '+(score>0?'正向':score<0?'负向':'中性')+(score?' · '+['','轻度','中度','显著'][Math.abs(score)]:'');
      perspective.querySelector('p').textContent=chapter.perspective.reason;
      for(const selector of ['.kc-current-relations','.kc-evidence-relations']){
        const strip=find(selector);strip.innerHTML=eventRelationsHTML(chapter.relations);
        strip.dataset.kind=chapter.relations.kind;strip.hidden=!chapter.relations.kind;
      }
      find('.kc-source-links').innerHTML=[...new Set([...record.sourceIds,...chapter.age?.sourceIds||[]])].map(id=>{
        const source=data.sources[id];
        const prefix=chapter.age?.sourceIds?.includes(id)?'年龄估算依据 · ':'';
        return sourceLinkHTML(source,prefix);
      }).join('');
      root.querySelectorAll('[data-chapter]').forEach((button,i)=>button.setAttribute('aria-current',String(i===current)));
      const list=find('.kc-chapters'),button=list.querySelector(`[data-chapter="${current}"]`);
      if(button&&list.clientHeight&&list.scrollHeight>list.clientHeight){
        const top=button.getBoundingClientRect().top-list.getBoundingClientRect().top+list.scrollTop;
        if(top<list.scrollTop||top+button.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=Math.max(0,top-list.clientHeight*.45);
      }
      find('.kc-recent').innerHTML=story.chapters.slice(Math.max(0,current-2),current+1).reverse().map(item=>{
        const event=records.get(item.eventId);
        return `<div class="kc-recent-row"><time>${safeText(item.dateLabel.text)}</time><span>${safeText(item.label)}</span></div>`;
      }).join('');
      root.classList.toggle('is-ending',endingActive);
      if(frame.ending){
        find('.kc-phase').textContent=frame.ending.title+' · '+frame.ending.summary;
        find('.kc-event-icon').textContent='◇';find('.kc-event-icon').title=frame.ending.title;
        find('.kc-event-type').textContent=frame.ending.title;
        find('.kc-current time').textContent=frame.ending.range;
        find('.kc-current time').removeAttribute('datetime');find('.kc-current time').title='本片事件年份范围';
        find('.kc-event-artwork').src=portraitURL(person);
        find('.kc-current h3').textContent=frame.ending.caption;find('.kc-current h3').title=frame.ending.caption;
        find('.kc-current p').textContent=person.label+' · '+frame.ending.summary+'，资料持续补充。';
        find('.kc-current-relations').hidden=true;
        find('.kc-recent').innerHTML=`<div class="kc-recent-row"><time>记录范围</time><span>${safeText(frame.ending.range)}</span></div><div class="kc-recent-row"><time>公开资料</time><span>${safeText(frame.ending.summary)} · 持续补充</span></div><div class="kc-recent-row"><time>同一时代</time><span>经历 K 线</span></div>`;
      }
    }
    find('.kc-current-line').style.transform=`scaleX(${1-frame.chapterProgress})`;
    const last=frame.liveBar??frame.bars.at(-1),quote=find('.kc-quote');
    quote.textContent=(last?.close??12).toFixed(2);
    quote.style.color=!last||last.close>=last.open?'#fa796c':'#61c7a9';
    for(const line of frame.movingAverages){
      const label=find(`.kc-ma-values [data-ma="${line.period}"]`);
      label.style.color=line.color;
      label.querySelector('b').textContent=line.value===null?'—':line.value.toFixed(2);
      label.title=`最近 ${line.period} 根示意 K 线收盘值的简单平均，含当前柱；不足 ${line.period} 根时暂不显示。`;
    }
    const first=story.chapters[0].calendarTime,lastTime=story.chapters.at(-1).calendarTime;
    const nextTime=story.chapters[frame.index+1]?.calendarTime??chapter.calendarTime;
    const calendar=chapter.calendarTime+(nextTime-chapter.calendarTime)*frame.chapterProgress;
    find('.kc-calendar-track i').style.width=`${Math.max(0,Math.min(1,(calendar-first)/Math.max(1,lastTime-first)))*100}%`;
    find('.kc-clock').textContent=`${clock(frame.time>=story.duration?Math.ceil(story.duration):frame.time)} / ${clock(Math.ceil(story.duration))}`;
    seek.value=String(frame.time);
    seekControl.style.setProperty('--kc-seek-progress',(frame.time/story.duration*100)+'%');
    seek.setAttribute('aria-valuetext',`${clock(frame.time)}，${frame.ending?.title??chapter.dateLabel.text+' · '+chapter.title}`);
    root.querySelectorAll('.kc-beat i').forEach((dot,i)=>dot.classList.toggle('active',(playing||exportTime!==null)&&i===Math.floor(frame.beat)%4));
    paintChart(frame);
  }
  function stopSource(){if(source){source.stop();source.disconnect();source=null;}}
  function tick(){
    frameHandle=0;if(!active)return;
    if(playing&&position()>=story.duration){offset=story.duration;playing=false;stopSource();sync();status.textContent='演示结束。可重播，或点节点回看。';}
    render();if(playing)frameHandle=requestAnimationFrame(tick);
  }
  function queue(){if(active&&!frameHandle)frameHandle=requestAnimationFrame(tick);}
  function sync(){
    play.textContent=playing?'暂停演示':offset>=story.duration?'重新播放':'播放演示';
    play.setAttribute('aria-pressed',String(playing));queue();
    find('.kc-launch').textContent=playing?'Ⅱ 暂停观看':'▶ 开始观看';
    find('.kc-launch').setAttribute('aria-pressed',String(playing));
  }
  function pause(){
    attempt++;offset=position();playing=false;stopSource();sync();
    if(offset<story.duration)status.textContent='已暂停 · 可拖动进度或点节点回看。';
  }
  function beginSource(buffer){
    stopSource();source=context.createBufferSource();source.buffer=buffer;source.connect(gain);
    source.loop=story.loops>1;source.loopStart=story.loopStart;source.loopEnd=story.loopEnd;
    const period=story.loopEnd-story.loopStart;
    const mediaOffset=offset<story.loopEnd?offset:story.loopStart+(offset-story.loopStart)%period;
    startedAt=context.currentTime;playing=true;
    source.start(0,mediaOffset,story.duration-offset);
  }
  function seekTo(time){
    const wasPlaying=playing;pause();offset=Math.min(story.duration,Math.max(0,time));
    finishSeek(wasPlaying);
  }
  function finishSeek(resume){
    render();if(resume&&offset<story.duration)start(false);
    else {sync();status.textContent='已定位 · 点击播放继续观看。';}
  }
  function clearScrub(){
    scrubGesture=null;
    seekControl.removeAttribute('data-scrubbing');
  }
  function endScrub(event){
    const gesture=scrubGesture;
    if(gesture?.pointer!==event.pointerId) return;
    requestAnimationFrame(()=>{
      if(scrubGesture!==gesture) return;
      clearScrub();
      if(event.type==='pointercancel') offset=gesture.from;
      finishSeek(gesture.resume);
    });
  }
  async function start(scroll=true){
    if(!active||exportJob)return;
    exportPreview.pause();
    if(scroll)find('.kc-player').scrollIntoView({block:'start',behavior:'auto'});
    if(offset>=story.duration-.01)offset=0;
    const token=++attempt;status.textContent='正在准备音乐…';
    try{
      if(!context){context=new AudioContext();gain=context.createGain();gain.gain.value=muted?0:.65;gain.connect(context.destination);}
      await context.resume();
      if(!bufferPromise)bufferPromise=fetch(media.src).then(response=>{if(!response.ok)throw new Error('Audio unavailable');return response.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes)).catch(error=>{bufferPromise=null;throw error;});
      const buffer=await bufferPromise;
      if(token!==attempt||!active)return;
      beginSource(buffer);status.textContent='正在播放 · 鼓点与画面同步推进';sync();
    }catch(error){
      if(token!==attempt)return;
      playing=false;stopSource();sync();status.textContent='音乐暂时无法播放，请重试；仍可拖动进度查看画面。';
    }
  }
  play.addEventListener('click',()=>playing?pause():start());
  find('.kc-launch').addEventListener('click',()=>playing?pause():start());
  find('.kc-restart').addEventListener('click',()=>{pause();offset=0;start();});
  find('.kc-mute').addEventListener('click',()=>{muted=!muted;if(gain)gain.gain.value=muted?0:.65;find('.kc-mute').textContent=muted?'开启声音':'静音';find('.kc-mute').setAttribute('aria-pressed',String(muted));});
  seek.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0||exportJob) return;
    scrubGesture={pointer:event.pointerId,from:position(),resume:playing};
    seekControl.setAttribute('data-scrubbing','');
    pause();
  });
  window.addEventListener('pointerup',endScrub);
  window.addEventListener('pointercancel',endScrub);
  seek.addEventListener('input',()=>{
    const value=Number(seek.value);
    if(scrubGesture) {offset=value;render();}
    else seekTo(value);
  });
  seek.addEventListener('keydown',event=>{
    const index=candleChapterAt(story,Number(seek.value));
    let target;
    if(event.key==='Home') target=0;
    else if(event.key==='End') target=story.duration;
    else if(['ArrowLeft','ArrowDown'].includes(event.key)) target=story.chapters[index-1]?.at??0;
    else if(['ArrowRight','ArrowUp'].includes(event.key)) target=story.chapters[index+1]?.at??story.duration;
    else return;
    event.preventDefault();
    seekTo(target);
  });
  seekMarkers.addEventListener('click',event=>{
    const marker=event.target.closest('[data-seek-marker]');
    if(marker) seekTo(Number(marker.dataset.seekMarker));
  });
  paperToggle.addEventListener('change',()=>timeline.emit('set-paper-visibility',paperToggle.checked));
  timeline.on('paper-visibility',()=>{if(story.kind==='person')selectSubject(story.subject,true);});
  find('.kc-chapters').addEventListener('click',event=>{
    const button=event.target.closest('[data-chapter]');if(!button)return;
    seekTo(story.chapters[Number(button.dataset.chapter)].at+(playing ? .001 : .24));
  });
  function clearExportResult(){
    exportPreview.pause();exportPreview.removeAttribute('src');exportPreview.load();exportPreview.hidden=true;
    exportLink.hidden=true;exportLink.removeAttribute('href');
    if(videoURL){URL.revokeObjectURL(videoURL);videoURL=null;}
  }
  function setExportBusy(busy){
    root.querySelectorAll('.kc-play,.kc-launch,.kc-restart,.kc-mute,.kc-seek,#kc-all-papers,[data-chapter],[data-seek-marker]').forEach(control=>{control.disabled=busy;});
    exportButton.disabled=busy||!exportSupported;find('.kc-export-cancel').hidden=!busy;
    exportProgress.hidden=!busy;exportButton.textContent=busy?'正在导出…':'导出视频';
  }
  exportButton.addEventListener('click',async()=>{
    if(exportJob||!active||!exportSupported)return;
    clearScrub();pause();clearExportResult();
    const resumeAt=offset,recordedStory=story,recordedSeries=series;
    const job=new AbortController();exportJob=job;setExportBusy(true);exportProgress.value=0;
    exportStatus.textContent='正在准备头像、事件配图和音乐…';
    let exportContext,lastSecond=-1,rejectPreparation;
    const abortPreparation=()=>rejectPreparation(job.signal.reason);
    try{
      exportContext=new AudioContext();const ready=exportContext.resume();
      const cancelled=new Promise((resolve,reject)=>{rejectPreparation=reject;if(job.signal.aborted)abortPreparation();else job.signal.addEventListener('abort',abortPreparation,{once:true});});
      const [module]=await Promise.race([Promise.all([import(new URL('candles-export.mjs',new URL('./assets/',document.baseURI))),ready]),cancelled]);
      job.signal.removeEventListener('abort',abortPreparation);
      job.signal.throwIfAborted();
      const result=await module.recordCandleVideo({story:recordedStory,
        frameAt:time=>candleFrameAt(recordedStory,recordedSeries,time),paintChart,assets,icons:riverEventIcons,
        portrait:portraitURL(recordedStory.subjectRecord),audioURL:media.src,audioContext:exportContext,
        signal:job.signal,monitor:!muted,onProgress:time=>{
          exportTime=time;render();exportProgress.value=time/recordedStory.duration;
          if(Math.floor(time)!==lastSecond){lastSecond=Math.floor(time);exportStatus.textContent=`正在导出 ${recordedStory.subjectRecord.label}：${clock(time)} / ${clock(Math.ceil(recordedStory.duration))}（${Math.floor(time/recordedStory.duration*100)}%）· 请保持页面在前台`;
          }
        }});
      job.signal.throwIfAborted();
      videoURL=URL.createObjectURL(result.blob);exportLink.href=videoURL;exportLink.download=result.filename;
      exportLink.textContent='保存 '+(result.type.startsWith('video/mp4')?'MP4':'WebM')+' 视频';exportLink.hidden=false;
      exportPreview.src=videoURL;exportPreview.hidden=false;
      exportStatus.textContent=`已生成 ${recordedStory.subjectRecord.label} 的完整视频（${(result.blob.size/1048576).toFixed(1)} MB），可预览或保存。`;
    }catch(error){
      exportStatus.textContent=job.signal.aborted?(job.signal.reason?.message||'已取消导出。'):(/[\u3400-\u9fff]/.test(error.message)?error.message:'视频导出失败，请重试或换用新版浏览器。');
    }finally{
      job.signal.removeEventListener('abort',abortPreparation);
      if(exportContext&&exportContext.state!=='closed')await exportContext.close();
      exportJob=null;exportTime=null;if(story===recordedStory)offset=resumeAt;
      setExportBusy(false);current=-1;render();sync();
    }
  });
  find('.kc-export-cancel').addEventListener('click',()=>exportJob?.abort(new DOMException('已取消导出。','AbortError')));
  exportPreview.addEventListener('play',()=>{pause();});
  timeline.app.addEventListener('almanac:view',event=>{
    active=event.detail.page==='candles';
    if(!active){clearScrub();exportJob?.abort(new DOMException('已离开 K 线页面，导出已停止。','AbortError'));pause();if(frameHandle)cancelAnimationFrame(frameHandle);frameHandle=0;}
    else{if(event.detail.id)selectSubject(event.detail.id);queue();}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearScrub();exportJob?.abort(new DOMException('页面已切到后台，导出已停止，请保持页面在前台重试。','AbortError'));if(playing)pause();}});
  window.addEventListener('pagehide',()=>{exportJob?.abort(new DOMException('已离开页面。','AbortError'));if(videoURL)URL.revokeObjectURL(videoURL);});
  new ResizeObserver(()=>{if(active){current=-1;queue();}}).observe(canvas);
  active=almanacRoute().page==='candles';updateSubject();queue();
})();
