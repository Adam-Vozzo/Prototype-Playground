/** What moves, lives and can be used in the Cards, by room. See "How to build a room" in docs/underloom/engine.md. */
import { stitched } from '../../kits/red';
import type { Material } from 'three';
import { shaft } from '../../../look/glow';
import { falling, splashes } from '../../../look/weather';
import { boss, bosses, type BossId } from '../../../bosses';
import { hand, person } from '../../../story';
import type { Lives, P3, Room } from '../../types';
import { holes } from '../waste';
import { drawers, drive, leaves, light, paternoster, slide, stamps } from './machines';
import { barred, cased, free, furnish, handle, here, own, spots, trimEdge } from './moving';

/** Rain on the other side of the glass, breath on this one. */
function silver(r: Room) {
  const { m, game } = r, pane = r.mark('silver').at, [x, y, z] = pane.clone().sub(r.p(0, 0, 0)).toArray(),
    black = { tex: 'iron', tint: 0x443544, solid: false } as const,
    span = m.part(() => {
      const sag = (u: number) => -0.48 * (1 - u * u);
      for (let i = 0; i < 14; i++) {
        const a = i / 7 - 1, b = a + 1 / 7;
        m.box((a + b) * 0.9, sag(a + 1 / 14), 0, 0.24, 0.09, 0.35, black);
        for (const h of [0.05, 0.49]) m.bar([a * 1.8, sag(a) + h, 0.14], [b * 1.8, sag(b) + h, 0.14], 0.024, black, 4);
        if (!(i % 2)) m.bar([a * 1.8, sag(a), 0.14], [a * 1.8, sag(a) + 0.5, 0.14], 0.022, black, 4);
      }
    });
  m.place(span, x, y + 1.14, z + 0.38);
  const rain = falling('rain', r.p(x - 2, y, z + 0.1), r.p(x + 2, y + 2.48, z + 0.75), { n: 54, wind: [3, -1], color: 0x96c4ff, size: 1.3 });
  m.group.add(rain.mesh);
  r.off(() => { rain.mesh.removeFromParent(); rain.dispose(); });
  let t = 0;
  r.every(dt => {
    t += dt;
    span.node.rotation.x = 0.38 * Math.sin(3.9 * t) + 0.13 * Math.sin(7 * t);
  });
  if (r.get('dry')) return;
  const fog = m.part(() => {
    const wet = { tex: 'daypane', tint: 0x7198bc, glow: 0.53, solid: false, double: true } as const;
    m.quad([-2.04, 0, 0], [2.04, 0, 0], [2.04, 2.5, 0], [-2.04, 2.5, 0], wet);
    for (let i = 0; i < 14; i++) {
      const u = i * 0.29 - 1.9, v = 0.66 + Math.sin(i * 7) * 0.54;
      m.bar([u, v, 0.02], [u, v + 0.31 + (i % 3) * 0.39, 0.02], 0.023, { ...wet, tint: 0xdeefff }, 4);
    }
  });
  m.place(fog, x, y, z + 0.84);
  const sill = r.p(x, y, z + 2.3);
  const instruction = r.read('storm.glass', sill, { title: 'The Looking Glass', text: 'Dry the glass with Lampwick to see the gangway behind you. The watcher sat here with his back to the rain.' }, 2);
  r.every(dt => {
    if (!fog.node.visible) return;
    if (!r.get('dry')) {
      if (!game.player.flame || game.player.pos.distanceTo(sill) > 2.3) return;
      r.set('dry');
      instruction.gone = true;
      game.sound.play('hero.wick-light', sill, { pitch: 1.35 });
    }
    fog.node.scale.y = Math.max(0.001, fog.node.scale.y - dt * 1.4);
    if (fog.node.scale.y <= 0.001) fog.node.visible = false;
  });
}

const stock = (r: Room) => r.life({ haunts: spots(r, 'haunt'), perches: spots(r, 'perch'), dens: { nib: spots(r, 'den'), deckle: spots(r, 'den'), punch: spots(r, 'den'), chorister: spots(r, 'path').slice(0, 4), shuttlejaw: spots(r, 'den'), linkman: spots(r, 'den'), snips: [], shears: [] } });

/** Dust from the punches. The bright end of each shaft sits just behind the paper. */
function paperDust(r: Room, lo: P3, hi: P3, beams: [P3, P3, number, number][]) {
  const flecks = falling('dust', r.p(...lo), r.p(...hi), { n: r.id === 'cards.ear' ? 280 : 820, color: 0xffebca, size: 1.25 });
  r.m.group.add(flecks.mesh);
  r.off(() => { flecks.mesh.removeFromParent(); flecks.dispose(); });
  for (const [from, to, width, power] of beams) {
    const at = r.p(...from), along = r.p(...to).sub(at),
      light = shaft(at, along, along.length(), width, 0xffdfb3, power, 1.3);
    r.m.group.add(light);
    r.off(() => {
      light.removeFromParent();
      light.geometry.dispose();
      (light.material as Material).dispose();
    });
  }
}

const lives: Lives = {
  async ear(r) {
    furnish(r);
    r.show('cards.canyon', true);
    paperDust(r, [-6, 0, -6], [6, 14, 6], [[[0, 8, 0], [0.5, -4, 0.6], 3.1, 0.46]]);
    // Whatever you do on the way in is played back at the heart of it, one card later.
    const { game } = r,
      heart = r.mark('heart').at,
      kept: { t: number; kind: 'step' | 'land' | 'jump' | 'hit' }[] = [],
      keep = (kind: (typeof kept)[number]['kind']) => () => void (here(r) && kept.length < 60 && kept.push({ t: game.time + 9, kind }));
    for (const kind of ['step', 'land', 'jump', 'hit'] as const) r.off(game.bus.on(kind, keep(kind)));
    r.every(() => {
      while (kept.length && kept[0].t <= game.time) {
        const { kind } = kept.shift()!;
        game.sound.play(kind === 'step' ? 'step-wood' : kind, heart, { gain: kind === 'step' ? 0.5 : 0.6, pitch: 0.85 });
      }
    });
    r.read('ear.echo', heart, { title: 'The Ear', sort: 'PLACE', text: 'Everything that is said on the way in arrives here in the end, nine seconds late, and is written down. Your own feet have just come round the corner.' }, 1.4);
    await stock(r);
  },

  async canyon(r) {
    furnish(r);
    r.read('ca-register', [29.9, 31.38, -15], { title: 'The Short Card', text: 'Look along the back edge of this card to see the Yard door through the holes. The latch is on the far side. Move one foot over and the whole pack winks.' }, 2.1);
    // The arch below can be out of sight for the whole jump to the upper opening.
    r.show('cards.ear', true);
    r.show('cards.chute', true);
    leaves(r);
    // On the landing behind the Yard's door: a fire to get one's breath back by. What lives in the Yard won't come near it.
    r.prop('brazier', own(r, r.mark('fire').at));
    paperDust(r, [-22, 0, -12], [33, 50, 17], [
      [[-30.78, 34, 9.72], [-29.5, 32, 14.68], 1.55, 0.22],
      [[-13, 52, 19], [19, 28, -14], 4, 0.24],
      [[9, 52, 19], [36, 26, -16], 6, 0.38],
      [[-8, 10, 19], [11, -4, -1], 3.6, 0.32],
      [[13, 11, 19], [32, -4, -1], 5.2, 0.34],
    ]);
    const at = own(r, r.mark('hoist').at);
    // Keep both handles beside the place one boards. From the foot of
    // the rail the old post was over four metres away across the gap.
    r.ride({ id: 'hoist', at, size: [3, 3], stops: [0, 41], speed: 8, names: ['Down', 'Up to the rail'], calls: [[at[0] - 2.4, 0, at[2] - 0.7], [at[0] - 1.2, 41, at[2] + 2.9]] });
    await stock(r);
  },

  async index(r) {
    furnish(r, { not: ['ca-patch-index'] });
    drawers(r);
    r.prop('bell', r.mark('call').at, { pitch: 0.78, size: 0.78, color: 0xb38a4e });
    paperDust(r, [-20, 0, -15], [20, 37, 19], [
      [[-21, 6, 4.5], [-10, 0, 8], 1.7, 0.26],
      [[-20, 11, -6], [-5, 0, -1], 2.2, 0.22],
    ]);
    cased(r, 'case', 'ca-patch-index', 2.2, 1.7);
    const at = own(r, r.mark('hoist').at);
    const hoist = r.ride({ id: 'hoist', at, size: [3.2, 2.8], stops: [0, 22, 32], speed: 7, names: ['To the floor', 'To the first gallery', 'To the upper gallery'], calls: [[-2.3, 0, at[2] + 1.7], [2.8, 22, at[2] - 2.6], [2.8, 32, at[2] - 2.6]] });
    // A second handle for whoever comes from the other side of it.
    handle(r, 'hoist-east', [2.3, 0, at[2] + 1.7], 'Call the hoist', () => hoist.go(0), () => hoist.stop !== 0 && !hoist.moving);
    // The west approach is out of reach of the call post across the shaft.
    for (const [stop, y] of [[1, 22], [2, 32]]) {
      handle(r, 'hoist-west-' + stop, [-2.8, y, -19.1], 'Call the hoist', () => hoist.go(stop), () => hoist.stop !== stop && !hoist.moving);
    }
    // The address was caught in the sewing. The door remembers whether
    // it has been cut, even when the gallery is made again.
    const address = r.m.part(() => {
      r.m.box(0, -0.013, 0, 1.1, 0.024, 0.64, { tex: 'register', glow: 0.52, tint: 0xffe6c9, solid: false });
    });
    r.m.place(address, -23.34, 33.744, -2.17);
    const open = () => !!r.game.save.doors['ca-16'];
    let fallen = open() ? 1 : 0;
    const place = () => {
      const t = fallen;
      address.node.position.copy(r.p(-23.34 + 1.03 * t, 32.044 + 1.7 * (1 - t * t), -2.17 + 0.38 * t));
      address.node.rotation.set(0, Math.PI / 2, (1 - t) * 0.2);
      address.node.rotateX((1 - t) * Math.PI / 2);
    };
    place();
    r.every(dt => {
      if (fallen >= 1 || !open()) return;
      fallen = Math.min(1, fallen + dt * 1.6);
      place();
    });
    r.read('index.address', [-22.72, 33, -2], { title: 'A turned corner', sort: 'ADDRESS', text: 'Tidemark Street. No number. The rest is on the other side of the stitching.' }, 1.65);
    r.read('index.feed', [0, 14.6, 0], { title: 'The Reader', sort: 'EIGHT DRAWERS', text: 'A hole lets a drawer out. Five holes running keep it out for five beats. By the fifth you ought to be on the next one.' }, 4);
    r.read('index.light', [-18, 17, -9], { title: 'The Empty Places', sort: 'DRAWERS REMOVED', text: 'When a thing has happened they take its drawer out. That is where the daylight gets in.' }, 5);
    r.read('index.name', r.mark('name').at, { title: 'Your Drawer', sort: 'MECHANISM', text: 'Your name, in a copyist’s hand, on a small brass plate that has been polished more than the others. The drawer is empty. It is very slightly open, as if somebody had looked, and had been about to look again.' }, 1.4);
    await person(r, 'threes', r.mark('stall'));
    await stock(r);
  },

  async copyists(r) {
    furnish(r, { not: ['ca-page-copy'] });
    stitched(r, 'ca-page-copy', 'item:ca-page-copy', 2.24, 0x8f4554, 'stripe');
    r.read('copyists.slippers', r.mark('slippers').at, { title: 'A Matching Pair', sort: 'CLOTHES', text: 'Two left slippers. The right ones are on the other side of the bed. Somebody has sorted them.' }, 1.6);
    r.read('copyists.window', r.mark('window').at, { title: 'The Window That Sticks', sort: 'PLACE', text: 'It is on no card that it sticks. Somebody has tried it with a ruler, a chisel and, by the marks, a shoulder. Beyond it there is a very long way down.' }, 1.6);
    await person(r, 'quillon', r.mark('quillon'));
  },

  async press(r) {
    furnish(r);
    stamps(r);
    barred(r, 'ca-9', ['glass']);
    await stock(r);
  },

  async holes(r) {
    furnish(r);
    light(r);
    paperDust(r, [-18, 4, -13], [20, 30, 8], [[[18, 8.6, -6], [1, 30, -6], 3.5, 0.55]]);
    await stock(r);
  },

  async lacestair(r) {
    furnish(r);
    paternoster(r);
    barred(r, 'ca-11', ['glass', 'wax']);
    await stock(r);
  },

  async yard(r) {
    furnish(r);
    trimEdge(r);
    await stock(r);
  },

  async chain(r) {
    furnish(r);
    drive(r);
    barred(r, 'ca-9', ['glass']);
    await stock(r);
  },

  misfile(r) {
    furnish(r, { quiet: true });
    r.read('misfile.drawer', r.mark('drawer').at, { title: 'Not in the Index', sort: 'PLACE', text: 'Every card in here has one corner turned down, softly, by a thumb. These are the ones that were read, and then not read out.' }, 1.6);
  },

  blanks(r) {
    furnish(r, { quiet: true });
    barred(r, 'ca-11', ['glass', 'wax']);
    const at = r.mark('heart').at;
    let t = 0, read = false;
    r.every((dt) => {
      if (!here(r) || (t -= dt) > 0) return;
      t = 1.05;
      r.game.sound.play('heart', r.game.player.pos, { gain: 0.35 });
      if (!read && !free(r) && r.game.player.pos.distanceTo(at) < 5) {
        read = true;
        r.game.sound.play('card-flip', at);
        r.game.ui?.toast('The Reader has a card for every head of the Crook. None for changing it.');
      }
    });
    r.read('blanks.white', at, { title: 'The Next Cloth', sort: 'PLACE', text: 'White card, stacked to the ceiling, with not one hole in it. This is what was coming. Nobody can be read out loud from any of it.' }, 1.6);
  },

  async reading(r) {
    furnish(r, { not: ['ca-pocket-read'], quiet: true });
    await person(r, 'quillon', r.mark('quillon'));
    if ((bosses as string[]).includes('reader')) await boss(r, 'reader' as BossId, { item: 'ca-pocket-read', voice: (body) => hand(r, 'reader', body) });
  },

  lastcard(r) {
    furnish(r, { quiet: true });
    barred(r, 'ca-17', ['thread']);
    const front = 'The last one there is. One hole, in the middle, in the shape of a pair of scissors. It says what happens to a thread at the end of a row.',
      back = 'You have walked round it. The back is blank. Nobody had looked.';
    r.read('lastcard.front', r.mark('card').at.clone().setY(r.mark('card').at.y + 1.5), { title: 'The Last Card', sort: 'MECHANISM', text: front, facts: ['Holes: one'] }, 1.6);
    r.read('lastcard.back', r.mark('back').at, { title: 'The Back of It', sort: 'MECHANISM', text: back }, 1.2);
  },

  async stormdoor(r) {
    furnish(r);
    silver(r);
    r.read('storm.kite', r.mark('kite').at, { title: 'A Patch of Red', sort: 'MENDING', text: 'A piece of kite cloth, sewn round the beam. The window shows how long the tail was before the roof needed mending.' }, 1.65);
    const rain = falling('rain', r.p(-9, 0, 6), r.p(10, 23, 13), { n: 540, wind: [4, -3], color: 0xc4deff, size: 2.1 });
    const spray = splashes(r.p(1.6, 0.08, 11), 4.6, 2.6, { n: 26, color: 0xc4deff });
    for (const patch of [rain, spray]) {
      r.m.group.add(patch.mesh);
      r.off(() => { patch.mesh.removeFromParent(); patch.dispose(); });
    }
    const shutter = r.m.part(() => {
      for (let i = 0; i < 5; i++) r.m.box(i * 0.87 + 0.43, 0, 0, 0.82, 8.96, 0.14, { tex: 'rack', tint: 0x8c9aab, glow: 0.25, solid: false });
      for (const y of [0.6, 7.9]) r.m.box(2.15, y, -0.13, 4.34, 0.45, 0.16, { tex: 'iron', tint: 0x7186a6, solid: false });
    });
    r.m.place(shutter, -10.2, 4, 15.2);
    const at = r.mark('bang').at;
    let t = 3;
    r.every((dt) => {
      t -= dt;
      // A slow intake, a long pause in the wind and a short hard return.
      shutter.node.rotation.y = 1.22 * Math.min(1, Math.max(0, t / 0.37), (4.5 - t) / 2.6);
      if (t > 0) return;
      t += 4.5;
      if (here(r)) r.game.sound.play('door.shutter-down', at, { gain: 0.35, pitch: 0.8 });
    });
    await stock(r);
  },

  chute(r) {
    furnish(r);
    barred(r, 'ca-17', ['thread']);
    slide(r);
    holes(r);
    const dots = falling('dust', r.p(-44, 108, -14), r.p(-20, 169, 6), { n: 480, size: 3.1, color: 0xffefcb, wind: [0.52, 0.3] });
    r.m.group.add(dots.mesh);
    r.off(() => { dots.mesh.removeFromParent(); dots.dispose(); });
    const at = own(r, r.mark('hoist').at);
    r.ride({ id: 'bucket', at, size: [2.2, 2.4], stops: [0, 56], speed: 11, names: ['Down, the slow way', 'Up to the ledge'], calls: [[at[0] + 1.5, at[1], at[2] + 1.4], [at[0] + 0.4, at[1] + 56, at[2] - 2.6]] });
  },
};
void free;
export default lives;
