// Reviewed 2026-11-24. These are explicit corrections, never a blanket calendar fill.
// `originalDate` is captured when a patch is applied. Inferred months stay approximate
// everywhere they are displayed, including profiles and the annual detail panel.
export const dateSources = {
  dateDengThesis:{title:'Large Scale Visual Recognition — Jia Deng, thesis cover: June 2012',url:'https://www.cs.princeton.edu/techreports/2012/923.pdf',publisher:'Princeton University',access:'paper'},
  dateSuThesis:{title:'Lisa T. Su doctoral thesis — cover: September 1994; submitted August 19',url:'https://dspace.mit.edu/entities/publication/a10e4339-0304-4e18-8183-c14b5ba8c424',publisher:'MIT Libraries',access:'paper'},
  dateNgThesis:{title:'Andrew Y. Ng master thesis — cover: September 1998; submitted August 20',url:'https://dspace.mit.edu/entities/publication/c0000aeb-afa5-4193-90e4-6e9b02edf4a9',publisher:'MIT Libraries',access:'paper'},
  dateTangThesis:{title:'Transform Texture Classification — thesis submitted May 28, 1996',url:'https://dspace.mit.edu/entities/publication/780a4dbd-6227-429d-b457-861f9ea306c5',publisher:'MIT Libraries / WHOI',access:'paper'},
  dateLeNet:{title:'Gradient-based Learning Applied to Document Recognition — November 1998',url:'https://proceedingsoftheieee.ieee.org/gradient-based-learning-applied-to-document-recognition/',publisher:'IEEE',access:'page'},
  dateMoE:{title:'Adaptive Mixtures of Local Experts — Neural Computation 3(1), March 1991',url:'https://ieeexplore.ieee.org/document/6797059',publisher:'MIT Press / IEEE Xplore',access:'index'},
  dateKaimingMIT:{title:'School of Engineering welcomes new faculty — Kaiming He joined in February 2024',url:'https://news.mit.edu/2024/school-engineering-welcomes-new-faculty-0523',publisher:'MIT News',access:'page'},
  dateXiaomi:{title:'About Xiaomi — founded April 6, 2010',url:'https://www.mi.com/global/about/',publisher:'Xiaomi',access:'page'},
};

const verified=(date,basis,sourceIds,fields={})=>({date,kind:'verified',basis,sourceIds,...fields});
const estimated=(date,basis,sourceIds=[])=>({date,kind:'inferred',basis,sourceIds});
const autumn=year=>estimated(`${year}-09`,
  `原始履历确认 ${year} 年入学；按国内高校常见秋季入学季约定位到 9 月，实际报到月份未公开，可能为 8 月或 9 月。`);

export const dateEventUpdates = {
  'jia-deng-phd':verified('2012-06','普林斯顿博士论文封面明确标注 June 2012；按论文完成阶段记录，不补造学位授予日。',['dateDengThesis']),
  'jia-phd':verified('2014-05','伯克利博士论文档案及 BibTeX 标注 May 2014；日期指论文归档月份。',['reviewJiaThesis']),
  'lisa-mit-phd':verified('1994-09','MIT 博士学位论文封面标注 September 1994；8 月 19 日是论文提交日，不作为学位授予日。',['dateSuThesis']),
  'andrew-mit-master':verified('1998-09','MIT 硕士学位论文封面标注 September 1998；8 月 20 日是论文提交日，不作为学位授予日。',['dateNgThesis']),
  'shane-usi-phd':verified('2008-06','博士论文封面为 June 2008，签署页载论文于 2008 年 6 月 17 日获接受；保留到月，不将接受日等同于授予日。',['reviewShaneThesis']),
  'tang-mit-phd':estimated('1996-05','MIT / WHOI 博士论文封面标注 May 1996、提交日为 5 月 28 日；用论文完成月份约定位博士毕业阶段，学位实际授予月份未确认。',['dateTangThesis']),
  'lenet':verified('1998-11','IEEE 期刊官网明确列出论文发表于 November 1998。',['dateLeNet']),
  'lecun-lenet':verified('1998-11','与机构节点相同的 LeNet 论文，采用 IEEE 所列 November 1998 发表月份。',['dateLeNet']),
  'bengio-lenet':verified('1998-11','与机构节点相同的 LeNet 论文，采用 IEEE 所列 November 1998 发表月份。',['dateLeNet']),
  'nlm':verified('2003-02','JMLR 原始论文目录标注 3(Feb):1137–1155, 2003。',['nlm']),
  'bengio-nlm':verified('2003-02','与机构节点相同的论文，JMLR 原始目录标注 2003 年 2 月。',['nlm']),
  'adaptive-moe':verified('1991-03','出版方期刊记录为 Neural Computation 3(1), March 1991。',['dateMoE']),
  'jia-caffe':verified('2014-06-20','arXiv 原始记录的 v1 提交日期为 20 Jun 2014；此处是论文公开日期，不是框架首次开源日期。',['caffe'],{summary:'Caffe 论文于 2014 年 6 月 20 日提交 arXiv；本节点记录论文公开，不是框架最早开源日期。'}),
  'zhou-apollo':verified('2014-10','USENIX 出版引文明确为 October 2014，页面另载论文 10 月 6 日开放；不用页面上与会期冲突的 8 月录入时间。',['zhouOSDI']),
  'limu-parameter-server':verified('2014-10','USENIX 正式论文 BibTeX 的 month = oct；采用论文出版月份，不使用页面的 8 月录入时间。',['liBaidu']),
  'kaiming-mit':verified('2024-02','MIT 2024 年新教师公告明确写明 Kaiming He 于 February 加入 EECS。',['dateKaimingMIT']),
  'xiaomi-founding':verified('2010-04-06','小米官网明确写明公司创办于 April 6, 2010。',['dateXiaomi']),

  // Only admissions with a known year are estimated. Births, graduation months,
  // unsourced job changes and missing academic years are not filled by this rule.
  'wang-tsinghua':autumn(1996),
  'wang-master':autumn(2000),
  'jia-tsinghua':autumn(2002),
  'jia-tsinghua-entry':autumn(2002),
  'liang-zju':autumn(2002),
  'yang-tsinghua':autumn(2011),
  'tangjie-tsinghua':autumn(2002),
  'kaiming-tsinghua':autumn(2003),
  'yao-rain-tsinghua':autumn(2015),
  'yao-physics-tsinghua':autumn(2015),
  'haifeng-hit-entrance':autumn(1989),
  'zhang-nankai':autumn(2001),
  'lei-whu-entry':autumn(1987),
  'robin-pku-entry':autumn(1987),
  'tang-ustc-entry':autumn(1985),
  'jiansun-xjtu-entry':autumn(1993),
  'lisa-mit-entry':estimated('1986-09','本人 MIT 毕业演讲明确为 1986 年秋入学；按秋季学期约定位到 9 月，个人报到月份未明确公布。',['earlySuMIT']),
};

export function refineEventDate(record) {
  const patch=dateEventUpdates[record.id];
  if(!patch) return record;
  const {date,kind,basis,sourceIds,...fields}=patch;
  const refs=[...new Set([...record.sourceIds,...sourceIds])];
  return {...record,...fields,date,precision:date.length===7?'month':'day',sourceIds:refs,
    dateEvidence:{kind,originalDate:record.dateEvidence?.originalDate||record.date,basis,
      sourceIds:sourceIds.length?sourceIds:record.sourceIds,reviewedOn:'2026-11-24'}};
}

// Only source-confirmed interval boundaries are refined. Approximate admission
// events retain the original year-wide career interval, so no exact date is implied.
export const datePositionUpdates = [
  {person:'jiadeng',org:'princeton',edge:'end',was:'2012',event:'jia-deng-phd'},
  {person:'jia',org:'berkeley',edge:'end',was:'2014',event:'jia-phd'},
  {person:'lisa',org:'mit',edge:'end',was:'1994',event:'lisa-mit-phd'},
  {person:'andrew',org:'mit',edge:'end',was:'1998',event:'andrew-mit-master'},
  {person:'shane',org:'idsia',edge:'end',was:'2008',event:'shane-usi-phd'},
  {person:'shane',org:'usi',edge:'end',was:'2008',event:'shane-usi-phd'},
  {person:'kaiming',org:'mit',edge:'start',was:'2024',event:'kaiming-mit'},
];

export function refinePositionDates(original) {
  let role=original;
  for(const patch of datePositionUpdates){
    if(role.person===patch.person&&role.org===patch.org&&role[patch.edge]===patch.was){
      const evidence=dateEventUpdates[patch.event];
      role={...role,[patch.edge]:evidence.date,sourceIds:[...new Set([...role.sourceIds,...evidence.sourceIds])]};
    }
  }
  return role;
}
