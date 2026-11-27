export function riverBeatTime(timing,index){
  const count=timing.beatTimes.length-1,period=timing.beatTimes.at(-1)-timing.beatTimes[0];
  return timing.beatTimes[index%count]+Math.floor(index/count)*period;
}

export function buildRiverBeatProjection(scope,timing){
  const nodes=scope.nodes;
  if(!nodes.length)throw new Error('当前筛选没有可播放的事件。');
  const cues=nodes.map((node,i)=>({node,at:riverBeatTime(timing,i*8)*1000}));
  const duration=riverBeatTime(timing,nodes.length*8)*1000+280;
  const offsets=new Map(cues.map(cue=>[cue.node.record.id,cue.at]));
  const unique=cues.filter((cue,i)=>!i||cue.node.time!==cues[i-1].node.time);
  const interval=(riverBeatTime(timing,8)-riverBeatTime(timing,0))*1000,year=365.25*86400000;
  function interpolate(value,items,from,to,fallback){
    let low=0,high=items.length;
    while(low<high){const mid=(low+high)>>>1;if(from(items[mid])<=value)low=mid+1;else high=mid;}
    const i=Math.max(0,Math.min(items.length-2,low-1)),a=items[i],b=items[i+1];
    if(!b)return to(a)+(value-from(a))*fallback;
    return to(a)+(value-from(a))*(to(b)-to(a))/(from(b)-from(a));
  }
  const fromDate=cue=>cue.node.time,toDate=fromDate,fromOffset=cue=>cue.at,toOffset=fromOffset;
  const indexAt=offset=>{
    let low=0,high=cues.length;
    while(low<high){const mid=(low+high)>>>1;if(cues[mid].at<=offset+.001)low=mid+1;else high=mid;}
    return Math.max(0,low-1);
  };
  const projection={beatMode:true,start:scope.start,end:scope.end,cues,duration,indexAt,
    densityFor:(width,zoom)=>Math.max(240,(width-(width<620?126:154)-20)*({year:.8,month:1,day:1.2}[zoom]||1))/(riverBeatTime(timing,8)-riverBeatTime(timing,0))/1000,
    eventOffset:(id,time)=>offsets.get(id)??projection.offsetAtDate(time),
    offsetAtDate:time=>interpolate(time,unique,fromDate,toOffset,interval/year),
    dateAtOffset:offset=>Math.max(nodes[0].time,Math.min(nodes.at(-1).time,interpolate(offset,cues,fromOffset,toDate,year/interval))),
    startAt:(time,id)=>offsets.get(id)??Math.max(0,Math.min(duration,projection.offsetAtDate(time))),
  };
  return projection;
}

export function createRiverBeatPlayer({timeline,getScope,timing,onProjection,onPulse,onEvent,onState}){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let context,buffer,source,projection,offset=0,startedAt=0,mode=false,playing=false,busy=false,token=0,raf=0,lastIndex=-1;
  const current=()=>Math.min(projection?.duration??0,offset+(playing?(context.currentTime-startedAt)*1000:0));
  const state=message=>{timeline.beatMode=mode;onState({mode,playing,busy,message});};
  function stopSource(){if(source){try{source.stop();}catch{}source.disconnect();source=null;}cancelAnimationFrame(raf);raf=0;}
  function pause(){
    if(!mode)return;
    token++;offset=current();playing=false;busy=false;stopSource();context?.suspend().catch(()=>{});onPulse(0,0,null);
    state('鼓点已暂停 · 点击播放继续');
  }
  function stop(message=''){
    if(!mode&&!busy&&!context&&!message)return;
    token++;playing=false;busy=false;mode=false;stopSource();
    if(context&&context.state!=='closed')context.close().catch(()=>{});
    context=null;onPulse(0,0,null);timeline.flowOffset=null;onProjection(null);state(message);
  }
  function draw(){
    if(!playing)return;
    const time=current(),index=projection.indexAt(time),cue=projection.cues[index];
    if(!motion.matches||index!==lastIndex)timeline.emit('beat-position',{time:motion.matches?cue.node.time:projection.dateAtOffset(time),recordId:cue.node.record.id,flowOffset:motion.matches?cue.at:time});
    let beat=Math.max(0,Math.floor(time/(timing.beatTimes.at(-1)-timing.beatTimes[0])/1000)*(timing.beatTimes.length-1));
    while(riverBeatTime(timing,beat+1)*1000<=time)beat++;
    while(beat&&riverBeatTime(timing,beat)*1000>time)beat--;
    const pulse=Math.max(0,Math.min(1,1-(time-riverBeatTime(timing,beat)*1000)/130));
    onPulse(motion.matches?0:pulse*(beat%4===0?1:.35),motion.matches?0:Math.max(0,Math.min(1,1-(time-cue.at)/700)),cue.node.record.id);
    if(index!==lastIndex){lastIndex=index;onEvent(cue.node);state(`鼓点播放 · ${index+1} / ${projection.cues.length} · Two-Note Drive`);}
    if(time>=projection.duration){pause();offset=projection.duration;state('鼓点播放结束 · 点击播放重看');return;}
    raf=requestAnimationFrame(draw);
  }
  async function play(){
    if(!mode||busy||playing)return;
    const attempt=++token;busy=true;state('正在准备鼓点音乐…');
    try{
      context??=new AudioContext();await context.resume();
      const activeContext=context;
      if(!buffer){const response=await fetch('./assets/'+timing.clip);if(!response.ok)throw new Error('音乐加载失败');const bytes=await response.arrayBuffer();if(attempt!==token)return;buffer=await activeContext.decodeAudioData(bytes);}
      if(attempt!==token||!mode)return;
      if(offset>=projection.duration-1){offset=0;lastIndex=-1;}
      source=context.createBufferSource();source.buffer=buffer;
      const gain=context.createGain();gain.gain.value=.4;source.connect(gain);gain.connect(context.destination);
      source.loop=true;source.loopStart=timing.beatTimes[0];source.loopEnd=timing.beatTimes.at(-1);
      const seconds=offset/1000,period=source.loopEnd-source.loopStart;
      const start=seconds<source.loopEnd?seconds:source.loopStart+(seconds-source.loopStart)%period;
      startedAt=context.currentTime;source.start(0,start,(projection.duration-offset)/1000);
      playing=true;busy=false;state(`鼓点播放 · ${projection.indexAt(offset)+1} / ${projection.cues.length} · Two-Note Drive`);draw();
    }catch(error){if(attempt===token)stop('鼓点音乐暂时无法播放，请再次点击重试。');}
  }
  async function toggleMode(initialContext){
    if(mode){stop();return;}
    timeline.emit('pause');
    try{
      projection=buildRiverBeatProjection(getScope(),timing);context=initialContext??new AudioContext();
      offset=projection.startAt(timeline.time??projection.start,timeline.recordId);lastIndex=-1;
      mode=true;timeline.beatMode=true;onProjection(projection);await play();
    }catch(error){stop(error.message||'当前事件暂时无法播放。');}
  }
  timeline.on('pause',()=>{if(mode)pause();});
  timeline.on('beat-pause',()=>{if(mode)pause();});
  timeline.on('seek',()=>{if(mode)stop();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode)pause();});
  return {toggleMode,stop,togglePlayback:()=>playing||busy?pause():play()};
}
