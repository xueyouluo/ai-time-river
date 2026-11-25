// Keep source precision visible; an estimated month is never presented as exact.
function eventDateLabel(record) {
  const {date,dateEvidence}=typeof record==='string'?{date:record}:record;
  const inferred=dateEvidence?.kind==='inferred';
  return {text:(inferred?'约 ':'')+date,note:inferred?'＊月份推断':''};
}

function eventDatePrecisionLabel(record) {
  return record.dateEvidence?.kind==='inferred'?'＊月份推断':
    {year:'精确到年',month:'精确到月',day:'精确到日'}[record.precision];
}

function eventDateEvidenceText(record) {
  const evidence=record.dateEvidence;
  return evidence?(evidence.kind==='inferred'?'＊月份推断：':'日期依据：')+evidence.basis:'';
}
