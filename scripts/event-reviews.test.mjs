import test from 'node:test';
import assert from 'node:assert/strict';
import {events} from '../data/catalog.mjs';
import {eventReviewRows} from '../data/event-reviews.mjs';
import {eventReviewFingerprint,validateEventReviews} from '../data/event-review-schema.mjs';

test('all canonical events, including early history and estimates, have explicit editorial decisions',()=>{
  validateEventReviews(events,eventReviewRows);
  assert.equal(eventReviewRows.length,events.length);
  for(const event of events){
    assert(event.emotion?.reason.trim(),event.id);
    assert(event.spotlight===false||typeof event.spotlight==='string',event.id);
    if(event.dateEvidence?.kind==='estimated'||event.type==='life'&&event.short==='出生'){
      assert.equal(event.emotion.polarity,'neutral',event.id);
      assert.equal(event.emotion.intensity,0,event.id);
      assert.equal(event.spotlight,false,event.id);
    }
  }
});

test('new, removed and duplicate records cannot bypass the review requirement',()=>{
  const added={...events[0],id:'needs-editorial-review'};
  assert.throws(()=>validateEventReviews([...events,added],eventReviewRows),/Missing explicit event review: needs-editorial-review/);
  assert.throws(()=>validateEventReviews(events.slice(1),eventReviewRows),/Orphan event review/);
  assert.throws(()=>validateEventReviews(events,[...eventReviewRows,eventReviewRows[0]]),/Duplicate event review/);
});

test('a changed historical record requires another review while presentation choices remain editable',()=>{
  for(const patch of [{date:'2026-11-26'},{title:'Changed factual claim'},{sourceIds:['different-evidence']}]){
    assert.throws(()=>validateEventReviews([{...events[0],...patch},...events.slice(1)],eventReviewRows),/Event facts changed/);
  }
  const original=events[0];
  assert.equal(eventReviewFingerprint(original),eventReviewFingerprint({...original,emotion:{polarity:'neutral',intensity:0,reason:'新的编辑解读'},spotlight:false}));
  assert.equal(eventReviewFingerprint(original),eventReviewFingerprint(Object.fromEntries(Object.entries(original).reverse())));
});

test('career departures and scientific honours do not inherit their event-type emotions',()=>{
  const byId=new Map(events.map(event=>[event.id,event]));
  for(const id of ['hinton-google-end','mira-openai-exit','zhang-ceo-handover'])assert.equal(byId.get(id).emotion.polarity,'neutral',id);
  assert.equal(byId.get('tang-death').emotion.polarity,'negative');
  assert.equal(byId.get('jensen-architecture-crisis').emotion.polarity,'negative');
  assert.equal(byId.get('jiansun-prize').emotion.polarity,'positive');
  assert.equal(byId.get('hinton-vinfuture').spotlight,false);
  assert.equal(byId.get('hinton-vinfuture').emotion.intensity,2);
  assert.equal(byId.get('hinton-google-end').emotion.intensity,0);
  assert.equal(typeof byId.get('hinton-google-end').spotlight,'string');
});
