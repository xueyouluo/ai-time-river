const source=(title,url,publisher)=>({title,url,publisher,access:'page'});
export const biographySources={
  birthHaifeng2023:source('2023 年院士增选有效候选人名单：百度王海峰，1971 年 11 月','https://www.cae.cn/cae/html/main/col2260/2023-11/23/20231123090216638300449_1.html','中国工程院'),
  birthJunyang2026:source('林俊旸个人背景：1993 年出生','https://finance.sina.com.cn/tob/2026-06-15/doc-inicnyqp8173486.shtml','新浪科技'),
  birthFuli2025:source('罗福莉成长履历：1995 年出生、2013 年入读北师大','https://cbgc.scol.com.cn/news/6967044','四川日报 / 川观新闻'),
  birthYaoRain2026:source('姚顺雨履历：1998 年出生、清华姚班与普林斯顿','https://static.nfnews.com/content/202601/12/c12071070.html','南方日报 / 南方+'),
  birthYaoPhysics2026:source('姚顺宇本人回应及履历：1997 年出生、清华物理系','https://m.jiemian.com/article/15291162.html','界面新闻'),
  birthYan2026:source('MiniMax 创始人闫俊杰：1989 年出生','https://news.sciencenet.cn/dz/upload/2026/1/202611963358786.pdf','中国科学报'),
  birthXieInterview:source('谢赛宁访谈：出生于 1990 年','https://www.xiaoyuzhoufm.com/episode/69b77577f8b8079bfa8eb837','张小珺商业访谈录 / 谢赛宁'),
  birthNg1976:source('吴恩达背景资料：出生于 1976 年','https://gxkj.resource.edu.cn/news/15875.html','中国教育和科研计算机网 / 高校科技'),
  birthJeffProfile:source('The Friendship That Made Google Huge — Jeff born in July 1968','https://www.newyorker.com/magazine/2018/12/10/the-friendship-that-made-google-huge','The New Yorker / James Somers'),
  birthQuocProfile:source('Lê Viết Quốc 访谈与履历：1982 年出生','https://vnexpress.net/ts-le-viet-quoc-lam-ai-can-sang-tao-dung-voi-va-chay-theo-4862431.html','VnExpress'),
  birthNoamPrize:source('2024 C&C Prize recipient biographies — Noam Shazeer born in 1976','https://www.nec.com/en/press/202410/images/1501-01-02.pdf','NEC / C&C Foundation'),
  birthArthurUK:source('Mistral AI UK director Arthur Hubert Jean Mensch — July 1992','https://find-and-update.company-information.service.gov.uk/officers/vTDLhF6_12U3rQNCqckiNDCmPkw/appointments','UK Companies House'),
  birthMiraProfile:source('Mira Murati: a trailblazer in AI goes it alone — born in 1988','https://moneyweek.com/economy/people/mira-murati-ai-trailblazer-thinking-machines-lab','MoneyWeek'),
  birthZissermanAuthority:source('Andrew Zisserman — author authority record, 1957','https://entities.oclc.org/worldcat/entity/E39PBJxxht8wCQ4BtMMYD3CPcP.html','OCLC WorldCat'),
  birthRadfordProfile:source('The People Are in the Computer, Part I — born in April 1993','https://www.lerandom.art/editorial/the-people-are-in-the-computer--part-i','Le Random / editorial research'),
};

// Record only the precision supported by the source; no school-age arithmetic creates a birth date.
export const biographyBirths=[
  ['wanghaifeng','1971-11','birthHaifeng2023'],['linjunyang','1993','birthJunyang2026'],
  ['luofuli','1995','birthFuli2025'],['yaoshunyu-tencent','1998','birthYaoRain2026'],
  ['yaoshunyu-deepmind','1997','birthYaoPhysics2026'],['yanjunjie','1989','birthYan2026'],
  ['xiesaining','1990','birthXieInterview'],['andrew','1976','birthNg1976'],
  ['jeff','1968-07','birthJeffProfile'],['quoc','1982','birthQuocProfile'],
  ['noam','1976','birthNoamPrize'],['arthur','1992-07','birthArthurUK'],
  ['mira','1988','birthMiraProfile'],['zisserman','1957','birthZissermanAuthority'],
  ['radford','1993-04','birthRadfordProfile'],
];

export const birthReviewNotes={
  ian:'公开资料出现 1985、1986、1987 等不同年份，未据此确定单一出生年。',
  schulman:'公开资料常写 1987 或 1988 年，仅凭报道年龄不足以确定出生年。',
  ashish:'NEC 资料写 1986 年，但与已有 1998—2002 年本科记录不一致，需继续复核两端来源。',
  jakob:'NEC 名单中的 1981 年属于 Lukasz Kaiser，未移用到 Jakob Uszkoreit。',
  karen:'搜索结果混有同名政治人物、运动员；未把他们的生日归给 AI 研究者。',
  devlin:'同名作家和 BERT 作者需区分，尚无足够直接的出生年份依据。',
  jiadeng:'检索到同名化学、机械工程研究者的出生信息，未移用于普林斯顿视觉研究者。',
  tombrown:'公开资料存在 1986 或 1987 年的说法，尚不能确定单一年份。',
  jared:'已有报道给出年龄，但不足以唯一确定出生年。',
  greg:'次级人物站常写 1987 年，本轮尚未取得足够直接的出生记录。',
  daniela:'检索到次级人物站的 1987 年说法，尚未取得足够直接的出生记录。',
  zhuwenjia:'未找到字节跳动高管的可靠出生记录；同名羽毛球运动员的生日不可移用。',
};

// Domestic childhood only: emigrated/overseas-raised people do not receive a made-up Chinese school path.
// An explicitly dated undergraduate admission wins over a graduation-length estimate or age model.
export const domesticEducationPlan=[
  {person:'feifei',stages:['primary','middle']},
  {person:'tangxiaoou',entry:'tang-ustc-entry'}, {person:'jia',entry:'jia-tsinghua-entry'},
  {person:'tangjie'}, {person:'wang',entry:'wang-tsinghua'}, {person:'liang',entry:'liang-zju'},
  {person:'yang',entry:'yang-tsinghua'}, {person:'jiadeng',degree:'jiadeng-tsinghua-degree'},
  {person:'kaiming',entry:'kaiming-tsinghua'}, {person:'xiangyu',degree:'xiangyu-xjtu-bachelor'},
  {person:'shaoqing',entry:'shaoqing-ustc-entry'}, {person:'jiansun',entry:'jiansun-xjtu-entry'},
  {person:'linjunyang'}, {person:'zhoujingren'}, {person:'zhangpeng',degree:'zhangpeng-tsinghua-bachelor'},
  {person:'leijun',entry:'lei-whu-entry'}, {person:'luofuli',entry:'fuli-bnu-entry'},
  {person:'yaoshunyu-tencent',entry:'yao-rain-tsinghua'},
  {person:'yaoshunyu-deepmind',entry:'yao-physics-tsinghua'},
  {person:'yanjunjie',degree:'yan-seu'}, {person:'xiesaining',entry:'xie-sjtu'},
  {person:'zhaoshengjia',degree:'zhao-tsinghua'}, {person:'limu',entry:'limu-sjtu'},
  {person:'robinli',entry:'robin-pku-entry'}, {person:'wanghaifeng',entry:'haifeng-hit-entrance'},
  {person:'huawu'}, {person:'zhangyiming',entry:'zhang-nankai'},
  {person:'wuyonghui',degree:'wu-nju'}, {person:'zhuwenjia'},
  {person:'yangzhenyuan',degree:'yang-beihang'}, {person:'leili',entry:'leili-sjtu'},
];
const stages={primary:['小学',6,12],middle:['初中',12,6],high:['高中',15,3],university:['大学',18,0]};

export function addEstimatedEducation(records,people,plan=domesticEducationPlan){
  const byId=new Map(records.map(record=>[record.id,record]));
  const persons=new Map(people.map(person=>[person.id,person]));
  const estimated=[];
  for(const config of plan){
    const person=persons.get(config.person);
    if(!person) throw new Error('Unknown domestic education person: '+config.person);
    const owned=records.filter(record=>record.lane===person.id);
    const birth=owned.find(record=>record.type==='life'&&record.short==='出生');
    const entry=byId.get(config.entry),degree=byId.get(config.degree);
    if(config.entry&&!entry||config.degree&&!degree) throw new Error('Missing education anchor: '+person.id);
    const anchor=entry||degree||birth;
    if(!anchor) continue;
    if(anchor.dateEvidence?.kind==='estimated') throw new Error('Cannot estimate from another estimate');
    const year=Number(anchor.date.slice(0,4)),birthYear=birth?Number(birth.date.slice(0,4)):null;
    const universityYear=entry?year:degree?year-4:birthYear+18;
    const isBirthAnchor=!entry&&!degree;
    for(const stage of config.stages||Object.keys(stages)){
      if(stage==='university'&&entry) continue;
      if(stage==='university'&&!owned.some(record=>record.type==='education'||record.branch?.includes('education'))) continue;
      const [label,age,lead]=stages[stage];
      if(owned.some(record=>record.educationStage===stage&&record.dateEvidence?.kind!=='estimated')) continue;
      const value=isBirthAnchor?birthYear+age:universityYear-lead;
      if(birthYear!==null&&value<=birthYear) continue;
      const tolerance=stage==='primary'||!entry?2:1;
      const rangeStart=String(value-tolerance),rangeEnd=String(value+tolerance);
      const method=entry?`已知 ${year} 年大学入学，以小学六年、初中三年、高中三年的常见路径回推`:
        degree?`已知 ${year} 年本科学位，先按四年本科估计入学年份，再按常见六三三学制回推`:
        `已知 ${birthYear} 年出生，按约 ${age} 岁${label}入学的常见年龄估计`;
      const basis=`${method}，大致范围为 ${rangeStart}—${rangeEnd} 年。未核实实际入学年份或具体学校；早入学、晚入学、跳级、留级及历史学制差异均可能改变结果。`;
      const sourceIds=[...new Set([...(birth?.sourceIds||[]),...anchor.sourceIds])];
      estimated.push({id:person.id+'-estimated-'+stage,date:String(value),precision:'year',lane:person.id,
        type:'education',short:label+'入学（估计）',title:person.name.split(' · ')[0]+' · '+label+'入学（估计）',
        summary:'按已知资料推算的成长阶段；具体入学年份与学校尚未核实。',
        educationStage:stage,people:[person.id],relatedOrganizations:[],sourceIds,
        dateEvidence:{kind:'estimated',basis,rangeStart,rangeEnd,anchorIds:[anchor.id],
          ...(!birth&&(entry||degree)?{ageAnchor:{eventId:anchor.id,typicalAge:entry?18:22}}:{}),
          sourceIds,reviewedOn:'2026-11-25'}});
    }
  }
  return [...records,...estimated];
}
