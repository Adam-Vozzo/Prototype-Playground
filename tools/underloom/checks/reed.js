/**
 * The Reed keeps time and lets everybody go: a gate in the teeth never shuts on whoever stands in it, a board that rises puts her back where she came from,
 * each of the seven steps is out long enough to be stood on, whether or not anybody holds it, and once Mr Snell has sat down the row goes on to its end.
 *
 *   node tools/underloom/shot.mjs --room reed.armfoot --script tools/underloom/checks/reed.js
 */
const d = await drive({ stitches: 'running+catch+unpick+bias+bell+tacking+ladder', events: ['row'] }),
  { w, p } = d,
  out = { wrong: [] },
  say = (ok, what) => ok || out.wrong.push(what),
  r1 = (v) => +v.toFixed(1);

// In a gate for two strokes: she is where she was, and not inside anything.
await d.start('reed.dents', 're-1');
p.place(w.here.p(-6.3, 38.05, -9.9), 0);
let far = 0;
const from = p.pos.clone();
await d.until(() => ((far = Math.max(far, p.pos.distanceTo(from))), false), 17);
out.gate = { moved: r1(far), at: d.at.toArray().map(r1) };
say(far < 2.2 && p.move !== 'dead', 'a gate pushed her about');

// On a board when it goes up.
await d.start('reed.batten', 're-2');
await d.until(() => (g.time / 7.2) % 1 < 0.05, 8);
p.place(w.here.p(-20, 28.1, 10.4), -Math.PI / 2);
await d.until(() => (g.time / 7.2) % 1 > 0.93, 9);
out.board = d.at.toArray().map(r1);
say(d.at.y > 26 && d.at.x < -20, `the board threw her off: ${out.board}`);

// The centre and the east cheek both lead to the next head. Stopping
// on the washer 46 cm below the head puts the next one out of reach.
out.bolts = [];
for (const x of [21.6, 22.28]) {
  p.place(w.here.p(x, 15.03, 0.6), Math.PI);
  await d.wait(0.55);
  const heights = [];
  for (let i = 1; i <= 5; i++) {
    const y = 15 + 2.6 * i;
    const target = w.here.p(i === 5 ? 25.4 : x, y, i < 5 && i % 2 ? -2 : 0.6);
    const hit = await d.reach(target, 'jump', null, { near: 0.37, most: 2.2, quiet: true });
    heights.push(r1(d.at.y));
    const landed = hit && p.grounded && Math.abs(d.at.y - y) < 0.12;
    say(landed, `bolt climb at x=${x}, expected ${y}, landed at ${heights.at(-1)}`);
    if (!landed) break;
    await d.wait(0.18);
  }
  out.bolts.push(heights);
}

// The steps, with nobody there but the two who always are.
await d.start('reed.rowend', 're-3');
const o = w.here.p(0, 0, 0),
  steps = [[23.5, 18.3, 11.2], [10.8, 19.3, 11], [-1.7, 20.5, 10.5], [-14, 20.3, 8.3], [-22, 17.6, 0.1], [-18, 13.2, -8.2], [-5.3, 8.6, -10]],
  held = steps.map(() => 0);
let t = 0;
await d.until(() => {
  t++;
  steps.forEach((s, i) => {
    const under = g.solids.ray(new T.Vector3(o.x + s[0], o.y + s[1] + 1, o.z + s[2]), new T.Vector3(0, -1, 0), 1.6);
    if (under) held[i]++;
  });
  return false;
}, 12.4);
out.steps = held.map((n) => Math.round((n / t) * 100) + '%');
say(held.every((n) => n / t > 0.28), 'a step is gone too soon');

// The row, once it is over.
await d.start('reed.fell', 're-5');
const ground = (x) => !!g.solids.ray(w.here.p(x, 23, -17.7), new T.Vector3(0, -1, 0), 2);
say(!ground(-10), 'the way on is there before he has sat down');
g.done('#finisher');
await d.wait(7);
out.row = [-4, -7, -10, -13, -16, -19].map(ground);
say(out.row.every(Boolean), 'the row stops short');
out.wrong.push(...(w.here.trouble ?? []));
return out;
