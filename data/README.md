# 人物、机构、事件与时间录入指南

本文说明**当前代码实际使用的格式**，以及新增、修订资料时的编辑要求。时间之河、年表、人物与机构档案、K 线演示共用同一份事件；不要为了卡点效果另建一套人物经历或日期。

事件事实与主体的涨跌解释分开。`event-reviews.mjs` 保留事件原主体的明确审阅；`subject-event-reviews.json` 另存人物／机构各自的 `[eventId, subjectId, score, reason, title, fingerprint]`，机构自身视角也独立检查。公开构建要求每个机构及关联主体都有有效判断，事实或相关任职上下文改变时必须复核，不允许静默复制原事件分数。用户导入履历中的 `reviews.score` 只影响本人，`subjectReviews` 单独提供机构判断，未知关联机构影响先中性处理。命令、覆盖范围和案例见[主体视角审阅](../docs/subject-event-reviews.md)。

## 1. 现在标注到什么程度

以下为2026-11-29资料补充与重要漏项续查后的快照。历史事实截止日 `meta.asOf` 为 **2026-11-26**。

当前选集保留 **49人、2439条源记录**。全量时间轴有 **2413件事件**，源数据已整理为一事一条、关联多人。另有26条早年档案。完整源档案有69人。

清理后的基础记录有803条，补录记录保留1741条；论文导入仍按正式标识和题名检查重复（本轮34项合并），共享事实已直接整理到源数据，不使用展示层去重分组。48／49位人物及补充前固定top30中的27家机构达到最低30条参考，马斯克76条、黄仁勋65条、雷军63条。目标统计排除求学估计和已知重复叙述。Alex Krizhevsky20条、DNNresearch2条为有检索说明的例外。机构归属复查后，多伦多大学25条（距30条仍缺5条）、麻省理工学院29条（距30条仍缺1条），按实际归属如实保留缺口。完整表见[补充审阅报告](../docs/event-enrichment-review.md)，维护见[补录说明](./enrichment/README.md)。

| 项目 | 当前数量 | 含义 |
| --- | ---: | --- |
| 源档案人物 | 69 | 界面选集49人，无新增人物入口 |
| 机构及出版出处分组 | 186 | 含期刊、出版社，不能全算机构选择项 |
| 全量事件记录 | 2544 | 基础803条加补录1741条，一件事件一条数据，含早年档案 |
| 源档案中1980年起的记录 | 2515 | 选集过滤后的全量时间轴有2413件，与源记录一一对应 |
| 显式配置 `emotion` | 2544 | 正面2283、中性239、负面22，每条有理由 |
| 显式重大标题 `spotlight` | 488 | 单独指定字符串，不按情绪强度自动触发 |
| 显式普通 `spotlight: false` | 2056 | 普通事件也有明确决定 |
| 有 `sourceIds` 的事件 | 2544 | 全部可回查，索引核对不等于全文审读 |
| 日期精度：年／月／日 | 534／281／1729 | 以来源支持的精度录入 |
| 日期说明：verified／inferred／estimated | 16／17／92 | 其余2419条无额外日期修订说明，不表示无来源 |

清理后的基础803条在既有事实基础上完成逐条情绪和重大展示判断；新增资料按批次查阅来源并逐条标注，不声称旧库全部来源重新完成事实审计。出生和92条求学估计仍为中性、普通展示。本轮也补旧事件漏掉的人物关系，并修正X.com创业与Zip2交割的先后、Twitter交割日期、AI安全中期报告的官方首发阶段；日期细化同步相应履历与流转，未确定的月份不补造。

情绪与重大程度独立判断：主动结束任职不自动等于失败；重大职业转向也可以是中性；追授奖项评价研究荣誉，不把荣誉本身判为负面。当前仍没有多级 `importance` 枚举，`spotlight` 的字符串／`false` 明确区分突出／普通；每条的编辑理由保存在情绪 `reason`。`profile-review.json` 的出生与求学事实复查是另外一个范围。

构建会检查每个 ID 都有标注，且标注所依据的事实未被修改。新增、删除或修改事件后，必须同步复核对应标注；缺少标注或事实指纹过期会失败，不会回退到默认规则。

**事件数量不设上限。** 30条只用作最低覆盖参考，不应在达到30条后停止核查。对黄仁勋、雷军等资料丰富的人物，继续补齐有来源的重要人生阶段、转折和代表性行动；已存在但漏关联的事件补共享关系，不重造一条重复事件。人物选择范围仍按已确认名单维护。

## 2. 应该编辑哪个文件

公开入口是 [catalog.mjs](./catalog.mjs)：它严格校验逐条审阅；[catalog-facts.mjs](./catalog-facts.mjs)负责合并人物、机构、履历、论文、模型、补录与修订。先搜索 ID 或姓名，找到原始定义，避免在末尾重复添加。

| 内容 | 主要文件 |
| --- | --- |
| 公开已审阅入口 | `data/catalog.mjs` |
| 聚合事实、基础人物与事件、数据截止范围 | `data/catalog-facts.mjs` |
| 联网补录、跨人物共同论文、批次审阅与覆盖 | `data/enrichment/` |
| 基础机构、任职区间、机构间流转 | `data/careers.mjs` |
| 研究人物、研究履历 | `data/researchers.mjs` |
| 行业人物与经历 | `data/ai-industry.mjs`、`data/notable-people.mjs` |
| 国内机构和人物 | `data/china-models.mjs`、`data/baidu-bytedance.mjs` |
| 求学补充及已知记录修订 | `data/early-life.mjs`、`data/profile-completion.mjs` |
| 出生补充、单独标明的入学估计 | `data/biography-estimates.mjs` |
| 已有事件的日期细化 | `data/date-refinements.mjs` |
| 论文与作者 | `data/papers.mjs` |
| 模型发布阶段 | `data/models.mjs` |
| 有出处的参与者与角色 | `data/participants.mjs` |
| 共用的逐条情绪与重大展示决定 | `data/event-reviews.mjs` |
| 情绪／重大标题投影导出（勿直接编辑） | `data/event-emotions.mjs`、`data/event-highlights.mjs` |
| 标注完整性与事实指纹校验 | `data/event-review-schema.mjs` |
| 已确认的人物展示范围、保留名单与待筛人数 | `data/person-selection.mjs` |
| 人物与机构的筛选类型，人物可有多个类型 | `data/subject-types.mjs` |
| 人物档案和年表优先展示的生涯转折 | `data/life-turning-points.mjs` |

`data/ai-almanac.json` 是选集 JSON，`data/profile-review.json` 是完整源档案的出生与求学复查表，两者范围不同。它们和 `output/` 都是生成结果，**不要直接修改来录入资料**。新增独立数据模块时，还要在 `catalog.mjs` 中接入对应的来源、人物、机构和记录，补录模块在 `data/enrichment/index.mjs` 接入；单独创建文件不会自动加载。

人物展示范围的规则：`catalog.mjs` 保留完整规范资料与逐条标注；构建前由 `curateCatalog` 生成一份界面选集，各视图共用。移出主体的个人事件、履历、流转不再进入界面；共用论文和机构事件保留，其作者或参与者姓名、角色照常显示，但不再指向已移出的个人档案。Cohere、Inceptive、Inflection 的创办事实原先只有个人行记录，因此显式保留到机构行，日期、来源与编辑标注不变。当前人数为 49、待筛人数为 0；新增人物会检查不超过 50 人的上限，不能通过遗漏人物范围校验来绕过。

## 3. ID、人物与机构

人物、机构使用稳定的英文小写 ID，建议格式为 `a-z`、数字和连字符，例如 `jensen`、`nvidia`。人物与机构共用行 ID 空间，不能重名；事件 ID 在全量事件中唯一。修改展示名称无需改 ID。区分同名人物，不能仅凭姓名匹配合并。

聚合后的人物结构：

```js
{
  id: 'jensen',
  name: '黄仁勋 · Jensen Huang', // 完整姓名；中文、英文可并列
  label: '黄仁勋',              // 紧凑展示名
  description: '……',          // 有资料依据的简短介绍，及时维护任职状态
  // educationNotes: [{text: '……', sourceIds: ['sourceKey']}]
}
```

`educationNotes` 用于“学历可以确认，日期尚不能确认”的情况；不为了画时间轴强行编一个年份。部分源模块使用 `[id, name, label, description]` 元组，并在模块末尾转换为上述对象，沿用所在文件的格式。

聚合后的机构结构：

```js
{id: 'nvidia', name: 'NVIDIA', series: 4, label: 'NVIDIA'}
```

机构源模块通常写成 `[id, name, series, label]`，其中 `label` 可省略并回退到 `name`；`series` 是配色分组，不是机构类别。公司、学校、研究所都使用机构 ID。期刊、出版社由聚合层标为 `kind: 'publication'`，作为出处展示，不作为普通机构选择项。

新增人物还需有至少一条本人事件或 `people` 关联事件、至少一段履历，以及有来源的本地头像：`src/river/assets/people/<id>.webp`，署名／原图／许可记录在 `src/river/assets/portraits.json`。机构标志及来源分别在同级 `organizations/` 和 `organizations.json`；没有标志时可使用现有文字回退。

新增人物后，完成出生与求学资料复查，再更新 `scripts/review-profiles.mjs` 的 `reviewedIds` 和适用的复查说明；缺失日期可保留待核实，不能只为通过名单检查填入虚构资料。头像完整性另由目录测试检查。

### 人物经历选录

优先补查能解释人物路径的事实，包括求学与研究启蒙、方向变化、转岗与创业、遭遇挫折及后续行动、团队建设和技术落地。记录当事人实际角色、事情发生的时间和有出处的背景。访谈回顾可以补足动机和结果，具体年份沿用证据支持的精度。

用 `life-turning-points.mjs` 引用已有事件 ID，选择能串起不同阶段的经历。求学年份估计继续放在普通履历。代表性论文可在论文区查阅，研究方向改变或成果落地有独立证据时，可用对应经历事件说明其影响。

## 4. 普通事件格式

多数数据模块使用以下元组，由 `catalog.mjs` 中的 `event(...)` 工厂统一转换：

```js
[id, date, lane, type, short, title, summary, sourceIds, extra?]
```

下面是已有记录的录入示例，用来解释格式，**不要再次添加同一 ID**：

```js
[
  'jensen-stanford',
  '1992',
  'jensen',
  'education',
  '获得硕士学位',
  '黄仁勋获斯坦福大学电气工程硕士学位',
  '该学位与在 LSI Logic 的任职阶段重叠。',
  ['stanfordHuang', 'nvidiaHuang'],
  {relatedOrganizations: ['stanford']},
]
```

| 字段 | 要求 |
| --- | --- |
| `id` | 稳定、唯一，供关联、日期修订、情绪及重大标题引用 |
| `date` | 字符串，只写来源支持的年、月或日，详见下一节 |
| `lane` | 本次事件所属的人物或机构 ID，必须已收录 |
| `type` | 当前使用 `education`、`work`、`founding`、`research`、`product`、`award`、`life`、`finance` |
| `short` | 卡片短标题；**动词＋对象**，脱离上下文也能看懂 |
| `title` | 完整标题，说明谁做了什么；保留机构、学位、论文或发布阶段 |
| `summary` | 补足背景、角色、日期含义、证据差异，不夸大个人贡献 |
| `sourceIds` | 非空数组，每个键都必须存在于共用 `sources` |
| `extra` | 可选的关联、论文、模型、日期证据等字段；不要重复覆盖基础字段 |

聚合后的事件是对象，额外增加与 `date` 匹配的 `precision: 'year' | 'month' | 'day'`。元组里不需要另写精度；直接修订对象日期时必须同步精度，优先沿用已有修订函数。

标题编辑要求：写“发表《醒眠算法》论文”“加入 UC San Diego”“获得硕士学位”，避免只有“醒眠算法”“UC San Diego”“硕士”。区分“开始研究”“提交论文”“取得学位”“预览发布”“正式上线”。已有展示函数会补足部分旧标题的动词，但新增数据仍应直接写清楚。出生记录保留约定 `type: 'life'`、`short: '出生'`，完整 `title` 说明人物。

这些是编辑要求，构建不会自动判断所有标题是否完整、来源是否真的支持结论。

## 5. 时间、精度与不确定性

| 已知资料 | `date` | 聚合后的 `precision` |
| --- | --- | --- |
| 仅确认年份 | `'1992'` | `'year'` |
| 确认到月份 | `'2012-06'` | `'month'` |
| 确认具体日期 | `'2014-06-20'` | `'day'` |

不使用时间戳、斜杠日期或补零的虚假月日。来源只有 1992 年，就不能写成 `1992-01-01`。页面内部为布局计算的区间位置、鼓点时间、补间 K 线，都不是历史事件日期。

优先核对本人简历、机构公告、论文原文、学位档案等直接资料。公告日和生效日分别说明；毕业年份、论文提交、论文归档和学位授予不能混用。论文通常按首次公开时间，正式出版另作说明；奖项年度与公布时间可分开记录，例如 `awardYear: 2018` 的图灵奖事件放在 2019 年公布节点。

日期细化集中在 `date-refinements.mjs`：

```js
'jia-deng-phd': verified(
  '2012-06',
  '普林斯顿博士论文封面明确标注 June 2012；按论文完成阶段记录，不补造学位授予日。',
  ['dateDengThesis'],
),
```

这是 `dateEventUpdates` 中已有的一项，不是独立可运行文件。该模块的辅助函数及聚合层会保存旧值和复查说明，最终形成：

```js
dateEvidence: {
  kind: 'verified', // 或 inferred / estimated
  originalDate: '2012',
  basis: '……',
  sourceIds: ['dateDengThesis'],
  reviewedOn: '2026-11-24',
}
```

- `verified`：来源明确支持所用时间及语义；不表示其他字段也已完成审计。
- `inferred`：依据已知年份与具体理由推断月份，只能到月，页面保留“约／月份推断”。不能据此猜具体日。
- `estimated`：现有实现专用于教育年份估计，交给 `biography-estimates.mjs` 的流程生成；必须保留同一人物的非估计锚点 `anchorIds`、范围 `rangeStart`／`rangeEnd`、假设与来源，不使用 `originalDate`。不补造学校、学位或出生日期。

证据中的 `sourceIds` 必须同时列在事件的 `sourceIds`；`basis` 与真实的 `reviewedOn` 不得为空。普通日期细化要求新旧年份相同。跨年纠错还必须使用 `kind: 'verified'`，显式增加 `correction: {from: '1997', to: '1998'}`；`from` 必须等于 `originalDate`，`to` 必须等于当前事件日期。保留旧值、纠错依据、来源与复核日，并同步相关履历和静态审阅指纹。不能用月份推断或仅刷新指纹绕过跨年校验。实例见研究故事模块的 `silver-elixir`：原始资料支持1998共同创办，旧1997值作为纠错历史保留。

无日期的可信事实保留在档案说明，不伪造节点。出生信息不按常见入学年龄反推成已知事实。日期晚于 `meta.asOf` 或早于 `meta.coverageStart` 会构建失败：核实资料后再有意识地更新范围与介绍文案；更新截止日不代表全库已重新核实。

## 6. 人物、机构关联与特殊效果

在普通事件的 `extra` 中可写：

```js
{
  people: ['jensen'],
  relatedOrganizations: ['stanford'],
  participants: [
    {name: 'Jensen Huang', person: 'jensen', role: '硕士学位获得者'},
  ],
}
```

以上用已收录 ID 示意字段，不需要为每条事件重复同一人物。`people` 是明确关联人物；`participants` 进一步说明具体角色。未收录人物可只写 `name` 和 `role`，不要编造一个不存在的 `person` ID。机构关联写 `relatedOrganizations`，不要把学校 ID 放进 `people`。

K 线会根据论文作者、参与者、明确关联的机构及履历流转等字段呈现关联效果；人物偏紫色光环、机构偏青色几何效果，两类都有时组合呈现。仅在标题里提及名称不会自动建立可靠关系。人物行只记本人经历、共同作者或直接参与，不把机构所有产品自动归给 CEO。没有证据就不加关联来凑特效。

**同一事件只保留一条源数据，直接关联多位参与者，不按人物复制事件，也不新增单独维护的去重分组。** 已有机构记录或论文记录时，把相关人物、角色和来源补到该记录的 `people`、`participants`、`sourceIds` 等字段；各人的职业路线应关联同一事件，而非再生成一条个人事件。时间之河、年表、档案、K 线及导出视频直接共用该条记录。不能仅凭同日、同来源、同一组人物认定重复；预览、正式发布、交易公告、实际交割等不同阶段分别保留。

已整理的共同事实在 `data/shared-events.mjs` 中直接维护：每条包含完整的 `people`／`participants`、`relatedOrganizations`、`sourceIds` 及有依据的日期，原始作者名单和日期说明随同一记录保留。旧的显示去重分组已移除，禁止在其他文件再复制这些事件。新增共同事实也直接写成一条带完整关联的记录。

## 7. 履历区间与机构流转

两者用途不同，需要分别维护，不能只加事件就假定履历会自动补齐。

`positions` 表示在某机构的持续阶段，常用源格式：

```js
[person, org, start, end, role, sourceIds]
// 聚合为 {person, org, start, end, role, sourceIds}
```

日期保留原始精度，允许有依据的学习与工作并行；单年学位节点可同年起止。现任区间最多写到有材料支持的资料截止点，不外推未来，也不把区间终点自动解释成离职日。离任后回任要分段，不能画成一直在职。页面裁切产生的 `continuesAtStart` 只表示展示范围前已开始，不应倒过来把原始起点改为 1980 年。

`careerChanges` 表示人物在机构之间的流转，常用源格式：

```js
[id, date, person, from, to, kind, title, summary, sourceIds, left?, eventId?]
```

`from`、`to` 必须是不同的已收录机构。`kind` 只用当前支持的 `move`（转入）、`parallel`（并行）、`resume`（恢复／回归）、`join`（加入）；选择需符合实际经历。可选 `left` 表示有据可查的离开原机构日期，不晚于加入日期，不能为了画线猜测。

各源模块转换时还会生成 `short`。若事实已由一个共同事件记录，填 `eventId` 指向该事件，聚合层就不再生成个人事件；多条人物流转可关联同一事件，各自保留 `date` 和 `left` 的来源精度，日期须与共同事件兼容。例如三位创办者的 DNNresearch 创办路线都关联 `hinton-dnnresearch`，收购路线都关联 `hinton-google`。没有共同事件的独立流转仍生成同 ID 的事件并通过 `branch` 引用；这时事件日期必须等于流转日期。不要再新增同 ID 或同一事实的普通事件。

## 8. 论文、模型与来源

论文在 `papers.mjs` 使用：

```js
[id, date, lane, short, formalTitle, summary, names, reference, selected?]
```

`names` 是按原文署名顺序、用 `|` 分隔的作者名；`reference` 为已存在的来源键或论文 HTTPS 地址，URL 形式会生成 `paper-<id>` 来源。聚合层生成 `paper: {title, authors, selected}`，匹配已收录人物并补关联。核对英文名及别名，不能误连同名人物。署名节选时必须用 `selected: true`，避免把部分作者说成完整作者名单。

人物主线优先展示重大审阅通过的一作、二作论文。完整作者名单按原论文顺序判断。对于部分署名或缺少结构化名单的代表作，仅在核对论文原文后用 `paper-timeline.mjs` 记录已确认的一作或二作。领域里程碑在同一文件逐条选定，可关联有署名的其他作者。完整的论文记录及来源均可查阅。

模型新增节点在 `models.mjs` 的 `modelReleases` 中使用：

```js
[id, date, lane, name, stage, summary, url, people?]
```

`url` 为发布材料的 HTTPS 地址，生成 `release-<id>` 来源；`people` 只填有证据的直接参与者 ID。聚合后为 `type: 'product'` 和 `model: {name, stage}`。阶段需写清论文公开、预览、正式发布、权重公开或 API 上线；已存在节点的补充使用该模块的 `existingModelNodes`，避免重复创建。

普通来源对象为：

```js
sources[sourceKey] = {
  title: '原始材料的标题',
  url: 'https://……',
  publisher: '发布机构或作者',
  access: 'page', // page / paper / index
};
```

这是结构模板，录入时替换为真实来源并加入所在模块的来源导出。`page` 表示已读取网页，`paper` 表示原始研究文献，`index` 表示发布方索引摘要核对；不能只看摘要却标成全文阅读。每条事件、履历、流转都必须引用存在的来源。无法确认的说法保留待核实，不当作已发生事实；来源冲突写清差异与采用理由。地点仅按有根据的事件地点或机构地点记录，机构所在地不等于人物当时实际所在地。

## 9. 逐条配置情绪与重大事件

统一编辑 `event-reviews.mjs` 中的 `eventReviewRows`，**每个事件都必须有一行**。该文件是静态、按 ID 明确记录的决定，不按类型自动分配。情绪和重大标题的两个模块仅从这里投影导出，避免两处修改产生冲突。

一行有五项：

```js
[id, signedEmotion, headlineOrFalse, reason, factsFingerprint]
```

- `id`：必须对应唯一的规范事件，也包括生成后的出生、入学估计和履历流转事件。
- `signedEmotion`：整数 -3 到 3，负数为负面、0 为中性、正数为正面；绝对值 1（轻）、2（明显）、3（强烈）。投影后形成 `emotion: {polarity, intensity, reason}`。
- `headlineOrFalse`：非空字符串代表重大突出标题；`false` 明确代表普通展示。上限 60 字符，编辑时用简短、明确、有动词的标题。
- `reason`：解释对当前主体、事实阶段及展示强度的判断。保留不确定性、共同贡献、阶段差异，不用“按类型默认”代替审阅。
- `factsFingerprint`：所依据的事件事实指纹，用来发现标题、说明、日期、来源、参与者等变化；它不证明事实为真。

例如，创办 NVIDIA 为正面 2、标题“联合创办 NVIDIA”；VinFuture 获奖为正面 2，但普通展示，避免连续奖项都做成高潮；Hinton 离开 Google 为中性 0，同时突出职业路线转向。孙剑逝世为负面 3，之后追授研究奖项为正面 2，分别表达生命转折和研究认可。

`spotlight: false` 永远关闭大字，字符串永远使用指定标题。**没有按强度补大字的规则，也没有按类型补情绪的规则。** 未标注时构建失败；运行代码遇到遗漏也会报错。

情绪是叙事解读，不是来源给出的量化评分，也不是真实股价或投资指标。先确定评价主体，不能把公司成果自动归为每位关联人物的成功，或为制造下跌而编造挫折。出生和有明确估计标记的入学节点保持中性、非重大；新模型预览与正式可用、交易意向与实际交割分开评价。

新增或修订后的操作：

1. 先在对应源模块维护事实，再运行构建。缺少标注或事实变化时，报错会给出事件 ID 与 `current facts=…` 指纹。
2. 阅读合并后的相关原始资料和修订，重新判断情绪、重大／普通、理由；再把五项完整写入该 ID 的行。不能只复制新指纹而跳过复核。
3. 已有多条记录描述同一事实时，各自保留 ID，但注意情绪一致性与重复高潮；普通展示同样要显式填 `false`。
4. 删除事件必须同时删除其标注，否则会报孤立标注；重命名 ID 时同步所有关联。
5. `eventReviewDate` 记录本轮全量审阅日期。后续局部复核应在改动说明中记录范围和日期，不能仅改全量日期就声称重新审阅全部事件。

事实指纹由 `event-review-schema.mjs` 的 `eventReviewFingerprint(record)` 计算，对对象键排序，保留作者／来源数组顺序，排除展示用的 `emotion`、`spotlight` 字段。编辑情绪和突出标题无需重写历史事实，事实改变则必须重新复核。

### 补录批次的静态审阅

`data/enrichment/*.mjs` 的每条新事件显式填写 `emotion` 和 `spotlight`，先依据具体来源复核，再运行 `node scripts/prepare-enrichment-reviews.mjs` 准备静态五项审阅行。构建不会自动更新指纹。若合并后修订了旧事件，这个命令会列出待复核ID并停止；人工核读后才能明确给出 `--accept-existing=id1,id2`。这不是绕过复核的全量自动确认开关。批次行保存在 `data/enrichment/reviews.mjs`，与旧855条的 `data/event-reviews.mjs` 一起严格校验。

## 10. 录入后的检查流程

在项目根目录执行，使用 Node.js 22，无需安装第三方依赖：

```sh
# 搜索已有定义、引用和覆盖，避免重复记录
rg -n 'jensen-stanford|黄仁勋' data src

# 结构、日期、引用、情绪和重大标题校验；生成网页与全量 JSON
node scripts/build.mjs --page output/index.html

# 重新生成每个人及固定top30机构的独立事件覆盖与来源审阅表
node scripts/review-enrichment.mjs

# 更新出生与求学复查表；新增人物需先完成对应复查入口
node scripts/review-profiles.mjs --html output/profile-review.html

# 与录入相关的数据、估计、日期及 K 线检查
node --test scripts/catalog.test.mjs scripts/biography.test.mjs scripts/event-reviews.test.mjs scripts/person-selection.test.mjs scripts/candles.test.mjs scripts/enrichment.test.mjs

# 预览（已有服务时复用，避免重复占用端口）
node scripts/preview.mjs 4173
```

浏览 `http://127.0.0.1:4173/`，核对人物档案、年表、时间之河与 `#candles` 中的日期、动词、归属、来源、情绪走势及重大标题；手机窄屏检查标题、年份和图标是否重叠。K 线的补间柱可以没有事件，不应为增加柱子数量复制事实或编造新事件。

构建检查结构合法性，不代替事实核实；目录测试会检查头像等完整性，复查脚本会检查人物复查名单及部分重复。逐条标注覆盖和事实变更复核已有构建门槛，但机器不能代替事实核实或评价编辑判断是否恰当。

可用下面的只读命令重新统计显式标注覆盖；重大标题与普通展示之和必须等于总事件数：

```sh
node --input-type=module <<'NODE'
import {events, people, groups, sources, meta} from './data/catalog.mjs';
console.log({
  asOf: meta.asOf,
  people: people.length,
  groups: groups.length,
  sources: Object.keys(sources).length,
  events: events.length,
  explicitEmotion: events.filter(e => e.emotion !== undefined).length,
  explicitHeadline: events.filter(e => typeof e.spotlight === 'string').length,
  headlineDisabled: events.filter(e => e.spotlight === false).length,
  missingSourceIds: events.filter(e => !e.sourceIds?.length).length,
});
NODE
```

完成录入时，应说明新增／修订了哪些资料、哪些仍待核实、使用了哪些推断或估计，以及执行了哪些检查。提交或发布按当次授权进行；推送 `main` 会触发线上部署。

## 11. 私人简历解析与本地预览

### 网页导入：用户自己的 Agent 整理，浏览器保存

`resume-upload.html` 为纯静态入口，提供复制 Agent 说明、下载 `skills/time-river-life/SKILL.md`、下载虚构示例及导入 JSON。用户把资料交给自己的 Agent，生成以下既有 `schemaVersion: 2` 提取格式，再在网页导入。网页不接收原 PDF、不调用模型，也不请求 `/api/resume`；在浏览器内进行校验、共享数据投影、编辑和保存，普通静态托管即可使用。来源资料由用户选择的 Agent 处理，网站不替用户发送资料。

Agent JSON 必须包含 `document.pageCount`（PDF 实际页数，文字或口述为 1），有效日期、完整来源引用及逐事件 `reviews`。说明内有完整格式和事实／估计边界，不要求 Agent 生成内部指纹。导入文件最多 3 MiB，每份一位本人。校验未通过不会覆盖已有记录；成功后生成独立本地草稿，编辑并确认才可进入 `my-life.html?local=<uuid>`。时间之河中本人常驻，默认从出生或最早经历开始，K 线共用事件与叙事设置。

个人时间之河在出生（或最早经历）的前一年保留展示空间；起点月份恢复和切换“与人物同屏”时优先定位本人的起始节点，避免被同月的公共事件移出画面。仅扩大视窗，不更改出生日期、推算标记、来源或年龄；切换“查看全部年份”和已前往后续年月的浏览位置仍保留原有行为。

`reviews` 只评价本人；`subjectReviews` 是 `{eventId, subjectId, score, title, reason}` 数组，`subjectId` 引用输入的 `organizations.id`，同一事件与机构组合唯一。机构分值为 -3 到 3 的整数，标题 1—160 字、理由 1—800 字；只允许评价本人的真实事件及实际关联机构，不可覆盖公共事件。旧文件可省略，缺少的机构判断明确按待评估中性展示。导入器生成内部 `subjectReviewRows` 和事实／任职指纹，合并到当前浏览器的 `meta.subjectEventReviews`；静态构建不包含个人评分。备份保留独立判断；仅编辑本人分数不改变机构分数，修改事件事实、关联机构或相关职责后清除受影响的判断。转职同一日期的原单位离任和新单位加入可以共用事实、分别判断，明确较早离开的旧雇主不会出现在后续入职事件的机构视角。

`src/resume-portable.mjs` 负责提取文件／备份的导入与私人数据信息投影；`src/resume-local.js` 使用 IndexedDB `time-river-personal` 数据库保存，写操作在同一事务中检查版本、应用操作、保存最近 20 次历史。浏览器构建复用既有 `resume-catalog`、`resume-edit`、`resume-early-life` 和审阅校验，仅通过 `scripts/lib/resume-browser-assets.mjs` 替换平台依赖；浏览器与 Node 的事实指纹一致。公共资料只读，私人数据不写入公共库。

入口可以管理本浏览器记录；编辑页及图表提供 JSON 导出备份。备份为 `{format:"time-river-backup",version:1,package:...}`，保留事实、本人修改、来源、推算依据和展示设置，重新导入仍需本人核对确认。清除网站数据会删除本地记录，换设备需导出后再导入；暂不提供云同步或分享个人图表链接。`local` URL 中的 UUID 只指向当前浏览器的记录，不能用于其他浏览器访问。

验证：`node --test scripts/resume-portable.test.mjs scripts/resume-edit.test.mjs scripts/resume-runtime.test.mjs`。隔离构建可用 `node scripts/build.mjs --page .preview/agent-import/site/index.html --no-data-export`，再以普通静态服务预览；`--no-data-export` 避免同时改写公共的 `data/ai-almanac.json`。

### 开发用本机 PDF 解析

简历使用 `schemaVersion: 2`，入口为 `scripts/parse-resume.mjs` 和 `scripts/lib/resume-catalog.mjs`。解析提示词在 `scripts/lib/resume-prompt.mjs`。它是公共选集之外的私人草稿层，不往 `catalog-facts.mjs`、公共事件审阅表或公共人物名单写入数据。

模型输出的 `positions`、`events`、`careerChanges` 与当前字段对应；`organizations` 通过明确机构 ID 映射到 `groups`。本人统一写为 `self`，转换器为私人主体、机构、事件和来源加独立前缀，校验后替换为稳定 ID。同一职业转向只生成一条事件，流转用 `eventId` 引用。全名／明确简称与现有机构完全匹配时才复用，不能把微软工程院映射成微软亚洲研究院。

- `sources`：按页保留 `quote`。输出包中的来源使用 `access: 'user_document'`、`documentId`、`page`、`visibility: 'private'`，不伪造公开 HTTPS 链接。四个视图显示私人资料标签和原文提示。
- `projects`：单独保存项目的起止、`ongoing`、`requirements` 和 `achievements`，不能把目标当成果，也不能将项目结束时间改成任职结束时间。
- `undatedRecords`：保留无日期项目及待补原因，不制造时间轴或 K 线节点。可在“编辑我的履历”补时间，保存后进入两张图；也可将已有事件时间留空，移回待补充列表。
- `reviews`：模型逐条返回 `{eventId, score, spotlight, reason}`；`score` 为 -3 到 3，`spotlight` 为具体动作标题或 `false`，不按类型或强度默认赋值。这是待本人确认的叙事建议，不是个人价值或主观情绪评分。
- `subjectReviews`：按每个实际关联机构分别返回 `{eventId, subjectId, score, title, reason}`，无关联机构写 `[]`；来源不足时给机构中性并说明边界，不沿用本人分值。网站可复制的 Agent 说明和本机提取提示词使用同一契约。
- 保存包包含 `facts`、`projects`、`eventReviewRows`、`undatedRecords`、`document` 与 `reviewStatus`。转换器基于最终事实生成五项审阅行，复用现有 `validateEventReviews`；修改事件事实后旧指纹失效，不能直接预览。重新核对事实与叙事建议后才能重新生成包，不能只刷新指纹。
- `至今` 的原始 `end` 保持 `null`。预览投影生成 `endIsDisplayBoundary`、`sourceEnd: null` 和清楚的 `endLabel`，只为现有图表计算截止边界，不生成离职事件。资料更新时间未知时，K 线机构信息标为“该阶段机构”，不声称目前仍在职。不能用 PDF 元数据或执行日期冒充正文资料截止时间。
- 私人履历人物在时间之河中常驻，占用五个可见主体中的一个位置；其他主体继续轮换。无本人事件、全选超过五人、筛选其他人物或机构、前后拖动时均保留，并显示“我的人生 · 常驻”。不把本人添加成其他人的事件参与者。K 线仍只展示选中主体的真实关联事件。
- 可显式启用 `--estimate-early-life` 补充私人早年估计。优先使用简历明确记载的出生事件；没有出生资料时，按本科入学约 18 岁推算，只有本科结束记录则按四年本科及毕业约 22 岁回推。小学／初中／高中采用常见六三三学制；已有明确阶段记录优先，不猜具体学校。派生记录、估计范围、原始锚点和中性／普通展示审阅行保存在独立 `earlyLife`，不改写 `facts`。出生估计显示“约 YYYY · ＊出生年份估计”，不作为已核实生日，年龄也保留“约”和星号。缺少合适锚点时不生成。

本机需有 `pdfinfo`、`pdftoppm`。解析前确认有权将 PDF 发给 DeepSeek；密钥仅从本地 `.env` 读取，不写入产物。工具最多接收 3 MiB、10 页 PDF。一次输出一个新目录；使用独立锁，已有结果不会被覆盖。

```sh
node scripts/parse-resume.mjs --pdf /absolute/path/resume.pdf --out .preview/private-resume
node scripts/preview-resume.mjs --resume .preview/private-resume/resume.json --out .preview/private-resume/site
# 按本人授权补充六三三学制下的早年估计；解析时也支持同一开关
node scripts/preview-resume.mjs --resume .preview/private-resume/resume.json --out .preview/private-resume/site --estimate-early-life
node scripts/preview.mjs 4174 --root .preview/private-resume/site --resume-editor
node --test scripts/resume.test.mjs scripts/resume-edit.test.mjs scripts/resume-upload.test.mjs
```

打开预览页顶部“编辑我的履历”或 `/resume-editor.html`，可新增／修改／删除事件、时间和任职／求学区间。填写年份、年月、年月日时保留对应精度；“至今”与时间待补充分别处理。职业转向的日期会同步其 `careerChanges` 与相接的任职边界；项目的独立时间不套用公司任期。修改本科入学锚点后早年估计重新计算；主动删除的推算阶段会保留抑制标记，不因下一次保存复活。推算日期只显示普通提示，无须额外勾选确认：日期未改变时保存文案会保留推算依据；直接输入不同日期后保存，采用本人填写的时间，并按新出生年重算其他派生阶段。原始依据保留在来源与历史中。

编辑页默认只展示事件名称、日期和选填说明。日期为单一入口，点击打开与页面同色的日历，可切换年、月并选择日期；清除日期后保留为待补时间。原始年份或年月在未重新选日时保持原精度，打开、浏览或关闭日历均不改写数据。任职区间使用同一日历，“持续至今”会收起结束时间。类型、机构、K 线表现、日期同步和来源收在“更多设置”，修改记录默认折叠；机构与展示设置仍保留自定义选择器，机构可搜索。左侧按时间分年排列，新增和改期时显示待保存卡片及紧凑的位置提示，保存后选中新记录。切换记录或页签前可保存、放弃或保留当前未保存修改。日历支持闰日、月份切换与键盘操作。控件及日期检查位于 `src/resume-editor-controls.js`，回归运行 `node --test scripts/resume-editor-controls.test.mjs`。

“标为重点事件”放在主要表单中，勾选后才显示重点标题；标题自动带入事件名称并限于 60 字，可自行修改。保存后重点展示及 K 线表现进入同一份事件审阅数据。学校与机构的持续归属由求学／任职区间决定；在默认同步开启时，修改已关联的入学／入职节点日期或机构也会更新对应区间。仅有入学节点、没有完整区间的本人补充学校，会在该节点的时间范围中显示为“事件关联学校”，不推算毕业时间或完整就读区间，也不把项目关联机构当任职单位。新增完整学校区间后优先使用实际区间。私人预览服务启动时会重新投影现有保存记录，保持原事实、来源和版本号不变。

个人编辑使用该预览构建时的公共数据快照，从 `private-catalog.json` 分离旧的私人层后，再合并当前 `resume-edits/current.json`。公共人物资料在其他任务中修改或复核时，不会干扰已有个人履历的编辑，也不会把公共中间版本自动带进个人图表。缺少快照的旧测试目录才回退到当前公共目录。

个人视图默认从本人出生年开始；没有出生记录时，从最早一条有日期的个人经历开始。推算出生仍保留估计标记。顶部“查看全部年份”可切回完整公共年份范围，较早事件的直接链接也可正常打开，原始资料不删减。个人浏览位置独立保存，首次进入定位到本人起点。河面所有仍显示的人物（含退场动画中的人物）年龄都随当前时间立即更新，向前或向后拖动保持一致；事件卡片仍使用事件发生时的年龄。窗口投影与链接回归运行 `node --test scripts/resume-runtime.test.mjs scripts/resume.test.mjs`。

“你的人生片段”列表本身采用竖向时间轴：按年份分组，圆点和连线连接事件卡片；点击节点或卡片编辑，支持上下方向键、Home／End 及 Enter 选择。求学与任职区间沿用同一列表，待补时间放在末尾。搜索和标题保持在滚动列表上方；手机点选后定位到表单。新增和改期时，虚线卡片在对应年份预览新位置，保存后变为正式卡片并保持选中。`src/resume-editor-timeline.js` 只负责排序与草稿投影，预览不写入事实或提前确认草稿。回归运行 `node --test scripts/resume-editor-timeline.test.mjs scripts/resume-edit.test.mjs`。

本人输入使用私人 `user_input` 来源，并保留旧来源和历史版本，不把修改后的日期冒充 PDF 原文。每次编辑在用户确认保存后为该记录重建叙事审阅行；没有确认的其他 AI 建议仍保持原状态。编辑版本保存在预览目录 `resume-edits/`，原始解析 JSON 不变；重建预览时优先保留同一份简历的已编辑版本。恢复旧版本会生成新的版本号，避免覆盖历史。两处页面同时保存时用版本号检测冲突，保存与重建共用独占锁；失败保留原结果。无日期事件不生成 K 线，全部事件都无时间时，编辑页提示先补时间。

`--resume-editor` 仅为本机私人预览启用编辑与上传后端，不接入公共部署。编辑页面采用原生表单，校验真实日期、区间顺序和引用关系；保存后重新投影同一份共享数据，已有同源预览标签通过广播刷新。新增事件超出公共资料日期范围时只扩展私人视图，并保留公共资料原截止日期。

旧的本机 PDF 调试接口仍可通过 `--resume-upload` 启用，保留整页图像布局后发送 DeepSeek。它限制 3 MiB、10 页，同一服务同时解析一份，异步状态包含读取、模型解析、整理草稿和失败。密钥仅由后端读取 `.env`。网页入口现已改为上述 Agent JSON 导入流程，不再调用此 PDF 接口。

如需开发调试旧 PDF API，可从公共构建启动本机服务：

```sh
node scripts/build.mjs --page .preview/my-life/index.html
node scripts/preview.mjs 4174 --root .preview/my-life --resume-upload
# /api/resume/uploads 为旧 PDF API；网页 resume-upload.html 仍为纯浏览器 JSON 导入
```

`POST /api/resume/uploads` 接收原始 `application/pdf` 字节，返回独立 UUID；`GET /api/resume/uploads/:id` 查询进度。原 PDF、原始响应、草稿和编辑历史保存在 `.resume-imports/<uuid>/`，不能直接通过静态 URL 下载。编辑入口 `/resume-editor.html?draft=<uuid>` 使用该草稿的 `/api/resume?draft=<uuid>`；保存只更新草稿，点击“确认并加入”后才允许访问 `/my-life/<uuid>/` 图表。按钮会先保存当前表单尚未保存的修改，确认时检查版本号，至少需要一条有时间的事件；推算时间仍保留估计标记。不同上传及已有私人预览相互独立。恢复确认前版本后需再次确认加入。图表仅开放 HTML 和必要的同源静态资源，原文件、编辑备份和解析 JSON 不随图表公开。

本机服务依赖 Node、Poppler 和本机 `.env`，不能直接替代线上上传后端。静态站可以展示入口和服务未连接提示；正式向外部用户开放仍需部署解析服务、接入用户身份和个人数据存储。

预览只允许写入 `.preview/` 并由本机环回地址访问；禁止将私人合并数据写到公共部署目录。公共构建照常只导出公共选集，不携带私人履历。不要把 `.preview/`、原简历、模型响应或 `.env` 提交／上传到公开站点。结构通过不代表提取事实和叙事建议已核实，正式使用前应对照原文确认姓名、时间、贡献、开始／成果阶段和展示强度。
