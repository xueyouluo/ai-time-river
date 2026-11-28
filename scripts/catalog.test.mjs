import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {events,positions,meta,groups,people,careerChanges,sources} from '../data/catalog.mjs';
import {dateEventUpdates,datePositionUpdates,refineEventDate} from '../data/date-refinements.mjs';
import {completionEvents} from '../data/profile-completion.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {readBuiltData} from './lib/built-data.mjs';

const project=fileURLToPath(new URL('..',import.meta.url));
const folder=mkdtempSync(join(tmpdir(),'aimap-catalog-'));
after(()=>rmSync(folder,{recursive:true,force:true}));
execFileSync(process.execPath,['scripts/build.mjs','--page',join(folder,'index.html')],{cwd:project});
execFileSync(process.execPath,['scripts/review-profiles.mjs'],{cwd:project});
const html=readFileSync(join(folder,'index.html'),'utf8');
const runtime=readFileSync(join(folder,'assets/river-runtime.js'),'utf8');
const payload=readBuiltData(folder),embedded=id=>payload[id];
const main=embedded('aa-data'),history=embedded('ad-history');
const curated=curateCatalog({events,positions,meta,groups,people,careerChanges,sources});
const birth=record=>record.type==='life'&&record.short==='出生';
const educationLabel=vm.runInNewContext(readFileSync(join(project,'src/almanac-labels.js'),'utf8')+'\nalmanacRecordLabel;');
const schools=new Map(groups.map(org=>[org.id,org]));

test('Huang departure and return preserve effective dates, announcement dates and the career gap',()=>{
  const exit=main.events.find(record=>record.id==='jensen-nvidia-exit');
  const returned=main.events.find(record=>record.id==='jensen-nvidia-return');
  assert.equal(exit.date,'2026-11-11');
  assert.equal(returned.date,'2026-11-22');
  assert.match(exit.summary,/11 月 12 日/);
  assert.match(returned.summary,/11 月 23 日/);
  for(const record of [exit,returned]){
    assert.equal(record.precision,'day');
    assert(record.relatedOrganizations.includes('nvidia'));
    assert(record.sourceIds.some(id=>main.sources[id].url.startsWith('https://www.sec.gov/')));
  }
  assert(returned.date<=main.meta.asOf);
  const shared=readFileSync(join(project,'src/visuals.js'),'utf8');
  const index=vm.runInNewContext(shared+'\ncareerIndex;')(main);
  const spans=index.spansFor('jensen').filter(span=>span.org==='nvidia');
  assert.equal(spans.length,2);
  assert.equal(spans[0].end,exit.date);
  assert.equal(spans[1].start,returned.date);
  assert.equal(spans[1].end,main.meta.asOf);
  const gap=Date.UTC(2026,10,16);
  assert(spans.every(span=>!(Date.parse(span.start)<=gap&&Date.parse(span.end)>=gap)));
});

test('the timeline defaults to beat playback and has no separate background music controls',()=>{
  assert.match(html,/<button id="river-play"[^>]*aria-label="鼓点播放"[^>]*><svg/);
  assert(!html.includes('rv-music'));
  assert(!html.includes('id="river-beat"'));
  assert(!html.includes('id="river-speed"'));
  assert(!html.includes('./assets/pulsing-arpeggio.mp3'));
  assert(!html.includes('patient-cycles.mp3'));
  assert(readFileSync(join(folder,'assets/two-note-drive.mp3')).equals(readFileSync(join(project,'src/assets/two-note-drive.mp3'))));
});

test('the bundled river loads its beat module from the page assets at root and nested paths',()=>{
  const [,specifier]=runtime.match(/import\((.+?)\),ready/);
  for(const baseURI of ['https://example.test/','https://example.test/preview/index.html']){
    const scriptURL=new URL('./assets/river-runtime.js',baseURI);
    const requested=vm.runInNewContext(specifier,{URL,document:{baseURI}});
    const moduleURL=new URL(requested,scriptURL);
    assert.equal(moduleURL.href,new URL('./assets/river-beat.mjs',baseURI).href);
    assert(readFileSync(join(folder,'assets/river-beat.mjs')).length>0);
  }
});

test('every person has a credited local photo bundled into the preview',()=>{
  const credits=JSON.parse(readFileSync(join(project,'src/river/assets/portraits.json'),'utf8'));
  for(const person of main.people){
    const credit=credits[person.id];
    assert(credit?.author?.trim(),`Missing portrait author: ${person.name}`);
    assert.equal(new URL(credit.url).protocol,'https:');
    assert(runtime.includes(`"${person.id}":"./assets/people/${person.id}.webp"`),`Fallback portrait: ${person.name}`);
    const photo=readFileSync(join(folder,'assets/people',person.id+'.webp'));
    assert.equal(photo.subarray(0,4).toString(),'RIFF',`Invalid photo: ${person.name}`);
    assert.equal(photo.subarray(8,12).toString(),'WEBP',`Invalid photo: ${person.name}`);
    assert(photo.length>500,`Empty portrait: ${person.name}`);
  }
});

test('every sourced birth within the main date range survives the standalone build',()=>{
  const expected=curated.events.filter(record=>birth(record)&&record.date>=String(meta.displayStart));
  assert(expected.length>=11);
  for(const record of expected) assert(main.events.some(item=>item.id===record.id),record.id+' was hidden');
  // A legacy biography-only flag must not hide an in-range birth.
  assert(main.events.some(record=>record.id==='yang-birth'));
});

test('births before 1980 stay available in profiles with their original dates',()=>{
  for(const record of curated.events.filter(record=>birth(record)&&record.date<String(meta.displayStart))){
    assert(!main.events.some(item=>item.id===record.id));
    assert(history.events.some(item=>item.id===record.id&&item.date===record.date));
  }
});

test('estimated admissions remain qualified in timeline and profile data, separate from confirmed education',()=>{
  const review=JSON.parse(readFileSync(join(project,'data/profile-review.json'),'utf8'));
  const estimates=events.filter(record=>record.dateEvidence?.kind==='estimated');
  assert.equal(review.biographyReview.estimatedAdmissionEvents,estimates.length);
  for(const record of estimates.filter(record=>curated.people.some(person=>person.id===record.lane))){
    const pool=record.date<String(meta.displayStart)?history.events:main.events;
    const built=pool.find(item=>item.id===record.id);
    assert(built,record.id+' missing from page');
    assert.deepEqual(built.dateEvidence,record.dateEvidence);
    const profile=review.profiles.find(item=>item.id===record.lane);
    assert(profile.estimatedEducation.some(item=>item.id===record.id));
    assert(!profile.education.some(item=>item.id===record.id));
    assert(!profile.dateRefinements.some(item=>item.id===record.id));
    const label=educationLabel(record,null,null,schools);
    assert.equal(label[0],'入学（估计）');
    assert(['小学','初中','高中','大学'].includes(label[1]));
  }
});

test('early education milestones reach the page with sourced dates and school links',()=>{
  for(const [id,date,org] of [
    ['bengio-mcgill-entry','1982','mcgill'],['lecun-esiee-degree','1983','esiee'],
    ['lisa-mit-entry','1986-09','mit'],['lei-whu-entry','1987-09','whu'],
    ['robin-pku-entry','1987-09','pku'],['demis-qe-entry','1988','qebarnet'],
    ['tang-ustc-entry','1985-09','ustc'],['elon-queens-entry','1989','queens'],
    ['andrew-berkeley-phd','2003','berkeley'],
  ]){
    const record=main.events.find(item=>item.id===id);
    assert(record,id+' missing');
    assert.equal(record.date,date);assert.equal(record.precision,date.length===4?'year':'month');
    assert.equal(record.type,'education');assert(record.relatedOrganizations.includes(org));
    assert(record.sourceIds.every(key=>main.sources[key]?.url.startsWith('https://')));
  }
});

test('approximate admissions preserve the original year-wide career interval',()=>{
  for(const [person,org,start] of [['lisa','mit','1986'],['leijun','whu','1987'],['robinli','pku','1987']]){
    const interval=positions.find(role=>role.person===person&&role.org===org);
    assert.equal(interval.start,start);
    const entry=events.find(record=>record.lane===person&&record.dateEvidence?.originalDate===start&&record.type==='education');
    assert.equal(entry.dateEvidence.kind,'inferred');
    assert.equal(entry.date.slice(0,4),interval.start);
  }
  assert.equal(positions.find(role=>role.person==='andrew'&&role.org==='berkeley').end,'2003');
});

test('annual education cards separate the action from the school name',()=>{
  const entry=events.find(record=>record.id==='lisa-mit-entry');
  assert.deepEqual([...educationLabel(entry,null,null,schools)],['入读','MIT']);
  const school=events.find(record=>record.id==='demis-qe-entry');
  assert.deepEqual([...educationLabel(school,null,null,schools)],['入读','伊丽莎白女王学校']);
  const doctoralEntry=events.find(record=>record.id==='ashish-usc-entry');
  assert.deepEqual([...educationLabel(doctoralEntry,null,null,schools)],['入读','USC']);
});

test('academic degrees are not mistaken for a school name or another admission',()=>{
  const bachelor=events.find(record=>record.id==='bengio-beng');
  assert.deepEqual([...educationLabel(bachelor,null,null,schools)],['获','学士学位']);
  const doctorate=events.find(record=>record.id==='andrew-berkeley-phd');
  assert.deepEqual([...educationLabel(doctorate,null,null,schools)],['获','博士学位']);
});

test('formal thesis and degree records override abbreviated career summaries',()=>{
  const ilya=main.events.find(record=>record.id==='ilya-phd');
  assert.equal(ilya.date,'2013');assert(ilya.sourceIds.includes('reviewIlyaSGS'));
  const jia=main.events.find(record=>record.id==='jia-phd');
  assert.equal(jia.date,'2014-05');assert(jia.sourceIds.includes('reviewJiaThesis'));
  const karpathy=main.events.find(record=>record.id==='karpathy-thesis');
  assert.equal(karpathy.date,'2016-08');assert.equal(karpathy.precision,'month');
  assert.deepEqual([...educationLabel(karpathy,null,null,schools)],['提交','博士论文']);
});

test('reviewed degree dates and all versions of the profile intervals agree',()=>{
  const masters=positions.find(role=>role.person==='feifei'&&role.role.includes('硕士'));
  assert.equal(masters.start,'2001');assert.equal(masters.end,'2003');
  const doctorate=positions.find(role=>role.person==='feifei'&&role.role.startsWith('攻读电气工程博士'));
  assert.equal(doctorate.end,'2005');
  assert.equal(positions.find(role=>role.person==='wang'&&role.role.includes('硕士')).end,'2003');
  assert.equal(positions.find(role=>role.person==='jia'&&role.org==='berkeley').end,'2014-05');
});

test('refined dates retain original precision, provenance and their published source links',()=>{
  for(const [id,patch] of Object.entries(dateEventUpdates)){
    const record=events.find(record=>record.id===id);
    assert.equal(record.date,patch.date,id);
    assert.equal(record.dateEvidence.originalDate,patch.date.slice(0,4),id);
    assert.equal(record.dateEvidence.kind,patch.kind,id);
    assert.deepEqual(refineEventDate(record),record,id+' lost original date on repeat application');
    assert(record.dateEvidence.basis.length>10,id);
    assert(record.dateEvidence.sourceIds.length>0,id);
    for(const ref of record.dateEvidence.sourceIds){
      assert(record.sourceIds.includes(ref),id);assert(sources[ref]?.url.startsWith('https://'),id);
    }
    const built=[...main.events,...history.events].find(item=>item.id===id);
    if(curated.events.some(record=>record.id===id))assert.deepEqual(built.dateEvidence,record.dateEvidence,id+' dropped provenance during build');
    else assert.equal(built,undefined,id+' should stay outside the curated view');
    if(patch.kind==='inferred') assert.equal(record.precision,'month',id+' invented an exact day');
  }
  assert.equal(events.find(record=>record.id==='jia-deng-phd').date,'2012-06');
  assert.equal(events.find(record=>record.id==='jia-caffe').date,'2014-06-20');
});

test('reviewed branch dates and source-confirmed career endpoints stay synchronized',()=>{
  for(const change of careerChanges.filter(change=>change.dateEvidence)){
    const event=events.find(record=>change.eventId?record.id===change.eventId:record.branch===change.id);
    assert.equal(change.date,event.date,change.id);
    assert.deepEqual(change.dateEvidence,event.dateEvidence,change.id);
  }
  for(const patch of datePositionUpdates){
    const target=events.find(record=>record.id===patch.event).date;
    assert(positions.some(role=>role.person===patch.person&&role.org===patch.org&&role[patch.edge]===target),patch.event);
  }
  assert(events.filter(record=>record.type==='life').every(record=>!record.dateEvidence),'Do not estimate birthdays');
});

test('inferred months are distinguishable in shared date formatting and evidence text',()=>{
  const dates=vm.runInNewContext(readFileSync(join(project,'src/event-dates.js'),'utf8')+'\n({eventDateLabel,eventDatePrecisionLabel,eventDateEvidenceText})');
  const inferred=events.find(record=>record.id==='lei-whu-entry');
  assert.equal(dates.eventDateLabel(inferred).text,'约 1987-09');
  assert.equal(dates.eventDatePrecisionLabel(inferred),'＊月份推断');
  assert.match(dates.eventDateEvidenceText(inferred),/实际报到月份未公开/);
  const confirmed=events.find(record=>record.id==='jia-deng-phd');
  assert.equal(dates.eventDateLabel(confirmed).text,'2012-06');
  assert.equal(dates.eventDatePrecisionLabel(confirmed),'精确到月');
  assert.match(dates.eventDateEvidenceText(confirmed),/June 2012/);
});

test('short research visits do not falsely imply an earlier doctoral degree',()=>{
  const branch=careerChanges.find(change=>change.id==='ilya-stanford');
  const event=events.find(record=>record.id===branch.id);
  assert.equal(event.title,branch.title);assert(!event.title.includes('毕业'));
  assert(!careerChanges.find(change=>change.id==='ilya-dnn').summary.includes('博士后'));
});

test('undated academic facts remain visible in profiles without a synthetic year',()=>{
  const quoc=main.people.find(person=>person.id==='quoc');
  assert(quoc.educationNotes[0].sourceIds.includes('reviewQuocDegrees'));
  assert(!positions.some(role=>role.person==='quoc'&&role.org==='anu'));
  assert(!events.some(record=>record.lane==='quoc'&&record.type==='education'&&record.date==='2007'));
});

test('new birth records keep month or year precision and the matching source identity',()=>{
  for(const [id,date,source] of [['gomez-birth','1996-07','reviewGomezBirth'],['mustafa-birth','1984-08','reviewDeepMindBirths'],['shane-birth','1973-11','reviewDeepMindBirths'],['robin-birth','1968-11','reviewRobinBirth'],['zhangyiming-birth','1983','reviewZhangBirth']]){
    const record=events.find(record=>record.id===id);
    assert.equal(record.date,date);assert(record.sourceIds.includes(source));
  }
  assert(!events.some(record=>record.lane==='karen'&&birth(record)),'A similarly named company director must not become this researcher’s birthday');
});

test('all added records have existing school links and reachable catalog source identifiers',()=>{
  const ids=new Set();
  for(const fields of completionEvents){
    assert(!ids.has(fields[0]));ids.add(fields[0]);
    const record=events.find(record=>record.id===fields[0]);
    assert(record.sourceIds.every(id=>main.sources[id]?.url.startsWith('https://')));
    for(const org of record.relatedOrganizations||[]) assert(groups.some(group=>group.id===org));
  }
});

test('the person review covers the entire catalog and reports unresolved facts honestly',()=>{
  const review=JSON.parse(readFileSync(join(project,'data/profile-review.json'),'utf8'));
  assert.deepEqual(review.profiles.map(profile=>profile.id).sort(),people.map(person=>person.id).sort());
  for(const person of people){
    const profile=review.profiles.find(item=>item.id===person.id);
    if(!events.some(record=>record.lane===person.id&&birth(record))){
      assert.equal(profile.birth,null);assert(profile.pending.includes('出生日期尚未核实'));
    }
  }
});
