import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

// Ship the same validators/editor to static hosting, with only platform imports
// adapted. No server, model key, or private data is part of these modules.
export async function writeResumeBrowserAssets(assetDir){
  const project=fileURLToPath(new URL('../../',import.meta.url));await mkdir(assetDir,{recursive:true});
  const modules={
    'resume-catalog.mjs':'scripts/lib/resume-catalog.mjs',
    'resume-edit.mjs':'scripts/lib/resume-edit.mjs',
    'resume-early-life.mjs':'scripts/lib/resume-early-life.mjs',
    'resume-runtime.mjs':'scripts/lib/resume-runtime.mjs',
    'event-review-schema.mjs':'data/event-review-schema.mjs',
    'subject-event-review-schema.mjs':'data/subject-event-review-schema.mjs',
    'resume-subject-reviews.mjs':'scripts/lib/resume-subject-reviews.mjs',
  };
  for(const [name,path] of Object.entries(modules)){
    const source=(await readFile(resolve(project,path),'utf8'))
      .replaceAll("'node:assert/strict'","'./resume-platform.mjs'")
      .replaceAll("'node:crypto'","'./resume-platform.mjs'")
      .replaceAll("'../../data/event-review-schema.mjs'","'./event-review-schema.mjs'")
      .replaceAll("'../../data/subject-event-review-schema.mjs'","'./subject-event-review-schema.mjs'");
    await writeFile(resolve(assetDir,name),source);
  }
  const portable=(await readFile(resolve(project,'src/resume-portable.mjs'),'utf8')).replaceAll('../scripts/lib/','./');
  await writeFile(resolve(assetDir,'resume-portable.mjs'),portable);
  for(const name of ['resume-platform.mjs','resume-local.js','resume-view.js'])await copyFile(resolve(project,'src',name),resolve(assetDir,name));
}
