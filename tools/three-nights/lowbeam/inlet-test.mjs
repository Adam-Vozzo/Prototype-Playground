import {chromium} from 'playwright';
import {mkdir,readFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const out='lowbeam.local/'+(process.argv[2]||'opening');
await mkdir(out,{recursive:true});
const html=(await readFile('lowbeam.local/Lowbeam.html','utf8')).split('<script>')[0]+'</body></html>';
assert.ok(html.includes('data:image/webp;'));
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
try {
 const page=await browser.newPage();
 await page.setContent(html);
 await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('.lb-inlet img').decode();});
 for(const [w,h] of [[1440,810],[1920,840],[768,1024],[390,844],[320,568],[844,390],[1024,860],[480,320]]){
   await page.setViewportSize({width:w,height:h});
   const metrics=await page.evaluate(()=>{
     const items=[...document.querySelectorAll('.lb-inlet div,.lb-inlet strong,.lb-inlet small,.lb-inlet span')];
     const bounds=items.map(el=>{
       const range=new Range();range.selectNodeContents(el);
       const r=range.getBoundingClientRect();
       return [r.left,r.top,innerWidth-r.right,innerHeight-r.bottom].map(Math.round);
     });
     const img=document.querySelector('.lb-inlet img');
     return {bounds,sw:img.naturalWidth,anim:getComputedStyle(img).animationName};
   });
   await page.screenshot({path:out+'/'+w+'.jpg',quality:94});
   assert.ok(metrics.sw>=1280&&metrics.bounds.flat().every(v=>v>0)&&metrics.anim!=='none',JSON.stringify({w,h,metrics}));
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
 console.log('8 static frame checks passed. Reduced motion has no animations.');
}finally{await browser.close();}
