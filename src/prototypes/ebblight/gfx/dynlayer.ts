// The dynamic pixel layer and the lamp list (contracts sections 5 and 6; ENGINE.md 0.6, 3.2 c).
// Everything that moves is written here as palette-indexed pixels, once per rendered frame, into
// one RGBA8 buffer of W x H that the pipeline uploads whole:
//   r = palette index + 1 (0 = empty)   g = DYN mode | flags   b = parameter   a = bloom 0..255
// Writes are in world px and clipped to the visible room. Later writes win, except THIN, which
// never replaces a pixel already written this frame (a translucent web stays behind a body).
// At most MAX_DYN_PIXELS distinct pixels per frame; past the cap new pixels are dropped (the
// drawing order puts the farthest small animals last). Node-safe: no DOM, no WebGL.
import { DYN, H, MAX_DYN_PIXELS, MAX_SMALL_LAMPS, MAX_TRACK, W, type DynLayer, type LampList, type MotionTrace, type Pal } from '../contracts';

export function createDynLayer(): DynLayer {
  const px = new Uint8Array(W * H * 4);
  let ox = 0, oy = 0;
  // blit's word views of the tone grids it reads (the creatures' shared scratch grid, the player's
  // own): made once a grid, kept in a few slots, so no frame makes one
  const wBufs: (ArrayBufferLike | null)[] = [null, null, null, null];
  const wViews: (Uint32Array | null)[] = [null, null, null, null];
  let wNext = 0;
  const wordsOf = (buf: ArrayBufferLike): Uint32Array => {
    for (let k = 0; k < 4; k++) if (wBufs[k] === buf) return wViews[k]!;
    const v = new Uint32Array(buf, 0, buf.byteLength >> 2);
    wBufs[wNext] = buf; wViews[wNext] = v; wNext = (wNext + 1) & 3;
    return v;
  };
  const write = (wx: number, wy: number, idx1: number, g: number, b: number, a: number): void => {
    const x = Math.floor(wx) - ox, y = Math.floor(wy) - oy;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    if (px[o] !== 0) {
      if ((g & DYN.MODE_MASK) === DYN.THIN) return;
    } else {
      if (layer.count >= MAX_DYN_PIXELS) return;
      layer.count++;
    }
    px[o] = idx1; px[o + 1] = g; px[o + 2] = b; px[o + 3] = a;
  };
  const layer: DynLayer = {
    px,
    count: 0,
    clear(x, y) {
      px.fill(0);
      layer.count = 0;
      ox = Math.round(x); oy = Math.round(y);
    },
    put(wx, wy, pal: Pal, mode = DYN.INK, param = 0) { write(wx, wy, pal + 1, mode, param, 0); },
    glow(wx, wy, pal: Pal, bloom) {
      write(wx, wy, pal + 1, DYN.INK | DYN.KEEP_WET, 0, bloom < 0 ? 0 : bloom > 255 ? 255 : bloom | 0);
    },
    line(wx0, wy0, wx1, wy1, pal: Pal, mode = DYN.INK) {
      // Bresenham with the diagonal step taken in one move: 1 px wide, no L corners.
      let x = Math.floor(wx0), y = Math.floor(wy0);
      const x1 = Math.floor(wx1), y1 = Math.floor(wy1);
      const dx = Math.abs(x1 - x), dy = -Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1;
      let err = dx + dy;
      for (let guard = 0; guard < 4096; guard++) {
        write(x, y, pal + 1, mode, 0, 0);
        if (x === x1 && y === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x += sx; }
        if (e2 <= dx) { err += dx; y += sy; }
      }
    },
    blit(tones, tw, th, wx, wy, flip, ramp) {
      // Round 3 (PF1, PF3; the Lintel builder's request): write() inlined, the ramp's entry read
      // once per run of one tone, rows outside the room skipped whole. The same pixels, in the same
      // order, under the same THIN and MAX_DYN_PIXELS rules as a write() per cell.
      const bx = (Math.floor(wx) - ox) | 0, by = (Math.floor(wy) - oy) | 0;
      let count = layer.count, last = -1, i1 = 0, g = 0, pb = 0, pa = 0, thin = false;
      const w32 = tw * th >= 256 ? wordsOf(tones.buffer) : null;   // tiny grids (a Stud's) go cell by cell
      const base = tones.byteOffset;
      for (let ty = 0; ty < th; ty++) {
        const y = by + ty;
        if (y < 0 || y >= H) continue;
        const row = ty * tw, orow = y * W;
        for (let tx = 0; tx < tw; tx++) {
          // four empty cells at a time where the grid's bytes line up with a word (a sparse box)
          const k = base + row + tx;
          if (w32 !== null && (k & 3) === 0 && tx + 4 <= tw && w32[k >> 2] === 0) { tx += 3; continue; }
          const t = tones[row + tx];
          if (t === 0) continue;
          if (t !== last) {
            const r = t * 4;
            last = t; i1 = ramp[r]; g = ramp[r + 1]; pb = ramp[r + 2]; pa = ramp[r + 3];
            thin = (g & DYN.MODE_MASK) === DYN.THIN;
          }
          if (i1 === 0) continue;
          const x = bx + (flip ? tw - 1 - tx : tx);
          if (x < 0 || x >= W) continue;
          const o = (orow + x) * 4;
          if (px[o] !== 0) {
            if (thin) continue;
          } else {
            if (count >= MAX_DYN_PIXELS) continue;
            count++;
          }
          px[o] = i1; px[o + 1] = g; px[o + 2] = pb; px[o + 3] = pa;
        }
      }
      layer.count = count;
    },
  };
  return layer;
}

/** The rig points of one creature for the principles sheets (contracts `MotionTrace`, R14). Off in
 *  play; a rig writes only while `on` and only for creature `id`. */
export function createMotionTrace(): MotionTrace {
  const m: MotionTrace = {
    on: false, id: -1, n: 0,
    kind: new Uint8Array(MAX_TRACK), x: new Float32Array(MAX_TRACK), y: new Float32Array(MAX_TRACK),
    flesh: -1, iron: -1,
    clear() { m.n = 0; m.flesh = -1; m.iron = -1; },
    put(kind, wx, wy) {
      if (m.n >= MAX_TRACK) return;
      m.kind[m.n] = kind; m.x[m.n] = wx; m.y[m.n] = wy;
      m.n++;
    },
  };
  return m;
}

export function createLampList(): LampList {
  const lamps: LampList = {
    heroOn: false, heroX: 0, heroY: 0, heroRadius: 16, heroGain: 0,
    small: new Float32Array(MAX_SMALL_LAMPS * 4),
    smallCount: 0,
    clear() { lamps.heroOn = false; lamps.smallCount = 0; },
    addSmall(wx, wy, radius, gain) {
      if (lamps.smallCount >= MAX_SMALL_LAMPS) return false;
      const o = lamps.smallCount++ * 4;
      lamps.small[o] = wx; lamps.small[o + 1] = wy;
      lamps.small[o + 2] = radius < 7 ? 7 : radius > 10 ? 10 : radius;
      lamps.small[o + 3] = gain;
      return true;
    },
  };
  return lamps;
}
