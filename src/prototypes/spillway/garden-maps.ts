import * as T from 'three';

// The tiles are painted in local coordinates. A cut stem starts at the bottom
// centre, flowers are viewed from above.
export const tile = {
  crown: 0,
  shrub: 3,
  ivy: 4,
  fern: 6,
  nettle: 7,
  grass: 8,
  oat: 10,
  sedge: 11,
  daisy: 12,
  poppy: 13,
  clover: 14,
  yarrow: 15,
};

export function gardenMaps() {
  let seed = 2897;
  function rnd(min = 0, max = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + ((max - min) * seed) / 4294967296;
  }
  function surface(size: number) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    return c.getContext('2d', { willReadFrequently: true })!;
  }
  const sheet = surface(1536);
  const { sin, cos, PI } = Math;
  const tau = 2 * PI;
  const ink = (r: number, g: number, b: number) =>
    'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
  const green = (t: number) => ink(12 + 159 * t, 47 + 154 * t, 39 + 38 * t);
  function vein(x: number, y: number, dx: number, dy: number, w: number, color: string) {
    sheet.beginPath();
    sheet.moveTo(x, y);
    sheet.lineTo(x + dx, y + dy);
    sheet.lineWidth = w;
    sheet.strokeStyle = color;
    sheet.stroke();
  }

  // The two sides of the midrib catch different amounts of sunlight.
  function leaf(x: number, y: number, dx: number, dy: number, width: number, shade: number) {
    const l = Math.hypot(dx, dy);
    const wx = (dy * width) / l,
      wy = (-dx * width) / l;
    const bend = rnd(-0.27, 0.27);
    const midX = x + dx * 0.47 + bend * wx;
    const midY = y + dy * 0.47 + bend * wy;
    for (const sign of [-1, 1]) {
      sheet.beginPath();
      sheet.moveTo(x, y);
      sheet.bezierCurveTo(
        x + dx * 0.25 + wx * sign,
        y + dy * 0.25 + wy * sign,
        midX + wx * sign,
        midY + wy * sign,
        x + dx,
        y + dy,
      );
      sheet.quadraticCurveTo(midX, midY, x, y);
      sheet.fillStyle = green(shade + sign * 0.063);
      sheet.fill();
    }
    if (width > 8) vein(x, y, dx * 0.78, dy * 0.78, width * 0.08, green(shade + 0.16));
  }

  function spray(large: boolean) {
    // Draw whole shoots back to front so the silhouettes end in distinct
    // leaflets, with open air in between rather than a circular outline.
    const count = large ? 7 : 14;
    for (let i = 0; i < count; i++) {
      const t = ((i * 0.618) % 1) - 0.5;
      const tx = t * 354 + 277,
        ty = rnd(57, 167) + t * t * 590;
      const bend = rnd(-66, 66);
      const stem = (s: number) => 256 + (tx - 256) * s + bend * sin(PI * s);
      let px = 256,
        py = 512;
      const n = large ? 7 : 10;
      for (let j = 1; j <= n; j++) {
        const s = j / n;
        const x = stem(s),
          y = 512 + s * (ty - 512);
        vein(px, py, x - px, y - py, (1 - s) * 5 + 1.7, large ? '#75834b' : '#54472e');
        px = x;
        py = y;
        if (s < 0.22) continue;
        for (const side of [-1, 1]) {
          const a = side * rnd(0.36, 1.58) + t * 0.65;
          const len = rnd(27, 51) * (large ? 1.46 : 1);
          const dx = sin(a) * len,
            dy = -cos(a) * len;
          const light = 0.04 + 0.39 * s + (0.21 * i) / count + rnd(-0.16, 0.16);
          if (!large) {
            const bx = x + dx * 0.58,
              by = y + dy * 0.58;
            vein(x, y, bx - x, by - y, 1.8, '#697139');
            for (let k = -1; k <= 1; k++) {
              const b = a + k * 0.86;
              const l = len * rnd(0.55, 1);
              leaf(bx, by, sin(b) * l, -cos(b) * l, l * rnd(0.23, 0.42), light + rnd(-0.15, 0.15));
            }
          } else leaf(x, y, dx, dy, len * 0.42, light);
        }
      }
    }
  }

  function ivy(sparse: boolean) {
    const phase = rnd(0, tau);
    let px = 256,
      py = 512;
    for (let i = 1; i <= 16; i++) {
      const t = i / 16;
      const x = 256 + 36 * sin(t * tau + phase) * sin(t * PI),
        y = 512 - i * 32;
      vein(px, py, x - px, y - py, 6, '#597334');
      px = x;
      py = y;
      if (i > 12 || (sparse && i % 3 === 0)) continue;
      for (const s of [-1, 1]) {
        const len = rnd(35, 119) * (1 - 0.34 * t);
        const xx = x + s * len,
          yy = y - rnd(8, 59);
        vein(x, y, xx - x, yy - y, 3, '#748438');
        const tint = rnd(0.16, 0.67);
        sheet.save();
        sheet.translate(xx, yy);
        sheet.rotate(s * rnd(0.16, 1.21));
        const scale = rnd(1.03, 1.58) * (sparse ? 0.87 : 1);
        sheet.scale(scale, scale);
        // Five-lobed ivy with a folded central point and pale veins.
        sheet.beginPath();
        sheet.moveTo(0, 0);
        sheet.bezierCurveTo(-16, 16, -38, 0, -55, 8);
        sheet.quadraticCurveTo(-33, -24, -51, -45);
        sheet.quadraticCurveTo(-15, -38, 0, -93);
        sheet.quadraticCurveTo(10, -46, 45, -51);
        sheet.quadraticCurveTo(35, -21, 59, 3);
        sheet.quadraticCurveTo(26, -1, 0, 0);
        const g = sheet.createLinearGradient(-33, 0, 24, -28);
        g.addColorStop(0, green(tint - 0.05));
        g.addColorStop(0.53, green(tint + 0.11));
        g.addColorStop(0.55, green(tint - 0.04));
        g.addColorStop(1, green(tint));
        sheet.fillStyle = g;
        sheet.fill();
        for (let k = -2; k <= 2; k++) vein(0, 0, k * 19, -76 + Math.abs(k) * 35, 1.7, green(tint + 0.22));
        sheet.restore();
      }
    }
  }

  function fern() {
    let px = 256,
      py = 512;
    for (let i = 1; i <= 23; i++) {
      const t = i / 23,
        y = 512 - t * 464;
      const x = 256 + 36 * sin(t * 5);
      vein(px, py, x - px, y - py, 8 - t * 6, '#aab45b');
      px = x;
      py = y;
      if (i < 3) continue;
      for (const s of [-1, 1]) {
        const dx = s * (16 + 153 * sin(PI * Math.pow(t, 0.73))) * rnd(0.78, 1.06);
        const dy = -rnd(28, 62);
        const shade = 0.29 + 0.47 * t + rnd(-0.16, 0.09);
        leaf(x, y, dx, dy, 11, shade);
        for (let j = 1; j < 9; j++) {
          const u = j / 10;
          for (const side of [-1, 1])
            leaf(x + dx * u, y + dy * u, dx * 0.12, side * 11 - 5, 6.2, shade + rnd(-0.15, 0.12));
        }
      }
    }
  }

  function tuft(kind: number) {
    const oats = kind === tile.oat;
    const sedge = kind === tile.sedge;
    const n = oats ? 16 : sedge ? 29 : 86;
    for (let i = 0; i < n; i++) {
      const x = 256 + rnd(-102, 102);
      const sway = (x - 256) * 0.62 + rnd(-118, 125);
      const tx = Math.max(18, Math.min(488, x + sway));
      const ty = rnd(oats ? 95 : 23, oats ? 282 : 368) + Math.abs(sway) * 0.38;
      const width = sedge ? rnd(9, 21) : rnd(2.4, 6.4);
      // Split a big tuft into small fans at the soil line. Space between
      // the roots avoids a straight, opaque seam where the stems emerge.
      const foot = x + (sedge ? 13 : 9) * sin((x - 256) * (sedge ? 0.091 : 0.135));
      const base = sedge ? width * 0.45 : width * 0.68;
      const mx = x + 0.18 * sway,
        my = ty + rnd(-64, 90);
      const t = rnd(0.27, 0.84) + (kind === 9 ? 0.12 : 0);
      sheet.beginPath();
      sheet.moveTo(foot - base, 512);
      sheet.quadraticCurveTo(mx - width, my, tx, ty);
      sheet.quadraticCurveTo(mx + width, my, foot + base, 512);
      const g = sheet.createLinearGradient(x, 512, x, ty);
      g.addColorStop(0, '#213820');
      g.addColorStop(0.19, '#344923');
      g.addColorStop(0.57, green(t * 0.78));
      g.addColorStop(1, oats ? '#d5ad55' : green(t + 0.15));
      sheet.fillStyle = g;
      sheet.fill();
      if (!oats) continue;
      const dx = rnd(12, 52);
      vein(tx, ty + 4, dx, -77, 2.7, '#eab765');
      for (let k = 0; k < 15; k++) {
        const u = k / 15;
        const side = k % 2 ? 1 : -1;
        const sx = tx + dx * u,
          sy = ty - 73 * u;
        vein(sx, sy, dx * 0.18 + side * 5, -14, 6 - u * 2, k % 3 ? '#ebc478' : '#ffecae');
        vein(sx, sy, dx * 0.31 + side * 8, -22, 1, '#ffdf8e');
      }
    }
  }

  function flower(red: boolean) {
    sheet.save();
    sheet.translate(256, 256);
    const count = red ? 9 : 26;
    for (let i = 0; i < count; i++) {
      sheet.rotate(2.4);
      const r = rnd(160, 235);
      const w = red ? rnd(98, 165) : rnd(18, 38);
      const g = sheet.createLinearGradient(0, 0, 0, -r);
      g.addColorStop(0, red ? '#340e0d' : '#ca8138');
      g.addColorStop(0.54, red ? '#f12d0c' : '#faebdb');
      g.addColorStop(1, red ? '#ff7735' : '#fffef8');
      sheet.fillStyle = g;
      sheet.beginPath();
      sheet.moveTo(0, 0);
      sheet.bezierCurveTo(-w, -r * 0.47, -w, -r, -4, -r + 3);
      sheet.bezierCurveTo(w, -r - 5, w * 0.78, -r * 0.55, 0, 0);
      sheet.fill();
    }
    for (let i = 0; i < 380; i++) {
      const r = Math.sqrt(rnd()) * 52,
        a = rnd(0, tau);
      sheet.beginPath();
      sheet.arc(r * cos(a), r * sin(a), rnd(3, 8), 0, tau);
      sheet.fillStyle = red ? (i % 5 ? '#412a18' : '#ffd960') : i % 3 ? '#ffca31' : '#e98e13';
      sheet.fill();
    }
    sheet.restore();
  }

  for (let i = 0; i < 16; i++) {
    sheet.save();
    sheet.translate((i % 4) * 384, Math.floor(i / 4) * 384);
    sheet.scale(0.75, 0.75);
    sheet.beginPath();
    sheet.rect(5, 4, 502, 508);
    sheet.clip();
    if (i <= 3) spray(i === 3);
    else if (i <= 5) ivy(i === 5);
    else if (i === tile.fern) fern();
    else if (i === tile.nettle) {
      for (let j = 0; j < 11; j++) {
        const a = (j / 10 - 0.5) * 2;
        const len = rnd(292, 462) * (1 - Math.abs(a) * 0.55);
        leaf(256, 512, len * sin(a), -len * cos(a), len * 0.16, rnd(0.22, 0.71));
      }
    } else if (i < tile.daisy) tuft(i);
    else if (i < tile.clover) flower(i === tile.poppy);
    else if (i === tile.clover) {
      for (let j = 0; j < 29; j++) {
        const x = rnd(56, 456),
          y = rnd(58, 395);
        vein(256, 512, x - 256, y - 512, 4, '#647838');
        sheet.save();
        sheet.translate(x, y);
        sheet.rotate(rnd(0, tau));
        for (let k = 0; k < 3; k++) {
          sheet.rotate(tau / 3);
          const r = rnd(27, 46),
            t = rnd(0.2, 0.68);
          sheet.beginPath();
          sheet.moveTo(0, 0);
          sheet.bezierCurveTo(-1.12 * r, -r * 0.5, -0.41 * r, -r * 1.38, 0, -0.91 * r);
          sheet.bezierCurveTo(0.41 * r, -r * 1.38, 1.12 * r, -r * 0.5, 0, 0);
          sheet.fillStyle = green(t);
          sheet.fill();
          vein(0, 0, 0, -r * 0.79, 2, green(t + 0.16));
        }
        sheet.restore();
      }
    } else {
      for (let j = 0; j < 5; j++) {
        const x = rnd(78, 434),
          y = rnd(70, 233);
        vein(256, 512, x - 256, y - 512, 5, '#688539');
        for (let k = 0; k < 23; k++) {
          const a = rnd(0, tau),
            r = rnd(0, 67);
          const tx = x + r * cos(a),
            ty = y + r * sin(a) * 0.6;
          vein(x, y + 22, tx - x, ty - y - 22, 2, '#9aa753');
          sheet.beginPath();
          sheet.arc(tx, ty, rnd(4, 11), 0, tau);
          sheet.fillStyle = k % 3 ? '#fffada' : '#ffeb96';
          sheet.fill();
        }
      }
    }
    sheet.restore();
  }

  // Preserve colour along cut edges in smaller mip levels. Otherwise black
  // transparent texels make a dark halo around every tuft and branch.
  const size = sheet.canvas.width;
  const pixels = sheet.getImageData(0, 0, size, size).data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]) continue;
    pixels[i] = 79;
    pixels[i + 1] = 117;
    pixels[i + 2] = 50;
  }
  const leaves = new T.DataTexture(new Uint8Array(pixels.buffer), size, size);
  leaves.colorSpace = T.SRGBColorSpace;
  leaves.flipY = true;
  leaves.generateMipmaps = true;
  leaves.minFilter = T.LinearMipmapLinearFilter;
  leaves.magFilter = T.LinearFilter;
  leaves.anisotropy = 2;
  leaves.needsUpdate = true;

  const bark = surface(512);
  bark.fillStyle = '#70604b';
  bark.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) {
    const x = rnd(0, 512),
      y = rnd(-35, 520),
      h = rnd(6, 49);
    const v = rnd(53, 156);
    bark.fillStyle = ink(v, 0.83 * v, 0.7 * v);
    bark.beginPath();
    bark.ellipse(x + 5 * sin(0.13 * y), y, rnd(0.6, 4), h * 0.52, rnd(-0.29, 0.27), 0, tau);
    bark.fill();
  }
  const wood = new T.CanvasTexture(bark.canvas);
  wood.colorSpace = T.SRGBColorSpace;
  wood.wrapS = wood.wrapT = T.RepeatWrapping;

  // Continuous, tileable loam. Combine coarse moss patches, fine grit, and
  // individual flecks of gravel before the GPU generates the mip chain.
  const sizeSoil = 512;
  const field = new Float32Array(sizeSoil * sizeSoil);
  for (const freq of [4, 16, 64, 128]) {
    const noise = Float32Array.from({ length: freq * freq }, () => rnd(-1, 1));
    for (let y = 0; y < sizeSoil; y++) {
      const fy = (y * freq) / sizeSoil,
        v = Math.floor(fy);
      const r0 = v * freq,
        r1 = ((v + 1) % freq) * freq;
      for (let x = 0; x < sizeSoil; x++) {
        const fx = (x * freq) / sizeSoil,
          u = Math.floor(fx),
          next = (u + 1) % freq;
        const a = noise[r0 + u] + (fx - u) * (noise[r0 + next] - noise[r0 + u]);
        const b = noise[r1 + u] + (fx - u) * (noise[r1 + next] - noise[r1 + u]);
        field[x + y * sizeSoil] += (a + (fy - v) * (b - a)) / Math.pow(freq, 0.19);
      }
    }
  }
  const rgb = new Uint8Array(field.length * 4);
  for (let i = 0; i < field.length; i++) {
    const green = T.MathUtils.smoothstep(field[i], -0.48, 0.36);
    const grit = rnd(-24, 21) + (rnd() < 0.04 ? rnd(16, 44) : 0);
    rgb[4 * i] = 66 + 18 * green + grit;
    rgb[4 * i + 1] = 49 + 50 * green + grit;
    rgb[4 * i + 2] = 35 + 9 * green + grit * 0.72;
    rgb[4 * i + 3] = 255;
  }
  const soil = new T.DataTexture(rgb, sizeSoil, sizeSoil);
  soil.colorSpace = T.SRGBColorSpace;
  soil.wrapS = soil.wrapT = T.RepeatWrapping;
  soil.generateMipmaps = true;
  soil.minFilter = T.LinearMipmapLinearFilter;
  soil.magFilter = T.LinearFilter;
  soil.anisotropy = 4;
  soil.needsUpdate = true;
  return { leaves, wood, soil };
}
