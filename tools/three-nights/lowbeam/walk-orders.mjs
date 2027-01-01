// Follow the same bright arrow as a first-time visitor. No routing data is
// supplied to the pilot. Report bottlenecks and reversals over the full loop.
import {model} from '../../../src/prototypes/lowbeam/workshop/hall.ts';
import {Floor,Walker} from '../../../src/prototypes/lowbeam/on-foot/path.ts';
import {Guide} from '../../../src/prototypes/lowbeam/on-foot/guide.ts';
import {closest,fit} from '../../../src/prototypes/lowbeam/on-foot/stations.ts';
import {newProfile} from '../../../src/prototypes/lowbeam/drive.ts';
import {strict as assert} from 'node:assert';
const floor=new Floor(model().faces),complete=[];
const clamp=x=>Math.min(1,Math.max(-1,x));
const plans=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
const failed=[];
for(const car of [0,1,2])for(const plan of plans)for(const quick of [false,true])for(const hz of [30,60]){
 const guide=new Guide(),player=new Walker(),p=newProfile();
 const log=[];
 for(let phase=0;phase<6;phase++){
   const held=p.carry;
   const key=held<0?'drinks':'drop'+held;
   let time=0,success=false,stuck=0;
   for(;time<22;time+=1/hz){
     const position=guide.direction(player,held,floor,car);
     const s=Math.atan2(Math.sin(position.bearing),Math.cos(position.bearing));
     const turn=clamp(s*4),forward=Math.abs(s)<.33?1:0;
     player.stepOn(floor,car,{forward,side:0,turn,look:0,quick},1/hz,1,1.777);
     if(player.speed<.015&&forward)stuck++;else stuck=0;
     if(closest(player,held)?.key===key){
       assert.ok(fit(p,held<0?'take':'give',plan[Math.floor(phase/2)]));
       player.stop();success=true;break;
     }
     if(stuck>=hz*1.4)break;
   }
   const result=[key,...[time,player.x,player.z,player.yaw].map(n=>+n.toFixed(2))];
   log.push(result);
   if(!success){failed.push({car,plan:plan.join(''),quick,hz,result});break;}
 }
 if(car===0&&hz===60&&!quick&&plan===plans[0])console.log(log);
 if(p.rounds===7)complete.push(log.reduce((s,r)=>s+r[1],0));
}
console.log(complete.length+' finished',Math.min(...complete),Math.max(...complete),failed.length+' failed',failed.slice(0,3));
assert.equal(failed.length,0);
