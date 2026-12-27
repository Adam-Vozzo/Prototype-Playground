/** What moves on the goods quay: the great wheel of the works, and what hangs on the line. They stand still until somebody has brought the hoist down from the Creel. */
import * as T from 'three';
import type { Coat } from '../../../areas/mason';
import type { Kit } from '../../../areas/selvage/kit';
import { air } from '../../../look/air';
import { lampShape } from '../../../areas/selvage/kit';
import { Glows } from '../../../look/glow';
import type { Room } from '../../types';
import { WHARF } from '../../../areas/selvage/hull';
import { hook, line, LINE, WHEEL } from './quay';
import { greatWheel, PIECES, round } from './wheel';

const HOOKS = 6,
  /** Metres a second, along the line. */
  PACE = 1.3,
  /** And how fast the great wheel goes round, in radians: at its rim that is a slow walk. */
  TURN = 0.055,
  TAU = 2 * Math.PI;

/** The wheel (wheel.ts) hung up to turn. Four parts: the red, the timber, the lamps' irons, and the shadow it throws on the wall. */
function works(r: Room, k: Kit): { turn(a: number): void; seen(away: number): void } {
  const { m } = r,
    R = WHEEL.r,
    n = PIECES,
    at = round,
    body = greatWheel(k),
    put = (build: () => void) => m.place(m.part(build), WHEEL.x, WHEEL.y, WHEEL.z);
  const rims = put(body.rims),
    frame = put(body.frame),
    irons: Coat = { tex: 'iron', tint: 0x5c5250, solid: false, cell: 9 };
  // Its shadow on the drawers behind.
  const dark: Coat = { tex: 'iron', solid: false, double: true, cell: 9 },
    veil = new T.MeshBasicMaterial({ color: 0x08050c, side: T.DoubleSide, transparent: true, opacity: 0, depthWrite: false, fog: false }),
    shadow = put(() => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
        m.quad(at(a, R + 0.2, 0), at(b, R + 0.2, 0), at(b, R - 2.9, 0), at(a, R - 2.9, 0), dark);
      }
      for (let i = 0; i < 8; i++) k.beam(at(((i + 0.25) / 8) * TAU, 1, 0), at(((i + 0.25) / 8) * TAU, R - 2.8, 0), 1.1, 0.02, dark, 'tb');
    });
  shadow.node.position.add(new T.Vector3(1.5, -1.9, -1.45));
  shadow.node.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    o.material = veil;
    o.renderOrder = 1;
    o.onBeforeRender = () => {
      if (r.game.world?.here?.id !== r.id) veil.opacity = 0;
    };
  });
  for (const x of shadow.skin.materials.splice(0)) x.dispose();
  // Four lamps ride on it, each on its iron. They hang as lamps do, whichever way up the wheel is. One is always near the bottom, and while it stands that one is where the arch shows it.
  const lamps = Array.from({ length: LAMPS }, () => put(() => {
      m.bar([0, 0, -0.35], [0, 0, 0.2], 0.05, irons, 4);
      lampShape(m, 0.3, 1.7);
    })),
    lights = new Glows(),
    where = (i: number, a: number) => at(1.02 + (i / LAMPS) * TAU + a, R - 0.65, 1.95);
  for (let i = 0; i < LAMPS; i++) lights.add(r.p(0, 0, 0), 0xffb45e, 5.2, 0.9, 0.05);
  lights.show(m.group);
  const spot = lights.mesh.geometry.getAttribute('aAt') as T.InstancedBufferAttribute;
  // Distance turns a thing the colour of the air here, and the air is a pale violet: red came out pink. So this has an air of its own, of the same depth, with less light in it: half way there, or it stood before the haze and not in it.
  // But only for whoever stands in the town: out on the Toll Road all round it is pale with distance, and there it was black scraps in the sky. It is
  // asked as it is drawn, since nothing here moves while nobody is in the town. The shadow on the wall is only seen from the town, too.
  const lend = (part: ReturnType<typeof put>, tone: T.Vector3, near: number, keeps: number) => {
    const own = { value: new T.Vector4() };
    for (const x of part.skin.materials) x.uniforms.uHaze = own;
    part.node.traverse((o) => {
      o.onBeforeRender = () => {
        const { x, y, z, w } = air.uHaze.value,
          keep = r.game.world?.here?.id === r.id ? near : keeps;
        own.value.set(x + (tone.x - x) * keep, y + (tone.y - y) * keep, z + (tone.z - z) * keep, w);
      };
    });
  };
  lend(rims, new T.Vector3(0.2, 0.022, 0.026), 0.8, 0.3);
  lend(frame, new T.Vector3(0.12, 0.075, 0.1), 0.75, 0.08);
  return {
    turn(a) {
      for (const p of [rims, frame, shadow]) p.node.rotation.z = a;
      lamps.forEach((l, i) => {
        l.node.position.copy(r.p(WHEEL.x, WHEEL.y, WHEEL.z)).add(new T.Vector3(...where(i, a)));
        const { x, y, z } = l.node.position;
        spot.setXYZ(i, x, y - 0.95, z);
      });
      spot.needsUpdate = true;
    },
    seen(away) {
      veil.opacity = 0.62 * Math.exp(-(((away * 1.1) / 92) ** 1.3));
    },
  };
}
const LAMPS = 4;

export function ropeway(r: Room, k: Kit): (dt: number) => void {
  const { m, game } = r,
    wood = (tint: number): Coat => ({ tex: 'plank', tint, solid: false, cell: 9 }),
    wheel = works(r, k);
  // Coming through the gate one sees the lamp at the rim. From the hoist one looks straight at the axle.
  for (const [x, y] of [[2.7, 1.1], [WHEEL.x, WHEEL.y - 5.5]])
    r.read('se-works', [x, y, -46.8], { title: 'The Great Wheel', sort: 'FOUR LAMPS', text: 'The lamplighter does all four from the same step. For the second he has to wait for somebody to bring the hoist down from the Creel.' }, 5);
  const hooks = Array.from({ length: HOOKS }, () => m.place(m.part(() => hook(k, [0, 0, 0], 0.55, 1.15)), 0, 0, 0).node),
    // What comes up from the Creel is thread. One in three hooks is on its way back for more.
    bales = [0xc8553c, 0x5f9c84, 0xd8a848, 0x5878a8].map((tint, i) =>
      m.place(m.part(() => {
        if (i % 2) {
          for (const y of [-1.05, -0.32]) m.lathe(0, y - 0.08, 0, [[0, 0.02], [0.01, 0.4], [0.1, 0.4], [0.12, 0.2]], 9, wood(0xb08a5c));
          m.lathe(0, -1, 0, [[0, 0.28], [0.32, 0.35], [0.64, 0.28]], 9, { ...wood(tint), tex: 'sv-wound' });
        } else for (const [y, s] of [[-1.15, 1], [-0.72, 0.82]]) m.lathe(0, y, 0, [[0, 0.3 * s], [0.08, 0.44 * s], [0.34, 0.44 * s], [0.42, 0.3 * s]], 9, { ...wood(i ? 0x5f9c84 : tint), tex: 'sv-wound' });
      }), 0, 0, 0).node),
    length = LINE;
  // While it stands, one hook is just where one sees it from the gate, under the wheel's rim.
  let gone = 0.03 * length,
    speed = 0,
    creak = 2;
  const put = () => {
    for (let i = 0; i < HOOKS; i++) {
      const u = 0.04 + 0.9 * ((((HOOKS - i) / HOOKS - gone / length) % 1 + 1) % 1),
        at = r.p(...line(u)),
        n = hooks[i];
      n.position.copy(at);
      n.rotation.z = Math.sin(game.time * 1.3 + i * 2) * 0.05 * (0.3 + speed);
      n.rotation.y = i * 1.3 + Math.sin(game.time * 0.4 + i) * 0.3;
      const load = bales[i - (i > 2 ? 1 : 0)];
      if (i === 2 || i === 5 || !load) continue;
      load.visible = speed > 0;
      load.position.copy(at).setY(at.y - 0.62);
      load.rotation.copy(n.rotation);
    }
  };
  put();
  // What has come up by the next time one is here: along the wharf, on the cart, and one in the empty pan.
  const pile = m.place(m.part(() => {
    for (const [x, y, z, s, i] of [[-15.6, 0, -45.7, 1.1, 0], [-14.7, 0, -45.9, 1, 1], [-15.2, 0.44, -45.8, 0.9, 2], [-9.4, 0.62, -37.6, 0.95, 3], [-9.8, 0.62, -37.9, 0.85, 0], [1.9, 0, -45.2, 0.9, 2], [2.6, 0, -45.7, 1, 1]])
      m.lathe(x, y + WHARF, z, [[0, 0.3 * s], [0.08, 0.44 * s], [0.34, 0.44 * s], [0.42, 0.3 * s], [0.421, 0.02]], 9, { ...wood([0xc8553c, 0x5f9c84, 0xd8a848, 0x5878a8][i]), tex: 'sv-wound' }, false);
  }), 0, 0, 0).node;
  const came = () => (pile.visible = !!(game.save.doors['cr-hoist'] && game.save.flags['gate.goods']));
  came();
  r.onEnter(came);
  const heart = r.p(WHEEL.x, WHEEL.y, WHEEL.z),
    // Where one hears it: down where its rim goes by the wharf.
    low = r.p(WHEEL.x, WHARF, -47);
  let angle = 0;
  wheel.turn(0);
  return (dt) => {
    const away = heart.distanceTo(game.camera.position),
      far = away > 75;
    wheel.seen(away);
    for (const n of hooks) n.visible = !far;
    // The hoist is a latch, lifted from its own side: whoever comes in by it has set all this going.
    const run = game.save.doors['cr-hoist'] ? 1 : 0;
    if (run && !speed && game.time > 1) {
      game.sound.play('gate', low, { gain: 1, pitch: 0.45 });
      game.shake(0.12);
    }
    speed += (run - speed) * Math.min(1, dt * 0.35);
    if (run && speed < 0.02) speed = 0.02;
    gone += dt * PACE * speed;
    angle += dt * TURN * speed;
    wheel.turn(angle);
    put();
    creak -= dt * speed;
    if (creak > 0 || far) return;
    // One cradle after another takes the weight.
    creak = TAU / 28 / TURN;
    game.sound.play('lift', low, { gain: 0.4, pitch: 0.55 });
  };
}
