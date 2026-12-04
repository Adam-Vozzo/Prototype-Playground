// STUB(foundation): replace this file
// Owner: creature kit (assignment 8). Tone grid: capsule, 1 px line, polygon, stamp, broken rim.
// Signatures are ENGINE.md 2.2 (one shared scratch grid, 224 x 224 tones). The stub only
// clears. Node-safe.

export interface Tones { data: Uint8Array; w: number; h: number; ox: number; oy: number }

export function clearTones(t: Tones, w: number, h: number, ox: number, oy: number): void {
  t.w = w; t.h = h; t.ox = ox; t.oy = oy;
  t.data.fill(0, 0, Math.min(t.data.length, w * h));
}

export function capsule(t: Tones, ax: number, ay: number, bx: number, by: number, ra: number, rb: number, tone: number): void {
  void t; void ax; void ay; void bx; void by; void ra; void rb; void tone;
}

export function line1(t: Tones, ax: number, ay: number, bx: number, by: number, tone: number): void {
  void t; void ax; void ay; void bx; void by; void tone;
}

export function poly(t: Tones, xy: Float32Array, n: number, tone: number): void {
  void t; void xy; void n; void tone;
}

export function stamp(t: Tones, rows: readonly string[], x: number, y: number, flip: boolean, map: Readonly<Record<string, number>>): void {
  void t; void rows; void x; void y; void flip; void map;
}

export function rim(t: Tones, body: number, tone: number, dx: number, dy: number, gap: number, salt: number): void {
  void t; void body; void tone; void dx; void dy; void gap; void salt;
}
