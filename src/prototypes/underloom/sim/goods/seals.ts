/**
 * What is shut until somebody does the one thing that opens it, by hand and in sight. Four kinds, one call:
 *   thread  sewn across in red. Somebody who can unpick pulls it out, stitch by stitch (player/unpick.ts)
 *   bell    no handle, and a small bell over it that waits for an answer. A toll within hearing answers it
 *   wax     a curtain run down and set. Flame held to it, or burning beside it, takes it down; without, it sets again as it is
 *   glass   a pane that hums. A toll cracks it, and it comes down
 * Works as a door's lock (`solid: false`; the shutter behind it does the stopping) or by itself in a room, over a shelf, a press or an arch.
 */
import * as T from 'three';
import { Mason, type Coat } from '../../areas/mason';
import type { Loom } from '../../game/game';
import type { Entity, Game, V3 } from '../../game/types';
import { Skin } from '../../look/materials';
import { waxCurtain } from '../../world/kits/dye';
import { chemistry, clean, nearestFire } from '../elements';
import { solidFor } from './fixed';
import { card, dress, goods } from './base';
import { shape, type Finish } from './carve';
import { shards } from './shards';

export type SealKind = 'thread' | 'bell' | 'wax' | 'glass';
export interface SealOptions {
  /** Which way it faces: out into the room you come from. */
  yaw?: number;
  /** The opening it covers, metres. `at` is the middle of its sill. */
  wide: number;
  high: number;
  /** Does it stop you by itself? Default true for wax and glass. */
  solid?: boolean;
  /** Open already: a save that remembers, or the other side of the same door. Asked every step. */
  gone?(): boolean;
  /** It has just been opened. Save it here. */
  open(game: Game): void;
}
/** The kind that a need asks for: 'toll' a bell, 'unpick' thread, 'wick' wax. Anything else is sewn. */
export const sealFor = (need = ''): SealKind => (/\bwick\b/.test(need) ? 'wax' : /\btoll\b/.test(need) ? 'bell' : 'thread');

const brass: Finish = { tile: 'brass', tint: 0xd9b060 },
  iron: Finish = { tile: 'iron', tint: 0x6a6056 };
const WAX = 0xd2503c;
const a = new T.Vector3(),
  b = new T.Vector3(),
  q = new T.Vector3(),
  back = new T.Matrix4(),
  ink = new T.Color();

/** The bell on its bracket, origin where it hangs. */
const listener = () =>
  shape('seal:bell', (c) => {
    c.lathe(0, -0.34, 0, [[0, 0.2], [0.03, 0.205], [0.1, 0.15], [0.24, 0.115], [0.31, 0.07], [0.34, 0.02]], 9, { tile: 'bell', tint: 0xcfa75c }, { caps: false });
    c.lathe(0, -0.345, 0, [[0, 0.19], [0.24, 0.1]], 9, { tile: 'bell', tint: 0x5a4326 }, { caps: false, wrap: -1 });
    c.lathe(0, -0.4, 0, [[0, 0.02], [0.03, 0.05], [0.08, 0.02]], 6, iron);
  });
const bracket = (w: number) =>
  shape(`seal:bracket:${w.toFixed(1)}`, (c) => {
    c.box(0, 0, 0.03, 0.34, 0.5, 0.05, iron);
    c.wire([[0, 0.4, 0.04], [0, 0.46, 0.2], [0, 0.4, 0.34], [0, 0.3, 0.36]], 0.024, iron, 5);
    // An ear, cut out of plate: it is the only thing on the door that looks at you.
    for (const s of [-1, 1]) c.bar([s * 0.2, 0.04, 0.05], [s * (w / 2 - 0.1), -0.06, 0.05], 0.018, brass, 4);
  });
/** Wax and glass wear the same coats as the rooms they hang in. */
function hanging(game: Game, kind: 'wax' | 'glass' | 'thread', w: number, h: number) {
  const m = new Mason(game.solids, (game as Loom).light);
  const part = m.part(() => {
    if (kind === 'wax') return waxCurtain(m, 0, 0, 0, w, h, { solid: false, tint: WAX, n: Math.max(4, Math.round(w / 0.5)) });
    if (kind === 'thread') {
      // Two halves of a curtain, pulled across until they meet, and sewn there and along the hem. You can see that it is shut.
      const n = Math.max(8, Math.round(w / 0.32)),
        fold = (i: number, y: number): [number, number, number] => [(i / n - 0.5) * w, y, (i % 2 ? 0.05 : -0.03) * (i === 0 || i === n ? 0 : 1) * (1.15 - 0.4 * (y / h))];
      for (let i = 0; i < n; i++) {
        const near = Math.abs(i + 0.5 - n / 2) / n,
          tint = new T.Color(0x8c7f88).multiplyScalar((i % 2 ? 1 : 0.78) * (0.82 + near * 0.4)).getHex();
        for (const [y0, y1] of [[0, h * 0.5], [h * 0.5, h]]) m.quad(fold(i, y0), fold(i + 1, y0), fold(i + 1, y1), fold(i, y1), { tex: 'rag', tint, solid: false, double: true, glow: 0.12 });
      }
      m.bar([-w / 2, h - 0.06, 0.05], [w / 2, h - 0.06, 0.05], 0.045, { tex: 'iron', tint: 0x6a6056, solid: false }, 6);
      return;
    }
    const cols = Math.max(1, Math.round(w / 1.1)),
      rows = Math.max(1, Math.round(h / 1.1)),
      bar: Coat = { tex: 'iron', tint: 0x7a7068, solid: false, cell: 9 };
    for (let i = 0; i < cols; i++)
      for (let k = 0; k < rows; k++) m.box(-w / 2 + ((i + 0.5) / cols) * w, (k / rows) * h, 0, w / cols, h / rows, 0.04, { tex: 'glasspane', tint: (i + k) % 2 ? 0xd4ece8 : 0xb8dcd8, solid: false, cell: 9, uv: h / rows });
    for (let i = 0; i <= cols; i++) m.box(-w / 2 + (i / cols) * w, 0, 0, 0.07, h, 0.12, bar);
    for (let k = 0; k <= rows; k++) m.box(0, (k / rows) * h - 0.035, 0, w, 0.07, 0.12, bar);
  });
  return { ...part, scrap: () => m.dispose() };
}

/** What each kind says to somebody who leans on it without the knack: why it won't, and what would. */
const WANTS = {
  bell: { stitch: 'toll', say: 'No handle. There is a small bell over it, and it is waiting for a bigger one to answer.' },
  wax: { stitch: 'wick', say: 'Set hard, a hand thick. It wants a flame held to it, and you have no way to carry one yet.' },
  glass: { stitch: 'toll', say: 'It hums, and holds. Blows only make it louder. The right note would break it, and you can’t strike one yet.' },
} as const;

const cards = {
  thread: () => card('seal:thread', 'Sewn Shut', 'MECHANISM', 'use', 'Red thread, from this side, by somebody who was not coming back through. The end of it is still loose.', ['Thread that goes in comes out']),
  bell: () => card('seal:bell', 'A Door With an Ear', 'MECHANISM', 'use', 'No handle, no hole for a key. The little bell over it is cracked across, and hums if you speak. It is waiting to be asked properly.', ['Answers a bell']),
  wax: () => card('seal:wax', 'Red Wax', 'MECHANISM', 'use', "A hand thick, and full of thumbs. It has been hot once and remembers it.", ['Melts', 'Sets again as soon as it is let alone']),
  glass: () => card('seal:glass', 'Wired Glass', 'MECHANISM', 'use', 'It hums, just under what you can hear. Put your bell near it and both of them get ideas.', ['Cracks at the right note', 'Blows only make it louder']),
};

export function seal(game: Game, kind: SealKind, at: V3, opts: SealOptions): Entity {
  const { wide: w, high: h, yaw = 0 } = opts,
    solid = opts.solid ?? (kind === 'wax' || kind === 'glass'),
    // Behind thread on a door there is the door. Anywhere else there has to be something that is sewn.
    look = kind === 'wax' || kind === 'glass' || (kind === 'thread' && solid) ? hanging(game, kind, w, h) : null,
    skin = look?.skin ?? new Skin(),
    node = new T.Group(),
    // What melts and shakes hangs inside; what stops you stands still.
    inner = look?.node ?? new T.Group();
  let hung: T.Group | null = null;
  node.add(inner);
  if (kind === 'bell') {
    const top = dress(bracket(w), skin);
    top.position.y = h - 0.7;
    hung = dress(listener(), skin);
    hung.position.set(0, 0.3, 0.36);
    hung.scale.setScalar(1.7);
    top.add(hung);
    inner.add(top);
  }
  const e = goods(game, 'seal', node, skin, at, { yaw }, [], 0);
  e.radius = Math.min(w / 2, 1.4);
  e.height = h;
  e.matter = kind === 'wax' ? clean() : undefined;
  e.scan = cards[kind];
  node.position.copy(at);
  node.rotation.y = yaw;
  node.updateMatrixWorld(true);
  const put = (x: number, y: number, z = 0.12) => new T.Vector3(x, y, z).applyMatrix4(node.matrixWorld),
    mid = put(0, h * 0.45);
  e.focus = (out) => (kind === 'bell' ? out.copy(put(0, h - 0.6, 0.36)) : out.copy(mid));

  /* what stops you */
  let free: (() => void) | null = null;
  if (solid) {
    const g = new T.BoxGeometry(w, h, 0.24).translate(0, h / 2, 0).toNonIndexed();
    g.setAttribute('surf', new T.BufferAttribute(new Uint8Array(g.getAttribute('position').count / 3), 1));
    free = solidFor(game, e, node, g);
    skin.uniforms.uThin.value = 0;
  }
  const { dispose } = e;
  e.dispose = () => {
    free?.();
    off?.();
    hum?.stop();
    look?.scrap();
    dispose?.();
  };

  /* It is a wall until one has the knack, and says so to whoever tries it. Behind the kinds on a door the shutter does the talking. */
  if (solid && kind !== 'thread') {
    const { stitch, say } = WANTS[kind];
    e.tags.add('interact');
    e.interact = {
      label: kind === 'wax' ? 'Push at the wax' : 'Push at it',
      radius: 1.3,
      ready: () => going < 0 && !game.player.has(stitch),
      use(g) {
        ring = Math.max(ring, 0.5);
        g.sound.play(kind === 'wax' ? 'hit-soft' : 'clink', mid, { gain: 0.35, pitch: kind === 'wax' ? 0.7 : 1.7 });
        g.ui.toast(say);
      },
    };
  }

  /* thread: long stitches from side to side, down the middle of it */
  const rows = Math.max(3, Math.min(5, Math.round(h / 0.55)));
  const line: V3[] = [];
  if (kind === 'thread') {
    for (let i = 0; i < rows; i++) for (const s of i % 2 ? [1, -1] : [-1, 1]) line.push(put(s * (w / 2 - 0.15), 0.35 + (i / (rows - 1)) * Math.min(1.7, h - 0.7)));
    e.seam = { line: () => line, pulls: Math.max(6, Math.round(w * 2.2)), open: () => going < 0, undone: (g) => release(g) };
  }

  let going = -1,
    ring = 0,
    answer = -1,
    melt = 0,
    crack = 0,
    t = at.x + at.z,
    hum: ReturnType<NonNullable<Game['sound']['loop']>> | null | undefined = null;
  function release(g: Game) {
    if (going >= 0) return;
    going = 0;
    free?.();
    free = null;
    e.seam = null;
    opts.open(g);
  }
  const off =
    kind === 'bell' || kind === 'glass'
      ? game.bus.on('toll', ({ at: from, radius }) => {
          if (going >= 0 || from.distanceTo(mid) > radius + w / 2) return;
          // It thinks about it for as long as the sound takes to arrive, and a little longer.
          answer = 0.12 + from.distanceTo(mid) * 0.03 + (kind === 'bell' ? 0.3 : 0);
          ring = 1;
        })
      : null;
  e.hit = (hit, g) => {
    if (going >= 0) return 'none';
    if (kind === 'thread') return 'none';
    if (kind === 'wax') {
      if (hit.element === 'heat') melt += 0.12;
      g.sound.play('hit-soft', hit.at, { pitch: 0.7, gain: 0.6 });
      g.fx.burst('lint', hit.at, { count: 3, color: WAX });
      return 'none';
    }
    ring = Math.max(ring, 0.6);
    g.sound.play(kind === 'bell' ? 'bell-low' : 'clink', hit.at, { gain: 0.35, pitch: kind === 'bell' ? 2.2 : 1.7 });
    return 'clink';
  };
  e.pogo = false;

  e.update = (dt, g) => {
    t += dt;
    if (going < 0 && opts.gone?.()) return void (e.gone = true);
    const { strokes } = chemistry(g);
    e.lit(dt);
    ring *= Math.exp(-dt * 1.7);
    if (hung) hung.rotation.set(Math.sin(t * 11) * 0.5 * ring, 0, Math.cos(t * 9) * 0.35 * ring);
    if (kind === 'glass' && going < 0) {
      inner.position.z = Math.sin(t * 90) * 0.012 * (0.15 + ring);
      hum ??= g.sound.loop?.('item', () => mid, { level: 0.25 });
      hum?.level(0.25 + 0.6 * ring);
    }
    if (answer >= 0 && (answer -= dt) < 0) {
      if (kind === 'bell') {
        g.sound.play('bell-high', mid, { pitch: 1.35, gain: 0.8 });
        ring = 1.5;
      }
      release(g);
      if (kind === 'glass') shatter(g);
    }
    if (kind === 'wax' && going < 0) warm(dt, g);
    if (kind === 'bell' && going < 0) {
      // It is the lit thing over a dark door.
      ink.setHex(0xe0b050);
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.9);
      strokes.card(put(0, h - 0.55, 0.4), 1.6 + ring * 1.6, 'halo', 0, ink, 0.24 + 0.16 * pulse + 0.4 * Math.min(1, ring), 1);
    }
    if (going < 0) return;
    going += dt;
    if (kind === 'wax' || (kind === 'thread' && look)) {
      inner.scale.y = Math.max(0.03, inner.scale.y - dt * 1.4);
      if (going > 0.7) e.gone = true;
    } else if (kind === 'bell') {
      if (going > 1.6) (e.hit = undefined), (going = 1.6);
    } else if (kind === 'thread' || going > 0.1) e.gone = true;
  };

  /** Flame against it. It gives from where it is hottest, sags, and stops the moment it is let alone. */
  function warm(dt: number, g: Game) {
    const p = g.player;
    let hot = 0;
    // On the face of it, whichever side you hold the flame from.
    const near = (v: V3, reach: number) => {
      b.copy(v).applyMatrix4(back.copy(node.matrixWorld).invert());
      return Math.abs(b.x) < w / 2 + reach * 0.5 && Math.abs(b.z) < reach && b.y > -0.4 && b.y < h + 0.6;
    };
    if (p.flame && near(a.copy(p.pos).addScaledVector(q.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)), 0.5).setY(p.pos.y + 0.8), 1.35)) hot = 1;
    else {
      const f = nearestFire(g, mid, w / 2 + 2);
      if (f && f !== p && near(f.pos, 1.5)) hot = 0.7;
      else if (e.matter!.heat > 0.5) hot = 0.5;
    }
    if (hot) {
      melt += (dt * hot) / 2.6;
      hum ??= g.sound.loop?.('fire', () => mid, { level: 0 });
      if (Math.random() < dt * 14) g.fx.burst('splash', put((Math.random() - 0.5) * w * 0.8, h * (0.2 + 0.7 * Math.random()), 0.2), { count: 1, color: 0xff7a52, speed: 1 });
      ink.setHex(0xff8a4a);
      chemistry(g).strokes.card(q.copy(mid).setY(at.y + h * 0.4), w * 0.9, 'halo', 0, ink, 0.3, 1);
    }
    crack += ((hot ? 1 : 0) - crack) * (1 - Math.exp(-dt * 5));
    hum?.level(crack * 0.8);
    if (e.matter) e.matter.heat = Math.max(0, e.matter.heat - dt);
    // The top goes first: it can be stepped over before the last of it is down.
    inner.scale.y = 1 - 0.72 * Math.min(1, melt);
    inner.scale.z = 1 + 0.8 * Math.min(1, melt);
    if (melt < 1) return;
    g.sound.play('hero.wick-out', mid, { pitch: 0.7, gain: 1.4 });
    g.shake(0.12, mid);
    release(g);
  }
  function shatter(g: Game) {
    g.sound.play('jar-break', mid, { pitch: 1.25 });
    g.sound.play('bell-high', mid, { pitch: 2, gain: 0.4 });
    g.shake(0.4, mid);
    g.hitstop(0.05);
    q.subVectors(mid, g.player.pos).setY(0).normalize().multiplyScalar(2);
    for (let i = 0; i < 5; i++) shards(g).burst(put(((i - 2) / 5) * w, h * (0.3 + 0.12 * i)), q, [0xcfe6e2, 0x9fc4c0, 0xffffff], 9, 0.13, 1.6);
    node.visible = false;
  }
  return e;
}
