import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as data from '../data/catalog.mjs';
const {eventActionLabel:label,eventDisplayTitle:title,eventRelations:relations,eventRelationsHTML:html,careerIndex}=vm.runInNewContext(
  readFileSync(new URL('../src/visuals.js',import.meta.url),'utf8')+';({eventActionLabel,eventDisplayTitle,eventRelations,eventRelationsHTML,careerIndex})');
const people=new Map(data.people.map(person=>[person.id,person])),index=careerIndex(data);
const event=id=>data.events.find(record=>record.id===id);
const related=(id,subjectId)=>relations(event(id),{subjectId,people,...index});

test('noun-only captions become actions with specific objects across event types',()=>{
  const expected={
    'wake-sleep':'共同发表醒眠算法论文','jensen-osu':'获得俄勒冈州立大学电气工程学士学位',
    'hinton-google':'Google 收购 DNNresearch，创办团队加入 Google','hinton-ucl':'赴 UCL 建立 Gatsby 研究单元',
    'gpt3-api':'公布 GPT-3 / OpenAI API 私测','llama2':'公开 Llama 2 权重',
    'openai-start':'OpenAI 对外宣布成立','altman-ceo':'OpenAI LP 公告确认 Sam 担任 CEO',
  };
  for(const [id,text] of Object.entries(expected))assert.equal(label(event(id),people),text,id);
  assert.match(title(event('wake-sleep'),people),/^共同发表醒眠算法论文 · The/);
});

test('every displayed caption includes an action and retains estimated-date qualifications',()=>{
  // Covers the complete catalog, not just the default subject or hand-picked papers.
  const action=/发表|发布|推出|提出|创办|创立|成立|加入|入职|离开|离任|卸任|回归|回任|重返|任|领导|带领|主持|获|取得|完成|毕业|入读|进入|考入|就读|攻读|学习|求学|转|访问|拜访|工作|研究|开发|创建|建立|联合|收购|合并|收录|公布|宣布|展示|开源|开放|亮相|上线|上市|交付|融资|出生|去世|逝世|诞生|战胜|击败|成为|启动|设立|开启|开设|回到|停止|退休|离职|参与|捐赠|辞|创作|邀请|当选|公开|开始|结束|讨论|扩展|介绍|提交|赢得|面临|支持|组建|讲解|交流|访学|接任|构建|注册|回顾|接管|前往|做博士后|孵化|赴|读|列入|列为|深造|可用|验证|启用|入选|对谈|接受|报道|通过|夺得|更新|预览|普及|内测|举办|突破|超过|达成|参加|谈|阐释|分享|见证|辨析|揭牌|升级|捐资|发言|撰写|阐述|呼吁|征集|论述|出席|设计|主讲|解析|增投|同意|偿还|签订|扩大|开工|撰文|捐建|强调|出版|举行|会见|决定|重写|捐出|交车|发射|试飞|入轨|授予|回收|资助|裁定|撤销|接住|恢复|接手|推动|带队|登台|演示|实现|改进/;
  for(const record of data.events){
    const text=label(record,people);
    assert(text&&action.test(text),record.id+': '+text);
    assert(!/^[、，,：:]/.test(text),record.id+': '+text);
    assert(!/发表\s*(?:共同)?发表/.test(text),record.id);
    if(record.dateEvidence?.kind==='estimated')assert.match(text,/估计/,record.id);
  }
});

test('related biography events keep the actual actor when viewed through another person',()=>{
  assert.match(label(event('ilya-stanford'),people,'hinton'),/Ilya/);
  assert(!label(event('hinton-google'),people,'hinton').startsWith('Geoffrey'));
  assert.equal(label({lane:'jensen',title:'黄仁勋、Hinton 等五人共同获奖',type:'award'},people),'黄仁勋、Hinton 等五人共同获奖');
});

test('publication authors remain people even when they have no local profile',()=>{
  const relation=related('wake-sleep','hinton');
  assert.equal(relation.kind,'people');assert.equal(relation.label,'共同研究');
  assert.deepEqual([...relation.entities].map(entity=>entity.name),['Peter Dayan','Brendan J. Frey','Radford M. Neal']);
  assert(relation.entities.every(entity=>!entity.id));
  assert(!html(relation).includes('<a'));
  assert(!relation.entities.some(entity=>entity.id==='science'));
  const solo=relations({...event('wake-sleep'),paper:{...event('wake-sleep').paper,authors:[{person:'hinton',name:'Geoffrey Hinton'}]},people:['hinton']},
    {subjectId:'toronto',people,...index});
  assert.equal(solo.label,'研究作者');
});

test('explicit person and organization connections differ and exclude the selected subject',()=>{
  const work=related('jensen-amd','jensen');
  assert.equal(work.kind,'organization');assert(work.entities.some(entity=>entity.id==='amd'));
  assert.deepEqual([...related('jensen-osu','jensen').entities].map(entity=>entity.id),['osu']);
  assert.equal(related('elon-spacex','spacex').label,'人物关联 · 机构关联');
  const mixed=related('dgx-spark-spacex','jensen');
  assert.equal(mixed.kind,'mixed');
  assert.deepEqual([...mixed.entities].map(entity=>entity.id),['elon','nvidia','spacex']);
  const organization=related('dgx-spark-spacex','nvidia');
  assert(!organization.entities.some(entity=>entity.id==='nvidia'));
  assert(organization.entities.some(entity=>entity.id==='jensen'));
  assert.equal(new Set(organization.entities.map(entity=>entity.id)).size,organization.entities.length);
});

test('single-person events do not invent coworkers or affiliated organizations',()=>{
  const relation=relations({lane:'hinton',people:['hinton'],type:'work'}, {subjectId:'hinton',people,...index});
  assert.equal(relation.entities.length,0);
  const untrusted=html({kind:'people',label:'人物交汇',entities:[{name:'<script>',label:'<script>',kind:'person'}]});
  assert(!untrusted.includes('<script>'));assert(untrusted.includes('&lt;script&gt;'));
});
