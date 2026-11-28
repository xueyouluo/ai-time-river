import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import vm from 'node:vm';

// Match the browser's synchronous data hydration without running application UI.
export function readBuiltData(folder){
  const html=readFileSync(join(folder,'index.html'),'utf8');
  const nodes=new Map();
  for(const [,attributes,content] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
    if(!/type="application\/json"/.test(attributes))continue;
    const id=attributes.match(/id="([^"]+)"/)?.[1];
    if(id)nodes.set(id,{textContent:content});
  }
  if(html.includes('src="./assets/almanac-data.js"')){
    vm.runInNewContext(readFileSync(join(folder,'assets/almanac-data.js'),'utf8'),{
      document:{getElementById:id=>nodes.get(id)},
    });
  }
  return Object.fromEntries([...nodes].map(([id,node])=>[id,JSON.parse(node.textContent)]));
}
