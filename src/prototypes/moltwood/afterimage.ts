import { families, familyRank } from './traits.ts';
import type { Build, Family } from './traits.ts';
import type { Fruit, Game } from './game.ts';
import { clamp, HEIGHT, lerp, sq, WIDTH } from './world.ts';
import type { Point } from './world.ts';

interface Footprint extends Point {
  face: number;
  pose: number;
  aim: number;
  leap: boolean;
  running: boolean;
}

interface Chase {
  from: Point;
  to: Point;
  age: number;
  warn: number;
  flight: number;
}
interface Partner extends Point {
  aim: Point;
  age: number;
  hits: Set<number>;
}

export interface Echo extends Footprint {
  parts: Build;
  family: Family;
  tape: Footprint[];
  length: number;
  index: number;
  grace: number;
  contact: number;
  stolen: Fruit[];
  bites: number;
  count: number;
  casts: number;
  whisper: number;
  rest: number;
  gap: number;
  chase: Chase | null;
  ready: boolean;
  partner: Partner | null;
}

export function dominant(parts: Build): Family {
  return families.reduce((best, family) =>
    familyRank(parts, family) > familyRank(parts, best) ? family : best);
}

export const habits: Record<Family,string> = {
  Hunter:'Its pounces end in a spore.',
  Skipper:'It follows less than two seconds behind.',
  Gatherer:'It steals meals. A counter wins them back.',
  Keeper:'It recovers twice as quickly.',
};

export function echoTrail(parts: Build): Echo {
  const family=dominant(parts);
  return {
    x:0,y:0,face:1,pose:0,aim:0,leap:false,running:false,
    parts:{...parts},family,tape:[],length:family==='Skipper'?109:151,
    index:0,grace:.8,contact:0,stolen:[],bites:0,count:0,casts:0,whisper:0,rest:0,
    gap:3.25,chase:null,ready:false,partner:null,
  };
}

export function echoVisible(e: Echo) {
  return e.tape.length===e.length && e.rest<=0 && e.x>0;
}

export function ahead(e: Echo, offset: number) {
  return e.tape[(e.index+offset)%e.length];
}

type Event = 'release' | 'windup' | 'counter' | 'touch' | 'shoot' | 'steal';

/** Break a long tail chase with a locked, visible interception. The position
 * is sampled only once, so a change of direction can always evade it. */
function pursue(g: Game, e: Echo, dt: number, event: (kind:Event)=>void) {
  const h=g.hero;
  if (!e.chase) {
    e.gap-=dt;
    if (e.gap>0 || e.leap || g.encounter.tactic || g.boss?.mode==='warn' || g.encounter.strikes.length) return;
    const d=sq(e,h);
    if (d<65**2 || d>420**2) return;
    const predict=Math.min(1.03,104/Math.max(1,Math.hypot(h.vx,h.vy)));
    const to={x:clamp(h.x+h.vx*predict,30,WIDTH-30),y:clamp(h.y+h.vy*predict,30,HEIGHT-30)};
    if (sq(to,e)<48**2) return;
    const flight=clamp(Math.sqrt(sq(e,to))/667,.26,.68);
    e.chase={from:{x:e.x,y:e.y},to,age:0,warn:.78,flight};
    e.gap=e.family==='Skipper'?3.6:5.3;
    event('windup');
  }
  const chase=e.chase;
  chase.age+=dt;
  const q=clamp((chase.age-chase.warn)/chase.flight);
  e.x=lerp(chase.from.x,chase.to.x,q);
  e.y=lerp(chase.from.y,chase.to.y,q);
  e.face=Math.sign(chase.to.x-chase.from.x)||e.face;
  e.aim=(chase.to.y-chase.from.y)/Math.max(1,Math.sqrt(sq(chase.from,chase.to)));
  e.leap=q>0;e.running=e.leap;
}

export function borrow(e: Echo, g: Game) {
  if (!e.ready) return;
  const h=g.hero;
  e.ready=false;
  e.partner={x:h.x-h.aim.x*13,y:h.y-h.aim.y*13,aim:{...h.aim},age:0,hits:new Set()};
}

/** The shade reads one position, then replaces that entry with the current step.
 * Time pauses with the game. Nothing about the trail itself goes into the journal. */
export function advanceEcho(g: Game, e: Echo, dt: number, event:(kind:Event)=>void) {
  const h=g.hero;
  const running=Math.hypot(h.vx,h.vy)>16;
  const now: Footprint = {
    x:h.x,y:h.y,face:h.face,pose:Math.floor(h.stride*1.32)%8,
    leap:h.leap>0,running,aim:running?h.aim.y:0,
  };
  if (e.tape.length<e.length) {
    e.tape.push(now);
    return;
  }
  const prior=e.tape[e.index], jumped=e.leap;
  e.tape[e.index]=now;
  e.index=(e.index+1)%e.length;
  Object.assign(e,prior);
  e.bites=Math.max(0,e.bites-dt);
  e.whisper=Math.max(0,e.whisper-dt);
  if (e.rest>0) {
    e.rest=Math.max(0,e.rest-dt);
    return;
  }
  if (e.grace>0) {
    const was=e.grace;
    e.grace=Math.max(0,e.grace-dt);
    if (was>.61 && e.grace<=.61) event('release');
    // A copied leap may begin inside the harmless fade and land one step after it.
    // Read the actual landing on the tape. Only call if it can fire beyond grace.
    if (e.family==='Hunter' && !e.whisper && e.leap && e.grace<.2) {
      for (let i=0;i<13;i++) {
        const p=ahead(e,i);
        if (p.leap) continue;
        if (e.grace<=i*dt+1e-6 && sq(p,h)<222**2) {
          e.whisper=.72;
          event('windup');
        }
        break;
      }
    }
    return;
  }
  pursue(g,e,dt,event);
  const near=sq(e,h);
  if (near<23**2 && h.leap>0) {
    e.count++;
    e.contact=0;
    e.rest=e.family==='Keeper'?2.8:5.6;
    e.grace=.75;
    e.ready=true;
    e.chase=null;
    e.gap=2.9;
    event('counter');
    return;
  }
  if (near<18**2 && (!e.chase || e.leap)) {
    e.contact+=dt;
    if ((e.leap || e.contact>.37) && h.invincible<=0) {
      e.contact=0;
      e.grace=.76;
      if (e.chase) { e.chase=null; e.rest=.4; }
      event('touch');
      return;
    }
  } else e.contact=0;
  if (e.family==='Gatherer' && !e.bites && e.stolen.length<3) {
    const i=g.fruits.findIndex(f=>f.kind!=='moon' && f.kind!=='rose' && sq(f,e)<16**2);
    if (i>=0) {
      e.stolen.push(g.fruits.splice(i,1)[0]);
      e.bites=.92; event('steal');
    }
  }
  if (e.chase) {
    if (e.chase.age>=e.chase.warn+e.chase.flight) {
      e.chase=null;
      e.rest=.4;
      e.contact=0;
      e.grace=.75;
    }
    return;
  }
  // A Hunter can close over 100 pixels between the first tell and its copied landing.
  // Give late entries their own wind-up, without playing a second one for the same jump.
  const predicted = ahead(e,23).leap && !ahead(e,22).leap && near<155**2;
  const closing = e.family==='Hunter' && (e.leap || jumped) && near<238**2;
  if ((predicted && !jumped) || (closing && !e.whisper)) {
    e.whisper=.72;
    event('windup');
  }
  if (e.family==='Hunter' && jumped && !e.leap && near>47**2 && near<181**2) {
    e.casts++; event('shoot');
  }
}
