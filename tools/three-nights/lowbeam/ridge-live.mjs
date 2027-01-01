// End-to-end stage, including the grade, local record, replay and ghost.
// Default uses ordinary rAF and the keyboard. --quick advances the frame
// clock by 96 ms during the race for short integration runs; never cite it
// as a real-time measurement or use it with an audio or video recording.
import {enableRecording,recordTo} from './walk-controls.mjs';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const dir='lowbeam.local/ridge/'+(process.argv[2]||'live');
const quick=process.argv.includes('--quick'),id=Number(process.argv.includes('--down'));
const movie=process.argv.includes('--record')&&!quick;
const stats={id,errors:[],run:{},quick,log:process.env.THREE_NIGHTS_LOG};
await mkdir(dir,{recursive:true});
const b=await chromium.launch({channel:'chromium',headless:true,args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:movie?{width:960,height:540}:{width:1280,height:720}});
p.setDefaultTimeout(60000);
p.on('pageerror',e=>stats.errors.push(String(e.stack).slice(0,780)));
p.on('request',r=>{if(r.url().startsWith('http'))stats.errors.push(r.url().slice(0,90))});
p.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,840));});
const click=a=>p.locator('[data-act="'+a+'"]').click();
const shot=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:95});
try{
 if(movie)await enableRecording(p);
 if(quick)await p.addInitScript(()=>{
   const real=window.requestAnimationFrame.bind(window);
   let base=0,lo=-1;
   window.requestAnimationFrame=f=>real(now=>{
     if(window.driveClock&&lo!==now){
       base=Math.max(base+96,now);lo=now;
     }
     return f(Math.max(now,base));
   });
 });
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href+'?preload');
 await click('pass');await click('course-'+id);await click('climb');
 const ready=await p.evaluate(()=>{const g=window.__lowbeam,d=g.drive();return [d.waiting,d.time,d.id,d.fee,g.profile.cash];});
 assert.deepEqual(ready,[true,0,id,0,950]);
 await shot('line');
 await p.evaluate(quick=>{
   const g=window.__lowbeam,d=g.drive();
   const held=new Set(),a=window.ridgeReport={start:Date.now(),frames:0,draws:0,slow:[],contacts:[],series:[],gusts:[],change:[],maxSpeed:0};
   const press=(code,on)=>{
     if(held.has(code)===on)return;
     if(on)held.add(code);else held.delete(code);
     window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,cancelable:true,bubbles:true}));
   };
   const old=g.world.render;
   g.world.render=(...args)=>{
     const start=performance.now(),out=old(...args),ms=performance.now()-start;
     a.draws++;
     if(ms>30)a.slow.push([Math.round(d.s),+d.time.toFixed(2),+ms.toFixed(1)]);
     return out;
   };
   window.driveClock=quick;
   press('KeyW',true);
   const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
   let prior=-1,last=-1,n=0,bump=0;
   const loop=now=>{
     if(d.finish||g.page()!=='drive'){
       a.end=Date.now();window.driveClock=false;
       for(const key of held)press(key,false);return;
     }
     const t=d.time,s=d.s,x=d.x,v=d.speed,r=d.rally;
     if(prior>=0&&now-prior>48)a.gusts.push([Date.now(),Math.round(s),+t.toFixed(2),+(now-prior).toFixed(1)]);
     a.maxSpeed=Math.max(v,a.maxSpeed);prior=now;a.frames++;
     if(bump!==d.impacts){bump=d.impacts;a.contacts.push([s,x,v]);}
     if(t-last>=.080||d.waiting){
       const c=r.next;
       const arc=c?Math.min(1,(s-c.start)/(c.end-c.start)):1;
       const target=c?c.side*(arc<0?-1.68:arc<.38?-1.68+4.24*clamp(arc/.38):arc<.62?2.56:2.56-3*clamp((arc-.62)/.38)):0;
       const load=d.road.frame(s+.12*v).curve*v*v;
       const steer=clamp((target-x-.22*d.lateral)*.41+load*(Math.abs(load)<14?.004:.011),-1,1);
       let req=100;
       for(const bend of [c,r.corners[r.log.length+1]]){
         if(!bend||s>bend.end-17)continue;
         const dist=Math.max(0,bend.start+.5*bend.ease-s-v*.22);
         req=Math.min(req,Math.sqrt((bend.pace*1.04)**2+dist*24));
       }
       press('KeyA',steer<-.28);press('KeyD',steer>.28);
       press('KeyS',v>req+.9);press('KeyW',req>v+.08);
       press('ShiftLeft',req>v+10&&v>22&&d.heat<.86);
       last=t;
     }
     if(a.series.length*10<s)a.series.push([+t.toFixed(3),Math.round(s),+x.toFixed(3),+v.toFixed(1),d.gear]);
     if(n!==r.log.length){n=r.log.length;a.change.push([+t.toFixed(3),Math.round(s),r.log.at(-1)]);}
     requestAnimationFrame(loop);
   };
   requestAnimationFrame(loop);
 },quick);
 for(const [s,name] of [[346,'coast'],[974,'street'],[1632,'bend'],[2770,'gorge'],[2904,'span'],[3032,'clear'],[3270,'out'],[4100,'cut'],[5762,'sun']]){
   await p.waitForFunction(s=>window.__lowbeam.drive().s>=s,s,{timeout:85000});
   if(movie&&s===2770)await p.evaluate(()=>window.record());
   if(!movie||s<2770||s>3270)await shot(name);
   if(movie&&s===3270)stats.recording=await recordTo(p,dir+'/kite.webm');
 }
 await p.waitForSelector('[data-screen=result]');await shot('result');
 stats.run=await p.evaluate(()=>{
   const g=window.__lowbeam,d=g.drive(),r=d.rally;
   return {...window.ridgeReport,won:d.won,time:d.time,cash:g.profile.cash,record:g.profile.runs[d.id],
     bank:d.reward,perfect:r.perfect,impacts:d.impacts,beaten:g.profile.beaten,
     slots:[-1,0,1].map(id=>!!localStorage.getItem(id<0?'lowbeam/best-lap/1':'lowbeam/nami/ghost/1/'+id))};
 });
 const r=stats.run;
 console.log({quick,first:r.time,cash:r.cash,record:r.record,perfect:r.perfect,hits:r.impacts,
    wall:(r.end-r.start)/1e3,draws:r.draws,raf:r.frames,stalls:r.gusts.length,slow:r.slow.length});
 assert.ok(r.won);assert.ok(r.record.line>=12);assert.equal(r.cash,950+r.bank);
 assert.equal(r.beaten,0);assert.equal(r.record.splits.length,4);
 assert.deepEqual(r.slots,[false,!id,!!id]);
 await click('replay');
 await p.locator('[data-playhead]').evaluate((slider,t)=>{
   slider.value=String(t);slider.dispatchEvent(new Event('input',{bubbles:true}));
 },r.record.splits[1]-.58);
 await p.waitForTimeout(175);await shot('replay');
 await p.keyboard.press('Escape');await click('pass');
 assert.equal(await p.locator('[data-act=course-'+(1-id)+']').getAttribute('aria-pressed'),'true');
 await click('course-'+id);await shot('best');
 await click('back');await click('settings');await click('station-4');await shot('radio');
 await p.reload();
 await p.waitForSelector('[data-act=pass]');
 const saved=await p.evaluate(id=>{
   const g=window.__lowbeam;return [g.profile.runs[id],g.profile.cash,g.opt.station];
 },id);
 assert.deepEqual(saved,[r.record,r.cash,4]);
 // The saved print must play after a reload, show the recorded run and
 // return to the stage card without touching the record.
 await click('pass');await click('course-'+(1-id));
 assert.equal(await p.locator('[data-act=watch]').count(),0);
 await click('course-'+id);await shot('watch-card');await click('watch');
 await p.waitForSelector('[data-playhead]');
 const reel=p.locator('[data-playhead]');
 assert.ok(Math.abs(Number(await reel.getAttribute('max'))-r.record.time)<.01);
 await p.waitForTimeout(700);
 assert.ok(Number(await reel.inputValue())>.1);
 await reel.evaluate((slider,t)=>{
   slider.value=String(t);slider.dispatchEvent(new Event('input',{bubbles:true}));
 },r.record.splits[1]-.58);
 await p.waitForTimeout(250);await shot('watch');
 await p.keyboard.press('Escape');await p.waitForSelector('[data-act=climb]');
 assert.deepEqual(await p.evaluate(id=>window.__lowbeam.profile.runs[id],id),r.record);
 await click('climb');
 await p.evaluate(()=>{
   const g=window.__lowbeam,render=g.world.render;
   g.world.render=(...a)=>{
     if(a[4])window.ghost=[a[4].course,a[4].duration,a[4].poses.length];
     return render(...a);
   };
 });
 await p.keyboard.down('w');
 await p.waitForFunction(()=>window.ghost&&window.__lowbeam.drive().s>=36);
 await shot('ghost');
 stats.ghost=await p.evaluate(()=>window.ghost);
 assert.equal(stats.ghost[0],id);assert.ok(Math.abs(stats.ghost[1]-r.time)<.01);
 await p.keyboard.up('w');await p.keyboard.press('Escape');await click('home');
 console.log('Verified record, replay, opposite road, radio, reload and ghost',stats.ghost);
 assert.deepEqual(stats.errors,[]);
}finally{
 await shot('last').catch(()=>{});
 await writeFile(dir+'/run.json',JSON.stringify(stats,null,2));await b.close();
}
