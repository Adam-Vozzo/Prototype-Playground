/** The Hoop: arrival, the embroidered map, the gate, the workbench, the wall of notions and the pattern book. */
import * as T from 'three';
import type { Rig, RigState, Species } from '../../game/types';
import type { Coat, P } from '../mason';
import { thing } from '../../game/registry';
import { giveNotion, notions } from '../../sim/notions';
import { cardOf } from '../../fauna/cards';
import { rigs } from '../../fauna/rigs';
import { glow } from '../../look/glow';
import type { Loom } from '../../game/game';
import { banner, bell, facing, floorWord, hang, hue, seam, slab, thread, use, v3, wallWord, type Yard } from './kit';
import * as plan from './plan';

const N = 32;
const brass: Coat = { tex: 'brass', tint: 0xb9a27a, uv: 1.5, cell: 3, solid: 'metal' };

export async function hub(y: Yard) {
  hoop(y);
  gate(y);
  const b = plan.bench;
  slab(y.m, b.x, 0, b.z, b.w, b.d, { h: 5 });
  seam(y.m, [b.x + b.w / 2, 0, 51], [-plan.gate.w / 2, 0, 51], 4);
  hang(y.m, [[b.x - 8.4, 0, b.z - 6], [b.x - 8.4, 0, b.z + 6]]);
  workbench(y);
  notionWall(y);
  await patternBook(y);
  y.spawns.start = { pos: v3(0, 0.1, 50.5), yaw: Math.PI };
  y.spawns.gate = y.spawns.start;
  y.spawns.bench = { pos: v3(-13.6, 0.1, 47.4), yaw: facing(-13.6, 47.4, -16.4, 51) };
}

function hoop(y: Yard) {
  const { m } = y,
    { x, z, r } = plan.hoop;
  const p = (a: number, q: number, h: number): P => [x + Math.sin(a) * q, h, z + Math.cos(a) * q];
  const wood: Coat = { tex: 'plank', tint: 0xa8957f, uv: 3, cell: 3, solid: 'wood', foot: 0.35 };
  const inner = r - 1.05;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2,
      b = ((i + 1) / N) * Math.PI * 2;
    // The cloth, stretched flat, with the map on it.
    const uv = (q: P): [number, number] => [0.5 + (q[0] - x) / (inner * 2), 0.5 - (q[2] - z) / (inner * 2)];
    for (const [q0, q1] of [[0, 4], [4, 8], [8, inner]]) {
      const c: P[] = [p(a, q1, 0), p(b, q1, 0), p(b, q0, 0), p(a, q0, 0)];
      m.quad(c[0], c[1], c[2], c[3], { tex: 'sm-map', solid: 'cloth', cell: 4 }, c.map(uv));
      m.quad(...([p(b, q1, -0.12), p(a, q1, -0.12), p(a, q0, -0.12), p(b, q0, -0.12)] as [P, P, P, P]), { tex: 'cloth', tint: 0x7c7480, uv: 1.5, cell: 6 });
    }
    // Two rings that pinch it: an inner one you can see, an outer one that does the work.
    const band = (q0: number, q1: number, lo: number, hi: number, coat: Coat) => {
      m.quad(p(a, q1, lo), p(b, q1, lo), p(b, q1, hi), p(a, q1, hi), coat);
      m.quad(p(b, q0, lo), p(a, q0, lo), p(a, q0, hi), p(b, q0, hi), coat);
      m.quad(p(a, q1, hi), p(b, q1, hi), p(b, q0, hi), p(a, q0, hi), { ...coat, foot: 0 });
      m.quad(p(b, q1, lo), p(a, q1, lo), p(a, q0, lo), p(b, q0, lo), { ...coat, tint: 0x5a5058 });
    };
    band(inner, inner + 0.32, -0.7, 0.16, { ...wood, tint: 0xbfae98 });
    band(inner + 0.36, r, -1.1, 0.24, wood);
  }
  // The clamp, big enough to live in.
  m.at(x, 0, z, 0.86, () => {
    for (const s of [-1, 1]) m.box(s * 0.75, -0.9, r + 0.5, 0.7, 1.9, 1.5, brass);
    m.bar([-2.1, 0.45, r + 0.65], [2.3, 0.45, r + 0.65], 0.2, { ...brass, tint: 0x9a8a72 }, 8);
    m.bar([2.3, 0.45, r + 0.65], [2.75, 0.45, r + 0.65], 0.62, brass, 6);
    m.box(3.1, 0.35, r + 0.65, 0.5, 0.2, 1.7, brass);
  });
  // Every sampler has a wrong side. Loose ends, all the way down.
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      q = 1.5 + ((i * 3.7) % 9.5);
    m.card(x + Math.sin(a) * q, -7.5 - (i % 3) * 1.6, z + Math.cos(a) * q, 3.2, 7.4 + (i % 3) * 1.6, a, { tex: 'threads', tint: [hue.ox, hue.patina, 0x6f6888, 0x4a4456][i % 4], cell: 9 });
  }
  hang(m, [1.75, 2.6, 3.7, 4.55].map((k) => p(k, r - 0.35, 0.24)));
  floorWord(m, 'YOU', x, 0.004, z + 1.6, 0.55, Math.PI, hue.ox);
  // Seams to the neighbours, each with a small sampler to say where it goes.
  seam(m, [0, 0, 47.4], [0, 0, 46.6], 5);
  seam(m, [-12.7, 0, 33], [-23.3, 0, 32], 3.6);
  seam(m, [0, 0, 21.3], [0, 0, plan.cross.z + plan.cross.outer], 3.6);
  seam(m, [12.7, 0, 32], [21, 0, 32], 3.6);
  const post = (id: string, a: number) => {
    const q = p(a, r - 0.55, 0.24);
    banner(m, id, q[0], 1.7, q[2], 1.5, facing(q[0], q[2], 0, 47), 1.5);
  };
  post('running', -Math.PI / 2 - 0.27);
  post('ladder', -Math.PI / 2 - 0.62);
  post('cross', Math.PI + 0.26);
  post('knot', Math.PI - 0.26);
  post('chain', Math.PI / 2 + 0.72);
  post('terrarium', Math.PI / 2 + 0.36);
}

function gate(y: Yard) {
  const { m } = y,
    g = plan.gate;
  slab(m, g.x, 0, g.z, g.w, g.d, { h: 5 });
  hang(m, [[-6.4, 0, 56.4], [6.4, 0, 56.4]]);
  const stone: Coat = { tex: 'sm-wall', tint: 0xb4adba, uv: 8, cell: 3, foot: 0.45 };
  m.at(0, 0, 55.6, Math.PI, () => {
    m.arch(0, 0, 0, 11, 9.5, 4.2, 5.6, 1.8, stone, 8);
    // Voussoirs and a stitched lintel, so it is a door and not a hole.
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI,
        c = Math.cos(a) * 2.38,
        s = 3.5 + Math.sin(a) * 2.38;
      m.with(new T.Matrix4().makeRotationZ(a - Math.PI / 2).setPosition(c, s, 0.95), () => m.box(0, -0.35, 0, 0.62, 0.9, 0.34, { tex: 'stone', tint: 0xd8cfc6, uv: 3, cell: 2, solid: false }, 'n'));
    }
    m.box(0, 9.5, 0, 12, 0.7, 2.6, { ...stone, tint: 0xc9c2cc });
    const door: Coat = { tex: 'verdigris', tint: 0x7fa598, uv: 2, cell: 1.6, solid: 'metal' };
    // One leaf shut, one standing open on Selvage's light.
    m.box(-1.05, 0, -0.3, 2.05, 5.55, 0.16, door);
    m.at(2.05, 0, -0.35, -1.15, () => m.box(-1.02, 0, 0, 2.04, 5.55, 0.16, door));
    for (const h of [1, 2.7, 4.3]) m.box(-1.05, h, -0.18, 2.0, 0.16, 0.12, { ...door, tex: 'iron', tint: 0x5a5463 });
    m.quad([-2.1, 0, -0.85], [2.1, 0, -0.85], [2.1, 5.6, -0.85], [-2.1, 5.6, -0.85], { tint: 0xe9c48c, glow: 1, cell: 3, solid: 'stone' });
    wallWord(m, 'SELVAGE', 0, 7.1, 0.92, 0.7, 0, hue.ox);
  });
  m.lamp(0.8, 2.6, 53.8, 0xffb469, 11, 1.5);
  m.group.add(glow(v3(0.9, 2.6, 54.9), 0xffc27a, 5.5, 0.7));
  use(y, v3(0.7, 0, 54.4), 'Go back to Selvage', 2.4, (g) => void g.go('selvage', 'gate'), {
    scan: () => ({
      id: 'sampler-gate',
      title: 'The Half-Open Gate',
      sort: 'DOOR · TO SELVAGE',
      tone: 'use',
      text: 'One leaf has been shut so long that moss has hinged it. The other is never shut. The light coming through is supper light, at every hour.',
    }),
  });
}

function workbench(y: Yard) {
  const { m, game } = y,
    [x, z] = [-16.6, 51.6];
  const wood: Coat = { tex: 'plank', tint: 0x9a7f68, uv: 2, cell: 1.5, solid: 'wood', foot: 0.3 };
  m.box(x, 0.78, z, 4.6, 0.16, 1.7, wood);
  for (const a of [-2, 2]) for (const b of [-0.65, 0.65]) m.box(x + a, 0, z + b, 0.2, 0.78, 0.2, wood, 'b');
  m.box(x, 0.2, z, 4.1, 0.1, 1.3, wood);
  // On it: the numbers. A row of brass thumb-wheels in a long box, one for each thing that can be different.
  m.box(x - 0.2, 0.94, z - 0.25, 3, 0.42, 0.7, { tex: 'iron', tint: 0x77707f, uv: 2, cell: 2, solid: 'metal' });
  for (let i = 0; i < 9; i++) {
    const a = x - 1.45 + i * 0.31;
    m.bar([a, 1.36, z + 0.02], [a, 1.36, z + 0.12], 0.12, brass, 8);
    m.box(a, 1.36, z - 0.32, 0.05, 0.12 + ((i * 7) % 5) * 0.05, 0.05, { tint: hue.ox, solid: false }, 'b');
  }
  m.lathe(x + 1.8, 0.94, z - 0.3, [[0, 0.16], [0.07, 0.16], [0.09, 0.09], [0.5, 0.09], [0.52, 0.16], [0.6, 0.16]], 8, { tex: 'plank', tint: 0xb08a60, uv: 1, solid: false });
  m.lathe(x + 1.8, 1.04, z - 0.3, [[0, 0.13], [0.2, 0.15], [0.4, 0.13]], 8, { tex: 'sm-twist', tint: hue.patina, uv: 0.4, solid: false }, false);
  m.box(x + 1.05, 0.94, z + 0.4, 1.1, 0.03, 0.75, { tex: 'cloth', tint: 0xd8cdb8, uv: 1.5, solid: false });
  // Awning on four needles.
  for (const a of [-3.2, 3.2]) for (const b of [-2, 2]) m.bar([x + a, 0, z + b], [x + a * 0.96, 3.7 + (b < 0 ? 0.5 : 0), z + b * 0.96], 0.1, { tex: 'sm-steel', tint: 0xa8a4b4, uv: 3, cell: 2, solid: 'metal' }, 6, 0.07);
  m.quad([x - 3.4, 3.62, z + 2.5], [x + 3.4, 3.62, z + 2.5], [x + 3.4, 4.25, z - 2.3], [x - 3.4, 4.25, z - 2.3], { tex: 'awning', tint: 0xb9a9b0, uv: 2, solid: 'cloth', cell: 2 });
  m.quad([x - 3.4, 4.2, z - 2.3], [x + 3.4, 4.2, z - 2.3], [x + 3.4, 3.56, z + 2.5], [x - 3.4, 3.56, z + 2.5], { tex: 'awning', tint: 0x8d7f8a, uv: 2, solid: 'cloth', cell: 2 });
  m.quad([x - 3.4, 3.2, z + 2.5], [x + 3.4, 3.2, z + 2.5], [x + 3.4, 3.62, z + 2.5], [x - 3.4, 3.62, z + 2.5], { tex: 'fringe', tint: 0xb06a62, uv: 0.5, solid: false, double: true });
  m.zone('shelter', x, 0, z, 6.4, 3.8, 4.4);
  m.lamp(x + 0.4, 3, z, 0xffcf92, 7, 1.3);
  m.bar([x + 0.4, 3.9, z], [x + 0.4, 3.2, z], 0.025, { tint: hue.ink, solid: false }, 3);
  m.lathe(x + 0.4, 2.85, z, [[0, 0.1], [0.12, 0.17], [0.28, 0.12], [0.34, 0.04]], 8, { tint: 0xffdca0, glow: 1, solid: false });
  m.group.add(glow(v3(x + 0.4, 3, z), 0xffc27a, 2.6, 0.7));
  use(y, v3(x, 0, z + 0.9), 'Sit down at the workbench', 2.2, () => {
    game.sound.play('ui-open', v3(x, 1, z));
    game.ui.bench?.();
  }, {
    height: 1.4,
    scan: () => ({
      id: 'sampler-bench',
      title: 'The Workbench',
      sort: 'MECHANISM · ADJUSTS',
      tone: 'use',
      text: 'Each brass wheel is a number: how hard the floor pulls, how far a dash goes, how well things hear. Someone has filed a notch at the settings they liked. The notch for gravity is worn right through.',
    }),
  });
  banner(m, 'bench', -25.6, 2.6, 56.2, 4.4, facing(-25.6, 56.2, 0, 40), 2.6);
}

/** Ten small goods on hooks. The wall lends them; the bell, or the gate, gives them back. */
function notionWall(y: Yard) {
  const { m, game } = y,
    [x, z] = [-17, 57.1];
  const lent = 'lent.';
  const back = () => {
    let n = 0;
    for (const id of Object.keys(notions)) {
      const k = game.save.flags[lent + id] ?? 0;
      if (k > 0) giveNotion(game, id, -Math.min(k, game.save.notions[id] ?? 0), true);
      n += k;
      delete game.save.flags[lent + id];
    }
    return n;
  };
  if (game.player) back(); // left over from a visit that ended with the tab
  y.off.push(back);
  const long = 12.4;
  m.box(x, 0.5, z, long, 3.2, 0.24, { tex: 'cork', tint: 0xd8bc9c, uv: 1.5, cell: 1.6, solid: 'cork' });
  for (const [a, b, w, h] of [[0, 3.7, long + 0.5, 0.22], [0, 0.3, long + 0.5, 0.22]]) m.box(x + a, b, z, w, h, 0.36, { tex: 'plank', tint: hue.timber, uv: 3, cell: 3, solid: 'wood' });
  for (const s of [-1, 0, 1]) m.box(x + s * (long / 2 + 0.1), 0, z, 0.22, 4, 0.38, { tex: 'plank', tint: hue.timber, uv: 3, cell: 3, solid: 'wood' }, 'b');
  const ids = Object.keys(wares);
  ids.forEach((id, i) => {
    const px = x + long / 2 - 0.95 - (i % 5) * 2.6 - (i >= 5 ? 0.3 : 0),
      py = i < 5 ? 2.35 : 0.95,
      it = notions[id];
    m.at(px, py, z - 0.13, Math.PI, () => {
      m.quad([-0.62, -0.14, 0.01], [0.62, -0.14, 0.01], [0.62, 1.1, 0.01], [-0.62, 1.1, 0.01], { tex: 'cloth', tint: 0xded4c2, uv: 1.5, solid: false, cell: 2 });
      m.bar([0, 0.98, 0], [0, 0.98, 0.2], 0.03, { ...brass, solid: false }, 5);
      wares[id]?.(y, it.tint);
    });
    use(y, v3(px, py - 0.75, z - 0.5), `Try on a ${it.name}`, 1.15, () => {
      game.save.flags[lent + id] = (game.save.flags[lent + id] ?? 0) + 1;
      giveNotion(game, id, 1);
    }, { height: 1.5, radius: 0.35, scan: () => ({ id: 'notion-' + id, title: it.name, sort: 'NOTION · LENT, NOT GIVEN', tone: 'use', text: it.text, facts: [it.effect, `Worn ${it.worn}`] }) });
  });
  m.box(x, 3.95, z, long + 0.3, 0.62, 0.16, { tex: 'cloth', tint: 0xded4c2, uv: 1.5, cell: 2, solid: false });
  wallWord(m, 'TRY ON', x + 4.6, 4.09, z - 0.09, 0.34, Math.PI, hue.ox);
  wallWord(m, 'THE WALL LENDS', x + 0.6, 4.09, z - 0.09, 0.34, Math.PI);
  wallWord(m, 'GIVE BACK', x - 4.4, 4.09, z - 0.09, 0.34, Math.PI, hue.ox);
  m.lamp(x, 3.4, z - 2.2, 0xffd6a0, 7.5, 0.8);
  // Give-back bell: a small one on a bracket at the end of the wall.
  const bx = x - long / 2 - 0.9;
  m.box(bx, 0, z - 0.2, 0.18, 2.4, 0.18, { tex: 'plank', tint: hue.timber, uv: 2, solid: 'wood' }, 'b');
  m.box(bx, 2.25, z - 0.55, 0.14, 0.14, 0.9, { tex: 'plank', tint: hue.timber, uv: 2, solid: 'wood' });
  bell(y, v3(bx, 2.25, z - 0.85), { id: 'sampler-giveback', size: 1, pitch: 0.85, drop: 0.12 }, () => {
    const n = back();
    game.ui.toast(n ? `${n === 1 ? 'One notion goes' : `${n} notions go`} back on the wall.` : 'Nothing on you belongs to the wall.');
  });
}
const wares: Record<string, (y: Yard, tint: number) => void> = {
  thimble: ({ m }, tint) => m.lathe(0, 0.28, 0.24, [[0, 0.26], [0.05, 0.27], [0.08, 0.23], [0.42, 0.19], [0.52, 0.1]], 9, { tex: 'brass', tint, uv: 0.8, solid: false }),
  button: ({ m }, tint) => {
    disc(m, 0, 0.5, 0.08, 0.36, 0.09, 10, { tex: 'plank', tint, uv: 1 });
    for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) m.box(a, 0.46 + b, 0.18, 0.08, 0.08, 0.01, { tint: 0x1d1924, solid: false });
  },
  eyelet: ({ m }, tint) => {
    const pts = Array.from({ length: 13 }, (_, i) => v3(Math.sin((i / 12) * Math.PI * 2) * 0.27, 0.48 + Math.cos((i / 12) * Math.PI * 2) * 0.27, 0.12));
    thread(m, pts, 0.08, { tex: 'brass', tint }, 5);
  },
  bodkin: ({ m }, tint) => {
    m.bar([-0.42, 0.1, 0.1], [0.34, 0.8, 0.1], 0.015, { tex: 'sm-steel', tint, solid: false }, 5, 0.05);
    m.bar([0.34, 0.8, 0.1], [0.44, 0.89, 0.1], 0.08, { tex: 'sm-steel', tint, solid: false }, 5, 0.05);
  },
  bobbin: ({ m }, tint) => {
    m.lathe(0, 0.1, 0.26, [[0, 0.25], [0.08, 0.25], [0.1, 0.12], [0.62, 0.12], [0.64, 0.25], [0.72, 0.25]], 9, { tex: 'plank', tint, uv: 1, solid: false });
    m.lathe(0, 0.22, 0.26, [[0, 0.2], [0.24, 0.27], [0.48, 0.2]], 9, { tex: 'sm-twist', tint: hue.dye, uv: 0.4, solid: false }, false);
  },
  felt: ({ m }, tint) => {
    for (const s of [-1, 1])
      m.with(new T.Matrix4().makeRotationZ(s * 0.12).setPosition(s * 0.2, 0.16, 0.06), () =>
        m.poly([[-0.09, 0, 0], [0.09, 0, 0], [0.12, 0.2, 0], [0.09, 0.38, 0], [0.13, 0.58, 0], [0.05, 0.72, 0], [-0.06, 0.72, 0], [-0.13, 0.56, 0], [-0.09, 0.38, 0], [-0.11, 0.2, 0]], { tex: 'cloth', tint, uv: 1, solid: false, double: true }),
      );
  },
  wax: ({ m }, tint) => {
    m.box(0, 0.26, 0.18, 0.62, 0.42, 0.24, { tex: 'bone', tint, uv: 1, solid: false });
    for (const a of [-0.18, 0, 0.18]) m.box(a, 0.26, 0.31, 0.03, 0.42, 0.01, { tint: 0x7c5a30, solid: false });
  },
  chalk: ({ m }, tint) => m.poly([[-0.34, 0.18, 0.1], [0.34, 0.18, 0.1], [0, 0.8, 0.1]], { tex: 'cloth', tint, uv: 1, solid: false, double: true }),
  pinch: ({ m }) => {
    disc(m, 0, 0.46, 0.05, 0.3, 0.2, 10, { tex: 'iron', tint: 0xb04a50, uv: 1 });
    disc(m, 0, 0.46, 0.25, 0.22, 0.03, 10, { tex: 'brass', tint: 0xc8b080, uv: 1 });
  },
  fate: ({ m }, tint) => {
    const pts = Array.from({ length: 41 }, (_, i) => v3(Math.sin(i * 0.47) * (0.2 + 0.05 * Math.sin(i * 1.3)), 0.48 + Math.cos(i * 0.47) * (0.24 + 0.04 * Math.cos(i * 0.9)), 0.1 + i * 0.004));
    thread(m, pts, 0.025, { tex: 'sm-twist', tint, glow: 0.4 }, 4);
  },
  'button-eye': ({ m }, tint) => {
    disc(m, 0, 0.48, 0.06, 0.32, 0.14, 10, { tint });
    m.box(-0.1, 0.58, 0.21, 0.1, 0.08, 0.01, { tint: 0xf0eadc, glow: 0.6, solid: false });
  },
};
/** A round thing facing +z. */
function disc(m: Yard['m'], x: number, y: number, z: number, r: number, d: number, n: number, coat: Coat) {
  const p = (i: number, k: number, q = r): P => [x + Math.sin((i / n) * Math.PI * 2) * q, y + Math.cos((i / n) * Math.PI * 2) * q, z + k];
  const c = { solid: false as const, ...coat };
  for (let i = 0; i < n; i++) m.quad(p(i, 0), p(i + 1, 0), p(i + 1, d), p(i, d), c);
  m.poly(Array.from({ length: n }, (_, i) => p(n - i, d)), c);
}

/** A live pattern of each species, standing in its own small light and paying you no attention. */
async function patternBook(y: Yard) {
  const { m } = y;
  const row: [Species, number, number, number, number][] = [
    ['nib', -11.6, 55.6, 1.1, 0.9],
    ['snips', -20.8, 47.4, 1.3, 1.1],
    ['shuttlejaw', -24.4, 48.4, 2.7, 0.5],
    ['beadle', -24.9, 52.4, 1.9, 0.4],
  ];
  for (const [who, x, z, w, h] of row) {
    const yaw = facing(x, z, -14, 48);
    m.at(x, 0, z, yaw, () => {
      m.box(0, 0, 0, w, h, w, { tex: 'sm-wall', tint: 0xcfc8d0, uv: 8, cell: 2, foot: 0.4 });
      m.box(0, h, 0, w + 0.2, 0.1, w + 0.2, { tex: 'bone', tint: hue.bone, uv: 2, cell: 3 });
      m.box(0, h * 0.35, w / 2 + 0.03, Math.min(1, w * 0.7), 0.3, 0.05, { tex: 'brass', tint: 0xb9a27a, uv: 1, solid: false });
      wallWord(m, who.toUpperCase(), 0, h * 0.35 + 0.07, w / 2 + 0.05, 0.15, 0);
    });
    await specimen(y, who, v3(x, h + 0.1, z), yaw);
  }
  // The Heddle has a slab to itself, and reads the notion wall over the top.
  slab(m, -21, 0.6, 62.2, 6.4, 6, { h: 3 });
  hang(m, [[-23.8, 0.6, 64.8], [-18.2, 0.6, 64.8]]);
  await specimen(y, 'heddle', v3(-21, 0.6, 62), Math.PI + 0.25);
}
async function specimen(y: Yard, who: Species, at: T.Vector3, yaw: number) {
  // A model that won't load leaves an empty plinth, not an empty yard.
  const rig: Rig | null = await rigs[who]().catch((e) => (console.warn('underloom: no pattern for', who, e), null));
  if (!rig) return;
  const up = v3(0, 1, 0),
    still = v3(0, 0, 0),
    mid = at.clone().setY(at.y + rig.size.height * 0.6);
  const s: RigState = { dt: 0, time: 0, pos: at, vel: still, yaw, up, grounded: true, act: 'idle', actPhase: 0, actTime: 0, look: null, mood: 0, dead: false, carrying: false };
  const e = y.game.things.add({
    ...thing('specimen', rig.node, [], at),
    radius: Math.min(1, rig.size.radius),
    height: rig.size.height,
    yaw,
    skin: rig.skin,
    scan: () => cardOf(who),
    update(dt) {
      rig.node.rotation.y = yaw;
      if (!rig.node.visible) return;
      s.dt = dt;
      s.time = y.game.time;
      s.actTime += dt;
      s.actPhase = (s.actTime / 4) % 1;
      const p = y.game.player.pos;
      s.look = p.distanceToSquared(at) < 30 ? p : null;
      rig.skin.light((y.game as Loom).light, mid, dt);
      rig.update(s);
    },
    dispose: () => rig.dispose(),
  });
  y.small.push(e);
}
