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
const project=fileURLToPath(new URL('..',import.meta.url));
const folder=mkdtempSync(join(tmpdir(),'aimap-candles-'));
after(()=>rmSync(folder,{recursive:true,force:true}));
execFileSync(process.execPath,['scripts/build.mjs','--page',join(folder,'index.html')],{cwd:project});
const html=readFileSync(join(folder,'index.html'),'utf8');
const data=JSON.parse(html.match(/<script[^>]*id="aa-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const {events,sources,meta}=data;

const source=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8');
const helpers=source.slice(0,source.indexOf('(() => {'));
const shared=['event-dates.js','visuals.js','river/routes.js'].map(file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const {buildRiverCandleStory:makeStory,buildCandleSeries:build,candleFrameAt:frame,candleChapterAt:chapterAt,candleViewportAt:viewport,candleCalloutLayout,careerIndex,buildRiverScope,eventDisplayTitle,eventActionLabel,eventRelations,eventDateLabel,eventEmotion,candleSubjects}=
  vm.runInNewContext(shared+'\n'+helpers+'\n({buildRiverCandleStory,buildCandleSeries,candleFrameAt,candleChapterAt,candleViewportAt,candleCalloutLayout,careerIndex,buildRiverScope,eventDisplayTitle,eventActionLabel,eventRelations,eventDateLabel,eventEmotion,candleSubjects});');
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
  assert(readFileSync(join(folder,'assets/candles-export.mjs')).equals(readFileSync(join(project,'src/candles-export.mjs'))));
  assert(readFileSync(join(folder,'assets/river-beat.mjs')).equals(readFileSync(join(project,'src/river/beat.mjs'))));
  const runtime=readFileSync(join(folder,'assets/candles-runtime.js'),'utf8');
  assert(runtime.includes(source));
  assert.match(html,/<script src="\.\/assets\/candles-runtime.js"><\/script>/);
  assert.match(html,/initializeCandleView\(\{timeline,assets,/);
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
    assert(Math.abs(bar.close-bar.open)<=4.5+1e-7,'Consolidation must not invent another major reversal');
  }
});

test('key candles and visual pulses share measured onsets from the exact selected recording',()=>{
  const sourceAudio=readFileSync(new URL('../src/assets/'+story.sourceFile,import.meta.url));
  assert.equal(createHash('sha256').update(sourceAudio).digest('hex'),story.sourceSha256);
  const clip=readFileSync(new URL('../src/assets/'+story.clip,import.meta.url));
  assert.equal(createHash('sha256').update(clip).digest('hex'),story.clipSha256);
  assert(story.sourceStart>14&&story.sourceStart<17);
  assert.equal(story.duration,story.beatTimes.at(-1)+candleConfig.duration-candleConfig.beatTimes.at(-1));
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

test('forming candles have valid bodies and wicks and finish inside the chart bounds',()=>{
  for(let time=0;time<story.duration;time+=.137){
    for(const bar of frame(story,series,time).bars){
      assert(bar.high>=Math.max(bar.open,bar.close));
      assert(bar.low<=Math.min(bar.open,bar.close));
      assert(bar.low>=0&&bar.high<150);
      assert(bar.progress>=0&&bar.progress<=1);
    }
  }
});

test('all chapters reference sourced chronological river events',()=>{
  let previous='';
  for(const chapter of story.chapters){
    const record=events.find(event=>event.id===chapter.eventId);
    assert(record&&record.date>=previous&&record.date<=meta.asOf);
    assert(record.sourceIds.every(id=>sources[id]?.url.startsWith('https://')));
    previous=record.date;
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
    assert.equal(chapter.title,eventDisplayTitle(record,people));
    assert.equal(chapter.label,eventActionLabel(record,people,story.subject));
    assert.deepEqual(chapter.relations,eventRelations(record,{subjectId:story.subject,people,...index}));
    assert.equal(chapter.caption,record.summary);
    assert.equal(chapter.dateLabel.text,eventDateLabel(record).text);
    assert.deepEqual(chapter.emotion,eventEmotion(record));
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
    assert.equal(candles.at(-1).end,selected.duration);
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
});

test('shared defaults use structured event types, and explicit emotions override them',()=>{
  const record={type:'award',title:'任意标题'};
  assert.equal(eventEmotion(record).polarity,'positive');
  assert.deepEqual(eventEmotion(record),eventEmotion({...record,title:'完全不同的标题'}));
  assert.equal(eventEmotion({type:'work'}).polarity,'neutral');
  assert.equal(eventEmotion({...record,dateEvidence:{kind:'estimated'}}).polarity,'neutral');
  const emotion={polarity:'negative',intensity:3,reason:'单独解读'};
  assert.equal(eventEmotion({...record,emotion}),emotion);
});
