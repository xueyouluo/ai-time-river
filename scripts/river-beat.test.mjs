import test from 'node:test';
import assert from 'node:assert/strict';
import {riverBeatTime,buildRiverBeatProjection,createRiverBeatPlayer} from '../src/river/beat.mjs';
import {candleConfig as timing} from '../data/candles.mjs';

const scope=(dates=[1984,1984,1992,1993,2016])=>({start:Date.UTC(1980,0,1),end:Date.UTC(2026,10,26),
  nodes:dates.map((year,i)=>({time:Date.UTC(year,5,1),record:{id:'event-'+i,date:String(year)}}))});

test('every event keeps its sourced order and date while its cue falls on a measured downbeat',()=>{
  const source=scope(),before=JSON.stringify(source),projection=buildRiverBeatProjection(source,timing);
  assert.equal(JSON.stringify(source),before);
  for(const [i,cue] of projection.cues.entries()){
    assert.equal(cue.node,source.nodes[i]);assert.equal(cue.at,riverBeatTime(timing,i*8)*1000);
    assert.equal(projection.eventOffset(cue.node.record.id),cue.at);
    assert.equal(projection.indexAt(cue.at),i);
    if(i)assert.equal(projection.indexAt(cue.at-.01),i-1);
  }
  assert.notEqual(projection.cues[0].at,projection.cues[1].at,'Same-date facts must not collapse');
});

test('music loops preserve measured onset spacing without skipping dense event lists',()=>{
  const projection=buildRiverBeatProjection(scope(Array.from({length:100},(_,i)=>1980+i%47).sort((a,b)=>a-b)),timing);
  const period=timing.beatTimes.at(-1)-timing.beatTimes[0],count=timing.beatTimes.length-1;
  assert.equal(projection.cues.length,100);
  for(let i=0;i<800;i++)assert(Math.abs(riverBeatTime(timing,i+count)-riverBeatTime(timing,i)-period)<1e-9);
  assert(projection.duration>timing.duration*1000);
});

test('calendar travel is continuous, chronological and bounded by the real events',()=>{
  const source=scope(),projection=buildRiverBeatProjection(source,timing);let last=-Infinity;
  for(let time=0;time<=projection.duration;time+=17){
    const date=projection.dateAtOffset(time);
    assert(date>=last&&date>=source.nodes[0].time&&date<=source.nodes.at(-1).time);last=date;
  }
  const single=buildRiverBeatProjection(scope([2020]),timing);
  assert.equal(single.dateAtOffset(1000),Date.UTC(2020,5,1));
  assert(Number.isFinite(single.offsetAtDate(Date.UTC(2021,5,1))));
  assert.throws(()=>buildRiverBeatProjection(scope([]),timing));
});

class Events{
  handlers=new Map();
  addEventListener(name,fn){if(!this.handlers.has(name))this.handlers.set(name,[]);this.handlers.get(name).push(fn);}
  emit(name,data){for(const fn of this.handlers.get(name)||[])fn(data);}
}

function harness({reduced=false,deferred=false}={}){
  const originals=new Map(),frames=new Map(),states=[],hits=[],positions=[],pulses=[];let counter=0,resolveFetch;
  const replace=(name,value)=>{originals.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});};
  const audio=new Events();audio.pause=()=>{};
  const events=new Events();
  const timeline={app:{querySelector:()=>audio},time:Date.UTC(1984,5,1),recordId:'event-0',on:(name,fn)=>events.addEventListener(name,fn),
    emit(name,data){if(name==='beat-position')positions.push(data);events.emit(name,data);}};
  const context={state:'running',currentTime:0,destination:{},sources:[],resume:async()=>{context.state='running';},suspend:async()=>{context.state='suspended';},close:async()=>{context.state='closed';},
    decodeAudioData:async()=>({}),createGain:()=>({gain:{value:1},connect(){}}),createBufferSource(){
      const source={connect(){},disconnect(){},start(...args){this.started=args;},stop(){this.stopped=true;}};context.sources.push(source);return source;
    }};
  const response={ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};
  replace('document',new Events());replace('matchMedia',()=>({matches:reduced}));
  replace('fetch',()=>deferred?new Promise(resolve=>{resolveFetch=()=>resolve(response);}):Promise.resolve(response));
  replace('requestAnimationFrame',fn=>{frames.set(++counter,fn);return counter;});replace('cancelAnimationFrame',id=>frames.delete(id));
  let projection;
  const player=createRiverBeatPlayer({timeline,getScope:()=>scope(),timing,onProjection:value=>{projection=value;},
    onPulse:(...args)=>pulses.push(args),onEvent:node=>hits.push(node.record.id),onState:state=>states.push(state)});
  return {player,timeline,context,states,hits,positions,pulses,frames,get projection(){return projection;},
    release(){resolveFetch();},tick(time){context.currentTime=time;const entry=frames.entries().next().value;if(entry){frames.delete(entry[0]);entry[1]();}},
    restore(){player.stop();for(const [name,descriptor] of originals){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}}};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('event FX follow the audio clock at the exact cue, and pause and seek release playback',async()=>{
  const env=harness();
  try{
    await env.player.toggleMode(env.context);assert.deepEqual(env.hits,['event-0']);
    const boundary=(env.projection.cues[1].at-env.projection.cues[0].at)/1000;
    env.tick(boundary-.001);assert.deepEqual(env.hits,['event-0']);
    env.tick(boundary+.001);assert.deepEqual(env.hits,['event-0','event-1']);
    assert(env.pulses.at(-1)[1]>.99);
    env.player.togglePlayback();assert.equal(env.frames.size,0);assert(env.context.sources[0].stopped);
    env.context.currentTime+=20;env.player.togglePlayback();await flush();
    assert.equal(env.states.at(-1).playing,true);assert.equal(env.hits.length,2);
    env.timeline.emit('seek');assert.equal(env.timeline.beatMode,false);assert.equal(env.context.state,'closed');assert.equal(env.frames.size,0);
  }finally{env.restore();}
});

test('a cancelled music load cannot restart itself after its response arrives',async()=>{
  const env=harness({deferred:true});
  try{
    const loading=env.player.toggleMode(env.context);await flush();env.player.stop();env.release();await loading;
    assert.equal(env.context.sources.length,0);assert.equal(env.timeline.beatMode,false);assert.equal(env.frames.size,0);
  }finally{env.restore();}
});

test('stopping an inactive beat player does not overwrite ordinary playback controls',async()=>{
  const env=harness();
  try{
    await env.player.toggleMode(env.context);env.player.stop();const updates=env.states.length;
    env.player.stop();assert.equal(env.states.length,updates);
  }finally{env.restore();}
});

test('reduced motion advances only at event cues with no pulsing or in-between camera movement',async()=>{
  const env=harness({reduced:true});
  try{
    await env.player.toggleMode(env.context);const initial=env.positions.length;
    env.tick(1);env.tick(2);assert.equal(env.positions.length,initial);
    env.tick(4);assert.equal(env.positions.length,initial+1);
    assert(env.pulses.every(([pulse,impact])=>pulse===0&&impact===0));
  }finally{env.restore();}
});
