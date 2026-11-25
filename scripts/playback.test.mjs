import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../src/playback.js',import.meta.url),'utf8');
const {playbackSegments:plan,riverEntrySpacing:spacing,riverSceneDensity:density,
  riverPlaybackEventOffset:anchor,remapPlaybackOffset:remap}=vm.runInNewContext(source+
  '\n({playbackSegments,riverEntrySpacing,riverSceneDensity,riverPlaybackEventOffset,remapPlaybackOffset});');
const reading=(id,from,to=from+.1)=>({recordId:id,from,to,duration:3300,month:Math.round(from)});

test('co-timed events slow down evenly while keeping their individual order',()=>{
  const readings=[reading('a',0,.1),reading('b',.1,.2),reading('c',.2,.3)];
  const original=JSON.stringify(readings),segments=plan(0,readings,7000);
  assert.equal(JSON.stringify(readings),original);
  assert.deepEqual(Array.from(segments,item=>item.recordId),['a','b','c']);
  for(const segment of segments) assert(Math.abs(segment.duration-7000)<.001);
  for(let i=1;i<segments.length;i++) assert(anchor(segments[i])-anchor(segments[i-1])>=6999.999);
});

test('isolated events and sufficiently distant neighbors retain the normal reading time',()=>{
  const readings=[reading('a',0),reading('b',40)];
  assert.equal(JSON.stringify(plan(0,readings,6000)),JSON.stringify(plan(0,readings)));
  assert.equal(plan(0,[reading('only',0)],15000)[0].duration,3300);
});

test('every dense successor is still at the right edge when its predecessor reaches center',()=>{
  for(const width of [350,390,587,844,1100,1440,1920]){
    for(const scale of ['day','month','year']){
      const left=width<620?126:154,right=width-20,rate=density(width,scale);
      const minimum=spacing(left,right,rate),center=left+(right-left)*.42;
      const readings=Array.from({length:40},(_,i)=>reading('event-'+i,i*.125,i*.125+.08));
      const events=plan(0,readings,minimum).filter(item=>item.recordId);
      for(let i=1;i<events.length;i++){
        const predecessor=anchor(events[i-1]),successor=anchor(events[i]);
        assert(successor>predecessor);
        assert(center+(successor-predecessor)*rate>=right-22,`${width}/${scale}: event ${i} admitted too late`);
      }
    }
  }
});

test('mixed dense and sparse dates keep continuous travel and reading segments',()=>{
  const readings=[reading('a',0),reading('b',.1),{from:.2,to:.4,duration:1700,recordId:null},
    reading('c',.4),reading('d',40),reading('e',40.1),reading('f',40.2)];
  const segments=plan(0,readings,8000),events=segments.filter(item=>item.recordId);
  for(let i=1;i<events.length;i++) assert(anchor(events[i])-anchor(events[i-1])>=7999.999);
  for(let i=0;i<segments.length;i++){
    const segment=segments[i];
    assert(segment.duration>0&&Number.isFinite(segment.duration));
    assert.equal(segment.start,i?segments[i-1].start+segments[i-1].duration:0);
    assert.equal(segment.from,i?segments[i-1].to:0);
    assert(segment.startSlope>=0&&segment.endSlope>=0);
  }
});

test('viewport and zoom changes retain progress within the same reading or travel segment',()=>{
  const readings=[reading('a',0),reading('b',.1),reading('c',30)];
  const before=plan(0,readings,4000),after=plan(0,readings,9000);
  for(let i=0;i<before.length;i++){
    for(const progress of [0,.25,.5,.99]){
      const oldOffset=before[i].start+before[i].duration*progress;
      const newOffset=remap(before,after,oldOffset);
      assert(Math.abs(newOffset-(after[i].start+after[i].duration*progress))<.001);
    }
  }
  assert.equal(remap(before,after,-1),null);
});
