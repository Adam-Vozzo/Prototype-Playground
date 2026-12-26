/**
 * How fast rooms really run: stands in each, turns round once in six seconds with everybody alive, and times every picture.
 *
 *   node tools/underloom/shot.mjs --eyes --size 1920x1080 --lines 1080 --room selvage.town --script tools/underloom/checks/frames.js
 *   --query "rooms=thrums,selvage.town"   regions or single rooms; left out, the largest room of every region
 *
 * Only means something on a machine with a graphics card: browser.mjs says whether these tools reach it, and the first line here says what drew.
 * For each room: pictures a second (the screen's rate is the most there can be), the middle, the worst of twenty and the worst time between two
 * pictures; our own work on the processor for the world and for drawing; the card's time where the browser tells; draws and triangles.
 * Aim: the worst of twenty under 16.7 ms on a laptop, and nothing over 50.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  d = await drive({ stitches: q.get('stitches') ?? 'running', budget: 3000, draw: true }),
  { w } = d,
  { renderer } = g,
  gl = renderer.getContext(),
  about = gl.getExtension('WEBGL_debug_renderer_info'),
  watch = gl.getExtension('EXT_disjoint_timer_query_webgl2'),
  size = ({ plan }) => plan.size.reduce((n, v) => n * v, 1),
  all = [...w.atlas.rooms.values()].filter((r) => !r.id.startsWith('proof.')),
  asked = q.get('rooms')?.split(','),
  regions = [...new Set(all.map((r) => r.id.split('.')[0]))],
  rooms = asked ? all.filter((r) => asked.some((a) => r.id === a || r.id.startsWith(a + '.'))) : regions.map((id) => all.filter((r) => r.id.startsWith(id + '.')).sort((a, b) => size(b) - size(a))[0]);
const lines = [
  `Drawn by ${about ? gl.getParameter(about.UNMASKED_RENDERER_WEBGL) : 'something that keeps its name to itself'}, ${renderer.domElement.width} x ${renderer.domElement.height} in the window, ${g.save.settings.pixels} lines${watch ? '' : ', and it does not tell the card’s own time'}`,
  'room                    pictures/s   middle  worst 1 in 20  worst    world  drawing    card     draws  triangles',
];
const ms = (n) => (Number.isFinite(n) ? n.toFixed(1) : '?').padStart(6),
  at = (list, k) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * k))] ?? NaN;
// The workbench counts too, and would begin again at the end of every picture.
const wipe = renderer.info.reset;
renderer.info.autoReset = false;
renderer.info.reset = () => {};
for (const { id } of rooms) {
  if (!(await d.start(id))) {
    lines.push(`${id.padEnd(24)}could not get in: ${d.failed.at(-1)}`);
    continue;
  }
  g.director?.skip?.();
  const gaps = [],
    world = [],
    drawn = [],
    card = [],
    asking = [];
  let calls = 0,
    triangles = 0;
  await new Promise((done) => {
    let last = 0,
      t0 = 0;
    const look = (t) => {
      // The first second is shaders and textures on their way to the card: that is what --stalls is for.
      t0 ||= t + 1000;
      const gap = t - last;
      last = t;
      g.rigging.yaw += (Math.min(gap, 100) / 6000) * Math.PI * 2;
      const a = performance.now();
      g.drawing = false;
      g.frame(Math.min(gap, 100) / 1000);
      const b = performance.now(),
        ask = watch && t > t0 && !(gaps.length % 4) ? gl.createQuery() : null;
      wipe.call(renderer.info);
      if (ask) gl.beginQuery(watch.TIME_ELAPSED_EXT, ask);
      g.draw();
      if (ask) gl.endQuery(watch.TIME_ELAPSED_EXT), asking.push(ask);
      const c = performance.now();
      for (const o of [...asking])
        if (gl.getQueryParameter(o, gl.QUERY_RESULT_AVAILABLE)) {
          if (!gl.getParameter(watch.GPU_DISJOINT_EXT)) card.push(gl.getQueryParameter(o, gl.QUERY_RESULT) / 1e6);
          gl.deleteQuery(o);
          asking.splice(asking.indexOf(o), 1);
        }
      if (t > t0) {
        gaps.push(gap);
        world.push(b - a);
        drawn.push(c - b);
        calls = Math.max(calls, renderer.info.render.calls);
        triangles = Math.max(triangles, renderer.info.render.triangles);
      }
      if (t > t0 + 6000) done();
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const mean = gaps.reduce((n, v) => n + v, 0) / gaps.length;
  lines.push(`${id.padEnd(24)}${(1000 / mean).toFixed(0).padStart(6)}      ${ms(at(gaps, 0.5))}     ${ms(at(gaps, 0.95))}   ${ms(Math.max(...gaps))}   ${ms(at(world, 0.5))}   ${ms(at(drawn, 0.5))}  ${ms(at(card, 0.5))}   ${String(calls).padStart(6)}   ${(triangles / 1000).toFixed(0).padStart(6)} k`);
}
renderer.info.reset = wipe;
return lines.join('\n');
