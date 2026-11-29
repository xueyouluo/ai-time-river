# 机构事件归属复查

核对日：2026-11-29。资料截止：2026-11-26。此复查修正展示归属，不新增、删除或改写原事件、来源、日期和叙事评分。

此文的统计保留上一轮归属修复快照。本轮进一步区分人物与机构的涨跌，38 条经核对有同一时间任职结束依据的转职保留原单位和到达单位的独立视角；原单位只展示自身岗位变化，不显示新公司的成立或成果。当前规则与判断见[主体视角审阅](./subject-event-reviews.md)。

## 原因与规则

旧规则将 `relatedOrganizations` 及职业转向的 `from/to` 都作为机构事件。前者还包含旧雇主、母校、投资背景、技术提及，后者不保证原机构在新任职、创业或产品节点发生了新事件。机构 K 线因此会读入其他公司的事件及原个人叙事表现。

现按实际主体筛选：机构自己的事件默认归本机构；个人入职/转职默认归到达机构；直接离职事件可以明确归原机构。跨机构成立、产品、合作等记录由 `data/organization-event-scopes.mjs` 逐条声明主体与理由。实际合作研究、设备交付、收购、投资与云合作保留相关双方；旧雇主、求学背景和单纯技术使用留在原始关联中，不据此生成机构 K 线。

人物履历保留完整事实，`eventRelations` 继续提供背景关系链接。机构档案、年表筛选、时间之河和 K 线都读取 `recordsForOwner` 的同一归属，不维护另一套分叉事件。新跨机构事件若缺少归属复查，构建会拒绝。

## 全量核对

检查机构选择器全部 165 家机构；其中 93 家的广义关联需收紧，共移除 164 条错误的机构—事件归属，原事件不删除。另检查完整分组中 183 个非出版机构，避免仅修复 OpenAI。以下数量包含源档案的早年记录，展示范围内的独立事件数量另见覆盖报告。

| 机构 | 修正前关联 | 修正后归属 | 原来误收的示例 |
| --- | ---: | ---: | --- |
| OpenAI | 73 | 61 | Anthropic 成立；Ilya Sutskever 等人创立 SSI；AT&T 推出内部生成式 AI 助手 |
| Anthropic | 32 | 30 | 姚顺宇从Anthropic转入Google DeepMind；Thinking Machines Lab 对外亮相 |
| Google DeepMind | 45 | 39 | David Silver 出任 Ineffable Intelligence 董事；吴永辉从 Google DeepMind 转入字节跳动 Seed；Mistral AI 成立 |
| DeepSeek | 39 | 38 | MiMo-V2-Flash 技术报告首次公开 |
| Google | 107 | 94 | 吴永辉在 Google 研究团队整合后出任研究副总裁；OpenAI 对外宣布成立；贾扬清离开Google，加入Facebook从事AI研究与平台开发 |
| Infoseek | 3 | 2 | 李彦宏与徐勇联合创办百度 |
| 九九房 | 2 | 1 | 张一鸣与梁汝波等联合创办字节跳动 |

## 明确的归属决定

| 事件 | 实际主体 | 依据 |
| --- | --- | --- |
| `nvidia-dgx-openai` | nvidia、openai | 交付方与接收方共同参与 DGX-1 交付。 |
| `dgx-spark-spacex` | nvidia、spacex | 在 SpaceX Starbase 进行设备交付，保留交付方与接收方。 |
| `alibaba-m6-paper` | alibaba、tsinghua | 资料明确记载阿里巴巴与清华合作研究。 |
| `zhou-qwen-columbia` | alibaba、columbia | 阿里云 CTO 在哥伦比亚大学讲座中介绍研发实践。 |
| `glm130-paper` | zhipu、tsinghua | 智谱与清华共同研究的双语模型论文。 |
| `deep-rlhf-paper` | openai、deepmind | 保留论文中 OpenAI 与 DeepMind 的合作研究归属。 |
| `ineffable-nvidia` | ineffable、nvidia | 双方共同宣布基础设施合作。 |
| `deepmind-start` | deepmind | 新机构成立；创办者的旧单位及求学单位保留为背景。 |
| `hinton-google` | dnnresearch、google | 收购同时涉及被收购机构与收购方。 |
| `openai-start` | openai | 成立的是 OpenAI，不是创办者、出资者或初始团队所在的其他机构。 |
| `zhipu-start` | zhipu | 清华研究成果转化背景保留，成立事件归智谱。 |
| `anthropic-start` | anthropic | OpenAI 是创办者的旧单位，不是 Anthropic 成立事件的主体。 |
| `glm` | tsinghua、zhipu | 保留 GLM 合作研究机构。 |
| `baichuan` | baichuan | 创办者此前任职搜狗，不将百川成立计入搜狗。 |
| `deepseek-start` | deepseek | 幻方背景保留在关联资料；成立主体为 DeepSeek。 |
| `ssi` | ssi | OpenAI 人才背景不构成 SSI 的机构归属。 |
| `lawzero` | lawzero | 大学任职背景不构成独立机构成立的归属。 |
| `thinking-machines-launch` | thinkingmachines | 联合创办者此前在 Anthropic 任职，不把新团队亮相计入旧单位。 |
| `mistral-start` | mistral | 创办者的 DeepMind 任职背景不构成 Mistral 的机构归属。 |
| `xiaomi-mimo-v2-flash-report` | xiaomi | 报告属于小米 MiMo；贡献者此前在 DeepSeek 任职仅为履历背景。 |
| `deepseek2` | deepseek | 报告由 DeepSeek 发布，幻方背景不是该模型的发布主体。 |
| `baidu-founded` | baidu | 创办者此前任职 Infoseek，不把百度成立计入旧单位。 |
| `bytedance-founded` | bytedance | 创办者此前的九九房经历保留，字节跳动成立归新机构。 |
| `hinton-dnnresearch` | dnnresearch | 创办者所在大学保留为背景，公司成立归 DNNresearch。 |
| `enr-supplement-cambridge-2026-06-10-8` | cambridge、amd | 剑桥启动活动与 AMD 共同参与的计算基础设施部署。 |
| `enr-supplement-cambridge-2023-10-17-29` | cambridge、google | 双方共同宣布多年研究协议。 |
| `enr-research-news-22` | ustc、msra | 双方合作论文的十年影响力荣誉。 |
| `enr-research-news-32` | ustc、msra | 双方合作研究项目获奖。 |
| `enr-western-anthropic-google-cloud` | anthropic、google | 双方公告明确的计算基础设施合作。 |
| `enr-western-att-ask-launch` | att、microsoft | AT&T 原公告明确与微软合作及使用 ChatGPT；没有宣布 OpenAI 共同推出该工具。 |
| `enr-turning-discovery-loop` | discoveryloop、google | Google 同日明确为早期投资方与云合作伙伴，保留实际机构参与。 |
| `limu-aws` | amazon | Marianas Labs 是介绍中的先前职位，不是本次 AWS 工作的归属。 |
| `radford-indico` | indico | 在 Olin 求学是时间背景，创办的是 Indico。 |
| `enr-llmchina-jia-facebook-entry` | meta | 事件记录加入 Facebook，Google 为此前任职背景。 |
| `enr-turning-luo-pku-entry` | pku | 事件记录进入北大研究生阶段，北师大为本科背景。 |
| `hinton-google-end` | google | 直接确认离开 Google 的事件归 Google；保留多伦多大学荣休身份不等于当天重新入职。 |

AT&T 的[原始公告](https://about.att.com/blogs/2023/generative-ai.html)说明首版使用 ChatGPT 功能，并明确与微软合作构建独立 Azure 环境；未宣布 OpenAI 共同推出该内部工具。因此保留 AT&T 与微软，OpenAI 作为技术关联继续显示。

## 真实覆盖缺口

30 条仍是最低覆盖参考。收紧归属后，多伦多大学有 25 条、MIT 有 29 条有效独立事件，分别缺 5 条和 1 条；DNNresearch 仍只有 2 条明确独立事实。不得把校友后续任职和创业继续计入母校以凑足 30 条。主要机构达标数按真实归属由 29/30 调整为 27/30，人物仍为 48/49；完整数量及来源见 `data/enrichment/coverage.json` 与 `docs/event-enrichment-review.md`。

## 验证

`node --test scripts/organization-events.test.mjs scripts/shared-events.test.mjs scripts/enrichment.test.mjs`，另运行全量测试与构建。机构—事件归属回归包含所有可选机构，确认机构档案、河面及 K 线一致；人物事件、来源、实际合作和直接离职事件不丢失。
