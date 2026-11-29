import {readFile,writeFile,mkdir,open,unlink,realpath,copyFile} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import * as catalog from '../data/catalog.mjs';
import {curateCatalog} from '../data/person-selection.mjs';
import {projectCatalogViews} from './lib/view-data.mjs';
import {mergeResumeCatalog} from './lib/resume-catalog.mjs';
import {addResumeEarlyLife} from './lib/resume-early-life.mjs';
import {refreshResumeEarlyLife} from './lib/resume-edit.mjs';
import {resumeDataRuntime} from './lib/resume-runtime.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2),value=key=>args[args.indexOf(key)+1];
assert(args.includes('--resume')&&args.includes('--out'),'Usage: node scripts/preview-resume.mjs --resume .preview/private/resume.json --out .preview/private/site');
const folder=resolve(value('--out'));
assert(folder.startsWith(resolve(root,'.preview')+sep),'Private preview must stay under .preview/, never the public output/');
await mkdir(folder,{recursive:true,mode:0o700});
assert((await realpath(folder)).startsWith(await realpath(resolve(root,'.preview'))+sep),'Private preview must not escape .preview/');
let lock;
try{
  lock=await open(resolve(folder,'.preview.lock'),'wx',0o600);await lock.writeFile(JSON.stringify({pid:process.pid,task:'private-resume-preview'}));
  let pack=JSON.parse(await readFile(resolve(value('--resume')),'utf8'));
  try{
    const edited=JSON.parse(await readFile(resolve(folder,'resume-edits/current.json'),'utf8'));
    assert.equal(edited.document.sha256,pack.document.sha256,'当前预览目录已有另一份简历的编辑记录，请使用新目录');pack=edited;
  }catch(error){if(error.code!=='ENOENT')throw error;}
  if(args.includes('--estimate-early-life'))pack=pack.earlyLife?.enabled?refreshResumeEarlyLife(pack):addResumeEarlyLife(pack,{reviewedOn:new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'})});
  // Public curation runs before the separate private overlay; its approved roster
  // and review gates are unchanged. Private facts never enter the public export.
  const merged=mergeResumeCatalog(curateCatalog(catalog),pack);
  const {viewData,directoryHistory}=projectCatalogViews(merged);
  const target=resolve(folder,'index.html');
  execFileSync(process.execPath,['scripts/build.mjs','--page',target],{cwd:root,stdio:'pipe'});
  const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
  await writeFile(resolve(folder,'assets/almanac-data.js'),resumeDataRuntime(viewData,directoryHistory),{mode:0o600});
  const person=pack.facts.people[0].id;
  let html=await readFile(target,'utf8');
  // Standalone notice is intentionally part of this private preview only.
  const reviewLabel=pack.reviewStatus==='user_confirmed'?'本人已确认加入':'AI 叙事建议待本人确认';
  const notice=`<aside style="padding:12px 18px;background:#253346;color:#ecf3ff;font:14px/1.6 system-ui">私人简历预览 · <span data-resume-review-status>${reviewLabel}</span> · 涨跌仅为叙事示意 · <a style="color:#a7e5ff" href="./resume-editor.html">编辑我的履历</a> · <a style="color:#a7e5ff" href="#time-river/${person}">查看我的时间之河</a> · <a style="color:#a7e5ff" href="#time-river/all">与其他人物同屏（我的人生常驻）</a> · <a style="color:#a7e5ff" href="#candles/${person}">查看人生 K 线</a> · <a style="color:#a7e5ff" href="#directory/${person}">查看个人档案</a> · <span data-resume-undated-count>${pack.undatedRecords.length}</span> 个无日期项目保留在草稿中</aside>`;
  html=html.replace('<body>','<body>'+notice);
  html=html.replace('</body>',`<script>if('BroadcastChannel' in window){const updates=new BroadcastChannel(${json('resume-data-'+person)});updates.onmessage=event=>{if(event.data?.type==='saved')location.reload();};}</script></body>`);
  await writeFile(target,html,{mode:0o600});
  await writeFile(resolve(folder,'private-catalog.json'),JSON.stringify(merged,null,2)+'\n',{mode:0o600});
  await writeFile(resolve(folder,'resume-preview.json'),JSON.stringify(pack,null,2)+'\n',{mode:0o600});
  await copyFile(resolve(root,'src/resume-editor.html'),resolve(folder,'resume-editor.html'));
  for(const file of ['resume-editor.js','resume-editor.css'])await copyFile(resolve(root,'src',file),resolve(folder,'assets',file));
  console.log(JSON.stringify({output:target,person,events:pack.facts.events.length+(pack.earlyLife?.events.length||0),estimatedEarlyLife:pack.earlyLife?.events.length||0,reviewStatus:pack.reviewStatus,river:'#time-river/'+person,candles:'#candles/'+person}));
}finally{if(lock){await lock.close();await unlink(resolve(folder,'.preview.lock'));}}
