import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {people,events,positions,sources} from '../data/catalog.mjs';
import {completionEvents,completionEventUpdates} from '../data/profile-completion.mjs';
import {biographyBirths,birthReviewNotes} from '../data/biography-estimates.mjs';

// Explicit review scope: a newly added person must receive a new review entry.
const reviewedIds=`hinton lecun bengio altman ilya karpathy demis dario daniela feifei andrew tangxiaoou jia tangjie wang liang yang alex jiadeng jeff quoc oriol ian karen zisserman kaiming xiangyu shaoqing jiansun ashish noam jakob gomez devlin greg elon schulman jensen mira mustafa shane lisa arthur jared linjunyang zhoujingren zhangpeng leijun luofuli yaoshunyu-tencent yaoshunyu-deepmind yanjunjie xiesaining zhaoshengjia jasonwei limu radford pachocki tombrown dsilver jumper robinli wanghaifeng huawu zhangyiming wuyonghui zhuwenjia yangzhenyuan leili`.split(' ');
assert.deepEqual([...reviewedIds].sort(),people.map(person=>person.id).sort(),'New or removed person requires a profile review');
const issues={
  ilya:'博士年份由 2012 改为 2013，采用论文封面与研究生院学位档案；2012 年短期研究经历另列，不倒推为毕业。',
  feifei:'硕士区间采用 2020 年版本人简历的 2001–2003 年，与博士阶段重叠。',
  karpathy:'个人主页 2011–2015 年研究区间与 2016 年 8 月论文提交分别说明。',
  jia:'原 2013 年毕业说法改为 2014 年完成博士论文，以伯克利原始档案为依据。',
  wang:'硕士区间结束年由 2002 改为 2003，补齐学士、硕士与 EMBA 节点。',
  quoc:'移除来源无法支持的 ANU 2007 年区间点，已确认的学历改作无日期档案说明；继续核对学位年份。',
  gomez:'出生年月采用 Cohere UK 董事档案的 1996-07；牛津组内博士阶段结束不写作学位授予。',
  shane:'USI 博士学位与 IDSIA 研究机构分开；硕士论文目录 1997 年与 USI 回顾中 1996 年硕士说法有差异，暂保留「完成论文」语义。',
  mustafa:'出生采用 DeepMind 公司登记的 1984-08，排除同名其他董事；未补造求学日期或学历。',
  jared:'本人简历的本科学位是物理与数学，修正原来仅写物理的区间说明。',
  dsilver:'剑桥 MA 2000 单列为学位，不解释成另外三年的授课型硕士。',
  xiesaining:'区分早期 UCLA 博士入学与最终 UCSD 博士阶段，不把入学学校直接当作授予学校。',
  'yaoshunyu-tencent':'姚顺雨（语言智能体、清华姚班、普林斯顿）与姚顺宇分开记录。',
  'yaoshunyu-deepmind':'姚顺宇（物理、斯坦福、DeepMind）与姚顺雨分开记录。',
  tombrown:'已公开职业资料中未核实带日期的学历，本轮没有添加推断的学校或学位。',
  zhuwenjia:'未获得足够可靠的求学日期证据，不因同名记录或职业年份补造学历。',
  ian:'校方年报写作 2014 届毕业生，部分导师论文目录写作 2015 年；新增节点采用年报完成阶段，保留差异说明。',
  wuyonghui:'2004 年博士阶段起点为「2001 年本科后任职三年」的区间推断，未另外制造精确入学事件。',
  linjunyang:'2018 年论文与 2019 年毕业生名单支持硕士阶段，未从论文署名倒推本科或硕士入学日期。',
  luofuli:'新增四川日报记载的 1995 年出生与 2013 年北师大入学；中小学入学另列为估计。',
};

const birth=record=>record.type==='life'&&record.short==='出生';
const newIds=new Set(completionEvents.map(fields=>fields[0]));
const correctedIds=new Set(Object.keys(completionEventUpdates));
const profiles=people.map(person=>{
  const records=events.filter(record=>record.lane===person.id);
  const education=records.filter(record=>record.type==='education'&&!record.branch?.includes('education')&&record.dateEvidence?.kind!=='estimated');
  const estimatedEducation=records.filter(record=>record.dateEvidence?.kind==='estimated');
  const births=records.filter(birth);
  assert(births.length<=1,'Conflicting birth records: '+person.id);
  const ownedPositions=positions.filter(role=>role.person===person.id);
  const newRecords=records.filter(record=>newIds.has(record.id));
  const refs=[...new Set([...births,...education,...estimatedEducation].flatMap(record=>record.sourceIds).concat((person.educationNotes||[]).flatMap(note=>note.sourceIds)))];
  const pending=[];
  if(!births.length) pending.push('出生日期尚未核实');
  if(!education.length) pending.push(person.educationNotes?.length?'学历可确认，授予年份待核实':'带日期的求学经历尚未核实');
  return {id:person.id,name:person.name,reviewedOn:'2026-11-25',
    reviewScope:'出生与求学覆盖、已有来源对照、日期语义、身份归属；入学估计独立列出；不等于所有职业及研究事实的全文来源审计',
    birth:births[0]?{date:births[0].date,precision:births[0].precision,sourceIds:births[0].sourceIds}:null,
    education:education.map(record=>({id:record.id,date:record.date,title:record.title,sourceIds:record.sourceIds,
      ...(record.dateEvidence?{dateEvidence:record.dateEvidence}:{})})),
    estimatedEducation:estimatedEducation.map(record=>({id:record.id,date:record.date,title:record.title,sourceIds:record.sourceIds,dateEvidence:record.dateEvidence})),
    birthReviewNote:births.length?'':birthReviewNotes[person.id]||'本轮检索尚未取得可靠、可归属的直接出生年份依据。',
    dateRefinements:records.filter(record=>record.dateEvidence&&record.dateEvidence.kind!=='estimated').map(record=>({id:record.id,date:record.date,...record.dateEvidence})),
    undatedEducation:person.educationNotes||[],newEventIds:newRecords.map(record=>record.id),
    correctedEventIds:records.filter(record=>correctedIds.has(record.id)).map(record=>record.id),
    reviewNote:(issues[person.id]|| (newRecords.length?'已补充有来源的阶段节点。':'复查现有节点及关联履历，未为增加数量而重复已有事实。'))+
      (estimatedEducation.length?' 入学估计独立列出，均有假设与范围，不算已确认履历。':''),
    pending,careerIntervalCount:ownedPositions.length,
    sources:refs.map(id=>({id,...sources[id]})),
  };
});

const seen=new Set();
for(const record of events){
  const key=JSON.stringify([record.lane,record.date,record.type,record.title]);
  assert(!seen.has(key),'Duplicate same-person event: '+record.id);seen.add(key);
}
const refinedDates=events.filter(record=>record.dateEvidence&&record.dateEvidence.kind!=='estimated');
const report={reviewedOn:'2026-11-25',biographyReview:{reviewedOn:'2026-11-25',addedBirths:biographyBirths.length,
  estimatedAdmissionEvents:events.filter(record=>record.dateEvidence?.kind==='estimated').length,
  peopleWithEstimatedEducation:profiles.filter(profile=>profile.estimatedEducation.length).length,
  remainingBirthGaps:profiles.filter(profile=>!profile.birth).length,
  method:'实际入学优先；否则按本科学位前四年或出生后常见入学年龄估计。估计节点独立列出，不计入已确认求学覆盖。'},dateReview:{reviewedOn:'2026-11-25',
  refinedEvents:refinedDates.length,verified:refinedDates.filter(record=>record.dateEvidence.kind==='verified').length,
  inferred:refinedDates.filter(record=>record.dateEvidence.kind==='inferred').length,
  remainingYearOnly:events.filter(record=>record.precision==='year'&&record.dateEvidence?.kind!=='estimated').length},summary:{people:people.length,
  newlyAddedEvents:completionEvents.length,peopleWithNewEvents:profiles.filter(profile=>profile.newEventIds.length).length,
  newBirthEvents:completionEvents.filter(fields=>fields[3]==='life').length,
  profilesWithBirth:profiles.filter(profile=>profile.birth).length,
  profilesWithDatedEducation:profiles.filter(profile=>profile.education.length).length,
  profilesWithUndatedEducation:profiles.filter(profile=>profile.undatedEducation.length).length,
  birthDatesPending:profiles.filter(profile=>!profile.birth).length,
  datedEducationPending:profiles.filter(profile=>!profile.education.length).length,
  duplicateSamePersonEvents:0},profiles};

const project=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const jsonPath=resolve(project,'data/profile-review.json');
await writeFile(jsonPath,JSON.stringify(report,null,2)+'\n');
const htmlArgument=process.argv.indexOf('--html');
if(htmlArgument!==-1){
  const path=resolve(process.argv[htmlArgument+1]);
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const educationRow=record=>{const kind=record.dateEvidence?.kind;return `<p>${kind==='inferred'||kind==='estimated'?'约 ':''}${escape(record.date)}${kind==='estimated'?' ＊入学年份估计':kind==='inferred'?' ＊月份推断':''} · ${escape(record.title)}</p>${record.dateEvidence?'<p>'+escape(record.dateEvidence.basis)+'</p>':''}`;};
  const rows=profiles.map(profile=>`<tr><th><a href="./index.html#directory/${profile.id}">${escape(profile.name)}</a></th><td>${profile.birth?.date||'＊ 待核实'}</td><td>${profile.education.length} 条已记录${profile.education.length?'':' ＊'}<br>${profile.estimatedEducation.length} 条估计</td><td>${profile.newEventIds.length}</td><td>${escape(profile.reviewNote)}${profile.pending.length?'<p class="pending">'+profile.pending.map(note=>'＊ '+escape(note)).join('；')+'</p>':''}<details><summary>查看求学节点与来源</summary>${profile.birthReviewNote?'<p>'+escape(profile.birthReviewNote)+'</p>':''}${profile.education.map(educationRow).join('')}${profile.estimatedEducation.map(educationRow).join('')}${profile.sources.map(source=>`<a target="_blank" rel="noopener" href="${escape(source.url)}">${escape(source.publisher)} · ${escape(source.title)}</a>`).join('<br>')}</details></td></tr>`).join('');
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>人物资料复查 · 69 人</title><style>body{margin:0 auto;padding:24px;max-width:1400px;background:#081321;color:#dce6f4;font:14px/1.65 system-ui}h1{font-size:26px}a{color:#8ed9ff}input{padding:10px 12px;width:min(380px,90%);background:#14243a;color:inherit;border:1px solid #536984;border-radius:8px}table{border-collapse:collapse;width:100%;margin-top:18px}th,td{text-align:left;vertical-align:top;padding:12px;border-bottom:1px solid #35485e}th{min-width:120px}td:last-child{min-width:220px}.pending{color:#ffd38d;margin-bottom:0}summary{cursor:pointer}details{margin-top:8px}details a{font-size:12px}@media(max-width:650px){body{padding:14px}.scroll{overflow:auto}table{min-width:720px}}</style><h1>人物资料复查 · ${report.summary.people} 人</h1><p>本轮新增 ${report.summary.newlyAddedEvents} 条事件，涉及 ${report.summary.peopleWithNewEvents} 位人物。${report.summary.profilesWithDatedEducation} 人已有带日期的求学节点。仍有 ${report.summary.birthDatesPending} 人的出生日期、${report.summary.datedEducationPending} 人的求学日期待核实。</p><p>2026-11-25：另补 ${report.biographyReview.addedBirths} 条有出处的出生记录，为 ${report.biographyReview.peopleWithEstimatedEducation} 人添加 ${report.biographyReview.estimatedAdmissionEvents} 条入学估计。估计按出生资料或已知大学节点回推，不计入已确认求学覆盖；具体学校与实际年份尚未核实。</p><p>范围：出生与求学记录、日期语义及人物归属。本表列出已收录出处与尚存空缺，不能视为全部职业与研究事实的来源审计。只确认学校、尚未确认年份的学历保留在人物档案。</p><p class="pending">＊ 表示该项日期待核实；已有资料照常展示。</p><label>筛选人物或待核实项 <input id="filter" placeholder="姓名、待核实、论文……"></label><div class="scroll"><table><thead><tr><th>人物</th><th>出生</th><th>求学节点</th><th>本轮新增</th><th>复查说明</th></tr></thead><tbody>${rows}</tbody></table></div><script>document.querySelector('input').addEventListener('input',event=>{const term=event.target.value.toLowerCase();for(const row of document.querySelectorAll('tbody tr'))row.hidden=!row.textContent.toLowerCase().includes(term);});</script></html>`);
}
console.log(JSON.stringify(report.summary));
