/**
 * The two instruments. Left: a little loom beam with the hero's stitches sewn on the cloth. Right: a sewing tray with the thread bobbin, the pincushion and the lint.
 */
import { h } from '../../../lib/dom';
import type { Game } from '../game/types';
import { cross, ink, number, numberWidth, pen, weave, type Pen } from './pix';

const LW = 110,
  LH = 40,
  RW = 108,
  RH = 62;

/* ---------- parts that never change, painted once ---------- */

function gear(p: Pen, cx: number, cy: number, r: number, teeth: number) {
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * r - 1),
      y = Math.round(cy + Math.sin(a) * r - 1);
    p.box(x - 1, y - 1, 4, 4, ink.void);
    p.box(x, y, 2, 2, y < cy ? ink.iron4 : ink.iron2);
  }
  r -= 1.4;
  p.disc(cx, cy, r + 0.6, ink.void);
  p.disc(cx, cy, r - 0.4, ink.iron2);
  p.disc(cx - 0.5, cy - 0.5, r - 1.4, ink.iron3, r - 2.6);
  p.disc(cx, cy, 2.6, ink.void);
  p.disc(cx, cy, 1.6, ink.brass2);
}

function paintLeft(cells: number, step: number) {
  const p = pen(LW, LH);
  // the beam: a turned roller between a ratchet and a knob
  p.box(10, 5, 90, 9, ink.void);
  p.box(10, 6, 90, 7, ink.iron2);
  p.box(10, 6, 90, 1, ink.iron4);
  p.box(10, 7, 90, 1, ink.iron3);
  p.box(10, 11, 90, 2, ink.iron);
  for (const x of [17, 19, 95, 97]) {
    p.box(x, 5, 1, 9, ink.void);
    p.box(x + 1, 6, 1, 6, ink.brass);
    p.dot(x + 1, 6, ink.brass3);
  }
  p.disc(101, 9.5, 5.4, ink.void);
  p.disc(101, 9.5, 4.4, ink.iron2);
  p.disc(100.5, 9, 3.2, ink.iron3, 1.8);
  p.dot(99, 7, ink.iron5);
  gear(p, 10, 10, 8.4, 11);
  // pawl resting on the ratchet
  p.line(17, 2, 23, 4, ink.void, 3);
  p.line(18, 3, 23, 5, ink.iron5);
  // hanging cloth, with the fringe left on
  const cx = 21,
    cw = cells * step + 4;
  p.box(cx - 1, 13, cw + 2, 23, ink.void);
  weave(p, cx, 13, cw, 21, ink.cloth2, ink.cloth3, ink.cloth, ink.void);
  p.box(cx, 13, cw, 2, ink.void);
  p.box(cx, 14, cw, 1, ink.cloth);
  for (let i = 0; i < cw; i += 2) p.box(cx + i, 34, 1, i % 6 === 2 ? 3 : 2, i % 4 ? ink.cloth3 : ink.iron3);
  for (let y = 15; y < 34; y++) {
    p.dot(cx, y, y % 2 ? ink.iron3 : ink.iron2);
    p.dot(cx + cw - 1, y, y % 2 ? ink.iron2 : ink.cloth);
  }
  p.grain(4, 13);
  return { p, cx };
}

function paintRight(pinsMax: number) {
  const p = pen(RW, RH);
  // tray
  p.plate(0, 49, RW, 11);
  p.box(3, 60, 8, 2, ink.void);
  p.box(RW - 11, 60, 8, 2, ink.void);
  p.box(4, 60, 6, 1, ink.iron3);
  p.box(RW - 10, 60, 6, 1, ink.iron3);
  p.box(1, 50, RW - 3, 1, ink.iron3);
  // pincushion: felt gathered into segments by a cord, sitting in a cup
  const cx = 28,
    top = 28;
  for (let y = 0; y < 21; y++) {
    const w = Math.round(23 * Math.sqrt(1 - ((20 - y) / 21) ** 2 * 0.985));
    p.box(cx - w - 1, top + y, w * 2 + 2, 1, ink.void);
    for (let x = -w; x < w; x++) {
      const u = x / Math.max(1, w),
        seam = Math.abs(Math.sin(u * Math.PI * 1.5));
      const lit = u * -0.7 + (1 - y / 21) * 0.8 + (seam > 0.25 ? 0.2 : -0.6);
      p.dot(cx + x, top + y, lit > 0.72 ? '#c07a58' : lit > 0.2 ? ink.rust2 : lit > -0.35 ? ink.rust : '#4f2318');
    }
  }
  p.box(cx - 25, 46, 50, 4, ink.void);
  p.box(cx - 24, 46, 48, 2, ink.iron3);
  p.box(cx - 24, 46, 48, 1, ink.iron4);
  p.box(cx - 24, 48, 48, 1, ink.iron);
  // spindle and bobbin, no thread yet
  p.box(77, 0, 3, 50, ink.void);
  p.box(78, 0, 1, 6, ink.iron5);
  p.box(70, 9, 17, 36, ink.void);
  p.box(71, 9, 15, 35, ink.brass);
  p.box(72, 9, 3, 35, '#5d441f');
  p.box(82, 9, 3, 35, '#5d441f');
  for (const y of [5, 44]) {
    p.box(62, y, 33, 5, ink.void);
    p.box(63, y, 31, 1, ink.brass3);
    p.box(63, y + 1, 31, 2, ink.brass2);
    p.box(63, y + 3, 31, 1, ink.brass);
    p.box(74, y + 1, 9, 2, ink.brass);
  }
  // a rule beside it, for reading how much is left
  p.box(98, 7, 4, 43, ink.void);
  p.box(99, 8, 2, 42, ink.iron3);
  p.box(99, 8, 1, 42, ink.iron4);
  for (let i = 0; i <= 9; i++) p.box(97, Math.round(44 - (i * 35) / 9), i % 3 ? 3 : 4, 1, i % 3 ? ink.iron3 : ink.iron5);
  p.screw(49, 53, 1);
  p.screw(RW - 7, 53);
  p.grain(8, 15);
  const spots = [
    [10, 34, -5],
    [20, 31, -2],
    [29, 30, 1],
    [38, 32, 4],
    [45, 36, 7],
    [15, 38, -7],
    [34, 36, 3],
    [25, 37, -1],
  ].slice(0, Math.max(3, pinsMax));
  for (const [x, y] of spots) {
    p.dot(x, y, ink.void);
    p.dot(x + 1, y, '#d08e6c');
  }
  return { p, spots };
}

const tuft = ['..o.o..', '.ooooo.', 'oo-oo-o', '.o-o-oo', 'oo-o-o.', '.oo-oo.', '..o.-..'];
export interface Hud {
  el: HTMLElement;
  update(dt: number, game: Game): void;
  /** Bring it to full strength for a while. */
  wake(): void;
  scale(px: number): void;
}

export function makeHud(): Hud {
  const left = pen(LW, LH),
    right = pen(RW, RH);
  left.canvas.className = right.canvas.className = 'ul-inst';
  const lbox = h('div', { class: 'ul-inst-l', role: 'img' }, left.canvas),
    rbox = h('div', { class: 'ul-inst-r', role: 'img' }, right.canvas);
  const el = h('div', { class: 'ul-hud' }, lbox, rbox);

  let L = paintLeft(5, 16),
    R = paintRight(3);
  let sizes = '',
    seen = '',
    awake = 6,
    clock = 0;
  /** 1 = sewn, 0 = unpicked; eases towards the truth so you see the thread go. */
  const sewn: number[] = [];
  const fallen: { x: number; y: number; v: number; t: number }[] = [];
  let thread = -1,
    tug = 0,
    lint = -1,
    lintShown = 0,
    lintPop = 0,
    pins = -1,
    pinPop = 0,
    drawn = '';

  function stitch(p: Pen, x: number, y: number, s: number) {
    // needle holes first: they stay when the thread is gone
    for (const [i, j] of [
      [0, 0],
      [11, 0],
      [0, 11],
      [11, 11],
    ])
      p.dot(x + i, y + j, ink.void);
    if (s <= 0) {
      // the loose end it leaves behind
      p.art(x + 1, y + 2, ['..o....', '...o...', '...o...', '..o....', '.o.....', '.o..o..', '..oo...'], { o: ink.bone3 });
      return;
    }
    const n = Math.ceil(12 * Math.min(1, s * 2)),
      m = Math.ceil(12 * Math.max(0, s * 2 - 1));
    const leg = (count: number, back: boolean, a: string, b: string) => {
      for (let i = 0; i < count; i++) {
        const px = back ? x + 11 - i : x + i;
        // a fat strand: dark under it, twist across it
        p.box(px - 1, y + i + 1, 4, 2, ink.void);
        p.box(px - 1, y + i, 3, 1, i % 4 === 3 ? b : a);
        p.dot(px - 1, y + i, b);
        p.dot(px + 1, y + i, i % 4 === 1 ? '#fff8e2' : i % 4 === 3 ? b : a);
      }
    };
    leg(n, true, '#c4b896', '#8d8166');
    if (m) leg(m, false, ink.bone, '#a89b7b');
  }

  function drawLeft(game: Game) {
    const p = left,
      pl = game.player;
    p.clear();
    p.c.drawImage(L.p.canvas, 0, 0);
    const cells = Math.max(5, pl.hpMax),
      step = cells > 5 ? Math.floor(80 / cells) : 16;
    for (let i = 0; i < cells; i++) if (i < pl.hpMax) stitch(p, L.cx + 2 + i * step + 2, 18, sewn[i] ?? 0);
    // Places with nothing sewn in them yet: torn out, down to the holes the needle left and a stub of thread in each.
    for (let i = pl.hpMax; i < cells; i++)
      for (const [x, y] of [[0, 0], [11, 0], [0, 11], [11, 11]]) {
        const at = L.cx + 4 + i * step;
        p.dot(at + x, 18 + y, ink.void);
        for (const k of [1, 2]) p.dot(at + x + (x ? -k : k), 18 + y + (y ? -k : k), '#8d8166');
      }
    for (const f of fallen) p.art(Math.round(f.x), Math.round(f.y), ['.oo..', 'o..o.', '...oo'], { o: ink.bone });
  }

  function drawRight(game: Game) {
    const p = right,
      pl = game.player;
    p.clear();
    p.c.drawImage(R.p.canvas, 0, 0);
    // wound thread: one band per point, thicker towards the middle like a real bobbin
    const max = Math.max(1, pl.threadMax),
      band = max <= 9 ? 35 / 9 : 35 / max;
    for (let i = 0; i < Math.min(pl.thread, max); i++) {
      const y1 = Math.round(44 - i * band),
        y0 = Math.round(44 - (i + 1) * band),
        w = 10 + Math.round(3 * Math.sin(((i + 0.5) / max) * Math.PI)) - (i + 1 > pl.thread ? 3 : 0);
      for (let y = y0; y < y1; y++) {
        p.box(78 - w - 1, y, w * 2 + 3, 1, ink.void);
        for (let x = -w; x <= w; x++) {
          const lay = (x + y * 3) & 3,
            edge = Math.abs(x) / w;
          p.dot(78 + x, y, y === y1 - 1 ? ink.thread3 : edge > 0.85 ? ink.thread3 : lay === 0 || x > w * 0.45 ? ink.thread2 : x < -w * 0.1 && lay === 1 ? '#f6d487' : ink.thread);
        }
      }
    }
    // the free end
    if (pl.thread > 0) {
      const y = Math.round(44 - Math.min(pl.thread, max) * band) + 1;
      let x = 91;
      for (let i = 0; i < 12 && y + i < 48; i++) {
        p.box(Math.round(x) - 1, y + i, 3, 2, ink.void);
        p.dot(Math.round(x), y + i, i % 4 === 3 ? ink.thread2 : ink.thread);
        x += Math.cos(i * 0.7 + clock * 2 + tug * 6) * (0.45 + tug);
      }
    }
    // how much a mend costs
    const cost = game.tuning.combat?.mendCost ?? 6,
      my = Math.round(44 - cost * band);
    if (cost <= max) {
      const ready = pl.thread >= cost && pl.hp < pl.hpMax;
      const c = ready ? (Math.sin(clock * 6) > -0.4 ? ink.bone : ink.thread) : ink.iron4;
      p.box(98, my - 2, 9, 5, ink.void);
      p.box(98, my, 5, 1, c);
      cross(p, 103, my - 1, 3, c);
    }
    // pins, in the order they'd be drawn from the cushion
    for (let i = 0; i < Math.min(pl.pins, R.spots.length); i++) {
      const [x, y, lean] = R.spots[i];
      const pop = i === pl.pins - 1 ? Math.round(pinPop * 5) : 0,
        x1 = x + lean,
        y1 = y - 21 - pop;
      p.line(x + 1, y - pop, x1 + 1, y1, ink.void);
      p.line(x, y - pop, x1, y1, ink.iron5);
      p.disc(x1 + 0.5, y1 - 1, 2.6, ink.void);
      p.disc(x1 + 0.5, y1 - 1, 1.7, ink.bone);
      p.dot(x1 + 1, y1 - 1, ink.bone2);
    }
    // lint and thread counts, set into the tray
    const t = String(Math.round(lintShown));
    p.art(5, 51 - (lintPop > 0.5 ? 1 : 0), tuft, { o: ink.bone, '-': ink.bone2 });
    number(p, t, 15, 51, ink.bone, ink.void);
    const n = String(Math.floor(pl.thread));
    number(p, n, 79 - ((numberWidth(n) / 2) | 0), 51, pl.thread < 1 ? ink.iron4 : (pl.cold ?? 0) > 0.6 ? '#a9c0c6' : ink.thread, ink.void);
  }

  return {
    el,
    wake() {
      awake = Math.max(awake, 5);
    },
    scale(px) {
      for (const p of [left, right]) {
        p.canvas.style.width = p.w * px + 'px';
        p.canvas.style.height = p.h * px + 'px';
      }
    },
    update(dt, game) {
      const pl = game.player;
      clock += dt;
      const size = [pl.hpMax, pl.pinsMax].join();
      if (size !== sizes) {
        sizes = size;
        const cells = Math.max(5, pl.hpMax);
        L = paintLeft(cells, cells > 5 ? Math.floor(80 / cells) : 16);
        R = paintRight(pl.pinsMax);
      }
      const now = [pl.hp, pl.hpMax, Math.floor(pl.thread), pl.pins, pl.lint, (pl.cold ?? 0) > 0.6].join();
      const same = now === seen;
      if (!same) {
        seen = now;
        awake = 5;
        lbox.setAttribute('aria-label', `Stitches ${Math.ceil(pl.hp)} of ${pl.hpMax}.`);
        rbox.setAttribute('aria-label', `Thread ${Math.floor(pl.thread)} of ${pl.threadMax}. Pins ${pl.pins} of ${pl.pinsMax}. Lint ${pl.lint}.`);
      }
      const urgent = pl.hp <= 2 || pl.aiming || pl.mending || pl.lock;
      if (urgent) awake = Math.max(awake, 1.5);
      awake -= dt;
      el.classList.toggle('is-idle', awake <= 0);

      // ease everything towards the truth
      let busy = tug > 0.02;
      sewn.length = Math.min(sewn.length, pl.hpMax);
      const had = sewn.length;
      for (let i = 0; i < pl.hpMax; i++) {
        // while mending, the next stitches go in as you watch
        const sewing = (pl.mending ?? 0) * (game.tuning.combat?.mendHeal ?? 3) - Math.max(0, i - pl.hp);
        const want = Math.max(0, Math.min(1, Math.max(pl.hp - i, pl.mending ? sewing : 0))),
          // a place that was not there a moment ago is sewn in front of one's eyes
          was = sewn[i] ?? (had ? 0 : want);
        sewn[i] = want > was ? Math.min(want, was + dt * (pl.mending ? 6 : 3)) : Math.max(want, was - dt * 5);
        if (sewn[i] !== was) {
          busy = true;
          if (want < was && was > 0.5 && sewn[i] <= 0.5) fallen.push({ x: L.cx + 6 + i * (pl.hpMax > 5 ? Math.floor(80 / pl.hpMax) : 16), y: 24, v: -20, t: 0 });
        }
      }
      for (let i = fallen.length; i--; ) {
        const f = fallen[i];
        f.v += dt * 130;
        f.y += f.v * dt;
        f.x += Math.sin((f.t += dt) * 14) * dt * 16;
        busy = true;
        if (f.y > LH) fallen.splice(i, 1);
      }
      if (thread >= 0 && Math.floor(pl.thread) !== Math.floor(thread)) tug = 1;
      thread = pl.thread;
      tug *= Math.exp(-dt * 5);
      if (pins >= 0 && pl.pins > pins) pinPop = 1;
      if (pins !== pl.pins) busy = true;
      pins = pl.pins;
      pinPop = Math.max(0, pinPop - dt * 5);
      if (lint < 0) lintShown = pl.lint;
      if (lint >= 0 && pl.lint !== lint) lintPop = 1;
      lint = pl.lint;
      lintPop = Math.max(0, lintPop - dt * 4);
      if (lintShown !== lint) {
        const gap = lint - lintShown;
        lintShown = Math.abs(gap) < 0.6 ? lint : lintShown + gap * Math.min(1, dt * 9);
        busy = true;
      }
      if (pinPop || lintPop || (pl.thread >= 6 && pl.hp < pl.hpMax)) busy = true;
      const key = now + size;
      if (busy || key !== drawn) {
        drawn = key;
        drawLeft(game);
        drawRight(game);
      }
    },
  };
}
