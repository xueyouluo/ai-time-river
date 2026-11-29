import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {loadCoverageContext} from './lib/enrichment-coverage.mjs';
import * as catalog from '../data/catalog.mjs';
import {baseEvents} from '../data/catalog-facts.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
const project=fileURLToPath(new URL('../',import.meta.url));
const baseline=JSON.parse(readFileSync(join(project,'data/enrichment/baseline.json'),'utf8'));
const {data,measure}=loadCoverageContext(join(project,'output'));
const original=loadCoverageContext(curateCatalog({...catalog,events:baseEvents}));
const rows=kind=>baseline[kind].map(subject=>{
 const after=measure(subject.id),before=original.measure(subject.id).uniqueSourced;
 const subjectBaselineIds=new Set(subject.eventIds);
 const addedIds=after.uniqueEventIds.filter(id=>!subjectBaselineIds.has(id));
 const evidence=[...new Set(addedIds.flatMap(id=>data.events.find(e=>e.id===id)?.sourceIds||[]))];
 return {id:subject.id,name:subject.name,before,frozenBaselineUnique:subject.uniqueSourced,...after,addedUnique:after.uniqueSourced-before,
  meetsTarget:after.uniqueSourced>=baseline.target,remaining:Math.max(0,baseline.target-after.uniqueSourced),
  addedEventIds:addedIds,sourceIds:evidence};
});
const people=rows('people'),organizations=rows('organizations');
const baseIds=new Set(baseEvents.map(event=>event.id));
const added=data.events.filter(event=>!baseIds.has(event.id));
const report={reviewedOn:data.meta.researchedOn,asOf:data.meta.asOf,target:baseline.target,targetIsMinimum:true,maximumPerSubject:null,
 ranking:baseline.ranking,summary:{people:people.length,organizations:organizations.length,
  peopleMeetingTarget:people.filter(p=>p.meetsTarget).length,organizationsMeetingTarget:organizations.filter(p=>p.meetsTarget).length,
  selectedRecords:data.events.length,newRetainedRecords:added.length,
  newPapers:added.filter(e=>e.paper).length,newNonPaperRecords:added.filter(e=>!e.paper).length},people,organizations};
mkdirSync(join(project,'docs'),{recursive:true});
writeFileSync(join(project,'data/enrichment/coverage.json'),JSON.stringify(report,null,2)+'\n');
const table=subjects=>['| 主体 | 补充前 | 现在 | 新增独立事件 | 可见记录 | 估计 | 重复叙述 | 距30条 |',
 '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
 ...subjects.map(p=>`| ${p.name.replaceAll('|','/')} | ${p.before} | ${p.uniqueSourced} | +${p.addedUnique} | ${p.visible} | ${p.estimated} | ${p.duplicateNarratives} | ${p.remaining||'达标'} |`)].join('\n');
const text=[
 '# 人物与主要机构事件补充核对',
 `核对日：${report.reviewedOn}。资料截止：${report.asOf}。界面保持49位人物。`,
 '## 统计口径',
 '事件数量不设上限。30条仅是最低覆盖参考，达到后继续查漏，不以30、60或100条作为停止条件。已存在但漏关联的事件补充原记录关系，不重复复制。',
 '30条目标按时光之河实际主体筛选结果统计，从1980年起；排除标为 estimated 的求学估计，源数据已直接整理为一事一条，全部参与者关联到同一条事件，不另维护去重分组。真实的出生和已核实求学记录可计入。可见记录数额外保留，便于和界面核对，不能用它代替独立事件数。',
 '主要机构固定为补充前可见事件最多的30家，含企业和大学，排除出版出处；不在补充后重新排名规避低覆盖机构。基线保存在 data/enrichment/baseline.json。补充前/现在的独立计数均按当前共享事件规则复算；旧口径冻结数另保留于 frozenBaselineUnique，不修改原基线或重选机构。',
 `## 本轮结果\n\n人物达标 ${report.summary.peopleMeetingTarget}/49；机构达标 ${report.summary.organizationsMeetingTarget}/30。界面现有${data.events.length}条记录，其中保留本轮新记录${added.length}条（论文${report.summary.newPapers}、其他${report.summary.newNonPaperRecords}）。具体不足项如下表，不能把仍有缺口的主体称作已完成30条。`,
 '## 人物',table(people),'## 机构',table(organizations),
 '## 来源与复核',
 '新增事件的 sourceIds 指向同一目录模块中的来源；优先官方履历、本人文章、正式论文元数据及论文署名单位、组织原始公告和原始活动记录。论文采用所注明的首次公开阶段日期，不把投稿、接收、产品发布混为一谈；不凭现雇主或校友身份反推论文机构。跨主体共同论文在合并时保留一个事件及有证据的作者和机构关联。',
 '逐条情绪、重大/普通决定由编辑显式给出，并由静态事实指纹检查。新增事件不会自动按事件类型套默认情绪或重大程度。研究元数据可列出非选集作者姓名，但不能重新扩充人物选择器。',
 '完整可核对的事件ID与来源ID见 data/enrichment/coverage.json；研究说明见 data/enrichment/*-notes.md。修改资料后依次运行 node scripts/build.mjs 和 node scripts/review-enrichment.mjs。',
];
writeFileSync(join(project,'docs/event-enrichment-review.md'),text.join('\n\n')+'\n');
console.log(JSON.stringify(report.summary,null,2));
console.log('Below target:',[...people,...organizations].filter(p=>!p.meetsTarget).map(p=>`${p.id}:${p.uniqueSourced}`).join(', '));
