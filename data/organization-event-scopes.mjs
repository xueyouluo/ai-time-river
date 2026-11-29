import assert from 'node:assert/strict';

// Display attribution is separate from factual links. A former employer, a
// technology mentioned in an announcement, or an author's school is not an
// event owner. Keep those links on the original fact for relationship browsing.
const row=(subjects,reason)=>({subjects,reason});
export const organizationEventScopes={
  'nvidia-dgx-openai':row(['nvidia','openai'],'交付方与接收方共同参与 DGX-1 交付。'),
  'dgx-spark-spacex':row(['nvidia','spacex'],'在 SpaceX Starbase 进行设备交付，保留交付方与接收方。'),
  'alibaba-m6-paper':row(['alibaba','tsinghua'],'资料明确记载阿里巴巴与清华合作研究。'),
  'zhou-qwen-columbia':row(['alibaba','columbia'],'阿里云 CTO 在哥伦比亚大学讲座中介绍研发实践。'),
  'glm130-paper':row(['zhipu','tsinghua'],'智谱与清华共同研究的双语模型论文。'),
  'deep-rlhf-paper':row(['openai','deepmind'],'保留论文中 OpenAI 与 DeepMind 的合作研究归属。'),
  'ineffable-nvidia':row(['ineffable','nvidia'],'双方共同宣布基础设施合作。'),
  'deepmind-start':row(['deepmind'],'新机构成立；创办者的旧单位及求学单位保留为背景。'),
  'hinton-google':row(['dnnresearch','google'],'收购同时涉及被收购机构与收购方。'),
  'openai-start':row(['openai'],'成立的是 OpenAI，不是创办者、出资者或初始团队所在的其他机构。'),
  'zhipu-start':row(['zhipu'],'清华研究成果转化背景保留，成立事件归智谱。'),
  'anthropic-start':row(['anthropic'],'OpenAI 是创办者的旧单位，不是 Anthropic 成立事件的主体。'),
  'glm':row(['tsinghua','zhipu'],'保留 GLM 合作研究机构。'),
  'baichuan':row(['baichuan'],'创办者此前任职搜狗，不将百川成立计入搜狗。'),
  'deepseek-start':row(['deepseek'],'幻方背景保留在关联资料；成立主体为 DeepSeek。'),
  'ssi':row(['ssi'],'OpenAI 人才背景不构成 SSI 的机构归属。'),
  'lawzero':row(['lawzero'],'大学任职背景不构成独立机构成立的归属。'),
  'thinking-machines-launch':row(['thinkingmachines'],'联合创办者此前在 Anthropic 任职，不把新团队亮相计入旧单位。'),
  'mistral-start':row(['mistral'],'创办者的 DeepMind 任职背景不构成 Mistral 的机构归属。'),
  'xiaomi-mimo-v2-flash-report':row(['xiaomi'],'报告属于小米 MiMo；贡献者此前在 DeepSeek 任职仅为履历背景。'),
  'deepseek2':row(['deepseek'],'报告由 DeepSeek 发布，幻方背景不是该模型的发布主体。'),
  'baidu-founded':row(['baidu'],'创办者此前任职 Infoseek，不把百度成立计入旧单位。'),
  'bytedance-founded':row(['bytedance'],'创办者此前的九九房经历保留，字节跳动成立归新机构。'),
  'hinton-dnnresearch':row(['dnnresearch'],'创办者所在大学保留为背景，公司成立归 DNNresearch。'),
  'enr-supplement-cambridge-2026-06-10-8':row(['cambridge','amd'],'剑桥启动活动与 AMD 共同参与的计算基础设施部署。'),
  'enr-supplement-cambridge-2023-10-17-29':row(['cambridge','google'],'双方共同宣布多年研究协议。'),
  'enr-research-news-22':row(['ustc','msra'],'双方合作论文的十年影响力荣誉。'),
  'enr-research-news-32':row(['ustc','msra'],'双方合作研究项目获奖。'),
  'enr-western-anthropic-google-cloud':row(['anthropic','google'],'双方公告明确的计算基础设施合作。'),
  'enr-western-att-ask-launch':row(['att','microsoft'],'AT&T 原公告明确与微软合作及使用 ChatGPT；没有宣布 OpenAI 共同推出该工具。'),
  'enr-turning-discovery-loop':row(['discoveryloop','google'],'Google 同日明确为早期投资方与云合作伙伴，保留实际机构参与。'),
  'limu-aws':row(['amazon'],'Marianas Labs 是介绍中的先前职位，不是本次 AWS 工作的归属。'),
  'radford-indico':row(['indico'],'在 Olin 求学是时间背景，创办的是 Indico。'),
  'enr-llmchina-jia-facebook-entry':row(['meta'],'事件记录加入 Facebook，Google 为此前任职背景。'),
  'enr-turning-luo-pku-entry':row(['pku'],'事件记录进入北大研究生阶段，北师大为本科背景。'),
  'hinton-google-end':row(['google'],'直接确认离开 Google 的事件归 Google；保留多伦多大学荣休身份不等于当天重新入职。'),
  // Same-period transitions with an explicit matching employment boundary.
  "lecun-nyu":row(["nec","nyu"],"已核对 2003 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "bengio-udem":row(["att","udem"],"已核对 1993 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "karpathy-tesla":row(["openai","tesla"],"已核对 2017 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "feifei-return":row(["google","stanford"],"已核对 2018-09 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "feifei-amd-close":row(["worldlabs","amd"],"已核对 2026-11-13 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "jia-lepton":row(["alibaba","lepton"],"已核对 2023 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "jia-nvidia":row(["lepton","nvidia"],"已核对 2025 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "jia-intent":row(["nvidia","intent"],"已核对 2026 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "jeff-google":row(["dec","google"],"已核对 1999 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "ian-google-return":row(["openai","google"],"已核对 2017 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "ian-apple":row(["google","apple"],"已核对 2019 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "kaiming-fair":row(["msra","meta"],"已核对 2016 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "jiansun-megvii":row(["msra","megvii"],"已核对 2016-07 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "ashish-nvidia":row(["essential","nvidia"],"已核对 2026-06 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "noam-returns-google":row(["characterai","deepmind"],"已核对 2024-08-02 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "devlin-microsoft":row(["bbn","microsoft"],"已核对 2014 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "devlin-google":row(["microsoft","google"],"已核对 2017 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "schulman-anthropic":row(["openai","anthropic"],"已核对 2024-08 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "jensen-lsi":row(["amd","lsi"],"已核对 1985 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "mira-leap":row(["tesla","leapmotion"],"已核对 2016 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "mira-openai":row(["leapmotion","openai"],"已核对 2018 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "lisa-ibm":row(["ti","ibm"],"已核对 1995 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "lisa-freescale":row(["ibm","freescale"],"已核对 2007 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "lisa-amd":row(["freescale","amd"],"已核对 2012-01 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "xie-nyu":row(["meta","nyu"],"已核对 2022 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "zhao-meta":row(["openai","meta"],"已核对 2025-07 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "wei-openai":row(["google","openai"],"已核对 2023-02 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "wei-meta":row(["openai","meta"],"已核对 2025-07 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "li-boson":row(["amazon","boson"],"已核对 2023 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "radford-openai":row(["indico","openai"],"同年转任 OpenAI 并继续担任 Indico 顾问；两个机构视角须区别全职转换与顾问留任。"),
  "brown-openai-return":row(["google","openai"],"已核对 2018 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "jumper-chicago":row(["deshawresearch","uchicago"],"已核对 2011 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "luo-highflyer":row(["alibaba","highflyer"],"已核对 2022 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "robin-infoseek":row(["idd","infoseek"],"已核对 1997 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "zhang-microsoft":row(["kuxun","microsoft"],"已核对 2008 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "wu-ucr":row(["microsoft","ucriverside"],"已核对 2004 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "wu-deepmind":row(["google","deepmind"],"已核对 2023 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
  "wu-bytedance":row(["deepmind","bytedance"],"已核对 2025-02 的任职区间结束及转职事实；机构标题与涨跌必须分别按原单位、到达单位解释。"),
};

export function validateOrganizationEventScopes(data){
  const institutions=new Set(data.groups.filter(org=>org.kind!=='publication').map(org=>org.id));
  const events=new Map(data.events.map(event=>[event.id,event]));
  for(const [id,scope] of Object.entries(organizationEventScopes)){
    const event=events.get(id);assert(event,'Unknown institution attribution event: '+id);
    assert(Array.isArray(scope.subjects)&&scope.subjects.length&&new Set(scope.subjects).size===scope.subjects.length,'Invalid institution subjects: '+id);
    assert(scope.reason?.trim(),'Missing institution attribution reason: '+id);
    const changes=data.careerChanges.filter(change=>(change.eventId||change.id)===id);
    const references=new Set([event.lane,...event.relatedOrganizations||[],...changes.flatMap(change=>[change.from,change.to])]);
    for(const org of scope.subjects){assert(institutions.has(org),'Unknown attributed institution: '+id+'/'+org);assert(references.has(org),'Attribution without an event relationship: '+id+'/'+org);}
    if(institutions.has(event.lane))assert(scope.subjects.includes(event.lane),'Missing primary institution: '+id);
  }
  for(const event of data.events)if(institutions.has(event.lane)&&event.relatedOrganizations?.some(id=>id!==event.lane))
    assert(organizationEventScopes[event.id],'Review cross-institution event attribution: '+event.id);
}
