import {subjectTypesFor} from '../../data/subject-types.mjs';
import {lifeTurningPoints} from '../../data/life-turning-points.mjs';
import {paperTimeline} from '../../data/paper-timeline.mjs';

// The same projection feeds the product and its coverage review. Career intervals
// crossing 1980 are clipped for display, and earlier facts stay in directory history.
export function projectCatalogViews(data){
 const {meta,events,positions,careerChanges}=data;
 const firstYear=String(meta.displayStart),inView=date=>date>=firstYear;
 const visibleChanges=careerChanges.filter(change=>inView(change.date)&&(!change.left||inView(change.left)));
 const visibleBranchIds=new Set(visibleChanges.map(change=>change.id));
 const visibleEvent=event=>inView(event.date)&&(!event.bioOnly||event.type==='life'&&event.short==='出生');
 const directoryHistory={
  events:events.filter(event=>!visibleEvent(event)||event.branch&&!visibleBranchIds.has(event.branch)),
  positions:positions.filter(role=>!inView(role.start)),
  careerChanges:careerChanges.filter(change=>!visibleBranchIds.has(change.id)),
 };
 const viewData={...data,meta:{...meta,coverageStart:meta.displayStart},subjectTypes:subjectTypesFor(data),
  paperTimeline,
  lifeTurningPoints:Object.fromEntries(data.people.filter(person=>lifeTurningPoints[person.id])
   .map(person=>[person.id,lifeTurningPoints[person.id]])),
  events:events.filter(visibleEvent).map(event=>{
   if(!event.branch||visibleBranchIds.has(event.branch))return event;
   const {branch,...record}=event;return record;
  }),
  positions:positions.filter(role=>inView(role.end)).map(role=>inView(role.start)?role:{...role,start:firstYear,continuesAtStart:true}),
  careerChanges:visibleChanges,
 };
 return {viewData,directoryHistory};
}
