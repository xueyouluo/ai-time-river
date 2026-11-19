(() => {
  const app=document.querySelector('.rv-app');
  const tabs=[...app.querySelectorAll('.rv-views a')];
  const parallel=app.querySelector('#parallel');
  const river=app.querySelector('#time-river');
  const library=app.querySelector('#river-library');

  function showView(hash,scroll=false) {
    const showRiver=['#time-river','#river-library','#river-events'].includes(hash);
    parallel.hidden=showRiver;
    river.hidden=!showRiver;
    if(hash==='#river-library') library.open=true;
    for(const tab of tabs) {
      if(tab.getAttribute('href')===(showRiver?'#time-river':'#parallel')) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    app.dispatchEvent(new window.Event('almanac:view'));
    if(scroll) (hash==='#river-library'?library:app).scrollIntoView({block:'start'});
  }

  for(const link of [...tabs,app.querySelector('.rv-library-link')]) {
    link.addEventListener('click',event=>{
      if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const hash=link.getAttribute('href');
      if(location.hash!==hash) {
        try { window.history.pushState(null,'',hash); } catch {}
      }
      showView(hash,true);
    });
  }
  window.addEventListener('hashchange',()=>showView(location.hash));
  showView(location.hash);
})();
