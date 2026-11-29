import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createResumePackage,mergeResumeCatalog} from './lib/resume-catalog.mjs';
import {createResumeUpload} from './lib/resume-upload-server.mjs';

function fixture(){
  return createResumePackage({schemaVersion:2,document:{title:'测试简历'},person:{name:'测试用户',birthDate:null},organizations:[{id:'school',name:'测试大学'}],
    sources:{p1:{page:1,quote:'2008—2012 测试大学 本科'}},positions:[{id:'study',org:'school',start:'2008',end:'2012',ongoing:false,role:'本科',sourceIds:['p1']}],
    events:[{id:'study',date:'2008',precision:'year',type:'education',short:'本科入学',title:'进入测试大学学习',summary:'开始本科',relatedOrganizations:['school'],sourceIds:['p1']}],projects:[],careerChanges:[],undatedRecords:[],reviews:[{eventId:'study',score:0,spotlight:false,reason:'普通求学节点'}]},
    {namespace:'upload-test',pageCount:1,baseCatalog:{groups:[]}});
}
async function setup(parse){
  const root=await mkdtemp(resolve('.preview/resume-upload-test-'));await writeFile(resolve(root,'original.txt'),'unchanged');
  const handler=await createResumeUpload(root,{port:0,parse,build:async({pack,site})=>{
    await mkdir(resolve(site,'assets'),{recursive:true});await writeFile(resolve(site,'resume-preview.json'),JSON.stringify(pack));
    await writeFile(resolve(site,'private-catalog.json'),JSON.stringify(mergeResumeCatalog({meta:{coverageStart:1980,displayStart:1980,coverageEnd:2026,asOf:'2026-11-29'},people:[],groups:[],sources:{},events:[],positions:[],careerChanges:[],resources:[]},pack)));
    await writeFile(resolve(site,'index.html'),'<a href="./resume-editor.html">edit</a><span data-resume-undated-count>0</span>');
    await writeFile(resolve(site,'assets/almanac-data.js'),'// unchanged draft');
  }});
  const server=createServer(async(req,res)=>{if(await handler(req,res))return;
    // Same remapping contract as preview.mjs, without exposing arbitrary files.
    try{res.writeHead(200).end(await readFile(resolve(root,'.'+new URL(req.url,'http://localhost').pathname)));}catch{res.writeHead(404).end();}
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const base='http://127.0.0.1:'+server.address().port;
  return {root,base,upload:(body='%PDF-1.7 test',headers={})=>fetch(base+'/api/resume/uploads',{method:'POST',headers:{'Content-Type':'application/pdf','X-Resume-Filename':encodeURIComponent('我的简历.pdf'),...headers},body}),close:async()=>{await new Promise(done=>server.close(done));await rm(root,{recursive:true,force:true});}};
}
async function ready(t,id){
  for(let i=0;i<100;i++){const job=await(await fetch(t.base+'/api/resume/uploads/'+id)).json();if(['review','failed'].includes(job.status))return job;await new Promise(done=>setTimeout(done,10));}throw new Error('Upload timed out');
}
test('upload validates PDF, size and origin before making a model request',async()=>{
  let calls=0;const t=await setup(async()=>{calls++;return fixture();});
  try{
    assert.equal((await fetch(t.base+'/api/resume/uploads')).status,200);
    assert.equal((await t.upload('not a pdf')).status,400);
    assert.equal((await t.upload('text',{'Content-Type':'text/plain'})).status,400);
    assert.equal((await t.upload('%PDF-1.7',{'Origin':'https://other.example'})).status,403);
    assert.equal((await t.upload(Buffer.alloc(3*1024*1024+1))).status,413);assert.equal(calls,0);
  }finally{await t.close();}
});
test('a draft stays out of graphs until explicit confirmation, and keeps uploads and edits private',async()=>{
  let calls=0;const t=await setup(async({onProgress})=>{calls++;onProgress('extracting');return fixture();});
  try{
    const response=await t.upload();assert.equal(response.status,202);const {id}=await response.json();
    const job=await ready(t,id);assert.equal(job.status,'review');assert.equal(job.filename,'我的简历.pdf');assert.equal(calls,1);
    assert.equal((await fetch(t.base+job.viewBase)).status,403);
    const api=t.base+'/api/resume?draft='+id;let state=await(await fetch(api)).json();assert.equal(state.context.stage,'review');
    const patch=(baseRevision,operation)=>fetch(api,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({baseRevision,operation})});
    let changed=await patch(state.revision,{kind:'save-event',data:{title:'本人补充事件',date:'2020',type:'life',summary:'上传后修改',score:0,highlight:false}});
    assert.equal(changed.status,200);state=await changed.json();assert.equal(state.records.length,2);assert.equal(state.context.stage,'review');
    assert.equal((await fetch(t.base+job.viewBase)).status,403);assert.equal((await patch(0,{kind:'confirm-resume'})).status,409);
    const confirmed=await patch(state.revision,{kind:'confirm-resume'});assert.equal(confirmed.status,200);state=await confirmed.json();
    assert.equal(state.context.stage,'confirmed');assert.equal(state.pack.reviewStatus,'user_confirmed');
    const page=await fetch(t.base+job.viewBase);assert.equal(page.status,200);assert.match(await page.text(),new RegExp('/resume-editor.html\\?draft='+id));
    const runtime=await(await fetch(t.base+job.viewBase+'assets/almanac-data.js')).text();assert.match(runtime,/本人补充事件/);
    for(const path of ['.resume-imports/'+id+'/input.pdf','%2eresume-imports/'+id+'/input.pdf','.resume-imports/'+id+'/state.json','my-life/'+id+'/resume-preview.json','my-life/'+id+'/resume-edits/current.json'])assert([403,404].includes((await fetch(t.base+'/'+path)).status),path);
    assert.equal(await readFile(resolve(t.root,'original.txt'),'utf8'),'unchanged');
    const second=await(await t.upload()).json();await ready(t,second.id);assert.notEqual(second.id,id);
    assert.equal((await fetch(t.base+job.viewBase)).status,200);assert.equal((await fetch(t.base+second.viewBase)).status,403);
    const other=await(await fetch(t.base+'/api/resume?draft='+second.id)).json();assert.equal(other.records.length,1);
  }finally{await t.close();}
});
test('a failed parse retains a recoverable error and never admits a half-parsed profile',async()=>{
  const t=await setup(async()=>{throw new Error('HTTP 401 sensitive provider internals');});
  try{
    const response=await(await t.upload()).json(),job=await ready(t,response.id);assert.equal(job.status,'failed');assert.match(job.message,/密钥暂不可用/);assert(!job.message.includes('sensitive'));
    assert.equal((await fetch(t.base+job.viewBase)).status,403);assert.equal(await readFile(resolve(t.root,'original.txt'),'utf8'),'unchanged');
  }finally{await t.close();}
});
