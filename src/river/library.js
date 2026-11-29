function createRecordLibrary(root,records,owners,openRecord) {
  const library=root.querySelector('#river-library');
  const search=library.querySelector('input');
  const list=library.querySelector('.rv-library-results');
  const more=library.querySelector('.rv-library-more');
  const tabs=[...library.querySelectorAll('[data-library-kind]')];
  const featured=records.filter(record=>isPaperEvent(record)||record.model).sort((a,b)=>a.date.localeCompare(b.date));
  const collections={paper:featured.filter(isPaperEvent),model:featured.filter(record=>record.model)};
  library.querySelector('.rv-library-count').textContent=collections.paper.length+' 条论文与报告 · '+collections.model.length+' 个模型节点';
  const pageSize=60;
  let kind='paper', matches=[], displayed=0;

  function render() {
    const terms=search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    matches=collections[kind].flatMap(record=>{
      const entry=owners.get(record.lane);
      const owner=entry.kind==='publication'?'出处 · '+entry.label:entry.name;
      const title=kind==='model'?record.model.name:record.short;
      const description=kind==='model'?record.model.stage:record.paper?.title||record.title;
      const authorNames=displayParticipants(record,owners).map(member=>member.name);
      const vocabulary=[title,description,owner,record.date,record.title,...authorNames].join(' ').toLocaleLowerCase();
      return terms.every(term=>vocabulary.includes(term))?[{record,title,description,owner}]:[];
    });
    displayed=0;
    list.replaceChildren();
    list.scrollTop=0;
    appendPage();
    library.querySelector('.rv-library-empty').hidden=matches.length!==0;
  }

  function appendPage(focus=false){
    const rows=matches.slice(displayed,displayed+pageSize).map(({record,title,description,owner})=>{
      const item=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';button.dataset.record=record.id;
      const dateLabel=eventDateLabel(record);
      button.innerHTML=`<time datetime="${record.date}">${safeText(dateLabel.text)}${dateLabel.note?' '+dateLabel.note:''}</time><span><b>${safeText(title)}</b><small>${safeText(description)}</small></span><span class="rv-library-owner">${safeText(owner)}</span>`;
      button.addEventListener('click',()=>openRecord(record));
      item.append(button);
      return item;
    });
    list.append(...rows);
    displayed+=rows.length;
    const remaining=matches.length-displayed;
    more.hidden=remaining===0;
    more.textContent=`加载更多 · 还有 ${remaining} 条`;
    if(focus)rows[0]?.firstElementChild.focus();
  }

  for(const tab of tabs)tab.addEventListener('click',()=>{
    kind=tab.dataset.libraryKind;
    for(const option of tabs)option.setAttribute('aria-pressed',String(option===tab));
    render();
  });
  search.addEventListener('input',render);
  more.addEventListener('click',()=>appendPage(true));
  render();
}
