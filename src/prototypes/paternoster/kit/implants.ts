/**
 * Things soldered into kit: parts, habits and clauses. Each has three tiers. A third are plain numbers; the rest do
 * something. `heavy` ones change how you play. They are meant to be found together:
 *
 *   Live wire    loose wire, wet wiring*, ring main        + fuse box, washing line
 *   Damp         slow leak, burst pipe, boil over, wet wiring*   + samovar, wet-floor sign
 *   Bruiser      counterweight, longer handle, stairwell echo, demolition permit*, scrapyard magnet   + good rug
 *   Gunner       greased feed, offcuts, pass it on*, idle hands*, exact change
 *   Dodger       oiled castors, floor polish, burst pipe, coat left behind*, overtime clause
 *   Gadgeteer    fresh cells, piecework, clerical error*, bigger bulb   + any three gadgets
 *   Soup tank    thicker stock, spare spine, pipe lagging, skin on the soup*, boil over, anti-climb strip, second fuse*
 *   Lamp         bigger bulb, main beam*, interview light   + standard lamp
 *   Anyone       overclock, grievance procedure, low battery, final notice*
 *
 * Rules: what an implant does counts as 'implant' damage, which sets off nothing else, and everything that can chain has
 * a cap and a cooldown. Kit is rebuilt whenever something is worn, which throws away the counters kept in closures here;
 * that is harmless. The ones where it wouldn't be (skin, second fuse) remember through memo().
 */
import { clamp, dist, ease, Spring, yawOf } from '../core/math';
import type { Foe, Game, HitInfo, ImplantDef, Slot } from '../core/types';
import { type Bath, noBath } from './backs-odd';
import { COAT, PLATES, PUDDLE, RIVET } from './gadget-models';
import { arc, extra, loose, lure, memo, play, puff, put, shove, tumble, type Thing } from './yard';

/** The value for this tier. */
const by =
  (...v: [number, number, number]) =>
  (t: number): number =>
    v[clamp(t, 1, 3) - 1];
const pc = (v: number): string => `${Math.round(v * 100)}%`;
const toward = (f: { x: number; z: number }, x: number, z: number): [number, number] => {
  const d = dist(f.x, f.z, x, z) || 1;
  return [(f.x - x) / d, (f.z - z) / d];
};
const mid = (f: Foe): number => f.y + f.h * 0.6;
/** Staff nearest to one of their own. */
const around = (g: Game, f: Foe, r: number, ok?: (q: Foe) => boolean): Foe[] =>
  g.foesIn(f.x, f.z, r).filter((q) => q !== f && (!ok || ok(q))).sort((a, b) => dist(a.x, a.z, f.x, f.z) - dist(b.x, b.z, f.x, f.z));
/** More damage under some condition, worked out per hit. */
const more = (k: (g: Game, h: HitInfo) => number) => ({
  hit(g: Game, h: HitInfo) {
    if (!h.killed) extra(g, h.foe, h.amount * k(g, h), h.dx, h.dz);
  },
});

// ───────────────────────────── plain numbers ─────────────────────────────

const plain: ImplantDef[] = (() => {
  const a = by(0.15, 0.25, 0.35);
  const b = by(0.1, 0.18, 0.25);
  const c = by(0.08, 0.14, 0.2);
  const d = by(0.1, 0.18, 0.26);
  const e = by(0.05, 0.09, 0.13);
  const f = by(0.1, 0.16, 0.22);
  const f2 = by(0.15, 0.25, 0.35);
  const g = by(0.12, 0.2, 0.3);
  const h = by(0.08, 0.14, 0.2);
  const i = by(0.04, 0.06, 0.08);
  const j = by(0.12, 0.2, 0.3);
  const j2 = by(0.08, 0.14, 0.2);
  return [
    { id: 'counterweight', name: 'Counterweight', slots: ['tool', 'arm'], text: (t) => `+${pc(a(t))} finisher damage.`, mods: (t) => ({ finisherDmg: a(t) }) },
    { id: 'overclock', name: 'Overclock', slots: ['tool'], text: (t) => `Swing ${pc(b(t))} faster.`, mods: (t) => ({ toolSpeed: b(t) }) },
    { id: 'longhandle', name: 'Longer handle', slots: ['tool', 'arm'], text: (t) => `+${pc(c(t))} reach and +${pc(d(t))} push.`, mods: (t) => ({ reach: c(t), push: d(t) }) },
    { id: 'sparespine', name: 'Spare spine', slots: ['back', 'legs'], text: (t) => `+${pc(d(t))} health.`, mods: (t) => ({ hp: d(t) }) },
    { id: 'lagging', name: 'Pipe lagging', slots: ['back', 'head', 'arm'], text: (t) => `Take ${pc(e(t))} less damage.`, mods: (t) => ({ guard: e(t) }) },
    { id: 'greasedfeed', name: 'Greased feed', slots: ['gun'], text: (t) => `Shoot ${pc(f(t))} faster and carry ${pc(f2(t))} more rounds.`, mods: (t) => ({ gunSpeed: f(t), ammo: f2(t) }) },
    { id: 'freshcells', name: 'Fresh cells', slots: ['device', 'head'], text: (t) => `Gadgets recharge ${pc(g(t))} faster.`, mods: (t) => ({ deviceCd: g(t) }) },
    { id: 'thickerstock', name: 'Thicker stock', slots: ['back'], text: (t) => `Soup heals ${pc(a(t))} more and is ready ${pc(h(t))} sooner.`, mods: (t) => ({ soupHeal: a(t), soupCd: h(t) }) },
    { id: 'oiledcastors', name: 'Oiled castors', slots: ['legs'], text: (t) => `Dodge comes back ${pc(a(t))} faster. Walk ${pc(i(t))} faster.`, mods: (t) => ({ dodgeCd: a(t), speed: i(t) }) },
    { id: 'biggerbulb', name: 'Bigger bulb', slots: ['head', 'device'], text: (t) => `Lamp reaches ${pc(j(t))} further. Gadgets do ${pc(j2(t))} more damage.`, mods: (t) => ({ lamp: j(t), deviceDmg: j2(t) }) },
  ] satisfies ImplantDef[];
})();

// ───────────────────────────── wiring and plumbing ─────────────────────────────

const looseN = by(6, 5, 4);
const looseD = by(0.5, 0.7, 0.9);
const loosewire: ImplantDef = {
  id: 'loosewire', name: 'Loose wire', slots: ['tool', 'gun'],
  text: (t) => `Every ${looseN(t)}th hit shocks for ${pc(looseD(t))} tool damage and leaves the foe live.`,
  hooks(t) {
    let n = 0;
    return {
      hit(g, h) {
        if (++n < looseN(t)) return;
        n = 0;
        g.afflict(h.foe, 'live', 3.5);
        extra(g, h.foe, g.base() * looseD(t), h.dx, h.dz);
        const H = g.hero;
        arc(g, H.x, H.y + 1.2, H.z, h.foe.x, mid(h.foe), h.foe.z);
      },
    };
  },
};

const wetN = by(3, 4, 5);
const wetD = by(0.5, 0.65, 0.8);
const wetwiring: ImplantDef = {
  id: 'wetwiring', name: 'Wet wiring', slots: ['gun', 'device'], heavy: true,
  text: (t) => `Hits on a damp foe jump to ${wetN(t)} other damp foes within 5 m for ${pc(wetD(t))}, up to 4 times a second.`,
  hooks(t) {
    let at = -1;
    return {
      hit(g, h) {
        if (g.time < at || h.foe.status.damp <= 0) return;
        const to = around(g, h.foe, 5, (q) => q.status.damp > 0).slice(0, wetN(t));
        if (!to.length) return;
        at = g.time + 0.25;
        for (const q of to) {
          const [dx, dz] = toward(q, h.foe.x, h.foe.z);
          arc(g, h.foe.x, mid(h.foe), h.foe.z, q.x, mid(q), q.z);
          extra(g, q, Math.min(h.amount, g.base() * 4) * wetD(t), dx, dz);
        }
      },
    };
  },
};

const ringN = by(2, 3, 4);
const ringD = by(0.6, 0.8, 1);
const ringmain: ImplantDef = {
  id: 'ringmain', name: 'Ring main', slots: ['arm', 'device'],
  text: (t) => `When a live foe breaks, ${ringN(t)} others within 5 m take ${pc(ringD(t))} tool damage and go live.`,
  hooks: (t) => ({
    kill(g, foe, h) {
      if (foe.status.live <= 0) return;
      for (const q of around(g, foe, 5).slice(0, ringN(t))) {
        const [dx, dz] = toward(q, foe.x, foe.z);
        arc(g, foe.x, mid(foe), foe.z, q.x, mid(q), q.z);
        g.afflict(q, 'live', 3.5);
        if (h.via !== 'implant') extra(g, q, g.base() * ringD(t), dx, dz);
      }
    },
  }),
};

const leakP = by(0.15, 0.22, 0.3);
const leakD = by(0.08, 0.14, 0.2);
const slowleak: ImplantDef = {
  id: 'slowleak', name: 'Slow leak', slots: ['tool', 'gun', 'device'],
  text: (t) => `${pc(leakP(t))} of hits leave the foe damp for 3 s. Damp foes take ${pc(leakD(t))} more damage.`,
  hooks: (t) => ({
    hit(g, h) {
      if (h.foe.status.damp > 0 && !h.killed) extra(g, h.foe, h.amount * leakD(t), h.dx, h.dz);
      if (!g.rng.chance(leakP(t))) return;
      g.afflict(h.foe, 'damp', 3);
      g.fx.burst('splash', h.foe.x, mid(h.foe), h.foe.z, { power: 0.3, n: 4, dx: h.dx, dz: h.dz });
    },
  }),
};

const pipeS = by(3, 4, 5);
const pipeD = by(0.2, 0.3, 0.4);
const burstpipe: ImplantDef = {
  id: 'burstpipe', name: 'Burst pipe', slots: ['legs'],
  text: (t) => `Dodging leaves a puddle for ${pipeS(t)} s. Foes in it are damp and take ${pc(pipeD(t))} tool damage a second.`,
  hooks(t) {
    const pools: Thing<'pool'>[] = [];
    return {
      dodge(g) {
        const h = g.hero;
        const p = { x: h.x, z: h.z };
        puff(g, 'splash', p.x, 0.3, p.z, { power: 0.5 });
        while (pools.length && pools[0].t >= pools[0].life) pools.shift();
        if (pools.length >= 3) pools.shift()!.finish();
        let tick = 0.25;
        pools.push(
          put(g, {
            model: PUDDLE(), ...p, yaw: g.rng.range(0, 6), life: pipeS(t), in: 0.25, out: 0.4,
            step(_th, dt) {
              // a little fountain where the joint went
              if (Math.random() < dt * 7) puff(g, 'splash', p.x, 0.15, p.z, { power: 0.25, n: 2 });
              if ((tick -= dt) > 0) return;
              tick += 0.5;
              for (const f of g.foesIn(p.x, p.z, 1.3)) {
                g.afflict(f, 'damp', 2);
                extra(g, f, g.base() * pipeD(t) * 0.5);
              }
            },
          }),
        );
      },
    };
  },
};

const boilD = by(1.5, 2.2, 3);
const boilover: ImplantDef = {
  id: 'boilover', name: 'Boil over', slots: ['back'],
  text: (t) => `Soup scalds everything within 3.5 m for ${pc(boilD(t))} tool damage and leaves it damp.`,
  hooks: (t) => ({
    soup(g) {
      const h = g.hero;
      g.fx.ring(h.x, h.z, 3.5, 0xf0a050, 0.4);
      puff(g, 'soup', h.x, 1.4, h.z, { power: 1, n: 20 });
      puff(g, 'steam', h.x, 1, h.z, { power: 0.8, n: 12 });
      g.impact(0.35);
      g.blast(h.x, h.z, 3.5, 'hero', g.base() * boilD(t), { push: 8, status: 'damp', via: 'implant' });
    },
  }),
};

// ───────────────────────────── finishers ─────────────────────────────

const echoD = by(0.7, 1, 1.4);
const echo: ImplantDef = {
  id: 'stairwellecho', name: 'Stairwell echo', slots: ['arm'],
  text: (t) => `Finishers land again 0.4 s later, 2.2 m wide, for ${pc(echoD(t))} tool damage.`,
  hooks: (t) => ({
    finisher(g, x, z) {
      const yaw = g.hero.yaw;
      const px = x === g.hero.x && z === g.hero.z ? x + Math.sin(yaw) * 1.1 : x;
      const pz = x === g.hero.x && z === g.hero.z ? z + Math.cos(yaw) * 1.1 : z;
      g.after(0.4, () => {
        g.fx.ring(px, pz, 1.4, 0xf4ead0, 0.22);
        g.fx.ring(px, pz, 2.2, 0xffc46a, 0.34);
        puff(g, 'dust', px, 0.4, pz, { power: 0.6 });
        g.impact(0.22);
        g.blast(px, pz, 2.2, 'hero', g.base() * echoD(t), { push: 5, via: 'implant' });
      });
    },
  }),
};

const demoL = by(5, 6, 7);
const demoD = by(1.1, 1.6, 2.1);
const demolition: ImplantDef = {
  id: 'demolition', name: 'Demolition permit', slots: ['arm', 'tool'], heavy: true,
  text: (t) => `Finishers crack the floor ${demoL(t)} m ahead: ${pc(demoD(t))} tool damage and 0.5 s dizzy to all it reaches.`,
  hooks: (t) => ({
    finisher(g) {
      const h = g.hero;
      const o = { x: h.x, z: h.z };
      const dx = Math.sin(h.yaw);
      const dz = Math.cos(h.yaw);
      const len = Math.min(demoL(t), g.land.ray(o.x, o.z, dx, dz, demoL(t)));
      const hit = new Set<Foe>();
      let was = 0.8;
      play(g, 0.26, (k) => {
        const to = 0.8 + (len - 0.8) * k;
        for (; was < to; was += 0.55) {
          const w = (Math.random() - 0.5) * 0.9;
          const x = o.x + dx * was + dz * w;
          const z = o.z + dz * was - dx * w;
          puff(g, 'chip', x, 0.1, z, { power: 0.5, n: 4 });
          puff(g, 'dust', x, 0.1, z, { power: 0.5, n: 2 });
          g.fx.mark('scratch', x, z, 0.8);
          for (const f of g.foesIn(o.x + dx * was, o.z + dz * was, 0.9)) {
            if (hit.has(f)) continue;
            hit.add(f);
            g.hurtFoe(f, g.base() * demoD(t), dx, dz, { via: 'implant', push: 4, daze: 0.5 });
          }
        }
      });
    },
  }),
};

const magC = by(0.04, 0.06, 0.08);
const magR = by(3.5, 4, 4.5);
const magnet: ImplantDef = {
  id: 'magnet', name: 'Scrapyard magnet', slots: ['arm', 'gun'],
  text: (t) => `+${pc(magC(t))} crits. A crit drags foes within ${magR(t)} m to the one you hit, once a second.`,
  mods: (t) => ({ crit: magC(t) }),
  hooks(t) {
    let at = -1;
    return {
      hit(g, h) {
        if (!h.crit || g.time < at) return;
        const to = around(g, h.foe, magR(t), loose);
        if (!to.length) return;
        at = g.time + 1;
        g.fx.ring(h.foe.x, h.foe.z, magR(t), 0xc8d0dc, 0.3);
        for (const f of to) {
          const [dx, dz] = toward(f, h.foe.x, h.foe.z);
          g.fx.beam(h.foe.x, mid(h.foe), h.foe.z, f.x, mid(f), f.z, 0xc8d0dc, 0.12, 0.05);
          shove(f, -dx, -dz, Math.max(0, dist(f.x, f.z, h.foe.x, h.foe.z) - f.r - h.foe.r - 0.2));
          g.afflict(f, 'dizzy', 0.35);
        }
      },
    };
  },
};

const evict = by(0.1, 0.15, 0.2);
const finalnotice: ImplantDef = {
  id: 'finalnotice', name: 'Final notice', slots: ['tool', 'arm'], heavy: true,
  text: (t) => `A hit that leaves staff under ${pc(evict(t))} health evicts them. Half that if promoted. Bosses have tenure.`,
  hooks: (t) => ({
    hit(g, h) {
      const f = h.foe;
      if (h.killed || f.def.role === 'boss' || f.hp > f.hpMax * evict(t) * (f.promoted ? 0.5 : 1)) return;
      extra(g, f, f.hp + f.hpMax * 0.05, h.dx, h.dz);
      g.fx.burst('paper', f.x, f.y + f.h, f.z, { power: 0.8, n: 14 });
      g.fx.number(f.x, f.y + f.h + 0.9, f.z, 'EVICTED', 'info');
    },
  }),
};

// ───────────────────────────── guns ─────────────────────────────

const offN = by(1, 2, 3);
const offcuts: ImplantDef = {
  id: 'offcuts', name: 'Offcuts', slots: ['gun', 'legs'],
  text: (t) => `Every foe you break without the gun puts ${offN(t)} round${offN(t) > 1 ? 's' : ''} back in it.`,
  hooks: (t) => ({
    kill(g, f, h) {
      const H = g.hero;
      if (h.via === 'gun' || H.ammo >= H.ammoMax) return;
      H.ammo = Math.min(H.ammoMax, H.ammo + offN(t));
      g.fx.beam(f.x, mid(f), f.z, H.x, H.y + 1.3, H.z, 0xffe2a0, 0.1, 0.05);
    },
  }),
};

const passN = by(1, 2, 3);
const passiton: ImplantDef = {
  id: 'passiton', name: 'Pass it on', slots: ['gun'], heavy: true,
  text: (t) => `Shots that hit jump to ${passN(t)} more foe${passN(t) > 1 ? 's' : ''} within 6 m for 60%, up to 8 times a second.`,
  hooks(t) {
    let at = -1;
    return {
      hit(g, h) {
        if (h.via !== 'gun' || g.time < at) return;
        at = g.time + 0.125;
        let from = h.foe;
        const seen = new Set<Foe>([from]);
        for (let i = 0; i < passN(t); i++) {
          const q = around(g, from, 6, (f) => !seen.has(f) && g.land.sight(from.x, from.z, f.x, f.z))[0];
          if (!q) break;
          seen.add(q);
          const [dx, dz] = toward(q, from.x, from.z);
          g.fx.beam(from.x, mid(from), from.z, q.x, mid(q), q.z, 0xffe2a0, 0.12, 0.08);
          extra(g, q, h.amount * 0.6, dx, dz);
          from = q;
        }
      },
    };
  },
};

const idleS = by(0.8, 0.65, 0.5);
const idlehands: ImplantDef = {
  id: 'idlehands', name: 'Idle hands', slots: ['gun', 'head'], heavy: true,
  text: (t) => `While you swing, the shoulder gun shoots by itself every ${idleS(t)} s at half damage. It pays for its own rounds.`,
  hooks(t) {
    let cool = 0;
    return {
      tick(g, dt) {
        const h = g.hero;
        cool -= dt;
        if (h.act !== 'swing' || cool > 0) return;
        const f = g.nearest(h.x, h.z, 11, (q) => q.awake && g.land.sight(h.x, h.z, q.x, q.z));
        if (!f) return;
        cool = idleS(t);
        const a = yawOf(f.x - h.x, f.z - h.z) + (g.rng() - 0.5) * 0.06;
        h.pulse.shoot = 1;
        g.shoot({ from: 'hero', via: 'gun', x: h.x + Math.sin(a) * 0.5, z: h.z + Math.cos(a) * 0.5, y: h.y + 1.35, vx: Math.sin(a) * 22, vz: Math.cos(a) * 22, dmg: g.base('gun') * 0.5, push: 1.5, life: 0.6, r: 0.22, object: RIVET(g.stage) });
        g.bus.emit('shoot', { sound: 'rivet', x: h.x, z: h.z });
      },
    };
  },
};

const griefD = by(0.18, 0.28, 0.4);
const grievance: ImplantDef = {
  id: 'grievance', name: 'Grievance procedure', slots: ['tool', 'gun'],
  text: (t) => `+${pc(griefD(t))} damage to promoted staff and bosses.`,
  hooks: (t) => more((_g, h) => (h.foe.promoted || h.foe.def.role === 'boss' ? griefD(t) : 0)),
};

const changeN = by(8, 6, 4);
const changeC = by(0.2, 0.28, 0.36);
/** Coupons aren't part of the Game contract; the simulation has them on its profile. */
const purse = (g: Game): number => (g as unknown as { profile?: { coupons?: number } }).profile?.coupons ?? 0;
const exactchange: ImplantDef = {
  id: 'exactchange', name: 'Exact change', slots: ['gun', 'head'],
  text: (t) => `+1% damage for every ${changeN(t)} coupons you carry, up to ${pc(changeC(t))}.`,
  hooks: (t) => more((g) => Math.min(changeC(t), Math.floor(purse(g) / changeN(t)) / 100)),
};

// ───────────────────────────── legs ─────────────────────────────

const polishD = by(0.9, 1.3, 1.7);
const floorpolish: ImplantDef = {
  id: 'floorpolish', name: 'Floor polish', slots: ['legs'],
  text: (t) => `Dodging through foes takes their feet away: ${pc(polishD(t))} tool damage and 0.5 s dizzy.`,
  hooks(t) {
    let hit = new Set<Foe>();
    return {
      dodge() {
        hit = new Set();
      },
      tick(g) {
        const h = g.hero;
        if (h.act !== 'dodge') return;
        for (const f of g.foesIn(h.x, h.z, h.r + 0.25)) {
          if (hit.has(f)) continue;
          hit.add(f);
          const { x: dx, z: dz } = h.dodgeDir;
          const s = (f.x - h.x) * dz - (f.z - h.z) * dx > 0 ? 1 : -1;
          g.hurtFoe(f, g.base() * polishD(t), dx * 0.5 + dz * s * 0.85, dz * 0.5 - dx * s * 0.85, { via: 'dodge', push: 5, daze: 0.5 });
          if (!f.dead && loose(f)) tumble(g, f, 0.5);
          puff(g, 'dust', f.x, 0.2, f.z, { dx, dz, power: 0.5 });
        }
      },
    };
  },
};

const coatD = by(1.5, 2.2, 3);
const coat: ImplantDef = {
  id: 'coatleftbehind', name: 'Coat left behind', slots: ['legs', 'back'], heavy: true,
  text: (t) => `Dodging leaves your coat behind. Staff go for it; after 1.5 s it bursts for ${pc(coatD(t))} tool damage. Every 4 s.`,
  hooks(t) {
    let at = -1;
    return {
      dodge(g) {
        if (g.time < at) return;
        at = g.time + 4;
        const h = g.hero;
        const p = { x: h.x, z: h.z };
        const lean = new Spring(0, 120, 5);
        const tilt = new Spring(0, 120, 5);
        const bait = lure(g, p, (_s, dx, dz) => {
          lean.kick(dz * 8);
          tilt.kick(-dx * 8);
          th.rig.flash(1);
        });
        const th = put(g, {
          model: COAT(), ...p, yaw: h.yaw, life: 1.5, in: 0.12, out: 0.12,
          step(me, dt) {
            bait.call(6);
            me.node.coat.rotation.set(lean.step(0, dt), 0, tilt.step(0, dt));
            // swells before it goes
            const k = clamp((me.t - 1.1) / 0.4, 0, 1);
            me.node.coat.scale.set(1 + k * 0.4, 1 + k * 0.1, 1 + k * 0.4);
          },
          end() {
            puff(g, 'feather', p.x, 1, p.z, { power: 1, n: 22 });
            g.fx.ring(p.x, p.z, 2.4, 0xffc46a, 0.3);
            g.impact(0.3);
            g.blast(p.x, p.z, 2.4, 'hero', g.base() * coatD(t), { push: 8, via: 'implant' });
          },
          clean: () => bait.end(),
        });
      },
    };
  },
};

const streakV = by(0.04, 0.06, 0.08);
const overtime: ImplantDef = {
  id: 'overtimeclause', name: 'Overtime clause', slots: ['legs', 'tool'],
  text: (t) => `Each kill makes you walk and swing ${pc(streakV(t))} faster, up to five times, until 4 s pass without one.`,
  hooks(t) {
    let n = 0;
    let left = 0;
    return {
      kill(g) {
        n = Math.min(5, n + 1);
        left = 4;
        if (n > 1) g.fx.ring(g.hero.x, g.hero.z, 0.6 + n * 0.16, 0xffd27a, 0.25);
      },
      tick(g, dt) {
        if (n && (left -= dt) <= 0) n = 0;
        const h = g.hero;
        const k = n * streakV(t);
        if (!k) return;
        if (h.act === 'swing') h.st += dt * k;
        else if (h.act === 'free') {
          const p = { x: h.x + h.vx * dt * k, z: h.z + h.vz * dt * k };
          g.land.collide(p, h.r);
          h.x = p.x;
          h.z = p.z;
        }
      },
    };
  },
};

// ───────────────────────────── gadgets ─────────────────────────────

const errP = by(0.2, 0.3, 0.4);
const clerical: ImplantDef = {
  id: 'clericalerror', name: 'Clerical error', slots: ['device', 'head'], heavy: true,
  text: (t) => `${pc(errP(t))} of gadget uses are never written down: that one is ready again in 1 s.`,
  hooks: (t) => ({
    device(g) {
      const h = g.hero;
      // the one that was just pressed is the only one with its whole cooldown ahead of it
      const i = h.deviceCd.findIndex((c, j) => c >= h.deviceMax[j] - 1e-6 && c > 1);
      if (i < 0 || !g.rng.chance(errP(t))) return;
      h.deviceCd[i] = 1;
      g.fx.burst('paper', h.x, h.y + 1.6, h.z, { power: 0.6, n: 10 });
      g.fx.number(h.x, h.y + 2.4, h.z, 'NOT FILED', 'info');
    },
  }),
};

const pieceS = by(0.4, 0.6, 0.8);
const piecework: ImplantDef = {
  id: 'piecework', name: 'Piecework', slots: ['device', 'back'],
  text: (t) => `Every foe you break takes ${pieceS(t)} s off your soup and gadget cooldowns.`,
  hooks: (t) => ({
    kill(g) {
      const h = g.hero;
      h.soupCd = Math.max(0, h.soupCd - pieceS(t));
      for (let i = 0; i < 3; i++) h.deviceCd[i] = Math.max(0, h.deviceCd[i] - pieceS(t));
    },
  }),
};

// ───────────────────────────── staying up ─────────────────────────────

const skinK = by(0.2, 0.3, 0.4);
const SKIN_S = 12;
interface Skin { left: number; full: number; until: number; th: Thing<'p0' | 'p1' | 'p2' | 'p3'> | null }
const noSkin = (): Skin => ({ left: 0, full: 1, until: 0, th: null });
const skin: ImplantDef = {
  id: 'skinonthesoup', name: 'Skin on the soup', slots: ['back'], heavy: true,
  text: (t) => `Soup sets a skin that soaks up damage worth ${pc(skinK(t))} of your health, for ${SKIN_S} s.`,
  hooks(t) {
    const state = (g: Game) => memo<Skin>(g, 'skin', noSkin);
    return {
      soup(g) {
        const h = g.hero;
        const s = state(g);
        s.left = s.full = h.hpMax * skinK(t);
        s.until = g.time + SKIN_S;
        puff(g, 'soup', h.x, 1.2, h.z, { power: 0.5 });
        s.th?.finish();
        const spin = new Spring(4, 60, 9);
        let a = 0;
        s.th = put(g, {
          model: PLATES(), x: h.x, z: h.z, life: SKIN_S, in: 0.25, out: 0.15,
          step(th, dt) {
            th.x = h.x;
            th.z = h.z;
            th.y = h.y;
            if (s.th !== th || s.left <= 0) th.finish();
            a += spin.step(1.9, dt) * dt;
            const up = Math.ceil((s.left / s.full) * 4);
            for (let i = 0; i < 4; i++) {
              const n = th.node[`p${i}` as 'p0'];
              const b = a + (i / 4) * Math.PI * 2;
              n.position.set(Math.sin(b) * 0.82, 1 + Math.sin(th.t * 3 + i) * 0.07, Math.cos(b) * 0.82);
              n.rotation.y = b;
              n.scale.setScalar(i < up ? (th.t > SKIN_S - 2 ? 0.75 + 0.25 * Math.sin(th.t * 9) : 1) : 0.001);
            }
          },
        });
      },
      hurt(g, amount) {
        const s = state(g);
        if (s.left <= 0 || g.time > s.until) return;
        const h = g.hero;
        const n = Math.min(s.left, amount);
        const before = Math.ceil((s.left / s.full) * 4);
        s.left -= n;
        h.hp = Math.min(h.hpMax, h.hp + n);
        if (Math.ceil((s.left / s.full) * 4) < before) g.fx.burst('glass', h.x, h.y + 1.1, h.z, { power: 0.7, n: 12, color: 0xf0e6c8 });
      },
    };
  },
};

const climbD = by(1.5, 2.25, 3);
const anticlimb: ImplantDef = {
  id: 'anticlimb', name: 'Anti-climb strip', slots: ['back', 'legs', 'arm'],
  text: (t) => `Staff that hurt you take ${pc(climbD(t))} tool damage and go rusty for 3.5 s.`,
  hooks: (t) => ({
    hurt(g, _n, from) {
      if (!from || from.dead) return;
      const h = g.hero;
      const [dx, dz] = toward(from, h.x, h.z);
      g.fx.burst('spark', h.x + dx * 0.5, h.y + 1, h.z + dz * 0.5, { dx, dz, power: 0.6 });
      g.hurtFoe(from, g.base() * climbD(t), dx, dz, { via: 'implant', push: 5, status: 'rusty' });
    },
  }),
};

const fuseS = by(90, 70, 50);
const secondfuse: ImplantDef = {
  id: 'secondfuse', name: 'Second fuse', slots: ['head', 'back', 'device'], heavy: true,
  text: (t) => `A blow that would put you down blows this instead: 30% health and a 5 m shock. Every ${fuseS(t)} s.`,
  hooks: (t) => ({
    hurt(g) {
      const h = g.hero;
      if (h.hp > 0) return;
      const s = memo(g, 'secondfuse', () => ({ ready: 0 }));
      if (g.time < s.ready) return;
      // the skin on the soup may be about to take this one
      const k = memo<Skin>(g, 'skin', noSkin);
      if (k.left + h.hp > 0 && g.time <= k.until) return;
      if (memo<Bath>(g, 'bath', noBath).n > 0) return;
      s.ready = g.time + fuseS(t);
      h.hp = h.hpMax * 0.3;
      h.safe = 1.4;
      g.fx.number(h.x, h.y + 2.6, h.z, 'SECOND FUSE', 'info');
      g.fx.ring(h.x, h.z, 5, 0x9fe8ff, 0.45);
      g.fx.burst('bolt', h.x, h.y + 1.2, h.z, { power: 1, n: 20 });
      g.impact(0.6);
      for (const f of g.foesIn(h.x, h.z, 5)) {
        const [dx, dz] = toward(f, h.x, h.z);
        arc(g, h.x, h.y + 1.3, h.z, f.x, mid(f), f.z);
        g.hurtFoe(f, g.base() * 1.5, dx, dz, { via: 'implant', push: 11, status: 'live', daze: 1 });
      }
    },
  }),
};

const lowD = by(0.25, 0.4, 0.6);
const lowbattery: ImplantDef = {
  id: 'lowbattery', name: 'Low battery', slots: ['head', 'legs'],
  text: (t) => `Below 40% health you do ${pc(lowD(t))} more damage.`,
  hooks: (t) => more((g) => (g.hero.hp < g.hero.hpMax * 0.4 ? lowD(t) : 0)),
};

// ───────────────────────────── the lamp ─────────────────────────────

const beamL = by(6, 7, 8);
const beamD = by(0.5, 0.7, 0.9);
const mainbeam: ImplantDef = {
  id: 'mainbeam', name: 'Main beam', slots: ['head', 'tool'], heavy: true,
  text: (t) => `Above 70% health, every swing throws a bar of light ${beamL(t)} m, or further with a better lamp: ${pc(beamD(t))} tool damage.`,
  hooks(t) {
    let done = false;
    return {
      tick(g) {
        const h = g.hero;
        const s = h.swing;
        if (h.act !== 'swing' || !s || h.st < s.hitAt / g.stat('toolSpeed')) {
          done = false;
          return;
        }
        if (done || h.hp < h.hpMax * 0.7) return;
        done = true;
        const dx = Math.sin(h.yaw);
        const dz = Math.cos(h.yaw);
        const len = g.land.ray(h.x, h.z, dx, dz, beamL(t) * g.stat('lamp'));
        const y = g.land.heightAt(h.x + dx * len, h.z + dz * len) + 1.1;
        g.fx.beam(h.x + dx * 0.5, h.y + 1.5, h.z + dz * 0.5, h.x + dx * len, y, h.z + dz * len, 0xffc878, 0.13, 0.34);
        g.fx.beam(h.x + dx * 0.5, h.y + 1.52, h.z + dz * 0.5, h.x + dx * len, y + 0.02, h.z + dz * len, 0xfff4d0, 0.16, 0.14);
        g.fx.burst('ember', h.x + dx * len, y, h.z + dz * len, { power: 0.3, n: 4 });
        for (const f of g.foesIn(h.x + dx * len * 0.5, h.z + dz * len * 0.5, len * 0.5 + 0.6)) {
          const rx = f.x - h.x;
          const rz = f.z - h.z;
          const along = rx * dx + rz * dz;
          if (along < 0 || along > len + f.r || Math.abs(rx * dz - rz * dx) > 0.45 + f.r) continue;
          extra(g, f, g.base() * beamD(t), dx, dz);
        }
      },
    };
  },
};

const glareS = by(8, 7, 6);
const glare: ImplantDef = {
  id: 'interviewlight', name: 'Interview light', slots: ['head', 'device'],
  text: (t) => `Every ${glareS(t)} s in a fight the lamp flares: foes within 5 m, or further with a better lamp, go dizzy for 0.8 s and rusty for 4 s.`,
  hooks(t) {
    let wait = 2;
    return {
      tick(g, dt) {
        wait = Math.max(0, wait - dt);
        if (wait > 0) return;
        const h = g.hero;
        const r = 5 * g.stat('lamp');
        const to = g.foesIn(h.x, h.z, r).filter((f) => f.awake && g.land.sight(h.x, h.z, f.x, f.z));
        if (!to.length || h.act === 'down') return;
        wait = glareS(t);
        // rises and falls over a third of a second: a flare, not a flash
        const light = g.stage.addLamp(h.x, h.y + 2.2, h.z, r + 2, 0xffd9a0);
        light.on = 0;
        play(g, 0.35, (k, dt2) => {
          light.x = h.x;
          light.z = h.z;
          light.y = h.y + 2.2;
          light.on = ease(light.on, Math.sin(k * Math.PI) * 1.6, 0.04, dt2);
        }, () => g.stage.lamps.delete(light));
        g.fx.ring(h.x, h.z, r, 0xffd9a0, 0.4);
        for (const f of to) {
          g.fx.beam(h.x, h.y + 1.7, h.z, f.x, f.y + f.h * 0.8, f.z, 0xffd9a0, 0.16, 0.08);
          g.afflict(f, 'rusty', 4);
          if (f.def.role !== 'boss') g.afflict(f, 'dizzy', 0.8 / Math.sqrt(Math.max(1, f.def.mass)));
        }
      },
    };
  },
};

export const IMPLANTS: ImplantDef[] = [
  ...plain, loosewire, wetwiring, ringmain, slowleak, burstpipe, boilover, echo, demolition, magnet, finalnotice, offcuts, passiton, idlehands,
  grievance, exactchange, floorpolish, coat, overtime, clerical, piecework, skin, anticlimb, secondfuse, lowbattery, mainbeam, glare,
];
/** For checking that every slot has enough to roll from. */
export const implantCount = (): Record<string, number> => {
  const n: Record<string, number> = {};
  for (const d of IMPLANTS) for (const s of d.slots as readonly Slot[]) n[s] = (n[s] ?? 0) + 1;
  return n;
};
