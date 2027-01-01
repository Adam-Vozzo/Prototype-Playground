// Measure the actual fixed-step simulation on a flat strip, then on one
// marked section of mountain road. No engine, steering or grip overrides.
import {Drive,newProfile,idle,FIXED} from '../../../src/prototypes/lowbeam/drive.ts';
import {finish} from '../../../src/prototypes/lowbeam/chassis.ts';
import {ridge} from '../../../src/prototypes/lowbeam/ridge/route.ts';
import {fileURLToPath} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';

const level={f:{x:0,y:0,z:-1},r:{x:1,y:0,z:0},u:{x:0,y:1,z:0},curve:0,yaw:0,slope:0};
const flat={tangent:(_,t)=>t.set(0,0,-1),frame:()=>level,distance:(a,b)=>a-b,at:(s,x)=>({x,y:0,z:-s})};
export const city=(car=0,speed=0)=>{
  const profile=Object.assign(newProfile(),finish(car),{car});
  const d=new Drive(profile,0,'cruise');d.begin();d.vehicles=[];d.x=0;d.speed=speed;
  d.gear=1+[16,27,40,54,70].filter(v=>speed>v).length;
  d.gear=Math.min(car===2?5:6,d.gear);
  return d;
};
export function strip(car,speed){
 const d=city(car,speed);
 Object.defineProperty(d,'road',{value:flat});
 Object.defineProperty(d,'width',{value:1000});
 return d;
}
const round=v=>Math.round(v*1000)/1000;
function sample(d,peak){
 return Object.fromEntries(Object.entries({t:d.time,s:d.s,x:d.x,v:d.speed,across:d.lateral,
   heading:-d.yaw*180/Math.PI,yawRate:(d.yawRate??0)*180/Math.PI,
   wheel:d.steer,slip:d.slide,peakG:peak/9.81}).map(([k,x])=>[k,round(x)]));
}
export function measure(car,wet=.79){
 const step=(d,input)=>d.step({...idle(),wet,...input});
 let d=strip(car,0);
 while(d.speed<100/3.6&&d.time<16)step(d,{gas:1});
 const sprint=d.time;
 d=strip(car,100/3.6);
 while(d.speed>.05&&d.time<16)step(d,{brake:1});
 const distance=d.s,brake=d.time;
 d=strip(car,100/3.6);
 for(let i=0;i<600;i++)step(d,{});
 const coast=d.kmh;
 const turns=[];
 for(const speed of [10,27.77778,50,70]){
   for(const press of [10,30,72,120]){
     d=strip(car,speed);let peak=0;
     const row={speed:round(speed),press:round(press*FIXED),trace:[]};
     for(let i=0;i<240;i++){
       const before=d.lateral;
       step(d,{steer:i<press?1:0});
       peak=Math.max(peak,Math.abs(d.lateral-before)/FIXED);
       if((i+1)%6===0||i+1===press)row.trace.push(sample(d,peak));
     }
     turns.push(row);
   }
 }
 const bend=new Drive(Object.assign(newProfile(),finish(car),{car}),0,'ridge');
 bend.begin();bend.countdown=0;bend.waiting=false;bend.speed=26;bend.gear=2;bend.x=0;
 bend.s=ridge.turns[0].start+23;
 const yaw=()=>{const v=ridge.tangent(bend.s);return Math.atan2(-v.x,-v.z);};
 const start=yaw();
 for(let i=0;i<90;i++)step(bend,{});
 return {car,wet,sprint:round(sprint),stopM:round(distance),brakeS:round(brake),coast,worldTurn:round((yaw()+bend.yaw-start)*180/Math.PI),drift:round(bend.x),turns};
}
if(fileURLToPath(import.meta.url)===process.argv[1]){
 const dir='lowbeam.local/handling';mkdirSync(dir,{recursive:true});
 const runs=[0,1,2].flatMap(car=>[.79,0,1].map(wet=>measure(car,wet)));
 writeFileSync(dir+'/'+(process.argv[2]||'report')+'.json',JSON.stringify(runs));
 for(const {turns,...row} of runs){
   console.log(Object.values(row).join(' '));
   if(row.car===0&&row.wet===.79){
     for(const t of turns){
       const samples=[t.trace.find(x=>Math.abs(t.press-x.t)<.002),t.trace.find(x=>x.t===1),t.trace.at(-1)];
       console.log(t.speed,t.press,...samples.map(x=>[x.x,x.heading,x.across].join('/')),samples[2].peakG);
     }
   }
 }
}
