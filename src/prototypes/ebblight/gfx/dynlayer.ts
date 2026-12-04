// STUB(foundation): replace this file
// Owner: render (assignment 6). `DynLayer` and `LampList` (contracts sections 5 and 6).
// The stub is a straightforward working version of both. Node-safe.
import { DYN, H, MAX_DYN_PIXELS, MAX_SMALL_LAMPS, W, type DynLayer, type LampList, type Pal } from '../contracts';

export function createDynLayer(): DynLayer {
  const px = new Uint8Array(W * H * 4);
  let ox = 0, oy = 0;
  const write = (wx: number, wy: number, idx1: number, g: number, b: number, a: number) => {
    const x = Math.floor(wx) - ox, y = Math.floor(wy) - oy;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    if ((g & DYN.MODE_MASK) === DYN.THIN && px[o] !== 0) return;
    if (px[o] === 0) {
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
    glow(wx, wy, pal: Pal, bloom) { write(wx, wy, pal + 1, DYN.INK | DYN.KEEP_WET, 0, bloom); },
    line(wx0, wy0, wx1, wy1, pal: Pal, mode = DYN.INK) {
      let x = Math.floor(wx0), y = Math.floor(wy0);
      const x1 = Math.floor(wx1), y1 = Math.floor(wy1);
      const dx = Math.abs(x1 - x), dy = -Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        write(x, y, pal + 1, mode, 0, 0);
        if (x === x1 && y === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x += sx; }
        if (e2 <= dx) { err += dx; y += sy; }
      }
    },
    blit(tones, tw, th, wx, wy, flip, ramp) {
      const bx = Math.floor(wx), by = Math.floor(wy);
      for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
        const t = tones[ty * tw + tx];
        if (t === 0) continue;
        const r = t * 4;
        write(bx + (flip ? tw - 1 - tx : tx), by + ty, ramp[r], ramp[r + 1], ramp[r + 2], ramp[r + 3]);
      }
    },
  };
  return layer;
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
      lamps.small[o] = wx; lamps.small[o + 1] = wy; lamps.small[o + 2] = radius; lamps.small[o + 3] = gain;
      return true;
    },
  };
  return lamps;
}
