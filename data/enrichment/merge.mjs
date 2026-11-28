// One shared paper record may link several people and verified institutions.
// Original editorial decisions and dates win when enriching an existing milestone.
const normalized=value=>String(value).normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const unique=values=>[...new Set(values)];
export function researchIdentityKeys(record,sources={}){
 if(!record.paper&&record.type!=='research')return [];
 const result=record.paper?['title:'+normalized(record.paper.title)]:[];
 for(const id of record.sourceIds||[]){
  const url=sources[id]?.url||'';
  const match=url.match(/arxiv\.org\/(?:abs|pdf|html)\/((?:\d{4}\.\d{4,5})|(?:[a-z-]+\/\d{7}))/i);
  if(match)result.push('arxiv:'+match[1]);
 }
 return result;
}
function mergePaper(previous,incoming,personIds){
 const bibliographies=[previous,incoming].filter(e=>e.paper);
 const candidateAuthors=bibliographies.filter(e=>!e.paper.selected);
 const best=(candidateAuthors.length?candidateAuthors:bibliographies).sort((a,b)=>b.paper.authors.length-a.paper.authors.length)[0];
 const identity=new Map([...(previous.paper?.authors||[]),...(incoming.paper?.authors||[])].filter(a=>a.person).map(a=>[normalized(a.name),a.person]));
 const authors=(best?.paper.authors||[]).map(a=>identity.has(normalized(a.name))?{...a,person:identity.get(normalized(a.name))}:a);
 const people=unique([...(previous.people||[]),...(personIds.has(previous.lane)?[previous.lane]:[]),
  ...(incoming.people||[]),...(personIds.has(incoming.lane)?[incoming.lane]:[]),...authors.flatMap(a=>a.person?[a.person]:[])]);
 const organizations=unique([...(previous.relatedOrganizations||[]),...(incoming.relatedOrganizations||[])]);
 return {...previous,sourceIds:unique([...previous.sourceIds,...incoming.sourceIds]),
  ...(people.length?{people}:{}),...(organizations.length?{relatedOrganizations:organizations}:{}),
  ...(best?{paper:{...(previous.paper||best.paper),authors,selected:!!best.paper.selected}}:{})};
}
export function mergeEnrichment(base,additions,sources,people){
 const personIds=new Set(people.map(person=>person.id)),records=base.map(e=>structuredClone(e));
 const lookup=new Map(),ids=new Set(records.map(e=>e.id)),deduplicated=[];
 for(let i=0;i<records.length;i++)for(const key of researchIdentityKeys(records[i],sources))if(!lookup.has(key))lookup.set(key,i);
 for(const raw of additions){
  if(ids.has(raw.id))throw Error('Duplicate enrichment ID: '+raw.id);
  ids.add(raw.id);
  const record=structuredClone(raw);
  if(record.paper)record.people=unique([...(record.people||[]),
   ...(personIds.has(record.lane)?[record.lane]:[]),...record.paper.authors.flatMap(author=>author.person?[author.person]:[])]);
  const paperKeys=researchIdentityKeys(record,sources);
  const existing=paperKeys.map(key=>lookup.get(key)).find(index=>index!==undefined);
  if(existing!==undefined){
   const before=records[existing];
   records[existing]=mergePaper(before,record,personIds);
   deduplicated.push({removed:record.id,retained:before.id,reason:'同一论文按正式标题或arXiv编号合并，保留真实人物和机构关联'});
   for(const key of paperKeys)lookup.set(key,existing);
  }else{
   const index=records.push(record)-1;
   for(const key of paperKeys)lookup.set(key,index);
  }
 }
 return {records,deduplicated};
}
