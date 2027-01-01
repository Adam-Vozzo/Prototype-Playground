import type { Family } from './traits.ts';
import { clamp, HEIGHT, lerp, random, sq, WIDTH } from './world.ts';
import type { Point, Roost } from './world.ts';
import type { Game } from './game.ts';

const schools: Family[] = ['Gatherer','Skipper','Hunter','Keeper'];
export const school = (p: Roost) => schools[p.region];
interface Ring extends Point {
  caught: boolean;
  pulse: number;
}
export interface Comet {
  stage: 'perched' | 'flying' | 'home' | 'gone';
  from: Roost;
  to: Roost;
  gates: Ring[];
  courier: Point;
  bend: number;
  progress: number;
  span: number;
  remaining: number;
  wind: number;
  count: number;
  reward: 'none' | 'pending' | 'offered' | 'spent';
}

export function routePoint(path: Comet, q: number): Point {
  const a = path.from, b = path.to;
  const bearing = Math.atan2(b.y-a.y, b.x-a.x);
  const bow = Math.sin(Math.PI*q) * path.bend;
  return {
    x:clamp(lerp(a.x,b.x,q)-Math.sin(bearing)*bow,46,WIDTH-46),
    y:clamp(lerp(a.y,b.y,q)+Math.cos(bearing)*bow,46,HEIGHT-46),
  };
}

/** Either endpoint can open the crossing. The destination determines the family.
 * The route uses its own random stream so it cannot disturb wildlife or card draws. */
export function newComet(seed: number, sites: Roost[]): Comet {
  const rand = random(seed ^ 0x3fe7a5c1);
  const i = Math.floor(rand()*4), j = (i + 1 + Math.floor(rand()*3)) % 4;
  const from = sites[i], to = sites[j];
  const d = Math.sqrt(sq(from,to));
  const path: Comet = {
    stage:'perched',from,to, gates:[], courier:{x:from.x,y:from.y},
    bend: Math.min(105, d*.18) * (rand() < .5 ? -1 : 1), progress:0,
    span:Math.max(3.25,d/145), remaining:Math.ceil(d/82)+6, wind:0, count:0, reward:'none',
  };
  for(let k=1;k<=5;k++) path.gates.push({...routePoint(path,k/6),caught:false,pulse:0});
  return path;
}

export function launchComet(path: Comet, source: Roost) {
  if (path.stage !== 'perched' || (source !== path.from && source !== path.to)) return false;
  if (source === path.to) {
    [path.from,path.to] = [path.to,path.from];
    path.bend *= -1;
    path.gates.reverse();
  }
  path.stage = 'flying';
  path.courier = {x:source.x,y:source.y};
  path.wind = .95;
  return true;
}

export function nextRing(g: Game) {
  const path=g.comet;
  if (path.stage !== 'flying') return null;
  if (path.count >= 3) return path.to;
  let best: Ring | null = null;
  for (const p of path.gates) {
    if (!p.caught && (!best || sq(p,g.hero)<sq(best,g.hero))) best=p;
  }
  return best;
}

/** Collected rings grant short gusts. A missed flight leaves the ordinary roost intact. */
export function followComet(g: Game, dt: number, ring: (p: Point) => void) {
  const path = g.comet;
  path.wind = Math.max(0, path.wind - dt);
  if (path.stage === 'gone' || path.stage === 'home') return;
  if (g.day > 0 || g.boss || g.winter) {
    path.stage = 'gone';
    path.wind = 0;
    return;
  }
  if (path.stage !== 'flying') return;
  path.remaining -= dt;
  path.progress = Math.min(1,path.progress+dt/path.span);
  path.courier = routePoint(path, path.progress);
  for (const gate of path.gates) {
    if (gate.caught) {
      gate.pulse = Math.max(0,gate.pulse-dt);
    } else if (sq(gate,g.hero) < 25**2) {
      gate.caught = true; gate.pulse=.46;
      path.count++;
      path.wind=1.38;
      ring(gate);
    }
  }
  if (path.to.awake && sq(g.hero,path.to)<40**2 && path.count>=3) {
    path.stage='home';
    path.reward='pending';
    return 'home';
  }
  if (path.remaining<=0) {
    path.stage='gone';
    return 'missed';
  }
}
