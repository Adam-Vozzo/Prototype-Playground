/** What moves on the goods quay: the great wheel of the works, and what hangs on the line. They stand still until somebody has brought the hoist down from the Creel. */
import * as T from 'three';
import type { Coat, P } from '../../../areas/mason';
import type { Kit } from '../../../areas/selvage/kit';
import { air } from '../../../look/air';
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
 * Two rims as broad as a door, eight pairs of spokes that were roof beams, and between the rims a cradle for a cartload every two metres. It goes round
 * its own z. Three parts, because the red is lit a little from within: it has to come through the haze from the other end of the street.
 */
function works(r: Room, k: Kit): { turn(a: number): void; seen(away: number): void } {
  const { m } = r,
    R = WHEEL.r,
    n = 32,
    at = (a: number, q: number, z: number): P => [Math.sin(a) * q, -Math.cos(a) * q, z],
    red = [0xb82c18, 0xa42414, 0xc43420, 0xb02a18, 0x963422],
    plank = (tint: number, glow = 0): Coat => ({ tex: 'plank', tint, solid: false, cell: 9, uv: 3, glow }),
    put = (build: () => void) => m.place(m.part(build), WHEEL.x, WHEEL.y, WHEEL.z),
    /** A band of boards round it: from q0 out to q1, from z0 to z1. Inside, outside and both faces. */
    band = (q0: number, q1: number, z0: number, z1: number, tint: (i: number) => number) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU],
          c: Coat = { ...plank(tint(i), 0.7), uv: 2.4 };
        m.quad(at(a, q1, z1), at(b, q1, z1), at(b, q0, z1), at(a, q0, z1), c);
        m.quad(at(b, q1, z0), at(a, q1, z0), at(a, q0, z0), at(b, q0, z0), c);
        m.quad(at(a, q1, z0), at(b, q1, z0), at(b, q1, z1), at(a, q1, z1), c);
        m.quad(at(b, q0, z0), at(a, q0, z0), at(a, q0, z1), at(b, q0, z1), c);
      }
    };
  const rims = put(() => {
    for (const s of [-1, 1]) {
      const [z0, z1] = s < 0 ? [-1.3, -0.95] : [0.95, 1.3];
      // Painted when it was built, and again where it was mended, so no two boards are of an age.
      band(R - 0.85, R, z0, z1, (i) => red[(i * 7) % 5]);
      band(R - 1.75, R - 0.9, z0 + 0.04, z1 - 0.04, (i) => red[(i * 3 + 2) % 5]);
      band(R * 0.52, R * 0.52 + 0.6, z0 + 0.06, z1 - 0.06, (i) => red[(i * 5 + 1) % 5]);
    }
  });
  const frame = put(() => {
    const oak = plank(0x54403a);
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 1]) {
        const a = ((i + 0.25) / 8) * TAU;
        k.beam(at(a, 1.2, s * 1.12), at(a, R - 0.5, s * 1.12), 0.62, 0.4, { ...oak, tint: i % 3 ? 0x5e4840 : 0x6a5044 }, 'tb');
        // Struts from the inner ring to the outer one, a pair to each spoke.
        for (const t of [-1, 1]) k.beam(at(a, R * 0.55, s * 1.12), at(a + (t * TAU) / 21, R - 1.6, s * 1.12), 0.3, 0.26, oak, 'tb');
      }
    for (let i = 0; i < 16; i++) k.beam(at(((i + 0.5) / 16) * TAU, R * 0.55, -1.1), at(((i + 0.5) / 16) * TAU, R * 0.55, 1.1), 0.26, 0.26, oak, 'tb');
    // Cradles: a floor, a back and a front, open to the outside.
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU,
        b = a + 0.075,
        c: Coat = { ...plank([0x8a5a40, 0x7a4e3a, 0x9a6a4a][i % 3]), double: true };
      m.quad(at(a, R - 1.7, -0.96), at(a, R - 1.7, 0.96), at(b, R - 1.7, 0.96), at(b, R - 1.7, -0.96), c);
      m.quad(at(a, R - 1.7, -0.96), at(a, R - 1.7, 0.96), at(a - 0.05, R + 1.1, 0.96), at(a - 0.05, R + 1.1, -0.96), c);
      m.quad(at(b, R - 1.7, -0.96), at(b, R - 1.7, 0.96), at(b + 0.01, R - 0.6, 0.96), at(b + 0.01, R - 0.6, -0.96), c);
    }
    m.with(new T.Matrix4().makeRotationX(Math.PI / 2), () => {
      m.lathe(0, -1.5, 0, [[0, 1.5], [0.3, 1.9], [2.7, 1.9], [3, 1.5]], 12, plank(0x8c6448));
      m.lathe(0, -1.9, 0, [[0, 0.62], [5.2, 0.62]], 10, { ...plank(0x5a5048), tex: 'iron' });
      for (const y of [-1.35, 1.05]) m.lathe(0, y, 0, [[0, 1.96], [0.3, 1.96]], 12, { ...plank(0x7a6e62), tex: 'iron' }, false);
    });
  });
  const all = [rims, frame];
  return {
    turn: (a) => all.forEach((p) => (p.node.rotation.z = a)),
    // The haze lays its own grey over a colour, so the further off, the more red there is in this one, and the less green and blue: less than none, to come out red.
    seen(away) {
      const f = Math.min(1, Math.max(0, (away - 12) / 26)),
        // How much of that grey there is by here (look/air.ts, `airy`), and two thirds of it taken off again.
        g = 1 - Math.exp(-(((Math.max(0, away - 9 - WHEEL.r / 2) * 1.1) / 92) ** 1.3)),
        off = (0.66 * g) / (1 - g),
        h = air.uHaze.value;
      rims.skin.uniforms.uTint.value.setRGB(1 + 0.9 * f, 1 - f - (off * h.y) / 0.034, 1 - f - (off * h.z) / 0.01);
    },
  };
}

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
