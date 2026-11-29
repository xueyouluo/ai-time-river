import {copyFile,readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as catalog from '../data/catalog.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {candleConfig} from '../data/candles.mjs';
import {projectCatalogViews} from './lib/view-data.mjs';
import {validateReviewedDateChange} from './lib/date-provenance.mjs';
import {writeResumeBrowserAssets} from './lib/resume-browser-assets.mjs';
import {validateSubjectEventReviews} from '../data/subject-event-review-schema.mjs';
import {subjectEventReviewRows} from '../data/subject-event-reviews.mjs';

const project=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const data=curateCatalog(catalog);
validateSubjectEventReviews(data,subjectEventReviewRows);
const {meta,people,groups,sources,events,resources,positions,careerChanges}=data;
assert(Number.isInteger(meta.displayStart) && meta.displayStart>=meta.coverageStart && meta.displayStart<meta.coverageEnd);
const ids=new Set(), lanes=new Set([...groups,...people].map(x=>x.id));
const organizationIds=new Set(groups.map(org=>org.id));
const personIds=new Set(people.map(person=>person.id));
assert.equal(lanes.size,groups.length+people.length,'Duplicate lane');
function checkDate(date) {
  assert.match(date,/^\d{4}(-\d{2})?(-\d{2})?$/);
  const full=date.length===4?date+'-01-01':date.length===7?date+'-01':date;
  assert.equal(new Date(full+'T00:00:00Z').toISOString().slice(0,10),full);
  assert(full>=meta.coverageStart+'-01-01' && full<=meta.asOf,`Out of range: ${date}`);
}
function checkSources(sourceIds) {
  assert(sourceIds.length>0);
  for(const id of sourceIds) assert(sources[id],`Unknown source: ${id}`);
}
for (const event of events) {
  assert(!ids.has(event.id),`Duplicate event: ${event.id}`); ids.add(event.id);
  assert(lanes.has(event.lane),`Unknown lane: ${event.lane}`);
  checkDate(event.date);
  const expected=event.date.length===4?'year':event.date.length===7?'month':'day';
  assert.equal(event.precision,expected,`Precision mismatch: ${event.id}`);
  checkSources(event.sourceIds);
  assert(event.spotlight===false||typeof event.spotlight==='string'&&event.spotlight.trim()&&event.spotlight.length<=60,`Missing or invalid explicit event headline: ${event.id}`);
  assert(event.emotion,`Missing explicit event emotion: ${event.id}`);
  if(event.emotion){
    const {polarity,intensity,reason}=event.emotion;
    assert(['positive','neutral','negative'].includes(polarity),`Invalid event polarity: ${event.id}`);
    assert(Number.isInteger(intensity)&&intensity>=0&&intensity<=3,`Invalid event emotion strength: ${event.id}`);
    assert((polarity==='neutral')===(intensity===0),`Inconsistent event emotion: ${event.id}`);
    assert(reason?.trim(),`Missing event emotion interpretation: ${event.id}`);
  }
  if(event.dateEvidence){
    const evidence=event.dateEvidence;
    assert(['verified','inferred','estimated'].includes(evidence.kind),`Unknown date evidence: ${event.id}`);
    checkSources(evidence.sourceIds);
    if(evidence.kind==='estimated'){
      assert.equal(event.type,'education');assert.equal(event.precision,'year');
      checkDate(evidence.rangeStart);checkDate(evidence.rangeEnd);
      assert(evidence.rangeStart<=event.date&&event.date<=evidence.rangeEnd,`Invalid estimate range: ${event.id}`);
      assert(evidence.anchorIds?.length,`Missing estimate anchors: ${event.id}`);
      for(const id of evidence.anchorIds){
        const anchor=events.find(record=>record.id===id);
        assert(anchor&&anchor.lane===event.lane&&anchor.dateEvidence?.kind!=='estimated',`Invalid estimate anchor: ${id}`);
      }
      if(evidence.ageAnchor){
        const anchor=events.find(record=>record.id===evidence.ageAnchor.eventId);
        assert(evidence.anchorIds.includes(anchor?.id)&&anchor.type==='education',`Invalid age estimate anchor: ${event.id}`);
        assert([18,22].includes(evidence.ageAnchor.typicalAge),`Invalid age assumption: ${event.id}`);
      }
    }else{
      checkDate(evidence.originalDate);
      validateReviewedDateChange(event);
    }
    assert(evidence.basis?.trim()&&/^\d{4}-\d{2}-\d{2}$/.test(evidence.reviewedOn),`Missing date provenance: ${event.id}`);
    assert(evidence.sourceIds.every(id=>event.sourceIds.includes(id)),`Detached date source: ${event.id}`);
    if(evidence.kind==='inferred') assert.equal(event.precision,'month',`Estimated exact day: ${event.id}`);
  }
  for(const id of event.people||[]) assert(personIds.has(id),`Unknown person: ${id}`);
  for(const id of event.relatedOrganizations||[]) assert(organizationIds.has(id),`Unknown related organization: ${id}`);
  for(const member of event.participants||[]) {
    assert.equal(typeof member.name,'string',`Missing participant name: ${event.id}`);
    assert(member.name.trim() && member.role?.trim(),`Missing participant details: ${event.id}`);
    if(member.person) assert(personIds.has(member.person),`Unknown participant profile: ${member.person}`);
  }
  if(event.paper){
    assert(event.paper.title && event.paper.authors.length>0,`Missing paper citation: ${event.id}`);
    for(const author of event.paper.authors)assert(author.name && (!author.person||event.people.includes(author.person)));
  }
  if(event.model)assert(event.model.name && event.model.stage,`Missing model release metadata: ${event.id}`);
}
for(const role of positions) {
  assert(personIds.has(role.person) && organizationIds.has(role.org));
  checkDate(role.start);
  checkDate(role.end);
  assert(role.start<=role.end || role.start.startsWith(role.end+'-'),`Invalid interval: ${role.person}/${role.org}`);
  checkSources(role.sourceIds);
}
for(const change of careerChanges) {
  assert(personIds.has(change.person) && organizationIds.has(change.from) && organizationIds.has(change.to));
  assert(change.from!==change.to && ['move','parallel','resume','join'].includes(change.kind));
  const event=events.find(event=>change.eventId?event.id===change.eventId:event.branch===change.id);
  assert(event&&(event.lane===change.person||event.people?.includes(change.person)),`Missing branch event: ${change.id}`);
  if(change.eventId)assert(event.date.startsWith(change.date)||change.date.startsWith(event.date),`Shared branch date mismatch: ${change.id}`);
  else assert.equal(event.date,change.date,`Branch date mismatch: ${change.id}`);
  if(change.left) {
    checkDate(change.left);
    assert(change.left<=change.date || change.left.startsWith(change.date+'-'));
  }
}
for (const source of Object.values(sources)) {
  assert.equal(new URL(source.url).protocol,'https:');
  assert(['page','index','paper'].includes(source.access));
}
for (const person of people) {
  assert(events.some(e=>e.lane===person.id||e.people?.includes(person.id)),`Empty person: ${person.id}`);
  assert(positions.some(role=>role.person===person.id),`Missing career intervals: ${person.id}`);
  for(const note of person.educationNotes||[]){assert(note.text?.trim());checkSources(note.sourceIds);}
}
const firstYear=String(meta.displayStart);
const {viewData,directoryHistory}=projectCatalogViews(data);
const template=await readFile(resolve(project,'src/ai-almanac.template.html'),'utf8');
assert.equal((template.match(/__ALMANAC_DATA__/g)||[]).length,1);
const [styles,almanacApp,almanacLabels,sharedVisuals,navigation,eventDates,playback,ages]=await Promise.all(['almanac.css','almanac.js','almanac-labels.js','visuals.js','navigation.js','event-dates.js','playback.js','ages.js'].map(file=>readFile(resolve(project,'src',file),'utf8')));
const scriptJSON=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const almanac=template.replace('__ALMANAC_STYLES__',()=>styles).replace('__ALMANAC_DATA__','{}')
  .replace('__ALMANAC_RANGE__',()=>`${firstYear} — ${meta.asOf.slice(0,7)}`);
const [directoryTemplate,directoryStyles,directoryApp]=await Promise.all(
  ['directory.html','directory.css','directory.js'].map(file=>readFile(resolve(project,'src',file),'utf8'))
);
const directory=directoryTemplate.replace('__DIRECTORY_STYLES__',()=>directoryStyles)
  .replace('__DIRECTORY_HISTORY__','{}');
// A synchronous local script hydrates the existing JSON nodes before UI startup.
// Keeping data beside media supports a growing catalog without a large HTML fragment.
const dataRuntime=`for(const [id,value] of Object.entries(${scriptJSON({'aa-data':viewData,'ad-history':directoryHistory})})){\nconst node=document.getElementById(id);if(!node)throw new Error('Missing catalog data node: '+id);node.textContent=JSON.stringify(value);\n}\n`;
const riverDir=resolve(project,'src/river');
const [riverTemplate,riverStyles,riverRoutes,riverScene,riverLibrary,riverPicker,riverSearch,riverApp]=await Promise.all(
  ['river.html','river.css','routes.js','scene.js','library.js','picker.js','search.js','river.js'].map(file=>readFile(resolve(riverDir,file),'utf8'))
);
const allPortraitCredits=JSON.parse(await readFile(resolve(riverDir,'assets/portraits.json'),'utf8'));
const portraitCredits=Object.fromEntries(Object.entries(allPortraitCredits).filter(([id])=>personIds.has(id)));
const logoCredits=JSON.parse(await readFile(resolve(riverDir,'assets/organizations.json'),'utf8'));
const artworkThemes=['birth','study','graduation','joining','leaving','appointment','founding','collaboration',
  'merger','finance','publication','research','release','preview','open-release','award','remembrance'];
const artworkFiles=artworkThemes.map(id=>'paintings/'+id+'.webp');
const images=Object.fromEntries(artworkThemes.map((id,index)=>[id,'./assets/'+artworkFiles[index]]));
const avatarGroups=[['people',portraitCredits,personIds],['organizations',logoCredits,organizationIds]];
const avatarFiles=avatarGroups.flatMap(([folder,records,validIds])=>Object.entries(records).map(([id,credit])=>{
  assert(validIds.has(id) && /^[a-z0-9-]+$/.test(id) && credit.author && new URL(credit.url).protocol==='https:',`Invalid avatar credit: ${id}`);
  assert(!Object.hasOwn(images,id),`Duplicate image id: ${id}`);
  const file=folder+'/'+id+'.webp';
  images[id]='./assets/'+file;
  return file;
}));
assert(personIds.has(candleConfig.person));
assert(candleConfig.duration>0&&candleConfig.sourceStart>=0);
assert(candleConfig.sourceStart+candleConfig.duration<=candleConfig.sourceDuration);
assert.equal(createHash('sha256').update(await readFile(resolve(project,'src/assets',candleConfig.track))).digest('hex'),candleConfig.sourceSha256,'Candle timing belongs to a different recording');
assert.equal(createHash('sha256').update(await readFile(resolve(project,'src/assets',candleConfig.clip))).digest('hex'),candleConfig.clipSha256,'Candle timing belongs to a different excerpt');
assert(candleConfig.beatTimes.every((at,index,all)=>at>=0&&at<candleConfig.duration&&(!index||at>all[index-1])));
const [candleTemplate,candleStyles,candleApp]=await Promise.all(
  ['candles.html','candles.css','candles.js'].map(file=>readFile(resolve(project,'src',file),'utf8'))
);
const candleView=candleTemplate.replace('__CANDLE_STYLES__',()=>candleStyles).replace('__CANDLE_DATA__',()=>scriptJSON(candleConfig));
const candleDependencies='timeline,assets,careerIndex,careerDate,directoryInstitutions,buildRiverScope,createTimelineMilestoneFilter,eventEmotion,eventSubjectPerspective,eventArtwork,eventDateLabel,eventDisplayTitle,eventActionLabel,eventRelations,eventRelationsHTML,safeText,sourceLinkHTML,subjectMonogram,portraitURL,almanacRoute,riverEventIcons,eventDatePrecisionLabel,buildPersonLifeIndex,personAgeLabel,isBirthRecord';
const candleRuntime=`function initializeCandleView({${candleDependencies}}){\n${candleApp}\n}`;
const riverRuntime=`{
const assets=${scriptJSON(images)};
const credits=${scriptJSON({...portraitCredits,...logoCredits})};
${eventDates}
${playback}
${sharedVisuals}
${ages}
${navigation}
${almanacLabels}
${almanacApp}
${directoryApp}
${riverRoutes}
${riverScene}
${riverLibrary}
${riverPicker}
${riverApp}
${riverSearch}
initializeCandleView({${candleDependencies}});
}`;
// Data, application code and media are same-origin assets; the DOM remains small.
const fragment=`${riverTemplate.replace('__RIVER_STYLE__',()=>riverStyles).replace('__DIRECTORY_VIEW__',()=>directory)
  .replace('__CANDLE_VIEW__',()=>candleView)
  .replace('__PARALLEL_VIEW__',()=>`<section class="rv-archive" id="parallel" aria-labelledby="parallel-title">${almanac}</section>`)}
<script src="./assets/almanac-data.js"></script>
<script src="./assets/candles-runtime.js"></script>
<script src="./assets/river-runtime.js"></script>`.replace(/^[ \t]+/gm,'');
assert(Buffer.byteLength(fragment)<1_000_000);
assert(!/<(?:html|body|head)(?:\s|>)/i.test(fragment));
const standalone=process.argv[2]==='--page';
const outputPath=process.argv[standalone?3:2];
const target=outputPath?resolve(outputPath):resolve(project,standalone?'output/index.html':'output/ai-almanac.html');
const favicon=standalone?(await readFile(resolve(project,'src/favicon.svg'))).toString('base64'):'';
const document=standalone?`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#030813">
<title>同一时代 · AI 人物年鉴</title>
<link rel="icon" type="image/svg+xml" sizes="any" href="data:image/svg+xml;base64,${favicon}">
<style>html,body{margin:0;background:#030813;color-scheme:dark}</style>
</head>
<body>${fragment}</body>
</html>`:fragment;
const assetDir=resolve(dirname(target),'assets');
await Promise.all(['paintings',...avatarGroups.map(([folder])=>folder)].map(folder=>mkdir(resolve(assetDir,folder),{recursive:true})));
await Promise.all([...artworkFiles,...avatarFiles].map(file=>copyFile(resolve(riverDir,'assets',file),resolve(assetDir,file))));
await copyFile(resolve(project,'src/assets',candleConfig.track),resolve(assetDir,candleConfig.track));
await copyFile(resolve(project,'src/assets',candleConfig.clip),resolve(assetDir,candleConfig.clip));
await copyFile(resolve(project,'src/candles-export.mjs'),resolve(assetDir,'candles-export.mjs'));
await writeFile(resolve(assetDir,'candles-runtime.js'),candleRuntime);
await writeFile(resolve(assetDir,'almanac-data.js'),dataRuntime);
await writeFile(resolve(assetDir,'river-runtime.js'),riverRuntime);
await copyFile(resolve(project,'src/river/beat.mjs'),resolve(assetDir,'river-beat.mjs'));
await copyFile(resolve(project,'src/resume-upload.html'),resolve(dirname(target),'resume-upload.html'));
await copyFile(resolve(project,'src/resume-editor.html'),resolve(dirname(target),'resume-editor.html'));
for(const file of ['resume-upload.css','resume-upload.js','resume-editor.css','resume-editor.js','resume-editor-controls.js','resume-editor-timeline.js'])await copyFile(resolve(project,'src',file),resolve(assetDir,file));
await writeResumeBrowserAssets(assetDir);
await writeFile(resolve(assetDir,'resume-public-data.json'),scriptJSON({viewData,directoryHistory}));
await copyFile(resolve(project,'src/resume-example.json'),resolve(assetDir,'resume-example.json'));
await mkdir(resolve(assetDir,'time-river-life'),{recursive:true});
await copyFile(resolve(project,'skills/time-river-life/SKILL.md'),resolve(assetDir,'time-river-life/SKILL.md'));
await writeFile(resolve(dirname(target),'my-life.html'),document.replace('<script src="./assets/almanac-data.js"></script>','').replace('<script src="./assets/river-runtime.js"></script>','<script type="module" src="./assets/resume-view.js"></script>'));
await writeFile(target,document);
if(!process.argv.includes('--no-data-export'))await writeFile(resolve(project,'data/ai-almanac.json'),JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify({people:people.length,organizations:groups.length,events:events.length,papers:events.filter(item=>item.paper).length,models:events.filter(item=>item.model).length,positions:positions.length,branches:careerChanges.length,sources:Object.keys(sources).length,through:meta.asOf,bytes:Buffer.byteLength(document),dataBytes:Buffer.byteLength(dataRuntime),output:target}));
