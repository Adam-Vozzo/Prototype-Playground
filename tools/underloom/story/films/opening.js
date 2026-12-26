// --room none. From the first black frame: the dark, the flight (a bot has the one key), the snip, waking in the Heap. About four minutes.
await film('begin', null, { every: 1, most: 13, cols: 7 });
const p = g.player, i = g.input; let finger = 0, k = 0;
const was = g.run.bind(g);
g.run = (s) => { for (let t = 0; t < s - 1e-6; t += 1 / 60) { const f = p.flight; if (f?.on) { i.virtual.y = 1; if (p.grounded && ++k % 40 === 0) i.press('jump'), (finger = 0.25); if (!p.grounded && !f.holds && finger <= 0 && p.vel.y < 2) i.press('jump'), (finger = 9); if (f.holds && finger > 1 && p.vel.y > 7) finger = 0; if (finger > 0) finger -= 1 / 60; else i.press('jump', false); } else { i.press('jump', false); i.virtual.y = 0; } was(1 / 60); } };
await film('fly', null, { every: 6, most: 180, cols: 6, stop: () => d.on });
await film('snip', null, { every: 0.8, most: 36, cols: 8, stop: () => !d.on && g.area.room === 'thrums.heap' && (globalThis.q = (globalThis.q ?? 0) + 1) > 3 });
