/** The bigger things you stop at: the sleeping bell and the commission board. */
import * as T from 'three';
import type { Entity, Game, V3 } from '../../game/types';
import type { Loom } from '../../game/game';
import type { Zone } from '../../game/solids';
import { Skin } from '../../look/materials';
import { chemistry } from '../elements';
import { commission, commissionState, onBoard, payCommission, progress, rewardOf, SLIPS, takeCommission, waiting } from '../commissions';
import { rest } from '../rest';
import { set } from '../../people/talk';
import { card, dress, goods } from './base';
import { shape, type Finish, type P } from './carve';
import { building, solidFor } from './fixed';

const p = new T.Vector3(),
  q = new T.Vector3(),
  ink = new T.Color(),
  bone = new T.Color(0xffe6bc);

/* ---- the sleeping bell ---- */
const SIDES = 14;
/** Where the hero lies, and where they stand when they climb out, for a bell at `at` facing `yaw`. */
export interface Den extends Entity {
  bed: V3;
  step: V3;
}
export function shelter(game: Game, at: V3, yaw = 0, id = 'shelter'): Den {
  const skin = new Skin();
  const door: Finish = { tile: 'iron', tint: 0xd9cdae };
  const plate: Finish = { tile: 'plates', tint: 0x7d9c8d };
  const rows: [number, number, Finish?, number?][] = [
    [0.12, 1.5, plate, 0.62],
    [0.75, 1.53, plate, 0.95],
    [1.78, 1.46, plate, 1],
  ];
  const cap: [number, number, Finish?, number?][] = [
    [1.78, 1.46, plate, 1],
    [2.45, 1.27, plate, 1],
    [2.95, 0.86, plate, 1.04],
    [3.2, 0.36, plate, 1.06],
  ];
  const s = shape('shelter', (c) => {
    const iron: Finish = { tile: 'iron', tint: 0x5c5650 },
      felt: Finish = { tile: 'sack', tint: 0x7a5548 };
    // Wall, with two sides of the fourteen left out for a door.
    c.lathe(0, 0, 0, rows, SIDES, plate, { from: 1, to: SIDES - 1, wrap: 3, caps: false });
    c.lathe(0, 0, 0, cap, SIDES, plate, { wrap: 3, caps: false });
    c.disc(0, 3.2, 0, 0.36, SIDES, plate);
    // Lining: quilted felt, a hand's width in.
    c.lathe(0, 0, 0, [[0.1, 1.42, felt, 0.5], [0.9, 1.44, felt, 0.62], [1.78, 1.36, felt, 0.5], [2.4, 1.15, felt, 0.32], [2.9, 0.75, felt, 0.2]], SIDES, felt, { from: 1, to: SIDES - 1, wrap: 6, caps: false });
    // The mouth of the bell: a cast lip, and a bone-white band. White round things mean safe.
    c.lathe(0, 0, 0, [[0, 1.52], [0.05, 1.68], [0.16, 1.66], [0.24, 1.53]], SIDES, iron, { from: 1, to: SIDES - 1, wrap: 4, caps: false });
    c.lathe(0, 0, 0, [[1.8, 1.475], [1.83, 1.535], [1.99, 1.485], [2.02, 1.42]], SIDES, door, { wrap: 5, caps: false });
    c.lathe(0, 0, 0, [[2.93, 0.9], [2.96, 0.95], [3.05, 0.84], [3.07, 0.74]], SIDES, door, { wrap: 3, caps: false });
    // Door frame, standing proud, with a sill to step over.
    const a = (Math.PI * 2) / SIDES,
      jamb = (k: number, y: number, r: number): P => [Math.sin(a * k) * r, y, Math.cos(a * k) * r];
    for (const k of [-1, 1]) {
      c.bar(jamb(k, 0, 1.55), jamb(k, 1.8, 1.5), 0.075, door, 6);
      c.lathe(...jamb(k, 1.83, 1.52), [[-0.09, 0.05], [0, 0.11], [0.09, 0.05]], 7, iron);
    }
    c.bar(jamb(-1, 0.05, 1.55), jamb(1, 0.05, 1.55), 0.07, iron, 5);
    c.bar(jamb(-1, 1.84, 1.52), jamb(1, 1.84, 1.52), 0.07, door, 6);
    // Ports, seven round the shoulder with one blanked off.
    for (let i = 0; i < 7; i++) {
      const y = 2.22,
        t = ((i + 0.5) / 7) * Math.PI * 2;
      c.at(Math.sin(t) * 1.32, y, Math.cos(t) * 1.32, -0.27, t, 0, () => {
        c.at(0, 0, 0.02, Math.PI / 2, 0, 0, () => c.lathe(0, 0, 0, [[0, 0.17], [0.05, 0.165], [0.05, 0.12]], 9, iron, { caps: false }));
        if (i === 4) c.at(0, 0, 0.05, Math.PI / 2, 0, 0, () => c.disc(0, 0, 0, 0.13, 9, plate));
        else c.at(0, 0, 0.045, Math.PI / 2, 0, 0, () => c.disc(0, 0, 0, 0.125, 9, { tile: 'port', glow: true }));
      });
    }
    // Crown: a lifting eye big enough to put your head through.
    c.lathe(0, 3.2, 0, [[0, 0.3], [0.08, 0.34], [0.16, 0.2], [0.3, 0.16]], 8, iron);
    c.hoop(0, 3.72, 0, 0.24, 0.06, 9, iron);
    // Four feet, because the ground was never level.
    for (let i = 0; i < 4; i++) {
      const t = (i / 4) * Math.PI * 2 + Math.PI / 4;
      c.at(Math.sin(t) * 1.62, 0, Math.cos(t) * 1.62, 0, t, 0, () => c.box(0, 0, 0, 0.34, 0.14, 0.3, iron, {}, 0.7));
    }
    // Inside: floor, a nest of quilt, a bolster, somebody's hook with nothing on it.
    c.disc(0, 0.06, 0, 1.44, SIDES, { tile: 'crateLid', tint: 0x8a735a, fit: true });
    c.at(0, 0.06, -0.42, 0, 0.2, 0, () => {
      c.box(0, 0, 0, 1.75, 0.2, 1.1, { tile: 'sack', tint: 0xa89878 }, {}, 0.94);
      c.box(0.12, 0.2, 0.06, 1.5, 0.09, 1.0, { tile: 'quilt', tint: 0xffffff, fit: true }, {}, 0.9);
      c.at(-0.66, 0.24, -0.05, 0, 0, 0.12, () => c.box(0, 0, 0, 0.34, 0.17, 0.8, { tile: 'sack', tint: 0xded3b8 }, {}, 0.72));
      c.at(0.55, 0.28, 0.2, 0.1, 0.5, -0.16, () => c.box(0, 0, 0, 0.5, 0.1, 0.7, { tile: 'quilt', tint: 0xc9b8a0, part: [0.2, 0.1, 0.6, 0.8], fit: true }, {}, 0.86));
    });
    // Lamp under the crown.
    c.bar([0, 2.95, 0], [0, 2.52, 0], 0.012, iron, 4);
    c.lathe(0, 2.32, 0, [[0, 0.05], [0.04, 0.11], [0.15, 0.12], [0.21, 0.05]], 7, { tile: 'pane', glow: true, part: [0.2, 0.05, 0.6, 0.4] });
    c.shade((x, y, z) => (Math.hypot(x, z) > 1.46 ? 0.62 + 0.38 * Math.min(1, y / 1) : 1));
  });
  const node = dress(s, skin);
  const e = goods(game, 'shelter', node, skin, at, { yaw, id }, ['prop', 'shelter', 'interact']) as unknown as Den;
  e.radius = 1.6;
  e.height = 3.4;
  e.matter = undefined;
  const fwd = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  e.bed = at.clone().addScaledVector(fwd, 0.15).setY(at.y + 0.1);
  e.step = at.clone().addScaledVector(fwd, 2.5).setY(at.y + 0.1);
  // Collision: the same walls, coarser, with the doorway open.
  const pos: number[] = [],
    ring = (r: number, i: number, y: number): P => [r * Math.sin((i / SIDES) * Math.PI * 2), y, r * Math.cos((i / SIDES) * Math.PI * 2)];
  const face = (a: P, b: P, c: P, d: P) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < SIDES; i++) {
    const wall = i > 0 && i < SIDES - 1;
    for (const r of [1.56, 1.4]) {
      if (wall) face(ring(r, i, 0), ring(r, i + 1, 0), ring(r - 0.04, i + 1, 1.8), ring(r - 0.04, i, 1.8));
      face(ring(r - 0.04, i, 1.8), ring(r - 0.04, i + 1, 1.8), ring(r - 0.28, i + 1, 2.5), ring(r - 0.28, i, 2.5));
    }
    face(ring(1.36, i + 1, 1.8), ring(1.52, i + 1, 1.8), ring(1.52, i, 1.8), ring(1.36, i, 1.8));
    face(ring(1.28, i, 2.5), ring(1.28, i + 1, 2.5), ring(0.3, i + 1, 3.25), ring(0.3, i, 3.25));
    face(ring(0.3, i, 3.25), ring(0.3, i + 1, 3.25), [0, 3.5, 0], [0, 3.5, 0]);
    face([0, 0.06, 0], ring(1.42, i, 0.06), ring(1.42, i + 1, 0.06), [0, 0.06, 0]);
  }
  for (const i of [1, SIDES - 1]) face(ring(1.4, i, 0), ring(1.56, i, 0), ring(1.52, i, 1.8), ring(1.36, i, 1.8));
  const off = solidFor(game, e, node, new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pos, 3)));
  const zone: Zone = { kind: 'shelter', box: new T.Box3(p.set(at.x - 1.05, at.y - 0.2, at.z - 1.05).clone(), q.set(at.x + 1.05, at.y + 2.4, at.z + 1.05).clone()), on: true, id };
  game.solids.zones.push(zone);
  const light = (game as Loom).light,
    hearth = p.copy(at).setY(at.y + 2.1).addScaledVector(fwd, 0.4).clone();
  if (building(game)) light.lamp(hearth, 0xffcf90, 7, 0.7).on = 0;
  const lamp = Object.assign(light.lamp(hearth, 0xffcf90, 6, 0.8), { live: true });
  e.interact = {
    get label() {
      return game.player.food >= game.player.foodSleep ? `Sleep (${game.player.foodSleep} food)` : 'Sleep hungry';
    },
    radius: 1.7,
    use: (g) => void rest(g, e.bed, { id, yaw, out: e.step }),
  };
  e.scan = () =>
    card('shelter', "Diver's Bell", 'REFUGE', 'lore', 'Bell-divers worked the drowned storeys out of these, four to a bell, three to come home. It has kept out worse than weather. The quilt is dry.', [
      `Sleep: ${game.player.foodSleep} food`,
      'Safe from: the Beat',
      'Fits: one, and somebody small',
    ]);
  const t0 = Math.random() * 9;
  e.update = (dt, g) => {
    const s = chemistry(g).strokes,
      f = 0.94 + 0.06 * Math.sin(g.time * 7 + t0);
    lamp.power = 0.8 * f;
    s.card(hearth, 2.6, 'halo', 0, bone, 0.34 * f, 1);
    // The cable that would lift it, if anyone still wound the other end.
    ink.setHex(0x3a342e);
    s.line(p.set(at.x, at.y + 3.95, at.z), q.set(at.x, at.y + 70, at.z), 0.2, 'thread', 0, ink, 1, 0);
    skin.light(light, p.set(at.x + fwd.x * 1.9, at.y + 1.6, at.z + fwd.z * 1.9), dt);
  };
  e.dispose = () => {
    off();
    const i = light.lamps.indexOf(lamp);
    if (i >= 0) light.lamps.splice(i, 1);
    game.solids.zones = game.solids.zones.filter((z) => z !== zone);
    skin.dispose();
  };
  return game.things.add(e);
}

/* ---- the board ---- */
/** The slips still pinned up are the jobs still wanted. */
export function board(game: Game, at: V3, yaw = 0): Entity {
  const skin = new Skin();
  const panel = dress(
    shape('board', (c) => {
      const wood: Finish = { tile: 'wood', tint: 0x85694c },
        dark: Finish = { tile: 'wood', tint: 0x5f4b3a },
        iron: Finish = { tile: 'iron', tint: 0x5c5650 };
      for (const s of [-1, 1]) {
        c.bar([s * 0.98, 0, 0], [s * 0.93, 2.12, -0.02], 0.075, dark, 5, 0.06);
        c.box(s * 0.98, 0, 0.02, 0.24, 0.12, 0.5, dark, {}, 0.7);
        c.bar([s * 0.97, 0.55, 0], [s * 0.6, 0.86, 0], 0.035, dark, 4);
      }
      c.box(0, 0.8, 0, 1.86, 1.08, 0.07, wood, { s: { tile: 'crateLid', tint: 0x8f7658, fit: true }, n: { tile: 'crateLid', tint: 0x6f5b46, fit: true } });
      for (const y of [0.78, 1.86]) c.box(0, y, 0.02, 1.98, 0.075, 0.11, dark);
      // A little roof with a sag in it.
      for (let i = 0; i < 4; i++) {
        const x0 = -1.16 + i * 0.58,
          y = (k: number) => 2.18 - Math.sin((k / 4) * Math.PI) * 0.06;
        c.quad([x0, y(i) - 0.16, 0.36], [x0 + 0.58, y(i + 1) - 0.16, 0.36], [x0 + 0.58, y(i + 1) + 0.12, -0.02], [x0, y(i) + 0.12, -0.02], { tile: 'plates', tint: 0x6b8b7e, part: [0, 0.5, 0.5, 0.25] });
        c.quad([x0 + 0.58, y(i + 1) - 0.12, -0.3], [x0, y(i) - 0.12, -0.3], [x0, y(i) + 0.12, -0.02], [x0 + 0.58, y(i + 1) + 0.12, -0.02], { tile: 'plates', tint: 0x5b776c, part: [0.5, 0.5, 0.5, 0.25] });
        c.quad([x0 + 0.58, y(i + 1) - 0.18, 0.35], [x0, y(i) - 0.18, 0.35], [x0, y(i) + 0.08, -0.02], [x0 + 0.58, y(i + 1) + 0.08, -0.02], dark);
      }
      // Old corners of old slips, left under old pins.
      for (const [x, y] of [[-0.74, 1.72], [-0.1, 1.76], [0.36, 0.97], [0.78, 1.7], [-0.5, 0.93], [0.1, 1.02]]) {
        c.at(x, y, 0.045, 0, 0, x * 1.7, () => c.quad([-0.03, -0.05, 0], [0.05, -0.02, 0.004], [0.04, 0.03, 0], [-0.04, 0.03, 0], { tile: 'notes', part: [0, 0.4, 0.2, 0.1] }));
        c.box(x, y, 0.05, 0.016, 0.016, 0.03, iron);
      }
      c.shade((_x, y) => 0.66 + 0.34 * Math.min(1, y / 0.9));
    }),
    skin,
  );
  const spots: P[] = [
    [-0.6, 1.4, 0.055],
    [-0.13, 1.22, 0.06],
    [0.33, 1.45, 0.055],
    [0.7, 1.18, 0.06],
  ];
  // Four hands, and the same four again when those have been taken down.
  const slips = Array.from({ length: SLIPS }, (_, i) => {
    const s = dress(
      shape('slip' + i, (c) => {
        const paper: Finish = { tile: 'notes', part: [(i % 2) * 0.5, (i >> 1) * 0.5, 0.5, 0.5], fit: true };
        c.quad([-0.18, -0.4, 0.05], [0.18, -0.39, 0.02], [0.18, -0.16, 0.004], [-0.18, -0.16, 0.004], paper, [[0, 0], [1, 0], [1, 0.55], [0, 0.55]]);
        c.quad([-0.18, -0.16, 0.004], [0.18, -0.16, 0.004], [0.18, 0.02, 0], [-0.18, 0.02, 0], paper, [[0, 0.55], [1, 0.55], [1, 1], [0, 1]]);
        c.lathe(0, -0.02, 0.012, [[0, 0.018], [0.02, 0.022]], 5, { tile: 'brass', tint: 0xc9a15c });
      }),
      skin,
    );
    s.position.set(...spots[i]);
    s.rotation.z = [0.05, -0.07, 0.03, 0.09][i];
    return s;
  });
  const node = new T.Group().add(panel, ...slips);
  const e = goods(game, 'board', node, skin, at, { yaw }, ['prop', 'interact']);
  e.radius = 0.9;
  e.height = 2.2;
  e.matter = undefined;
  e.interact = { label: 'Read the board', radius: 1.7, use: (g) => void read(g) };
  e.scan = () => card('board', 'Odd Jobs', 'NOTICE', 'lore', 'A few slips, each in a different hand. Under them are the corners of every slip there has ever been, and the pins are never short.', onBoard(game).slice(0, 5).map((j) => `${j.title}: ${word[commissionState(game, j.id)]}`));
  const block = new T.BoxGeometry(2, 1.4, 0.16).translate(0, 0.7, 0);
  const off = solidFor(game, e, node, block);
  let up: number = SLIPS,
    look = 0;
  e.update = (dt, g) => {
    if ((look -= dt) < 0) (look = 1.5), (up = waiting(g).length);
    slips.forEach((s, i) => {
      s.visible = i < up;
      s.rotation.x = 0.03 + 0.03 * Math.sin(g.time * 1.7 + i * 2);
    });
    e.lit(dt);
  };
  e.dispose = () => {
    off();
    skin.dispose();
  };
  return game.things.add(e);
}
const word = { none: 'wanted', open: 'taken', done: 'ready to collect', paid: 'settled' };

async function read(game: Game) {
  let note = 'Signed slips, pinned up by whoever needed them. The reward is honest and so is the handwriting.';
  for (;;) {
    const list = onBoard(game),
      pick = await game.ui.choose(
        'Odd jobs',
        list.map((j) => {
          const state = commissionState(game, j.id),
            pays = rewardOf(game, j.id);
          return {
            id: j.id,
            label: j.title,
            detail: state === 'none' ? `${j.ask} Pays ${pays}. ${j.who}.` : state === 'open' ? `${progress(game, j.id)}. ${j.who} pays ${pays}.` : `Done. Collect ${pays}.`,
            cost: state === 'none' ? 'Take it' : state === 'done' ? 'Collect' : word[state],
            disabled: state === 'open',
          };
        }),
        list.length ? note : 'Nothing today. Somebody has written "thank you" on the wood.',
      );
    const state = pick && commissionState(game, pick);
    if (state === 'done') {
      payCommission(game, pick!);
      // Whoever it was has written on the back.
      note = `On the back: “${set(commission(pick!).thanks)}” ${commission(pick!).who}.`;
    } else if (state === 'none') takeCommission(game, pick!);
    else return;
  }
}
