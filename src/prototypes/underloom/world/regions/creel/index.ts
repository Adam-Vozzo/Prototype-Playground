/** What moves, lives and can be used in the Creel, by room. See "How to build a room" in docs/underloom/engine.md. */
import * as T from 'three';
import type { Palette } from '../../../game/types';
import { changed } from '../../../ui/known';
import type { Lives, Room } from '../../types';
import { made } from '../../../fauna/fauna';
import { person, scene, seen } from '../../../story';
import { boss, bosses, type BossId } from '../../../bosses';
import { knot } from './cops';
import { shaft } from '../../../look/glow';
import { beam, deco, tube, turned } from '../../kits/common';
import { china } from '../../../sim/goods/china';
import { bobbin, hue, RED } from '../../kits/creel';
import { cage, clerkLadder, conveyor, furnish, looseEnds, marks, roller, ropeLadder, spots, stairOnThread, threadOf } from './machines';
import { basket, feathers, handle, jealous, late, many, queue, sleepers } from './crowds';
import { BELTS, BELT_WIDE, CAGE, LATE, NEST, REELS, ROADS, THREADS, WEB, WHEEL } from './sites';
import selvage from '../selvage/palette';
import { shuttleStop } from '../selvage/stop';

const bedAt = (r: Room) => {
  const q = r.mark('bed');
  r.bed(q.at, { yaw: q.yaw });
};

/** Things to read, by room: where, and what. Counted from the room's middle. */
type Card = [id: string, at: [number, number, number], title: string, sort: string, text: string, radius?: number, also?: [number, number, number][]];
const cards: Record<string, Card[]> = {
  beltfoot: [['cr-belt-wheel', [-11, 2.6, 2.6], 'The Roving Belt', 'TWO FLIGHTS', 'The wool goes all the way round the end and into the hopper. Passengers for the second belt get off a little earlier.', 2.2]],
  lowracks: [
    ['cr-road', [-0.85, 0.34, 27.4], 'A Road', 'ONE BOBBIN WIDE', "Two rails, and a buffer at each end. The buffers have teeth marks in them, low down. Somebody's children played here, and stopped suddenly.", 0.4],
    ['cr-basket', [4.3, 0.8, 8], 'A Basket', 'OCCUPIED', 'It goes up when something else goes along. The tenant has not been consulted.', 1.3],
    ['cr-chute', [-7.1, 0.7, 29], 'Goods Chute', 'THRUMS, SEVENTEEN METRES', 'For sending ends down. Nobody had thought about anything wanting to come up.', 2, [[-7.1, 0.7, 28.2]]],
  ],
  counting: [['cr-desk', [0.1, 0.8, 2.4], 'The Counting Desk', 'THREE DRAWERS', 'The bottom one was for green, the middle one for yellow and the top one for red. All three are for getting up now.', 1.4]],
  turning: [['cr-wheel', [WHEEL.x + 0.55, 0.2, WHEEL.z], 'The Drive Wheel', 'ONE HOLE', 'Pin the wheel to stop the stair sinking. The hole in the rim is a thumb wide and bright with scratches.', WHEEL.r]],
  spindles: [['cr-collar', [13.1, 1.28, 10.9], 'A Collar', 'A REACHER’S REST', 'A Reacher could sit here and put both feet up. They fitted one wherever a hand had to change threads.', 1.3]],
  crabshelf: [
    ['cr-queue', [3, 0, -8.5], 'A Queue', 'IN ORDER OF SIZE', 'Each has taken the measurements of the house immediately ahead. Only the first needs a new one.', 2.2],
    ['cr-vacant', [-7.2, 1.2, -7.2], 'The Best Shell in the Creel', 'VACANT', "Dry, quiet, no stairs. The gentleman at the head of the queue has tried it on twice. He can't get the door shut behind him.", 1.5],
  ],
  highracks: [['cr-notch', [-10.6, 28.7, 15.8], 'A Notch', 'CUT WITH A GOOD KNIFE', "One on every eleventh upright, at the height of a tall person's elbow. They would have been leaning here, looking at the view, on somebody else's time."]],
  windgap: [['cr-plank', [-7.6, 41.5, 12.6], 'A Missing Plank', 'TEN INCHES BY ALL OF IT', 'The nails are bent outward. It was taken off from in here, by somebody who wanted to see.']],
  washing: [['cr-asleep', [23, 2.1, 5], 'A Line of Snips', 'ASLEEP', 'A slow foot can go under the lot. Wake one and it tells the next, apparently in confidence.', 1.6, [[0, 1.7, 5], [-23, 2.1, 5]]]],
  threadbridge: [['cr-nine', [9.8, 42.8, 0], 'Nine Threads', 'STILL ON THE BOOKS', 'She cuts a thread each time she passes. The red one in the next room holds up a chandelier. Somebody has left a loop of it on the boards.', 1.5, [[9.5, 44.45, 0]]]],
  run: [['cr-run', [-10.6, 19.3, -2], 'A Run', 'ONE STITCH DROPPED', 'There were fourteen rungs when it was noticed. Every row that comes undone puts in another.', 2]],
  hoist: [['cr-plate', [-3.46, 31.4, -4], 'A Brass Plate', 'GOODS ONLY', 'SELVAGE, 1 FLOOR. Somebody has scratched under it, quite neatly: AND A LONG WAIT.']],
  reacher: [['cr-finger', [-3, 1.4, -1.3], 'A Thread', 'UNDER ONE FINGER', 'There is a groove. It is in the finger, not in the thread.', 1.7]],
  flue: [['cr-air', [0, 17.3, -1], 'Warm Air', 'TEN THOUSAND BEARINGS', 'It has been going up since they were last oiled. It smells of a kitchen with nobody in it.', 3, [[4.7, 0.7, 0]]]],
};
const read = (r: Room) => {
  // Some things are seen from opposite sides of a solid, or stretch across the room. All sights of one thing share a log entry.
  for (const [id, at, title, sort, text, radius, also] of cards[r.id.split('.')[1]] ?? []) {
    r.read(id, r.p(...at), { title, sort, text }, radius);
    for (const p of also ?? []) r.read(id, r.p(...p), { title, sort, text }, radius);
  }
};
/** Where the hoist's side is open to the town, the town's air comes in: one is in its light while the cage is still coming down through its roofs. */
function outdoors(r: Room) {
  const { game } = r,
    world = game.world!,
    base = r.p(0, 0, 0).y,
    // The town as it is: under water, until somebody has cleared the drain.
    light = r.flag('#treadler') && !r.flag('#drained') ? selvage.selvageWash : selvage.selvageSun,
    air = { ...light, ...light.out },
    [fogNear, fogFar] = air.vista ?? [24, 442],
    // As world/stream.ts tunes it for the town itself. That hair of `blind` is so that the country behind the roofs is seen through it too.
    town: Palette = { ...air, hazy: 1, fogNear, fogFar, low: { color: -1, thickness: 0.75, soften: 26, ...air.low, y: base + CAGE.stops[1] + (air.low?.y ?? -7) }, blind: 0.01 };
  let on = false,
    since = 9;
  const lay = (k: number) => {
    if (k > 0 || on) world.veil(town, k);
    on = k > 0;
  };
  r.every((dt) => {
    const id = world.here?.id,
      up = game.player.pos.y - base;
    since = id === 'selvage.town' ? since + dt : 0;
    // Down from the roofs, and gone again as soon as the boards under the quay are overhead.
    if (id === r.id) lay(world.doors.get('cr-hoist')?.ajar ? T.MathUtils.smoothstep(up, 47, 53) : T.MathUtils.smoothstep(up, 74, 87));
    // In town that air is there of itself, as soon as it has turned.
    else if (id === 'selvage.town') lay(since < 1.3 && on ? 1 : 0);
  });
  r.off(game.bus.on('room', ({ id }) => void (id !== r.id && id !== 'selvage.town' && lay(0))));
  r.off(() => lay(0));
}

const lives: Lives = {
  async beltfoot(r) {
    furnish(r);
    for (const q of BELTS) conveyor(r, q, BELT_WIDE, 2.2, 0xe6ddca);
    // The wheel that drives them, and what they have dropped into the hopper.
    const wheel = r.m.part(() => {
      const iron = deco({ tex: 'iron', tint: 0x71604a }), oak = deco({ tex: 'beech', tint: 0xb17b48 });
      // Local y is the axle. Leave daylight between the spokes and turn the rim with them.
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, b = a + Math.PI / 8;
        beam(r.m, [1.88 * Math.sin(a), 0, 1.88 * Math.cos(a)], [1.88 * Math.sin(b), 0, 1.88 * Math.cos(b)], 0.34, 0.54, oak);
        if (i % 2 === 0) beam(r.m, [0, 0, 0], [1.84 * Math.sin(a), 0, 1.84 * Math.cos(a)], 0.21, 0.34, oak);
      }
      turned(r.m, 0, -0.34, 0, [[0, 0.4], [0.12, 0.52], [0.56, 0.52], [0.68, 0.4]], 12, iron);
      turned(r.m, 0, -0.18, 0, [[0, 2.065], [0.36, 2.065]], 16, iron, { caps: false });
    }), at = r.mark('wheel').at;
    r.m.place(wheel, 0, 0, 0);
    wheel.node.position.copy(at);
    wheel.node.rotation.order = 'YZX';
    wheel.node.rotation.z = Math.PI / 2;
    r.every((dt) => void (wheel.node.rotation.x -= dt * 1.3));
    const h = r.mark('hopper').at.clone().sub(r.p(0, 0, 0));
    for (const [x, z] of [[0.12, -1.51], [0.62, -1.16], [-0.31, 0.1], [1.35, 0.64], [0.88, 1.72]])
      r.prop('lint', [h.x + x, h.y + 0.4, h.z + z]);
    await r.life({ dens: { quill: spots(r, 'den') } });
  },
  async lowracks(r) {
    furnish(r);
    const [first] = ROADS.map((q) => roller(r, q, RED));
    basket(r, () => first.along / first.long, 'basket', 0.3);
    ropeLadder(r, r.mark('ladder'), 0, 'ladder');
    late(r, LATE);
    await r.breath();
    await person(r, 'threes', r.mark('stall'));
    jealous(r, r.p(...NEST));
    await r.life({ dens: { quill: spots(r, 'den'), nib: spots(r, 'den'), snips: [r.p(...NEST)] }, haunts: spots(r, 'haunt'), perches: spots(r, 'perch') });
  },
  async counting(r) {
    clerkLadder(r, false);
    shuttleStop(r, [4.01, 0, 4.24], [5.9, 0, 3.29], -Math.PI / 2, [5.9, 1.23, 6.42, -Math.PI / 2]);
    furnish(r);
    bedAt(r);
    const q = r.mark('plate'),
      o = r.p(0, 0, 0);
    china(r, {
      id: 'plate',
      form: 'dish',
      both: true,
      at: [q.at.x - o.x, q.at.y - o.y, q.at.z - o.z],
      yaw: q.yaw,
      wide: 3.7,
      high: 3.62,
      title: 'The Pay Plate',
      text: 'The wages were counted on to it and pushed through the hole, every Saturday, to whoever was next. One Saturday the plate was full and nobody was next. Somebody hooked it up in the hole, so as not to have to look through.',
      // What was on it that Saturday. One sees it only now.
      open: () => void r.item('cr-lint-1', r.mark('pay').at),
    });
    await person(r, 'quillon', r.mark('quillon'));
  },
  async turning(r) {
    furnish(r);
    stairOnThread(r);
    await r.life({ dens: { quill: spots(r, 'den') }, perches: spots(r, 'perch') });
  },
  async spindles(r) {
    furnish(r);
    // Until she is here to spin them herself, the lines are ordinary ones.
    if (!made('spinner')) for (const [a, b] of WEB) threadOf(r, knot(a, b), knot(b, a), 0xffefba, 0.068);
    await r.life({ dens: { spinner: spots(r, 'spinner'), nib: spots(r, 'den') }, perches: spots(r, 'web'), haunts: spots(r, 'larder') });
  },
  async crabshelf(r) {
    furnish(r);
    queue(r);
    await r.life({ haunts: spots(r, 'queue') });
  },
  async highracks(r) {
    clerkLadder(r, true);
    furnish(r);
    bedAt(r);
    await person(r, 'pim', r.mark('pim'));
    await r.life({ dens: { quill: spots(r, 'den') }, perches: spots(r, 'perch') });
  },
  // Nobody lives here. The height is enough company, and one shouldn't be pecked at while meeting it.
  async windgap(r) {
    furnish(r);
    // Two tugs. The first is yours.
    const silk = r.m.part(() => {
      const end = (i: number): [number, number, number] => [i - 12.4, i * (i - 24) / 88, 0];
      for (let i = 0; i < 24; i++) r.m.bar(end(i), end(i + 1), 0.044, { tex: 'twist', tint: 0xff7b37, glow: 0.91, solid: false }, 5);
    });
    r.m.place(silk, 0, 45.19, 9.8);
    const pin = r.p(11.6, 44.8, 9.8);
    let beat = 3;
    handle(r, 'cr-ninth-pull', pin, 'Tug Hester’s thread', () => {
      beat = 0;
      r.game.sound.play('quill.knock', pin, { pitch: 1.28 });
    }, () => beat >= 3);
    r.every(dt => {
      if (beat >= 3) return;
      beat += dt;
      if (beat >= 2 && beat - dt < 2) r.game.sound.play('quill.knock', r.p(-12.4, 45.19, 9.8), { pitch: 0.83 });
      silk.node.scale.y = 1 - 0.96 * Math.max(0, 1 - 4 * Math.abs(beat - 0.25), 1 - 3 * Math.abs(beat - 2.3));
    });
    r.read('cr-ninth', pin, { title: 'Rack Nine', text: 'This is Long Hester’s thread. It runs right across to rack nine. Give it one little pull and take your hand away. Wait.' }, 1.8);
    r.show('selvage.town', true);
    await r.life({ perches: spots(r, 'perch') });
  },
  async washing(r) {
    furnish(r);
    const all = ['low', 'mid', 'top', 'near'].flatMap((name) => {
      const p = spots(r, `line-${name}`),
        out: T.Vector3[] = [];
      p.forEach((a, i) => {
        const b = p[i + 1];
        if (i % 17 === 0) return;
        out.push(a.clone());
        // Leave the last low line at one sleeper per peg. The red reel shows through the gap.
        const between = name === 'near' && i >= 51 ? false : i % 3;
        if (b && b.distanceTo(a) < 5 && between) out.push(a.clone().lerp(b, 0.5));
      });
      return out;
    });
    sleepers(r, all);
    await r.breath();
    await r.life({ counts: { snips: 6 }, perches: spots(r, 'line-mid').filter((_, i) => i % 5 === 2) });
    const at = r.mark('sleeper').at;
    if (made('shears')) await r.spawn('shears', at.clone().sub(r.p(0, 0, 0)).toArray(), { mood: 'asleep', perches: [at], den: at });
  },
  threadbridge(r) {
    furnish(r);
    r.show('creel.run', true);
    const nine = Array.from({ length: THREADS.n }, (_, i) => {
      const z = (i - (THREADS.n - 1) / 2) * THREADS.apart;
      return [THREADS.one, THREADS.two].map((q) => threadOf(r, [q.a[0], q.a[1], z], [q.b[0], q.b[1], z], REELS[i]));
    });
    // Every half minute she comes by and takes one. It sings before it goes, and the Creel pays out another.
    let next = 14,
      doomed = -1;
    const cut: { i: number; back: number }[] = [];
    r.every((dt) => {
      if (r.flag('#dowager') && !cut.length && doomed < 0) return;
      next -= dt;
      for (const c of [...cut])
        if ((c.back -= dt) < 0) {
          nine[c.i].forEach((t) => t.mend());
          cut.splice(cut.indexOf(c), 1);
        }
      if (next < 2 && doomed < 0 && !r.flag('#dowager')) {
        const free = nine.map((_, i) => i).filter((i) => !cut.some((c) => c.i === i));
        doomed = free[Math.floor(r.rand() * free.length)];
        r.game.sound.play('heddle-string', r.p(0, 33, (doomed - 4) * THREADS.apart), { gain: 0.8 });
      }
      if (doomed >= 0) nine[doomed].forEach((t) => t.shake(Math.max(0, 2 - next)));
      if (next > 0) return;
      if (doomed >= 0) {
        nine[doomed].forEach((t) => t.cut());
        cut.push({ i: doomed, back: 75 });
        r.game.sound.play('line-snap', r.p(0, 33, (doomed - 4) * THREADS.apart));
      }
      doomed = -1;
      next = 28;
    });
  },
  async dowager(r) {
    furnish(r);
    bedAt(r);
    if ((bosses as string[]).includes('dowager')) return void (await boss(r, 'dowager' as BossId, {}));
    // She isn't here yet. Whoever comes by is let through for asking.
    if (!r.flag('#dowager')) {
      const e = handle(r, 'dowager', r.p(-18, 0, 7), 'Ask to be let by', () => {
        r.done('#dowager');
        e.gone = true;
      });
    }
  },
  async run(r) {
    furnish(r);
    looseEnds(r);
    // What day there is up at the window comes straight down through the dust, on to the cloth.
    const down = shaft(r.p(4, 59.2, 6), new T.Vector3(0, -1, 0), 43, 2.7, hue.day, 0.4, 1.35);
    r.game.scene.add(down);
    r.off(() => {
      down.removeFromParent();
      down.geometry.dispose();
      (down.material as T.Material).dispose();
    });
    r.read('cr-cut', r.mark('cut').at, { title: 'A Sample', sort: 'ONE END', text: 'The same thread as the one coming loose below. Both ends cut clean. Somebody tried the scissors first.' }, 0.45);
    // The ladder in the cloth. One row goes every second or so, slower the higher it has got, and what is behind it is daylight.
    const rows = 82,
      step = 0.5,
      whole = many(r, rows, () => r.m.box(0, 0, 0, 0.12, step, 2.4, deco({ tex: 'cloth', tint: 0xe2d4b4 }))),
      rungs = many(r, rows, () => tube(r.m, [[0, 0.25, -1.2], [0.08, 0, -0.6], [0.14, -0.11, 0],
        [0.1, 0, 0.6], [0, 0.25, 1.2]], 0.034, deco({ tex: 'twist', uv: 0.5, tint: 0x9a4825 }), { n: 4, caps: false })),
      m4 = new T.Matrix4(),
      o = r.mark('run').at,
      put = (i: number, open: boolean) => {
        m4.makeTranslation(o.x + 0.1, o.y + i * step, o.z);
        if (open) {
          whole.hide(i);
          m4.elements[5] = 0.7 + 0.52 * Math.sin(i * 2.13);
          m4.elements[9] = 0.047 * Math.sin(i * 3.08);
          rungs.put(i, m4);
        } else whole.put(i, m4), rungs.hide(i);
      },
      held = () => r.flag('#caught');
    let open = held() ? r.get('rows') || 60 : 14,
      left = 2;
    for (let i = 0; i < rows; i++) put(i, i < open);
    r.every((dt) => {
      if (held() || open >= rows - 2 || (left -= dt) > 0) return;
      put(open++, true);
      left = 0.7 + open * 0.05;
      r.game.sound.play('heddle-string', r.p(-11, 15.6 + open * step, -2), { gain: 0.25, pitch: 1.6 });
    });
    await r.breath();
    // The stitch is saved on contact, before the lesson takes the camera. Also catches a return from an older save.
    const g = r.game, p = g.player, hat = scene(r, 'snell.hat');
    // From the skylight the cage is right behind one's head. Bring the slit into view during a free fall.
    // As soon as they steer or look, leave the camera entirely to them.
    let landing = 0;
    const selvedge = r.p(-11, 21, -9);
    r.onEnter((from) => { landing = from === 'selvage.mooring' ? 0.65 : 0; });
    r.every((dt) => {
      if (landing <= 0) return;
      const { move, look } = g.input;
      if (p.aiming || p.vel.y > 0 || p.move === 'glide' || move.x || move.y || look.x || look.y || g.world?.here?.id !== r.id) {
        landing = 0;
        return;
      }
      if (p.grounded) landing -= dt;
      const camera = g.rigging, t = 1 - Math.exp(-2.6 * dt),
        turn = Math.atan2(selvedge.x - p.pos.x, selvedge.z - p.pos.z) - camera.yaw;
      camera.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * t;
      camera.pitch += (-0.21 - camera.pitch) * t;
    });
    let busy = false, settled = 0;
    r.every((dt) => {
      // A direct room link lends the whole kit for testing. Only the real pickup leaves a receipt.
      if (busy || g.world?.here?.id !== r.id || (!g.save.taken.catch && !held()) || seen(g, hat.id)) return;
      if (!held()) {
        r.set('rows', open);
        r.done('#caught');
      }
      if (!p.grounded || p.hp <= 0 || p.learning || p.sewing || g.director?.on || g.ui.talking || g.input.blocked) {
        settled = 0;
        return;
      }
      if ((settled += dt) < 0.15) return;
      busy = true;
      void hat.play().finally(() => { busy = false; });
    });
  },
  hoist(r) {
    furnish(r);
    outdoors(r);
    // The cage is still at the head. Something much smaller comes down on its own thread.
    if (!r.get('head')) {
      const { m, game } = r,
        base = r.p(0, 0, 0).y,
        roll = m.part(() => bobbin(m, 0, -0.71, 0, 2.15, { tint: RED, lie: true, wide: 0.33, solid: false })),
        line = m.part(() => m.bar([0, 0, 0], [0, 1, 0], 0.037, deco({ tex: 'twist', tint: RED, glow: 0.32 }), 5));
      m.place(roll, 0.6, 72, 0.2);
      m.place(line, 0.6, 72, 0.81);
      line.node.scale.y = 34;
      let age = -1;
      r.every((dt) => {
        if (age > 5 || game.area.room !== r.id) return;
        if (age < 0) {
          const y = game.player.pos.y - base;
          if (y < 56 || y > 66) return;
          game.sound.play('heddle-string', roll.node.position, { pitch: 0.67 });
          age = 0;
        }
        age += dt;
        const t = age - 1.24,
          down = t < 0 ? 12.9 * (age / 1.24) ** 2 : 12.9 - Math.abs(Math.sin(t * 5)) * 3.5 * Math.exp(-1.8 * t);
        line.node.position.y = roll.node.position.y = base + 72 - down;
        line.node.scale.y = 34 + down;
        roll.node.rotation.x = -down / 0.61;
        if (t >= 0 && t < dt) {
          game.sound.play('beat', roll.node.position, { pitch: 0.74 });
          game.fx.burst('lint', roll.node.position, { color: RED, count: 16, speed: 3 });
        }
      });
    }
    const { x, z, size, stops } = CAGE,
      side = z + size / 2 + 1;
    // Whoever comes in from the town steps on to it. A latch lifted by a leap from the landing, and it had never been called: then it has been now.
    r.onEnter((from) => {
      if (from !== 'selvage.town') return;
      r.set('head', 1);
      ride.locked = false;
    });
    const ride = r.ride({
        id: 'cage',
        at: [x, stops[2], z],
        size: [size, size],
        // It has stood at the top since before anyone. One has to climb to it once; after that it comes when it's wanted.
        stops: [0, stops[1] - stops[2], stops[0] - stops[2]],
        speed: 6.2,
        calls: [[x - 2.2, stops[2], side], null, [x - size / 2 - 0.9, stops[0], z + 1.4]],
        names: ['Up to the head', 'Selvage, 1 Floor', 'Down to the Run'],
        get meet() {
          return !!r.get('head') && 'now';
        },
        build: () => cage(r, size),
      }),
      floor = r.p(0, 0, 0).y,
      weight = r.m.part(() => {
        r.m.box(0, 0, 0, 1.1, 3.4, 1.4, deco({ tex: 'iron', tint: 0x6a5f58 }));
        r.m.bar([0, 3.4, 0], [0, 4.2, 0], 0.06, deco({ tex: 'iron', tint: 0x8d7a62 }), 5);
      }),
      rope = r.m.part(() => r.m.bar([0, 0, 0], [0, 1, 0], 0.05, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), 5)),
      rope2 = r.m.part(() => r.m.bar([0, 0, 0], [0, 1, 0], 0.05, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), 5));
    r.m.place(weight, -5.6, 60, z);
    r.m.place(rope, x, 0, z);
    r.m.place(rope2, -5.6, 0, z);
    let shown = false,
      said = 0;
    ride.locked = !r.get('head');
    r.every(() => {
      // Its rope lifts the latch below as it takes the weight, so that whoever comes down never sees the blind go up: only the town.
      const { doors } = r.game.save;
      if (!doors['cr-hoist'] && ride.moving && ride.stop === 0) {
        doors['cr-hoist'] = 1;
        changed(r.game, { id: 'cr-hoist', room: 'selvage.town', at: r.p(...r.doors['cr-hoist'].at).toArray(),
          picture: 'hoist', line: 'The hoist now runs from the quay in Selvage to the Creel.' });
        r.game.persist();
        r.game.sound.play('door.latch', r.p(7.4, 62, z), { gain: 0.7 });
      }
      if (ride.locked && r.game.player.grounded && r.game.player.pos.y - floor > stops[2] - 0.5) (ride.locked = false), r.set('head', 1);
      const y = ride.node.position.y - floor,
        w = stops[0] + stops[2] - y;
      weight.node.position.y = floor + w;
      rope.node.position.y = floor + y + 4.1;
      rope.node.scale.y = Math.max(0.1, 105.5 - y - 4.1);
      rope2.node.position.y = floor + w + 4.2;
      rope2.node.scale.y = Math.max(0.1, 105.5 - w - 4.2);
      // Going down, one hears it before one sees it: its bell first, then somebody's kettle, with the smell.
      if (!ride.moving) said = 0;
      else if (ride.goal === 1 && ride.stop === 0 && r.game.player.pos.y - floor < [88, 70, -1][said]) r.game.sound.play(['bell.selvage', 'moment.kettle'][said++], r.p(said > 1 ? 14 : 44, 52, 8));
      // The town is drawn only while somebody can look at it through the gaps.
      const want = r.game.area.room === r.id && r.game.player.pos.y - floor > 58 && (ride.moving || shown || r.game.player.pos.y - floor > 70);
      if (want !== shown) r.show('selvage.town', (shown = want));
    });
  },
  reacher(r) {
    furnish(r);
  },
  async flue(r) {
    furnish(r);
    feathers(r, 0, -1, 7, 98);
    await r.life({ perches: spots(r, 'perch') });
  },
};
export { marks };
export default Object.fromEntries(
  Object.entries(lives).map(([name, live]) => [
    name,
    (r: Room) => {
      read(r);
      return live(r);
    },
  ]),
) as Lives;
