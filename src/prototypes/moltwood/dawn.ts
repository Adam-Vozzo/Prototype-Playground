import type { Beast, Hero } from './game.ts';
import type { Land, Point } from './world.ts';
import { clamp, HEIGHT, random, sq, TAU, wet, WIDTH } from './world.ts';

export const THREAD_REACH=58;
export const SNAP_AT=92;
export const DIG_REACH=23;
export const CATCH_REACH=17;
export type DawnCue = 'hook'|'tear'|'catch'|'sniff'|'dig'|'primed'|'spring';

export interface Dawn {
  thread: Beast|null;
  knot: Point|null;
  slack: number;
  darts: number;
  coil: number;
  pantries: Point[];
  scent: Point|null;
  nextSniff: number;
}
export function dawnParts():Dawn {
  return {thread:null,knot:null,slack:0,darts:0,coil:0,pantries:[],scent:null,nextSniff:0};
}

/** Distance, not elapsed time, charges the hind feet. Airborne movement and
 * attempts to run straight into the trunks around the world never count. */
export function windSpring(d:Dawn,rank:number,travel:number) {
  if(!rank || d.coil===1 || travel<=0)return false;
  d.coil=clamp(d.coil+travel/(rank===2?106:172));
  return d.coil===1;
}
export function rebound(d:Dawn,h:Hero) {
  if(!h.parts.heel || d.coil<1 || h.recharge<=.03)return false;
  d.coil=0;
  h.recharge=0;
  return true;
}
export function catchDart(d:Dawn,h:Hero) {
  if(!h.parts.scale || d.darts>=h.parts.scale)return false;
  d.darts++;
  return true;
}
export function hook(d:Dawn,target:Beast) {
  if(d.knot || (d.thread && d.thread.hp>0) || target.peaceful || target.hp<=0)return false;
  d.thread=target;
  d.slack=3.6;
  return true;
}
/** A companion or a kiln ember can finish the hooked animal before Rye
 * can stretch the thread. Leave its knot planted for one last pull. */
export function leaveKnot(d:Dawn,b:Beast,credited:boolean) {
  if(d.thread!==b)return;
  d.thread=null;
  if(!credited)return;
  d.knot={x:b.x,y:b.y};
  d.slack=Math.min(d.slack,2.25);
}
export function stretch(d:Dawn,h:Hero,dt:number) {
  const p=d.thread??d.knot;
  if(!p)return null;
  d.slack-=dt;
  if((d.thread && d.thread.hp<=0) || d.slack<=0) {
    d.thread=null;
    d.knot=null;
    return null;
  }
  if(sq(p,h)<SNAP_AT*SNAP_AT)return null;
  d.thread=null;
  d.knot=null;
  d.slack=0;
  return p;
}
export function onThread(a:Point,b:Point,target:Beast) {
  const x=b.x-a.x,y=b.y-a.y;
  const t=clamp(((target.x-a.x)*x+(target.y-a.y)*y)/(x*x+y*y||1));
  return (a.x+t*x-target.x)**2+(a.y+t*y-target.y)**2 <= (target.r+3)**2;
}

/** Buried stores use a separate seed stream. The first few attempts are near
 * the moment of discovery, followed by well-spaced sites across dry terrain. */
export function bury(land:Land,h:Point) {
  const rng=random(land.seed ^ 0x33a1e);
  const stores:Point[]=[];
  for(let i=0;i<210 && stores.length<23;i++) {
    const near=!stores.length && i<30;
    const a=TAU*rng(),r=72+38*rng();
    const x=Math.round(near?h.x+r*Math.cos(a):50+(WIDTH-100)*rng());
    const y=Math.round(near?h.y+r*Math.sin(a):50+(HEIGHT-100)*rng());
    const p={x,y};
    if(x<43 || y<43 || x>WIDTH-43 || y>HEIGHT-43 || wet(land,x,y))continue;
    if(stores.some(s=>sq(p,s)<136**2)||land.sites.some(s=>sq(p,s)<85**2))continue;
    if(land.props.some(s=>s.type==='tree' && sq(p,s)<34**2))continue;
    stores.push(p);
  }
  return stores;
}
export function sniff(d:Dawn,h:Hero) {
  const range=h.parts.snout===2?221:154;
  if(d.scent && sq(d.scent,h)<(range+12)**2)return false;
  let nearest:Point|null=null, best=range*range;
  for(const p of d.pantries) {
    const distance=sq(p,h);
    if(distance<best){best=distance;nearest=p;}
  }
  d.scent=nearest;
  return !!nearest;
}
export function dig(d:Dawn,h:Hero) {
  if(h.leap<=0 || !d.scent || sq(d.scent,h)>DIG_REACH**2)return null;
  const pantry=d.scent;
  d.scent=null;
  const i=d.pantries.indexOf(pantry);
  if(i<0)return null;
  d.pantries.splice(i,1);
  if(h.parts.heel)d.coil=1;
  return pantry;
}
