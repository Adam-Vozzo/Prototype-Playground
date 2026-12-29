/** The living half of the Thrums. See docs/underloom/regions.md. */
import { boss } from '../../../bosses';
import { person, scene, seen } from '../../../story';
import type { V3 } from '../../../game/types';
import type { Lives, Room } from '../../types';
import * as k from '../../kits/thrums';
import type { Coat } from '../../../areas/mason';
import { Vector3, type BufferAttribute } from 'three';
import { Glows } from '../../../look/glow';
import { beneath, broken, china } from '../../../sim/goods/china';
import { pickup } from '../../../sim/goods/pickup';
import { cup } from './pot';
import { oneJaw } from './jaw';
import { glint } from './den';
import { lintWall, stuffed } from './lintwall';
import { tail, TIED } from './comb';
import { CABLE } from './slip';
import { clutch } from './clutch';
import { CLOCK, netted } from './well';
import { ahead, beam, boards, boot, burning, calls, cups, daylit, dusty, glance, HANK, hank, local, loosen, motes, outlook, pendulum, sunlit, swing, tarnish, thud } from './things';
import { shuttleStop } from '../selvage/stop';

/** The planned things that need nothing but to stand where their mark is. */
const lay = (r: Room, items: Record<string, string>) => {
  for (const [id, mark] of Object.entries(items)) r.item(id, r.mark(mark).at);
};
const bed = (r: Room) => {
  const b = r.mark('bed');
  r.bed(b.at, { yaw: b.yaw });
};
/** A warm light about something that hangs in the dark, for as long as it hangs there. */
const lit = (r: Room, id: string, at: V3) => {
  if (r.game.save.taken[id]) return;
  const about = at.clone().setY(at.y + 0.9),
    glow = new Glows(),
    lamp = Object.assign(r.game.light.lamp(about, 0xffb84e, 10, 5), { live: true }),
    out = () => {
      glow.mesh.visible = false;
      r.game.light.lamps = r.game.light.lamps.filter((l) => l !== lamp);
    };
  glow.add(about, 0xffb84e, 5.5, 0.8, 0.1);
  glow.show(r.m.group);
  r.off(r.game.bus.on('item', (e) => e.id === id && out()));
  r.off(out);
};
const rings = (r: Room) => {
  for (const q of r.marks('ring')) r.prop('ring', q.at);
};
const spots = (r: Room, name: string): V3[] => (r.has(name) ? r.marks(name).map((q) => q.at) : []);
/** Farthing, going ahead by the marks they left themselves. */
const farthing = async (r: Room, go?: (i: number) => boolean, f = r.marks('farthing')) => {
  return person(r, 'farthing', f[0], { route: f.slice(1), go });
};
/** Nibs by their marks, with something growing there to eat, and Snips where there is something to hang from. */
const life = (r: Room, more: Parameters<Room['life']>[0] = {}) => {
  const nibs = spots(r, 'nib'),
    perches = spots(r, 'perch');
  return r.life({ ...(nibs.length ? { dens: { nib: nibs }, lint: nibs, haunts: nibs } : {}), ...(perches.length ? { perches } : {}), ...more });
};

const lives: Lives = {
  async heap(r) {
    // Where the game begins: on your back, in the hollow under the hole.
    const w = r.mark('wake'),
      { spawns } = r.game.area;
    spawns.start = spawns.wake = { pos: w.at.clone(), yaw: w.yaw };
    dusty(r);
    outlook(r, [0.4, 9.4, -4.7], [11, 9, 0.3], 7);
    r.read('th-heap', r.mark('summit').at, { title: 'The Heap', sort: 'SWEEPINGS', text: 'Thread ends, some of them years long. All of it came down one hole, and so did you. You were the heaviest.' }, 0.8);
    r.prop('ring', r.mark('ring').at, { size: 0.8 });
    lay(r, { 'th-spool-garden': 'reel', 'cr-notion-magpie': 'magpie' });
    for (const at of spots(r, 'litter')) r.add(pickup(r.game, 'lint', at, 1, r.id));
    lit(r, 'th-spool-garden', r.mark('reel').at);
    r.read('th-reel', r.mark('ring').at.clone().setY(r.mark('ring').at.y + 0.9), { title: 'A Reel on a Cord', sort: 'PUT BY', text: 'Thread, the kind your own seams are done with. Somebody wound it up and hung it here out of the damp. The bow is tied by very large hands.' }, 0.6);
    const wake = scene(r, 'wake', { who: await farthing(r) });
    // From the first step on, while it is still dark: or one would see them standing there before they lie there.
    let fell = false;
    r.onEnter((from) => (fell = from === null));
    r.every(() => {
      if (!fell) return;
      // A game that was closed before they had got up is picked up at the title: they lie there until it goes.
      if (r.game.ui.busy) return void (seen(r.game, 'wake') || r.game.player.lie?.(true));
      fell = false;
      void wake.play();
    });
    await boot(r, r.marks('boot'));
    await life(r, { counts: { nib: 1 } });
  },
  async combings(r) {
    lay(r, { 'th-lint-1': 'lint' });
    daylit(r, [-6, 18, 9], 0xffdca4, 40, 1.5);
    // The loose end of the bow moves in what comes in with the day; the comb gives a little under its own weight.
    swing(r, TIED, 0, () => tail(r.m), { each: 5.2, far: 0.13 });
    motes(r, [-12, 0.5, -12], [12, 20, 17], 260, 0xffe8c4);
    beam(r, [-9, 23, 17], [2.6, -1.2, -2], 5, 0xffd08c, 0.42);
    beam(r, [2.8, 19, -11], [2.8, 4.88, -2.6], 1.36, 0xffecaf, 0.6, 0.86);
    calls(r, [{ at: [11, 13, 2], names: ['creak'], gain: 0.4, pitch: 0.6, far: 46 }, { at: [-8, 5, -14], names: ['cloth'], gain: 0.35, pitch: 0.6, far: 40 }]);
    r.read('th-comb', r.p(-2.9, 6, -5), { title: 'A Comb', sort: 'PROPERTY OF SOMEBODY LARGE', text: 'Horn, one row of teeth, five of them broken off short. By the hair left in it, a redhead.' }, 1.4);
    r.read('th-ribbon', [3, 2.2, 2], { title: 'A Bit of Ribbon', sort: 'TIED TO A HAT PIN', text: 'First they tied a ribbon to it, to find it again in the wool. Then a rope, to get out.' }, 1.4);
    // On the comb's back they stop before what is tied across it, like anybody else.
    await farthing(r, (i) => i !== 10 || !!r.game.save.flags[HANK] || r.flag('#snarl'));
    await life(r);
    // The Snarl in little: has the hero by the sleeve, and can be talked out of it. Shorter than this it doesn't reach round them, and nobody sees what has them.
    const t = r.mark('tangle').at;
    const small = r.flag('#snarl') ? null : await r.spawn('tangle', t, { size: 0.8, name: 'Small Bight', up: new Vector3(0, -1, 0) });
    // It has made itself fast across the way: whoever wants to go on has met one, and struck it, before they come to the big one.
    hank(r, [12.1, 13.2, 8.35], small);
  },
  async stair(r) {
    bed(r);
    lay(r, { 'th-page-stair': 'page' });
    daylit(r, [12, 20, 2], 0xffe6b8, 44, 1.5);
    // Whoever has just come up on to it is turned to the window, if they let themselves be.
    outlook(r, [7, 8.5, -8.4], [13.4, 4, 5], 3.6);
    await r.breath();
    // What is left of its glass: enough to keep one in, too clean to throw a shadow.
    const pane = r.m.part(() => r.m.box(0, 0, 0, 0.2, 33, 19, { tex: 'plain', solid: 'stone', cell: 99 }), true);
    r.m.place(pane, 13.9, 3.2, 1.2);
    // And what bears whoever falls into the net.
    const caught = r.m.part(() => {
      const at = (i: number, j: number) => netted(i / 3 - 1, j / 3 - 1);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) r.m.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), { tex: 'plain', solid: 'cloth', cell: 99 });
    }, true);
    r.m.place(caught, 0, 0, 0);
    for (const q of [pane, caught]) q.node.visible = false;
    await r.breath();
    pendulum(r, [CLOCK[0], CLOCK[1], CLOCK[2]]);
    clutch(r);
    burning(r, r.mark('flame').at);
    motes(r, [-8, 1, -8], [13.5, 30, 12], 170, 0xffe6bc);
    beam(r, [15, 25, 3], [-19, -1, -6.7], 8, 0xffd69a, 0.3);
    r.read('th-peg', r.mark('peg').at, { title: 'A Spare Peg', text: 'Someone has left a clothes peg on the post. There are teeth marks at both ends.' }, 1.35);
    r.read('th-stair', r.p(10.2, 0.9, 5), { title: 'A Stair', sort: 'JOINERY', text: 'Fifteen inches to the tread, for whoever it was made for. There is a carpet rod missing. There is a person living in the space where it was.' }, 1.2);
    await farthing(r);
    await life(r);
  },
  async knot(r) {
    daylit(r, [0, 11, 2], 0xffd8ac, 40, 1.4);
    // What one looks through nobody leaves by; and it throws no shadow.
    const pane = r.m.part(() => r.m.box(0, 0, 0, 9.4, 8.8, 0.2, { tex: 'plain', solid: 'stone', cell: 99 }), true);
    r.m.place(pane, -8.3, 11.8, 21.7);
    pane.node.visible = false;
    motes(r, [-8, 0.5, -16], [14, 17, 18], 220, 0xffd8ac);
    beam(r, [-13, 21, 27], [7.5, -1.5, -10], 5.4, 0xffc888, 0.34);
    const free = () => {
      void loosen(r, true);
      tarnish(r);
    };
    await r.breath();
    if (r.flag('#snarl')) await loosen(r, false);
    else r.off(r.game.bus.on('flag', ({ flag }) => /^#?snarl$/.test(flag) && free()));
    await boss(r, 'snarl', { item: 'running' });
    // As far as the ring until it is over, and then at once to the cord it has let go of.
    const way = r.marks('farthing');
    if (r.flag('#snarl')) way[2] = way[3];
    await farthing(r, (i) => i < 2 || r.flag('#snarl'), way);
  },
  async slipway(r) {
    // Bow from the lift, broadside from the ways. Both go on the same page.
    for (const z of [0, -5.3, 5.3])
      r.read('th-shuttle', z === 0 ? [6.4, 2.7, 0] : [-6, 1.4, z], { title: 'A Shuttle', sort: 'ON THE STOCKS', text: 'They measured her twice, once before they laid the keel and once the day before the launch. That was the day somebody measured the door.' }, 3.6);
    lay(r, { 'dy-notion-soap': 'soap', 'th-lint-wall': 'notion' });
    daylit(r, [2, 15, 4], 0xffd8ac, 60, 1.5);
    motes(r, [-26, 2, -8], [22, 32, 10], 320, 0xffd8a8);
    await r.breath();
    // Blades of the evening, where a board is missing: one on to the ship, the rest across the run.
    beam(r, [-19, 25, 24], [9, -1, -8], 6, 0xffc488, 0.3);
    for (const [x, w] of [[-26, 1.5], [-17, 1.1], [-3, 1.3], [6, 1]]) beam(r, [x - 5, 35.5, 11.6], [x + 9, 24, -12.4], w, 0xffc888, 0.34, 1.2);
    const pane = r.m.part(() => r.m.box(0, 0, 0, 48, 14, 0.2, { tex: 'plain', solid: 'stone', cell: 99 }), true);
    r.m.place(pane, -3, 7, 11.75);
    pane.node.visible = false;
    await r.breath();
    const [a, b] = r.marks('cage').map((q) => local(r, q));
    const cage = r.ride({
      id: 'cage',
      at: a,
      size: [3.2, 3.2],
      stops: [a, b],
      speed: 9,
      pull: 2.4,
      lever: [1.2, 1.2],
      calls: [[28.6, 0, 3.4], [-30.4, 32, 3.4]],
      names: ['Go down', 'Go up'],
      build: () => {
        const m = r.m,
          wood: Coat = { tex: 'plank', tint: 0xf0c698, solid: 'wood' },
          iron: Coat = { tex: 'roving', tint: 0x6a5460, solid: false },
          strut: Coat = { tex: 'plank', tint: 0xc4927c, solid: false };
        m.box(0, -0.25, 0, 3.2, 0.25, 3.2, wood);
        // A sill along the two sides nobody gets off by at the top, pale with a bit of red on it, as on the edge of a quay.
        for (const [x, z, w, d] of [[1.53, 0, 0.14, 3.2], [0, 1.53, 2.92, 0.14]] as const) {
          m.box(x, 0, z, w, 0.13, d, { ...wood, tint: 0xf4dcb4, glow: 0.08 }, 'b');
          for (const t of w > 1 ? [-1.31, 0, 1.31] : [-1.43, 0, 1.43]) {
            m.box(x + (w > 1 ? t : 0), -0.004, z + (w > 1 ? 0 : t), w > 1 ? 0.32 : w + 0.012, 0.14, w > 1 ? d + 0.012 : 0.32, { tex: 'plank', tint: 0xd8442c, solid: false, glow: 0.14 }, 'b');
          }
        }
        // A low gunwale on the two striped sills. Leave the other two sides open to the quay and the run.
        const oak: Coat = { ...wood, tint: 0xab7454 }, strap: Coat = { ...iron, tex: 'iron' };
        for (const [x, z] of [[1.5, -1.49], [1.5, 1.5], [-1.49, 1.5]]) {
          m.box(x, -0.24, z, 0.18, 0.89, 0.18, oak, 't');
          for (const y of [0.13, 0.54]) m.box(x, y, z, 0.21, 0.1, 0.21, strap, 'b');
        }
        for (const [x, z, w, d] of [[1.5, 0, 0.2, 3.2], [-0.1, 1.5, 3, 0.2]]) {
          m.box(x, 0.65, z, w, 0.14, d, wood);
          m.box(x, 0.31, z, w - 0.08, 0.13, d - 0.08, oak);
        }
        // It hangs by one side, from a sling that goes under the floor and two legs to the iron on the cable. So nothing stands before whoever rides, nor between them and the bow.
        const Z = CABLE - a[2];
        for (const s of [-1, 1]) {
          m.box(s * 0.95, -0.38, 0.08, 0.2, 0.16, 3.36, iron);
          m.bar([s * 0.95, -0.36, Z - 0.02], [s * 0.2, 2.62, Z], 0.075, strut, 6);
          m.bar([s * 0.95, -0.05, 1.1], [s * 0.86, 0.42, Z - 0.02], 0.04, iron, 5);
        }
        m.bar([-0.72, 1.02, Z - 0.02], [0.72, 1.02, Z - 0.02], 0.05, strut, 6);
        m.bar([-0.51, 3.01, Z], [0.51, 2.39, Z], 0.2, iron, 8);
      },
    });
    ahead(r, cage, [null, [-21.7, 32, -6.6]]);
    // On the turn at the east end: round to the way back, before they run it.
    outlook(r, [10.4, 28.3, 1], [-9.6, 27.5, 6.6], 5, true);
    const [end, more] = r.marks('lintwall');
    for (const [id, mark] of [['end', end], ['more', more]] as const) {
      const made = r.get('burst:' + id) ? undefined : await stuffed(r, 5, 3.6);
      await r.breath();
      lintWall(r, id, mark, 5, 3.6, undefined, made);
      await r.breath();
    }
    await farthing(r);
  },
  async tollroad(r) {
    lay(r, { 'th-page-road': 'page' });
    // Once over the lip, let the player notice the gate before they set off along the beam.
    const rise: [number, number, number] = [13.6, 5.2, -6.6], lip = r.p(...rise), near = 3.3;
    // The town is above the road. Lift the view with the turn, yielding to the first look input.
    let manualLook = false;
    r.every((dt) => {
      const { input, player, rigging } = r.game;
      if (manualLook || r.is('outlook') || player.pos.distanceTo(lip) > near) return;
      if (input.look.x || input.look.y || (input.device === 'keys' && input.locked)) {
        manualLook = true;
        return;
      }
      rigging.pitch += (-0.09 - rigging.pitch) * (1 - Math.exp(-dt * 2.8));
    });
    outlook(r, rise, [39, 12, 0.3], near, true);
    motes(r, [-18, 0, -16], [38, 18, 10], 180, 0xffe1a8);
    r.read('th-board', r.mark('board').at.clone().setY(r.mark('board').at.y + 1.3), { title: 'The Toll Box', sort: 'SHUT', text: 'The shutter is barred on the outside. The brass is still bright where the latch used to be.' }, 0.9);
    await farthing(r);
    await life(r);
  },
  async ropewalk(r) {
    bed(r);
    lay(r, { 'th-patch-bob': 'patch' });
    rings(r);
    r.read('th-bob', r.p(0, 8, 6), { title: 'The Plumb-bob', sort: 'LEAD, FORTY TONS', text: 'Hung to find out which way is down. It has been pointing at the same brass ring in the floor for longer than there have been stairs to it. It is a finger and a half out.' }, 3);
    // The net falls a tenth of a metre with every metre east.
    china(r, { id: 'net', form: 'lid', at: local(r, r.mark('net').at), wide: 3.6, high: 3.6, over: (x) => -0.1 * x, light: 0x9cf0d0, title: 'The Big Dish', text: 'There was a hole in the net, from everybody who ever got off the bucket and went to look down. This was the right size. It hangs by its rim, on hooks, and it has been carrying people ever since, not gladly.' });
    // Up out of the Long Drop one stands in a pen: the way on is overhead.
    glance(r, 'th-11');
    // Each road has a sound at the end of it. Nobody says which.
    const past = (id: string, names: string[], more = {}) => ({ at: r.doors[id].at, names, ...more });
    calls(r, [
      past('th-8', ['clink'], { gain: 0.35, pitch: 0.6 }),
      past('th-6', ['nib.idle', 'nib-squeak'], { gain: 0.5 }),
      past('th-9', ['life.moth.0', 'life.moth.1', 'life.moth.2']),
      past('th-7', ['life.drifts.0', 'life.drifts.1', 'life.drifts.2']),
      past('th-10', ['life.creel.0', 'life.creel.1', 'life.creel.2'], { far: 60 }),
      past('th-11', ['beat'], { gain: 0.3, pitch: 0.4, far: 26 }),
    ]);
    // Under the net it goes on: the Drowned Landing, as it is, and what turns over down there turns over under one's feet.
    r.show('thrums.landing', true);
    thud(r, 47, [0, -30, 0]);
    beam(r, [0, -20, 0], [0, 15, 0], 15, 0x40dcc0, 1.1, 0.8);
    // The Fray catches moonlight, the Fringe blows white lint in from the Field.
    beam(r, [-23, 37.5, -3.7], [-14.7, 30.3, -10.3], 3.2, 0x89ffdb, 0.85, 1.45, () => !r.is('ladder'));
    beam(r, [23, 45, 3.3], [12, 37.5, 9], 3.6, 0xfffbe6, 1.15, 1.7, () => r.is('ladder'));
    motes(r, [16, 41.9, 1], [22.5, 46, 6.2], 38, 0xfff8e9, 2.8);
    // The evening, twice: low across the shaft from the west, and high up from the south.
    beam(r, [-24, 26, 1.6], [6, 6, -24], 9, 0xffc070, 0.55, 1.2);
    beam(r, [-9, 60, 24], [23, 39, -11], 11, 0xffd89a, 0.5, 1.2);
    motes(r, [-8, -20, -8], [8, 9, 8], 90, 0x9ff0dc);
    motes(r, [-20, 4, -20], [20, 60, 20], 160, 0xffe4b0);
    await person(r, 'threes', r.mark('stall'));
    await farthing(r);
    await life(r);
  },
  async warrens(r) {
    lay(r, { 'th-pocket-warren': 'pocket' });
    await farthing(r);
    // The day through the window, over the first hill and on to the foot of the shelf.
    beam(r, [-2, 14.4, 19.5], [4, -1.6, -8], 9, 0xffdc98, 0.36, 1.3);
    motes(r, [-12, 1, -10], [12, 13, 16], 150, 0xffecc0);
    const dens = spots(r, 'den');
    await r.life({ dens: { nib: dens, shuttlejaw: [r.mark('jaw').at] }, lint: dens, haunts: dens });
  },
  async fringe(r) {
    shuttleStop(r, [-16.54, 0.26, 0.93], [-18.4, 0.11, -0.2], Math.PI / 2, [-18.5, 0.38, 3.78, -Math.PI / 2]);
    lay(r, { 'th-lint-2': 'lint' });
    await farthing(r);
    await life(r, { walk: [r.mark('heddle').at, r.marks('nib')[1].at] });
  },
  async garden(r) {
    lay(r, { 'th-page-garden': 'page' });
    rings(r);
    // One from where it's poured, one from where it's filled.
    beam(r, [-13.4, 17, 8.6], [7, -1.6, -6.4], 6, 0xffe8b0, 0.42, 1.25);
    beam(r, [-5.4, 31, 6], [1.4, -1.6, 0], 8, 0xf4f8ff, 0.2, 1.3);
    motes(r, [-9, 1, -9], [9, 26, 9], 130, 0xfff4d0);
    await r.breath();
    await cups(r, Array.from({ length: 11 }, (_, i) => cup(i)));
    await life(r);
  },
  async jawrun(r) {
    lay(r, { 'th-temper-den': 'temper' });
    // Where the skin is thin, between two ribs and the next two.
    for (const [z, w] of [[-10.8, 2.6], [-5.4, 3.4], [0, 3]]) beam(r, [-13.6, 12.6, z], [6.6, -1.6, z - 3], w, 0xffc078, 0.3, 1.3);
    motes(r, [-8, 0.5, -14], [9, 12, 8], 90, 0xffd8a8);
    // Swinging, so not long ago; over your head, so not yours.
    const d = r.doors['th-12'].at;
    swing(r, [d[0] + 4.4, 6.4, d[2] - 1.6], 0.4, () => {
      const bone: Coat = { tex: 'bone', tint: 0xd8d0ae, solid: false };
      r.m.bar([0, 0, 0], [0, -2, 0], 0.03, { ...bone, tex: 'twist', tint: k.hue.rust }, 4);
      r.m.bar([-0.16, -2, 0], [0.12, -3.3, 0], 0.07, bone, 6, 0.06);
      for (const [x, y] of [[-0.24, -1.98], [-0.08, -1.94], [0.06, -3.36], [0.2, -3.32]]) r.m.lathe(x, y - 0.1, 0, [[0, 0.03], [0.05, 0.11], [0.15, 0.11], [0.2, 0.03]], 6, bone);
    });
    glint(r);
    oneJaw(r, r.p(...r.doors['th-12'].at), r.mark('den').at, spots(r, 'walk'));
    await r.life({ dens: { shuttlejaw: [r.mark('den').at], nib: spots(r, 'nib') }, haunts: spots(r, 'walk'), lint: spots(r, 'nib') });
  },
  async westfray(r) {
    lay(r, { 'th-lint-3': 'lint', 'th-patch-rag': 'patch' });
    beam(r, [8.2, 4.35, 3.67], [11.72, -1.25, -0.65], 3.3, 0xff9051, 0.37, 0.8);
    motes(r, [-20, -4, -14], [20, 20, 16], 130, 0xe0c4e8);
    // They keep to ways of their own out there, at different heights, and they stop.
    const walk = [[-33, 3.5, 15, 4, 2], [-43, 9, 23, 7, 1.8], [-36, 23, -3, 7, 1.9], [-32, 6, -26, 4, 1.6]] as const,
      lights = new Glows();
    for (const [x, y, z, , size] of walk) lights.add(r.p(x, y, z), 0xb4f0ff, size, 0.95, 0.2);
    lights.show(r.m.group);
    const at = lights.mesh.geometry.getAttribute('aAt') as BufferAttribute;
    let t = 0;
    r.every((dt) => {
      t += dt;
      walk.forEach(([x, y, z, far], i) => {
        // A dozen steps, and a while of standing there.
        const s = t * 0.11 + i * 1.7,
          go = Math.min(1, (s % 1) * 1.6),
          u = Math.floor(s) + go * go * (3 - 2 * go),
          p = r.p(x + Math.cos(u * 0.9) * 2, y + (go < 1 ? Math.abs(Math.sin(s * 34)) * 0.2 : 0), z + Math.sin(u * 1.3) * far);
        at.setXYZ(i, p.x, p.y, p.z);
      });
      at.needsUpdate = true;
    });
    r.off(() => (lights.mesh.removeFromParent(), lights.mesh.geometry.dispose()));
    await life(r);
  },
  async gallery(r) {
    bed(r);
    lay(r, { 'th-pin-gallery': 'hoard' });
    beam(r, [-7.6, 18, 14.2], [2.4, 0.4, -7.2], 5.7, 0xffc681, 0.38, 1.15);
    motes(r, [-9, 0.54, -8], [5, 14, 12], 160, 0xffcf92);
    rings(r);
    r.read('th-hoard', r.mark('hoard').at.clone().setY(r.mark('hoard').at.y + 0.3), { title: 'A Hoard', sort: 'SORTED BY SHINE', text: 'Eleven spoons, the lid of something, half a pair of spectacles, and a space kept clear for whatever you have in your hand.' }, 0.7);
    await life(r);
  },
  async weights(r) {
    bed(r);
    lay(r, { 'th-page-weights': 'page' });
    rings(r);
    // The last of the evening goes as far as the cord that has nobody on it.
    beam(r, [-21, 12.4, 5], [6, -1.6, -2.4], 6.5, 0xffa468, 0.42, 1.2);
    motes(r, [-14, 0.5, -12], [12, 16, 14], 120, 0xffc8a0);
    const c = r.mark('cord212').at;
    r.read('th-212', c.clone().setY(c.y + 1.4), { title: 'Cord 212', sort: 'WARP, ONE END', text: 'No weight, no name and nobody. It is as tight as the rest. Plucked, it takes a moment to answer, as if it had to put something down.' }, 0.7);
    if (r.has('boards')) boards(r, r.mark('boards'), 3, 3.6);
    await life(r, { walk: [r.mark('heddle').at, r.marks('nib')[1].at] });
  },
  async bellpull(r) {
    lay(r, { 'th-notion-whistle': 'notion', 'th-page-jars': 'page' });
    const { game: g } = r;
    r.read('th-gap', r.mark('gap').at, { title: 'No Number 11', sort: 'A SPACE ON A SHELF', text: 'Jars either side of it, 10 and 12. The dust is as thick here as anywhere. Whatever stood here was taken a long time ago, or was never quiet enough to keep.' }, 0.6);
    // A market day in four seconds.
    const all = ['bell-high', 'talk-oakum', 'shuttle.leave', 'talk-hob', 'snips-snip', 'fleece.bleat', 'bell.beadle', 'talk-quillon', 'shuttle.arrive', 'moment.kettle', 'talk-madder', 'bell-mid'];
    let due: number[] = [];
    r.off(g.bus.on('toll', ({ at }) => r.box.containsPoint(at) && !due.length && void (due = all.map((_, i) => 0.25 + i * 0.3 + r.rand() * 0.2))));
    r.every((dt) => {
      due.forEach((t, i) => {
        if (t > 0 && t <= dt) {
          const p = r.p((r.rand() - 0.5) * 16, 2 + r.rand() * 6, 8 - r.rand() * 12);
          g.sound.play(all[i], p, { gain: 0.8 });
          g.fx.burst('ring', p, { count: 1 });
        }
        due[i] -= dt;
      });
      if (due.length && due.every((t) => t <= 0)) due = [];
    });
  },
  async pipe(r) {
    await r.life({ dens: { mordant: [r.mark('mordant').at] }, haunts: [r.mark('tangle').at, r.mark('mordant').at] });
  },
  async longdrop(r) {
    // From the drain as well: past the rungs, up to the lamps and the day.
    glance(r, 'th-18');
    rings(r);
    thud(r, 58, [0, 0.4, 0]);
    // The day comes down as far as the Landing's door, and no further.
    beam(r, [0, 88, 0], [1.6, 20, -1], 11, 0xf4fcc0, 0.42, 1.2);
    motes(r, [-9, 24, -9], [9, 80, 9], 120, 0xf0f8c0);
    await life(r, { haunts: spots(r, 'tangle') });
  },
  async landing(r) {
    bed(r);
    lay(r, { 'th-lint-4': 'lint' });
    r.read('th-water', r.p(2, 11.4, -4), { title: 'The Rest of the Stair', sort: 'UNDER WATER', text: 'It goes on down. Somebody is keeping the lamps lit along it, one a landing, and has got as far as the ninth.' }, 1.4);
    // Through the net, in one piece and in three.
    beam(r, [4, 36, -8], [4, 2, -7], 13, 0x9cf4d4, 0.7, 1.1);
    for (const [x, z, X, Z, w] of [[1, -10, -1.4, -5, 1.6], [6.4, -5.6, 8, -1.4, 2.2], [3.6, -4, 3, 0.4, 1.2]]) beam(r, [x, 36, z], [X, 3, Z], w, 0xd8ffe4, 0.8, 1.2);
    // The dish in the net, from below; and once it is gone the day comes down there as well.
    beneath(r, { room: 'thrums.ropewalk', id: 'net', at: [9, 33.5, -8], wide: 3.6, high: 3.6 });
    beam(r, [9, 34, -8], [8.7, 2, -7.4], 3, 0xffe8b0, 1, 1.25, () => broken(r, 'thrums.ropewalk', 'net'));
    motes(r, [-3, 12, -14], [11, 31, -1], 110, 0xd4ffe6);
    await life(r, { haunts: spots(r, 'glim') });
  },
};
/** And the sun, wherever a wall is torn. */
export default Object.fromEntries(Object.entries(lives).map(([id, live]): [string, Lives[string]] => [id, (r) => (sunlit(r), live(r))])) as Lives;
