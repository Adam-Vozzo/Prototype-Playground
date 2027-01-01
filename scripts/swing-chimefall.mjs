// Synchronized real-time QA. A loaded pair of ringers can swing without
// the player's help. Press midway through a cycle, hold, release, sweep.
import {chromium} from 'playwright';
import {recordDeck} from './film-chimefall.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {Foundry} from '../src/prototypes/chimefall/world.ts';
import {exportSave,importSave,KEY} from '../src/prototypes/chimefall/save.ts';
const source=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const dir=process.env.CHIMEFALL_QA||'chimefall.local/swing';
await mkdir(dir+'/raw',{recursive:true});
const mode=process.argv[2]||'hammer',stoker=mode==='stoker',watch=mode==='hatch'||mode==='runner'||stoker;
const w=stoker?importSave(await readFile('chimefall.local/colors/vessel.json','utf8'),{}).world:new Foundry(974);
if(stoker)assert(w.yard.ready);else w.levels.ram=2;
assert(watch||mode==='hammer');
if(watch&&!stoker){
 w.levels.porter=mode==='hatch'?7:2;w.levels.basket=2;w.fillCrew();
 for(let i=0;i<73;i++){w.strike();w.step();}
}
const settings={effects:73,music:54,mute:false,reduced:false,toggle:false};
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
 const p=await b.newPage({viewport:{width:1280,height:858}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(([k,raw])=>{
   const s=JSON.parse(raw);s.now=Date.now();
   localStorage.setItem(k,JSON.stringify(s));
   window.filmDeck='light';
   window.coal=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     if(args[1]===14.24)window.coal.push(args[0]);
     return start.apply(this,args);
   };
 },[KEY,exportSave(w,settings)]);
 await p.addInitScript(recordDeck);
 await p.goto(source);
 await p.locator('.cf-world').first().waitFor();
 await p.evaluate(()=>document.fonts.ready);
 if(watch){
   await p.keyboard.press('z');await p.keyboard.press(stoker?'ArrowLeft':'ArrowRight');
   if(stoker)assert.equal(await p.locator('.cf-glass-head strong').textContent(),'Bellship');
   if(mode==='hatch')await p.keyboard.press('ArrowRight');
 }else await p.keyboard.press('Space');
 await p.waitForTimeout(585);
 const dims=await p.locator(watch?'.cf-glass-frame canvas':'.cf-world').first()
   .evaluate(c=>{window.startDeck(c);return[c.width,c.height]});
 if(stoker){
   await p.waitForTimeout(5360);
   const coal=await p.evaluate(()=>window.coal);
   console.log('coal',coal);
   assert(coal.length>=1&&coal.length<=2);
 }else if(watch){
   await p.keyboard.down('Space');await p.waitForTimeout(3160);
   await p.keyboard.up('Space');await p.waitForTimeout(1880);
 }else {
   await p.waitForTimeout(1320);
   await p.keyboard.down('Space');await p.waitForTimeout(2090);await p.keyboard.up('Space');
   await p.waitForTimeout(482);
   await p.keyboard.down('s');await p.waitForTimeout(645);await p.keyboard.up('s');
   await p.waitForTimeout(1375);
 }
 const clip=await p.evaluate(()=>{window.stopDeck();return window.deckMix});
 await writeFile(dir+'/raw/'+mode+'-film.webm',Buffer.from(clip,'base64'));
 const saved=await p.evaluate(key=>{window.dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage.getItem(key))},KEY);
 console.log({dims,strikes:saved.strikes,gold:saved.total,hand:saved.income.sweep,carried:saved.income.porter,errors});
 assert(saved.strikes>10);assert(saved.income.porter>0);
 if(!watch)assert(saved.income.sweep>0);
 assert.deepEqual(errors,[]);
}finally{await b.close();}
