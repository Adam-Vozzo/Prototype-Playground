import { school } from './comet.ts';
import { families, familyRank } from './traits.ts';
import type { Family } from './traits.ts';
import type { Game, Hero } from './game.ts';
import { clamp, HEIGHT, sq, WIDTH } from './world.ts';
import type { Point, Roost } from './world.ts';

export const forms = {
  Hunter: {
    name:'Foxfire', hue:'#ff955b',
    lesson:'Pounce back over your last pawprint to ignite it.',
  },
  Skipper: {
    name:'River kite', hue:'#6eeffc',
    lesson:'Catch a feather after landing. Surf faster and turn darts with your wake.',
  },
  Keeper: {
    name:'Ironbark', hue:'#c6ef84',
    lesson:'Stop to block one hit. Travel away from the stump to regrow your guard.',
  },
  Gatherer: {
    name:'Sunseed', hue:'#ffdd68',
    lesson:'Six bites grow a flower. Pounce to fire petals or let a grazer find a heart.',
  },
} as const;
export const ROOT_TIME=.32, ROOT_TRAVEL=96, REST_TIME=1.12, REST_RING=33;
export type WildCue = 'change'|'ignite'|'surf'|'brace'|'scatter'|'root';
export type Bloom = Point & { ttl:number; sun?:boolean; born?:number };
type Trace = Point & { ttl:number };
interface Wake { feather:Trace|null; ride:number }
export interface WeirBird extends Wake {
  perch:Point;
  heading:Point;
  aim:Point|null;
  age:number;
}
export const SWOOP=.32;
export function weirBird(weir:Roost):WeirBird {
  return {perch:{x:weir.x-20,y:weir.y-62},heading:{x:1,y:0},aim:null,age:0,feather:null,ride:0};
}
export function takeFlight(k:WeirBird,h:Hero) {
  if(k.aim)return;
  k.heading={...h.aim};
  k.aim={x:clamp(h.x+h.aim.x*86,34,WIDTH-34),y:clamp(h.y+h.aim.y*86,34,HEIGHT-34)};
}
function skim(w:Wake,h:Hero,dt:number) {
  w.ride=Math.max(0,w.ride-dt);
  if(w.feather && (w.feather.ttl-=dt)<=0)w.feather=null;
  if(!w.feather || sq(w.feather,h)>=18**2)return null;
  const at=w.feather;
  w.feather=null;
  w.ride=2.65;
  return at;
}
/** The first weir visitor demonstrates the catch once, before any grove
 * can grow a permanent kite. An uncaught feather drifts away on its own. */
export function visit(k:WeirBird,h:Hero,dt:number,respond:(cue:'wing'|'surf',p:Point)=>void) {
  if(!k.aim)return false;
  const from=k.age;
  k.age+=dt;
  if(from<.24 && k.age>=.24)respond('wing',k.aim);
  if(from<SWOOP && k.age>=SWOOP)k.feather={...k.aim,ttl:3.5};
  const caught=skim(k,h,dt);
  if(caught)respond('surf',caught);
  return k.age>1.35 && !k.feather && !k.ride;
}

/** Ordinary groves after spring can choose one of the four homes. Waiting for
 * a whole breath inside an awake ring is distinct from the leap that wakes it. */
export interface Wild extends Wake {
  form:Family|null;
  near:Roost|null;
  rest:number;
  hint:number;
  formsReady:number;
  flourish:number;
  count:number;
  start:Point|null;
  print:Trace|null;
  root:number;
  stump:Point|null;
  meals:number;
}
export function newWild():Wild {
  return {form:null,near:null,rest:0,hint:0,formsReady:0,flourish:0,count:0,
    start:null,print:null,feather:null,ride:0,root:0,stump:null,meals:0};
}
export function offered(g:Game,p:Roost) {
  return !!g.wild && !g.wild.form && familyRank(g.hero.parts,school(p))>=3;
}
export function callHome(g:Game) {
  const w=g.wild;
  if(!w || w.form)return;
  const count=families.filter(f=>familyRank(g.hero.parts,f)>=3).length;
  if(count>w.formsReady)w.hint=8;
  w.formsReady=count;
}
export function restAtHome(w:Wild,g:Game,settled:boolean,dt:number) {
  if(w.form || !w.formsReady)return null;
  const p=!g.boss
    ? g.land.sites.find(s=>s.awake && offered(g,s) && sq(s,g.hero)<82**2) : null;
  if(w.near!==p)w.rest=0;
  w.near=p??null;
  if(!p || !settled || sq(g.hero,p)>REST_RING**2) {
    w.rest=0;
    return null;
  }
  w.rest+=dt;
  if(w.rest<REST_TIME)return null;
  const family=school(p);
  w.form=family;
  w.near=null;
  w.rest=w.hint=0;
  w.flourish=1.26;
  if(g.marker===p.region)g.marker=-1;
  return family;
}

export function startTrace(w:Wild,h:Hero) {
  if(w.form==='Hunter'||w.form==='Skipper')w.start={x:h.x,y:h.y};
}
export function finishTrace(w:Wild,h:Hero) {
  const from=w.start;
  w.start=null;
  if(!from || sq(from,h)<30**2)return;
  if(w.form==='Hunter')w.print={...from,ttl:3.8};
  if(w.form==='Skipper' && !w.ride) {
    const x=clamp(h.x+h.aim.x*60,34,WIDTH-34);
    const y=clamp(h.y+h.aim.y*60,34,HEIGHT-34);
    if(sq({x,y},h)>34**2)w.feather={x,y,ttl:2.25};
  }
}
export function advanceForm(w:Wild,h:Hero,still:boolean,dt:number,
  respond:(cue:WildCue,p:Point)=>void) {
  w.flourish=Math.max(0,w.flourish-dt);
  if(w.print && (w.print.ttl-=dt)<=0)w.print=null;
  if(w.form==='Hunter' && w.print && w.start && h.leap>0 &&
      sq(w.start,w.print)>30**2 && sq(w.print,h)<21**2) {
    const at=w.print;
    w.print=null;
    w.count++;
    respond('ignite',at);
  }
  if(w.form==='Skipper') {
    const at=skim(w,h,dt);
    if(at) {
      w.count++;
      respond('surf',at);
    }
  }
  if(w.form==='Keeper') {
    if(w.stump && sq(w.stump,h)>=ROOT_TRAVEL**2)w.stump=null;
    const last=w.root;
    w.root=still && !w.stump ? Math.min(ROOT_TIME,w.root+dt) : 0;
    if(last<ROOT_TIME && w.root>=ROOT_TIME)respond('root',h);
  }
}
export function blockHit(w:Wild,h:Hero) {
  if(w.form!=='Keeper' || w.root<ROOT_TIME || w.stump)return false;
  w.root=0;
  w.count++;
  w.stump={x:h.x,y:h.y};
  return true;
}
export function inWake(w:Wake,h:Hero,s:Point) {
  // The bow is exposed. A parked kite cannot reflect bolts.
  if(!w.ride || h.leap>0 || Math.hypot(h.vx,h.vy)<68)return false;
  const x=s.x-h.x+h.aim.x*25, y=s.y-h.y+h.aim.y*25;
  return x*x+y*y<=15**2;
}
export function sow(w:Wild,h:Hero):Bloom|null {
  if(w.form!=='Gatherer' || ++w.meals<6)return null;
  w.meals=0;
  return {x:clamp(h.x+h.aim.x*24,35,WIDTH-35),
    y:clamp(h.y+h.aim.y*24,35,HEIGHT-35),ttl:9,sun:true,born:h.serial};
}
