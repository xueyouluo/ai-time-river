import {importLocalResume,listLocalResumes,readLocalResume,deleteLocalResume,downloadResumeJSON} from './resume-local.js';
const $=selector=>document.querySelector(selector),input=$('#life-data');
let uploading=false,skill='',removing=null;
function status(message,error=false){$('#status').textContent=message;$('#status').toggleAttribute('data-error',error);}
function chosen(){
  const file=input.files[0];$('#file-title').textContent=file?.name||'选择人生数据 JSON';
  $('#file-detail').textContent=file?`${(file.size/1024).toFixed(1)} KB · 点击可重新选择`:'点击选择，或拖入文件 · 最多 3 MB';
  const invalid=file&&(!/\.json$/i.test(file.name)||file.size>3*1024*1024||!file.size);
  $('#submit').disabled=!file||invalid||uploading;
  if(invalid)status(/\.pdf$/i.test(file.name)?'请先把 PDF 和上方说明交给自己的 Agent，生成 JSON 后再导入。':file.size>3*1024*1024?'JSON 文件不能超过 3 MB，请精简后导入。':'请选择有效的 JSON 数据文件。',true);
  else status(file?'准备好了，导入后可核对并修改。':'支持 Agent 生成的数据和从本网站导出的备份文件。');
}
input.addEventListener('change',chosen);
const zone=$('#file-zone');for(const name of ['dragover','dragenter'])zone.addEventListener(name,event=>{event.preventDefault();zone.dataset.drag='';});
for(const name of ['dragleave','drop'])zone.addEventListener(name,event=>{event.preventDefault();delete zone.dataset.drag;if(name==='drop'&&!uploading){input.files=event.dataTransfer.files;chosen();}});
$('#upload-form').addEventListener('submit',async event=>{
  event.preventDefault();if(uploading||$('#submit').disabled)return;uploading=true;$('#submit').disabled=true;status('正在校验并保存到当前浏览器…');
  try{const row=await importLocalResume(input.files[0],{estimateEarlyLife:$('#early-life').checked});location.assign('./resume-editor.html?local='+row.id);}
  catch(error){status('导入未完成：'+error.message,true);}
  finally{uploading=false;$('#submit').disabled=false;}
});
$('#copy-skill').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(skill);$('#copy-status').textContent='已复制。粘贴给你的 Agent，并附上个人资料即可。';}
  catch{$('#skill-preview').hidden=false;$('#show-skill').setAttribute('aria-expanded','true');const selection=getSelection(),range=document.createRange();range.selectNodeContents($('#skill-preview'));selection.removeAllRanges();selection.addRange(range);$('#copy-status').textContent='浏览器未允许自动复制，说明已展开并选中，可手动复制或下载。';}
});
$('#show-skill').addEventListener('click',()=>{const show=$('#skill-preview').hidden;$('#skill-preview').hidden=!show;$('#show-skill').setAttribute('aria-expanded',String(show));$('#show-skill').textContent=show?'收起说明':'查看完整说明';});
try{
  const response=await fetch('./assets/time-river-life/SKILL.md');if(!response.ok)throw Error();skill=await response.text();$('#skill-preview').textContent=skill;$('#copy-skill').disabled=false;
}catch{$('#copy-status').textContent='说明暂时未能加载，请刷新重试，或点击下载 SKILL.md。';}
async function saved(){
  try{
    const rows=await listLocalResumes();$('#saved').hidden=!rows.length;$('#saved-list').replaceChildren();
    for(const row of rows){
      const item=document.createElement('article'),info=document.createElement('div'),name=document.createElement('strong'),description=document.createElement('small'),actions=document.createElement('div');
      item.className='saved-row';name.textContent=row.name;description.textContent=`${row.count} 条记录 · ${row.stage==='confirmed'?'已加入':'待核对'}`;info.append(name,description);actions.className='saved-actions';
      const edit=document.createElement('a');edit.href='./resume-editor.html?local='+row.id;edit.textContent='编辑';actions.append(edit);
      if(row.stage==='confirmed'){const view=document.createElement('a');view.href='./my-life.html?local='+row.id+'#time-river/all';view.textContent='观看';actions.append(view);}
      const backup=document.createElement('button');backup.type='button';backup.textContent='导出';backup.onclick=async()=>{try{downloadResumeJSON((await readLocalResume(row.id)).pack);}catch(e){status(e.message,true);}};
      const remove=document.createElement('button');remove.type='button';remove.textContent='删除';remove.onclick=()=>{removing=row.id;$('#delete-dialog').showModal();};actions.append(backup,remove);item.append(info,actions);$('#saved-list').append(item);
    }
  }catch(error){status(error.message,true);}
}
$('#delete-cancel').onclick=()=>$('#delete-dialog').close();
$('#delete-confirm').onclick=async()=>{try{await deleteLocalResume(removing);$('#delete-dialog').close();await saved();}catch(error){status(error.message,true);}};
await saved();
