// Compare actual working foundries after dawn. Keep under the shared CPU runner.
import { Foundry } from '../src/prototypes/chimefall/world.ts';
import { price,items } from '../src/prototypes/chimefall/catalogue.ts';
import { mkdir,writeFile } from 'node:fs/promises';

const seconds=w=>Math.round(w.age);
const dir=process.env.CHIMEFALL_QA||'chimefall.local/yard';
await mkdir(dir,{recursive:true});

function voyage(bits,mode) {
  const w=new Foundry();
  const marks=[];
  let opened=0;
  for(let i=0;i<60*2200;i++){
    if(mode==='rush'||!w.levels.ram||!w.won&&mode==='active')w.strike(true,mode==='rush'&&w.canSignal);
    if(w.ready) {
      w.choose((bits>>w.choices.length)&1);
      if(w.railway&&!w.gate&&mode==='rush')w.toggleGate();
      if(w.won) {
        opened=seconds(w);
        w.openYard();
      }
    }
    if(mode!=='idle'&&w.charge>=100&&i%19===0)w.peal();
    if(i%47===0){
      if(w.won&&mode!=='idle'){
        const priority=[0,1,2].filter(j=>w.yard.price(j)<=w.gold)
          .sort((a,b)=>w.yard.part(a)-w.yard.part(b)||w.yard.price(a)-w.yard.price(b));
        if(priority.length)w.hire(priority[0]);
      }
      if(!w.won||mode!=='idle') {
        const list=items.filter((k,j)=>j<4||w.choices.length);
        list.sort((a,b)=>price(w.levels,a)-price(w.levels,b));
        w.buy(list[0]);
      }
    }
    w.step();
    if(w.yard.open){
      for(let j=0;j<3;j++) if(w.yard.part(j)===1&&!marks[j])marks[j]=seconds(w)-opened;
      if(w.yard.ready) return {bits,mode,opened,marks,hires:w.yard.hires,took:seconds(w)-opened};
    }
  }
  throw new Error('Ship stalled '+bits+' '+mode);
}
const data=[];
for(const bits of [0,21,42,63])for(const mode of ['idle','active','rush']) {
  const record=voyage(bits,mode);
  console.log(JSON.stringify(record));
  data.push(record);
}
await writeFile(dir+'/timings.json',JSON.stringify(data,null,2));
