/** The living half of the Treadles. What stands is in shore, deep, street and pools; what moves by itself is in things. */
import { china } from '../../../sim/goods/china';
import { letter } from '../../kits/letter';
import { boss, bosses, type BossId } from '../../../bosses';
import type { Species } from '../../../game/types';
import { hand, person, rises } from '../../../story';
import type { Lives, Room } from '../../types';
import { iron, oak, tau, tilted, tube, turned, type Coat, type P } from './bed';
import { armLights, beams, crankshaft, divingBell, ebb, flap, follower, furnish, glance, handle, leftPedal, marks, paddles, rightPedal, sluices, spots, streams, thud, watch, weights, wick, windlass } from './things';
import { CALLS, CLIMB, DRUM, LINE } from './street';
import { spoke } from './measures';
import { sewnIn } from '../../kits/sewn-in';
import { pumps } from './oilers';
import { race } from './current';
import { pickup } from '../../../sim/props';

/** Whoever the plan has living here, by the marks the shape left with their names. */
const life = (r: Room, more: Parameters<Room['life']>[0] = {}) => {
  const dens: Partial<Record<Species, ReturnType<typeof spots>>> = {};
  for (const s of Object.keys(r.plan.life ?? {}) as Species[]) {
    const at = spots(r, s === 'bristletail' ? 'den' : s);
    if (at.length) dens[s] = at;
  }
  const nibs = spots(r, 'nib');
  return r.life({ dens, ...(nibs.length ? { lint: nibs, haunts: nibs } : {}), ...more });
};
/** Rooms with water in them that goes down. */
const wet = (r: Room, loud = 1) => {
  furnish(r);
  ebb(r);
  thud(r, () => (r.flag('#treadler') ? 0.4 : loud));
};

const lives: Lives = {
  async drygallery(r) {
    wet(r, 0.5);
    glance(r, 'tr-door', -1.96, 0.21);
    glance(r, 'tr-1', -0.56, -0.27);
    beams(r, 'mouth', { long: 39, wide: 10.4, color: 0xaeffdf, level: 0.22, lean: [1, -0.5, 0.09] });
    marks(r, 'wick').forEach((q, i) => wick(r, q, i));
    follower(r);
    r.read('tr-gallery', r.p(-0.6, 17, 5.6), { title: 'The Landing Stage', sort: 'UP TO THE THRUMS', text: 'Three lamps, one above the other, all the way to the door. Somebody goes round and fills them. The street underneath has not had anybody in it for eleven generations and is lit as well.' }, 1.2);
    r.read('tr-breach', r.p(16, 18, -10.6), { title: 'A Gap', sort: 'JOINERY', text: 'Jump between the two piers, then swing from the rings. The gallery fell in. The wall it was pinned to did not.' }, 1.6);
    await person(r, 'threes', r.mark('stall'));
    await life(r);
  },
  async windlass(r) {
    furnish(r);
    windlass(r);
    glance(r, 'tr-1', 2.23, -0.19);
    for (const id of ['tr-2', 'tr-3']) {
      const [x, , z] = r.doors[id].at;
      glance(r, id, Math.atan2(-4 - x, -0.75 - z), -0.16);
    }
    beams(r, 'well-eye', { up: 3.4, long: 32, wide: 6.5, lean: [-0.09, -1, 0.04], color: 0xa2f9d1, level: 0.21 });
    thud(r, 0.6);
    r.read('tr-drum', r.p(0, 33, -4), { title: 'The Windlass', sort: 'PUMP HOUSE', text: 'Four people could hold the lake up between them, one to a landing, if none of them wanted to go anywhere.' }, 4);
    await life(r);
  },
  async lamproom(r) {
    furnish(r);
    beams(r, 'port', { long: 15.8, wide: 2.7, color: 0x60dccd, level: 0.2, lean: [-0.26, -0.55, 1] });
    glance(r, 'tr-2', -1.37, 0.28);
    glance(r, 'tr-16', -1.09, 0.045);
    thud(r, 0.5);
    r.read('tr-hooks', r.p(-9, 5, -2), { title: 'Sixty-four Hooks', sort: 'NUMBERED', text: r.flag('#treadler') ? 'All sixty-four lamps are still missing. There is a note on the last hook. “Book aboard the little boat under the Beam.”' : 'All sixty-four lamps are out. You take yours down and hang it up again when you come back. A note says the book is in the boat under the Beam.' }, 3);
    r.read('tr-hook-you', r.mark('hook').at, { title: 'A Small One', sort: 'SIXTY-FIVE', text: 'It is not in the row. It has been put up beside the others, lower down, by somebody guessing your height. It is lit.' }, 0.4);
  },
  async divingbell(r) {
    furnish(r, ['plumb']);
    thud(r, 0.7);
    const bell = divingBell(r),
      item = r.item('plumb', r.mark('plumb').at);
    // Not without the soles: it would only be a long way to go to look at a floor.
    r.every(() => (bell.locked = !!item && !item.gone));
    r.read('tr-bell', r.p(-3, 16, 0), { title: 'A Hat', sort: 'BRASS', text: 'It is your hat, eight metres tall, and it has a dent in the same place.' }, 2.4);
    r.read('tr-soles', r.p(-11.6, 0.8, -2), { title: 'Lead Soles', sort: 'IN A ROW, SMALLEST LAST', text: 'Seven pairs. There is a gap at the end about as wide as you.' }, 1.4);
    await life(r);
  },
  async firstsump(r) {
    wet(r);
    streams(r);
    beams(r, 'grille', { long: 30, wide: 6.8, color: 0x91dfef, level: 0.23, lean: [0.11, -1, -0.09], up: 4 });
    r.read('tr-slipper', r.p(0, 2, 4), { title: 'A Slipper', sort: 'ONE OF A PAIR', text: 'As big as a boat. Somebody came down here in it, and has not needed it since. There is a lamp lit inside.' }, 3);
    await life(r);
  },
  async crankhall(r) {
    wet(r);
    crankshaft(r);
    armLights(r);
    pumps(r);
    if (!r.flag('#left')) glance(r, 'tr-5', 1.07, 0.18);
    glance(r, 'tr-6', -1.36, 0.17, () => r.flag('#left') && !r.flag('#right'));
    glance(r, 'tr-7', 2.75, 0.21, () => r.flag('#right') && !r.flag('#left'));
    paddles(r, 'tr-patch-crank');
    flap(r);
    r.read('tr-shaft', r.p(0, 13, -22), { title: 'The Crankshaft', sort: 'ONE CASTING', text: r.flag('#treadler') ? 'Once a minute, all the way round, with somebody’s bedspread on the third elbow.' : 'It has not turned since the Treaders lived here. There are lamps hung on it at the height people used to be.' }, 3);
    await life(r);
  },
  async left(r) {
    furnish(r);
    leftPedal(r);
    // Down the line of lanterns, to what is red at the end of it.
    if (!r.flag('#left')) glance(r, 'tr-6', 2.47, -0.43);
    glance(r, 'dy-sluice', -2.25, 0.47);
    ebb(r);
    thud(r);
    streams(r);
    await life(r);
  },
  async right(r) {
    furnish(r);
    await rightPedal(r);
    // Up, to where the light comes from.
    if (!r.flag('#right')) glance(r, 'tr-7', -0.21, -0.25);
    glance(r, 'tr-17', -2.42, 0.94);
    ebb(r);
    thud(r);
    await life(r);
  },
  async eelrace(r) {
    race(r);
    furnish(r);
    streams(r);
    thud(r, () => (r.flag('#treadler') ? 0.3 : 0.7));
    await life(r);
  },
  async chapel(r) {
    wet(r, 0.8);
    // Full: over the sill, down to their lamps and what is red between them. Run out: down the inside of the tower, by the wool.
    if (r.flag('#treadler')) glance(r, 'tr-8', Math.PI, 0.95);
    else glance(r, 'tr-8', 2.5, 0.62);
    await weights(r);
    // The judges left the results outside her door in the chapel.
    if (!r.flag('#treadler')) letter(r, 'tr-13', 'tr-page-road', 'lowroad', -1.55);
    await r.breath();
    beams(r, 'glass', { long: r.flag('#treadler') ? 7 : 18, wide: 3.9, lean: [0.17, -1, 0.82], color: 0xffcb82, level: 0.22 });
    beams(r, 'rose', { long: 23, wide: 5.2, lean: [0, -1, 0.66], color: 0xffd3b5, level: 0.32 });
    r.read('tr-pews', r.p(9, 2, 1), { title: 'Pews', sort: 'FOR LARGE KNEES', text: 'Eight lamps to a pew and eight pews. All of them are lit and none of them is anybody. The cushions have dents in.' }, 2);
    r.read('tr-offering', r.mark('offering').at, { title: 'A Painted Slate', sort: 'GIVEN BY THE TREADERS', text: 'The Treadler, with a lamp in her ear, and somebody small on her shoulder ringing a bell at it. Under that it says: SHE CANNOT HEAR US FROM THE FLOOR.' }, 1.5);
    await person(r, 'snell', r.mark('snell'));
    await r.breath();
    await life(r);
  },
  async kelp(r) {
    furnish(r);
    beams(r, 'day', { long: 32, wide: 4.4, color: 0xffe468, level: 0.75, lean: [0.1, -1, 0.06], up: 2.6 });
    // From below up into the gate; from Mothwood down to the light in its shoulder.
    glance(r, 'tr-12', Math.PI - 0.19, -0.37);
    glance(r, 'mo-root', 1.09, 0.71);
    r.read('tr-roots', r.p(-6, 9, -8), { title: 'Roots', sort: 'MOSTLY', text: 'Mothwood is standing on the other end of these. Most of them are roots.' }, 2);
    await life(r);
  },
  async pikepool(r) {
    furnish(r, ['tr-patch-pike', 'tr-notion-lead']);
    // He leaves both at once; on coming back `boss` lays only the patch.
    if (r.flag('#pike')) r.item('tr-notion-lead', r.mark('tr-notion-lead').at);
    beams(r, 'bays', { long: 28, wide: 4.2, color: 0xa3fff3, level: 0.25, lean: [1, -0.54, -0.18] });
    glance(r, 'tr-11', -2.65, -0.15);
    glance(r, 'tr-12', 0.36, 0.09);
    r.read('tr-chalk', r.p(22.4, 21, 13.8), { title: 'Him', sort: 'CHALK, LIFE SIZE', text: 'From memory, by somebody who has had time to look. There is one drawn next to him in a hat, up to his gill. The middle rod was the good one.' }, 1.6);
    if ((bosses as string[]).includes('pike')) await boss(r, 'pike' as BossId, { item: 'tr-patch-pike' });
    else if (r.flag('#pike')) r.item('tr-patch-pike', r.mark('tr-patch-pike').at);
    await life(r);
  },
  async foot(r) {
    furnish(r, ['tr-lint-foot']);
    ebb(r, 34);
    if (r.flag('#treadler')) r.item('tr-lint-foot', r.mark('tr-lint-foot').at);
    // What she let go comes up in Selvage, and one is shown.
    rises(r);
    sluices(r);
    // The day comes down on her in three strips, from where the top of the water is, and the rest of the floor goes without.
    beams(r, 'day', { long: 41, wide: 6.5, color: 0xa9e8ff, level: 0.145, lean: [-0.29, -1, 0.06] });
    beams(r, 'day', { long: 40, wide: 4, color: 0xffe2aa, level: 0.16, lean: [0.21, -1, 0.18] });
    // In at the door one's head would be right in front of her chair: a little to the west, and the two stand side by side.
    glance(r, 'tr-13', Math.PI + 0.42, 0.2);
    if ((bosses as string[]).includes('treadler')) await boss(r, 'treadler' as BossId, { voice: (body) => hand(r, 'treadler', body) });
  },
  async lowroad(r) {
    furnish(r);
    ebb(r);
    thud(r, () => (r.flag('#treadler') ? 0.3 : 0.6));
    beams(r, 'day', { long: 20, wide: 6.4, color: 0x96efda, level: r.flag('#treadler') ? 0.18 : 0.28, lean: [0.16, -1, 0.1], up: 5 });
    // The water held by the eaves still comes off them, a drop at a time.
    if (r.flag('#treadler')) for (const [x, h, z, pause] of [[3.62, 8.5, -8.17, 1.7], [12.42, 8.5, -8.17, 2.4], [-5.4, 6.1, -9.36, 2.1]]) {
      const at = r.p(x, 0.04, z), drop = r.m.part(() => {
        turned(r.m, 0, 0, 0, [[0, 0.025], [0.04, 0.052], [0.24, 0.005]], 6, { tint: 0x97dce8, glow: 0.54, solid: false });
      });
      r.m.place(drop, x, h, z);
      let t = -pause * 0.5;
      r.every((dt) => {
        t += dt;
        const left = h - 6.5 * t * t;
        if (t > 0 && left <= 0) {
          r.game.fx.burst('splash', at, { count: 3, speed: 0.8, size: 0.5 });
          t = -pause;
        }
        drop.node.visible = t > 0;
        if (t > 0) drop.node.position.y = at.y + left;
      });
    }
    // To Number 4, which has a light on.
    glance(r, 'tr-15', 2.74, 0.06);
    r.read('tr-gardens', r.p(-11, 0.8, -6), { title: 'Everlastings', sort: 'DEAD, IN ROWS', text: 'They want a dry summer and got a lake. All along the road, both sides, every garden the same flower. It must have been a competition.' }, 2);
    r.read('tr-no4', r.p(8, 5, -11), { title: 'Number 4', sort: 'NO FRONT TO IT', text: 'Three shelves, and nothing on the lower two. Whoever lived here was reaching up, at the end, and held a jar over something for as long as it took.' }, 1.6);
    if (r.flag('#treadler')) await life(r);
  },
  async climb(r) {
    furnish(r);
    const { m } = r,
      at = r.mark('lift').at.clone().sub(r.p(0, 0, 0)),
      z = LINE - at.z - 0.1 - DRUM, hub = 2.12, count = 16,
      rim: Coat = { ...iron, tint: 0x665747, solid: false },
      bush: Coat = { ...rim, tint: 0xd9a462, glow: 0.12 },
      tread: Coat = { ...oak, tint: 0xc79462, solid: false, cell: 99 };
    const ride = r.ride({
      id: 'treadwheel',
      at: [at.x, at.y + 0.3, at.z + 0.1],
      size: [6.8, 8.2],
      stops: [...CLIMB],
      speed: 11,
      lever: [2.6, -3],
      names: ['The bottom', 'The first ledge', 'The second ledge', 'Selvage'],
      build() {
        m.box(0, -0.3, 0, 6.8, 0.3, 8.2, { ...oak, tint: 0xd0d6c4, cell: 3 });
        for (const x of [-3.2, 3.2]) for (const z of [-3.8, 3.8]) m.box(x, 0, z, 0.24, 5, 0.24, { ...oak, cell: 4 }, 'b');
        for (const z of [-3.8, 3.8]) m.box(0, 5, z, 6.8, 0.3, 0.4, { ...oak, cell: 4 });
        // Strapped journals, fixed to the beams. Only the axle turns inside them.
        for (const x of [-3.1, -1.08]) {
          m.box(x, 5, 0, 0.24, 0.3, 7.2, tread);
          m.box(x, hub, z, 0.22, 5 - hub, 0.3, rim, 't');
          for (const side of [-1, 1]) m.bar([x, hub + 0.15, z + 0.16 * side], [x, 5, z + 1.2 * side], 0.055, rim, 5);
          m.bar([x - 0.18, hub, z], [x + 0.18, hub, z], 0.39, rim, 12);
          m.bar([x - 0.21, hub, z], [x + 0.21, hub, z], 0.26, bush, 12);
        }
      },
    });
    const wheel = m.part(() => {
      spoke(m, count);
      const point = (x: number, i: number): P => [x, Math.cos(i * tau / count) * 1.73, Math.sin(i * tau / count) * 1.73];
      m.bar([-3.94, 0, 0], [-0.78, 0, 0], 0.16, rim, 8);
      m.bar([-0.8, 0, 0], [-0.73, 0, 0], 0.19, bush, 6);
      for (const x of [-2.8, -1.42]) {
        tube(m, Array.from({ length: count + 1 }, (_, i) => point(x, i)), 0.1, rim, { n: 6, caps: false });
        for (let i = 0; i < count / 2; i += 2) m.bar(point(x, i), point(x, i + count / 2), 0.075, tread, 5);
        m.bar([x - 0.088, 0, 0], [x + 0.088, 0, 0], 0.29, tread, 8);
      }
      for (let i = 0; i < count; i++) {
        const [, y, d] = point(0, i);
        tilted(m, -2.11, y, d, 0, i * tau / count, 0, () => m.box(0, -0.05, 0, 1.38, 0.1, 0.29, i ? tread : { ...bush, tint: 0xff5122, glow: 0.82 }));
      }
      // The rope beds in the groove; measure at its centre.
      m.bar([-3.86, 0, 0], [-3.38, 0, 0], DRUM - 0.082, tread, 24);
      for (const x of [-3.9, -3.42]) m.bar([x, 0, 0], [x + 0.08, 0, 0], DRUM + 0.06, rim, 24);
    });
    m.place(wheel, 0, 0, 0);
    ride.node.add(wheel.node);
    wheel.node.position.set(0, hub, z);
    const angle = () => (ride.node.position.y - ride.spots[0].y) / DRUM;
    let last = wheel.node.rotation.x = angle(), quiet = 0;
    r.every((dt) => {
      // At +z, positive rotation takes the tread down as the cage goes up.
      const a = wheel.node.rotation.x = angle();
      quiet -= dt;
      if (quiet <= 0 && Math.abs(a - last) < 1 && Math.round(a * count / tau) !== Math.round(last * count / tau)) {
        r.game.sound.play('creak', ride.node.position, { gain: 0.46, pitch: 0.93 });
        quiet = 0.64; // Let the previous board die away at speed.
      }
      last = a;
    });
    // A little crank with a red grip, facing the cage on each landing.
    for (const [i, [x, d]] of CALLS.entries()) {
      const yaw = Math.atan2(at.x - x, at.z - d), y = CLIMB[i],
        arm = m.part(() => {
          m.bar([0, 0, -0.14], [0, 0, 0.18], 0.11, bush, 8);
          m.bar([0, 0, 0.16], [0.24, 0.29, 0.16], 0.048, rim, 6);
          m.bar([0.24, 0.29, 0.12], [0.24, 0.29, 0.46], 0.075, { ...tread, tint: 0xff4f28, glow: 0.42 }, 8);
          m.bar([0.24, 0.29, 0.46], [0.24, 0.29, 0.5], 0.08, bush, 8);
        });
      m.place(arm, x, y + 0.72, d, yaw);
      let tug = 0;
      handle(r, 'lever', [x, y, d], 'Call it', () => {
        if (ride.go(i)) tug = 1;
      }, () => !ride.locked && !ride.moving && ride.stop !== i);
      r.every((dt) => {
        tug = Math.max(0, tug - dt * 1.4);
        arm.node.rotation.z = -Math.sin(tug * Math.PI) * 1.6;
      });
    }
    // Look just past the wheel at the scarf. Looking around still releases the camera.
    watch(r, ride, Math.PI / 2 + 0.31, 0.08);
    // Straight ahead, and up.
    glance(r, 'tr-14', Math.PI / 2, -0.24);
    r.read('tr-scarf', r.p(8, 3, 0), { title: 'A Scarf', sort: 'ELEVEN PICTURES', text: 'It goes up, and so do you. A great tail, a house, a tram, a lamp, two people holding hands. Then water, and after that it is fish for a while.' }, 2.4);
    r.read('tr-needles', r.p(7, 193.2, 3), { title: 'Two Needles', sort: 'STILL IN IT', text: 'The last picture isn’t done. There is a hat, and most of a face under it. She has had to guess the ears.' }, 2);
    // It gets fainter, and about half way there is one that doesn't come.
    thud(r, () => Math.max(0, 0.8 - (r.game.player.pos.y - r.box.min.y) / 110));
    r.read('tr-wheel', r.p(-1, 3, -1.4), { title: 'A Treadwheel', sort: 'YOU WALK, IT GOES UP', text: 'Built by people who had a lake to walk about on the bottom of and wanted, now and then, to see what was at the top of it.' }, 1.4);
  },
  async underbeam(r) {
    furnish(r, ['tr-lint-2', 'tr-page-lamps']);
    sewnIn(r, 'tr-lint-2', [-8.6, 7.96, 5.83], Math.PI, true);
    china(r, {
      id: 'supper', form: 'dish', at: [-8.99, 7.73, 7.91], yaw: -Math.PI / 2, wide: 1.43, high: 1.46, both: true,
      broken: !!r.game.save.taken['tr-page-lamps'],
      title: 'The Keeper’s Plate', text: 'The lamp keeper hid his book behind this plate. The cover is dry.',
      open: () => void r.item('tr-page-lamps', r.mark('tr-page-lamps').at),
    });
    ebb(r);
    // The menders went up the outside with both hands full. Step out on the short boards to take their line.
    for (const [x, y] of [[9.2, 21.5], [4.2, 31.6]]) r.prop('ring', [x, y, 8], { yaw: Math.PI, size: 1.2 });
    for (const [x, y] of [[11.2, 8.9], [7.9, 10.4], [4.5, 14.92], [11.2, 17.94], [7.9, 19.44]])
      r.add(pickup(r.game, 'lint', r.p(x, y + 0.2, 6.35), 1, r.id));
    // West, up the beach, to what is red.
    glance(r, 'tr-17', -1.31, -0.24);
    // In from the Roll: along the stitches, and down through where they gape.
    glance(r, 'ro-treadles', 0, 0.42);
    r.read('tr-roll', r.p(-2, 18, -8), { title: 'A Wall', sort: 'IT IS CLOTH', text: 'It curves away overhead and does not come back. This is only the outside of it. Everything that was ever woven is on the inside, in order, and heavy.' }, 5);
    await life(r);
  },
};
export default lives;
