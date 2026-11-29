let sequence=0,openChoice=null;
const element=(tag,className,text)=>{const node=document.createElement(tag);node.className=className;if(text!=null)node.textContent=text;return node;};

// Native selects remain hidden form values; the visible menu is shared across
// desktop and mobile, including searchable organizations and keyboard navigation.
export function createChoice(select,{searchable=false,label}={}){
  const required=select.required;select.required=false;select.hidden=true;
  const wrapper=element('span','choice'),button=element('button','choice-trigger');button.type='button';
  const caption=element('span','choice-caption'),chevron=element('span','choice-chevron','⌄');chevron.setAttribute('aria-hidden','true');
  button.append(caption,chevron);select.after(wrapper);wrapper.append(select,button);
  const name=label||select.getAttribute('aria-label')||select.closest('label')?.firstChild.textContent.trim()||'选择选项';
  const panel=element('div','choice-panel'),options=element('div','choice-options');panel.hidden=true;panel.id='choice-'+(++sequence);
  options.id=panel.id+'-options';options.setAttribute('role','listbox');options.setAttribute('aria-label',name);
  button.setAttribute('role','combobox');button.setAttribute('aria-label',name);button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-controls',options.id);button.setAttribute('aria-expanded','false');
  if(required)button.setAttribute('aria-required','true');
  let search=null,query='',active=0;
  if(searchable){search=element('input','choice-search');search.type='search';search.placeholder='输入名称搜索';search.setAttribute('aria-label','搜索'+name);panel.append(search);}
  panel.append(options);document.body.append(panel);
  const rows=()=>[...select.options].filter(o=>!o.disabled&&(!query||o.textContent.toLocaleLowerCase().includes(query)));
  function position(){
    const rect=button.getBoundingClientRect(),height=window.visualViewport?.height||innerHeight,offset=window.visualViewport?.offsetTop||0;
    const below=height+offset-rect.bottom-12,above=rect.top-offset-12,up=below<190&&above>below;
    const room=Math.max(100,Math.min(340,up?above:below));
    panel.style.width=Math.min(Math.max(rect.width,230),innerWidth-24)+'px';panel.style.maxHeight=room+'px';
    panel.style.left=Math.max(12,Math.min(rect.left,innerWidth-panel.offsetWidth-12))+'px';
    panel.style.top=(up?rect.top-panel.offsetHeight-6:rect.bottom+6)+'px';
  }
  function highlight(index,focus=false){
    const buttons=[...options.querySelectorAll('[role=option]')];active=Math.max(0,Math.min(index,buttons.length-1));
    buttons.forEach((node,i)=>node.classList.toggle('choice-active',i===active));
    if(buttons[active]){
      const item=buttons[active];button.setAttribute('aria-activedescendant',item.id);
      const itemBox=item.getBoundingClientRect(),listBox=options.getBoundingClientRect();
      if(itemBox.top<listBox.top)options.scrollTop+=itemBox.top-listBox.top;
      else if(itemBox.bottom>listBox.bottom)options.scrollTop+=itemBox.bottom-listBox.bottom;
      if(focus)item.focus({preventScroll:true});
    }
  }
  function render(){
    options.replaceChildren();const matches=rows();
    for(const [i,option] of matches.entries()){
      const item=element('button','choice-option'),text=element('span','',option.textContent),check=element('span','choice-check',option.value===select.value?'✓':'');
      check.setAttribute('aria-hidden','true');
      item.type='button';item.id=panel.id+'-option-'+i;item.tabIndex=-1;item.setAttribute('role','option');item.setAttribute('aria-selected',String(option.value===select.value));item.dataset.value=option.value;item.append(text,check);
      item.addEventListener('click',()=>{select.value=option.value;select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));refresh();close(true);});
      options.append(item);
    }
    if(!matches.length)options.append(element('p','choice-empty','没有匹配项，可在表单中添加新机构。'));
    position();highlight(Math.max(0,matches.findIndex(o=>o.value===select.value)));
  }
  function close(focus=false){panel.hidden=true;button.setAttribute('aria-expanded','false');button.removeAttribute('aria-activedescendant');if(openChoice===control)openChoice=null;if(focus)button.focus({preventScroll:true});}
  function open(focusOption=false){
    if(select.disabled)return;openChoice?.close();openChoice=control;panel.hidden=false;button.setAttribute('aria-expanded','true');query='';if(search)search.value='';render();
    if(search&&!focusOption)search.focus({preventScroll:true});else highlight(active,true);
  }
  function refresh(){caption.textContent=select.selectedOptions[0]?.textContent||'请选择';button.disabled=select.disabled;wrapper.classList.toggle('is-disabled',select.disabled);button.removeAttribute('aria-invalid');if(!panel.hidden){render();if(select.disabled)close();}}
  const control={select,required,button,refresh,close,open,validate(){if(required&&!select.disabled&&!select.value){button.setAttribute('aria-invalid','true');open();return false;}return true;}};
  button.addEventListener('click',()=>panel.hidden?open():close());
  button.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();open(true);if(event.key==='Home')highlight(0,true);if(event.key==='End')highlight(rows().length-1,true);}});
  panel.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();close(true);return;}
    if(event.key==='Tab'){close(true);return;}
    if(event.target===search&&event.key==='Enter'){event.preventDefault();options.querySelectorAll('[role=option]')[active]?.click();return;}
    if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      event.preventDefault();highlight(event.key==='Home'?0:event.key==='End'?rows().length-1:event.target===search?(event.key==='ArrowDown'?0:rows().length-1):active+(event.key==='ArrowDown'?1:-1),true);
    }else if(event.target!==search&&event.key.length===1&&!event.ctrlKey&&!event.metaKey){const index=rows().findIndex(o=>o.textContent.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()));if(index>=0)highlight(index,true);}
  });
  search?.addEventListener('input',()=>{query=search.value.toLocaleLowerCase().trim();render();});
  document.addEventListener('pointerdown',event=>{if(!panel.hidden&&!panel.contains(event.target)&&!wrapper.contains(event.target))close();});
  document.addEventListener('scroll',event=>{if(!panel.hidden&&!panel.contains(event.target))position();},true);
  window.addEventListener('resize',()=>{if(!panel.hidden)position();});window.visualViewport?.addEventListener('resize',()=>{if(!panel.hidden)position();});
  select.addEventListener('change',refresh);refresh();return control;
}

export function daysInMonth(year,month){return new Date(Date.UTC(Number(year)||2000,Number(month),0)).getUTCDate();}
export function dateFromParts(precision,{year,month,day}){
  if(precision==='unknown')return '';
  if(!/^\d{4}$/.test(String(year))||Number(year)<1000)return '';
  if(precision==='year')return String(year);
  if(!month||Number(month)<1||Number(month)>12)return '';
  const prefix=year+'-'+String(month).padStart(2,'0');if(precision==='month')return prefix;
  return day&&Number(day)>=1&&Number(day)<=daysInMonth(year,month)?prefix+'-'+String(day).padStart(2,'0'):'';
}
export function dateLabel(value){return value?value.replace(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/,(_,y,m,d)=>y+' 年'+(m?' '+Number(m)+' 月':'')+(d?' '+Number(d)+' 日':'')):'时间待补充';}
export function insertionInfo(records,{id,date,title=''}){
  const others=records.filter(row=>row.id!==id),dated=others.filter(row=>row.date).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
  if(!date)return {index:others.length,summary:'保存在列表末尾的「时间待补充」中，暂不进入图表；补上时间后会自动排序。',pending:true};
  const same=dated.filter(row=>row.date===date),before=dated.filter(row=>row.date<date).at(-1),after=dated.find(row=>row.date>date);
  const summary=same.length?`与 ${same.length} 条${date.length===4?'同年':date.length===7?'同月':'同日'}记录排在一起。`:before&&after?`排在「${before.title}」之后、「${after.title}」之前。`:before?`排在「${before.title}」之后，成为最后一条有日期的事件。`:after?`排在「${after.title}」之前，成为第一条事件。`:'成为时间之河中的第一条事件。';
  return {index:dated.filter(row=>row.date<=date).length,summary,pending:false,title};
}

export function calendarDays(year,month){
  const start=(new Date(Date.UTC(year,month-1,1)).getUTCDay()+6)%7,count=daysInMonth(year,month);
  return Array.from({length:42},(_,index)=>{const day=index-start+1;return day>=1&&day<=count?dateFromParts('day',{year:String(year),month,day}):null;});
}

// One field opens a conventional calendar. Imported years/months remain intact
// until the user actually chooses a day; browsing the calendar changes no data.
export function createDateEditor(host,{name,label,allowUnknown=false,onChange=()=>{}}){
  let disabled=false,mode='days',year,month;
  const hidden=element('input','');hidden.type='hidden';hidden.name=name;
  const legend=element('legend','date-legend',label),trigger=element('button','date-trigger'),caption=element('span','date-value');trigger.type='button';
  const icon=element('span','date-icon');icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M7.5 3v5M16.5 3v5M4 11h16M8 15h2M14 15h2"/></svg>';
  trigger.append(caption,icon);host.append(legend,trigger,hidden);
  const panel=element('div','calendar-panel');panel.hidden=true;panel.id='calendar-'+(++sequence);panel.setAttribute('role','dialog');panel.setAttribute('aria-label',label+'日历');
  panel.innerHTML='<div class="calendar-nav"><button type="button" class="calendar-previous">‹</button><div class="calendar-heading"><button type="button" class="calendar-year"></button><button type="button" class="calendar-month"></button></div><button type="button" class="calendar-next">›</button></div><div class="calendar-body"></div><div class="calendar-footer"><button type="button" class="calendar-clear">清除日期</button><button type="button" class="calendar-close">关闭</button></div>';
  document.body.append(panel);trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',panel.id);trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-label',label);
  const find=selector=>panel.querySelector(selector),body=find('.calendar-body');
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});
  function position(){
    const rect=trigger.getBoundingClientRect(),viewport=window.visualViewport,height=viewport?.height||innerHeight,offset=viewport?.offsetTop||0;
    panel.style.width=Math.min(310,innerWidth-24)+'px';panel.style.maxHeight=Math.max(150,height-24)+'px';
    const h=panel.offsetHeight,below=height+offset-rect.bottom-8;
    const top=below>=h?rect.bottom+6:rect.top-offset>=h+8?rect.top-h-6:offset+12;
    panel.style.left=Math.max(12,Math.min(rect.left,innerWidth-panel.offsetWidth-12))+'px';panel.style.top=top+'px';
  }
  function refresh(){
    caption.textContent=hidden.value?dateLabel(hidden.value):'选择日期';trigger.classList.toggle('is-empty',!hidden.value);trigger.disabled=disabled;trigger.removeAttribute('aria-invalid');host.hidden=disabled;
  }
  function close(focus=false){panel.hidden=true;trigger.setAttribute('aria-expanded','false');if(openChoice===control)openChoice=null;if(focus&&!disabled)trigger.focus({preventScroll:true});}
  function commit(value){hidden.value=value;refresh();close(true);onChange();host.dispatchEvent(new Event('input',{bubbles:true}));}
  function render(focusKey=null){
    const block=Math.floor(year/12)*12,yearButton=find('.calendar-year'),monthButton=find('.calendar-month');
    yearButton.textContent=mode==='years'?`${Math.max(1000,block)} — ${Math.min(9999,block+11)}`:year+' 年';yearButton.setAttribute('aria-label','选择年份');
    monthButton.textContent=month+' 月';monthButton.hidden=mode!=='days';monthButton.setAttribute('aria-label','选择月份');
    const previous=find('.calendar-previous'),next=find('.calendar-next');
    previous.setAttribute('aria-label',mode==='days'?'上个月':mode==='months'?'上一年':'前12年');next.setAttribute('aria-label',mode==='days'?'下个月':mode==='months'?'下一年':'后12年');
    previous.disabled=mode==='days'?year===1000&&month===1:mode==='months'?year===1000:block<=1000;
    next.disabled=mode==='days'?year===9999&&month===12:mode==='months'?year===9999:block+11>=9999;
    body.replaceChildren();const grid=element('div','calendar-grid calendar-'+mode);grid.setAttribute('role','grid');grid.setAttribute('aria-label',mode==='days'?year+'年'+month+'月':mode==='months'?year+'年月份':'年份');
    if(mode==='days'){
      const weekdays=element('div','calendar-weekdays');weekdays.setAttribute('role','row');
      for(const text of ['一','二','三','四','五','六','日']){const header=element('span','',text);header.setAttribute('role','columnheader');weekdays.append(header);}grid.append(weekdays);
      const days=calendarDays(year,month);
      for(let week=0;week<6;week++){
        const row=element('div','calendar-week');row.setAttribute('role','row');
        for(const value of days.slice(week*7,week*7+7)){
          if(!value){const blank=element('span','calendar-blank');blank.setAttribute('role','gridcell');blank.setAttribute('aria-disabled','true');row.append(blank);continue;}
          const button=element('button','calendar-cell',String(Number(value.slice(-2))));button.type='button';button.dataset.date=value;button.setAttribute('role','gridcell');button.setAttribute('aria-label',dateLabel(value));button.setAttribute('aria-selected',String(value===hidden.value));button.tabIndex=-1;if(value===today)button.classList.add('is-today');button.addEventListener('click',()=>commit(value));row.append(button);
        }grid.append(row);
      }
    }else{
      const values=Array.from({length:12},(_,i)=>mode==='months'?i+1:block+i);
      for(let rowIndex=0;rowIndex<4;rowIndex++){
        const row=element('div','calendar-options-row');row.setAttribute('role','row');
        for(const value of values.slice(rowIndex*3,rowIndex*3+3)){
          const button=element('button','calendar-cell',value+(mode==='months'?' 月':' 年'));button.type='button';button.setAttribute('role','gridcell');button.dataset.key=String(value);button.tabIndex=-1;
          button.disabled=mode==='years'&&(value<1000||value>9999);button.setAttribute('aria-selected',String(value===(mode==='months'?month:year)));
          button.addEventListener('click',()=>{if(mode==='months'){month=value;mode='days';}else{year=value;mode='months';}render();focusCell();});row.append(button);
        }grid.append(row);
      }
    }
    body.append(grid);find('.calendar-clear').disabled=!hidden.value;position();if(focusKey)focusCell(focusKey);
  }
  function focusCell(key=null){
    const buttons=[...body.querySelectorAll('button:not(:disabled)')];
    const target=key?buttons.find(button=>(button.dataset.date||button.dataset.key)===String(key)):buttons.find(button=>button.getAttribute('aria-selected')==='true')||buttons.find(button=>button.classList.contains('is-today'))||buttons[0];
    for(const button of buttons)button.tabIndex=button===target?0:-1;target?.focus({preventScroll:true});
  }
  function open(){
    if(disabled)return;openChoice?.close();openChoice=control;mode='days';
    const parts=(hidden.value||today).split('-');year=Number(parts[0]);month=Number(parts[1]||1);panel.hidden=false;trigger.setAttribute('aria-expanded','true');render();focusCell();
  }
  function shift(delta){
    if(mode==='days'){const date=new Date(Date.UTC(year,month-1+delta,1));year=date.getUTCFullYear();month=date.getUTCMonth()+1;}
    else year=Math.max(1000,Math.min(9999,year+delta*(mode==='years'?12:1)));
    render();
  }
  trigger.addEventListener('click',()=>panel.hidden?open():close());
  trigger.addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();open();}});
  find('.calendar-previous').addEventListener('click',()=>shift(-1));find('.calendar-next').addEventListener('click',()=>shift(1));
  find('.calendar-year').addEventListener('click',()=>{mode='years';render();focusCell();});find('.calendar-month').addEventListener('click',()=>{mode='months';render();focusCell();});
  find('.calendar-clear').addEventListener('click',()=>commit(''));find('.calendar-close').addEventListener('click',()=>close(true));
  panel.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();close(true);return;}
    if(event.key==='Tab'){
      const buttons=[...panel.querySelectorAll('button:not(:disabled)')].filter(button=>button.tabIndex>=0&&button.offsetParent),index=buttons.indexOf(document.activeElement),next=index+(event.shiftKey?-1:1);
      if(next<0||next>=buttons.length){close(true);return;}
      event.preventDefault();buttons[next].focus({preventScroll:true});return;
    }
    const target=event.target.closest('.calendar-cell');if(!target)return;
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key))return;
    event.preventDefault();
    if(mode==='days'){
      const date=new Date(target.dataset.date+'T00:00:00Z'),weekday=(date.getUTCDay()+6)%7;
      if(['PageUp','PageDown'].includes(event.key)){
        const nextMonth=month+(event.key==='PageDown'?1:-1),count=daysInMonth(year,nextMonth);
        date.setUTCFullYear(year,nextMonth-1,Math.min(date.getUTCDate(),count));
      }else date.setUTCDate(date.getUTCDate()+(event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:event.key==='ArrowUp'?-7:event.key==='ArrowDown'?7:event.key==='Home'?-weekday:6-weekday));
      if(date.getUTCFullYear()<1000||date.getUTCFullYear()>9999)return;
      year=date.getUTCFullYear();month=date.getUTCMonth()+1;render(date.toISOString().slice(0,10));
    }else{
      const buttons=[...body.querySelectorAll('button:not(:disabled)')],index=buttons.indexOf(target),next=event.key==='Home'?0:event.key==='End'?buttons.length-1:index+(event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:event.key==='ArrowUp'?-3:event.key==='ArrowDown'?3:0);
      focusCell(buttons[Math.max(0,Math.min(buttons.length-1,next))]?.dataset.key);
    }
  });
  document.addEventListener('pointerdown',event=>{if(!panel.hidden&&!panel.contains(event.target)&&!host.contains(event.target))close();});
  document.addEventListener('scroll',event=>{if(!panel.hidden&&!panel.contains(event.target))position();},true);
  window.addEventListener('resize',()=>{if(!panel.hidden)position();});window.visualViewport?.addEventListener('resize',()=>{if(!panel.hidden)position();});
  const control={host,hidden,get precision(){return !hidden.value?'unknown':hidden.value.length===4?'year':hidden.value.length===7?'month':'day';},set(value){close();hidden.value=value||'';refresh();},setDisabled(value){disabled=value;if(value)close();refresh();},validate(){if(disabled||hidden.value||allowUnknown)return true;trigger.setAttribute('aria-invalid','true');open();return false;}};
  control.set('');return control;
}
