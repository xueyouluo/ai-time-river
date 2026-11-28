import test from 'node:test';
import assert from 'node:assert/strict';
import {candleVideoType,candleVideoFilename,wrapCandleVideoText,recordCandleVideo} from '../src/candles-export.mjs';

test('export prefers compatible MP4 and otherwise keeps an honest WebM extension',()=>{
  const supports=(...types)=>({isTypeSupported:type=>types.includes(type)});
  assert.equal(candleVideoType(supports('video/webm','video/mp4')),'video/mp4');
  assert.equal(candleVideoType(supports('video/webm;codecs=vp8,opus')),'video/webm;codecs=vp8,opus');
  assert.equal(candleVideoType({}),null);
  assert.equal(candleVideoFilename('黄仁勋','video/mp4;codecs=avc1'),'黄仁勋-经历K线-1080x1920.mp4');
  assert.equal(candleVideoFilename('A/B','video/webm'),'A-B-经历K线-1080x1920.webm');
  assert.throws(()=>candleVideoFilename('A','audio/mp4'));
});

test('portrait video text wraps by measured width without breaking Unicode characters',()=>{
  const measure=s=>Array.from(s).length*10;
  const text='求学🎓与研究经历';
  assert.equal(wrapCandleVideoText(text,measure,30).join(''),text);
  const limited=wrapCandleVideoText(text,measure,30,2);
  assert.equal(limited.length,2);assert(limited.at(-1).endsWith('…'));
  assert(limited.every(line=>measure(line)<=30));
});

test('mixed-language captions wrap whole English words, while oversized tokens still fit',()=>{
  const measure=s=>Array.from(s).length*10;
  const lines=wrapCandleVideoText('交付 DGX Spark',measure,70);
  assert.deepEqual(lines,['交付 DGX','Spark']);
  assert(wrapCandleVideoText('VeryLongModelIdentifier',measure,70).every(line=>measure(line)<=70));
});

function environment({failFetch=false,empty=false,failMp4=false}={}){
  const original=new Map(),state={tracks:[],frames:new Map(),nextFrame:0,texts:[]};
  const replace=(name,value)=>{original.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});};
  class Stream{
    constructor(){this.tracks=[];}
    addTrack(track){this.tracks.push(track);}
    getTracks(){return this.tracks;}
    getAudioTracks(){return this.tracks.filter(track=>track.kind==='audio');}
  }
  const track=kind=>{const item={kind,stopped:false,stop(){this.stopped=true;}};state.tracks.push(item);return item;};
  const ctx=new Proxy({measureText:text=>({width:Array.from(text).length*7}),fillText:text=>state.texts.push(text),createLinearGradient:()=>({addColorStop(){}})},
    {get:(target,key)=>key in target?target[key]:(()=>{})});
  const document={fonts:{ready:Promise.resolve()},createElement:()=>({width:0,height:0,getContext:()=>ctx,captureStream(fps){assert.equal(fps,30);const stream=new Stream();stream.addTrack(track('video'));return stream;}})};
  class Image{
    set src(value){queueMicrotask(()=>this.onload?.());}
  }
  class Recorder{
    static isTypeSupported(type){return type==='video/mp4'||failMp4&&type==='video/webm';}
    constructor(stream,options){if(failMp4&&options.mimeType==='video/mp4')throw new Error('Encoder unavailable');state.recorder=this;state.stream=stream;this.mimeType=options.mimeType;this.state='inactive';}
    start(){this.state='recording';}
    stop(){this.state='inactive';queueMicrotask(()=>{if(!empty)this.ondataavailable?.({data:new Blob(['encoded-data'])});this.onstop?.();});}
  }
  const audio={currentTime:0,state:'running',destination:{},resume:async()=>{},close:async()=>{audio.state='closed';},decodeAudioData:async()=>({}),
    createGain:()=>({gain:{value:1},connect(){}}),createMediaStreamDestination:()=>{const stream=new Stream();stream.addTrack(track('audio'));return {stream};},
    createBufferSource:()=>{const source={connect(){},disconnect(){state.disconnected=true;},start(...args){state.start=args;},stop(){state.sourceStopped=true;}};state.source=source;return source;}};
  replace('document',document);replace('Image',Image);replace('MediaRecorder',Recorder);
  replace('fetch',async()=>({ok:!failFetch,arrayBuffer:async()=>new ArrayBuffer(1)}));
  replace('requestAnimationFrame',callback=>{const id=++state.nextFrame;state.frames.set(id,callback);return id;});
  replace('cancelAnimationFrame',id=>state.frames.delete(id));
  const chapter={artwork:'study',label:'学习',title:'共同事件',caption:'共享摘要',date:'2020',dateLabel:{text:'2020'},calendarTime:1,at:0,emotion:{polarity:'positive',intensity:1},
    age:{text:'约 27 岁',title:'出生：1993；对应日期：2020'},affiliation:{label:'当时所在',text:'测试大学'}};
  const story={subjectRecord:{label:'测试人物',name:'测试人物'},kind:'person',chapters:[chapter],duration:2,loops:2,loopStart:.015,loopEnd:37.3876};
  const controller=new AbortController();
  const options={story,frameAt:time=>({time,index:0,bars:[],beat:time*2,chapterProgress:time/2,
    movingAverages:[{period:5,color:'#e4c678',value:12.34},{period:10,color:'#78bdc9',value:11.23},{period:20,color:'#ad94d6',value:null}]}),paintChart(){},
    assets:{study:'memory:study'},icons:{study:['📚','求学'],research:['🔬','研究']},portrait:'memory:portrait',audioURL:'memory:audio',
    signal:controller.signal,audioContext:audio,monitor:false};
  return {state,audio,options,controller,restore(){for(const [name,descriptor] of original){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}}};
}

async function prepared(state){for(let i=0;i<30&&!state.start;i++)await new Promise(resolve=>setImmediate(resolve));assert(state.start);}

test('complete export contains audio and video and waits for the final recorder data',async()=>{
  const env=environment();
  try{
    const work=recordCandleVideo(env.options);await prepared(env.state);
    assert.deepEqual(env.state.stream.getTracks().map(track=>track.kind),['video','audio']);
    assert.equal(env.state.source.loop,true);assert.equal(env.state.source.loopStart,.015);
    assert.equal(env.state.start[2],2);
    assert(env.state.texts.includes('学习'));
    assert(env.state.texts.includes('约 27 岁'));
    assert(env.state.texts.includes('当时所在'));assert(env.state.texts.includes('测试大学'));
    for(const value of ['MA5 12.34','MA10 11.23','MA20 —'])assert(env.state.texts.includes(value));
    assert(!env.state.texts.some(text=>/正面|负面|中性/.test(text)),'Editorial sentiment stays in data, not on the video');
    env.state.source.onended();
    const result=await work;
    assert.equal(await result.blob.text(),'encoded-data');assert(result.filename.endsWith('.mp4'));
    assert(env.state.tracks.every(track=>track.stopped));assert.equal(env.audio.state,'closed');assert(env.state.disconnected);
  }finally{env.restore();}
});

test('cancel rejects the partial video and releases audio, canvas tracks and animation',async()=>{
  const env=environment();
  try{
    const work=recordCandleVideo(env.options);const rejected=assert.rejects(work,{name:'AbortError'});
    await prepared(env.state);env.controller.abort(new DOMException('取消','AbortError'));await rejected;
    assert(env.state.tracks.every(track=>track.stopped));assert.equal(env.audio.state,'closed');assert.equal(env.state.frames.size,0);
  }finally{env.restore();}
});

test('a rejected MP4 encoder falls back to an available WebM encoder and filename',async()=>{
  const env=environment({failMp4:true});
  try{
    const work=recordCandleVideo(env.options);await prepared(env.state);env.state.source.onended();
    const result=await work;assert.equal(result.type,'video/webm');assert(result.filename.endsWith('.webm'));
  }finally{env.restore();}
});

test('asset failure and empty encoded output cannot be reported as a successful video',async()=>{
  for(const scenario of [{failFetch:true},{empty:true}]){
    const env=environment(scenario);
    try{
      const work=recordCandleVideo(env.options),rejected=assert.rejects(work,scenario.failFetch?/配乐加载失败/:/未生成有效视频/);
      if(!scenario.failFetch){await prepared(env.state);env.state.source.onended();}
      await rejected;assert.equal(env.audio.state,'closed');assert(env.state.tracks.every(track=>track.stopped));
    }finally{env.restore();}
  }
});

test('the closing export frame uses the recap label instead of the final event caption',async()=>{
  const env=environment();
  try{
    const original=env.options.frameAt;
    env.options.frameAt=time=>({...original(time),ending:time>=2?{title:'历程回望',subject:'测试人物',summary:'1 个公开事件',range:'2020—2020',caption:'每个转折，都有来处。'}:null});
    const work=recordCandleVideo(env.options);await prepared(env.state);
    env.state.texts.length=0;env.state.source.onended();await work;
    assert(env.state.texts.some(t=>t.includes('历程回望')));
    assert(env.state.texts.includes('每个转折，都有来处。'));
    assert(!env.state.texts.includes('学习'));assert(!env.state.texts.includes('共享摘要'));
  }finally{env.restore();}
});
