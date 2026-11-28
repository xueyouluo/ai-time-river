// Shared explicit decisions; edit the corresponding row in event-reviews.mjs.
import {eventReviewRows} from './event-reviews.mjs';
export const eventEmotions=Object.fromEntries(eventReviewRows.map(([id,score,,reason])=>[id,{
  polarity:score>0?'positive':score<0?'negative':'neutral',intensity:Math.abs(score),reason,
}]));
