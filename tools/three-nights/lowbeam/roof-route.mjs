// Exercise the guide with real movement, collision and turn acceleration.
import {Visit,places} from '../../../src/prototypes/lowbeam/meet/visit.ts';
import {newProfile} from '../../../src/prototypes/lowbeam/drive.ts';
import {Walker} from '../../../src/prototypes/lowbeam/on-foot/path.ts';
import {clear} from '../../../src/prototypes/lowbeam/meet/wayfinding.ts';
import {randomStream} from '../../../src/prototypes/lowbeam/route.ts';
import assert from 'node:assert/strict';
const r=randomStream(211);
const visit=new Visit(newProfile(),{},{});
const failures=[],elapsed=[];
const rate=Number(process.argv[2]??30),extra=Number(process.argv[3]??10);
const delta=v=>Math.atan2(Math.sin(v),Math.cos(v));
function run(from,to,aspect){
 const w=new Walker();visit.spawn(w);
 if(from>=0&&from<places.length)Object.assign(w,places[from].approach,{yaw:r()*6.283});
 else if(from>=places.length){
  do{w.x=r()*61-30.5;w.z=r()*30-15;}while(!clear(w,w,.31));
  w.yaw=r()*6.283;
 }
 const start=[w.x,w.z,w.yaw];
 visit.target=to;
 let last=-1,time;
 for(let i=0;i<rate*34;i++){
   const mark=visit.closest(w,aspect);
   if(mark?.key===places[to].key){time=i/rate;break;}
   const {bearing,distance}=visit.direction(w);
   const angle=delta(bearing),turn=Math.max(-1,Math.min(1,angle*4.2));
   last=distance;
   w.stepOn(visit.floor,0,{forward:Math.abs(angle)<.68?1:0,quick:distance>4,side:0,turn,look:0},1/rate,1,aspect);
 }
 if(time===undefined){
   const rounded=n=>+n.toFixed(2);
   failures.push({from,to,aspect,last,start:start.map(rounded),at:[w.x,w.z,w.yaw].map(rounded)});
 }else elapsed.push(time);
}
for(let i=-1;i<places.length+extra;i++)for(let j=0;j<places.length;j++)if(i!==j)for(const aspect of [1.777,.46])run(i,j,aspect);
console.log({success:elapsed.length,failures:failures.length,max:Math.max(...elapsed),examples:failures.slice(0,7)});
assert.equal(failures.length,0);
