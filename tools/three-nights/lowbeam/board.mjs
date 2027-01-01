import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const folder='lowbeam.local/'+(process.argv[2]||'board'),car=Number(process.argv[3]??2);
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const report={errors:[],car,log:[]};
page.on('pageerror',e=>report.errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,700));});
page.setDefaultTimeout(24000);
async function shot(name,n=85){
 await page.waitForTimeout(n);
 await page.screenshot({path:folder+'/'+name+'.jpg',quality:94});
}
const key=s=>page.keyboard.press(s);
const go=x=>page.locator('[data-act="'+x+'"]').click();
const act=x=>page.locator('[data-order="'+x+'"]').click();
const ride=()=>page.evaluate(()=>{
  const g=window.__lowbeam,w=g.walk(),p=w?.player,h=g.world.hero.root.getObjectByName('Driver door hinge');
  return {page:g.page(),door:p?.door,car:g.profile.car,aboard:p?.aboard,sealed:p?.sealed,camera:g.opt.cam,
   seated:!!w?.ride?.seated,hinge:h?.rotation.y,cut:h?.visible,yaw:p?.yaw,view:g.photo()?.view};
 });
const record=async()=>{const r=await ride();report.log.push(r);return r;};
const atSeat=()=>page.waitForFunction(()=>window.__lowbeam.walk()?.ride?.seated);
const onFeet=()=>page.waitForFunction(()=>window.__lowbeam.walk()&&!window.__lowbeam.walk().ride);
try{
 await page.goto(pathToFileURL('lowbeam.local/studio/index.html').href+'?preload');
 await page.waitForFunction(()=>window.__lowbeam&&!document.querySelector('.lb-inlet'),null,{timeout:45000});
 await page.evaluate(()=>{const p=window.__lowbeam.profile;p.air=[{time:33,score:4}];p.beaten=5;});
 await go('tune');await go('model-'+car);await go('walk');
 // The player starts at the driver's rear. Use a strafe against the
 // existing yaw and two-key forward input. No teleport into the camera path.
 const move=async(s,until)=>{
   for(const k of s)await page.keyboard.down(k);
   await page.waitForFunction(until,null,{timeout:4000});
   for(const k of s)await page.keyboard.up(k);
   await page.waitForTimeout(146);
 };
 await move('wd',()=>window.__lowbeam.walk().player.z<1.99);
 await move('w',()=>window.__lowbeam.walk().player.z<.48);
 await page.keyboard.down('ArrowLeft');
 await page.waitForFunction(()=>window.__lowbeam.walk().player.yaw< -1.32);
 await page.keyboard.up('ArrowLeft');
 await shot('01-door');await key('e');await shot('02-desk');
 await act('sit');
 await page.waitForFunction(()=>window.__lowbeam.walk()?.ride?.time>.13);
 await shot('03-position');
 await page.waitForFunction(()=>window.__lowbeam.walk().player.door>.44);
 await shot('04-open',0);assert.ok((await record()).cut);
 await shot('05-sill',155);await shot('06-entry',190);await shot('07-knee',150);await shot('08-seat',180);
 await atSeat();await shot('09-parked');
 const held=await record();assert.equal(held.sealed,1);assert.equal(held.hinge,0);assert.ok(held.cut);
 await page.mouse.move(638,340);await page.mouse.down();await page.mouse.move(192,466,{steps:7});await page.mouse.up();
 await shot('10-cabin');assert.ok((await record()).yaw<-1.08);
 await key('f');await page.waitForSelector('.lb-ph');await shot('11-photo');assert.equal((await record()).view,'Eye');
 await key('2');await shot('12-outside');assert.equal((await record()).cut,false);
 await key('1');await shot('13-inside');assert.equal((await record()).cut,true);
 await key('Escape');await key('Escape');await onFeet();await shot('14-out');
 assert.equal((await record()).cut,false);
 // Check open, cancel and skip. A release between the commands is mandatory.
 await key('e');await act('road');
 await page.waitForFunction(()=>window.__lowbeam.walk().player.door>.2);
 await key('Escape');await onFeet();await shot('15-cancel');
 await page.setViewportSize({width:390,height:844});
 await key('e');await act('sit');await key('e');await atSeat();await shot('16-phone');
 await key('Escape');await key('e');await onFeet();
 await page.evaluate(()=>{window.__lowbeam.opt.motion=0;});
 await key('e');await act('sit');await atSeat();await shot('17-low');
 await key('e');await page.waitForSelector('[data-screen=drive]');await shot('18-cabin');
 const end=await record();assert.equal(end.camera,2);assert.equal(end.cut,false);assert.equal(end.car,car);
 assert.deepEqual(report.errors,[]);console.log(held,end);
}finally{
 await shot('last').catch(()=>{});
 console.log(report.errors);await writeFile(folder+'/report.json',JSON.stringify(report,null,2));await browser.close();
}
