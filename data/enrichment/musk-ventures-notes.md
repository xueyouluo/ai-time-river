# Musk 有界关键阶段补查

核读日：2026-11-27；事实截止：2026-11-26。仅新增本模块及本说明，未改共享 catalog、审阅表或其他工作者文件，未提交／发布。

本批新增 **7 条事件、12 个原始来源**，另对已有 `enr-western-tesla-ipo-trading` 提供 **1 条关联更新**。已对照 `catalog-facts.mjs` 聚合事件及 `musk-continuation.mjs` 去重；没有重建既有 2019 Neuralink 论文、xAI 创办、Tesla IPO 事实。

| 事件 | 日期精度 | 原始证据与边界 |
| --- | --- | --- |
| 联合创办 Neuralink | 2016 年 | [Tesla 本人高管履历](https://ir.tesla.com/corporate/elon-musk)确认共同创办人；[Tornetta v. Musk 法院事实认定，Tesla 随 SEC 材料提交](https://www.sec.gov/Archives/edgar/data/1318605/000110465924053372/tm2412112d4_ars.pdf)的 Musk background 段明确 2016。未虚构月份或 CEO 任命时间。 |
| 创办 The Boring Company | 2017 年 | 同一 Tesla 履历确认创办人，法院事实认定采用 2017；[本人 TED2017 原始对谈](https://www.ted.com/talks/elon_musk_the_future_we_re_building_and_boring)介绍地下运输构想。2016 的早期构想／社交发言与公司创业年份有口径差异，本条遵从法院事实认定，保留年精度。 |
| 接手 Model 3 产线并驻厂处理瓶颈 | 2018-04 月 | [CBS Gayle King 原始工厂访谈](https://www.cbsnews.com/news/elon-musk-tesla-model-3-problems-interview-today-2018-04-13/)发表于 4 月 13 日，回顾 4 月初接手及驻厂。整次经历一条，不拆分自动化、沙发等引述凑数。摘要保持极短。 |
| 跨过 Model 3 周产 5,000 辆门槛 | 2018-06 月 | [Tesla 7 月 2 日原始产销公告](https://ir.tesla.com/press-release/tesla-q2-2018-vehicle-production-and-deliveries)确认第二季度最后七日产出 5,031 辆；[Musk 与 Ahuja 联署的原始季度股东信](https://www.sec.gov/Archives/edgar/data/1318605/000156459018018490/tsla-ex991_6.htm)回顾产线瓶颈、GA4 与已实现的门槛。日期为实际 6 月量产，非 7 月 2 日公告或 8 月 1 日季度信日期。个人关联有已核本人负责产线和本人联署回顾依据，未称其独立制造。 |
| 公布 Neuralink 首例人体植入 | 2024-01-29 日 | [原始本人帖文](https://x.com/elonmusk/status/1752098683024220632)；[公司原始临床进度](https://neuralink.com/updates/prime-study-progress-update/)直接链接该本人帖文，且明确首例植入在 2024 年 1 月。**X 直接读取返回 403，因此来源标为 `access:index`；原始链接由公司页直接给出，帖文日期与原文通过索引核对，不能称 X 全文直接审读。** 采用公开宣布日，不把 1 月 29 日写成手术日或声称其亲自手术。 |
| 正式确认总统高级顾问身份 | 2025-02-17 日 | [白宫行政办公室主任 Fisher 的原始法院声明](https://www.democracydocket.com/wp-content/uploads/2025/02/2025-02-17-Declaration-of-Joshua-Fisher.pdf)，第 3–6 段。其为白宫办公室非职业特殊政府雇员、总统高级顾问，明确不是 US DOGE Service Administrator。**声明第 2 段 1 月 20 日是 Fisher 自己上任，不是 Musk 开始日**。事件为身份公开正式确认，未猜实际任职起点。 |
| 出席离任记者会 | 2025-05-30 日 | [白宫原始照片及活动记录](https://www.whitehouse.gov/gallery/president-trump-participates-in-a-press-conference-with-departing-doge-adviser-elon-musk/)明确 Friday, May 30, 2025 及 departing adviser。只精确到公开告别活动日，不推定人事手续生效时刻。政治职务进入和退出都标中性、强度 0。 |

## 既有 Tesla IPO 事件更新

目标 ID `enr-western-tesla-ipo-trading` 已存在，日期 **2010-06-29**；本模块的 `eventUpdates` 只补来源、人物／参与者和本次显式审阅，不另建个人重复事件。

- [2010-06-28 S-1/A 原始注册文件](https://ir.tesla.com/_flysystem/s3/sec/000119312510148468/ds1a-gen_0.pdf)签字页 II-8 列 Musk 为 Principal Executive Officer；星号及页尾说明由 Deepak Ahuja 作为 attorney-in-fact 代签。因此参与角色写“注册声明列名签署人（授权代签）”，不声称本人亲笔签字。
- [Nasdaq 2010-06-28 原始活动公告](https://www.globenewswire.com/en/news-release/2010/06/28/423974/6948/en/Tesla-Motors-TSLA-to-Ring-The-NASDAQ-Stock-Market-Opening-Bell.html)安排其次日代表 Tesla 敲钟。这是预告，未假称已经核看其实际敲钟画面。个人关联以原始 IPO 文件的实际发行职责为核心，预告为辅助；不单凭 CEO 身份关联。
- 集成时须将 `people`、`participants`、`sourceIds` **与旧值合并**，保留原事件日期／阶段／其他事实。

## 校验与冻结

`node --check data/enrichment/musk-ventures.mjs` 通过。独立结构校验通过：7 个新 ID 与当前聚合库不冲突；来源存在且前缀正确；日期及精度一致且不晚于截止日；人物／机构 ID 有效；每条显式情绪理由与 spotlight；两条中性强度均为 0；IPO 更新目标存在。

本模块已冻结，等待父 Agent 接入并进行全量构建、共享标注指纹与整体测试。未扩大到普通小新闻。
