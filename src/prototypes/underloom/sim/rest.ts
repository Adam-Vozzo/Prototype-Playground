import * as T from 'three';
import type { Area, Entity, Game, Spawn, V3 } from '../game/types';
import type { Loom } from '../game/game';
import { dawn } from './cycle';
import { pickup } from './props';

export { offerFood } from './food';

export interface RestOptions {
  /** Which bed, so a death or a reload can find it again. */
  id?: string;
  yaw?: number;
  /** Where the hero stands afterwards. */
  out?: V3;
}
interface Bed {
  id: string;
  area: string;
  at: V3;
  yaw: number;
}
const beds = new WeakMap<Game, Bed>();
const knots = new WeakMap<Game, Entity>();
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
    if (go !== 'sleep') return false;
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
      if (p.matter) Object.assign(p.matter, { wet: 0, heat: 0, charge: 0, snared: 0 });
      p.place(opts.out ?? bed, yaw);
      loom.rigging.reset(game);
      dawn(game);
      remember(game, { id: opts.id ?? 'start', area: game.area.id, at: (opts.out ?? bed).clone(), yaw });
    }, 0.8);
  } finally {
    p.freeze(false);
    asleep = false;
  }
  game.bus.emit('sleep', { at: bed, ok: fed });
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
function remember(game: Game, bed: Bed) {
  beds.set(game, bed);
  const { flags } = game.save;
  flags['bed.x'] = bed.at.x;
  flags['bed.y'] = bed.at.y;
  flags['bed.z'] = bed.at.z;
  flags['bed.yaw'] = bed.yaw;
  flags['bed.sampler'] = bed.area === 'sampler' ? 1 : 0;
  game.save.spawn = bed.id;
  (game as Loom).persist();
}

/* ---- dying ---- */
/** Half your lint stays where you fell, tied in a knot, until you come back or fall again. */
function dropKnot(game: Game) {
  const p = game.player,
    n = Math.floor(p.lint / 2),
    f = game.save.flags;
  if (n < 1) return;
  p.lint -= n;
  game.save.lint = p.lint;
  // Not down a hole: where they last stood is close enough.
  const at = p.pos.y > game.area.floor + 1 ? p.pos : p.pos.clone().setY(game.area.floor + 6);
  Object.assign(f, { 'knot.n': n, 'knot.x': at.x, 'knot.y': at.y, 'knot.z': at.z, 'knot.sampler': game.area.id === 'sampler' ? 1 : 0 });
}
function layKnot(game: Game) {
  const f = game.save.flags;
  if (!f['knot.n'] || !!f['knot.sampler'] !== (game.area.id === 'sampler')) return;
  for (const e of game.things.all) if (e.name === 'knot') e.gone = true;
  const e = pickup(game, 'lint', new T.Vector3(f['knot.x'], f['knot.y'] + 0.3, f['knot.z']), f['knot.n']);
  e.name = 'knot';
  knots.set(game, e);
  e.vel.set(0, 1, 0);
}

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

export function startRest(game: Game) {
  const loom = game as Loom;
  let dying = false;
  game.bus.on('death', ({ who, cause }) => {
    if (who !== game.player || dying) return;
    dying = true;
    count(game, 'deaths');
    count(game, 'death.' + cause);
    void (async () => {
      await pause(game, 1.5);
      if (game.signal.aborted) return;
      dropKnot(game);
      const p = game.player,
        area = game.area,
        station = nearest(area, p.pos),
        bed = station ? null : beds.get(game);
      const wake = () => {
        p.heal(p.hpMax);
        p.thread = Math.max(p.thread, 3);
        if (p.matter) Object.assign(p.matter, { wet: 0, heat: 0, charge: 0, snared: 0 });
        recall(game);
        dawn(game, false);
      };
      if (bed && bed.area !== area.id) {
        await game.go(bed.area as typeof game.area.id, bed.id);
        wake();
      } else
        await game.ui.fade(() => {
          const spawn = station ?? area.spawns[game.save.spawn] ?? area.spawns.start;
          p.place(bed?.at ?? spawn.pos, bed?.yaw ?? spawn.yaw);
          wake();
          loom.rigging.reset(game);
          layKnot(game);
        }, 0.7);
      loom.persist();
      dying = false;
      const left = game.save.flags['knot.n'];
      game.ui.title(last[cause] ?? 'You came undone', left ? `${left} lint is tied in a knot where you fell.` : 'Somebody has wound you back up.');
    })();
  });
  // The knot is picked up like any lint; the bag just has to be forgotten.
  game.bus.on('pickup', () => {
    if (knots.get(game)?.gone) game.save.flags['knot.n'] = 0;
  });
  game.bus.on('area', ({ id }) => {
    const f = game.save.flags;
    count(game, 'been.' + id);
    if (!beds.has(game) && f['bed.y'] !== undefined && !!f['bed.sampler'] === (id === 'sampler')) {
      // First load of a saved game: wake where they slept.
      const bed = { id: game.save.spawn, area: id, at: new T.Vector3(f['bed.x'], f['bed.y'], f['bed.z']), yaw: f['bed.yaw'] };
      beds.set(game, bed);
      if (bed.id !== 'start' && !game.area.spawns[bed.id]) {
        game.player.place(bed.at, bed.yaw);
        loom.rigging.reset(game);
      }
    } else {
      const bed = beds.get(game);
      if (bed && bed.area === id && game.save.spawn === bed.id && !game.area.spawns[bed.id]) {
        game.player.place(bed.at, bed.yaw);
        loom.rigging.reset(game);
      }
    }
    layKnot(game);
  });
}
/** Tallies that people in Selvage like to bring up. */
const count = (game: Game, flag: string) => (game.save.flags[flag] = (game.save.flags[flag] ?? 0) + 1);
const last: Partial<Record<string, string>> = {
  beat: 'You were pressed flat',
  burn: 'You caught',
  shock: 'You conducted',
  fall: 'The floor was further than it looked',
  bite: 'You were eaten, mostly',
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
