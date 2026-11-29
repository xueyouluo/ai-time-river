// One chronological list drives both the vertical timeline and its live edit
// preview. Dates keep their precision; pending records always follow dated ones.
export function projectResumeTimeline(records,{draft=null}={}){
  const entries=records.filter(row=>row.id!==draft?.replacesId).map(row=>({...row}));
  if(draft)entries.push({...draft,id:draft.id||'__draft',preview:true});
  return entries.sort((a,b)=>Number(!a.date)-Number(!b.date)||(a.date||'').localeCompare(b.date||'')||(a.preview?1:b.preview?-1:a.id.localeCompare(b.id)));
}
