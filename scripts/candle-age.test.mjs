import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as catalog from '../data/catalog.mjs';
import {candleConfig} from '../data/candles.mjs';
import {projectCatalogViews} from './lib/view-data.mjs';
const shared=['event-dates.js','visuals.js','ages.js','river/routes.js'].map(file=>
  readFileSync(new URL('../src/'+file,import.meta.url),'utf8')).join('\n');
const candles=readFileSync(new URL('../src/candles.js',import.meta.url),'utf8').split('(() => {')[0];
const {buildRiverCandleStory:story,buildPersonLifeIndex,personAgeLabel}=vm.runInNewContext(
  shared+'\n'+candles+'\n({buildRiverCandleStory,buildPersonLifeIndex,personAgeLabel});');

test('the pictured Yao event carries his age at the event date and birth shows zero',()=>{
  const chapters=story(catalog,{...candleConfig,subject:'yaoshunyu-deepmind'}).chapters;
  assert.equal(chapters.find(c=>c.eventId==='enr-china-paper-2408-11123').age.text,'约 27 岁');
  assert.equal(chapters.find(c=>c.eventId==='yaoshunyu-deepmind-birth').age.text,'0 岁');
});

test('K-line age includes pre-timeline births and uses only the selected participant',()=>{
  const {viewData,directoryHistory}=projectCatalogViews(catalog);
  const people=new Map(catalog.people.map(p=>[p.id,p]));
  const lives=buildPersonLifeIndex(catalog.events,people);
  const selected=story(viewData,{...candleConfig,subject:'jensen'},directoryHistory.events);
  assert.equal(selected.chapters[0].age.text,'约 21 岁');
  for(const chapter of selected.chapters){
    assert.equal(chapter.age.text,personAgeLabel(lives.get('jensen'),chapter.record).text);
    assert(!chapter.age.text.includes('Hinton'));
  }
});

test('missing birth evidence and organization stories never borrow another participant age',()=>{
  const noAge={...catalog,events:catalog.events.filter(e=>e.lane!=='yaoshunyu-deepmind'||e.type!=='life'&&e.type!=='education')};
  assert(story(noAge,{...candleConfig,subject:'yaoshunyu-deepmind'}).chapters.every(c=>c.age===null));
  assert(story(catalog,{...candleConfig,subject:'nvidia'}).chapters.every(c=>c.age===null));
});
