// Run a common set of deterministic players through the actual duel model.
// Exclude the first four seconds from proximity. A nose ahead at the start
// is not a lead change. Positive finish margins are wins by the player.
import { Drive,drivers,FIXED,newProfile } from '../../../src/prototypes/lowbeam/drive.ts';
import { chooseCar } from '../../../src/prototypes/lowbeam/drive.ts';
import { pilot } from './pilot.mjs';
import { writeFile } from 'node:fs/promises';

const output=process.argv[2]||'lowbeam.local/duels.json';
const iterations=Number(process.argv[3]||1);
const tests=[
  ['tour',0,0], ['button',1,0], ['late',1,0],
  ['boost',1,0], ['flow',2,0], ['tour',0,1],
];
const samples=[];
const round=n=>Math.round(n*100)/100;
for(let batch=0;batch<iterations;batch++)for(const [id,rival] of drivers.entries()){
 const seed=121+batch*317;
 for(const [style,parts,car] of tests){
   const p=newProfile();
   p.beaten=car?5:id;
   if(car)chooseCar(p,1);
   const level=car?0:Math.max(0,Math.min(3,Math.floor(id*.6)+parts-1));
   p.upgrades.fill(level);
   const use=pilot(style,seed);
   const d=new Drive(p,id,'duel',seed);d.begin();
   let close=0,headlights=0,side=0,behind=0,ahead=0,change=0,lead=0,peak=0,stuck=0,spent=0,past=0;
   let charge=0;
   const log=[];
   for(let i=0;i<120*260&&!d.finish;i++){
     d.step(use(d));
     if(!d.racing)continue;
     const dz=d.s-d.rivalS,dist=Math.abs(dz);
     if(d.time>5&&d.rivalSpeed<1)stuck+=FIXED;
     if(d.time>4&&!d.rivalFinish){
       if(dist<45)close+=FIXED;
       if(dist<100)headlights+=FIXED;
       if(dist<6)side+=FIXED;
       if(dz>0)ahead+=FIXED;else behind+=FIXED;
       if(dist>7){
         if(lead&&Math.sign(dz)!==lead)change++;
         lead=Math.sign(dz);
       }
       peak=Math.max(peak,dist);
       if(d.rivalPush>.15)spent+=FIXED;
       if(d.rivalReserve>0)charge=Math.max(charge,d.rivalReserve);
     }
     if(d.time>=past){
       log.push([Math.round(d.time),Math.round(dz),d.kmh,Math.round(d.rivalSpeed*3.6),d.impacts,round(d.rivalReserve??0),round(d.rivalPush??0)]);
       past+=2;
     }
   }
   if(!d.finish||stuck>4)throw Error('stuck '+id+' '+style+' '+seed);
   for(const tick of d.runOut())void tick;
   if(!d.rivalFinish)throw Error('no finish');
   const toPct=x=>Math.round(x/Math.max(.1,ahead+behind)*100);
   samples.push({id,style,level,car,seed,time:round(d.time),other:round(d.rivalFinish),margin:round(d.rivalFinish-d.time),won:d.won,
     close:toPct(close),inView:toPct(headlights),side:round(side),peak:Math.round(peak),change,spent:round(spent),reserve:round(charge),
     hits:d.impacts,passes:d.passes,log});
 }
}
await writeFile(output,JSON.stringify(samples));
for(let id=0;id<drivers.length;id++){
 const set=samples.filter(x=>x.id===id&&!x.car);
 const total=key=>set.reduce((a,s)=>a+Number(s[key]),0);
 const avg=k=>round(total(k)/set.length);
 console.log(drivers[id].name,total('won')+'/'+set.length,'mean seconds player/rival',avg('time'),avg('other'),'gap',avg('margin'),
    'within45m%',avg('close'),'within100m%',avg('inView'),'side s',avg('side'),'changes',avg('change'),'boost s',avg('spent'));
 if(iterations===1)console.log(set.map(v=>v.style[0]+(v.style==='boost'?'s':'')+v.level+':'+v.margin+'s/'+v.close+'%/'+v.hits+'hit').join(' '));
}
