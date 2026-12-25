/**
 * Belt gadgets on a cooldown. One verb each, and most of them leave something standing about:
 *
 *   fuse box     shock     wet-floor sign  trip       good rug       pull in     dummy tenant  decoy
 *   tea trolley  shove     samovar         turret     pigeon coat    out & back  standard lamp expose
 *   washing line share     front door      block      gramophone     march       call button   crush
 *   post tube    swallow   floor polisher  orbit
 *
 * Damage is in units of g.base('device'); one unit is about two and a half light swings, and kills a sweeper.
 */
import { clamp, dist, ease, easeAngle, easeIn, easeOut, Spring, wrapAngle, yawOf } from '../core/math';
import type { Foe, Game, ItemDef, Telegraph } from '../core/types';
import * as M from './gadget-models';
import { ahead, arc, extra, loose, lure, over, play, possess, puff, put, shove, tumble } from './yard';

/** Marks on the floor that are on your side. */
const OURS = 0xbfdcf0;
const at = (yaw: number, x: number, z: number, side: number, fwd: number) => ({ x: x + Math.cos(yaw) * side + Math.sin(yaw) * fwd, z: z - Math.sin(yaw) * side + Math.cos(yaw) * fwd });
/** Nothing to use it on: say so, and keep the cooldown. */
const no = (g: Game): false => {
  g.bus.emit('denied', { what: 'device' });
  return false;
};
/** Down whichever line catches the most of them, without straying far from where you're looking. */
function lane(g: Game, len: number, half: number): number {
  const h = g.hero;
  let yaw = h.aimYaw;
  let best = 0.1;
  const near = g.foesIn(h.x, h.z, len);
  for (const f of near) {
    const a = yawOf(f.x - h.x, f.z - h.z);
    const off = Math.abs(wrapAngle(a - h.aimYaw));
    if (off > 0.95) continue;
    let n = -off * 0.7;
    for (const q of near) {
      const along = (q.x - h.x) * Math.sin(a) + (q.z - h.z) * Math.cos(a);
      if (along > 0 && Math.abs((q.x - h.x) * Math.cos(a) - (q.z - h.z) * Math.sin(a)) < half + q.r) n++;
    }
    if (n > best) {
      best = n;
      yaw = a;
    }
  }
  return yaw;
}
const away = (f: Foe, x: number, z: number): [number, number] => {
  const d = dist(f.x, f.z, x, z) || 1;
  return [(f.x - x) / d, (f.z - z) / d];
};

// ───────────────────────────── standard issue ─────────────────────────────

function fusebox(g: Game): void {
  const p = ahead(g, 1.35, g.hero.aimYaw + 0.5);
  const zaps = [0.1, 0.6, 1.1];
  let n = 0;
  const lid = new Spring(0, 260, 11);
  put(g, {
    model: M.FUSEBOX(), ...p, yaw: 0.25, life: 1.75, in: 0.09,
    step(th, dt) {
      if (n < zaps.length && th.t >= zaps[n]) {
        n++;
        lid.kick(-9);
        g.fx.ring(p.x, p.z, 4, 0x9fe8ff, 0.3);
        g.fx.burst('bolt', p.x, th.y + 1, p.z, { power: 0.5 });
        g.impact(n === 1 ? 0.35 : 0.18);
        g.bus.emit('gadget', { id: 'fusebox', beat: 'zap', x: p.x, z: p.z });
        for (const f of g.foesIn(p.x, p.z, 4)) arc(g, p.x, th.y + 1, p.z, f.x, f.y + f.h * 0.6, f.z);
        g.blast(p.x, p.z, 4, 'hero', g.base('device') * (n === 1 ? 0.45 : 0.22), { push: n === 1 ? 5 : 2, status: 'live', via: 'device' });
      }
      const since = n ? th.t - zaps[n - 1] : 1;
      th.node.door.rotation.y = lid.step(n ? -2.1 : 0, dt);
      th.node.box.rotation.z = Math.sin(th.t * 70) * 0.09 * Math.max(0, 1 - since * 4);
      th.node.spark.scale.setScalar(Math.max(0.01, 1 - since * 2.4) * (0.7 + 0.6 * Math.random()));
    },
    end: () => puff(g, 'smoke', p.x, 0.8, p.z, { power: 0.3 }),
  });
}

function wetfloor(g: Game): void {
  const p = ahead(g, 2.2);
  const slipped = new Map<Foe, number>();
  const flap = new Spring(-0.9, 300, 9);
  puff(g, 'splash', p.x, 0.2, p.z, { power: 0.6 });
  put(g, {
    model: M.WETFLOOR(), ...p, yaw: 0.3, life: 7, in: 0.16,
    step(th, dt) {
      const lean = flap.step(0, dt);
      th.node.front.rotation.x = -0.24 - lean * 0.3;
      th.node.back.rotation.x = 0.24 + lean * 0.3;
      th.node.sign.rotation.z = Math.sin(th.t * 24) * lean * 0.12;
      const k = easeOut(clamp(th.t / 0.45, 0, 1));
      th.node.pool.scale.set(k, 1, k);
      for (const f of g.foesIn(p.x, p.z, 2.5)) {
        const v = Math.hypot(f.vx, f.vz);
        g.afflict(f, 'damp', 1.5);
        if (v < 0.7 || !loose(f) || (slipped.get(f) ?? 0) > g.time) continue;
        slipped.set(f, g.time + 2.6);
        flap.kick(-6);
        const dx = f.vx / v;
        const dz = f.vz / v;
        g.hurtFoe(f, g.base('device') * 0.4, dx, dz, { via: 'device', push: 0, status: 'damp', daze: 1.5 });
        puff(g, 'splash', f.x, 0.2, f.z, { power: 0.5, dx, dz });
        if (f.dead) continue;
        shove(f, dx, dz, 1.6);
        tumble(g, f, 0.8);
      }
    },
  });
}

function rug(g: Game): void {
  const h = g.hero;
  const yaw = lane(g, M.RUG.l, M.RUG.w / 2);
  const o = { x: h.x, z: h.z };
  const dx = Math.sin(yaw);
  const dz = Math.cos(yaw);
  const len = clamp(g.land.ray(o.x, o.z, dx, dz, M.RUG.l) - 0.15, 1.5, M.RUG.l);
  // on a ramp it lies along the slope, held clear of whatever bulges in the middle
  const foot = g.land.heightAt(o.x, o.z);
  const rise = g.land.heightAt(o.x + dx * len, o.z + dz * len) - foot;
  let clear = 0;
  for (let i = 1; i < 12; i++) clear = Math.max(clear, g.land.heightAt(o.x + (dx * len * i) / 12, o.z + (dz * len * i) / 12) - foot - (rise * i) / 12);
  const LAY = 0.26;
  const PULL = 0.44;
  let pulled = false;
  put(g, {
    model: M.RUG_MODEL(), ...o, yaw, life: 0.76, in: 0, out: 0.12,
    step(th) {
      th.pitch = -Math.atan2(rise, len);
      th.y = foot + clear;
      const lay = easeOut(clamp(th.t / LAY, 0, 1));
      const pull = 1 - (1 - clamp((th.t - PULL) / (th.life - PULL), 0, 1)) ** 2;
      const k = Math.max(0.02, lay * (1 - pull));
      th.node.mat.scale.z = (len / M.RUG.l) * k;
      th.node.roll.position.set(0, 0.24, len * k);
      th.node.roll.rotation.x = -th.t * 26 * (pull ? -1 : lay < 1 ? 1 : 0);
      const fat = pull ? 0.5 + pull * 0.8 : 1.15 - lay * 0.8;
      th.node.roll.scale.set(1, fat, fat);
      th.node.roll.position.y = 0.24 * fat;
      if (pulled || th.t < PULL) return;
      pulled = true;
      let n = 0;
      for (const f of g.foesIn(o.x + dx * len * 0.5, o.z + dz * len * 0.5, len * 0.5 + 1)) {
        const rx = f.x - o.x;
        const rz = f.z - o.z;
        const along = rx * dx + rz * dz;
        const side = Math.abs(rx * dz - rz * dx);
        if (along < 0.2 || along > len + f.r || side > M.RUG.w / 2 + f.r) continue;
        n++;
        g.hurtFoe(f, g.base('device') * 0.7, -dx, -dz, { via: 'device', push: 0, daze: 1.2 });
        if (f.dead) continue;
        shove(f, -dx, -dz, Math.max(0, along - 1.3));
        tumble(g, f, 0.7);
        puff(g, 'dust', f.x, 0.2, f.z, { power: 0.4, dx: -dx, dz: -dz });
      }
      g.impact(n ? 0.4 : 0.12, -dx, -dz);
      g.bus.emit('gadget', { id: 'goodrug', beat: 'snap', x: o.x, z: o.z });
    },
    end: () => puff(g, 'dust', o.x + dx * 0.6, 0.2, o.z + dz * 0.6, { power: 0.5 }),
  });
}

function dummy(g: Game): void {
  const p = ahead(g, 1.8);
  const lean = new Spring(0, 90, 3.2);
  const tilt = new Spring(0, 90, 3.2);
  const hat = new Spring(0, 200, 7);
  let left = 1;
  const bait = lure(g, p, (share, dx, dz) => {
    // it takes about eight ordinary blows
    left -= Math.max(0.09, share * 1.1);
    lean.kick(dz * 7);
    tilt.kick(-dx * 7);
    hat.kick(5);
    th.rig.flash(1);
    puff(g, 'paper', p.x, 1.3, p.z, { dx, dz, power: 0.5 });
    if (left <= 0) th.finish();
  });
  const th = put(g, {
    model: M.DUMMY(), ...p, yaw: 0, life: 7, in: 0.22,
    step(me, dt) {
      bait.call(9);
      me.node.base.rotation.set(lean.step(0, dt), Math.sin(me.t * 1.3) * 0.25, tilt.step(0, dt));
      me.node.head.rotation.x = -0.3 - lean.x * 0.7;
      me.node.head.rotation.z = -tilt.x * 0.7;
      me.node.hat.position.y = 0.45 + Math.max(0, hat.step(0, dt)) * 0.35;
      me.node.hat.rotation.z = 0.14 + hat.x * 0.4;
    },
    end() {
      puff(g, 'paper', p.x, 1, p.z, { power: 1, n: 26 });
      g.fx.ring(p.x, p.z, 2.6, 0xf4ead0, 0.35);
      g.impact(0.4);
      g.bus.emit('gadget', { id: 'dummytenant', beat: 'burst', x: p.x, z: p.z });
      g.blast(p.x, p.z, 2.6, 'hero', g.base('device'), { push: 9, via: 'device' });
    },
    clean: () => bait.end(),
  });
  g.fx.ring(p.x, p.z, 3, OURS, 0.4);
}

function trolley(g: Game): void {
  const yaw = lane(g, 9, 0.7);
  const dx = Math.sin(yaw);
  const dz = Math.cos(yaw);
  const riders = new Map<Foe, number>();
  let crash = 0;
  put(g, {
    model: M.TROLLEY(), ...ahead(g, 0.7, yaw), yaw, life: 1.35, in: 0.08, out: 0.3,
    step(th, dt) {
      const v = 5 + 6 * easeOut(clamp(th.t / 0.35, 0, 1));
      const nx = th.x + dx * v * dt;
      const nz = th.z + dz * v * dt;
      const q = { x: nx, z: nz };
      g.land.collide(q, 0.5);
      const stuck = dist(q.x, q.z, nx, nz) > 0.05 || !g.land.sight(th.x, th.z, nx + dx * 0.4, nz + dz * 0.4);
      if (!stuck) {
        th.x = nx;
        th.z = nz;
        th.y = g.land.heightAt(nx, nz);
      }
      for (let i = 0; i < 4; i++) th.node[`w${i}` as 'w0'].rotation.x = th.t * v * 7;
      th.node.body.position.y = Math.abs(Math.sin(th.t * 31)) * 0.05;
      th.node.body.rotation.z = Math.sin(th.t * 23) * 0.05;
      th.node.set.rotation.x = -Math.min(0.12, th.t * 0.4);
      for (const f of g.foesIn(th.x + dx * 0.5, th.z + dz * 0.5, 1.1)) {
        if (!riders.has(f)) {
          riders.set(f, clamp((f.x - th.x) * dz - (f.z - th.z) * dx, -0.8, 0.8));
          g.hurtFoe(f, g.base('device') * 0.6, dx, dz, { via: 'device', push: 5, daze: 0.8 });
          puff(g, 'glass', f.x, 0.9, f.z, { dx, dz, power: 0.4 });
          g.impact(0.25, dx, dz);
          g.bus.emit('gadget', { id: 'teatrolley', beat: 'bump', x: f.x, z: f.z });
          if (!loose(f) || f.def.mass >= 4) crash = 1;
          else if (!f.dead) tumble(g, f, 0.4, 0.12);
        }
      }
      for (const [f, side] of riders) {
        if (f.dead || f.away || !loose(f) || f.def.mass >= 4) continue;
        const to = at(yaw, th.x, th.z, side, 0.6 + f.r);
        g.land.collide(to, f.r);
        f.x = ease(f.x, to.x, 0.03, dt);
        f.z = ease(f.z, to.z, 0.03, dt);
        f.kx = f.kz = 0;
        g.afflict(f, 'dizzy', 0.3);
      }
      if (stuck || crash) {
        crash = 1;
        th.finish();
      }
    },
    end(th) {
      const x = th.x + dx * 0.7;
      const z = th.z + dz * 0.7;
      puff(g, 'glass', x, 1, z, { dx, dz, power: 1, n: 22 });
      puff(g, 'chip', x, 0.6, z, { dx, dz, power: 0.7, n: 10 });
      g.fx.ring(x, z, 2.1, 0xf4ead0, 0.3);
      g.impact(crash ? 0.55 : 0.35, dx, dz);
      g.bus.emit('gadget', { id: 'teatrolley', beat: 'crash', x, z });
      g.blast(x, z, 2.1, 'hero', g.base('device') * (crash ? 1.3 : 0.8), { push: 7, via: 'device' });
    },
  });
}

// ───────────────────────────── off the books ─────────────────────────────

function samovar(g: Game): void {
  const p = ahead(g, 1.3);
  let next = 0.35;
  let aim = g.hero.aimYaw;
  const kick = new Spring(0, 320, 9);
  const lid = new Spring(0, 260, 7);
  put(g, {
    model: M.SAMOVAR(), ...p, yaw: 0, life: 8,
    step(th, dt) {
      const t = g.nearest(p.x, p.z, 7, (f) => f.awake && g.land.sight(p.x, p.z, f.x, f.z));
      if (t) aim = easeAngle(aim, yawOf(t.x - p.x, t.z - p.z), 0.07, dt);
      const urn = th.node.urn;
      urn.rotation.y = aim;
      const back = kick.step(0, dt);
      urn.rotation.x = back * 0.35;
      urn.scale.set(1 + back * 0.16, 1 - back * 0.2, 1 + back * 0.16);
      th.node.pot.position.y = 1.1 + Math.max(0, lid.step(0, dt)) * 0.35 + Math.abs(Math.sin(th.t * 37)) * 0.025;
      if ((next -= dt) > 0) return;
      if (!t) {
        next = 0.15;
        return;
      }
      next = 0.42;
      kick.kick(-7);
      lid.kick(4);
      const dx = Math.sin(aim);
      const dz = Math.cos(aim);
      const sx = p.x + dx * 0.75;
      const sz = p.z + dz * 0.75;
      g.fx.beam(sx, th.y + 0.72, sz, t.x, t.y + t.h * 0.55, t.z, 0xd8ecf4, 0.13, 0.13);
      g.fx.burst('steam', sx, th.y + 0.8, sz, { dx, dz, power: 0.3, n: 4 });
      g.bus.emit('gadget', { id: 'samovar', beat: 'squirt', x: sx, z: sz });
      g.fx.burst('splash', t.x, t.y + t.h * 0.55, t.z, { dx, dz, power: 0.4, n: 6 });
      // the jet splashes whoever is standing close
      for (const f of g.foesIn(t.x, t.z, 0.5)) g.hurtFoe(f, g.base('device') * (f === t ? 0.2 : 0.1), dx, dz, { via: 'device', push: 1.6, status: 'damp' });
    },
    end: () => puff(g, 'steam', p.x, 1.2, p.z, { power: 0.8, n: 14 }),
  });
}

function pigeons(g: Game): void {
  const h = g.hero;
  const yaw = lane(g, 9, 1.1);
  const dx = Math.sin(yaw);
  const dz = Math.cos(yaw);
  const far = Math.max(2, g.land.ray(h.x, h.z, dx, dz, 9.5) - 0.8);
  const from = { x: h.x, z: h.z };
  const OUT = 0.75;
  const BACK = 0.72;
  const hits = [new Set<Foe>(), new Set<Foe>()];
  puff(g, 'feather', h.x, 1.4, h.z, { dx, dz, power: 0.6 });
  put(g, {
    model: M.FLOCK(), ...from, yaw, life: OUT + BACK, in: 0.1, out: 0.1,
    step(th, dt) {
      const leg = th.t < OUT ? 0 : 1;
      const k = clamp(leg ? (th.t - OUT) / BACK : th.t / OUT, 0, 1);
      const tip = { x: from.x + dx * far, z: from.z + dz * far };
      if (leg) {
        const e = k * k * (1.6 - 0.6 * k);
        th.x = tip.x + (h.x - tip.x) * e;
        th.z = tip.z + (h.z - tip.z) * e;
        th.yaw = easeAngle(th.yaw, yawOf(h.x - tip.x, h.z - tip.z), 0.06, dt);
      } else {
        // hangs in the air for a moment, still a coat, then it's off
        const q = clamp((k - 0.12) / 0.88, 0, 1);
        const e = 1 - (1 - q) ** 1.9;
        th.x = from.x + dx * 0.9 + (tip.x - from.x - dx * 0.9) * e;
        th.z = from.z + dz * 0.9 + (tip.z - from.z - dz * 0.9) * e;
      }
      th.y = ease(th.y, g.land.heightAt(th.x, th.z), 0.05, dt);
      // a coat at either end, a flock in the middle
      const loosen = leg ? 1 - easeIn(k) : easeIn(k);
      M.FLOCK_AT.forEach((_, i) => {
        const n = th.node[`b${i}`];
        const a = i * 2.4 + th.t * 5;
        n.position.x += Math.sin(a) * 0.55 * loosen;
        n.position.y += Math.cos(a * 1.3) * 0.35 * loosen + 0.15;
        n.position.z += Math.cos(a) * 0.9 * loosen;
        n.scale.y = 0.35 + 0.95 * Math.sin(th.t * 38 + i * 1.9);
        n.rotation.set(-0.25, Math.sin(a) * 0.5 * loosen, Math.sin(a * 0.7) * 0.4 * loosen);
      });
      const vx = Math.sin(th.yaw);
      const vz = Math.cos(th.yaw);
      for (const f of g.foesIn(th.x, th.z, 1.15)) {
        if (hits[leg].has(f)) continue;
        hits[leg].add(f);
        g.hurtFoe(f, g.base('device') * 0.6, vx, vz, { via: 'device', push: 4 });
        g.fx.burst('feather', f.x, f.y + f.h * 0.6, f.z, { dx: vx, dz: vz, power: 0.6 });
        g.impact(0.2, vx, vz);
        g.bus.emit('gadget', { id: 'pigeoncoat', beat: 'flap', x: f.x, z: f.z });
      }
    },
    end: () => puff(g, 'feather', h.x, 1.4, h.z, { power: 0.5, n: 10 }),
  });
}

function standardlamp(g: Game): void {
  const p = ahead(g, 1.5);
  const R = M.LAMP_R;
  const SOFT = 0.65;
  const shown = new Set<Foe>();
  const light = g.stage.addLamp(p.x, g.land.heightAt(p.x, p.z) + 2.1, p.z, R + 2.4, 0xffb060);
  light.on = 0;
  const cord = new Spring(0.9, 40, 1.6);
  put(g, {
    model: M.STANDARDLAMP(), ...p, life: 10,
    step(th, dt) {
      // a click, a hum, then on
      const on = th.t > 0.22 && !(th.t > 0.3 && th.t < 0.36);
      light.on = ease(light.on, on ? 1.5 : 0, 0.05, dt) * clamp((th.life - th.t) / 0.3, 0, 1);
      th.node.cord.rotation.z = cord.step(0, dt);
      th.node.lace.scale.setScalar(easeOut(clamp((th.t - 0.22) / 0.35, 0.001, 1)));
      th.node.lace.rotation.y = th.t * 0.06;
      th.node.shade.rotation.z = Math.sin(th.t * 2) * 0.03;
      if (!on) return;
      for (const f of g.foesIn(p.x, p.z, R - 0.2)) {
        if (!shown.has(f)) {
          shown.add(f);
          f.bite *= SOFT;
          g.fx.beam(p.x, th.y + 2, p.z, f.x, f.y + f.h * 0.8, f.z, 0xffd9a0, 0.18, 0.1);
        }
        g.afflict(f, 'rusty', 0.35);
      }
      for (const f of shown)
        if (f.dead || dist(f.x, f.z, p.x, p.z) > R + f.r) {
          shown.delete(f);
          f.bite /= SOFT;
        }
    },
    clean() {
      g.stage.lamps.delete(light);
      for (const f of shown) f.bite /= SOFT;
      shown.clear();
    },
  });
}

function washline(g: Game): false | void {
  const h = g.hero;
  const near = g.foesIn(h.x, h.z, 8.5).filter((f) => g.land.sight(h.x, h.z, f.x, f.z));
  if (near.length < 2) return no(g);
  // string them up in the order that uses least line
  let on: Foe[] = [near.reduce((a, b) => (dist(a.x, a.z, h.x, h.z) < dist(b.x, b.z, h.x, h.z) ? a : b))];
  while (on.length < M.LINES + 1) {
    const last = on[on.length - 1];
    const next = near.filter((f) => !on.includes(f)).sort((a, b) => dist(a.x, a.z, last.x, last.z) - dist(b.x, b.z, last.x, last.z))[0];
    if (!next) break;
    on.push(next);
  }
  for (const f of on) {
    g.hurtFoe(f, g.base('device') * 0.25, 0, 0, { via: 'device', push: 0 });
    g.fx.burst('splash', f.x, f.y + f.h, f.z, { power: 0.3 });
  }
  const off = g.bus.on('hit', (e) => {
    if (e.via === 'implant' || !on.includes(e.foe)) return;
    for (const f of on) if (f !== e.foe) extra(g, f, Math.min(e.amount, e.foe.hpMax) * 0.45, e.dx, e.dz);
    snap.kick(5);
  });
  const snap = new Spring(1, 160, 6);
  put(g, {
    model: M.WASHLINE(), x: h.x, z: h.z, life: 7, in: 0, out: 0.12,
    step(th, dt) {
      on = on.filter((f) => !f.dead);
      if (on.length < 2) th.finish();
      th.x = on[0]?.x ?? th.x;
      th.z = on[0]?.z ?? th.z;
      const s = snap.step(0, dt);
      const out = easeOut(clamp(th.t / 0.25, 0, 1));
      for (let i = 0; i < M.LINES; i++) {
        const a = on[i];
        const b = on[i + 1];
        const parts = [th.node[`line${i}`], th.node[`wash${i}0`], th.node[`wash${i}1`]];
        if (!a || !b) {
          for (const q of parts) q.scale.setScalar(0.001);
          continue;
        }
        const d = dist(a.x, a.z, b.x, b.z) || 0.01;
        const ya = a.y + Math.min(2.1, a.h + 0.35);
        const yb = b.y + Math.min(2.1, b.h + 0.35);
        const yaw = yawOf(b.x - a.x, b.z - a.z);
        const pitch = -Math.atan2(yb - ya, d);
        parts.forEach((q, j) => {
          const k = j === 0 ? 0.5 : j === 1 ? 0.32 : 0.68;
          q.rotation.order = 'YXZ';
          q.position.set(a.x + (b.x - a.x) * k * out - th.x, ya + (yb - ya) * k + (j ? s * 0.1 - 0.05 : s * 0.05) - th.y, a.z + (b.z - a.z) * k * out - th.z);
          q.rotation.set(pitch, yaw, j ? Math.sin(th.t * 5 + i * 2 + j) * 0.22 + s * 0.8 : 0);
          // washing bunches up when they bunch up
          q.scale.set(1, 1, j ? clamp(d / 1.4, 0.35, 1.25) : d * out);
        });
        // it isn't a long line
        if (d > 3.4) for (const [f, sx] of [[a, 1], [b, -1]] as const) if (loose(f) && !f.away) {
          const pull = Math.min(6, (d - 3.4) * 5) * sx / Math.max(1, f.def.mass);
          f.kx += ((b.x - a.x) / d) * pull * dt * 9;
          f.kz += ((b.z - a.z) / d) * pull * dt * 9;
        }
      }
    },
    end() {
      for (const f of on) g.fx.burst('paper', f.x, f.y + f.h, f.z, { power: 0.3, n: 5, color: 0xf0a0b4 });
    },
    clean: off,
  });
}

function door(g: Game): void {
  const yaw = g.hero.aimYaw;
  const p = ahead(g, 1.25, yaw, 0.35);
  const nx = Math.sin(yaw);
  const nz = Math.cos(yaw);
  const W = 1.15;
  const leaf = new Spring(0, 120, 7);
  let shut = 0;
  const slam = () => {
    shut = 0.75;
    leaf.kick(-26);
    const c = at(yaw, p.x, p.z, 0, 0.8);
    let n = 0;
    for (const f of g.foesIn(c.x, c.z, 1.25)) {
      if ((f.x - p.x) * nx + (f.z - p.z) * nz < -0.1) continue;
      n++;
      g.hurtFoe(f, g.base('device') * 0.6, nx, nz, { via: 'device', push: 11, daze: 0.6 });
    }
    puff(g, 'dust', c.x, 0.4, c.z, { dx: nx, dz: nz, power: 0.5 });
    g.impact(n ? 0.4 : 0.15, nx, nz);
    g.bus.emit('gadget', { id: 'frontdoor', beat: 'slam', x: c.x, z: c.z });
  };
  put(g, {
    model: M.DOOR(), ...p, yaw, life: 8, in: 0.14,
    step(th, dt) {
      if (th.t - dt <= 0.1 && th.t > 0.1) slam();
      shut -= dt;
      th.node.leaf.rotation.y = Math.min(0, leaf.step(0, dt));
      th.node.frame.rotation.x = leaf.x * 0.02;
      for (const f of g.foes) {
        if (f.dead || f.away || !loose(f)) continue;
        const rx = f.x - p.x;
        const rz = f.z - p.z;
        const n = rx * nx + rz * nz;
        const s = rx * nz - rz * nx;
        const gap = f.r + 0.2 - Math.abs(n);
        if (Math.abs(s) > W + f.r * 0.5 || gap < -0.12) continue;
        if (gap > 0) {
          const k = (n < 0 ? -1 : 1) * gap;
          f.x += nx * k;
          f.z += nz * k;
        }
        if (n > 0 && shut <= 0) slam();
      }
      for (const s of g.shots) {
        // anything that would pass through the doorway; real lobs go over the top
        if (s.from !== 'foe' || s.dead || over(g, s) > 2.2) continue;
        const n = (s.x - p.x) * nx + (s.z - p.z) * nz;
        const v = s.vx * nx + s.vz * nz;
        const side = (s.x - p.x) * nz - (s.z - p.z) * nx;
        if (v >= 0 || n < -0.3 || n + v * dt * 2 > 0.35 || Math.abs(side) > W + 0.1) continue;
        // return to sender
        s.dead = true;
        s.splash = 0;
        th.rig.flash(0.6);
        leaf.kick(-3);
        const speed = Math.max(12, Math.hypot(s.vx, s.vz) * 1.3);
        const to = s.owner && !s.owner.dead ? yawOf(s.owner.x - s.x, s.owner.z - s.z) : yaw;
        g.shoot({ from: 'hero', via: 'device', x: s.x + nx * 0.5, z: s.z + nz * 0.5, y: g.land.heightAt(s.x + nx * 0.5, s.z + nz * 0.5) + 1.2, vx: Math.sin(to) * speed, vz: Math.cos(to) * speed, dmg: g.base('device') * 0.8, homing: 1, push: 5, life: 1.2, r: 0.3, object: M.ENVELOPE(g.stage) });
        puff(g, 'paper', s.x, 1.2, s.z, { dx: nx, dz: nz, power: 0.4 });
      }
    },
  });
}

function gramophone(g: Game): void {
  const p = ahead(g, 2);
  const R = 6;
  const BEAT = 0.42;
  const band = new Map<Foe, () => void>();
  const blare = new Spring(0, 240, 8);
  let beat = 0;
  put(g, {
    model: M.GRAMOPHONE(), ...p, yaw: 0.5, life: 6,
    step(th, dt) {
      const run = clamp((th.life - th.t) / 0.7, 0, 1);
      if (th.t >= beat * BEAT) {
        beat++;
        blare.kick(5);
        g.bus.emit('gadget', { id: 'gramophone', beat: beat % 2 ? 'oom' : 'pah', x: p.x, z: p.z });
        if (beat % 2) g.fx.ring(p.x, p.z, 1.2 + (beat % 4) * 0.5, 0xf0b8c4, 0.4);
        puff(g, 'star', p.x, 1.9, p.z, { n: 2, power: 0.3, color: beat % 2 ? 0xf0b8c4 : 0xffd27a });
      }
      const b = blare.step(0, dt);
      th.node.horn.scale.setScalar(1 + b * 0.35);
      th.node.horn.rotation.y = Math.sin(th.t * 1.4) * 0.5;
      th.node.disc.rotation.y = -th.t * 6;
      th.node.crank.rotation.x = th.t * 9 * run;
      th.node.box.scale.y = 1 - b * 0.12;
      for (const f of g.foesIn(p.x, p.z, R)) {
        if (band.has(f) || !loose(f)) continue;
        f.awake = true;
        // a moment's confusion drops whatever it was winding up to do
        g.afflict(f, 'dizzy', 0.15);
        const place = 1.9 + (band.size % 3) * 0.85 + f.r;
        band.set(f, possess(f, () => (q) => {
          const rx = q.x - p.x;
          const rz = q.z - p.z;
          const d = Math.hypot(rx, rz) || 0.01;
          const step = 0.55 + 0.75 * Math.abs(Math.sin((th.t / BEAT) * Math.PI));
          const v = 2.7 * step;
          const inn = clamp((place - d) * 1.6, -2.4, 2.4);
          q.state = 'idle';
          q.tell = 0;
          q.wx = (rz / d) * v + (rx / d) * inn;
          q.wz = (-rx / d) * v + (rz / d) * inn;
          q.yaw = easeAngle(q.yaw, yawOf(rz, -rx), 0.08, 0.0167);
        }));
      }
    },
    end: () => puff(g, 'spark', p.x, 1.4, p.z, { power: 0.4 }),
    clean() {
      band.forEach((back) => back());
      band.clear();
    },
  });
}

// ───────────────────────────── one of one ─────────────────────────────

function liftcall(g: Game): void {
  const h = g.hero;
  const R = 2.1;
  // it goes where the most staff are standing
  let spot = ahead(g, 4, h.aimYaw, 1);
  let best = 0;
  for (const f of g.foesIn(h.x, h.z, 8.5)) {
    if (!g.land.sight(h.x, h.z, f.x, f.z)) continue;
    const n = g.foesIn(f.x, f.z, R * 0.8).length - dist(f.x, f.z, h.x, h.z) * 0.03;
    if (n > best) {
      best = n;
      spot = { x: f.x, z: f.z };
    }
  }
  const FALL = 0.85;
  const UP = 2.35;
  const mark: Telegraph = g.fx.circle(spot.x, spot.z, R, OURS);
  const flat = new Spring(0, 220, 8);
  let down = false;
  put(g, {
    model: M.CABIN(), ...spot, life: 2.9, in: 0, out: 0,
    step(th, dt) {
      const floor = g.land.heightAt(spot.x, spot.z);
      mark.set(clamp(th.t / FALL, 0, 1));
      const k = clamp((th.t - FALL + 0.3) / 0.3, 0, 1);
      const up = clamp((th.t - UP) / 0.5, 0, 1);
      th.y = floor + 17 * (1 - k * k) + up * up * 18;
      if (up <= 0 && th.t > UP - 0.12) th.y = floor - 0.05;
      const s = flat.step(0, dt);
      th.node.cabin.scale.set(1 + s * 0.12, 1 - s * 0.16, 1 + s * 0.12);
      th.node.cabin.rotation.z = s * 0.06;
      if (down || th.t < FALL) return;
      down = true;
      mark.end();
      flat.kick(16);
      puff(g, 'dust', spot.x, 0.2, spot.z, { power: 1, n: 20 });
      puff(g, 'chip', spot.x, 0.4, spot.z, { power: 0.9, n: 12 });
      g.fx.ring(spot.x, spot.z, R + 0.6, 0xffe0a0, 0.4);
      g.fx.mark('scratch', spot.x, spot.z, R);
      g.impact(0.75);
      g.bus.emit('gadget', { id: 'callbutton', beat: 'land', x: spot.x, z: spot.z });
      g.blast(spot.x, spot.z, R, 'hero', g.base('device') * 2.8, { push: 8, via: 'device' });
      for (const f of g.foesIn(spot.x, spot.z, R)) if (f.def.role !== 'boss') g.afflict(f, 'dizzy', 1);
    },
    clean: () => !down && mark.end(),
  });
}

function posttube(g: Game): void {
  const h = g.hero;
  const p = ahead(g, 1.3);
  const food = g.nearest(p.x, p.z, 6.5, (f) => loose(f) && f.def.mass <= 3 && g.land.sight(p.x, p.z, f.x, f.z));
  const IN = 0.34;
  const FIRE = 0.95;
  const from = food && { x: food.x, z: food.z };
  const size = food?.view.object.scale.x ?? 1;
  let yaw = food ? yawOf(food.x - p.x, food.z - p.z) : h.aimYaw;
  let state: 0 | 1 | 2 = 0;
  const kick = new Spring(0, 260, 8);
  /** The simulation settles heights every step; this undoes it. */
  const hold = (f: Foe, y: number) => (f.y = y + (y - g.land.heightAt(f.x, f.z)) * 0.4);
  const show = () => {
    if (!food) return;
    food.view.object.visible = true;
    food.view.object.scale.setScalar(size);
  };
  if (food) food.away = true;
  put(g, {
    model: M.POSTTUBE(), ...p, yaw: 0, life: 1.9, in: 0.12,
    step(th, dt) {
      const mouth = at(yaw, th.x, th.z, 0, 0.75);
      const k = clamp(th.t / IN, 0, 1);
      if (state === 0) {
        if (food && from) {
          g.afflict(food, 'dizzy', 0.4);
          const e = easeIn(k);
          food.x = from.x + (mouth.x - from.x) * e;
          food.z = from.z + (mouth.z - from.z) * e;
          food.yaw += dt * 14;
          hold(food, th.y + 1.1 * e);
          food.view.object.scale.set(size * (1 - e * 0.75), size * (1 - e * 0.4), size * (1 - e * 0.75));
          if (th.t > 0.05 && k < 1 && Math.random() < 0.5) puff(g, 'dust', food.x, 0.5, food.z, { dx: -Math.sin(yaw), dz: -Math.cos(yaw), power: 0.3, n: 2 });
        }
        if (k >= 1) {
          state = 1;
          kick.kick(10);
          if (food) food.view.object.visible = false;
          puff(g, 'dust', mouth.x, 1.4, mouth.z, { power: 0.3 });
        }
      } else if (state === 1) {
        if (food) {
          g.afflict(food, 'dizzy', 0.4);
          food.x = th.x;
          food.z = th.z;
        }
        // turn toward whoever would mind most
        const t = g.nearest(p.x, p.z, 9, (f) => f !== food && g.land.sight(p.x, p.z, f.x, f.z));
        yaw = easeAngle(yaw, t ? yawOf(t.x - p.x, t.z - p.z) : h.aimYaw, 0.09, dt);
        if (th.t >= FIRE) {
          state = 2;
          kick.kick(-22);
          fire(mouth);
        }
      }
      const s = kick.step(0, dt);
      const q = clamp((th.t - IN) / (FIRE - IN), 0, 1);
      th.node.pipe.rotation.y = yaw;
      th.node.pipe.rotation.x = s * 0.3;
      th.node.pipe.rotation.z = state === 1 ? Math.sin(th.t * 60) * 0.05 : 0;
      th.node.mouth.scale.set(1 + s * 0.3, 1 + s * 0.3, 1 - s * 0.2);
      // the lump goes down, thinks about it, and comes back up
      const y = 1 - Math.sin(q * Math.PI);
      th.node.lump.position.y = 0.3 + y * 0.75;
      th.node.lump.scale.setScalar(state === 1 ? 1 : 0.01);
    },
    clean() {
      if (state < 2 && food) {
        show();
        food.away = false;
      }
    },
  });

  function fire(m: { x: number; z: number }): void {
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    g.impact(0.5, dx, dz);
    g.bus.emit('gadget', { id: 'posttube', beat: 'fire', x: m.x, z: m.z });
    puff(g, 'smoke', m.x, 1.4, m.z, { dx, dz, power: 0.6 });
    puff(g, 'paper', m.x, 1.4, m.z, { dx, dz, power: 0.6 });
    const dmg = g.base('device');
    if (!food) {
      g.shoot({ from: 'hero', via: 'device', x: m.x, z: m.z, y: g.land.heightAt(m.x, m.z) + 1.3, vx: dx * 20, vz: dz * 20, dmg: dmg * 1.8, pierce: 9, bounce: 1, push: 9, life: 0.8, r: 0.35, object: M.CANISTER(g.stage) });
      return;
    }
    show();
    const hit = new Set<Foe>([food]);
    let live = true;
    let t = 0;
    const land = (wall: boolean) => {
      live = false;
      food.away = false;
      food.view.object.rotation.x = 0;
      puff(g, 'dust', food.x, 0.3, food.z, { dx, dz, power: 0.8 });
      g.hurtFoe(food, dmg * (wall ? 2.6 : 2), dx, dz, { via: 'device', push: wall ? 0 : 5, daze: 1.6 });
      g.impact(wall ? 0.5 : 0.35, dx, dz);
      g.bus.emit('gadget', { id: 'posttube', beat: 'thud', x: food.x, z: food.z });
    };
    food.x = m.x;
    food.z = m.z;
    food.yaw = yaw;
    play(g, 0.55, (k, dt) => {
      if (!live) return;
      t += dt;
      g.afflict(food, 'dizzy', 0.4);
      const nx = food.x + dx * 19 * dt;
      const nz = food.z + dz * 19 * dt;
      food.view.object.rotation.x = t * 17;
      if (!g.land.sight(food.x, food.z, nx + dx * food.r, nz + dz * food.r)) return land(true);
      food.x = nx;
      food.z = nz;
      hold(food, g.land.heightAt(nx, nz) + 1.2 * (1 - k * k));
      for (const f of g.foesIn(nx, nz, food.r + 0.35)) {
        if (hit.has(f)) continue;
        hit.add(f);
        g.hurtFoe(f, dmg * 1.2, dx, dz, { via: 'device', push: 9, daze: 0.6 });
        g.impact(0.35, dx, dz);
        g.bus.emit('gadget', { id: 'posttube', beat: 'bump', x: f.x, z: f.z });
        if (f.def.mass > 3) return land(true);
      }
      if (k >= 1) land(false);
    }, () => {
      food.away = false;
      food.view.object.rotation.x = 0;
    });
  }
}

function polisher(g: Game): void {
  const h = g.hero;
  let a = h.aimYaw;
  const last = new Map<Foe, number>();
  const jolt = new Spring(0, 200, 7);
  put(g, {
    model: M.POLISHER(), ...ahead(g, 0.8), yaw: a, life: 7,
    step(th, dt) {
      const r = 0.8 + 1.5 * easeOut(clamp(th.t / 0.5, 0, 1));
      a += 6.4 * dt;
      const q = { x: h.x + Math.sin(a) * r, z: h.z + Math.cos(a) * r };
      g.land.collide(q, 0.45);
      th.x = q.x;
      th.z = q.z;
      th.y = g.land.heightAt(q.x, q.z);
      th.yaw = a + Math.PI / 2;
      const j = jolt.step(0, dt);
      th.node.pad.rotation.y = th.t * 22;
      th.node.base.position.y = Math.abs(Math.sin(th.t * 34)) * 0.03 + Math.abs(j) * 0.1;
      th.node.base.rotation.z = -0.13 + j * 0.2;
      // nobody is holding the handle
      th.node.stick.rotation.x = -0.55 + Math.sin(th.t * 13) * 0.2 + j * 0.4;
      th.node.stick.rotation.z = 0.35 + Math.sin(th.t * 9) * 0.25;
      th.node.flex.rotation.y = Math.sin(th.t * 7) * 0.6;
      const vx = Math.cos(a);
      const vz = -Math.sin(a);
      for (const f of g.foesIn(q.x, q.z, 0.62)) {
        if ((last.get(f) ?? 0) > g.time) continue;
        last.set(f, g.time + 0.45);
        jolt.kick(6);
        const [ox, oz] = away(f, h.x, h.z);
        const dx = vx * 0.6 + ox * 0.4;
        const dz = vz * 0.6 + oz * 0.4;
        g.hurtFoe(f, g.base('device') * 0.4, dx, dz, { via: 'device', push: 4 });
        puff(g, 'dust', f.x, 0.3, f.z, { dx, dz, power: 0.4 });
        g.impact(0.16, dx, dz);
        g.bus.emit('gadget', { id: 'polisher', beat: 'bump', x: f.x, z: f.z });
      }
    },
  });
}

// ───────────────────────────── the list ─────────────────────────────

export const DEVICES: ItemDef[] = [
  {
    id: 'fusebox', slot: 'device', name: 'Spare fuse box', grade: 'issue', blurb: 'Opens once. Then it is everybody’s problem.',
    device: { cd: 12, use: fusebox }, model: M.CHARMS.fusebox,
    trait: { text: 'Shocks everything within 4 m three times and leaves it live.' },
  },
  {
    id: 'wetfloor', slot: 'device', name: 'Wet-floor sign', grade: 'issue', blurb: 'The floor was dry. The sign takes care of that.',
    device: { cd: 14, use: wetfloor }, model: M.CHARMS.wetfloor,
    trait: { text: 'For 7 s, staff who walk within 2.5 m of it slip, stay down for 1.5 s and come up damp.' },
  },
  {
    id: 'goodrug', slot: 'device', name: 'The good rug', grade: 'issue', blurb: 'For guests. Not for standing on.',
    device: { cd: 9, use: rug }, model: M.CHARMS.rug,
    trait: { text: 'Rolls out 6 m, then comes back with everyone on it, dizzy for 1.2 s.' },
  },
  {
    id: 'dummytenant', slot: 'device', name: 'Dummy tenant', grade: 'issue', blurb: 'Pays on the first. Has never once complained.',
    device: { cd: 20, use: dummy }, model: M.CHARMS.dummy,
    trait: { text: 'Staff within 9 m attack it instead of you for up to 7 s. Then its stuffing goes off, 2.6 m wide.' },
  },
  {
    id: 'teatrolley', slot: 'device', name: 'Tea trolley', grade: 'issue', blurb: 'Eleven o’clock, whether you like it or not.',
    device: { cd: 9, use: trolley }, model: M.CHARMS.trolley,
    trait: { text: 'Charges 14 m, taking anyone in the way along, and smashes into whatever stops it for double.' },
  },
  {
    id: 'samovar', slot: 'device', name: 'Samovar', grade: 'offbook', blurb: 'Holds nine litres and a grudge.',
    device: { cd: 21, use: samovar }, model: M.CHARMS.samovar,
    trait: { text: 'For 8 s it squirts scalding water at the nearest foe within 7 m, twice a second. Damp.' },
  },
  {
    id: 'pigeoncoat', slot: 'device', name: 'Coat of pigeons', grade: 'offbook', blurb: 'It fits. It would rather not.',
    device: { cd: 8, use: pigeons }, model: M.CHARMS.flock,
    trait: { text: 'Flies 9 m out and back to you, hitting everything both ways.' },
  },
  {
    id: 'standardlamp', slot: 'device', name: 'Standard lamp', grade: 'offbook', blurb: 'Everyone looks worse under it.',
    device: { cd: 20, use: standardlamp }, model: M.CHARMS.standardlamp,
    trait: { text: 'For 10 s, staff within 4.6 m of it take 30% more damage and do 35% less.' },
  },
  {
    id: 'washingline', slot: 'device', name: 'Washing line', grade: 'offbook', blurb: 'Whites, coloureds, staff.',
    device: { cd: 17, use: washline }, model: M.CHARMS.washline,
    trait: { text: 'Pegs up to 5 foes together for 7 s. Hurt one and the others take 45% of it.' },
  },
  {
    id: 'frontdoor', slot: 'device', name: 'Somebody’s front door', grade: 'offbook', from: 2, blurb: 'No callers. No circulars. No exceptions.',
    device: { cd: 16, use: door }, model: M.CHARMS.door,
    trait: { text: 'Stands for 8 s: opens in the face of anyone who tries it, and sends back anything thrown at it.' },
  },
  {
    id: 'gramophone', slot: 'device', name: 'Gramophone, marches only', grade: 'offbook', from: 2, blurb: 'One record. Both sides are the same side.',
    device: { cd: 25, use: gramophone }, model: M.CHARMS.gramophone,
    trait: { text: 'Staff within 6 m march round it for 6 s and can’t do anything else.' },
  },
  {
    id: 'callbutton', slot: 'device', name: 'Lift call button', grade: 'oneoff', blurb: 'Press once. It is already on its way.',
    device: { cd: 16, use: liftcall }, model: M.CHARMS.liftcall,
    trait: { text: 'Drops a lift cabin where the crowd is thickest: 280% gadget damage, 2.1 m wide.' },
  },
  {
    id: 'posttube', slot: 'device', name: 'Pneumatic post', grade: 'oneoff', from: 2, blurb: 'Insufficient postage is not its concern.',
    device: { cd: 13, use: posttube }, model: M.CHARMS.posttube,
    trait: { text: 'Swallows one foe and fires it through the rest: 200% gadget damage to it, 120% to them.' },
  },
  {
    id: 'polisher', slot: 'device', name: 'Unattended floor polisher', grade: 'oneoff', from: 2, blurb: 'Reported stolen, twice, by itself.',
    device: { cd: 19, use: polisher }, model: M.CHARMS.polisher,
    trait: { text: 'Goes round you for 7 s at 2.3 m, hitting shins for 40% gadget damage a time.' },
  },
];
