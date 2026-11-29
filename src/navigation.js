function almanacRoute(hash=location.hash) {
  const [view,id,profileEvent]=hash.slice(1).split('/');
  if(view==='directory') return {page:view,id,profileEvent};
  if(view==='candles') return {page:view,id};
  if(view==='time-river') return {page:'timeline',anchor:view,id};
  if(view==='river-event') return {page:'timeline',anchor:'time-river',recordId:id};
  if(view==='river-detail') return {page:'timeline',anchor:'time-river',detailId:id};
  if(view==='year'&&/^\d{4}$/.test(id)) return {page:'timeline',anchor:'time-river',year:Number(id)};
  if(['river-library','river-events','parallel','timeline-filters'].includes(view)) return {page:'timeline',anchor:view};
  return {page:'timeline'};
}

const timeline = {
  app:document.querySelector('.rv-app'),
  time:null,
  subjects:[],
  includeAllPapers:false,
  recordId:null,
  recordIsManual:false,
  reading:false,
  flowOffset:null,
  emit(name,detail){this.app.dispatchEvent(new CustomEvent('timeline:'+name,{detail}));},
  on(name,listener){this.app.addEventListener('timeline:'+name,event=>listener(event.detail));},
  publish(time,{recordId=null,follow=true,reading=false,manual=false,flowOffset=null}={}){
    this.time=time;
    this.recordId=recordId;
    this.recordIsManual=manual;
    this.reading=reading;
    this.flowOffset=flowOffset;
    this.emit('position',{time,recordId,follow,reading,flowOffset});
  },
};

// The center of an almanac column represents the middle of that calendar month.
function timeAtMonthPosition(position){
  const index=Math.floor(position+.5);
  const year=Math.floor(index/12),month=index%12;
  const start=Date.UTC(year,month,1);
  const length=Date.UTC(year,month+1,1)-start;
  return start+(position+.5-index)*length;
}

function monthPositionAtTime(time){
  const date=new Date(time),year=date.getUTCFullYear(),month=date.getUTCMonth();
  const start=Date.UTC(year,month,1);
  return year*12+month-.5+(time-start)/(Date.UTC(year,month+1,1)-start);
}

(() => {
  const app=timeline.app;
  const tabs=[...app.querySelectorAll('.rv-views a')];
  const page=app.querySelector('#timeline');
  const parallel=app.querySelector('#parallel');
  const river=app.querySelector('#time-river');
  const directory=app.querySelector('#directory');
  const candles=app.querySelector('#candles');
  const library=app.querySelector('#river-library');
  function showView(hash,scroll=false) {
    const route=almanacRoute(hash);
    const browsing=route.page==='timeline';
    page.hidden=parallel.hidden=river.hidden=!browsing;
    directory.hidden=route.page!=='directory';
    candles.hidden=route.page!=='candles';
    if(route.anchor==='river-library') library.open=true;
    for(const tab of tabs) {
      if(tab.dataset.view===route.page) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    app.dispatchEvent(new window.CustomEvent('almanac:view',{detail:{...route,focus:scroll}}));
    if(scroll) {
      const target=route.anchor?document.getElementById(route.anchor):app;
      target.scrollIntoView({block:'start'});
    }
  }

  function navigate(hash) {
    if(location.hash!==hash) {
      try { window.history.pushState(null,'',hash); } catch {}
    }
    showView(hash,true);
  }

  timeline.on('navigate',navigate);
  app.addEventListener('click',event=>{
    const link=event.target.closest('a[data-view],a[data-almanac-link],.rv-library-link');
    if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
  });
  window.addEventListener('hashchange',()=>showView(location.hash));
  showView(location.hash);
  if(almanacRoute().anchor) window.addEventListener('load',()=>showView(location.hash,true),{once:true});
})();
