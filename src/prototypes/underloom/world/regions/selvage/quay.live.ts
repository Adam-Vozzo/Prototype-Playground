/** What moves on the goods quay: the great wheel of the works, and what hangs on the line. They stand still until somebody has brought the hoist down from the Creel. */
import * as T from 'three';
import type { Coat, P } from '../../../areas/mason';
import type { Kit } from '../../../areas/selvage/kit';
import { air } from '../../../look/air';
import { lampShape } from '../../../areas/selvage/kit';
import { Glows } from '../../../look/glow';
import type { Room } from '../../types';
import { WHARF } from '../../../areas/selvage/hull';
import { hook, line, LINE, WHEEL } from './quay';

const HOOKS = 6,
  /** Metres a second, along the line. */
  PACE = 1.3,
  /** And how fast the great wheel goes round, in radians: at its rim that is a slow walk. */
  TURN = 0.055,
  TAU = 2 * Math.PI;

/**
 * It goes round its own z, and its two rims are not of a size: the one towards the town is a stride larger, so that from the street one looks past
 * its thickness into the dark of the cradles and on to the other. Four parts: the red, the timber, the lamps' irons, and the shadow it throws on the wall.
 */
function works(r: Room, k: Kit): { turn(a: number): void; seen(away: number): void } {
  const { m } = r,
    R = WHEEL.r,
    n = 40,
    CRADLES = 28,
    /** Each rim: its outer edge, how broad, from z to z. */
    rim: [number, number, number, number][] = [[R, 1.3, 0.75, 1.55], [R - 1.75, 1.05, -1.35, -0.8]],
    at = (a: number, q: number, z: number): P => [Math.sin(a) * q, -Math.cos(a) * q, z],
    red = [0xb42c1a, 0x9c2114, 0xc23a22, 0xa62818, 0x842014],
    plank = (tint: number, glow = 0): Coat => ({ tex: 'plank', tint, solid: false, cell: 9, uv: 3, glow }),
    put = (build: () => void) => m.place(m.part(build), WHEEL.x, WHEEL.y, WHEEL.z),
    /** A band of boards round it, from q0 out to q1 and from z0 to z1: red to look at, tarred where the thread runs. */
    band = (q0: number, q1: number, z0: number, z1: number, tint: (i: number) => number, back = false) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU],
          c: Coat = { ...plank(tint(i), 0.22), uv: 2.2 },
          tar: Coat = { ...c, tint: 0x3c1512 };
        m.quad(at(a, q1, z1), at(b, q1, z1), at(b, q0, z1), at(a, q0, z1), c);
        if (back) m.quad(at(b, q1, z0), at(a, q1, z0), at(a, q0, z0), at(b, q0, z0), c);
        m.quad(at(a, q1, z0), at(b, q1, z0), at(b, q1, z1), at(a, q1, z1), c);
        m.quad(at(b, q0, z0), at(a, q0, z0), at(a, q0, z1), at(b, q0, z1), tar);
      }
    };
  const rims = put(() => {
    rim.forEach(([q, w, z0, z1], j) => {
      // Painted when it was built, and again where it was mended, so no two boards are of an age. Along both edges it is worn to the wood.
      band(q - w, q, z0, z1, (i) => red[(i * 7 + j * 2) % 5]);
      for (let i = 0; i < n; i++)
        for (const [e, o] of [[q, -0.09], [q - w, 0.07]]) {
          if ((i * 5 + j) % 7 === 0) continue;
          const [a, b] = [((i + 0.06) / n) * TAU, ((i + 0.5 + ((i * 3) % 5) * 0.1) / n) * TAU];
          m.quad(at(a, e, z1 + 0.012), at(b, e, z1 + 0.012), at(b, e + o, z1 + 0.012), at(a, e + o * 0.4, z1 + 0.012), { ...plank(0xc08a62, 0.1), double: true });
        }
    });
    band(R * 0.5, R * 0.5 + 0.55, 0.85, 1.25, (i) => red[(i * 5 + 1) % 5], true);
  });
  const irons: Coat = { tex: 'iron', tint: 0x5c5250, solid: false, cell: 9 };
  const frame = put(() => {
    const oak = plank(0x4c3a36);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.25) / 8) * TAU;
      rim.forEach(([q, w], j) => {
        if (j && i % 2) return;
        const z = j ? -1.05 : 1.05;
        k.beam(at(a, 1.2, z), at(a, q - w / 2, z), 0.62, 0.4, { ...oak, tint: i % 3 ? 0x5e4840 : 0x6a5044 }, 'tb');
        // Struts from the inner ring to the outer one, a pair to each spoke.
        if (!j) for (const t of [-1, 1]) k.beam(at(a, R * 0.53, z), at(a + (t * TAU) / 21, q - w, z), 0.3, 0.26, oak, 'tb');
      });
    }
    for (let i = 0; i < 16; i++) k.beam(at(((i + 0.5) / 16) * TAU, R * 0.53, -1.05), at(((i + 0.5) / 16) * TAU, R * 0.53, 1.05), 0.26, 0.26, oak, 'tb');
    // Where two boards meet, a strap of iron over the joint and round its edge, with a bolt at each end as big as a fist.
    rim.forEach(([q, w, , z1], j) => {
      for (let i = 0; i < n; i += j + 1) {
        const a = (i / n) * TAU,
          half = 0.11;
        m.with(new T.Matrix4().makeRotationZ(a), () => {
          m.box(0, -q - 0.03, z1 + 0.02, half * 2, w + 0.06, 0.05, irons, 'n');
          if (!j) for (const y of [-q + 0.2, -q + w - 0.32]) m.with(new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y + 0.06, z1 + 0.04), () => m.lathe(0, 0, 0, [[0, 0.13], [0.06, 0.12], [0.1, 0.04]], 6, { ...irons, tint: 0x8a7a70 }));
        });
      }
    });
    // Cradles between the two, as long as a cart: a floor that leans, and a wall on each side that stands out past the rim and takes the weight.
    const [[q0, w0, z0], [q1, w1, , z1]] = rim;
    for (let i = 0; i < CRADLES; i++) {
      const a = (i / CRADLES) * TAU,
        b = a + TAU / CRADLES - 0.1,
        c: Coat = { ...plank([0x7a5040, 0x6a4438, 0x86604a][i % 3]), double: true },
        dark: Coat = { ...c, tint: 0x33262a };
      m.quad(at(a, q0 - w0 - 0.25, z0), at(b, q0 - w0 - 0.25, z0), at(b, q1 - w1 + 0.1, z1), at(a, q1 - w1 + 0.1, z1), dark);
      m.quad(at(a, q0 - w0 - 0.5, z0), at(a, q1 - w1, z1), at(a - 0.03, R - 0.1, z1), at(a - 0.03, R + 0.95, z0), c);
      m.quad(at(a - 0.03, R - 0.02, 1.5), at(a - 0.03, R - 0.02, -0.7), at(a - 0.05, R + 1.05, -0.7), at(a - 0.05, R + 1.05, 1.5), { ...c, tint: 0x9a6c50 });
    }
    m.with(new T.Matrix4().makeRotationX(Math.PI / 2), () => {
      m.lathe(0, -1.5, 0, [[0, 1.5], [0.3, 1.9], [2.7, 1.9], [3, 1.5]], 12, plank(0x8c6448));
      m.lathe(0, -1.9, 0, [[0, 0.62], [5.2, 0.62]], 10, { ...plank(0x5a5048), tex: 'iron' });
      for (const y of [-1.35, 1.05]) m.lathe(0, y, 0, [[0, 1.96], [0.3, 1.96]], 12, { ...plank(0x7a6e62), tex: 'iron' }, false);
    });
  });
  // Its shadow on the drawers behind.
  const dark: Coat = { tex: 'iron', solid: false, double: true, cell: 9 },
    veil = new T.MeshBasicMaterial({ color: 0x08050c, side: T.DoubleSide, transparent: true, depthWrite: false, fog: false }),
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
  // Distance turns a thing the colour of the air here, and the air is a pale violet: red came out pink. So this has an air of its own, of the same depth, with less light in it.
  const lend = (part: ReturnType<typeof put>, tone: [number, number, number]) => {
    const own = { value: new T.Vector4(...tone, 0) };
    for (const x of part.skin.materials) x.uniforms.uHaze = own;
    return own.value;
  };
  const airs = [lend(rims, [0.2, 0.022, 0.026]), lend(frame, [0.12, 0.075, 0.1])];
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
      for (const h of airs) h.w = air.uHaze.value.w;
      veil.opacity = 0.62 * Math.exp(-(((away * 1.1) / 92) ** 1.3));
    },
  };
}
const LAMPS = 4;

export function ropeway(r: Room, k: Kit): (dt: number) => void {
  const { m, game } = r,
    wood = (tint: number): Coat => ({ tex: 'plank', tint, solid: false, cell: 9 }),
    wheel = works(r, k);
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
