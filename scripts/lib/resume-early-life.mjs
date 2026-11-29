import assert from 'node:assert/strict';
import {eventReviewFingerprint,validateEventReviews} from '../../data/event-review-schema.mjs';

// Derived, opt-in private events stay outside extracted facts. No assumed school
// name, exact birthday, or evidence chain through another estimate is created.
export function addResumeEarlyLife(pack,{reviewedOn,schoolSystem='china-6-3-3'}={}){
  assert(/^\d{4}-\d{2}-\d{2}$/.test(reviewedOn),'Specify the early-life review date');
  assert.equal(schoolSystem,'china-6-3-3','Unsupported school-path assumption');
  validateEventReviews(pack.facts.events,pack.eventReviewRows);
  const {facts}=pack,derived=[],rows=[],plans=[];
  for(const person of facts.people){
    const owned=facts.events.filter(record=>record.lane===person.id);
    const actual=owned.filter(record=>record.dateEvidence?.kind!=='estimated');
    const birth=actual.find(record=>record.type==='life'&&record.short==='出生');
    const undergraduate=facts.positions.filter(role=>role.person===person.id&&/本科|bachelor|undergraduate/i.test(role.role))
      .sort((a,b)=>a.start.localeCompare(b.start))[0];
    const admission=undergraduate&&actual.find(record=>record.type==='education'&&record.date===undergraduate.start&&record.relatedOrganizations?.includes(undergraduate.org));
    const graduation=undergraduate?.end&&actual.find(record=>record.type==='education'&&record.date===undergraduate.end&&record.relatedOrganizations?.includes(undergraduate.org)&&/本科|学士|bachelor|undergraduate/i.test(record.title+' '+record.short));
    const anchor=birth||admission||graduation;
    if(!anchor){plans.push({person:person.id,status:'unavailable',reason:'缺少有来源的出生或本科入学事件，未推算早年节点'});continue;}
    const anchorYear=Number(anchor.date.slice(0,4));
    const universityYear=admission?Number(admission.date.slice(0,4)):graduation?Number(graduation.date.slice(0,4))-4:null;
    const birthYear=birth?anchorYear:admission?anchorYear-18:anchorYear-22;
    const method=birth?`以已有资料记载的 ${anchor.date} 出生记录为锚点，按约 6／12／15 岁进入小学／初中／高中估计`:
      admission?`以已有资料记载的 ${anchorYear} 年本科入学为锚点，按大学入学约 18 岁、小学六年、初中三年、高中三年的常见路径回推`:
        `以已有资料记载的 ${anchorYear} 年本科阶段结束为锚点，先按四年本科回推入学年，再按本科毕业约 22 岁和小学六年、初中三年、高中三年的常见路径回推`;
    const caveat='早晚入学、跳级、留级、复读及学制差异可能使年份相差数年；'+(birth?'未核实实际入学年份或早年学校':'未确认实际出生年、入学年或早年学校')+'，不补造月份与日期。';
    const configs=[...(!birth?[{stage:'birth',label:'出生',year:birthYear,tolerance:2}]:[]),
      {stage:'primary',label:'小学',year:birth?birthYear+6:universityYear-12,tolerance:2},
      {stage:'middle',label:'初中',year:birth?birthYear+12:universityYear-6,tolerance:1},
      {stage:'high',label:'高中',year:birth?birthYear+15:universityYear-3,tolerance:1}];
    for(const config of configs){
      if(config.stage!=='birth'&&universityYear&&config.year>=universityYear)continue;
      if(actual.some(record=>record.educationStage===config.stage||record.type==='education'&&new RegExp(config.label+'(?:入学|学习)|(?:进入|就读|入读).{0,8}'+config.label).test(record.title+' '+record.short)))continue;
      const isBirth=config.stage==='birth',rangeStart=String(config.year-config.tolerance),rangeEnd=String(config.year+config.tolerance);
      const basis=`${method}；${isBirth?'出生':config.label+'入学'}大致为 ${rangeStart}—${rangeEnd} 年。${caveat}`;
      const event={id:pack.namespace+'-estimated-'+config.stage,date:String(config.year),precision:'year',lane:person.id,
        type:isBirth?'life':'education',short:isBirth?'出生':config.label+'入学（估计）',
        title:person.label+' · '+(isBirth?'出生（估计）':config.label+'入学（估计）'),
        summary:isBirth?'依据本科入学年份推算的出生年，仅用于标注成长起点，不是已核实生日。':'按已知资料推算的成长阶段；具体入学年份与学校尚未核实。',
        ...(!isBirth?{educationStage:config.stage}:{}),people:[person.id],relatedOrganizations:[],sourceIds:anchor.sourceIds,
        dateEvidence:{kind:'estimated',estimateType:isBirth?'birth':'education',basis,rangeStart,rangeEnd,anchorIds:[anchor.id],
          ...(!birth?{ageAnchor:{eventId:anchor.id,typicalAge:admission?18:22}}:{}),sourceIds:anchor.sourceIds,reviewedOn}};
      derived.push(event);
      rows.push([event.id,0,false,`根据所列来源和学制假设补充${isBirth?'出生':'入学'}估计；不代表已核实事实或人生起伏，采用中性与普通展示。`,eventReviewFingerprint(event)]);
    }
    plans.push({person:person.id,status:'estimated',anchorId:anchor.id,anchorKind:birth?'documented_birth':admission?'undergraduate_admission':'undergraduate_completion',
      birthYearEstimate:birth?null:birthYear,schoolSystem,method,caveat});
  }
  validateEventReviews(derived,rows);
  return {...pack,earlyLife:{enabled:true,reviewedOn,schoolSystem,plans,events:derived,eventReviewRows:rows}};
}
