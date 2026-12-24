import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  Pause,
  Play,
  Trees,
  Landmark,
  ChevronLeft,
  ChevronRight,
  Scan,
  MapPin,
  X,
  Volume2,
  VolumeX,
  Castle,
  MessageCircle,
  Sparkles,
  Lamp,
  Mail,
  Flower2,
} from 'lucide';
import { icon } from '../../lib/icon';
import { h, useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { orbitGestures } from '../../lib/orbitGestures';
import { quayNames, quayFrames } from '../characters/landing';
import { Walker } from './walk';
import { Encounters, closest, hitSite, type Encounter } from './encounters';
import { responses, type SiteKind } from './responses';
import { speech } from './voice';
import { bubble } from './bubble';
import { castShadows } from './shadows';
import { world } from './world';
import css from './style.css?inline';

const models = import.meta.glob<string>(
  [
    '../characters/Vey.glb',
    '../characters/Rook.glb',
    '../characters/Sable.glb',
    '../characters/Marrow.glb',
    '../characters/Brine.glb',
    '../characters/Wick.glb',
    '../characters/Mirren.glb',
  ],
  { import: 'default', query: '?url', eager: true },
);

export const mount: MountFn = async (root, { signal }) => {
  useStyles(css, signal);
  const shell = h('div', { class: 'gloaming' });
  const renderer = new T.WebGLRenderer({ alpha: false, antialias: false });
  const canvas = renderer.domElement;
  canvas.className = 'gloam-field';
  canvas.tabIndex = 0;
  canvas.setAttribute(
    'aria-label',
    'Town square and park. Drag to orbit, right drag or use two fingers to pan, scroll to zoom. Select a resident and tap the ground to walk there.',
  );
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.09, 140);
  const loading = h('div', { class: 'gm-load' }, 'Lighting the quay…');
  shell.append(canvas, loading);
  root.append(shell);
  const cast: Walker[] = [];
  const voices = speech();
  let shadows: ReturnType<typeof castShadows> | undefined;
  let frame = 0,
    cleaned = false;
  function cleanup() {
    if (cleaned) return;
    cleaned = true;
    cancelAnimationFrame(frame);
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Sprite || obj instanceof T.Points) {
        obj.geometry.dispose();
        for (const mat of [obj.material].flat()) {
          mat.map?.dispose();
          mat.dispose();
        }
        if (obj instanceof T.InstancedMesh) obj.dispose();
      }
    });
    voices.dispose();
    shadows?.dispose();
    renderer.dispose();
    shell.remove();
  }
  const loader = new GLTFLoader();
  const tick = world(scene);
  const loaded = await Promise.allSettled(
    quayNames.map(async (name) => {
      const glb = await loader.loadAsync(models['../characters/' + name + '.glb']);
      const person = new Walker(name, glb);
      scene.add(person.node);
      return person;
    }),
  );
  if (signal.aborted) {
    cleanup();
    return;
  }
  for (const result of loaded) {
    if (result.status === 'rejected') {
      cleanup();
      throw result.reason;
    }
    cast.push(result.value);
  }
  const life = new Encounters(cast);
  const magic = responses(scene);
  const say = bubble(shell, () => {
    life.advance();
    voices.stop();
    if (paused) setPaused(false);
  });
  const focus = new T.Vector3(),
    target = new T.Vector3();
  let yaw = 0.135,
    angle = 0.263,
    distance = 20.33,
    turn = yaw,
    tilt = angle,
    radius = distance;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches,
    active: Walker | undefined,
    location = 'Square',
    time = 0;
  const lastSize = new T.Vector2();
  const bar = h('div', { class: 'gm-bar' });
  const profiles = h('div', { class: 'gm-cast', 'aria-label': 'Follow a resident' });
  const top = h('div', { class: 'gm-top' });
  const title = h('div', { class: 'gm-title' }, h('small', {}, 'PACKET LANDING'), h('strong', {}, 'Gloaming'));
  function button(label: string, symbol: typeof Pause, text?: string) {
    return h('button', { type: 'button', title: label, 'aria-label': label }, icon(symbol, 17), text);
  }
  const volume = button('Mute voices', Volume2);
  const soundState = () => {
    volume.title = voices.failed ? 'Voice playback unavailable' : voices.enabled ? 'Mute voices' : 'Enable voices';
    volume.setAttribute('aria-label', volume.title);
    volume.replaceChildren(icon(voices.enabled && !voices.failed ? Volume2 : VolumeX, 17));
  };
  volume.onclick = () => {
    voices.toggle();
    soundState();
  };
  for (const input of ['pointerdown', 'click'])
    shell.addEventListener(
      input,
      (e) => {
        if (!volume.contains(e.target as Node)) voices.unlock();
      },
      { signal },
    );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) voices.stop();
    },
    { signal },
  );
  const square = button('Town square', Landmark, 'Square'),
    park = button('Lantern Park', Trees, 'Park'),
    pause = button('Pause', Pause),
    reset = button('Reset view', Scan);
  const label = h('strong', {}),
    trade = h('small', {});
  const previous = button('Previous resident', ChevronLeft),
    next = button('Next resident', ChevronRight),
    leave = button('Stop following', X);
  const caption = h('div', { class: 'gm-id' }, previous, h('span', {}, label, trade), next, leave);
  const hint = h('span', { class: 'gm-hint' });
  const harbour = button('Harbour view', Castle);
  harbour.onclick = () => place('Harbour');
  bar.append(square, park, harbour, volume, reset, pause);
  const chat = button('Choose conversation partner', MessageCircle, 'Talk');
  const controls: [SiteKind, string, typeof Pause, string][] = [
    ['fountain', 'Make a wish', Sparkles, 'Wish'],
    ['lamp', 'Light a lamp', Lamp, 'Lamp'],
    ['post', 'Collect post', Mail, 'Post'],
    ['garden', 'Visit the garden', Flower2, 'Garden'],
  ];
  let requested: Encounter | undefined,
    partnerMode = false,
    shot: Encounter | undefined;
  const commands = h(
    'div',
    { class: 'gm-commands' },
    chat,
    ...controls.map(([kind, label, mark, copy]) => {
      const b = button(label, mark, copy);
      b.onclick = () => {
        if (active) visit(active, closest(kind, active.position));
      };
      return b;
    }),
  );
  chat.onclick = () => {
    partnerMode = !partnerMode;
    update();
  };
  const guide = h('div', { class: 'gm-guide' }, icon(MapPin, 13), hint);
  top.append(title, bar);
  const bottom = h('div', { class: 'gm-bottom' }, caption, profiles, commands, guide);
  shell.append(top, bottom);
  const chips = cast.map((person, i) => {
    const { name, node } = person,
      b = h('button', {
        type: 'button',
        title: name + ' · ' + person.route.title,
        'aria-label': 'Follow ' + name,
      });
    const stamp = new T.Scene(),
      [x, y, z] = quayFrames[name].portrait,
      s = quayFrames[name].portraitSpan * 0.48;
    stamp.background = new T.Color(quayFrames[name].background);
    const cam = new T.OrthographicCamera(-s, s, s, -s, 0.01, 45);
    cam.position.set(x + 2.45, y + 0.12, z + 12);
    cam.lookAt(x, y, z);
    const body = node.children[0],
      k = body.scale.x;
    stamp.add(body);
    body.scale.setScalar(1);
    renderer.setSize(112, 112, false);
    renderer.render(stamp, cam);
    const img = h('img', { alt: '', src: canvas.toDataURL() });
    body.scale.setScalar(k);
    node.add(body);
    b.append(img, h('span', {}, name));
    b.onclick = () => select(cast[i]);
    profiles.append(b);
    return b;
  });
  shadows = castShadows(scene, cast, renderer);
  const mark = new T.Mesh(
    new T.RingGeometry(0.305, 0.356, 24),
    new T.MeshBasicMaterial({ color: 0xffed9c, side: T.DoubleSide }),
  );
  mark.visible = false;
  mark.rotation.x = -Math.PI / 2;
  scene.add(mark);
  function select(w: Walker) {
    if (active && partnerMode && w !== active) {
      talk(active, w);
      return;
    }
    follow(w);
  }
  function talk(a: Walker, b: Walker) {
    if (life.talk(a, b)) {
      partnerMode = false;
      shot = undefined;
      update();
      setPaused(false);
    }
  }
  function visit(w: Walker, site: ReturnType<typeof closest>) {
    if (!life.visitPlace(w, site)) return;
    if (!active) follow(w);
    partnerMode = false;
    shot = undefined;
    update();
    setPaused(false);
  }
  function update() {
    partnerMode = !!active && partnerMode;
    showRequest();
    commands.hidden = !active;
    chat.setAttribute('aria-pressed', String(partnerMode));
    chips.forEach((btn, i) => {
      const name = cast[i].name;
      btn.title = partnerMode && active !== cast[i] ? 'Talk to ' + name : name + ' · ' + cast[i].route.title;
      btn.setAttribute('aria-label', (partnerMode && active !== cast[i] ? 'Talk to ' : 'Follow ') + name);
    });
    chips.forEach((b, i) => b.setAttribute('aria-pressed', String(cast[i] === active)));
    square.setAttribute('aria-pressed', String(!active && location === 'Square'));
    harbour.setAttribute('aria-pressed', String(!active && location === 'Harbour'));
    park.setAttribute('aria-pressed', String(!active && location === 'Park'));
    caption.hidden = !active;
    if (active) {
      label.textContent = active.name;
      trade.textContent = active.route.title;
    }
    guide.hidden = !!active && !partnerMode;
    hint.textContent = partnerMode
      ? 'Choose someone for ' + active?.name + ' to talk to'
      : 'Choose a traveller or tap a landmark';
    mark.visible = false;
  }
  function place(name: string) {
    location = name;
    shot = undefined;
    active = undefined;
    const garden = name === 'Park';
    const vista = name === 'Harbour';
    if (vista) target.set(2.5, 3.67, -0.22);
    else target.set(garden ? 11.8 : -2.48, garden ? 2.22 : 2.4, garden ? 1.36 : 1.04);
    const bearing = vista ? 1.235 : garden ? -0.21 : 0.135;
    turn = yaw + Math.atan2(Math.sin(bearing - yaw), Math.cos(bearing - yaw));
    tilt = vista ? -0.055 : garden ? 0.235 : 0.263;
    radius = vista ? 21.7 : garden ? 18.9 : 20.33;
    update();
  }
  function follow(w: Walker) {
    partnerMode = false;
    shot = undefined;
    if (life.current && !life.current.people.includes(w)) life.cancel();
    active = w;
    if (life.current) requested = undefined;
    turn = w.node.rotation.y + 0.46;
    turn = yaw + Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw));
    radius = canvas.clientWidth < canvas.clientHeight ? 8.32 : 10.16;
    tilt = 0.273;
    update();
  }
  function cycle(step: number) {
    const start = active ? cast.indexOf(active) : step > 0 ? -1 : 0;
    follow(cast[(start + step + cast.length) % cast.length]);
  }
  previous.onclick = () => cycle(-1);
  next.onclick = () => cycle(1);
  leave.onclick = () => place(target.x > 5 ? 'Park' : 'Square');
  reset.onclick = () => (active ? follow(active) : place(location || 'Square'));
  square.onclick = () => place('Square');
  park.onclick = () => place('Park');
  function setPaused(value: boolean) {
    paused = value;
    if (value) voices.stop();
    pause.replaceChildren(icon(paused ? Play : Pause, 17));
    pause.title = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-label', pause.title);
  }
  pause.onclick = () => setPaused(!paused);
  const ray = new T.Raycaster(),
    floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const pan = (x: number, y: number) => {
    const amount = (distance * 0.75) / Math.max(1, canvas.clientHeight);
    const dx = x * amount,
      dz = (y * amount) / Math.max(0.31, Math.sin(angle));
    if (active) {
      active = undefined;
      target.copy(focus);
      update();
    }
    target.x = T.MathUtils.clamp(target.x - Math.cos(yaw) * dx - Math.sin(yaw) * dz, -11.7, 18.5);
    target.z = T.MathUtils.clamp(target.z + Math.sin(yaw) * dx - Math.cos(yaw) * dz, -5.3, 7.8);
    location = target.x > 5 ? 'Park' : 'Square';
  };
  orbitGestures(canvas, signal, {
    rotate(dx, dy) {
      turn -= dx * 0.007;
      tilt = T.MathUtils.clamp(tilt + dy * 0.006, -0.135, 1.34);
    },
    zoom(scale) {
      radius = T.MathUtils.clamp(radius / scale, 3.4, 34);
    },
    pan,
    tap(x, y) {
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2),
        camera,
      );
      const [hit] = ray.intersectObjects(
        cast.filter((p) => p.node.visible).map((p) => p.node.children.find((o) => o instanceof T.Group)!),
      );
      if (hit) {
        let parent = hit.object;
        while (parent.parent && parent.parent !== scene) parent = parent.parent;
        const person = cast.find((w) => w.node === parent);
        if (person) {
          if (active && active !== person) talk(active, person);
          else follow(person);
          return;
        }
      }
      const v = ray.ray.intersectPlane(floor, new T.Vector3());
      const site = hitSite(ray.ray, v ? v.distanceTo(ray.ray.origin) : Infinity);
      if (site) {
        const visitor =
          active ??
          cast.reduce((near, w) =>
            w.position.distanceTo(site.point) < near.position.distanceTo(site.point) ? w : near,
          );
        visit(visitor, site);
        return;
      }
      if (!v || !active) return;
      life.cancel();
      partnerMode = false;
      shot = undefined;
      update();
      const goal = active.go(new T.Vector2(v.x, v.z));
      if (goal) {
        mark.position.set(goal.x, 0.042, goal.y);
        mark.visible = true;
        if (paused) setPaused(false);
      }
    },
  });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey || e.target instanceof HTMLInputElement) return;
      voices.unlock();
      if (e.key === 'Escape' && partnerMode) {
        partnerMode = false;
        update();
        return;
      }
      if (e.key === 'Escape' && life.current && active) {
        life.cancel();
        return;
      }
      if (e.key.toLowerCase() === 'm' && !e.repeat) {
        volume.click();
        return;
      }
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setPaused(!paused);
      }
      if (e.key === 'Escape' || e.key === 'Home') place(active && target.x > 5 ? 'Park' : location);
      if (e.key === 'ArrowRight') cycle(1);
      if (e.key === 'ArrowLeft') cycle(-1);
      const n = Number(e.key) - 1;
      if (cast[n]) select(cast[n]);
    },
    { signal },
  );
  setPaused(paused);
  place('Square');
  focus.copy(target);
  function resize() {
    const w = shell.clientWidth,
      h = shell.clientHeight;
    if (!w || !h || (lastSize.x === w && lastSize.y === h)) return;
    lastSize.set(w, h);
    const factor = Math.min(1, 860 / h, 1560 / w);
    renderer.setSize(Math.ceil(w * factor), Math.ceil(h * factor), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const project = new T.Vector3();
  function visible(person: Walker) {
    project.copy(person.node.position);
    project.y = 1.6;
    project.project(camera);
    return person.node.visible && project.z < 1 && Math.abs(project.x) < 0.92 && Math.abs(project.y) < 0.79;
  }
  function frameEvent(event: Encounter) {
    const point = event.place?.point ?? event.marks[1];
    const axis = event.marks[0].clone().sub(point);
    const side = Math.atan2(axis.x, axis.y);
    const offset =
      event.place?.kind === 'post'
        ? 1.14
        : event.place?.kind === 'garden'
          ? 1.98
          : event.place
            ? 1.74
            : Math.PI * 0.5;
    const options = [side + offset, side - offset].map((v) => Math.atan2(Math.sin(v - yaw), Math.cos(v - yaw)));
    const cost = (d: number) => Math.abs(d) + Math.max(0, -Math.cos(yaw + d)) * 2.4;
    turn = yaw + (cost(options[0]) < cost(options[1]) ? options[0] : options[1]);
    radius = event.place ? 12.35 : 11.05;
    tilt = event.place?.kind === 'fountain' ? 0.32 : 0.21;
  }

  function showRequest() {
    const e = active && life.current?.people.includes(active) ? life.current : undefined;
    if (requested === e) return;
    requested = e;
    controls.forEach(([kind], i) =>
      commands.children[i + 1].classList.toggle('gm-requested', kind === e?.place?.kind),
    );
    chat.classList.toggle('gm-requested', !!e && !e.place);
    chips.forEach((b, i) => b.classList.toggle('gm-paired', !!e?.people.includes(cast[i]) && cast[i] !== active));
  }
  function render(elapsed: number) {
    resize();
    const dt = paused ? 0 : elapsed;
    time += dt;
    if (dt) {
      const n = Math.ceil(dt * 45);
      for (let i = 0; i < n; i++) for (const actor of cast) actor.move(dt / n, cast);
      life.tick(dt, focus, active, visible);
      for (const actor of cast) actor.draw(dt);
    }
    if (active) {
      target.copy(active.node.position);
      target.y = quayFrames[active.name].center[1] * active.route.size;
      const e = life.current;
      if (e?.people.includes(active)) {
        const [a, b] = e.people,
          spot = e.place?.point ?? (a === active ? b : a).position;
        const approach = active.position.distanceTo(spot);
        if (e.stage === 'perform' || approach < (e.place ? 6.15 : 3.85)) {
          if (shot !== e) {
            shot = e;
            frameEvent(e);
          }
          const fraction = e.place?.kind === 'garden' ? 0.28 : 0.5;
          target.x += (spot.x - target.x) * fraction;
          target.z += (spot.y - target.z) * fraction;
          target.y = (e.place ? 2.13 : 2) - Math.max(0, Math.min(0.57, (865 - lastSize.y) * 0.0023));
        }
      } else if (shot) {
        shot = undefined;
        radius = canvas.clientWidth < canvas.clientHeight ? 8.32 : 10.16;
      }
      if (!active.path.length) mark.visible = false;
    }
    showRequest();
    mark.scale.setScalar(1 + 0.16 * Math.sin(time * 6));
    const lerp = (a: number, b: number) => T.MathUtils.damp(a, b, 5.7, elapsed);
    yaw = lerp(yaw, turn);
    angle = lerp(angle, tilt);
    distance = lerp(distance, radius);
    focus.lerp(target, 1 - Math.exp(-elapsed * 6.7));
    const k = distance * Math.max(1, Math.min(1.63, 0.89 / camera.aspect));
    // Keep a wide orbit above water and inside the distant shore, even on
    // tall phones. At the limit gain height rather than entering a building.
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    const room = Math.min(
      ((dx >= 0 ? 38.5 : -38.5) - focus.x) / (dx || 1e-9),
      ((dz >= 0 ? 29 : -29) - focus.z) / (dz || 1e-9),
    );
    const elevation = Math.max(
      angle,
      Math.asin(T.MathUtils.clamp((0.68 - focus.y) / k, -1, 1)),
      room < k && room > 0 ? Math.acos(room / k) : -0.14,
    );
    camera.position.setFromSphericalCoords(k, Math.PI / 2 - elevation, yaw).add(focus);
    camera.lookAt(focus);
    const dir = camera.position.clone().sub(focus).setY(0).normalize();
    for (const person of cast) {
      const rel = person.node.position.clone().sub(focus);
      const near = rel.dot(dir);
      const side = Math.abs(rel.x * dir.z - rel.z * dir.x);
      const tooClose = near > k * 0.65 && side < 2.42;
      const blocksSubject =
        active &&
        (shot && shot === life.current
          ? near > -1.95 && side < person.radius + 2.86
          : near > 0.87 && side < person.radius + 0.42);
      person.reveal(
        person === active || !!life.current?.people.includes(person) || (!tooClose && !blocksSubject),
        elapsed,
      );
    }
    tick(time, camera, focus, life.visit);
    magic(time, life.visit ? [life.visit] : []);
    shadows?.draw();
    renderer.render(scene, camera);
    const x = say(life.speech, camera, lastSize.x, lastSize.y);
    const onScreen = !paused && !document.hidden && x !== undefined;
    voices.sync(onScreen ? life.speech?.line : undefined, life.speech?.elapsed ?? 0, x ?? 0);
    if (voices.failed && !volume.disabled) {
      soundState();
      volume.disabled = true;
    }
  }
  let last = performance.now();
  function animate(stamp: number) {
    render(Math.max(0, Math.min(0.12, (stamp - last) / 1000)));
    last = stamp;
    frame = requestAnimationFrame(animate);
  }
  loading.remove();
  animate(last);
  return cleanup;
};
