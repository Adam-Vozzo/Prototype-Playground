// Run against the single file game, including a hybrid desktop that reports
// touch hardware. No debug jumps or author hooks are needed for the handset.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir,writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const folder=process.argv[2]||'phone-game';
if(!/^[a-zA-Z0-9-]+$/.test(folder))throw Error('Use a local proof folder');
const dir='lowbeam.local/'+folder;
await mkdir(dir,{recursive:true});
const release=process.argv.includes('--game');
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true});
const log={errors:[],shots:[],sizes:[]};
p.setDefaultTimeout(100000);
p.on('pageerror',e=>log.errors.push(String(e)));
p.on('console',m=>{if(m.type()==='error')log.errors.push(m.text().slice(0,700));});
const key=k=>p.keyboard.press(k);
const act=k=>p.locator('[data-act="'+k+'"]:visible').first().click();
const device=k=>p.locator('.lb-callkeys [data-phone="'+k+'"]:visible').first().click({timeout:9000});
const stable=k=>p.waitForSelector('.lb-game:not([inert])[data-screen="'+k+'"]');
async function frames(n=4){
 await p.evaluate(n=>new Promise(resolve=>{const f=()=>--n<=0?resolve():requestAnimationFrame(f);requestAnimationFrame(f);}),n);
}
async function shot(id){
 await frames();
 await p.screenshot({path:dir+'/'+id+'.jpg',quality:94});
 log.shots.push(id);
}
async function size(width,height,mode){
 await p.setViewportSize({width,height});await frames();
 const layout=await p.evaluate(()=>{
   const face=document.querySelector('.lb-lcd'),box=face.getBoundingClientRect();
   const bad=[];
   for(const el of face.querySelectorAll('.lb-home,.lb-sheet,.lb-app,.lb-soft button,.lb-invitation,.lb-rows button')){
     const r=el.getBoundingClientRect();
     if(el.scrollWidth>el.clientWidth+2)bad.push([el.className,el.dataset.act,el.scrollWidth-el.clientWidth]);
     if(el.classList.contains('lb-app')&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==el)bad.push(['miss',el.dataset.act]);
   }
   return {outside:box.top<0||box.bottom>innerHeight+1||box.left<0||box.right>innerWidth+1,bad};
 });
 log.sizes.push({width,height,mode,...layout});
 await shot(mode+'-'+width);
}
try{
 const now=Date.now();
 await p.goto(pathToFileURL('lowbeam.local/'+(release?'Lowbeam.html':'studio/index.html')).href,{waitUntil:'domcontentloaded'});
 await p.waitForSelector('.lb-game:not([inert]) .lb-app');
 await p.waitForSelector('.lb-inlet',{state:'detached'});
 log.ready=Date.now()-now;
 await p.waitForTimeout(950);
 await p.waitForFunction(()=>document.fonts.ready);
 assert.equal(await p.locator('.lb-app').count(),9);
 assert.equal(await p.locator('.lb-hands').count(),0);
 assert.equal(await p.evaluate(()=>!!window.__lowbeam),!release);
 for(const wh of [[1440,900],[390,844],[320,568],[844,390],[568,320],[960,960],[1366,768],[1280,720]]){
   await size(...wh,'home');
 }
 await p.evaluate(()=>{
   window.inputLog=[];
   for(const name of ['click','pointerdown','pointerup','focusin','focusout'])document.addEventListener(name,e=>{
     const b=e.target.closest('button,input');
     window.inputLog.push([name,b?.dataset.phone||b?.dataset.act||e.target.className,document.querySelector('.is-dialled')?.dataset.act,!!document.querySelector('.is-folded')]);
   },true);
 });
 await device('fold');await p.waitForTimeout(590);await shot('cover');
 await p.locator('.lb-exterior').click({timeout:8000});
 await p.waitForTimeout(700);
 await device('right');
 assert.equal(await p.locator('.lb-app.is-dialled').getAttribute('data-act'),'list');
 await device('ok');await stable('list');
 await shot('roster');
 await act('rival-0');await shot('message');
 assert.match(await p.locator('[data-act="race"]').innerText(),/250/);
 await device('back');await stable('home');
 await key('9');await stable('settings');
 const slider=p.locator('[data-opt=response]');
 const response=Number(await slider.inputValue());
 await slider.focus();await key('ArrowRight');
 assert.equal(Number(await slider.inputValue()),response+.05);
 await device('left');assert.equal(Number(await slider.inputValue()),response);
 await shot('settings');await key('Escape');await stable('home');
 await p.locator('.lb-dialpad [data-phone="3"]').click({timeout:45000});await stable('tune');
 await size(1280,720,'garage');await size(390,844,'garage');await size(320,568,'garage');
 await p.fill('.lb-plate input','');
 await p.keyboard.type('1379');
 assert.equal(await p.locator('.lb-plate input').inputValue(),'1379');
 await shot('plate');
 await p.locator('.lb-soft .lb-back').tap();await stable('home');
 await p.locator('[data-act=help]').tap();await stable('help');await shot('guide');await key('Escape');
 await stable('home');
 await p.setViewportSize({width:1440,height:900});
 await key('8');await stable('frequency');await shot('relay');await key('Escape');
 await stable('home');await key('7');await stable('pass');await shot('summit');await act('course-1');await shot('descent');await key('Escape');
 await stable('home');
 await p.keyboard.down('w');await stable('drive');
 await frames(20);await p.keyboard.up('w');
 await shot('drive');assert.equal(await p.locator('.lb-hands').count(),0);
 await key('Escape');await stable('pause');await p.waitForTimeout(675);await shot('pause');
 await act('map');await frames(6);await shot('map');await key('g');await frames(12);await shot('fuel');await key('Escape');
 await frames(3);await stable('pause');await act('resume');await stable('drive');await frames();
 await key('Escape');await stable('pause');await act('home');await stable('home');
 assert.deepEqual(log.sizes.filter(x=>x.bad.length||x.outside),[]);
 assert.deepEqual(log.errors,[]);
}catch(err){
 log.input=await p.evaluate(()=>window.inputLog).catch(()=>undefined);log.errors.push(err.stack);await shot('error').catch(()=>{});process.exitCode=1;
}finally{
 await writeFile(dir+'/phone.json',JSON.stringify(log,null,2));
 console.log(JSON.stringify({errors:log.errors,ready:log.ready,shots:log.shots,sizes:log.sizes.filter(x=>x.bad.length||x.outside)}));
 await browser.close();
}
