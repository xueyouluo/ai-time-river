import * as catalog from '../data/catalog.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {subjectEventReviewRows} from '../data/subject-event-reviews.mjs';
import {validateSubjectEventReviews,subjectReviewPairs} from '../data/subject-event-review-schema.mjs';

const data=curateCatalog(catalog),coverage=validateSubjectEventReviews(data,subjectEventReviewRows),pairs=subjectReviewPairs(data);
const scores={},changed=[];
for(const [eventId,subjectId,score,reason] of subjectEventReviewRows){
  scores[score]=(scores[score]||0)+1;
  const {event,subject}=pairs.get(eventId+'|'+subjectId),canonical=event.emotion.intensity*(event.emotion.polarity==='negative'?-1:1);
  if(score!==canonical)changed.push({eventId,subject:subject.name,canonicalScore:canonical,subjectScore:score,reason});
}
console.log(JSON.stringify({...coverage,scores,differentFromCanonical:changed.length},null,2));
if(process.argv.includes('--differences'))console.log(JSON.stringify(changed,null,2));
