// Rebuild the confirmed selection report; approved scope lives in person-selection.mjs.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {personSelection} from '../data/person-selection.mjs';
import {people as archivePeople} from '../data/catalog.mjs';
import {readBuiltData} from './lib/built-data.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const data=readBuiltData(resolve(root,'output'))['aa-data'];
const helpers=await Promise.all(['event-dates.js','visuals.js','river/routes.js'].map(path=>readFile(resolve(root,'src',path),'utf8')));
const {careerIndex,buildRiverScope}=vm.runInNewContext(helpers.join('\n')+'\n({careerIndex,buildRiverScope});');
const index=careerIndex(data),people=new Map(data.people.map(person=>[person.id,person]));

// Manually identified admissions hiding under the legacy work type.
const schooling=new Set(`altman-stanford jia-tsinghua jia-berkeley tangjie-tsinghua liang-zju yang-cmu yang-tsinghua kaiming-tsinghua shaoqing-ustc-undergrad gomez-oxford greg-mit elon-penn schulman-berkeley jared-harvard jumper-chicago wu-ucr ian-udem`.split(' '));
const educationProjects=new Set(['andrew-mooc','karpathy-education']);
const activities=new Set(`hinton-lectures-2026 hinton-dublin-2026 jensen-ntu-speech jensen-caltech-speech lisa-mit-commencement linjunyang-qwen-team zhou-qwen-columbia brown-claude-code seed-research-leads yang-research-retrospective jakub-2026 greg-icho`.split(' '));
// Both review rounds are confirmed; no further removals are proposed.
const decisions=[];
assert.equal(new Set(decisions.map(([id])=>id)).size,decisions.length);
for(const [id] of decisions)assert(people.has(id),'Unknown proposed person: '+id);
const proposed=new Map(decisions.map(([id,priority,reason])=>[id,{priority,reason}]));
const records=data.people.map(person=>{
  const scope=buildRiverScope({subjectIds:[person.id],events:data.events,people,
    orgs:index.orgs,branches:index.branches,spansFor:index.spansFor,meta:data.meta});
  const visible=scope.nodes.map(node=>node.record);
  const core=visible.filter(record=>record.dateEvidence?.kind!=='estimated'&&
    !(record.type==='life'&&record.short==='出生')&&
    (record.type!=='education'||educationProjects.has(record.id))&&
    !schooling.has(record.id)&&!activities.has(record.id));
  const unique=new Map();
  for(const event of core){
    const key=event.id;
    if(!unique.has(key))unique.set(key,[]);
    unique.get(key).push(event);
  }
  return {person,visible:visible.length,core:unique.size,events:[...unique.values()],decision:proposed.get(person.id)};
});
const removed=decisions.map(([id])=>records.find(row=>row.person.id===id)),kept=records.filter(row=>!row.decision);
const needed=Math.max(0,records.length-personSelection.targetMax);
assert.equal(needed,personSelection.pendingRemovals,'Review page is using a stale build');
assert(removed.every(row=>!personSelection.protectedIds.includes(row.person.id)));
const approvedNames=archivePeople.filter(person=>personSelection.excludedIds.includes(person.id)).map(person=>person.name).join('、');
const title=needed?'人物精简 · 待 review':'人物精简结果';
const status=`已按两轮确认名单移出 ${personSelection.excludedIds.length} 位独立人物。雷军、Greg Brockman、姚顺宇（DeepMind），以及闫俊杰、苏姿丰、Quoc Le 均保留。当前 ${records.length} 人，${needed?`还需确认 ${needed} 位移出`:`符合不超过 ${personSelection.targetMax} 人的要求`}。`;
const completion=needed?`以下 ${removed.length} 位仅为候选，尚未移除。`:'人物精简已完成，无待筛人物。';
const header=`# ${title}\n\n2026-11-27，依据当前构建（资料截止 ${data.meta.asOf}）。${status} **${completion}**\n\n移出个人入口和个人履历后，机构事实与原论文署名继续保留；原始资料保留在源档案中供追溯。\n\n“可见记录”使用网页相同的时间之河范围；“主线事件”去掉出生、估计入学、普通求学及活动回顾，直接统计已整理为一事一条的源数据，不另维护去重分组。具体事件 ID 见预览检查表。\n`;
const table=removed.length?`\n## 待 review 的候选\n\n| 人物 | 可见记录 | 主线事件 | 建议 | 原因与取舍 |\n| --- | ---: | ---: | --- | --- |\n`+removed.map(row=>`| ${row.person.name} | ${row.visible} | ${row.core} | ${row.decision.priority} | ${row.decision.reason} |`).join('\n'):'';
const keptList=records.map(row=>`| ${row.person.name} | ${row.visible} | ${row.core} |`).join('\n');
const markdown=header+table+`\n\n## 当前保留的 ${records.length} 人\n\n| 人物 | 可见记录 | 主线事件 |\n| --- | ---: | ---: |\n`+keptList+`\n\n## 已移出的 ${personSelection.excludedIds.length} 人\n\n${approvedNames}。\n\n## 范围与维护\n\n人物名单由 \`data/person-selection.mjs\` 统一控制，河面、年表、人物选择器和 K 线共用。当前待筛人数为 ${needed}；新增人物时构建仍检查 ${personSelection.targetMax} 人上限。移出人物在共用论文和机构事件中的姓名、角色继续显示，个人档案链接不再生成。\n\n重新生成：先构建，再运行 \`node scripts/review-person-selection.mjs\`。预览：\`http://127.0.0.1:4173/person-review.html\`。\n`;
await mkdir(resolve(root,'docs'),{recursive:true});
await writeFile(resolve(root,'docs/person-selection-review.md'),markdown);
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reviewRows=[...removed,...kept].map(row=>`<tr data-proposed="${Boolean(row.decision)}"><td><img alt="" width="40" height="40" src="./assets/people/${row.person.id}.webp"><a href="./index.html#directory/${escape(row.person.id)}">${escape(row.person.name)}</a></td><td>${row.decision?'待 review · '+row.decision.priority:'当前保留'}</td><td>${row.visible} / ${row.core}</td><td>${escape(row.decision?.reason||row.person.description)}<details><summary>查看主线事件与来源</summary>${row.events.map(group=>`<p>${group.map(event=>`${escape(event.date)} · ${escape(event.title)} <code>${escape(event.id)}</code>`).join('<br>')}<br>${[...new Set(group.flatMap(event=>event.sourceIds))].map(id=>`<a target="_blank" rel="noopener" href="${escape(data.sources[id].url)}">${escape(data.sources[id].publisher)} · ${escape(id)}</a>`).join(' / ')}</p>`).join('')}</details></td></tr>`).join('');
const document=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{margin:0 auto;max-width:1300px;padding:24px;background:#09121f;color:#e1e9f5;font:15px/1.7 system-ui}h1{font-size:26px}a{color:#8fd7ff}small{color:#a5b3c7}input,select{font:inherit;padding:10px;background:#122338;color:inherit;border:1px solid #45607d;border-radius:6px;margin:4px}table{border-collapse:collapse;width:100%;margin-top:20px}th,td{text-align:left;vertical-align:top;padding:12px;border-bottom:1px solid #304358}td:first-child{min-width:190px}td img{object-fit:cover;border-radius:50%;vertical-align:middle;margin-right:10px}td:nth-child(2){min-width:115px}td:nth-child(3){white-space:nowrap}summary{cursor:pointer;color:#a8c2df}code{font-size:11px;overflow-wrap:anywhere}details p{padding:8px;border-left:2px solid #426588;font-size:13px}.scroll{overflow:auto}@media(max-width:760px){body{padding:14px}table,thead,tbody,tr,th,td{display:block}thead{display:none}table{min-width:0}tr{padding:14px 0;border-bottom:1px solid #304358}td{min-width:0!important;border:0;padding:4px 0}td:nth-child(2),td:nth-child(3){display:inline-block;margin-right:16px}td:nth-child(3):before{content:"可见 / 主线：";color:#a5b3c7}.scroll{overflow:visible}}[hidden]{display:none!important}</style><h1>${title}</h1><p>${status}<strong>${completion}</strong></p><p>资料截止 ${data.meta.asOf}。“主线事件”剔除出生、估计入学、普通求学及活动回顾，直接使用一事一条的源数据。点击展开核对具体记录和来源。选择以故事密度、代表性及主线重叠为依据。</p><label>范围 <select id="scope">${needed?`<option value="proposed">待 review ${removed.length} 人</option>`:''}<option value="all">当前保留 ${records.length} 人</option></select></label><label>搜索 <input id="search" placeholder="姓名、公司、原因或事件"></label><div class="scroll"><table><thead><tr><th>人物（点名称查看完整档案）</th><th>建议</th><th>可见 / 主线</th><th>原因、取舍与事件证据</th></tr></thead><tbody>${reviewRows}</tbody></table></div><script>const scope=document.querySelector('#scope'),search=document.querySelector('#search');function filter(){for(const row of document.querySelectorAll('tbody tr')){const selected=scope.value==='all'||(scope.value==='proposed')===(row.dataset.proposed==='true');row.hidden=!selected||!row.textContent.toLowerCase().includes(search.value.toLowerCase());}}scope.addEventListener('change',filter);search.addEventListener('input',filter);filter();</script></html>`;
await writeFile(resolve(root,'output/person-review.html'),document);
console.log(JSON.stringify({current:records.length,approvedRemoved:personSelection.excludedIds.length,targetMax:personSelection.targetMax,pendingRemovals:needed,additionalCandidates:removed.length,complete:needed===0,
  candidates:removed.map(row=>({id:row.person.id,name:row.person.name,visible:row.visible,core:row.core,priority:row.decision.priority}))},null,2));
