import test from 'node:test';
import assert from 'node:assert/strict';
import {validateReviewedDateChange as validate} from './lib/date-provenance.mjs';

test('precision refinements cannot silently change the historical year',()=>{
  validate({id:'refined',date:'1997-08',dateEvidence:{kind:'verified',originalDate:'1997'}});
  assert.throws(()=>validate({id:'wrong-year',date:'1998',dateEvidence:{kind:'verified',originalDate:'1997'}}),/Changed year without review/);
});

test('documented corrections must bind the verified old and new dates',()=>{
  const record={id:'corrected',date:'1998',dateEvidence:{kind:'verified',originalDate:'1997',correction:{from:'1997',to:'1998'}}};
  validate(record);
  for(const [changes,message] of [
    [{kind:'inferred'},/Unverified date correction/],
    [{correction:{from:'1996',to:'1998'}},/Correction origin mismatch/],
    [{correction:{from:'1997',to:'1999'}},/Correction target mismatch/],
  ])assert.throws(()=>validate({...record,dateEvidence:{...record.dateEvidence,...changes}}),message);
});
