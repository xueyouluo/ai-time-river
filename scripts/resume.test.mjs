import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createResumePackage,mergeResumeCatalog,validateResumeDate,resumePublicSnapshot} from './lib/resume-catalog.mjs';
import {projectCatalogViews} from './lib/view-data.mjs';
import {candleConfig} from '../data/candles.mjs';
import {addResumeEarlyLife} from './lib/resume-early-life.mjs';
import {applyResumeOperation} from './lib/resume-edit.mjs';

const base={meta:{coverageStart:1980,displayStart:1980,coverageEnd:2026,asOf:'2026-11-26'},people:[],groups:[{id:'known-school',name:'Existing University',label:'Existing University',series:1}],sources:{},events:[],positions:[],careerChanges:[],resources:[]};
const fixture=()=>({schemaVersion:2,document:{title:'Test resume',contentAsOf:null},person:{name:'Test Person',birthDate:null},
  organizations:[{id:'school',name:'Existing University',existingId:'known-school'},{id:'company',name:'Example Company'}],
  sources:{education:{page:1,quote:'2012—2016 Existing University'},employment:{page:1,quote:'Example Company 2016—至今'},project:{page:2,quote:'2018-04 Project A'},undated:{page:2,quote:'Project B, no date'}},
  positions:[{id:'study',org:'school',start:'2012',end:'2016',ongoing:false,role:'本科',sourceIds:['education']},{id:'job',org:'company',start:'2016',end:null,ongoing:true,role:'Engineer',sourceIds:['employment']}],
  events:[{id:'education',date:'2012',precision:'year',type:'education',short:'开始学习',title:'开始大学学习',summary:'原文学习阶段开始',relatedOrganizations:['school'],sourceIds:['education']},
    {id:'employment',date:'2016',precision:'year',type:'work',short:'加入公司',title:'加入 Example Company',summary:'开始任职',relatedOrganizations:['company'],sourceIds:['employment']},
    {id:'project',date:'2018-04',precision:'month',type:'work',short:'开始项目',title:'开始 Project A',summary:'项目开始时间，与任职时间独立',relatedOrganizations:['company'],sourceIds:['project']}],
  projects:[{id:'project-a',title:'Project A',org:'company',start:'2018-04',end:'2018-08',ongoing:false,sourceIds:['project']},{id:'project-b',title:'Project B',org:'company',start:null,end:null,ongoing:false,sourceIds:['undated']}],
  careerChanges:[],undatedRecords:[{title:'Project B',org:'company',reason:'原文没有项目日期',sourceIds:['undated']}],
  reviews:[{eventId:'education',score:0,spotlight:false,reason:'学习阶段起点，没有成果或主观情绪证据；普通展示'},
    {eventId:'employment',score:1,spotlight:'加入 Example Company',reason:'明确开始职业阶段，作为职业节点突出，不代表人生评分'},
    {eventId:'project',score:0,spotlight:false,reason:'项目开始而非已取得成果；普通展示'}],warnings:[]});
const make=extraction=>createResumePackage(extraction,{namespace:'resume-test',pageCount:2,baseCatalog:base});
const shared=['ages.js','event-dates.js','visuals.js','river/routes.js'].map(file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const candles=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const scene=readFileSync(new URL('../src/river/scene.js',import.meta.url),'utf8');
const helpers=vm.runInNewContext(shared+'\n'+scene+'\n'+candles+'\n({careerIndex,careerDate,buildRiverScope,buildRiverCandleStory,candleAffiliationAt,sourceLinkHTML,careerRangeLabel,buildRiverActorHistory,riverActorsForEvent,subjectMonogram,portraitURL,buildPersonLifeIndex,personAgeLabel,eventDateLabel,eventDateEvidenceText});',{assets:{}});

test('a personally linked early school appears in both graphs without inventing a school interval',()=>{
  const original=addResumeEarlyLife(make(fixture()),{reviewedOn:'2026-11-29'}),high=original.earlyLife.events.find(e=>e.educationStage==='high');
  const operation=name=>({kind:'save-event',id:high.id,data:{title:high.title,date:high.date,type:'education',summary:high.summary,organizationName:name,score:0,highlight:false}});
  const edited=applyResumeOperation(original,operation('测试高中'),base).pack;
  const merged=mergeResumeCatalog(base,edited),event=merged.events.find(e=>e.id===high.id),person=edited.facts.people[0].id;
  const projected=merged.positions.find(p=>p.displayFromEvent===event.id),org=event.relatedOrganizations[0];
  assert(projected);assert.equal(projected.org,org);assert.equal(projected.start,high.date);assert.equal(projected.end,high.date);assert(projected.eventAffiliation);assert(projected.endIsDisplayBoundary);
  assert.deepEqual(edited.facts.positions,original.facts.positions);
  const affinity=helpers.candleAffiliationAt(merged,person,event);assert.equal(affinity.text,'测试高中');assert.match(affinity.title,/仅此事件的时间范围/);
  const scope=helpers.buildRiverScope({subjectIds:[person],events:merged.events,people:new Map(merged.people.map(p=>[p.id,p])),...helpers.careerIndex(merged),meta:merged.meta});
  assert.equal(scope.tracks.find(t=>t.person===person).placement(helpers.careerDate(event.date)),org);
  assert.equal(scope.tracks.find(t=>t.person===person).placement(helpers.careerDate('2010')),null);
  const replaced=applyResumeOperation(edited,operation('另一所高中'),base).pack,reprojected=mergeResumeCatalog(base,replaced);
  assert.equal(helpers.candleAffiliationAt(reprojected,person,reprojected.events.find(e=>e.id===high.id)).text,'另一所高中');
  assert(!reprojected.positions.some(p=>p.displayFromEvent===high.id&&p.org===org));
  const removed=applyResumeOperation(replaced,{kind:'delete-event',id:high.id},base).pack;assert(!mergeResumeCatalog(base,removed).positions.some(p=>p.displayFromEvent===high.id));
});

test('a private resume feeds identical canonical event IDs to the river and K line',()=>{
  const pack=make(fixture()),merged=mergeResumeCatalog(base,pack),data=projectCatalogViews(merged).viewData;
  const person=pack.facts.people[0].id,people=new Map(data.people.map(p=>[p.id,p]));
  const scope=helpers.buildRiverScope({subjectIds:[person],events:data.events,people,...helpers.careerIndex(data),meta:data.meta});
  const story=helpers.buildRiverCandleStory(data,{...candleConfig,subject:person});
  assert.deepEqual([...story.chapters].map(c=>c.eventId),[...scope.nodes].map(n=>n.record.id));
  assert.equal(story.chapters.length,3);
  assert(story.chapters.every(chapter=>chapter.age===null));
  assert.equal(story.chapters[1].spotlight,'加入 Example Company');
  assert.equal(story.chapters[0].spotlight,'');
  assert.equal(story.chapters[2].date,'2018-04');
});

test('the personal time origin prefers sourced birth, then a marked birth estimate, then the first event',()=>{
  const first=make(fixture());assert.equal(mergeResumeCatalog(base,first).meta.privateResume.timelineStart.kind,'first_event');
  assert.equal(mergeResumeCatalog(base,first).meta.privateResume.timelineStart.date,'2012');
  const estimated=addResumeEarlyLife(first,{reviewedOn:'2026-11-29'}),start=mergeResumeCatalog(base,estimated).meta.privateResume.timelineStart;
  assert.equal(start.kind,'estimated_birth');assert.equal(start.date,'1994');
  const corrected=applyResumeOperation(estimated,{kind:'save-event',id:start.eventId,data:{title:'出生',date:'1993-06-15',type:'life',summary:'本人补充',score:0,highlight:false}},base).pack;
  const precise=mergeResumeCatalog(base,corrected).meta.privateResume.timelineStart;assert.equal(precise.kind,'birth');assert.equal(precise.date,'1993-06-15');
});

test('facts keep open ends and undated projects, while the view identifies its chart-only boundary',()=>{
  const pack=make(fixture()),merged=mergeResumeCatalog(base,pack);
  assert.equal(pack.facts.positions[1].end,null);
  assert.equal(merged.positions[1].end,base.meta.asOf);
  assert.equal(merged.positions[1].sourceEnd,null);
  assert.equal(merged.positions[1].endIsDisplayBoundary,true);
  assert.match(helpers.careerRangeLabel(merged.positions[1]),/至今.*待确认/);
  assert.equal(pack.undatedRecords.length,1);
  assert.equal(pack.projects[0].end,'2018-08');assert.notEqual(pack.projects[0].end,pack.facts.positions[1].end);
  assert(!merged.events.some(e=>e.title==='Project B'));
  const result=helpers.candleAffiliationAt(merged,pack.facts.people[0].id,merged.events[2]);
  assert.equal(result.label,'该阶段机构');assert.match(result.title,/资料更新时间待确认/);
});

test('private overlays preserve the public catalog, reuse exact organizations, and isolate IDs',()=>{
  const before=structuredClone(base),pack=make(fixture()),merged=mergeResumeCatalog(base,pack);
  assert.deepEqual(base,before);assert.equal(merged.groups.filter(g=>g.id==='known-school').length,1);
  assert.equal(pack.facts.groups.length,1);
  assert.throws(()=>mergeResumeCatalog(merged,pack),/collision/);
  const wrong=fixture();wrong.organizations[0].name='Different Research Institute';
  assert.throws(()=>make(wrong),/Unconfirmed existing organization/);
});

test('an existing preview supplies a public snapshot without its previous private overlay',()=>{
  const pack=make(fixture()),snapshot=mergeResumeCatalog(base,pack),publicBase=resumePublicSnapshot(snapshot);
  assert.deepEqual(publicBase,base);
  const rebuilt=mergeResumeCatalog(publicBase,pack);
  assert.equal(rebuilt.people.length,snapshot.people.length);assert.equal(rebuilt.events.length,snapshot.events.length);
  assert.equal(Object.keys(rebuilt.sources).length,Object.keys(snapshot.sources).length);
});

test('every event needs an explicit editorial decision and changes invalidate its saved review',()=>{
  const input=fixture();input.reviews.pop();assert.throws(()=>make(input),/Missing explicit event review/);
  const pack=make(fixture());pack.facts.events[0].date='2013';
  assert.throws(()=>mergeResumeCatalog(base,pack),/Event facts changed/);
  const invalid=fixture();invalid.reviews[0].score=4;assert.throws(()=>make(invalid),/Invalid reviewed emotion/);
});

test('career changes reference an existing event instead of adding another fact',()=>{
  const input=fixture();input.careerChanges=[{id:'move',eventId:'employment',date:'2016',from:'school',to:'company',kind:'move',sourceIds:['education','employment']}];
  const pack=make(input),merged=mergeResumeCatalog(base,pack);
  assert.equal(merged.events.length,3);assert.equal(merged.careerChanges[0].eventId,merged.events[1].id);
  assert.equal(helpers.careerIndex(merged).branches.forEvent(merged.events[1].id).length,1);
  input.careerChanges[0].eventId='missing';assert.throws(()=>make(input),/Unknown career event/);
});

test('source evidence, date precision and independent project dates cannot silently disappear',()=>{
  const missing=fixture();missing.events[0].sourceIds=['missing'];assert.throws(()=>make(missing),/Unknown resume source/);
  const page=fixture();page.sources.education.page=3;assert.throws(()=>make(page),/outside document/);
  const mismatch=fixture();mismatch.events[0].precision='day';assert.throws(()=>make(mismatch),/precision/);
  const inherited=fixture();inherited.undatedRecords[0].start='2016';assert.throws(()=>make(inherited),/inherited dates/);
  for(const date of ['2025-02-29','2026-13','2026-04-31','2026/01'])assert.throws(()=>validateResumeDate(date),/Invalid resume date/);
  validateResumeDate('2024-02-29');
});

test('private sources are escaped evidence labels, never fabricated public links',()=>{
  const pack=make(fixture()),source=Object.values(pack.facts.sources)[0];
  const html=helpers.sourceLinkHTML({...source,quote:'<script>alert(1)</script>'});
  assert.match(html,/私人资料/);assert(!html.includes('href='));assert(!html.includes('<script>'));
  assert.match(helpers.sourceLinkHTML({access:'paper',url:'https://example.com/paper',title:'Paper',publisher:'Publisher'}),/href="https:\/\/example.com\/paper"/);
});

test('personal resumes stay visible before their first event and throughout bulk actor rotation and reverse seeking',()=>{
  const pack=make(fixture()),personal=pack.facts.people[0].id;
  const publicPeople=Array.from({length:7},(_,i)=>({id:'public-'+i,name:'Public Person '+i,label:'Person '+i}));
  const publicOrgs=publicPeople.map((p,i)=>({id:'org-'+i,name:'Organization '+i,label:'Org '+i,series:1}));
  const publicEvents=publicPeople.map((p,i)=>({id:'public-event-'+i,lane:p.id,people:[p.id],relatedOrganizations:[publicOrgs[i].id],date:String(2000+i),precision:'year',type:'work',short:'开始工作',title:p.name+' starts work',summary:'A different person',sourceIds:[],emotion:{polarity:'neutral',intensity:0,reason:'ordinary'},spotlight:false}));
  const merged=mergeResumeCatalog({...base,people:publicPeople,groups:[...base.groups,...publicOrgs],events:publicEvents},pack);
  const people=new Map(merged.people.map(p=>[p.id,p])),index=helpers.careerIndex(merged),owners=new Map([...people,...index.orgs]);
  for(const subjectIds of [[],publicPeople.map(p=>p.id),publicOrgs.map(o=>o.id),[publicPeople[0].id]]){
    const scope=helpers.buildRiverScope({subjectIds,persistentActors:[personal],events:merged.events,people,...index,meta:merged.meta});
    const history=helpers.buildRiverActorHistory(scope.nodes,scope.pinnedActors,node=>helpers.riverActorsForEvent(node,scope,people,owners));
    assert(history.initial.has(personal));assert(scope.tracks.some(t=>t.person===personal));
    for(const frame of [...history.frames].reverse()){assert(frame.has(personal),'Personal actor was evicted');assert(frame.size<=5);}
    const privateNode=scope.nodes.find(n=>n.record.lane===personal);
    assert(privateNode);assert(helpers.riverActorsForEvent(privateNode,scope,people,owners).includes(personal));
    for(const node of scope.nodes.filter(n=>n.record.lane!==personal))assert(!node.record.people.includes(personal),'Pinning must not invent participation');
  }
  const story=helpers.buildRiverCandleStory(merged,{...candleConfig,subject:publicPeople[0].id});
  assert.equal(story.chapters.length,1);assert.equal(story.chapters[0].eventId,publicEvents[0].id);
});

test('Chinese avatar and watermark marks use a surname instead of half of a personal name',()=>{
  const person={id:'private-name',name:'林晓晨',label:'林晓晨'};
  assert.equal(helpers.subjectMonogram(person),'林');
  assert.equal(helpers.subjectMonogram({name:'欧阳某某',label:'欧阳某某'}),'欧阳');
  assert.equal(helpers.subjectMonogram({name:'Geoffrey Hinton',label:'Hinton'}),'GH');
  const avatar=decodeURIComponent(helpers.portraitURL(person));
  assert(avatar.includes('>林</text>'));assert(!avatar.includes('林晓'));
});

test('opt-in early-life estimates use undergraduate admission directly and never become verified birth facts',()=>{
  const original=make(fixture()),snapshot=structuredClone(original);
  const pack=addResumeEarlyLife(original,{reviewedOn:'2026-11-28'});
  assert.deepEqual(original,snapshot);assert.equal(pack.earlyLife.events.length,4);
  const byStage=new Map(pack.earlyLife.events.map(e=>[e.id.split('-').at(-1),e]));
  assert.equal(byStage.get('birth').date,'1994');assert.equal(byStage.get('primary').date,'2000');
  assert.equal(byStage.get('middle').date,'2006');assert.equal(byStage.get('high').date,'2009');
  for(const event of pack.earlyLife.events){
    assert.equal(event.precision,'year');assert.deepEqual(event.relatedOrganizations,[]);
    assert.equal(event.dateEvidence.anchorIds[0],original.facts.events[0].id);
  }
  const merged=mergeResumeCatalog(base,pack),people=new Map(merged.people.map(p=>[p.id,p]));
  const lives=helpers.buildPersonLifeIndex(merged.events,people),life=lives.get(pack.facts.people[0].id);
  assert.equal(life.birth,undefined);assert.equal(life.birthEstimate.date,'1994');
  assert.equal(helpers.personAgeLabel(life,byStage.get('birth'),{birthEvent:true}).text,'约 0 岁＊');
  assert.equal(helpers.personAgeLabel(life,byStage.get('primary')).text,'约 6 岁＊');
  assert.match(helpers.eventDateLabel(byStage.get('birth')).note,/出生年份估计/);
  assert.match(helpers.eventDateEvidenceText(byStage.get('primary')),/入学年份估计/);
  const story=helpers.buildRiverCandleStory(merged,{...candleConfig,subject:pack.facts.people[0].id});
  assert.equal(story.chapters.length,7);
  for(const chapter of story.chapters.filter(c=>c.record.dateEvidence?.kind==='estimated')){
    assert.equal(chapter.emotion.polarity,'neutral');assert.equal(chapter.emotion.intensity,0);assert.equal(chapter.spotlight,'');
  }
});

test('documented births and early school records take priority over estimates',()=>{
  const input=fixture();input.person.birthDate='1989';
  input.events.push({id:'birth',date:'1989',precision:'year',type:'life',short:'出生',title:'Test Person 出生',summary:'原文记载出生年',sourceIds:['employment']});
  input.reviews.push({eventId:'birth',score:0,spotlight:false,reason:'明确出生记录，普通展示'});
  input.events.push({id:'primary',date:'1996',precision:'year',type:'education',short:'小学入学',title:'Test Person 小学入学',summary:'已有小学入学记录',sourceIds:['education']});
  input.reviews.push({eventId:'primary',score:0,spotlight:false,reason:'明确小学入学记录，普通展示'});
  const pack=addResumeEarlyLife(make(input),{reviewedOn:'2026-11-28'});
  assert.equal(pack.earlyLife.events.length,2);
  assert(pack.earlyLife.events.every(e=>e.type==='education'&&e.dateEvidence.anchorIds[0].endsWith('-birth')));
  assert.equal(pack.earlyLife.plans[0].birthYearEstimate,null);
  const merged=mergeResumeCatalog(base,pack),people=new Map(merged.people.map(p=>[p.id,p]));
  assert.equal(helpers.buildPersonLifeIndex(merged.events,people).get(pack.facts.people[0].id).birth.date,'1989');
});

test('undergraduate completion can anchor a four-year estimate while unrelated education cannot',()=>{
  const input=fixture();input.events[0]={...input.events[0],date:'2016',short:'本科阶段结束',title:'本科学习阶段结束'};
  const pack=addResumeEarlyLife(make(input),{reviewedOn:'2026-11-28'});
  assert.equal(pack.earlyLife.plans[0].anchorKind,'undergraduate_completion');
  assert.equal(pack.earlyLife.plans[0].birthYearEstimate,1994);
  assert.equal(pack.earlyLife.events[0].dateEvidence.ageAnchor.typicalAge,22);
  const unrelated=fixture();unrelated.positions[0].role='研究生';
  assert.equal(addResumeEarlyLife(make(unrelated),{reviewedOn:'2026-11-28'}).earlyLife.events.length,0);
});
