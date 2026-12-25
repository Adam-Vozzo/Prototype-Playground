/**
 * Fleece: a hill of wool that people take for a snowdrift until it walks. A slow herd grazes, keeps its calves in the middle
 * and goes everywhere together. When the Beat comes the grown ones make a ring, faces in, and whatever is small enough stands
 * inside it. The body is solid and soft: stand on it, hide behind it, put a pin in it.
 */
import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import { Mover, type Zone } from '../game/solids';
import { prop } from '../sim/props';
import { pickup } from '../sim/goods/pickup';
import { rest } from '../sim/rest';
import { opine, opinion } from './relations';
import { dread, foremost, panic, sleep, type Behaviour, type Known } from './brain';
import type { Creature, Nature } from './creature';
import { clamp, flat, turnTo, yawTo } from './society';

const TELL = 0.8; // seconds it rears before it shoves
const PLENTY = 12; // more tufts lying about than this and it sheds no more
/** The hill in metres from its middle: height in front and behind, half width, reach in front and behind. */
const HILL = [
  [1.44, 1.42, 0.6, 0.86, -0.42],
  [1.1, 0.9, 1.12, 1.44, -1.1],
  [0.5, 0.05, 1.6, 1.94, -2.05],
  [-0.1, -0.7, 1.7, 1.78, -2.45],
  [-1.3, -1.6, 1.62, 1.6, -2.65],
];
const MIDDLE = 1.9;

/** What a herd knows together. */
interface Flock {
  id: number;
  ring: { centre: V3; slots: Map<Creature, V3> } | null;
  /** What it is running from, and until when. */
  scare: { from: V3; until: number; way: V3 } | null;
}
const flocks = new WeakMap<Creature, Flock>();
let made = 0;
const young = (c: Creature) => c.height < 2.2;
const fwd = (c: Creature, far: number, out = new T.Vector3()) => out.set(c.pos.x + Math.sin(c.yaw) * far, c.pos.y, c.pos.z + Math.cos(c.yaw) * far);

function hull(k: number) {
  const n = 12,
    pos: number[] = [0, 1.5 * k, 0.2 * k],
    index: number[] = [];
  HILL.forEach(([yf, yb, w, zf, zb], r) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        c = Math.cos(a),
        f = 0.5 + 0.5 * c;
      pos.push(w * Math.sin(a) * k, (yb + (yf - yb) * f) * k, ((zf + zb) / 2 + ((zf - zb) / 2) * c) * k);
      const j = (i + 1) % n,
        at = 1 + r * n;
      if (!r) index.push(0, 1 + i, 1 + j);
      else index.push(at - n + i, at + i, at + j, at - n + i, at + j, at - n + j);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

/** Who is with it, looked up now and then. */
class Company {
  grown: Creature[] = [];
  calves: Creature[] = [];
  lead: Creature;
  private c: Creature;
  private stamp = -9;
  constructor(c: Creature) {
    this.c = this.lead = c;
    flocks.set(c, { id: ++made, ring: null, scare: null });
  }
  get flock() {
    return flocks.get(this.c)!;
  }
  look() {
    const { c } = this,
      { time } = c.game;
    if (time >= this.stamp && time < this.stamp + 0.6) return this;
    this.stamp = time;
    this.grown = [];
    this.calves = [];
    for (const o of c.society.creatures) {
      if (o.species !== c.species || o.dead || o.pos.distanceToSquared(c.pos) > 45 * 45) continue;
      (young(o) ? this.calves : this.grown).push(o);
      const theirs = flocks.get(o);
      if (theirs && theirs.id < this.flock.id) flocks.set(c, theirs);
    }
    // The oldest leads, unless one of them has somebody to walk with.
    this.lead = this.grown.find((o) => o.current?.name === 'walking with a friend') ?? this.grown[0] ?? c;
    return this;
  }
  nearest(list: Creature[], not?: Creature) {
    let best: Creature | null = null;
    for (const o of list) if (o !== this.c && o !== not && (!best || flat(o.pos, this.c.pos) < flat(best.pos, this.c.pos))) best = o;
    return best;
  }
}

/** The Beat: a ring, faces in. Room in the middle for whoever is small. */
function ring(c: Creature, them: Company, down: { k: number }): Behaviour {
  const calf = young(c);
  const plan = () => {
    const { flock } = them,
      grown = them.look().grown,
      nav = c.nav;
    if (flock.ring || !nav || !grown.length) return;
    const n = grown.length,
      r = Math.max(3.7, (n * 2.9) / (Math.PI * 2)),
      mid = grown.reduce((v, o) => v.add(o.pos), new T.Vector3()).divideScalar(n);
    const firm = (p: V3) => {
      const id = nav.nearest(p, c.body);
      if (id < 0) return false;
      const q = nav.point(id);
      return flat(q, p) < 0.9 && Math.abs(q.y - p.y) < 1.1;
    };
    let best: V3 | null = null,
      bestScore = -1;
    for (let k = 0; k < 14 && bestScore < n + 1; k++) {
      const id = nav.nearest(mid, c.body),
        at = k ? nav.stroll(mid, 3 + k, c.body, c.rand, c.home) : id < 0 ? null : nav.point(id);
      if (!at) continue;
      let score = 1 - flat(at, mid) * 0.02;
      for (let i = 0; i < n; i++) if (firm(new T.Vector3(at.x + Math.sin((i / n) * 6.283) * r, at.y, at.z + Math.cos((i / n) * 6.283) * r))) score++;
      if (score > bestScore) {
        bestScore = score;
        best = at.clone();
      }
    }
    if (!best) return;
    const centre = best,
      round = (o: Creature) => Math.atan2(o.pos.x - centre.x, o.pos.z - centre.z),
      order = [...grown].sort((a, b) => round(a) - round(b)),
      base = round(order[0]),
      slots = new Map<Creature, V3>();
    // In the order they already stand, so nobody has to walk through anybody.
    order.forEach((o, i) => slots.set(o, new T.Vector3(centre.x + Math.sin(base + (i / n) * 6.283) * r, centre.y, centre.z + Math.cos(base + (i / n) * 6.283) * r)));
    flock.ring = { centre, slots };
  };
  let there = false;
  return {
    name: 'making the ring',
    want() {
      const { phase, left } = c.game.cycle;
      if (c.game.area.sheltered || c.caged || phase === 'calm') return 0;
      if (phase === 'hush') return down.k > 0.4 && left > 7 ? 0.9 : 0;
      return 0.95;
    },
    enter() {
      there = false;
      plan();
      c.say('fleece.rise', 14, 'rise');
    },
    run() {
      const { flock } = them,
        { phase, left } = c.game.cycle;
      if (!flock.ring) {
        plan();
        if (!flock.ring) return c.play('brace');
      }
      const { centre, slots } = flock.ring!,
        late = phase !== 'toll' || left < 3;
      if (calf) {
        const d = flat(centre, c.pos);
        c.doing = 'in the middle, where it is warm';
        if (d > 1.1 && c.go(centre, c.nature.pace.run * 0.8, 1, 'walk') === 'going') return;
        return c.play('settle');
      }
      const slot = slots.get(c) ?? centre;
      if (!there && !late) {
        c.doing = 'walking to its place in the ring';
        const went = c.go(slot, 1.55, 0.6, 'walk');
        if (went === 'going' && c.stuck < 2.5) return;
        there = true;
      }
      c.watch(centre, 1.4);
      if (Math.abs(turnTo(c.yaw, yawTo(c.pos, centre))) > 0.35 && !late) return c.play('idle');
      c.doing = 'standing in the ring';
      c.play('brace');
    },
    leave() {
      const { flock } = them;
      if (c.game.cycle.phase !== 'toll' && c.game.cycle.phase !== 'beat') flock.ring = null;
    },
  };
}

/** Something in the herd's way that means it harm: get between it and the calves, rear, and shove. */
function guard(c: Creature, them: Company): Behaviour {
  let phase: 'square' | 'tell' | 'shove' | 'after' = 'square',
    t = 0,
    wait = 0,
    struck = false;
  const foe = (): Known | null => {
    const mine = foremost(c, 'rivals', 10);
    if (mine) return mine;
    // What a calf minds, its mother minds.
    for (const o of them.calves) if (flat(o.pos, c.pos) < 14 && (o.current?.name === 'running to its mother' || o.carriedBy)) return c.known.find((k) => k.who === (o.carriedBy ?? o.target)) ?? null;
    return null;
  };
  return {
    name: 'seeing something off',
    want() {
      if (c.game.time < wait && phase === 'square') return 0;
      const k = foe();
      return k && k.force > 0.15 && k.ghost.certainty > 0.4 ? 0.5 + 0.25 * k.force : 0;
    },
    enter() {
      phase = 'square';
      t = 0;
      c.say('fleece.alert', 12, 'alarm');
    },
    run(dt) {
      const k = foe();
      t += dt;
      if (phase === 'after') {
        c.play('recover');
        if (t > 1.3) {
          phase = 'square';
          wait = c.game.time + 1.5 + c.rand() * 2;
        }
        return;
      }
      if (phase === 'shove') {
        c.menace = 1;
        c.play('attack', 0.5);
        if (!struck) {
          const nose = fwd(c, 1.9 * (c.height / 3.35));
          for (const e of c.society.bodies) {
            if (e === c || e.gone || !e.hit || (e as Partial<Creature>).species === c.species || flat(e.pos, nose) > 1.35 + e.radius || e.pos.y > c.pos.y + 1.6) continue;
            c.strike(e, 'slam', 1, 11, 0.5);
            c.game.fx.burst('lint', nose.clone().setY(c.pos.y + 1.4), { count: 10, speed: 2 });
            c.game.shake(0.25, nose);
            struck = true;
          }
        }
        if (t > 0.5) {
          phase = 'after';
          t = 0;
          c.busy = 0;
          c.menace = 0;
        }
        return;
      }
      if (!k) return c.play('alert');
      c.target = k.who;
      const at = k.ghost.pos,
        d = flat(at, c.pos),
        reach = 3.9 + k.who.radius;
      if (phase === 'tell') {
        c.menace = 0.9;
        c.watch(at, 0.8);
        c.play('windup', TELL);
        if (t < TELL) return;
        phase = 'shove';
        t = 0;
        struck = false;
        c.launch(Math.sin(c.yaw) * 7.5, 0.5, Math.cos(c.yaw) * 7.5, 0.36);
        return;
      }
      c.menace = 0.4;
      c.doing = 'standing in the way';
      const calf = them.nearest(them.calves);
      if (d > reach) {
        // Not after it: only between it and the small ones.
        const post = calf ? calf.pos.clone().lerp(at, 0.4) : null;
        if (post && flat(post, c.pos) > 1.6) return void c.go(post, 1.7, 1.2, 'walk');
        c.watch(at, 1);
        return c.play('alert');
      }
      c.watch(at, 1.2);
      if (Math.abs(turnTo(c.yaw, yawTo(c.pos, at))) > 0.4) return c.play('alert');
      if (k.ghost.visible && c.society.mayAttack(c, k.who)) {
        phase = 'tell';
        t = 0;
        c.busy = TELL + 0.6;
        c.say('fleece.tell', 12, 'growl');
      }
    },
    leave() {
      phase = 'square';
      c.menace = 0;
    },
  };
}

/** Fire, or the sight of one of them hurt: they all go at once, the same way, over whatever is there. */
function stampede(c: Creature, them: Company): Behaviour {
  const trod = new Map<Entity, number>();
  let fright = 0;
  const p = new T.Vector3();
  const start = (from: V3) => {
    const { flock } = them,
      way = c.nav?.refuge(c.pos, from, c.body, c.rand, c.home) ?? c.stroll(c.pos, 14);
    if (way) flock.scare = { from: from.clone(), until: c.game.time + 5 + c.rand() * 2, way };
  };
  const cause = (): V3 | null => {
    const fire = c.society.fire(c.pos, 8);
    if (fire) return fire.pos;
    const d = dread(c);
    return d && d.level > 0.4 ? d.of.ghost.pos : null;
  };
  return {
    name: 'stampeding',
    want() {
      const { scare } = them.flock,
        on = !!scare && c.game.time < scare.until;
      if (!on && !c.asleep) {
        const from = cause();
        if (from) start(from);
      }
      return them.flock.scare && c.game.time < them.flock.scare.until ? 0.86 : 0;
    },
    enter() {
      fright = 0;
      c.say(young(c) ? 'fleece.bleat' : 'fleece.alert', 16, 'alarm');
    },
    run(dt) {
      const { scare } = them.flock;
      if (!scare) return;
      c.needs.fear = Math.max(c.needs.fear, 0.6);
      // A moment with its head up, so that anybody standing in front of it knows.
      if ((fright += dt) < 0.55) {
        c.watch(scare.from, 0.4);
        return c.play('alert');
      }
      const side = ((c.id % 5) - 2) * 1.7,
        a = yawTo(c.pos, scare.way);
      p.set(scare.way.x + Math.cos(a) * side, scare.way.y, scare.way.z - Math.sin(a) * side);
      const went = c.go(p, c.nature.pace.run * (young(c) ? 1.25 : 1), 1.6, 'run');
      if (went !== 'going') {
        c.play('alert');
        if (c.society.fire(c.pos, 9)) start(cause() ?? scare.from);
      }
      if (c.vel.lengthSq() < 3.2 || young(c)) return;
      fwd(c, 1.7, p);
      for (const e of c.society.bodies) {
        if (!e.hit || e.gone || (e as Partial<Creature>).species === c.species || flat(e.pos, p) > 1.2 + e.radius || Math.abs(e.pos.y - c.pos.y) > 1.2 || (trod.get(e) ?? 0) > c.game.time) continue;
        trod.set(e, c.game.time + 1.6);
        c.strike(e, 'slam', 1, 8, 0.6);
      }
    },
  };
}

/** A tuft when it is hungry. The rest of the time it noses along the ground, finding very little and not minding. */
function graze(c: Creature): Behaviour {
  let tuft: Entity | null = null,
    seek = 0,
    chew = 0,
    bites = 0;
  const find = () => {
    let best: Entity | null = null,
      score = 24;
    for (const e of c.game.things.all) {
      if (e.kind !== 'lint' || e.gone || e.carriedBy || (e.matter && e.matter.heat >= 1) || Math.abs(e.pos.y - c.pos.y) > 1.6 || e.vel.y < -1) continue;
      let s = e.pos.distanceTo(c.pos);
      for (const o of c.society.creatures) if (o !== c && o.species === c.species && flat(o.pos, e.pos) < 3) s += 6;
      if (s < score) {
        score = s;
        best = e;
      }
    }
    return best;
  };
  const at = new T.Vector3();
  return {
    name: 'grazing',
    want() {
      if (c.needs.hunger < 0.2) return 0;
      if (!tuft || tuft.gone || (seek -= 0.2) <= 0) {
        seek = 3;
        tuft = find();
      }
      return tuft ? 0.15 + 0.42 * c.needs.hunger : 0;
    },
    enter() {
      chew = bites = 0;
    },
    run(dt) {
      if (!tuft || tuft.gone) return c.play('graze');
      const long = 2.1 * (c.height / 3.35) * (young(c) ? 1.2 : 1);
      if (flat(tuft.pos, c.pos) > long + 0.5) {
        if (c.go(tuft.pos, c.nature.pace.walk * (1 + 0.5 * c.needs.hunger), long, 'walk') === 'lost' || c.stuck > 3) tuft = null;
        return;
      }
      c.watch(at.copy(tuft.pos), 0.6);
      c.play('graze');
      // With its head down, not while it stands there chewing.
      if ((chew += dt) < (young(c) ? 1.6 : 2.6)) return;
      chew = 0;
      const more = tuft.bite ? tuft.bite(c.game) : (tuft.gone = true);
      if (!more) return;
      c.needs.hunger = clamp(c.needs.hunger - (young(c) ? 0.3 : 0.16));
      if (++bites % 2 === 1) c.feed(0.04, 'lint', 0);
    },
  };
}

/** Going somewhere, slowly, for no reason it could give. The rest come too. */
function amble(c: Creature, them: Company): Behaviour {
  let to: V3 | null = null,
    pause = 2 + c.rand() * 8,
    leg = -1,
    shed = 40 + c.rand() * 50;
  const p = new T.Vector3();
  const pick = () => {
    if (c.home && !c.home.containsPoint(p.copy(c.pos).setY(c.pos.y + 0.3))) return c.nav?.any(c.body, c.rand, c.home) ?? null;
    if (c.haunts.length && c.rand() < 0.7) return c.haunts[(leg = (leg + 1 + ((c.rand() * (c.haunts.length - 1)) | 0)) % c.haunts.length)];
    return c.stroll(c.pos, 9 + c.rand() * 12);
  };
  return {
    name: 'ambling',
    want: () => (them.look().lead === c ? 0.14 : 0.1),
    enter() {
      to = null;
    },
    run(dt) {
      if ((shed -= dt) < 0) {
        shed = 60 + c.rand() * 60;
        const lying = c.game.things.all.filter((e) => e.kind === 'lint' && !e.gone).length;
        if (!young(c) && lying < PLENTY && c.vel.lengthSq() > 0.2) prop(c.game, 'lint', fwd(c, -2.8, p).clone().setY(c.pos.y + 0.6));
      }
      if (to) {
        c.doing = 'going somewhere';
        // It won't go on without the last of them.
        const behind = them.grown.some((o) => flat(o.pos, c.pos) > 15);
        if (behind) {
          c.watch(p.copy(them.grown[them.grown.length - 1].pos), 0.4);
          c.play('call', 2.2);
          if (c.actTime < 0.05) c.say('fleece.idle', 18, 'call');
          return;
        }
        if (c.go(to, c.nature.pace.walk, 1.5, 'walk') === 'going' && c.stuck < 4) return;
        to = null;
        pause = 12 + c.rand() * 16;
        c.halt();
        return;
      }
      if ((pause -= dt) < 0 && them.lead === c) {
        to = pick();
        if (!to) pause = 4;
        return;
      }
      // Standing about is most of what it does.
      const u = (c.game.time * 0.06 + c.id * 0.37) % 1;
      c.doing = u < 0.55 ? 'nosing about' : 'chewing it over';
      c.play(u < 0.55 ? 'graze' : u < 0.8 ? 'idle' : 'settle');
      if (u < 0.55) c.needs.hunger = clamp(c.needs.hunger - dt * 0.002);
    },
  };
}

function together(c: Creature, them: Company): Behaviour {
  const p = new T.Vector3();
  let far = 0;
  const spot = () => {
    const { lead, grown, calves } = them.look();
    if (young(c)) {
      const mother = them.nearest(grown);
      if (!mother) return null;
      // At her side, on whichever side it was.
      const s = Math.sign((c.pos.x - mother.pos.x) * Math.cos(mother.yaw) - (c.pos.z - mother.pos.z) * Math.sin(mother.yaw)) || 1;
      return p.set(mother.pos.x + Math.cos(mother.yaw) * s * 2.7 + Math.sin(mother.yaw) * 0.8, mother.pos.y, mother.pos.z - Math.sin(mother.yaw) * s * 2.7 + Math.cos(mother.yaw) * 0.8);
    }
    if (lead === c || !calves) return null;
    const i = Math.max(1, grown.indexOf(c)),
      row = Math.ceil(i / 2),
      s = i % 2 ? 1 : -1;
    const x = s * 3.9 * (row - 0.4 * (row > 1 ? 1 : 0)),
      z = -3.4 * row,
      { yaw, pos } = lead;
    return p.set(pos.x + Math.cos(yaw) * x + Math.sin(yaw) * z, pos.y, pos.z - Math.sin(yaw) * x + Math.cos(yaw) * z);
  };
  return {
    name: 'keeping with the others',
    want() {
      const at = spot();
      far = at ? flat(at, c.pos) : 0;
      const slack = young(c) ? 3 : c === them.lead ? 99 : them.lead.current?.name === 'ambling' && them.lead.vel.lengthSq() > 0.1 ? 2.5 : 6;
      return far > slack || (c.current?.name === this.name && far > 1.6) ? Math.min(0.46, 0.18 + 0.014 * far) : 0;
    },
    run() {
      const at = spot();
      if (!at) return;
      const { walk, run } = c.nature.pace;
      if (c.go(at, young(c) ? Math.min(run, walk * 1.2 + far * 0.35) : walk * (far > 5 ? 1.7 : 1.15), 1.3, 'walk') !== 'going') c.play('idle');
    },
  };
}

/** Puts its face down to see who you are. Anybody who isn't a nuisance will do. */
function greet(c: Creature): Behaviour {
  let tired = 0,
    t = 0,
    whom: Known | null = null;
  const pick = () => c.known.find((k) => (k.bond === 'tolerates' || k.bond === 'curious') && k.d < (k.bond === 'curious' ? 8 : 5.5) && k.ghost.visible && k.who.vel.length() < 2.5 && (k.who as Partial<Creature>).species !== c.species) ?? null;
  return {
    name: 'saying hello',
    want() {
      if (c.game.time < tired) return 0;
      whom = pick();
      return whom ? 0.22 + 0.2 * whom.force : 0;
    },
    enter() {
      t = 0;
      c.say(young(c) ? 'fleece.bleat' : 'fleece.idle', 5, 'chatter');
    },
    run(dt) {
      const k = pick();
      t += dt;
      if (!k || t > 9) {
        tired = c.game.time + 14 + c.rand() * 20;
        whom = null;
        return c.play('idle');
      }
      c.watch(k.ghost.pos, 0.7);
      if (young(c) && k.d > 1.6 && k.bond === 'curious') return void c.go(k.ghost.pos, c.nature.pace.walk, 1.3, 'walk');
      c.play('nuzzle');
      if (k.d < 3.2) opine(c, k.who, dt * 0.012);
    },
  };
}
/** Someone it is fond of has set off. It might as well come. */
function accompany(c: Creature, them: Company): Behaviour {
  const whom = () => foremost(c, 'curious', 20, (k) => (k.who as Partial<Creature>).species !== c.species && (!c.home || c.home.containsPoint(k.ghost.pos)));
  return {
    name: 'walking with a friend',
    want() {
      const other = them.look().lead;
      if (other !== c && !young(c) && other.current?.name === this.name) return 0;
      const k = whom();
      return k && k.d > (young(c) ? 2.6 : 5.5) ? 0.3 + 0.18 * k.force : 0;
    },
    run() {
      const k = whom();
      if (!k) return c.play('idle');
      c.look = k.ghost.pos;
      if (c.go(k.ghost.pos, young(c) ? 2.4 : k.d > 9 ? 1.7 : 1.1, young(c) ? 1.6 : 4.2, 'walk') !== 'going') c.play('idle');
    },
  };
}

/** Calves only: to its mother, and round the far side of her. */
function hide(c: Creature, them: Company): Behaviour {
  const p = new T.Vector3();
  const what = () => foremost(c, 'rivals', 12) ?? (c.sore && c.game.time - c.sore.when < 6 ? (c.known.find((k) => k.who === c.sore!.who) ?? null) : null);
  return {
    name: 'running to its mother',
    urgent: true,
    want() {
      const k = what();
      return k && k.ghost.certainty > 0.3 ? 0.88 : 0;
    },
    enter() {
      c.say('fleece.bleat', 22, 'alarm');
    },
    run() {
      const k = what(),
        mother = them.look().grown.length ? them.nearest(them.grown) : null;
      if (!k) return;
      c.target = k.who;
      c.needs.fear = Math.max(c.needs.fear, 0.7);
      if (!mother) {
        const to = c.nav?.refuge(c.pos, k.ghost.pos, c.body, c.rand, c.home);
        if (to) c.go(to, c.nature.pace.run * 1.4, 0.8, 'run');
        return;
      }
      p.copy(mother.pos).sub(k.ghost.pos).setY(0).normalize().multiplyScalar(2.6).add(mother.pos);
      if (c.go(p, c.nature.pace.run * 1.35, 0.8, 'run') !== 'going') c.play('settle');
    },
  };
}
/** Calves only: there is so much floor, and it goes in every direction. */
function frolic(c: Creature, them: Company): Behaviour {
  let until = 0,
    next = c.game.time + 6 + c.rand() * 20,
    hops = 0;
  return {
    name: 'being very young',
    want: () => (c.needs.fear < 0.1 && (c.game.time > next || c.game.time < until) ? 0.33 : 0),
    enter() {
      until = c.game.time + 5 + c.rand() * 4;
      next = until + 18 + c.rand() * 30;
      hops = 0;
    },
    run() {
      if (c.mode !== 'walk' || !c.grounded || !c.over) return;
      const mother = them.nearest(them.look().grown),
        a = c.yaw + (c.rand() - 0.5) * 2.2,
        far = 1.1 + c.rand() * 0.9,
        to = new T.Vector3(c.pos.x + Math.sin(a) * far, c.pos.y, c.pos.z + Math.cos(a) * far);
      if (hops++ > 1 && c.rand() < 0.4) return c.play('shake', 0.7, true);
      const { solids } = c.game;
      const h = solids.ray(to.clone().setY(to.y + 1), new T.Vector3(0, -1, 0), 2);
      if (!h || (mother && flat(h.point, mother.pos) > 9) || !solids.fits(h.point.clone().setY(h.point.y + 0.1), 0.5, 1) || !c.sees(h.point)) return c.watch(mother?.pos ?? to, 2), c.play('alert', 0.3, true);
      c.watch(to, 3);
      c.leap(h.point, 0.45 + c.rand() * 0.3, 3.4);
      c.play('leap', 0.4, true);
      if (c.rand() < 0.4) c.say('fleece.bleat', 6, 'chatter');
    },
  };
}

const fleece: Nature = {
  species: 'fleece',
  body: { radius: 1.2, height: 3, step: 0.5, up: 0, across: 0, drop: 0, climb: false, wade: 1.2 },
  hp: 150,
  mass: 700,
  nourish: 0,
  traits: { flammable: 5, soft: true },
  poise: 60,
  daze: 1.4,
  braced: true,
  pace: { walk: 0.95, run: 3, accel: 4, turn: 1.1 },
  sight: { range: 20, cone: -0.5 },
  hearing: 0.7,
  warm: 1,
  appetite: 320,
  stamina: 380,
  voice: { hurt: 'fleece.hurt', death: 'fleece.death' },
  sizes: (rand, k) => (k % 5 === 2 || k % 5 === 4 ? 0.34 + rand() * 0.07 : 1),
  // Wool takes the sting out of most things. In the ring, with its coat spread, it doesn't feel the Beat at all.
  armour: (c, hit) => (hit.kind === 'beat' ? (c.act === 'brace' || c.act === 'settle' || c.asleep ? 0 : 0.5) : hit.kind === 'strike' || hit.kind === 'pin' || hit.kind === 'bite' ? 0.55 : 1),
  mind(c) {
    const { game } = c,
      { solids } = game,
      k = c.height / 3.35,
      calf = young(c),
      them = new Company(c),
      down = { k: 0 };
    if (calf) {
      c.mass = 45;
      c.hpMax = c.hp = 26;
    }
    // The light on it is felt for from above the hump: from inside its own wool everything is dark.
    const { skin } = c.rig,
      light = skin.light.bind(skin);
    skin.light = (sky, at, dt) => light(sky, at.setY(c.pos.y + c.height + 0.3), dt);
    let mover: Mover | null = null;
    const hill = new T.Object3D(),
      back = c.rig.rider!;
    hill.position.copy(c.pos).setY(c.pos.y + MIDDLE * k);
    if (!calf) {
      const geo = hull(k);
      mover = solids.addMover(new Mover(hill, geo, 'cloth'));
      mover.owner = c;
      geo.dispose();
      c.ignoring(mover);
    }
    /** In front of it, under its chin. */
    const lap: Zone = { kind: 'shelter', box: new T.Box3(), on: false, id: 'fleece' };
    if (!calf) solids.zones.push(lap);

    let wool = 0.4 + c.rand() * 0.6,
      talk = 5 + c.rand() * 15,
      lying = false,
      bliss = 0; // being combed, until then
    const p = new T.Vector3();
    c.rig.onStep = (_i, at, force) => {
      game.sound.play('fleece.step', at, { pitch: calf ? 1.25 : c.self.pitch, gain: calf ? 0.35 : 0.5 + 0.5 * force });
      if (!calf && c.vel.lengthSq() > 3) game.fx.burst('dust', at, { count: 3, speed: 0.8 });
    };
    c.each = (dt) => {
      const low = c.act === 'brace' || c.act === 'settle' || c.act === 'sleep';
      down.k += ((low ? 1 : 0) - down.k) * (1 - Math.exp(-dt * 1.4));
      wool = Math.min(1, wool + dt / 160);
      // Lying down it is a drift, and most things take it for one.
      c.visibility = c.act === 'sleep' ? 0.2 : low ? 0.45 : 1;
      if (lying && !low && !c.dead) {
        // Up, and the weather comes off.
        if (down.k > 0.4) {
          c.play('shake', 1, true);
          game.fx.burst('lint', p.copy(c.pos).setY(c.pos.y + 2.2 * k), { count: calf ? 5 : 16, speed: 2.4 });
          if (!calf) c.say('fleece.rise', 6, 'rise');
        }
        lying = false;
      } else if (down.k > 0.8) lying = true;
      if ((talk -= dt) < 0) {
        talk = 9 + c.rand() * 22;
        if (!c.asleep) c.say(calf ? 'fleece.bleat' : 'fleece.idle', calf ? 7 : 5, 'chatter');
      }
      if (c.interact) c.interact.label = drowsing() ? `Sleep against ${c.name}` : `Comb ${c.name}`;
      if (!mover) return;
      back.updateWorldMatrix(true, false);
      hill.position.setFromMatrixPosition(back.matrixWorld);
      hill.rotation.y = c.yaw;
      const safe = down.k > 0.55;
      if (safe) {
        fwd(c, 2.9 * k, p);
        lap.box.min.set(p.x - 1.15, c.pos.y - 0.6, p.z - 1.15);
        lap.box.max.set(p.x + 1.15, c.pos.y + 2.4, p.z + 1.15);
      }
      lap.on = safe;
    };
    const drowsing = () => c.asleep || c.act === 'settle';
    c.interact = {
      label: `Comb ${c.name}`,
      radius: 1.25,
      ready: () => !c.dead && !c.carriedBy && c.daze <= 0 && !c.target && opinion(c, game.player) > -0.2 && game.cycle.phase !== 'beat' && (drowsing() ? !calf : wool > 0.45 && c.busy <= 0),
      use(g) {
        opine(c, g.player, 0.3);
        if (drowsing()) return void rest(g);
        c.needs.fear = 0;
        c.play('comb', 3.4, true);
        bliss = g.time + 3.4;
        c.busy = 3.4;
        c.say('fleece.idle', 6, 'chatter');
        const n = calf ? 1 : wool > 0.8 ? 3 : 2;
        for (let i = 0; i < n; i++) pickup(g, 'lint', p.copy(g.player.pos).lerp(c.pos, 0.25).setY(c.pos.y + 1.1).clone(), 1);
        g.fx.burst('lint', p, { count: 10, speed: 1.4 });
        wool = 0;
      },
    };
    // The face is what you look at and what the line finds: there is a great deal of the rest.
    c.focus = (out) => {
      const { eye } = c.rig;
      eye.updateWorldMatrix(true, false);
      return out.setFromMatrixPosition(eye.matrixWorld);
    };
    c.ended = () => {
      if (mover) {
        solids.removeMover(mover);
        mover.bvh.geometry.dispose();
      }
      solids.zones = solids.zones.filter((z) => z !== lap);
    };
    c.slain = () => {
      lap.on = false;
      hill.position.y -= 0.6 * k;
      const { flock } = them.look();
      const far = c.sore?.who.pos ?? c.pos;
      flock.scare = { from: far.clone(), until: game.time + 7, way: c.nav?.refuge(c.pos, far, c.body, c.rand, c.home) ?? far.clone() };
    };
    const comb: Behaviour = { name: 'being combed', urgent: true, want: () => (game.time < bliss ? 0.84 : 0), run: () => c.play('comb', 3.4) };
    const bed = sleep(c, { speed: 1.2, at: () => c.pos });
    return calf
      ? [panic(c), ring(c, them, down), hide(c, them), stampede(c, them), comb, frolic(c, them), graze(c), greet(c), accompany(c, them), together(c, them), bed, amble(c, them)]
      : [panic(c), ring(c, them, down), stampede(c, them), guard(c, them), comb, graze(c), greet(c), accompany(c, them), together(c, them), bed, amble(c, them)];
  },
};
export default fleece;
