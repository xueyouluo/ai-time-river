import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as data from '../data/catalog.mjs';
import {candleConfig} from '../data/candles.mjs';
const shared=['ages.js','visuals.js','event-dates.js','river/routes.js'].map(file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const source=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const {candleMovingAverages:averages,buildRiverCandleStory:makeStory,buildCandleSeries:build,candleFrameAt:frame,candleViewportAt:viewport}=
  vm.runInNewContext(shared+'\n'+source+'\n({candleMovingAverages,buildRiverCandleStory,buildCandleSeries,candleFrameAt,candleViewportAt});');

test('MA5, MA10 and MA20 use exactly their last five, ten and twenty closes',()=>{
  const lines=averages(Array.from({length:25},(_,index)=>({index,close:index+1})));
  assert.deepEqual([...lines].map(line=>line.period),[5,10,20]);
  assert.deepEqual([...lines].map(line=>line.value),[23,20.5,15.5]);
  assert.deepEqual([...lines].map(line=>line.points[0].index),[4,9,19]);
  assert.deepEqual([...lines].map(line=>line.points[0].value),[3,5.5,10.5]);
});

test('insufficient history shows no invented partial average',()=>{
  for(const size of [0,1,4,5,9,10,19,20]){
    for(const line of averages(Array.from({length:size},(_,index)=>({index,close:10})))){
      assert.equal(line.points.length,Math.max(0,size-line.period+1));
      assert.equal(line.value,size<line.period?null:10);
    }
  }
});

test('only the newest average point changes with a live candle and historical means remain fixed',()=>{
  const bars=Array.from({length:25},(_,index)=>({index,close:100+index}));
  const previous=averages(bars),next=averages([...bars.slice(0,-1),{...bars.at(-1),close:144}]);
  for(const [i,line] of previous.entries()){
    assert.deepEqual(next[i].points.slice(0,-1),line.points.slice(0,-1));
    assert(Math.abs(next[i].value-line.value-20/line.period)<1e-9);
  }
});

test('playback and backward seeking calculate the same averages from visible candles without future data',()=>{
  const story=makeStory(data,candleConfig),series=build(story);
  for(const time of [0,5,15,37,story.duration]){
    const state=frame(story,series,time);
    assert.deepEqual(state.movingAverages,averages(state.bars));
    assert(state.movingAverages.every(line=>line.points.every(point=>point.index<=state.liveBar.index)));
    frame(story,series,story.duration);
    assert.deepEqual(frame(story,series,time).movingAverages,state.movingAverages);
  }
});

test('the viewport contains visible moving averages as well as candles during large moves',()=>{
  const story=makeStory(data,candleConfig),series=build(story);
  for(const time of [15,37,100,story.duration-2]){
    const state=frame(story,series,time),view=viewport(story,series,state);
    for(const line of state.movingAverages)for(const point of line.points){
      if(point.index>=Math.ceil(view.start)&&point.index<=Math.floor(view.end))
        assert(point.value>=view.low-1e-8&&point.value<=view.high+1e-8,`${time} / MA${line.period}`);
    }
  }
});
