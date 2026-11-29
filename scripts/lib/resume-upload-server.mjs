import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {createResumeEditor} from './resume-editor-server.mjs';

const project=fileURLToPath(new URL('../../',import.meta.url));
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const send=(res,status,data)=>res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(data));
function command(script,args,onProgress){
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[script,...args],{cwd:project,stdio:['ignore','pipe','pipe']});
    let output='',errors='';
    child.stdout.on('data',chunk=>{output+=chunk;for(const line of chunk.toString().split('\n')){try{const value=JSON.parse(line);if(value.status==='submitted')onProgress?.('extracting');}catch{}}});
    child.stderr.on('data',chunk=>{errors=(errors+chunk).slice(-4000);});
    child.on('error',reject);child.on('close',code=>code===0?resolve(output):reject(new Error(errors||'解析未完成，请重试')));
  });
}

export async function createResumeUpload(root,{port,parse=null,build=null}={}){
  assert(resolve(root).startsWith(resolve(project,'.preview')+sep),'Uploads require a private preview directory');
  const storage=resolve(root,'.resume-imports'),jobs=new Map(),editors=new Map();let receiving=false;await mkdir(storage,{recursive:true,mode:0o700});
  const folder=id=>{assert(uuid.test(id),'无效的简历草稿');return resolve(storage,id);};
  async function persist(job){
    const path=resolve(folder(job.id),'state.json'),next=path+'.next';
    const {active,...data}=job;await writeFile(next,JSON.stringify(data,null,2)+'\n',{mode:0o600});await rename(next,path);
  }
  async function get(id){
    if(jobs.has(id))return jobs.get(id);
    const job=JSON.parse(await readFile(resolve(folder(id),'state.json'),'utf8'));jobs.set(id,job);return job;
  }
  function presentation(job){return {id:job.id,status:job.status,filename:job.filename,message:job.message||'',pageCount:job.pageCount,
    summary:job.summary,editorUrl:'/resume-editor.html?draft='+job.id,viewBase:'/my-life/'+job.id+'/'};}
  async function editor(job){
    if(editors.has(job.id))return editors.get(job.id);
    const handler=await createResumeEditor(resolve(folder(job.id),'site'),{port,
      context:pack=>({draftId:job.id,stage:pack.workflow?.stage||'review',viewBase:'/my-life/'+job.id+'/',requireConfirmation:true}),
      onCommit:async pack=>{job.status=pack.workflow?.stage==='confirmed'?'confirmed':'review';job.summary={name:pack.facts.people[0].name,events:pack.facts.events.length+(pack.earlyLife?.events.length||0),pending:pack.undatedRecords.length};await persist(job);}});
    editors.set(job.id,handler);return handler;
  }
  async function process(job){
    job.active=true;
    try{
      const home=folder(job.id),analysis=resolve(home,'analysis');job.status='reading';await persist(job);
      const progress=stage=>{job.status=stage;};
      let pack;
      if(parse)pack=await parse({pdf:resolve(home,'input.pdf'),output:analysis,estimateEarlyLife:job.estimateEarlyLife,onProgress:progress});
      else{
        await command('scripts/parse-resume.mjs',['--pdf',resolve(home,'input.pdf'),'--out',analysis,...(job.estimateEarlyLife?['--estimate-early-life']:[])],progress);
        pack=JSON.parse(await readFile(resolve(analysis,'resume.json'),'utf8'));
      }
      pack.workflow={stage:'review'};pack.document.originalFilename=job.filename;
      const draft=resolve(home,'draft.json');await writeFile(draft,JSON.stringify(pack,null,2)+'\n',{mode:0o600});
      job.status='preparing';await persist(job);
      if(build)await build({pack,site:resolve(home,'site')});
      else await command('scripts/preview-resume.mjs',['--resume',draft,'--out',resolve(home,'site')]);
      const index=resolve(home,'site/index.html');let html=await readFile(index,'utf8');
      html=html.replaceAll('href="./resume-editor.html"','href="/resume-editor.html?draft='+job.id+'"');
      html=html.replaceAll('href="./resume-upload.html"','href="/resume-upload.html"');
      await writeFile(index,html,{mode:0o600});
      job.pageCount=pack.document.pageCount;job.summary={name:pack.facts.people[0].name,events:pack.facts.events.length+(pack.earlyLife?.events.length||0),pending:pack.undatedRecords.length};
      await editor(job);job.status='review';await persist(job);
    }catch(error){
      job.status='failed';
      const text=String(error.message);
      job.message=/401|authentication/i.test(text)?'解析服务的密钥暂不可用，请联系维护者':/3 MiB|3 MB/.test(text)?'PDF 超过 3 MB，请压缩后再试':/10 pages/.test(text)?'PDF 最多支持 10 页，请删去无关页后重试':/password|encrypted/i.test(text)?'PDF 有密码保护，请解密后重新上传':'解析未完成。请检查 PDF 是否可以正常打开，然后重新上传。';
      await persist(job);
    }finally{job.active=false;}
  }
  return async(req,res)=>{
    const url=new URL(req.url,'http://localhost'),path=decodeURIComponent(url.pathname);
    if(path.startsWith('/.resume-imports/')){res.writeHead(403).end();return true;}
    const view=path.match(/^\/my-life\/([a-f0-9-]+)\/(.*)$/);
    if(view){
      try{
        const job=await get(view[1]);
        if(job.status!=='confirmed'){res.writeHead(403).end('请先在编辑页确认加入');return true;}
        const asset=view[2]||'index.html';
        if(asset!=='index.html'&&!/^assets\/[a-zA-Z0-9_./-]+\.(?:js|mjs|css|svg|webp|mp3|m4a)$/.test(asset)||asset.split('/').some(part=>part==='..'||part.startsWith('.'))){res.writeHead(404).end();return true;}
        req.url='/.resume-imports/'+job.id+'/site/'+asset;return false;
      }catch{res.writeHead(404).end();return true;}
    }
    const draft=path==='/api/resume'?url.searchParams.get('draft'):null;
    if(draft){
      try{
        const job=await get(draft);if(!['review','confirmed'].includes(job.status)){send(res,409,{error:'简历尚未解析完成'});return true;}
        return await(await editor(job))(req,res);
      }catch(error){send(res,404,{error:'没有找到这份简历草稿，请从上传入口重新进入'});return true;}
    }
    if(!path.startsWith('/api/resume/uploads'))return false;
    const origin=req.headers.origin;
    if(origin&&origin!==`http://127.0.0.1:${port}`&&origin!==`http://localhost:${port}`){send(res,403,{error:'请从当前页面上传'});return true;}
    try{
      if(path==='/api/resume/uploads'&&req.method==='GET'){send(res,200,{available:true,maxBytes:3*1024*1024,maxPages:10});return true;}
      if(path==='/api/resume/uploads'&&req.method==='POST'){
        assert(req.headers['content-type']?.split(';')[0]==='application/pdf','只支持 PDF 文件');
        if(receiving||[...jobs.values()].some(job=>job.active)){send(res,429,{error:'上一份简历仍在解析，请稍后再上传'});return true;}
        receiving=true;
        try{
        const chunks=[];let size=0;
        for await(const chunk of req){size+=chunk.length;if(size>3*1024*1024){send(res,413,{error:'PDF 不能超过 3 MB'});return true;}chunks.push(chunk);}
        const bytes=Buffer.concat(chunks);assert(bytes.subarray(0,1024).includes(Buffer.from('%PDF-')),'文件不是有效的 PDF');
        let filename;try{filename=decodeURIComponent(req.headers['x-resume-filename']||'resume.pdf');}catch{filename='resume.pdf';}
        filename=filename.replace(/[\/\\\x00-\x1f]/g,'').slice(0,180)||'resume.pdf';
        const job={id:randomUUID(),filename,status:'reading',estimateEarlyLife:req.headers['x-estimate-early-life']==='true',createdAt:new Date().toISOString(),active:true};
        await mkdir(folder(job.id),{mode:0o700});await writeFile(resolve(folder(job.id),'input.pdf'),bytes,{mode:0o600,flag:'wx'});
        jobs.set(job.id,job);await persist(job);send(res,202,presentation(job));void process(job).catch(()=>{job.active=false;job.status='failed';});return true;
        }finally{receiving=false;}
      }
      const match=path.match(/^\/api\/resume\/uploads\/([a-f0-9-]+)$/);
      if(match&&req.method==='GET'){
        const job=await get(match[1]);
        if(!job.active&&!['review','confirmed','failed'].includes(job.status)){
          job.status='failed';job.message='解析服务已重启，这次解析未完成，请重新上传。';await persist(job);
        }
        send(res,200,presentation(job));return true;
      }
      send(res,405,{error:'不支持的请求'});
    }catch(error){send(res,error.code==='ENOENT'?404:400,{error:error.code==='ENOENT'?'没有找到这次上传':error.message});}
    return true;
  };
}
