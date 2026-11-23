function almanacRoute(hash=location.hash) {
  const [view,id]=hash.slice(1).split('/');
  if(view==='directory') return {page:view,id};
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
  const library=app.querySelector('#river-library');
  const music=app.querySelector('.rv-music');
  const musicToggle=app.querySelector('.rv-music-toggle');
  const musicStyle=app.querySelector('.rv-music-style');
  const musicStatus=app.querySelector('.rv-music-status');
  let musicEnabled=true, musicNeedsGesture=true, musicAttempt=0;

  music.volume=0.28;
  function syncMusicToggle() {
    const playing=!music.paused && !music.error;
    musicToggle.setAttribute('aria-pressed',String(playing));
    musicToggle.querySelector('.rv-music-label').textContent=playing?'暂停音乐':'播放音乐';
    musicToggle.title=(playing?'暂停':'播放')+' · '+musicStyle.selectedOptions[0].dataset.title;
  }
  function showMusicError() {
    syncMusicToggle();
    musicStatus.textContent='背景音乐播放失败，请重试。';
  }
  function selectMusicTrack() {
    music.src=musicStyle.value;
    syncMusicToggle();
  }
  function playMusic() {
    const source=music.src, attempt=++musicAttempt;
    music.play().then(()=>{
      if(attempt!==musicAttempt||!musicEnabled) return;
      musicNeedsGesture=false;
      musicStatus.textContent='';
      syncMusicToggle();
    }).catch(error=>{
      if(attempt!==musicAttempt||music.src!==source||!musicEnabled) return;
      if(error.name==='NotAllowedError') {
        musicNeedsGesture=true;
        musicStatus.textContent='轻点页面后播放背景音乐。';
        syncMusicToggle();
      }else if(error.name!=='AbortError') {
        musicNeedsGesture=false;
        showMusicError();
      }
    });
  }
  selectMusicTrack();
  music.addEventListener('play',syncMusicToggle);
  music.addEventListener('pause',syncMusicToggle);
  music.addEventListener('error',showMusicError);
  musicStyle.addEventListener('change',()=>{
    musicAttempt++;
    music.pause();
    musicStatus.textContent='';
    selectMusicTrack();
    if(musicEnabled) playMusic();
  });
  musicToggle.addEventListener('click',()=>{
    musicStatus.textContent='';
    if(music.error) music.load();
    if(!music.paused) {
      musicEnabled=false;
      musicNeedsGesture=false;
      musicAttempt++;
      music.pause();
      return;
    }
    musicEnabled=true;
    playMusic();
  });
  function startMusicOnGesture(event) {
    if(!musicEnabled||!musicNeedsGesture||event.target.closest('.rv-music-controls')) return;
    if(event.type==='keydown'&&(event.repeat||['Alt','Control','Meta','Shift'].includes(event.key))) return;
    musicNeedsGesture=false;
    playMusic();
  }
  app.addEventListener('pointerup',startMusicOnGesture);
  app.addEventListener('keydown',startMusicOnGesture);
  playMusic();

  function showView(hash,scroll=false) {
    const route=almanacRoute(hash);
    const browsing=route.page==='timeline';
    page.hidden=parallel.hidden=river.hidden=!browsing;
    directory.hidden=browsing;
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
