import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const navigation=readFileSync(new URL('../src/navigation.js',import.meta.url),'utf8');
const setup=navigation.slice(navigation.indexOf('(() => {'),navigation.indexOf('  function showView'))+'\n})();';
const flush=()=>new Promise(resolve=>setImmediate(resolve));

class Control {
  listeners=new Map(); attributes=new Map(); textContent='';
  addEventListener(name,handler){
    if(!this.listeners.has(name)) this.listeners.set(name,[]);
    this.listeners.get(name).push(handler);
  }
  emit(type,extra={}){
    for(const handler of this.listeners.get(type)||[]) handler({type,target:{closest:()=>null},...extra});
  }
  setAttribute(name,value){this.attributes.set(name,value);}
  getAttribute(name){return this.attributes.get(name)??null;}
}

function harness(attempts=[]){
  const audio=new Control(),toggle=new Control(),status=new Control(),app=new Control(),label=new Control();
  const tracks=['动感','舒缓'].map((style,index)=>{
    const track=new Control();track.dataset={style,title:'Track '+index};
    track.setAttribute('src','track-'+index+'.mp3');return track;
  });
  toggle.querySelector=()=>label;
  audio.querySelectorAll=()=>tracks;
  Object.defineProperty(audio,'src',{get(){return this.currentSource;},set(value){this.currentSource=value;this.error=null;}});
  Object.assign(audio,{paused:true,error:null,calls:0,pause(){this.paused=true;this.emit('pause');},play(){
    const attempt=attempts[this.calls++];
    return (attempt?attempt():Promise.resolve()).then(()=>{this.paused=false;this.emit('play');});
  }});
  const controls={'.rv-music':audio,'.rv-music-toggle':toggle,'.rv-music-status':status};
  app.querySelector=selector=>controls[selector];app.querySelectorAll=()=>[];
  vm.runInNewContext(setup,{timeline:{app}});
  return {audio,toggle,status,app,label};
}
const blocked=()=>Promise.reject(Object.assign(new Error('Autoplay blocked'),{name:'NotAllowedError'}));

test('music defaults to off without fetching or attempting playback',async()=>{
  const {audio,toggle,label,status}=harness();await flush();
  assert.equal(audio.calls,0);assert.equal(audio.paused,true);assert.equal(audio.volume,.28);
  assert.equal(audio.src,undefined);assert.equal(toggle.getAttribute('aria-pressed'),'false');
  assert.equal(toggle.getAttribute('data-mode'),'off');assert.equal(label.textContent,'音乐：关');
  assert.match(toggle.title,/点击播放动感音乐/);assert.equal(status.textContent,'');
});

test('one button cycles off, upbeat, calm, and off with accurate labels and next-action hints',async()=>{
  const {audio,toggle,label}=harness();
  toggle.emit('click');await flush();
  assert.equal(audio.src,'track-0.mp3');assert.equal(audio.paused,false);
  assert.equal(label.textContent,'动感音乐');assert.match(toggle.title,/舒缓音乐/);
  assert.equal(toggle.getAttribute('aria-pressed'),'true');
  toggle.emit('click');await flush();
  assert.equal(audio.src,'track-1.mp3');assert.equal(audio.paused,false);
  assert.equal(label.textContent,'舒缓音乐');assert.match(toggle.title,/点击关闭音乐/);
  toggle.emit('click');await flush();
  assert.equal(audio.calls,2);assert.equal(audio.paused,true);assert.equal(label.textContent,'音乐：关');
  assert.equal(toggle.getAttribute('aria-pressed'),'false');
  toggle.emit('click');await flush();
  assert.equal(audio.src,'track-0.mp3');assert.equal(label.textContent,'动感音乐');
});

test('page gestures and timeline keyboard controls never activate music',async()=>{
  const {audio,app,toggle}=harness();
  app.emit('pointerup');app.emit('keydown',{key:'Enter'});await flush();assert.equal(audio.calls,0);
  toggle.emit('click');await flush();toggle.emit('click');await flush();toggle.emit('click');
  app.emit('pointerup');app.emit('keydown',{key:'Space'});await flush();
  assert.equal(audio.calls,2);assert.equal(audio.paused,true);
});

test('a rejected obsolete upbeat play cannot overwrite a successful calm switch',async()=>{
  let rejectOld;
  const {audio,toggle,status,label}=harness([()=>new Promise((resolve,reject)=>{rejectOld=reject;})]);
  toggle.emit('click');toggle.emit('click');await flush();
  rejectOld(Object.assign(new Error('Old restriction'),{name:'NotAllowedError'}));await flush();
  assert.equal(audio.paused,false);assert.equal(audio.src,'track-1.mp3');
  assert.equal(label.textContent,'舒缓音乐');assert.equal(status.textContent,'');
});

test('a late successful play cannot reactivate music after the user cycles to off',async()=>{
  let resolveOld;
  const {audio,toggle,label,status}=harness([()=>new Promise(resolve=>{resolveOld=resolve;})]);
  toggle.emit('click');toggle.emit('click');await flush();toggle.emit('click');
  resolveOld();await flush();
  assert.equal(audio.paused,true);assert.equal(label.textContent,'音乐：关');
  assert.equal(toggle.getAttribute('aria-pressed'),'false');assert.equal(status.textContent,'');
});

test('a browser rejection returns to off and requires another explicit music click to retry',async()=>{
  const {audio,app,toggle,status,label}=harness([blocked]);toggle.emit('click');await flush();
  assert.equal(audio.paused,true);assert.equal(label.textContent,'音乐：关');assert.match(status.textContent,/再次点击音乐按钮/);
  app.emit('pointerup');app.emit('keydown',{key:'Enter'});await flush();assert.equal(audio.calls,1);
  toggle.emit('click');await flush();
  assert.equal(audio.calls,2);assert.equal(audio.paused,false);assert.equal(audio.src,'track-0.mp3');
  assert.equal(status.textContent,'');
});

test('a media error clears active state and a fresh click can retry the source',async()=>{
  const {audio,toggle,label,status}=harness();toggle.emit('click');await flush();
  audio.error={code:3};audio.emit('error');
  assert.equal(label.textContent,'音乐：关');assert.equal(toggle.getAttribute('aria-pressed'),'false');
  assert.match(status.textContent,/音乐播放失败/);
  toggle.emit('click');await flush();
  assert.equal(audio.error,null);assert.equal(audio.paused,false);assert.equal(status.textContent,'');
});

test('rapid three-click shutdown ignores both pending rejections',async()=>{
  const rejectors=[];
  const pending=()=>new Promise((resolve,reject)=>rejectors.push(reject));
  const {audio,toggle,status,label}=harness([pending,pending]);
  toggle.emit('click');toggle.emit('click');toggle.emit('click');
  for(const reject of rejectors) reject(new Error('Obsolete load'));
  await flush();
  assert.equal(audio.calls,2);assert.equal(audio.paused,true);
  assert.equal(label.textContent,'音乐：关');assert.equal(status.textContent,'');
});
