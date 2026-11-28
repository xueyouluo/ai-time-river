import assert from 'node:assert/strict';

// These are display assumptions attached to reviewed education evidence, never birth records.
// An evidence snapshot avoids adding fabricated milestones to the historical event catalog.
export const ageEstimateSources={
  ageGregHarvard: {title:'Greg Brockman 本人访谈：2008 年在哈佛读本科（Part 2，约 05:06）',
    url:'https://podscripts.co/podcasts/tetragrammaton-with-rick-rubin/greg-brockman-part-2',
    publisher:'Greg Brockman / Tetragrammaton 访谈转写',access:'index'},
  ageBrownMIT: {title:'Tom Brown 本人履历：MIT，2005–2010',
    url:'https://www.linkedin.com/in/nottombrown',publisher:'Tom Brown / LinkedIn 本人履历',access:'index'},
};
const reviewedOn='2026-11-28';
const event=(eventId,typicalAge,stage,basis)=>({eventId,typicalAge,stage,basis,reviewedOn});
const evidence=(date,title,sourceIds)=>({date,title,sourceIds});
export const educationAgeEstimates={
  alex:event('alex-toronto-bachelor',22,'bachelor','多伦多大学校友资料确认 2007 年获学士学位；按本科毕业时约 22 岁估算'),
  ashish:event('ashish-bit-degree',22,'bachelor','BIT Mesra 校友名录列其为 2002 届计算机工程学士；按本科毕业时约 22 岁估算'),
  schulman:event('schulman-caltech-degree',22,'bachelor','伯克利机器人学习实验室本人简介记载 2010 年获 Caltech 物理学位；按本科毕业时约 22 岁估算'),
  jasonwei:event('wei-dartmouth-grad',22,'bachelor','达特茅斯学院校方报道确认其为 2020 届本科校友；按本科毕业时约 22 岁估算'),
  dsilver:event('silver-cambridge',21,'bachelor','UCL 学位列表记载 1997 年获剑桥 BA；按约 18 岁入学、三年本科、毕业时约 21 岁估算，不使用 2000 年剑桥 MA 倒推年龄'),
  ian:{typicalAge:22,stage:'bachelor',reviewedOn,
    evidence:evidence('2009-12','Ian Goodfellow 早期本人简历：Stanford B.Sc.，2009 年 12 月毕业',['ianEducation','ianMila']),
    basis:'本人早期简历镜像明确列出 2009 年 12 月 Stanford B.Sc.；Mila 本人访谈确认在斯坦福读本科；按本科毕业时约 22 岁估算'},
  greg:{typicalAge:18,stage:'admission',reviewedOn,
    evidence:evidence('2008','Greg Brockman 本人回忆 2008 年进入哈佛本科阶段',['ageGregHarvard','gregPath']),
    basis:'本人访谈转写的索引摘要提到 2008 年来到哈佛；本人博客确认先在哈佛读书后转入 MIT；按大学入学时约 18 岁估算',
    caveat:'本人另记载高中毕业后有间隔年，实际入学年龄可能更大；这里只作常见入学年龄模型，不认定已获得学位'},
  tombrown:{typicalAge:18,stage:'admission',reviewedOn,
    evidence:evidence('2005','Tom Brown 本人 LinkedIn 履历：MIT 学习阶段始于 2005 年',['ageBrownMIT','brownTeam']),
    basis:'本人 LinkedIn 履历索引摘要列出 MIT 2005–2010，OpenAI 团队介绍确认在 MIT 学习计算认知科学；以该阶段起年、大学入学时约 18 岁估算',
    caveat:'2005 年来自本人履历索引摘要，未将 2010 年阶段结束等同于本科授予日期'},
  // Archived profiles remain excluded from the product's reviewed person selection.
  daniela:event('daniela-degree',22,'bachelor','加州大学圣克鲁兹分校校友报道确认 2009 年本科毕业；按本科毕业时约 22 岁估算'),
  jared:event('jared-stanford-entry',18,'admission','本人学术简历列出 2001–2005 年在斯坦福学习本科；按 2001 年入学时约 18 岁估算'),
};

// A missing undergraduate date is not replaced by a generic master's or PhD age.
export const unresolvedEducationAges={
  devlin:'已确认 2009 年硕士毕业，尚未取得可归属的本科入学或毕业年份；搜索中的同名金融从业者与作家不予移用。',
  karen:'已确认牛津博士论文年份；缺少本科入学或毕业年份。',
  jakob:'已确认 2007 年柏林工大硕士学位；缺少本科或首次大学入学年份，不能将德国旧学位直接套用本科毕业年龄。',
  zhoujingren:'已确认哥伦比亚硕博年份，科大本科年份未核实。',
  pachocki:'已有 2011 年在华沙大学学习的记录，但未明确该年是入学还是毕业；不将就读年份直接当入学年。',
  huawu:'已确认中科院博士年份，缺少本科入学或毕业年份。',
  zhuwenjia:'尚未取得可归属、带年份的本科记录；排除同名运动员资料。',
};

export function validateEducationAgeEstimates({people,events,sources}){
  const records=new Map(events.map(record=>[record.id,record]));
  for(const person of people){
    const ref=person.ageEstimateAnchor;
    if(!ref)continue;
    assert(/^\d{4}-\d{2}-\d{2}$/.test(ref.reviewedOn),`Missing age evidence review: ${person.id}`);
    assert(ref.basis?.trim(),`Missing age estimate basis: ${person.id}`);
    assert(ref.stage==='admission'?ref.typicalAge===18:ref.stage==='bachelor'&&[21,22].includes(ref.typicalAge),`Invalid age assumption: ${person.id}`);
    assert(Boolean(ref.eventId)!==Boolean(ref.evidence),`Ambiguous age evidence: ${person.id}`);
    const anchor=ref.eventId?records.get(ref.eventId):ref.evidence;
    assert(anchor,`Missing age evidence: ${person.id}`);
    if(ref.eventId)assert(anchor.lane===person.id&&anchor.type==='education'&&anchor.dateEvidence?.kind!=='estimated',`Invalid education age anchor: ${person.id}`);
    assert(/^\d{4}(-\d{2}(-\d{2})?)?$/.test(anchor.date)&&!Number.isNaN(Date.parse(anchor.date)),`Invalid age anchor date: ${person.id}`);
    assert(anchor.title?.trim()&&anchor.sourceIds?.length,`Missing age evidence source: ${person.id}`);
    for(const id of anchor.sourceIds)assert(sources[id],`Unknown age evidence source: ${person.id}/${id}`);
  }
}
