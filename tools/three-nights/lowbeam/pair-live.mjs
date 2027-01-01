// Drive via keyboard. Telemetry provides throttle and lane advice only.
import {enableRecording,recordTo,followCompass} from './walk-controls.mjs';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const dir='lowbeam.local/'+(process.argv[2]||'rounds'),studio=true;
const film=!process.argv.includes('--no-record'),timing=process.argv.includes('--timing');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--ignore-gpu-blocklist','--use-angle=d3d11','--enable-gpu','--mute-audio']});
const p=await browser.newPage({viewport:film?{width:896,height:504}:{width:1280,height:720}});
p.setDefaultTimeout(28000);
const result={errors:[],run:[]};
p.on('pageerror',e=>result.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,420));});
p.on('request',r=>{if(r.url().startsWith('http'))result.errors.push(r.url().slice(0,128));});
const snap=async s=>{if(timing)return;await p.screenshot({path:dir+'/'+s+'.jpg',quality:95});};
const boot=s=>p.locator('[data-act="'+s+'"]').click();
const press=s=>p.keyboard.press(s);
try{
 await enableRecording(p);
 await p.goto(pathToFileURL(studio?'lowbeam.local/studio/index.html':'three-nights.local/Arcade/Lowbeam.html').href+(studio?'?preload':''));
 const order=key=>p.locator('[data-order="'+key+'"]').click();
 await p.waitForSelector('[data-act=overlook]',{timeout:44000});
 await boot('overlook');await p.waitForSelector('.lb-compass small:not(:empty)');
 const entry=await followCompass(p,'Mako',false);assert.ok(entry.arrived);
 await press('e');await order('pair');await p.waitForTimeout(475);await snap('00-offer');
 await order('accept');await p.waitForTimeout(360);await snap('01-go');
 const state=await p.evaluate(()=>{
   const g=window.__lowbeam,d=g.drive();
   return [d.waiting,d.pair.need,d.fee,d.profile.cash,d.time];
 });
 assert.deepEqual(state,[true,2,0,950,0]);
 await press('Escape');await boot('restart');await p.waitForTimeout(250);
 if(film)await p.evaluate(()=>window.record());
 await p.evaluate(()=>{
  const g=window.__lowbeam,route=g.route,d=g.drive();
  const keys=new Set(),stats=window.testPair={log:[],frames:0,late:0,long:0,stalls:[],draws:0,cost:[],samples:[],start:Date.now()};
  const set=(code,v)=>{
    if(keys.has(code)===v)return;
    if(v)keys.add(code);else keys.delete(code);
    window.dispatchEvent(new KeyboardEvent(v?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
  };
  {
    const draw=g.world.render;
    g.world.render=(...args)=>{
     const t=performance.now(),out=draw(...args);
     const cost=performance.now()-t;
     stats.draws++;
     if(cost>45)stats.cost.push([+d.time.toFixed(2),+cost.toFixed(1),Math.round(d.s)]);
     return out;
    };
  }
  let decision=-9,lane=-1,last=0,flag=-1,stamp=0;
  set('KeyW',true);
  function tick(now){
    if(d.finish||g.page()!=='drive'){
       for(const code of [...keys])set(code,false);
       return;
    }
    if(last&&now-last>50)stats.samples.push([Date.now(),+(now-last).toFixed(1)]);
    if(last&&now-last>25)stats.late++;
    if(last&&now-last>70)stats.stalls.push([+d.time.toFixed(2),+(now-last).toFixed(2),Math.round(d.s)]);
    if(last)stats.long=Math.max(stats.long,now-last);
    stats.frames++;last=now;
    if(d.racing&&d.time>=decision){
      decision=d.time+.118;
      const gap=d.rivalS-d.s,r=d.pair;
      let want=lane,best=-1e6;
      for(let l=-1;l<=1;l++){
        const x=3.65*l;
        let q=-Math.abs(x-d.x)*.37-(l===lane?0:1.4);
        for(const v of d.vehicles){
          const z=route.distance(v.s,d.s);
          if(z< -5||z>92)continue;
          if(Math.abs(v.x-x)<2.08)q-=(92-z)*.36;
          if(z<27&&(v.x-d.x)*(v.x-x)<0)q-=10;
        }
        if(Math.abs(gap)<16&&Math.abs(d.rivalX-x)<2.2)q-=25;
        if(q>best){best=q;want=l;}
      }
      lane=want;
      const k=route.frame(d.s+d.speed*.095).curve*d.speed*d.speed;
      const force=k*.275+Math.sign(k)*Math.max(0,Math.abs(k)-10)*.66;
      const steer=((lane*3.65-d.x)*.39-d.lateral*.036+force/54)*1.15;
      set('KeyA',steer<-.5);set('KeyD',steer>.5);
      const desired=Math.min(69,d.rivalSpeed+.48*(gap-(r.follow?17:-17)));
      set('KeyW',(!r.handingBack||d.speed<r.min*.9)&&d.speed<Math.max(r.min+6,desired+1.8));
      set('KeyS',d.speed>Math.max(r.min+9,desired+5.7));
      set('ShiftLeft',r.follow&&gap>60&&d.speed>30&&d.charge>.09);
      if(flag!==r.hits||d.time>stamp+1){
        flag=r.hits;stamp=d.time;
        stats.log.push([+stamp.toFixed(2),flag,r.instruction(d,false),d.kmh,Math.round(gap),d.impacts]);
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
 });
 for(const sec of timing?[35]:[3.94,5.83,8.96,11.85,17.7,35]){
   await p.waitForFunction(s=>window.__lowbeam.drive().time>s,sec,{timeout:85500});await snap('02-at-'+sec);
   if(sec===17.7&&film)result.recording=await recordTo(p,dir+'/pair.webm');
 }
 await p.waitForSelector('[data-screen=result]',{timeout:55000});await snap('03-won');
 result.run=await p.evaluate(()=>{
   const g=window.__lowbeam,d=g.drive();return {...window.testPair,end:Date.now(),won:d.won,time:d.time,sets:d.pair.sets,beaten:g.profile.beaten,wallet:g.profile.cash,record:g.profile.pairs[0],impacts:d.impacts,stations:g.opt.station};
 });
 result.run.job=process.env.THREE_NIGHTS_LOG;
 console.log({...result.run,log:result.run.log.length,samples:result.run.samples.length});
 assert.ok(result.run.won);assert.equal(result.run.beaten,0);assert.equal(result.run.record,result.run.time);
 await boot('replay');await p.waitForTimeout(610);await snap('04-replay');await press('Escape');
 await boot('station-3');await p.waitForTimeout(600);await boot('settings');await snap('05-unlocked');
 assert.equal(await p.locator('[data-act=station-2]').count(),0);
 assert.equal(await p.locator('[data-act=station-3]').getAttribute('aria-pressed'),'true');
 await p.reload();await p.waitForSelector('[data-act=overlook]');await p.waitForFunction(()=>!!window.__lowbeam);
 const saved=await p.evaluate(()=>{const g=window.__lowbeam;return [g.opt.station,g.profile.beaten,g.profile.pairs[0],g.profile.cash]});
 assert.deepEqual(saved,[3,0,result.run.time,result.run.wallet]);
 assert.deepEqual(result.errors,[]);console.log(result.recording||'No recording','test passed');
}finally{
 await snap('last').catch(()=>{});
 await writeFile(dir+'/run.json',JSON.stringify(result,null,2));await browser.close();
}
