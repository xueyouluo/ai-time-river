import test from 'node:test';
import assert from 'node:assert/strict';
import {dateFromParts,daysInMonth,insertionInfo,dateLabel,calendarDays} from '../src/resume-editor-controls.js';

test('date controls preserve the chosen precision without inventing a month or day',()=>{
  const parts={year:'2008',month:'9',day:'12'};
  assert.equal(dateFromParts('year',parts),'2008');assert.equal(dateFromParts('month',parts),'2008-09');assert.equal(dateFromParts('day',parts),'2008-09-12');
  assert.equal(dateFromParts('unknown',parts),'');assert.equal(dateFromParts('month',{year:'2008'}),'');assert.equal(dateFromParts('day',{year:'2008',month:'9'}),'');
  assert.equal(dateLabel('2008'),'2008 年');assert.equal(dateLabel('2008-09'),'2008 年 9 月');assert.equal(dateLabel('2008-09-12'),'2008 年 9 月 12 日');
});
test('date controls reject impossible leap dates and incomplete years',()=>{
  assert.equal(daysInMonth('2024','2'),29);assert.equal(daysInMonth('2100','2'),28);assert.equal(daysInMonth('2000','2'),29);
  assert.equal(dateFromParts('day',{year:'2024',month:'2',day:'29'}),'2024-02-29');
  for(const parts of [{year:'2023',month:'2',day:'29'},{year:'2024',month:'4',day:'31'},{year:'2024',month:'13',day:'1'},{year:'20',month:'2',day:'1'}])assert.equal(dateFromParts('day',parts),'');
});
test('the calendar starts on Monday and offers only valid dates for its month',()=>{
  const leap=calendarDays(2024,2);assert.equal(leap.length,42);assert.deepEqual(leap.slice(0,4),[null,null,null,'2024-02-01']);
  assert.equal(leap.filter(Boolean).length,29);assert(leap.includes('2024-02-29'));assert(!calendarDays(2023,2).includes('2023-02-29'));
  assert.equal(calendarDays(2024,4)[0],'2024-04-01');
});
const rows=[{id:'a',title:'本科入学',date:'2008'},{id:'b',title:'毕业',date:'2012-06'},{id:'c',title:'开始工作',date:'2012-09'},{id:'d',title:'待补项目',date:''}];
test('insertion preview locates earlier, middle and later records and leaves pending records at the end',()=>{
  const middle=insertionInfo(rows,{date:'2010'});assert.equal(middle.index,1);assert.match(middle.summary,/本科入学.*之后.*毕业.*之前/);
  assert.equal(insertionInfo(rows,{date:'2000'}).index,0);assert.equal(insertionInfo(rows,{date:'2020'}).index,3);
  const pending=insertionInfo(rows,{date:''});assert.equal(pending.index,4);assert(pending.pending);assert.match(pending.summary,/不进入图表/);
});
test('an edited event is excluded from its own neighbors and equal dates are described as a group',()=>{
  const moved=insertionInfo(rows,{id:'b',date:'2015'});assert.equal(moved.index,2);assert(!moved.summary.includes('毕业'));
  const same=insertionInfo(rows,{date:'2008'});assert.match(same.summary,/1 条同年记录/);
  const first=insertionInfo([],{date:'2010'});assert.match(first.summary,/第一条事件/);
});
