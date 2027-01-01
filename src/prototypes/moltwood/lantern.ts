import { cell, clamp, HEIGHT, HOME, random, sq, TAU, WIDTH } from './world.ts';
import type { Land, Point } from './world.ts';

export const SPARKS=3, CROSSING=485, TEND_TIME=.52, KIT_RING=42;
export interface Kit extends Point {
  number:number;
  coat:number;
  lit:boolean;
  gold:boolean;
  joy:number;
  chirp:number;
  visitor:boolean;
  heart:number;
}
export interface Lantern {
  kits:Kit[];
  lit:number;
  gold:number;
  sparks:number;
  origin:Point|null;
  reach:number;
  goal:Kit|null;
  near:Kit|null;
  tending:number;
  call:number;
}
export type LightEvent='spark'|'charge'|'gild'|'kit'|'tend'|'share';

/** A quiet clearing and a long crossing on the first watch. Subsequent pairs
 * join at dawn. Keep this stream separate from wildlife and growth choices. */
export function addKits(path:Lantern,land:Land) {
  if (path.kits.length>=6) return;
  const rand=random(land.seed ^ (0x4d8ac+129*path.kits.length));
  for (const close of [true,false]) {
    const first=!path.kits.length;
    const aim=first ? 235 : close ? 413 : 654;
    let score=-Infinity;
    const kit:Kit={x:0,y:0,number:path.kits.length+1,coat:Math.floor(rand()*3),lit:false,gold:false,joy:0,chirp:0,visitor:false,heart:0};
    for(let i=0;i<128;i++) {
      const angle=rand()*TAU;
      const r=aim+(rand()-.5)*(first?134:425);
      const x=Math.round(clamp(HOME.x+Math.cos(angle)*r,92,WIDTH-92));
      const y=Math.round(clamp(HOME.y+Math.sin(angle)*r,98,HEIGHT-83));
      const p={x,y}, bed=land.terrain[cell(x,y)];
      let cost=bed>8?0:bed<0?2000:33;
      for(const site of land.sites)cost+=Math.max(0,136-Math.sqrt(sq(p,site)))*9;
      for(const other of path.kits)cost+=Math.max(0,325-Math.sqrt(sq(p,other)))*4;
      if(cost>180)continue;
      for(const prop of land.props){
        if((prop.type==='tree'||prop.type==='fungus')&&sq(prop,p)<44**2)cost+=38;
      }
      const value=36*rand()-cost-Math.abs(Math.hypot(x-HOME.x,y-HOME.y)-aim)*.13;
      if(value>score){score=value;kit.x=x;kit.y=y;}
    }
    // A narrow dry tongue can have very little room left by the final pair.
    if(!Number.isFinite(score)){
      for(let y=100;y<=HEIGHT-100;y+=40)for(let x=100;x<=WIDTH-100;x+=40){
        if(land.terrain[cell(x,y)]<8)continue;
        const p={x,y};
        const value=Math.min(...path.kits.map(q=>sq(p,q)),...land.sites.map(q=>sq(p,q)),sq(p,HOME));
        if(value>score){score=value;kit.x=x;kit.y=y;}
      }
    }
    path.kits.push(kit);
  }
  path.call=2.8;
}

export function lanternTrail(land:Land) {
  const path:Lantern={kits:[],sparks:0,origin:null,reach:0,lit:0,gold:0,goal:null,
    tending:0,near:null,call:2.8};
  addKits(path,land);
  return path;
}

export function nextKit(path:Lantern,p:Point,far=false) {
  let target:Kit|null=null;
  let best=far ? -Infinity : Infinity;
  for (const k of path.kits) {
    if (k.lit)continue;
    const d=sq(k,p);
    if(far ? d>best : d<best){best=d;target=k;}
  }
  return target;
}

export function spark(path:Lantern,p:Point) {
  if(path.sparks>=SPARKS || path.lit===6)return;
  path.sparks++;
  if(path.sparks===SPARKS) {
    path.origin={x:p.x,y:p.y};
    path.call=Math.min(path.call,.46);
    return 'charge';
  }
  return 'spark';
}

export function shelter(path:Lantern,p:Point) {
  return path.kits.find(k=>k.lit && sq(k,p)<(k.gold?116:82)**2);
}

/** The charge tracks distance from the pickup, so pushing into a wall cannot
 * make a golden flame. A completed journey stays golden on the return leg. */
export function tend(path:Lantern,p:Point,settled:boolean,dt:number,
  sound:(kind:LightEvent,point:Point)=>void) {
  path.call-=dt;
  for(const k of path.kits){
    k.joy=Math.max(0,k.joy-dt);
    k.chirp=Math.max(0,k.chirp-dt);
    k.heart=Math.max(0,k.heart-dt);
  }
  if(path.goal?.lit)path.goal=null;
  const closest=nextKit(path,p);
  const near=closest&&sq(closest,p)<KIT_RING**2?closest:null;
  if(path.near!==near)path.tending=0;
  path.near=near;
  if(!closest){path.tending=0;return;}
  if(path.origin && path.reach<CROSSING){
    path.reach=Math.min(CROSSING,Math.max(path.reach,Math.sqrt(sq(path.origin,p))));
    if(path.reach>=CROSSING)sound('gild',p);
  }
  if(path.call<=0) {
    const caller=near||path.goal||closest;
    path.call=path.origin?5.6:8.8;
    caller.chirp=.7;
    sound('kit',caller);
  }
  if(!near || !path.origin || !settled) {
    path.tending=0;
    return;
  }
  if((path.tending+=dt)<TEND_TIME)return;
  near.lit=true;
  near.gold=path.reach>=CROSSING;
  near.joy=1.45;
  near.chirp=0;
  path.lit++;
  if(near.gold)path.gold++;
  path.tending=path.sparks=path.reach=0;
  path.origin=path.near=null;
  if(path.goal===near)path.goal=null;
  path.call=3.5;
  sound('tend',near);
  return near;
}

/** The staff sprouts as its resident wakes, raising the light above the ears. */
export function lampRise(k:Kit) {
  if(!k.lit)return 0;
  const f=clamp((1.45-k.joy)/.48);
  return 2*Math.round((k.gold?12:7)*f*f*(3-2*f));
}


export function wickPoint(path:Lantern,h:Point,t:number,side:number) {
  const u=path.tending/TEND_TIME;
  const x=h.x+side*27,y=h.y-10+Math.sin(t*6)*2;
  const lamp=path.near;
  if(!lamp||u<=0)return {x,y};
  return {
    x:x+(lamp.x+(lamp.number%2?21:-21)-x)*u,
    y:y+(lamp.y-31-y)*u-16*Math.sin(Math.PI*u),
  };
}

