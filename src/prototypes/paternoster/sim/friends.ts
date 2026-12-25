/**
 * Tenants who come along: they keep up, keep out of the way, throw what they have and hide from the big ones. They can't
 * be hurt. On the landing they stay put, get on with things, and look up when you come over.
 */
import * as THREE from 'three';
import { clamp, dist, ease, easeAngle, wrapAngle, yawOf } from '../core/math';
import type { Foe, Friend, Shot } from '../core/types';
import { missile } from '../hero/folk';
import { RELEASE, tenant } from '../hero/tenants';
import type { Sim } from './game';

interface Ways {
  /** Metres a second when keeping pace, and when left behind. */
  pace: number;
  rush: number;
  /** Seconds between throws. */
  every: number;
  /** Thrown damage as a share of a plain tool hit. */
  dmg: number;
}
const WAYS: Record<string, Ways> = {
  zora: { pace: 5.6, rush: 8, every: 2.7, dmg: 0.8 },
  // never hurries, but his stride is long
  anton: { pace: 5.1, rush: 7.4, every: 4.4, dmg: 1.5 },
  pim: { pace: 6, rush: 8.6, every: 2.2, dmg: 0.5 },
};
const ways = (id: string) => WAYS[id] ?? WAYS.zora;

export function addFriend(sim: Sim, id: string, x: number, z: number, state: string): Friend {
  const f: Friend = { id, name: tenant(id).name, state, st: 0, mem: { cool: 1.6, line: Math.floor(Math.random() * 6) }, x, z, y: sim.land.heightAt(x, z), vx: 0, vz: 0, kx: 0, kz: 0, r: 0.3, h: 1.4, yaw: 0, hp: 1, hpMax: 1, dead: false, status: { damp: 0, dizzy: 0, live: 0, rusty: 0 } };
  sim.friends.push(f);
  if (state !== 'home') sim.after(0.7, () => sim.say(tenant(id).found, f.name));
  return f;
}

const turn = (f: Friend, state: string): void => {
  if (f.state === state) return;
  f.state = state;
  f.st = 0;
};
const chat = (sim: Sim, f: Friend): void => {
  const { lines } = tenant(f.id);
  f.mem.line = (f.mem.line + 1) % lines.length;
  f.mem.quiet = 16;
  sim.say(lines[f.mem.line], f.name);
};

export function stepFriends(sim: Sim, dt: number): void {
  const h = sim.hero;
  const waving = h.act === 'wave';
  sim.friends.forEach((f, i) => {
    const m = f.mem;
    f.st += dt;
    m.quiet = (m.quiet ?? 0) - dt;
    // a wave gets a wave, one after another rather than in chorus
    if (waving && !m.seen && dist(f.x, f.z, h.x, h.z) < 11) m.answer = 0.3 + i * 0.24;
    m.seen = waving ? 1 : 0;
    if ((m.answer ?? 0) > 0) {
      m.answer -= dt;
      if (m.answer <= 0 && f.state !== 'throw') {
        m.home = f.state === 'home' || m.home ? 1 : 0;
        turn(f, 'wave');
      }
    }
    if (m.home || f.state === 'home') stepHome(sim, f, dt);
    else stepOut(sim, f, i, dt);
  });
  // pigeons know the way
  for (const s of sim.shots) if (s.from === 'friend' && s.homing) steer(sim, s, dt);
}

/** At home on the landing. */
function stepHome(sim: Sim, f: Friend, dt: number): void {
  const h = sim.hero;
  const m = f.mem;
  m.home = 1;
  m.yaw0 ??= f.yaw;
  const d = dist(f.x, f.z, h.x, h.z);
  const near = d < 3.4;
  if (f.state === 'wave' && f.st > 1.6) {
    turn(f, 'home');
    if (d < 5) chat(sim, f);
  }
  const face = near || f.state === 'wave' ? yawOf(h.x - f.x, h.z - f.z) : m.yaw0;
  f.yaw = easeAngle(f.yaw, face, 0.22, dt);
  // says something when you come over, not every time you walk past
  if (d < 2.5 && !m.near) {
    m.near = 1;
    m.wait = 0.5;
  } else if (d > 4.5) m.near = 0;
  if (m.near && (m.wait ?? 0) > 0) {
    m.wait -= dt;
    if (m.wait <= 0 && m.quiet <= 0 && d < 2.8 && f.state === 'home') chat(sim, f);
  }
}

/** Out on a floor with you. */
function stepOut(sim: Sim, f: Friend, i: number, dt: number): void {
  const h = sim.hero;
  const m = f.mem;
  const w = ways(f.id);
  const d = dist(f.x, f.z, h.x, h.z);
  const boss = sim.foes.find((q) => q.def.role === 'boss' && q.awake && !q.dead && !q.away) ?? null;
  const scared = h.act === 'down' || (!!boss && dist(boss.x, boss.z, f.x, f.z) < 13);

  // which way you've been going, slow to change, so they don't swap sides whenever you turn to hit something
  const hv = Math.hypot(h.vx, h.vz);
  if (hv > 2 && h.act === 'free') {
    m.ax = ease(m.ax ?? 0, h.vx / hv, 0.35, dt);
    m.az = ease(m.az ?? 1, h.vz / hv, 0.35, dt);
  }
  const al = Math.hypot(m.ax ?? 0, m.az ?? 0) || 1;
  const ax = (m.ax ?? 0) / al;
  const az = (m.az ?? 1) / al;
  const side = i % 2 ? -1 : 1;
  const back = 1.7 + (i >> 1) * 1.3;

  // where to be: behind you and to one side, or as far from the boss as manners allow
  let gx = h.x - ax * back + az * side * 1.25;
  let gz = h.z - az * back - ax * side * 1.25;
  let near = 0.45;
  if (boss && scared) {
    const bx = f.x - boss.x;
    const bz = f.z - boss.z;
    const bd = Math.hypot(bx, bz) || 1;
    const hx = h.x - boss.x;
    const hz = h.z - boss.z;
    const hd = Math.hypot(hx, hz) || 1;
    if (bd < 7) {
      gx = f.x + (bx / bd) * 3 - (bz / bd) * side;
      gz = f.z + (bz / bd) * 3 + (bx / bd) * side;
    } else {
      gx = h.x + (hx / hd) * 5 - (hz / hd) * side * 2;
      gz = h.z + (hz / hd) * 5 + (hx / hd) * side * 2;
      near = 3.5;
    }
  } else {
    // not in the middle of it
    const q = sim.nearest(f.x, f.z, 2, (e) => e.awake);
    if (q) {
      const qd = dist(q.x, q.z, f.x, f.z) || 1;
      gx += ((f.x - q.x) / qd) * 2.4;
      gz += ((f.z - q.z) / qd) * 2.4;
    }
  }

  let dx = gx - f.x;
  let dz = gz - f.z;
  let gd = Math.hypot(dx, dz);
  const busy = f.state === 'throw' || f.state === 'wave';
  let speed = 0;
  if (!busy) {
    const far = d > 5.5 || !sim.land.sight(f.x, f.z, h.x, h.z);
    if (far && !(boss && scared && d < 12)) {
      // round the corner after you
      const r = sim.route(f.x, f.z);
      if (r.x || r.z) {
        dx = r.x;
        dz = r.z;
        gd = 1;
      }
      speed = clamp(w.pace + (d - 5) * 0.8, w.pace, w.rush);
    } else if (gd > near) speed = Math.min(w.pace, (gd - near * 0.5) * 3.4);
  }
  let vx = (dx / (gd || 1)) * speed;
  let vz = (dz / (gd || 1)) * speed;
  if (!busy) {
    // you're coming through: step aside, whichever side is nearer
    const px = f.x - h.x;
    const pz = f.z - h.z;
    if (hv > 1.5 && d < 1.7) {
      const ahead = (px * h.vx + pz * h.vz) / hv;
      const off = (px * h.vz - pz * h.vx) / hv;
      if (ahead > -0.3 && Math.abs(off) < 0.9) {
        const k = (off >= 0 ? 1 : -1) * 4.6;
        vx = (h.vz / hv) * k + h.vx * 0.3;
        vz = (-h.vx / hv) * k + h.vz * 0.3;
      }
    } else if (d < 0.8) {
      vx += (px / (d || 1)) * 2;
      vz += (pz / (d || 1)) * 2;
    }
    for (const q of sim.friends) {
      if (q === f) continue;
      const qd = dist(q.x, q.z, f.x, f.z);
      if (qd < 1.25 && qd > 1e-3) {
        vx += ((f.x - q.x) / qd) * (1.25 - qd) * 5;
        vz += ((f.z - q.z) / qd) * (1.25 - qd) * 5;
      }
    }
  }
  const tc = busy ? 0.05 : 0.11;
  f.vx = ease(f.vx, vx, tc, dt);
  f.vz = ease(f.vz, vz, tc, dt);
  const p = { x: f.x + f.vx * dt, z: f.z + f.vz * dt };
  sim.land.collide(p, f.r);
  // what they really covered, so nobody runs on the spot against a wall
  const real = dt > 0 ? Math.hypot(p.x - f.x, p.z - f.z) / dt : 0;
  const meant = Math.hypot(f.vx, f.vz);
  if (meant > 0.1 && real < meant * 0.5) {
    f.vx *= 0.8;
    f.vz *= 0.8;
  }
  f.x = p.x;
  f.z = p.z;
  f.y = ease(f.y, sim.land.heightAt(f.x, f.z), 0.05, dt);

  // left behind by a gate, a lift or a lamp-post: they know another way round
  m.lost = d > 9 && real < 1.5 ? (m.lost ?? 0) + dt : 0;
  if (d > 19 || m.lost > 1.6) {
    const q = { x: h.x - ax * 1.4, z: h.z - az * 1.4 };
    sim.land.collide(q, f.r);
    if (!sim.land.sight(h.x, h.z, q.x, q.z)) Object.assign(q, { x: h.x, z: h.z });
    Object.assign(f, { x: q.x, z: q.z, y: sim.land.heightAt(q.x, q.z), vx: 0, vz: 0 });
    m.lost = 0;
    sim.fx.burst(f.id === 'pim' ? 'feather' : 'dust', f.x, f.y + 0.5, f.z, { power: 0.4 });
  }

  // ── what they're doing about it
  m.cool = (m.cool ?? 2) - dt * (scared ? 0.55 : 1);
  const mark = m.cool <= 0 && !busy && h.act !== 'down' ? target(sim, f) : null;
  if (mark) {
    m.cool = w.every * (0.85 + Math.random() * 0.3);
    m.mark = mark.id;
    m.gone = 0;
    turn(f, 'throw');
  }
  if (f.state === 'throw') {
    const q = sim.foes.find((e) => e.id === m.mark && !e.dead && !e.away);
    if (q && !m.gone) f.yaw = easeAngle(f.yaw, yawOf(q.x - f.x, q.z - f.z), 0.05, dt);
    if (!m.gone && f.st >= RELEASE) {
      m.gone = 1;
      sim.bus.emit('gadget', { id: f.id, beat: 'throw', x: f.x, z: f.z });
      const to = q ?? { x: f.x + Math.sin(f.yaw) * 5, z: f.z + Math.cos(f.yaw) * 5, vx: 0, vz: 0, y: f.y };
      lob(sim, f, to, sim.base() * w.dmg);
    }
    if (f.st > 0.56) turn(f, scared ? 'cower' : 'follow');
  } else if (f.state === 'wave') {
    f.yaw = easeAngle(f.yaw, yawOf(h.x - f.x, h.z - f.z), 0.1, dt);
    if (f.st > 1.4) turn(f, 'follow');
  } else {
    turn(f, scared && meant < 1.6 ? 'cower' : meant > 2.2 || !scared ? 'follow' : f.state);
    if (meant > 0.6) f.yaw = easeAngle(f.yaw, yawOf(f.vx, f.vz), 0.09, dt);
    else {
      // standing: watch the trouble, or whoever is holding the light
      const see = boss ?? sim.nearest(f.x, f.z, 9, (e) => e.awake) ?? h;
      const to = yawOf(see.x - f.x, see.z - f.z);
      if (Math.abs(wrapAngle(to - f.yaw)) > 0.5 || m.turning) {
        m.turning = Math.abs(wrapAngle(to - f.yaw)) > 0.08 ? 1 : 0;
        f.yaw = easeAngle(f.yaw, to, 0.18, dt);
      }
    }
  }
}

/** The nearest thing that's up and about, in reach, and not on the far side of a wall. */
const target = (sim: Sim, f: Friend): Foe | null =>
  sim.nearest(f.x, f.z, 9, (q) => q.awake && dist(q.x, q.z, sim.hero.x, sim.hero.z) < 11 && sim.land.sight(f.x, f.z, q.x, q.z));

const shapes = new Map<string, THREE.BufferGeometry>();
/** One set of geometry each, however many they throw. */
function thrown(sim: Sim, id: string): THREE.Mesh {
  let g = shapes.get(id);
  if (!g) shapes.set(id, (g = missile(id).build()));
  return new THREE.Mesh(g, sim.stage.matLoose);
}
function lob(sim: Sim, f: Friend, to: { x: number; z: number; vx: number; vz: number; y: number }, dmg: number): void {
  const x = f.x + Math.sin(f.yaw) * 0.45;
  const z = f.z + Math.cos(f.yaw) * 0.45;
  const base = { from: 'friend', via: 'device', x, z, dmg, object: thrown(sim, f.id) } as const;
  if (f.id === 'pim') {
    // straight there, and finds its own way
    const d = dist(to.x, to.z, x, z) || 1;
    const v = 9;
    sim.shoot({ ...base, y: f.y + 1.35, vx: ((to.x - x) / d) * v, vz: ((to.z - z) / d) * v, life: 1.6, r: 0.34, homing: 4, pierce: 1, push: 2, onHit: (g, s, q) => {
      g.fx.burst('feather', s.x, s.y, s.z, { power: 0.35 });
      if (q && q.def.role !== 'boss') g.afflict(q, 'dizzy', 0.7);
    } });
    sim.fx.burst('feather', x, f.y + 1.3, z, { power: 0.15 });
    return;
  }
  // over their heads and down on it, aimed at where it will be
  const flight = clamp(dist(to.x, to.z, x, z) / 10.5, 0.38, 0.85);
  const lead = flight * 0.7;
  const y = f.y + (f.id === 'anton' ? 1.1 : 1.5);
  const g = 20;
  const vy = (to.y + 0.35 - y) / flight + (g * flight) / 2;
  const go = { ...base, y, vx: (to.x + to.vx * lead - x) / flight, vz: (to.z + to.vz * lead - z) / flight, vy, gravity: g, life: 3 };
  if (f.id === 'anton')
    sim.shoot({ ...go, spin: 9, splash: 1.2, push: 9, status: 'rusty', onLand: (q, s) => {
      q.fx.burst('bolt', s.x, s.y + 0.1, s.z, { power: 0.4 });
      q.fx.burst('steam', s.x, s.y + 0.1, s.z, { power: 0.35 });
      q.fx.ring(s.x, s.z, 1.2, 0xe08070, 0.3);
    } });
  else
    sim.shoot({ ...go, spin: 14, splash: 1.35, push: 3, status: 'damp', onLand: (q, s) => {
      q.fx.burst('glass', s.x, s.y + 0.15, s.z, { power: 0.35 });
      q.fx.burst('splash', s.x, s.y + 0.1, s.z, { power: 0.45, color: 0xb42c50 });
      q.fx.ring(s.x, s.z, 1.35, 0xc04068, 0.3);
    } });
}

/** Turns a bird towards the nearest official. */
function steer(sim: Sim, s: Shot, dt: number): void {
  const t = sim.nearest(s.x, s.z, 6, (q) => q.awake && !s.hits.has(q.id));
  if (!t) return;
  const v = Math.hypot(s.vx, s.vz);
  const a = easeAngle(yawOf(s.vx, s.vz), yawOf(t.x - s.x, t.z - s.z), 0.09, dt);
  s.vx = Math.sin(a) * v;
  s.vz = Math.cos(a) * v;
  s.y = ease(s.y, t.y + t.h * 0.7, 0.2, dt);
}
