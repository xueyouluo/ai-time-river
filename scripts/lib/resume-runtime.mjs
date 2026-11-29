// Choose a display window without deleting the public history or changing the
// saved resume. Kept self-contained so the identical function runs on the page.
export function resumeTimelineViews(viewData,directoryHistory,{allYears=false,eventId=null}={}){
  const personal=viewData.meta.privateResume,start=personal?.timelineStart;
  if(!start)return {viewData,directoryHistory};
  const firstYear=Number(start.date.slice(0,4));
  // Leave a short lead-in before the first personal year so its opening node
  // can enter the river instead of sitting against the earliest boundary.
  const openingYear=firstYear-1;
  const linked=eventId&&viewData.events.find(event=>event.id===eventId);
  const complete=allYears||Boolean(linked&&Number(linked.date.slice(0,4))<firstYear);
  const meta={...viewData.meta,privateResume:{...personal,timelineMode:complete?'all':'life',publicViewStart:viewData.meta.coverageStart}};
  if(complete)return {viewData:{...viewData,meta},directoryHistory};
  const earlier=viewData.events.filter(event=>Number(event.date.slice(0,4))<openingYear);
  return {viewData:{...viewData,meta:{...meta,coverageStart:openingYear,displayStart:openingYear},
    events:viewData.events.filter(event=>Number(event.date.slice(0,4))>=openingYear)},
    directoryHistory:{...directoryHistory,events:[...new Map([...directoryHistory.events,...earlier].map(event=>[event.id,event])).values()]}};
}

export function resumeDataRuntime(viewData,directoryHistory){
  const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
  return `{
const original=${json({viewData,directoryHistory})};
const [route,recordId]=location.hash.slice(1).split('/');
const scoped=(${resumeTimelineViews.toString()})(original.viewData,original.directoryHistory,{allYears:new URLSearchParams(location.search).get('years')==='all',eventId:route==='river-event'?recordId:null});
for(const [id,value] of Object.entries({'aa-data':scoped.viewData,'ad-history':scoped.directoryHistory})){document.getElementById(id).textContent=JSON.stringify(value);}
const personal=scoped.viewData.meta.privateResume;
if(personal?.timelineStart){
 const notice=document.querySelector('[data-resume-undated-count]')?.closest('aside');
 if(notice){
  const link=document.createElement('a'),url=new URL(location.href),all=personal.timelineMode==='all';
  link.dataset.resumeYears='';link.style.color='#a7e5ff';
  if(all){url.searchParams.delete('years');url.hash='river-event/'+personal.timelineStart.eventId;link.textContent=personal.timelineStart.kind==='first_event'?'回到我的人生起点':'从我的出生年开始';}
  else{url.searchParams.set('years','all');link.textContent='查看全部年份';}
  link.href=url.pathname+url.search+url.hash;notice.append(document.createTextNode(' · '),link);
 }
}
}
`;
}
