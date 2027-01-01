// A reproducible ninety-second opening. The simulator uses only player
// actions. Each chosen checkpoint then accepts real live mouse or touch input.
import {chromium} from 'playwright';
import {recordDeck} from './film-chimefall.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {Foundry,BELL,STEP} from '../src/prototypes/chimefall/world.ts';
import {items,price} from '../src/prototypes/chimefall/catalogue.ts';
import {KEY,exportSave} from '../src/prototypes/chimefall/save.ts';
const dir=process.env.CHIMEFALL_QA||'chimefall.local/prologue';
const url=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const mode=process.argv[2]||'opening';
const touch=process.argv.includes('phone');
const reduced=process.argv.includes('reduced');
const toggled=mode==='toggle';
const film=mode==='film';
const viewport=touch?{width:320,height:568}:{width:1280,height:720};
if(film)viewport.height=848;
const label=mode+(touch?'-phone':'')+(reduced?'-reduced':'');
const prefs={effects:73,music:54,toggle:toggled,mute:false,reduced};
const at=new Map();
await mkdir(dir,{recursive:true});
function record(){
 const w=new Foundry();
 const log=[];
 const steps=[0,3,6,10,16,24,35,45,53,70,82,90];
 let hand=0,swept=0,requested=0;
 for(let i=0;i<=90/STEP;i++){
   if(i%60===0&&steps.includes(i/60)){
     at.set(i/60,exportSave(w,prefs));
     log.push({sec:i/60,wallet:w.gold,total:w.total,loads:w.delivered,
       peaks:w.choices.length,waiting:w.waiting,crew:Object.values(w.levels),
       blows:w.strikes,manual:hand,swept,requested,peals:w.peals,signals:w.signals});
   }
   const frame=i%600;
   const sweeping=frame>=426&&frame<494;
   if(sweeping){if(w.sweep(BELL+20*Math.sin(i/24)))swept++;requested++;}
   else if(w.strike(true,w.canSignal))hand++;
   if(i%90===0){
     if(w.ready){w.choose([0,1,1,1,0,0,0][w.choices.length]);}
     if(w.railway&&!w.gate)w.toggleGate();
     if(w.canPeal)w.peal();
     const available=items.filter((a,i)=>i<4||w.choices.length).sort((a,b)=>price(w.levels,a)-price(w.levels,b));
     if(i===90&&w.gold>=8)w.buy('ram');else w.buy(available[0]);
   }
   w.step();
 }
 return log;
}
const log=record();
await writeFile(dir+'/opening.json',JSON.stringify(log,null,2));
if(mode==='trace'){console.log(log);process.exit(0);}
const errors=[];
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
 const p=await b.newPage({viewport,hasTouch:touch});
 p.setDefaultTimeout(3500);
 p.on('pageerror',e=>errors.push(String(e)));
 const sec=mode==='sweep'||toggled||mode==='prompt'?6:mode==='middle'?45:mode==='late'?90:film?3:0;
 if(film){
   await p.addInitScript(()=>{window.filmDeck='light';window.filmFirst='.cf-game>.cf-stage>.cf-world';});
   await p.addInitScript(recordDeck);
 }
 await p.addInitScript(([key,s])=>{
   const data=JSON.parse(s);data.now=Date.now();localStorage.setItem(key,JSON.stringify(data));
 },[KEY,at.get(sec)]);
 await p.goto(url);
 await p.locator('.cf-bell').waitFor();
 await p.evaluate(()=>document.fonts.ready);
 const shot=async tag=>p.screenshot({path:dir+'/'+label+'-'+tag+'.png'});
 const bell=await p.locator('.cf-bell').boundingBox();
 const heap=await p.locator('.cf-sweep').boundingBox();
 const aim=[bell.x+bell.width*.51,bell.y+bell.height*.53];
 const base=[heap.x+heap.width*.55,heap.y+heap.height*.63];
 const saved=()=>p.evaluate(key=>{
   window.dispatchEvent(new Event('pagehide'));
   return JSON.parse(localStorage.getItem(key));
 },KEY);
 await shot('still');
 if(film){
   const frame=await p.locator('canvas.cf-world').first().evaluate(c=>[c.width,c.height]);
   await p.mouse.move(...aim);await p.mouse.down();
   await p.waitForTimeout(967);
   await p.mouse.move(...base,{steps:9});await p.waitForTimeout(201);
   await p.mouse.move(base[0]+heap.width*.135,base[1],{steps:29});
   await p.mouse.move(base[0]-heap.width*.21,base[1],{steps:37});
   await p.mouse.up();
   await p.waitForTimeout(760);
   await p.keyboard.press('Digit2');await p.waitForTimeout(460);
   await p.mouse.move(...aim);await p.mouse.down();await p.waitForTimeout(1120);
   await p.mouse.move(...base,{steps:11});await p.waitForTimeout(215);
   await p.mouse.move(base[0]+heap.width*.08,base[1],{steps:17});
   await p.mouse.up();await p.waitForTimeout(960);
   const clip=await p.evaluate(()=>{window.stopDeck();return window.deckMix;});
   await mkdir(dir+'/raw',{recursive:true});
   await writeFile(dir+'/raw/scoop-film.webm',Buffer.from(clip,'base64'));
   const end=await saved();
   assert(end.income.sweep>0&&end.levels.ram>0);
   console.log({frame,gold:end.total,sweeps:end.income.sweep});
 }else if(mode==='prompt'||toggled){
   const hint=p.locator('.cf-scoop-hint');
   assert(await hint.isVisible());
   assert.equal(await hint.innerText(),toggled?'Tap to sweep':'Hold to sweep');
   const r=await hint.boundingBox();
   assert(r.x>0&&r.x+r.width<viewport.width&&r.y+r.height<viewport.height);
   if(touch)await hint.tap();else await p.keyboard.press('s');
   assert(!await hint.isVisible());
   await p.waitForTimeout(47);await shot('active');
   await p.waitForTimeout(490);
   if(toggled)await p.touchscreen.tap(...base);
   await p.waitForTimeout(960);
   const end=await saved();
   assert(end.income.sweep>0);
   if(toggled)assert(end.income.sweep>5);else assert(end.income.sweep<=5);
   assert(!await hint.isVisible());
   console.log({sweeps:end.income.sweep});
   await shot('after');
 }else if(mode==='opening'){
   await p.mouse.move(...aim);await p.mouse.down();
   await shot('hit');
   await p.waitForTimeout(184);await shot('recoil');
   await p.waitForTimeout(465);await shot('fall');
   await p.waitForTimeout(420);await shot('basket');
   await p.waitForTimeout(970);await shot('home');
   await p.mouse.up();
   await p.waitForTimeout(360);
   await p.keyboard.press('2');await p.waitForTimeout(180);await shot('ringer');
 }else if(touch){
   await p.touchscreen.tap(...base);
   await p.waitForTimeout(42);await shot('tap');
   await p.waitForTimeout(207);await shot('release');
 }else{
   await p.mouse.move(...aim);await p.mouse.down();
   await p.waitForTimeout(115);await p.mouse.move(...base,{steps:2});
   await p.waitForTimeout(65);await shot('cross');
   await p.waitForTimeout(224);await shot('lift');
   await p.mouse.move(base[0]+heap.width*.14,base[1],{steps:7});
   await p.waitForTimeout(38);await shot('turn');
   await p.mouse.move(base[0]-heap.width*.28,base[1],{steps:16});
   await p.waitForTimeout(260);await shot('rake');
   await p.mouse.up();await p.waitForTimeout(133);await shot('release');
   await p.waitForTimeout(427);await shot('rest');
 }
 assert.deepEqual(errors,[]);
 console.log({label,sec,errors});
}finally{await b.close();}
