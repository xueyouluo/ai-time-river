import {organizations,positions as careerPositions,careerChanges as originalChanges,careerSources,recentEvents} from './careers.mjs';
import {researchOrganizations,researchPeople,researcherSources,researchPositions,researchChanges,researchBioEvents} from './researchers.mjs';
import {paperLandmarks} from './papers.mjs';
import {existingModelNodes,modelSources,modelReleases} from './models.mjs';
import {industryOrganizations,industryPeople,industrySources,industryPositions,industryChanges,industryEvents} from './ai-industry.mjs';
import {eventParticipants} from './participants.mjs';
import {chinaOrganizations,chinaPeople,chinaSources,chinaPositions,chinaEvents,chinaEventUpdates} from './china-models.mjs';
import {notableOrganizations,notablePeople,notableSources,notablePositions,notableChanges,notableEvents,notableEventLinks} from './notable-people.mjs';
import {platformOrganizations,platformPeople,platformSources,platformPositions,platformChanges,platformEvents} from './baidu-bytedance.mjs';
import {earlyLifeSources,earlyLifeEvents,earlyPositionUpdates} from './early-life.mjs';
import {completionSources,completionOrganizations,completionEvents,completionEventUpdates,completionChangeUpdates,completionPositionUpdates,completionExcludedPositions,completionPositions,completionEducationNotes} from './profile-completion.mjs';
import {dateSources,dateEventUpdates,refineEventDate,refinePositionDates} from './date-refinements.mjs';
import {biographySources,biographyBirths,addEstimatedEducation} from './biography-estimates.mjs';
import {eventEmotions} from './event-emotions.mjs';

// Dates retain source precision; individually reviewed estimates carry provenance.
export const meta = {
  title: '同一时代 · AI 人物年鉴', version: 2,
  researchedOn: '2026-11-26', coverageStart: 1947, displayStart: 1980, coverageEnd: 2026, asOf: '2026-11-26',
  scope: '主时间轴展示 1980 年至 2026 年 11 月 26 日的公开记录，以及明确标注的求学估计节点。个人档案另收录有依据的早年经历。',
  geographyPolicy: '地点描述事件发生地或当时所属机构；机构地点不等于个人实际所在地。没有证据就不填。',
  chronologyPolicy: '事件按来源精度记录；经复查推断的月份标注约和星标，保留原始日期与依据。阶段中间年份按公开履历区间展示；无法合理推断的月日省略。国内求学入学估计单独标明约、星标、假设及年份范围，不视为已核实履历。',
};

export const resources = [
  {title:'AI Lineage', url:'https://github.com/will-hijazi/ai-lineage', kind:'开源项目', note:'技术时间轴、谱系和产品关系；以技术为主体，未直接提供本项目的人物同期履历。', license:'代码 MIT；内容另见仓库 LICENSE-CONTENT.md'},
  {title:"A People’s History of AI", url:'https://github.com/bitwessel/history-of-ai', kind:'开源项目', note:'按时代浏览的 AI 历史展览，内容节点带来源，README 标注内容仍待扩充。', license:'代码 MIT；内容 CC BY-SA 4.0'},
  {title:'Stanford AI Index', url:'https://hai.stanford.edu/ai-index', kind:'年度报告', note:'适合补充每年的模型、研发、投资与政策背景，不是逐人的职业年表。'},
  {title:'State of AI Report', url:'https://www.stateof.ai/', kind:'年度报告', note:'按年总结研究、产业与政策，适合后续扩充年鉴。'},
];

const publicationVenues=new Set(['nature','science','mitpress']);
export const groups = [...organizations,...researchOrganizations,...industryOrganizations,...chinaOrganizations,...notableOrganizations,...platformOrganizations,...completionOrganizations].map(group=>
  publicationVenues.has(group.id)?{...group,kind:'publication'}:group);
export const positions = [...careerPositions,...researchPositions,...industryPositions,...chinaPositions,...notablePositions,...platformPositions,...completionPositions]
.filter(role=>!completionExcludedPositions.some(excluded=>excluded.person===role.person&&excluded.org===role.org))
.map(original=>{
  let role=original;
  const update=earlyPositionUpdates[role.person+'/'+role.org];
  if(update) role={...role,...update,sourceIds:[...new Set([...role.sourceIds,...update.sourceIds])]};
  for(const patch of completionPositionUpdates){
    if(patch.person===role.person&&patch.org===role.org&&(!patch.roleIncludes||role.role.includes(patch.roleIncludes))){
      role={...role,...patch.changes,sourceIds:[...new Set([...role.sourceIds,...patch.changes.sourceIds])]};
    }
  }
  return refinePositionDates(role);
});
export const careerChanges = [...originalChanges,...researchChanges,...industryChanges,...notableChanges,...platformChanges].map(change=>{
  const patch=completionChangeUpdates[change.id];
  const updated=patch?{...change,...patch,sourceIds:[...new Set([...change.sourceIds,...patch.sourceIds])]}:change;
  const reviewed=refineEventDate(updated);
  // Career changes use the same date/provenance as their generated event.
  const {precision,...result}=reviewed;
  return result;
});

export const people = [
  {id:'hinton', name:'Geoffrey Hinton', label:'Hinton', description:'反向传播、深度学习、AlexNet；2024 年诺贝尔物理学奖得主。'},
  {id:'lecun', name:'Yann LeCun', label:'LeCun', description:'卷积神经网络、LeNet；曾领导 Facebook AI Research。'},
  {id:'bengio', name:'Yoshua Bengio', label:'Bengio', description:'神经语言模型、表示学习；Mila 创办者。'},
  {id:'altman', name:'Sam Altman', label:'Sam Altman', description:'创业与机构建设；OpenAI 联合创办者。'},
  {id:'ilya', name:'Ilya Sutskever', label:'Ilya', description:'AlexNet、Seq2Seq、GPT-3；OpenAI 与 SSI 联合创办者。'},
  {id:'karpathy', name:'Andrej Karpathy', label:'Karpathy', description:'斯坦福视觉研究、OpenAI、Tesla 与 AI 教育。'},
  {id:'demis', name:'Demis Hassabis', label:'Hassabis', description:'DeepMind 联合创办者；2024 年诺贝尔化学奖得主之一。'},
  {id:'dario', name:'Dario Amodei', label:'Dario Amodei', description:'AI 安全研究、GPT-3；Anthropic 联合创办者。'},
  {id:'daniela', name:'Daniela Amodei', label:'Daniela', description:'Anthropic 联合创办者。'},
  {id:'feifei', name:'李飞飞 · Fei-Fei Li', label:'李飞飞', description:'海外华人研究者；ImageNet 与斯坦福以人为本人工智能研究。'},
  {id:'andrew', name:'吴恩达 · Andrew Ng', label:'吴恩达', description:'海外华人研究者；在线教育、深度学习与产业实践。'},
  {id:'tangxiaoou', name:'汤晓鸥 · Xiaoou Tang', label:'汤晓鸥', description:'计算机视觉研究者；香港中文大学多媒体实验室、商汤联合创办者。'},
  {id:'jia', name:'贾扬清 · Yangqing Jia', label:'贾扬清', description:'Caffe 作者；深度学习框架、系统与云计算。'},
  {id:'tangjie', name:'唐杰 · Jie Tang', label:'唐杰', description:'AMiner、知识图谱与 GLM 研究；智谱相关研究。'},
  {id:'wang', name:'王小川 · Xiaochuan Wang', label:'王小川', description:'清华校友、搜狗创业者，后创办百川智能。'},
  {id:'liang', name:'梁文锋 · Wenfeng Liang', label:'梁文锋', description:'浙江大学校友；DeepSeek 创办者。'},
  {id:'yang', name:'杨植麟 · Zhilin Yang', label:'杨植麟', description:'清华、CMU，XLNet、GLM 与月之暗面 / Kimi。'},
  ...researchPeople,
  ...industryPeople,
  ...chinaPeople,
  ...notablePeople,
  ...platformPeople,
].map(person=>completionEducationNotes[person.id]?{...person,educationNotes:completionEducationNotes[person.id]}:person);

// access: page = retrieved page; index = publisher search excerpt; paper = original paper.
export const sources = {
  ...dateSources,
  ...completionSources,
  ...earlyLifeSources,
  ...biographySources,
  ...careerSources,
  ...researcherSources,
  ...industrySources,
  ...modelSources,
  ...chinaSources,
  ...notableSources,
  ...platformSources,
  backprop:{title:'Learning representations by back-propagating errors',url:'https://www.nature.com/articles/323533a0',publisher:'Nature',access:'index'},
  alexnet:{title:'ImageNet Classification with Deep Convolutional Neural Networks',url:'https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html',publisher:'NeurIPS',access:'paper'},
  dnn:{title:'Google acquires U of T neural networks company',url:'https://www.utoronto.ca/news/google-acquires-u-t-neural-networks-company',publisher:'University of Toronto',access:'index'},
  turing:{title:'2018 Turing Award announcement (2019)',url:'https://awards.acm.org/about/2018-turing',publisher:'ACM',access:'index'},
  physics:{title:'Geoffrey Hinton awarded the 2024 Nobel Prize in Physics',url:'https://royalsociety.org/news/2024/10/geoffrey-hinton-nobel-prize/',publisher:'Royal Society',access:'index'},
  lecunCV:{title:'Yann LeCun — parcours',url:'https://www.college-de-france.fr/media/presse/UPL7132967935621487999_Dossier_YLeCun.pdf',publisher:'Collège de France',access:'index'},
  lenet:{title:'Gradient-Based Learning Applied to Document Recognition',url:'https://yann.lecun.com/exdb/publis/pdf/lecun-98.pdf',publisher:'Proceedings of the IEEE / authors',access:'paper'},
  bengioCV:{title:'Yoshua Bengio — parcours (1993 UdeM)',url:'https://www.scientifique-en-chef.gouv.qc.ca/app/uploads/2023/04/yoshua-bengio_assemblee-nationale-5juin2019.pdf',publisher:'Québec Chief Scientist',access:'index'},
  nlm:{title:'A Neural Probabilistic Language Model',url:'https://www.jmlr.org/papers/v3/bengio03a.html',publisher:'JMLR',access:'paper'},
  gan:{title:'Generative Adversarial Networks',url:'https://arxiv.org/abs/1406.2661',publisher:'arXiv / authors',access:'paper'},
  lawzero:{title:'Yoshua Bengio Launches LawZero',url:'https://lawzero.org/en/news/yoshua-bengio-launches-lawzero-new-nonprofit-advancing-safe-design-ai',publisher:'LawZero',access:'index'},
  yc:{title:'Sam Altman for President',url:'https://www.ycombinator.com/blog/sam-altman-for-president',publisher:'Y Combinator',access:'index'},
  openai:{title:'Introducing OpenAI',url:'https://openai.com/index/introducing-openai/',publisher:'OpenAI',access:'page'},
  lp:{title:'OpenAI LP',url:'https://openai.com/index/openai-lp/',publisher:'OpenAI',access:'page'},
  return:{title:'Sam Altman returns as CEO',url:'https://openai.com/index/sam-altman-returns-as-ceo-openai-has-a-new-initial-board/',publisher:'OpenAI',access:'page'},
  ilyaPhd:{title:'Training Recurrent Neural Networks — PhD thesis',url:'https://www.cs.toronto.edu/~ilya/pubs/ilya_sutskever_phd_thesis.pdf',publisher:'University of Toronto',access:'index'},
  seq:{title:'Sequence to Sequence Learning with Neural Networks',url:'https://arxiv.org/abs/1409.3215',publisher:'arXiv / authors',access:'paper'},
  gpt3:{title:'Language Models are Few-Shot Learners',url:'https://arxiv.org/abs/2005.14165',publisher:'arXiv / authors',access:'paper'},
  ssi:{title:'Safe Superintelligence Inc.',url:'https://ssi.inc/',publisher:'SSI',access:'page'},
  ssiLaunch:{title:'SSI co-founders’ launch post (2024-06-19)',url:'https://nitter.cf/ssi',publisher:'SSI 官方 X 公告的公开镜像',access:'index'},
  karpathy:{title:'Andrej Karpathy — personal timeline',url:'https://karpathy.ai/',publisher:'Andrej Karpathy',access:'page'},
  demisCV:{title:'Demis Hassabis — Curriculum Vitae (Sep 2023)',url:'https://www.pas.va/content/dam/casinapioiv/pas/pdf-vari/cv_accademici/Demis-Hassabis-CV-2023.pdf',publisher:'Pontifical Academy of Sciences / Hassabis',access:'index'},
  deepmind:{title:'Announcing Google DeepMind',url:'https://deepmind.google/blog/announcing-google-deepmind/',publisher:'Google DeepMind',access:'page'},
  deepmindFounders:{title:'From unlikely start-up to major scientific organisation: Entering our tenth year at DeepMind',url:'https://deepmind.google/blog/from-unlikely-start-up-to-major-scientific-organisation-entering-our-tenth-year-at-deepmind/',publisher:'Google DeepMind / Demis Hassabis',access:'page'},
  alphago:{title:'AlphaGo',url:'https://deepmind.google/research/alphago/',publisher:'Google DeepMind',access:'index'},
  alphafold:{title:'AlphaFold: a solution to a 50-year-old grand challenge',url:'https://deepmind.google/blog/alphafold-a-solution-to-a-50-year-old-grand-challenge-in-biology/',publisher:'Google DeepMind',access:'page'},
  chemistry:{title:'The Nobel Prize in Chemistry 2024',url:'https://www.nobelprize.org/prizes/chemistry/2024/press-release/',publisher:'Nobel Prize',access:'index'},
  darioPhd:{title:'TIME100 AI honors six Princetonians',url:'https://www.princeton.edu/news/2023/09/12/time-magazines-time100-artificial-intelligence-list-honors-six-princetonians',publisher:'Princeton University',access:'page'},
  safety:{title:'Concrete Problems in AI Safety',url:'https://arxiv.org/abs/1606.06565',publisher:'arXiv / authors',access:'paper'},
  anthropic:{title:'Anthropic raises $124 million (2021)',url:'https://www.anthropic.com/news/anthropic-raises-124-million-to-build-more-reliable-general-ai-systems',publisher:'Anthropic',access:'page'},
  anthropicFounders:{title:'Anthropic founders’ letter',url:'https://ipo.anthropic.com/documents/us/founders-letter.pdf',publisher:'Anthropic',access:'page'},
  anthropicHistory:{title:'Daniela Amodei Says Curiosity Is Underrated',url:'https://www.gsb.stanford.edu/insights/daniela-amodei-says-curiosity-underrated',publisher:'Stanford GSB',access:'index'},
  claude:{title:'Introducing Claude',url:'https://www.anthropic.com/news/introducing-claude',publisher:'Anthropic',access:'page'},
  claude4:{title:'Introducing Claude 4',url:'https://www.anthropic.com/news/claude-4',publisher:'Anthropic',access:'page'},
  feifei:{title:'Fei-Fei Li — Stanford profile',url:'https://profiles.stanford.edu/fei-fei-li',publisher:'Stanford University',access:'page'},
  feifeiHAI:{title:'Fei-Fei Li — Stanford HAI biography',url:'https://hai.stanford.edu/people/fei-fei-li',publisher:'Stanford HAI',access:'index'},
  imagenet:{title:'ImageNet: A large-scale hierarchical image database',url:'https://www.image-net.org/static_files/papers/imagenet_cvpr09.pdf',publisher:'CVPR / authors',access:'paper'},
  andrew:{title:'Courses — Andrew Ng',url:'https://www.andrewng.org/courses',publisher:'Andrew Ng',access:'page'},
  courseraFounders:{title:'About Coursera — founding and mission',url:'https://about.coursera.org/About/',publisher:'Coursera',access:'page'},
  deepspeech:{title:'Deep Speech: Scaling up end-to-end speech recognition',url:'https://arxiv.org/abs/1412.5567',publisher:'arXiv / authors',access:'paper'},
  tang:{title:'Xiaoou Tang — CUHK research profile',url:'https://research.cuhk.edu.hk/en/persons/xiaoou-tang/',publisher:'CUHK',access:'index'},
  sensetime:{title:'An AI pioneer’s unbreakable bond with CUHK',url:'https://www.focus.cuhk.edu.hk/en/20240605/an-ai-pioneers-unbreakable-bond-with-cuhk/044-science-engineering-technology-en/',publisher:'CUHK',access:'index'},
  jiaPhd:{title:'Yangqing Jia — Berkeley talk 2025',url:'https://rdi.berkeley.edu/agentic-ai/slides/Yangqing.pdf',publisher:'UC Berkeley / Yangqing Jia',access:'index'},
  caffe:{title:'Caffe: Convolutional Architecture for Fast Feature Embedding',url:'https://arxiv.org/abs/1408.5093',publisher:'arXiv / authors',access:'paper'},
  alibaba:{title:'Alibaba Cloud ACtivate 2019 — speaker Yangqing Jia',url:'https://www.alibabacloud.com/tc/campaign/alibaba-cloud-activate-2019',publisher:'Alibaba Cloud',access:'page'},
  jietang:{title:'唐杰 — 清华大学计算机系',url:'https://www.cs.tsinghua.edu.cn/info/1111/3486.htm',publisher:'清华大学',access:'page'},
  zhipu:{title:'智谱支持清华大学人工智能教育赋能项目',url:'https://www.tsinghua.edu.cn/info/1178/113278.htm',publisher:'清华大学',access:'index'},
  glm:{title:'GLM: General Language Model Pretraining',url:'https://arxiv.org/abs/2103.10360',publisher:'arXiv / authors',access:'paper'},
  chatglm:{title:'ChatGLM-6B — official repository',url:'https://github.com/zai-org/ChatGLM-6B',publisher:'THUDM / Z.ai',access:'page'},
  wang:{title:'校友王小川在研究生毕业典礼上的发言',url:'https://www.tsinghua.edu.cn/info/1662/56916.htm',publisher:'清华大学 / 王小川',access:'page'},
  baichuan:{title:'主观意志改变客观世界，就是创业创新的本质 — 王小川',url:'https://www.tsinghua.org.cn/__local/E/77/B9/A79476504828EBB279C1DE506F7_11FF00EA_32B0DB.pdf',publisher:'清华校友总会 / 王小川',access:'index'},
  liang:{title:'浙江大学构建科技与产业创新融合发展的生态系统',url:'https://zdpx.zju.edu.cn/news1.aspx?fl=301&id=52646',publisher:'浙江大学继续教育学院',access:'index'},
  liangEdu:{title:'浙大校友梁文锋 — 教育经历',url:'https://www.zjuce.com/zdnews/page_27003.html',publisher:'浙大培训中心',access:'index'},
  deepseekFounded:{title:'DeepSeek — 校园招聘介绍',url:'https://xxfy.situ.edu.cn/info/1031/4470.htm',publisher:'上海应用技术大学 / 招聘介绍',access:'index'},
  r1:{title:'DeepSeek-R1 — original paper',url:'https://arxiv.org/abs/2501.12948',publisher:'arXiv / DeepSeek',access:'paper'},
  r1repo:{title:'DeepSeek-R1 — official repository',url:'https://github.com/deepseek-ai/DeepSeek-R1',publisher:'DeepSeek',access:'page'},
  yang:{title:'Zhilin Yang — personal academic biography',url:'https://kimiyoung.github.io/',publisher:'杨植麟',access:'page'},
  xlnet:{title:'XLNet: Generalized Autoregressive Pretraining',url:'https://arxiv.org/abs/1906.08237',publisher:'arXiv / authors',access:'paper'},
  moonshot:{title:'Moonshot AI — Our Journey',url:'https://www.moonshot.ai/about/',publisher:'Moonshot AI',access:'page'},
  moonshotInterview:{title:'月之暗面杨植麟专访',url:'https://hub.baai.ac.cn/view/35529',publisher:'北京智源人工智能研究院 / 访谈',access:'index'},
  transformer:{title:'Attention Is All You Need',url:'https://arxiv.org/abs/1706.03762',publisher:'arXiv / authors',access:'paper'},
  bert:{title:'BERT: Pre-training of Deep Bidirectional Transformers',url:'https://arxiv.org/abs/1810.04805',publisher:'arXiv / authors',access:'paper'},
  chatgpt:{title:'Introducing ChatGPT',url:'https://openai.com/index/chatgpt/',publisher:'OpenAI',access:'index'},
  gpt2:{title:'Better language models and their implications',url:'https://openai.com/index/better-language-models/',publisher:'OpenAI',access:'index'},
  gpt4:{title:'GPT-4',url:'https://openai.com/index/gpt-4/',publisher:'OpenAI',access:'index'},
  gemini:{title:'Introducing Gemini',url:'https://blog.google/innovation-and-ai/technology/ai/google-gemini-ai/',publisher:'Google',access:'page'},
  qwen3:{title:'Qwen3: Think Deeper, Act Faster',url:'https://qwenlm.github.io/blog/qwen3/',publisher:'Qwen Team',access:'page'},
  gpt4o:{title:'Hello GPT-4o',url:'https://openai.com/index/hello-gpt-4o/',publisher:'OpenAI',access:'index'},
  o1:{title:'Introducing OpenAI o1-preview',url:'https://openai.com/index/introducing-openai-o1-preview/',publisher:'OpenAI',access:'index'},
  gpt5:{title:'Introducing GPT-5',url:'https://openai.com/index/introducing-gpt-5/',publisher:'OpenAI',access:'index'},
};

const organizationsById=new Map(groups.map(org=>[org.id,org]));
for(const [id,,lane,,title,,,reference] of paperLandmarks){
  if(reference.startsWith('https://')) {
    sources['paper-'+id]={title,url:reference,publisher:organizationsById.get(lane).name+' / 原始论文',access:'paper'};
  }
}
for(const [id,,lane,name,,,url] of modelReleases){
  sources['release-'+id]={title:name+' — 发布资料',url,publisher:organizationsById.get(lane).name,access:'page'};
}

const namesToPeople=new Map();
for(const person of people) for(const name of person.name.split(' · ')) {
  namesToPeople.set(name,namesToPeople.has(name)?null:person.id);
}
for(const [name,id] of Object.entries({
  'Geoffrey E. Hinton':'hinton','Li Fei-Fei':'feifei','Andrew Y. Ng':'andrew',
  'Jeffrey Dean':'jeff','Ian J. Goodfellow':'ian','Quoc Le':'quoc','Aidan N. Gomez':'gomez',
  'Jie Tang':'tangjie','Wenfeng Liang':'liang',
  'Tom B. Brown':'tombrown',
})) namesToPeople.set(name,id);

const event = (id,date,lane,type,short,title,summary,sourceIds,extra={}) => ({
  id,date,precision:date.length===4?'year':date.length===7?'month':'day',
  lane,type,short,title,summary,sourceIds,...extra,
});
// Organizations and people have independent lanes. Positions record dated associations.
const milestones = [
  event('backprop','1986-10-09','nature','research','反向传播','反向传播的代表性论文','Rumelhart、Hinton 与 Williams 在《Nature》发表多层网络反向传播论文。',['backprop'],{people:['hinton']}),
  event('hinton-backprop','1986-10-09','hinton','research','反向传播','共同发表反向传播论文','与 David Rumelhart、Ronald Williams 合作。',['backprop']),
  event('lecun-phd','1987-06','lecun','education','博士毕业','获巴黎第六大学计算机科学博士学位','博士论文研究联结主义学习模型。',['lecunTestimony','lecunThesis']),
  event('bengio-masters','1988','bengio','education','麦吉尔硕士','获麦吉尔大学计算机科学硕士学位','随后在同校继续攻读计算机科学博士。',['bengioMcGill','bengioDegrees']),
  event('bengio-udem','1993','bengio','work','蒙特利尔','任教于蒙特利尔大学','该履历记载自 1993 年起在 UdeM 任教。',['bengioCV'],{place:'加拿大 · 蒙特利尔（机构地点）'}),
  event('wang-tsinghua','1996','wang','education','清华本科','进入清华大学计算机系本科','清华公开资料将其列为 1996 级本科校友。',['wang'],{place:'中国 · 北京（机构地点）'}),
  event('lenet','1998','att','research','LeNet','LeNet / 文档识别论文','LeCun、Bottou、Bengio、Haffner 总结基于梯度的文档识别方法。',['lenet'],{people:['lecun','bengio']}),
  event('lecun-lenet','1998','lecun','research','LeNet','共同发表 LeNet 相关论文','卷积神经网络在文档与手写数字识别中的代表性工作。',['lenet']),
  event('bengio-lenet','1998','bengio','research','LeNet','共同发表文档识别论文','论文作者之一；与 LeCun 等人合作。',['lenet']),
  event('tang-cuhk','1998','tangxiaoou','work','香港中大','加入香港中文大学信息工程系','大学履历记录其于 1998 年加入。',['tang'],{place:'中国 · 香港（机构地点）'}),
  event('feifei-princeton','1999','feifei','education','普林斯顿','普林斯顿大学物理学本科毕业','随后转向视觉与机器学习研究。',['feifei'],{place:'美国 · 普林斯顿（机构地点）'}),
  event('wang-master','2000','wang','education','清华硕士','进入清华大学硕士阶段','清华资料列为 2000 级硕士校友；不将入学年误作毕业年。',['wang']),
  event('tang-mmlab','2001','tangxiaoou','founding','MMLab','创立香港中文大学多媒体实验室','实验室长期从事视觉与深度学习研究。',['tang'],{place:'中国 · 香港（机构地点）'}),
  event('lecun-nyu','2003','lecun','work','NYU','成为纽约大学教授','按公开履历记录任职起点。',['lecunCV'],{place:'美国 · 纽约（机构地点）'}),
  event('nlm','2003','udem','research','语言模型','神经概率语言模型','Bengio 等人在 JMLR 发表神经语言模型工作。',['nlm'],{people:['bengio']}),
  event('bengio-nlm','2003','bengio','research','语言模型','共同发表神经概率语言模型','学习词表示与概率语言模型的重要早期工作。',['nlm']),
  event('feifei-phd','2005','feifei','education','Caltech','加州理工学院电气工程博士毕业','学位年份来自斯坦福公开履历。',['feifei'],{place:'美国 · 帕萨迪纳（机构地点）'}),
  event('karpathy-undergrad','2005','karpathy','education','多伦多','开始多伦多大学本科阶段','其个人时间轴列出 2005–2009 年本科经历；接触 Hinton 的课程与读书会。',['karpathy']),
  event('jietang-phd','2006','tangjie','education','清华博士','清华大学计算机博士毕业','同年 AMiner 系统上线。',['jietang'],{place:'中国 · 北京（机构地点）'}),
  event('aminer','2006','tsinghua','product','AMiner','AMiner 学术信息系统上线','唐杰团队研发的学术信息挖掘系统。',['jietang'],{people:['tangjie']}),
  event('liang-bachelor','2007','liang','education','浙大本科','浙江大学电子信息工程本科毕业','年份来自公开校友介绍；不从学制倒推入学日期。',['liangEdu'],{place:'中国 · 杭州（机构地点）'}),
  event('feifei-stanford','2009','feifei','work','斯坦福','加入斯坦福大学','从助理教授阶段开始在斯坦福任教。',['feifeiHAI'],{place:'美国 · 斯坦福（机构地点）'}),
  event('imagenet','2009','princeton','research','ImageNet','ImageNet 数据库论文','Deng、Dong、Socher、Li、Li、Fei-Fei 等作者发表大规模图像数据库工作。',['imagenet'],{people:['feifei']}),
  event('feifei-imagenet','2009','feifei','research','ImageNet','共同发表 ImageNet 数据库论文','团队贡献记录为共同论文，不归为单人完成。',['imagenet']),
  event('karpathy-master','2009','karpathy','education','UBC 硕士','开始不列颠哥伦比亚大学硕士阶段','其个人时间轴列出 2009–2011 年硕士经历。',['karpathy']),
  event('demis-phd','2009','demis','education','UCL 博士','获伦敦大学学院认知神经科学博士学位','神经科学与后来的通用智能研究相衔接。',['demisCV'],{place:'英国 · 伦敦（机构地点）'}),
  event('deepmind-start','2010','deepmind','founding','创办','DeepMind 成立','由 Demis Hassabis、Shane Legg 与 Mustafa Suleyman 共同创办。',['deepmind'],{people:['demis','shane','mustafa'],place:'英国 · 伦敦（机构地点）'}),
  event('demis-start','2010','demis','founding','DeepMind','联合创办 DeepMind','与 Shane Legg、Mustafa Suleyman 共同创业。',['deepmind']),
  event('liang-master','2010','liang','education','浙大硕士','浙江大学信息与通信工程硕士毕业','只记录学位节点，不推断其后连续任职。',['liangEdu'],{place:'中国 · 杭州（机构地点）'}),
  event('dario-phd','2011','dario','education','普林斯顿','普林斯顿大学博士毕业','研究方向涉及物理学与生物物理。',['darioPhd'],{place:'美国 · 普林斯顿（机构地点）'}),
  event('karpathy-phd','2011','karpathy','education','斯坦福','开始斯坦福博士研究','其个人时间轴列为 2011–2015 年；导师李飞飞。',['karpathy'],{place:'美国 · 斯坦福（机构地点）'}),
  event('andrew-mooc','2011','andrew','education','在线课程','开设大规模在线机器学习课程','斯坦福课程面向公众开放。',['andrew']),
  event('alexnet','2012','toronto','research','AlexNet','AlexNet：深度视觉的重要转折','Krizhevsky、Sutskever、Hinton 的深度卷积网络论文。',['alexnet'],{people:['hinton','ilya']}),
  event('hinton-alexnet','2012','hinton','research','AlexNet','共同发表 AlexNet 论文','与 Alex Krizhevsky、Ilya Sutskever 合作。',['alexnet']),
  event('ilya-alexnet','2012','ilya','research','AlexNet','共同发表 AlexNet 论文','三位作者之一。',['alexnet']),
  event('andrew-coursera','2012','andrew','founding','Coursera','与 Daphne Koller 联合创办 Coursera','从在线课程扩展到在线教育平台。',['andrew']),
  event('hinton-google','2013','hinton','work','Google','DNNresearch 被 Google 收购','多伦多大学公告记录 Hinton、Krizhevsky、Sutskever 的公司被收购。',['dnn']),
  event('ilya-phd','2012','ilya','education','多伦多博士','多伦多大学计算机博士毕业','校友履历标为 2012 年。博士论文题为 Training Recurrent Neural Networks。',['ilyaAlumni','ilyaPhd']),
  event('ilya-google','2013','ilya','work','Google','DNNresearch 被 Google 收购','与 Hinton、Krizhevsky 创办的研究公司进入 Google。',['dnn']),
  event('lecun-fair','2013','lecun','work','FAIR','开始领导 Facebook AI Research','公开履历记载其自 2013 年起担任 FAIR 负责人。',['lecunCV']),
  event('jia-phd','2013','jia','education','Berkeley','加州大学伯克利分校博士毕业','本人 2025 年演讲列出 Berkeley PhD 2009–2013。',['jiaPhd'],{place:'美国 · 伯克利（机构地点）'}),
  event('gan','2014-06-10','udem','research','GAN','生成对抗网络论文首次公开','Ian Goodfellow 等作者提出对抗式生成训练框架。',['gan'],{people:['bengio']}),
  event('bengio-gan','2014-06-10','bengio','research','GAN','GAN 论文共同作者','与 Goodfellow 等研究者合作；不将团队成果等同于个人独立发明。',['gan']),
  event('altman-yc','2014-02-21','altman','work','YC','获宣布接任 Y Combinator 总裁','时间采用 Paul Graham 公告日期。',['yc']),
  event('ilya-seq','2014-09-10','ilya','research','Seq2Seq','共同发表 Seq2Seq 论文','与 Oriol Vinyals、Quoc V. Le 合作。',['seq']),
  event('seq','2014-09-10','google','research','Seq2Seq','神经网络序列到序列学习','用神经网络完成序列映射的代表性研究。',['seq'],{people:['ilya']}),
  event('jia-caffe','2014','jia','research','Caffe','Caffe 论文公开','Caffe 作者之一；本节点是论文年份，不是框架最早开源日期。',['caffe']),
  event('tang-sensetime','2014-10','tangxiaoou','founding','商汤','联合创办商汤科技','香港中文大学回顾文章记载汤晓鸥等人于 2014 年 10 月共同创办。',['sensetime']),
  event('andrew-speech','2014-12-17','andrew','research','语音识别','共同发表 Deep Speech 论文','百度团队的端到端深度语音识别研究。',['deepspeech']),
  event('openai-start','2015-12-11','openai','founding','创办','OpenAI 对外宣布成立','OpenAI 以非营利人工智能研究机构起步。以下职务和团队名单以成立公告为准。',['openai'],{people:['altman','elon','ilya','greg','karpathy','schulman']}),
  event('altman-openai','2015-12-11','altman','founding','OpenAI','联合创办 OpenAI，担任共同主席','角色按当年公告保留。',['openai']),
  event('ilya-openai','2015-12-11','ilya','founding','OpenAI','作为创始团队成员担任研究负责人','2015 年公告使用 research director。',['openai']),
  event('karpathy-openai','2015','karpathy','work','OpenAI','成为 OpenAI 创始成员与研究科学家','其个人时间轴列为 2015–2017 年。',['karpathy','openai']),
  event('alphago','2016-03','deepmind','research','AlphaGo','AlphaGo 在首尔以 4:1 战胜李世石','将深度网络、强化学习与搜索结合的团队成果。',['alphago'],{place:'韩国 · 首尔（比赛地点）'}),
  event('dario-safety','2016-06-21','dario','research','AI 安全','共同发表 Concrete Problems in AI Safety','将意外副作用、奖励黑客等问题具体化。',['safety']),
  event('transformer','2017-06-12','google','research','Transfm','Transformer 论文首次公开','Attention Is All You Need；作者包括 Vaswani、Shazeer 等八人。',['transformer']),
  event('karpathy-tesla','2017','karpathy','work','Tesla','担任 Tesla AI 总监','其个人时间轴列出 2017–2022 年，领导自动驾驶视觉团队。',['karpathy']),
  event('feifei-google','2017-01','feifei','work','Google','赴 Google Cloud 任 AI/ML 首席科学家','斯坦福履历列出 2017 年 1 月至 2018 年 9 月的学术休假经历。',['feifeiHAI']),
  event('andrew-dlai','2017','andrew','founding','DL.AI','创办 DeepLearning.AI','继续扩大人工智能教育。',['andrew']),
  event('bert','2018-10-11','google','research','BERT','BERT 论文首次公开','Google 团队的双向 Transformer 预训练研究。',['bert']),
  event('feifei-return','2018-09','feifei','work','返校','结束 Google Cloud 学术休假阶段','该节点只说明结束时间，不推断其他兼职。',['feifeiHAI']),
  event('turing','2019-03-27','acm','award','图灵奖','公布 2018 年度图灵奖得主','Hinton、LeCun、Bengio 共同获奖；公布在 2019 年。',['turing'],{people:['hinton','lecun','bengio'],awardYear:2018}),
  ...['hinton','lecun','bengio'].map(id=>event(id+'-turing','2019-03-27',id,'award','图灵奖','获 2018 年度图灵奖（2019 年公布）','ACM 共同授予 Hinton、LeCun 与 Bengio。',['turing'],{awardYear:2018})),
  event('gpt2','2019-02-14','openai','product','GPT-2','GPT-2 对外公布','当时采用分阶段开放方式。',['gpt2']),
  event('openai-lp','2019-03-11','openai','work','LP','OpenAI LP 结构公布','当年公告解释 capped-profit 架构。',['lp']),
  event('altman-ceo','2019-03-11','altman','work','CEO','OpenAI LP 公告确认 Sam 担任 CEO','记录公告中的角色；不将日期直接等同首次任命日。',['lp']),
  event('jia-alibaba','2019','jia','work','阿里云','担任阿里巴巴集团副总裁','2019 年阿里云活动资料列出计算平台相关职责；不据此断言精确入职日。',['alibaba']),
  event('zhipu-start','2019','zhipu','founding','智谱','智谱成立','清华公开报道说明其由技术成果转化而来。',['zhipu']),
  event('yang-phd','2019','yang','education','CMU','卡内基梅隆大学博士毕业','导师为 Ruslan Salakhutdinov 与 William W. Cohen。',['yang'],{place:'美国 · 匹兹堡（机构地点）'}),
  event('yang-xlnet','2019-06-19','yang','research','XLNet','XLNet 论文首次公开','杨植麟为第一作者；与团队共同研究语言模型预训练。',['xlnet']),
  event('gpt3','2020-05-28','openai','research','GPT-3','GPT-3 论文首次公开','Language Models are Few-Shot Learners；强调少样本能力。',['gpt3'],{people:['ilya','dario']}),
  event('ilya-gpt3','2020-05-28','ilya','research','GPT-3','GPT-3 论文共同作者','作者包括 Tom Brown、Ilya Sutskever、Dario Amodei 等。',['gpt3']),
  event('dario-gpt3','2020-05-28','dario','research','GPT-3','GPT-3 论文共同作者','将此时的研究与后来的 Anthropic 创业节点并列。',['gpt3']),
  event('alphafold','2020-11-30','deepmind','research','AlphaFold','AlphaFold 在 CASP14 取得突破','官方公告讨论蛋白质结构预测的进展。',['alphafold']),
  event('anthropic-start','2021','anthropic','founding','创办','Anthropic 成立','由包括 Dario、Daniela 在内的七位联合创办者创立。',['anthropicHistory','anthropic'],{people:['dario','daniela','jared']}),
  event('dario-anthropic','2021','dario','founding','Anthrop.','联合创办 Anthropic','2021 年公司公告列为 CEO；成立年份由斯坦福采访确认。',['anthropicHistory','anthropic']),
  event('daniela-anthropic','2021','daniela','founding','Anthrop.','联合创办 Anthropic','2021 年公司公告列为 President；首版未补写未核对的早年履历。',['anthropicHistory','anthropic']),
  event('glm','2021-03-18','tsinghua','research','GLM','GLM 论文首次公开','首次预印本在 2021 年，后发表于 ACL 2022；两种时间不要混用。',['glm'],{people:['tangjie','yang']}),
  event('tangjie-glm','2021-03-18','tangjie','research','GLM','GLM 论文共同作者','与杜郑霄、杨植麟等团队作者合作。',['glm']),
  event('yang-glm','2021-03-18','yang','research','GLM','GLM 论文共同作者','后发表于 ACL 2022。',['glm']),
  event('chatgpt','2022-11-30','openai','product','ChatGPT','ChatGPT 研究预览上线','对公众开放对话式模型。John Schulman 与 Mira Murati 等人参与早期研发与发布。',['chatgpt','schulmanBio','muratiDartmouth'],{people:['schulman','mira']}),
  event('karpathy-tesla-end','2022','karpathy','work','离开 Tesla','结束 Tesla AI 总监阶段','个人履历给出年份，不捏造具体日期。',['karpathy']),
  event('gpt4','2023-03-14','openai','product','GPT-4','GPT-4 发布','OpenAI 发布新一代模型。',['gpt4']),
  event('altman-return','2023-11-29','altman','work','回任 CEO','Sam Altman 回任 OpenAI CEO','OpenAI 的公告也确认 Greg Brockman 回任总裁，Mira Murati 担任首席技术官。',['return'],{relatedOrganizations:['openai'],people:['greg','mira'],participants:[{name:'Sam Altman',role:'回任 CEO',person:'altman'},{name:'Greg Brockman',role:'回任总裁',person:'greg'},{name:'Mira Murati',role:'担任首席技术官',person:'mira'}]}),
  event('karpathy-return','2023','karpathy','work','OpenAI','回到 OpenAI','其个人时间轴列为 2023–2024 年，工作涉及 midtraining 与合成数据。',['karpathy']),
  event('google-deepmind','2023-04-20','deepmind','work','合并','Google Brain 与 DeepMind 合并','新团队命名为 Google DeepMind。',['deepmind'],{people:['demis']}),
  event('demis-gdm','2023-04-20','demis','work','合并团队','领导合并后的 Google DeepMind','角色来自本人当时发给团队的官方公告。',['deepmind']),
  event('gemini','2023-12-06','deepmind','product','Gemini','Gemini 首次发布','Google 与 Google DeepMind 公布 Gemini 模型家族。',['gemini']),
  event('claude','2023-03-14','anthropic','product','Claude','Claude 首次正式对外发布','公司此前与合作伙伴封闭测试，再向更广范围开放。',['claude']),
  event('chatglm','2023-03','zhipu','product','ChatGLM','ChatGLM-6B 公开','中英双语对话模型；按官方仓库更新记录收录。',['chatglm']),
  event('baichuan','2023','baichuan','founding','百川','百川智能成立','官网与创办人校友访谈所列的具体日期不同，按共同确认的年份记录。',['baichuan','baichuanOfficial'],{people:['wang']}),
  event('wang-baichuan','2023-04-10','wang','founding','百川','创办百川智能','以大语言模型为新的创业方向。',['baichuan']),
  event('deepseek-start','2023','deepseek','founding','DeepSeek','DeepSeek 创立','成立活动与不同法人的登记月份存在口径差异，首版保留年份。',['deepseekFounded'],{people:['liang']}),
  event('liang-deepseek','2023','liang','founding','DeepSeek','创办 DeepSeek','只按年记录；不把法人登记月份与团队成立日混为一谈。',['deepseekFounded','liang']),
  event('moonshot','2023','moonshot','founding','月之暗面','月之暗面成立','官网标注 2023 年春天；首版按年映射。',['moonshot'],{people:['yang']}),
  event('yang-moonshot','2023','yang','founding','月之暗面','创办月之暗面，探索大模型','官网确认 2023 年成立，杨植麟访谈提供创业背景。',['moonshot','moonshotInterview']),
  event('ssi','2024-06-19','ssi','founding','SSI','Ilya Sutskever 等人创立 SSI','这是 OpenAI 人才谱系中的后续创业节点，SSI 是独立机构。',['ssi','ssiLaunch'],{people:['ilya']}),
  event('ilya-ssi','2024-06-19','ilya','founding','SSI','联合创办 Safe Superintelligence','与 Daniel Gross、Daniel Levy 共同创办独立公司。',['ssi','ssiLaunch']),
  event('hinton-nobel','2024-10-08','hinton','award','诺奖','获诺贝尔物理学奖','与 John Hopfield 共同获奖。',['physics']),
  event('physics','2024-10-08','nobel','award','物理诺奖','Hopfield 与 Hinton 获诺贝尔物理学奖','表彰支持人工神经网络机器学习的基础发现与发明。',['physics'],{people:['hinton']}),
  event('demis-nobel','2024-10-09','demis','award','诺奖','获诺贝尔化学奖','与 John Jumper 共同获得一半奖项，另一半授予 David Baker。',['chemistry']),
  event('chemistry','2024-10-09','nobel','award','化学诺奖','AI 蛋白质研究获诺贝尔化学奖','Baker、Hassabis、Jumper 获奖，分别对应设计与结构预测贡献。',['chemistry'],{people:['demis']}),
  event('karpathy-education','2024','karpathy','education','AI 教育','转向制作 AI 教育内容','其个人时间轴将 2024 年起列为教育内容阶段。',['karpathy']),
  event('gpt4o','2024-05-13','openai','product','GPT-4o','GPT-4o 发布','OpenAI 发布面向文本、视觉与音频的多模态模型。',['gpt4o']),
  event('o1','2024-09-12','openai','product','o1','OpenAI o1-preview 发布','以推理为重点的模型系列首次推出预览。',['o1']),
  event('gpt5','2025-08-07','openai','product','GPT-5','GPT-5 发布','模型发布日期采用 OpenAI 官方公告。',['gpt5']),
  event('r1-release','2025-01','deepseek','product','R1','DeepSeek-R1 发布','首版按月记录发布；预印本首次公开为 1 月 22 日。',['r1repo','r1'],{people:['liang']}),
  event('liang-r1','2025-01-22','liang','research','R1 论文','DeepSeek-R1 预印本共同作者','Wenfeng Liang 列于原始作者名单；不将发布日期与论文日期混用。',['r1']),
  event('qwen3','2025-04-29','alibaba','product','Qwen3','Qwen3 模型家族发布','Qwen 团队开放多个尺寸的模型权重。',['qwen3']),
  event('claude4','2025-05-22','anthropic','product','Claude 4','Claude 4 与 Claude Code 正式可用','公告包含 Opus 4、Sonnet 4，以及 Claude Code 的正式可用状态。',['claude4']),
  event('lawzero','2025-06-03','lawzero','founding','LawZero','Yoshua Bengio 创办 LawZero','新机构聚焦安全设计的人工智能研究。',['lawzero'],{people:['bengio']}),
  ...recentEvents.map(args=>event(...args)),
  ...researchBioEvents.map(args=>event(...args)),
  ...industryEvents.map(args=>event(...args)),
  ...chinaEvents.map(args=>event(...args)),
  ...notableEvents.map(args=>event(...args)),
  ...platformEvents.map(args=>event(...args)),
];

const byEventId = new Map(milestones.map(item=>[item.id,item]));
for (const change of careerChanges) {
  const existing = byEventId.get(change.id);
  const extra=existing?.place?{branch:change.id,place:existing.place}:{branch:change.id};
  if(change.dateEvidence) extra.dateEvidence=change.dateEvidence;
  byEventId.set(change.id,event(change.id,change.date,change.person,existing?.type ?? 'work',change.short,change.title,change.summary,change.sourceIds,extra));
}
for(const [id,date,lane,name,stage,summary,,participants] of modelReleases) {
  const model={name,stage};
  const extra=participants?{model,people:participants}:{model};
  byEventId.set(id,event(id,date,lane,'product',name,name+' '+stage,summary,['release-'+id],extra));
}
for(const [id,[name,stage,date,reference]] of Object.entries(existingModelNodes)){
  const current=byEventId.get(id);
  const sourceIds=reference?[reference,...current.sourceIds]:current.sourceIds;
  const summary=id==='r1-release'?'DeepSeek 官方更新日志记载 1 月 20 日模型上线，论文于 1 月 22 日公开。':current.summary;
  const updated=event(id,date||current.date,current.lane,current.type,current.short,current.title,summary,sourceIds,{model:{name,stage}});
  byEventId.set(id,{...current,...updated});
}
for(const [id,date,lane,short,title,summary,names,reference,selected=false] of paperLandmarks) {
  const authors=names.split('|').map(name=>{
    const person=namesToPeople.get(name);
    return person?{name,person}:{name};
  });
  const people=authors.map(author=>author.person).filter(Boolean);
  const current=byEventId.get(id);
  const ref=reference.startsWith('https://')?'paper-'+id:reference;
  const sourceIds=[...new Set([ref,...(current?.sourceIds||[])])];
  const paper={title,authors,selected};
  const extra=current?.model?{model:current.model,paper,people}:{paper,people};
  byEventId.set(id,event(id,date,lane,'research',short,short+' · '+title,summary,sourceIds,extra));
}
const participantSources={
  'deepmind-start':'deepmindFounders','demis-start':'deepmindFounders',
  'anthropic-start':'anthropicFounders','dario-anthropic':'anthropicFounders','daniela-anthropic':'anthropicFounders',
  'andrew-coursera':'courseraFounders',
};
for(const [id,participants] of Object.entries(eventParticipants)) {
  const current=byEventId.get(id);
  const source=participantSources[id];
  byEventId.set(id,{...current,participants,sourceIds:source?[...new Set([...current.sourceIds,source])]:current.sourceIds});
}
for(const [id,update] of Object.entries(chinaEventUpdates)) {
  const current=byEventId.get(id);
  const {sourceIds=[],date=current.date,...fields}=update;
  byEventId.set(id,{...current,...fields,date,
    precision:date.length===4?'year':date.length===7?'month':'day',
    sourceIds:[...new Set([...current.sourceIds,...sourceIds])]});
}
for(const [id,{participants,sourceIds}] of Object.entries(notableEventLinks)) {
  const current=byEventId.get(id);
  const members=new Map((current.participants||[]).map(member=>[member.person||member.name,member]));
  for(const member of participants) members.set(member.person,member);
  byEventId.set(id,{...current,participants:[...members.values()],
    people:[...new Set([...(current.people||[]),...participants.map(member=>member.person)])],
    sourceIds:[...new Set([...current.sourceIds,...sourceIds])]});
}
for(const fields of earlyLifeEvents){
  if(byEventId.has(fields[0])) throw new Error('Duplicate early-life event: '+fields[0]);
  byEventId.set(fields[0],event(...fields));
}
for(const fields of completionEvents){
  if(byEventId.has(fields[0])) throw new Error('Duplicate profile completion event: '+fields[0]);
  byEventId.set(fields[0],event(...fields));
}
for(const [id,patch] of Object.entries(completionEventUpdates)){
  const previous=byEventId.get(id);
  if(!previous) throw new Error('Unknown reviewed event: '+id);
  const date=patch.date||previous.date;
  byEventId.set(id,{...previous,...patch,date,precision:date.length===4?'year':date.length===7?'month':'day',
    sourceIds:[...new Set([...previous.sourceIds,...patch.sourceIds])]});
}
for(const id of Object.keys(dateEventUpdates)){
  if(!byEventId.has(id)) throw new Error('Unknown date-refined event: '+id);
}
for(const [person,date,ref] of biographyBirths){
  if([...byEventId.values()].some(record=>record.lane===person&&record.type==='life'&&record.short==='出生')) throw new Error('Duplicate birth: '+person);
  const owner=people.find(owner=>owner.id===person);
  byEventId.set(person+'-birth',event(person+'-birth',date,person,'life','出生',owner.name.split(' · ')[0]+'出生',
    '公开资料明确记载出生'+(date.length===7?'年月':'年份')+'；仅保留来源支持的日期精度。',[ref],{bioOnly:true}));
}
byEventId.set('fuli-bnu-entry',event('fuli-bnu-entry','2013','luofuli','education','入读北京师范大学','罗福莉入读北京师范大学',
  '川观新闻的人物履历明确记载 2013 年考上北京师范大学。',['birthFuli2025'],{people:['luofuli'],relatedOrganizations:['bnu']}));
for(const [id,emotion] of Object.entries(eventEmotions)){
  if(!byEventId.has(id))throw new Error('Unknown emotion-annotated event: '+id);
  byEventId.set(id,{...byEventId.get(id),emotion});
}
export const events = addEstimatedEducation([...byEventId.values()].map(refineEventDate),people);
