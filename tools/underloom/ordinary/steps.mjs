/** Compare complete simulation traces, including takeoff and landing. Drive the same held inputs for whole half-seconds. */
export async function steps(page, log) {
  const traces = await page.evaluate(async () => {
    const g = window.__loom, p = g.player, v = g.input.virtual, out = [];
    const pos = p.pos.clone(), yaw = g.rigging.yaw, pitch = g.rigging.pitch;
    const step = g.step;
    for (const hz of [30, 60, 144]) {
      const path = [];
      p.place(pos, yaw);
      g.rigging.yaw = yaw;
      g.rigging.pitch = pitch;
      v.x = v.y = 0;
      v.down.clear();
      g.remainder = 0;
      for (let i = 0; i < 60; i++) g.frame(1 / 60);
      g.step = function (...args) {
        step.apply(g, args);
        path.push([...p.pos.toArray(), ...p.vel.toArray()]);
      };
      for (let i = 0; i < hz * 2; i++) {
        v.y = i < hz * 1.5 ? 1 : 0;
        if (i === hz / 2) v.down.add('jump');
        if (i === hz) v.down.delete('jump');
        g.frame(1 / hz);
      }
      g.step = step;
      out.push({ hz, path });
    }
    return out;
  });
  for (const { hz, path } of traces) {
    const reference = traces[1].path;
    const difference = Math.max(...path.flatMap((p, i) => p.map((v, j) => Math.abs(v - reference[i]?.[j]))));
    const rise = Math.max(...path.map((p) => p[1] - path[0][1]));
    log({ kind: 'movement', hz, ticks: path.length, difference, rise, start: path[0], end: path.at(-1) });
    if (path.length !== 120 || difference > 1e-5 || rise < 0.5) throw new Error('Different movement or no jump at ' + hz);
  }
  const switches = await page.evaluate(() => {
    const g = window.__loom;
    const state = { player: { move: 'ground', grounded: true, pos: new d.T.Vector3(), wish: new d.T.Vector3() },
      picture: new g.picture.constructor(), fitPicture() {}, save: { settings: {} },
      camera: { position: new d.T.Vector3(6, 0, 0) }, ui: {} };
    const run = (hz, seconds) => {
      for (let i = 0; i < hz * seconds; i++) g.watchPicture.call(state, 1 / hz);
      return state.picture.light(state.save.settings.picture);
    };
    const a = [run(60, 5), run(30, 3)];
    state.player.wish.x = 1;
    state.player.lens = true;
    a.push(run(30, 3));
    state.player.lens = false;
    a.push(run(30, 1), run(144, 5));
    state.save.settings.picture = 1;
    a.push(run(30, 4));
    state.save.settings.picture = 2;
    a.push(run(60, 4));
    state.save.settings.picture = 0;
    state.picture = new g.picture.constructor();
    state.ui.calm = state.ui.busy = true;
    a.push(run(30, 1), run(30, 1.2));
    return a;
  });
  log({ kind: 'switches', switches });
  if (String(switches) !== 'false,false,false,true,true,false,true,false,true') throw new Error('Unsafe or missing detail switch');
}
