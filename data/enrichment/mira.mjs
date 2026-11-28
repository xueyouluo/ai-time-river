// Individually selected public activities; company product launches without personal
// attribution are not assigned to Mira merely because she was CTO/CEO.
const s=(title,url,publisher,access='page')=>({title,url,publisher,access});
export const sources={
 enrSupplementMiraSvp:s('Organizational update from OpenAI, December 29, 2020','https://openai.com/index/organizational-update/','OpenAI'),
 enrSupplementMiraTimeInterview:s('The Creator of ChatGPT Thinks AI Should Be Regulated — original interview, February 5, 2023','https://time.com/6252404/mira-murati-chatgpt-openai-interview/','TIME'),
 enrSupplementMiraA16z:s('Where We Go From Here — recorded August 2023, published September 25','https://a16z.com/where-we-go-from-here/','a16z / Mira Murati and Martin Casado'),
 enrSupplementMiraTimeNext:s('TIME announces the 2023 TIME100 Next list, September 13, 2023','https://www.prnewswire.com/news-releases/time-reveals-the-2023-time100-next-list-of-the-worlds-rising-stars-301925732.html','TIME / PRNewswire'),
 enrSupplementMiraAtlantic:s('The Atlantic Festival original conversation with Mira Murati; broadcast October 4, 2023','https://www.pbs.org/video/openai-cto-mira-murati-on-chatbots-and-ai-n3zvah/','The Atlantic / PBS WETA'),
 enrSupplementMiraUn:s('Secretary-General’s Advisory Body members on Artificial Intelligence, October 26, 2023','https://www.un.org/sg/en/content/sg/personnel-appointments/2023-10-26/secretary-generals-advisory-body-members-artificial-intelligence','United Nations','index'),
 enrSupplementMiraUnMembers:s('UN AI Advisory Body member biography: Mira Murati','https://www.un.org/en/ai-advisory-body/members','United Nations'),
 enrSupplementMiraWsj:s('OpenAI Made AI Videos for Us — Joanna Stern interviews Mira Murati, March 13, 2024','https://www.wsj.com/tech/personal-tech/openai-cto-sora-generative-video-interview-b66320bb','The Wall Street Journal'),
 enrSupplementMiraX4:s('Qualtrics X4 opens May 1–3, 2024: Mira Murati keynote speaker','https://www.qualtrics.com/news/qualtrics-x4-kicks-off-in-salt-lake-city/','Qualtrics'),
 enrSupplementMiraX4Live:s('Day 1 X4 keynote recap and on-site photograph of Murati and Gurdeep Pall','https://aithority.com/technology/customer-experience/recap-of-day-1-qualtrics-x4-summit/','AiThority / Sudipto Ghosh 现场报道'),
 enrSupplementMiraDartmouthTalk:s('Dartmouth records Mira Murati AI Everywhere conversation on Saturday June 8, 2024','https://engineering.dartmouth.edu/news/openai-cto-mira-murati-th12-shares-optimism-for-ais-future','Dartmouth Engineering'),
 enrSupplementMiraHonor:s('Dartmouth Awards Honorary Degrees, June 9, 2024','https://home.dartmouth.edu/news/2024/06/dartmouth-commencement-honorands','Dartmouth'),
 enrSupplementMiraTimeAi:s('TIME100 AI 2024: Mira Murati, September 5, 2024','https://time.com/7012712/mira-murati-2/','TIME'),
 enrSupplementMiraWiredLive:s('WIRED Big Interview event, December 3, 2024','https://www.wired.com/story/thebiginterview-2024-conference/','WIRED'),
 enrSupplementMiraWiredVideo:s('New Beginnings: A Conversation with Mira Murati, video released December 4, 2024','https://www.wired.com/video/watch/new-beginnings-a-conversation-with-mira-murati','WIRED'),
 enrSupplementMiraNvidia:s('Thinking Machines and NVIDIA partnership, statements by Mira Murati and Jensen Huang, March 10, 2026','https://thinkingmachines.ai/news/nvidia-partnership/','Thinking Machines Lab / NVIDIA'),
 enrSupplementMiraWired2026:s('Mira Murati Wants Her AI to Keep Humans in the Loop — original interview, May 15, 2026','https://www.wired.com/story/mira-murati-humans-in-the-loop-ai-models-thinking-machines/','WIRED'),
 enrSupplementMiraBloomberg:s('How Will Human-AI Interaction Models Work? Bloomberg Tech conversation, June 4, 2026','https://www.youtube.com/watch?v=A_jIpryR5js','Bloomberg Live','index'),
 enrSupplementMiraBloombergPhoto:s('Bloomberg Tech Conference original photograph: Mira Murati, San Francisco, June 4, 2026','https://www.gettyimages.co.nz/detail/news-photo/mira-murati-chief-executive-officer-of-thinking-machines-news-photo/2279106631','David Paul Morris / Bloomberg / Getty Images'),
 enrSupplementMiraDartmouth70:s('Dartmouth AI at 70 conference: Mira Murati keynote conversation, October 29, 2026','https://home.dartmouth.edu/news/2026/10/dartmouth-convenes-landmark-ai-70-conference','Dartmouth'),
 enrSupplementMiraInterim:s('OpenAI announces leadership transition, November 17, 2023','https://openai.com/blog/openai-announces-leadership-transition/','OpenAI'),
 enrSupplementMiraGpt4o:s('Original live-event reporting on GPT-4o and presenter Mira Murati, May 13, 2024','https://apnews.com/article/071dd86594bc310bac07b37cf5e9bafc','Associated Press'),
};
const rows=[
 ['svp','2020-12-29','出任OpenAI研究产品与合作高级副总裁','OpenAI原始人事公告宣布Mira Murati承担研究、产品与合作高级副总裁职责。',['Svp'],2,'出任OpenAI高级副总裁','职责扩大是个人的重要职业阶段，不与两年后升任CTO重复。',['openai']],
 ['time-interview','2023-02-05','接受时代专访讨论AI监管','TIME刊出本人访谈，讨论ChatGPT能力、风险与监管。',['TimeInterview'],0,false,'记录本人公开论述，不把对未来风险的讨论视为当日负面事故。',[]],
 ['a16z-conversation','2023-08','与a16z对谈ChatGPT发布经验','与Martin Casado讨论自然语言界面、模型扩展和ChatGPT开发；官方注明8月录制、9月发布。',['A16z'],1,false,'第一手技术管理复盘补充个人轨迹，日期采用真实录制月份。',[]],
 ['time-next','2023-09-13','入选TIME100 Next新锐人物名单','TIME发布的2023年度新锐人物名单包含Mira Murati。',['TimeNext'],1,false,'独立的个人影响力荣誉为普通正面认可，不写成科学奖项。',[]],
 ['atlantic-conversation','2023-10-04','公开对谈聊天机器人如何进入生活','PBS播出大西洋月刊与Mira Murati的访谈，讨论聊天机器人与日常生活。',['Atlantic'],0,false,'此日期明确表示节目播出，未将播出日误写成现场活动日。',[]],
 ['un-advisory','2023-10-26','获任联合国AI高级别咨询机构成员','联合国公布AI咨询机构成员名单，列入Mira Murati及其研究、产品与安全管理履历。',['Un','UnMembers'],2,'加入联合国AI咨询机构','国际AI治理任命是重要社会职责，独立于企业技术任职。',[]],
 ['wsj-sora','2024-03-13','接受华尔街日报专访介绍Sora','Joanna Stern刊出与Mira Murati的原始视频访谈，讨论Sora及训练数据透明度。',['Wsj'],0,false,'访谈讨论能力和争议，不能仅因受追问就判作确定职业失败。',['openai']],
 ['x4-keynote','2024-05-01','在X4大会对谈大语言模型发展','Mira Murati与Gurdeep Pall在盐湖城X4首日活动对谈模型发展。',['X4','X4Live'],1,false,'官方日程与现场原创报道共同支持本人参与及日期，属于普通公开交流。',[]],
 ['dartmouth-ai','2024-06-08','回母校讨论更安全的人工智能','在达特茅斯工程学院AI Everywhere活动与Jeffrey Blackburn对谈。',['DartmouthTalk'],1,false,'母校公开交流为普通正面贡献；使用活动周六日期而非6月10日报道日。',['dartmouth']],
 ['honorary-doctor','2024-06-09','获达特茅斯荣誉科学博士','达特茅斯在毕业典礼授予Mira Murati荣誉科学博士。',['Honor'],2,false,'荣誉学位是个人认可，不冒充通过博士研究取得的学历。',['dartmouth']],
 ['time-ai','2024-09-05','入选时代AI百人名单','TIME发布2024年度AI人物介绍，记录Mira Murati的技术领导工作。',['TimeAi'],1,false,'个人影响力榜单作为普通正面认可，未把评价文章的全部说法转成新增事实。',[]],
 ['wired-new-beginnings','2024-12-03','在WIRED大会讨论离职后的AI方向','与Steven Levy进行New Beginnings对谈，讨论人工智能未来与个人方向。',['WiredLive','WiredVideo'],0,false,'职业转向后的公开思考为中性；采用12月3日活动而非次日视频发布日。',[]],
 ['nvidia-partnership','2026-03-10','与NVIDIA宣布长期算力合作','Mira Murati与黄仁勋在原始合作公告中分别发言，合作面向后续Vera Rubin系统部署。',['Nvidia'],2,'与NVIDIA达成长期算力合作','有本人署名发言的重要基础设施合作；未来部署不能写成当日已交付。',['thinkingmachines','nvidia']],
 ['wired-human-loop','2026-05-15','接受WIRED专访阐述人机协作','WIRED刊出Murati专访，讨论让人保留在AI协作与决策过程中。',['Wired2026'],0,false,'原始采访记录其研究取向，不把技术愿景描述为已经实现的性能。',['thinkingmachines']],
 ['bloomberg-interaction','2026-06-04','在彭博科技大会讨论交互模型','在旧金山Bloomberg Tech大会与Emily Chang对谈人机交互模型。',['Bloomberg','BloombergPhoto'],1,false,'原始活动录像及现场照片共同支持本人参与，不将每个观点单独拆条。',['thinkingmachines']],
 ['dartmouth-ai70','2026-10-29','在AI七十周年会议讨论人的判断','与达特茅斯校长Sian Leah Beilock进行主题对谈，讨论可定制AI和人的自主性。',['Dartmouth70'],1,false,'原始校方活动回顾明确日期和嘉宾，是近期公开学术交流。',['dartmouth','thinkingmachines']],
];
export const events=rows.map(([id,date,title,summary,refs,score,spotlight,reason,relatedOrganizations])=>({
 id:'enr-supplement-mira-'+id,date,precision:date.length===7?'month':'day',lane:'mira',type:['time-next','honorary-doctor','time-ai'].includes(id)?'award':'work',short:title,title,summary,
 sourceIds:refs.map(ref=>'enrSupplementMira'+ref),...(relatedOrganizations.length?{relatedOrganizations}:{}),
 ...(id==='nvidia-partnership'?{people:['mira','jensen'],participants:[{person:'mira',name:'Mira Murati',role:'共同创办人、CEO，合作公告署名发言'},{person:'jensen',name:'Jensen Huang',role:'NVIDIA创办人、CEO，合作公告署名发言'}]}:{}),
 emotion:{polarity:score?'positive':'neutral',intensity:score,reason},spotlight,
}));
// Existing shared occurrences gain an evidenced actor, rather than a duplicate event.
export const updates={
 'altman-leave-2023':{sourceIds:['enrSupplementMiraInterim'],people:['mira'],participants:[{person:'mira',name:'Mira Murati',role:'在同次领导层公告中获任临时CEO'}]},
 gpt4o:{sourceIds:['enrSupplementMiraGpt4o'],people:['mira'],participants:[{person:'mira',name:'Mira Murati',role:'在发布直播中介绍GPT-4o的首席技术官'}]},
};
