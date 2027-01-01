// Record the game's Web Audio master without ever routing it to speakers.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { Foundry } from '../src/prototypes/chimefall/world.ts';
import { items, price } from '../src/prototypes/chimefall/catalogue.ts';
import { KEY, exportSave, importSave, sleepShift } from '../src/prototypes/chimefall/save.ts';
const source = process.env.CHIMEFALL_URL || 'http://127.0.0.1:5273/#/chimefall';
const slot = process.argv[2] || 'first';
const dir = process.env.CHIMEFALL_AUDIO || 'chimefall.local/audio';
await mkdir(dir,{recursive:true});
const browser = await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
const errors = [];
try {
 const p = await browser.newPage({viewport:slot.startsWith('install')?{width:1280,height:720}:{width:1200,height:756}});
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',e=>{if(e.type()==='error') errors.push(e.text());});
 const settings = {effects:73,music:54,mute:false,reduced:false,toggle:false};
 const w = slot.startsWith('fleet') || slot.startsWith('voyage') || slot.startsWith('install') || slot.startsWith('town')
   ? importSave(await readFile('chimefall.local/colors/vessel.json','utf8'),settings).world
   : slot.startsWith('stitch')
   ? importSave(await readFile('chimefall.local/colors/near-cinder.json','utf8'),settings).world
   : new Foundry();
 const course=slot.includes('storm')?1:slot.includes('orchard')?2:0;
 if(slot.startsWith('scoop')){
   for(let i=0;i<60*6;i++){w.strike();w.step();}
 }
 if(slot.startsWith('handoff')){
   w.levels.porter=7;w.levels.basket=3;w.fillCrew();
   for(let i=0;i<60;i++){w.strike();w.step();}
 }
 if(slot.startsWith('town')){
   assert(w.launch());
   for(let i=0;i<60*17;i++)w.step();
   if(slot.includes('gala')||slot.includes('passenger')){
     assert(w.journey.town.send(0));
     sleepShift(w,8*3600);
     assert(w.journey.town.complete);
     if(slot.includes('passenger')){
       const town=w.journey.town,a=w.journey.atlas,v=a.board(0);
       while(!v.done)v.step(1/60);
       a.finish(v);town.post.voyage(0,a.count);
       town.step((8.27-town.age%15+15)%15);
     }
   }
 }
 if(slot.startsWith('install')){
   for(const [key,level] of Object.entries({porter:26,basket:7,moth:12,magnet:6,flue:6})){
     while(w.levels[key]<level&&w.buy(key)){}
   }
   for(let i=0;i<180;i++)w.step();
 }
 if(slot.startsWith('voyage')){
   if(!w.launch())throw Error('Flight not ready');
   for(let i=0;i<course;i++){
     const a=w.journey.atlas,v=a.board(i);
     while(!v.done)v.step(1/60);
     a.finish(v);
   }
   for(let i=0;i<60*17;i++)w.step();
 }
 if(slot.startsWith('late')||slot.startsWith('rail')||slot.startsWith('ship')) {
   for (let i=0; i<60*900; i++) {
     w.strike();
     if(w.ready){
       if(!slot.startsWith('ship') && w.choices.length===(slot.startsWith('rail')?3:5))break;
       w.choose(1);
       if (w.won) break;
     }
     if(w.charge>=100) w.peal();
     if(i%20===0){
       const best = items.filter((_,i)=>i<4 || w.choices.length).sort((a,b)=>price(w.levels,a)-price(w.levels,b))[0];
       w.buy(best);
     }
     w.step();
   }
 }
 if (slot.startsWith('ship-flight')) {
   w.openYard();
   for(let i=0;i<36000&&!w.yard.ready;i++)w.step();
   if(!w.yard.ready)throw Error('Launch not ready');
   while(w.railTime<4.7||w.railTime>4.73)w.step();
 }
 if(slot.startsWith('rail')) {
   w.toggleGate();
   while(w.railTime<2.85||w.railTime>2.87)w.step();
 }
 if(slot.includes('dry')||slot.startsWith('weather')) settings.music = 0;
 if(slot.includes('music')) settings.effects = 0;
 await p.addInitScript(([key,s])=>{
  const saved=JSON.parse(s);
  saved.now=Date.now();localStorage.setItem(key,JSON.stringify(saved));
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(...args) {
    if(this instanceof MediaElementAudioSourceNode) {
      window.__score=this.mediaElement;
      (window.__tracks??=[]).push({media:this.mediaElement,param:args[0].gain});
    }
    if (args[0] === this.context.destination && !window.__recorded) {
      const stream=this.context.createMediaStreamDestination();
      const recorder=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000});
      const chunks=[];
      window.__recorded = new Promise(resolve=>{
        recorder.ondataavailable=e=>chunks.push(e.data);
        recorder.onstop=()=>{
          const reader=new FileReader();
          reader.onload = () => resolve(reader.result.split(',')[1]);
          reader.readAsDataURL(new Blob(chunks,{type:recorder.mimeType}));
        };
      });
      window.__stop = () => recorder.stop();
      recorder.start();
      // Keep the original route connected to Chromium's muted destination.
      connect.call(this,stream);
    }
    return connect.apply(this,args);
  };
 }, [KEY,exportSave(w,settings)]);
 await p.goto(source);
 await p.waitForSelector('.cf-bell',{timeout:8000});
 if(slot.startsWith('spyglass')){
   // Read the pans going into the real browser mix for the same manual
   // blow from three listening positions. Keep the speakers muted.
   await p.evaluate(()=>{
     window.positions=[];
     const connect=AudioNode.prototype.connect;
     AudioNode.prototype.connect=function(...args){
       if(this instanceof StereoPannerNode)window.positions.push(this.pan.value);
       return connect.apply(this,args);
     };
   });
   const read=async()=>{
     await p.evaluate(()=>{window.positions=[]});
     await p.keyboard.press('Space');await p.waitForTimeout(115);
     return p.evaluate(()=>window.positions);
   };
   await p.keyboard.press('z');await p.waitForTimeout(360);
   const bell=await read();
   await p.waitForTimeout(930);
   await p.keyboard.press('ArrowRight');await p.waitForTimeout(500);
   await p.keyboard.press('ArrowRight');await p.waitForTimeout(240);
   const forge=await read();
   await p.waitForTimeout(850);await p.keyboard.press('Escape');await p.waitForTimeout(480);
   const valley=await read();
   await p.waitForTimeout(1640);
   console.log({bell,forge,valley});
   assert(bell.some(x=>Math.abs(x)<.03));
   assert(forge.some(x=>x>.7));
   assert(valley.some(x=>Math.abs(x-58/152)<.001));
 }else if(slot.startsWith('install')){
   const shop=async(key,name)=>{
     await p.keyboard.press(key);
     await p.waitForTimeout(185);
     if(name)await p.screenshot({path:dir+'/'+slot+'-'+name+'.png'});
     await p.waitForTimeout(675);
   };
   await p.keyboard.press('m');
   await shop('1','crew');await shop('3');
   await p.keyboard.press('m');
   await shop('1','moths');await shop('2','gear');
   await shop('3','magnet');await shop('4','pipe');
   await p.keyboard.press('p');await p.waitForTimeout(1340);
 }else if(slot.startsWith('scoop')){
   const heap=await p.locator('.cf-sweep').boundingBox();
   const bell=await p.locator('.cf-bell').boundingBox();
   const row=heap.y+heap.height*.63;
   await p.mouse.move(bell.x+bell.width*.5,bell.y+bell.height*.45);
   await p.mouse.down();
   await p.waitForTimeout(170);
   await p.mouse.move(heap.x+heap.width*.61,row,{steps:4});
   await p.waitForTimeout(162);
   await p.mouse.up();
   await p.waitForTimeout(1320);
   await p.mouse.move(heap.x+heap.width*.7,row);
   await p.mouse.down();
   await p.mouse.move(heap.x+heap.width*.34,row,{steps:50});
   await p.waitForTimeout(410);
   await p.mouse.up();
   await p.waitForTimeout(1370);
   await p.keyboard.down('s');
   await p.waitForTimeout(378);
   await p.keyboard.up('s');
   await p.waitForTimeout(1100);
 }else if(slot.startsWith('handoff')){
   await p.keyboard.down('Space');
   await p.waitForTimeout(3480);
   await p.keyboard.up('Space');
   await p.waitForTimeout(1620);
 }else if(slot.startsWith('town')){
   await p.locator('[data-job="2"]').click();
   const btn=p.locator('.cf-dispatch');
   if(slot.includes('passenger')){
     await p.locator('.cf-catcher').waitFor({timeout:2500});
     await p.keyboard.press('f');
     await p.waitForTimeout(2770);
     assert.match(await p.locator('.cf-town .cf-advice').innerText(),/Caught/);
     await p.keyboard.press('Escape');
     await p.waitForTimeout(820);
     await p.keyboard.press('Space');
     await p.waitForTimeout(1320);
   }else if(slot.includes('gala')){
     await btn.click();await p.waitForTimeout(6800);
   }else{
     await p.keyboard.press('4');
     await btn.filter({hasText:'Signal 2×'}).waitFor({timeout:5100});
     await p.waitForTimeout(285);
     await p.keyboard.press('Space');
     assert.match(await btn.innerText(),/2× load/);
     await p.waitForTimeout(4680);
   }
 }else if(slot.startsWith('weather')){
   await p.locator('.cf-game > .cf-stage .cf-menu').click();
   await p.getByRole('button',{name:'Resume',exact:true}).click();
   await p.waitForTimeout(4400);
 }else if(slot.startsWith('voyage-switch')){
   const checks=[];
   const sample=async(tag)=>{
     const parts=await p.evaluate(()=>window.__tracks.map(({media,param})=>({
       paused:media.paused,time:+media.currentTime.toFixed(2),gain:+param.value.toFixed(3)
     })));
     checks.push({tag,parts});return parts;
   };
   await p.keyboard.press('Space');await p.waitForTimeout(680);
   await sample('valley');
   await p.locator('[data-job="0"]').click();
   await p.locator('[data-course="0"]').click();
   await p.waitForTimeout(660);
   const boarding=await sample('boarding');
   if(slot.includes('quick')) {
     assert(boarding.every(t=>!t.paused&&t.gain>.05&&t.gain<.99),JSON.stringify(checks));
     await p.locator('.cf-nav .cf-menu').first().click();
     await p.waitForTimeout(200);
     assert((await sample('muted mid-crossfade')).every(t=>t.paused));
     await p.locator('.cf-nav .cf-menu').first().click();
     await p.waitForTimeout(230);
     const resume=await sample('resumed mid-crossfade');
     assert(resume[0].paused&&!resume[1].paused&&resume[1].gain>.999,JSON.stringify(checks));
   }
   await p.keyboard.press('2');await p.waitForTimeout(1450);
   const deck=await sample('sky');
   assert.equal(deck.length,2);
   assert(deck[0].paused&&!deck[1].paused&&deck[1].gain>.999,JSON.stringify(checks));
   await p.locator('.cf-nav .cf-menu').first().click();
   await p.waitForTimeout(260);
   assert((await sample('muted')).every(track=>track.paused));
   await p.locator('.cf-nav .cf-menu').first().click();
   await p.keyboard.press('Space');
   await p.waitForTimeout(1230);await sample('resumed');
   await p.keyboard.press('Escape');
   await p.waitForTimeout(630);await sample('disembarking');
   await p.waitForTimeout(1510);
   const home=await sample('valley again');
   assert(!home[0].paused&&home[1].paused&&home[0].gain>.999,JSON.stringify(checks));
   await writeFile(dir+'/'+slot+'.json',JSON.stringify(checks,null,2));
   console.log(JSON.stringify(checks));
 }else if(slot.startsWith('voyage')){
   await p.locator('[data-job="0"]').click();
   await p.locator('[data-course="'+course+'"]').click();
   await p.waitForTimeout(340);await p.keyboard.press('Space');
   await p.waitForTimeout(1110);await p.keyboard.press('3');
   await p.waitForTimeout(1320);await p.keyboard.press('2');
   await p.waitForTimeout(1870);await p.keyboard.press('3');
   await p.waitForTimeout(2910);await p.keyboard.press('1');
   await p.waitForTimeout(1800);
 } else if(slot.startsWith('stitch')) {
   await p.keyboard.down('Space');await p.waitForTimeout(8250);await p.keyboard.up('Space');
 } else if(slot.startsWith('ship-flight') || slot.startsWith('fleet')) {
   await p.locator('[data-job="3"]').click();
   await p.waitForTimeout(9550);
 } else if(slot.startsWith('ship-yard')) {
   await p.locator('.cf-peak').click();
   await p.getByRole('button',{name:'Open shipyard'}).click();
   await p.waitForTimeout(2300);
   await p.keyboard.press('1');await p.waitForTimeout(930);
   await p.keyboard.press('2');await p.waitForTimeout(1320);
   await p.keyboard.press('3');await p.waitForTimeout(3700);
 } else if(slot.includes('gift')) {
   await p.keyboard.down('Space');await p.waitForTimeout(1780);await p.keyboard.up('Space');
   await p.locator('.cf-peak').click();await p.waitForTimeout(210);
   await p.locator('.cf-choice').last().click();await p.waitForTimeout(3620);
   await p.keyboard.press('p');await p.waitForTimeout(3950);
 } else if(slot.includes('seam')) {
   await p.keyboard.press('Space');
   await p.waitForFunction(()=>!!window.__score && Number.isFinite(window.__score.duration));
   await p.evaluate(()=>{window.__score.currentTime=window.__score.duration-4.5;});
   await p.waitForTimeout(9700);
 } else if(slot.startsWith('rail')) {
   await p.keyboard.press('Space');
   await p.locator('.cf-signal').waitFor({state:'visible',timeout:9000});
   await p.waitForTimeout(240);
   await p.locator('.cf-signal').click();
   await p.waitForTimeout(1520);
   await p.keyboard.press('p');
   await p.waitForTimeout(4260);
 } else {
 await p.keyboard.down('Space');
 await p.waitForTimeout(2850);
 await p.keyboard.up('Space');
 await p.keyboard.down('s');
 await p.waitForTimeout(950);
 await p.keyboard.up('s');
 await p.keyboard.press('Digit2');
 await p.waitForTimeout(1000);
 await p.keyboard.down('Space');
 await p.waitForTimeout(2140);
 await p.keyboard.up('Space');
 await p.keyboard.press('p');
 await p.waitForTimeout(2920);
 }
 const output=await p.evaluate(async()=>{window.__stop();return window.__recorded});
 await writeFile(dir+'/'+slot+'.webm',Buffer.from(output,'base64'));
 console.log(JSON.stringify({slot,errors}));
 if(errors.length) process.exitCode=1;
}finally{await browser.close()}
