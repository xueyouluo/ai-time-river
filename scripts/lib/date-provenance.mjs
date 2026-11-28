import assert from 'node:assert/strict';

// Precision refinements keep their year. A corrected historical date needs an
// explicit from/to decision as well as the sources, basis and review date that
// the caller validates on dateEvidence. Fact fingerprints cover this decision.
export function validateReviewedDateChange({id,date,dateEvidence:evidence}){
  if(evidence.correction){
    assert.equal(evidence.kind,'verified',`Unverified date correction: ${id}`);
    assert.equal(evidence.correction.from,evidence.originalDate,`Correction origin mismatch: ${id}`);
    assert.equal(evidence.correction.to,date,`Correction target mismatch: ${id}`);
  }else{
    assert.equal(evidence.originalDate.slice(0,4),date.slice(0,4),`Changed year without review: ${id}`);
  }
}
