import * as T from 'three';
import { breachRadius, type Game } from './game';
import { crackMask } from './scans';
const tau = Math.PI * 2;
const crack = new Image();
if (crackMask) crack.src = crackMask;

function stamp(c: CanvasRenderingContext2D, x: number, y: number) {
  c.save();
  // Limit the stamp in world space before rotating its radial splinters.
  const left = Math.floor((x + 67.5) / 135) * 135 - 67.5;
  const top = Math.floor(y / 122.4) * 122.4;
  c.beginPath();
  c.rect(left + 1.2, top + 1.2, 132.6, 120);
  c.clip();
  c.translate(x, y);
  c.rotate(Math.sin(x * 0.8 + y));
  c.beginPath();
  c.arc(0, 0, breachRadius, 0, tau);
  c.clip();
  let seed = (x * 401 + y * 877) | 0;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  type Pt = [number, number];
  function seam(a: Pt, b: Pt, w: number) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    c.beginPath();
    c.moveTo(...a);
    for (let i = 1; i < 5; i++) {
      const k = (random() - 0.5) * 0.116;
      c.lineTo(a[0] + (dx * i) / 5 - dy * k, a[1] + (dy * i) / 5 + dx * k);
    }
    c.lineTo(...b);
    c.lineWidth = w * 2.16;
    c.strokeStyle = '#808080';
    c.stroke();
    c.save();
    c.translate(-0.41, -0.65);
    c.strokeStyle = '#8080ff';
    c.lineWidth = w * 1.05;
    c.stroke();
    c.restore();
  }
  const spokes = Array.from({ length: 19 }, (_, i) => {
    const angle = (tau * (i + random() * 0.68)) / 19;
    const length = 0.65 + random() * 0.35;
    return [0, 5, 11, 21, 37, 56, 77].map((d): Pt => {
      const a = angle + 0.22 * (random() - 0.5);
      const r = d * length * (0.89 + 0.18 * random());
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
  });
  spokes.forEach((line, i) => {
    const next = spokes[(i + 1) % spokes.length];
    for (let j = 1; j < line.length; j++) {
      const p = line[j],
        a = line[j - 1],
        b = next[j];
      if (random() < 1.24 - j * 0.17) {
        c.beginPath();
        c.moveTo(...p);
        c.lineTo(...a);
        c.lineTo(...next[j - 1]);
        c.lineTo(...b);
        c.closePath();
        // RG stores the tilt of each facet, B separates bevels from deep cuts.
        const slope = random() * tau;
        const force = 36 + random() * 76;
        c.fillStyle = `rgb(${128 + Math.cos(slope) * force} ${128 + Math.sin(slope) * force} 0)`;
        c.fill();
        seam(p, b, 0.25 + random() * 0.48);
      }
      seam(a, p, (1.34 - j * 0.105) * (0.64 + random() * 0.62));
      if (j > 2 && random() < 0.61) {
        const f: Pt = [
          p[0] + (p[0] - a[0]) * 0.43 + (b[0] - p[0]) * 0.62,
          p[1] + (p[1] - a[1]) * 0.43 + (b[1] - p[1]) * 0.62,
        ];
        seam(p, f, 0.32);
      }
    }
    if (crack.naturalWidth && i % 4 === 0) {
      c.save();
      c.rotate(Math.atan2(line[5][1], line[5][0]));
      c.globalAlpha = 0.58;
      c.drawImage(crack, 3, -9, 65, 21);
      c.restore();
    }
  });

  c.restore();
}

// Cache a window of world-space damage. Rebuild on a new hit or when
// the camera leaves the padded area, never for individual frames of a shake.
export function fractureField() {
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d')!;
  const map = new T.CanvasTexture(canvas);
  map.flipY = false;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  const window = new T.Vector4();
  const active = { value: false };
  let previous: Game['fractures'] | undefined,
    count = -1,
    maskWidth = 0;
  function update(g: Game, x: number, y: number) {
    if (!g.fractures.length) {
      active.value = false;
      previous = undefined;
      return;
    }
    const height = Math.ceil(g.h) + 256;
    if (
      previous === g.fractures &&
      count === g.fractures.length &&
      maskWidth === crack.naturalWidth &&
      window.w === height &&
      x >= window.x &&
      x + 600 <= window.x + window.z &&
      y >= window.y &&
      y + g.h <= window.y + height
    )
      return;
    previous = g.fractures;
    count = previous.length;
    maskWidth = crack.naturalWidth;
    window.set(Math.floor(x) - 128, Math.floor(y) - 128, 856, height);
    active.value = false;
    for (const f of previous) {
      const dx = f.x - window.x,
        dy = f.y - window.y;
      if (
        dx < -breachRadius ||
        dy < -breachRadius ||
        dx > window.z + breachRadius ||
        dy > height + breachRadius
      )
        continue;
      if (!active.value) {
        if (canvas.height !== height * 2) {
          canvas.width = window.z * 2;
          canvas.height = height * 2;
          map.dispose();
        }
        c.resetTransform();
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.setTransform(2, 0, 0, 2, -window.x * 2, -window.y * 2);
        active.value = true;
      }
      stamp(c, f.x, f.y);
    }
    if (active.value) map.needsUpdate = true;
  }
  return {
    update,
    uniforms: { damageMap: { value: map }, damageWindow: { value: window }, hasDamage: active },
    dispose: () => map.dispose(),
  };
}
