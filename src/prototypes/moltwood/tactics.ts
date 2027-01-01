import { clamp, HEIGHT, sq, TAU, WIDTH } from './world.ts';
import type { Point } from './world.ts';
import type { Beast, Game } from './game.ts';

type Kind = 'roots' | 'gust' | 'gulp' | 'ice';
export interface Ward extends Point {
  angle: number;
  broken: boolean;
}
export interface Tactic {
  kind: Kind;
  age: number;
  span: number;
  angle: number;
  start: Point;
  wards: Ward[];
  need: number;
  swallowed: number;
  assisted?: boolean;
  lift: number;
}
export type TacticEvent =
  | { name:'begin' | 'eat' | 'finish'; point:Point; credited?:never }
  | { name:'broken' | 'ward'; point:Point; credited:boolean };

function start(g: Game, b: Beast): Tactic {
  const kind = b.kind === 'boar' ? 'roots' : b.kind === 'owl' ? 'gust' : b.kind === 'stag' ? 'ice' : 'gulp';
  const count = kind === 'ice' ? 3 : kind === 'gulp' ? 0 : 2;
  const angle = Math.atan2(g.hero.y - b.y,g.hero.x - b.x);
  const radius = kind === 'ice' ? 66 : 51;
  const wards: Ward[] = [];
  for (let i = 0; i < count; i++) {
    const a = angle + (kind === 'ice' ? .27 : Math.PI / 2) + TAU * i / count;
    wards.push({ x:clamp(b.x + Math.cos(a) * radius, 30, WIDTH - 30),
      y:clamp(b.y + Math.sin(a) * radius, 30, HEIGHT - 30), angle:a, broken:false });
  }
  b.vx = b.vy = 0;
  b.mode = 'guard';
  b.face = Math.sign(g.hero.x - b.x) || b.face;
  const need = kind === 'ice' ? (g.echo ? 3 : 2) : g.echo && kind !== 'gulp' ? 2 : 1;
  const span = (kind === 'ice' ? 5.6 : kind === 'roots' ? 3.4 : 4.1) + (g.echo && need > 1 ? 1 : 0);
  return { kind, age:0, span, angle, start:{x:b.x,y:b.y}, wards, need, swallowed:0, lift:0 };
}

export function tacticHint(a: Tactic) {
  switch (a.kind) {
    case 'roots': return a.need === 2 ? 'Pounce on both gold roots' : 'Pounce on a gold root';
    case 'gust': return a.need === 2 ? 'Catch both feathers' : 'Catch a feather';
    case 'gulp': return a.age < a.span * .5 ? 'Pull away from the mouth' : 'Pounce into the gold ring';
    case 'ice': return a.need === 1 ? 'One spire left' : a.need === 3 ? 'Break all three spires' : 'Break two ice spires';
  }
}

export function protection(a: Tactic, damage: number) {
  const guard = a.kind === 'gulp' ? .35 : a.kind === 'ice' ? (a.need === 1 ? .28 : .12) : .21;
  return Math.max(1, Math.round(damage * guard));
}

function reel(p: Point, center: Point, speed: number, reach: number, dt: number) {
  const d = Math.sqrt(sq(p,center));
  if (d < 1 || d > reach) return;
  const step = Math.min(1, dt * speed * (.65 + .35 * (1 - d / reach)) / d);
  p.x += (center.x - p.x) * step; p.y += (center.y - p.y) * step;
}

export function mouth(b: Beast) { return { x:b.x + b.face * 17, y:b.y - 3 }; }

// The shell's trajectory determines the collision. Its launcher determines the reward.
function shellAt(g: Game, p: Point, radius: number) {
  if (g.echo?.partner && sq(g.echo.partner,p)<radius**2) return 'player' as const;
  let contact: 'wild' | null = null;
  for (const b of g.beasts) {
    if (!b.roll || sq(b,p) >= radius ** 2) continue;
    if (b.roll.player) return 'player' as const;
    contact = 'wild';
  }
  return contact;
}

/** Fruit pulled toward the Gullet travels through normal play space. A decoy or hard shell
 * in its mouth stops the inhale. An unarmoured hero waits for the gold second half. */
function gulp(g: Game, b: Beast, a: Tactic, dt: number, emit: (e:TacticEvent)=>void) {
  const h = g.hero, p = mouth(b);
  if (g.decoy) {
    reel(g.decoy,p,156,163,dt);
    if (sq(g.decoy,p)<22**2) { g.decoy=null; a.assisted=true; a.need=0; return; }
  }
  if (h.leap > 0 && sq(h,p)<28**2 && (h.parts.thorn || h.shield || a.age >= a.span * .5)) {
    a.assisted=true; a.need=0; return;
  }
  const shell = shellAt(g, p, 32);
  if (shell) { a.assisted = shell === 'player'; a.need=0; return; }
  if (h.leap<=0) {
    reel(h,p, h.parts.fin && h.swimming ? 19 : 55, 152,dt);
    h.x=clamp(h.x,30,WIDTH-30); h.y=clamp(h.y,30,HEIGHT-30);
  }
  if (a.swallowed >= 4) return;
  for (let i=g.fruits.length-1; i>=0; i--) {
    const f=g.fruits[i];
    if (f.kind==='rose' || f.kind==='moon') continue;
    reel(f,p,102,163,dt);
    if (sq(f,p)>13**2) continue;
    g.fruits.splice(i,1);
    b.hp=Math.min(b.max,b.hp+4);
    a.swallowed++;
    emit({name:'eat',point:p});
    break;
  }
}

function reach(g: Game, p: Point, a: Tactic) {
  const h=g.hero;
  const radius = a.kind==='roots' && h.parts.tail ? 41 : a.kind==='ice' && h.parts.fin ? 34 : 22;
  if (h.leap > 0 && sq(h,p)<radius**2) return 'player';
  return shellAt(g, p, 20);
}

/** One encounter-specific defence, with a time limit and an active way to end it early.
 * Never erase a previously announced charge, even if the health threshold was crossed. */
export function advanceTactic(g: Game, b: Beast, dt: number, emit: (e:TacticEvent)=>void) {
  const e = g.encounter;
  e.age+=dt;
  if (!e.tactic) {
    const first = !e.actions;
    const early = first && (b.hp < b.max * .84 || !!g.echo && sq(b,g.hero) < 215 ** 2);
    const second = !!g.echo && e.actions === 1 && b.hp < b.max * .46 && e.age > 4;
    if (!early && !second && e.age < e.next) return;
    if (e.age < .58 || e.strikes.some(p=>p.timer > .47)) return;
    if (b.mode === 'warn' || b.mode === 'rush' || (b.mode === 'dazed' && b.timer > .14)) return;
    e.tactic = start(g,b);
    e.actions++;
    e.pulse=Math.max(e.pulse,1.8);
    emit({name:'begin',point:b});
  }
  const a=e.tactic;
  a.age+=dt;
  if (a.kind==='gulp') gulp(g,b,a,dt,emit);
  if (a.kind==='gust') {
    const s=Math.sin(Math.PI * Math.min(1,a.age/a.span));
    a.lift=31*s;
    b.x=clamp(a.start.x + Math.sin(a.age*1.57)*s*74,26,WIDTH-26);
    b.y=clamp(a.start.y + Math.cos(a.age*1.57)*s*43,26,HEIGHT-26);
    b.face = Math.sign(g.hero.x-b.x) || b.face;
    if (g.hero.leap>0 && (g.hero.parts.moth || g.hero.parts.sail) && sq(g.hero,b)<35**2) {
      a.need=0; a.assisted=true;
    }
  }
  for (const p of a.wards) {
    if (p.broken) continue;
    if (a.kind==='gust') {
      const bearing=p.angle+a.age*.71;
      p.x=clamp(a.start.x+Math.cos(bearing)*61,30,WIDTH-30);
      p.y=clamp(a.start.y+Math.sin(bearing)*49,30,HEIGHT-30);
    }
    const contact = a.age > .16 && reach(g,p,a);
    if (contact) {
      a.need--;
      p.broken=true;
      a.assisted ||= contact === 'player';
      emit({name:'ward',point:p,credited:contact === 'player'});
      if (a.need<=0) break;
    }
  }
  if (a.need<=0 || a.age >= a.span) {
    e.tactic=null; e.next=e.age+(g.echo ? 6.4 : 8.5);
    if (a.need<=0) emit({name:'broken', point:b, credited:!!a.assisted});
    else emit({name:'finish', point:b});
  }
}
