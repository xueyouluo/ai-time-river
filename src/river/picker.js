function createRiverPicker(select,{searchLabel,moreLabels,onOpen,variant='',floating=false}={}) {
  const picker=document.createElement('div');
  picker.className='rv-picker';
  if(variant)picker.classList.add('rv-'+variant+'-picker');
  const trigger=document.createElement('button');
  trigger.type='button';
  trigger.className='rv-picker-button';
  trigger.id=select.id+'-button';
  trigger.setAttribute('aria-haspopup','listbox');
  trigger.setAttribute('aria-expanded','false');
  const label=select.parentElement.querySelector('label');
  if(label) {
    label.htmlFor=trigger.id;
    trigger.setAttribute('aria-labelledby',label.id+' '+trigger.id);
  } else {
    trigger.setAttribute('aria-label',select.getAttribute('aria-label'));
  }

  const menu=document.createElement('div');
  menu.className='rv-picker-menu';
  menu.hidden=true;
  const list=document.createElement('div');
  list.id=select.id+'-list';
  list.className='rv-picker-list';
  list.setAttribute('role','listbox');
  list.setAttribute('aria-label',label?.textContent || select.getAttribute('aria-label'));
  trigger.setAttribute('aria-controls',list.id);
  let search;
  if(searchLabel){
    search=document.createElement('input');
    search.type='search';
    search.className='rv-picker-search';
    search.placeholder=searchLabel;
    search.setAttribute('aria-label',searchLabel);
    search.setAttribute('role','combobox');
    search.setAttribute('aria-autocomplete','list');
    search.setAttribute('aria-controls',list.id);
    search.setAttribute('aria-expanded','false');
    menu.append(search);
  } else list.tabIndex=0;
  menu.append(list);
  let moreButton;
  if(moreLabels) {
    moreButton=document.createElement('button');
    moreButton.type='button';
    moreButton.className='rv-picker-more';
    moreButton.setAttribute('aria-controls',list.id);
    menu.append(moreButton);
  }
  picker.append(trigger,menu);
  select.after(picker);
  select.hidden=true;

  function place(){
    if(!floating||menu.hidden)return;
    const rect=trigger.getBoundingClientRect(),viewport=window.visualViewport;
    const left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0,width=viewport?.width||innerWidth,height=viewport?.height||innerHeight;
    const gap=8,edge=12,menuWidth=Math.min(Math.max(rect.width,230),width-edge*2);
    const below=top+height-rect.bottom-gap-edge,above=rect.top-top-gap-edge,up=below<220&&above>below;
    menu.style.position='fixed';menu.style.insetInline='auto';menu.style.bottom='auto';
    menu.style.width=menuWidth+'px';menu.style.minWidth='0';
    menu.style.left=Math.max(left+edge,Math.min(rect.left,left+width-menuWidth-edge))+'px';
    list.style.maxHeight=Math.max(40,Math.min(320,(up?above:below)-14))+'px';
    menu.style.top=Math.max(top+edge,up?rect.top-menu.offsetHeight-gap:rect.bottom+gap)+'px';
  }

  const focusTarget=search||list;
  let choices=[],active=-1,expanded=false;
  function highlight(index) {
    if(active>=0) choices[active]?.removeAttribute('data-active');
    active=choices.length ? Math.max(0,Math.min(choices.length-1,index)) : -1;
    if(active<0) {
      focusTarget.removeAttribute('aria-activedescendant');
      return;
    }
    const option=choices[active];
    option.dataset.active='';
    focusTarget.setAttribute('aria-activedescendant',option.id);
    const bottom=option.offsetTop+option.offsetHeight;
    if(option.offsetTop<list.scrollTop) list.scrollTop=option.offsetTop;
    else if(bottom>list.scrollTop+list.clientHeight) list.scrollTop=bottom-list.clientHeight;
  }

  function renderOptions() {
    const terms=search?.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean)||[];
    if(moreButton) {
      moreButton.hidden=terms.length>0;
      moreButton.textContent=expanded?moreLabels.less:moreLabels.more;
      moreButton.setAttribute('aria-expanded',String(expanded));
    }
    const optionGroups=new Map();
    for(const option of select.querySelectorAll('option')) {
      if(option.hidden||option.disabled||option.parentElement.disabled) continue;
      if(!expanded && !terms.length && option.parentElement.hasAttribute('data-extra') && option.value!==select.value) continue;
      const group=option.parentElement.getAttribute('label')||'';
      const text=[option.textContent,option.value,group].join(' ').toLocaleLowerCase();
      if(!terms.every(term=>text.includes(term))) continue;
      if(!optionGroups.has(group)) optionGroups.set(group,[]);
      optionGroups.get(group).push(option);
    }
    active=-1;
    choices=[];
    list.replaceChildren();
    for(const [group,options] of optionGroups) {
      if(group) {
        const heading=document.createElement('div');
        heading.className='rv-picker-group';
        heading.setAttribute('aria-hidden','true');
        heading.textContent=group;
        list.append(heading);
      }
      for(const option of options) {
        const row=document.createElement('div');
        row.id=list.id+'-'+choices.length;
        row.className='rv-picker-option';
        row.dataset.value=option.value;
        if(option.parentElement.hasAttribute('data-extra')) row.dataset.extra='';
        row.setAttribute('role','option');
        row.setAttribute('aria-selected',String(option.value===select.value));
        if(option.dataset.avatar){
          const label=document.createElement('span'), avatar=document.createElement('img');
          label.className='rv-picker-identity';
          avatar.src=option.dataset.avatar;
          avatar.alt='';
          label.append(avatar,option.textContent);
          row.append(label);
        }else{
          const text=document.createElement('span');text.className='rv-picker-caption';text.textContent=option.textContent;row.append(text);
        }
        if(option.dataset.count!==undefined){
          const count=document.createElement('span');count.className='rv-picker-count';count.textContent=option.dataset.count;row.append(count);
        }
        list.append(row);
        choices.push(row);
      }
    }
    if(!choices.length) {
      const empty=document.createElement('div');
      empty.className='rv-picker-empty';
      empty.textContent='没有匹配的选项';
      list.append(empty);
    }
    highlight(choices.findIndex(row=>row.dataset.value===select.value));
    place();
  }

  function update() {
    const selected=[...select.querySelectorAll('option')].find(option=>option.value===select.value);
    trigger.textContent=selected?.dataset.label||selected?.textContent||'请选择';
    trigger.disabled=select.disabled;
    picker.classList.toggle('is-filtered',variant==='type'&&Boolean(select.value));
    if(!label) trigger.setAttribute('aria-label',select.getAttribute('aria-label')+'，'+trigger.textContent);
    if(!menu.hidden) renderOptions();
  }

  function close(restoreFocus=false) {
    if(menu.hidden) return;
    menu.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    search?.setAttribute('aria-expanded','false');
    if(restoreFocus) trigger.focus();
  }

  function open() {
    if(select.disabled)return;
    onOpen?.();
    if(search) search.value='';
    expanded=false;
    menu.hidden=false;
    trigger.setAttribute('aria-expanded','true');
    search?.setAttribute('aria-expanded','true');
    renderOptions();
    focusTarget.focus({preventScroll:true});
  }

  function choose(option) {
    close(true);
    if(!option || option.dataset.value===select.value) return;
    select.value=option.dataset.value;
    select.dispatchEvent(new window.Event('change',{bubbles:true}));
  }

  trigger.addEventListener('click',()=>{if(menu.hidden) open();else close(true);});
  trigger.addEventListener('keydown',event=>{
    if(event.key!=='ArrowDown' && event.key!=='ArrowUp') return;
    event.preventDefault();
    open();
  });
  search?.addEventListener('input',renderOptions);
  moreButton?.addEventListener('click',()=>{
    expanded=!expanded;
    renderOptions();
    if(expanded) highlight(choices.findIndex(option=>option.hasAttribute('data-extra')));
    focusTarget.focus({preventScroll:true});
  });
  menu.addEventListener('keydown',event=>{
    if(event.key==='Tab'){close(true);return;}
    if(event.target===moreButton && event.key!=='Escape') return;
    const offsets={ArrowDown:1,ArrowUp:-1};
    if(event.key in offsets) highlight(active+offsets[event.key]);
    else if(event.key==='Enter'||!search&&event.key===' ') choose(choices[active]);
    else if(event.key==='Escape') {event.stopPropagation();close(true);}
    else if(!search && (event.key==='Home'||event.key==='End')) highlight(event.key==='Home'?0:choices.length-1);
    else return;
    event.preventDefault();
  });
  list.addEventListener('click',event=>{
    const option=event.target.closest('[role=option]');
    if(option) choose(option);
  });
  const dismissOutside=event=>{if(!picker.contains(event.target)) close();};
  document.addEventListener('pointerdown',dismissOutside);
  document.addEventListener('focusin',dismissOutside);
  select.addEventListener('change',update);
  if(floating){
    document.addEventListener('scroll',event=>{if(!menu.contains(event.target))place();},true);
    window.addEventListener('resize',place);window.visualViewport?.addEventListener('resize',place);window.visualViewport?.addEventListener('scroll',place);
  }
  update();
  return {update,close};
}
