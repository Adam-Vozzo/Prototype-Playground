/**
 * What lies behind the walls of a room, before one cuts a hole in one: how many metres it is, straight out, to the next room's box ('.' for
 * none within 200), and that room's first letters. Rows by height, columns from left to right as seen from inside.
 *
 *   node tools/underloom/sight.mjs thrums.garden:w thrums.garden:n        and with no side: the room's doors, in its own measure
 */
const plan = await import('../../src/prototypes/underloom/world/plan/index.ts');
const { Atlas } = await import('../../src/prototypes/underloom/world/atlas.ts');
const atlas = new Atlas(plan.regions ?? Object.values(plan).find(Array.isArray)),
  boxes = [...atlas.rooms].filter(([, r]) => r.plan.at).map(([id, r]) => ({ id, at: r.plan.at, s: r.plan.size }));
for (const q of process.argv.slice(2)) {
  const [id, side] = q.split(':'),
    b = boxes.find((o) => o.id === id);
  console.log(`${id} ${side ?? ''}  size ${b.s} at ${b.at}`);
  if (!side) {
    for (const d of Object.values(atlas.doorways(id))) console.log(`  ${d.id.padEnd(9)} ${d.plan.kind.padEnd(8)} ${d.face} at ${d.at.map((v) => v.toFixed(1)).join(', ')}  ${d.wide} x ${d.high}  to ${d.to}`);
    continue;
  }
  const [w, h, dp] = b.s,
    long = side === 'n' || side === 's' ? w : dp,
    out = { n: [0, 0, -1], s: [0, 0, 1], e: [1, 0, 0], w: [-1, 0, 0] }[side];
  for (let y = h - 2; y > 1; y -= 4) {
    let line = '';
    for (let x = 2 - long / 2; x < long / 2; x += 4) {
      const p = { n: [x, y, -dp / 2], s: [-x, y, dp / 2], e: [w / 2, y, x], w: [-w / 2, y, -x] }[side];
      let hit = null,
        t = 1;
      for (; t < 200 && !hit; t += 2) {
        const at = p.map((v, i) => v + b.at[i] + out[i] * t);
        hit = boxes.find((o) => o !== b && Math.abs(at[0] - o.at[0]) < o.s[0] / 2 && at[1] > o.at[1] && at[1] < o.at[1] + o.s[1] && Math.abs(at[2] - o.at[2]) < o.s[2] / 2);
      }
      line += (hit ? `${String(t - 2).padStart(4)} ${hit.id.split('.')[1].slice(0, 3)}` : '   .').padEnd(9);
    }
    console.log(`  y ${String(y).padStart(3)} ${line}`);
  }
}
