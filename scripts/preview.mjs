import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const rootFlag=process.argv.indexOf('--root');
if(rootFlag>=0&&!process.argv[rootFlag+1])throw new Error('Missing --root directory');
const root=rootFlag<0?fileURLToPath(new URL('../output/',import.meta.url)):resolve(process.argv[rootFlag+1]);
const port=Number(process.argv[2]||4173);
const resumeEditor=process.argv.includes('--resume-editor')?await(await import('./lib/resume-editor-server.mjs')).createResumeEditor(root,{port}):null;
if(resumeEditor)await resumeEditor.refresh();
const resumeUpload=resumeEditor||process.argv.includes('--resume-upload')?await(await import('./lib/resume-upload-server.mjs')).createResumeUpload(root,{port}):null;
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.mp3':'audio/mpeg','.m4a':'audio/mp4','.webp':'image/webp','.svg':'image/svg+xml'};
createServer(async(req,res)=>{
  try{
    if(resumeUpload&&await resumeUpload(req,res))return;
    if(resumeEditor&&await resumeEditor(req,res))return;
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const path=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
    if(!path.startsWith(resolve(root)+sep)){res.writeHead(403).end();return;}
    const file=await stat(path);
    if(!file.isFile()){res.writeHead(404).end();return;}
    let start=0,end=file.size-1,status=200;
    const headers={'Content-Type':types[extname(path)]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-store'};
    if(req.headers.range){
      const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if(!match||!match[1]&&!match[2]){res.writeHead(416,{'Content-Range':`bytes */${file.size}`}).end();return;}
      if(match[1]){start=Number(match[1]);end=match[2]?Math.min(Number(match[2]),end):end;}
      else start=Math.max(0,file.size-Number(match[2]));
      if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=file.size){res.writeHead(416,{'Content-Range':`bytes */${file.size}`}).end();return;}
      status=206;headers['Content-Range']=`bytes ${start}-${end}/${file.size}`;
    }
    headers['Content-Length']=end-start+1;
    res.writeHead(status,headers);
    if(req.method==='HEAD'){res.end();return;}
    const stream=createReadStream(path,{start,end});
    stream.on('error',()=>res.destroy());
    res.on('close',()=>stream.destroy());
    stream.pipe(res);
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
}).listen(port,'127.0.0.1',()=>console.log(`Preview: http://127.0.0.1:${port}/#candles`));
