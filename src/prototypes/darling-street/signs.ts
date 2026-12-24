import * as THREE from 'three';
import type { Frame, V3 } from './mesher';

interface Sign { q: V3[]; n: V3; text: string; bg: string; fg: string; small: boolean }

/** Painted lettering: shop names, street names and house numbers, on one shared sheet. */
export class Signs {
  private list: Sign[] = [];

  /** Centre x, bottom y, and depth z in the wall's frame. */
  add(f: Frame, x: number, y: number, z: number, w: number, h: number, text: string, bg: string, fg: string, small = false) {
    // Clear of its board, however thin a gap it was given.
    const o = z + 0.008, q = [f.at(x - w / 2, y, o), f.at(x + w / 2, y, o), f.at(x + w / 2, y + h, o), f.at(x - w / 2, y + h, o)];
    this.list.push({ q, n: [-f.uz, 0, f.ux], text, bg, fg, small });
  }

  build(): { geometry: THREE.BufferGeometry; atlas: THREE.CanvasTexture } {
    // Four boards to a row; a street with a great many shops needs a taller sheet.
    const rows = Math.ceil(new Set(this.list.filter((s) => !s.small).map((s) => `${s.text}|${s.bg}|${s.fg}`)).size / 4);
    const W = 2048, H = rows > 11 ? 2048 : 1024, c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const cells = new Map<string, [number, number, number, number]>();
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    let bx = 0, by = 0, sx = 0, sy = H - 60;
    for (const s of this.list) {
      const key = `${s.text}|${s.bg}|${s.fg}|${s.small}`;
      let cell = cells.get(key);
      if (!cell) {
        const cw = s.small ? 96 : 512, ch = s.small ? 58 : 72;
        if (s.small) {
          if (sx + cw > W) { sx = 0; sy -= 60; }
          cell = [sx, sy, cw, ch];
          sx += cw;
        } else {
          if (bx + cw > W) { bx = 0; by += 74; }
          cell = [bx, by, cw, ch];
          bx += cw;
        }
        cells.set(key, cell);
        g.fillStyle = s.bg;
        g.fillRect(cell[0], cell[1], cw, ch);
        g.fillStyle = s.fg;
        const size = s.small ? 40 : 46;
        g.font = `${s.small ? '700' : '600'} ${size}px Georgia, 'Times New Roman', serif`;
        // Letters are drawn to fill the board's true shape, so they aren't stretched on the wall.
        const w = Math.hypot(s.q[1][0] - s.q[0][0], s.q[1][2] - s.q[0][2]), h = s.q[2][1] - s.q[1][1];
        const squash = (cw / ch) * (h / w);
        g.save();
        g.translate(cell[0] + cw / 2, cell[1] + ch / 2 + 3);
        const fit = Math.min(1, (cw * 0.9) / (g.measureText(s.text).width * squash));
        g.scale(squash * fit, fit);
        g.fillText(s.text, 0, 0);
        g.restore();
      }
      const b = pos.length / 3, [cx, cy, cw, ch] = cell;
      s.q.forEach((p) => { pos.push(...p); nor.push(...s.n); });
      const u0 = (cx + 1) / W, u1 = (cx + cw - 1) / W, v0 = 1 - (cy + ch - 1) / H, v1 = 1 - (cy + 1) / H;
      uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(idx);
    const atlas = new THREE.CanvasTexture(c);
    atlas.colorSpace = THREE.NoColorSpace;
    atlas.anisotropy = 4;
    return { geometry, atlas };
  }
}
