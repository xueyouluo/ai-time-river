// Refresh documentation snapshots from the same reviewed facts and projection as
// the product. Run build + review-enrichment first; this never updates decisions.
import {readFileSync,writeFileSync} from 'node:fs';
import * as catalog from '../data/catalog.mjs';
import {baseEvents,enrichmentDuplicates} from '../data/catalog-facts.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {projectCatalogViews} from './lib/view-data.mjs';
const selected=curateCatalog(catalog),{viewData}=projectCatalogViews(selected);
const report=JSON.parse(readFileSync(new URL('../data/enrichment/coverage.json',import.meta.url),'utf8'));
if(report.summary.selectedRecords!==viewData.events.length)throw Error('Rebuild and refresh coverage before documentation.');
const byPerson=new Map(report.people.map(person=>[person.id,person]));
const full=catalog.events.length,newRecords=full-baseEvents.length;
const inTimeline=event=>event.date>=String(catalog.meta.displayStart)&&(!event.bioOnly||event.type==='life'&&event.short==='出生');
const rawMain=selected.events.filter(inTimeline).length,shown=viewData.events.length;
const major=catalog.events.filter(event=>typeof event.spotlight==='string').length,ordinary=full-major;
const count=fn=>catalog.events.filter(fn).length;
const polarity=kind=>count(event=>event.emotion.polarity===kind);
const precision=kind=>count(event=>event.precision===kind);
const evidence=kind=>count(event=>event.dateEvidence?.kind===kind);
const documented=evidence('verified')+evidence('inferred')+evidence('estimated');
const leaders=`马斯克${byPerson.get('elon').uniqueSourced}条、黄仁勋${byPerson.get('jensen').uniqueSourced}条、雷军${byPerson.get('leijun').uniqueSourced}条`;
const result=`${report.summary.peopleMeetingTarget}／${selected.people.length}位人物及补充前固定top30中的${report.summary.organizationsMeetingTarget}家机构达到最低30条参考`;
const attributionGaps=report.organizations.filter(org=>!org.meetsTarget&&org.id!=='dnnresearch')
 .map(org=>`${org.name}${org.uniqueSourced}条（距30条仍缺${org.remaining}条）`).join('、');
const gapNote=attributionGaps?`机构归属复查后，${attributionGaps}，按实际归属如实保留缺口。`:'';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const write=(path,text)=>writeFileSync(new URL('../'+path,import.meta.url),text);
let text=read('README.md');
text=text.replace(/源档案全量 \d+ 条事件都已显式配置情绪与重大展示：\d+ 条突出、\d+ 条普通/,`源档案全量 ${full} 条事件都已显式配置情绪与重大展示：${major} 条突出、${ordinary} 条普通`);
text=text.replace(/^人物范围由 .*$/m,`人物范围由 \`data/person-selection.mjs\` 统一控制：两轮已确认移出20个独立人物入口，保留 **${selected.people.length}人、${selected.events.length}条源记录**；全量时间轴有 **${shown}件事件**，一件事件对应一条源记录，另有${selected.events.length-rawMain}条早年档案。人物符合不超过50人的已确认范围，无待筛人物。见[最终名单与统计](./docs/person-selection-review.md)。源档案保留${catalog.people.length}人、${full}条记录用于追溯。`);
text=text.replace(/^本轮联网补充(?:后|和重要漏项续查后)，.*$/m,`本轮联网补充和重要漏项续查后，${result}；${leaders}。数量排除求学估计和已知重复叙述。Alex Krizhevsky有${byPerson.get('alex').uniqueSourced}条，DNNresearch只有2个独立创办/收购事实，不以重复叙述或公司所有产品凑数。见 **[逐主体覆盖与来源审阅表](./docs/event-enrichment-review.md)** 和[补录维护说明](./data/enrichment/README.md)。`);
text=text.replace(/^机构事件归属规则与覆盖缺口见.*\n\n?/m,'');
if(gapNote)text=text.replace('## 线上部署','机构事件归属规则与覆盖缺口见[机构归属复查](./docs/organization-event-attribution-review.md)。'+gapNote+'\n\n## 线上部署');
write('README.md',text);
text=read('data/README.md');
const start=text.search(/^以下为\d{4}-\d{2}-\d{2}资料补充/m),end=text.indexOf('情绪与重大程度独立判断：',start);
if(start<0||end<0)throw Error('Data guide snapshot boundaries changed.');
const snapshot=`以下为${catalog.meta.researchedOn}资料补充与重要漏项续查后的快照。历史事实截止日 \`meta.asOf\` 为 **${catalog.meta.asOf}**。

当前选集保留 **${selected.people.length}人、${selected.events.length}条源记录**。全量时间轴有 **${shown}件事件**，源数据已整理为一事一条、关联多人。另有${selected.events.length-rawMain}条早年档案。完整源档案有${catalog.people.length}人。

清理后的基础记录有${baseEvents.length}条，补录记录保留${newRecords}条；论文导入仍按正式标识和题名检查重复（本轮${enrichmentDuplicates.length}项合并），共享事实已直接整理到源数据，不使用展示层去重分组。${result}，${leaders}。目标统计排除求学估计和已知重复叙述。Alex Krizhevsky${byPerson.get('alex').uniqueSourced}条、DNNresearch2条为有检索说明的例外。${gapNote}完整表见[补充审阅报告](../docs/event-enrichment-review.md)，维护见[补录说明](./enrichment/README.md)。

| 项目 | 当前数量 | 含义 |
| --- | ---: | --- |
| 源档案人物 | ${catalog.people.length} | 界面选集${selected.people.length}人，无新增人物入口 |
| 机构及出版出处分组 | ${catalog.groups.length} | 含期刊、出版社，不能全算机构选择项 |
| 全量事件记录 | ${full} | 基础${baseEvents.length}条加补录${newRecords}条，一件事件一条数据，含早年档案 |
| 源档案中1980年起的记录 | ${count(inTimeline)} | 选集过滤后的全量时间轴有${shown}件，与源记录一一对应 |
| 显式配置 \`emotion\` | ${full} | 正面${polarity('positive')}、中性${polarity('neutral')}、负面${polarity('negative')}，每条有理由 |
| 显式重大标题 \`spotlight\` | ${major} | 单独指定字符串，不按情绪强度自动触发 |
| 显式普通 \`spotlight: false\` | ${ordinary} | 普通事件也有明确决定 |
| 有 \`sourceIds\` 的事件 | ${count(event=>event.sourceIds?.length>0)} | 全部可回查，索引核对不等于全文审读 |
| 日期精度：年／月／日 | ${precision('year')}／${precision('month')}／${precision('day')} | 以来源支持的精度录入 |
| 日期说明：verified／inferred／estimated | ${evidence('verified')}／${evidence('inferred')}／${evidence('estimated')} | 其余${full-documented}条无额外日期修订说明，不表示无来源 |

清理后的基础${baseEvents.length}条在既有事实基础上完成逐条情绪和重大展示判断；新增资料按批次查阅来源并逐条标注，不声称旧库全部来源重新完成事实审计。出生和${evidence('estimated')}条求学估计仍为中性、普通展示。本轮也补旧事件漏掉的人物关系，并修正X.com创业与Zip2交割的先后、Twitter交割日期、AI安全中期报告的官方首发阶段；日期细化同步相应履历与流转，未确定的月份不补造。

`;
write('data/README.md',text.slice(0,start)+snapshot+text.slice(end));
text=read('data/enrichment/README.md');
text=text.replace(/^(?:首轮补录|本轮补录及).*$/m,`本轮补录及不设条数上限的重要漏项续查已合入，静态审阅和事实指纹同步。核读日${catalog.meta.researchedOn}，历史事实截止${catalog.meta.asOf}。来源、逐条编辑决定、指纹、生成JSON和审阅表须一起维护。当前保留${selected.people.length}个人物入口，完整源档案${catalog.people.length}人。`);
text=text.replace(/^(?:补录后共|源档案共).*$/m,`源档案共${full}条，选集${selected.events.length}条。全量时间轴有${shown}件事件，一事一条并关联全部参与者。相对清理后的基础记录保留补录${newRecords}条，其中全量时间轴补录${report.summary.newRetainedRecords}件（${report.summary.newPapers}篇论文、${report.summary.newNonPaperRecords}件其他事件）。跨批次${enrichmentDuplicates.length}组重复论文已合并。`);
text=text.replace(/^- (?:48／49人、29／30机构达到30条|\d+／\d+位人物及补充前固定top30中的\d+家机构达到最低30条参考)。.*$/m,`- ${result}。${leaders}；梁文锋${byPerson.get('liang').uniqueSourced}条、任少卿${byPerson.get('shaoqing').uniqueSourced}条。`);
const marker='| `associations.mjs` |';
if(!text.includes('`*-continuation.mjs`')){
 const at=text.indexOf(marker),lineEnd=text.indexOf('\n',at);
 text=text.slice(0,lineEnd+1)+'| `*-continuation.mjs`、对应 notes | 领军人物重要漏项续查，含马斯克、黄仁勋、雷军及五位研究领军人物 |\n| `musk-ventures.mjs`、对应 notes | 马斯克跨领域创业、公共职务及Tesla关键阶段 |\n'+text.slice(lineEnd+1);
}
text=text.replace('此轮未提交、推送或发布。','');
text=text.replace(/^- 机构归属复查后的缺口：.*\n(?:\n)*/m,'').replace(/\n{3,}(?=逐主体数量见)/,'\n\n');
if(gapNote)text=text.replace('逐主体数量见','- 机构归属复查后的缺口：'+gapNote+'复查规则见[机构归属复查](../../docs/organization-event-attribution-review.md)。\n\n逐主体数量见');
write('data/enrichment/README.md',text);
console.log(JSON.stringify({sourceRecords:full,selectedRecords:selected.events.length,rawMain,shown,newRecords,leaders}));
