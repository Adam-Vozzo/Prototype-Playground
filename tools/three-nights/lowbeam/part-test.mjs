// Time the inspection against the actual garage camera, without depending on
// the wall time of a screenshot on a throttled desktop.
import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const out='lowbeam.local/'+(process.argv[2]||'installed');
await fs.mkdir(out,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const errors=[];
try {
 const page=await b.newPage({viewport:{width:1360,height:768},hasTouch:true});
 page.setDefaultTimeout(28000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
 await page.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await page.waitForFunction(()=>window.__lowbeam?.world);
 const click=id=>page.locator('[data-act="'+id+'"]').first().click();
 await page.evaluate(()=>Object.assign(window.__lowbeam.profile,{beaten:5,cash:48000,air:[{time:45,score:4}]}));
 await click('tune');await page.waitForSelector('.lb-tune');
 const shot=async name=>page.screenshot({path:out+'/'+name+'.jpg',quality:95});
 for(const model of [0,1,2]){
  if(model)await click('model-'+model);
  assert.equal(await page.evaluate(()=>window.__lowbeam.world.active),model);
  for(const i of [0,1,2]){
    const frames=await page.evaluate(part=>{
      const w=window.__lowbeam;
      const before=w.profile.cash;
      document.querySelector('[data-act="part-'+part+'"]').click();
      const r=w.world;
      const captures=[];
      for(const dt of [.37,.82,2.44]){
        r.render(w.drive(),dt,true,true);
        captures.push(r.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]);
      }
      return {cash:w.profile.cash,before,captures,level:w.profile.upgrades[part],metric:document.querySelector('[data-act="part-'+part+'"]').innerText};
    },i);
    assert.equal(frames.level,1);assert.ok(frames.before>frames.cash);
    assert.ok(frames.metric.includes('→'));console.log(model,i,frames.metric.replaceAll('\n','  '));
    for(const j of [0,1,2]) await fs.writeFile(out+'/'+model+'-'+i+'-'+j+'.jpg',Buffer.from(frames.captures[j],'base64'));
  }
  await page.locator('[data-act=part-2]').scrollIntoViewIfNeeded();await shot('stats-'+model);
 }
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(240);await shot('before-pinch');
 const cdp=await page.context().newCDPSession(page);
 const gesture=(type,dx)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dx?[{id:0,x:195-dx,y:185},{id:1,x:195+dx,y:185}]:[]});
 await gesture('touchStart',32);await gesture('touchMove',67);await gesture('touchMove',125);await gesture('touchEnd',0);
 await page.waitForTimeout(180);await shot('pinch');
 assert.equal(await page.locator('.lb-orbit-tip').count(),0);
 assert.deepEqual(errors,[]);
}finally{await b.close()}
