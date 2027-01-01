// Exercise pause, replay, workshop, lens controls, depth reads, resizing and
// real PNG downloads. Camera actions cannot advance the paused simulation.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
const folder='lowbeam.local/'+(process.argv[2]||'photo');
const quick=process.argv.includes('--quick');
await mkdir(folder,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:[
  '--disable-background-networking','--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11'
]});
try{
 const p=await b.newPage({viewport:{width:1280,height:720},acceptDownloads:true});
 const messages=[],images=[],layout=[];
 p.setDefaultTimeout(24000);
 p.on('console',m=>{if(m.type()==='error')messages.push(m.text().slice(-760));});
 p.on('pageerror',e=>messages.push(e.message));
 p.on('request',r=>{if(/^https?:/i.test(r.url()))messages.push('network');});
 const game=()=>p.evaluate(()=>{const w=window.__lowbeam,d=w.drive();return [d.s,d.x,d.clock,d.rivalS,d.revs,d.rivalRevs,d.time,w.profile.cash,JSON.stringify(w.profile.upgrades)];});
 const act=k=>p.locator('[data-act="'+k+'"]').click();
 const press=k=>p.locator('[data-ph="'+k+'"]').click();
 const angle=k=>p.locator('[data-angle="'+k+'"]').click();
 const parameter=async(k,value)=>{
   await p.locator('[data-field="'+k+'"]').click();
   await p.locator('.lb-ph-track input').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},String(value));
 };
 const shot=async name=>{
   await p.waitForTimeout(110);
   if(messages.length)throw Error(messages.join(' / '));
   await p.screenshot({path:folder+'/'+name+'.jpg',quality:95});
 };
 const download=async name=>{
   const waiting=p.waitForEvent('download');
   await press('save');const download=await waiting;
   const file=folder+'/'+name+'.png';await download.saveAs(file);
   const bytes=await readFile(file);
   const size=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
   console.log(name,bytes.length,size);
   images.push({name,size,bytes:bytes.length,suggested:download.suggestedFilename()});
   assert.match(download.suggestedFilename(),/^Lowbeam-[a-z0-9-]+\.png$/i);
   assert.ok(bytes.length>35000);assert.equal(bytes[1],80);
   assert.deepEqual(size,await p.evaluate(()=>{const c=document.querySelector('.lb-street');return [c.width,c.height]}));
   if(messages.length)throw Error(messages.join(' / '));
 };
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await p.waitForFunction(()=>window.__lowbeam?.world.renderer.info.render.calls>0);
 await p.keyboard.down('w');
 await p.waitForFunction(()=>window.__lowbeam?.drive().time>1.24);
 await p.keyboard.press('f');await p.keyboard.up('w');
 await p.waitForSelector('.lb-ph');
 const frozen=await game();
 await shot('01-road');
 await angle('Tail');await shot('02-tail');await download('tail');
 await angle('Nose');await parameter('aperture',100);
 await shot('03-nose');await download('nose');
 await angle('Wheel');await shot('04-wheel');await download('wheel');
 await p.mouse.click(640,355);await shot('05-tap');
 const focus=await p.evaluate(()=>window.__lowbeam.photo().manual);
 console.log('picked',focus);assert.ok(focus>0&&focus<210);
 await parameter('focus',780);await download('far');
 await press('grid');await press('other');await shot('06-other');
 await press('other');await angle('Side');
 await p.mouse.move(721,301);await p.mouse.down();await p.mouse.move(492,275,{steps:6});await p.mouse.up();await p.mouse.wheel(0,-130);
 await shot('07-orbit');await p.keyboard.press('h');await shot('08-hide');
 await p.keyboard.press('h');
 assert.deepEqual(await game(),frozen);
 await p.keyboard.press('Escape');
 await p.waitForSelector('[data-screen=pause]');
 const errors=()=>{if(messages.length)throw Error(messages.join(' / '))};
 errors();
 if(!quick){
   await act('photo');await angle('Tail');
   for(const [width,height] of [[390,844],[320,568],[844,390],[720,360],[568,320],[1024,768]]){
     await p.setViewportSize({width,height});await shot('layout-'+width);
     const size=await p.evaluate(()=>{
       const visible=[...document.querySelectorAll('.lb-ph button,.lb-ph input,.lb-ph output')];
       const overflow=visible.filter(el=>{
         const r=el.getBoundingClientRect();return r.x<-.01||r.right>innerWidth+.01||r.y<0||r.bottom>innerHeight||el.scrollWidth>el.clientWidth+2;
       }).map(el=>[el.innerText,el.clientWidth,el.scrollWidth]);
       return {overflow,header:document.querySelector('.lb-ph-top').getBoundingClientRect().bottom,footer:document.querySelector('.lb-ph-bottom').getBoundingClientRect().top};
     });
     layout.push({width,height,...size});console.log(width,size);
     if(width===390)await download('mobile');
   }
   await p.setViewportSize({width:1280,height:720});
   await press('close');assert.deepEqual(await game(),frozen);
   await act('home');await act('tune');await p.waitForSelector('.lb-work');await shot('garage');
   await act('photo');await angle('Tail');await shot('09-bay');await download('bay');
   await angle('Wheel');await parameter('aperture',99);await download('bay-wheel');
   await press('close');await act('back');await act('cruise');await p.keyboard.down('w');
   await p.waitForFunction(()=>window.__lowbeam?.drive().time>2);
   await p.keyboard.up('w');await p.keyboard.press('Escape');await act('bank');await act('replay');
   await p.waitForSelector('.lb-reel');await act('photo');await angle('Tail');await shot('10-replay');
   const pos=()=>p.locator('[data-playhead]').inputValue();
   const u=await pos();await p.waitForTimeout(190);await press('close');await p.waitForTimeout(120);assert.equal(await pos(),u);
   await act('back');await act('home');await act('cruise');
   const counters=[];
   for(let i=0;i<4;i++){
    await p.keyboard.press('f');await angle('Tail');await p.waitForTimeout(99);await press('close');
    await p.waitForTimeout(125);
    counters.push(await p.evaluate(()=>({...window.__lowbeam.world.renderer.info.memory})));
   }
   console.log(counters);assert.deepEqual(counters[3],counters[2]);
   await act('resume');await p.keyboard.down('w');await p.waitForFunction(()=>window.__lowbeam.drive().speed>2);
   await p.keyboard.up('w');
 }
 await writeFile(folder+'/report.json',JSON.stringify({images,layout,focus,messages},null,2));
 errors();
 assert.ok(layout.every(r=>!r.overflow.length));
} catch(e){console.log('Photo check failed',e);throw e;}finally{await b.close();}
