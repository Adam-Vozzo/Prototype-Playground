import { writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export async function detail(page, cdp, room, log, file) {
  const path = dirname(file) + '/' + room;
  const { photos, ...numbers } = await page.evaluate(measure);
  for (const [tile, image] of Object.entries(photos)) writeFileSync(path + '-' + tile + '.png', Buffer.from(image.split(',')[1], 'base64'));
  log({ kind: 'picture', room, ...numbers });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  try {
    log({ kind: 'cpu4', room, ...await page.evaluate(cpu) });
  } finally {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
}

function cpu() {
  const g = window.__loom, move = [], send = [];
  for (let i = -4; i < 24; i++) {
    const t = performance.now();
    g.frame(1 / 60);
    const drawn = performance.now();
    g.draw();
    if (i >= 0) {
      move.push(drawn - t);
      send.push(performance.now() - drawn);
    }
  }
  const median = (a) => a.sort((a, b) => a - b)[a.length >> 1];
  return { step: median(move), submit: median(send) };
}

async function measure() {
  const g = window.__loom, { w, T } = window.d, r = g.renderer;
  const gl = r.getContext(), timer = window.ext;
  if (!timer) throw new Error('No GPU timer');
  const wait = () => new Promise((done) => setTimeout(done, 3));
  const capture = () => {
    g.draw();
    return r.domElement.toDataURL();
  };
  const sample = async (n = 7) => {
    g.draw();
    g.draw();
    const times = [];
    for (let i = 0; i < n + 4 && times.length < n; i++) {
      const q = gl.createQuery();
      gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
      g.draw();
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      gl.flush();
      const start = performance.now();
      while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
        if (performance.now() - start > 5000) throw new Error('Missing query result');
        await wait();
      }
      const elapsed = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT) && elapsed > 0) times.push(elapsed);
      gl.deleteQuery(q);
    }
    if (!times.length) throw new Error('Disjoint timers');
    times.sort((a, b) => a - b);
    return times[times.length >> 1];
  };
  const set = (lines, light = false) => g.post.size(1920, 1080, lines, light);
  const costs = {}, photos = {}, groups = {}, far = new Set(), materials = new Set();
  w.outside?.group.traverse((o) => far.add(o));
  const group = (m, o) =>
    far.has(o) ? 'far' : m.uniforms?.along ? 'shafts' : m.uniforms?.mirror ? 'water' :
    o.name === 'shadows' ? 'shadows' : o.name === 'glows' ? 'glows' : m.uniforms?.bloom ? 'grade' :
    m.uniforms?.px && m.uniforms?.t ? 'bloom' : m.uniforms?.uWorn ? 'walls' :
    m.uniforms?.uMark ? 'actors' : 'other';
  const send = r.renderBufferDirect;
  let omit = '', gather = true, target;
  r.renderBufferDirect = function (camera, scene, geo, m, o, batch) {
    const k = group(m, o);
    if (omit === k) return;
    if (!gather) return send.call(r, camera, scene, geo, m, o, batch);
    if (camera === g.camera) target = r.getRenderTarget();
    materials.add(m);
    const totals = (groups[k] ??= [0, 0]);
    const { calls, triangles } = r.info.render;
    send.call(r, camera, scene, geo, m, o, batch);
    totals[0] += r.info.render.calls - calls;
    totals[1] += r.info.render.triangles - triangles;
  };
  try {
    set(720);
    g.draw();
    gather = false;
    const full = window.storage();
    for (const lines of [480, 1080, 720]) {
      set(lines);
      costs[lines] = await sample();
    }
    const counts = { ...window.counts };
    for (const pass of ['far', 'water', 'shafts', 'shadows', 'glows', 'grade', 'bloom']) {
      if (!groups[pass]?.[0]) continue;
      omit = pass;
      costs[pass] = await sample();
    }
    omit = '';
    // Omit just the noise term and the shared aerial perspective routine. Compile before the timed draws.
    for (const [pass, from, to] of [
      ['grain', 'c += (rough(gl_FragCoord.xy) - .5) / 255.;', ''],
      ['air', 'vec3 airy(vec3 c){', 'vec3 airy(vec3 c){return c;'],
    ]) {
      const changed = [...materials].filter((m) => m.fragmentShader?.includes(from)).map((m) => [m, m.fragmentShader]);
      if (!changed.length) continue;
      for (const [m, source] of changed) {
        m.fragmentShader = source.replace(from, to);
        m.needsUpdate = true;
      }
      costs[pass] = await sample();
      for (const [m, source] of changed) {
        m.fragmentShader = source;
        m.needsUpdate = true;
      }
    }
    costs.again = await sample();
    const samples = target.samples;
    target.dispose();
    target.samples = 0;
    costs.smoothing = await sample();
    target.dispose();
    target.samples = samples;
    set(720, true);
    costs.light = await sample();
    photos.light = capture();
    const light = { ...window.storage(), ...window.counts };
    set(720);
    g.draw();
    // Revert only the invisible savings for a registered, same-tick comparison.
    const show = w.outside?.frame, depth = target.resolveDepthBuffer;
    if (show) w.outside.frame = () => {
      for (const o of far) if (Array.isArray(o.material)) {
        o.geometry.clearGroups();
        o.geometry.addGroup(0, o.geometry.index.count);
      }
    };
    target.resolveDepthBuffer = true;
    costs.before = await sample();
    photos.before = capture();
    const oldCounts = window.counts;
    if (show) w.outside.frame = show;
    target.resolveDepthBuffer = depth;
    photos.full = capture();
    const layers = coverage();
    const grade = [...materials].find((m) => m.uniforms?.bloom);
    const marks = [...new Set([...materials].filter((m) => m.uniforms?.uMark).map((m) => m.uniforms.uMark.value))];
    if (marks.length && grade) {
      const prev = marks.map((m) => m.w), lens = grade.uniforms.lens;
      const old = lens.value;
      marks.forEach((m) => m.w = 1);
      lens.value = 1;
      costs.lens = await sample();
      marks.forEach((m, i) => m.w = prev[i]);
      lens.value = old;
    }
    return { groups, costs, full, counts, oldCounts, light, photos, coverage: layers, marked: marks.length };
  } finally {
    r.renderBufferDirect = send;
    set(720);
  }

  // Potential scene layers at 320 x 180. Keep each object's own vertex program, instance data and face culling.
  // Turn off depth and discard, add 1/32 grey at every covered sample. No UI or post-processing.
  function coverage() {
    const to = new T.WebGLRenderTarget(320, 180, { depthBuffer: false });
    const was = r.getClearColor(new T.Color()), alpha = r.getClearAlpha();
    const used = new Map(), pixels = new Uint8Array(to.width * to.height * 4);
    g.scene.traverseVisible((o) => {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || used.has(m)) return;
      const { transparent, blending, depthTest, depthWrite, onBeforeCompile, customProgramCacheKey } = m;
      used.set(m, { transparent, blending, depthTest, depthWrite, onBeforeCompile, customProgramCacheKey });
      m.transparent = true;
      m.blending = T.AdditiveBlending;
      m.depthTest = m.depthWrite = false;
      m.onBeforeCompile = (s) => { s.fragmentShader = 'void main(){gl_FragColor=vec4(vec3(8./255.),1.);}'; };
      m.customProgramCacheKey = () => 'layers';
      m.needsUpdate = true;
    });
    try {
      r.setClearColor(0, 0);
      r.setRenderTarget(to);
      r.render(g.scene, g.camera);
      r.readRenderTargetPixels(to, 0, 0, to.width, to.height, pixels);
      let all = 0, saturated = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        all += pixels[i] / 8;
        if (pixels[i] === 255) saturated++;
      }
      return { layers: all / (pixels.length / 4), saturated: saturated / (pixels.length / 4) };
    } finally {
      for (const [m, before] of used) {
        Object.assign(m, before);
        m.needsUpdate = true;
      }
      r.setRenderTarget(null);
      r.setClearColor(was, alpha);
      to.dispose();
    }
  }
}
