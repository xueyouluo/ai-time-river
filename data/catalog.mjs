// Public, fully reviewed catalog. Fact assembly is separate so editors can inspect
// a changed record and prepare an explicit review before strict validation.
import * as facts from './catalog-facts.mjs';
import {eventEmotions} from './event-emotions.mjs';
import {eventHighlights} from './event-highlights.mjs';
import {eventReviewRows} from './event-reviews.mjs';
import {validateEventReviews} from './event-review-schema.mjs';
import {validateEducationAgeEstimates} from './age-estimates.mjs';
import {organizationEventScopes,validateOrganizationEventScopes} from './organization-event-scopes.mjs';
import {subjectEventReviews,subjectReviewInfo} from './subject-event-reviews.mjs';
export {resources,groups,positions,careerChanges,people,sources} from './catalog-facts.mjs';
export const meta={...facts.meta,organizationEventScopes,subjectEventReviews,subjectReviewInfo};
validateEventReviews(facts.events,eventReviewRows);
validateEducationAgeEstimates(facts);
validateOrganizationEventScopes(facts);
export const events=facts.events.map(record=>({...record,emotion:eventEmotions[record.id],spotlight:eventHighlights[record.id]}));
