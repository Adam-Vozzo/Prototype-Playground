import * as T from 'three';
import type { Game } from './game';

// A top-down diffuse radiosity grid. Bake sun visibility and two bounces
// per neighbourhood, then interpolate the field under the moving camera.
export function irradiance() {
  const n = 112,
    step = 20,
    area = n * n;
  const data = new Uint8Array(area * 4),
    solid = new Uint8Array(area);
  const texture = new T.DataTexture(data, n, n, T.RGBAFormat);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  const origin = new T.Vector3(0, 0, n * step);
  const probe = new T.LightProbe();
  let key = '';
  function update(g: Game) {
    const x = Math.floor(g.bot.x / 240) * 240 - 960,
      y = Math.floor(g.bot.y / 240) * 240 - 960;
    const region = [x, y, g.seed, g.wave === 3, g.state === 'intro'].join('/');
    if (key !== region) {
      key = region;
      origin.set(x, y, n * step);
      solid.fill(0);
      for (const w of g.walls) {
        const u = Math.max(0, Math.round((w.x - x) / step)),
          v = Math.min(n, Math.round((w.x + w.w - x) / step));
        if (v <= u) continue;
        for (
          let j = Math.max(0, Math.round((w.y - y) / step));
          j < Math.min(n, Math.round((w.y + w.h - y) / step));
          j++
        )
          solid.fill(1, j * n + u, j * n + v);
      }
      let incoming = new Float32Array(area * 3),
        outgoing = new Float32Array(area * 3);
      for (let i = 0; i < area; i++) {
        const blocked = !solid[i] && (solid[i - n - 1] || solid[i - 2 * n - 1]);
        const sun = (blocked ? 0.18 : 1) * (g.wave === 3 ? 0.24 : 1);
        data[i * 4 + 3] = blocked ? 110 : 255;
        const albedo = solid[i] ? [0.86, 0.79, 0.64] : [0.22, 0.54, 0.49];
        for (let c = 0; c < 3; c++) {
          data[i * 4 + c] = 0;
          incoming[3 * i + c] = albedo[c] * sun;
        }
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = n + 1; i < area - n - 1; i++) {
          for (let c = 0; c < 3; c++) {
            let sum = 0;
            for (const dir of [-1, 1, -n, n]) {
              const j = i + dir;
              sum += incoming[j * 3 + c] * (solid[j] ? 0.19 : 0.085);
            }
            data[i * 4 + c] = Math.min(255, data[i * 4 + c] + sum * 195);
            outgoing[i * 3 + c] = sum * (solid[i] ? 0.77 : 0.45);
          }
        }
        [incoming, outgoing] = [outgoing, incoming];
      }
      texture.needsUpdate = true;
    }
    const i = 4 * (Math.floor((g.bot.y - y) / step) * n + Math.floor((g.bot.x - x) / step));
    probe.sh.coefficients[0].set(data[i], data[i + 1], data[i + 2]).multiplyScalar(0.016);
  }
  return { origin, texture, probe, update };
}
