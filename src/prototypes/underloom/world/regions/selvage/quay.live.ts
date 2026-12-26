/** What moves on the goods quay: the wheel, and what hangs on the line. It stands still until somebody has brought the hoist up from the Creel. */
import type { Coat } from '../../../areas/mason';
import type { Kit } from '../../../areas/selvage/kit';
import { tube } from '../../kits/line';
import type { Room } from '../../types';
import { FAR, hook, line, WHEEL } from './quay';

const HOOKS = 6,
  /** Metres a second, along the line. */
  PACE = 1.3;

export function ropeway(r: Room, k: Kit): (dt: number) => void {
  const { m, game } = r,
    wood = (tint: number): Coat => ({ tex: 'plank', tint, solid: false, cell: 9 }),
    ring = (q: number, w: number, z: number, coat: Coat) =>
      tube(m, Array.from({ length: 21 }, (_, i): [number, number, number] => [Math.cos((i / 20) * 2 * Math.PI) * q, Math.sin((i / 20) * 2 * Math.PI) * q, z]), w, coat, { n: 4 });
  const wheel = m.place(m.part(() => {
    // Two rims and what is between them, like a bobbin with nothing on it. Red, so that one sees it through the lace.
    for (const s of [-1, 1]) {
      ring(WHEEL.r, 0.16, s * 0.32, { ...wood(0xe0583a), glow: 0.22 });
      ring(0.62, 0.09, s * 0.2, wood(0xb8743c));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI,
          [x, y] = [Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r];
        k.beam([-x, -y, s * 0.3], [x, y, s * 0.3], 0.14, 0.18, wood(0xecca90), 'tb');
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * 2 * Math.PI;
      m.bar([Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r, -0.3], [Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r, 0.3], 0.06, wood(0xecca90), 4);
    }
    m.bar([0, 0, -0.75], [0, 0, 0.75], 0.16, wood(0x6a4a34), 8);
  }), WHEEL.x, WHEEL.y, WHEEL.z).node;
  const hooks = Array.from({ length: HOOKS }, () => m.place(m.part(() => hook(k, [0, 0, 0], 0.55, 1.15)), 0, 0, 0).node),
    // What comes up from the Creel is thread. One in three hooks is on its way back for more.
    bales = [0xc8553c, 0x5f9c84, 0xd8a848, 0x5878a8].map((tint, i) =>
      m.place(m.part(() => {
        if (i % 2) {
          for (const y of [-1.05, -0.32]) m.lathe(0, y - 0.08, 0, [[0, 0.02], [0.01, 0.4], [0.1, 0.4], [0.12, 0.2]], 9, wood(0xb08a5c));
          m.lathe(0, -1, 0, [[0, 0.28], [0.32, 0.35], [0.64, 0.28]], 9, { ...wood(tint), tex: 'sv-wound' });
        } else for (const [y, s] of [[-1.15, 1], [-0.72, 0.82]]) m.lathe(0, y, 0, [[0, 0.3 * s], [0.08, 0.44 * s], [0.34, 0.44 * s], [0.42, 0.3 * s]], 9, { ...wood(i ? 0x5f9c84 : tint), tex: 'sv-wound' });
      }), 0, 0, 0).node),
    length = Math.hypot(FAR.x - WHEEL.x, FAR.z - WHEEL.z);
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
  // What has come up by the next time one is here: on the bank, on the cart, and a few on the round stone waiting to be weighed.
  const pile = m.place(m.part(() => {
    for (const [x, y, z, s, i] of [[-13.6, 0.8, -42.8, 1.1, 0], [-12.7, 0.8, -42.5, 1, 1], [-13.2, 1.24, -42.7, 0.9, 2], [-2.9, 0.62, -34.7, 0.95, 3], [-3.3, 0.62, -35.2, 0.85, 0], [3.75, 0.22, -35.5, 0.9, 2], [6, 0.22, -36.4, 1, 1]])
      m.lathe(x, y, z, [[0, 0.3 * s], [0.08, 0.44 * s], [0.34, 0.44 * s], [0.42, 0.3 * s], [0.421, 0.02]], 9, { ...wood([0xc8553c, 0x5f9c84, 0xd8a848, 0x5878a8][i]), tex: 'sv-wound' }, false);
  }), 0, 0, 0).node;
  const came = () => (pile.visible = !!(game.save.doors['cr-hoist'] && game.save.flags['gate.goods']));
  came();
  r.onEnter(came);
  const heart = r.p(WHEEL.x, WHEEL.y, WHEEL.z);
  return (dt) => {
    const far = heart.distanceToSquared(game.camera.position) > 75 * 75;
    for (const n of hooks) n.visible = !far;
    // The hoist is a latch, lifted from its own side: whoever comes in by it has set all this going.
    const run = game.save.doors['cr-hoist'] ? 1 : 0;
    speed += (run - speed) * Math.min(1, dt * 0.7);
    if (run && speed < 0.02) speed = 0.02;
    gone += dt * PACE * speed;
    wheel.rotation.z = gone / 0.62;
    put();
    creak -= dt * speed;
    if (creak > 0 || far) return;
    creak = 4 + Math.random() * 4;
    game.sound.play('lift', heart, { gain: 0.2, pitch: 1.4 });
  };
}
