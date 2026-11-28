// Primary interview and career-story additions, reviewed 2026-11-27.
// Historical cutoff 2026-11-26; static individually annotated records.
export const sources = {
  "enrLlmResearchDeanShazeer": {
    "title": "Jeff Dean & Noam Shazeer — 25 years at Google: from PageRank to AGI (full original transcript)",
    "url": "https://www.dwarkesh.com/p/jeff-dean-and-noam-shazeer",
    "publisher": "Dwarkesh Podcast / Jeff Dean and Noam Shazeer",
    "access": "page"
  },
  "enrLlmResearchDeanEpi": {
    "title": "The Epi Info Story — CDC original project history",
    "url": "https://stacks.cdc.gov/view/cdc/100200/cdc_100200_DS1.pdf",
    "publisher": "Centers for Disease Control and Prevention",
    "access": "paper"
  },
  "enrLlmResearchDeanWho": {
    "title": "ACM–Infosys Foundation Award 2012 — official background, WHO work 1990–1991",
    "url": "https://awards.acm.org/binaries/content/assets/press_releases/infosys-award-2012.pdf",
    "publisher": "ACM",
    "access": "paper"
  },
  "enrLlmResearchShazeerImo": {
    "title": "1994 International Mathematical Olympiad — official USA results",
    "url": "https://imo-official.com/country_individual_r.aspx?code=USA&column=p4&gender=hide&nameform=eastern&order=desc",
    "publisher": "International Mathematical Olympiad",
    "access": "index"
  },
  "enrLlmResearchShazeerCongress": {
    "title": "Congressional Record: Massachusetts Students Win World Math Title (1994-07-20)",
    "url": "https://www.govinfo.gov/content/pkg/CREC-1994-07-20/html/CREC-1994-07-20-pt1-PgS31.htm",
    "publisher": "United States Congressional Record",
    "access": "page"
  },
  "enrLlmResearchVaswaniUsc": {
    "title": "USC Alumni Paved Path for ChatGPT — original interviews with Vaswani, Parmar, and advisers",
    "url": "https://viterbischool.usc.edu/news/2023/03/attention-is-all-you-need-usc-alumni-paved-path-for-chatgpt/",
    "publisher": "USC Viterbi School of Engineering",
    "access": "page"
  },
  "enrLlmResearchDevlinAcl": {
    "title": "Jacob Devlin wins ACL Best Paper Award — original university notice",
    "url": "https://www.cs.umd.edu/article/2014/06/jacob-devlin-wins-acl-best-paper-award",
    "publisher": "University of Maryland Department of Computer Science",
    "access": "page"
  },
  "enrLlmResearchWeiDartmouth": {
    "title": "Three Undergraduates Win National Scholarships — Jason Wei ’20 original interview",
    "url": "https://home.dartmouth.edu/news/2019/05/three-undergraduates-win-national-scholarships",
    "publisher": "Dartmouth College",
    "access": "page"
  },
  "enrLlmResearchWeiCv": {
    "title": "Jason Wei — author’s CV (2024 snapshot linked from personal site)",
    "url": "https://static1.squarespace.com/static/633a6c0dd119b45af0d898c2/t/661c2cb04ffa867ad774979d/1713122480360/Jason_Wei___CV.pdf",
    "publisher": "Jason Wei",
    "access": "paper"
  },
  "enrLlmResearchWeiCv2021": {
    "title": "Jason Wei — 2021 author CV, Dartmouth 2016–2020 and permanent research role",
    "url": "https://jasonwei20.github.io/files/2021_phd_apps_cv.pdf",
    "publisher": "Jason Wei",
    "access": "paper"
  },
  "enrLlmResearchQuocHomepage": {
    "title": "Quoc V. Le — Stanford-hosted personal research homepage",
    "url": "https://ai.stanford.edu/~quocle/",
    "publisher": "Quoc V. Le / Stanford University",
    "access": "page"
  },
  "enrLlmResearchHassabisInterview": {
    "title": "Demis Hassabis — Academy of Achievement original long interview (2018-03-05) and official profile",
    "url": "https://achievement.org/achiever/demis-hassabis-ph-d/",
    "publisher": "American Academy of Achievement / Demis Hassabis",
    "access": "page"
  },
  "enrLlmResearchSilverCareer": {
    "title": "Career pathway tracker 2024 — David Silver case study, University Research Fellow 2011–2016",
    "url": "https://royalsociety.org/-/media/grants/career-pathway-tracker/career-pathway-tracker-2024.pdf",
    "publisher": "The Royal Society",
    "access": "paper"
  },
  "enrLlmResearchJumperMarshall": {
    "title": "Vanderbilt student wins Marshall Scholarship; John Jumper will study physics at the University of Cambridge",
    "url": "https://news.vanderbilt.edu/2006/11/17/vanderbilt-student-wins-marshall-scholarship-john-jumper-will-study-physics-at-the-university-of-cambridge-58821/",
    "publisher": "Vanderbilt University",
    "access": "page"
  },
  "enrLlmResearchJumperPodcast": {
    "title": "John Jumper — Nobel Prize Conversations (original transcript, 2025-06-19)",
    "url": "https://www.nobelprize.org/prizes/chemistry/2024/jumper/podcast/",
    "publisher": "Nobel Prize Outreach / John Jumper",
    "access": "page"
  },
  "enrLlmResearchGoodfellowInterview": {
    "title": "Ian Goodfellow: A Man, A Plan, A GAN — original interview (2020-09-30)",
    "url": "https://www.deeplearning.ai/the-batch/ian-goodfellow-a-man-a-plan-a-gan",
    "publisher": "DeepLearning.AI / Ian Goodfellow",
    "access": "page"
  }
};

export const events = [
  {
    "id": "enr-llmresearch-dean-enter",
    "date": "1985-03",
    "precision": "month",
    "lane": "jeff",
    "type": "product",
    "short": "编写流行病数据录入程序",
    "title": "Jeff Dean 高中时编写 ENTER，走入公共卫生软件开发",
    "summary": "CDC原始项目史记载，他不满足于实习中给打印机添纸，经父亲提供需求，于1985年3月用Turbo Pascal编写流行病学数据录入程序ENTER。后来与Tony Burton等合作的程序发展成为Epi Info的一部分；不是把整个公共卫生系统归为一人创造。",
    "sourceIds": [
      "enrLlmResearchDeanEpi"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "从机械性实习转向解决真实公共卫生问题，是早期工程生涯的重要起点。"
    },
    "spotlight": "高中生写出公共卫生工具"
  },
  {
    "id": "enr-llmresearch-dean-parallel-thesis",
    "date": "1990",
    "precision": "year",
    "lane": "jeff",
    "type": "research",
    "short": "尝试并行训练神经网络",
    "title": "Jeff Dean 在本科项目中实现模型并行与数据并行",
    "summary": "Dean在原始长访谈13:13起回忆，1990年荣誉毕业项目在32处理器超立方体机器上比较两种反向传播并行方案。他原以为这些算力已足够解决大问题，后来才看到现实任务还需要巨大规模增长；这早于其Google时期。",
    "sourceIds": [
      "enrLlmResearchDeanShazeer"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "本科阶段已把并行计算与神经网络结合，为后续研究形成技术线索。"
    },
    "spotlight": false,
    "relatedOrganizations": [
      "umn"
    ]
  },
  {
    "id": "enr-llmresearch-dean-who",
    "date": "1990",
    "precision": "year",
    "lane": "jeff",
    "type": "work",
    "short": "为世卫组织建模疫情",
    "title": "Jeff Dean 为 WHO 全球艾滋病项目开发统计与预测软件",
    "summary": "ACM官方履历确认1990年至1991年，他为世界卫生组织全球艾滋病项目开发用于HIV疫情统计建模、预测与分析的软件。这里记录这段工作起始年，不将整个项目写成其个人创办。",
    "sourceIds": [
      "enrLlmResearchDeanWho"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 1,
      "reason": "把计算能力投入真实公共卫生分析，形成有社会用途的早期工程实践。"
    },
    "spotlight": false
  },
  {
    "id": "enr-llmresearch-dean-translation",
    "date": "2007",
    "precision": "year",
    "lane": "jeff",
    "type": "research",
    "short": "加速机器翻译系统",
    "title": "Jeff Dean 帮助把研究级翻译模型改造成可快速响应的系统",
    "summary": "原始访谈15:15至18:00回忆，Franz Och团队赢得评测后仍受磁盘访问拖累。Dean与团队花数月把N元语法统计压缩到200台机器内存并批量查询；按本人回忆，单句耗时从约12小时降到约100毫秒。这里是其对特定系统的回忆，不是所有翻译任务的通用测速。",
    "sourceIds": [
      "enrLlmResearchDeanShazeer"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "跨越优秀研究结果与实际服务延迟之间的工程障碍。"
    },
    "spotlight": "把隔夜翻译压到毫秒",
    "relatedOrganizations": [
      "google"
    ]
  },
  {
    "id": "enr-llmresearch-noam-imo",
    "date": "1994-07",
    "precision": "month",
    "lane": "noam",
    "type": "award",
    "short": "夺得满分数学奥赛金牌",
    "title": "Noam Shazeer 以42分满分获得1994年国际数学奥林匹克金牌",
    "summary": "IMO官方成绩列出六道题均为7分、总分42分；同届美国队六人均满分。国会原始记录确认该届在香港举办并表彰其成绩。保留比赛月份，不把7月20日的国会表彰日当成夺牌日。",
    "sourceIds": [
      "enrLlmResearchShazeerImo",
      "enrLlmResearchShazeerCongress"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "以最高成绩获得国际数学竞赛认可，是投身计算研究前的重要经历。"
    },
    "spotlight": "满分夺得数学奥赛金牌"
  },
  {
    "id": "enr-llmresearch-noam-google-first",
    "date": "2000",
    "precision": "year",
    "lane": "noam",
    "type": "work",
    "short": "首次加入 Google",
    "title": "Noam Shazeer 离开研究生轨道，加入仍在快速成长的 Google",
    "summary": "Shazeer在原始访谈2:53起回忆，1999年招聘会曾误以为Google已是大公司，2000年才投递简历并在年底加入；Jeff Dean成为其导师。他当时希望通过创业公司工作积累条件，日后长期研究AI。只保留原文明确的年份，不把导师相识再拆一条。",
    "sourceIds": [
      "enrLlmResearchDeanShazeer"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "从研究生经历走入早期Google，确立长期AI研究的职业起点。"
    },
    "spotlight": "加入早期 Google",
    "relatedOrganizations": [
      "google"
    ],
    "people": [
      "noam",
      "jeff"
    ]
  },
  {
    "id": "enr-llmresearch-noam-spelling",
    "date": "2001",
    "precision": "year",
    "lane": "noam",
    "type": "product",
    "short": "构建语言模型拼写纠错",
    "title": "Noam Shazeer 用语言模型改进 Google 搜索拼写纠错",
    "summary": "在双方原始访谈19:36至20:04，Shazeer和Dean回忆单机内存中的语言模型纠错系统；Dean明确定位在2001年，并描述公司内部试用能处理严重拼错的多词搜索。记录实际早期产品研究，不把它误说成Gmail功能。",
    "sourceIds": [
      "enrLlmResearchDeanShazeer"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "把语言模型用于真实搜索输入，突破普通人工词典对网页查询的限制。"
    },
    "spotlight": false,
    "relatedOrganizations": [
      "google"
    ]
  },
  {
    "id": "enr-llmresearch-noam-brain-return",
    "date": "2012",
    "precision": "year",
    "lane": "noam",
    "type": "work",
    "short": "重返 Google 并加入 Brain",
    "title": "Noam Shazeer 重返 Google，并加入 Google Brain 研究深度学习",
    "summary": "Shazeer在原始访谈9:25至10:05明确说，曾离开Google数年，去公司与妻子午餐时恰与Jeff Dean及早期Brain团队同桌，随后于2012年重返Google并加入Brain。这里是回到公司后进入新团队，不暗示他此前已在2011年才成立的Brain；未确定起止日期的离职空档不另造节点。",
    "sourceIds": [
      "enrLlmResearchDeanShazeer"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "偶然会面促成研究方向与职业轨道的重要回归。"
    },
    "spotlight": "一顿午餐，回到 Brain",
    "relatedOrganizations": [
      "google"
    ],
    "people": [
      "noam",
      "jeff"
    ]
  },
  {
    "id": "enr-llmresearch-vaswani-papua",
    "date": "2012",
    "precision": "year",
    "lane": "ashish",
    "type": "research",
    "short": "参与濒危语言记录",
    "title": "Ashish Vaswani 赴巴布亚新几内亚，用 NLP 支持濒危语言记录",
    "summary": "USC原始校友访谈及导师提供的现场照片明确记载2012年Vaswani参与记录濒危语言的自然语言处理项目。这里补充其Transformer之前的语言研究经历，不推定具体旅行月份或未列名的语言。",
    "sourceIds": [
      "enrLlmResearchVaswaniUsc"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 1,
      "reason": "把语言处理研究用于真实语言保存，展示其研究问题的早期来源。"
    },
    "spotlight": false,
    "relatedOrganizations": [
      "usc"
    ]
  },
  {
    "id": "enr-llmresearch-vaswani-google",
    "date": "2016",
    "precision": "year",
    "lane": "ashish",
    "type": "work",
    "short": "加入 Google Brain",
    "title": "Ashish Vaswani 在 USC 研究后加入 Google Brain",
    "summary": "USC对Vaswani和导师的原始采访明确记载其2016年加入Google Brain担任研究科学家。其本人回忆，当时追求能在不同模态之间交换信息的统一模型；Transformer发表另有既存节点，不在此重复造论文事件。",
    "sourceIds": [
      "enrLlmResearchVaswaniUsc"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "进入大规模神经网络研究团队，为随后Transformer合作提供环境。"
    },
    "spotlight": false,
    "relatedOrganizations": [
      "google"
    ]
  },
  {
    "id": "enr-llmresearch-devlin-acl-award",
    "date": "2014-06",
    "precision": "month",
    "lane": "devlin",
    "type": "award",
    "short": "获 ACL 最佳长论文奖",
    "title": "Jacob Devlin 与合作者获2014年 ACL 最佳长论文奖",
    "summary": "UMD计算机系原始公告确认，Devlin等人的统计机器翻译神经联合模型工作获ACL 2014最佳长论文奖，并明确其当时任职BBN。这里保留奖项发生月份；6月26日是学校公告日，不冒充准确颁奖日，论文发表本身已有原始记录。",
    "sourceIds": [
      "enrLlmResearchDevlinAcl"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "早期机器翻译研究获得领域主要会议认可，是BERT之前的重要研究阶段。"
    },
    "spotlight": "在 BERT 之前获得 ACL 奖"
  },
  {
    "id": "enr-llmresearch-wei-ml-pivot",
    "date": "2017",
    "precision": "year",
    "lane": "jasonwei",
    "type": "work",
    "short": "从投行志向转向机器学习",
    "title": "Jason Wei 在首次暑期实习中发现机器学习，改变职业方向",
    "summary": "Dartmouth原始采访中，Wei回忆大一暑期在Protago Labs实习，原想做投资银行，接触机器学习后决定长期从事研究。本人CV确认2016至2020年就读Dartmouth，因此首年暑期定位为2017年；保留年精度。",
    "sourceIds": [
      "enrLlmResearchWeiDartmouth",
      "enrLlmResearchWeiCv2021"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "首次真实AI实践改变了原先的职业计划。"
    },
    "spotlight": "从投行志向转向 AI"
  },
  {
    "id": "enr-llmresearch-wei-goldwater",
    "date": "2019",
    "precision": "year",
    "lane": "jasonwei",
    "type": "award",
    "short": "获得 Goldwater 奖学金",
    "title": "Jason Wei 以机器学习研究获得 Goldwater 奖学金",
    "summary": "Dartmouth于2019年5月17日的原始校方公告将其列为Jason Wei ’20、计算机科学专业，并明确因机器学习研究获得该年度Goldwater奖学金。不是另一个同名学生，也没有把公告日强作遴选日。",
    "sourceIds": [
      "enrLlmResearchWeiDartmouth"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "本科机器学习研究获得国家级研究奖学金认可。"
    },
    "spotlight": false,
    "relatedOrganizations": [
      "dartmouth"
    ]
  },
  {
    "id": "enr-llmresearch-wei-permanent-role",
    "date": "2021-12",
    "precision": "month",
    "lane": "jasonwei",
    "type": "work",
    "short": "从驻留转入长期研究岗位",
    "title": "Jason Wei 结束 Google AI Residency，转任研究工程师",
    "summary": "本人CV分别列出AI Resident为2020年10月至2021年12月，Research Engineer为2021年12月至2022年6月。这里依据职务履历确认转任月份，不把搬往Mountain View的月份当成聘用月份。后续数月晋升不再拆成多个相似节点。",
    "sourceIds": [
      "enrLlmResearchWeiCv",
      "enrLlmResearchWeiCv2021"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "从限期驻留研究进入长期研究岗位，形成重要职业稳定点。"
    },
    "spotlight": "驻留研究走向长期岗位",
    "relatedOrganizations": [
      "google"
    ]
  },
  {
    "id": "enr-llmresearch-quoc-google",
    "date": "2013",
    "precision": "year",
    "lane": "quoc",
    "type": "work",
    "short": "转任 Google 研究科学家",
    "title": "Quoc Le 在斯坦福研究后成为 Google 研究科学家",
    "summary": "其Stanford托管的本人主页明确列出Current (2013–Present): Research Scientist, Google，过去身份为Andrew Ng指导的博士生。这里记录正式研究职务起始年，不推定此前实习开始日，也不据此重写学位授予年份。",
    "sourceIds": [
      "enrLlmResearchQuocHomepage"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "从博士研究进入产业研究职位，承接大规模深度学习方向。"
    },
    "spotlight": false,
    "relatedOrganizations": [
      "google"
    ]
  },
  {
    "id": "enr-llmresearch-demis-lionhead",
    "date": "1997",
    "precision": "year",
    "lane": "demis",
    "type": "work",
    "short": "加入 Lionhead 开发游戏 AI",
    "title": "Demis Hassabis 在剑桥毕业后加入 Lionhead Studios",
    "summary": "Academy of Achievement原始长访谈所附官方履历明确：1997年毕业后进入新成立的Lionhead，担任《Black & White》主要程序开发角色。作品2001年发行不等于他在2001年才加入；只记录1997年的职业转变。",
    "sourceIds": [
      "enrLlmResearchHassabisInterview"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 1,
      "reason": "把计算机训练与游戏智能工程结合，积累后续AI创业之前的工程经验。"
    },
    "spotlight": false
  },
  {
    "id": "enr-llmresearch-demis-neuroscience-turn",
    "date": "2005",
    "precision": "year",
    "lane": "demis",
    "type": "work",
    "short": "结束游戏创业，转向脑科学",
    "title": "Demis Hassabis 出售 Elixir 游戏技术后转入认知神经科学",
    "summary": "其原始长访谈所附官方履历记载：2005年出售相关游戏知识产权与技术、结束Elixir Studios，随后到UCL研究认知神经科学，试图通过理解人脑推进AI。这里合并一段职业转折，不把公司结束与入学拆成两个同次换轨节点，也不擅称企业破产。",
    "sourceIds": [
      "enrLlmResearchHassabisInterview"
    ],
    "emotion": {
      "polarity": "neutral",
      "intensity": 0,
      "reason": "记录主动结束游戏创业并转向新的科学训练，不能仅凭行业变化判作成功或失败。"
    },
    "spotlight": "从游戏创业转向脑科学",
    "relatedOrganizations": [
      "ucl"
    ]
  },
  {
    "id": "enr-llmresearch-silver-research-return",
    "date": "2004",
    "precision": "year",
    "lane": "dsilver",
    "type": "education",
    "short": "离开游戏公司研究强化学习",
    "title": "David Silver 离开 Elixir，赴阿尔伯塔大学研究强化学习",
    "summary": "皇家学会对其本人研究生涯的原始案例确认：2004年离开Elixir，进入University of Alberta攻读博士，开始发展用于围棋的学习算法。2009年毕业已有旧节点；此处记录回到学界的方向选择，不再重建毕业事实。",
    "sourceIds": [
      "enrLlmResearchSilverCareer"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "从游戏开发转向强化学习基础研究，构成AlphaGo之前的核心生涯转折。"
    },
    "spotlight": "从游戏开发走向强化学习"
  },
  {
    "id": "enr-llmresearch-jumper-marshall",
    "date": "2006-11",
    "precision": "month",
    "lane": "jumper",
    "type": "award",
    "short": "获得 Marshall 留学奖学金",
    "title": "John Jumper 获 Marshall 奖学金，准备赴英国研究理论物理",
    "summary": "Vanderbilt于2006年11月17日的原始公告确认其获Marshall Scholarship、拟赴Cambridge研究理论凝聚态物理。当时仍是本科高年级学生；奖学金获选不等于已经获得剑桥博士学位，其后来改变研究方向另见旧节点。",
    "sourceIds": [
      "enrLlmResearchJumperMarshall"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "在原先物理研究志向上获得重要海外研究机会。"
    },
    "spotlight": "获得赴英研究机会"
  }
];

export const updates = {
  "silver-elixir": {
    "date": "1998",
    "precision": "year",
    "short": "联合创办 Elixir 游戏工作室",
    "title": "David Silver 与 Demis Hassabis 联合创办 Elixir Studios",
    "summary": "皇家学会原始职业案例明确Elixir Studios于1998年创办，Silver为共同创办人；Hassabis官方访谈履历同样给出1998年。旧1997年是剑桥毕业／Hassabis加入Lionhead阶段，不应提前写成已在尚未创办的Elixir开发游戏。",
    "sourceIds": [
      "enrLlmResearchSilverCareer",
      "enrLlmResearchHassabisInterview"
    ],
    "people": [
      "dsilver",
      "demis"
    ],
    "dateEvidence": {
      "kind": "verified",
      "originalDate": "1997",
      "correction": {"from": "1997", "to": "1998"},
      "basis": "Royal Society职业案例明确共同创办Elixir为1998；Hassabis官方履历交叉确认。1997是毕业后Lionhead阶段，非Elixir成立年。",
      "sourceIds": [
        "enrLlmResearchSilverCareer",
        "enrLlmResearchHassabisInterview"
      ],
      "reviewedOn": "2026-11-27"
    }
  },
  
  "jumper-cambridge-mphil": {
    "title": "John Jumper 离开剑桥物理博士项目，转以 MPhil 结束这段训练",
    "short": "离开物理博士轨道",
    "summary": "Jumper在Nobel原始访谈中回忆，发现理论凝聚态物理方向不适合自己，约读了一年后于2008年离开博士项目，以MPhil结束；他当时把这一选择体验为挫败。不是已获物理博士，其后来获诺奖的博士是在芝加哥化学系完成。",
    "sourceIds": [
      "enrLlmResearchJumperPodcast"
    ],
    "emotion": {
      "polarity": "negative",
      "intensity": 2,
      "reason": "本人明确回忆为原定学术道路上的挫败，并结束既定博士计划；MPhil作为退出后的学位结果保留。"
    },
    "spotlight": "离开物理博士轨道"
  },
  "jumper-deshaw": {
    "sourceIds": [
      "enrLlmResearchJumperPodcast"
    ],
    "summary": "离开剑桥物理博士项目后，2008年金融危机中Jumper尝试申请量化职位；D. E. Shaw将他转介到从事蛋白质模拟和专用计算芯片的研究团队。他在Nobel原始访谈中把这次偶然转介描述为进入蛋白质与生物研究的起点。"
  },
  "jumper-chicago": {
    "title": "John Jumper 错过物理申请截止后，转入芝加哥大学化学博士项目",
    "short": "意外转读化学博士",
    "summary": "2011年，他与妻子希望在同一城市读博，却因误以为截止在午夜而错过芝加哥物理申请。Nobel原始访谈回忆，同事Albert Pan引荐化学教授，院系临时重新开放申请并录取；计算资源减少也促使其从大规模模拟转向算法和机器学习。该故事补进既有入学节点，不以2025年访谈发布日期重建历史事件。",
    "sourceIds": [
      "enrLlmResearchJumperPodcast"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "错过原计划后获得跨学科读博机会，开启其蛋白质与AI研究的重要换轨。"
    },
    "spotlight": "错过物理申请，转向化学"
  },
  "enr-western-jumper-lead": {
    "date": "2018-12",
    "precision": "month",
    "summary": "Jumper在Nobel原始访谈中回忆，2018年12月CASP13坎昆会议期间，Hassabis和Cory电话提出扩大项目并由他单独负责。他随后在返程飞机上列研究思路与招人计划。本人说约在12月5日前后，因此只细化到月份，不伪造准确日。",
    "sourceIds": [
      "enrLlmResearchJumperPodcast"
    ],
    "people": [
      "jumper",
      "demis"
    ],
    "dateEvidence": {
      "kind": "verified",
      "originalDate": "2018",
      "basis": "Nobel Prize Conversations原始逐字稿由Jumper定位为2018年CASP会议、约December 5；采用月精度，不采用不确定的具体日。",
      "sourceIds": [
        "enrLlmResearchJumperPodcast"
      ],
      "reviewedOn": "2026-11-27"
    }
  }
};

export const positionUpdates = [
  {
    "person": "dsilver",
    "org": "elixir",
    "changes": {
      "start": "1998",
      "role": "共同创办人（1998年共同创办，2004年离开并赴阿尔伯塔大学攻读博士）",
      "sourceIds": [
        "enrLlmResearchSilverCareer",
        "enrLlmResearchHassabisInterview"
      ]
    }
  },
  {
    "person": "noam",
    "org": "google",
    "changes": {
      "start": "2012",
      "role": "2012年回归Google后研究Brain、稀疏混合专家、Transformer与T5；2000年首次入职及2001年工作另有事件，离职年月未证，不将2000–2021画成连续任职区间",
      "sourceIds": [
        "enrLlmResearchDeanShazeer"
      ]
    }
  }
];
