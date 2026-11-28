import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {readBuiltData} from './built-data.mjs';
import {projectCatalogViews} from './view-data.mjs';
export function loadCoverageContext(folder){
  const data=typeof folder==='string'?readBuiltData(folder)['aa-data']:projectCatalogViews(folder).viewData;
  const scripts=['event-dates.js','visuals.js','river/routes.js'].map(file=>
    readFileSync(fileURLToPath(new URL('../../src/'+file,import.meta.url)),'utf8'));
  const {careerIndex,buildRiverScope}=vm.runInNewContext(scripts.join('\n')+'\n({careerIndex,buildRiverScope});');
  const index=careerIndex(data),people=new Map(data.people.map(person=>[person.id,person]));
  function measure(id){
    const nodes=buildRiverScope({subjectIds:[id],events:data.events,people,
      orgs:index.orgs,branches:index.branches,spansFor:index.spansFor,meta:data.meta}).nodes;
    const records=nodes.map(node=>node.record),sourced=records.filter(record=>record.dateEvidence?.kind!=='estimated');
    // The source catalog already stores one row per event. Coverage counts the
    // same records as the UI; there is no separately maintained identity table.
    return {visible:records.length,sourced:sourced.length,uniqueSourced:sourced.length,
      estimated:records.length-sourced.length,duplicateNarratives:0,
      eventIds:records.map(record=>record.id),uniqueEventIds:sourced.map(record=>record.id)};
  }
  return {data,measure};
}
