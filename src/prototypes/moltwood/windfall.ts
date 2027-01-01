import { clamp, HEIGHT, random, sq, WIDTH } from './world.ts';
import type { Land, Point, Prop } from './world.ts';
import type { Weather } from './migration.ts';

export interface Branch {
  tree: Prop;
  side: number;
  kind: 'pear'|'plum';
  landing: Point;
  elapsed: number;
}
export type Orchard = Map<Prop, Branch>;
export const FALL_TIME = .51;
export function fruitTree(zone:number,variant:number) {
  return variant===2 || (zone===2 && variant!==1 && variant!==4);
}

const fork = {
  round: {left:-19, right:21, west:-31, east:-29, leader:3, top:-43, width:12},
  tall:  {left:-15, right:14, west:-34, east:-36, leader:-3, top:-57, width:11},
  old:   {left:-24, right:14, west:-28, east:-33, leader:-12, top:-41, width:12},
};
export function fruitFork(variant:number) {
  return variant===2?fork.tall:variant===3?fork.old:fork.round;
}
export function stem(b:Branch) {
  const f=fruitFork(b.tree.variant);
  return b.side>0 ? {x:b.tree.x+f.right+2,y:b.tree.y+f.east+17} :
    {x:b.tree.x+f.left-2,y:b.tree.y+f.west+17};
}

/** One fruit ripens in each stand on the first dawn. Keep a little space
 * between the bright fruit silhouettes, even in the densest orchard. */
export function ripen(land:Land):Orchard {
  const branches:Orchard=new Map();
  const order=random(land.seed ^ 0x470ab);
  const trees=land.props.filter(p=>p.type==='tree' && fruitTree(p.biome,p.variant))
    .map(tree=>({tree,priority:order()})).sort((a,b)=>a.priority-b.priority);
  for(const {tree} of trees) {
    let crowded=false;
    for(const other of branches.keys())if(sq(tree,other)<89**2){crowded=true;break;}
    if(crowded)continue;
    const side=tree.x<63?1:tree.x>WIDTH-63?-1:order()>.5?1:-1;
    const kind=tree.biome===2 || tree.biome===3 ? 'plum' : 'pear';
    const landing={x:clamp(tree.x+side*32,24,WIDTH-24),y:clamp(tree.y+16,24,HEIGHT-24)};
    branches.set(tree,{tree,side,kind,landing,elapsed:-1});
  }
  return branches;
}

export function shake(grove:Orchard,source:Point,radius:number,onBreak:(b:Branch)=>void) {
  let broken=0;
  for(const b of grove.values()) {
    if(b.elapsed>=0 || sq(source,b.tree)>radius*radius)continue;
    b.elapsed=0;
    onBreak(b);
    broken++;
  }
  return broken;
}

export function fall(grove:Orchard,dt:number,onLand:(b:Branch)=>void) {
  for(const b of grove.values()) {
    if(b.elapsed<0)continue;
    b.elapsed+=dt;
    if(b.elapsed<FALL_TIME)continue;
    grove.delete(b.tree);
    onLand(b);
  }
}

/** The fair-weather breeze moves west to east. Storms lean the trees in the
 * direction of the visible rain. Five discrete poses keep the pixel art sharp. */
export function crownLean(p:Prop,sky:Weather,clock:number,b?:Branch) {
  const wind=sky==='wind', rain=sky==='rain', snow=sky==='snow';
  const direction=rain || snow ? -1 : 1;
  const phase=(clock-(p.x*direction+.44*p.y)/(wind?158:104))*(wind?2.1:1.39)+p.variant*.16;
  const wave=.75*Math.sin(phase)+.24*Math.sin(phase*2.32+p.y*.012);
  const pitch=wind?1.04+wave*1.4:rain?.89+wave*1.14:snow?.4+wave*.6:wave*.85;
  const rattle=b && b.elapsed>=0 ? b.side*Math.sin(43*b.elapsed)*3.4*Math.exp(-b.elapsed*5.4) : 0;
  return Math.round(clamp(pitch*direction+rattle,-2,2));
}

/** The stem falls first, then a single small bounce. The ground shadow stays
 * at y, while the food sprite sits height pixels above it. */
export function fruitPose(b:Branch,lean:number) {
  const t=clamp(b.elapsed/FALL_TIME);
  const origin=stem(b);
  const start=origin.x+(b.elapsed<0?lean:0);
  const h=b.tree.y-origin.y-2;
  const x=start+(b.landing.x-start)*t;
  const y=b.tree.y+(b.landing.y-b.tree.y)*t;
  if(t<.70) {
    const f=t/.70;
    return {x,y,height:h*(1-f*f)+17*f*(1-f)+2};
  }
  const hop=clamp((t-.7)/.3);
  return {x,y,height:3.8*4*hop*(1-hop)+2};
}
