// A string or false is required for every event; there is no intensity fallback.
// Edit the corresponding row in event-reviews.mjs.
import {eventReviewRows} from './event-reviews.mjs';
export const eventHighlights=Object.fromEntries(eventReviewRows.map(([id,,headline])=>[id,headline]));
