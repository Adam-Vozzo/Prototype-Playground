/** What moves, lives and can be used in the Crown, by room. See "How to build a room" in docs/underloom/engine.md. The weather is in storm.ts. */
import * as T from 'three';
import { calm } from '../../../look/air';
import { boss } from '../../../bosses';
import { Cord } from '../../../bosses/bits';
import { model } from '../../../bosses/clay';
import { bow } from '../../../bosses/kite-parts';
import { thing } from '../../../game/registry';
import { changed } from '../../../ui/known';
import type { Entity, V3 } from '../../../game/types';
import { applyElement, chemistry, discharge } from '../../../sim/elements';
import { falls, kite, person } from '../../../story';
import type { Lives, P3, Room } from '../../types';
import { gale, marks, ribbons, runnels, still, tail, wallOfRain, weather } from './storm';
import { GULLY, LAUNDER } from './eaves';
import { glassMaterial } from '../moth/glass';
import { C, GLASS, LIFT } from './cellar';
import { TIES } from './field';
import { NEST } from './roost';
import { homeward } from './homeward';
import { snag } from './snagged';
import { sewnIn } from '../../kits/sewn-in';

const spots = (r: Room, name: string): V3[] => marks(r, name).map((q) => q.at);
/** Every room begins with this: rings for the line, a bed, and what lies about by its plan. */
function furnish(r: Room, items: Record<string, string> = {}) {
  for (const q of marks(r, 'ring')) r.prop('ring', q.at, { drop: q.yaw });
  if (r.has('bed')) r.bed(r.mark('bed').at, { yaw: r.mark('bed').yaw });
  for (const [id, at] of Object.entries(items)) r.item(id, r.mark(at).at);
}
/** Something to press `use` at. */
function handle(r: Room, id: string, at: V3, label: () => string, use: () => void, radius = 2.2) {
  return r.add({
    ...thing('lever', new T.Group(), ['interact'], at.clone()),
    planned: id,
    radius: 0.3,
    height: 1,
    interact: {
      get label() {
        return label();
      },
      radius,
      ready: () => true,
      use,
    },
    update() {},
  } as unknown as Entity);
}
/** A long pause to look down. Once a hand takes the camera at a lookout,
 * leave it alone for the rest of the visit, even after stepping back. */
function lookDown(r: Room, ...views: [number, number, number, number, number][]) {
  const { player, rigging, input, ui } = r.game;
  const seats = views.map(([x, y, z, yaw, pitch]) => ({ centre: r.p(x, y, z), yaw, pitch }));
  let paused = 0, own = false;
  r.every((dt) => {
    if (own) return;
    const seat = seats.find(({ centre }) => player.pos.distanceToSquared(centre) < 3.4 ** 2);
    if (!seat) {
      paused = 0;
      return;
    }
    if (input.look.x || input.look.y || player.aiming || (paused > 3 && (input.move.x || input.move.y))) {
      own = true;
      return;
    }
    if (player.pos.distanceToSquared(seat.centre) > 1.1 ** 2 || !player.grounded || player.lock || ui.talking ||
        input.move.x || input.move.y || Math.hypot(player.vel.x, player.vel.z) > 0.08 || Math.cos(rigging.yaw - seat.yaw) < 0.61) {
      paused = 0;
      return;
    }
    paused += dt;
    if (paused > 3 && rigging.pitch < seat.pitch) {
      const speed = Math.min(0.36, (paused - 3) * 0.48, (seat.pitch - rigging.pitch) * 1.55);
      rigging.pitch += Math.min(seat.pitch - rigging.pitch, speed * dt);
    }
  });
}
const dist = (a: V3, b: V3) => a.distanceTo(b);
/** Where a Kite takes whoever has hold of its stick, the best place first: there it waits a moment for them to let go. */
const lifts = (r: Room, ...at: P3[]): V3[] => at.map((p) => r.p(...p));

const lives: Lives = {
  async eaves(r) {
    furnish(r, { 'kr-lint-1': 'page' });
    weather(r, { wet: [{ at: [7, 4.03, 4.4], w: 13, d: 7 }, { at: [8, 16.73, -17.4], w: 17, d: 2.6 }] });
    await r.breath();
    tail(r);
    await r.breath();
    // Over the tear, at the top: a hand in one's back on the way over, and a hand on one's chest on the way home. The ribbons know a second before.
    const way: P3 = [-4.2, 0, 0],
      beat = { every: 6, low: 0.2 };
    gale(r, [-2.6, 29.4, -19.8], [10.5, 6, 6], way, beat);
    ribbons(r, spots(r, 'ribbon'), way, beat);
    await r.breath();
    runnels(r, [...GULLY], 2.4, 2.4);
    runnels(r, [...LAUNDER], 1.6, 3.6);
    await r.breath();
    r.read('kr-rain', [10.6, 5.2, 6.4], {
      title: still(r) ? 'Outside' : 'Rain',
      sort: 'WEATHER',
      text: still(r) ? 'It has stopped. The slates are drying in patches, the high ones first, and nobody has touched them.' : 'Water, in pieces, from above, and nobody is pouring it. The slates have been told about this, and overlap.',
    });
    r.read('kr-tally', r.mark('tally').at, { title: 'A Slate, by the Copper Rod', sort: 'IRONWORK', tone: 'use', text: 'Stay below the copper rod so the lightning hits it first. Five chalk strokes and a gap, five strokes and a gap. In the gap somebody has drawn a hat. “Book in my coat up in the loft.”', facts: ['The rod takes: lightning, if it is taller than you'] });
    await r.life({ dens: { filament: spots(r, 'rod'), kite: spots(r, 'kite') }, haunts: lifts(r, [-12, 30, -19.6], [8, 16.7, -17.4], [3, 4, 3]) });
  },

  async loft(r) {
    furnish(r);
    sewnIn(r, 'kr-page-eaves', [6.4, 2.23, 8.76], Math.PI, true);
    names(r);
    r.read('kr-window', r.mark('window').at, { title: 'A Window', text: 'The riggers papered over it, twice, on the side with the view. Somebody has since made a hole the size of one eye.' });
    // Wet through, by a stove.
    const { player: p, fx } = r.game,
      stove = r.p(5, 1, 2.4);
    let t = 0;
    r.every((dt) => {
      if (dist(p.pos, stove) > 3.4 || (t += dt) < 0.5) return;
      t = 0;
      if (r.game.time % 60 < 20) fx.burst('lint', p.pos.clone().setY(p.pos.y + 1.4), { count: 1, speed: 0.4, color: 0xe8eef2 });
    });
    // He says yes, and one sees him do it.
    falls(r);
    await person(r, 'pim', r.mark('pim'));
  },

  async gutters(r) {
    furnish(r, { 'kr-lint-gutter': 'spike' });
    weather(r, { copper: true, wet: [{ at: [15.2, 8.43, -3.7], w: 6, d: 6 }, { at: [11, 22.03, 21.4], w: 16, d: 8.6 }] });
    tail(r);
    // What goes down it, and out of its mouth.
    runnels(r, [[-7, 0.95, -29.6], [-12.8, 7.05, -20.4]], 1.7, 4);
    runnels(r, [[-15.2, 7.95, -11.4], [-15.8, 14.45, 3.2]], 1.7, 4);
    runnels(r, [[-11.8, 16.05, 11.2], [2, 21.55, 21.5]], 1.7, 3.4);
    r.read('kr-copper', [4, 23.2, 21.2], { title: 'A Gutter', sort: 'COPPER', tone: 'use', text: 'Two metres wide, for the rain there used to be. The riggers went down it sitting. When the masts are struck it hums along its whole length, and then for a moment it is not a gutter.', facts: ['Live when the masts are struck', 'Wood is not'] });
    await r.life({ dens: { filament: spots(r, 'rod') } });
  },

  async walk(r) {
    furnish(r, { 'kr-lint-walk': 'vane' });
    weather(r, { lee: 34.5, wet: [{ at: [0, 21.63, 0], w: 8.6, d: 8.6 }] });
    tail(r);
    // Between the last masts there is nothing but this. It is behind you on the way out.
    gale(r, [0, 15, 20.8], [26, 18, 25.6], [0, 0, 6.6], { every: 5, low: 0.35 });
    gale(r, [0, 15, -16], [26, 18, 44], [-2.9, 0, 0], { every: 7, low: 0.4 });
    r.read('kr-dead', [2.4, 24.8, -24], { title: 'A Mast Without Its Head', sort: 'IRONWORK', tone: 'use', text: 'Stick a pin in the mast at head height to draw lightning. The ball came off this one and the lightning hasn’t looked at it since.', facts: ['Takes: a pin', 'Then it takes lightning'] });
    await r.life({ dens: { filament: spots(r, 'den'), kite: spots(r, 'kite') }, haunts: lifts(r, [2.47, 24.6, 34.87], [-1.7, 30, -41.6], [11.2, 26, -41.6]) });
  },

  async arch(r) {
    furnish(r);
    tackle(r);
    weather(r, { wet: [{ at: [-0.6, 0.02, 15.6], w: 40, d: 11 }, { at: [23, 40, -4.7], w: 4, d: 3.4 }] });
    tail(r);
    r.read('kr-post', [2, 1.6, 2.2], { title: 'The King Post', sort: 'TIMBER', text: 'One tree. Everything below hangs from it, so everything below is, in a manner of speaking, still up a tree.' });
    r.read('kr-up', [-13, 1.4, 0], { title: 'Air, Going Up', sort: 'WEATHER', tone: 'use', text: 'Open the Bell to ride the warm air up. It carries loose slates too, and sets them down quite gently at the top.', facts: ['Holds up: a hat, open'] });
    await person(r, 'threes', r.mark('stall'));
    await r.life({ dens: { kite: spots(r, 'kite') }, perches: spots(r, 'perch'), haunts: lifts(r, [22.5, 40, -4.7], [7.8, 16, -14], [16, 0, 14]) });
  },

  weathercock(r) {
    furnish(r, { 'kr-patch-cock': 'patch' });
    weather(r, { rods: [{ tip: [2.8, 111.4, 0], near: 9 }] });
    tail(r);
    // From the long side to the far stage: it goes your way, now and then.
    gale(r, [3, 52, 0], [30, 22, 30], [6.4, 0, 2.6], { every: 5, low: 0.2 });
    gale(r, [6, 96, 0], [24, 14, 26], [4.6, 0, 0], { every: 7 });
    hen(r);
    lookDown(r, [-8.84, 97, 12.43, 1.22, 1.14], [17.35, 102, -1, Math.PI / 2, 1.08]);
    r.read('kr-look', r.mark('look').at.clone().setY(r.mark('look').at.y + 1.3), { title: 'Down', text: 'That is everywhere you have been. It looks as if it would fit in a drawer.' });
    r.read('kr-boots', r.p(12.6, 102.2, -1), {
      title: 'Thirty-One Pairs of Boots',
      text: 'Along a plank that goes nowhere, side by side, toes out. Nobody is in them. In the last pair is a note: IT IS QUICKER. HOLD YOUR HAT OPEN AND THEY PUT THE KETTLE ON WHEN THEY SEE YOU.',
      facts: ['Below: the town'],
    });
    const { player: p, save } = r.game;
    r.every(() => void (p.pos.y > r.box.min.y + 96 && r.box.containsPoint(p.pos) && !save.flags['crown:top'] && (save.flags['crown:top'] = 1)));
  },

  async cellar(r) {
    furnish(r, { 'kr-temper-bottle': 'temper', 'kr-page-bottle': 'page' });
    bottles(r);
    await r.life({ dens: { filament: spots(r, 'den') } });
  },

  async field(r) {
    furnish(r, { 'kr-lint-2': 'lint' });
    snag(r, weather(r, { wet: [{ at: [-13.5, 0.02, 25], w: 28, d: 20 }, { at: [19.5, 0.02, 30], w: 16, d: 11 }] }));
    tail(r);
    chick(r);
    // The loose ends caught on the arched spar lift towards the next
    // sleeper. Each starts on a lashing, above head height.
    const { game } = r, { strokes } = chemistry(game),
      tails = TIES.map((p) => r.p(...p)),
      colours = [new T.Color(0xe34336), new T.Color(0xffb790)],
      from = new T.Vector3(), to = new T.Vector3();
    r.every(() => {
      if (game.world?.here?.id !== r.id) return;
      const time = game.time * (calm ? 1.2 : 3);
      tails.forEach((at, i) => {
        const gust = still(r) ? 0.12 : 0.66 + 0.29 * Math.sin(time - i);
        for (const sign of [-1, 1]) {
          from.copy(at);
          for (let j = 1; j <= 8; j++) {
            const u = j / 8, wave = time * 2.4 - u * 8 + i + sign * 0.4;
            to.copy(at);
            to.x += u * gust * (4.4 + sign * 0.65);
            to.y += u * (2.7 * gust - 2.72 + 0.28 * Math.sin(wave));
            to.z += u * (0.93 + 0.34 * sign + 0.29 * Math.cos(wave));
            strokes.line(from, to, 0.39 - 0.15 * u, 'thread', 0, colours[sign < 0 ? 0 : 1], 1, 0);
            from.copy(to);
          }
        }
      });
    });
    lookDown(r, [-20, 1.56, 35.6, 0.2, 1.26]);
    await r.life({ dens: { kite: spots(r, 'kite') }, haunts: lifts(r, [-7, 13.7, -20], [18, 0, 25], [-18, 0, 26]) });
    if (!still(r)) await homeward(r);
  },

  async roost(r) {
    furnish(r);
    r.read('kr-arm', [2.8, 0.6, 8], { title: 'The End of an Arm', sort: 'IRONWORK', text: 'The reed hangs from the other end of this. It is meant to swing. It has been sat on.' });
    await old(r);
    await looseBow(r);
  },

  async swordarm(r) {
    furnish(r);
    // All of it is iron, so all of it is taller than you.
    weather(r, { rods: [[1, 36, -16], [-3.7, 31, -9], [-4, 23, 9], [-9.9, 9.6, 37]].map((tip) => ({ tip: tip as P3, near: 15 })) });
    tail(r);
    r.read('kr-sword', [-4.4, 4.6, 33.6], { title: 'The Sword-Arm', sort: 'IRONWORK', text: 'Two hundred metres of beam, with the reed on the end of it. Everybody below calls what it does the Beat. Up here it only nods.' });
    r.read('kr-corner', [-1.6, 32, -18.4], { title: 'A Bed, Made', text: 'Somebody has carried a bed up here, and made it, and turned down one corner. The crease has been ironed.' });
  },
};
export default lives;

/** The lower eye pays out to the height of the Loft. The upper one
 * lets a hand on the line get over the last lip without touching a stair. */
function tackle(r: Room) {
  const { m, game } = r, at = r.p(10.43, 40, -5.64),
    lower = () => {
      r.prop('ring', [13, 28.6, -7], { drop: 13.75, size: 1.6 });
      r.prop('ring', [13, 41.45, -4.8], { drop: 0.9, size: 1.5 });
    };
  if (r.get('paidOut')) return lower();
  const coil = m.part(() => {
    const rope = { tex: 'twist', tint: 0xffbf49, glow: 0.34, solid: false, uv: 0.4 } as const;
    for (let i = 0; i < 6; i++) {
      const eye = (a: number): [number, number, number] => [0.046 * i + Math.sin(a) * 0.082, 0.5 + Math.cos(a) * (0.41 + i * 0.04), 0.21 * Math.sin(a) - i * 0.047];
      for (let j = 0; j < 12; j++) m.bar(eye(j * Math.PI / 6), eye((j + 1) * Math.PI / 6), 0.046, rope, 5);
    }
    m.bar([0.08, 0.86, -0.1], [-0.5, 0.8, -0.18], 0.055, rope, 6);
    m.bar([-0.5, 0.8, -0.18], [-0.56, 0.23, -0.23], 0.055, rope, 6);
  });
  m.place(coil, 10.43, 40, -5.64);
  const release = handle(r, 'tackle', at, () => 'Let down the line', () => {
    r.set('paidOut', 1);
    release.gone = true;
    coil.node.visible = false;
    lower();
    changed(game, { id: 'paidOut', room: r.id, picture: 'ladder', at: r.p(13, 15, -7).toArray(),
      focus: r.p(13, 40.55, -4.8).toArray(), line: 'The line is down. Catch the rings to climb the King Post.' });
    game.persist();
    game.sound.play('line-latch', at);
  });
}

/** Four hundred names. One writes one's own on the way up and crosses it off coming down. */
function names(r: Room) {
  const at = r.mark('names').at,
    { sound, fx, ui, save, player } = r.game;
  r.read('kr-names', at, { title: 'Four Hundred Names', text: 'Written going up, crossed off coming down. Thirty-one are not crossed off. They are all in the same hand as somebody in a hurry, and none of them looks worried.' });
  handle(
    r,
    'names',
    at.clone().setY(at.y - 1),
    () => (!r.get('name') ? 'Write your name on the wall' : save.flags['crown:top'] && r.get('name') < 2 ? 'Cross your name off' : 'Look for your name'),
    () => {
      const has = r.get('name');
      sound.play('scan', at, { pitch: 0.7 });
      fx.burst('dust', at, { count: 6, speed: 1 });
      if (!has) {
        r.set('name', 1);
        ui.toast('RAVEL. It leans a little. There was not much room left, next to PIM.');
      } else if (has < 2 && save.flags['crown:top']) {
        r.set('name', 2);
        player.lint += 31;
        sound.play('get.lint', at);
        ui.toast('Crossed off. Behind the board: thirty-one lint, one from each of somebody.', 'good');
      } else ui.toast(has > 1 ? 'RAVEL, with a line through it. You came down.' : 'RAVEL, not crossed off. You are still up here.');
    },
  );
}

/** She is copper, larger than a barn, and can be knocked at. */
function hen(r: Room) {
  const at = r.p(0, 101, 0),
    { sound, fx } = r.game;
  let n = 0;
  const her = r.read('kr-hen', at, { title: 'The Weathercock', sort: 'COPPER', text: 'It is a hen. She is sitting, and she has been sitting for as long as anybody has looked up here to see which way to go. There is a dent beside her where someone has checked for an egg.' }, 3);
  her.height = 9;
  her.radius = 3.1;
  her.hit = (h) => {
    const low = [1, 0.84, 1.12][n++ % 3];
    sound.play('hero.toll', h.at, { pitch: 0.32 * low, gain: 0.9 });
    fx.burst('ring', h.at, { size: 2.4, color: 0xb8d4c0 });
    r.game.bus.emit('noise', { at, radius: 40, source: r.game.player, kind: 'bell' });
    return 'clink';
  };
}

/** Four hundred bottles on one note, and one that never struck. Ring, and they all answer. */
function bottles(r: Room) {
  const { game } = r,
    { sound, fx, player: p } = game,
    last = r.mark('last').at,
    blue = new T.Color(0xc4dcff),
    // Through this one still sees that the glass is blue.
    deep = new T.Color(0x3c78ff),
    a = new T.Vector3(),
    b = new T.Vector3();
  const big = r.p(...C);
  const skin = new T.LatheGeometry(GLASS.map(([y, radius]) => new T.Vector2(radius, y)), 40);
  const lip = new Float32Array(skin.getAttribute('position').count);
  for (let i = 0; i < lip.length; i++) lip[i] = GLASS[i % GLASS.length][2] ?? 0;
  skin.setAttribute('lip', new T.BufferAttribute(lip, 1));
  const bottle = new T.Mesh(skin, glassMaterial());
  bottle.position.copy(big).y += LIFT;
  bottle.renderOrder = 4;
  r.m.group.add(bottle);
  const flash = Object.assign(game.light.lamp(r.p(C[0], 3.87, C[2]), 0xb0cbff, 15, 2.8), { live: true, on: 0 });
  r.off(() => {
    const i = game.light.lamps.indexOf(flash);
    if (i >= 0) game.light.lamps.splice(i, 1);
    bottle.removeFromParent();
    skin.dispose();
    bottle.material.dispose();
  });
  let rung = -1, read = false;
  r.read('kr-last', last.clone().setY(last.y + 0.6), { title: 'One Bottle, By Itself', text: 'No date. What is in it is a colour that is nowhere else in the mill, and it is moving, slowly, as if there were a great deal of room in there.' }, 1.9);
  for (const [x, z] of [[6.6, 5.2], [7.4, 4.4], [-7, -4.6], [-6, -5.4]] as const) r.prop('spark', [x, 0, z], { color: 0xb8c8d8 });
  r.off(
    game.bus.on('toll', ({ at }) => {
      if (!r.box.containsPoint(at) || rung >= 0) return;
      rung = 0;
      sound.play('eel.charge', p.pos, { pitch: 1.4 });
      game.ui.hint('crown:bottles', 'Every bottle in the room has started to hum');
    }),
  );
  r.every((dt) => {
    const { strokes } = chemistry(game),
      t = game.time;
    // The cellarer's page calls this the only picture they have.
    // Close enough to read the cork, the picture comes to the finder.
    if (!read && p.grounded && p.pos.distanceToSquared(last) < 6.25) {
      read = true;
      game.ui.hint('crown:last', 'In the little bottle the rain has stopped. You can see the whole sky.');
    }
    // What never struck: three slow veils of it, going round.
    for (let i = 0; i < 3; i++) {
      a.copy(last);
      a.x += Math.sin(t * 0.4 + i * 2.1) * 0.12;
      a.y += 0.63 + Math.sin(t * 0.64 + i * 1.7) * 0.4;
      a.z += Math.cos(t * 0.33 + i * 2.6) * 0.1;
      strokes.card(a, 1.7 + 0.51 * Math.sin(t * 0.5 + i), 'halo', 0, i === 1 ? blue : deep, 0.2, 1);
    }
    // And what did strike, going on in the big one.
    const strike = t % 3.1;
    flash.on = calm ? 0 : Math.max(0, 1 - strike / 0.51) ** 2;
    if (!calm && strike < 0.22) {
      const k = Math.floor(t / 3.1) * 2.4;
      a.set(big.x + Math.sin(k) * 1.2, big.y + 5.2, big.z + Math.cos(k) * 1.2);
      for (let i = 1; i < 5; i++) {
        b.set(a.x + Math.sin(k * 3 + i * 2.2) * 0.5, a.y - 0.75, a.z + Math.cos(k * 5 + i * 2.7) * 0.5);
        strokes.line(a, b, 0.2, 'arc', i + Math.floor(t * 20), blue, 1, 0.9);
        a.copy(b);
      }
      strokes.card(a.set(big.x, big.y + 5, big.z), 4.4, 'halo', 0, deep, 0.3, 1);
    }
    if (rung < 0) return;
    const was = rung;
    rung += dt;
    // A hum, a good second to put the bench between you and them, and then all of it at once, to whatever is nearest.
    if (rung < 1.5) for (let i = 0; i < 6; i++) strokes.card(a.copy(r.p(10.6 * Math.cos(i * 1.05 + Math.floor(t * 9)), 0.8 + ((i * 2.7 + Math.floor(t * 7)) % 3.4), 8.6 * Math.sin(i * 1.05 + Math.floor(t * 9)))), 0.6 + rung, 'halo', 0, blue, 0.5, 1);
    if (was < 1.5 && rung >= 1.5) {
      const low = p.crouch && !!r.game.solids.ray(a.copy(p.pos).setY(p.pos.y + 0.5), b.set(0, 1, 0), 2.4);
      for (const [x, y, z] of [[-6, 3, 6.6], [2, 5, 7.6], [9, 4, 3], [-9, 3, 3]] as const) discharge(game, r.p(x, y, z), 0.5);
      if (!low) applyElement(p, 'charge', 1, game);
      fx.burst('spark', p.pos.clone().setY(p.pos.y + 1), { count: 30, speed: 6 });
      sound.play('thunder', p.pos);
      if (!r.get('rang')) game.ui.toast('It said not to.');
      r.set('rang', r.get('rang') + 1);
    }
    if (rung > 4) rung = -1;
  });
}

/** The Old Kite's own, asleep where the slates are darkest. Hear it once, and you know what to ring. */
function chick(r: Room) {
  if (still(r)) {
    r.read('kr-chick', r.mark('chick').at.clone(), { title: 'A Dry Patch', text: 'The size of a tablecloth, and still warm. There are two strings leading away from it, a thick one and a thin one.' });
    return;
  }
  const { game } = r,
    { sound, player: p, save } = game,
    at = r.mark('chick').at,
    body = r.m.part(() => {
      // Folded, like a napkin that has been given a string.
      const cloth = { tex: 'stormcloth', tint: 0xd8c0a8, cell: 1.4, solid: false, double: true } as const,
        q: P3[] = [[-0.9, 0.1, 0], [0, 0.62, -0.5], [1, 0.12, 0], [0, 0.16, 0.9]];
      r.m.quad(q[0], q[3], [0, 0.5, 0.1], q[1], cloth);
      r.m.quad(q[3], q[2], q[1], [0, 0.5, 0.1], { ...cloth, tint: 0xc89a88 });
      for (let i = 0; i < 4; i++) r.m.box(-0.2 + Math.sin(i * 1.3) * 0.24, 0.05, 1.1 + i * 0.36, 0.26, 0.03, 0.12, { tint: i % 2 ? 0xc65a4a : 0xe8d8b0, cell: 99, solid: false });
    });
  r.m.place(body, ...(at.clone().sub(r.p(0, 0, 0)).toArray() as P3), 0.5);
  r.read('kr-chick', at, { title: 'A Small Kite, Asleep', sort: 'DRIFTER · HAS A SHORT STRING', tone: 'alive', text: 'It is folded in four and it sings in its sleep, one note, over and over, an octave above somebody. It has been told to stay where it was put.', facts: save.flags['kite:chick'] ? ['You know the note'] : ['Stand still and listen'] });
  let t = 0,
    near = 0;
  const heard = () => {
    if (save.flags['kite:chick']) return;
    save.flags['kite:chick'] = 1;
    sound.play('kite.cry', at, { pitch: 2 });
    game.fx.burst('ring', at.clone().setY(at.y + 0.8), { size: 1.6, color: 0xf0d8c0 });
    game.ui.toast('One note, over and over. Your bell has it nearly right by itself.', 'good');
  };
  r.every((dt) => {
    const d = dist(p.pos, at),
      breath = 0.5 + 0.5 * Math.sin(game.time * 1.7);
    body.node.scale.set(1, 0.9 + 0.16 * breath, 1);
    if (d > 26) return;
    if ((t += dt) > 2.8) {
      t = 0;
      sound.play('kite.cry', at, { pitch: 2, gain: 0.5 });
      game.fx.burst('ring', at.clone().setY(at.y + 0.8), { size: 0.7, color: 0xf0d8c0 });
    }
    near = d < 7 && Math.hypot(p.vel.x, p.vel.z) < 0.6 ? near + dt : 0;
    if (near > 1.6) heard();
  });
  r.off(game.bus.on('toll', ({ at: from }) => from.distanceTo(at) < 16 && heard()));
}

/** The last bow has caught under the south rivet. The combing on its string hangs right over the middle of the iron egg. */
async function looseBow(r: Room) {
  const id = 'kr-lint-bow';
  if (r.game.save.taken[id]) return;
  const at = r.mark(id).at,
    foot = r.p(NEST[0], 0.07, NEST[2] + 2.5),
    end = foot.clone(),
    cord = new Cord(r.m, { tex: 'twist', tint: 0xf0e4c8 }, 0.032, 5, 4),
    knot = (await model(r, bow(0xe5442b, 1.4, 3))).node;
  let free = 0;
  knot.visible = cord.node.visible = false;
  r.every((dt) => {
    if (!still(r) || free > 2.5) return;
    // Show it as soon as the Kite goes. Bias is for reaching it, never for seeing it.
    if (!knot.visible) {
      r.item(id, at);
      knot.visible = cord.node.visible = true;
    }
    // Pull the knot loose and the bow goes after its owner, string and all.
    if (r.game.save.taken[id]) free += dt;
    else if (r.game.player.has('bias') && !r.game.player.learning && r.game.world?.here?.id === r.id)
      r.game.ui.hint('crown:bow', 'Jump a second time under the red bow.', 'jump');
    if (free > 2.5) {
      knot.visible = cord.node.visible = false;
      return;
    }
    const t = r.game.time * (calm ? 0.6 : 1.8);
    knot.position.copy(at);
    // Once free, sail out through the gap above the Sword-Arm.
    knot.position.x += 0.08 * Math.sin(t) - 9 * free;
    knot.position.y += 0.8 + 0.06 * Math.sin(t * 1.3) + free + 1.5 * Math.sin(free * 2.5);
    knot.position.z += 10 * free - 0.38;
    knot.rotation.set(-0.4 + 0.2 * Math.sin(t * 2), 0.36 + 0.34 * Math.cos(t), 0.24 * Math.sin(t));
    end.copy(foot).sub(knot.position).clampLength(0, 4.8).add(knot.position);
    cord.set(end, knot.position, 0.08);
  });
}

/** From the steps one sees where the brass key lies before the Kite wakes. */
async function old(r: Room) {
  const fight = await boss(r, 'kite', { item: 'bias' });
  kite(r, fight);
  // A warm reflection follows the brass itself, never the aim of the
  // next strike. Let the white warning have the whole picture.
  if (fight) {
    const { light } = r.game,
      shine = Object.assign(light.lamp(r.p(...NEST), 0xffb545, 4.4, 2.3), { live: true, on: 0 });
    r.off(() => {
      const i = light.lamps.indexOf(shine);
      if (i >= 0) light.lamps.splice(i, 1);
    });
    r.every(() => {
      shine.on = 0;
      if (r.game.world?.here?.id !== r.id || !fight.on) return;
      if (fight.body.stand?.(shine.at)) {
        shine.at.y += 0.88;
        shine.on = fight.stage === 'warn' || fight.stage === 'blow' ? 0.15 : 1;
      }
    });
  }
  // The Kite has its own lightning, and one clock at a time is enough to count. And until it wakes nothing falls on it.
  wallOfRain(r, () => !!fight && fight.stage !== 'asleep' && fight.stage !== 'talks');
  // While they are at it the wind goes round and inwards, and whoever is thrown at the rim comes down on the straw and not behind it.
  const { player: p } = r.game,
    mid = r.p(...NEST);
  r.every((dt) => {
    if (fight?.stage === 'asleep' && r.game.world?.here?.id === r.id && !r.get('brass')) {
      r.set('brass', 1);
      r.game.ui.toast('Stand by the brass key. Step away before the lightning strikes.');
    }
    if (!fight?.on || p.grounded) return;
    const [x, z] = [mid.x - p.pos.x, mid.z - p.pos.z],
      d = Math.hypot(x, z);
    if (d < 15 || d > 24) return;
    const k = Math.min(1, (d - 15) / 3) * 60 * dt;
    p.vel.x += (x / d) * k;
    p.vel.z += (z / d) * k;
  });
  tail(r, () => !!fight && (fight.on || fight.stage !== 'asleep'));
}
