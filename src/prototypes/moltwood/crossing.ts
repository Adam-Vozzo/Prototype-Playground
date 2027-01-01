import type { Beast, Game } from './game.ts';
import type { Spin } from './shell.ts';
import { sq, wet } from './world.ts';
import type { Point } from './world.ts';

export const RIPPLE_TIME=2.75;
export const RIPPLE_REACH=12;
interface Ripple extends Point {
  index:number;
  born:number;
  nx:number;
  ny:number;
}
export interface Crossing {
  line:Ripple[];
  blocks:number;
  gilded:boolean;
  storm:boolean;
}

/** Only a player-launched shell churns up a passage. Marks stay where
 * the shell actually travelled, even when it rebounds or goes ashore. */
export function churn(g:Game,b:Beast,spin:Spin) {
  if(!spin.player || !wet(g.land,b.x,b.y))return false;
  const speed=Math.hypot(b.vx,b.vy);
  if(speed<72)return false;
  const fresh=!spin.crossing;
  if(!spin.crossing){
    const storm=!!(g.hero.parts.tail && g.hero.parts.fin);
    spin.crossing={line:[],gilded:spin.gilded,storm,blocks:1+(storm?2:0)+(spin.gilded?2:0)};
    g.crossings.push(spin.crossing);
  }
  const line=spin.crossing.line,last=line[line.length-1];
  if(!last||sq(last,b)>7**2){
    line.push({index:line.length,x:b.x,y:b.y,nx:-b.vy/speed,ny:b.vx/speed,born:g.time});
  }
  return fresh;
}

export function recede(g:Game){
  for(let i=g.crossings.length-1;i>=0;i--){
    const line=g.crossings[i].line;
    while(line.length && g.time-line[0].born>=RIPPLE_TIME)line.shift();
    if(!line.length)g.crossings.splice(i,1);
  }
}

/** Foam resists one spore per passage. A Lotus shell or Stormwater
 * grants two more. The path still has traction after its glints go out. */
export function crossingAt(g:Game,p:Point,block=false) {
  if(!g.crossings.length||!wet(g.land,p.x,p.y))return false;
  for(const passage of g.crossings){
    if(block && !passage.blocks)continue;
    for(const r of passage.line){
      if(sq(r,p)>RIPPLE_REACH**2)continue;
      if(block)passage.blocks--;
      return true;
    }
  }
  return false;
}
