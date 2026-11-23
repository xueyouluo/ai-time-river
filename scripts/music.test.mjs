import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const navigation=readFileSync(new URL('../src/navigation.js',import.meta.url),'utf8');
// Exercise the actual music setup independently of route rendering.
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
}

function harness(attempts=[]){
  const audio=new Control(),toggle=new Control(),style=new Control(),status=new Control(),app=new Control();
  const label=new Control();
  toggle.querySelector=()=>label;
  style.value='track-a.mp3';style.selectedOptions=[{dataset:{title:'Track A'}}];
  Object.assign(audio,{paused:true,error:null,calls:0,load(){this.error=null;},pause(){this.paused=true;this.emit('pause');},play(){
    const attempt=attempts[this.calls++];
    const outcome=attempt?attempt():Promise.resolve();
    return outcome.then(()=>{this.paused=false;this.emit('play');});
  }});
  const controls={'.rv-music':audio,'.rv-music-toggle':toggle,'.rv-music-style':style,'.rv-music-status':status};
  app.querySelector=selector=>controls[selector];app.querySelectorAll=()=>[];
  vm.runInNewContext(setup,{timeline:{app}});
  return {audio,toggle,style,status,app,label};
}
const blocked=()=>Promise.reject(Object.assign(new Error('Autoplay blocked'),{name:'NotAllowedError'}));

test('music starts automatically and the toggle reflects actual playback',async()=>{
  const {audio,toggle,label}=harness();await flush();
  assert.equal(audio.calls,1);assert.equal(audio.paused,false);assert.equal(audio.volume,.28);
  assert.equal(toggle.attributes.get('aria-pressed'),'true');assert.equal(label.textContent,'暂停音乐');
});

test('an autoplay restriction waits for a page gesture without reporting a playback failure',async()=>{
  const {audio,app,status}=harness([blocked]);await flush();
  assert.equal(audio.paused,true);assert.match(status.textContent,/轻点页面/);assert.doesNotMatch(status.textContent,/失败/);
  app.emit('keydown',{key:'Shift'});assert.equal(audio.calls,1);
  app.emit('pointerup');await flush();
  assert.equal(audio.paused,false);assert.equal(audio.calls,2);assert.equal(status.textContent,'');
});

test('the music button does not race the page gesture handler',async()=>{
  const {audio,app,toggle}=harness([blocked]);await flush();
  app.emit('pointerup',{target:{closest:()=>({})}});toggle.emit('click');await flush();
  assert.equal(audio.calls,2);assert.equal(audio.paused,false);
});

test('explicitly paused music stays paused through page interactions and track changes',async()=>{
  const {audio,app,toggle,style}=harness();await flush();toggle.emit('click');
  app.emit('pointerup');app.emit('keydown',{key:'Enter'});style.value='track-b.mp3';style.emit('change');await flush();
  assert.equal(audio.paused,true);assert.equal(audio.calls,1);assert.equal(audio.src,'track-b.mp3');
});

test('a rejected old autoplay attempt cannot overwrite a successful manual retry',async()=>{
  let rejectOld;
  const {audio,toggle,status}=harness([()=>new Promise((resolve,reject)=>{rejectOld=reject;})]);
  toggle.emit('click');await flush();
  rejectOld(Object.assign(new Error('Old restriction'),{name:'NotAllowedError'}));await flush();
  assert.equal(audio.paused,false);assert.equal(status.textContent,'');
});

test('changing tracks while waiting for activation preserves the default music intent',async()=>{
  const {audio,style,app}=harness([blocked,blocked]);await flush();
  style.value='track-b.mp3';style.emit('change');await flush();app.emit('pointerup');await flush();
  assert.equal(audio.src,'track-b.mp3');assert.equal(audio.calls,3);assert.equal(audio.paused,false);
});
