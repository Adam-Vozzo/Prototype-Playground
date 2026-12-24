import * as T from 'three';
import { RotateCcw, Orbit, Wind } from 'lucide';
import { icon } from '../../lib/icon';
import { setBusy } from '../../lib/feedback';
import { h, useStyles } from '../../lib/dom';
import { orbitGestures } from '../../lib/orbitGestures';
import type { MountFn } from '../../types';
import { cageGeometry } from './cage';
import { createModel } from './loader';
import { bindVesperStance } from './pose';
import { crowns, loadStudy, subjects, type Study, type Subject } from './study';
import css from './style.css?inline';

const assets = import.meta.glob<string>(['./Noa.glb', './Rin.glb', './Yuki.glb', './Lyra.glb', './Saffron.glb', './Nacre.glb', './Kagari.glb', './Static.glb', './Vey.glb', './Marrow.glb', './Rook.glb', './Sable.glb', './Wick.glb', './Brine.glb', './Mirren.glb'], {
  eager: true,
  query: '?url',
  import: 'default',
});

// The orthographic front view keeps the mesh readable at every zoom.
const front = { turn: 0, elevation: 0, look: 0, nod: 0, lean: 0 };
const poses = [
  [
    { turn: -0.743, elevation: 0.088, look: 0.182, nod: -0.167, lean: 0.157 },
    { turn: -0.853, elevation: 0.056, look: 0.18, nod: 0.083, lean: -0.048 },
    { ...front, turn: -0.76, look: 0.299, nod: -0.082 },
  ],
  [
    { turn: -0.78, elevation: 0.246, look: 0.807, nod: -0.113, lean: 0.231 },
    { turn: -0.413, elevation: 0.198, look: 0.3, nod: -0.045, lean: 0.165 },
    front,
  ],
];
export const mount: MountFn = async (root, { signal }) => {
  useStyles(css, signal);
  const [model, other] = await Promise.all([createModel(false), createModel(true)]);
  const poseVesper = bindVesperStance(other.group);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    'aria-label',
    '3D character sheet. Drag or use arrow keys to rotate. Pan with two fingers, a right-button drag or Shift and arrow keys. Pinch or use the wheel to zoom. Home resets the view.',
  );
  const originalViews = ['Portrait', 'Figure', 'Mesh'];
  const panels = originalViews.map((label, i) =>
    h('div', { class: 'ch-panel' }, h('span', {}, '0' + (i + 1) + ' / ' + label)),
  );
  const stage = h('div', { class: 'ch-stage' }, canvas, ...panels);
  const toggle = (label: string) => h('button', { 'aria-pressed': 'false' }, label);
  const names = ['Lumi', 'Vesper', ...subjects];
  const picks = names.map(toggle);
  const viewOptions = ['Matched', 'Front', 'Left', 'Right', 'Back', 'Crown', 'Free'];
  const view = h('select', { class: 'ch-angle', 'aria-label': 'Camera view', hidden: true },
    ...viewOptions.map((label) => h('option', { disabled: label === 'Free' }, label)));
  const motion = h('select', { class: 'ch-angle ch-motion', 'aria-label': 'Animation', hidden: true });
  const neutral = toggle('T-pose'),
    idle = toggle('Idle'),
    spin = toggle('Spin');
  neutral.hidden = true;
  const status = h('span', { class: 'ch-status', role: 'status' });
  idle.title = 'Relaxed idle animation';
  idle.prepend(icon(Wind));
  spin.prepend(icon(Orbit));
  const reset = h('button', { title: 'Reset view', 'aria-label': 'Reset view' }, icon(RotateCcw));
  const sheet = h(
    'section',
    { class: 'ch-sheet' },
    stage,
    h(
      'div',
      { class: 'ch-bar' },
      h('div', { class: 'ch-pick', role: 'group', 'aria-label': 'Character' }, ...picks),
      h('div', { class: 'ch-hint' }, 'Drag to rotate / Right-drag to pan / Wheel to zoom'),
      h('div', { class: 'ch-controls' }, view, motion, neutral, idle, spin, reset),
    ),
    status,
  );
  root.append(sheet);

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 60);
  const hidden = new T.MeshBasicMaterial({
    colorWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const wire = new T.LineBasicMaterial({ transparent: true });
  const meshes: T.Mesh[] = [];
  const outlines: T.BufferGeometry[] = [];
  function outline(parent: T.Object3D, geometry: T.BufferGeometry) {
    const edges = new T.LineSegments(geometry, wire);
    edges.layers.set(1);
    parent.add(edges);
    outlines.push(geometry);
  }
  for (const { group } of [model, other]) {
    group.traverse((o) => {
      if (o instanceof T.Mesh) meshes.push(o);
      if (o.userData.guides) {
        const lines = new T.BufferGeometry();
        lines.setAttribute('position', new T.Float32BufferAttribute(o.userData.guides, 3));
        outline(o, lines);
      }
    });
  }
  // The hidden surface pass must use the same unmodified cage as the lines.
  for (const m of meshes) {
    if (m.userData.cagePoints || m.parent?.userData.cagePoints) continue;
    m.layers.enable(2);
    if (!m.userData.guides && !m.parent?.userData.guides) outline(m, new T.EdgesGeometry(m.geometry, 10));
  }
  for (const { group } of [model, other]) {
    group.traverse((o) => {
      if (!o.userData.cagePoints) return;
      const { edges, fill } = cageGeometry(o);
      outline(o, edges);
      const occluder = new T.Mesh(fill, hidden);
      occluder.layers.set(2);
      o.add(occluder);
      outlines.push(fill);
    });
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const studies = new Map<Subject, Study>();
  const pan = new T.Vector2();
  let study: Study | undefined;
  let inspection: (typeof crowns)[Subject];
  const maxTilt = Math.PI / 2 - 0.0001;
  let selected = 0;
  let tPose = false;
  let night = false,
    idling = !reduced.matches,
    blend = Number(idling),
    comparing = false,
    spinning = false,
    useLens = true,
    yaw = 0,
    tilt = 0,
    zoom = 1,
    frame = 0,
    last = 0;
  idle.setAttribute('aria-pressed', String(idling));
  let views: DOMRect[] = [];
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  function render(time: number) {
    frame = 0;
    if (!views.length || comparing || document.hidden) {
      last = 0;
      return;
    }
    const dt = last ? T.MathUtils.clamp((time - last) / 1000, 0, 0.1) : 0;
    last = time;
    if (spinning) yaw += dt * 0.57;
    blend = T.MathUtils.clamp(blend + (idling ? dt : -dt) / 0.28, 0, 1);
    const active = study ?? (night ? other : model);
    // Advance once per frame so the portrait, figure and wireframe stay in sync.
    active.animate(dt, study?.player ? Number(idling) : T.MathUtils.smoothstep(blend, 0, 1));
    renderer.clear();
    if (study) {
      const modes = inspection ? ['raw', 'clay', 'wire'] as const : ['figure', 'portrait', 'wire'] as const;
      for (const [i, rect] of views.entries()) {
        const { x, y, width, height } = rect;
        if (width < 1 || height < 1) continue;
        // Match both panels to the same physical pixel at shared edges.
        const snap = (v: number) => Math.round(v * renderer.getPixelRatio()) / renderer.getPixelRatio();
        const left = snap(x), bottom = snap(stage.clientHeight - y - height);
        const viewport = new DOMRect(left, bottom, snap(x + width) - left, snap(stage.clientHeight - y) - bottom);
        const crop = inspection && { ...inspection, span: inspection.span * Math.max(1, height / width) };
        study.draw(renderer, viewport, modes[i], yaw, tilt, zoom, useLens, crop, pan);
      }
    } else {
      renderOriginal();
    }
    if (spinning || (!tPose && (idling || blend > 0))) request();
    else last = 0;
  }
  function renderOriginal() {
    const { group, head, shadows } = night ? other : model;
    // The Vesper reference layers the two shaded views in front of the cage.
    const order = night ? [2, 1, 0] : [0, 1, 2];
    order.forEach((i) => {
      const { x, y, width, height } = views[i];
      if (width < 1 || height < 1) return;
      const aspect = width / height;
      const half = (i === 0 ? Math.max(1.62, 1.366 / aspect) : Math.max(3.545, 1.276 / aspect)) / zoom;
      const portrait = i === 0;
      for (const mesh of meshes) {
        (mesh.material as T.ShaderMaterial).uniforms.portrait.value = portrait;
      }
      const target = portrait ? (night ? 4.51 : 4.61) : 2.985;
      // Let the gaze follow the portrait while the body stays in three-quarter view.
      const { turn, elevation, look, nod, lean } = poses[night ? 1 : 0][i];
      head.rotation.set(nod, look, lean);
      if (night) poseVesper(i);
      group.rotation.y = yaw + turn;
      const pitch = tilt + elevation;
      camera.position.set(0, target + 14 * Math.sin(pitch), 14 * Math.cos(pitch));
      camera.lookAt(0, target, 0);
      camera.left = -(camera.right = half * aspect);
      camera.bottom = -(camera.top = half);
      camera.setViewOffset(width, height, -pan.x, -pan.y, width, height);
      if (i !== 2) shadows.apply(renderer, scene, group, i, night);
      renderer.clearDepth();
      renderer.setViewport(x, stage.clientHeight - y - height, width, height);
      camera.layers.set(i === 2 ? 2 : 0);
      scene.overrideMaterial = i === 2 ? hidden : null;
      renderer.render(scene, camera);
      if (i === 2) {
        scene.overrideMaterial = null;
        camera.layers.set(1);
        renderer.render(scene, camera);
      }
    });
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function setSpin(value: boolean) {
    spinning = value;
    if (value) view.value = 'Free';
    spin.setAttribute('aria-pressed', String(value));
    request();
  }
  function labelPlayback() {
    const playing = idling && !tPose;
    const label = study?.player ? (playing ? 'Pause' : 'Play') : 'Idle';
    idle.lastChild!.textContent = label;
    idle.title = study?.player ? label + ' animation' : 'Relaxed idle animation';
    idle.setAttribute('aria-pressed', String(playing));
  }
  function setIdle(value: boolean) {
    if (value && tPose) setTpose(false);
    idling = value;
    labelPlayback();
    if (reduced.matches) blend = Number(value);
    request();
  }
  function resetFraming() {
    cancelGesture();
    pan.set(0, 0);
    zoom = 1;
    inspection = study && view.value === 'Crown' ? crowns[study.name] : undefined;
    stage.classList.toggle('ch-inspection', !!inspection);
    const labels = inspection ? ['Crown', 'Clay', 'Mesh'] : study ? ['Figure', 'Portrait', 'Mesh'] : originalViews;
    panels.forEach((panel, i) => { panel.firstElementChild!.textContent = '0' + (i + 1) + ' / ' + labels[i]; });
  }
  function home() {
    useLens = true;
    [yaw, tilt] = study?.angle ?? [0, 0];
    view.value = 'Matched';
    resetFraming();
    setTpose(false);
    setSpin(false);
  }
  function setTpose(value: boolean) {
    if (value !== tPose) {
      [yaw, tilt] = value ? [0, 0] : study?.angle ?? [0, 0];
      useLens = !value;
      view.value = value ? 'Front' : 'Matched';
      resetFraming();
      setSpin(false);
    }
    tPose = value;
    study?.setPose(value);
    neutral.setAttribute('aria-pressed', String(value));
    labelPlayback();
    request();
  }
  async function choose(index: number) {
    selected = index;
    status.textContent = '';
    const name = subjects[index - 2];
    if (name && !studies.has(name)) {
      const button = picks[index];
      setBusy(button, true);
      const waiting = window.setTimeout(() => {
        if (index === selected && !signal.aborted) status.textContent = 'Loading ' + name + '…';
      }, 1000);
      try {
        const result = await loadStudy(name, assets['./' + name + '.glb']);
        if (signal.aborted) return result.dispose();
        studies.set(name, result);
        if (index === selected) status.textContent = '';
      } catch (error) {
        if (index === selected) status.textContent = 'Could not open ' + name + '. Select again to retry.';
        console.error(error);
        return;
      } finally {
        window.clearTimeout(waiting);
        setBusy(button, false);
      }
      if (index !== selected) return;
    }
    study = studies.get(name);
    motion.hidden = !study?.player;
    if (study?.player) {
      study.player.select('All');
      study.player.populate(motion);
    }
    night = index === 1;
    view.hidden = !study;
    home();
    neutral.hidden = !study?.hasPose;
    neutral.textContent = name === 'Marrow' ? 'Rest' : 'T-pose';
    sheet.dataset.subject = names[index];
    sheet.classList.toggle('ch-night', night);
    view.options[viewOptions.indexOf('Crown')].hidden = !crowns[name];
    picks.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    scene.clear();
    if (!study) scene.add((night ? other : model).group);
    wire.color.set(night ? 0xecbdc3 : 0x362d43);
    wire.opacity = night ? 0.74 : 0.88;
    request();
  }
  const observer = new ResizeObserver(() => {
    const rect = stage.getBoundingClientRect();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(rect.width, rect.height, false);
    views = panels.map((panel) => {
      const r = panel.getBoundingClientRect();
      return new DOMRect(r.x - rect.x, r.y - rect.y, r.width, r.height);
    });
    request();
  });
  observer.observe(stage);
  reduced.addEventListener('change', () => setIdle(!reduced.matches), { signal });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    request();
  }, { signal });
  sheet.addEventListener('ch-compare', (e) => {
    comparing = (e as CustomEvent<boolean>).detail;
    if (comparing) cancelGesture();
    last = 0;
    request();
  }, { signal });
  // Keep the library route shareable without remounting the WebGL viewer
  // or pushing every character change into the browser's Back history.
  const inLibrary = root.dataset.prototype === 'characters';
  picks.forEach((button, i) => button.onclick = async () => {
    await choose(i);
    if (inLibrary && !signal.aborted && selected === i && sheet.dataset.subject === names[i]) {
      history.replaceState(history.state, '', '#/characters?name=' + encodeURIComponent(names[i]));
    }
  });
  view.onchange = () => {
    if (view.value === 'Matched') return home();
    setSpin(false);
    useLens = false;
    if (view.value === 'Crown') {
      setTpose(true);
      view.value = 'Crown';
      yaw = 0;
      tilt = maxTilt;
    } else {
      yaw = [0, 0, Math.PI / 2, -Math.PI / 2, Math.PI][view.selectedIndex];
      tilt = 0;
    }
    resetFraming();
    request();
  };
  motion.onchange = () => {
    const value = motion.value;
    setTpose(false);
    study?.player?.select(value);
    setIdle(true);
  };
  neutral.onclick = () => setTpose(!tPose);
  idle.onclick = () => setIdle(tPose || !idling);
  spin.onclick = () => setSpin(!spinning);
  reset.onclick = home;
  function translate(dx: number, dy: number) {
    pan.x += dx;
    pan.y += dy;
    request();
  }
  function dolly(f: number) {
    const next = T.MathUtils.clamp(zoom * f, 0.75, 2.8);
    pan.multiplyScalar(next / zoom);
    zoom = next;
    request();
  }
  const cancelGesture = orbitGestures(canvas, signal, {
    start: () => setSpin(false),
    rotate(dx, dy) {
      view.value = 'Free';
      yaw += dx * 0.012;
      tilt = T.MathUtils.clamp(tilt + dy * 0.008, -maxTilt, maxTilt);
      request();
    },
    pan: translate,
    zoom: dolly,
  });
  canvas.onkeydown = (e) => {
    if (e.shiftKey && e.key.startsWith('Arrow')) {
      e.preventDefault();
      setSpin(false);
      translate(e.key === 'ArrowLeft' ? -24 : e.key === 'ArrowRight' ? 24 : 0,
                e.key === 'ArrowUp' ? -24 : e.key === 'ArrowDown' ? 24 : 0);
      return;
    }
    if (e.key.startsWith('Arrow')) view.value = 'Free';
    switch (e.key) {
      case 'ArrowLeft':
        yaw -= 0.12;
        break;
      case 'ArrowRight':
        yaw += 0.12;
        break;
      case 'ArrowUp':
        tilt = Math.min(tilt + 0.12, maxTilt);
        break;
      case 'ArrowDown':
        tilt = Math.max(tilt - 0.12, -maxTilt);
        break;
      case '+':
      case '=':
        dolly(1.1);
        break;
      case '-':
        dolly(1 / 1.1);
        break;
      case 'Home':
        home();
        break;
      default:
        return;
    }
    e.preventDefault();
    setSpin(false);
  };
  const initialName = inLibrary
    ? new URLSearchParams(location.hash.split('?')[1]).get('name') || 'Lumi'
    : location.hash.slice(1) || root.dataset.initial || 'Lumi';
  const initial = names.findIndex((name) => initialName.toLowerCase() === name.toLowerCase());
  await choose(0);
  if (initial > 0) await choose(initial);
  const dispose = () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    const materials = new Set<T.ShaderMaterial>();
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      materials.add(mesh.material as T.ShaderMaterial);
    }
    for (const m of materials) {
      m.uniforms.paint.value?.dispose();
      m.dispose();
    }
    for (const lines of outlines) lines.dispose();
    model.dispose();
    other.dispose();
    studies.forEach((item) => item.dispose());
    hidden.dispose();
    wire.dispose();
    renderer.dispose();
  };
  if (signal.aborted) return dispose();
  return dispose;
};
