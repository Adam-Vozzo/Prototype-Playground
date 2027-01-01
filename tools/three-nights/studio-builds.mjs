// Keep the local Studio cards aligned with actual offline exports. Only the
// playable label/folder are automatic. Reviews and decisions are never edited.
import { readFile,writeFile } from 'node:fs/promises';
for(const slug of ['chimefall','moltwood','lowbeam']){
 const file='docs/'+slug+'/status.json';
 const status=JSON.parse(await readFile(file,'utf8'));
 const folder=slug+'.local/studio';
 const build=(await readFile(folder+'/index.html','utf8')).match(/20\d\d-\d\d-\d\d-[a-z]+/)?.[0];
 if(!build||!status.playable)throw new Error('Missing build for '+slug);
 if(status.playable.build!==build){
   status.playable.build=build;
   status.playable.folder='../../'+folder;
   await writeFile(file,JSON.stringify(status,null,2)+'\n');
 }
 console.log(status.game,build);
}
