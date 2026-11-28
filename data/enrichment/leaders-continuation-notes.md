# 五位代表性人物的重要漏项续查

复查日：2026-11-27。事实截止：2026-11-26。此次不把“达到30条”视作上限；对已达到目标的 Hinton、LeCun、Bengio、李飞飞、吴恩达继续查代表性奖项、机构建设、公益、创业、实际开源与教育成果。

交付 `leaders-continuation.mjs`：**27条独立事件、32个来源**。共同获奖只建一条、关联真实获奖者，不为每个人复制。新增关联数：Hinton 6、LeCun 5、Bengio 7、李飞飞 6、吴恩达 5；共同公主奖还关联Demis Hassabis，《Deep Learning》教材还关联Ian Goodfellow。没有新增普通论文清单，也没有将创办人所在公司的所有产品都挂到个人身上。

## 查漏结果

| 人物 | 本轮补充重点 |
| --- | --- |
| Hinton | IJCAI卓越研究奖、赫茨伯格金奖、麦克斯韦奖章、本田奖、皇家学会皇家奖章、四人共同获阿斯图里亚斯公主奖 |
| LeCun | NYU数据科学中心创始主任、法兰西学院年度课程、2018年首席科学家角色变化、I-JEPA代码与模型实际开放、共同公主奖 |
| Bengio | Mila研究团队起源、合著教材《Deep Learning》、加拿大官佐勋位、Killam奖、赫茨伯格金奖、首份完整国际AI安全报告、共同公主奖 |
| 李飞飞 | AI4ALL公益组织、Stanford HAI创办领导、国家工程院与国家医学院当选、RAISE-Health、英文原版科学回忆录 |
| 吴恩达 | Google Brain创始负责人、LandingAI、AI Fund、2022机器学习专项课程重构、Amazon董事任职 |

对照当前 `catalog-facts.mjs` 的规范事件及原 `research.mjs` 查重，以上代表性事实原先均未独立收录。查重包含全量原记录而不是只看个人scope，避免因原来缺少人物关联而误建重复事实。现有Turing、Nobel、VinFuture、2025 QEPrize、LawZero、World Labs、DeepLearning.AI创办、2011机器学习MOOC等沿用，未再建相同事件。父任务已补齐QEPrize七位得主，不重复处理。

## 关键日期与角色判断

- Hinton赫茨伯格奖：NSERC官方标为**2010年度**，官方原始新闻稿明确于**2011-02-14**公布并颁奖；事件用2011-02-14，另写`awardYear: 2010`。
- 本田奖采用基金会确认的**2019-11-18典礼**，9月预告不另拆一条。皇家奖章采用多伦多大学的**2022-08-24获奖公告日**，说明不是推定现场颁授日。
- LeCun在NYU CDS的组建／创始主任任期从2012年起，Meta官方人物履历与法兰西学院原始资料一致；中心自述正式成立于2013年。事件明确是**个人组建期任职**，没有改写机构正式成立年。
- 法兰西学院课程用**2016-02-04真实就职演讲日**，不用多年后上传到YouTube的日期。
- LeCun任首席科学家只用官方受邀人物履历明确的**2018年**，没有按媒体报道日猜生效日；职责变化为中性、强度0。
- I-JEPA采用Meta明确说明“当天开放训练代码与模型检查点”的**2023-06-13**，不将愿景介绍、论文首投、代码发布再拆成多个同一成果节点。
- Mila采用机构将历史追溯到1993年的表述，标题写“前身研究团队”，不声称当时已有今天跨大学研究院的规模或法定组织形式。
- 《Deep Learning》出版社列出电子版**2016-11-10**、精装版11月18日；保留最早版本一次，未按版本拆分。三位真实作者在标题中保留，已建档共同作者Ian关联。
- Bengio加拿大勋章用官方**2017-05-11获授日**，区别于2018-05-10典礼。
- 首份完整国际AI安全年度报告用官方**2025-01-29**，区别于2024中期报告；中性、强度0，重大展示与情绪强度独立。
- 李飞飞国家工程院／医学院当选采用学校公告支持的**2020-02／2020-10月份**，不以学校新闻发布日期冒充实际选举完成日。二者为不同学术机构的不同荣誉，不是同奖拆分。
- AI4ALL的正式创办用**2017年**，没有把2015年SAILORS夏校直接写成同一正式组织。HAI及RAISE-Health采用学校真实启动公告日，均有李飞飞明确领导职责。
- LandingAI创办只用公司明确的**2017年**。Amazon履历虽确认CEO从2017年10月起，但不据此把机构创办日擅自细化到10月。
- AI Fund用吴恩达本人**2018-01-30公开成立公告**，不将后来投资组合的成果逐个挂给他。
- 2022机器学习专项课程是三门课重构的实际更新，日期由6月14日官方教务预告次日上线及6月15日官方后续回复支持，区别于2011首次MOOC。
- Amazon董事任命采用官方明确的**2024-04-09生效日**，不采用4月11日公告日；中性、强度0。

## 需父任务处理的既有记录修订

未擅改公共文件或已冻结的 `research.mjs`，以下不是新增事件：

- `enr-research-arxiv-2412-05282` 当前为 `2024-11-05`、标题“共同发布AI安全中期报告”。原[GOV.UK官方新闻稿](https://www.gov.uk/government/news/safety-of-advanced-ai-under-the-spotlight-in-first-ever-independent-international-scientific-report)与[原发布页](https://www.gov.uk/government/publications/international-scientific-report-on-the-safety-of-advanced-ai)均明确 **2024-05-17 首次公开**。建议将原节点改为 `2024-05-17`，补政府原始来源，并把说明改为官方首次发布而非后来arXiv归档日期。不要另外创建同一中期报告的重复节点。

## 独立检查

模块语法与导入通过；27个ID唯一，32个来源均有引用；所有lane、人物及机构ID存在于当前69人／185机构源档案；日期精度与格式一致且不晚于截止日。每条有逐项情绪理由和重大／普通决定，三条中性记录强度均为0。所有新增事实都经过官方机构、主办方、本人或出版方证据核查；此轮是代表性漏项复查，不声称已审尽五位的所有作品与荣誉。

## 逐条证据索引

| 日期 | 主体／事实 | 一手来源 |
| --- | --- | --- |
| 2005 | hinton：Hinton获得2005年IJCAI卓越研究奖（`enr-leaders-extra-hinton-ijcai`） | [IJCAI](https://ijcai.org/awards/) |
| 2011-02-14 | hinton：Hinton获颁2010年度赫茨伯格加拿大科学与工程金奖（`enr-leaders-extra-hinton-herzberg`） | [NSERC](https://nserc-crsng.canada.ca/en/profile/geoffrey-hinton)、[NSERC 官方新闻稿 / GlobeNewswire](https://www.globenewswire.com/news-release/2011/02/14/1354289/0/en/minister-clement-celebrates-canadian-research-excellence.html) |
| 2016 | hinton：Hinton获得2016年IEEE／RSE James Clerk Maxwell金质奖章（`enr-leaders-extra-hinton-maxwell`） | [Geoffrey Hinton / University of Toronto](https://www.cs.toronto.edu/~hinton/pages/awards.html) |
| 2019-11-18 | hinton：Hinton在东京获颁2019年本田奖（`enr-leaders-extra-hinton-honda`） | [Honda Foundation](https://www.hondafoundation.jp/report/index_en/year%3A2019) |
| 2022-08-24 | hinton：多伦多大学公布Hinton获皇家学会皇家奖章（`enr-leaders-extra-hinton-royal-medal`） | [University of Toronto](https://web.cs.toronto.edu/news-events/news/ai-pioneer-geoffrey-hinton-receives-prestigious-royal-medal-from-the-royal-society) |
| 2022-06-15 | hinton：Hinton、LeCun、Bengio与Hassabis共同获2022年阿斯图里亚斯公主科学技术研究奖（`enr-leaders-extra-asturias-ai-pioneers`） | [Fundación Princesa de Asturias](https://www.fpa.es/en/area-of-communication-and-media/press-releases/geoffrey-hinton-yann-lecun-yoshua-bengio-and-demis-hassabis-princess-of-asturias-award-for-technical-and-scientific-research/) |
| 2012 | lecun：LeCun开始担任纽约大学数据科学中心创始主任（`enr-leaders-extra-lecun-nyu-cds`） | [Meta](https://ai.meta.com/people/yann-lecun/)、[NYU Center for Data Science](https://cds.nyu.edu/overview/) |
| 2016-02-04 | lecun：LeCun在法兰西学院发表深度学习年度讲席就职演讲（`enr-leaders-extra-lecun-college-inaugural`） | [Collège de France](https://www.college-de-france.fr/fr/agenda/lecon-inaugurale/apprentissage-profond-une-revolution-en-intelligence-artificielle/apprentissage-profond-une-revolution-en-intelligence-artificielle) |
| 2018 | lecun：LeCun从FAIR创始主任转任Facebook首席AI科学家（`enr-leaders-extra-lecun-chief-scientist`） | [Dartmouth](https://ai.dartmouth.edu/people/yann-lecun) |
| 2023-06-13 | lecun：LeCun等研究者公开I-JEPA模型、训练代码与检查点（`enr-leaders-extra-lecun-ijepa-release`） | [Meta AI](https://ai.meta.com/blog/yann-lecun-ai-model-i-jepa/) |
| 1993 | bengio：Bengio创办后来发展为Mila的机器学习研究团队（`enr-leaders-extra-bengio-mila-origin`） | [Mila](https://mila.quebec/en/prospective-students/student-life-and-resources) |
| 2016-11-10 | bengio：Goodfellow、Bengio与Courville合著出版《Deep Learning》（`enr-leaders-extra-bengio-deep-learning-book`） | [MIT Press](https://mitpress.mit.edu/9780262337373/deep-learning/) |
| 2017-05-11 | bengio：Bengio获授加拿大勋章官佐勋位（`enr-leaders-extra-bengio-order-canada`） | [Governor General of Canada](https://www.gg.ca/en/honours/recipients/146-3280) |
| 2019-04-25 | bengio：Bengio获2019年基拉姆自然科学奖（`enr-leaders-extra-bengio-killam`） | [Canada Council for the Arts](https://canadacouncil.ca/press/2019/04/the-canada-council-for-the-arts-reveals-the-2019-killam-program-winners) |
| 2023-11-01 | bengio：Bengio获2023年赫茨伯格加拿大科学与工程金奖（`enr-leaders-extra-bengio-herzberg`） | [NSERC](https://nserc-crsng.canada.ca/en/news/government-canada-honours-exceptional-scientists-and-engineers) |
| 2025-01-29 | bengio：Bengio主持的首份完整版《国际AI安全报告》发布（`enr-leaders-extra-bengio-ai-safety-report`） | [International AI Safety Report](https://internationalaisafetyreport.org/publication/international-ai-safety-report-2025) |
| 2017 | feifei：李飞飞联合创办非营利AI教育组织AI4ALL（`enr-leaders-extra-feifei-ai4all`） | [AI4ALL](https://ai-4-all.org/about/our-story/)、[Stanford University](https://profiles.stanford.edu/fei-fei-li) |
| 2019-03-18 | feifei：李飞飞与John Etchemendy联合领导新成立的Stanford HAI（`enr-leaders-extra-feifei-hai`） | [Stanford University](https://news.stanford.edu/stories/2019/03/stanford_university_launches_human-centered_ai) |
| 2020-02 | feifei：李飞飞当选2020年美国国家工程院院士（`enr-leaders-extra-feifei-nae`） | [Stanford University](https://news.stanford.edu/stories/2020/02/three-stanford-faculty-elected-national-academy-engineering-2) |
| 2020-10 | feifei：李飞飞当选2020年美国国家医学院院士（`enr-leaders-extra-feifei-nam`） | [Stanford Medicine](https://content.medweb.stanford.edu/news/all-news/2020/10/five-professors-elected-to-national-academy-of-medicine.html) |
| 2023-06-14 | feifei：李飞飞与Lloyd Minor共同启动RAISE-Health负责任医疗AI计划（`enr-leaders-extra-feifei-raise-health`） | [Stanford HAI](https://hai.stanford.edu/news/stanford-medicine-and-stanford-hai-announce-raise-health-responsible-ai-initiative) |
| 2023-11-07 | feifei：李飞飞出版科学回忆录《The Worlds I See》（`enr-leaders-extra-feifei-worlds-book`） | [Macmillan / Flatiron Books](https://academic.macmillan.com/academictrade/9781250897930/theworldsisee/) |
| 2011 | andrew：吴恩达开始担任Google Brain项目创始负责人（`enr-leaders-extra-andrew-google-brain`） | [Amazon](https://www.aboutamazon.com/news/company-news/dr-andrew-ng-joins-amazon-board-of-directors) |
| 2017 | andrew：吴恩达创办面向产业AI的LandingAI（`enr-leaders-extra-andrew-landing`） | [LandingAI](https://landing.ai/leadership/andrew-ng)、[Amazon](https://ir.aboutamazon.com/officers-and-directors/person-details/default.aspx?ItemId=c78449f3-140b-4063-ae83-082339df2265) |
| 2018-01-30 | andrew：吴恩达宣布成立AI Fund创业工作室（`enr-leaders-extra-andrew-ai-fund`） | [Andrew Ng / Medium](https://medium.com/@andrewng/announcing-the-ai-fund-building-transformative-ai-companies-55c008663072) |
| 2022-06-15 | andrew：吴恩达与Stanford Online、DeepLearning.AI推出新版Machine Learning Specialization（`enr-leaders-extra-andrew-ml-specialization`） | [DeepLearning.AI 官方公告](https://community.deeplearning.ai/t/new-machine-learning-specialization-launch-tomorrow/138198)、[DeepLearning.AI](https://www.deeplearning.ai/specializations/machine-learning) |
| 2024-04-09 | andrew：吴恩达加入Amazon董事会（`enr-leaders-extra-andrew-amazon-board`） | [Amazon](https://www.aboutamazon.com/news/company-news/dr-andrew-ng-joins-amazon-board-of-directors) |
