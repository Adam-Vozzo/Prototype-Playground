import type { Beast, Game } from './game.ts';
import { cell, HEIGHT, HOME, random, sq, wet, WIDTH } from './world.ts';
import type { Land, Point } from './world.ts';

export const BILL_REACH=84;
export const BILL_RADIUS=20;
export const THRUST=.15;
export const RECOVER=.91;
export const RETURN=.26;

/** After the first watch a pair of visitors settle on shallow shelves.
 * One fishes close to the weir. The second favours an open inland pool. */
export function fishingGrounds(land:Land) {
  const found:Point[]=[];
  const rng=random(land.seed^0xf15e);
  for(const source of [land.sites[1],HOME]){
    let best:Point|null=null,value=-Infinity;
    for(let dy=-312;dy<=312;dy+=12)for(let dx=-312;dx<=312;dx+=12){
      const x=source.x+dx,y=source.y+dy;
      if(x<85||y<82||x>WIDTH-85||y>HEIGHT-82)continue;
      const soil=land.terrain[cell(x,y)];
      if(soil>=0||soil< -11)continue;
      const p={x,y};
      if(found.some(other=>sq(other,p)<312**2)||land.sites.some(s=>sq(s,p)<105**2))continue;
      const edge=Math.abs(134-Math.hypot(dx,dy));
      const v=rng()*39-edge+soil*.62;
      if(v>value){best=p;value=v;}
    }
    if(best)found.push(best);
  }
  return found;
}

/** Ripples and splashing prey draw a strike. Quiet swimming with fins,
 * stillness and an undisturbed bank are safe. The target never follows. */
export function fish(g:Game,b:Beast):Point|null {
  const h=g.hero,range=BILL_REACH**2;
  // The shoulder is above the feet. A downward jab must spend some
  // reach getting back to the surface before it can reach across it.
  const reaches=(p:Point)=>sq(b,p)<range && (p.x-b.x)**2+(p.y-b.y+17)**2<79**2 && wet(g.land,p.x,p.y);
  const home=b.perch??b;
  if(!g.boss && !g.winter && b.wait<=0){
    if(g.decoy && reaches(g.decoy))return g.decoy;
    for(const crossing of g.crossings) {
      if(!crossing.blocks)continue;
      for(let i=crossing.line.length-1;i>=0;i--) {
        const mark=crossing.line[i];
        if(g.time-mark.born>1.24)break;
        if(reaches(mark))return mark;
      }
    }
    const splashing=h.leap>0||(!h.parts.fin && h.vx*h.vx+h.vy*h.vy>34**2);
    if(splashing && reaches(h))return h;
    for (const animal of g.beasts) {
      if(!animal.peaceful || animal.hp<=0 || !animal.swimming || animal.roll)continue;
      if(animal.vx*animal.vx+animal.vy*animal.vy>12**2 && reaches(animal))return animal;
    }
  }
  const beat=Math.floor((g.time-b.born)/3.65);
  if(b.mode!=='wander' || b.timer<=0) {
    const a=b.id*.91+beat*2.4;
    const p={x:home.x+27*Math.cos(a),y:home.y+23*Math.sin(a)};
    b.target=wet(g.land,p.x,p.y)?p:{x:home.x,y:home.y};
    b.mode='wander';
    b.timer=3.65;
  }
  return null;
}
