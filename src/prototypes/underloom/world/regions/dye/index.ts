/** What moves, lives and can be used in the Dyeworks, by room. See "How to build a room" in docs/underloom/engine.md. */
import { letter } from '../../kits/letter';
import { stitched } from '../../kits/red';
import type { BossId } from '../../../bosses/index';
import { boss, bosses } from '../../../bosses/index';
import { seal } from '../../../sim/goods/seals';
import type { V3 } from '../../../game/types';
import { hand, person, scene } from '../../../story/index';
import { Glows } from '../../../look/glow';
import type { Live, Lives, Room } from '../../types';
import { holes } from '../waste';
import { breath, handle, pools, pumps, spots, wax, waxDoor } from './moving';
import { bolt } from './bolt';
import { gutters, mouths, RIBBON, vatLevel } from './dress';
import { drains } from './drain';
import { fall } from './fall';
import { KNUCKLES, LEAK, TRICKLE } from './roots';
import { sluiceLives } from './sluicelive';
import { snow } from './snow';
import { bathe, drip, embers, lake, pot, runs, soak, spill, type Dye } from './soak';
import { shuttleStop } from '../selvage/stop';

/** The planned things that need nothing but to stand where their mark is. */
const lay = (r: Room, items: Record<string, string>) => {
  for (const [id, mark] of Object.entries(items)) r.item(id, r.mark(mark).at);
};
/** Jars with something in them, where somebody put them down. They are the answer to more than one question. */
const JARS: Record<string, [Dye, number, number, number][]> = {
  dryingloft: [['yellow', 5.7, 0, -23.8], ['blue', 6.2, 0, -23.1]],
  mixing: [['red', 24.4, 0, 12.3], ['yellow', 24.6, 0, 14.4], ['blue', 24.6, 0, 4.4], ['red', 8.6, 0, 21.4]],
  madder: [['red', -20.2, 0, 14.2], ['red', -19.4, 0, 14.6]],
  weld: [['yellow', -22.4, 0, -4.4], ['yellow', -22.3, 0, -5.2]],
  woad: [['blue', 20, 0, 9], ['blue', 20.2, 0, 9.9]],
  kermeswall: [['red', -2.1, 0, 12.4], ['yellow', -6.8, 0, 12.2]],
  waxworks: [['red', 6.5, 0, -12.6], ['red', 7.1, 0, -11.8]],
  boiler: [['red', -7.2, 0, -15.4]],
  sluicehead: [['blue', 18.6, 7, 13.6], ['yellow', 19.3, 7, 14.2]],
  samplebook: [['red', -8.6, 0, -9.6], ['yellow', -7.9, 0, -10], ['blue', -7.2, 0, -9.7]],
};
const jars = (r: Room) => {
  const room = r.id.split('.')[1];
  for (const [i, [dye, x, y, z]] of (JARS[room] ?? []).entries()) pot(r, `${room}-jar-${i}`, r.p(x, y + 0.25, z), dye);
};
const bed = (r: Room) => {
  const b = r.mark('bed');
  r.bed(b.at, { yaw: b.yaw });
};
/** Last in every room, as it is the slowest: each kind to its own marks. */
const animals = (r: Room, more: Record<string, V3[]> = {}) => {
  const dens: Record<string, V3[]> = {},
    den = spots(r, 'den');
  for (const s of Object.keys(r.plan.life ?? {})) dens[s] = more[s] ?? den;
  return r.life({ dens, haunts: [...spots(r, 'haunt'), ...(more.haunt ?? [])] });
};

const rooms: Lives = {
  async ventfoot(r) {
    holes(r, true);
    bed(r);
    pools(r, 7, 0.86);
    snow(r, [0, 0, 39], { wide: 4.7, top: 27, low: 1.6 });
    const tall = await person(r, 'snell', r.mark('snell'));
    scene(r, 'snell.measure', { who: tall, at: { here: r.mark('snell-hero') }, on: 3.6 });
    await animals(r);
  },
  async dryingloft(r) {
    pools(r);
    lay(r, { 'dy-lint-1': 'lint' });
    const { m } = r, lengths = [-1, 1].map(side => {
      const curtain = m.part(() => {
        const edge = (i: number, h: number): [number, number, number] => [0.14 * Math.sin(i * 2.51), h, side * i * 0.24];
        for (let i = 0; i < 12; i++) {
          m.quad(edge(i, 0), edge(i + 1, 0), edge(i + 1, -10), edge(i, -10), { tex: 'loomlinen', tint: side > 0 ? 0x21b89e : 0x117c81, double: true, solid: 'cloth' });
          m.bar(edge(i, -10), edge(i + 1, -10), 0.064, { tex: 'twist', tint: 0xffd278, glow: 0.54, solid: false }, 4);
        }
      }, true);
      m.place(curtain, -8.4, 17.86, -19.9);
      return { curtain, side, z: curtain.node.position.z };
    });
    let draw = r.get('drawn') ? 1 : 0;
    handle(r, 'dy-draw', [-11.54, 14.18, -21.64], 'Part the bolts', () => {
      r.set('drawn');
      r.game.sound.play('line-latch', r.p(-11.54, 14, -21.64));
    }, () => !r.get('drawn'), 2.45);
    const part = () => {
      for (const { curtain, side, z } of lengths) curtain.node.position.z = z + side * draw * 1.55;
    };
    part();
    r.every(dt => {
      if (!r.get('drawn') || draw === 1) return;
      draw = Math.min(1, draw + dt * 1.4);
      part();
    });
    r.prop('ring', r.mark('ring').at);
    waxDoor(r, 'dy-15');
    r.read('dy-bath', [-9.6, 1, 5], { title: 'Mordant Bath', sort: 'WORKS', tone: 'threat', text: 'Alum, tin, and something from a cow. It is what makes a colour hold on. It would hold on to you too.', facts: ['Smokes: always', 'Over it: a ring'] }, 3);
    await person(r, 'snell', r.mark('snell'));
    await animals(r);
  },
  async mixing(r) {
    shuttleStop(r, [16.95, 24, -17.97], [18.47, 24, -19.49], 0, [12.68, 25.26, -19.22, Math.PI]);
    if (r.flag('#dyer')) lay(r, { 'dy-notion-salt': 'salt' });
    else {
      for (const [dye, pts] of gutters) runs(r, pts, 0.9, dye);
      // The mouths of the three launders. Each jet narrows as it falls.
      for (const [dye, light] of [['red', 0xffb085], ['yellow', 0xffeba0], ['blue', 0x92cdff]] as const) {
        const [x, bed, z] = mouths[dye], y = bed + 0.12, drop = y - vatLevel + 0.1;
        fall(r, [0, 0.18, 0.4, 0.7, 1].map(t => [x - 1.2 * Math.sqrt(drop) * t, y - drop * t * t, z]), [[0, 0, 0.57], [0, 0, 0.57], [0, 0, 0.51], [0, 0, 0.46], [0, 0, 0.44]], { color: RIBBON[dye], light, torn: 0.17, pool: vatLevel });
      }
    }
    if (!r.flag('#dyer')) r.read('dy-plug', [-14, 2, -8.7], { title: 'The Big Vat', sort: 'WORKS', text: 'Three colours up to the brim, and they have not mixed in eleven generations. Somebody has written on it, low down: MIND THE STEP, and then the names of some streets.' }, 4);
    await person(r, 'threes', r.mark('stall'));
    await animals(r);
  },
  async madder(r) {
    stitched(r, 'dy-notion-finial', 'firebag', 0.84, 0x9efffd, 'stripe');
    for (const [i, at] of spots(r, 'sparks').entries()) embers(r, at, 9 + i, 2 + i * 2.3, i === 3 ? 6.2 : undefined);
    if (!r.flag('#dyer')) {
      lake(r, [-8.65, 21.4, -12.4, 21.4], 6.2, KNUCKLES);
      // What the old plug lets by runs down to the wax: a fuse, and two paces short of where the sparks fall. A jar of the same red in between
      // joins them, and then one only has to stand somewhere else. It keeps to one side of the doorway, so that whoever has a flame of their own
      // can hold it to the curtain with dry feet.
      const [x, z] = LEAK;
      pot(r, 'madder-fuse', r.p(-17.25, 0.32, -2.4), 'red');
      for (const [X, Z, R] of TRICKLE) spill(r, r.p(X, 0.02, Z), 'red', R);
      r.read('dy-fuse', [x, 0.6, z], { title: 'A Red Trickle', sort: 'WORKS', text: 'It has found its own way from the old plug to the wax. NO SPARKS, somebody has chalked beside it. And under that, in another hand: they fall two paces up. Mind where you put a jar down.', facts: ['Red: goes up from a spark', 'Wax: gives way to a fire', 'Stand: elsewhere'] }, 2);
    }
    waxDoor(r, 'dy-12');
    await r.breath();
    await animals(r);
  },
  async weld(r) {
    lay(r, { 'dy-lint-weld': 'soap' });
    r.prop('ring', r.mark('ring').at);
    if (!r.flag('#dyer')) bathe(r, [-18, 23.4, -14, 19.4], 5.2, 'yellow');
    await animals(r);
  },
  async woad(r) {
    lay(r, { 'dy-notion-eyelet': 'eyelet' });
    if (!r.flag('#pumps')) {
      // Run-off wets the spare crate. The dry boards overlooking the
      // contacts are clear of both the spill and the spark.
      spill(r, r.p(18.4, 0.02, 7.6), 'blue', 1.25);
      r.prop('crate', [18.4, 0, 7.6], { yaw: 0.37 });
    }
    pumps(r, r.p(0, 7.6, 0).y, r.flag('#pumps') ? undefined : bolt(r));
    const [one, two] = spots(r, 'contact');
    // Annie's note washes up by the blue lamp when the pumps start.
    if (!r.flag('#dyer')) {
      const wash = () => letter(r, 'dy-9', 'dy-page-tide', 'tide', 1.55);
      if (r.flag('#pumps')) wash();
      else r.off(r.game.bus.on('flag', ({ flag }) => { if (flag === '#pumps') wash(); }));
    }
    // They like it by the pump. It is warm there, and every so often one of them finds out why.
    await animals(r, { glim: spots(r, 'glim'), haunt: [one.clone().lerp(two, 0.5)] });
  },
  async kermeswall(r) {
    stitched(r, 'dy-patch-wall', 'patch', 1.06, 0x876234);
    r.prop('ring', r.mark('ring').at);
    await animals(r, { kermes: spots(r, 'kermes') });
  },
  async prentice(r) {
    bed(r);
    lay(r, { 'dy-page-prentice': 'page' });
    for (const [i, at] of spots(r, 'drip').entries()) drip(r, at, 6, (['red', 'yellow', 'blue'] as const)[i], 1.4);
    await person(r, 'madder', r.mark('madder'));
  },
  async steamlift(r) {
    breath(r, r.mark('breath').at, [7, 34, 7]);
    await animals(r, { scald: spots(r, 'haunt') });
  },
  async boiler(r) {
    lay(r, { wick: 'wick' });
    // One last wick under the folded shade. Its wax is independent of
    // the door bar. Light it once and it marks the landing on every return.
    const shade = r.mark('shade').at;
    wax(r, 'shade', shade.clone().setX(shade.x + 0.49).setY(shade.y - 0.36), Math.PI / 2, 0.94, 0.8, () => {
      const lamp = Object.assign(r.game.light.lamp(shade, 0xffac54, 10, 2.8), { live: true });
      const light = new Glows();
      light.add(shade, 0xffba68, 1.9, 0.9, 0.08);
      light.show(r.m.group);
      // What was keeping the wick company. Whoever can do this can use it.
      r.item('mo-notion-candle', shade.clone().add({ x: 1.05, y: -0.95, z: 0 }));
      r.off(() => {
        r.game.light.lamps = r.game.light.lamps.filter((l) => l !== lamp);
      });
    });
    await animals(r);
  },
  async waxworks(r) {
    bed(r);
    pools(r);
    // The other sides of two doors, for whoever comes the other way: once it is down it is down on both.
    const cake = r.mark('wax').at;
    r.read('dy-wax', r.p(8.3, 1.1, 15), { title: 'A waxed apron', sort: 'WAXWORKS', text: 'Red runs off it. Blue runs off it. Where the two have dripped into the same pot, the dye has set like cheese.' }, 3);
    if (r.get('wax:cake')) r.item('dy-notion-wax', cake);
    else wax(r, 'cake', cake.clone().setZ(cake.z - 0.7), Math.PI, 2, 1.7, () => void r.item('dy-notion-wax', cake));
    await animals(r);
  },
  async samplebook(r) {
    lay(r, { 'dy-page-sample': 'page' });
    r.prop('ring', r.mark('ring').at);
    if (!r.game.save.taken['dy-spool-white']) wax(r, 'sample', r.mark('sampleSeal').at, 0, 2.02, 1.72, () => lay(r, { 'dy-spool-white': 'spool' }));
    r.read('dy-pin', r.mark('pin').at, { title: 'A Pin', sort: 'SWATCH', text: 'It has a label and no cloth: "the colour of what is outside". The next page has been left blank, in case.' }, 2.4);
  },
  async redroom(r) {
    // A sealed jar on the return landing, well away from the arena.
    // It can be carried through the latch or broken here for its colour.
    pot(r, 'redroom-jar', r.p(-10.8, 12.25, -20.75), 'red');
    const over = () => r.item('dy-temper-red', r.mark('temper').at);
    if (r.flag('#dyer')) over();
    drains(r);
    if ((bosses as string[]).includes('murrey')) return void (await boss(r, 'murrey' as BossId, { voice: (body) => hand(r, 'murrey', body) }));
    if (r.flag('#dyer')) return;
    // Until Master Murrey stands here: his drain, which he has not opened in a long time.
    handle(r, 'dyer-drain', r.mark('murrey').at, 'Open the drain', () => {
      r.game.shake(0.7);
      r.game.sound.play('water.down', r.mark('murrey').at);
      r.done('#dyer');
      over();
    }, () => !r.flag('#dyer'), 3);
  },
  async sluicehead(r) {
    pools(r, 3.2, 0.62);
    sluiceLives(r);
    lay(r, { 'dy-lint-2': 'lint' });
    r.read('dy-wheel', r.mark('wheel').at, { title: 'The Sluice Wheel', sort: 'WORKS', text: 'It turned when the colours were let go, once a week, on a Friday. The Treadles went red, then blue, then yellow, and the eels came up to see.', facts: ['Not turned since'] }, 5);
    await animals(r, { eel: spots(r, 'eel') });
  },
  async tidemark(r) {
    r.read('dy-tags', r.mark('tags').at, { title: 'A Board of Tags', sort: 'NOTICE', text: 'One for everybody in the street, and all of them turned to OUT. Forty-one are brass. The last one is a button, for Mrs Pritchard\'s baby.', facts: ['In: nobody', 'Out: 42'] }, 2.6);
    if (!r.flag('#dyer')) return void fall(r, [[5.3, 9.95, 28.2], [5.3, 9.9, 29], [5.3, 9.2, 29.6], [5.3, 6.4, 30], [5.3, 0.1, 30.2]], [1.1, 0, 0], { color: 0x336db8, light: 0xb7dafa, glow: 0.81, pool: 0.07 });
    lay(r, { 'dy-page-tide': 'page' });
    if (!r.game.save.taken['dy-patch-tide']) {
      const loose = () => lay(r, { 'dy-patch-tide': 'patch' });
      if (r.get('oilskin')) loose();
      else r.add(seal(r.game, 'thread', r.mark('seam').at, {
        yaw: Math.PI / 2, wide: 1.86, high: 1.72, solid: true,
        gone: () => r.get('oilskin') > 0,
        open() {
          r.set('oilskin');
          loose();
        },
      }));
    }
    r.read('dy-kettle', r.mark('kettle').at, { title: 'A Kettle', sort: 'HOME', text: 'On, and still warm underneath the blue. Number 9. Whoever it was had time to put the lid on the sugar.' }, 2.2);
    await animals(r);
  },
};
/** Colour is matter in every one of them. */
const wet =
  (live: Live): Live =>
  (r) => {
    soak(r);
    jars(r);
    return live(r);
  };
const lives: Lives = Object.fromEntries(Object.entries(rooms).map(([id, live]) => [id, wet(live)]));
export default lives;
