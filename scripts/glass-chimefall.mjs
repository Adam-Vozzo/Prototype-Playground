// Exercise the optional live camera, photograph export, motion preference
// and controls. No game-specific state is injected after the initial save.
import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {Foundry} from '../src/prototypes/chimefall/world.ts';
import {KEY,exportSave,importSave,sleepShift} from '../src/prototypes/chimefall/save.ts';
const source=process.env.CHIMEFALL_URL||new URL('../chimefall.local/Chimefall.html',import.meta.url).href;
const dir=process.env.CHIMEFALL_QA||'chimefall.local/spyglass';
const mode=process.argv[2]||'foundry',size=process.argv[3]||'wide';
const phone=size==='phone'||size==='short';
const viewport=({wide:{width:1280,height:720},phone:{width:320,height:568},short:{width:667,height:375},large:{width:1920,height:1080}})[size];
const name=mode+'-'+size;
const reduced=mode==='still',post=mode==='post',grown=mode==='vessel'||reduced||post,toggle=mode==='toggle';
const errors=[];
const settings={mute:true,effects:73,music:54,toggle,reduced};
const w=grown?importSave(await readFile('chimefall.local/colors/vessel.json','utf8'),{}).world:new Foundry(376);
if(grown){
 for(const [item,num] of Object.entries({porter:22,basket:7,moth:9,wheel:9,magnet:3})){
    while(w.levels[item]<num&&w.buy(item)){}
 }
 for(let i=0;i<120;i++)w.step();
 if(post){
   assert(w.launch());const t=w.journey.town,a=w.journey.atlas;
   assert(t.send(0));
   const v=a.board(0);
   while(!v.done)v.step(1/60);
   a.finish(v);t.post.voyage(0,a.count);
   sleepShift(w,7200);
   assert(t.complete);assert(t.post.light(0));
 }
}
const log={name,errors,clipped:[],stops:[],levels:w.levels,initial:w.total};
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']});
try{
 const p=await b.newPage({viewport,hasTouch:phone,acceptDownloads:true});
 p.setDefaultTimeout(3500);
 await mkdir(dir,{recursive:true});
 p.on('pageerror',e=>errors.push(e.message));
 const now=new Date('2026-12-31T10:00:01Z');
 await p.clock.install({time:new Date(now.getTime()-1000)});await p.clock.pauseAt(now);
 await p.addInitScript(([k,s])=>{const raw=JSON.parse(s);raw.now=Date.now();localStorage.setItem(k,JSON.stringify(raw));},[KEY,exportSave(w,settings)]);
 await p.goto(source);await p.locator('.cf-bell').waitFor();await p.evaluate(()=>document.fonts.ready);
 const wait=ms=>p.clock.runFor(ms);
 const tap=async q=>phone?q.tap({force:true}):q.click({force:true});
 const glass=p.locator('.cf-glass'),frame=glass.locator('.cf-glass-frame canvas');
 const action=glass.locator('.cf-main'),view=glass.locator('strong');
 const seek=()=>tap(glass.getByRole('button',{name:'Next view'}));
 const picture=async tag=>{
   const clipped=await p.locator('.cf-glass:visible button,.cf-glass-head:visible,.cf-glass-bar:visible,.cf-glass-head:visible div,.cf-lens:visible').evaluateAll(els=>els.filter(el=>{
     const b=el.getBoundingClientRect();return el.scrollWidth-el.clientWidth>1||b.left<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5;
   }).map(el=>[el.className,el.textContent]));
   if(clipped.length)log.clipped.push({tag,clipped});
   await p.screenshot({path:dir+'/'+name+'-'+tag+'.png'});
 };
 await wait(190);await tap(p.locator('.cf-hud .cf-menu'));await wait(35);await picture('menu');
 await tap(p.locator('.cf-lens'));
 assert(await glass.isVisible());assert(!(await p.locator('.cf-modal').isVisible()));
 await wait(250);await picture('open');
 if(mode==='point'){
   const box=await frame.boundingBox(),px=box.x+.36*box.width,py=box.y+.47*box.height;
   const tapBell=()=>phone?p.touchscreen.tap(px,py):p.mouse.click(px,py);
   await tapBell();await wait(635);
   await p.mouse.move(px,py);await p.mouse.down();
   await p.mouse.move(px+46,py+13,{steps:4});await wait(240);await p.mouse.up();
   await wait(66);assert.equal(await view.textContent(),'Bellpine Gorge');
   await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowRight');await wait(95);
   assert.equal(await view.textContent(),'Sky bell');
   await p.mouse.move(px,py);await p.mouse.down();await wait(752);await p.mouse.up();await wait(530);
 }else if(!grown){
    if(toggle){
      await tap(action);await wait(740);await tap(action);await wait(190);
    }else{
      const r=await action.boundingBox();
      await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await wait(675);
      await p.mouse.up();await wait(140);
    }
 }else if(!reduced){
    await p.keyboard.down('Space');await wait(466);await p.keyboard.up('Space');
 }
 await p.keyboard.press('ArrowRight');await wait(165);await picture('porter');
 assert.equal(await view.textContent(),'First sootling');
 const click=glass.getByRole('button',{name:'Change magnification'});
 await tap(click);await wait(130);
 const dims=await frame.evaluate(el=>[el.width,el.height]);
 await picture('zoom');
 const signal=p.waitForEvent('download');
 await tap(glass.getByRole('button',{name:'Save picture as PNG'}));
 const download=await signal;
 assert(download.suggestedFilename().endsWith('-porter.png'));
 const path=dir+'/'+name+'-print.png';
 await download.saveAs(path);
 const png=await readFile(path),width=png.readUInt32BE(16),height=png.readUInt32BE(20);
 const mult=width/dims[0];assert.equal(height,mult*dims[1]);
 assert(Number.isInteger(mult));assert(Math.max(width,height)>=1280);
 log.photo={dims,width,height,mult};
 await tap(click);await seek();await wait(120);await picture('forge');
 assert.equal(await view.textContent(),'Furnace');
 if(grown){
   if(!reduced&&await action.textContent()==='Peal'){
     await tap(action);await wait(240);await picture('peal');
   }
   for(let i=0;i<8;i++){
     await seek();await wait(195);const title=await view.textContent();log.stops.push(title);
     if(title==='Sky bell')break;
     await picture(title.toLowerCase().replaceAll(' ','-'));
   }
   assert(log.stops.includes(post?'Seven peaks':'Bellship')&&log.stops.includes('Freight line'));
   if(post)assert(log.stops.includes('Pearl lamps'));
 }
 const box=await frame.boundingBox();
 await p.mouse.move(box.x+box.width*.34,box.y+box.height*.3);await p.mouse.down();
 await p.mouse.move(box.x+box.width*.68,box.y+box.height*.49,{steps:8});await p.mouse.up();await wait(80);
 await picture('pan');
 assert.equal(await view.textContent(),grown?'Daybreak':'Bellpine Gorge');
 await p.keyboard.press('Escape');await wait(55);
 assert(!await glass.isVisible());
 await p.keyboard.press('z');await wait(45);assert(await glass.isVisible());
 await tap(glass.getByRole('button',{name:'Close spyglass'}));await wait(1450);
 assert(!await glass.isVisible());await picture('return');
 const saved=await p.evaluate(k=>{window.dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage.getItem(k));},KEY);
 log.end={total:saved.total,strikes:saved.strikes,hand:saved.hand,choices:saved.choices,
   age:saved.age,peals:saved.peals,signals:saved.perfect,ship:saved.railTime,delivered:saved.delivered};
 assert(saved.total>w.total||saved.strikes>w.strikes);
 assert.deepEqual(saved.levels,w.levels);
 if(!grown)assert.equal(saved.strikes,mode==='point'?3:2,'Tap, hold or camera exit left the bell ringing');
 if(reduced){
   const expected=importSave(exportSave(w,settings),{}).world;
   const frames=Math.round(60*(saved.age-expected.age));
   for(let i=0;i<frames;i++)expected.step();
   assert.equal(saved.total,expected.total);
   assert.deepEqual(saved.checkpoint,expected.checkpoint());
   assert.deepEqual(saved.income,expected.income);
   assert.deepEqual(saved.crew,expected.crew);
   log.passive=frames;
 }
 await writeFile(dir+'/'+name+'.json',JSON.stringify(log,null,2));
 console.log(JSON.stringify(log));
 assert.deepEqual(errors,[]);assert.deepEqual(log.clipped,[]);
}finally{await b.close();}
