import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {resumeTimelineViews,resumeDataRuntime} from './lib/resume-runtime.mjs';

function fixture(){return {viewData:{meta:{coverageStart:1980,displayStart:1980,coverageEnd:2026,privateResume:{personIds:['me'],timelineStart:{date:'1990',eventId:'my-birth',kind:'estimated_birth'}}},events:[{id:'public-1984',date:'1984'},{id:'my-birth',date:'1990'},{id:'later',date:'2005'}]},directoryHistory:{events:[{id:'public-birth',date:'1969'}],positions:[],careerChanges:[]}};}

test('a personal timeline begins at birth while earlier public events remain in biography history',()=>{
  const original=fixture(),before=structuredClone(original),result=resumeTimelineViews(original.viewData,original.directoryHistory);
  assert.equal(result.viewData.meta.coverageStart,1989);assert.equal(result.viewData.meta.privateResume.timelineMode,'life');
  assert.deepEqual(result.viewData.events.map(e=>e.id),['my-birth','later']);assert(result.directoryHistory.events.some(e=>e.id==='public-1984'));
  assert.deepEqual(original,before);
});
test('all-years and an explicit older event link preserve access to the public timeline',()=>{
  for(const options of [{allYears:true},{eventId:'public-1984'}]){
    const original=fixture(),result=resumeTimelineViews(original.viewData,original.directoryHistory,options);
    assert.equal(result.viewData.meta.coverageStart,1980);assert.equal(result.viewData.meta.privateResume.timelineMode,'all');assert.equal(result.viewData.events.length,3);
  }
});
test('a public view is unchanged and a personal view without birth uses its first sourced event',()=>{
  const original=fixture();delete original.viewData.meta.privateResume;
  assert.equal(resumeTimelineViews(original.viewData,original.directoryHistory).viewData,original.viewData);
  original.viewData.meta.privateResume={personIds:['me'],timelineStart:{date:'2005',eventId:'later',kind:'first_event'}};
  const result=resumeTimelineViews(original.viewData,original.directoryHistory);assert.equal(result.viewData.meta.coverageStart,2004);assert.equal(result.viewData.events.length,1);
});
test('the generated page runtime selects the same window and does not insert raw document HTML',()=>{
  const {viewData,directoryHistory}=fixture();viewData.events[0].summary='<script>private document text</script>';
  const script=resumeDataRuntime(viewData,directoryHistory);assert(!script.includes('<script>'));
  const nodes={'aa-data':{textContent:''},'ad-history':{textContent:''}};
  vm.runInNewContext(script,{URL,URLSearchParams,location:{hash:'#time-river/all',search:'',href:'http://127.0.0.1:4186/'},document:{getElementById:id=>nodes[id],querySelector:()=>null}});
  assert.equal(JSON.parse(nodes['aa-data'].textContent).meta.coverageStart,1989);
  assert(JSON.parse(nodes['ad-history'].textContent).events.some(e=>e.id==='public-1984'));
});
test('the opening year is visual context while the sourced birth and older history remain intact',()=>{
  const original=fixture();original.viewData.events.push({id:'context-before-birth',date:'1989-12-01'});
  const result=resumeTimelineViews(original.viewData,original.directoryHistory);
  assert.equal(result.viewData.meta.displayStart,1989);
  assert.equal(result.viewData.meta.privateResume.timelineStart.date,'1990');
  assert.equal(result.viewData.events.find(e=>e.id==='my-birth').date,'1990');
  assert(result.viewData.events.some(e=>e.id==='context-before-birth'));
  assert(result.directoryHistory.events.some(e=>e.id==='public-1984'));
});
