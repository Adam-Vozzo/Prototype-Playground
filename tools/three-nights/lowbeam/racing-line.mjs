// Inspect individual traffic decisions without drawing the game.
import { Drive,newProfile } from '../../../src/prototypes/lowbeam/drive.ts';
import { route } from '../../../src/prototypes/lowbeam/route.ts';
import { pilot } from './pilot.mjs';
const [style='tour',level=1,start=76,end=96,id=4,seed=121,interval=.48]=process.argv.slice(2);
const p=newProfile();p.upgrades.fill(+level);
const d=new Drive(p,+id,'duel',+seed);d.begin();
const control=pilot(style,+seed);
let stamp=+start;
const r=v=>Math.round(v*10)/10;
for(let i=0;i<120*240&&!d.finish&&d.time<=+end;i++){
 d.step(control(d));if(d.time<stamp)continue;stamp+=+interval;
 const close=d.vehicles.map(v=>[Math.round(route.distance(v.s,d.rivalS)),r(v.x),Math.round(v.speed),v.id,v.lane])
 .filter(v=>v[0]>-15&&v[0]<143).sort((a,b)=>a[0]-b[0]);
 console.log([r(d.time),Math.round(d.rivalS),r(d.rivalX),d.rivalLane,r(d.rivalSpeed),Math.round(d.s-d.rivalS),r(d.x)].join(' '),close.map(a=>a.join('/')).join(' '));
}
