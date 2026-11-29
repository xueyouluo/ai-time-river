(() => {
  const app=timeline.app;
  const dialog=app.querySelector('.rv-search');
  const trigger=app.querySelector('.rv-search-open');
  const input=dialog.querySelector('input');
  const list=dialog.querySelector('[role=listbox]');
  const feedback=dialog.querySelector('[role=status]');
  if(!/mac/i.test(navigator.platform)) trigger.querySelector('kbd').textContent='Ctrl K';
  const shortcuts=[
    {title:'时间轴',hash:'#timeline'},
    {title:'人物与机构',hash:'#directory'},
    {title:'论文与模型',hash:'#river-library'},
    {title:'人生 K 线',hash:'#candles'},
  ];
  const normalize=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[‐‑‒–—−]/g,'-').trim();
  const compact=value=>value.replace(/[^\p{L}\p{N}]/gu,'');
  let catalog, opener, results=[], selected=-1;

  function indexCatalog() {
    const data=JSON.parse(document.getElementById('aa-data').textContent);
    const history=JSON.parse(document.getElementById('ad-history').textContent);
    const people=new Map(data.people.map(person=>[person.id,person]));
    const owners=new Map([...data.people,...data.groups].map(owner=>[owner.id,owner]));
    const visible=new Set(data.events.map(record=>record.id));
    const records=distinctRecords([...data.events,...history.events]);
    const institutions=directoryInstitutions({...data,events:records,
      positions:[...data.positions,...history.positions],careerChanges:[...data.careerChanges,...history.careerChanges]});
    const profileIds=new Set([...people.keys(),...institutions.map(item=>item.id)]);
    const subjectTypes=indexSubjectTypes(data);
    function entry(title,subtitle,hash,keywords=[]) {
      const labels=[title,...title.split(' · ')].map(normalize);
      const text=normalize([title,subtitle,...keywords].join(' '));
      return {title,subtitle,hash,labels,text,compactText:compact(text)};
    }
    const subject=item=>entry(item.name,subjectTypes.labelsFor(item.id).join(' · '),
      '#directory/'+item.id,[item.id,item.label,item.description]);
    const buckets={'人物':data.people.map(subject),'机构':institutions.map(subject),'事件':[],'论文与模型':[]};
    for(const record of records) {
      const owner=owners.get(record.lane);
      const participants=displayParticipants(record,people);
      const profile=profileIds.has(record.lane)?record.lane:participants.find(person=>profileIds.has(person.person))?.person;
      const hash=visible.has(record.id)?'#river-detail/'+record.id:profile?'#directory/'+profile+'/'+record.id:null;
      if(!hash) continue;
      const category=record.model?'模型':isPaperEvent(record)?'论文与报告':'';
      const title=record.model?.name||record.paper?.title||eventDisplayTitle(record,people);
      const subtitle=[eventDateLabel(record).text,category,record.model?.stage,owner?.label].filter(Boolean).join(' · ');
      const related=(record.relatedOrganizations||[]).map(id=>owners.get(id)?.name);
      buckets[category?'论文与模型':'事件'].push(entry(title,subtitle,hash,
        [record.title,record.short,record.id,record.date,record.summary,...participants.map(member=>member.name),...related]));
    }
    return {buckets,min:data.meta.coverageStart,max:data.meta.coverageEnd};
  }

  function matches(query) {
    if(!query) return [['常用入口',shortcuts]];
    catalog??=indexCatalog();
    const terms=query.split(/\s+/).map(value=>({value,compact:compact(value)}));
    const key=compact(query);
    const year=Number(/^(\d{4})\s*年?$/.exec(query)?.[1]);
    const groups=[];
    if(year>=catalog.min&&year<=catalog.max)
      groups.push({label:'年份',score:4,items:[{title:`跳到 ${year} 年`,subtitle:'时间之河与 AI 年表',hash:'#year/'+year}]});
    for(const [label,entries] of Object.entries(catalog.buckets)) {
      const ranked=[];
      for(const item of entries) {
        if(!terms.every(term=>item.text.includes(term.value)||
          term.compact.length>=3&&item.compactText.includes(term.compact))) continue;
        const score=item.labels.some(value=>value===query||key&&compact(value)===key)?3:
          item.labels.some(value=>value.startsWith(query))?2:
          item.labels.some(value=>value.includes(query))?1:0;
        ranked.push({item,score});
      }
      if(ranked.length) {
        ranked.sort((a,b)=>b.score-a.score);
        groups.push({label,score:ranked[0].score,items:ranked.slice(0,4).map(row=>row.item)});
      }
    }
    return groups.sort((a,b)=>b.score-a.score).map(({label,items})=>[label,items]);
  }

  function select(index,scroll=false) {
    if(!results.length) return;
    if(selected>=0) results[selected].element.setAttribute('aria-selected','false');
    selected=index;
    const option=results[selected].element;
    option.setAttribute('aria-selected','true');
    input.setAttribute('aria-activedescendant',option.id);
    if(scroll) option.scrollIntoView({block:'nearest'});
  }

  function render() {
    const groups=matches(normalize(input.value));
    results=[];
    selected=-1;
    input.removeAttribute('aria-activedescendant');
    list.replaceChildren(...groups.map(([label,items])=>{
      const group=document.createElement('div');
      group.className='rv-search-group';
      group.setAttribute('role','group');
      group.setAttribute('aria-label',label);
      const heading=document.createElement('div');
      heading.className='rv-search-group-title';
      heading.textContent=label;
      heading.setAttribute('aria-hidden','true');
      group.append(heading);
      for(const item of items) {
        const option=document.createElement('div');
        const index=results.length;
        option.id='rv-search-option-'+index;
        option.dataset.searchResult=index;
        option.setAttribute('role','option');
        option.setAttribute('aria-selected','false');
        const title=document.createElement('b');
        title.textContent=item.title;
        option.append(title);
        if(item.subtitle) {
          const subtitle=document.createElement('small');
          subtitle.textContent=item.subtitle;
          option.append(subtitle);
        }
        group.append(option);
        results.push({item,element:option});
      }
      return group;
    }));
    list.hidden=!results.length;
    feedback.hidden=!!results.length;
    feedback.textContent=results.length?'':'没有找到匹配结果。';
    input.setAttribute('aria-expanded',String(results.length>0));
    list.scrollTop=0;
    select(0);
  }

  function open() {
    if(dialog.open) {input.focus();return;}
    opener=document.activeElement;
    timeline.emit('open-search');
    timeline.emit('pause');
    input.value='';
    render();
    dialog.showModal();
    input.focus();
  }

  function close() {
    dialog.close();
    input.setAttribute('aria-expanded','false');
    if(opener&&opener!==document.body&&opener.getClientRects().length) opener.focus({preventScroll:true});
    else trigger.focus({preventScroll:true});
  }

  function navigate(index) {
    const result=results[index];
    if(!result) return;
    close();
    timeline.emit('navigate',result.item.hash);
  }

  trigger.addEventListener('click',open);
  dialog.querySelector('.rv-search-close').addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('click',event=>{if(event.target===dialog) close();});
  input.addEventListener('input',render);
  input.addEventListener('keydown',event=>{
    if(event.isComposing||event.keyCode===229) return;
    if(event.key==='Enter'&&selected>=0) {
      event.preventDefault();
      navigate(selected);
    }else if(results.length&&['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      select((selected+(event.key==='ArrowDown'?1:-1)+results.length)%results.length,true);
    }
  });
  list.addEventListener('click',event=>{
    const option=event.target.closest('[data-search-result]');
    if(option) navigate(Number(option.dataset.searchResult));
  });
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.isComposing||event.altKey||event.shiftKey||
      !(event.metaKey||event.ctrlKey)||event.key.toLowerCase()!=='k') return;
    event.preventDefault();
    open();
  });
})();
