# LLM 技术人物生涯故事补查：西方组

核读：2026-11-27。事实截止：2026-11-26。本批只编辑 `llm-western-stories.mjs` 和本说明；不改公共 index、catalog、审阅指纹或其他任务文件，不提交或发布。

最终新增 **25 条事件**，另 **7 个既有事件 updates、2 个 positionUpdates、35 个来源条目**。八位人物均有新事实，同时优先把访谈中的旧事补回原节点，没有新增论文记录。来源文字分别核读；`access:index` 两项明确列于下面，其余为可读原始网页、机构文书、本人仓库或官方 API。

## 排重和边界

开始工作时已列出 `catalog-facts.mjs` 全量八人的个人、people 及参与者记录，检索全部机构事件，特别排除既有 AlexNet、Seq2Seq、GPT、RLHF、DCGAN、Whisper、CLIP 等论文。之后共享模块被其他聊天同步编辑，最终结构验证使用已冻结 `data/ai-almanac.json`，未尝试修复或回滚共享代码。

两条原拟新增的回顾节点在终审中取消：

- **Schulman 转向 LLM**：本人只明确说是 GPT-3 之后，未直接给年份。因此没有把 GPT-3 的2020年冒充其转向年份。将这段背景及2022年的实际开发过程补入旧 `chatgpt` 节点。
- **Ilya 拒绝 Meta 收购及 SSI 研究路线**：未核到拒绝收购的实际月日；同场长访谈不拆多个观点事件。合并进旧 `ssi-ceo` 的后续背景，并明确回顾发生在2025年11月。

出生、移民年龄、未给年份的童年故事，以及无法核准实际时间的普通讲话不新增。没有凭 CEO／CTO 头衔给人物自动关联所有公司产品。

## 逐条证据定位

### Ilya Sutskever：6 条新事件，2 条旧节点补充

| ID 后缀 | 日期 | 原始证据位置及日期决定 |
| --- | --- | --- |
| `ilya-open-university` | 2000年 | [以色列开放大学荣誉名单](https://www.openu.ac.il/en/about/honorary/pages/2025.aspx)，Dr. Ilya Sutskever 节第二段明确学习区间2000–2003。按实际学习开始年，未用2025年传记发布日。 |
| `ilya-royal-society` | 2022年 | [英国皇家学会选举证书目录 EC/2022/45](https://catalogues.royalsociety.org/calmview/Record.aspx?id=EC%2F2022%2F45&src=CalmView.Catalog)，Title/Date/Description 明确2022年选举及2022-04-21证书。**只读到官方目录索引，直接页面403且证书本体封闭，标 `access:index`**；保留年精度，不把证书日期冒充典礼日。 |
| `ilya-superalignment` | 2023-07-05 | [OpenAI 原始联合署名公告](https://openai.com/index/introducing-superalignment/)，页首日期；The new team 段明确成为核心研究重心，Ilya 与 Jan Leike 共同领导。研发计划目标不写成已解决对齐。 |
| `ilya-seq2seq-time-award` | 2024-11-27 | [NeurIPS 原始获奖公告](https://blog.neurips.cc/2024/11/27/announcing-the-neurips-2024-test-of-time-paper-awards/)，获奖名单及页尾12月13日展示安排。日期为获奖公告，标题明确“获宣布颁授”；只录Seq2Seq三人共同获奖，未重建2014论文。Quoc Le 建人物关联，Oriol Vinyals 仅纯文字参与者。 |
| `ilya-open-university-honor` | 2025-05 | 开放大学同页首段明确五月授予仪式，Ilya专节列名。保留月精度；未把六月影片上传或十月美国晚宴改写为授予日。 |
| `ilya-toronto-honor` | 2025-06-06 | [多大当日公告](https://web.cs.toronto.edu/news-events/news/ilya-sutskever-a-leader-in-ai-and-its-responsible-development-receives-u-of-t-honorary-degree)，日期及正文说明当日授予 Doctor of Science, honoris causa。没有与以色列开放大学荣誉合并。 |

旧 `ilya-openai` 补 [2022母校原始采访](https://magazine.utoronto.ca/people/alumni-donors/heard-it-through-the-ai-openai-ilya-sutskever/)中2015年晚宴及两天后邮件决定参与的段落。晚宴是同次创办过程，未单拆“与几位创办人吃饭”的卡点。

旧 `ssi-ceo` 补 [Dwarkesh 2025原始长访谈](https://www.dwarkesh.com/p/ilya-sutskever-2) **01:18:13–01:20:49**：SSI研究优先路线，以及本人回顾拒绝Meta提议。引用定位词 **“age of research”**；未把访谈日变成CEO开始日、技术成果日或拒绝收购日。

### Andrej Karpathy：6 条新事件，1 条旧节点补充

| ID 后缀 | 日期 | 原始证据位置及日期决定 |
| --- | --- | --- |
| `karpathy-human-imagenet` | 2014年 | [本人实验回顾](https://karpathy.github.io/2014/09/02/what-i-learned-from-competing-against-a-convnet-on-imagenet/)，人类标注过程及5.1%段落。文章9月2日回顾约一周实验，不能确认实验全发生在9月，故**只保留年精度**。本条是本人完成基线实验，非重建ImageNet综述论文。 |
| `karpathy-rnn-teaching` | 2015-05-21 | [本人长教程](https://karpathy.github.io/2015/05/21/rnn-effectiveness/)，文章日期、字符级生成实验及char-rnn实现。记教学材料公开，非另一篇RNN可视化论文。 |
| `karpathy-software2` | 2017-11-11 | [本人署名 Software2.0](https://karpathy.medium.com/software-2-0-a64152b37c35)，日期及首节／Programming in the2.0 stack。记公开提出编程范式，不指称该日发明全部神经网络训练。 |
| `karpathy-zero-hero` | 2022年 | [本人原始课程仓库](https://github.com/karpathy/nn-zero-to-hero)README开头及micrograd首讲；[官方API](https://api.github.com/repos/karpathy/nn-zero-to-hero)确认仓库创建2022-09-08。课程影片与仓库可能先后不同，只取年份，不宣称9月8日是首讲。 |
| `karpathy-nanogpt` | 2022-12 | [原始仓库](https://github.com/karpathy/nanoGPT)README项目目标；[API](https://api.github.com/repos/karpathy/nanoGPT) `created_at=2022-12-28T00:51:12Z`。标题用“建立仓库”，未用仓库创建日期冒充正式版本发布日或2023年的广泛推广时间。 |
| `karpathy-llmc` | 2024-04 | [本人原始C/CUDA仓库](https://github.com/karpathy/llm.c)README；[API](https://api.github.com/repos/karpathy/llm.c) `created_at=2024-04-08T16:58:11Z`。同样只记建立代表性代码仓库月份，不把后来性能改进追溯为首日成果。 |

三个GitHub API响应已实际联网读取，保存 `/tmp/aimap-llmwest-stories/{nanogpt,llm-c,zerohero}.json`。网页工具无法打开API不等于未取到响应，CLI原始JSON可核。

旧 `karpathy-return` 补 [本人第一人称履历](https://karpathy.ai/) **2023–2024** 段：确实组建中期训练及合成数据团队。不是把OpenAI当年所有发布自动挂给他。

### Dario Amodei：5 条新事件

| ID 后缀 | 日期 | 原始证据位置及日期决定 |
| --- | --- | --- |
| `dario-baidu` | 2014年 | [Lex #452 原始逐字稿](https://lexfridman.com/dario-amodei-transcript/) **00:03:22–00:05:28**：本人明确 late2014 在Andrew Ng的百度团队开始AI工作。只保留年精度，“late”不强行转换为12月。不同于2015年DeepSpeech2论文或后来Google任职。 |
| `dario-senate` | 2023-07-25 | [美国政府听证全文](https://www.govinfo.gov/content/pkg/CHRG-118shrg53503/html/CHRG-118shrg53503.htm)，开篇听证日期、印刷第6–8页 Amodei 口头证词，特别三类建议。听证发生于2023年，印刷册2024年不改变事件日。 |
| `dario-loving-grace` | 2024-10 | [本人原文](https://darioamodei.com/essay/machines-of-loving-grace)，页首October2024及Introduction。其社会收益论证是条件性愿景，标中性，不写成医疗突破已发生。 |
| `dario-interpretability` | 2025-04 | [本人原文](https://darioamodei.com/post/the-urgency-of-interpretability)，页首April2025及首段研究重心说明。记录本人解释性研究倡议，未把警示判成其事业负面。 |
| `dario-adolescence` | 2026-01 | [本人原文](https://darioamodei.com/essay/the-adolescence-of-technology)，页首January2026及Introduction的三点方法。没有依据新闻转载的某日强行细化。 |

### John Schulman：2 条新事件，1 条旧节点补充

- `schulman-alumni-award`：**2025年**，授奖方[计算机科学杰出校友目录](https://eecs.berkeley.edu/people/alumni/cs-distinguished-alumni/)2025栏明确列名。目录没有本奖精确颁授日，也无法证明其与5月24日毕业演讲同场。两项有独立性质和来源，保留年度荣誉与实际演讲两节点，并明确授奖时间未知；不声称二者在不同日。
- `schulman-commencement`：**2025-05-24**，[校方节目单](https://engineering.berkeley.edu/wp-content/uploads/2025/05/2025_Commencement_web.pdf)印刷第18页列日程与本人主旨演讲；[校方事后回顾](https://engineering.berkeley.edu/news/2025/05/berkeley-engineering-celebrates-class-of-2025/)的博士典礼照片／讲话引文证实实际出席。5月27日是报道日期。
- 旧 `chatgpt`：补 [Dwarkesh 原始访谈](https://www.dwarkesh.com/p/john-schulman) **00:39:45章节**，尤其正文从GPT-3之后转向至2022年对话助手开发、混合指令与对话数据的过程。没有新建“2024年接受采访”节点，也没有把“GPT-3后”武断定为2020年。

### Greg Brockman：1 条新事件，1 条共享节点补充

- `greg-ted`：**2023-04**，[TED原始页面](https://www.ted.com/talks/greg_brockman_the_inside_story_of_chatgpt_s_astonishing_potential/cTed)标明TED2023／April2023、本人现场演示未公开插件及Chris Anderson对谈。保留拍摄月份，不用YouTube4月20日上传日冒充演讲日。
- 旧 `gpt4`：补[OpenAI原始开发者直播页](https://www.youtube.com/watch?v=outcGtbnMuQ)确认其为演示者（**只核页面标题、发布日期及原始说明，没有观看完整24分钟视频，故标 `access:index`**）。既有GPT-4发布日仍是3月14日，不再创建同场“个人发布GPT-4”的重复事件。

### Mira Murati：2 条新事件，1 条共享节点补充

- `mira-pearson`：**2007年**，[Pearson College UWC 本校校友目录](https://www.pearsoncollege.ca/alumni/)Mira条明确 Year32/2007。只记完成这一学习阶段，未用16岁加减出生年推算入学日期，未声称获大学学位。
- `mira-albanian-academy`：**2024-04**，[科学院四月原始公报](https://akad.gov.al/wp-content/uploads/2024/05/Buletini-prill-2024.pdf)目录及印刷第63页同名专节确认新增 **anëtare e jashtme**。译作“外部成员”，不据此猜国籍；公报月份足够，不从媒体“昨日”推投票日。
- 旧 `gpt4`：补[达特茅斯校方履历](https://ai.dartmouth.edu/people/mira-murati-thayer-12)明确其领导GPT-4开发和发布。该材料是具体贡献陈述，不只CTO头衔；不顺势给她自动补每个OpenAI产品。

### Alec Radford：2 条新事件，2 条旧节点补充，2 条履历日期补丁

核心资料是[本人2016年母校原始采访](https://www.cistercian.org/school/publications/continuum_pdfs/2016FallContinuum.pdf) **Taking Flight，印刷第14–15页／PDF第12–13页**，包含本人和共同创办团队的直接采访。

- `radford-techstars`：**2014-08**，原文明确八月进入Techstars、十一月路演融资。将整段加速过程合为一个节点，未另造路演、融资、搬办公室三条。
- 旧 `radford-indico`：原文2013年春种子支持及公司注册过程，完善原有创办事实，不另建个人获种子融资节点。
- 旧 `radford-openai`：原文明确当年五月**移居旧金山**，前句由本人说明已转为Indico顾问且加入OpenAI；**没有直接说明任职转换月份**。保留同一个双角色转换事件和**2016年精度**，五月只写迁居背景。定位词 **“a role kind of similar to joining a graduate program”**，其动机为继续基础研究，与Indico转向产品路线对照。
- `positionUpdates`：OpenAI start保留2016；Indico一线创业／研发阶段end保留2016，role明确之后继续顾问关系、任职转换月份及顾问结束时间未核准。**该end不是断言彻底离开Indico**。两项没有额外提高任职时间精度，仅补原始来源与职责边界；公共careerChanges保留同ID的2016年日期。
- `radford-talkie`：**2026-04**，[项目原始发布页](https://talkie-lm.com/introducing-talkie)页首与Citation均明确三作者 **Nick Levine、David Duvenaud、Alec Radford**，正文公开模型、后训练检查点与实现。仅写共同推出，不指称单独领导训练。核看项目[原始模型页](https://huggingface.co/talkie-lm/talkie-1930-13b-base)及[代码仓库](https://github.com/talkie-lm/talkie)。**Karpathy与Schulman只出现在Acknowledgements，未当作者关联。** 尚有训练资料时间泄漏限制，未声称模型完全无现代知识。

### Tom Brown：1 条新事件

`brown-g20`：**2026-09-02**，[白宫原始部长会议总结](https://www.whitehouse.gov/releases/2026/09/g20-innovation-ministerial-concludes-with-consensus-statement/)明确Lutnick与Brown对谈；[Reuters现场原始照片说明](https://www.reutersconnect.com/item/g20-innovation-summit-in-north-carolina/dGFnOnJldXRlcnMuY29tLDIwMjY6bmV3c21sX1JDMjFCTkFPQlA0MQ)确认Brown本人该日出席。没有把同场另外几人的独立对谈也归为Brown参与，更未把第三方转录9月4日上传日当成活动日。

Brown的YC访谈已有 `brown-claude-code`，没有重复新增。LinkedLanguage、MoPub、SolidStage等早期经历虽找到转录线索，但未核到足以支持实际年份的新原始资料，本批不录。没有以另一位同名Tom Brown的MIT／商界经历冒充。

## 集成与校验

导出 `sources`、`events`、`updates`、`positionUpdates`。合并updates时，应保留旧people、participants、sourceIds并去重；包括 `radford-openai` 在内均保留既有节点日期，五月迁居不等同任职开始。7个更新ID：

`ilya-openai`、`karpathy-return`、`radford-openai`、`radford-indico`、`gpt4`、`chatgpt`、`ssi-ceo`。

所有新事件显式给出情绪、强度、编辑理由和spotlight。中性强度为0；一般文章、职位转换和政治立场不自动打正负；课程、工程项目和荣誉分别判断。两条节目回顾已收回旧节点，不靠观点数量增加节拍。

本模块只做语法、字段、ID、日期精度、来源、人物／机构与updates目标的独立校验。共享事实构建与审阅指纹由父Agent统一处理；未改其他人的内容。

最终交叉复核：已采纳同组关于Radford迁居月份与任职月份的区分；撤回初稿中的2016-05任职精度。语法及独立结构校验通过，25新事件／35来源／7updates／2positionUpdates已冻结。
