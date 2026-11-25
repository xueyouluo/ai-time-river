function buildPersonLifeIndex(records,people) {
  const lives=new Map();
  for(const record of records){
    if(!people.has(record.lane)) continue;
    const key=isBirthRecord(record)?'birth':record.short==='逝世'?'death':null;
    if(!key) continue;
    if(!lives.has(record.lane)) lives.set(record.lane,{});
    const life=lives.get(record.lane),previous=life[key];
    if(!previous||record.date.length>previous.date.length) life[key]=record;
  }
  const byId=new Map(records.map(record=>[record.id,record]));
  for(const record of records){
    const reference=record.dateEvidence?.kind==='estimated'&&record.dateEvidence.ageAnchor;
    if(!reference||!people.has(record.lane)||lives.get(record.lane)?.birth) continue;
    const anchor=byId.get(reference.eventId);
    if(!anchor||anchor.lane!==record.lane||anchor.type!=='education'||anchor.dateEvidence?.kind==='estimated'||
      !record.dateEvidence.anchorIds?.includes(anchor.id)||![18,22].includes(reference.typicalAge)) continue;
    if(!lives.has(record.lane)) lives.set(record.lane,{});
    const life=lives.get(record.lane);
    if(!life.ageEstimate||reference.typicalAge<life.ageEstimate.typicalAge){
      life.ageEstimate={date:anchor.date,typicalAge:reference.typicalAge,eventId:anchor.id};
    }
  }
  return lives;
}

function personAgeLabel(life,target,{birthEvent=false}={}) {
  if(!life||!target) return null;
  if(!life.birth){
    if(!life.ageEstimate||birthEvent) return null;
    const date=typeof target==='string'?target:target.date;
    const deceased=life.death&&date>life.death.date;
    const when=deceased?life.death.date:date;
    const anchor=life.ageEstimate,year=Number(anchor.date.slice(0,4));
    const age=Number(when.slice(0,4))-year+anchor.typicalAge;
    if(age<0) return null;
    const note=`＊年龄估计：出生年份尚未核实，按 ${year} 年${anchor.typicalAge===18?'大学入学时约 18 岁':'本科毕业时约 22 岁'}推算；早晚入学、跳级、留级及学制差异可能使年龄相差数岁。`;
    return {text:(deceased?'享年':'')+'约 '+age+' 岁＊',title:note+` 对应日期：${when}。`,note};
  }
  const birth=life.birth,date=typeof target==='string'?target:target.date;
  function bounds(value){
    if(value.length===4) return [value+'-01-01',value+'-12-31'];
    if(value.length===7){
      const [year,month]=value.split('-').map(Number);
      return [value+'-01',value+'-'+new Date(Date.UTC(year,month,0)).getUTCDate()];
    }
    return [value,value];
  }
  const [birthStart,birthEnd]=bounds(birth.date),[targetStart,targetEnd]=bounds(date);
  if(targetEnd<birthStart) return null;
  if(birthEvent) return {text:'0 岁',title:'出生时年龄'};
  const deceased=life.death&&targetStart>bounds(life.death.date)[1];
  const at=deceased?life.death:target,when=typeof at==='string'?at:at.date;
  const [first,last]=bounds(when);
  const completed=(on,born)=>Number(on.slice(0,4))-Number(born.slice(0,4))-(on.slice(5)<born.slice(5)?1:0);
  const low=completed(first,birthEnd),high=completed(last,birthStart);
  const estimated=typeof at!=='string'&&at.dateEvidence?.kind==='estimated';
  const inferred=birth.dateEvidence?.kind==='inferred'||typeof at!=='string'&&at.dateEvidence?.kind==='inferred'||estimated;
  const approximate=low!==high||inferred;
  const precision=Math.min(when.length,birth.date.length);
  const age=Math.max(0,precision>=7?completed(when.slice(0,precision),birth.date.slice(0,precision)):
    Number(when.slice(0,4))-Number(birth.date.slice(0,4)));
  return {text:(deceased?'享年':'')+(approximate?'约 ':'')+age+' 岁',
    title:`出生：${birth.date}；${deceased?'逝世':'对应日期'}：${when}`+
      (estimated?`。入学年份为估计（${at.dateEvidence.rangeStart}—${at.dateEvidence.rangeEnd} 年），年龄也是估计。`:
        approximate?'。按已知日期估算，年龄可能相差 1 岁。':'。按已知日期计算周岁。')};
}

function eventAgeLabel(record,lives,people) {
  const participants=displayParticipants(record,people);
  const members=participants.filter(member=>people.has(member.person));
  const ages=members.flatMap(member=>{
    const age=personAgeLabel(lives.get(member.person),record,{birthEvent:isBirthRecord(record)&&record.lane===member.person});
    if(!age) return [];
    const name=people.get(member.person).label||member.name;
    return [{text:(participants.length>1?name+' ':'')+age.text,title:name+'：'+age.title,
      ...(age.note?{note:(participants.length>1?name+'：':'')+age.note}:{})}];
  });
  const note=ages.filter(age=>age.note).map(age=>age.note).join('\n');
  return ages.length?{text:ages.map(age=>age.text).join(' · '),title:ages.map(age=>age.title).join('\n'),...(note?{note}:{})}:null;
}
