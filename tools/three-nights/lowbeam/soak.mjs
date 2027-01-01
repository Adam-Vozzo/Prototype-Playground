// Usage: node tools/three-nights/lowbeam/soak.mjs [runs=12] [output.json]
// Each run uses actual 120Hz simulation. No render or wall-clock time involved.
import { Drive, drivers, newProfile, FIXED } from '../../../src/prototypes/lowbeam/drive.ts';
import { models } from '../../../src/prototypes/lowbeam/chassis.ts';
import { route,HALF } from '../../../src/prototypes/lowbeam/route.ts';
import { pilot } from './pilot.mjs';
import { writeFile } from 'node:fs/promises';

const runs=Number(process.argv[2]||12), samples=[],failures={};
function simulate(i){
 const id=(i>>1)%drivers.length;
 const skill=['tour','boost','button','flow','late','tour','button','boost','late','flow'][Math.floor(i/5)%10];
 const level=i%2?Math.min(3,id+Math.floor(i/20)%2):Math.max(0,id-2);
 const seed=121+Math.floor(i/10)*317;
 const player=newProfile();
 player.car=Math.floor(i/10)%models.length;
 const body=models[player.car];
 player.upgrades.fill(level);
 const control=pilot(skill,seed);
 const d=new Drive(player,id,'duel',seed);d.begin();
 let lead=0,draft=0,high=0,clip=0,other=0,bad=0,stuck=0,minGap=1e6,peakGap=0,rub=0;
 const marks=[];
 const note=(key,info={})=>{
   failures[key]??=[];
   const dest=failures[key];
   if(dest.length<25 && dest.at(-1)?.i!==i)dest.push({i,id,seed,level,skill,time:+d.time.toFixed(3),s:d.s,x:d.x,speed:d.speed,rival:[d.rivalS,d.rivalX,d.rivalSpeed],...info});
 };
 for(let f=0;f<120*270&&!d.finish;f++){
   d.step(control(d));
   if(!d.racing)continue;
   if(d.s>d.rivalS)lead+=FIXED;
   if(d.inDraft)draft+=FIXED;
   if(d.speed>57)high+=FIXED;
   if(d.scrape>0)rub+=FIXED;
   peakGap=Math.max(Math.abs(d.s-d.rivalS),peakGap);
   if(d.time>8 && d.speed<1)stuck+=FIXED;
   if(!Number.isFinite(d.s+d.speed+d.x+d.rivalS+d.rivalX+d.lateral) ||
     Math.abs(d.x)>HALF-1.019 || Math.abs(d.rivalX)>HALF-.95 || d.speed<0 || d.speed>body.limit+.01){
       bad++;note('range');
   }
   const check=(key,dz,dx,who,driver)=>{
     if(dz>-.005)return;
     if(driver)minGap=Math.min(minGap,dx);
     if(dx>=-.015)return;
     if(driver)clip++;else other++;
     note(key,{depth:dz,overlap:dx,vehicle:who?[who.id,who.s,who.x,who.speed,who.kind]:null,traffic:d.vehicles.filter(v=>Math.abs(route.distance(v.s,d.s))<18).map(v=>[v.s,v.x,v.speed,v.lane])});
   };
   check('duel',Math.abs(route.distance(d.s,d.rivalS))-body.nose-2.17,Math.abs(d.x-d.rivalX)-body.half-.88,null,true);
   for(const v of d.vehicles){
     const z=Math.abs(route.distance(v.s,d.s))-v.long-body.nose;
     if(z<0)check('player',z,Math.abs(v.x-d.x)-body.half-v.wide,v,true);
     const r=Math.abs(route.distance(v.s,d.rivalS))-v.long-2.19;
     if(r<0)check('rival',r,Math.abs(v.x-d.rivalX)-.88-v.wide,v,false);
   }
   if(d.impacts>marks.length)marks.push([Math.round(d.time),Math.round(d.s),Math.round(d.x),Math.round(d.speed)]);
 }
 if(!d.finish || stuck>4)note('stuck',{seconds:stuck});
 samples.push({i,id,car:body.code,skill,level,seed,time:+d.time.toFixed(2),rival:d.rivalFinish?+d.rivalFinish.toFixed(2):Math.round(d.rivalS-d.s),
   won:d.won,passes:d.passes,close:d.close,impacts:d.impacts,high:Math.round(high/d.time*100),gap:Math.round(peakGap),lead:Math.round(lead),
   rub:Math.round(rub),draft:Math.round(draft),clip,other,bad,minGap:+minGap.toFixed(2),stuck,firstHits:marks.slice(0,3)});
}
for(let i=0;i<runs;i++)simulate(i);
for(let id=0;id<drivers.length;id++){
 const set=samples.filter(s=>s.id===id);
 if(!set.length)continue;
 const sum=key=>set.reduce((a,b)=>a+Number(b[key]),0);
 const avg=key=>+(sum(key)/set.length).toFixed(2);
 console.log(drivers[id].name,set.length,'runs',sum('won'),'wins','avg/seconds',avg('time'),'hits',avg('impacts'),'max gap',avg('gap'),'clipping frames',sum('clip'),sum('other'),'range errors',sum('bad'));
}
for(const [key,x] of Object.entries(failures))console.log(key,x.length,'examples',JSON.stringify(x[0]));
if(process.argv[3])await writeFile(process.argv[3],JSON.stringify({samples,failures},null,2));
if(Object.keys(failures).length)process.exitCode=1;
