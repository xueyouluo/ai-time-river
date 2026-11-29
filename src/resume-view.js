import {readLocalResume,loadPublicResumeViews,downloadResumeJSON} from './resume-local.js';
import {personalResumeViews} from './resume-portable.mjs';

const query=new URLSearchParams(location.search),id=query.get('local');
const notice=document.createElement('aside');notice.className='personal-notice';notice.setAttribute('aria-label','我的人生');
const style=document.createElement('style');style.textContent='.personal-notice{padding:12px 20px;background:#172334;border-bottom:1px solid #38485d;color:#dfe9f8;font:13px/1.8 system-ui;display:flex;align-items:center;gap:10px 18px;flex-wrap:wrap}.personal-notice a,.personal-notice button{color:#e1c88f}.personal-notice button{background:none;border:0;font:inherit;padding:0;cursor:pointer}.personal-notice [role=status]{color:#a5b6cc}.personal-notice a:focus-visible,.personal-notice button:focus-visible{outline:2px solid #e1c88f;outline-offset:4px}';
document.head.append(style);document.body.prepend(notice);
try{
  const [row,publicViews]=await Promise.all([readLocalResume(id),loadPublicResumeViews()]);
  if(row.pack.workflow.stage!=='confirmed'){
    location.replace('./resume-editor.html?local='+encodeURIComponent(id));
  }else{
    const [route,eventId]=location.hash.slice(1).split('/');
    const scoped=personalResumeViews(publicViews,row.pack,{allYears:query.get('years')==='all',eventId:route==='river-event'?eventId:null});
    document.querySelector('#aa-data').textContent=JSON.stringify(scoped.viewData);document.querySelector('#ad-history').textContent=JSON.stringify(scoped.directoryHistory);
    const name=document.createElement('strong');name.textContent=row.pack.facts.people[0].name+' · 我的人生';notice.append(name);
    const link=(text,href)=>{const a=document.createElement('a');a.textContent=text;a.href=href;notice.append(a);return a;};
    link('编辑经历','./resume-editor.html?local='+id);link('与人物同屏','#time-river/all');link('人生 K 线','#candles/'+row.pack.facts.people[0].id);
    const all=scoped.viewData.meta.privateResume.timelineMode==='all',url=new URL(location.href);
    const start=scoped.viewData.meta.privateResume.timelineStart;
    if(all){url.searchParams.delete('years');url.hash='river-event/'+start.eventId;}else url.searchParams.set('years','all');
    link(all?(start.kind==='first_event'?'回到我的人生起点':'从我的出生年开始'):'查看全部年份',url.pathname+url.search+url.hash);
    const backup=document.createElement('button');backup.type='button';backup.textContent='导出备份';backup.onclick=()=>downloadResumeJSON(row.pack);notice.append(backup);
    link('管理个人数据','./resume-upload.html');
    const hint=document.createElement('span');hint.setAttribute('role','status');hint.textContent='仅保存在当前浏览器 · 涨跌为叙事示意';notice.append(hint);
    const runtime=document.createElement('script');runtime.src='./assets/river-runtime.js';runtime.onerror=()=>{hint.textContent='图表加载失败，请刷新重试';};document.body.append(runtime);
    if('BroadcastChannel' in window){const channel=new BroadcastChannel('resume-data-'+row.pack.facts.people[0].id);channel.onmessage=e=>{if(e.data?.type==='saved')location.reload();};}
  }
}catch(error){
  const message=document.createElement('span');message.textContent=error.message;notice.append(message);
  const back=document.createElement('a');back.href='./resume-upload.html';back.textContent='导入我的数据 →';notice.append(back);
  for(const section of document.querySelectorAll('body>section,body>main'))section.hidden=true;
}
