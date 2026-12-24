#!/usr/bin/env node
// Placing and checking the notes of a card: what can be tapped inside its world (src/prototypes/arcana/cards/notes/<id>.ts).
//   node tools/arcana/notes.mjs <id…> --out <folder>
//       <id>-notes.png  the world on a phone with a ruler in px, and the same picture with every spot drawn over it
//       <id>-more.png   the spots later in the loop, looking left and right, and on a phone on its side
//       and in the terminal: anything wrong with the texts or the places, and what is really under each mark through the loop
//   node tools/arcana/notes.mjs <id> --pick "195,400 120,610" [--t 0.5] [--look 0,0]
//       what is drawn at those px of the 390 × 844 picture, as a spot to paste
// Needs `npx vite --config tools/arcana/vite.config.ts` running from the repo root.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const out = opt('out', '.'), port = opt('port', '5199'), pick = opt('pick'), at = +opt('t', '0'), look = opt('look', '0,0').split(',').map(Number), W = 390, H = 844;
mkdirSync(out, { recursive: true });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 900, height: 900 } });
p.on('console', (m) => { if (!/GPU stall/.test(m.text()) && (m.type() === 'error' || /THREE|WebGL|shader/i.test(m.text())) && !/404/.test(m.text())) console.log('  page:', m.text().slice(0, 800)); });
p.on('pageerror', (e) => console.log('  page error:', e.message));
await p.goto(`http://localhost:${port}/tools/arcana/view.html`);
await p.waitForFunction('window.ready', null, { timeout: 60000 });
/** Pictures side by side, each { w, h, t, look, marks, ruler }. */
const sheet = (name, shots, gap = 8) => p.evaluate(async ({ shots, gap }) => {
  const c = document.createElement('canvas'), H = Math.max(...shots.map((s) => s.h)); c.width = shots.reduce((a, s) => a + s.w + gap, 0); c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#0d1526'; g.fillRect(0, 0, c.width, H); let x0 = 0;
  for (const s of shots) {
    const im = new Image(); im.src = bench.world(s.w, s.h, s.t, 1, ...(s.look ?? [0, 0])); await im.decode(); g.drawImage(im, x0, 0);
    g.save(); g.translate(x0, 0); g.beginPath(); g.rect(0, 0, s.w, s.h); g.clip(); g.font = '600 10px sans-serif'; g.textBaseline = 'top';
    if (s.ruler) for (const [n, d] of [[s.w, 0], [s.h, 1]]) for (let v = 50; v < n; v += 50) { g.fillStyle = 'rgba(255,255,255,.28)'; d ? g.fillRect(0, v, s.w, 0.6) : g.fillRect(v, 0, 0.6, s.h); g.fillStyle = '#000'; d ? g.fillRect(0, v - 6, 21, 12) : g.fillRect(v - 10, 0, 21, 12); g.fillStyle = '#ffe9a8'; d ? g.fillText(v, 1, v - 5) : g.fillText(v, v - 9, 1); }
    if (s.marks) for (const n of bench.spots(s.w, s.h)) {
      const col = `hsl(${(n.i * 67) % 360} 95% 66%)`;
      n.spots.forEach((q, k) => { if (!q.seen) return; const X = q.x * s.w, Y = q.y * s.h; g.beginPath(); g.ellipse(X, Y, Math.max(1, q.rx * s.w), Math.max(1, q.ry * s.h), 0, 0, 7); g.lineWidth = 3; g.strokeStyle = '#000a'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = col; g.setLineDash(k ? [4, 3] : []); g.stroke(); g.setLineDash([]); if (k) return; const l = `${n.i + 1} ${n.name}`, w = g.measureText(l).width; const lx = Math.min(Math.max(2, X - w / 2), s.w - w - 4); g.fillStyle = '#000c'; g.fillRect(lx - 2, Y - 6, w + 4, 13); g.fillStyle = col; g.fillText(l, lx, Y - 5); });
    }
    g.restore(); x0 += s.w + gap;
  }
  return c.toDataURL();
}, { shots, gap }).then((png) => writeFileSync(`${out}/${name}.png`, Buffer.from(png.split(',')[1], 'base64')));

let bad = 0;
for (const id of args) try {
  await p.evaluate((id) => bench.load(id), id);
  if (pick) {
    await p.evaluate(({ W, H, at, look }) => void bench.world(W, H, at, 1, ...look), { W, H, at, look });
    for (const q of pick.trim().split(/\s+/)) { const [x, y] = q.split(',').map(Number), r = await p.evaluate(({ x, y, W, H }) => bench.probe(x, y, W, H), { x, y, W, H }); console.log(`${q}: ${r.part}  →  { at: [${r.spot.at.join(', ')}], r: ?${r.spot.on ? `, on: '${r.spot.on}'` : ''} }${r.scene.length && r.spot.on ? `   (scene: ${r.scene.join(', ')})` : ''}`); }
    continue;
  }
  const T = await p.evaluate(() => bench.text()), say = (m) => { bad++; console.log(`  ! ${id}: ${m}`); };
  if (!T.notes.length) { console.log(`${id}: no notes yet`); await sheet(`${id}-notes`, [{ w: W, h: H, t: at, look, ruler: true }]); continue; }
  if (!T.whisper || T.whisper.length > 58) say(`the reversed whisper has ${T.whisper.length} characters (1–58)`);
  for (const n of T.notes) { if (n.name.length > 26) say(`"${n.name}" is a long name (≤ 26)`); for (const k of ['upright', 'reversed']) if (n[k].length < 20 || n[k].length > 105) say(`"${n.name}" ${k} has ${n[k].length} characters (20–105)`); if (n.upright === n.reversed) say(`"${n.name}" says the same both ways`); for (const k of ['name', 'upright', 'reversed']) if (/[—'"]| - /.test(n[k])) say(`"${n.name}" ${k}: use ’ “ ” and no dashes`); }
  const under = T.notes.map(() => []);
  for (const t of [0, 0.17, 0.33, 0.5, 0.67, 0.83]) {
    const L = await p.evaluate(({ W, H, t }) => { bench.world(W, H, t); return bench.spots(W, H); }, { W, H, t });
    for (const n of L) {
      under[n.i].push(n.part);
      const [s] = n.spots;
      if (t === 0) {
        if (!s.seen || s.x < 0.03 || s.x > 0.97 || s.y < 0.08 || s.y > 0.97) say(`"${n.name}" can't be seen on a phone when the world opens (x ${(s.x * W) | 0}, y ${(s.y * H) | 0} of ${W} × ${H}; the top 68 px belong to the buttons)`);
        if (Math.min(s.rx * W, s.ry * H) < 9) say(`"${n.name}" is tiny: ${(s.rx * W).toFixed(0)} × ${(s.ry * H).toFixed(0)} px radius`);
      }
      if (s.seen && n.hit !== n.i) say(`tapping "${n.name}" at t ${t} gives "${T.notes[n.hit]?.name ?? 'nothing'}"`);
    }
  }
  console.log(`${id}: ${T.notes.length} notes, reversed whisper "${T.whisper}"`);
  T.notes.forEach((n, i) => console.log(`  ${i + 1} ${n.name}: ${n.spots[0].on ?? 'scene'} · under the mark: ${[...new Set(under[i])].join(' | ')}`));
  await sheet(`${id}-notes`, [{ w: W, h: H, t: at, ruler: true }, { w: W, h: H, t: at, marks: true }]);
  await sheet(`${id}-more`, [{ w: W, h: H, t: 0.33, marks: true }, { w: W, h: H, t: 0.66, marks: true, look: [-0.9, 0.2] }, { w: W, h: H, t: 0.5, marks: true, look: [0.9, 0.2] }, { w: H, h: W, t: 0.1, marks: true }]);
} catch (e) { bad++; console.log(`FAILED ${id}: ${e.message}`); }
await b.close();
process.exit(bad ? 1 : 0);
