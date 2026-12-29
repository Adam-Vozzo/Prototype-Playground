/**
 * What moves in the town because of what you have done elsewhere (docs/underloom/world.md §6): the thread that runs across the square, the wash
 * and the boats on it, wool on legs, bales on the line, birds that sing, and the lean the whole place has at the end.
 */
import * as T from 'three';
import { bridgeY, SUMMIT } from '../../../areas/selvage/heights';
import { half } from '../../../areas/selvage/hull';
import { tint, type Kit } from '../../../areas/selvage/kit';
import type { Coat, P } from '../../../areas/mason';
import { air } from '../../../look/air';
import { gleams, waterSheet, type WaterLook } from '../../../look/water';
import { steam } from '../../../look/weather';
import { directorOf, now, person, type Standing } from '../../../story';
import { wet as stuck } from '../../../story/voices/pim';
import { keepTide, type Tide } from '../../../story/tide';
import { cell } from '../../../areas/selvage/paint';
import { Glows } from '../../../look/glow';
import type { Room } from '../../types';
import type { Person } from '../../../people/people';
import { tube } from '../../kits/common';
import { boat, boats, CRACK, DRAIN, FLOOD, NEST } from './changes';
import { PANES, told } from './hands';
import { homecoming } from './homecoming.live';
import palettes from './palette';
import { ropeway } from './quay.live';

const NAMES = { threes: 'The Ha’penny Three', quillon: 'Quillon Tace', hob: 'Sexton Hob', oakum: 'Mother Oakum' };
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
  if (wet) steps.push(await wash(r, k, folk));
  steps.push(ropeway(r, k));
  if (r.flag('#provost')) steps.push(await choir(r));
  if (!wet) steps.push(...(await homecoming(r)));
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
  r.read('se-post', [-0.9, 2.2, 11.6], { title: 'Fingerpost', sort: 'FIVE ARMS', text: 'The blue rope marks the trapdoor to the roads below town. Four other arms point to a bobbin, three chimneys, a lamp and some hills. There used to be distances on it. Somebody kept them right for years, and then sawed them off, out of tact.', facts: ['All five are correct', 'None of them is on top'] }, 1.6);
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
const smooth = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b);
/** The normal nothing reads. But without one it is another shader, and that one was built in the middle of the game (world/warm.ts). */
function flatSheet(verts: number[], index?: number[]) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(verts.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  if (index) g.setIndex(index);
  return g;
}
async function wash(r: Room, k: Kit, folk: Record<string, Standing>): Promise<(dt: number) => void> {
  const { game, m } = r;
  // The sheet itself, cut to the shape of the deck. It isn't deep enough to swim in, and it's cold.
  // Dark, and what is still lit lies on it; froth only where it meets something (`froth`).
  const look: WaterLook = { shallow: true, murk: 0.7, flow: [0.34, 0.2], still: 'sheet' },
    deep = 0x0d4152;
  // As light as it is out in the open, not as in the one spot in the middle that `water` would have asked.
  const lit = new T.Color(0.8, 0.82, 0.8),
    zs = [46, 43, 38, 32, 25, 16, 0, -16, -25, -32, -38, -43, -46],
    verts: number[] = [],
    index: number[] = [];
  zs.forEach((z, i) => {
    for (const s of [-1, 1]) verts.push(...r.p(s * (half(z) - 0.1), FLOOD, z).toArray());
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const mesh = waterSheet(flatSheet(verts, index), new T.Color(deep), look, lit);
  mesh.name = 'water';
  m.group.add(mesh);
  mesh.frustumCulled = false;
  const edge = await froth(r, look, lit);
  await r.breath();
  const { drift, flames } = floating(k);
  await r.breath();
  const pools = [[-20, 22, 20], [0, 22, 20], [20, 20, 20], [36, 13, 12], [-36, 13, 12]].map(([z, w, d]) => m.zone('water', 0, 0, z, w * 2, FLOOD, d, { color: 0x49645c }));
  const afloat = boats.map(([x, z, yaw]) => m.place(m.part(() => boat(k), true), x, 0.32, z, yaw).node),
    base = afloat.map((n) => n.position.y);
  await r.breath();
  const lamps = stoves(r),
    shine = streaks(r, [...lamps.burn, ...flames]);
  const by = near(r, flames);
  await r.breath();
  const first = spring(r, look, deep, lit),
    under = shaft(r),
    warm = () => (game.save.flags['oakum.lit'] ? 1 : 0);
  // It stands in there to the brim, for as long as it stands in the square. And if somebody has lit her, she is lit.
  first.basin(1);
  let fire = warm();
  lamps.stove(fire);
  lamps.shelf(1);
  let calls = !!game.save.flags['told.drain'],
    level = 1,
    pull = 0,
    swims = true;
  const drain = r.p(DRAIN[0], 0.1, DRAIN[2]),
    floor = r.p(0, 0, 0).y,
    surface = mesh.geometry.getAttribute('position') as T.BufferAttribute;
  /** As high as this: sheet, froth and what one wades in. */
  const stand = (to: number) => {
    level = Math.min(1, Math.max(0, to));
    const y = floor + FLOOD * level - (level > 0 ? 0 : 0.2);
    for (let i = 0; i < surface.count; i++) surface.setY(i, y);
    surface.needsUpdate = true;
    mesh.visible = level > 0;
    mesh.position.y = 0;
    edge.position.y = FLOOD * (level - 1);
    edge.visible = level > 0.03;
    for (const z of pools) (z.box.max.y = floor + FLOOD * level), (z.on = level > 0.15);
  };
  const tide: Tide = keepTide(r, {
    held: false,
    p: (x, y, z) => r.p(x, y, z),
    water: stand,
    ...first,
    adrift: (on) => (swims = on),
    lights: (k) => lamps.lights(k, tide.held ? 0 : 1),
    stove: lamps.stove,
    shelf: lamps.shelf,
    ...clouds(r),
    drain,
    folk,
    shaft: under,
  });
  return (dt) => {
    const t = game.time;
    // It breathes: a hand's breadth up every wall and down again.
    if (level >= 1) mesh.position.y = edge.position.y = Math.sin(t * 0.9) * 0.018;
    drift(dt, level, swims);
    by(dt);
    if (level > 0) shine(dt);
    // A boat lies on its side until there is enough under it.
    const up = smooth(0.3, 0.85, level);
    afloat.forEach((n, i) => {
      n.position.y = base[i] - (1 - up) * 0.32 + Math.sin(t * 1.1 + i * 2.3) * 0.045 * up;
      n.rotation.x = Math.sin(t * 0.8 + i) * 0.035 * up;
      n.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.05 * up + (1 - up) * 0.3;
    });
    if (!tide.held && fire !== warm()) lamps.stove((fire = warm()));
    if (level <= 0 || tide.held || directorOf(game).on) return;
    // The first time one wades through here, whoever stands nearest calls out what is wrong, and who could put it right.
    if (!calls && !game.ui.busy && game.player.pos.distanceTo(drain) < 17) {
      calls = true;
      const by = (['threes', 'quillon', 'hob', 'oakum'] as const).flatMap((who) => (folk[who]?.entity ? [{ who, e: folk[who].entity as Person }] : [])).sort((a, b) => a.e.pos.distanceTo(game.player.pos) - b.e.pos.distanceTo(game.player.pos))[0];
      if (by && stuck(now(game))) {
        game.save.flags['told.drain'] = 1;
        game.ui.toast(`${NAMES[by.who]}: It’s the drain that’s stopped. Pim Latchet could clear it, but he’s stuck up in the Crown.`);
        game.sound.play('talk-' + by.who, by.e.pos, { gain: 0.8 });
        by.e.play('point', 2.4);
      }
    }
    // Whoever talked him down before there was a scene of it, or while the square was still dry: he stands in it, and out comes a hat. It starts
    // once you are there to see: in the square, not already under the gate.
    if (!pull && folk.pim.entity && game.player.pos.distanceTo(drain) < 15) {
      pull = 0.001;
      game.sound.play('water.down', drain);
      game.fx.burst('splash', drain.clone().setY(drain.y + 0.5), { count: 10, speed: 3 });
      game.ui.toast('Pim has cleared the drain. It was a hat.');
    }
    if (!pull) return;
    pull += dt;
    stand(1 - Math.max(0, pull - 1) / 14);
    // The lights come on again behind it as it goes, and hers when it has gone.
    first.basin(level);
    lamps.lights(1 - smooth(0.05, 0.45, level), 1);
    if (Math.random() < dt * 5) game.fx.burst('splash', drain, { count: 2, speed: 1.4 });
    if (level > 0) return;
    lamps.stove(1);
    game.save.flags['oakum.lit'] = 1;
    r.done('#drained');
  };
}

/** A light that can lie on the water: where, and how strongly it burns now. */
interface Burn {
  at: T.Vector3;
  level(): number;
}
/**
 * What the nearest of the candles and lamps afloat throws on whoever wades past it, and on the walls there: one light for all of them, or it would take every
 * place the shader has. It goes out at one and comes up at the next.
 */
function near(r: Room, flames: Burn[]): (dt: number) => void {
  const l = r.m.lamp(0, 0, 0, tint.lamp, 7.5, 1.5);
  l.live = true;
  l.on = 0;
  let by: Burn | null = null;
  return (dt) => {
    const me = r.game.player.pos,
      off = (q: Burn) => (q.level() > 0 ? q.at.distanceToSquared(me) : 1e9);
    let best = by;
    // Not to and fro between two that are as near as each other.
    for (const q of flames) if (!best || off(q) < off(best) * (best === by ? 0.7 : 1)) best = q;
    const want = best === by && by ? Math.min(1, by.level() * 1.7) : 0;
    l.on += (want - l.on) * Math.min(1, dt * 5);
    if (best !== by && l.on < 0.05) by = best;
    if (by) l.at.copy(by.at).y += 0.55;
  };
}
/** The streaks of what burns, on the water before it (`gleams`): the few that count from where one is looking, and none that has a house before it. */
function streaks(r: Room, burn: Burn[]): (dt: number) => void {
  const { game } = r,
    slots = gleams.value,
    now = burn.map((b) => ({ b, want: 0, is: 0 })),
    dir = new T.Vector3();
  let due = 0;
  const none = () => slots.forEach((s) => (s.w = 0));
  r.onLeave(none);
  r.off(none);
  return (dt) => {
    const eye = game.camera.position;
    if ((due -= dt) <= 0) {
      due = 0.2;
      for (const n of now) n.want = Math.max(0, 1 - n.b.at.distanceTo(eye) / 42);
      const best = now.filter((n) => n.want > 0 && n.b.level() > 0.02).sort((a, b) => b.want - a.want);
      best.forEach((n, i) => {
        // The last few places are kept for those on their way out.
        if (i >= slots.length - 3) return (n.want = 0);
        const far = dir.copy(n.b.at).sub(eye).length();
        if (game.solids.ray(eye, dir.divideScalar(far), far - 0.35)) n.want = 0;
        else n.want = Math.min(1, n.want * 2.2);
      });
    }
    const on: T.Vector4[] = [];
    for (const n of now) {
      n.is += (n.want - n.is) * Math.min(1, dt * 5);
      const w = n.is * n.b.level();
      if (w > 0.02 && on.length < slots.length) on.push(slots[on.length].set(n.b.at.x, n.b.at.y, n.b.at.z, w));
    }
    if (on.length < slots.length) slots[on.length].w = 0;
  };
}
/** Steam that is a cloud and not a handful of cards, for the two places a scene looks at: the basin filling, and the stove going out. */
function clouds(r: Room): Pick<Tide, 'cloud'> {
  const all = { basin: steam(r.p(0, 0.6, 0), { high: 3, wide: 2.6, amount: 0, rate: 0.3, color: 0xb9c4c8 }), stove: steam(r.p(12.7, 0.7, 0.8), { high: 3.4, wide: 2.2, amount: 0, rate: 0.42, color: 0xd6d6d2 }) };
  for (const c of Object.values(all)) c.level(0), r.m.group.add(c.mesh);
  return { cloud: (which, k) => all[which].level(k) };
}

/**
 * Every light the wash put out (`doused` and `pane`, hands.ts), hung there after all, and dark: they go out before one's eyes, and they come on again.
 * With them goes the warmth of the light (`selvageWash`, look/air.ts): outwards from the basin, street by street.
 */
function stoves(r: Room): { lights(k: number, spared: number): void; stove(k: number): void; shelf(k: number): void; burn: Burn[] } {
  const { m } = r,
    o = r.p(0, 0, 0),
    basin = r.p(0, 0, 0),
    far = (p: T.Vector3) => Math.hypot(p.x - basin.x, p.z - basin.z),
    // Her house: 11.2 by 8.4, and its front.
    hers = (p: T.Vector3) => p.x - o.x > 7.4 && p.x - o.x < 16.6 && p.z - o.z > -5.2 && p.z - o.z < 6.4,
    glows = new Glows(),
    is = told(r, 'doused is'),
    halos = (r.has('doused') ? r.marks('doused') : []).map(({ at }, i) => ({ at, far: far(at), hers: hers(at), size: is[i][1], full: is[i][2], n: glows.add(at, Math.round(is[i][0]), is[i][1], 0) }));
  const corners = r.has('pane') ? r.marks('pane').map((q) => q.at) : [],
    kinds = told(r, 'pane is'),
    // The nearest last, as they are drawn from the first up to however many are lit.
    panes = kinds.map(([kind], i) => ({ c: corners.slice(i * 3, i * 3 + 3), kind: PANES[Math.round(kind)], far: far(corners[i * 3]) })).filter((q) => !hers(q.c[0])).sort((a, b) => b.far - a.far),
    glass: Coat = { tex: 'sv-town', solid: false, double: true, glow: 0.92, cell: 9 },
    sheet = (list: { c: T.Vector3[]; kind: string }[]) => {
      const part = m.part(() => {
        const e = new T.Vector3(),
          f = new T.Vector3();
        for (const { c, kind } of list) {
          const [a, b, d] = c.map((p) => p.clone().sub(o)),
            n = e.subVectors(b, a).cross(f.subVectors(d, a)).normalize().multiplyScalar(0.014),
            put = (p: T.Vector3) => p.clone().add(n).toArray() as P;
          m.quad(put(a), put(b), put(b.clone().add(d).sub(a)), put(d), glass, cell(kind));
        }
      });
      m.place(part, 0, 0, 0);
      const drawn = part.node.children[0] as T.Mesh | undefined;
      part.node.visible = false;
      return (share: number) => {
        if (!drawn || !list.length) return;
        const every = drawn.geometry.getIndex()!.count / list.length;
        drawn.geometry.setDrawRange(0, Math.round(share * list.length) * every);
        part.node.visible = share * list.length >= 0.5;
      };
    },
    windows = sheet(panes),
    // Her two, on either side of the door. The one on the right has the shelf behind it.
    [door, right] = [-3.9, 3.9].map((q) => sheet([{ kind: q < 0 ? 'home' : 'shop', c: [[q - 0.8, 1.05], [q + 0.8, 1.05], [q - 0.8, 2.4]].map(([x, y]) => r.p(12.2 - 4.12, y, 0.6 + x)) }])),
    front = r.p(7.86, 1.8, 4.5),
    glim = glows.add(front, 0xffa24e, 3.4, 0),
    // What any of it throws on the stones: the walls of a drowned town were built without.
    throws = ([[-4.9, 2.6, 6.4], [6.3, 2.6, -6.9], [-1.2, 2.6, -10], [-0.9, 3.4, 11.6], [8.6, 2.2, 11.6]] as P[]).map((p) => {
      const l = m.lamp(...p, tint.lamp, 10, 1.7);
      l.live = true;
      l.on = 0;
      return { l, far: far(l.at) };
    }),
    hearth = [m.lamp(12, 1.3, 0.8, 0xff8a3c, 9, 2.6), m.lamp(6.6, 1.7, 0.6, 0xff9d4c, 7, 1.7)],
    candle = [m.lamp(13, 3.3, 4.2, 0xffa24e, 7, 2.2), m.lamp(6.9, 1.7, 4.5, 0xff9d4c, 5, 1.5)];
  for (const l of [...hearth, ...candle]) (l.live = true), (l.on = 0);
  glows.show(m.group);
  // These know for themselves when they are out.
  glows.mesh.material.uniforms.uWan = { value: 0 };
  const { wan: _, ...lit } = palettes.selvageSun,
    // Only the colours: how far one sees is for the town to say (world/stream.ts, `tuned`).
    day = { fog: lit.fog, haze: lit.haze, skyTop: lit.skyTop, skyLow: lit.skyLow, cloud: lit.cloud, shadow: lit.shadow, wan: 1 },
    rest = () => air.uWanAt.value.set(basin.x, basin.z, 1e5, 1),
    level = new Map(halos.map((h) => [h, 0])),
    out = { stove: 0, shelf: 0, spared: 1, front: 1e5 };
  let here = true;
  const leave = () => {
    if (!here) return;
    here = false;
    rest();
    r.game.world?.veil(day, 0);
  };
  r.onEnter(() => (here = true));
  r.onLeave(leave);
  r.off(leave);
  return {
    burn: [
      ...halos.map((h) => ({ at: h.at, level: () => (h.hers ? 0.6 * out.stove : level.get(h)!) })),
      ...(r.has('burns') ? r.marks('burns').map(({ at }) => ({ at, level: () => (out.spared || far(at) > out.front ? 0.8 : 0) })) : []),
      { at: front, level: () => 1.3 * Math.max(out.shelf, out.stove) },
    ],
    lights(k_, spared) {
      // How far it has got: slowly at first, and then away over the country. Those nearest the basin go first and come back last.
      const edge = (out.front = k_ <= 0 ? 1e5 : (REACH * (1 - k_)) / (0.1 + 0.9 * k_));
      out.spared = spared;
      windows(panes.filter((q) => q.far > edge - 1).length / Math.max(1, panes.length));
      for (const h of halos) {
        if (h.hers) continue;
        const on = smooth(edge - 2, edge + 1, h.far);
        level.set(h, on);
        glows.level(h.n, h.full * on);
      }
      for (const q of throws) q.l.on = smooth(edge - 2, edge + 2, q.far);
      if (!here) return;
      air.uWanAt.value.set(basin.x, basin.z, edge, spared);
      r.game.world?.veil(day, k_);
    },
    stove(k_) {
      out.stove = k_;
      door(k_ > 0.4 ? 1 : 0);
      right(Math.max(k_, out.shelf) > 0.4 ? 1 : 0);
      for (const h of halos) if (h.hers) glows.level(h.n, h.full * k_ * 1.3);
      for (const l of hearth) l.on = k_;
    },
    shelf(k_) {
      out.shelf = k_;
      right(Math.max(k_, out.stove) > 0.4 ? 1 : 0);
      glows.level(glim, 0.5 * k_);
      for (const l of candle) l.on = k_;
    },
  };
}

/** Metres from the basin to the last house that shows its lights in the square. */
const REACH = 38;

/** Where it comes up: the basin filling, and the first thin sheet of it over the stones. The same paint as the wash. */
function spring(r: Room, look: WaterLook, deep: number, lit: T.Color): Pick<Tide, 'basin' | 'spill'> {
  const { m } = r,
    n = 8,
    ring: number[] = [0, 0, 0];
  for (let i = 0; i < n; i++) ring.push(Math.sin(((i + 0.5) / n) * 2 * Math.PI) * 2.84, 0, Math.cos(((i + 0.5) / n) * 2 * Math.PI) * 2.84);
  const pot = waterSheet(flatSheet(ring, Array.from({ length: n }, (_, i) => [0, i + 1, ((i + 1) % n) + 1]).flat()), new T.Color(deep), { ...look, flow: [0.9, 0.6] }, lit),
    thin = waterSheet(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.Color(deep), { ...look, murk: 0.8, ragged: 1.7, flow: [0.7, 0.5] }, lit, [2, 2]),
    edge = (thin.material as T.ShaderMaterial).uniforms.edge.value as T.Vector3;
  thin.frustumCulled = false;
  thin.position.copy(r.p(0, 0.085, 0));
  for (const s of [pot, thin]) (s.visible = false), m.group.add(s);
  return {
    basin(k) {
      pot.visible = k > 0;
      pot.position.copy(r.p(0, 0.3 + 0.66 * k, 0));
    },
    spill(far) {
      thin.visible = far > 0;
      thin.scale.set(Math.max(0.01, far), 1, Math.max(0.01, far));
      edge.set(far, far, 1.7);
    },
  };
}

/** The shaft under the drain, for a picture taken inside it: straight down, wet, with nothing to hold, and the hat in the hole at the bottom. */
function shaft(r: Room): Tide['shaft'] {
  const { m } = r,
    n = 10,
    deep = 9,
    wide = 1.5,
    // Over the town, where nothing is. From inside one can't tell.
    o: P = [DRAIN[0], 40, DRAIN[2]],
    dim = (h: number) => 0.2 + 0.8 * (h / deep) ** 1.6,
    ink = (h: number, by = 1): number => new T.Color(0x6f9c90).multiplyScalar(dim(h) * by).getHex(),
    flat: Coat = { tex: 'plain', solid: false, glow: 1, cell: 9 },
    at = (i: number, y: number, out = wide): P => [Math.sin((i / n) * 2 * Math.PI) * out, y, Math.cos((i / n) * 2 * Math.PI) * out];
  const tube = m.part(() => {
    for (let j = 0; j < deep * 2; j++) for (let i = 0; i < n; i++) {
      const y = j / 2,
        // Blocks laid in rings, no two alike, and a joint between them no finger gets into.
        by = 0.8 + 0.4 * Math.abs((Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1);
      m.quad(at(i + 1, y), at(i, y), at(i, y + 0.47), at(i + 1, y + 0.47), { ...flat, tex: 'stone', uv: 1.6, tint: ink(y, by) });
      m.quad(at(i + 1, y + 0.47), at(i, y + 0.47), at(i, y + 0.5), at(i + 1, y + 0.5), { ...flat, tint: ink(y, 0.35) });
    }
    // What is right in front of the lens gives way to it (materials.ts, `unveiled`), and behind it there must be more dark, not the town.
    for (let i = 0; i < n; i++) m.quad(at(i + 1, -8, 3.6), at(i, -8, 3.6), at(i, deep + 0.5, 3.6), at(i + 1, deep + 0.5, 3.6), { ...flat, tint: 0x1c2f2a });
    // The wet on it.
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        y = 1 + ((i * 3.7) % (deep - 3)),
        [x, , z] = at(a, 0, wide - 0.1),
        [u, , v] = at(a + 0.07, 0, wide - 0.1);
      m.quad([u, y, v], [x, y, z], [x, y + 1.5, z], [u, y + 1.2, v], { ...flat, tint: ink(y + 1, 1.7) });
    }
    // Day at the top, through the grating.
    m.poly(Array.from({ length: n }, (_, i) => at(i, deep, wide)), { ...flat, double: true, tint: 0xd4efe2 });
    for (let i = -3; i <= 3; i++) m.box(i * 0.42, deep - 0.12, 0, 0.13, 0.08, 3, { ...flat, tint: 0x22342f }, '');
    // The bottom, and the hole in it.
    m.poly(Array.from({ length: n }, (_, i) => at(n - i, 0, wide)), { ...flat, tex: 'stone', double: true, uv: 1.4, tint: 0x3c5a52 });
    m.lathe(0, 0, 0, [[0.012, 0.62], [0.07, 0.6], [0.07, 0.44]], 12, { ...flat, tint: 0x6a7a70 }, false);
    m.poly(Array.from({ length: 12 }, (_, i): P => [Math.sin((i / 12) * 2 * Math.PI) * 0.45, 0.02, Math.cos((i / 12) * 2 * Math.PI) * 0.45]), { ...flat, tint: 0x0a1210, double: true });
  });
  const hat = m.part(() => {
    const felt: Coat = { ...flat, tex: 'cloth', double: true, tint: 0x8c5a62, glow: 0.7 };
    m.lathe(0, 0, 0, [[0.05, 0.56], [0, 0.44], [0.02, 0.3]], 12, felt, false);
    m.lathe(0, 0, 0, [[0.02, 0.3], [0.3, 0.27], [0.42, 0.2], [0.38, 0.02]], 12, felt, false);
    m.lathe(0, 0, 0, [[0.04, 0.308], [0.13, 0.298]], 12, { ...flat, tint: 0xd8c49c, glow: 0.7 }, false);
  });
  // What he sees by: a jar with a candle in it, on a loop. Down there one wouldn't find him otherwise.
  const jar = m.part(() => {
    m.lathe(0, -0.3, 0, [[0, 0.09], [0.02, 0.12], [0.2, 0.12], [0.24, 0.08]], 8, { ...flat, tint: 0xffd08a }, false);
    m.lathe(0, -0.07, 0, [[0, 0.1], [0.05, 0.1], [0.06, 0.01]], 8, { ...flat, tint: 0x5a4a34 }, false);
    m.bar([0, 0, 0], [0, 0.3, 0], 0.012, { ...flat, tint: 0x8a7650 }, 3);
  });
  m.place(jar, ...o);
  m.place(tube, ...o);
  m.place(hat, o[0], o[1] + 0.05, o[2]);
  const day = m.lamp(o[0], o[1] + deep - 1, o[2], 0xcdeee0, 14, 1.4),
    pool = m.zone('water', o[0], o[1] - 0.5, o[2], wide * 2 + 1, deep + 0.6, wide * 2 + 1, { color: 0x3f7a6e, clear: 0.35 });
  day.live = true;
  const candle = m.lamp(o[0], o[1] + deep, o[2], 0xffb45e, 3.4, 3.4),
    ring = new Glows();
  candle.live = true;
  ring.add(candle.at, 0xffa850, 3, 0.62);
  ring.show(m.group);
  // In the shaft the light is as it always was.
  ring.mesh.material.uniforms.uWan = { value: 0 };
  const show = (on: boolean) => {
    tube.node.visible = hat.node.visible = pool.on = on;
    day.on = on ? 1 : 0;
    if (!on) lamp(null);
  },
    lamp = (at: T.Vector3 | null) => {
      jar.node.visible = ring.mesh.visible = !!at;
      candle.on = at ? 1 : 0;
      if (!at) return;
      jar.node.position.copy(at);
      candle.at.copy(at).setY(at.y - 0.2);
      const spot = ring.mesh.geometry.getAttribute('aAt') as T.InstancedBufferAttribute;
      spot.setXYZ(0, candle.at.x, candle.at.y, candle.at.z);
      spot.needsUpdate = true;
    };
  show(false);
  return { show, lamp, deep, wide, at: (x, y, z) => r.p(o[0] + x, o[1] + y, o[2] + z), hat: hat.node };
}

/** What came out of the houses with it and is in no hurry: a barrel, a tub, a door with somebody's lamp still lit on it, and the candles from the shrine. */
function floating(k: Kit): { drift(dt: number, level: number, on: boolean): void; flames: Burn[] } {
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
  const all = [[0, -10.4, 14, 0.4], [3, -6, 11.6, 0], [2, 1.6, 10.4, 0.9], [3, -3.4, 2.6, 1], [1, 5.6, 3.4, 0], [3, 2.6, -8.6, 2], [0, 0.6, -13.4, 2], [2, 4.6, -20, 2.4], [1, 3.6, 17.4, 0], [3, 3.2, 23.6, 0.5], [0, 0.4, 31, 1.2],
    [3, -13.6, 12.4, 0.7], [3, 2.6, 15.6, 1.9], [3, 1, 20, 2.6], [3, 6.6, -3.2, 0.3], [2, 2.2, -14.6, 0.6], [3, 2.6, -25, 1.4], [2, 6.4, 27, 0.2]].map(([kind, x, z, yaw], i) => {
    const node = m.place(m.part(kinds[kind], false), x, FLOOD, z, yaw).node;
    return { node, i, at: node.position.clone(), yaw: node.rotation.y, rest: [0.39, 0.18, 0.12, 0.1][kind], kind };
  });
  // Its own clock runs down with the water: what has run aground lies still.
  let t = 0,
    shown = true;
  return {
    flames: all.filter((q) => q.kind > 1).map(({ node, kind }) => ({ at: node.position, level: () => (shown ? (kind === 2 ? 0.8 : 0.55) : 0) })),
    drift(dt, level, on) {
    if (on !== shown) for (const { node } of all) node.visible = shown = on;
    if (!level) return;
    t += dt * level;
    for (const { node, i, at, yaw, rest } of all) {
      node.position.set(at.x + Math.sin(t * 0.13 + i * 2) * 0.35, at.y - (1 - level) * (FLOOD - rest) + Math.sin(t * 1.2 + i * 1.9) * 0.03 * level, at.z + Math.cos(t * 0.11 + i) * 0.35);
      node.rotation.set(Math.sin(t * 0.9 + i) * 0.05 * level, yaw + Math.sin(t * 0.07 + i) * 0.7, Math.sin(t * 1.05 + i * 1.3) * 0.05 * level);
    }
    },
  };
}

/**
 * Where it meets a wall, a step or the leg of a lamp it froths, and the froth goes along with it. A strip a finger higher than the sheet, as wide as an arm,
 * that knows at each of its corners how far off the thing is.
 */
async function froth(r: Room, look: WaterLook, lit: T.Color): Promise<T.Mesh> {
  const { solids } = r.game,
    step = 0.3,
    [w, d] = [Math.ceil(44 / step), Math.ceil(92 / step)],
    near = new Float32Array((w + 1) * (d + 1)),
    p = new T.Vector3(),
    o = r.p(0, FLOOD + 0.012, 0),
    [ex, ez] = [r.p(1, 0, 0).sub(r.p(0, 0, 0)), r.p(0, 0, 1).sub(r.p(0, 0, 0))],
    far = 0.45,
    // Asked a little over the surface: a hearthstone or a rug that lies under it is no shore. Nor is the table one looks under.
    asked = o.y + 0.2,
    up = new T.Vector3(0, 1, 0);
  // The whole town takes 0.17 s, so a row at a time.
  for (let j = 0; j <= d; j++) {
    for (let i = 0; i <= w; i++) {
      const [x, z] = [i * step - 22, j * step - 46];
      const n = j * (w + 1) + i;
      near[n] = Math.abs(x) > half(z) ? 9 : solids.distance(p.set(o.x + ex.x * x + ez.x * z, asked, o.z + ex.z * x + ez.z * z), far);
      if (near[n] < far && solids.ray(p, up, 0.5)) near[n] = far;
    }
    await r.breath();
  }
  const verts: number[] = [],
    off: number[] = [],
    put = ([x, z, q]: number[]) => (verts.push(o.x + ex.x * x + ez.x * z, o.y, o.z + ex.z * x + ez.z * z), off.push(q / far, 0));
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
          cut.push([q[0] + (s[0] - q[0]) * k, q[1] + (s[1] - q[1]) * k, far]);
        }
      });
      for (let n = 1; n + 1 < cut.length; n++) for (const q of [cut[0], cut[n], cut[n + 1]]) put(q);
    }
  const geo = flatSheet(verts);
  geo.setAttribute('uv', new T.Float32BufferAttribute(off, 2));
  const mesh = waterSheet(geo, new T.Color(), { ...look, still: 'edge' }, lit);
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  r.m.group.add(mesh);
  return mesh;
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
