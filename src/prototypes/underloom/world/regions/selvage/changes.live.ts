/**
 * What moves in the town because of what you have done elsewhere (docs/underloom/world.md §6): the thread that runs across the square, the wash
 * and the boats on it, wool on legs, bales on the line, birds that sing, and the lean the whole place has at the end.
 */
import * as T from 'three';
import { bridgeY, SUMMIT } from '../../../areas/selvage/heights';
import { half } from '../../../areas/selvage/hull';
import { tint, type Kit } from '../../../areas/selvage/kit';
import type { Coat, P } from '../../../areas/mason';
import { waterSheet, type WaterLook } from '../../../look/water';
import { now, person, type Standing } from '../../../story';
import { changed } from '../../../ui/known';
import type { Room } from '../../types';
import { tube } from '../../kits/common';
import { boat, boats, CRACK, DRAIN, FLOOD, NEST } from './changes';
import { ropeway } from './quay.live';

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
  steps.push(ropeway(r, k));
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
/** It comes after you the way you came, gets in front of your feet, lifts its end and has a look at you, and goes down the crack by the fountain. Once. */
function thread(r: Room): (dt: number) => void {
  const { game } = r,
    N = 44,
    LONG = 6.5,
    THICK = 0.045;
  // Laid out straight first, a metre to every joint: from there on each corner of it knows its joint and its place round it.
  const part = r.m.part(() =>
    tube(r.m, Array.from({ length: N }, (_, i): P => [0, 0, i]), (t) => THICK * (t < 0.86 ? 1 : 1 - (t - 0.86) * 4), { tex: 'rope', tint: 0xd8402c, solid: false, glow: 0.08, cell: 9 }, { n: 6 }),
  );
  const mesh = part.node.children[0] as T.Mesh,
    at = mesh.geometry.getAttribute('position') as T.BufferAttribute,
    rest = Float32Array.from(at.array),
    turn = mesh.geometry.getAttribute('normal') as T.BufferAttribute | undefined,
    line = Array.from({ length: N }, () => new T.Vector3()),
    side = new T.Vector3(),
    up = new T.Vector3();
  at.setUsage(T.DynamicDrawUsage);
  // Its twist was laid out a metre to a joint as well.
  const twist = mesh.geometry.getAttribute('uv') as T.BufferAttribute;
  for (let i = 0; i < twist.count; i++) twist.setY(i, (twist.getY(i) * LONG) / (N - 1));
  mesh.frustumCulled = false;
  mesh.name = 'loose thread';
  part.node.visible = false;
  r.m.place(part, 0, 0, 0);
  const p = new T.Vector3(),
    q = new T.Vector3(),
    hole = r.p(CRACK[3][0], 0.05, CRACK[3][1]),
    floor = r.p(0, 0.07, 0).y,
    // Where you have been, which is how it comes, and where its own end has been, which is where the rest of it goes.
    trail: T.Vector3[] = [],
    gone: T.Vector3[] = [],
    vel = new T.Vector3();
  /** Is there a wall between the two, at knee height? */
  const walled = (a: T.Vector3, b: T.Vector3) => {
    const from = a.clone().setY(floor + 0.4),
      dir = b.clone().setY(floor + 0.4).sub(from),
      far = dir.length();
    return far > 0.6 && !!game.solids.ray(from, dir.divideScalar(far), far - 0.5);
  };
  let home = false;
  let does: 'waits' | 'comes' | 'looks' | 'leaves' | 'drops' | 'done' = 'waits',
    next = 0,
    since = 0,
    run = 0,
    looks = 0;
  /** `back` metres behind its end. */
  const along = (back: number, out: T.Vector3) => {
    let i = gone.length - 1;
    for (; i > 0; i--) {
      const d = gone[i].distanceTo(gone[i - 1]);
      if (d >= back) return out.copy(gone[i]).lerp(gone[i - 1], back / d);
      back -= d;
    }
    return out.copy(gone[0]);
  };
  return (dt) => {
    if (does === 'done') return;
    const feet = game.player.pos;
    if ((does === 'waits' || does === 'comes' || does === 'looks') && game.player.grounded && feet.y < floor + 1.5 && r.box.containsPoint(feet) && !(trail.at(-1)?.distanceTo(feet)! < 0.4)) trail.push(feet.clone().setY(floor));
    if (does === 'waits') {
      if (trail.length < 12 || feet.y > floor + 1.5 || !game.player.grounded) return;
      const far = Math.hypot(feet.x - hole.x, feet.z - hole.z);
      if (far > 17.5 || far < 3) return;
      // Not before there is nothing between you and its hole, or it would go through a house.
      if (walled(feet, hole)) return;
      does = 'comes';
      next = Math.max(0, trail.length - 24);
      gone.push(trail[next].clone());
      part.node.visible = true;
      game.sound.play('cloth', gone[0], { pitch: 1.6, gain: 0.6 });
    }
    since += dt;
    const end = p.copy(gone[gone.length - 1]);
    // Two steps from you, on the side its hole is, and a step aside, or you would stand in your own view of it.
    q.copy(hole).sub(feet).setY(0).normalize();
    const before = feet.clone().setY(floor).addScaledVector(q, 2);
    before.x += q.z;
    before.z -= q.x;
    if (walled(feet, before)) before.copy(trail[trail.length - 1]);
    let to = hole,
      fast = 7;
    if (does === 'comes') {
      fast = 10.5;
      while (next < trail.length - 1 && end.distanceTo(trail[next]) < 0.7) next++;
      to = next >= trail.length - 1 || (end.distanceTo(feet) < 3.4 && !walled(end, before)) ? before : trail[next];
      if (end.distanceTo(before) < 0.6 || since > 7) (does = 'looks'), (since = 0);
    } else if (does === 'looks') {
      to = before;
      fast = Math.min(3, end.distanceTo(before) * 2);
      if (since > 1.7) (does = 'leaves'), (home = !walled(end, hole)), (next = trail.length - 1);
    } else if (does === 'leaves' && end.distanceTo(hole) < 0.35) {
      does = 'drops';
      game.sound.play('clink', hole, { pitch: 1.5, gain: 0.4 });
    }
    if (does === 'leaves' && !home) {
      // You may have gone round a corner meanwhile: back along the way you came, then, until it sees its hole.
      while (next > 0 && end.distanceTo(trail[next]) < 0.7) next--;
      to = trail[next];
      home = !next || !walled(end, hole);
    }
    looks = T.MathUtils.damp(looks, does === 'looks' ? 1 : 0, 6, dt);
    if (does === 'drops') vel.set(0, -7, 0);
    else {
      q.copy(to).sub(end).setY(0);
      if (q.lengthSq() > 1e-6) q.normalize();
      vel.lerp(q.multiplyScalar(fast), 1 - Math.exp(-dt * 9));
      vel.y = 0;
    }
    run += vel.length() * dt;
    gone.push(end.clone().addScaledVector(vel, dt));
    if (gone.length > 900) gone.splice(0, 300);
    for (let i = 0; i < N; i++) {
      const back = (i / (N - 1)) * LONG,
        s = run - back;
      along(back, p);
      along(Math.max(0, back - 0.12), q).sub(along(back + 0.12, side)).normalize();
      const w = Math.sin(s * 3.4 - run * 0.8) * 0.12 * Math.min(1, i / 8),
        hop = p.y > floor - 0.01 ? Math.max(0, Math.sin(s * 2.1)) * 0.06 : 0,
        // Its first metre: off the ground while it looks, and turned a little from side to side.
        head = Math.max(0, 1 - back) ** 2 * looks,
        sway = w + head * 0.16 * Math.sin(game.time * 3.1);
      line[i].set(p.x - q.z * sway, p.y + hop + THICK * 0.6 + head * 0.55, p.z + q.x * sway);
    }
    part.node.position.copy(line[4]);
    for (let k = 0; k < at.count; k++) {
      const i = Math.round(rest[k * 3 + 2]),
        a = line[Math.max(0, i - 1)],
        b = line[Math.min(N - 1, i + 1)];
      q.subVectors(b, a);
      if (q.lengthSq() < 1e-8) q.set(0, -1, 0);
      q.normalize();
      side.set(q.z, 0, -q.x);
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      side.normalize();
      up.crossVectors(q, side);
      p.copy(line[i]).addScaledVector(side, rest[k * 3]).addScaledVector(up, rest[k * 3 + 1]).sub(part.node.position);
      at.setXYZ(k, p.x, p.y, p.z);
      if (turn) p.set(0, 0, 0).addScaledVector(side, rest[k * 3]).addScaledVector(up, rest[k * 3 + 1]).normalize(), turn.setXYZ(k, p.x, p.y, p.z);
    }
    at.needsUpdate = true;
    if (turn) turn.needsUpdate = true;
    if (does !== 'drops' || along(LONG, p).y > floor - 0.6) return;
    does = 'done';
    part.node.visible = false;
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
    if (!pull && pim.entity && game.player.pos.distanceTo(drain) < 15) {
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
    changed(game, { id: 'drained', room: 'selvage.town', at: drain.toArray(), picture: 'water', line: 'The water has gone down. You can cross the square again.' });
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
