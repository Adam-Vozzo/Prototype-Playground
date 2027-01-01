// Run identical movement policies on the five advertised pair roads. All
// steering and boost decisions are digital and use the ordinary fixed tick.
import {pilot} from './pilot.mjs';
import {newProfile,Drive,chooseCar} from '../../../src/prototypes/lowbeam/drive.ts';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

export function chase(id,car=0,seed=121,style='pair',trained=false){
 const p=newProfile();
 if(car===1)p.beaten=5;
 if(car===2)p.air.push({time:46,score:3});
 chooseCar(p,car);
 if(trained)p.upgrades=[2,2,2];
 const d=new Drive(p,id,'duel',seed);
 d.join();d.begin();
 const steer=pilot(style==='rough'?'late':style==='flow'?'flow':'button',seed);
 const trace=[],commands=[];
 let prev=-999,hits=0,gas=1,brake=0,boost=false,peak=0;
 const cruise=style==='rough'?61:style==='cruise'?49:69;
 for(let i=0;i<260*120&&!d.finish;i++){
   const command={...steer(d)};
   const r=d.pair;
   if(style==='pair'||style==='rough'||style==='cruise'){
     if(i%24===0){
       const gap=d.rivalS-d.s;
       const target=r.follow?17:-17;
       const want=Math.min(cruise,d.rivalSpeed+.48*(gap-target));
       gas=+((!r.handingBack||d.speed<r.min*.9)&&d.speed<Math.max(r.min+6,want+1.8));
       brake=+(d.speed>Math.max(r.min+9,want+5.7));
       boost=!!(r.follow&&gap>60&&d.speed>30&&d.charge>.09);
     }
     // A requested exchange cannot override braking for an actual hazard.
     if(style==='pair'){
       const stop=Math.max(brake,command.brake);
       Object.assign(command,{gas:stop?0:Math.min(command.gas,gas),brake:stop,boost:boost&&!stop});
     }else Object.assign(command,{gas,brake,boost});
   }
   const state=[command.steer,command.gas,command.brake,+command.boost];
   if(String(state)!==prev){commands.push([i,...state]);prev=String(state);}
   d.step(command);peak=Math.max(peak,d.speed);
   if(i%60===0||hits!==r.hits){
     trace.push([+d.time.toFixed(3),d.kmh,Math.round(d.rivalSpeed*3.6),Math.round(d.rivalS-d.s),r.hits,d.impacts,Math.round(d.s)]);
     hits=r.hits;
   }
 }
 assert.ok(d.finish,JSON.stringify({id,car,seed,style,trace:trace.slice(-3)}));
 return {summary:{style,car,id,seed,time:+d.time.toFixed(1),won:d.won,sets:d.pair.sets,need:d.pair.need,hits:d.impacts,clean:d.pair.best,peak:Math.round(peak*3.6)},trace,commands};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const dir='lowbeam.local/meet/'+(process.argv[2]??'pair-a');
 await mkdir(dir,{recursive:true});
 const data=[];
 const styles=(process.argv[3]||'pair,button,rough,cruise').split(',');
 for(const style of styles)for(const car of (process.argv.includes('--cars')?[0,1,2]:[0]))
  for(const seed of process.argv.includes('--variation')?[37,121,993]:[121])
   for(let id=0;id<5;id++)data.push(chase(id,car,seed,style));
 for(const style of styles){
   const rows=data.map(d=>d.summary).filter(d=>d.style===style);
   const byCourse=Array.from({length:5},(_,id)=>rows.filter(d=>d.id===id).map(d=>d.sets));
   console.log(style,rows.filter(d=>d.won).length,'/',rows.length,'wins',byCourse.map(a=>Math.min(...a)+'-'+Math.max(...a)).join('  '));
 }
 await writeFile(dir+'/traces.json',JSON.stringify(data));
}
