function almanacRoute(hash=location.hash) {
  const [view,id]=hash.slice(1).split('/');
  if(view==='directory' || view==='time-river') return {page:view,id};
  if(view==='river-event') return {page:'time-river',recordId:id};
  if(view==='river-library' || view==='river-events') return {page:'time-river',anchor:view};
  return {page:'parallel'};
}

(() => {
  const app=document.querySelector('.rv-app');
  const tabs=[...app.querySelectorAll('.rv-views a')];
  const parallel=app.querySelector('#parallel');
  const river=app.querySelector('#time-river');
  const directory=app.querySelector('#directory');
  const library=app.querySelector('#river-library');
  const music=app.querySelector('.rv-music');
  const musicToggle=app.querySelector('.rv-music-toggle');
  const musicStyle=app.querySelector('.rv-music-style');
  const musicStatus=app.querySelector('.rv-music-status');

  music.volume=0.28;
  function syncMusicToggle() {
    musicToggle.setAttribute('aria-pressed',String(!music.paused && !music.error));
  }
  function showMusicError() {
    syncMusicToggle();
    musicStatus.textContent='背景音乐播放失败，请重试。';
  }
  function selectMusicTrack() {
    music.src=musicStyle.value;
    musicToggle.title=musicStyle.selectedOptions[0].dataset.title;
  }
  function playMusic() {
    const source=music.src;
    music.play().catch(error=>{
      if(music.src===source && error.name!=='AbortError') showMusicError();
    });
  }
  selectMusicTrack();
  music.addEventListener('play',syncMusicToggle);
  music.addEventListener('pause',syncMusicToggle);
  music.addEventListener('error',showMusicError);
  musicStyle.addEventListener('change',()=>{
    const wasPlaying=!music.paused && !music.error;
    music.pause();
    musicStatus.textContent='';
    selectMusicTrack();
    if(wasPlaying) playMusic();
  });
  musicToggle.addEventListener('click',()=>{
    musicStatus.textContent='';
    if(music.error) music.load();
    if(!music.paused) {
      music.pause();
      return;
    }
    playMusic();
  });

  function showView(hash,scroll=false) {
    const route=almanacRoute(hash);
    parallel.hidden=route.page!=='parallel';
    river.hidden=route.page!=='time-river';
    directory.hidden=route.page!=='directory';
    if(route.anchor==='river-library') library.open=true;
    for(const tab of tabs) {
      if(tab.dataset.view===route.page) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    app.dispatchEvent(new window.CustomEvent('almanac:view',{detail:{...route,focus:scroll}}));
    if(scroll) {
      const junction=route.recordId && river.querySelector('.rv-route-card:not([hidden])');
      const target=junction?river.querySelector('.rv-head'):route.anchor==='river-library'?library:app;
      target.scrollIntoView({block:'start'});
      if(junction) junction.focus({preventScroll:true});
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
})();
