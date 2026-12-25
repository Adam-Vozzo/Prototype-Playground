/** Who makes a noise when. Listens to the game; tells the effects and the band. */
import type { App } from '../core/app';
import type { Foe, FoeKind, Stuff } from '../core/types';
import { itemDef } from '../kit/registry';
import type { Desk } from './desk';
import type { Effects } from './effects';
import { FOLEY, type FoleyName } from './foley';
import type { Music } from './music';

const isFoley = (n: string): n is FoleyName => n in FOLEY;
const BOSS: Partial<Record<FoeKind, FoleyName>> = { concierge: 'boss-concierge', boiler: 'boss-boiler', longlift: 'boss-longlift' };
const SMASH: Record<Stuff, FoleyName> = { metal: 'smash-metal', wood: 'smash-wood', cloth: 'smash-paper', glass: 'smash-glass', meat: 'hit-meat', stone: 'smash-stone', paper: 'smash-paper', rubber: 'hit-rubber', electric: 'smash-glass' };
/** Coupons climb a pentatonic scale while they keep coming. */
const CLIMB = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const SLOT_RATE = { tool: 0.92, arm: 0.8, gun: 1, head: 1.22, back: 0.74, legs: 0.86, device: 1.32 };

type Cue = readonly [name: FoleyName, dB?: number, rate?: number];
/** What a wind-up sounds like, by the word a foe uses for it. Staff with a voice of their own use that instead, unless it's a quirk. */
const QUIRK: Record<string, Cue> = {
  shock: ['tell-shock'], pull: ['tell-shock', -1, 0.72], shout: ['tell-tannoy', -3], leap: ['tell-meter', 1, 0.8],
};
const TELL: Record<string, Cue> = {
  bell: ['tell-boss', 0, 1.15], call: ['tell-tannoy', 1], drop: ['tell-chute', 1], charge: ['tell-doorman', 4, 0.72], coal: ['tell-ranged', 3, 0.8], coil: ['tell-linesman', 4, 0.6], dive: ['tell-slam', 2, 1.1], doors: ['tell-chute', 2, 1.15],
  express: ['tell-boss', 1, 0.85], keys: ['tell-ranged', 3], parcels: ['tell-chute', 1, 1.2], stamp: ['tell-slam', 2], steam: ['tell-radiator', 3, 0.85], rumble: ['tell-slam', 3, 0.75], vent: ['tell-geyser', 3, 0.85], whistle: ['tell-geyser', 2, 1.1],
};
/** What letting go of it sounds like. */
const ACT: Record<string, Cue> = {
  // staff
  sweep: ['act-melee', -4], notice: ['act-throw', -2], steam: ['act-steam'], charge: ['swoosh', 2, 0.7], crash: ['act-slam', 1], slam: ['act-slam'], slap: ['act-melee', 0, 0.8], doorbreak: ['smash-wood', 3], dooropen: ['creak', 3, 1.2],
  announce: ['act-blare', -1], cough: ['act-spawn'], open: ['lever', -7, 1.2], shut: ['use', -2, 0.8], hop: ['swish', -5, 1.3], bite: ['act-melee', -4, 1.4], burst: ['act-slam', 2], pop: ['shot-pop', -2], land: ['land', 0, 0.9], wrap: ['twang', 5, 1.5], climb: ['creak', -4, 1.5],
  dart: ['swish', -5, 1.2], padoff: ['hit-cloth', 0, 0.9], shock: ['act-zap'], tug: ['twang', 2, 1.3], pull: ['act-zap', -2, 0.6], split: ['smash-metal', -4, 1.2], leak: ['act-steam', -5, 1.3], shout: ['act-blare', -4, 1.2], leap: ['dodge-hop', 0, 0.9],
  // heads of department
  bell: ['act-slam', 2, 1.1], ding: ['lift-bell', 3], breach: ['act-slam', 4, 0.7], staff: ['act-spawn', 1], coal: ['act-throw', 2, 0.8], crush: ['act-slam', 3, 0.85], dive: ['act-slam', 2], drop: ['act-spawn', 2, 0.85], express: ['swoosh', 5, 0.55], fume: ['act-steam', 0, 0.8], keys: ['act-throw', 2],
  light: ['act-zap', -4, 1.3], parcels: ['act-spawn', 0, 1.2], parcel: ['act-throw', 1, 1.1], toss: ['act-throw', 1, 0.9], puff: ['act-steam', -2, 0.9], rise: ['act-slam', 0, 0.75], snap: ['act-melee', 3, 0.7], stamp: ['swoosh', 2, 0.65], vented: ['act-steam', 4, 0.7], hatch: ['lever', 2, 0.8], step: ['step-stomp', 5, 0.8], thud: ['land', 4, 0.75], break: ['smash-metal', 3, 0.8],
};
/** Words nobody has listed yet still get something sensible. */
const GUESS: readonly [RegExp, FoleyName, FoleyName][] = [
  [/slam|stomp|pound|drop|crush|quake|fall|smash|ram/, 'tell-slam', 'act-slam'],
  [/fuse|boil|burst|explo|kettle|blow/, 'tell-geyser', 'act-slam'],
  [/steam|vent|hiss|breath|jet|leak/, 'tell-radiator', 'act-steam'],
  [/zap|shock|volt|spark|arc|bolt/, 'tell-shock', 'act-zap'],
  [/shout|blare|call|page|buzz/, 'tell-tannoy', 'act-blare'],
  [/spawn|chute|deliver|summon|hatch/, 'tell-chute', 'act-spawn'],
  [/throw|shoot|file|letter|ranged|spit|lob/, 'tell-ranged', 'act-throw'],
];
const byRole = (f: Foe): FoleyName => ({ fodder: 'tell-melee', swarm: 'tell-meter', ranged: 'tell-ranged', tank: 'tell-slam', shield: 'tell-doorman', support: 'tell-tannoy', spawner: 'tell-chute', exploder: 'tell-geyser', ambush: 'tell-linesman', boss: 'tell-boss' } as const)[f.def.role];

export function tellFor(f: Foe, kind: string): Cue {
  if (QUIRK[kind]) return QUIRK[kind];
  if (f.def.role === 'boss') return TELL[kind] ?? [GUESS.find(([r]) => r.test(kind))?.[1] ?? 'tell-boss'];
  const own = `tell-${f.kind}`;
  return [isFoley(own) ? own : (GUESS.find(([r]) => r.test(kind))?.[1] ?? byRole(f))];
}
export function actFor(f: Foe, kind: string): Cue {
  if (kind === 'roar') return [BOSS[f.kind] ?? 'boss-boiler', 0, 1.06];
  if (ACT[kind]) return ACT[kind];
  const g = GUESS.find(([r]) => r.test(kind))?.[2];
  return [g ?? (f.def.role === 'boss' || f.def.role === 'exploder' || f.def.role === 'tank' ? 'act-slam' : f.def.role === 'support' ? 'act-blare' : f.def.role === 'ranged' ? 'act-throw' : 'act-melee')];
}
/** What a device does the moment you press it. Whatever it breaks later makes its own noise. */
const DEVICE: Record<string, readonly Cue[]> = {
  fusebox: [['act-zap', -2], ['land', 0]], wetfloor: [['hit-rubber', -3], ['hiss', 4, 1.3]], goodrug: [['hit-cloth', 0, 0.8], ['swoosh', 0]], dummytenant: [['hit-wood', -2, 0.9], ['hello', -4]], teatrolley: [['scrap', 2, 1.3], ['swoosh', -2, 0.9]],
  samovar: [['act-steam'], ['land', 2, 0.8]], pigeoncoat: [['coo', 12, 1.2], ['dodge-dash', 0, 1.2]], standardlamp: [['lever', 0, 1.4], ['land', 0]], washingline: [['twang', 12], ['swish', 0, 0.8]], frontdoor: [['hit-wood', 2, 0.7], ['chest', -2, 0.8]],
  gramophone: [['lever', -2, 1.2], ['tell-tannoy', -4, 0.8]], callbutton: [['lift-bell', 3], ['tell-slam', 0, 1.2]], posttube: [['shot-thump', 2], ['hiss', 6, 1.5]], polisher: [['shot-whirr', 3, 0.7], ['dodge-ram', -2]],
};
/** What it does after that, by gadget and beat. */
const GADGET: Record<string, readonly Cue[]> = {
  'fusebox zap': [['act-zap', 1, 1.1]], 'goodrug snap': [['swoosh', 2, 1.2], ['hit-cloth', 3, 0.8]], 'dummytenant burst': [['smash-paper', 3], ['act-slam', -5, 1.3]],
  'teatrolley bump': [['smash-glass', -8, 1.3]], 'teatrolley crash': [['smash-glass', 3], ['smash-metal', 0, 1.1]], 'samovar squirt': [['act-steam', -9, 1.6]],
  'pigeoncoat flap': [['swish', -2, 1.4]], 'frontdoor slam': [['hit-wood', 5, 0.7], ['act-slam', -5, 1.2]], 'gramophone oom': [['act-blare', -11, 0.75]], 'gramophone pah': [['act-blare', -14, 1.5]],
  'callbutton land': [['act-slam', 4, 0.75], ['lift-bell', 2]], 'posttube fire': [['shot-thump', 4, 0.8], ['hiss', 6, 1.5]], 'posttube thud': [['act-slam', -2, 1.1]], 'posttube bump': [['hit-metal', -2]],
  'polisher bump': [['hit-rubber', -3, 1.1]],
  // tenants, who throw what they have
  'zora throw': [['swish', -5, 0.95]], 'anton throw': [['swish', -4, 0.75], ['bits', -9]], 'pim throw': [['coo', 3, 1.2], ['swish', -8, 1.4]],
};

export function wire(app: App, desk: Desk, music: Music, fx: Effects): { off(): void; update(dt: number): void } {
  const { bus } = app.sim;
  const offs: (() => void)[] = [];
  const on: typeof bus.on = (k, fn) => {
    const off = bus.on(k, fn);
    offs.push(off);
    return off;
  };
  const say = (dB: number, hold?: number) => {
    if (!music.gentle) desk.dip(dB, hold);
  };
  const time = () => desk.ctx.currentTime;
  let burst = { t: -1, n: 0 };
  let heat = 0;
  let coins = { t: -9, n: 0 };
  let warned = -99;
  let slumped = false;
  let muffle = 20000;

  // ── blows ──
  on('swing', ({ swing, finisher }) => {
    const heavy = finisher || swing.shape === 'slam' || swing.shape === 'spin';
    fx.play(heavy ? 'swoosh' : 'swish', { rate: Math.max(0.72, Math.min(1.35, 0.15 / Math.max(0.05, swing.hitAt))) * (finisher ? 0.9 : 1), dB: finisher ? 2 : 0 });
  });
  on('hit', (e) => {
    const t = time();
    // everything one swing touches is one sound with a few edges, not eight sounds
    if (t - burst.t > 0.03) burst = { t, n: 0 };
    const n = burst.n++;
    if (n > 3) return;
    const p = e.power;
    const small = e.via === 'implant' || e.via === 'device';
    const at = { x: e.x, z: e.z, in: n * 0.011, gap: n ? 0 : small ? 0.07 : 0.025 };
    const base = -4.5 + 7 * p - n * 3 - (small ? 4 : 0) - (e.via === 'gun' ? 2 : 0) - (e.killed ? 3 : 0);
    fx.play(`hit-${e.stuff}`, { ...at, dB: base, rate: 1.14 - 0.26 * p });
    if (!n && e.via === 'finisher') fx.play('crunch', { ...at, dB: -3 + 4 * p, major: true, gap: 0.05 });
    else if (!n && !small && e.via !== 'gun') fx.play('thump', { ...at, dB: -7 + 8 * p, rate: 1.12 - 0.22 * p });
    if (e.crit) fx.play('crit', { ...at, gap: 0.06 });
    if (!small) heat = Math.min(9, heat + 1);
    say(e.via === 'finisher' || p > 0.8 ? -4 : -2 * p);
  });
  on('kill', ({ foe, power }) => {
    const at = { x: foe.x, z: foe.z };
    if (foe.def.role === 'boss') {
      fx.play('kill-boss', { ...at, major: true });
      return say(-6, 0.5);
    }
    const own = `kill-${foe.kind}`;
    fx.play(isFoley(own) ? own : SMASH[foe.def.stuff], { ...at, gap: 0.05, dB: foe.promoted ? 2 : power * 2 - 1, rate: foe.promoted ? 0.84 : 1, major: foe.promoted });
    fx.play('bits', { ...at, in: 0.12, gap: 0.16, minor: true });
    if (foe.promoted) {
      fx.play('crunch', { ...at, dB: 1, rate: 0.85, major: true });
      say(-6, 0.2);
    }
  });
  on('clang', ({ x, z }) => {
    fx.play('clang', { x, z, gap: 0.07 });
    say(-2);
  });
  on('whiff', ({ x, z }) => fx.play('whiff', { x, z, minor: true }));

  // ── shooting ──
  on('shoot', ({ sound, x, z }) => {
    const n = `shot-${sound}`;
    fx.play(isFoley(n) ? n : 'shot-rivet', { x, z, gap: 0.03 });
  });
  on('dry', () => fx.play('dry', { gap: 0.2 }));

  // ── getting about ──
  on('dodge', ({ kind }) => {
    const n = `dodge-${kind}`;
    fx.play(isFoley(n) ? n : 'dodge-dash');
  });
  on('land', () => fx.play('land', { minor: true }));
  on('step', ({ gait, left }) => {
    const n = `step-${gait}`;
    const rate = left ? 0.97 : 1.04;
    fx.play(isFoley(n) ? n : 'step-walk', { minor: true, rate, wet: 0.16 });
    const f = `floor-${app.sim.land.floor}`;
    if (isFoley(f) && gait !== 'roll') fx.play(f, { minor: true, rate });
  });
  on('soup', () => fx.play('soup', { gap: 0.3 }));
  on('device', ({ id }) => {
    const at = { x: app.sim.hero.x, z: app.sim.hero.z };
    (DEVICE[id] ?? ([['lever', 0, 1.3], ['swoosh', -4]] as const)).forEach(([n, dB, rate], i) => fx.play(n, { ...at, dB, rate, in: i * 0.05, major: true }));
  });
  on('gadget', ({ id, beat, x, z }) => GADGET[`${id} ${beat}`]?.forEach(([n, dB, rate], i) => fx.play(n, { x, z, dB, rate, in: i * 0.02, gap: 0.05 })));
  on('denied', () => fx.play('denied', { gap: 0.16, loose: 0 }));
  on('wave', () => fx.play('hello', { gap: 0.4 }));

  // ── being hurt ──
  on('heroHurt', ({ share }) => {
    fx.play('hurt', { dB: Math.min(3, -2 + share * 18), rate: 1.08 - Math.min(0.25, share), major: true, gap: 0.08 });
    say(-4, 0.12);
    const h = app.sim.hero;
    if (h.hp > 0 && h.hp / h.hpMax < 0.3 && time() - warned > 25) {
      warned = time();
      music.warn();
    }
  });
  on('heroDown', ({ fuses }) => {
    fx.play('down', { major: true });
    if (fuses <= 0) return music.over();
    slumped = true;
    desk.slump(0.5, 0.45, 1.5);
  });
  on('heroUp', () => {
    fx.play('up', { major: true });
    if (slumped) desk.spin(0.5);
    slumped = false;
  });

  // ── staff ──
  on('foeSpawn', ({ foe }) => foe.awake && fx.play('spawn', { x: foe.x, z: foe.z, gap: 0.13, minor: true, rate: foe.def.role === 'tank' ? 0.7 : foe.r < 0.3 ? 1.3 : 1 }));
  on('foeWake', ({ foe }) => fx.play('wake', { x: foe.x, z: foe.z, gap: 0.1, minor: true, rate: foe.def.role === 'tank' ? 0.6 : foe.r < 0.3 ? 1.4 : 1 }));
  on('tell', ({ foe, kind }) => {
    const [n, dB = 0, rate = 1] = tellFor(foe, kind);
    fx.play(n, { x: foe.x, z: foe.z, gap: 0.09, rate: rate * (foe.promoted ? 0.88 : 1), dB: dB + (foe.promoted ? 3 : 0), loose: 0.03, major: foe.def.role === 'boss' });
  });
  on('foeAct', ({ foe, kind }) => {
    const [n, dB = 0, rate = 1] = actFor(foe, kind);
    const boss = foe.def.role === 'boss';
    fx.play(n, { x: foe.x, z: foe.z, gap: 0.09, dB: dB + (boss ? 2 : 0), rate: rate * (boss ? 0.88 : 1) });
    if (boss && n === 'act-slam') say(-5, 0.12);
  });
  on('hype', ({ foe }) => fx.play('hype', { x: foe.x, z: foe.z, gap: 0.2, minor: true }));

  // ── things on the floor ──
  on('drop', ({ item, x, z }) => {
    if (!item) return fx.play('bits', { x, z, minor: true, gap: 0.1 });
    const g = itemDef(item.def).grade;
    fx.play('drop-item', { x, z, gap: 0.05, rate: g === 'oneoff' ? 0.8 : 1 });
    if (g === 'issue') music.chime(2, -21);
    else if (g === 'offbook') music.chime(4, -17);
    else {
      say(-6, 0.7);
      music.chime(8, -13);
      fx.play('lift-bell', { x, z, in: 0.05, major: true });
    }
  });
  on('gotItem', ({ better }) => fx.play('ammo', { rate: better ? 1.12 : 0.9 }));
  on('got', ({ what, n }) => {
    if (what === 'ammo') return fx.play('ammo', { gap: 0.08 });
    if (what === 'soup') return fx.play('jar');
    const t = time();
    coins = { t, n: t - coins.t < 1.1 ? Math.min(CLIMB.length - 1, coins.n + 1) : 0 };
    fx.play('coupon', { rate: 2 ** ((CLIMB[coins.n] + music.now().shift - 5) / 12), loose: 0, gap: 0.05, dB: n > 9 ? 3 : 0 });
  });
  on('equip', ({ slot, item }) => fx.play('equip', { rate: SLOT_RATE[slot] * (item ? 1 : 0.9), dB: item ? 0 : -4, gap: 0.08 }));
  on('implant', () => fx.play('solder', { gap: 0.2 }));
  on('scrap', () => fx.play('scrap', { gap: 0.15 }));
  on('smash', ({ stuff, x, z }) => {
    fx.play(SMASH[stuff], { x, z, gap: 0.06 });
    say(-2);
  });
  on('knock', ({ stuff, x, z }) => fx.play(`hit-${stuff}`, { x, z, dB: -5 }));
  on('open', ({ prop }) => {
    fx.play('chest', { x: prop.x, z: prop.z, rate: prop.kind === 'bigchest' ? 0.8 : 1 });
    if (prop.kind === 'bigchest') music.chime(3, -18, 2);
  });
  on('use', ({ prop }) => {
    if (prop.kind === 'switch') fx.play('lever', { x: prop.x, z: prop.z });
    else if (prop.kind === 'lift') fx.play('lift-bell', { x: prop.x, z: prop.z, loose: 0 });
    else if (prop.kind === 'soup') fx.play('soup');
    else if (prop.kind !== 'chest' && prop.kind !== 'bigchest' && prop.kind !== 'tenant') fx.play('use', { x: prop.x, z: prop.z });
  });
  on('gate', ({ shut, x, z }) => {
    fx.play(shut ? 'gate-shut' : 'gate-open', { x, z, gap: 0.12, major: true });
    if (shut) say(-5, 0.15);
  });

  // ── the shape of a floor ──
  on('encounter', ({ enc, state }) => {
    const big = enc.kind === 'arena' || enc.kind === 'horde';
    if (!big) return;
    if (state === 'live') music.arena();
    else if (state === 'wave') music.wave(app.sim.director.left(enc) <= 1);
    else music.won();
  });
  on('boss', ({ foe, state, phase }) => {
    const roar = BOSS[foe.kind] ?? 'boss-boiler';
    if (state === 'in') {
      music.bossIn();
      fx.play(roar, { x: foe.x, z: foe.z, major: true, loose: 0 });
      say(-6, 0.6);
    } else if (state === 'phase') {
      music.bossPhase(phase);
      fx.play(roar, { x: foe.x, z: foe.z, major: true, rate: 1.12, loose: 0 });
      say(-6, 0.4);
    } else music.bossDead();
  });
  on('floor', ({ land }) => {
    desk.spin(0.02);
    slumped = false;
    warned = -99;
    music.set(land.floor, land.seed);
    fx.place(land.floor);
  });
  on('floorDone', () => {
    fx.play('lift-bell', { major: true, loose: 0 });
    music.chime(6, -16, 2);
  });
  on('grade', () => {
    music.chime(5, -12);
    fx.play('up', { rate: 1.25, dB: -6 });
    say(-4, 0.35);
  });
  on('tenant', () => {
    fx.play('hello', { in: 0.25, rate: 0.9 });
    music.chime(4, -15, 2);
  });
  on('say', ({ who }) => {
    if (who === 'Tannoy') return; // it has just made that noise itself
    if (who && /build|author|announce/i.test(who)) fx.play('say-building', { gap: 0.6, loose: 0 });
    else for (let i = 0; i < 3; i++) fx.play('blip', { in: i * 0.09, gap: i ? 0 : 0.5, loose: 0.16, minor: true });
  });
  on('toast', () => fx.play('tock', { gap: 0.2 }));
  on('mode', ({ mode }) => {
    if (mode === 'tally') {
      // unless the boss's last bars are still falling over
      if (music.form !== 'still') music.go('still');
    } else if (mode === 'title' || mode === 'hub') {
      if (music.form !== 'hub') music.go('hub', music.form === 'dead');
    }
  });
  on('music', ({ cue }) => {
    if (/arena|drop|lock/.test(cue)) music.arena();
    else if (/boss/.test(cue)) music.bossIn();
    else if (/win|won|clear/.test(cue)) music.won();
    else if (/quiet|rest/.test(cue)) music.go('still');
    else if (/chime|find|secret/.test(cue)) music.chime(4, -15, 2);
  });

  return {
    off: () => offs.forEach((f) => f()),
    update(dt) {
      const { sim, cam, profile } = app;
      const s = profile.settings as typeof profile.settings & { calmMusic?: boolean };
      music.intensity = app.intensity;
      music.gentle = !!s.calmMusic;
      fx.ear.x = cam.focus.x;
      fx.ear.z = cam.focus.z;
      // hands full: the band leaves a hole where the blows are
      heat = Math.max(0, heat - dt * 4);
      music.scoop.gain.setTargetAtTime(music.gentle ? 0 : -5 * Math.min(1, heat / 6), time(), 0.2);
      const h = sim.hero;
      const next = app.paused && app.mode === 'floor' ? 620 : h.act === 'down' ? 900 : app.mode === 'floor' && h.hp / h.hpMax < 0.3 ? 5200 : 20000;
      if (next !== muffle) {
        muffle = next;
        desk.tone.frequency.cancelScheduledValues(time());
        desk.tone.frequency.setTargetAtTime(next, time(), next > 10000 ? 0.12 : 0.07);
      }
      let lift: { x: number; z: number } | null = null;
      for (const p of sim.land.props) if (p.kind === 'lift') lift = p;
      fx.update(dt, lift);
    },
  };
}
