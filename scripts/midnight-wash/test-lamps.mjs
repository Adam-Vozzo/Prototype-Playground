// Do the painted tail-lamp trails leave from the lamps? For every car you can drive and every rival, through slides, braking, boosting, bumps and damage, at 30 to 144 pictures
// a second, measures how far (in pixels of an 820 by 577 window) the live end of each trail is from the middle of the lamp it belongs to, as drawn in the same frame.
//   node scripts/midnight-wash/test-lamps.mjs [car or rival…] [--all]      about a minute. Fails over LIMIT px. --all: the worst of each pose too
// The middle of a lamp is measured here from the mesh, without asking the game: the outermost run of faces marked as tail lamp; of a bar right across the tail, its last 12 cm.
import { readdirSync } from 'node:fs';
import { withPage } from './browser.mjs';
const BOX = readdirSync(new URL('../../src/prototypes/midnight-wash/cars/box/', import.meta.url)).filter((f) => f.endsWith('.bin')).map((f) => f.slice(0, -4)); // the mystery cars
const LIMIT = 2, args = process.argv.slice(2), all = args.includes('--all'), only = args.filter((a) => a !== '--all');
const YOURS = ['hachi', 'kitsune', 'suisei', 'raijin', 'hako', 'shiro', 'oukan', 'kaku', ...BOX], THEIRS = ['morita', 'rin', 'amamiya', 'tetsu', 'aoi', 'kuroda', 'ogawa', 'shirakawa'];
/** Seconds of driving each, body left, and what the hands do. */
const POSES = [['boost', 100, { boost: true }], ['brake', 100, { throttle: 0, brake: 1 }], ['slide right', 100, { slide: true, steer: 0.9 }], ['slide left', 100, { slide: true, steer: -0.9 }], ['weave', 100, null], ['dented', 50, { steer: 0.3 }], ['taped up', 30, { slide: true, steer: -0.7 }], ['lamp gone', 12, { boost: true }], ['sagging', 3, { slide: true, steer: 0.8 }]];
const rows = []; let worst = 0;
await withPage({ viewport: { width: 820, height: 577 } }, async (page, open) => {
  await open();
  for (const who of [...YOURS, ...THEIRS].filter((w) => !only.length || only.includes(w))) {
    const got = await page.evaluate(async ([who, mine, POSES]) => {
      if (mine) { const { fetchCar } = await import('/src/prototypes/midnight-wash/cars/cars.ts'); if (!await fetchCar({ id: who })) throw new Error(`${who}'s file didn't load`); } // or the last car would be measured again
      const m = window.__mw, v = m.view, fx = v.fx, T = fx.trails, out = [], BASH = [0.68, 0.1, -0.72], fract = (x) => x - Math.floor(x);
      if (!T.__starts) { const real = T.lamp; T.__starts = []; T.lamp = function (i, ...a) { const at = this.nv; real.call(this, i, ...a); T.__starts[i] = this.nv > at ? at : -1; }; }
      const dent = (p, B) => { const q = [(p[0] - B.x) * 2.3, (p[1] - B.y) * 2.5, (p[2] - B.z) * 2.1], f = Math.max(0, 1 - q[0] ** 2 - q[1] ** 2 - q[2] ** 2); return B.w * 0.19 * f * (0.45 + 0.75 * Math.abs(fract(q[1] * 1.3 + q[0] * 0.9 + 0.1) - 0.5) + 0.55 * Math.abs(fract(q[0] * 1.7 - q[1] * 0.8 + q[2] * 0.5 + 0.35) - 0.5)); };
      /** Each lamp of a car as little pieces of glass: three corners and an area. */
      const glass = (car) => {
        const g = car.inside.children[0].geometry, P = g.attributes.position.array, C = g.attributes.aTint.array, I = g.index.array;
        return [-1, 1].map((side) => {
          const t = []; for (let k = 0; k < I.length; k += 3) if (C[I[k] * 4 + 3] === 4) { const c = [0, 1, 2].map((j) => [...P.subarray(I[k + j] * 3, I[k + j] * 3 + 3)]), x = c.map((p) => p[0] * side); if (Math.max(...x) > 1e-3) t.push({ c, lo: Math.min(...x), hi: Math.max(...x) }); }
          t.sort((a, b) => b.hi - a.hi); let lo = t[0].lo, hi = t[0].hi; for (const q of t) if (q.hi > lo - 0.025) lo = Math.min(lo, q.lo); if (lo < 0.05) lo = hi - 0.12;
          const bits = []; for (const q of t) if (q.hi > lo) for (let i = 0; i < 12; i++) for (let j = 0; j < 12 - i; j++) { const u = (i + 1 / 3) / 12, w = (j + 1 / 3) / 12, e = [1 - u - w, u, w], x = e.reduce((n, a, k) => n + a * q.c[k][0], 0) * side; if (x > lo) bits.push({ c: q.c, e, a: area(q.c) }); }
          return bits;
        });
      };
      const area = ([a, b, c]) => { const u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); };
      const middle = (car, bits) => { const B = car.bash, s = [0, 0, 0]; let n = 0; for (const b of bits) { b.d ??= { w: -1 }; if (b.d.w !== B.w) { b.d.w = B.w; b.d.p = [0, 0, 0]; b.c.forEach((p, k) => { const h = B.w ? dent(p, B) : 0; for (let i = 0; i < 3; i++) b.d.p[i] += b.e[k] * (p[i] + BASH[i] * h); }); } for (let i = 0; i < 3; i++) s[i] += b.a * b.d.p[i]; n += b.a; } return s.map((x) => x / n); };
      for (const hz of [60, 30, 144]) {
       m.stage({ place: hz === 30 ? 'touge' : 'bayshore', s: 420, speed: hz === 30 ? 24 : 42, seed: 5, run: 0.1, ...(mine ? { car: who } : { rival: 9, rivalId: who }) });
       if (mine && v.mine !== who) throw new Error(`${v.mine} is on the road, not ${who}`);
       const car = mine ? v.you : v.rival, lamps = glass(car), sim = m.game.sim;
       for (const [name, body, input] of POSES) {
        let px = 0, far = 0, seen = 0;
        for (let t = 0, k = 0; t < 0.8; t += 1 / hz, k++) {
          if (!mine) { const r = sim.rival; r.body = body; if (r.leg === sim.car.leg && r.s < sim.car.s + 6) r.s = sim.car.s + 6; if (input) { r.slide = input.slide ? 0.9 : 0; r.yaw = (input.slide ? 0.5 : 0) * Math.sign(input.steer ?? 0); } } else sim.car.body = body;
          fx.gold = 1; m.game.step(1 / hz, m.pilot(sim, input ?? { steer: Math.sin(t * 9) })); v.update(1 / hz, false);
          const cam = v.chase.camera, at = v.chase.camera.position.clone(); cam.updateMatrixWorld(true); car.root.updateMatrixWorld(true); const pos = T.mesh.geometry.attributes.position.array;
          for (let j = 0; j < 2; j++) {
            const from = T.__starts[(mine ? 0 : 2) + j]; if (!(from >= 0) || T.mesh.geometry.attributes.aU.array[from * 4 + 3] > 0.5) continue; seen++; // a dead lamp paints nothing
            const want = at.clone().fromArray(middle(car, lamps[j])).applyMatrix4(car.inside.matrixWorld), got = at.clone().set((pos[from * 3] + pos[from * 3 + 3]) / 2, (pos[from * 3 + 1] + pos[from * 3 + 4]) / 2, (pos[from * 3 + 2] + pos[from * 3 + 5]) / 2);
            const a = want.project(cam), b = got.project(cam), off = Math.hypot((a.x - b.x) * 410, (a.y - b.y) * 288.5); if (off > px) { px = off; far = k; }
          }
        }
        out.push({ name, hz, px, far, seen });
       }
      }
      return out;
    }, [who, YOURS.includes(who), POSES]);
    const top = got.reduce((a, b) => (b.px > a.px ? b : a)); worst = Math.max(worst, top.px); rows.push({ car: who, 'worst px': +top.px.toFixed(2), in: `${top.name}, ${top.hz} Hz, frame ${top.far}`, measured: got.reduce((n, g) => n + g.seen, 0) });
    if (got.some((g) => !g.seen)) { console.error(`${who}: no trail to measure in ${got.filter((g) => !g.seen).map((g) => `${g.name} ${g.hz}`).join(', ')}`); worst = Infinity; }
    if (all) console.log(who, got.map((g) => `${g.name} ${g.hz}: ${g.px.toFixed(1)}`).join(' · '));
  }
});
console.table(rows); console.log(`The worst trail starts ${worst.toFixed(2)} px from the middle of its lamp.`);
if (worst > LIMIT) { console.error(`BROKEN: over ${LIMIT} px`); process.exit(1); }
