import {createChoice,createDateEditor,dateLabel,insertionInfo} from './resume-editor-controls.js';
import {projectResumeTimeline} from './resume-editor-timeline.js';

const $=selector=>document.querySelector(selector);
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state,tab='events',selected=null,busy=false,dirty=false,pendingNavigation=null,lastPreviewKey='';
const draft=new URLSearchParams(location.search).get('draft');
const localId=new URLSearchParams(location.search).get('local');
const api='/api/resume'+(draft?'?draft='+encodeURIComponent(draft):'');
async function request(options){
  if(!localId)return fetch(api,options);
  const {localResumeRequest}=await import('./resume-local.js');
  const result=await localResumeRequest(localId,options);return {ok:true,json:async()=>result};
}
const eventForm=$('#event-form'),positionForm=$('#position-form');
const origins={extracted:localId?'导入资料':'简历原文',estimated:'推算年份',user:'本人修改','user-estimate':'本人调整的估计',undated:'暂不进入图表'};
const choices=[...document.querySelectorAll('select')].map(select=>createChoice(select,{searchable:select.name==='org'}));
const eventDate=createDateEditor($('#event-date'),{name:'date',label:'日期',allowUnknown:true,onChange:()=>{if(state)placement();}});
const positionStart=createDateEditor($('#position-start'),{name:'start',label:'开始时间'});
const positionEnd=createDateEditor($('#position-end'),{name:'end',label:'结束时间'});
const activeForm=()=>tab==='events'?eventForm:positionForm;
function status(message,error=false){$('#status').textContent=message;$('#status').toggleAttribute('data-error',error);}
function field(form,name){return form.elements.namedItem(name);}
function fill(form,name,value){const input=field(form,name);if(input.type==='checkbox')input.checked=!!value;else input.value=value??'';}
function refreshChoices(){for(const choice of choices)choice.refresh();}
function markDirty(value=true){dirty=value;$('#form-state').textContent=dirty?'有修改 · 未保存':selected?'已保存':tab==='events'?'新事件 · 待保存':'新区间 · 待保存';$('#form-state').classList.toggle('is-dirty',dirty||!selected);}
function options(){
  const used=new Set(state.pack.facts.positions.map(p=>p.org));
  const organizations=[...state.organizations].sort((a,b)=>Number(used.has(b.id))-Number(used.has(a.id))||a.name.localeCompare(b.name,'zh-CN'));
  const html='<option value="">不关联机构</option>'+organizations.map(org=>`<option value="${escape(org.id)}">${escape(org.name)}</option>`).join('');
  field(eventForm,'org').innerHTML=html;field(positionForm,'org').innerHTML=html;
}
function list(){
  const query=$('#search').value.toLocaleLowerCase().trim(),orgs=new Map(state.organizations.map(o=>[o.id,o.name]));
  const all=tab==='events'?state.records:state.pack.facts.positions.map(row=>({...row,date:row.start}));
  const focusedId=$('#records').contains(document.activeElement)?document.activeElement.dataset.id:null;
  let draft=null;
  if(tab==='events'&&(!selected||dirty)){
    const previous=state.records.find(row=>row.id===selected),date=field(eventForm,'date').value,unchanged=previous?.date===date;
    let title=field(eventForm,'title').value||'新的人生片段';
    if(previous?.dateEvidence?.kind==='estimated'&&!unchanged)title=title.replace(/（估计）|\(估计\)/g,'').trim();
    draft={id:'__draft',replacesId:selected,title,date,type:field(eventForm,'type').value,...(unchanged?{dateEvidence:previous?.dateEvidence}:{})};
  }
  const rows=projectResumeTimeline(all,{draft}).filter(row=>row.preview||(row.title||row.role||'').toLocaleLowerCase().includes(query)||(orgs.get(row.org)||'').toLocaleLowerCase().includes(query));
  $('#count').textContent=tab==='events'?`${all.length} 条记录 · ${state.records.filter(r=>!r.date).length} 条时间待补充`:`${all.length} 段求学与任职`;
  $('.sort-note').textContent=tab==='events'?'沿时间线由早到晚排列，待补时间放在最后。':'按开始时间排列，点击片段调整履历区间。';
  $('#empty').hidden=rows.length>0;let group='';
  $('#records').innerHTML='<div class="record-track">'+rows.map(row=>{
    const year=row.date?row.date.slice(0,4)+' 年':'时间待补充',heading=year===group?'':`<h3 class="record-year${row.date?'':' is-pending'}">${year}</h3>`;group=year;
    const tone=tab==='positions'?'interval':({education:'study',work:'work',founding:'work',product:'project',research:'project',award:'project',finance:'work',life:'life'}[row.type]||'life');
    const current=row.preview||selected===row.id,classes=`record-step record-${tone}${current?' is-current':''}${row.preview?' is-preview':''}${row.date?'':' is-pending'}${row.dateEvidence?.kind==='estimated'?' is-estimated':''}`;
    const content=row.preview?`<div class="record record-preview" data-preview aria-current="true"><span class="preview-tag">待保存 · ${row.date?'将出现在这里':'暂不进入图表'}</span><strong>${escape(row.title)}</strong><small>${escape(dateLabel(row.date))}</small></div>`:`<button class="record" type="button" data-id="${escape(row.id)}" aria-current="${current}"><strong>${escape(row.title||row.role)}</strong><small>${escape(tab==='events'?dateLabel(row.date):`${dateLabel(row.start)} — ${row.ongoing?'至今':dateLabel(row.end)}`)}</small><span class="tag">${escape(tab==='events'?origins[row.origin]:orgs.get(row.org))}</span></button>`;
    return heading+`<div class="${classes}"${row.preview?'':` data-record-id="${escape(row.id)}"`}>${content}</div>`;
  }).join('')+'</div>';
  if(focusedId)[...$('#records').querySelectorAll('[data-id]')].find(node=>node.dataset.id===focusedId)?.focus({preventScroll:true});
  const previewKey=draft?tab+'|'+(selected||'new')+'|'+draft.date:'';
  if(previewKey&&previewKey!==lastPreviewKey)revealRecord($('#records').querySelector('[data-preview]'));
  lastPreviewKey=previewKey;
}
function revealRecord(row,{behavior='auto'}={}){
  if(!row)return;const records=$('#records'),box=row.getBoundingClientRect(),view=records.getBoundingClientRect();
  if(box.top<Math.max(view.top,0)||box.bottom>Math.min(view.bottom,innerHeight-12))records.scrollTo({top:records.scrollTop+box.top-view.top-30,behavior});
}
function placement(){
  if(tab!=='events')return;
  const date=field(eventForm,'date').value,info=insertionInfo(state.records,{id:selected,date,title:field(eventForm,'title').value});
  const index=state.records.findIndex(r=>r.id===selected),unchanged=selected&&state.records[index]?.date===date;
  $('#placement').hidden=!!unchanged;
  $('#placement .placement-label').textContent=selected?'改期后':'保存后';
  $('#placement-date').textContent=dateLabel(date);
  $('#placement-detail').textContent=info.summary;
  $('#save-event').textContent=selected?'保存修改':eventDate.precision==='unknown'?'保存为待补时间':'保存并插入时间轴';
  $('#placement').classList.toggle('is-pending',!date);list();
  const previous=state.records.find(row=>row.id===selected);
  $('#estimated-note').hidden=previous?.dateEvidence?.kind!=='estimated'||previous?.date!==date;
  $('#estimated-note').textContent='日期由已有经历推算，可直接修改。';
}
function conditional(){
  $('#spotlight-label').hidden=!field(eventForm,'highlight').checked;
  positionEnd.setDisabled(field(positionForm,'ongoing').checked);
  refreshChoices();
}
function select(id,{scroll=false,focus=false}={}){
  selected=id;for(const choice of choices)choice.close();
  const record=state.records.find(row=>row.id===id),position=state.pack.facts.positions.find(row=>row.id===id);
  eventForm.hidden=tab!=='events';positionForm.hidden=tab!=='positions';
  $('#form-heading').textContent=tab==='events'?(id?'编辑这段经历':'添加一段经历'):(id?'编辑履历区间':'添加履历区间');
  if(tab==='events'){
    eventForm.reset();options();
    for(const name of ['id','title','type','summary'])fill(eventForm,name,record?.[name]??(name==='type'?'life':''));
    eventDate.set(record?.date||'');
    fill(eventForm,'score',record?.score??0);
    fill(eventForm,'highlight',typeof record?.spotlight==='string');fill(eventForm,'spotlight',record?.spotlight||'');
    const change=state.pack.facts.careerChanges.find(c=>c.eventId===id);
    fill(eventForm,'org',change?.to||record?.relatedOrganizations?.at(-1)||'');
    field(eventForm,'org').disabled=!!change;$('#new-org-label').hidden=!!change;$('#career-note').hidden=!change;
    field(eventForm,'syncInterval').disabled=!!change;
    fill(eventForm,'syncInterval',true);$('#delete-event').hidden=!record;$('#save-event').textContent=record?'保存修改':'保存并插入时间轴';
    $('#evidence').hidden=!record;
    $('#evidence-content').innerHTML=record?[...new Set([...(record.sourceIds||[]),...(record.originalSourceIds||[])])].map(id=>{
      const source=state.pack.facts.sources[id];return source?`<p><b>${escape(source.title)}</b><br>${escape(source.quote)}</p>`:'';
    }).join('')+(record.dateEvidence?`<p>${escape(record.dateEvidence.basis)}</p>`:''):'';
  }else{
    positionForm.reset();options();
    for(const name of ['id','org','role','ongoing'])fill(positionForm,name,position?.[name]);
    positionStart.set(position?.start||'');positionEnd.set(position?.end||'');
    fill(positionForm,'syncEvent',true);$('#delete-position').hidden=!position;
  }
  conditional();markDirty(false);list();if(tab==='events')placement();
  if(scroll&&matchMedia('(max-width:760px)').matches)$('.edit-panel').scrollIntoView({behavior:'smooth',block:'start'});
  if(focus)field(activeForm(),tab==='events'?'title':'role').focus({preventScroll:true});
}
function update(next,message){
  state=next;
  const person=state.pack.facts.people[0].id,viewBase=state.context?.viewBase||'./',needsConfirmation=state.context?.requireConfirmation&&state.context.stage!=='confirmed';
  $('#river-link').href=viewBase+'#time-river/'+person;$('#candles-link').href=viewBase+'#candles/'+person;
  const hasEvents=state.records.some(r=>r.date);$('#candles-link').hidden=!hasEvents||needsConfirmation;$('#river-link').hidden=!!needsConfirmation;
  $('#confirmation').hidden=!needsConfirmation;$('#confirm-resume').disabled=!hasEvents;
  $('#intro').textContent=needsConfirmation?'核对主要经历，完成后加入时间之河和 K 线。':'补充和调整你的经历，保存后同步到图表。';
  $('#history').innerHTML='<option value="">选择要恢复的版本</option>'+state.history.map(h=>`<option value="${h.revision}">版本 ${h.revision} · ${escape(h.label)}</option>`).join('');
  $('#restore').disabled=true;
  if(tab==='events'&&selected&&!state.records.some(r=>r.id===selected))selected=null;
  if(tab==='positions'&&selected&&!state.pack.facts.positions.some(r=>r.id===selected))selected=null;
  select(selected);status(message||'点击左侧片段编辑，或添加新的经历。');
}
function validate(form){
  if(!form.reportValidity())return false;
  if(choices.some(choice=>choice.select.form===form&&!choice.validate())){status('请先选择必填的学校或机构。',true);return false;}
  const dates=form===eventForm?[eventDate]:[positionStart,positionEnd];
  if(dates.some(control=>!control.validate())){status('请选择开始和结束日期。',true);return false;}
  if(form===positionForm&&!field(form,'ongoing').checked&&field(form,'start').value>field(form,'end').value&&!field(form,'start').value.startsWith(field(form,'end').value+'-')){status('结束时间不能早于开始时间，请调整后保存。',true);return false;}
  return true;
}
function data(form){const result=Object.fromEntries(new FormData(form));for(const input of form.querySelectorAll('input[type=checkbox]'))result[input.name]=input.checked;return result;}
function saveCurrent(){
  const form=activeForm();if(!validate(form))return Promise.resolve(false);
  const values=data(form),record=state.records.find(r=>r.id===selected);
  if(tab==='events'&&values.highlight&&!values.spotlight.trim())values.spotlight=values.title.slice(0,60).replace(/[\uD800-\uDBFF]$/,'');
  if(tab==='events'&&record?.short&&record.title===values.title&&record.type===values.type)values.short=record.short;
  return save({kind:tab==='events'?'save-event':'save-position',id:selected,data:values});
}
async function save(operation){
  if(busy)return false;busy=true;
  const previousIds=new Set((operation.kind==='save-position'?state.pack.facts.positions:state.records).map(record=>record.id));
  for(const button of document.querySelectorAll('button'))button.disabled=true;status('正在保存…');
  try{
    const response=await request({method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({baseRevision:state.revision,operation})});
    const result=await response.json();if(!response.ok)throw new Error(result.error||'保存失败，请重试');
    if(operation.kind==='save-event'&&!operation.id)selected=result.records.find(r=>!previousIds.has(r.id)&&r.userEdited)?.id||null;
    if(operation.kind==='save-position'&&!operation.id)selected=result.pack.facts.positions.find(r=>!previousIds.has(r.id))?.id||null;
    update(result,result.message+(result.context?.stage==='review'?'。确认加入后可查看图表。':'。两张图已同步更新。'));
    const row=[...$('#records').querySelectorAll('[data-id]')].find(node=>node.dataset.id===selected);
    if(row){row.classList.add('just-saved');revealRecord(row,{behavior:'smooth'});}
    if('BroadcastChannel' in window){const channel=new BroadcastChannel('resume-data-'+state.pack.facts.people[0].id);channel.postMessage({type:'saved'});channel.close();}
    if(operation.kind==='confirm-resume')location.assign(state.context.viewBase+'#river-event/'+state.records.find(record=>record.date).id);
    return true;
  }catch(error){status(error.message,true);return false;}
  finally{busy=false;for(const button of document.querySelectorAll('button'))button.disabled=false;$('#restore').disabled=!$('#history').value;$('#confirm-resume').disabled=!state.records.some(r=>r.date);conditional();}
}
function navigate(action){if(busy)return;if(!dirty){action();return;}pendingNavigation=action;$('#unsaved-dialog').showModal();}
for(const form of [eventForm,positionForm]){
  form.addEventListener('submit',event=>{event.preventDefault();saveCurrent();});
  form.addEventListener('input',()=>{markDirty();if(form===eventForm)placement();});
}
$('#delete-event').addEventListener('click',()=>save({kind:'delete-event',id:selected}));
$('#delete-position').addEventListener('click',()=>save({kind:'delete-position',id:selected}));
$('#records').addEventListener('click',event=>{
  const target=event.target.closest('[data-id],[data-record-id]'),id=target?.dataset.id||target?.dataset.recordId;
  if(id&&id!==selected)navigate(()=>select(id,{scroll:true}));
});
$('#records').addEventListener('keydown',event=>{
  if(!event.target.matches('[data-id]')||!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
  const buttons=[...$('#records').querySelectorAll('[data-id]')],index=buttons.indexOf(event.target);
  const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:Math.max(0,Math.min(buttons.length-1,index+(event.key==='ArrowDown'?1:-1)));
  event.preventDefault();buttons[next]?.focus({preventScroll:true});revealRecord(buttons[next]);
});
$('#add').addEventListener('click',()=>navigate(()=>{$('#search').value='';select(null,{scroll:true,focus:true});}));$('#search').addEventListener('input',list);
function setTab(next){
  tab=next;$('#search').value='';
  for(const button of document.querySelectorAll('[data-tab]'))button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
  $('#add').textContent=tab==='events'?'＋ 添加事件':'＋ 添加履历区间';
}
for(const button of document.querySelectorAll('[data-tab]'))button.addEventListener('click',()=>{
  if(tab===button.dataset.tab)return;navigate(()=>{
    setTab(button.dataset.tab);selected=null;
    select(tab==='events'?state.records[0]?.id:state.pack.facts.positions[0]?.id);
  });
});
eventForm.addEventListener('change',event=>{
  if(event.target.name==='highlight'&&event.target.checked&&!field(eventForm,'spotlight').value)fill(eventForm,'spotlight',field(eventForm,'title').value.slice(0,60).replace(/[\uD800-\uDBFF]$/,''));
  const previousDate=field(eventForm,'date').value;conditional();
  // Blurring a text input must not replace the list item under a pending click.
  if(previousDate!==field(eventForm,'date').value)placement();
});
positionForm.addEventListener('change',conditional);
$('#history').addEventListener('change',()=>$('#restore').disabled=!$('#history').value);
$('#restore').addEventListener('click',()=>{const revision=Number($('#history').value);navigate(()=>save({kind:'restore',revision}));});
$('#unsaved-cancel').addEventListener('click',()=>$('#unsaved-dialog').close());
$('#unsaved-discard').addEventListener('click',()=>{const action=pendingNavigation;$('#unsaved-dialog').close();action?.();});
$('#unsaved-save').addEventListener('click',async()=>{const action=pendingNavigation;$('#unsaved-dialog').close();if(await saveCurrent())action?.();});
$('#unsaved-dialog').addEventListener('close',()=>{pendingNavigation=null;});
$('#confirm-resume').addEventListener('click',async()=>{if(dirty&&!await saveCurrent())return;await save({kind:'confirm-resume'});});
try{
  const response=await request({cache:'no-store'});if(!response.ok){let result;try{result=await response.json();}catch{}throw new Error(result?.error||'编辑服务尚未启动，请启动本机简历预览服务。');}
  const initial=await response.json();selected=initial.records[0]?.id||null;update(initial);
  const backup=document.createElement('button');backup.type='button';backup.textContent='导出备份';backup.className='local-backup';
  backup.addEventListener('click',async()=>{const {downloadResumeJSON}=await import('./resume-local.js');downloadResumeJSON(state.pack);});document.querySelector('header nav').append(backup);
  if(localId){
    document.querySelector('footer').textContent='仅保存在当前浏览器。换设备前请导出备份；清除网站数据会删除本地记录。保留最近 20 次修改记录。';
  }
}catch(error){status(error.message,true);$('#add').disabled=true;}
