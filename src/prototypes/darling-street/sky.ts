import * as THREE from 'three';
import type { Job } from './section';

/** The band of sky the skyline is painted on, in radians above eye level: where it starts and how high it goes. */
export const LOW = -0.06, RISE = 0.48;
const W = 4096, H = 768;

/**
 * The skyline as it's seen from a spot in Balmain, `up` metres above the harbour. Each landmark is
 * given by its bearing and distance from 200 Darling Street, in degrees clockwise from north, and
 * drawn at whatever bearing, height and width it has from where you are.
 */
export function* horizon(x0: number, z0: number, up: number): Job<THREE.CanvasTexture> {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const X = (deg: number) => (((((deg + 180) % 360) + 360) % 360) / 360) * W;
  const Y = (rad: number) => H - ((rad - LOW) / RISE) * H;
  /** A shape in metres at a distance: x across, y above eye level. */
  const at = (from: number, away: number, draw: (px: (x: number) => number, py: (y: number) => number, s: number) => void) => {
    const a = (from * Math.PI) / 180, e = Math.sin(a) * away - x0, n = Math.cos(a) * away + z0, dist = Math.hypot(e, n), mid = X((Math.atan2(e, n) * 180) / Math.PI), s = W / (2 * Math.PI) / dist;
    draw((x) => mid + x * s, (y) => Y(Math.atan2(y - up, dist)), s);
  };
  const block = (deg: number, dist: number, w: number, h: number, col: string) =>
    at(deg, dist, (x, y) => { g.fillStyle = col; g.fillRect(x(-w / 2), y(h), x(w / 2) - x(-w / 2), y(0) - y(h) + 40); });

  // Low wooded ridges all the way round.
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [base, amp, col] of [[0.012, 0.012, '#a9b8bd'], [0.004, 0.01, '#94a79f']] as const) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, H);
    const a = rand() * 9, b = rand() * 9;
    for (let x = 0; x <= W; x += 6) {
      const t = (x / W) * Math.PI * 2;
      g.lineTo(x, Y(base + amp * (0.5 + 0.3 * Math.sin(t * 5 + a) + 0.2 * Math.sin(t * 13 + b)) + 0.002 * Math.sin(t * 90) * Math.sin(t * 61)));
    }
    g.lineTo(W, H);
    g.fill();
  }
  yield;
  // North Sydney across the water.
  for (let i = 0; i < 26; i++) block(38 + i * 1.05 + rand(), 2900, 34 + rand() * 30, 60 + rand() * 90 + 70 * Math.exp(-(((i - 14) / 6) ** 2)), i % 2 ? '#a7b3be' : '#9caab7');
  yield;
  // The city, from Barangaroo round to Ultimo.
  for (let i = 0; i < 64; i++) {
    const t = i / 63, d = 99 + t * 52;
    block(d, 2100, 36 + rand() * 40, 60 + rand() * 90 + 120 * Math.exp(-(((t - 0.34) / 0.24) ** 2)), ['#93a2b2', '#a2afba', '#8b9bad'][i % 3]);
  }
  for (const [d, h] of [[111, 217], [114.2, 178], [117, 168]]) block(d, 1620, 58, h, '#7f93a6');
  yield;
  // Crown Sydney's twisting petals.
  at(100.5, 1470, (x, y) => {
    for (const [o, h, w, col] of [[-16, 215, 34, '#8fa5b6'], [18, 240, 34, '#9ab0bf'], [2, 271, 38, '#7d95a9']] as const) {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x(o - w / 2), y(0));
      g.quadraticCurveTo(x(o - w * 0.72), y(h * 0.6), x(o - w * 0.12), y(h));
      g.quadraticCurveTo(x(o + w * 0.66), y(h * 0.72), x(o + w / 2), y(0));
      g.fill();
    }
  });
  // Sydney Tower.
  at(122, 2500, (x, y, s) => {
    g.fillStyle = '#8895a4';
    g.fillRect(x(-4), y(250), Math.max(3, 8 * s), y(0) - y(250));
    g.fillStyle = '#c0a36c';
    g.beginPath();
    g.moveTo(x(-11), y(252)); g.lineTo(x(-17), y(262)); g.lineTo(x(-13), y(276)); g.lineTo(x(13), y(276)); g.lineTo(x(17), y(262)); g.lineTo(x(11), y(252));
    g.fill();
    g.fillRect(x(-1.5), y(309), Math.max(2, 3 * s), y(276) - y(309));
  });
  // The Harbour Bridge.
  at(72, 2420, (x, y, s) => {
    g.strokeStyle = '#75838f';
    g.lineCap = 'round';
    const L = 236, arch = (u: number, top: number, end: number) => end + (top - end) * (1 - u * u);
    for (const [top, end] of [[134, 68], [116, 22]]) {
      g.lineWidth = Math.max(2, 7 * s);
      g.beginPath();
      for (let i = -20; i <= 20; i++) g.lineTo(x((i / 20) * L), y(arch(i / 20, top, end)));
      g.stroke();
    }
    g.lineWidth = 1.4;
    for (let i = -14; i <= 14; i++) {
      const u = i / 14, v = Math.min(1, u + 1 / 14);
      g.beginPath();
      g.moveTo(x(u * L), y(52)); g.lineTo(x(u * L), y(arch(u, 134, 68))); g.lineTo(x(v * L), y(arch(v, 116, 22)));
      g.stroke();
    }
    g.lineWidth = Math.max(2, 7 * s);
    g.beginPath(); g.moveTo(x(-520), y(50)); g.lineTo(x(520), y(50)); g.stroke();
    g.fillStyle = '#a79c8c';
    for (const p of [-262, -240, 240, 262]) g.fillRect(x(p - 8), y(89), 16 * s, y(0) - y(89));
  });
  // Anzac Bridge, due south: two A-frame pylons and their fans of cable.
  at(181, 1180, (x, y, s) => {
    g.strokeStyle = '#8b949c';
    for (const p of [-172, 172]) {
      g.lineWidth = 0.9;
      for (let k = 1; k <= 13; k++) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(x(p), y(118 - k * 1.5)); g.lineTo(x(p + q * k * 12.4), y(33)); g.stroke(); }
      g.lineWidth = Math.max(2, 6 * s);
      g.beginPath(); g.moveTo(x(p - 9), y(0)); g.lineTo(x(p), y(120)); g.lineTo(x(p + 9), y(0)); g.stroke();
    }
    g.lineWidth = Math.max(2, 4 * s);
    g.beginPath(); g.moveTo(x(-420), y(32)); g.lineTo(x(420), y(32)); g.stroke();
  });
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

export interface Light { sun: [number, number, number]; light: [number, number, number]; shade: [number, number, number]; haze: [number, number, number]; top: [number, number, number]; low: [number, number, number]; tint: [number, number, number]; glow: number }
export const LIGHTS: Record<'Morning' | 'Golden hour' | 'Dusk', Light> = {
  Morning: { sun: [0.56, 0.72, -0.42], light: [1.08, 1.05, 0.97], shade: [0.75, 0.735, 0.81], haze: [0.88, 0.92, 0.95], top: [0.47, 0.69, 0.87], low: [0.92, 0.93, 0.9], tint: [1, 1, 1], glow: 0 },
  'Golden hour': { sun: [-0.82, 0.42, -0.2], light: [1.17, 0.98, 0.74], shade: [0.75, 0.67, 0.74], haze: [0.97, 0.87, 0.75], top: [0.6, 0.7, 0.82], low: [1, 0.86, 0.66], tint: [1, 0.985, 0.96], glow: 0.25 },
  Dusk: { sun: [-0.55, 0.62, 0.4], light: [0.78, 0.72, 0.84], shade: [0.5, 0.48, 0.62], haze: [0.68, 0.62, 0.78], top: [0.33, 0.38, 0.62], low: [0.95, 0.66, 0.58], tint: [1, 0.98, 1], glow: 1 },
};
export type LightName = keyof typeof LIGHTS;
