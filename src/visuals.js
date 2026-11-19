const branchLabels={move:'转入',parallel:'并行',resume:'回归',join:'加入'};
const safeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function portraitURL(person) {
  if(assets[person.id])return assets[person.id];
  const words=person.name.split(' · ').at(-1).trim().split(/\s+/);
  const initials=(words.length>1?words[0][0]+words.at(-1)[0]:words[0].slice(0,2)).toUpperCase();
  const mark=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#162e4e"/><circle cx="40" cy="40" r="33" fill="none" stroke="#547ca9"/><text x="40" y="48" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="700" fill="#b7daff">${safeText(initials)}</text></svg>`;
  return 'data:image/svg+xml,'+encodeURIComponent(mark);
}

function careerDate(value,edge='point') {
  const [year,month,day]=value.split('-').map(Number);
  const start=Date.UTC(year,(month||1)-1,day||1);
  if(day) return start;
  const end=month?Date.UTC(year,month,1):Date.UTC(year+1,0,1);
  return edge==='start'?start:edge==='end'?end-86400000:(start+end)/2;
}

function careerRangeLabel(role,year) {
  const start=Number(role.start.slice(0,4));
  const inferred=(year>start || role.continuesAtStart && year===start) && year<Number(role.end.slice(0,4));
  return `${role.continuesAtStart?role.start+'（展示起点）':role.start} 至 ${role.end}${inferred?' · 区间推断':''}`;
}

function careerIndex({groups,positions,careerChanges}) {
  const orgs=new Map(groups.map(org=>[org.id,org]));
  const branches=new Map(careerChanges.map(change=>[change.id,change]));
  const rolesByOwner=new Map();
  for(const role of positions) {
    for(const owner of [role.person,role.org]) {
      if(!rolesByOwner.has(owner)) rolesByOwner.set(owner,[]);
      rolesByOwner.get(owner).push(role);
    }
  }
  const rolesFor=(owner,year='')=>(rolesByOwner.get(owner)||[]).filter(role=>!year||
    (Number(role.start.slice(0,4))<=year && Number(role.end.slice(0,4))>=year));
  const spansByOwner=new Map();
  const byAssociation=new Map();
  for(const role of positions) {
    const key=role.person+'/'+role.org;
    if(!byAssociation.has(key)) byAssociation.set(key,[]);
    byAssociation.get(key).push(role);
  }
  for(const association of byAssociation.values()) {
    const spans=[];
    for(const role of association.sort((a,b)=>careerDate(a.start)-careerDate(b.start))) {
      const previous=spans.at(-1);
      if(previous && careerDate(role.start,'start')<=careerDate(previous.end,'end')+86400000){
        if(careerDate(role.end,'end')>careerDate(previous.end,'end'))previous.end=role.end;
        previous.roles.push(role);
      }else{
        spans.push({...role,roles:[role]});
      }
    }
    for(const span of spans){
      for(const owner of [span.person,span.org]){
        if(!spansByOwner.has(owner))spansByOwner.set(owner,[]);
        spansByOwner.get(owner).push(span);
      }
    }
  }
  const spansFor=owner=>spansByOwner.get(owner)||[];
  const touchesYear=(span,year)=>Number(span.start.slice(0,4))===year||Number(span.end.slice(0,4))===year;
  return {orgs,branches,rolesFor,spansFor,touchesYear};
}

function branchGlyph(kind) {
  const path=kind==='parallel'?'M1 15H31 M10 15C18 15 18 5 31 5':'M1 15H10C18 15 18 5 31 5';
  return `<svg width="34" height="20" viewBox="0 0 34 20" aria-hidden="true"><path d="${path}"/><circle cx="10" cy="15" r="2"/><circle cx="31" cy="5" r="2.1"/></svg>`;
}

function branchDiagram(change,orgs) {
  const from=orgs.get(change.from),to=orgs.get(change.to);
  const dates=change.left?`<small class="career-branch-dates">离任或上一阶段结束 ${change.left}　·　新阶段 ${change.date}</small>`:'';
  return `<div class="career-branch" data-kind="${change.kind}"><span>${safeText(from.name)}</span>${branchGlyph(change.kind)}<b>${safeText(to.name)}</b><small>${branchLabels[change.kind]}</small>${dates}</div>`;
}

function eventArtwork(record) {
  const text=record.id+' '+record.title;
  if(record.sourceIds.includes('chemistry') || /AlphaFold/.test(text)) return 'protein';
  if(record.sourceIds.includes('physics')) return 'medal';
  if(record.sourceIds.includes('backprop'))return 'chip';
  if(/AlphaGo/.test(text)) return 'go';
  if(/语音|Speech/.test(text)) return 'speech';
  if(/ImageNet|视觉|LeNet|AlexNet|ResNet|VGG|Faster R-CNN|商汤|自动驾驶/.test(text)) return 'vision';
  if(record.type==='education' || /课程|大学教授|返校/.test(text)) return 'library';
  if(record.type==='founding' || /合并|创办|联合创始/.test(text)) return 'workshop';
  if(record.model || /GPT|BERT|Transformer|Seq2Seq|语言|GLM|Claude|Gemini|XLNet|Kimi|Qwen|模型/.test(text)) return 'language';
  if(/云|Google|服务器/.test(text)) return 'servers';
  if(record.type==='work' || /框架|Caffe/.test(text)) return 'chip';
  return 'network';
}
