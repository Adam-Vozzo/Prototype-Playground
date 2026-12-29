/**
 * On the shelf before the Roost: somebody else's kite. It is caught on the boards by its tail, its string comes down to a brass key, and the key lies in
 * the middle of a black star. The storm goes for the key: every fifteen seconds, up the string, and the kite comes down off its perch and is blown back.
 * What the big one next door has hanging from its own string, and what that is good for, is the player's to think of.
 */
import * as T from 'three';
import { calm } from '../../../look/air';
import { chemistry } from '../../../sim/elements';
import type { Room } from '../../types';
import { deco, tube, type Coat, type Kit, type Mason, type P } from './roof';
import type { Weather } from './storm';

/** Where the key lies on the lead, and where the small kite hangs. */
const KEY: P = [24.4, 0.05, 31.6],
  PERCH: P = [27.1, 4.9, 33.2],
  brass: Coat = deco({ tex: 'plain', tint: 0xffc850, glow: 0.5 }),
  silk = (tint: number): Coat => deco({ tex: 'rag', tint, glow: 0.2, double: true });

export function snagged(m: Mason, r: Kit) {
  const [x, y, z] = KEY;
  // Struck there, again and again: a star with a hole in the middle, burnt into the lead.
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2,
      far = 1.05 + 0.75 * Math.abs(Math.sin(i * 2.4)),
      p = (b: number, q: number, h: number): P => [x + Math.cos(b) * q, y - 0.02 + h, z + Math.sin(b) * q];
    m.tri(p(a - 0.17, 0.3, 0.004), p(a, far, 0.004), p(a + 0.17, 0.3, 0.004), deco({ tint: 0x17151e, double: true }));
    m.tri(p(a - 0.09, 0.28, 0.012), p(a, far * 0.55, 0.012), p(a + 0.09, 0.28, 0.012), deco({ tint: 0xd8ecff, glow: 0.5, double: true }));
  }
  // The key: a bow to hold it by, a shank, and two teeth.
  tube(m, Array.from({ length: 15 }, (_, i): P => [x - 0.42 + Math.cos((i / 14) * Math.PI * 2) * 0.24, y + 0.07, z + Math.sin((i / 14) * Math.PI * 2) * 0.24]), 0.06, brass, { n: 6, caps: false });
  m.bar([x - 0.18, y + 0.07, z], [x + 0.6, y + 0.07, z], 0.06, brass, 7);
  for (const [a, l] of [[0.34, 0.24], [0.52, 0.32]]) m.box(x + a, y + 0.01, z + l / 2, 0.1, 0.1, l, brass);
  r.mark('snag.key', x, y + 0.15, z);
  r.mark('snag.kite', ...PERCH);
}

/** The small kite itself, for it moves; and the light that brings it down. */
export function snag(r: Room, sky: Weather | null) {
  const { game } = r,
    part = r.m.part(() => {
      const [w, up, down] = [0.95, 0.95, 1.5],
        m = r.m;
      m.tri([0, up, 0], [-w, 0, 0.05], [0, 0, 0.16], silk(0xe17c92));
      m.tri([0, up, 0], [0, 0, 0.16], [w, 0, 0.05], silk(0xf0a8b0));
      m.tri([-w, 0, 0.05], [0, -down, 0], [0, 0, 0.16], silk(0xf0a8b0));
      m.tri([w, 0, 0.05], [0, 0, 0.16], [0, -down, 0], silk(0xc86478));
      // Singed, where the string is tied on.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        m.tri([0, 0, 0.19], [Math.cos(a) * 0.3, Math.sin(a) * 0.34, 0.15], [Math.cos(a + 0.6) * 0.22, Math.sin(a + 0.6) * 0.26, 0.15], deco({ tint: 0x2a1c22, double: true }));
      }
      m.bar([0, up, 0.02], [0, -down, 0.02], 0.025, deco({ tex: 'limewood', tint: 0xf4d8b4 }), 5);
      m.bar([-w, 0, 0.06], [w, 0, 0.06], 0.022, deco({ tex: 'limewood', tint: 0xf4d8b4 }), 5);
      for (let i = 0; i < 4; i++) {
        const [a, h] = [0.14 * Math.sin(i * 2), -down - 0.32 - i * 0.36];
        m.bar([0.14 * Math.sin(i * 2 - 2) * (i ? 1 : 0), h + 0.36, 0], [a, h, 0], 0.018, deco({ tex: 'twist', tint: 0xfff0e0 }), 4);
        for (const e of [-1, 1]) m.tri([a, h, 0], [a + e * 0.2, h + 0.1, 0.02], [a + e * 0.2, h - 0.1, 0.02], silk([0xd57570, 0xeee2ce, 0xb6898a][i % 3]));
      }
    }),
    perch = r.mark('snag.kite').at.clone(),
    key = r.mark('snag.key').at.clone(),
    at = perch.clone(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    pale = new T.Color(0xe6f4ff),
    cord = new T.Color(0xfff0dc),
    own = r.p(0, 0, 0);
  let was = 0,
    t = 99;
  r.every((dt) => {
    if (game.area.room !== r.id) return;
    const n = sky?.next.n ?? 0;
    // Between the third stroke for the masts and the fourth.
    if (n !== was && was === 3 && n === 4 && !r.flag('#kite')) {
      t = 0;
      game.sound.play('shock', key, { pitch: 0.7, gain: 0.8 });
      game.fx.burst('spark', key, { count: 26, speed: 6 });
    }
    was = n;
    t += dt;
    // Down like a hat off a peg; it lies there while one counts four, and the wind has it back.
    const down = r.flag('#kite') ? 1 : t < 6 ? Math.min(1, Math.max(0, t - 0.25) * 2.6) ** 2 * (1 - Math.max(0, Math.min(1, (t - 4.4) / 1.5)) ** 2) : 0;
    at.copy(perch).lerp(a.set(perch.x - 1.3, key.y + 0.35, perch.z - 0.5), down);
    part.node.position.copy(at).sub(own);
    part.node.rotation.set(-1.25 * down + 0.08 * Math.sin(game.time * 2.3), -Math.PI / 2 - 0.35, 0.16 * Math.sin(game.time * 1.7) * (1 - down), 'YXZ');
    const { strokes } = chemistry(game),
      hot = t < 0.5 ? 1 - t / 0.5 : 0,
      step = calm ? 0 : Math.floor(game.time * 22);
    a.copy(key);
    for (let i = 1; i <= 8; i++) {
      b.copy(key).lerp(at, i / 8).y -= Math.sin((Math.PI * i) / 8) * 0.35;
      strokes.line(a, b, 0.045, 'thread', 0, cord, 0.95);
      if (hot) strokes.line(a, b, 0.3 + 0.5 * hot, 'arc', i + step, pale, hot, 1);
      a.copy(b);
    }
    if (hot) {
      strokes.line(a.copy(key).setY(key.y + 40), key, 0.9, 'arc', step, pale, hot, 0.9);
      strokes.card(key, 3.2 * hot, 'halo', 0, pale, hot, 1);
      strokes.card(at, 2.2 * hot, 'halo', 0, pale, hot * 0.8, 1);
    }
  });
}
