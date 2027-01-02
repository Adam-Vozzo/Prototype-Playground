import { type Yard, type District, sides } from '../freeway/waysides/joinery.ts';
import type { Roadside } from '../freeway/service-sites.ts';
import { skyClub } from './plan.ts';
import { stairs } from './bridge.ts';
import { forecourt } from './furniture-paving.ts';
import { lamp, rowEnds } from './furniture-lamps.ts';
import { columnLine, roof, sign } from './furniture-canopy.ts';
import { picnic } from './furniture-tables.ts';
import { bed, endSeat } from './furniture-border.ts';

function shelter(f:Yard,k:number,d:District,peer:boolean,crossing:boolean){
  const shift=crossing&&k===-1;
  const seed=d.id+(peer?11:0)+(k<0?7:0);
  for(let i=0;i<4;i++){
    const x=k*(15+i*6),short=shift&&i===0;
    columnLine(f,x,d,short,i%2===0);
    if(i===3)continue;
    const u=x+k*3;
    roof(f,u,d,short);
    bed(f,u,d,seed+i*3,i===1);

    // The table, shade and collision centres share the 5.6 m pitch.
    // Leave one table per side empty. The return bank swaps the order.
    const order=k===(peer?-1:1);
    const variant=i===(peer?1:0)?order?0:d.id===14?2:1:i===2?3:4;
    f.set(k*(18.2+i*5.6),.16,-35.25,0,()=>picnic(f,seed+i*17,d,variant));
  }
  sign(f,k,d);
  endSeat(f,k,d);
}

// Each Yard is a complete representation. Only the immediate approach
// needs the rolled sockets, drain slots, overhead fittings and meals.
export function square(f:Yard,site:Roadside,d:District){
  const crossing=skyClub(site.link);
  forecourt(f);
  rowEnds(f,site.id);
  for(const k of sides){
    lamp(f,14.4*k,crossing&&k===-1?-30.86:-31.26,14.4*k,-28.82,6.55,0xffdbab);
    lamp(f,29.7*k,-31.26,29.7*k,-28.82,6.55,0xa0e2ff);
    shelter(f,k,d,site.id>33,crossing);
  }
  if(crossing)stairs(f);
}
