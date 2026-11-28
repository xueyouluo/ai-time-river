import assert from 'node:assert/strict';

// User-approved 2026-11-27: 17 exclusions in round one, then Karen Simonyan,
// Mustafa Suleyman and Jared Kaplan. The other people remain: 49 in total.
export const personSelection={
  reviewedOn:'2026-11-27',targetMax:50,pendingRemovals:0,
  protectedIds:['leijun','greg','yaoshunyu-deepmind','yanjunjie','lisa','quoc'],
  excludedIds:[
    'zisserman','zhangpeng','yangzhenyuan','zhuwenjia','xiangyu',
    'daniela','shane','zhoujingren','huawu','leili','wang',
    'gomez','arthur','jakob','jiadeng','oriol','pachocki',
    'karen','mustafa','jared',
  ],
  // These founding facts have no separate organization-lane counterpart.
  institutionHistory:{'gomez-cohere':'cohere','jakob-inceptive':'inceptive','mustafa-inflection':'inflection'},
};

// Preserve the source archive and paper authorship. The application receives one
// curated catalog, so every picker, timeline and K-line shares the same scope.
export function curateCatalog(catalog,selection=personSelection){
  const peopleById=new Map(catalog.people.map(person=>[person.id,person]));
  const excluded=new Set(selection.excludedIds);
  assert.equal(excluded.size,selection.excludedIds.length,'Duplicate excluded person');
  for(const id of excluded)assert(peopleById.has(id),'Unknown excluded person: '+id);
  for(const id of selection.protectedIds){
    assert(peopleById.has(id),'Unknown protected person: '+id);
    assert(!excluded.has(id),'Explicitly retained person cannot be excluded: '+id);
  }
  const people=catalog.people.filter(person=>!excluded.has(person.id));
  const overage=Math.max(0,people.length-selection.targetMax);
  assert.equal(overage,selection.pendingRemovals,'Update the pending review count when the selection changes');
  const positions=catalog.positions.filter(role=>!excluded.has(role.person));
  const careerChanges=catalog.careerChanges.filter(change=>!excluded.has(change.person));
  const branchIds=new Set(careerChanges.map(change=>change.id));
  const member=entry=>{
    if(!excluded.has(entry.person))return entry;
    const {person,...named}=entry;
    return {...named,name:named.name||peopleById.get(person).name};
  };
  const retainedHistory=new Map(Object.entries(selection.institutionHistory));
  const organizations=new Set(catalog.groups.map(group=>group.id));
  for(const [id,org] of retainedHistory){
    assert(organizations.has(org),'Unknown institutional history target: '+org);
    assert(catalog.events.some(event=>event.id===id&&excluded.has(event.lane)),'Institutional history must refer to an excluded person: '+id);
  }
  const events=catalog.events.filter(event=>!excluded.has(event.lane)||retainedHistory.has(event.id)).map(event=>{
    const record={...event};
    if(record.people)record.people=record.people.filter(id=>!excluded.has(id));
    if(record.participants)record.participants=record.participants.map(member);
    if(record.paper)record.paper={...record.paper,authors:record.paper.authors.map(member)};
    if(record.branch&&!branchIds.has(record.branch))delete record.branch;
    if(retainedHistory.has(record.id)){
      record.lane=retainedHistory.get(record.id);
      const name=peopleById.get(event.lane).name;
      if(!record.participants?.some(entry=>entry.name===name))record.participants=[...record.participants||[],{name,role:'联合创办人'}];
    }
    return record;
  });
  return {meta:catalog.meta,people,groups:catalog.groups,sources:catalog.sources,
    events,positions,careerChanges,resources:catalog.resources};
}
