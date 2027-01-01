import { CELL, HEIGHT, WIDTH, cell, clamp, sq } from './world.ts';
import type { Point } from './world.ts';
import type { Game } from './game.ts';

export const SAW_RADIUS=14;
export const GOLD_RADIUS=21;
export const SAW_WARNING=1.04;
export const SAW_GOLD=.34;
export const TURN_TIME=.19;
export const DIVE_TIME=.48;

export interface Sawfish extends Point {
  kind:'saw';
  from:Point;
  to:Point;
  face:number;
  timer:number;
  span:number;
  mode:'warn'|'cut'|'turn'|'return'|'dive';
  flipped:boolean;
  hits:Set<number>;
}
export const sawGold=(s:Sawfish)=>s.mode==='cut'||s.mode==='warn'&&s.timer<=SAW_GOLD;

/** A Glintsaw follows a single unbroken shelf at each change of water.
 * On the way out, admit only permanent pools. The ebb cannot leave a
 * flashing strip hanging on a dry bank before the nose reaches it. */
export function fishingLane(g:Game):Sawfish|null {
  const t=g.tide;
  if(!t?.direction||t.saw||t.visited||g.day<1||g.winter||g.boss||g.timer<4)return null;
  const h=g.hero,face=t.direction;
  const behind=face*(t.rows[h.y>>2]*CELL-h.x);
  if(behind< -153||behind>308)return null;
  const bed=face===1?g.land.terrain:t.low;
  const x=clamp(Math.round(h.x+clamp(h.vx*.46,-39,39)),44,WIDTH-44);
  const y=Math.round(h.y+clamp(h.vy*.36,-32,32));
  for(const offset of [0,8,-8,16,-16,24,-24,32,-32,47,-47]) {
    const v=y+offset;
    if(v<43||v>HEIGHT-43||Math.abs(v-h.y)>48)continue;
    const wet=(u:number)=>bed[cell(u,v)]<0&&bed[cell(u,v-6)]<0&&bed[cell(u,v+6)]<0;
    if(!wet(x))continue;
    let from=x,to=x;
    while(Math.abs(from-x)<139&&from>23&&from<WIDTH-23&&wet(from-face*4))from-=face*4;
    while(Math.abs(to-x)<88&&to>23&&to<WIDTH-23&&wet(to+face*4))to+=face*4;
    // Give the player room to see the animal as well as the forecast.
    if(Math.abs(to-from)<96||Math.abs(from-h.x)<51)continue;
    from+=face*11;
    return {kind:'saw',x:from,y:v,face,from:{x:from,y:v},to:{x:to,y:v},
      timer:SAW_WARNING,span:SAW_WARNING,mode:'warn',flipped:false,hits:new Set()};
  }
  return null;
}
function reset(s:Sawfish,mode:Sawfish['mode'],span:number) {
  s.mode=mode;
  s.span=s.timer=span;
}
export function turnSaw(g:Game,s:Sawfish) {
  if(!sawGold(s))return false;
  s.flipped=true;
  reset(s,'turn',TURN_TIME);
  let reach=236**2,goal:Point|null=null;
  for(const b of g.beasts) {
    if(b.peaceful||b.hp<=0||b.boss||(b.x-s.x)*s.face>6)continue;
    const d=sq(b,s);
    if(d<reach) {reach=d;goal=b;}
  }
  s.from={x:s.x,y:s.y};
  const aimX=goal?goal.x-s.face*18:s.x-s.face*174;
  s.to={x:clamp(aimX,19,WIDTH-19),y:goal?.y??s.y};
  return true;
}

/** x and y are always the position of the bill. Interpolate to a frozen
 * point and leave the last step available to the collision pass. */
export function swimSaw(s:Sawfish,dt:number) {
  s.timer=Math.max(0,s.timer-dt);
  if(s.timer===0&&s.mode==='warn'){
    reset(s,'cut',Math.abs(s.to.x-s.x)/246);
    return 'strike' as const;
  }
  if(s.timer===0&&s.mode==='turn') {
    s.face=-s.face;
    reset(s,'return',Math.max(.22,Math.sqrt(sq(s.to,s))/312));
    return 'flip' as const;
  }
  if(s.mode==='cut'||s.mode==='return'){
    const t=1-s.timer/s.span;
    s.x=s.from.x+t*(s.to.x-s.from.x);
    s.y=s.from.y+t*(s.to.y-s.from.y);
  }
  if(s.timer===0&&s.mode==='dive')return 'gone' as const;
}
export function diveSaw(s:Sawfish) {
  reset(s,'dive',DIVE_TIME);
}
