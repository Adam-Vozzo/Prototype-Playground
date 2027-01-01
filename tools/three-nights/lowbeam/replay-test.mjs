import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
import {Drive,newProfile} from '../../../src/prototypes/lowbeam/drive.ts';
import {Lap} from '../../../src/prototypes/lowbeam/tape.ts';
import {pilot} from './pilot.mjs';

const dir='lowbeam.local/'+(process.argv[2]||'review-replay');
await mkdir(dir,{recursive:true});
const profile=newProfile(),d=new Drive(profile,0,'time'),lap=new Lap(),input=pilot('boost');
d.begin();
for(let f=0;f<120*200&&!d.finish;f++){
  if(d.racing)lap.sample(d);
  d.step(input(d));
}
assert.ok(d.finish&&d.record);
lap.duration=d.time;
const b=await chromium.launch({channel:'chromium',headless:true,args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 const shot=async name=>{await p.waitForTimeout(230);await p.screenshot({path:dir+'/'+name+'.jpg',quality:94});};
 const click=action=>p.locator('[data-act="'+action+'"]').click();
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600));});
 p.on('pageerror',e=>errors.push(e.message.slice(0,400)));
 await p.addInitScript(({packed,profile})=>{
   localStorage.setItem('lowbeam/best-lap/1',packed);
   localStorage.setItem('lowbeam/port/1',JSON.stringify({tune:profile}));
 },{packed:lap.pack(),profile});
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await p.waitForSelector('[data-act="time"]');await click('time');
 await p.waitForFunction(()=>window.__lowbeam?.drive().clock>2.2);
 if(!await p.evaluate(()=>window.__lowbeam.drive().waiting&&window.__lowbeam.drive().time===0))throw Error('False start');
 await p.keyboard.down('w');
 await p.waitForFunction(()=>!window.__lowbeam.drive().waiting);
 await p.keyboard.up('w');
 await p.waitForFunction(()=>window.__lowbeam.drive().time>1.38);
 await p.keyboard.down('w');
 await p.waitForFunction(()=>window.__lowbeam?.drive().time>3.68);
 await shot('first-ghost');
 const visible=await p.evaluate(()=>{
   const game=window.__lowbeam;
   const ghost=game.world.scene.getObjectByName('Time trial • best lap');
   return ghost&&ghost.visible;
 });
 await p.keyboard.up('w');await p.keyboard.press('Escape');await click('home');
 await click('cruise');await p.keyboard.down('w');
 await p.waitForFunction(()=>window.__lowbeam?.drive().time>3.9);
 await p.keyboard.up('w');await p.keyboard.press('Escape');await click('bank');
 await shot('bank');
 const snapshot=()=>p.evaluate(()=>localStorage.getItem('lowbeam/port/1'));
 const before=await snapshot();await click('replay');
 await shot('moving');
 await p.keyboard.press('Space');
 await p.keyboard.press('ArrowRight');await p.keyboard.press('c');
 await shot('seek');
 await p.setViewportSize({width:390,height:844});await shot('phone');
 await click('rate');await click('toggle');await shot('slow');
 await p.setViewportSize({width:720,height:360});await shot('narrow');
 await click('back');await p.waitForSelector('[data-act="home"]');
 const changed=JSON.parse(await snapshot()),initial=JSON.parse(before);
 console.log({visible,ghostTime:lap.duration,errors,unchanged:JSON.stringify(changed.tune)===JSON.stringify(initial.tune)});
 assert.ok(visible);assert.deepEqual(changed.tune,initial.tune);assert.deepEqual(errors,[]);
}finally{await b.close();}
