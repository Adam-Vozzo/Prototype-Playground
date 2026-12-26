/**
 * What moves in the town because of what you have done elsewhere (docs/underloom/world.md §6): the thread that runs across the square, the wash
 * and the boats on it, wool on legs, bobbins going up, birds that sing, and the lean the whole place has at the end.
 */
import * as T from 'three';
import { bridgeY, SUMMIT } from '../../../areas/selvage/heights';
import { half } from '../../../areas/selvage/hull';
import { tint, type Kit } from '../../../areas/selvage/kit';
import type { Coat } from '../../../areas/mason';
import { waterSheet, type WaterLook } from '../../../look/water';
import { now, person, type Standing } from '../../../story';
import type { Room } from '../../types';
import { boat, boats, CRACK, DRAIN, FLOOD, NEST } from './changes';

/** How far she hangs out of true at the end, and which way. */
const LEAN = (4 * Math.PI) / 180;

/** Everybody who is in town, where they stand. Quillon is out at the end of the bridge until you have met him. */
export async function neighbours(r: Room): Promise<Record<string, Standing>> {
  const out: Record<string, Standing> = {},
    looking = !now(r.game).met('quillon');
  await Promise.all(
    (['oakum', 'threes', 'quillon', 'hob', 'wray', 'pim', 'madder'] as const).map(async (who) => {
      out[who] = await person(r, who, r.mark(who === 'quillon' && looking ? 'quillon.out' : who));
    }),
  );
  return out;
}

export async function goings(r: Room, k: Kit, folk: Record<string, Standing>): Promise<(dt: number) => number> {
  const { game } = r,
    wet = r.flag('#treadler') && !r.flag('#drained'),
    steps: ((dt: number) => void)[] = [];
  cards(r, wet);
  if (!r.flag('#arrived')) steps.push(thread(r));
  if (wet) steps.push(wash(r, k, folk.pim));
  if (r.flag('#caught')) steps.push(hoist(r));
  if (r.flag('#provost')) steps.push(await choir(r));
  if (r.flag('#carder') && !wet) await fleeces(r);
  let lean = 0;
  const row = r.flag('#row');
  if (row) r.onLeave(() => game.camera.up.set(0, 1, 0));
  return (dt) => {
    for (const s of steps) s(dt);
    if (row) {
      // It comes on over the first few metres inside, so that nobody is tipped over in a doorway.
      const p = r.box.distanceToPoint(game.player.pos) > 0 ? 0 : Math.min(...['x', 'z'].map((a) => Math.min(game.player.pos[a as 'x'] - r.box.min[a as 'x'], r.box.max[a as 'x'] - game.player.pos[a as 'x'])));
      lean += (Math.min(1, Math.max(0, (p - 0.4) / 4)) * LEAN - lean) * Math.min(1, dt * 1.6);
      game.camera.up.set(Math.sin(lean), Math.cos(lean), 0);
    }
    return lean;
  };
}

/** What there is to read off the things that stand about: three worries, and nobody saying which is first. */
function cards(r: Room, wet: boolean) {
  const far = r.flag('#caught'),
    wool = r.flag('#carder'),
    home = r.flag('#farthing');
  r.read('se-post', [-0.9, 2.2, 11.6], { title: 'Fingerpost', sort: 'FIVE ARMS', text: 'A bobbin, three chimneys, a lamp, some hills. The blue one is a line going down through a floor, and somebody has tied the real line to the post beside it. There used to be distances on it. Somebody kept them right for years, and then sawed them off, out of tact.', facts: ['All five are correct', 'None of them is on top'] }, 1.6);
  r.read('se-telescope', [-0.3, bridgeY(-0.3) + 1.3, -15.8], far
    ? { title: 'Quillon’s Telescope', sort: 'TIED TO THE RAIL', text: 'Pointed up the cloth, past the Creel. There is a pale line there with one bright stitch at the top of it, and nothing moving.' }
    : { title: 'Quillon’s Telescope', sort: 'TIED TO THE RAIL', text: 'Pointed up the cloth, past the Creel. There’s a ladder in the weave, and at the top of the ladder one loose stitch, climbing. It has gone up a hand’s width since the string was tied.', facts: ['A hook would hold it', 'His arms are for writing'] }, 1.1);
  if (!wet) {
    r.read('se-stove', [17.3, 0.8, 0.5], wool
      ? { title: 'Wool Stove', sort: 'LIT', text: 'Five Fleeces’ worth, drying. The whole of the east side smells of warm sheep, and people keep finding reasons to come round here.' }
      : { title: 'Wool Stove', sort: 'COLD', text: 'For drying what comes up the lit road from the Drifts. Nothing has, since the wind got up. It has been blacked twice while it waited, and there’s a plant in the oven.' }, 1.3);
    if (!wool) r.read('se-peg', [16.7, 1.9, 3.92], { title: 'Empty Peg', sort: 'THE MIDDLE ONE', text: 'Four pegs with things on, and one with a name over it and nothing. The coat went to the Drifts with Teasel Wray inside. From here you can see the chimneys it went past.' }, 1.1);
    r.read('se-cups', [5.5, 0.75, 14.7], home
      ? { title: 'Four Cups', sort: 'ALL USED', text: 'The fourth is a thimble. It’s on its side, in a small puddle of tea, and nobody has told anybody off.' }
      : { title: 'Four Cups', sort: 'LAID FOR ONE MERCHANT', text: 'Three have been drunk out of. The fourth is a thimble. It faces the wood, and it has been filled, poured away and filled again often enough to leave a ring.', facts: ['The Ha’penny Three haven’t lost anybody', 'They said so without being asked'] }, 1.2);
  }
  if (far) r.read('se-seam', [CRACK[3][0], 0.3, CRACK[3][1]], { title: 'A Repair', sort: 'SAFFRON, DOUBLED', text: 'The crack in the square has shut, and the stitch in it is one of yours. You weren’t here. There’s a chair on it, to be on the safe side.' }, 1.3);
  if (r.flag('#row')) r.read('se-packed', [-16.8, 0.6, 15], { title: 'Luggage', sort: 'READY SINCE THIS MORNING', text: 'Bedding, two crates, a clock that’s going, and seven soup bowls wrapped in a curtain. They got it as far as the gate. Then there was a chair, and it was nearly teatime.' }, 1.6);
}

/* ------------------------------------------------------------------ 1: a thread runs across the square */
/** It comes in behind you, passes your feet, thinks about it, and goes down the crack by the fountain. Once. */
function thread(r: Room): (dt: number) => void {
  const { game } = r,
    N = 40,
    LONG = 6.5,
    geo = new T.BufferGeometry(),
    at = new T.BufferAttribute(new Float32Array(N * 6), 3).setUsage(T.DynamicDrawUsage),
    index: number[] = [];
  for (let i = 1; i < N; i++) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  geo.setAttribute('position', at);
  geo.setIndex(index);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xc8402e, side: T.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.name = 'loose thread';
  r.m.group.add(mesh);
  r.off(() => (geo.dispose(), (mesh.material as T.Material).dispose()));
  let path: T.CatmullRomCurve3 | null = null,
    length = 0,
    run = 0,
    done = false;
  const p = new T.Vector3(),
    q = new T.Vector3(),
    hole = r.p(CRACK[3][0], 0.05, CRACK[3][1]);
  return (dt) => {
    if (done) return;
    const feet = game.player.pos,
      floor = r.p(0, 0.07, 0).y;
    if (!path) {
      if (!r.box.containsPoint(feet) || !game.player.grounded || feet.y > floor + 1.5) return;
      const far = Math.hypot(feet.x - hole.x, feet.z - hole.z),
        o = r.p(0, 0, 0);
      // Well inside the arch, or wherever else you came in, once you are out on the open deck.
      if (far > 17.5 || far < 5) return;
      const to = hole.clone().sub(feet).setY(0).normalize(),
        off = new T.Vector3(-to.z, 0, to.x),
        pt = (a: number, b: number, up = 0) => feet.clone().addScaledVector(to, a).addScaledVector(off, b).setY(floor + up);
      const back = pt(-9, 1.6);
      back.x = Math.max(o.x - 23.4, back.x);
      path = new T.CatmullRomCurve3([back, pt(-4, 0.4), pt(-0.6, 0.75), pt(1.4, 0.2), pt(1.9, -0.7), pt(1.2, -1), pt(1.3, -0.1), pt(far * 0.45, 0.9), pt(far * 0.7, -0.6), pt(far - 1, 0.15), hole.clone().setY(floor + 0.02), hole.clone().setY(floor - 1.2), hole.clone().setY(floor - LONG)]);
      length = path.getLength();
      mesh.visible = true;
      game.sound.play('cloth', back, { pitch: 1.6, gain: 0.6 });
      return;
    }
    // It slows down to have a look at you.
    const looks = Math.min(1, Math.abs(run - length * 0.36) / (length * 0.09));
    run += dt * (2.2 + 6.2 * looks);
    for (let i = 0; i < N; i++) {
      const s = Math.max(0, Math.min(length, run - (i / (N - 1)) * LONG)),
        u = s / length;
      path.getPointAt(u, p);
      path.getPointAt(Math.min(1, u + 0.004), q).sub(p).normalize();
      const w = Math.sin(s * 3.4 - run * 0.8) * 0.13 * Math.min(1, i / 6),
        hop = p.y > floor - 0.01 ? Math.max(0, Math.sin(s * 2.1)) * 0.07 : 0,
        thick = 0.026;
      p.x += -q.z * w;
      p.z += q.x * w;
      p.y += hop + 0.03;
      at.setXYZ(i * 2, p.x - q.z * thick, p.y + thick * 0.8, p.z + q.x * thick);
      at.setXYZ(i * 2 + 1, p.x + q.z * thick, p.y - thick * 0.8, p.z - q.x * thick);
    }
    at.needsUpdate = true;
    if (run < length) return;
    done = true;
    mesh.visible = false;
    game.sound.play('clink', hole, { pitch: 1.5, gain: 0.4 });
    r.done('#arrived');
  };
}

/* ------------------------------------------------------------------ 6: the wash, and Pim */
function wash(r: Room, k: Kit, pim: Standing): (dt: number) => void {
  const { game, m } = r;
  // The sheet itself, cut to the shape of the deck. It isn't deep enough to swim in, and it's cold.
  // Deep green under one's nose, and further off the sky lying on it: greener and paler than anything one can stand on here.
  const look = { shallow: true, murk: 0.66, flow: [0.34, 0.2] as [number, number], mirror: 0x94b8b0, glow: 0.1 },
    deep = 0x1a4c50;
  // As light as it is out in the open, not as in the one spot in the middle that `water` would have asked.
  const lit = new T.Color(0.8, 0.82, 0.8),
    mesh = waterSheet(new T.BufferGeometry(), new T.Color(deep), look, lit),
    zs = [46, 43, 38, 32, 25, 16, 0, -16, -25, -32, -38, -43, -46],
    verts: number[] = [],
    index: number[] = [];
  zs.forEach((z, i) => {
    for (const s of [-1, 1]) verts.push(...r.p(s * (half(z) - 0.1), FLOOD, z).toArray());
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  mesh.name = 'water';
  m.group.add(mesh);
  mesh.geometry.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  // The paint never reads these. But without them it is another shader, and that one was built in the middle of the game (world/warm.ts).
  mesh.geometry.setAttribute('normal', new T.Float32BufferAttribute(verts.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  mesh.geometry.setIndex(index);
  mesh.frustumCulled = false;
  // Froth in bits as wide as an arm, and right against whatever it is a pale line that is always there.
  const edge = froth(r),
    edges = [edge(0.4, 0.012, deep, look, lit), edge(0.12, 0.02, 0xcfd6c4, { ...look, murk: 1, mirror: 0xf2ead8 }, lit)],
    drift = floating(k);
  const pools = [[-20, 22, 20], [0, 22, 20], [20, 20, 20], [36, 13, 12], [-36, 13, 12]].map(([z, w, d]) => m.zone('water', 0, 0, z, w * 2, FLOOD, d, { color: 0x49645c }));
  const afloat = boats.map(([x, z, yaw]) => m.place(m.part(() => boat(k), true), x, 0.32, z, yaw).node),
    base = afloat.map((n) => n.position.y);
  let level = 1,
    pull = 0;
  const drain = r.p(DRAIN[0], 0.1, DRAIN[2]),
    surface = mesh.geometry.getAttribute('position') as T.BufferAttribute;
  return (dt) => {
    const t = game.time;
    // It breathes: a hand's breadth up every wall and down again.
    if (level >= 1) for (const e of [mesh, ...edges]) e.position.y = Math.sin(t * 0.9) * 0.018;
    drift(dt, level);
    afloat.forEach((n, i) => {
      n.position.y = base[i] - (1 - level) * 0.32 + Math.sin(t * 1.1 + i * 2.3) * 0.045 * level;
      n.rotation.x = Math.sin(t * 0.8 + i) * 0.035 * level;
      n.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.05 * level + (1 - level) * 0.3;
    });
    if (level <= 0) return;
    // He goes and stands in it, and out comes a hat. It starts once you are there to see: in the square, not already under the gate.
    if (!pull && pim.entity && game.player.pos.distanceTo(drain) < 13) {
      pull = 0.001;
      game.sound.play('water.down', drain);
      game.fx.burst('splash', drain.clone().setY(drain.y + 0.5), { count: 10, speed: 3 });
      game.ui.toast('Something comes out of the drain with a pop. It was a hat.');
    }
    if (!pull) return;
    pull += dt;
    level = Math.max(0, 1 - Math.max(0, pull - 1) / 14);
    const y = r.p(0, 0, 0).y + FLOOD * level - (level > 0 ? 0 : 0.2);
    for (let i = 0; i < surface.count; i++) surface.setY(i, y);
    surface.needsUpdate = true;
    for (const e of edges) (e.position.y = FLOOD * (level - 1)), (e.visible = level > 0.03);
    for (const z of pools) (z.box.max.y = y), (z.on = level > 0.15);
    if (Math.random() < dt * 5) game.fx.burst('splash', drain, { count: 2, speed: 1.4 });
    if (level > 0) return;
    mesh.visible = false;
    r.done('#drained');
  };
}

/** What came out of the houses with it and is in no hurry: a barrel, a tub, a door with somebody's lamp still lit on it, and the candles from the shrine. */
function floating(k: Kit): (dt: number, level: number) => void {
  const { m } = k,
    wood: Coat = { tex: 'plank', tint: 0xa8825c, solid: false, cell: 9 },
    lit: Coat = { tex: 'plain', tint: 0xffd08a, glow: 1, solid: false },
    flame = (x: number, y: number, z: number, s = 1) => m.lathe(x, y, z, [[0, 0.02 * s], [0.05 * s, 0.045 * s], [0.16 * s, 0.004]], 5, lit),
    kinds: (() => void)[] = [
      () => m.with(new T.Matrix4().makeRotationZ(Math.PI / 2 - 0.12), () => {
        m.lathe(-0.02, -0.5, 0, [[0, 0.02], [0.01, 0.3], [0.3, 0.38], [0.7, 0.38], [0.99, 0.3], [1, 0.02]], 9, wood);
        for (const y of [-0.3, 0.26]) m.lathe(-0.02, y, 0, [[0, 0.375], [0.07, 0.375]], 9, { tex: 'iron', tint: tint.iron, solid: false, cell: 9 });
      }),
      () => {
        m.lathe(0, -0.16, 0, [[0, 0.02], [0.01, 0.42], [0.44, 0.52], [0.44, 0.47], [0.2, 0.44]], 11, wood);
        m.lathe(0.05, 0.04, 0.03, [[0, 0.4], [0.2, 0.36], [0.34, 0.16], [0.38, 0.01]], 8, { tex: 'cloth', tint: 0xf4ead6, solid: false, cell: 9 });
        m.lathe(-0.12, 0.3, 0.1, [[0, 0.18], [0.16, 0.14], [0.2, 0.01]], 7, { tex: 'cloth', tint: 0xd8a848, solid: false, cell: 9 });
      },
      () => {
        for (let i = 0; i < 4; i++) m.box(-0.45 + i * 0.3, -0.05, 0, 0.28, 0.1, 2 - (i % 2) * 0.06, wood);
        for (const z of [-0.6, 0.6]) m.box(0, 0.05, z, 1.16, 0.05, 0.16, { ...wood, tint: 0x7d6048 });
        m.lathe(0.1, 0.05, 0.1, [[0, 0.16], [0.05, 0.16], [0.07, 0.1]], 7, { tex: 'iron', tint: tint.iron, solid: false, cell: 9 });
        m.lathe(0.1, 0.12, 0.1, [[0, 0.1], [0.12, 0.13], [0.26, 0.09]], 7, lit);
        m.lathe(0.1, 0.38, 0.1, [[0, 0.14], [0.08, 0.05], [0.12, 0.01]], 7, { tex: 'iron', tint: tint.iron, solid: false, cell: 9 });
      },
      () => {
        for (const [x, z] of [[0, 0], [0.7, 0.5], [-0.5, 0.9], [0.3, -0.8], [-0.9, -0.3]]) {
          m.lathe(x, -0.03, z, [[0, 0.06], [0.06, 0.15], [0.07, 0.13], [0.03, 0.02]], 7, { tex: 'cloth', tint: 0xf4ead6, solid: false, cell: 9 });
          m.lathe(x, 0, z, [[0, 0.05], [0.1, 0.045], [0.11, 0.01]], 6, { tex: 'cloth', tint: 0xfff4e0, solid: false, cell: 9 });
          flame(x, 0.11, z);
        }
      },
    ];
  // Which, where, and how far round it has turned. On the ways one takes: in from the gate, over the square, up the street and down to the green.
  const all = [[0, -10.4, 14, 0.4], [3, -6, 11.6, 0], [2, 1.6, 10.4, 0.9], [3, -3.4, 2.6, 1], [1, 5.6, 3.4, 0], [3, 2.6, -8.6, 2], [0, 0.6, -13.4, 2], [2, 4.6, -20, 2.4], [1, 3.6, 17.4, 0], [3, 3.2, 23.6, 0.5], [0, 0.4, 31, 1.2]].map(([kind, x, z, yaw], i) => {
    const node = m.place(m.part(kinds[kind], false), x, FLOOD, z, yaw).node;
    return { node, i, at: node.position.clone(), yaw: node.rotation.y, rest: [0.39, 0.18, 0.12, 0.1][kind] };
  });
  // Its own clock runs down with the water: what has run aground lies still.
  let t = 0;
  return (dt, level) => {
    if (!level) return;
    t += dt * level;
    for (const { node, i, at, yaw, rest } of all) {
      node.position.set(at.x + Math.sin(t * 0.13 + i * 2) * 0.35, at.y - (1 - level) * (FLOOD - rest) + Math.sin(t * 1.2 + i * 1.9) * 0.03 * level, at.z + Math.cos(t * 0.11 + i) * 0.35);
      node.rotation.set(Math.sin(t * 0.9 + i) * 0.05 * level, yaw + Math.sin(t * 0.07 + i) * 0.7, Math.sin(t * 1.05 + i * 1.3) * 0.05 * level);
    }
  };
}

/**
 * Where it meets a wall, a step or the leg of a lamp it froths, and the froth goes along with it. The same sheet once more, a finger higher, and only
 * within an arm's length of something that stands out of it: there is no seam, as it is the same paint with the foam in it.
 */
function froth(r: Room): (far: number, up: number, color: number, look: WaterLook, lit: T.Color) => T.Mesh {
  const { solids } = r.game,
    step = 0.3,
    [w, d] = [Math.ceil(44 / step), Math.ceil(92 / step)],
    near = new Float32Array((w + 1) * (d + 1)),
    p = new T.Vector3(),
    o = r.p(0, FLOOD, 0),
    [ex, ez] = [r.p(1, 0, 0).sub(r.p(0, 0, 0)), r.p(0, 0, 1).sub(r.p(0, 0, 0))],
    far = 0.45;
  // The floor is half a metre down, so nearer than that is something standing up.
  for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) {
    const [x, z] = [i * step - 22, j * step - 46];
    near[j * (w + 1) + i] = Math.abs(x) > half(z) ? 9 : solids.distance(p.set(o.x + ex.x * x + ez.x * z, o.y, o.z + ex.z * x + ez.z * z), far);
  }
  return (far, up, color, look, lit) => {
    const verts: number[] = [],
      put = (x: number, z: number) => verts.push(o.x + ex.x * x + ez.x * z, o.y + up, o.z + ex.z * x + ez.z * z);
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const at = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, b]) => [a * step - 22, b * step - 46, near[b * (w + 1) + a]]);
      if (at.every((q) => q[2] >= far) || at.some((q) => q[2] > 1)) continue;
      // The square, cut off along the line where it is far enough from everything.
      const cut: number[][] = [];
      at.forEach((q, n) => {
        const s = at[(n + 1) % 4];
        if (q[2] < far) cut.push(q);
        if (q[2] < far !== s[2] < far) {
          const k = (far - q[2]) / (s[2] - q[2]);
          cut.push([q[0] + (s[0] - q[0]) * k, q[1] + (s[1] - q[1]) * k]);
        }
      });
      for (let n = 1; n + 1 < cut.length; n++) for (const q of [cut[0], cut[n], cut[n + 1]]) put(q[0], q[1]);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(verts.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const mesh = waterSheet(geo, new T.Color(color), { ...look, foam: true }, lit);
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    r.m.group.add(mesh);
    return mesh;
  };
}

/* ------------------------------------------------------------------ 3: the hoist runs */
/** Bobbins for the Creel, going up beside the hoist's gangway one after another, and the empty hooks coming down. */
function hoist(r: Room): (dt: number) => void {
  const { m, game } = r,
    wood: Coat = { tex: 'plank', tint: 0x9a7a58, solid: false, cell: 9 },
    iron: Coat = { tex: 'iron', tint: tint.iron, solid: false, cell: 9 },
    [x, z] = [-17.6, -36.6],
    load = Array.from({ length: 4 }, (_, i) =>
      m.place(m.part(() => {
        m.bar([0, 0.9, 0], [0, 1.5, 0], 0.03, iron, 4);
        if (i === 3) return;
        for (const y of [0, 0.74]) m.lathe(0, y, 0, [[0, 0.02], [0.01, 0.42], [0.1, 0.42], [0.12, 0.2]], 9, wood);
        m.lathe(0, 0.1, 0, [[0, 0.3], [0.32, 0.36], [0.64, 0.3]], 9, { tex: 'cloth', double: true, tint: [0xc8553c, 0x5f9c84, 0xd8a848][i], solid: false, cell: 9 });
      }), x, 0.4, z).node),
    lines = m.place(m.part(() => {
      for (const d of [-0.05, 0.75]) m.bar([d, 0, 0], [d, 46, 0], 0.025, { tex: 'rope', tint: tint.rope, solid: false, cell: 9 }, 3);
      m.box(0.35, 0, 0, 1.4, 0.36, 0.9, iron, 'b');
    }), x, 0, z).node,
    foot = r.p(x, 0.4, z).y;
  void lines;
  let creak = 3;
  return (dt) => {
    load.forEach((n, i) => {
      const u = (game.time * 1.5 + i * 11.4) % 45.6;
      n.position.y = foot + (i === 3 ? 45.6 - u : u);
      n.position.x = r.p(x + (i === 3 ? 0.75 : -0.05), 0, 0).x;
      n.rotation.y = u * 0.5;
    });
    creak -= dt;
    if (creak > 0) return;
    creak = 5 + Math.random() * 4;
    if (game.player.pos.distanceTo(load[0].position) < 40) game.sound.play('lift', r.p(x, 1, z), { gain: 0.25, pitch: 1.4 });
  };
}

/* ------------------------------------------------------------------ 5: singing from above */
async function choir(r: Room): Promise<(dt: number) => void> {
  const { game } = r,
    top = r.p(NEST[0], SUMMIT + 0.5, NEST[2]),
    home = new T.Box3(top.clone().add(new T.Vector3(-9, -3, -9)), top.clone().add(new T.Vector3(9, 5, 9)));
  for (let i = 0; i < 3; i++) await r.spawn('chorister', top.clone().add(new T.Vector3(Math.sin(i * 2.1) * 0.7, 0.2, Math.cos(i * 2.1) * 0.7)), { mood: 'tame', home, den: top });
  const song = game.sound.loop?.('chorister.choir', top, { level: 0 });
  r.off(() => song?.stop());
  r.onLeave(() => song?.level(0));
  let loud = 0;
  return (dt) => {
    loud += (0.85 - loud) * Math.min(1, dt * 0.7);
    song?.level(loud);
  };
}

/* ------------------------------------------------------------------ 2: hills on the green */
async function fleeces(r: Room) {
  const { game } = r;
  if (!game.save.flags['wray.down'] || (r.flag('#row') && !game.save.flags['sixth.home'])) return;
  const home = new T.Box3(r.p(-9.4, -1, 26), r.p(-0.6, 5, 37.2));
  for (const [x, z, yaw] of [[-6.8, 29.4, 0.6], [-3.6, 33, 2.4], [-7, 34.6, -1.1]]) await r.spawn('fleece', r.p(x, 0.1, z), { mood: 'tame', home, den: r.p(-5, 0.1, 31.8), yaw });
  if (game.save.flags['sixth.home']) await r.spawn('fleece', r.p(-3, 0.1, 29), { mood: 'tame', home, den: r.p(-5, 0.1, 31.8), yaw: -0.8 });
}
