import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {candleConfig} from '../data/candles.mjs';
import {readBuiltData} from './lib/built-data.mjs';
const project=fileURLToPath(new URL('..',import.meta.url));
const folder=mkdtempSync(join(tmpdir(),'aimap-candles-'));
after(()=>rmSync(folder,{recursive:true,force:true}));
execFileSync(process.execPath,['scripts/build.mjs','--page',join(folder,'index.html')],{cwd:project});
const html=readFileSync(join(folder,'index.html'),'utf8');
const data=readBuiltData(folder)['aa-data'];
const {events,sources,meta}=data;

const source=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8');
const helpers=source.slice(0,source.indexOf('(() => {'));
const shared=['ages.js','event-dates.js','visuals.js','river/routes.js'].map(file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const {buildRiverCandleStory:makeStory,buildCandleSeries:build,candleFrameAt:frame,candleChapterAt:chapterAt,candleViewportAt:viewport,candleCalloutLayout,candleHaloLayout,candleLightAt,candleSpotlightAt,candleSpotlightLayout,careerIndex,buildRiverScope,eventDisplayTitle,eventActionLabel,eventRelations,eventDateLabel,eventEmotion,eventSubjectPerspective,candleSubjects}=
  vm.runInNewContext(shared+'\n'+helpers+'\n({buildRiverCandleStory,buildCandleSeries,candleFrameAt,candleChapterAt,candleViewportAt,candleCalloutLayout,candleHaloLayout,candleLightAt,candleSpotlightAt,candleSpotlightLayout,careerIndex,buildRiverScope,eventDisplayTitle,eventActionLabel,eventRelations,eventDateLabel,eventEmotion,eventSubjectPerspective,candleSubjects});');
const story=makeStory(data,candleConfig);
const series=build(story);

test('edge callouts flip sides instead of drawing arrows through their title and date',()=>{
  const box={left:8,right:350,top:5,bottom:160,width:250,height:65,x:236};
  const low=candleCalloutLayout({...box,high:120,low:140,preferAbove:false});
  assert.equal(low.above,true);assert(low.boxY+box.height<120);
  assert(low.tipY>=low.boxY+box.height&&low.tipY-low.baseY<=6);
  const high=candleCalloutLayout({...box,high:20,low:50,preferAbove:true});
  assert.equal(high.above,false);assert(high.boxY>50);
  assert(high.tipY<=high.boxY&&high.baseY-high.tipY<=6);
});

test('constrained callouts never grow an inverted or off-screen arrow',()=>{
  const box={left:8,right:270,top:5,bottom:140,width:220,height:70};
  for(const x of [-100,40,220,420])for(const high of [-40,8,55,100,200])for(const low of [high+10,138])for(const preferAbove of [false,true]){
    const label=candleCalloutLayout({...box,x,high,low,preferAbove});
    assert(label.boxX>=box.left&&label.boxX+box.width<=box.right);
    assert(label.boxY>=box.top&&label.boxY+box.height<=box.bottom);
    assert(Math.abs(label.tipY-label.baseY)<=6);
    assert(label.tipY>=box.top&&label.tipY<=box.bottom);
    assert(label.pointerX-4>=label.boxX&&label.pointerX+4<=label.boxX+box.width);
    assert(label.above?label.tipY>=label.boxY+box.height:label.tipY<=label.boxY);
  }
});

test('standalone bundles the lazy export module beside its local media assets',()=>{
  assert.match(html,/<script src="\.\/assets\/almanac-data.js"><\/script>/);
  assert(html.indexOf('src="./assets/almanac-data.js"')<html.indexOf('src="./assets/river-runtime.js"'));
  assert(readFileSync(join(folder,'assets/candles-export.mjs')).equals(readFileSync(join(project,'src/candles-export.mjs'))));
  assert(readFileSync(join(folder,'assets/river-beat.mjs')).equals(readFileSync(join(project,'src/river/beat.mjs'))));
  const runtime=readFileSync(join(folder,'assets/candles-runtime.js'),'utf8');
  assert(runtime.includes(source));
  assert.match(html,/<script src="\.\/assets\/candles-runtime.js"><\/script>/);
  assert.match(html,/<script src="\.\/assets\/river-runtime.js"><\/script>/);
  const riverRuntime=readFileSync(join(folder,'assets/river-runtime.js'),'utf8');
  assert.match(riverRuntime,/initializeCandleView\(\{timeline,assets,/);
  new vm.Script(riverRuntime);
  assert.equal(typeof vm.runInNewContext(runtime+';initializeCandleView'),'function');
});

test('completed historical candles do not repaint as the song advances or after seeking backwards',()=>{
  const early=frame(story,series,14),later=frame(story,series,35);
  const completed=early.bars.filter(bar=>bar.progress===1);
  assert(completed.length>=4);
  for(const bar of completed)assert.deepEqual(later.bars.find(item=>item.index===bar.index),bar);
  assert.deepEqual(frame(story,series,14),early);
  assert.deepEqual(build(story),series);
});

test('chapter seeking selects the intended event at exact beat boundaries, including the return',()=>{
  for(const [index,chapter] of story.chapters.entries()){
    const time=chapter.at;
    assert.equal(chapterAt(story,time),index,chapter.eventId);
    if(index)assert.equal(chapterAt(story,time-.001),index-1);
  }
  assert.equal(story.chapters[frame(story,series,story.duration).index].eventId,'jensen-nvidia-return');
  assert.equal(frame(story,series,story.duration+5).time,story.duration);
  assert.equal(frame(story,series,-5).time,0);
});

test('each event has one key candle, with continuous consolidation candles between events',()=>{
  const keys=series.filter(bar=>bar.key);
  assert.equal(keys.length,story.chapters.length);
  assert(keys.length>=9);
  assert(series.length>keys.length*3);
  for(const [index,chapter] of story.chapters.entries()){
    assert.equal(keys[index].eventId,chapter.eventId);
    assert.equal(keys[index].start,chapter.at);
    const hit=frame(story,series,chapter.at+.16).bars.at(-1);
    assert(Math.abs(hit.close-chapter.value)<.8);
    const liveA=frame(story,series,chapter.at+.4).bars.at(-1);
    const liveB=frame(story,series,chapter.at+.6).bars.at(-1);
    assert.notEqual(liveA.close,liveB.close,'The quote must keep moving during the reading interval');
  }
  for(const bar of series.filter(bar=>!bar.key)){
    assert(story.chapters.some(chapter=>chapter.eventId===bar.eventId));
    assert(Math.abs(bar.close-bar.open)<=6.5+1e-7,'Consolidation must not invent another major reversal');
  }
});

test('only the newest candle moves and every previous candle freezes at its successor',()=>{
  const variants=[story,makeStory(data,{...candleConfig,subject:'hinton'})];
  for(const selected of variants){
    const candles=build(selected);
    for(const [index,bar] of candles.entries()){
      assert.equal(bar.end,candles[index+1]?.start??selected.endingAt);
      const at=time=>frame(selected,candles,time).bars.find(item=>item.index===index);
      const snapshots=[];
      for(const fraction of [.35,.5,.65,.8,.9]){
        const time=bar.start+(bar.end-bar.start)*fraction,state=frame(selected,candles,time);
        assert.equal(state.bars.filter(item=>item.progress<1).length,1);
        assert.equal(state.liveBar,state.bars.at(-1));
        assert.equal(state.liveBar.index,index);
        snapshots.push(state.liveBar);
      }
      const closes=snapshots.map(item=>item.close);
      assert(Math.max(...closes)-Math.min(...closes)>.05,bar.eventId+' stopped moving before its successor');
      const settled=at(bar.end);
      assert.equal(settled.progress,1);assert.equal(settled.close,bar.close);
      assert.deepEqual(at(Math.min(selected.duration,bar.end+2)),settled);
      assert.deepEqual(at(bar.start+(bar.end-bar.start)*.65),snapshots[2]);
    }
  }
});

test('halo rings remain complete inside the plot at every edge and expansion stage',()=>{
  const bounds={left:8,right:280,top:22,bottom:200};
  for(const x of [8,18,40,140,250,280])for(const y of [22,30,90,180,200])for(const progress of [0,.25,.6,1]){
    const halo=candleHaloLayout({...bounds,x,y,progress});
    assert(halo.outer>=halo.inner&&halo.inner>=0);
    assert(x-halo.outer>=bounds.left&&x+halo.outer<=bounds.right);
    assert(y-halo.outer>=bounds.top&&y+halo.outer<=bounds.bottom);
  }
});

test('key candles and visual pulses share measured onsets from the exact selected recording',()=>{
  const sourceAudio=readFileSync(new URL('../src/assets/'+story.sourceFile,import.meta.url));
  assert.equal(createHash('sha256').update(sourceAudio).digest('hex'),story.sourceSha256);
  const clip=readFileSync(new URL('../src/assets/'+story.clip,import.meta.url));
  assert.equal(createHash('sha256').update(clip).digest('hex'),story.clipSha256);
  assert(story.sourceStart>14&&story.sourceStart<17);
  assert.equal(story.endingAt,story.beatTimes.at(-1)+candleConfig.duration-candleConfig.beatTimes.at(-1));
  assert.equal(story.duration,story.endingAt+3);
  for(const chapter of story.chapters){
    assert.equal(chapter.at,story.beatTimes[chapter.beat]);
    assert.equal(frame(story,series,chapter.at).pulse,1);
  }
});

test('the final overview includes every candle, while chart bounds remain finite during attacks',()=>{
  for(let t=0;t<=story.duration;t+=.07){
    const view=viewport(story,series,frame(story,series,t));
    assert(Object.values(view).every(Number.isFinite));
    assert(view.high>view.low&&view.end>view.start);
  }
  const view=viewport(story,series,frame(story,series,story.duration));
  assert.equal(view.start,0);
  assert(view.end>=series.length-1);
  assert(series.every(bar=>bar.high<view.high&&bar.low>view.low));
  const a=viewport(story,series,frame(story,series,24.2));
  const b=viewport(story,series,frame(story,series,24.4));
  assert(b.start>a.start,'The camera should advance within a candle, not only on event boundaries');
});

test('forming candles have valid bodies and wicks within their planned motion bounds',()=>{
  for(let time=0;time<story.duration;time+=.137){
    for(const bar of frame(story,series,time).bars){
      assert(bar.high>=Math.max(bar.open,bar.close));
      assert(bar.low<=Math.min(bar.open,bar.close));
      const authored=series[bar.index];
      assert(Number.isFinite(bar.low)&&Number.isFinite(bar.high)&&bar.low>=0);
      // Intrabar ticks may exceed the final wick by the configured motion amplitude.
      assert(bar.high<=authored.high+authored.motion+1e-7&&bar.low>=authored.low-authored.motion-1e-7,
        bar.eventId+' must stay within its authored motion range');
      assert(bar.progress>=0&&bar.progress<=1);
    }
  }
});

test('all chapters reference sourced chronological river events',()=>{
  let previous=-Infinity;
  for(const chapter of story.chapters){
    const record=events.find(event=>event.id===chapter.eventId);
    // Mixed year/month/day precision follows the shared river's calendar position.
    assert(record&&chapter.calendarTime>=previous&&record.date<=meta.asOf,chapter.eventId);
    assert(record.sourceIds.every(id=>sources[id]?.url.startsWith('https://')));
    previous=chapter.calendarTime;
  }
  assert(story.chapters.some(chapter=>chapter.eventId==='jensen-amd'));
  assert(story.chapters.some(chapter=>chapter.eventId==='jensen-lsi'));
});

test('K-line events, ordering, dates, precision and titles exactly match the shared river scope',()=>{
  assert.equal(candleConfig.chapters,undefined,'Settings must not contain a second event list');
  const index=careerIndex(data),people=new Map(data.people.map(person=>[person.id,person]));
  const scope=buildRiverScope({subjectIds:[candleConfig.person],events:data.events,people,
    orgs:index.orgs,branches:index.branches,spansFor:index.spansFor,meta:data.meta});
  assert.deepEqual([...story.chapters].map(chapter=>chapter.eventId),[...scope.nodes].map(node=>node.record.id));
  for(const [i,node] of scope.nodes.entries()){
    const chapter=story.chapters[i],record=node.record;
    assert.equal(chapter.record,record);
    assert.equal(chapter.date,record.date);
    const perspective=eventSubjectPerspective(record,{subjectId:story.subject,people,meta:data.meta});
    assert.equal(chapter.title,perspective.title);
    assert.equal(chapter.label,perspective.label);
    assert.deepEqual(chapter.relations,eventRelations(record,{subjectId:story.subject,people,...index}));
    assert.equal(chapter.caption,record.summary);
    assert.equal(chapter.dateLabel.text,eventDateLabel(record).text);
    assert.deepEqual(chapter.emotion,perspective.emotion);
  }
  const sameYear=story.chapters.filter(chapter=>chapter.date==='1984');
  assert.equal(sameYear.length,2);
  assert(sameYear[0].at<sameYear[1].at);
  assert(sameYear.every(chapter=>chapter.record.precision==='year'));
});

test('adding or editing a shared river event updates K-line content without a manual chapter edit',()=>{
  const original=events.find(record=>record.id==='jensen-lsi');
  const added={...original,id:'test-shared-event',branch:undefined,date:'1986',short:'新增测试节点',title:'来自共享数据的标题',summary:'共享数据中的说明'};
  const updated=makeStory({...data,events:[...events,added]},candleConfig);
  assert.equal(updated.chapters.length,story.chapters.length+1);
  const chapter=updated.chapters.find(chapter=>chapter.eventId===added.id);
  assert.equal(chapter.caption,added.summary);
  assert.equal(chapter.date,added.date);
  const renamed=makeStory({...data,events:events.map(record=>record.id===original.id?{...record,title:'新的共享标题',date:'1985-03',precision:'month'}:record)},candleConfig);
  assert.equal(renamed.chapters.find(chapter=>chapter.eventId===original.id).dateLabel.text,'1985-03');
  assert.match(renamed.chapters.find(chapter=>chapter.eventId===original.id).title,/新的共享标题/);
});

test('shared event emotion drives direction and strength, independently of event title text',()=>{
  const departure=story.chapters.findIndex(chapter=>chapter.eventId==='jensen-nvidia-exit');
  assert(story.chapters[departure].value<story.chapters[departure-1].value);
  assert.equal(story.chapters[departure].emotion.polarity,'negative');
  const revised=makeStory({...data,events:events.map(record=>record.id==='jensen-nvidia-exit'?
    {...record,emotion:{polarity:'positive',intensity:2,reason:'测试另一种情绪解读'}}:record)},candleConfig);
  assert(revised.chapters[departure].value>revised.chapters[departure-1].value);
  assert.equal(revised.chapters[departure].title,story.chapters[departure].title);
  assert.equal(revised.chapters[departure].date,story.chapters[departure].date);
  const returned=story.chapters.findIndex(chapter=>chapter.eventId==='jensen-nvidia-return');
  assert(story.chapters[returned].value>story.chapters[returned-1].value);
});

test('all selectable people and institutions preserve the full shared scope, including dense timelines',()=>{
  const subjects=candleSubjects(data),index=careerIndex(data),people=new Map(data.people.map(person=>[person.id,person]));
  assert.equal(subjects.filter(s=>s.kind==='person').length,data.people.length);
  assert(subjects.some(s=>s.record.id==='nvidia'&&s.kind==='organization'));
  assert(!subjects.some(s=>s.record.kind==='publication'));
  for(const subject of subjects){
    const scoped=buildRiverScope({subjectIds:[subject.record.id],events:data.events,people,...index,meta:data.meta});
    const selected=makeStory(data,{...candleConfig,subject:subject.record.id});
    assert.equal(selected.subjectRecord,subject.record);
    assert.equal(selected.kind,subject.kind);
    assert.deepEqual([...selected.chapters].map(ch=>ch.eventId),[...scoped.nodes].map(n=>n.record.id),subject.record.id);
    const candles=build(selected),keys=candles.filter(bar=>bar.key);
    assert.equal(keys.length,scoped.nodes.length,subject.record.id);
    assert(selected.chapters.every((ch,i)=>!i||ch.at-selected.chapters[i-1].at>3.5),'Events need reading time');
    for(const bar of candles){assert(bar.high>=Math.max(bar.open,bar.close));assert(bar.low<=Math.min(bar.open,bar.close));assert(bar.low>=0);}
    assert.equal(candles.at(-1).end,selected.endingAt);
  }
  const dense=makeStory(data,{...candleConfig,subject:'openai'});
  assert(dense.chapters.length>60&&dense.loops>1);
  assert(dense.chapters.some(ch=>ch.at>candleConfig.duration));
  const cycle=candleConfig.beatTimes.length-1,period=dense.loopEnd-dense.loopStart;
  for(let beat=cycle;beat<dense.beatTimes.length;beat++)assert(Math.abs(dense.beatTimes[beat]-dense.beatTimes[beat-cycle]-period)<1e-9);
});

test('ordinary candles vary reproducibly in bodies and wicks without adding historical records',()=>{
  const supports=series.filter(bar=>!bar.key);
  assert(new Set(supports.map(bar=>(bar.close-bar.open).toFixed(2))).size>20);
  assert(new Set(supports.map(bar=>(bar.high-Math.max(bar.open,bar.close)).toFixed(2))).size>20);
  assert(supports.some(bar=>bar.close<bar.open)&&supports.some(bar=>bar.close>bar.open));
  assert.deepEqual(build(story),series);
  assert(supports.filter(bar=>Math.abs(bar.close-bar.open)>=1.5).length/supports.length>.85,'Most ordinary candles need legible bodies');
  assert(supports.every(bar=>Math.abs(bar.close-story.chapters[bar.chapterIndex].value)<=4.6+1e-7),'Larger bodies must stay around the sourced event target');
});

test('historical candles pulse on the beat at lower brightness without changing settled prices',()=>{
  const beat=frame(story,series,story.beatTimes[11]),between=frame(story,series,story.beatTimes[11]+.23);
  const old=beat.bars.find(bar=>bar.progress===1);
  assert.deepEqual(between.bars.find(bar=>bar.index===old.index),old);
  const bright=candleLightAt(beat,old),dim=candleLightAt(between,old),active=candleLightAt(beat,beat.liveBar);
  assert(bright.strokeAlpha>dim.strokeAlpha&&bright.glow>dim.glow);
  for(const field of ['strokeAlpha','bodyAlpha','hollowAlpha','glow'])assert(active[field]>bright[field]);
  assert.equal(candleLightAt(beat,old,true).glow,0);
  assert.deepEqual(candleLightAt(beat,old,true),candleLightAt(between,old,true));
});

test('major event headlines appear on their own cue, use source precision and fade before the next event',()=>{
  const index=story.chapters.findIndex(chapter=>chapter.eventId==='jensen-nvidia');
  const chapter=story.chapters[index],at=age=>candleSpotlightAt(story,frame(story,series,chapter.at+age));
  assert.equal(at(.24).title,'联合创办 NVIDIA');assert.equal(at(.24).date,'1993-04');
  assert.equal(at(0).alpha,0);assert.equal(at(.24).alpha,1);
  assert(at(1.5).alpha>0&&at(1.5).alpha<1);assert.equal(at(1.86).alpha,0);
  const replay=at(.24);at(2.5);assert.deepEqual(at(.24),replay);
  const ordinary=story.chapters.find(chapter=>chapter.eventId==='jensen-amd');
  assert.equal(candleSpotlightAt(story,frame(story,series,ordinary.at+.24)).alpha,0);
  const exit=story.chapters.find(chapter=>chapter.eventId==='jensen-nvidia-exit');
  assert.notEqual(candleSpotlightAt(story,frame(story,series,exit.at+.24)).color,replay.color);
  const reduced=candleSpotlightAt(story,frame(story,series,chapter.at+.1),true);
  assert.equal(reduced.alpha,1);assert.equal(reduced.scale,1);
});

test('major-event decisions are independent of emotion and preserve the shared dates',()=>{
  const research=makeStory(data,{...candleConfig,subject:'hinton'});
  const alexnet=research.chapters.find(chapter=>chapter.eventId==='alexnet');
  assert.equal(alexnet.record.spotlight,'共同发表 AlexNet');assert.equal(alexnet.spotlight,alexnet.perspective.title);assert.deepEqual(alexnet.emotion,alexnet.perspective.emotion);
  const organization=makeStory(data,{...candleConfig,subject:'spacex'});
  assert.equal(organization.chapters[0].record.spotlight,'创办 SpaceX');assert.equal(organization.chapters[0].spotlight,organization.chapters[0].perspective.title);
  assert.equal(organization.chapters[0].emotion.intensity,2);
  const muted=makeStory({...data,events:events.map(event=>event.id==='jensen-nvidia'?{...event,spotlight:false}:event)},candleConfig);
  const chapter=muted.chapters.find(chapter=>chapter.eventId==='jensen-nvidia');
  assert.equal(chapter.spotlight,'');assert.equal(chapter.date,'1993-04');assert.equal(chapter.emotion.intensity,2);
  const ordinary=research.chapters.find(chapter=>chapter.eventId==='hinton-vinfuture');
  assert.equal(ordinary.emotion.intensity,2);assert.equal(ordinary.spotlight,'');
  const neutral=research.chapters.find(chapter=>chapter.eventId==='hinton-google-end');
  assert.equal(neutral.emotion.intensity,0);assert(neutral.spotlight);
});

test('large headlines wrap inside mobile, desktop and video chart bounds',()=>{
  const measure=(text,size)=>Array.from(text).reduce((sum,char)=>sum+(/[\u0000-\u007f]/.test(char)?.6:1)*size,0);
  for(const [width,height] of [[240,150],[315,166],[370,201],[488,323]]){
    for(const title of ['联合创办 NVIDIA','回任 NVIDIA CEO','获诺贝尔物理学奖','共同发表 Transformer 论文','黄仁勋、Hinton 等五人共同获 2024 VinFuture 大奖']){
      const layout=candleSpotlightLayout(title,width,height,measure);
      assert(layout.font>12&&layout.lines.length<=3);
      assert(layout.lines.every(line=>measure(line,layout.font)<=width*.82+1e-6));
      assert(layout.lines.length*layout.lineHeight+48<=height*.95);
    }
  }
});

test('unreviewed events cannot silently acquire emotion or major-event defaults',()=>{
  const record={id:'unreviewed',type:'award',title:'任意标题'};
  assert.throws(()=>eventEmotion(record),/Missing explicit event emotion/);
  const emotion={polarity:'negative',intensity:3,reason:'单独解读'};
  assert.equal(eventEmotion({...record,emotion}),emotion);
  const unreviewed={...data,events:events.map(event=>event.id==='jensen-nvidia'?{...event,spotlight:undefined}:event)};
  assert.throws(()=>makeStory(unreviewed,candleConfig),/Missing explicit event importance/);
});
