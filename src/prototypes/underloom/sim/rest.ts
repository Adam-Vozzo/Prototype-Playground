/**
 * Beds, knots and dying. A bed is a room and a place in it (`save.bedRoom`, `save.spawn`), and that is where you wake, whether you
 * slept, died or closed the page. Dying leaves half your lint in a knot (`save.knotRoom`) on the last good ground you stood on; it is
 * laid again whenever its room is put up. Once a Beat has gone over it, it is at the foot of your bed instead, tied by somebody who can
 * tie knots: nobody should have to go back to what has just killed them. Who does that is never said.
 * Everything about a death is written down the moment it happens, not when you wake.
 */
import * as T from 'three';
import type { Area, Entity, Game, HitKind, Spawn, V3 } from '../game/types';
import type { Loom } from '../game/game';
import { root } from '../game/bus';
import type { Solids } from '../game/solids';
import { SURFACES } from '../game/surfaces';
import { Skin } from '../look/materials';
import type { Site } from '../world/room';
import { flagTerm, met } from '../world/need';
import { dawn } from './cycle';
import { chemistry } from './elements';
import { card, dress, goods } from './goods/base';
import { shape, type Finish } from './goods/carve';
import { payLint } from './purse';

export { offerFood } from './food';

export interface RestOptions {
  /** Which bed, so a death or a reload can find it again. Left out: you lay down where you were, and wake there. */
  id?: string;
  yaw?: number;
  /** Where the hero stands afterwards. */
  out?: V3;
}
/** What is kept for one game while it runs. */
interface Kept {
  knot: Entity | null;
  /** The last places the hero stood that one could go back to, newest last. */
  steps: { room: string; at: V3 }[];
  dying: { cause: HitKind; left: number; where: string } | null;
  /** The Sampler's, which nothing remembers. */
  mat: Spawn | null;
}
const kept = new WeakMap<Game, Kept>();
function keptOf(game: Game): Kept {
  game = root(game);
  let k = kept.get(game);
  if (!k) kept.set(game, (k = { knot: null, steps: [], dying: null, mat: null }));
  return k;
}
/** The name of a place to wake that isn't a bed: beside a Fleece, say. */
const CAMP = 'camp';
let asleep = false;

const waking = [
  ['Morning, or the word for it', 'Something has combed the dust into rows.'],
  ['You have been put back', 'The quilt is tucked in on the side you did not sleep on.'],
  ['The reed has been and gone', 'Every loose thing outside is a little to the left.'],
  ['You slept', 'So did whatever was walking about on the roof.'],
  ['Up', 'You dreamed of a room with no thread in it. There was nothing to hold.'],
];
const hungry: [string, string] = ['You lay down hungry', 'Your body had a look round for something to mend you with, and found the cupboard bare.'];

/** Sleep: costs food, mends, brings the pins home, saves, and lets the Beat go over. Resolves true if it did any good. */
export async function rest(game: Game, at?: V3, opts: RestOptions = {}): Promise<boolean> {
  game = root(game);
  const p = game.player,
    loom = game as Loom;
  if (asleep || p.hp <= 0) return false;
  const fed = p.food >= p.foodSleep;
  if (!fed) {
    const go = await game.ui.choose(
      'You are too hungry to mend',
      [
        { id: 'sleep', label: 'Sleep anyway', detail: 'The Beat will pass over. Nothing will heal.' },
        { id: 'stay', label: 'Go and find something', detail: `A night costs ${p.foodSleep} food. You have ${p.food}.` },
      ],
      'Nibs, buns, and whatever Mother Oakum has on.',
    );
    if (go !== 'sleep' || p.hp <= 0) return false;
  }
  asleep = true;
  p.freeze(true);
  const bed = (at ?? p.pos).clone(),
    yaw = opts.yaw ?? p.yaw;
  game.sound.play('sleep', bed);
  try {
    await game.ui.fade(() => {
      if (fed) {
        p.food -= p.foodSleep;
        p.heal(p.hpMax);
        p.thread = Math.max(p.thread, Math.ceil(p.threadMax / 2));
      }
      recall(game);
      dry(game);
      p.place(opts.out ?? bed, yaw);
      loom.rigging.reset(game);
      dawn(game);
      remember(game, opts.id, opts.out ?? bed, yaw);
      // Told while it is dark, so that whoever moved about in the night has done it by the time you look.
      game.bus.emit('sleep', { at: bed, ok: fed });
    }, 0.8);
  } finally {
    p.freeze(false);
    asleep = false;
  }
  const nights = (game.save.flags.nights = (game.save.flags.nights ?? 0) + 1);
  loom.persist();
  const [title, line] = fed ? waking[(nights - 1) % waking.length] : hungry;
  game.ui.title(title, line);
  return fed;
}
/** Pins come home, wherever they were left. */
function recall(game: Game) {
  for (const e of game.things.tagged('pin')) if (e.kind === 'pin') e.gone = true;
  game.player.pins = game.player.pinsMax;
}
/** Whatever was the matter with you. */
function dry({ player: p }: Game) {
  if (p.matter) Object.assign(p.matter, { wet: 0, heat: 0, charge: 0, snared: 0 });
  p.cold = 0;
  p.breath = undefined;
}
/** This is where you wake from now on. */
function remember(game: Game, id: string | undefined, at: V3, yaw: number) {
  const { save } = game,
    room = game.world?.here?.id;
  if (!room) return void (keptOf(game).mat = { pos: at.clone(), yaw });
  save.bedRoom = room;
  save.spawn = id ?? CAMP;
  if (id) delete save.camp;
  else save.camp = { at: at.toArray() as [number, number, number], yaw };
  game.world!.here!.area.spawns[save.spawn] ??= { pos: at.clone(), yaw };
  if (!id) game.world!.here!.area.spawns[CAMP] = { pos: at.clone(), yaw };
}

/* ---- where one can stand ---- */
const down = new T.Vector3(0, -1, 0),
  v = new T.Vector3(),
  q = new T.Vector3();
/** The dry, level, harmless ground under a point, if there is any. Nothing that moves counts. */
function firm(solids: Solids, p: V3, fall = 1.2): V3 | null {
  const h = solids.ray(v.copy(p).setY(p.y + 0.6), down, fall + 0.6);
  if (!h || h.mover || h.normal.y < 0.8 || SURFACES[h.surface].hurt) return null;
  q.copy(h.point).y += 0.25;
  return solids.zone('water', q) || solids.zone('hurt', q) ? null : h.point.clone();
}
/** Enough of it to put something down on. */
function broad(solids: Solids, p: V3): boolean {
  for (const [x, z] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) {
    const h = solids.ray(v.set(p.x + x, p.y + 0.5, p.z + z), down, 1);
    if (!h || h.mover) return false;
  }
  return true;
}
/** Metres to the nearest doorway of a room, on the level. A thing left on a sill keeps the shutter up. */
function sill(site: Site, p: V3): number {
  let d = Infinity;
  for (const s of Object.values(site.doors)) {
    const { x, y, z } = site.p(...s.at),
      along = s.face === 'e' || s.face === 'w',
      flat = s.face === 'up' || s.face === 'down',
      out = (off: number, half: number) => Math.max(0, Math.abs(off) - half);
    if (Math.abs(y - p.y) < 3) d = Math.min(d, Math.hypot(out(p.x - x, along ? 0 : s.wide / 2), out(p.z - z, along ? s.wide / 2 : flat ? s.high / 2 : 0)));
  }
  return d;
}

/**
 * Every room one can walk to from another with what the hero has now: gates met, latches lifted, shut doors shut. It takes the
 * plan's word for what each room asks.
 */
export function within(game: Game, from: string): Set<string> {
  const { save, player } = game,
    atlas = game.world!.atlas,
    out = new Set([from]);
  for (const id of out)
    for (const d of atlas.rooms.get(id)?.doors ?? []) {
      const need = id === d.a ? d.needs : d.kind === 'drop' ? (d.back ?? 'never') : (d.back ?? d.needs),
        // Once open, a latch or a seal asks for nothing more.
        open = !!save.doors[d.id] || (met(need, (t) => player.has(t)) && (d.kind !== 'latch' || d.from === id));
      if (open) out.add(atlas.across(d, id));
    }
  return out;
}

/* ---- the knot ---- */
/** Half your lint, on the last good ground you stood on, until you come back or fall again. False if there was nothing to drop. */
function dropKnot(game: Game): boolean {
  const p = game.player,
    k = keptOf(game),
    { save } = game,
    n = Math.floor(p.lint / 2);
  if (n < 1) return false;
  p.lint -= n;
  save.lint = p.lint;
  let foot: Kept['steps'][number] | null = null;
  if (game.world) {
    const open = within(game, save.bedRoom || save.room);
    for (let i = k.steps.length - 1; i >= 0 && !foot; i--) {
      const s = k.steps[i],
        plan = game.world.atlas.rooms.get(s.room)?.plan;
      // Not in with whatever killed you, if it is the sort of thing that shuts the door first; and nowhere you couldn't go again.
      const lair = plan?.role === 'boss' && s.room !== save.bedRoom && !!plan.events?.some((e) => !save.events[flagTerm(e.flag)]);
      if (!lair && open.has(s.room)) foot = s;
    }
  } else {
    const at = p.pos.y > game.area.floor + 1 ? p.pos : k.steps.at(-1)?.at;
    if (at) foot = { room: 'sampler', at: at.clone() };
  }
  if (foot) lay(game, n, foot.room, foot.at);
  else bring(game, n);
  return true;
}
function lay(game: Game, n: number, room: string, at: V3 | null, neat = false) {
  const { save } = game,
    { flags } = save;
  forget(game);
  save.knotRoom = room;
  flags['knot.n'] = n;
  if (neat) flags['knot.neat'] = 1;
  if (at) Object.assign(flags, { 'knot.x': at.x, 'knot.y': at.y, 'knot.z': at.z });
  const site = game.world?.sites.get(room);
  if (!game.world) untangle(game);
  else if (site?.awake) furnish(site);
}
/** Somebody has fetched it to where you sleep, and won't say who. */
function bring(game: Game, n = game.save.flags['knot.n'] ?? 0) {
  lay(game, n, game.save.bedRoom || game.save.room, null, true);
}
/** A Beat has gone over it: it is fetched as soon as nobody would see it go or come. In the dark is as good as any time. */
function fetched(game: Game, dark = false) {
  const { save, world } = game,
    { flags } = save;
  if (!flags['knot.due'] || !world) return;
  const seen = (id: string) => {
    const s = world.sites.get(id);
    return !!s?.awake && s.group.visible;
  };
  if (dark || !(seen(save.knotRoom) || seen(save.bedRoom || save.room))) bring(game);
}
/** Lying out there when a Beat comes down. */
function overdue(game: Game) {
  const { flags, knotRoom } = game.save;
  if (flags['knot.n'] && !flags['knot.neat'] && knotRoom && knotRoom !== 'sampler') flags['knot.due'] = 1;
}
function forget(game: Game) {
  const k = keptOf(game),
    { flags } = game.save;
  if (k.knot) k.knot.gone = true;
  k.knot = null;
  game.save.knotRoom = '';
  for (const f of ['n', 'x', 'y', 'z', 'sampler', 'neat', 'due']) delete flags['knot.' + f];
}
/** Is it still somewhere one can get to? Things shut behind people. */
function mind(game: Game) {
  const { save, world } = game;
  if (!world || !save.flags['knot.n'] || !save.knotRoom || save.knotRoom === 'sampler') return;
  if (!within(game, save.bedRoom || save.room).has(save.knotRoom)) bring(game);
}

/**
 * What a room owes the hero, put in when it is made and again whenever it wakes: the knot they dropped in it, and a place to get up
 * from if they slept there rough. world/room.ts calls it.
 */
export function furnish(site: Site) {
  const game = root(site.window),
    { save } = game,
    k = keptOf(game);
  if (save.camp && save.bedRoom === site.id) site.area.spawns[CAMP] = { pos: new T.Vector3(...save.camp.at), yaw: save.camp.yaw };
  if (save.knotRoom !== site.id || !save.flags['knot.n'] || (k.knot && !k.knot.gone)) return;
  const f = save.flags,
    { solids } = site,
    where = f['knot.y'] === undefined ? null : new T.Vector3(f['knot.x'], f['knot.y'], f['knot.z']);
  // The room may have been rebuilt, or flooded, since.
  let at = where && firm(solids, where);
  if (!at) {
    const { spawns } = site.area,
      list = [spawns[save.bedRoom === site.id ? save.spawn : ''], ...Object.values(site.doors).map((d) => spawns[d.id]), spawns.start].filter((s) => !!s);
    for (const s of list) {
      if (at) break;
      for (const far of [1.5, 0.9, 0]) at ??= firm(solids, q.set(s.pos.x + Math.cos(s.yaw) * far, s.pos.y, s.pos.z - Math.sin(s.yaw) * far).clone(), site.box.max.y - site.box.min.y);
    }
    at ??= (where ?? list[0]?.pos ?? site.box.getCenter(new T.Vector3())).clone();
  }
  Object.assign(f, { 'knot.x': at.x, 'knot.y': at.y, 'knot.z': at.z });
  const e = (k.knot = knot(site.window, at, f['knot.n'], !!f['knot.neat']));
  game.world!.owner.set(e, site);
}
function untangle(game: Game) {
  const f = game.save.flags,
    k = keptOf(game);
  if (game.world || !f['knot.n'] || game.save.knotRoom !== 'sampler') return;
  if (k.knot) k.knot.gone = true;
  k.knot = knot(game, new T.Vector3(f['knot.x'], f['knot.y'], f['knot.z']), f['knot.n']);
}

const ink = new T.Color(),
  saffron = new T.Color(0xe9b44c),
  glow = new T.Color(0xffdf9a);
/**
 * A handful of lint tied up in saffron thread, with the loose end standing up out of it as if it had been told to wait. It is not a
 * 'pickup', because Snips carry those off to where nobody can follow. `neat`: not your own work. A double bow, and bound crosswise.
 */
function knot(game: Game, at: V3, n: number, neat = false): Entity {
  const skin = new Skin(),
    wool: Finish = { tile: 'sack', tint: 0xe9e1cc },
    cord: Finish = { tile: 'wound', tint: 0xe9b44c },
    big = 1 + Math.min(1, n / 160) * 0.5;
  const node = dress(
    shape(neat ? 'knot-neat' : 'knot', (c) => {
      c.lathe(0, 0, 0, [[0, 0.1], [0.06, 0.2], [0.17, 0.215], [0.27, 0.12], [0.31, 0.05], [0.36, 0.1], [0.4, 0.07]], 9, wool);
      c.lathe(0, 0.285, 0, [[0, 0.075], [0.03, 0.09], [0.06, 0.07]], 8, cord, { caps: false });
      for (const s of [-1, 1]) c.at(s * 0.09, 0.32, 0, 0, 0, s * -0.7, () => c.hoop(0, 0, 0, 0.075, 0.016, 8, cord));
      if (neat) {
        for (const s of [-1, 1]) c.at(s * 0.15, 0.3, 0, 0, 0, s * -1.25, () => c.hoop(0, 0, 0, 0.115, 0.018, 10, cord));
        for (const a of [0, Math.PI / 2]) c.at(0, 0.135, 0, 0, a, 0, () => c.hoop(0, 0, 0, 0.212, 0.014, 14, cord));
      }
      c.at(0, 0.115, 0, 0, 0, neat ? 0 : 0.16, () => c.lathe(0, -0.015, 0, [[0, 0.213], [0.03, 0.215]], 9, cord, { caps: false }));
      c.shade((_x, y) => 0.7 + 0.3 * Math.min(1, y / 0.2));
    }),
    skin,
  );
  node.scale.setScalar(big);
  const e = goods(game, 'knot', node, skin, at, { id: 'knot', yaw: Math.random() * 6 }, [], 0.5),
    mid = new T.Vector3();
  let t = Math.random() * 6,
    near = 0;
  e.name = 'knot';
  e.radius = 0.25;
  e.height = 0.5;
  e.matter = undefined;
  e.scan = () => card('knot', 'Your Knot', 'YOURS', 'use', neat ? 'Half of what you were carrying, done up in thread. You would have used one bow. This has two, and the ends are the same length.' : "Half of what you were carrying, done up in thread. It is your own knot. You don't remember tying it, and you would have done it better.", [`Lint: ${n}`, 'Keeps: until you fall again']);
  e.update = (dt, g) => {
    t += dt;
    const p = g.player,
      d = p.hp > 0 ? mid.copy(p.pos).setY(p.pos.y + 0.4).distanceTo(e.pos) : 9;
    // It knows you: the nearer you are the more it wags.
    near += ((d < 6 ? 1 : 0) - near) * (1 - Math.exp(-dt * 5));
    node.position.copy(e.pos);
    node.rotation.set(0, e.yaw, Math.sin(t * (3 + near * 9)) * (0.02 + near * 0.07));
    e.lit(dt);
    const s = chemistry(g).strokes,
      tall = (1.5 + near * 0.3) * big;
    mid.set(e.pos.x, e.pos.y + 0.34 * big, e.pos.z);
    ink.copy(saffron);
    for (let i = 1; i <= 7; i++) {
      const k = i / 7,
        w = k * (0.16 + near * 0.1);
      q.set(e.pos.x + Math.sin(t * 1.7 - k * 3) * w, e.pos.y + 0.34 * big + k * tall, e.pos.z + Math.cos(t * 1.3 - k * 2.6) * w);
      s.line(mid, q, 0.07, 'thread', 0, ink, 1 - k * 0.55, 0.35);
      mid.copy(q);
    }
    s.card(q.copy(e.pos).setY(e.pos.y + 0.4), 1.7 + 0.12 * Math.sin(t * 2.4), 'halo', 0, glow, 0.34, 1);
    if (d < 1.15) take(g);
  };
  function take(g: Game) {
    e.gone = true;
    q.copy(e.pos).y += 0.4;
    forget(g);
    payLint(g, n);
    g.sound.play('pickup-lint', q);
    g.sound.play('mend', q, { gain: 0.5, pitch: 1.3 });
    g.fx.burst('lint', q, { count: 8 + Math.min(16, n / 4) });
    g.fx.burst('thread', q, { count: 12, color: 0xe9b44c, speed: 3 });
    g.fx.word('+' + n, q, 0xe9b44c);
    g.bus.emit('pickup', { kind: 'knot', at: q.clone(), count: n });
    g.ui.toast(neat ? 'It takes a while to undo. Whoever tied it has tied a great many.' : 'It comes undone at once. It was only waiting for you.', 'good');
  }
  return game.things.add(e);
}

/* ---- dying ---- */
/** Seconds lying there, before the light goes. */
const FALL = 1.25;
/** Where there are stations, you wake at the one you were trying, not back in bed: falling off things is what it's for. */
function nearest(area: Area, fell: V3): Spawn | null {
  let best: Spawn | null = null,
    d = Infinity;
  for (const s of area.stations ?? []) {
    const spawn = area.spawns[s.id],
      far = spawn ? spawn.pos.distanceToSquared(fell) : Infinity;
    if (far < d) {
      d = far;
      best = spawn;
    }
  }
  return best;
}

/** Returns the step: it notes where the hero has stood, and keeps a body from falling out of the world. */
export function startRest(game: Game): (dt: number) => void {
  const loom = game as Loom,
    k = keptOf(game);
  /** What the Toll had left to run when they fell. */
  let clock = 0,
    look = 0;
  /** Whole again, at the bed, in the dark. From here on they can die again. */
  const wake = () => {
    const p = game.player,
      { cause, left, where } = k.dying!,
      calm = game.cycle.phase === 'calm' && clock > 0;
    p.heal(p.hpMax);
    p.thread = Math.max(p.thread, 3);
    dry(game);
    recall(game);
    // The world hasn't waited, but nobody is woken by a bell for something they slept through.
    if (calm && Number.isFinite(game.cycle.left)) game.cycle.left = Math.min(game.cycle.left, Math.max(150, clock));
    fetched(game, true);
    k.steps = [];
    k.dying = null;
    loom.persist();
    game.ui.title(last[cause] ?? 'You came undone', left ? `${left} lint is tied in a knot ${places[game.save.flags['knot.neat'] ? 'bed' : where]}` : 'Somebody has wound you back up.');
  };
  async function die(cause: HitKind) {
    const area = game.area,
      { save } = game;
    clock = game.cycle.phase === 'calm' ? game.cycle.left : 0;
    const dropped = dropKnot(game),
      at = save.knotRoom,
      { 'knot.n': n = 0, 'knot.y': y } = save.flags;
    const mine = (k.dying = { cause, left: n, where: !dropped ? 'old' : at === (area.room ?? 'sampler') ? 'here' : y === undefined || at === save.bedRoom ? 'bed' : 'near' });
    loom.persist();
    const bed = save.bedRoom || save.room;
    game.world?.expect(bed);
    await pause(game, FALL);
    if (game.world) {
      // If somebody else is taking them somewhere just now, it is there that they wake.
      while (k.dying === mine && !game.signal.aborted && !(await game.go('world', `${bed}:${save.spawn}`, { quiet: true, patience: 700 }))) await new Promise((r) => setTimeout(r, 60));
      if (!k.dying) game.world?.expect(null);
    } else
      await game.ui.fade(() => {
        const spawn = nearest(area, game.player.pos) ?? k.mat ?? area.spawns.start;
        game.player.place(spawn.pos, spawn.yaw);
        dawn(game, false);
        wake();
        loom.rigging.reset(game);
        untangle(game);
      }, 0.5);
  }
  game.bus.on('death', ({ who, cause }) => {
    if (who !== game.player || k.dying) return;
    count(game, 'deaths');
    count(game, 'death.' + cause);
    void die(cause);
  });
  game.bus.on('area', ({ id }) => {
    count(game, 'been.' + id);
    if (k.dying) wake();
    else k.steps = [];
    untangle(game);
    mind(game);
  });
  game.bus.on('flag', () => mind(game));
  game.bus.on('cycle', ({ phase }) => phase === 'hush' && overdue(game));
  game.bus.on('sleep', () => {
    overdue(game);
    fetched(game, true);
  });

  return (dt) => {
    const p = game.player,
      here = game.world?.here;
    if (k.dying && p.hp <= 0) {
      // The hole under the world has a rescue of its own, which is for the living.
      if (p.pos.y < game.area.floor + 1) {
        p.pos.y = game.area.floor + 1;
        p.vel.set(0, 0, 0);
      }
      return;
    }
    if ((look -= dt) > 0) return;
    look = 0.12;
    fetched(game);
    if (p.hp <= 0 || !p.grounded || p.move !== 'ground' || p.seizedBy) return;
    const last = k.steps.at(-1);
    if (here ? !here.contains(p.pos, 0.1) || sill(here, p.pos) < 1.3 : false) return;
    const at = firm(game.solids, p.pos, 0.3);
    if (!at || !broad(game.solids, at)) return;
    const room = here?.id ?? 'sampler';
    if (last && last.room === room && last.at.distanceToSquared(at) < 1) last.at.copy(at);
    else k.steps.push({ room, at });
    if (k.steps.length > 40) k.steps.shift();
  };
}
const places: Record<string, string> = { here: 'where you fell.', near: 'where you last had your feet under you.', bed: 'by the bed. Nobody will say who fetched it.', old: 'where you left it.' };
/** Tallies that people in Selvage like to bring up. */
const count = (game: Game, flag: string) => (game.save.flags[flag] = (game.save.flags[flag] ?? 0) + 1);
const last: Partial<Record<HitKind, string>> = {
  beat: 'You were pressed flat',
  burn: 'You caught',
  shock: 'You conducted',
  fall: 'The floor was further than it looked',
  bite: 'You were eaten, mostly',
  drown: 'The water got in',
};
/** Waits in game time where it can, so a paused game stays paused. */
const pause = (game: Game, seconds: number) =>
  new Promise<void>((done) => {
    const until = game.time + seconds,
      timer = setInterval(() => {
        if (game.time < until && !game.signal.aborted) return;
        clearInterval(timer);
        done();
      }, 30);
  });
