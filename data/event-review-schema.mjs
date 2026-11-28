import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Key order is irrelevant; author/source order and the original date precision are not.
export function eventReviewFingerprint(record){
  const {emotion,spotlight,...facts}=record;
  const canonical=value=>Array.isArray(value)?value.map(canonical):
    value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
  return createHash('sha256').update(JSON.stringify(canonical(facts))).digest('hex').slice(0,24);
}

export function validateEventReviews(records,rows){
  const reviews=new Map();
  for(const row of rows){
    assert(Array.isArray(row)&&row.length===5,'Invalid event review row');
    const [id,score,headline,reason,fingerprint]=row;
    assert(!reviews.has(id),`Duplicate event review: ${id}`);
    assert(Number.isInteger(score)&&score>=-3&&score<=3,`Invalid reviewed emotion: ${id}`);
    assert(headline===false||typeof headline==='string'&&headline.trim()&&headline.length<=60,`Invalid reviewed headline: ${id}`);
    assert(typeof reason==='string'&&reason.trim(),`Missing editorial reason: ${id}`);
    assert.match(fingerprint,/^[a-f0-9]{24}$/,`Invalid event review fingerprint: ${id}`);
    reviews.set(id,row);
  }
  const ids=new Set(records.map(record=>record.id));
  for(const id of reviews.keys())assert(ids.has(id),`Orphan event review: ${id}`);
  for(const record of records){
    const fingerprint=eventReviewFingerprint(record),review=reviews.get(record.id);
    assert(review,`Missing explicit event review: ${record.id}; current facts=${fingerprint}. Review the record and add a row in data/event-reviews.mjs.`);
    assert.equal(review[4],fingerprint,`Event facts changed; re-review emotion and importance: ${record.id}; current facts=${fingerprint}`);
  }
}
