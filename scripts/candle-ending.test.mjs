import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as data from '../data/catalog.mjs';
import {candleConfig} from '../data/candles.mjs';
const shared=['ages.js','visuals.js','event-dates.js','river/routes.js'].map(file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const source=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const {buildRiverCandleStory:story,buildCandleSeries:series,candleFrameAt:frame,candleViewportAt:viewport}=
  vm.runInNewContext(shared+'\n'+source+'\n({buildRiverCandleStory,buildCandleSeries,candleFrameAt,candleViewportAt});');

test('the outro starts after the original final event and adds three seconds without inventing candles',()=>{
  for(const subject of ['leijun','jensen','dnnresearch']){
    const selected=story(data,{...candleConfig,subject}),bars=series(selected);
    assert(Math.abs(selected.duration-selected.endingAt-3)<1e-9);
    assert.equal(bars.at(-1).end,selected.endingAt);
    const before=frame(selected,bars,selected.endingAt-.01),settled=frame(selected,bars,selected.endingAt),end=frame(selected,bars,selected.duration);
    assert.equal(before.ending,null);
    assert.equal(end.ending.title,'历程回望');assert.equal(end.ending.alpha,1);
    assert.equal(end.ending.summary,`${selected.chapters.length} 个公开事件`);
    assert.equal(end.ending.subject,selected.subjectRecord.label);
    assert.deepEqual(end.bars,settled.bars);assert.deepEqual(end.movingAverages,settled.movingAverages);
    assert.equal(end.index,selected.chapters.length-1);
    const view=viewport(selected,bars,end);assert.equal(view.start,0);assert.equal(view.end,bars.length);
    assert.equal(frame(selected,bars,selected.endingAt-.01).ending,null);
  }
});

test('a short story still loops its audio when the independent ending exceeds the original clip',()=>{
  const one={...data,events:[data.events.find(e=>e.id==='jensen-nvidia-return')]};
  const selected=story(one,{...candleConfig,subject:'jensen',beatTimes:candleConfig.beatTimes.slice(0,17),duration:candleConfig.beatTimes[16]+.2});
  assert(selected.duration>candleConfig.beatTimes[16]+.2);
  assert(selected.loops>1);
});
