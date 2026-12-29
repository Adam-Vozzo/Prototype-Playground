import * as T from 'three';
import { h } from '../../lib/dom';
import { icon, type IconNode } from '../../lib/icon';
import { Pause, Play, SkipBack, SkipForward, Route, LocateFixed } from 'lucide';
import type { Opening, TracePoint } from './echo';
export const elapsed = (ds: number) => {
  const seconds = Math.floor(ds / 10);
  return Math.floor(seconds / 60) + '∶' + String(seconds % 60).padStart(2, '0');
};
export function drawTrail(world: T.Scene) {
  const cursor = h('i', { class: 'past-location', hidden: true });
  const panel = h('div', { class: 'rewind' });
  const header = h('h3', {}, icon(Route, 19), 'Trail history');
  const time = h('output'),
    scene = h('strong');
  const text = h('p');
  const bar = h('input', {
    type: 'range',
    min: '0',
    max: '1',
    value: '0',
    'aria-label': 'Trail position',
    step: '1',
  });
  const key = h('div', { class: 'trail-key' }, h('span', {}, 'Earlier'), h('span', {}, 'Live'));
  const jump = (title: string, sym: IconNode, fn: () => void) =>
    h('button', { class: 'square', type: 'button', title, 'aria-label': title, onclick: fn }, icon(sym, 18));
  const back = jump('Previous stop', SkipBack, () => skip(-1));
  const forward = jump('Next stop', SkipForward, () => skip(1));
  const play = jump('Pause replay', Pause, () => {
    if (at >= end) at = start;
    setPlaying(!playing);
  });
  let speed = 1,
    playing = true,
    active = false,
    at = 0,
    start = 0,
    end = 0,
    part = 0;
  let trail: TracePoint[] = [],
    log: Opening['log'] = [],
    all = false;
  const rate = h(
    'button',
    {
      class: 'rate',
      type: 'button',
      'aria-label': 'Replay speed',
      onclick: () => {
        speed = speed === 4 ? 1 : speed * 2;
        rate.textContent = speed + '×';
      },
    },
    '1×',
  );
  const stretch = h('button', {
    type: 'button',
    onclick: () => {
      all = !all;
      range();
    },
  });
  const exit = h('button', { type: 'button', class: 'primary' }, icon(LocateFixed, 17), 'Live map');
  panel.append(
    h('div', { class: 'history-heading' }, header, key),
    h('div', { class: 'history-label' }, scene, time),
    bar,
    h('div', { class: 'history-controls' }, back, play, forward, rate),
    text,
    h('div', { class: 'history-bottom' }, stretch, exit),
  );
  const m = new T.Matrix4(),
    p = new T.Vector3();
  const geom = new T.BufferGeometry();
  let vertices = new Float32Array();
  const material = new T.MeshBasicMaterial({
    color: 0xffefbd,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
  });
  const path = new T.Mesh(geom, material);
  const border = new T.Mesh(
    geom,
    new T.MeshBasicMaterial({
      color: 0x321c2b,
      opacity: 0.85,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    }),
  );
  border.frustumCulled = path.frustumCulled = false;
  path.visible = border.visible = false;
  border.renderOrder = 9;
  path.renderOrder = 10;
  world.add(border, path);
  function setPlaying(value: boolean) {
    playing = value;
    play.replaceChildren(icon(value ? Pause : Play, 18));
    play.title = value ? 'Pause replay' : 'Play replay';
    play.setAttribute('aria-label', play.title);
  }
  function skip(direction: number) {
    setPlaying(false);
    const next =
      direction > 0 ? log.find((e) => e.at > at + 1) : [...log].reverse().find((e) => e.at < at - 1);
    at = T.MathUtils.clamp(next?.at ?? (direction > 0 ? end : start), start, end);
  }
  function range() {
    // All time values are in deciseconds. Include the approach to a
    // recently completed job, even when the last house upgrade was hours ago.
    const milestone = [...log]
      .reverse()
      .find((e) => e.at <= end - 900 && !e.name.startsWith('First snow') && !e.name.startsWith('First thaw'));
    start = all ? trail[0][0] : Math.max(trail[0][0], end - 4800, milestone?.at ?? end - 1800);
    bar.min = String(start);
    bar.max = String(end);
    at = start;
    part = 0;
    stretch.textContent = all ? 'Last outing' : 'Whole journey';
    stretch.disabled = start === trail[0][0] && !all;
    setPlaying(true);
  }
  function begin(o: Opening, leave: () => void) {
    trail = o.trail.slice();
    log = o.log.slice();
    if (trail.length < 2) return;
    active = true;
    all = false;
    speed = 1;
    rate.textContent = '1×';
    end = trail.at(-1)![0];
    range();
    vertices = new Float32Array(trail.length * 18);
    geom.dispose();
    geom.setAttribute('position', new T.BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage));
    exit.onclick = leave;
  }
  function stop() {
    active = false;
    trail = [];
    log = [];
    path.visible = border.visible = false;
    cursor.hidden = true;
  }
  bar.oninput = () => {
    at = Number(bar.value);
    setPlaying(false);
  };
  const point = new T.Vector3();
  function advance(dt: number) {
    if (!active) return undefined;
    if (playing) {
      at = Math.min(end, at + (dt * speed * (end - start)) / 20);
      if (at >= end) setPlaying(false);
    }
    while (part > 0 && trail[part][0] > at) part--;
    while (part < trail.length - 1 && trail[part + 1][0] <= at) part++;
    const a = trail[part],
      b = trail[part + 1] ?? a;
    const f = Math.min(1, (at - a[0]) / Math.max(1, b[0] - a[0]));
    const mix = (i: number) => (a[i] + (b[i] - a[i]) * f) / 100;
    point.set(mix(1), mix(2) * 2.15 + 1, mix(3));
    const e = [...log].reverse().find((e) => e.at <= at);
    if (scene.textContent !== (e?.name ?? '')) {
      scene.textContent = e?.name ?? 'Departure';
      text.textContent = e?.line ?? 'Follow the trail.';
    }
    const t = elapsed(at) + ' / ' + elapsed(end);
    if (time.textContent !== t) time.textContent = t;
    bar.value = String(Math.round(at));
    return point;
  }
  function project(camera: T.Camera, px: number, X: number, Y: number, W: number, H: number) {
    if (!active) return;
    p.copy(point).project(camera);
    cursor.hidden = false;
    cursor.style.left = X + (0.5 + p.x / 2) * W + 'px';
    cursor.style.top = Y + (0.5 - p.y / 2) * H + 'px';
    // Rebuild only the visible prefix of this snapshot. Each stitch is
    // oriented in camera space to stay readable at grazing angles.
    let k = 0;
    m.extractRotation(camera.matrixWorld);
    const e = m.elements,
      rx = e[0],
      ry = e[1],
      rz = e[2],
      ux = e[4],
      uy = e[5],
      uz = e[6];
    let j = 0;
    while (j < part && trail[j + 1][0] <= start) j++;
    for (; j <= part; j++) {
      const a = trail[j],
        b = trail[j + 1];
      if (!b) break;
      const x = a[1] / 100,
        y = a[2] * 0.0215 + 1,
        z = a[3] / 100;
      const dx = (b[1] - a[1]) / 100,
        dy = (b[2] - a[2]) * 0.0215,
        dz = (b[3] - a[3]) / 100;
      const u = dx * rx + dy * ry + dz * rz,
        v = dx * ux + dy * uy + dz * uz;
      const l = Math.hypot(u, v);
      if (l < 0.01) continue;
      const thick = 1.34 / px / l;
      const ax = (-v * rx + u * ux) * thick,
        ay = (-v * ry + u * uy) * thick,
        az = (-v * rz + u * uz) * thick;
      const head = Math.min(1, (at - a[0]) / Math.max(1, b[0] - a[0]));
      for (let corner = 0; corner < 6; corner++) {
        const t = corner === 1 || corner === 2 || corner === 4 ? head : 0;
        const side = corner === 2 || corner === 4 || corner === 5 ? 1 : -1;
        vertices[k++] = x + ax * side + t * dx;
        vertices[k++] = y + ay * side + t * dy;
        vertices[k++] = z + az * side + t * dz;
      }
    }
    geom.setDrawRange(0, k / 3);
    geom.getAttribute('position').needsUpdate = true;
    path.visible = border.visible = true;
    border.position.set(-ux / px, -uy / px, -uz / px);
  }
  return {
    panel,
    cursor,
    advance,
    project,
    begin,
    stop,
    get active() {
      return active;
    },
  };
}
