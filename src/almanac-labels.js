// A few records need wording that cannot be inferred from the record type.
const almanacLabels = {
  'andrew-mooc':['开设','在线课程'],
  'alex-msc':['完成','硕士论文'],
  'lecun-esiee-degree':['获','工程师文凭'],
  'silver-cambridge-ma':['获','剑桥 MA'],
  'jumper-cambridge-mphil':['获','MPhil 学位'],
  'noam-duke-prize':['获','本科数学奖'],
  'greg-mit-project':['参与','校园软件项目'],
  'dario-hertz-fellow':['获','Hertz 奖学金'],
  'zisserman-early-research':['转向','计算机视觉'],
  'alphago':['战胜','李世石'],
  'alphafold':['突破','蛋白质结构预测'],
  'dario-stanford-study':['参与','单细胞研究'],
  'jia-caffe2':['参与','Caffe2'],
  'altman-yc':['接任','YC 总裁'],
  'altman-ceo':['出任','OpenAI CEO'],
  'altman-return':['回任','OpenAI CEO'],
  'altman-leave-2023':['离任','OpenAI'],
  'jia-alibaba':['出任','阿里副总裁'],
  'demis-gdm':['领导','DeepMind'],
  'google-deepmind':['合并','两支团队'],
  'hinton-coursera':['开设','神经网络课'],
  'hinton-lectures-2026':['主持','AI 安全讲座'],
  'hinton-dublin-2026':['讨论','AI 风险'],
  'hinton-google-end':['离开','Google'],
  'hinton-ucsd-visit':['访问','UC San Diego'],
  'demis-theme-park':['参与开发','Theme Park'],
  'ssi-ceo':['出任','SSI CEO'],
  'ssi-nvidia':['合作','NVIDIA'],
  'world-amd':['拟加入','AMD'],
  'feifei-amd':['拟加入','AMD'],
  'anthropic-filing':['提交','招股文件'],
  'anthropic-ipo-pricing':['公布','IPO 定价'],
  'amd-announcement':['完成收购','World Labs'],
  'iso-series-c':['公布','C 轮融资'],
  'karen-oxford':['宣布合作','DeepMind'],
  'gpt55-june':['扩展','个性化功能'],
  'turing':['公布','图灵奖'],
  'aminer':['上线','AMiner'],
};

function almanacRecordLabel(record,change,owner,orgs,destinationRole) {
  if(Object.hasOwn(almanacLabels,record.id)) return almanacLabels[record.id];
  if(change) {
    const subject=orgs.get(change.to).label;
    const {title}=change;
    const role=destinationRole?.role||'';
    if(/创办|创立|孵化/.test(title)) return ['创办',subject];
    if(/回到|回归|返回/.test(title)) return ['回到',subject];
    if(/考入|攻读|读博|就读/.test(title) || /攻读|就读/.test(role) && !/博士后|任教/.test(role)) return ['入读',subject];
    if(/任教/.test(title)) return ['任教于',subject];
    if(/^任|担任|转任|兼任/.test(title)) return [change.kind==='parallel'?'兼任':'就任',subject];
    if(/推出/.test(title)) return ['推出',subject];
    if(/宣布加入/.test(title)) return ['宣布加入',subject];
    return [change.kind==='parallel' && !/加入/.test(title)?'参与':'加入',subject];
  }
  if(record.model) {
    const {stage,name}=record.model;
    if(/论文|报告/.test(stage)) return ['公开',name+' 论文'];
    if(/首次公告|正式公告|目录日期|家族公告/.test(stage)) return ['公布',name];
    if(/预览|访问|私测/.test(stage)) return ['开放预览',name];
    return ['发布',name];
  }
  if(/^(离开|离任|逝世|出生)/.test(record.short)) {
    const verb=record.short.slice(0,2);
    return [verb,record.short.slice(2).trim()];
  }
  const short=record.short;
  switch(record.type) {
    case 'research': return ['发表',short];
    case 'award': return ['获',short];
    case 'founding': return ['创办',short==='创办'?owner.label:short];
    case 'product': return ['发布',short];
    case 'education': {
      if(record.dateEvidence?.kind==='estimated'&&record.educationStage){
        return ['入学（估计）',{primary:'小学',middle:'初中',high:'高中',university:'大学'}[record.educationStage]];
      }
      const school=record.relatedOrganizations?.map(id=>orgs.get(id)?.label).find(Boolean);
      if(/博士论文/.test(record.title)) return [/提交/.test(record.title)?'提交':'完成','博士论文'];
      if(/毕业论文/.test(record.title)) return ['完成','毕业论文'];
      if(/博士学位|获.*博士|博士毕业|完成.*博士阶段/.test(record.title)) return ['获','博士学位'];
      if(/硕士学位/.test(record.title)) return ['获','硕士学位'];
      if(/学士学位|本科毕业/.test(record.title)) return ['获','学士学位'];
      if(/入读|考入|开始|进入|攻读/.test(record.title)) return ['入读',school||short.replace(/^(入读|考入|进入)/,'')];
      return ['毕业于',school||short.replace(/毕业$/,'')];
    }
    case 'work':
      if(/加入|创始成员/.test(record.title)) return ['加入',short];
      return ['公布',short];
    default: return [short,''];
  }
}

function almanacRoleLabel(span,year,org) {
  const starts=span.start.startsWith(String(year)) && !span.continuesAtStart;
  const single=span.start===span.end;
  const role=(starts?span.roles[0]:span.roles.at(-1)).role;
  const student=/攻读|就读|修读|读书|读初中|读高中|读本科|入读|本科期间|完成.*学业|博士阶段|学士学位/.test(role) && !/博士后|任教|兼任|研究团队/.test(role);
  const subject=org.label;
  if(single && /毕业(?!后)|(获[得]?|取得).*(学位|文凭)/.test(role)) return ['毕业于',subject];
  if(single && /\d{4} 届校友/.test(role)) return ['就读于',subject];
  if(single && /赴|到/.test(role) && /完成论文/.test(role)) return ['赴',subject];
  if(!starts) return [student?'就读于':/任教|教授/.test(role)?'任教于':'任职于',subject];
  if(/创办|创立/.test(role) && !/任教并创立/.test(role)) return [/参与创办/.test(role)?'参与创办':'创办',subject];
  if(student) return [/已有|至少|已在|已参加|列出|期间在/.test(role)?'就读于':'入读',subject];
  if(/任教|任.*教授/.test(role)) return ['任教于',subject];
  if(/博士后/.test(role)) return ['做博士后于',subject];
  if(/访问/.test(role)) return ['访问',subject];
  return [/已在|列其|资料确认|确认在|可核对/.test(role)?'任职于':'加入',subject];
}
