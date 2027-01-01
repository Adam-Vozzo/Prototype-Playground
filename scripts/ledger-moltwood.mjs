// Reproducible end-screen and journal diagnostics, outside the gameplay library.
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

const dir='moltwood.local/ledger';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({args:['--mute-audio']});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(5400);
 await p.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed=137');
 await p.waitForSelector('.mw-world');await p.evaluate(()=>document.fonts.ready);
 await p.evaluate(()=>{
   const {game:g}=window.moltwood;
   Object.assign(g.hero.parts,{thread:1,scale:2,moth:1,fin:2,whisker:1,crown:1});
   Object.assign(g.score,{victories:2,avoided:1,parries:37,fruit:405});
   g.hero.level=8;g.day=3;g.phase='won';
   g.watches.push({kind:'boar',seconds:5.73,defeated:true},{kind:'owl',seconds:35,defeated:false},{kind:'toad',seconds:17.828,defeated:true});
   g.land.sites.forEach(p=>p.awake=true);
 });
 await p.waitForSelector('.mw-end');
 await p.waitForTimeout(220);
 assert.equal(await p.locator('.mw-badge').count(),3);
 assert.equal(await p.getByRole('img',{name:/Nightkite outlasted/}).count(),1);
 await p.screenshot({path:dir+'/spring.png'});
 await p.getByRole('button',{name:'Follow the winter trail'}).tap();
 await p.waitForSelector('.mw-end',{state:'hidden'});
 await p.evaluate(()=>{
   const {game:g}=window.moltwood;
   g.watches.push({kind:'stag',seconds:21.44,defeated:true});
   g.phase='won';g.day=4;
 });
 await p.waitForSelector('.mw-end');await p.waitForTimeout(230);
 assert.equal(await p.locator('.mw-badge').count(),4);
 for(const [width,height] of [[1280,720],[844,390],[390,844],[320,568]]){
   await p.setViewportSize({width,height});
   await p.waitForTimeout(90);
   const report=await p.evaluate(()=>{
     const el=document.querySelector('.mw-end'),btn=document.querySelector('.mw-end .mw-primary');
     return {height:el.scrollHeight,spread:el.scrollWidth-el.clientWidth,action:Math.ceil(btn.getBoundingClientRect().bottom)};
   });
   console.log(width,report);
   assert(report.spread<=2);
   await p.screenshot({path:dir+'/thaw-'+width+'.png'});
 }
 const archive=async()=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('moltwood:fieldbook:1')).archive);
 const record=await archive();
 assert.equal(record.boar.defeated,1);assert.equal(record.toad.defeated,1);assert.equal(record.stag.defeated,1);
 assert.equal(record.owl.outlasted,1);
 await p.reload();await p.waitForSelector('.mw-world');
 await p.keyboard.press('Escape');
 await p.getByRole('button',{name:'Field notes'}).tap();
 await p.getByRole('button',{name:'Wildlife',exact:true}).tap();
 await p.getByRole('button',{name:'Hollowback'}).tap();
 assert.match(await p.locator('.mw-history').innerText(),/1 defeated · Best 5.7 s/);
 await p.screenshot({path:dir+'/record-320.png'});
 assert.deepEqual(await archive(),record);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
