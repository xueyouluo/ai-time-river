const formats=[
  'video/mp4;codecs=avc1.424028,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4',
  'video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm',
];

export function candleVideoType(Recorder=globalThis.MediaRecorder){
  return formats.find(type=>Recorder?.isTypeSupported?.(type))??null;
}

export function candleVideoFilename(label,type){
  const extension=type.startsWith('video/mp4')?'mp4':type.startsWith('video/webm')?'webm':null;
  if(!extension)throw new Error('无法识别导出的视频格式。');
  return `${label.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-')}-经历K线-1080x1920.${extension}`;
}

export function wrapCandleVideoText(text,measure,width,limit=Infinity){
  const lines=[];let line='';
  const words=text.match(/[A-Za-z0-9][A-Za-z0-9._/+’-]*|./gu)||[];
  for(const word of words.flatMap(word=>measure(word)>width?Array.from(word):[word])){
    if(line&&measure((line+word).trimEnd())>width){lines.push(line.trimEnd());line=word.trimStart();}
    else line+=word;
  }
  if(line)lines.push(line);
  if(lines.length>limit){
    lines.length=limit;
    let last=lines.at(-1);
    while(last&&measure(last+'…')>width)last=Array.from(last).slice(0,-1).join('');
    lines[limit-1]=last+'…';
  }
  return lines;
}

function loadImage(url,signal){
  return new Promise((resolve,reject)=>{
    const img=new Image();img.crossOrigin='anonymous';
    const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);img.onload=img.onerror=null;};
    const abort=()=>{cleanup();reject(signal.reason);};
    const timer=setTimeout(()=>{cleanup();reject(new Error('事件配图加载超时，请重试。'));},20000);
    img.onload=()=>{cleanup();resolve(img);};
    img.onerror=()=>{cleanup();reject(new Error('事件配图加载失败，请重试。'));};
    signal.addEventListener('abort',abort,{once:true});
    if(signal.aborted)abort();else img.src=url;
  });
}

function createVideoPainter({canvas,chart,story,images,icons,portrait,paintChart}){
  const ctx=canvas.getContext('2d'),scale=canvas.width/540;
  const font="'PingFang SC','Microsoft YaHei',system-ui,sans-serif";
  const mono='Menlo,Consolas,monospace';
  function text(value,x,y,size=12,color='#d9d6cc',weight=400,align='left'){
    ctx.font=`${weight} ${size}px ${font}`;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(value,x,y);
  }
  function lines(value,x,y,width,size,lineHeight,limit,color,weight=400){
    ctx.font=`${weight} ${size}px ${font}`;
    const result=wrapCandleVideoText(value,s=>ctx.measureText(s).width,width,limit);
    result.forEach((value,i)=>text(value,x,y+i*lineHeight,size,color,weight));return result.length;
  }
  function rule(y){ctx.strokeStyle='#c5b99a30';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(32,y);ctx.lineTo(508,y);ctx.stroke();}
  function image(img,x,y,size,round=false){
    ctx.save();if(round){ctx.beginPath();ctx.arc(x+size/2,y+size/2,size/2,0,Math.PI*2);ctx.clip();}
    ctx.drawImage(img,x,y,size,size);ctx.restore();
  }
  return frame=>{
    ctx.setTransform(scale,0,0,scale,0,0);ctx.textBaseline='top';
    const background=ctx.createLinearGradient(0,0,540,960);
    background.addColorStop(0,'#15191e');background.addColorStop(.65,'#080d12');background.addColorStop(1,'#11181a');
    ctx.fillStyle=background;ctx.fillRect(0,0,540,960);
    const chapter=story.chapters[frame.index],last=frame.liveBar??frame.bars.at(-1);
    const rising=!last||last.close>=last.open,color=rising?'#fa796c':'#61c7a9';
    text('同一时代  /  经历 K 线',32,27,12,'#b4b1a7');text('VOL. 001',508,29,10,'#92918b',400,'right');rule(54);
    image(images.get(portrait),32,75,49,true);
    lines(story.subjectRecord.label,96,76,310,24,27,1,'#ece7db',650);
    lines(story.subjectRecord.name.split(' · ').at(-1).toUpperCase(),96,107,310,10,14,1,'#979a97');
    text(chapter.age?.text||(story.kind==='person'?'人物走势':'机构走势'),508,88,13,'#b4b1a7',400,'right');
    const ending=frame.ending;
    const affiliation=chapter.affiliation,dateSize=chapter.date.length===10?28:40;
    text(chapter.dateLabel.text,32,145,dateSize,'#efd29b',650);
    ctx.font=`650 ${dateSize}px ${font}`;
    const affiliationX=32+ctx.measureText(chapter.dateLabel.text).width+20;
    if(affiliation){
      text(affiliation.label,affiliationX,145,10,'#92978f');
      lines(affiliation.text,affiliationX,161,508-affiliationX,17,20,2,'#ded3b7',600);
    }
    lines(ending?ending.title+' · '+ending.summary:chapter.label,32,207,360,12,17,1,'#a3a69d');
    text((last?.close??12).toFixed(2),508,204,20,color,500,'right');
    rule(230);ctx.fillStyle='#d8bb79';ctx.fillRect(32,229,105,2);
    ctx.strokeStyle='#b8a16c';ctx.beginPath();ctx.moveTo(32,252);ctx.lineTo(32,240);ctx.lineTo(45,240);ctx.stroke();
    text('经历 K 线',40,244,11,'#d3ccb9');
    for(const [i,line] of (frame.movingAverages||[]).entries())
      text(`MA${line.period} ${line.value===null?'—':line.value.toFixed(2)}`,122+i*112,244,10,line.color);
    text(`${String(frame.index+1).padStart(2,'0')} / ${story.chapters.length}`,508,244,11,'#969a94',400,'right');
    const chartTop=266,chartHeight=378;
    paintChart(frame,{canvas:chart,width:488,height:chartHeight,ratio:scale});ctx.drawImage(chart,26,chartTop,488,chartHeight);
    const first=story.chapters[0],final=story.chapters.at(-1),next=story.chapters[frame.index+1];
    const calendar=chapter.calendarTime+((next?.calendarTime??chapter.calendarTime)-chapter.calendarTime)*frame.chapterProgress;
    const progress=Math.max(0,Math.min(1,(calendar-first.calendarTime)/Math.max(1,final.calendarTime-first.calendarTime)));
    text(first.dateLabel.text,32,655,10,'#b5b09d');text(final.dateLabel.text,508,655,10,'#b5b09d',400,'right');
    ctx.fillStyle='#c4bd9d33';ctx.fillRect(135,660,260,2);ctx.fillStyle='#e7c78e';ctx.fillRect(135,660,260*progress,2);
    const [symbol,kind]=icons[chapter.artwork]||icons.research;
    text(ending?'◇ '+ending.title:symbol+' '+kind,32,716,12,'#e7c78e');
    text(ending?ending.range:chapter.dateLabel.text,508,717,11,'#9c9d96',400,'right');
    image(images.get(ending?portrait:chapter.artwork),32,745,65);
    const count=lines(ending?ending.caption:chapter.label,112,745,396,17,23,2,'#ece7db',650);
    const relation=ending?null:chapter.relations;
    lines(ending?ending.subject+' · '+ending.summary+'，资料持续补充。':chapter.caption,112,745+count*23+8,396,12,18,relation?.kind?1:2,'#aeb0ad');
    if(relation?.kind){
      ctx.fillStyle=relation.color+'18';ctx.fillRect(32,819,476,18);
      lines((relation.kind==='people'?'◉ ':relation.kind==='mixed'?'◉ ◇ ':'◇ ')+relation.label+'  '+relation.entities.map(entity=>entity.label).join(' · '),
        38,821,464,10,14,1,relation.color,500);
    }
    ctx.fillStyle='#c5b99a30';ctx.fillRect(32,841,476,1);ctx.fillStyle='#e7c78e';ctx.fillRect(32,841,476*(1-frame.chapterProgress),1);
    if(ending){
      [['记录范围',ending.range],['公开资料',ending.summary+' · 持续补充'],['同一时代','经历 K 线']].forEach(([label,value],i)=>{
        text(label,32,858+i*23,10,'#938974');lines(value,132,856+i*23,376,11,16,1,'#dfd8cb');
      });
    }else story.chapters.slice(Math.max(0,frame.index-2),frame.index+1).reverse().forEach((item,i)=>{
      ctx.font=`10px ${mono}`;ctx.fillStyle='#938974';ctx.textAlign='left';ctx.fillText(item.dateLabel.text,32,858+i*23);
      lines(item.label,132,856+i*23,376,11,16,1,i?'#9a9e9c':'#dfd8cb');
    });
    rule(934);
    const perspective=chapter.perspective;
    const footer=!ending&&perspective?(story.kind==='person'?'人物':'机构')+'视角 · '+story.subjectRecord.label+' · '+(perspective.score>0?'正向':perspective.score<0?'负向':'中性')+' · 叙事示意':'一次转折，下一段历程。';
    lines(footer,32,946,390,9,12,1,'#8a8f90');
    for(let i=0;i<4;i++){ctx.fillStyle=i===Math.floor(frame.beat)%4?'#e7c78e':'#62645f';ctx.fillRect(447+i*8,949,4,i===Math.floor(frame.beat)%4?8:4);}
    text('BEAT',508,948,8,'#93968b',400,'right');
  };
}

// Only synthetic canvas and audio tracks are recorded. No screen, camera or mic capture.
export async function recordCandleVideo({story,frameAt,paintChart,assets,icons,portrait,audioURL,
  signal,onProgress=()=>{},monitor=true,audioContext=new AudioContext()}){
  let stream,source,recorder,raf=0,stopTimer=0;
  try{
    signal.throwIfAborted();
    const mimeType=candleVideoType();
    if(!mimeType)throw new Error('当前浏览器不支持视频导出，请使用新版 Chrome 或 Safari。');
    await audioContext.resume();
    const imageKeys=[...new Set(story.chapters.map(chapter=>chapter.artwork))];
    const [audio,entries]=await Promise.all([
      fetch(audioURL,{signal}).then(response=>{if(!response.ok)throw new Error('配乐加载失败，请重试。');return response.arrayBuffer();}).then(bytes=>audioContext.decodeAudioData(bytes)),
      Promise.all([...imageKeys.map(key=>loadImage(assets[key],signal).then(img=>[key,img])),loadImage(portrait,signal).then(img=>[portrait,img])]),
      document.fonts.ready,
    ]);
    signal.throwIfAborted();
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
    const chart=document.createElement('canvas');
    const paint=createVideoPainter({canvas,chart,story,images:new Map(entries),icons,portrait,paintChart});
    paint(frameAt(0));
    stream=canvas.captureStream(30);
    const destination=audioContext.createMediaStreamDestination(),volume=audioContext.createGain();
    volume.gain.value=.65;volume.connect(destination);
    if(monitor)volume.connect(audioContext.destination);
    for(const track of destination.stream.getAudioTracks())stream.addTrack(track);
    source=audioContext.createBufferSource();source.buffer=audio;source.connect(volume);
    source.loop=story.loops>1;source.loopStart=story.loopStart;source.loopEnd=story.loopEnd;
    for(const candidate of formats.filter(type=>MediaRecorder.isTypeSupported(type))){
      try{recorder=new MediaRecorder(stream,{mimeType:candidate,videoBitsPerSecond:6_000_000,audioBitsPerSecond:192_000});break;}catch{}
    }
    if(!recorder)throw new Error('当前浏览器的视频编码暂不可用，请换用新版浏览器重试。');
    return await new Promise((resolve,reject)=>{
      const chunks=[];let failure=null,stopping=false,settled=false,startedAt=0;
      const complete=()=>{
        if(settled)return;settled=true;clearTimeout(stopTimer);cancelAnimationFrame(raf);signal.removeEventListener('abort',abort);
        if(failure){reject(failure);return;}
        const type=recorder.mimeType||mimeType,blob=new Blob(chunks,{type});
        if(!blob.size){reject(new Error('未生成有效视频，请重试。'));return;}
        resolve({blob,filename:candleVideoFilename(story.subjectRecord.label,type),type});
      };
      const stop=error=>{
        if(error)failure=error;
        if(stopping)return;stopping=true;cancelAnimationFrame(raf);clearTimeout(stopTimer);
        try{source.stop();}catch{}
        if(recorder.state==='inactive'){complete();return;}
        try{recorder.stop();stopTimer=setTimeout(()=>{failure??=new Error('视频保存超时，请重试。');complete();},8000);}catch(error){failure=error;complete();}
      };
      const abort=()=>stop(signal.reason);
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
      recorder.onerror=()=>stop(new Error('视频编码失败，请重试或换用新版浏览器。'));
      recorder.onstop=complete;
      source.onended=()=>{
        if(stopping)return;
        try{paint(frameAt(story.duration));onProgress(story.duration);stopTimer=setTimeout(()=>stop(),100);}catch(error){stop(error);}
      };
      signal.addEventListener('abort',abort,{once:true});
      try{
        signal.throwIfAborted();recorder.start(1000);startedAt=audioContext.currentTime;
        source.start(startedAt,0,story.duration);
        const tick=()=>{
          if(stopping)return;
          try{
            const time=Math.min(story.duration,Math.max(0,audioContext.currentTime-startedAt));
            paint(frameAt(time));onProgress(time);
            if(time<story.duration)raf=requestAnimationFrame(tick);
          }catch(error){stop(error);}
        };
        tick();
      }catch(error){stop(error);}
    });
  }finally{
    clearTimeout(stopTimer);cancelAnimationFrame(raf);
    try{source?.stop();}catch{}
    source?.disconnect();
    if(recorder?.state==='recording')try{recorder.stop();}catch{}
    stream?.getTracks().forEach(track=>track.stop());
    if(audioContext.state!=='closed')await audioContext.close();
  }
}
