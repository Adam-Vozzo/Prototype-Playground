// Constructed shore poses and the fully discovered journal. Diagnostic frames
// go only to the scratch folder, never to the live-play capture library.
import {strict as assert} from 'node:assert';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {allSpecies} from '../src/prototypes/moltwood/bestiary.ts';
import {fishingGrounds,RECOVER,RETURN,THRUST} from '../src/prototypes/moltwood/heron.ts';
import {makeLand} from '../src/prototypes/moltwood/world.ts';
const dir='moltwood.local/shore',seed=137;
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({args:['--mute-audio']});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
 const errors=[];
 p.setDefaultTimeout(5000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(seen=>{
   const key='moltwood:fieldbook:1',data=JSON.stringify({known:[],seen,wins:2,runs:4});
   localStorage.setItem(key,data);sessionStorage.setItem(key,data);
 },allSpecies);
 await p.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed='+seed);
 await p.waitForSelector('.mw-world');await p.evaluate(()=>document.fonts.ready);
 const samples=await p.evaluate(({spot,thrust,rest,retract})=>{
   const {game:g,view:v}=window.moltwood;
   const b=g.beasts.find(a=>a.kind==='fox'),h=g.hero;
   g.beasts=[b];g.fruits=[];g.comet.stage='home';g.day=1;
   Object.assign(b,{...spot,kind:'heron',mode:'wander',face:1,wait:0,timer:.9,windup:.76,r:12,max:14,hp:14,
     attack:'jab',swimming:true,target:{x:spot.x+61,y:spot.y+14},stride:0});
   Object.assign(h,{x:spot.x+76,y:spot.y+47,swimming:true});
   Object.assign(v.camera,{x:h.x,y:h.y});
   v.advance(1/60);v.time=2.8;
   const out=Object.assign(document.createElement('canvas'),{width:3*180,height:3*145});
   const c=out.getContext('2d');
   const pages=[];
   const paint=(i,mode,timer)=>{
     b.mode=mode;b.timer=timer;b.retract=mode==='rest'?retract-(rest-timer):0;
     v.frame();
     c.drawImage(v.scene,b.x-v.shift.x-74,b.y-v.shift.y-75,180,145,i%3*180,Math.floor(i/3)*145,180,145);
     if(i===3 || i===6)pages.push(v.scene.toDataURL().split(',')[1]);
   };
   paint(0,'wander',.9);paint(1,'warn',.68);paint(2,'warn',.26);paint(3,'warn',.1);
   paint(4,'rush',thrust*.75);paint(5,'rush',thrust*.5);paint(6,'rest',rest);
   paint(7,'rest',rest-.11);paint(8,'dazed',1);
   return [out.toDataURL().split(',')[1],...pages];
 },{spot:fishingGrounds(makeLand(seed))[0],thrust:THRUST,rest:RECOVER,retract:RETURN});
 for(const [i,data] of samples.entries())await writeFile(dir+'/dive-'+i+'.png',Buffer.from(data,'base64'));
 await p.keyboard.press('Escape');
 await p.getByRole('button',{name:'Field notes'}).click();
 await p.getByRole('button',{name:'Wildlife',exact:true}).click();
 const bird=p.getByRole('button',{name:'Needlebill'});
 await bird.tap();
 for (const [width,height] of [[1280,720],[844,390],[390,844],[320,568]]){
   await p.setViewportSize({width,height});
   await p.getByRole('button',{name:'Rimeheart'}).tap();await bird.tap();
   await p.locator('.mw-entry').scrollIntoViewIfNeeded();
   assert.equal(await p.locator('.mw-gallery button').count(),allSpecies.length);
   assert.equal(await p.locator('.mw-entry h3').textContent(),'Needlebill');
   const report=await p.evaluate(()=>{
     const main=document.querySelector('.mw-wildlife');
     return {height:main.scrollHeight,spread:main.scrollWidth-main.clientWidth,
       touch:Math.min(...[...main.querySelectorAll('button')].map(e=>e.getBoundingClientRect().height))};
   });
   console.log(width,report);
   assert(report.touch>=39&&report.spread<=2&&report.height<=height);
   await p.screenshot({path:dir+'/book-'+width+'.png'});
   await p.getByRole('button',{name:'Glintsaw'}).tap();
   const over=await p.locator('.mw-wildlife').evaluate(e=>[e.scrollHeight,e.scrollWidth-e.clientWidth]);
   assert(over[0]<=height&&over[1]<=2);
   await p.screenshot({path:dir+'/saw-'+width+'.png'});
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
