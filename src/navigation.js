function almanacRoute(hash=location.hash) {
  const [view,id]=hash.slice(1).split('/');
  if(view==='directory') return {page:view,id};
  if(view==='candles') return {page:view,id};
  if(view==='time-river') return {page:'timeline',anchor:view,id};
  if(view==='river-event') return {page:'timeline',anchor:'time-river',recordId:id};
  if(['river-library','river-events','parallel','timeline-filters'].includes(view)) return {page:'timeline',anchor:view};
  return {page:'timeline'};
}

const timeline = {
  app:document.querySelector('.rv-app'),
  time:null,
  subjects:[],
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
  const music=app.querySelector('.rv-music');
  const musicToggle=app.querySelector('.rv-music-toggle');
  const musicTracks=[...music.querySelectorAll('source')];
  const musicStatus=app.querySelector('.rv-music-status');
  let musicMode=-1, musicAttempt=0;

  music.volume=0.28;
  function syncMusicToggle() {
    const track=musicTracks[musicMode];
    const playing=!!track&&!music.paused&&!music.error;
    const next=musicTracks[musicMode+1];
    const action=next?'点击播放'+next.dataset.style+'音乐':'点击关闭音乐';
    musicToggle.setAttribute('aria-pressed',String(playing));
    musicToggle.setAttribute('data-mode',track?.dataset.style||'off');
    musicToggle.querySelector('.rv-music-label').textContent=track?track.dataset.style+'音乐':'音乐：关';
    musicToggle.title=(track?track.dataset.title+' · ':'')+action;
    musicToggle.setAttribute('aria-description',musicToggle.title);
  }
  function showMusicError(message='音乐播放失败，请点击音乐按钮重试。') {
    musicMode=-1;
    musicAttempt++;
    music.pause();
    syncMusicToggle();
    musicStatus.textContent=message;
  }
  function playMusic() {
    const source=music.src, attempt=musicAttempt;
    music.play().then(()=>{
      if(attempt!==musicAttempt||musicMode<0) return;
      musicStatus.textContent='';
      syncMusicToggle();
    }).catch(error=>{
      if(attempt!==musicAttempt||music.src!==source||musicMode<0) return;
      if(error.name!=='AbortError') showMusicError(error.name==='NotAllowedError'?
        '浏览器阻止了播放，请再次点击音乐按钮。':undefined);
    });
  }
  syncMusicToggle();
  music.addEventListener('play',()=>{
    if(musicMode<0) music.pause();
    syncMusicToggle();
  });
  music.addEventListener('pause',syncMusicToggle);
  music.addEventListener('error',()=>{if(musicMode>=0) showMusicError();});
  musicToggle.addEventListener('click',()=>{
    musicMode=musicMode+1<musicTracks.length?musicMode+1:-1;
    musicAttempt++;
    musicStatus.textContent='';
    music.pause();
    syncMusicToggle();
    if(musicMode<0) return;
    music.src=musicTracks[musicMode].getAttribute('src');
    playMusic();
  });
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

  app.addEventListener('click',event=>{
    const link=event.target.closest('a[data-view],a[data-almanac-link],.rv-library-link');
    if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const hash=link.getAttribute('href');
    if(location.hash!==hash) {
      try { window.history.pushState(null,'',hash); } catch {}
    }
    showView(hash,true);
  });
  window.addEventListener('hashchange',()=>showView(location.hash));
  showView(location.hash);
  if(almanacRoute().anchor) window.addEventListener('load',()=>showView(location.hash,true),{once:true});
})();
