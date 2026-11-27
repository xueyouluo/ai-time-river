function candleSubjects(data){
  const index=careerIndex(data),people=new Map(data.people.map(person=>[person.id,person]));
  return [...data.people.map(record=>({record,kind:'person'})),...directoryInstitutions(data).map(record=>({record,kind:'organization'}))]
    .map(subject=>({...subject,count:buildRiverScope({subjectIds:[subject.record.id],events:data.events,people,...index,meta:data.meta}).nodes.length}))
    .filter(subject=>subject.count);
}

function buildRiverCandleStory(data,config){
  const people=new Map(data.people.map(person=>[person.id,person]));
  const index=careerIndex(data);
  const subjectId=config.subject??config.person;
  const subjectRecord=people.get(subjectId)??index.orgs.get(subjectId);
  if(!subjectRecord)throw new Error('Unknown river subject');
  const scope=buildRiverScope({subjectIds:[subjectId],events:data.events,people,
    orgs:index.orgs,branches:index.branches,spansFor:index.spansFor,meta:data.meta});
  const nodes=scope.nodes;
  if(!nodes.length)throw new Error('This subject has no visible river events');
  const cycleBeats=config.beatTimes.length-1,loopStart=config.beatTimes[0],loopEnd=config.beatTimes.at(-1);
  const totalBeats=Math.ceil(nodes.length*8/16)*16;
  const period=loopEnd-loopStart,loops=Math.ceil(totalBeats/cycleBeats);
  const beatTimes=Array.from({length:totalBeats+1},(_,i)=>config.beatTimes[i%cycleBeats]+Math.floor(i/cycleBeats)*period);
  const duration=beatTimes.at(-1)+config.duration-config.beatTimes.at(-1);
  const quantum=4,packets=totalBeats/quantum;
  const units=nodes.map(()=>Math.floor(packets/nodes.length));
  let spare=packets-units.reduce((a,b)=>a+b,0);
  const gaps=nodes.map((node,i)=>({i,gap:Math.max(0,(nodes[i+1]?.time??node.time)-node.time)})).sort((a,b)=>b.gap-a.gap||a.i-b.i);
  for(let i=0;spare>0;i++,spare--)units[gaps[i%gaps.length].i]++;
  let beat=0,value=12;
  const chapters=nodes.map((node,i)=>{
    const record=node.record,emotion=eventEmotion(record);
    const direction={positive:1,negative:-1,neutral:0}[emotion.polarity];
    const delta=[0,6,16,36][emotion.intensity];
    value+=direction*(direction<0?Math.min(value*.68,delta):delta);
    const artwork=eventArtwork(record,node.change,node.change?index.rolesFor(node.change.person):[]);
    const stamp=emotion.intensity<2?'':/回任/.test(record.short)?'回任':/卸任|离任/.test(record.short)?'离任':artwork==='founding'?'创办':'转折';
    const chapter={eventId:record.id,record,date:record.date,dateLabel:eventDateLabel(record),calendarTime:node.time,
      title:eventDisplayTitle(record,people),label:eventActionLabel(record,people,subjectId),caption:record.summary,emotion,artwork,
      relations:eventRelations(record,{subjectId,people,...index}),
      beat,at:beatTimes[beat],value,stamp};
    beat+=units[i]*quantum;
    return chapter;
  });
  return {...config,subject:subjectId,subjectRecord,kind:people.has(subjectId)?'person':'organization',
    personRecord:people.get(subjectId),chapters,beatTimes,duration,loops,loopStart,loopEnd};
}

function candleChapterAt(story,time){
  return Math.max(0,story.chapters.findLastIndex(chapter=>chapter.at<=time+1e-7));
}

function buildCandleSeries(story){
  const bars=[];
  // A two-beat candle keeps the market moving between the sourced key events.
  // Small consolidation closes are editorial values, never extra historical events.
  for(let beat=0;beat<story.beatTimes.length-1;beat+=2){
    const start=story.beatTimes[beat];
    const chapterIndex=candleChapterAt(story,start),chapter=story.chapters[chapterIndex];
    const key=chapter.beat===beat;
    const offset=(beat-chapter.beat)/2;
    const seed=[...chapter.eventId].reduce((n,char)=>(n*31+char.charCodeAt(0))>>>0,7);
    const noise=n=>{const wave=Math.sin(seed*.017+n*12.9898)*43758.5453;return (wave-Math.floor(wave))*2-1;};
    const volatility=1.15+chapter.emotion.intensity*.52;
    const drift=Math.sin(offset*1.7+seed)*volatility+noise(offset)*volatility*.8;
    const open=bars.at(-1)?.close??12;
    const close=key?chapter.value:Math.max(chapter.value*.45,Math.max(open-4.5,Math.min(open+4.5,chapter.value+drift)));
    const wick=.35+Math.abs(noise(offset+73))*volatility*1.5+Math.abs(close-open)*.08;
    bars.push({index:bars.length,chapterIndex,eventId:chapter.eventId,key,
      start,end:beat+2>=story.beatTimes.length-1?story.duration:story.beatTimes[beat+2],
      open,close,high:Math.max(open,close)+wick,low:Math.max(.01,Math.min(open,close)-wick*(.3+Math.abs(noise(offset+137))))});
  }
  return bars;
}

function candleFrameAt(story,series,time){
  const clamped=Math.max(0,Math.min(story.duration,time));
  const index=candleChapterAt(story,clamped);
  const bars=series.filter(bar=>bar.start<=clamped).map(bar=>{
    const progress=clamped+1e-7>=bar.end?1:Math.max(0,(clamped-bar.start)/(bar.end-bar.start));
    const attack=bar.key?1-(1-Math.min(1,progress/.19))**3:progress;
    // Live quotes continue between beats, returning exactly to the authored close.
    const envelope=4*progress*(1-progress);
    const tick=envelope*(Math.sin(progress*Math.PI*6)*.48+Math.sin(progress*Math.PI*14)*.19);
    const close=bar.open+(bar.close-bar.open)*attack+tick;
    const wickProgress=bar.key?Math.min(1,progress/.22):progress;
    return {...bar,close,high:Math.max(bar.open,close)+(bar.high-Math.max(bar.open,bar.close))*wickProgress,
      low:Math.min(bar.open,close)-(Math.min(bar.open,bar.close)-bar.low)*wickProgress,progress};
  });
  const chapter=story.chapters[index],next=story.chapters[index+1],end=next?.at??story.duration;
  const beatIndex=story.beatTimes.findLastIndex(at=>at<=clamped);
  const beatAt=story.beatTimes[beatIndex]??0,nextBeat=story.beatTimes[beatIndex+1]??story.duration;
  return {time:clamped,index,bars,chapterProgress:Math.max(0,Math.min(1,(clamped-chapter.at)/(end-chapter.at))),
    beat:Math.max(0,beatIndex+(clamped-beatAt)/Math.max(.001,nextBeat-beatAt)),
    pulse:beatIndex<0?0:Math.max(0,1-(clamped-beatAt)/.1),
    impact:Math.max(0,1-(clamped-chapter.at)/.28)};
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
    const low=Math.min(...visible.map(bar=>bar.low)),high=Math.max(...visible.map(bar=>bar.high));
    const span=Math.max(25,high-low),padding=span*.18;
    return {low:low-padding,high:low+span+padding};
  }
  const previous=bounds(Math.max(0,index-1)),target=bounds(index);
  const t=Math.max(0,Math.min(1,(frame.time-series[index].start)/.22)),ease=t*t*(3-2*t);
  const view={low:previous.low+(target.low-previous.low)*ease,high:previous.high+(target.high-previous.high)*ease};
  // The camera moves throughout each candle rather than jumping on a new event.
  const flow=latest?latest.progress:0;
  view.end=Math.max(5,index+1+flow);view.start=Math.max(0,view.end-9);
  const overview=Math.max(0,Math.min(1,(frame.time-(story.duration-1.4))/1.1));
  view.start*=1-overview;
  view.end+=(series.length-view.end)*overview;
  const low=Math.min(...series.map(bar=>bar.low)),high=Math.max(...series.map(bar=>bar.high)),padding=(high-low)*.18;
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
  const subjects=candleSubjects(data);
  const initial=almanacRoute().id;
  let story=buildRiverCandleStory(data,{...config,subject:subjects.some(s=>s.record.id===initial)?initial:config.person});
  const records=new Map(data.events.map(record=>[record.id,record]));
  let series=buildCandleSeries(story);
  const find=selector=>root.querySelector(selector);
  const media=find('.kc-audio'),canvas=find('canvas');
  const play=find('.kc-play'),seek=find('.kc-seek'),status=find('.kc-player-status');
  seek.max=String(story.duration);
  media.src='./assets/'+story.clip;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let person=story.subjectRecord;
  const clock=time=>`${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}`;
  let frameHandle=0,current=-1,attempt=0,active=false;
  let context,gain,bufferPromise,source,playing=false,offset=0,startedAt=0,muted=false;
  let exportJob=null,exportTime=null,videoURL=null;
  const exportButton=find('.kc-export-start'),exportStatus=find('.kc-export-status');
  const exportPreview=find('.kc-export-preview'),exportLink=find('.kc-export-download'),exportProgress=find('.kc-export-progress');
  const exportSupported=typeof MediaRecorder!=='undefined'&&typeof canvas.captureStream==='function'&&typeof AudioContext!=='undefined';
  const position=()=>exportTime??Math.min(story.duration,offset+(playing?context.currentTime-startedAt:0));
  const selector=find('.kc-subject'),search=find('.kc-search');
  function fillSubjects(){
    const query=search.value.trim().toLocaleLowerCase();
    const matches=subjects.filter(s=>(s.record.name+' '+s.record.label).toLocaleLowerCase().includes(query));
    // Keep the current subject selected until the user explicitly chooses another.
    const visible=matches.some(s=>s.record.id===story.subject)?matches:[subjects.find(s=>s.record.id===story.subject),...matches];
    selector.innerHTML=['person','organization'].map(kind=>`<optgroup label="${kind==='person'?'人物':'机构'}">${visible.filter(s=>s.kind===kind).map(s=>`<option value="${safeText(s.record.id)}" ${s.record.id===story.subject?'selected':''}>${safeText(s.record.name)} · ${s.count} 条事件</option>`).join('')}</optgroup>`).join('');
    find('.kc-picker-status').textContent=query?(matches.length?`找到 ${matches.length} 个对象，请在下方选择。`:'没有匹配结果；当前观看对象保持不变。'):`${subjects.filter(s=>s.kind==='person').length} 位人物 · ${subjects.filter(s=>s.kind==='organization').length} 家机构`;
  }
  function updateSubject(){
    person=story.subjectRecord;
    const kind=story.kind==='person'?'人物':'机构';
    seek.max=String(story.duration);
    find('.kc-person h2').textContent=person.label;
    find('.kc-person p').textContent=person.name.split(' · ').at(-1).toUpperCase();
    find('.kc-person img').src=portraitURL(person);find('.kc-person img').alt=person.label;
    find('.kc-person-tag').textContent=kind+'走势';
    find('.kc-screen').setAttribute('aria-label',person.label+'经历 K 线演示');
    find('.kc-chart-watermark').textContent=person.label.slice(0,2);
    find('.kc-source-count').textContent=`与时光之河共用 ${story.chapters.length} 条${kind}事件 · 原始日期与情绪共用`;
    find('.kc-profile-link').href='#directory/'+person.id;
    find('.kc-profile-link').textContent='查看'+person.label+'完整档案 ↗';
    find('.kc-river-profile').href='#time-river/'+person.id;
    find('.kc-first-date').textContent=story.chapters[0].dateLabel.text;
    find('.kc-last-date').textContent=story.chapters.at(-1).dateLabel.text;
    find('.kc-track-length').textContent=`中段鼓点 · ${clock(Math.ceil(story.duration))}${story.loops>1?' · 随事件数量循环延长':''}`;
    find('.kc-chapters').innerHTML=story.chapters.map((chapter,i)=>`<li><button type="button" data-chapter="${i}" aria-current="${i===0}"><span>${String(i+1).padStart(2,'0')}</span><div><b>${safeText(chapter.title)}</b><small>${safeText(chapter.dateLabel.text)} · ${clock(chapter.at)}</small></div></button></li>`).join('');
    find('.kc-chapters').scrollTop=0;current=-1;fillSubjects();render();
    if(!exportJob)exportStatus.textContent=exportSupported?`1080 × 1920 竖屏 · 含配乐 · 完整导出约 ${clock(Math.ceil(story.duration))}`:'当前浏览器暂不支持视频导出，请使用新版浏览器。';
    exportButton.disabled=!exportSupported;
  }
  function selectSubject(id){
    if(id===story.subject||!subjects.some(s=>s.record.id===id))return;
    exportJob?.abort(new DOMException('已切换观看对象，导出已停止。','AbortError'));exportTime=null;clearExportResult();
    pause();offset=0;story=buildRiverCandleStory(data,{...config,subject:id});series=buildCandleSeries(story);
    updateSubject();sync();status.textContent='已切换至'+person.label+' · 点击播放开始。';
  }
  search.addEventListener('input',fillSubjects);
  selector.addEventListener('change',()=>{
    selectSubject(selector.value);
    try{history.replaceState(null,'','#candles/'+story.subject);}catch{}
  });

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
    const x=i=>left+(i-view.start+.5)/(view.end-view.start+1)*(right-left);
    const y=value=>bottom-(value-view.low)/(view.high-view.low)*(bottom-top);
    ctx.lineWidth=.6;ctx.strokeStyle='#d7d7bd16';
    for(const value of priceTicks){const yy=y(value);ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();}
    for(let i=Math.ceil(view.start);i<=Math.ceil(view.end);i++){const xx=x(i);if(xx>right)continue;ctx.beginPath();ctx.moveTo(xx,top);ctx.lineTo(xx,bottom);ctx.stroke();}
    const latest=frame.bars.at(-1);if(!latest)return;
    const barWidth=Math.min(48,(right-left)/(view.end-view.start+1)*.64);
    const up=latest.close>=latest.open;
    const color=up?'#fa796c':'#61c7a9',tone=up?'250,121,108':'97,199,169';
    const impact=reduced?0:frame.impact;
    ctx.save();ctx.beginPath();ctx.rect(left,top-12,right-left,bottom-top+13);ctx.clip();
    const glow=ctx.createLinearGradient(0,top,0,bottom);
    glow.addColorStop(0,`rgba(${tone},${.012+impact*.05})`);glow.addColorStop(.5,`rgba(${tone},${.025+impact*.13+frame.pulse*.025})`);glow.addColorStop(1,`rgba(${tone},${.012+impact*.035})`);
    ctx.fillStyle=glow;ctx.fillRect(x(latest.index)-barWidth*1.1,top,barWidth*2.2,bottom-top);
    for(const [window,color] of [[3,'#c5b585'],[7,'#708dab']]){
      ctx.beginPath();let begun=false;ctx.strokeStyle=color;ctx.lineWidth=.9;
      for(const bar of frame.bars){
        if(bar.index<window-1||bar.index<view.start-1)continue;
        const recent=frame.bars.slice(Math.max(0,bar.index-window+1),bar.index+1);
        const mean=recent.reduce((sum,item)=>sum+item.close,0)/recent.length;
        if(!begun){ctx.moveTo(x(bar.index),y(mean));begun=true;}else ctx.lineTo(x(bar.index),y(mean));
      }
      ctx.globalAlpha=.75;ctx.stroke();ctx.globalAlpha=1;
    }
    for(const bar of frame.bars){
      if(bar.index<view.start-1)continue;
      const xx=x(bar.index),rising=bar.close>=bar.open,c=rising?'#fa796c':'#61c7a9';
      ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=Math.max(1,barWidth*.045);
      ctx.shadowColor=c;ctx.shadowBlur=bar.index===latest.index?impact*10+(reduced?0:frame.pulse*3):0;
      ctx.beginPath();ctx.moveTo(xx,y(bar.high));ctx.lineTo(xx,y(bar.low));ctx.stroke();
      const high=Math.min(y(bar.open),y(bar.close)),h=Math.max(1.5,Math.abs(y(bar.open)-y(bar.close)));
      if(rising){ctx.globalAlpha=.13+(bar.index===latest.index?impact*.55:0);ctx.fillRect(xx-barWidth/2,high,barWidth,h);ctx.globalAlpha=1;ctx.strokeRect(xx-barWidth/2,high,barWidth,h);}
      else ctx.fillRect(xx-barWidth/2,high,barWidth,h);
    }
    ctx.shadowBlur=0;ctx.restore();
    const xx=x(latest.index),yy=y(latest.close);
    ctx.strokeStyle=`rgba(${tone},.55)`;ctx.setLineDash([3,4]);ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(xx,yy,2+(reduced?0:frame.pulse),0,Math.PI*2);ctx.fill();
    // An event label belongs to the candle that the beat has just triggered.
    const chapter=story.chapters[frame.index],record=records.get(chapter.eventId);
    const keyBar=frame.bars.find(bar=>bar.key&&bar.chapterIndex===frame.index)||latest;
    const keyUp=series[keyBar.index].close>=keyBar.open;
    const cardDown=chapter.emotion.polarity==='negative'||!keyUp;
    const keyColor=cardDown?'#61c7a9':'#fa796c';
    const keyX=x(keyBar.index),keyTone=cardDown?'97,199,169':'250,121,108';
    const relation=chapter.relations,relationAge=frame.time-chapter.at;
    // A separate overlay identifies explicit connections without recoloring sentiment.
    if(relation.kind&&!reduced&&relationAge>=0&&relationAge<.8){
      const progress=relationAge/.8,cy=y(keyBar.close),radius=12+progress*43;
      ctx.save();ctx.beginPath();ctx.rect(left,5,right-left,bottom-5);ctx.clip();
      ctx.globalAlpha=(1-progress)*.85;ctx.lineWidth=1.4;
      const colors=relation.kind==='mixed'?['#c5a2ff','#6fd6dd']:[relation.color,relation.color];
      for(const [i,side] of [-1,1].entries()){
        ctx.strokeStyle=colors[i];ctx.shadowColor=colors[i];ctx.shadowBlur=9;
        const start=keyX+side*(20+(1-progress)*75);
        ctx.beginPath();ctx.moveTo(start,cy-26);ctx.quadraticCurveTo(start,cy,keyX,cy);ctx.stroke();
        const r=radius+i*7;ctx.beginPath();
        if(relation.kind==='organization'||relation.kind==='mixed'&&i){
          ctx.moveTo(keyX,cy-r);ctx.lineTo(keyX+r,cy);ctx.lineTo(keyX,cy+r);ctx.lineTo(keyX-r,cy);ctx.closePath();
        }else ctx.arc(keyX,cy,r,0,Math.PI*2);
        ctx.stroke();
        ctx.fillStyle=colors[i];ctx.fillRect(start-2,cy-28,4,4);
      }
      ctx.restore();
    }
    const font=Math.max(12,Math.min(16,width*.039)),dateFont=Math.max(9,Math.min(11,width*.027));
    const padding=9,iconSize=font*1.4,gap=7,lineHeight=Math.ceil(font*1.35),dateHeight=Math.ceil(dateFont*1.4);
    ctx.font=`600 ${font}px 'PingFang SC',sans-serif`;
    const textLimit=Math.max(60,(right-left)*.88-padding*2-iconSize-gap);
    const lines=[];let line='';
    const words=chapter.label.match(/[A-Za-z0-9][A-Za-z0-9._/+’-]*|./gu)||[];
    for(const word of words.flatMap(word=>ctx.measureText(word).width>textLimit?Array.from(word):[word])){
      if(line&&ctx.measureText((line+word).trimEnd()).width>textLimit){lines.push(line.trimEnd());line=word.trimStart();}
      else line+=word;
    }
    if(line)lines.push(line);
    const relationHeight=relation.kind?dateHeight+5:0;
    const maxLines=Math.max(1,Math.min(3,Math.floor((bottom-9-padding*2-4-dateHeight-relationHeight)/lineHeight)));
    if(lines.length>maxLines){
      lines.length=maxLines;
      while(lines.at(-1)&&ctx.measureText(lines.at(-1)+'…').width>textLimit)lines[maxLines-1]=lines.at(-1).slice(0,-1);
      lines[maxLines-1]+='…';
    }
    const titleWidth=Math.max(...lines.map(text=>ctx.measureText(text).width));
    ctx.font=`${dateFont}px Menlo,monospace`;
    const contentWidth=Math.max(titleWidth,ctx.measureText(record.date).width);
    const boxWidth=padding*2+iconSize+gap+contentWidth;
    const boxHeight=padding*2+lines.length*lineHeight+4+dateHeight+relationHeight;
    const placement=candleCalloutLayout({left,right,top:5,bottom:bottom-4,width:boxWidth,height:boxHeight,
      x:keyX,high:y(keyBar.high),low:y(keyBar.low),preferAbove:keyUp});
    const {boxX,boxY,above,pointerX,baseY,tipY}=placement;
    ctx.save();ctx.textBaseline='top';ctx.textAlign='left';
    ctx.fillStyle='#0a1018ee';ctx.fillRect(boxX,boxY,boxWidth,boxHeight);
    ctx.strokeStyle=`rgba(${keyTone},.6)`;ctx.strokeRect(boxX,boxY,boxWidth,boxHeight);
    ctx.fillStyle=keyColor;ctx.fillRect(boxX,above?boxY+boxHeight-2:boxY,boxWidth,2);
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
    ctx.fillStyle='#081014';ctx.font=`600 ${quoteFont}px Menlo,monospace`;ctx.fillText(latest.close.toFixed(2),width-5,quoteY);
    ctx.restore();
    ctx.font=`${Math.max(8,width*.023)}px Menlo,monospace`;ctx.textAlign='center';ctx.fillStyle='#8c908f';
    let labelX=-Infinity,lastYear='';
    for(const bar of frame.bars){
      if(!bar.key||bar.index<view.start||bar.index>view.end)continue;
      const year=records.get(bar.eventId).date.slice(0,4),xx=x(bar.index);
      if(year!==lastYear&&xx-labelX>ctx.measureText(year).width+7){ctx.fillText(year,xx,height-6);labelX=xx;lastYear=year;}
    }
    if(!surface)canvas.setAttribute('aria-label',`${chapter.label}，${record.date}。当前示意值 ${latest.close.toFixed(2)}，数轴范围 ${view.low.toFixed(2)} 至 ${view.high.toFixed(2)}。走势为叙事示意。`);
  }

  function render(){
    const time=position();
    const frame=candleFrameAt(story,series,time),chapter=story.chapters[frame.index];
    if(current!==frame.index){
      current=frame.index;
      const record=records.get(chapter.eventId);
      const [symbol,kind]=riverEventIcons[chapter.artwork]||riverEventIcons.research;
      find('.kc-event-icon').textContent=symbol;find('.kc-event-icon').title=kind;
      const artwork=find('.kc-event-artwork');artwork.src=assets[chapter.artwork];artwork.dataset.artwork=chapter.artwork;
      find('.kc-year').textContent=chapter.dateLabel.text;
      find('.kc-phase').textContent=chapter.label;
      const hit=find('.kc-hit');hit.textContent=chapter.stamp||'';
      hit.style.color=chapter.value>=(story.chapters[frame.index-1]?.value??12)?'#fa796c':'#61c7a9';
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
      find('.kc-evidence p').textContent=record.summary;
      for(const selector of ['.kc-current-relations','.kc-evidence-relations']){
        const strip=find(selector);strip.innerHTML=eventRelationsHTML(chapter.relations);
        strip.dataset.kind=chapter.relations.kind;strip.hidden=!chapter.relations.kind;
      }
      find('.kc-source-links').innerHTML=record.sourceIds.map(id=>{
        const source=data.sources[id];
        return `<a href="${safeText(source.url)}" title="${safeText(source.title)}" target="_blank" rel="noopener noreferrer">${safeText(source.publisher)} ↗</a>`;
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
    }
    find('.kc-current-line').style.transform=`scaleX(${1-frame.chapterProgress})`;
    const last=frame.bars.at(-1),quote=find('.kc-quote');
    quote.textContent=(last?.close??12).toFixed(2);
    quote.style.color=!last||last.close>=last.open?'#fa796c':'#61c7a9';
    const first=story.chapters[0].calendarTime,lastTime=story.chapters.at(-1).calendarTime;
    const nextTime=story.chapters[frame.index+1]?.calendarTime??chapter.calendarTime;
    const calendar=chapter.calendarTime+(nextTime-chapter.calendarTime)*frame.chapterProgress;
    find('.kc-calendar-track i').style.width=`${Math.max(0,Math.min(1,(calendar-first)/Math.max(1,lastTime-first)))*100}%`;
    const age=frame.time-chapter.at,hit=find('.kc-hit');
    hit.style.opacity=String(reduced||!chapter.stamp?0:Math.max(0,Math.min(1,age/.06,1-(age-.25)/.6)));
    hit.style.transform=`translate(-50%,-50%) scale(${1+Math.max(0,1-age/.25)*.12})`;
    find('.kc-clock').textContent=`${clock(frame.time>=story.duration?Math.ceil(story.duration):frame.time)} / ${clock(Math.ceil(story.duration))}`;
    seek.value=String(frame.time);
    seek.setAttribute('aria-valuetext',`${clock(frame.time)}，${chapter.label}`);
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
    render();if(wasPlaying&&offset<story.duration)start(false);
    else {sync();status.textContent='已定位 · 点击播放继续观看。';}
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
  seek.addEventListener('input',()=>seekTo(Number(seek.value)));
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
    root.querySelectorAll('.kc-subject,.kc-search,.kc-play,.kc-launch,.kc-restart,.kc-mute,.kc-seek,[data-chapter]').forEach(control=>{control.disabled=busy;});
    exportButton.disabled=busy||!exportSupported;find('.kc-export-cancel').hidden=!busy;
    exportProgress.hidden=!busy;exportButton.textContent=busy?'正在导出…':'导出视频';
  }
  exportButton.addEventListener('click',async()=>{
    if(exportJob||!active||!exportSupported)return;
    pause();clearExportResult();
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
    if(!active){exportJob?.abort(new DOMException('已离开 K 线页面，导出已停止。','AbortError'));pause();if(frameHandle)cancelAnimationFrame(frameHandle);frameHandle=0;}
    else{if(event.detail.id)selectSubject(event.detail.id);queue();}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){exportJob?.abort(new DOMException('页面已切到后台，导出已停止，请保持页面在前台重试。','AbortError'));if(playing)pause();}});
  window.addEventListener('pagehide',()=>{exportJob?.abort(new DOMException('已离开页面。','AbortError'));if(videoURL)URL.revokeObjectURL(videoURL);});
  new ResizeObserver(()=>{if(active){current=-1;queue();}}).observe(canvas);
  active=almanacRoute().page==='candles';updateSubject();queue();
})();
