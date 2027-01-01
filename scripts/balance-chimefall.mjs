// Deterministic purchases make differences among the gift and rail choices visible.
// Run under the CPU budget wrapper. --all tries each of the 64 gift combinations.
import { Foundry, STEP } from '../src/prototypes/chimefall/world.ts';
import { price,items } from '../src/prototypes/chimefall/catalogue.ts';
import { writeFile, mkdir } from 'node:fs/promises';

const routes = process.argv.includes('--all') ? Array.from({length:64},(_,i)=>i) : [0,21,42,63];
const modes = ['idle','hold','freight','signal'];
const seconds = f=>Math.round(f.age);
function run(bits,mode) {
  const w=new Foundry();
  const goals=[];
  let fares=0,empty=0,lastTrips=0;
  w.emit=(kind,_x,_y,power)=>{if(kind==='freight') fares+=power};
  for(let i=0;i<1800/STEP;i++) {
    if(mode!=='idle'||!w.levels.ram)w.strike(true,mode==='signal'&&w.canSignal);
    if(w.ready && i%35===0) {
      goals.push(seconds(w));
      w.choose((bits>>w.choices.length)&1);
      if(w.won)break;
      if(w.railway&&!w.gate&&['freight','signal'].includes(mode))w.toggleGate();
    }
    if(mode!=='idle'&&w.charge>=100&&i%30===0)w.peal();
    if(i%48===0){
      const list=items.filter((_,j)=>j<4||w.choices.length);
      list.sort((a,b)=>price(w.levels,a)-price(w.levels,b));
      w.buy(list[0]);
    }
    w.step();
    if (lastTrips!==w.railTrips) {
      lastTrips=w.railTrips;
      if(!w.lastFare)empty++;
    }
  }
  if(!w.won)throw new Error('Route '+bits+' '+mode+' stalled at '+w.choices.length);
  return {bits,mode,seconds:seconds(w),goals,fares,share:Math.round(fares*100/w.total),empty,trips:w.railTrips,perfect:w.perfect};
}
const data=[];
for(const bits of routes){
  const group=modes.map(mode=>run(bits,mode));
  data.push(...group);
  console.log(bits+' '+group.map(r=>r.mode+' '+r.seconds+'s · train '+r.share+'% · empty '+r.empty+'/'+r.trips).join(' | '));
}
const dir=process.env.CHIMEFALL_QA||'chimefall.local/balance';
await mkdir(dir,{recursive:true});
await writeFile(dir+'/balance.json',JSON.stringify(data,null,2));
for(const mode of modes){
 const rows=data.filter(x=>x.mode===mode);
 const avg=list=>Math.round(list.reduce((s,v)=>s+v.seconds,0)/list.length);
 const advantage=Array.from({length:6},(_,j)=>{
   const a=avg(rows.filter(r=>(r.bits>>j&1)===0)),b=avg(rows.filter(r=>(r.bits>>j&1)===1));
   return j+1+':'+(a-b);
 });
 console.log(mode+' mean '+avg(rows)+'s. Seconds saved on right, by gift '+advantage.join(' '));
}
