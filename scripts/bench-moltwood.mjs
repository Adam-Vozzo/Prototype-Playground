// Short, repeatable warm-render checks in the same muted capture build.
// Measures application work and synchronous canvas submission, not screen FPS.
// The CPU limiter, driver and browser scheduler can interrupt any individual frame.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';

const browser=await chromium.launch({args:['--mute-audio']});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
   sessionStorage.setItem('moltwood:fieldbook:1',JSON.stringify({wins:1,known:[]}));
   let n=0;
   const next=new Map();
   window.requestAnimationFrame=fn=>{next.set(++n,fn);return n;};
   window.cancelAnimationFrame=id=>next.delete(id);
   let frame=0;
   window.draw=()=>{
     const work=[...next.values()];next.clear();
     const now=1000+ ++frame*1000/60;
     for(const fn of work)fn(now);
   };
 });
 await p.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed=137');
 await p.evaluate(async()=>{await document.fonts.ready;window.draw();window.draw();});
 const stats=await p.evaluate(()=>{
   const m=window.moltwood,v=m.view;
   const stats=[];
   m.sound.unlock=()=>{};
   const round=n=>Math.round(n*100)/100;
   const summary=times=>{
     const sorted=[...times].sort((a,b)=>a-b);
     const pick=q=>round(sorted[Math.floor((sorted.length-1)*q)]);
     return {median:pick(.5),p95:pick(.95),worst:pick(1),over16:times.filter(n=>n>16.67).length};
   };
   for(const caseName of ['arrival','mushrooms','foreshore','front','winter']){
     const coast=caseName==='foreshore'||caseName==='front';
     const setup=performance.now();
     m.startAgain(137,null,false,coast);
     const g=m.game,h=g.hero,site=caseName==='mushrooms'?g.land.sites[3]:
       caseName==='winter'?g.land.sites[1]:g.tide?.clams[0]??h;
     Object.assign(h,{x:site.x-31,y:site.y+22});
     Object.assign(v.camera,{x:h.x,y:h.y});
     if(caseName==='winter'){g.winter=true;g.day=3;v.restart(g);}
     if(caseName==='front'){g.day=1;g.time=(site.x+85)/185+5.13;}
     if(caseName==='foreshore')g.time=17;
     if(caseName!=='arrival') {
       Object.assign(h.parts,{fin:1,sail:1,heel:1,scale:1,shell:1,horn:1,moth:1,whisker:1});
       h.level=8;h.invincible=3;
     }
     g.fruits.length=0;g.forage=15;
     m.begin();
     const setupMs=performance.now()-setup;
     const render=[],total=[];
     const paint=v.frame.bind(v);
     let drawMs=0;
     v.frame=()=>{
       const start=performance.now();paint();drawMs=performance.now()-start;
     };
     for(let i=0;i<84;i++) {
       const start=performance.now();window.draw();
       if(i>=12){total.push(performance.now()-start);render.push(drawMs);}
     }
     v.frame=paint;
     stats.push({caseName,setupMs:round(setupMs),game:summary(total),draw:summary(render),
       atlas:v.atlas.bank.size,phase:g.phase,time:round(g.time),width:v.w,height:v.h});
   }
   return stats;
 });
 for(const s of stats){
   console.log(s.caseName,s.setupMs,s.game,s.draw,s.atlas);
   assert.equal(s.phase,'roam');assert(s.atlas>5);
 }
 assert.deepEqual(errors,[]);
 await writeFile('moltwood.local/bench.json',JSON.stringify({stats,errors},null,2));
}finally{await browser.close();}
