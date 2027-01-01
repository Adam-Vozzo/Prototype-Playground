// Run a real keyboard race and record the browser's internal mix. No system
// capture, no direct mutation of a vehicle, no debug-only calls to advance time.
import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
import { pilot } from './pilot.mjs';
import { strict as assert } from 'node:assert';

const relay=process.argv.includes('--relay');
const folder=resolve('lowbeam.local',process.argv[2]||'road-test');
await mkdir(folder,{recursive:true});
const b=await chromium.launch({channel:'chromium',headless:true,args:[
 '--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',
]});
const errors=[];
try{
 const page=await b.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(30000);
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450));});
 page.on('pageerror',e=>errors.push(e.message.slice(0,450)));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push('Unexpected network request '+r.url().slice(0,140));});
 await page.addInitScript(()=>{
   const connect=AudioNode.prototype.connect;
   let rec,stream,video;
   const chunks=[],frames=[],movies=[];
   AudioNode.prototype.connect=function(out,...opt){
     if(out===this.context.destination&&!rec){
       stream=this.context.createMediaStreamDestination();
       connect.call(this,stream);
       rec=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000});
       rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
       rec.start(1000);
     }
     return connect.call(this,out,...opt);
   };
   const finish=async(recorder,data)=>{
     if(!recorder || recorder.state==='inactive')return '';
     const end=new Promise(r=>recorder.onstop=r);recorder.stop();await end;
     for(const track of recorder.stream.getTracks())track.stop();
     return new Promise(ok=>{
       const reader=new FileReader();
       reader.onload=()=>ok(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(data));
     });
   };
   window.stopMix=()=>finish(rec,chunks);
   window.streetMovie=start=>{
     if(!start)return finish(video,movies);
     const target=document.querySelector('.lb-street').captureStream(30);
     video=new MediaRecorder(target,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6800000});
     video.ondataavailable=e=>{if(e.data.size)movies.push(e.data);};
     video.start(1000);
   };
   let prev;
   const collect=timestamp=>{
      requestAnimationFrame(collect);
      if(window.__lowbeam?.page()==='drive'&&prev)frames.push(timestamp-prev);
      prev=timestamp;
   };
   requestAnimationFrame(collect);
   window.samples=frames;
 });
 const shot=async name=>page.screenshot({path:join(folder,name+'.jpg'),quality:94});
 const watch=()=>page.evaluate(()=>{
   const w=window.__lowbeam,d=w.drive();
   return {stage:w.page(),time:d.time,mode:d.mode,profile:{upgrades:d.profile.upgrades},s:d.s,x:d.x,speed:d.speed,
    lateral:d.lateral,charge:d.charge,gear:d.gear,heat:d.heat,streak:d.streak,inDraft:d.inDraft,cam:w.opt.cam,
    distance:d.distance,relay:d.relay?{next:d.relay.next,hits:d.relay.hits,log:d.relay.log}:null,
    rivalS:d.rivalS,rivalX:d.rivalX,countdown:d.countdown,passed:d.passes,close:d.close,impacts:d.impacts,won:d.won,finish:d.finish,
    vehicles:d.vehicles.filter(v=>Math.abs(w.route.distance(v.s,d.s))<160).map(({x,s,speed,long,wide})=>({x,s,speed,long,wide}))};
 });
 await page.goto(pathToFileURL(resolve('lowbeam.local/studio/index.html')).href);
 await page.waitForFunction(()=>window.__lowbeam?.world?.renderer?.info?.render?.calls>0);
 await page.waitForTimeout(440);
 await shot('00-harbour');
 if(relay){
   await page.click('[data-act="frequency"]');await shot('01-radio');
   await page.click('[data-act="transmit"]');await page.waitForTimeout(300);
 }else{
   await page.click('[data-act="tune"]');await page.waitForSelector('[data-act="paint-3"]');
   await page.waitForTimeout(350);await shot('01-bay');
   await page.click('[data-act="back"]');await page.waitForTimeout(420);
 }
 await page.keyboard.down('w');
 await page.waitForTimeout(640);await shot('02-grid');
 const style=process.argv[3]||'button',control=pilot(style,1,1,relay?33:0),trace=[];
 const keys=new Set(['w']);
 async function press(code,held){
   if(held===keys.has(code))return;
   if(held){keys.add(code);await page.keyboard.down(code);}
   else{keys.delete(code);await page.keyboard.up(code);}
 }
 const events=relay?[[335,'signal-1'],[798,'signal-2'],[1295,'signal-3'],[1802,'signal-4']]:[[134,'north-quay'],[447,'viaduct'],[905,'traffic'],[1310,'waterfront'],[1475,'stays'],[1734,'deck'],[1986,'tower'],[2162,'exit']];
 const movies=process.argv.includes('--movie');
 const viewChanges=process.argv.includes('--cameras')?[243,641,1200,1440]:[];
 const radioChanges=process.argv.includes('--radio')?[503,1610]:[];
 let recording=false,n=3,outputVideo='';
 const deadline=Date.now()+165000;
 do{
   const start=Date.now(),s=await watch();
   trace.push(s);
   if(s.stage!=='drive')break;
   const input=control(s);
   await press('a',input.steer<-.44);await press('d',input.steer>.44);
   await press('w',input.gas>.4);await press('s',input.brake>.3);await press('Shift',input.boost);
   if(radioChanges.length&&s.s>radioChanges[0]){radioChanges.shift();await page.keyboard.press('r');}
   if(viewChanges.length&&s.s>viewChanges[0]){viewChanges.shift();await page.keyboard.press('c');}
   if(movies&&s.s>=1300&&!recording){await page.evaluate(()=>window.streetMovie(true));recording=true;}
   if(events.length&&s.distance>=events[0][0]){const [,name]=events.shift();await shot(String(n++).padStart(2,'0')+'-'+name);}
   if(Date.now()>=deadline)throw Error('Race timed out at '+s.s);
   await page.waitForTimeout(Math.max(1,92-Date.now()+start));
 }while(true);
 for(const key of keys)await page.keyboard.up(key);
 if(recording)outputVideo=await page.evaluate(()=>window.streetMovie(false));
 await page.waitForTimeout(470);await shot('11-result');
 const [mix,perf]=await page.evaluate(async()=>[await window.stopMix(),window.samples.slice(15)]);
 if(mix)await writeFile(join(folder,'radio.webm'),Buffer.from(mix,'base64'));
 if(outputVideo)await writeFile(join(folder,'bridge.webm'),Buffer.from(outputVideo,'base64'));
 const final=trace.at(-1);
 const parsed=await page.evaluate(()=>JSON.parse(localStorage.getItem('lowbeam/port/1')||'{}'));
 const sorted=perf.slice().sort((a,b)=>a-b),p=q=>+sorted[Math.floor(sorted.length*q)].toFixed(2);
 const report={
   driver:style,seconds:+final.time.toFixed(3),won:final.won,impacts:final.impacts,passes:final.passed,close:final.close,
   fastest:Math.round(Math.max(...trace.map(x=>x.speed))*3.6),
   frameCount:perf.length,p50:p(.5),p90:p(.90),p99:p(.99),framesOver32ms:perf.filter(x=>x>32).length,
   record:relay?parsed.tune?.air?.[0]:parsed.tune?.records?.[0],received:final.relay?.log,audioBytes:Math.round(mix.length*.75),errors};
 await writeFile(join(folder,'trace.json'),JSON.stringify({report,trace,perf}));
 console.log(report);
 assert.equal(final.stage,'result');assert.equal(final.finish,1);assert.ok(final.passed>1);
 if(relay&&final.won){
   assert.ok(report.record?.time>0&&report.record?.score>=3);
   await page.click('[data-act=tune]');await page.waitForSelector('[data-act=model-2][aria-pressed=true]');
   await shot('12-prize');
   await page.click('[data-act=back]');await page.click('[data-act=home]');
   await page.reload();await page.waitForFunction(()=>window.__lowbeam?.world.renderer.info.render.calls>0);
   assert.equal(await page.evaluate(()=>window.__lowbeam.profile.car),2);
   await shot('13-keys');
 }else if(!relay)assert.ok(report.record>0);
 assert.ok(report.audioBytes>20000);
 assert.equal(errors.length,0);
}finally{await b.close();}
