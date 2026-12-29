/** What moves, lives and can be used in the Drifts, by room. See "How to build a room" in docs/underloom/engine.md. */
import { china, egg, turned as pot } from '../../../sim/goods/china';
import { stitched } from '../../kits/red';
import type { BossId } from '../../../bosses/index';
import { bosses, boss } from '../../../bosses/index';
import type { Entity } from '../../../game/types';
import { Glows } from '../../../look/glow';
import { person, scene } from '../../../story/index';
import { tube, turned } from '../../kits/line';
import type { Lives, Room } from '../../types';
import { lintWall } from '../thrums/lintwall';
import { weather } from './air';
import { dark } from './mill';
import { WHEEL } from './wheel';
import { closing, drying, fanning, handle, herding, lid, quilt, roving, sixth, spots, torn, turning } from './moving';

/** The planned things that need nothing but to stand where their mark is. */
const lay = (r: Room, items: Record<string, string>) => {
  for (const [id, mark] of Object.entries(items)) r.item(id, r.mark(mark).at);
};
const fires = (r: Room) => {
  for (const at of spots(r, 'brazier')) r.prop('brazier', at);
  for (const at of spots(r, 'beacon')) r.prop('brazier', at, { size: 1.8 });
};
const bed = (r: Room) => {
  const b = r.mark('bed');
  r.bed(b.at, { yaw: b.yaw });
};
/** Last in every room, as it is the slowest: each kind to its own marks. */
const animals = (r: Room, small: string[] = ['nib']) => {
  const dens: Record<string, ReturnType<typeof spots>> = {},
    den = spots(r, 'den');
  for (const s of small) if (den.length) dens[s] = den;
  for (const s of ['fleece', 'teasel']) if (r.has(s)) dens[s] = spots(r, s);
  return r.life({ dens, haunts: spots(r, 'haunt') });
};

type Card = [id: string, at: [number, number, number], title: string, sort: string, text: string, radius?: number];
/** What there is to look at twice. */
const cards: Record<string, Card[]> = {
  lintgate: [
    ['dr-chalk', [-16.6, 1.6, 4], 'Chalk', 'WOOL IN, WOOL OUT', 'A stroke for every bale, in rows of nine. The last row stops short, and nobody has rubbed it out.', 1],
    ['dr-coats', [-10, 1.6, 9.3], 'Coats', 'PUT ON AT THE LINE', 'A hook each, for everybody who worked on the far side. You put it on here, and took it off here again when you came out.', 1.4],
  ],
  field: [
    ['dr-drum', [4.6, 8.4, -23.6], 'The Carding Drum', 'WOOL STILL ON', 'It was doing red when it stopped. The rags that show the way across the white were torn off here.', 6],
    ['dr-hill', [2.4, 4.6, -20.4], 'A Hill', 'IT IS NOT', 'It has rollers on its back and a brass plate under its chin. For forty years the lint came out of the far end and had nowhere else to be.', 3],
    ['dr-mitten', [8.8, 3.9, -22.4], 'Half a Mitten', 'LEFT HAND', 'Cast on straight from the drum, without winding it off first. It has been started again three times, always a size larger. Whoever it is for is growing.', 1.5],
    ['dr-cabin', [32.4, 5.6, 9], "The Overseer's Cabin", 'LIGHT ON', 'He could see everybody from up there. The window is clean on the inside, as far as an arm goes.', 2.5],
  ],
  walk: [
    ['dr-column', [-12, 8, -8], 'A Column', 'POLISHED', 'Smooth as a banister, up to the height of a very large shoulder. Something goes by here every day, always on the same side.', 1],
    ['dr-horn', [-11, 10, 30], 'The Horn', 'WHERE IT COMES FROM', 'The end of a pipe as wide as a room. It was meant to blow the dust off the machines before breakfast. Nobody has told it that breakfast is over.', 2.4],
  ],
  thicket: [['dr-combs', [-14, 3.4, 7.4], 'Combs', 'FOR RAISING A NAP', 'They were meant for blankets. They have stopped everything else that came through as well: a mitten, a scarf, most of a hat.', 1.5]],
  ermineden: [['dr-rag', [-18.4, 4.6, 13.4], 'A Green Rag', 'BIN ONE', 'The bins were known by colour. You stood on a lid and shouted which, and somebody threw you a rope. You did not stand in between.', 1]],
  whiteout: [['dr-rags', [-14.6, 2, 18.2], 'Posts', 'ONE TO FORTY-ONE', 'A number on every one, going in. The rags all blow back this way, towards the door. It is the only thing the wind has ever done for anybody here.', 1.3], ['dr-forty-first', [-0.2, 1.9, -7.4], 'A Bell', 'ON THE THIRTY-EIGHTH', 'Tied on with a bootlace. It would have told him that somebody was coming, if anybody had been.', 1.6]],
  mill: [['dr-clock', [6, 14, -21], 'A Clock', 'TEN TO FOUR', 'Every clock in the mill says so. The same man wound all of them, on his way round, and he was late that day as it was.', 1]],
  drums: [['dr-bench', [-11.4, 0.5, 3], 'A Bench', 'FACING A WALL', 'The wall is warm. There are two hollows in the seat, and a ring between them where a pot went.', 1]],
  needleroom: [['dr-forty', [-1, 2, -5], 'Forty Coats', 'STILL OUT', 'They all came to work on a cold morning. They all went home without.', 2]],
  pickerhall: [['dr-lagging', [9.1, 2.4, -8.8], 'Cork', 'TO THE ROOF', 'Stick pins in the cork for footholds. The holes go up in pairs.', 1.4]],
  blowroom: [['dr-rolls', [-10, 1.6, 19], 'Rolls', 'NOT COLLECTED', 'It has combed three walls so far, and made them up into rolls. There is a label on each, with the weight. Nobody has asked for them.', 1.6]],
  belt: [['dr-hub', [-3, 9.8, 4.9], 'The Drive Wheel', 'LOOSE', 'Pin the wheel to its shaft to start the belt. The hole in the hub is as thick as a finger.', 1.6]],
  sortingloft: [['dr-shoes', [11, 0.6, 0], 'Shoes', 'ONE OF EACH', 'By size, and dusted. Somebody is quite sure that the others are on their way.', 1.6], ['dr-buttons', [3.3, 0.6, 5.2], 'A Row of Buttons', 'ONE OUT', 'They go down by size, once and a half round. The seventh has been taken, and its place has been dusted since.', 1.6]],
  vent: [['dr-washing', [-8.4, 23.6, 8], 'Washing', "NOBODY'S", 'Small gloves, large gloves, and something for one ear. Whoever sits here has the manners not to notice which is whose.', 1.6]],
};
const lives: Lives = {
  async lintgate(r) {
    fires(r);
    await animals(r);
  },
  async field(r) {
    fires(r);
    lay(r, { 'dr-lint-1': 'lint' });
    // The cloth has jammed. The drive still pulls on it until somebody stops the Carder.
    const axle = r.p(WHEEL.x, WHEEL.y, WHEEL.z);
    let strain = 1.1, turn = 0;
    r.every((dt) => {
      if (r.game.area.room !== r.id || r.flag('#carder')) return;
      strain -= dt;
      if (strain > 0) return;
      r.game.sound.play('harness.breath-out', axle, { pitch: 0.78 + 0.08 * Math.sin(turn) });
      strain = 15 + 3 * Math.cos(++turn * 2.4);
    });
    await animals(r);
  },
  async fold(r) {
    bed(r);
    lay(r, { 'dr-page-wray': 'page' });
    drying(r);
    const wray = await person(r, 'wray', r.mark('wray'));
    // The shutter comes loose in sight of the stove as Wray lets go of the pin.
    const wicket = r.p(...r.doors['dr-eye'].at);
    wicket.y += 0.8;
    r.every(() => {
      const p = r.game.player;
      if (r.game.area.room !== r.id || p.learning?.id !== 'tacking') return;
      p.learning.face = wicket;
      p.learning.pitch = -0.27;
    });
    scene(r, 'wray.hatch', { on: 'enter', who: wray });
    await animals(r);
  },
  async thicket(r) {
    fires(r);
    lay(r, { 'dr-patch-thicket': 'patch' });
    lintWall(r, 'store', r.mark('lintwall'), 2.6, 2.5);
    await animals(r);
  },
  async walk(r) {
    fires(r);
    await animals(r, ['ermine']);
    herding(r);
    await sixth(r);
  },
  async ermineden(r) {
    fires(r);
    lay(r, { 'dr-notion-bodkin': 'bodkin' });
    await animals(r, ['ermine']);
  },
  async mill(r) {
    bed(r);
    stitched(r, 'dr-page-mill', 'page', 1.42, 0x487369);
    await animals(r);
  },
  drums(r) {
    turning(r);
    lay(r, { 'dr-lint-2': 'lint' });
    const { m, game } = r, wax = r.p(-9.97, 1.28, 6),
      cord = { tex: 'twist', tint: 0xffcf67, glow: 0.64, solid: false } as const,
      line = m.part(() => {
        m.bar([0, 0, 0], [0, -9.96, 0], 0.073, cord, 6);
        for (let i = 1; i < 20; i++) m.bar([0, -0.5 * i, 0], [0, 0.09 - 0.5 * i, 0], 0.126, cord, 6);
      });
    m.place(line, -9.98, 10.36, 6);
    const lower = () => {
      line.node.visible = true;
      m.hold([-9.98, 0.4, 6], [-9.98, 10.25, 6], 'pole');
      r.read('dr-post', wax, { title: 'The Lamp on the Fire Escape', text: game.save.rooms['drifts.whiteout']?.lamp
        ? 'The last lamp in White-Out is burning. Someone has crossed out the notice asking for a keeper.'
        : 'Take a light through the Thicket to White-Out. Keep the posts on your left. The keeper left a temper for whoever lights the last lamp.' }, 2);
    };
    if (r.get('hitch')) lower();
    else {
      line.node.visible = false;
      const label = r.read('dr-wax', wax, { title: 'The Fire Escape', text: 'Melt the wax with Lampwick to let down the line. The mill hands used it to get to the warm door in a hurry.' }, 1.25);
      const coil = m.part(() => {
        m.bar([0, 0.47, 0], [0, 9, 0], 0.028, cord, 5);
        for (let i = 0; i < 6; i++) m.bar([0, i * 0.083, 0], [0, i * 0.083 + 0.077, 0], 0.27 - i * 0.02, cord, 8);
      });
      m.place(coil, -9.97, 1.35, 6);
      const tie = handle(r, 'dr-hitch', wax, 'Melt the wax on the fire escape', () => {
        r.set('hitch');
        tie.gone = label.gone = true;
        coil.node.visible = false;
        game.sound.play('line-latch', wax);
        lower();
      }, () => !!game.player.flame, 2.35);
    }
  },
  needleroom(r) {
    stitched(r, 'dr-pin-coat', 'pin', 0.48, 0x394757, 'point');
  },
  async pickerhall(r) {
    quilt(r);
    r.read('dr-stopped', r.mark('stopped').at, { title: 'A Small Carder', sort: 'STOPPED BY HAND', text: 'Somebody has swung a Loom Weight into the red wheel. The arm that hung on it lies where it fell. There is a bigger one of these next door, and that has not been stopped.' }, 1.6);
    await animals(r);
  },
  async blowroom(r) {
    fanning(r);
    // It leaves both at once; on coming back `boss` lays only the patch.
    if (r.flag('#carder')) r.item('tr-notion-cushion', r.mark('tr-notion-cushion').at);
    if ((bosses as string[]).includes('carder')) return void (await boss(r, 'carder' as BossId, { item: 'dr-patch-blow' }));
    if (r.flag('#carder')) lay(r, { 'dr-patch-blow': 'patch' });
    // Until the Carder itself stands here: its stop, which wants a pin through it.
    if (r.flag('#carder')) return;
    handle(r, 'carder-stop', r.mark('carder').at, 'Put a pin through the stop', () => {
      r.game.shake(0.6);
      r.done('#carder');
      lay(r, { 'dr-patch-blow': 'patch' });
    }, () => r.is('tacking') && !r.flag('#carder'), 3);
  },
  belt(r) {
    roving(r);
  },
  sortingloft(r) {
    lay(r, { 'head-teasel': 'head', 'dr-page-loft': 'page' });
    // Noil counted two hundred and twelve left shoes. One went uncounted.
    const { m } = r;
    china(r, {
      id: 'last', form: pot(egg(0.82, 1.94, 0.48), { sectors: 14, cap: 2, rings: [0.24, 0.5, 0.74, 1], keep: 0.8 }),
      at: [9.35, 0.02, -2.7], title: 'Lost Property', text: 'A shoe rattles inside this china jar. The label says “Check which foot before shelving.”',
      open: fresh => {
        const leather = { tex: 'plain', tint: 0xd24c2d, solid: false, glow: 0.38 } as const,
          shoe = m.part(() => {
            for (let i = 0; i < 10; i++) {
              const t = i / 9, w = 0.16 + 0.09 * Math.sin(t * 4) + 0.04 * t, z = 0.42 - t * 0.84;
              m.bar([-w + 0.07 * t, 0.18, z], [w + 0.07 * t, 0.18, z], 0.15, leather, 8);
              m.box(0.07 * t, 0, z, 2 * w, 0.085, 0.098, { ...dark, solid: false });
            }
            turned(m, 0.06, 0.22, -0.28, [[0, 0.2], [0.45, 0.18], [0.5, 0.235]], 10, leather);
            for (let i = 0; i < 4; i++) m.bar([-0.13, 0.33, 0.11 - 0.08 * i], [0.18, 0.33, 0.11 - 0.08 * i], 0.02, { tint: 0xffe5bd, solid: false }, 4);
          });
        m.place(shoe, 8.78, 0.03, -1.29, -1.92);
        // It hops out of the broken jar, sole down. On a return it is
        // already waiting beside the shards.
        if (fresh) {
          const end = shoe.node.position.clone();
          let t = 0;
          const hop = (dt: number) => {
            if (t === 1) return;
            t = Math.min(1, t + dt / 0.77);
            shoe.node.position.set(end.x + 0.57 * (1 - t), end.y + (1 - t) * (0.53 + 5 * t), end.z - 1.41 * (1 - t));
            shoe.node.rotation.z = 0.63 * Math.sin(t * 2 * Math.PI);
          };
          hop(0);
          r.every(hop);
        }
        r.read('dr-right', [8.78, 0.56, -1.29], { title: 'The Other Shoe', text: 'A right shoe. All two hundred and twelve on the shelves are lefts. There is a slip of paper inside. “Please try them all.”' }, 2.1);
      },
    });
  },
  async vent(r) {
    const flap = lid(r, 4.6),
      { game } = r,
      at = r.mark('lid').at,
      ring = r.prop('ring', at.clone().setY(at.y + 4.6), { drop: 0.6 });
    // With the lid down the chain hangs free, all the way from the ring to the boilers: one goes up it, or down, by one's hands.
    let free = false;
    r.every(() => {
      if (game.player.line?.target === ring && game.player.line.taut > 0.3) flap.drop();
      if (free || !flap.open) return;
      free = true;
      const y = at.y - r.plan.at![1];
      r.m.hold([0, 1.1, 0], [0, y + 4.3, 0], 'pole');
      const links = r.m.part(() => tube(r.m, [[0, 0, 0], [0, 4.9, 0]], 0.05, { ...dark, solid: false }, { n: 4 }));
      r.m.place(links, 0, y - 0.45, 0);
    });
    const shut = () => !r.get('lid');
    // Its other end, for whoever comes up from the boilers; and the weight, for whoever got up to it by the wall.
    handle(r, 'vent-chain', [0, 0.1, 0], 'Pull the chain', flap.drop, shut);
    handle(r, 'vent-weight', r.mark('weight').at, 'Kick the weight off', flap.drop, shut);
    await person(r, 'threes', r.mark('stall'));
    await animals(r, ['nib', 'ermine']);
  },
  async whiteout(r) {
    fires(r);
    closing(r);
    torn(r);
    r.item('dr-page-white', r.mark('mitten').at);
    // The forty-first post's lamp. Once it burns it stays lit, and the white has a warm place in it.
    const lamp = r.mark('lamp').at,
      burn = () => {
        const at = lamp.clone().setY(lamp.y + 3.15),
          lit = Object.assign(r.game.light.lamp(at, 0xffb460, 13, 0.01), { live: true }),
          halo = new Glows();
        halo.add(at, 0xffa850, 2.2, 1, 0.1);
        halo.add(at, 0xff9a48, 9, 1.6, 0.03);
        halo.show(r.m.group);
        const glass = r.m.part(() => turned(r.m, 0, -0.2, 0, [[0, 0.1], [0.1, 0.19], [0.3, 0.17], [0.42, 0.06]], 7, { tint: 0xffc070, glow: 1, solid: false }), true);
        r.m.place(glass, 0, 0, 0).node.position.copy(at);
        let t = 0;
        r.every((dt) => {
          if (t < 1) lit.power = 2.2 * (t = Math.min(1, t + dt / 1.6));
        });
        r.off(() => {
          const i = r.game.light.lamps.indexOf(lit);
          if (i >= 0) r.game.light.lamps.splice(i, 1);
          halo.mesh.geometry.dispose();
          halo.mesh.material.dispose();
        });
        r.item('dr-temper-white', lamp.clone().setX(lamp.x + 1.4));
      };
    if (r.get('lamp')) burn();
    else {
      const wick: Entity = handle(r, 'white-lamp', lamp, 'Light it', () => {
        r.set('lamp');
        wick.gone = true;
        r.game.sound.play('hero.wick-light', lamp, { pitch: 0.7 });
        burn();
      }, () => !!r.game.player.flame, 2.4);
    }
    await animals(r, ['ermine']);
  },
};
const notes = (r: Room) => {
  for (const [id, at, title, sort, text, radius] of cards[r.id.split('.')[1]] ?? []) r.read(id, r.p(...at), { title, sort, text }, radius);
};
/** Every room's air first: it costs nothing, and the door may already be open. */
export default Object.fromEntries(Object.entries(lives).map(([id, live]) => [id, (r: Room) => (weather(r), notes(r), live(r))])) as Lives;
