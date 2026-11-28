# Western 补录审阅说明

审阅日期：2026-11-27。资料截止：2026-11-26。只修改 `western.mjs` 和本文；不提交或发布。数据仍由共用 catalog、时光之河与 K 线使用，不另建视图专用经历。

## 本模块交付

新增 **436 条独立记录**，其中 **307 条论文、129 条本人活动或机构节点**；436 个可追溯来源条目。来源条目允许指向同一官方履历：这不代表436个互不重复的网站。每条显式给出情绪、强度、理由和重大／普通决定；只有明确的代表作或转折使用大字。

这是本模块新增关联数，**不是与其他模块去重后的全站覆盖数**：

| 人物 | 新增关联 | 人物 | 新增关联 |
| --- | ---: | --- | ---: |
| Sam Altman | 20 | Ilya Sutskever | 52 |
| Andrej Karpathy | 21 | Demis Hassabis | 55 |
| Dario Amodei | 28 | Greg Brockman | 25 |
| Elon Musk | 19 | John Schulman | 43 |
| Alec Radford | 17 | Tom Brown | 20 |
| David Silver | 67 | John Jumper | 19 |
| Jason Wei | 38 | Lisa Su | 21 |
| Mira Murati | 4 | Jensen Huang | 1 |

Mira 和 Jensen 的非论文补录由父 Agent 接手；这里的 Mira4条是实际共同署名论文，Jensen1条是 Isaac 官方发布明确由其登台介绍。其他组补录的共同论文与机构原文归属也会增加这些人的全站覆盖；最终数量以统一去重报告为准。

本模块新增机构关联：AT&T26、Tesla34、DeepMind11、Anthropic9、OpenAI8、NVIDIA4、Google3、Microsoft1。Meta 的原文核实由 research 组处理，Microsoft/Google/OpenAI 等也有跨组共作论文。不将这些数字误称为各机构的最终总量。

## 证据与去重方法

- 先读 `data/README.md`、冻结的 `baseline.json` 和原855条事件／来源／论文题名；按 arXiv ID、规范题名及明显的同一事实去重。跨组同一论文仍须在最终合并时按来源 URL 合并作者关系。
- 275条新增 arXiv 论文来自原始作者查询的 Atom 元数据：采用 `published` 首版日期，而非最近更新时间。逐条选择主题、翻译为含动词的中文短标题、核对作者与同名风险，不将提交日说成产品上线日。论文元数据不是全部全文的事实审计；没有明确署名单位时，不凭当前任职批量归机构。
- 原始作者查询覆盖 Ilya、Karpathy、Demis、Dario、Greg、Schulman、Radford、Tom Brown、David Silver、Jumper、Jason Wei。以作者原始论文、本人出版列表及官方团队页交叉消歧。排除了 Tom Brown 的电力系统／天体物理同名者、John Schulman 的超流形论文、David H. Silver 的医学／电视论文及无法确认的 Jason Wei 同名论文。单智能体强化学习论文中的 Jie Tang **没有**自动关联为清华唐杰。
- 19条 AT&T 历史自然语言研究逐篇下载 ACL 原始 PDF、读取首页署名与脚注。Yarowsky两篇主单位为 Penn，但脚注明确同时属于 AT&T Linguistics Research，并使用其资源，因此记录了确有证据的双所属；未凭履历推断。另加7个机构原始节点，涵盖 Netflix Prize、Watson Speech API、Nanocubes、Acumos、Ask AT&T 及后续数据库查询和智能体能力。
- AT&T 排除了 `P94-1028`（法国大学署名）、`P89-1019`（SRI）、`P95-1026`（仅 Penn 署名）。同题 `P98-2147/C98-2142`、`P92-1017/H92-1024`、1989/1990词关联会议与期刊版本均只录一条。1989年的 Bell Laboratories 按当时 AT&T 所属处理；1996年以后的 Bell Labs 不一概归 AT&T，例如编译器论文的机构关联由 Mohri 的 AT&T Research 明确署名支持。
- 本人文章按本人博客的 RSS/Atom 或正文日期记录。观点文章标中性，发布观点不等于其预测已经实现。本人投资、机构任命、奖项与实际演讲分开说明性质。没有把公司每次发布自动挂到 CEO；Musk 的公司发布关联限于有具名发布说明或本人登台的官方活动，第三篇 Tesla 总体规划署名为 Tesla Team，因此只属机构。
- 同一次 Tesla AI Day、Battery Day、P4/P40及推理软件发布合并为一条；重大产品的原型与多年后的正式交付可分别记录，标题明确阶段。奖项年度仅有年份的保留年精度；不为卡点补造月日。

## 日期与证据差异

- Claude Enterprise 的旧官方新闻索引为9月4日，迁移后的官方页面为9月10日，保留双方一致的 **2024-09**，摘要记录冲突。
- Tesla Roadster量产公告页头2008-03-16、正文明确 March17及“当日开始”，采用正文实际发生日；第700辆交付公告存在页头与正文星期跨日差异，保留2009-09。
- Model Y 原型录像3月15日上传，未以此推定活动在当地也为15日，保留2019-03。诺贝尔演讲采用官方录像明确的2024-12-08，与剪辑视频后来上传日区分。
- Wiley奖使用2022-03-09公布日；imec奖使用2024-03-07宣布日，均未冒充后来颁奖日期。Musk 2018-09-29 SEC记录是同意和解条件，当时仍待法院批准，未写成当天已正式卸任。
- 新冠蛋白结构预测的2020-08-04节点明确为 Version3 更新，不冒充最早发布。

## DNNresearch 的真实上限

未给 DNNresearch 添加虚构的30条记录。[Hinton本人CV](https://www.cs.toronto.edu/~hinton/fullcv14.pdf)记载2012年11月与两位学生创办、2013年3月向Google出售知识产权；[多伦多大学原始公告](https://www.utoronto.ca/news/google-acquires-u-t-neural-networks-company)日期为2013-03-12。独立阶段只有约四个月，现有创办与收购是可核实的核心事实。AlexNet2012论文原始署名是多伦多大学，收购后的Google研究也不能倒算成DNNresearch成果。本模块为该机构新增0条；保留明确未达30的例外，比拆分一次收购、套用创办者一生论文更可靠。

## 验证

- `node --check data/enrichment/western.mjs` 通过。
- 模块独立检查436条 ID唯一、统一前缀、日期格式及截止日、精度、合法事件类型、来源引用、人物／机构ID、论文作者显式人物关系、逐条情绪及重大决定，错误0。
- 两篇 Musk 论文已显式添加 `people: ['elon']`。没有创建新人物或机构。
- 父 Agent 负责最终跨组同题合并、生成事实指纹标注、构建与全站覆盖核对；本文不把模块检查替代最终集成检查。
