import { clamp, HEIGHT, lerp, sq, WIDTH } from './world.ts';
import type { Point } from './world.ts';
import { species } from './bestiary.ts';
import type { Species } from './bestiary.ts';
import type { Beast, Game, Shot } from './game.ts';

export type RescueCue='cry'|'rescue'|'answer';
type Call={animal:Beast,hunter:Beast,until:number,began:number};
export interface Escort {
  animal: Beast;
  stage: 'follow'|'jump'|'away';
  age:number;
  from:Point;
  to:Point;
  target:Beast|null;
  taken:number;
}
export interface Refuge {
  call:Call|null;
  escort:Escort|null;
  saved:number;
  guests:Species[];
  quietUntil:number;
  taught:number;
}
export const refuge=():Refuge=>({call:null,escort:null,saved:0,guests:[],quietUntil:0,taught:0});
export const SHELTER=17;
export const GUST=43;
export const blown=(s:Shot,a:Point,h:Point)=>!s.good&&s.life>0&&(sq(s,a)<66**2||sq(s,h)<42**2);
export const DIVE=.27;
export const RETREAT=.48;
const point=(p:Point)=>({x:p.x,y:p.y});
const bound=(p:Point)=>({x:clamp(p.x,30,WIDTH-30),y:clamp(p.y,30,HEIGHT-30)});

/** Only the animal actually singled out by a hunter cries. A nearby animal may
 * keep calling a little after the hunter switches its attention to Rye.
 * This leaves time to react to a stalk even along the approach from behind. */
export function cry(g:Game,hunter:Beast,animal:Beast) {
  const r=g.refuge;
  if(!r||r.escort||g.boss||g.winter||g.time<r.quietUntil||animal.rescued||
    animal.kind==='snail'||animal.hp<=0||sq(g.hero,animal)>139**2)return false;
  if(r.call){
    if(r.call.animal===animal){
      r.call.until=g.time+1.22;
      r.call.hunter=hunter;
    }
    return false;
  }
  r.call={animal,hunter,until:g.time+1.22,began:g.time};
  r.taught++;
  return true;
}

/** Take this particular creature out of the food chain. Its face, growth,
 * identity and any previous meals travel with it until it leaves the party. */
export function carry(g:Game,countered?:Beast){
  const r=g.refuge,call=r?.call,h=g.hero;
  if(!r||!call||!h.leap||call.animal.hp<=0||g.boss)return null;
  const a=call.animal;
  if(!(countered && countered===call.hunter && countered.quarry===a) &&
     sq(a,h)>(a.r+SHELTER)**2)return null;
  const i=g.beasts.indexOf(a);
  if(i<0)return null;
  a.rescued=true;
  a.vx=a.vy=0;
  a.swimming=false;
  a.mode='flee';
  g.beasts.splice(i,1);
  r.call=null;
  r.escort={animal:a,stage:'follow',age:0,from:point(a),to:point(h),target:null,taken:h.serial};
  r.saved++;
  if(!r.guests.includes(a.kind))r.guests.push(a.kind);
  return a;
}

export function guide(g:Game){
  const r=g.refuge,ally=r?.escort;
  if(!r||g.boss||g.winter)return '';
  if(r.call && !r.saved && r.taught<3 && g.time-r.call.began<2.4)
    return 'Pounce over the calling '+species[r.call.animal.kind].name;
  if(!ally||ally.stage!=='follow'||ally.age>3.2)return '';
  const gift=ally.animal.kind==='ray'?'a shield':ally.animal.kind==='hare'?'a feast':'a gust';
  return 'Pounce near a hunter for '+gift;
}

/** The guest responds to a new pounce near a real threat. A leap alone in a
 * clearing doesn't spend the favour. Prefer hunters in front, but a stalker
 * closing in from behind can be the only one in reach. */
export function answer(g:Game){
  const ally=g.refuge?.escort,h=g.hero;
  // An immediate molt or counter can refresh the pounce on the catch.
  // Keep the full catch gesture readable before accepting a reply.
  if(!ally||ally.stage!=='follow'||ally.age<.42||h.serial===ally.taken)return;
  let best=Infinity,who:Beast|null=null;
  for(const enemy of g.beasts){
    if(enemy.peaceful||enemy.hp<=0)continue;
    const d=sq(h,enemy);
    if(d>118**2)continue;
    const facing=h.aim.x*(enemy.x-h.x)+h.aim.y*(enemy.y-h.y);
    const cost=d+(facing<0?57**2:0);
    if(cost<best){best=cost;who=enemy;}
  }
  if(!who)return;
  ally.from=point(ally.animal);
  ally.to=point(who);
  ally.target=who;
  ally.age=0;
  ally.stage='jump';
}

function path(ally:Escort,t:number){
  const a=ally.animal;
  a.x=lerp(ally.from.x,ally.to.x,t);
  a.y=lerp(ally.from.y,ally.to.y,t);
  a.face=Math.sign(ally.to.x-ally.from.x)||a.face;
}

/** Advance in world time. Return a single impact to resolve with the
 * simulation's own shields, damage, projectiles and fruit ownership. */
export function escort(g:Game,dt:number):Beast|null{
  const r=g.refuge;
  if(!r)return null;
  const call=r.call,h=g.hero;
  if(call&&(call.until<g.time||call.animal.hp<=0||g.boss||g.winter||sq(call.animal,h)>180**2)){
    r.call=null;
    r.quietUntil=g.time+1.8;
  }
  const ally=r.escort;
  if(!ally)return null;
  const a=ally.animal;
  ally.age+=dt;
  a.stride+=dt*(a.kind==='hare'?17:10);
  if(ally.stage==='follow'){
    const side=h.face*-24;
    const to=bound({x:h.x+side,y:h.y+6+Math.sin(ally.age*3)*2});
    const approach=1-Math.exp(-dt*13);
    a.x=lerp(a.x,to.x,approach);
    a.y=lerp(a.y,to.y,approach);
    a.face=Math.sign(h.x-a.x)||h.face;
    return null;
  }
  if(ally.stage==='jump'){
    if(ally.target && ally.target.hp>0 && sq(ally.target,h)<143**2)ally.to=point(ally.target);
    const t=clamp(ally.age/DIVE);
    path(ally,t);
    if(t<1)return null;
    // A horned pounce can finish the fox before the gust arrives. The
    // Skypip banks back to Rye when neither a hunter nor a dart is left.
    if(a.kind==='peep' &&
      !g.beasts.some(b=>b.hp>0&&!b.peaceful&&sq(a,b)<=(b.r+GUST)**2) &&
      !g.shots.some(s=>blown(s,a,h))) {
      ally.stage='follow';
      ally.target=null;
      ally.age=.7;
      ally.taken=h.serial;
      return null;
    }
    ally.age=0;
    ally.stage='away';
    ally.from=point(a);
    const s=h.x<WIDTH/2?1:-1;
    ally.to=bound({x:h.x+s*46,y:h.y+(h.y<HEIGHT/2?55:-55)});
    return a;
  }
  const t=clamp(ally.age/RETREAT);
  path(ally,1-(1-t)**2);
  if(t===1){
    // The helper returns alive to graze. A final hop carries it away from
    // Rye and it cannot be rescued again in this run.
    a.lastLeap=h.serial;
    a.mode='flee';
    a.target=bound({x:a.x+a.face*54,y:a.y+28});
    a.wait=1.3;
    a.leavingUntil=g.time+1.6;
    a.forageAfter=g.time+.5;
    g.beasts.push(a);
    r.escort=null;
    r.quietUntil=g.time+2.4;
  }
  return null;
}
