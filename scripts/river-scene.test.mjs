import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../src/event-dates.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('../src/river/scene.js',import.meta.url),'utf8');
const {buildRiverActorHistory:buildHistory,riverActorFrameAtEdge:frameAtEdge,riverEventAtEdge:eventAtEdge,riverSceneAnchor:sceneAnchor,layoutRiverEventCaptions:layoutCaptions,placeRiverCaptionsNearPoints:nearCaptions,riverActorMotionAt:actorMotion,riverTopVisibleActor:topActor,riverEventArrow:eventArrow,riverEventDateLabel:dateLabel,stackRiverEventCaptions:stackCaptions}=
  vm.runInNewContext(source+'\n({buildRiverActorHistory,riverActorFrameAtEdge,riverEventAtEdge,riverSceneAnchor,layoutRiverEventCaptions,placeRiverCaptionsNearPoints,riverActorMotionAt,riverTopVisibleActor,riverEventArrow,riverEventDateLabel,stackRiverEventCaptions});');
const event=(...ids)=>({ids});
const history=(nodes,pinned=[])=>buildHistory(nodes,pinned,node=>node.ids);
const names=frame=>[...frame.keys()];

test('only the top visible wave is emphasized, independent of current event participants',()=>{
  const actors=[
    {id:'top',target:1,alpha:1,y:160,highlight:false},
    {id:'current',target:1,alpha:1,y:220,highlight:true},
    {id:'coauthor',target:1,alpha:1,y:280,highlight:true},
  ];
  assert.equal(topActor(actors).id,'top');
  actors.reverse();
  assert.equal(topActor(actors).id,'top');
});

test('an incoming wave takes emphasis only after rising above the previous top wave',()=>{
  const incoming={target:1,alpha:1},previous={target:1,alpha:1};
  const enter={kind:'enter',from:440,to:160,delay:0,duration:900};
  const shift={kind:'shift',from:160,to:280,delay:0,duration:520};
  incoming.y=actorMotion(enter,0).y;previous.y=actorMotion(shift,0).y;
  assert.equal(topActor([incoming,previous],380),previous);
  incoming.y=actorMotion(enter,300).y;previous.y=actorMotion(shift,300).y;
  assert.equal(topActor([incoming,previous],380),previous);
  incoming.y=actorMotion(enter,900).y;previous.y=actorMotion(shift,900).y;
  assert.equal(topActor([incoming,previous],380),incoming);
});

test('hidden, offscreen and departing waves cannot take the top highlight',()=>{
  const visible={target:1,alpha:1,y:200};
  assert.equal(topActor([
    {target:0,alpha:1,y:80},
    {target:1,alpha:0,y:100},
    {target:1,alpha:1,y:440},
    visible,
  ],380),visible);
  assert.equal(topActor([],380),null);
  assert.equal(topActor([{target:1,alpha:1,y:440}],380),null);
});

test('dense consecutive cards use separate columns and rows instead of covering each other',()=>{
  const entries=[0,100,200].map((position,i)=>({id:String(i),ids:['person'],position}));
  const stacked=stackCaptions(entries,1,240,616);
  assert.deepEqual([...stacked].map(entry=>entry.captionRow),[0,0,1]);
  const horizontal=layoutCaptions(stacked.map(entry=>({id:entry.id,x:400+entry.position,groupX:400+entry.captionAnchor,
    row:entry.captionRow,column:entry.captionColumn,columns:entry.captionColumns})),154,770);
  const boxes=nearCaptions(stacked.map(entry=>({id:entry.id,x:400+entry.position,y:500,width:240,height:80,
    offsetY:entry.captionOffsetY,preferredLeft:horizontal.find(item=>item.id===entry.id).left})),154,770);
  for(let i=0;i<boxes.length;i++) for(let j=i+1;j<boxes.length;j++){
    const a=boxes[i],b=boxes[j];
    assert(a.left+a.width<=b.left||b.left+b.width<=a.left||a.top+a.height<=b.top||b.top+b.height<=a.top);
  }
});

test('unrelated or distant events do not push caption stacks further away',()=>{
  const stacked=stackCaptions([{ids:['a'],position:0},{ids:['b'],position:30},{ids:['a'],position:600}],1);
  assert.deepEqual([...stacked].map(entry=>entry.captionDepth),[0,0,0]);
  const mobile=stackCaptions([{ids:['a'],position:0},{ids:['a'],position:60}],1,152,152);
  assert.deepEqual([...mobile].map(entry=>entry.captionRow),[0,1]);
  assert.equal(mobile[1].captionOffsetY,-116);
});

test('caption staggering does not change while a wave rises or neighboring cards enter',()=>{
  const entries=stackCaptions([{id:'older',ids:['a'],position:0},{id:'newer',ids:['a'],position:100}],1,180,180);
  const newer=entries[1];
  for(let y=600;y>=300;y-=20){
    const point={id:newer.id,x:310,y,width:180,height:60,offsetY:newer.captionOffsetY,preferredLeft:220};
    const alone=nearCaptions([point],154,770)[0];
    const together=nearCaptions([{id:'older',x:300,y:230,width:180,height:60},point],154,770).find(item=>item.id===point.id);
    assert.deepEqual(together,alone);assert.equal(alone.left,220);assert.equal(alone.top,y-200);
  }
});
const {buildRiverScope:buildScope,riverActorsForEvent:actorsForEvent,riverPersonalOpeningNode:personalOpening}=vm.runInNewContext(
  readFileSync(new URL('../src/visuals.js',import.meta.url),'utf8')+'\n'+
  readFileSync(new URL('../src/river/routes.js',import.meta.url),'utf8')+'\n'+source+
  '\n({buildRiverScope,riverActorsForEvent,riverPersonalOpeningNode});');

test('a restored opening month focuses the personal birth rather than a public event sharing its date',()=>{
  for(const date of ['1990','1990-01','1990-01-01','1990-06-15']){
    const [year,month=1,day]=date.split('-').map(Number);
    const time=day?Date.UTC(year,month-1,day):(Date.UTC(year,month-1,1)+Date.UTC(year,date.length===4?12:month,1))/2;
    const birth={record:{id:'my-birth',date},time},other={record:{id:'public-event',date},time};
    const scope={nodes:[birth,other]},meta={privateResume:{timelineMode:'life',timelineStart:{eventId:'my-birth'}}};
    const restoredMonth=Date.UTC(new Date(time).getUTCFullYear(),new Date(time).getUTCMonth(),1);
    assert.equal(personalOpening(scope,meta,null),birth);
    assert.equal(personalOpening(scope,meta,restoredMonth),birth);
    assert.equal(personalOpening(scope,meta,Date.UTC(new Date(time).getUTCFullYear(),new Date(time).getUTCMonth(),16)),birth);
    assert.equal(personalOpening(scope,meta,time+32*86400000),null,'Later months must stay where the user left them');
    assert.equal(personalOpening(scope,{privateResume:{...meta.privateResume,timelineMode:'all'}},restoredMonth),null);
  }
});

test('a personal-only scope includes the visual year before its birth node without inventing an event',()=>{
  const person={id:'me',name:'本人'},birth={id:'my-birth',date:'1990-01-01',type:'life',short:'出生',lane:'me'};
  const scope=buildScope({subjectIds:['me'],persistentActors:['me'],events:[birth],people:new Map([['me',person]]),orgs:new Map(),branches:new Map(),spansFor:()=>[],
    meta:{coverageStart:1989,asOf:'2026-11-29',privateResume:{timelineMode:'life',timelineStart:{date:birth.date,eventId:birth.id}}}});
  assert.equal(scope.start,Date.UTC(1989,0,1));assert.equal(scope.nodes.length,1);
  assert.equal(scope.nodes[0].time,Date.UTC(1990,0,1));assert.equal(birth.date,'1990-01-01');
});

function categoryScope(category){
  const people=new Map(Array.from({length:6},(_,i)=>['p'+i,{id:'p'+i,name:'Person '+i}]));
  const orgs=new Map(Array.from({length:6},(_,i)=>['o'+i,{id:'o'+i,name:'Organization '+i}]));
  const events=Array.from({length:6},(_,i)=>({id:'event'+i,date:String(2000+i),lane:'o'+i,
    type:'work',people:['p'+i],relatedOrganizations:['o'+i],sourceIds:[]}));
  const subjectIds=[...(category==='people'?people:orgs).keys()];
  const scope=buildScope({subjectIds,events,people,orgs,branches:new Map(),spansFor:()=>[],meta:{coverageStart:1980,asOf:'2026-11-19'}});
  return {scope,people,orgs,owners:new Map([...people,...orgs])};
}

test('selecting every person keeps all matching events and rotates beyond the first five',()=>{
  const {scope,people,owners}=categoryScope('people');
  assert.equal(scope.nodes.length,6);assert.equal(scope.actorCategory,'people');assert.equal(scope.pinnedActors.length,0);
  const frames=buildHistory(scope.nodes,scope.pinnedActors,node=>actorsForEvent(node,scope,people,owners)).frames;
  assert.equal(frames.at(-1).size,5);assert(frames.at(-1).has('p5'));assert(!frames.at(-1).has('p0'));
});

test('selecting every institution displays institutions even when their events name people',()=>{
  const {scope,people,owners}=categoryScope('organizations');
  assert.equal(scope.actorCategory,'organizations');assert.equal(scope.pinnedActors.length,0);
  for(const node of scope.nodes) assert.deepEqual([...actorsForEvent(node,scope,people,owners)],[node.record.lane]);
});

test('bulk person selection does not add institution-only actors',()=>{
  const {scope,people,owners}=categoryScope('people');
  const unrelated={record:{lane:'o0',type:'product'},persons:[]};
  assert.deepEqual([...actorsForEvent(unrelated,scope,people,owners)],[]);
});

test('event dates stop at the known precision without unknown slots',()=>{
  assert.deepEqual({...dateLabel('1983')},{text:'1983',note:''});
  assert.deepEqual({...dateLabel('1980-10')},{text:'1980-10',note:''});
  assert.deepEqual({...dateLabel('2023-05-01')},{text:'2023-05-01',note:''});
  assert.deepEqual({...dateLabel({date:'2012-06',dateEvidence:{kind:'verified'}})},{text:'2012-06',note:''});
  assert.deepEqual({...dateLabel({date:'1987-09',dateEvidence:{kind:'inferred'}})},{text:'约 1987-09',note:'＊月份推断'});
});

test('only the next unread event can rise before reaching the center',()=>{
  const nodes=[event('a'),event('b'),event('c')];
  const entries=nodes.map((node,i)=>({node,position:i*300}));
  const frames=history(nodes);
  assert.deepEqual(names(frameAtEdge(frames,entries,-1,-300)),[]);
  assert.deepEqual(names(frameAtEdge(frames,entries,600,-1)),['a']);
  assert.deepEqual(names(frameAtEdge(frames,entries,600,0)),['b','a']);
  assert.equal(frameAtEdge(frames,entries,600,0),frameAtEdge(frames,entries,900,299));
  assert.deepEqual(names(frameAtEdge(frames,entries,900,300)),['c','b','a']);
  assert.deepEqual(names(frameAtEdge(frames,entries,600,-1)),['a']);
});

test('the next event still waits for its marker to enter the viewport',()=>{
  const nodes=[event('a'),event('b')],frames=history(nodes);
  const entries=nodes.map((node,i)=>({node,position:i*1000}));
  assert.deepEqual(names(frameAtEdge(frames,entries,800,200)),['a']);
  assert.deepEqual(names(frameAtEdge(frames,entries,1000,200)),['b','a']);
});

test('current details follow the admitted card at the right edge before its marker reaches center',()=>{
  const nodes=[event('a'),event('b'),event('c')];
  const entries=nodes.map((node,i)=>({node,position:i*1000}));
  assert.equal(eventAtEdge(entries,-1,-500),null);
  assert.equal(eventAtEdge(entries,999,400),nodes[0]);
  assert.equal(eventAtEdge(entries,1000,400),nodes[1]);
  assert.equal(eventAtEdge(entries,1400,800),nodes[1]);
  assert.equal(eventAtEdge(entries,2000,1400),nodes[2]);
  // Rewinding restores the card and details together.
  assert.equal(eventAtEdge(entries,1400,800),nodes[1]);
  assert.equal(eventAtEdge([],1000,400),null);
});

test('consecutive cards by the same person still update the current event individually',()=>{
  const nodes=[event('a'),event('a'),event('a')].map(node=>({...node,time:123}));
  const entries=nodes.map((node,i)=>({node,position:i*1000}));
  assert.equal(eventAtEdge(entries,1000,400),nodes[1]);
  assert.equal(eventAtEdge(entries,2000,1400),nodes[2]);
  assert.equal(eventAtEdge(entries,3000,2500),nodes[2]);
});

test('same-date events use their individual projected reading positions',()=>{
  const nodes=[event('a'),event('b'),event('c')].map(node=>({...node,time:123}));
  const entries=nodes.map((node,i)=>({node,position:500+i*100})),frames=history(nodes);
  assert.deepEqual(names(frameAtEdge(frames,entries,900,499)),['a']);
  assert.deepEqual(names(frameAtEdge(frames,entries,900,500)),['b','a']);
  assert.deepEqual(names(frameAtEdge(frames,entries,900,599)),['b','a']);
  assert.deepEqual(names(frameAtEdge(frames,entries,900,600)),['c','b','a']);
});

test('sequential arrivals preserve the five-person limit and pinned actors',()=>{
  const nodes=['a','b','c','d','e','f'].map(id=>event(id));
  const entries=nodes.map((node,i)=>({node,position:i*300}));
  assert.deepEqual(names(frameAtEdge(history(nodes,['selected']),entries,1800,1199)),['e','d','c','b','selected']);
  assert.deepEqual(names(frameAtEdge(history(nodes,['selected']),entries,1800,1200)),['f','e','d','c','selected']);
});

test('returning actors cannot take the top row before their predecessor is read',()=>{
  const nodes=['a','b','a','c'].map(id=>event(id));
  const entries=nodes.map((node,i)=>({node,position:i*100})),frames=history(nodes);
  assert.deepEqual(names(frameAtEdge(frames,entries,900,99)),['b','a']);
  assert.deepEqual(names(frameAtEdge(frames,entries,900,100)),['a','b']);
  assert.deepEqual(names(frameAtEdge(frames,entries,900,199)),['a','b']);
  assert.deepEqual(names(frameAtEdge(frames,entries,900,200)),['c','a','b']);
});

test('fills the five rows before removing anyone, without introducing future actors',()=>{
  const frames=history(['a','b','c','d','e','f'].map(id=>event(id))).frames;
  assert.deepEqual(names(frames[0]),['a']);
  assert.deepEqual(names(frames[1]),['b','a']);
  assert.deepEqual(names(frames[4]),['e','d','c','b','a']);
  assert.deepEqual(names(frames[5]),['f','e','d','c','b']);
});

test('moves the current actor to the top while preserving least-recent-event eviction',()=>{
  const nodes=['a','b','c','d','e','a','f'].map(id=>event(id));
  const {frames}=history(nodes);
  assert.deepEqual(names(frames[5]),['a','e','d','c','b']);
  assert.deepEqual(names(frames[6]),['f','a','e','d','c']);
  assert.equal(frames[6].get('a'),nodes[5]);
});

test('protects every current participant when a shared event replaces older actors',()=>{
  const nodes=['a','b','c','d','e'].map(id=>event(id));
  nodes.push(event('f','a','g','b'));
  assert.deepEqual(names(history(nodes).frames.at(-1)),['f','a','g','b','e']);
});

test('same-date events advance individually rather than prematurely adding later participants',()=>{
  const nodes=[event('a'),event('b'),event('c')].map(node=>({...node,time:123}));
  const {frames,indexByNode}=history(nodes);
  assert.deepEqual(names(frames[indexByNode.get(nodes[1])]),['b','a']);
});

test('explicitly selected actors stay pinned when other actors are replaced',()=>{
  const {initial,frames}=history(['a','b','c','d','e','f'].map(id=>event(id)),['selected']);
  assert.deepEqual(names(initial),['selected']);
  assert.deepEqual(names(frames.at(-1)),['f','e','d','c','selected']);
});

test('seeking backward restores the historical roster without changing later snapshots',()=>{
  const {frames}=history(['a','b','c','d','e','a','f'].map(id=>event(id)));
  assert.deepEqual(names(frames[6]),['f','a','e','d','c']);
  assert.deepEqual(names(frames[1]),['b','a']);
  assert.deepEqual(names(frames[6]),['f','a','e','d','c']);
});

test('five pinned subjects cannot be displaced or exceed capacity',()=>{
  const pinned=['a','b','c','d','e'];
  const {frames}=history([event('f','g','h')],pinned);
  assert.deepEqual(names(frames[0]),pinned);
});

function assertCaptionLayout(points,left,right){
  const result=layoutCaptions(points,left,right);
  assert.deepEqual([...result].map(item=>item.id).sort(),points.map(item=>item.id).sort());
  for(const item of result){
    assert(item.left>=left-0.001,'caption extends beyond the left edge');
    assert(item.left+item.width<=right+0.001,'caption extends beyond the right edge');
  }
  return result;
}

test('every visible point gets a caption, including points near both edges',()=>{
  const points=[{id:'previous',x:170},{id:'current',x:470},{id:'next',x:750}];
  const result=assertCaptionLayout(points,154,770);
  assert(result.every(item=>item.row===0));
});

test('dense same-date markers do not push or shrink each other’s captions',()=>{
  const points=Array.from({length:8},(_,i)=>({id:String(i),x:600+i*4}));
  const result=assertCaptionLayout(points,154,770);
  for(const point of points){
    const alone=layoutCaptions([point],154,770)[0];
    assert.deepEqual(result.find(item=>item.id===point.id),alone);
  }
});

test('narrow mobile layouts keep all captions inside the river',()=>{
  const points=[{id:'previous',x:160},{id:'current',x:190},{id:'next',x:230}];
  const result=assertCaptionLayout(points,126,278);
  assert.deepEqual([...result].map(item=>item.row),[0,0,0]);
});

test('an empty river has no orphaned captions',()=>{
  assert.equal(layoutCaptions([],154,770).length,0);
});

test('a new wave travels from below the viewport instead of fading in at its target',()=>{
  const entry={kind:'enter',from:430,to:180,delay:0,duration:900};
  assert.equal(actorMotion(entry,0).y,430);
  assert.equal(actorMotion(entry,450).y,305);
  assert.equal(actorMotion(entry,450).alpha,1);
  assert.equal(actorMotion(entry,900).y,180);
  assert.equal(actorMotion(entry,900).done,true);
});

test('the old wave can exit before replacement and row shifts begin',()=>{
  const entry={kind:'enter',from:430,to:300,delay:260,duration:900};
  const shift={kind:'shift',from:220,to:176,delay:260,duration:520};
  assert.equal(actorMotion(entry,200).y,430);
  assert.equal(actorMotion(shift,200).y,220);
  assert(actorMotion(entry,600).y<430);
  assert(actorMotion(shift,600).y<220);
  const exit=actorMotion({kind:'exit',from:132,to:430,delay:0,duration:260},260);
  assert.equal(exit.y,430);assert.equal(exit.alpha,0);assert.equal(exit.done,true);
});

test('reduced motion immediately places the wave at its destination',()=>{
  const pose=actorMotion({kind:'enter',from:430,to:180,delay:260,duration:900},0,true);
  assert.equal(pose.y,180);assert.equal(pose.done,true);
});

test('the event arrow connects the caption edge to the correct point',()=>{
  const arrow=eventArrow({left:200,top:8,width:160,height:72},{x:370,y:250});
  assert.equal(arrow.start.x,348);
  assert.equal(arrow.start.y,83);
  assert.equal(arrow.end.x,370);
  assert.equal(arrow.end.y,240);
  assert.equal(arrow.c2.x,370);
});

test('arrows do not detour when another caption crosses their path',()=>{
  const caption={left:126,top:8,width:214,height:72};
  const lower={left:126,top:88,width:214,height:92};
  const arrow=eventArrow(caption,{x:168,y:220},[caption,lower]);
  assert.deepEqual(arrow,eventArrow(caption,{x:168,y:220}));
  assert.equal(arrow.start.x,168);
  assert.equal(arrow.start.y,83);
  assert.equal(arrow.rail,undefined);
  assert.equal(arrow.end.x,168);
});

test('captions attach to their own point heights instead of sharing a top band',()=>{
  const points=[{id:'current',x:300,y:150,width:180,height:60,current:true},{id:'other',x:600,y:330,width:180,height:60}];
  const boxes=nearCaptions(points,154,770);
  for(const point of points){
    const box=boxes.find(box=>box.id===point.id);
    assert.equal(point.y-(box.top+box.height),24);
  }
  assert.notEqual(boxes[0].top,boxes[1].top);
});

test('a caption follows its wave point during vertical motion',()=>{
  const first=nearCaptions([{id:'a',x:300,y:180,width:180,height:60}],154,770)[0];
  const moved=nearCaptions([{id:'a',x:300,y:260,width:180,height:60}],154,770)[0];
  assert.equal(moved.top-first.top,80);
});

test('an entering card follows its own point through nearby cards without avoidance',()=>{
  const stationary={id:'current',x:300,y:230,width:180,height:60,current:true};
  const fixed=nearCaptions([stationary],154,770)[0];
  for(let y=600;y>=140;y-=10){
    const incoming={id:'nearby',x:310,y,width:180,height:60};
    const boxes=nearCaptions([stationary,incoming],154,770);
    assert.deepEqual(boxes.find(box=>box.id===stationary.id),fixed);
    assert.deepEqual(boxes.find(box=>box.id===incoming.id),nearCaptions([incoming],154,770)[0]);
    assert.equal(boxes.find(box=>box.id===incoming.id).top,y-84);
  }
});

test('narrow-screen boxes stay next to their own rows without horizontal overflow',()=>{
  const points=[{id:'current',x:190,y:180,width:152,height:60,current:true},{id:'other',x:230,y:330,width:152,height:60}];
  const boxes=nearCaptions(points,126,278);
  assert.equal(boxes.length,2);
  for(const box of boxes){assert(box.left>=126);assert(box.left+box.width<=278);}
  assert.equal(boxes[0].top,96);assert.equal(boxes[1].top,246);
});

test('side-positioned boxes use arrows pointing horizontally toward their circle',()=>{
  const arrow=eventArrow({left:330,top:200,width:180,height:60},{x:300,y:230});
  assert.equal(arrow.end.x,310);assert.equal(arrow.end.y,230);
  assert.equal(arrow.start.x,328);
});

test('events near the edge keep their own anchors even when their cards overlap',()=>{
  const points=[{id:'current',x:418,y:160,width:240,height:80,current:true},{id:'next',x:735,y:160,width:240,height:60}];
  const horizontal=layoutCaptions(points,154,770);
  const boxes=nearCaptions(points.map(point=>({...point,preferredLeft:horizontal.find(item=>item.id===point.id).left})),154,770);
  const [a,b]=boxes;
  assert.equal(a.left,298);assert.equal(b.left,530);
  assert.equal(a.width,240);assert.equal(b.width,240);
  assert.equal(160-a.top-a.height,24);assert.equal(160-b.top-b.height,24);
});

test('beat cues enter at the right edge while ordinary reading keeps its center anchor',()=>{
  for(const width of [320,390,844,1440]){
    const left=width<620?126:154,right=width-20;
    const anchor=sceneAnchor(left,right,true);
    assert.equal(anchor+22,right,'The current cue marker must fit exactly inside the right edge');
    assert(anchor>left+(right-left)*.7);
    assert.equal(sceneAnchor(left,right,false),left+(right-left)*.42);
  }
});
