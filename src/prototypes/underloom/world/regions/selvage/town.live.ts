/** Who lives in the town, what lies about in it, and what is worked by hand. */
import * as T from 'three';
import type { Coat, P } from '../../../areas/mason';
import { GATE, gateLeaf, hinge } from '../../../areas/selvage/gates';
import { loft, SEAT, SUMMIT, TOP } from '../../../areas/selvage/heights';
import { wire } from '../../../areas/selvage/hull';
import { Kit, lampShape, leafShape, tint } from '../../../areas/selvage/kit';
import { Limbs } from '../../../areas/selvage/limbs';
import { hutch } from '../../../areas/selvage/streets';
import { bells, BOBBIN, pull } from '../../../areas/selvage/square';
import { tales } from '../../../areas/selvage/tales';
import type { SpawnOptions } from '../../../fauna/creature';
import { thing } from '../../../game/registry';
import type { Entity, V3 } from '../../../game/types';
import { calm as still } from '../../../look/air';
import { Glows } from '../../../look/glow';
import { board, pickup, prop } from '../../../sim/props';
import type { Live, Room } from '../../types';
import { goings, neighbours } from './changes.live';
import { told } from './hands';
import { blind } from './habits';
import { mends } from './mends';
import { NET } from './ways';

/** Lamps that swing and shutters that shut, where the shape said they hang. */
async function limbs(r: Room) {
  const lamps = new Limbs('verdigris'),
    leaves = new Limbs('sv-town'),
    { m } = r;
  // After the wash, nothing is lit that the water reached.
  const wet = r.flag('#treadler') && !r.flag('#drained'),
    floor = r.p(0, 3.4, 0).y;
  const lamp = told(r, 'lamp is'),
    leaf = told(r, 'leaf is'),
    more = told(r, 'leaf has');
  for (const [i, q] of (r.has('lamp') ? r.marks('lamp') : []).entries()) {
    const [drop, size, phase] = lamp[i];
    hang(q.at, q.yaw, () => lamps.add(m, 0, 0, 0, 0, () => lampShape(m, drop, size, wet && q.at.y < floor), phase));
    if (i % 8 === 7) await r.breath();
  }
  for (const [i, q] of (r.has('leaf') ? r.marks('leaf') : []).entries()) {
    const [open, w, h] = leaf[i];
    hang(q.at, q.yaw, () => leaves.add(m, 0, 0, 0, open, () => leafShape(m, w, h, Math.round(more[i][0])), more[i][1]));
    if (i % 8 === 7) await r.breath();
  }
  function hang(at: V3, yaw: number, build: () => void) {
    const o = r.p(0, 0, 0);
    m.at(at.x - o.x, at.y - o.y, at.z - o.z, yaw, build);
  }
  return { lamps, leaves };
}

export const town: Live = async (r) => {
  const { game, m } = r,
    glows = new Glows(),
    k = new Kit(m, { lamp() {}, leaf() {}, halo: (_m, x, y, z, color, size, level, waver) => glows.add(r.p(x, y, z), color, size, level, waver) });
  const repaired = mends(r, k, glows);
  glows.show(m.group);
  await r.breath();
  const hung = await limbs(r),
    leaves = [-1, 1].map((s) => {
      const part = m.part(() => gateLeaf(k, s), true);
      return { s, node: m.place(part, ...hinge(s)).node, mover: part.mover! };
    }),
    lever = levers(r);
  await r.breath();
  const small = belongings(r);
  for (const t of tales) r.add<Entity>({ ...thing('tale', new T.Object3D(), [], r.p(...t.at)), radius: t.r, height: t.h, scan: () => t.card, update() {} });
  for (const q of r.marks('ring')) small.push(prop(game, 'ring', q.at));
  r.item('se-notion-first', [10.6, 0.95, 1.9]);
  // Beside the way from the gate to the stall, for whoever looks about: together a little more than the cheapest thing on the tray.
  r.item('se-lint-basin', [-12.6, 0.7, 16.4]);
  r.item('se-lint-post', [-3.4, 0.8, 8.2]);
  r.item('se-patch-roof', [loft.x + 0.4, SUMMIT + 0.5, loft.z + 0.2]);
  // It rides on the steam from the long kettle, as high as an open hat is carried (`updraft` in town.ts).
  const riding = r.item('se-spool-kettle', [13.2, 17.4, 0.2]),
    ride = r.p(13.2, 17.4, 0.2);
  r.bed([13.9, 2.6, 5.3], { yaw: Math.PI / 2, out: [9.6, 0.1, 2.2], look: false });
  await r.breath();

  const folk = await neighbours(r),
    changing = await goings(r, k, folk);
  await nibs(r);
  blind(r);

  // Whoever comes to it from the quay finds it opening: it lets things in, and it was never told about out. From then on it stands open.
  const opened = () => !!(game.save.flags['gate.goods'] || game.save.flags['gate.sampler']);
  let open = opened() ? 1 : 0,
    puff = 0,
    supper = false;
  // They swing towards the quay, and are nothing to run into while they do.
  const swing = (to: number) => {
      for (const l of leaves) {
        l.node.rotation.y = -l.s * to * 1.36;
        l.mover.solid = to === 0 || to === 1;
      }
    },
    smoke = new T.Vector3(),
    spout = r.p(13.5, 9.35, -1.3),
    flues = r.marks('flue').map((f) => f.at),
    sill = r.p(GATE.x, 0, GATE.z),
    behind = GATE.z - hinge(1)[2] + 0.4,
    up = new T.Vector3(0.1, 1, 0.05);
  swing(open);

  r.every((dt) => {
    // From one end of town to the other they are a few pixels each, and not worth drawing.
    for (const e of small) if (!e.gone) e.node.visible = e.pos.distanceToSquared(game.camera.position) < 45 * 45;
    hung.leaves.update(game, m.group, 0, 0);
    hung.lamps.update(game, m.group, still ? 0.015 : 0.03, 0, changing(dt));

    const p = game.player.pos,
      far = sill.z - p.z;
    // The leaves hang a good metre behind the sill: leaning on them from the street is not coming home.
    if (!lever.up && far > behind && far < 13 && Math.abs(p.x - sill.x) < 5 && Math.abs(p.y - sill.y) < 3) {
      game.save.flags['gate.goods'] = 1;
      lever.up = true;
    }
    // Once it has been up, it is up to the lever.
    if (!lever.asked && opened()) lever.asked = lever.up = true;
    const was = open;
    open += Math.min(dt / 3.2, Math.max(-dt / 2.4, (lever.up ? 1 : 0) - open));
    if (open !== was) {
      const ease = open * open * (3 - 2 * open);
      swing(ease);
      lever.arm.rotation.x = 0.7 - 1.4 * ease;
      if ((was === 0 || was === 1) && game.time > 1) game.sound.play('gate', smoke.copy(sill).setY(sill.y + 2));
    }

    // Chimneys, and the long kettle.
    puff -= dt;
    if (puff < 0) {
      puff = 0.12;
      // Nothing boils in a kitchen the water has been in.
      const cold = r.flag('#treadler') && !r.flag('#drained') && !game.save.flags['oakum.lit'],
        at = !cold && Math.random() < 0.5 ? spout : flues[Math.floor(Math.random() * flues.length)];
      if (at.distanceToSquared(game.camera.position) < 48 * 48) game.fx.steam(smoke.copy(at), up, at === spout ? 2.2 : 1.1);
      // The steam goes on up to where it carries one, wider and wider, and past the spool that lies on it.
      for (let i = 0; i < 2 && !cold && ride.distanceToSquared(game.camera.position) < 48 * 48; i++) {
        const h = Math.random(),
          off = () => (Math.random() - 0.5) * (0.5 + h);
        smoke.copy(spout).lerp(ride, h);
        game.fx.steam(smoke.set(smoke.x + off(), smoke.y, smoke.z + off()), up, 2 + 1.4 * h);
      }
    }
    if (riding && !riding.gone) {
      const t = game.time;
      riding.pos.set(ride.x + 0.28 * Math.sin(t * 0.7), ride.y + 0.3 * Math.sin(t * 1.15), ride.z + 0.24 * Math.cos(t * 0.53));
    }
    repaired(dt);
    // Oakum's Nib comes back every morning. It isn't the same one, but nobody says so.
    if (!supper && game.save.flags['mend.nib']) {
      supper = true;
      const at = r.p(10.6, 0.1, -1.7);
      if (!game.things.near(at, 6).some((e) => e.kind === 'nib')) void neighbour(r, 'Supper', at, { mood: 'tame', den: at });
    }
  });
};

/* ---------- a few who aren't people ---------- */
/** A Nib of the town's own. Not for giving away. */
async function neighbour(r: Room, name: string, at: V3, opts: SpawnOptions) {
  ((await r.spawn('nib', at, { ...opts, name })) as { resident?: boolean }).resident = true;
}
async function nibs(r: Room) {
  const v = (x: number, y: number, z: number) => r.p(x, y, z),
    tame = { mood: 'tame', home: new T.Box3(v(-19, -1, -27), v(20, 9, 34)) },
    den = v(hutch[0], 0.1, hutch[2]),
    stair = v(-5.4, 0.1, -3.2);
  await neighbour(r, 'Penny', v(-1.5, 0.3, 5.6), { ...tame, den, haunts: [v(-3, 0.2, 5), v(3, 0.2, 4.8), v(-14, 0, 15)] });
  await neighbour(r, 'Tuppence', v(-15.2, 0.1, 17.6), { ...tame, den, haunts: [v(-14, 0, 16), v(-10, 0, 12), v(0, 0.2, 9)] });
  // A cousin of theirs, who came to stay. He goes in and out over the roof.
  if (r.game.save.flags['mend.cousin']) await neighbour(r, 'Cousin', v(hutch[0], 1.7, hutch[2]), { ...tame, den, haunts: [v(-17, 0.1, 22.4), v(-14, 0, 15)] });
  await neighbour(r, 'The Tenant', v(-4.4, 0.1, -2.2), { ...tame, den: stair, haunts: [v(-4.6, 0, -3), v(-1, 0, -6), v(3, 0, -12)] });
}

/** Things you can pick up, ring, roll, burn, or keep. Returns the small ones. */
function belongings(r: Room): Entity[] {
  const { game } = r,
    small: Entity[] = [],
    v = (p: P) => r.p(...p);
  board(game, v([-3.6, 0, 7.4]), 0.55);
  bells.forEach(([x, , z], i) => {
    // Number four is where it fell, in the net under the east rail. Somebody down there has built it a frame.
    if (i !== 3) prop(game, 'bell', v([x, 2.6, z]), { id: 'mooring-' + (i + 1), pitch: 0.1 + i * 0.2, yaw: Math.PI / 2, drop: 0.22 });
  });
  prop(game, 'bell', v([NET[0] - 0.1, NET[1] + 1.12, NET[2] - 0.6]), { id: 'mooring-4', pitch: 0.7, yaw: Math.PI / 2, drop: 0.16 });
  for (const [kind, x, y, z, yaw] of [
    ['crate', -8.3, 0, 9.7, 0.2],
    ['crate', 9.1, 0, -14.9, 0.5],
    ['crate', 15.6, 0, -8.4, 0.1],
    ['oil', 8.9, 0, 15.2, 0],
    ['oil', 9.4, 0, 15.5, 1],
    ['water', 3.4, 0.2, 2.9, 0],
    ['water', -3.6, 0.2, -2.7, 2],
    ['water', -9.2, TOP, 1.2, 0],
    ['spark', -9.6, TOP + 0.05, -16.9, 0],
    ['bobbin', 5.8, 0, -18.5, 0.4],
    ['bobbin', -9.3, 0, 23.4, 1.2],
    ['drum', -16.8, 0, 4, 0],
    ['brazier', -11.2, 0, 14.4, 0],
    ['brazier', -1.9, 0, -27.4, 0],
    ['lint', -13.9, 0, 15.9, 0],
    ['lint', -13.2, TOP + 0.05, -5.4, 0],
    ['lint', -15.6, TOP + 0.05, -4.9, 0],
    ['lint', 14.6, 0.05, 4.4, 0],
    // For the line: over the main street, over the square, and off the loft.
    ['ring', 3.6, 11.5, 20, 0],
    ['ring', 1.5, 13.5, 6, 0],
    ['ring', -3.5, 14.5, -8.5, 0],
  ] as ['crate' | 'oil' | 'water' | 'spark' | 'bobbin' | 'drum' | 'brazier' | 'lint' | 'ring', number, number, number, number][])
    small.push(prop(game, kind, v([x, y, z]), { yaw }));

  pickup(game, 'button', v([0.95, BOBBIN + 0.6, 0.55]), 1, 'selvage.town');
  pickup(game, 'eyelet', v([wire[0] + 1.1, SEAT + 0.3, wire[1] + 0.3]), 1, 'selvage.town');
  small.push(pickup(game, 'stitch', v([13.8, 3, 4.4]), 1, 'selvage.town'));
  for (const [x, y, z, n] of [
    [11.3, 15, -14.4, 8], // ridge of the drying house
    [-20.4, 0.2, 3.6, 4], // behind the toll house
    [-7, 2.2, -37.6, 6], // up on the wharf, by the cart
    [-21.9, 6.2, 12.3, 4], // over the arch
    [loft.x - 0.8, SUMMIT + 0.3, loft.z + 0.6, 6], // the thimble
    [-15.4, TOP + 0.3, -23.2, 4], // behind the loft
    [4.8, 0.3, 45, 5], // by the wood beside the oven
    [17.8, 12.3, 26.2, 5], // half way to the Berth
    [15.4, 0.2, 18.4, 4], // behind the tall houses, by the wood
  ])
    small.push(pickup(game, 'lint', v([x, y, z]), n, 'selvage.town'));
  return small;
}

/** Things that are worked by hand: the gate lever, the bell-pull, and the bars of the Shaft. */
function levers(r: Room) {
  const { m, game } = r,
    at = r.p(5.35, 0, -27.7),
    iron: Coat = { tex: 'iron', tint: 0x7a6e60, solid: false, cell: 9 };
  m.place(m.part(() => {
    m.box(0, 0, 0, 0.7, 0.62, 0.8, { tex: 'iron', tint: tint.pale, cell: 9, solid: 'stone' }, 'b');
    for (const s of [-1, 1]) m.box(s * 0.13, 0.62, 0, 0.08, 0.34, 0.42, iron, 'b');
  }, true), 5.35, 0, -27.7);
  const arm = m.place(m.part(() => {
    m.bar([0, -0.1, 0], [0, 1.15, 0], 0.045, iron, 5);
    m.lathe(0, 1.1, 0, [[0, 0.03], [0.05, 0.085], [0.15, 0.085], [0.2, 0.03]], 7, { ...iron, tint: 0xa8503c });
  }), 5.35, 0.78, -27.7).node;
  const state = { arm, asked: false, up: false };
  state.asked = state.up = !!(game.save.flags['gate.goods'] || game.save.flags['gate.sampler']);
  arm.rotation.x = state.up ? -0.7 : 0.7;

  const work = (kind: string, spot: V3, label: () => string, radius: number, use: () => void, ready?: () => boolean) =>
    r.add<Entity>({
      ...thing(kind, new T.Object3D(), ['interact'], spot),
      height: 1.6,
      interact: { get label() { return label(); }, radius, use, ready },
      update() {},
    });
  work('lever', at, () => (!state.asked ? 'Try the lever' : state.up ? 'Lower the gate' : 'Raise the gate'), 1.5, () => {
    if (!state.asked) {
      game.sound.play('clink', at);
      return game.ui.toast('It moves a finger’s width and stops. Sexton Hob is looking at your hand.');
    }
    state.up = !state.up;
    game.sound.play('lift', at);
  });
  work('bell-pull', r.p(pull[0] - 0.85, 0, pull[2]), () => 'Ring the bell', 1.5, () => {
    game.sound.play('bell-low', r.p(pull[0] - 0.9, 3.2, pull[2]));
  });
  let looks = 0;
  const bars = r.p(-8.6, 0, -8.7);
  work('shaft-gate', bars, () => 'Look through the bars', 2, () => {
    game.sound.play('steam', bars, { gain: 0.5, pitch: 0.6 });
    game.ui.toast([
      'The Shaft. Not today.',
      'Wet stone, going down. Something a long way below is counting, and loses its place.',
      'You could swear the plank has been moved since you last looked. It is still not today.',
    ][looks++ % 3]);
  });
  return state;
}
