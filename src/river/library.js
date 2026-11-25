function createRecordLibrary(root,records,owners,openRecord) {
  const library=root.querySelector('#river-library');
  const search=library.querySelector('input');
  const list=library.querySelector('.rv-library-results');
  const tabs=[...library.querySelectorAll('[data-library-kind]')];
  const featured=records.filter(record=>record.paper||record.model).sort((a,b)=>a.date.localeCompare(b.date));
  const papers=featured.filter(record=>record.paper).length;
  const models=featured.filter(record=>record.model).length;
  library.querySelector('.rv-library-count').textContent=papers+' 篇论文 · '+models+' 个模型节点';
  let kind='paper';

  function render() {
    const terms=search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const rows=[];
    for(const record of featured) {
      if(!record[kind])continue;
      const entry=owners.get(record.lane);
      const owner=entry.kind==='publication'?'出处 · '+entry.label:entry.name;
      const title=kind==='model'?record.model.name:record.short;
      const description=kind==='model'?record.model.stage:record.paper.title;
      const authorNames=(record.paper?.authors||[]).flatMap(author=>[author.name,owners.get(author.person)?.name||'']);
      const vocabulary=[title,description,owner,record.date,record.title,...authorNames].join(' ').toLocaleLowerCase();
      if(!terms.every(term=>vocabulary.includes(term)))continue;
      const item=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';button.dataset.record=record.id;
      const dateLabel=eventDateLabel(record);
      button.innerHTML=`<time datetime="${record.date}">${safeText(dateLabel.text)}${dateLabel.note?' '+dateLabel.note:''}</time><span><b>${safeText(title)}</b><small>${safeText(description)}</small></span><span class="rv-library-owner">${safeText(owner)}</span>`;
      button.addEventListener('click',()=>openRecord(record));
      item.append(button);
      rows.push(item);
    }
    list.replaceChildren(...rows);
    library.querySelector('.rv-library-empty').hidden=rows.length!==0;
  }

  for(const tab of tabs)tab.addEventListener('click',()=>{
    kind=tab.dataset.libraryKind;
    for(const option of tabs)option.setAttribute('aria-pressed',String(option===tab));
    render();
  });
  search.addEventListener('input',render);
  render();
}
