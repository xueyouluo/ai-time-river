import {readFileSync} from 'node:fs';
import {indexSubjectEventReviews} from './subject-event-review-schema.mjs';

const review=JSON.parse(readFileSync(new URL('./subject-event-reviews.json',import.meta.url),'utf8'));
export const subjectEventReviewRows=review.rows;
export const subjectEventReviews=indexSubjectEventReviews(subjectEventReviewRows);
export const subjectReviewInfo={schemaVersion:review.schemaVersion,reviewedOn:review.reviewedOn,method:review.method};
