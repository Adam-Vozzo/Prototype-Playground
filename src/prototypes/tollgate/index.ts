import * as T from 'three';
import { ArrowLeft, ArrowRight, Pause } from 'lucide';
import { icon } from '../../lib/icon';
import { useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { buildCity } from './city';
import { makeBike, makePerson } from './models';
import { createEffects } from './effects';
import css from './style.css?inline';

const V = T.Vector3,
  { clamp, damp } = T.MathUtils;
const jobs = [
  {
    name: 'Wrona',
    zone: 'Pompy',
    x: 0,
    z: -100,
    pay: 250,
    crime: 'Diverted water to an unregistered ward.',
  },
  {
    name: 'Igła',
    zone: 'Blok 17',
    x: -100,
    z: 0,
    pay: 350,
    crime: 'Printed exit permits for evicted families.',
  },
  {
    name: 'Relay',
    zone: 'Turbina',
    x: 100,
    z: 0,
    pay: 400,
    crime: 'Broadcast the names of the disappeared.',
  },
];
type Screen = 'title' | 'help' | 'play' | 'pause' | 'dead' | 'paid' | 'win';
export const mount: MountFn = (container, { signal }) => {
  useStyles(css, signal);
  const root = document.createElement('div');
  root.className = 'tg';
  root.dataset.bare = '';
  container.append(root);
  const renderer = new T.WebGLRenderer({ antialias: false, alpha: false });
  const canvas = renderer.domElement;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(70, 1, 0.035, 350);
  scene.add(camera);
  const city = buildCity(scene);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = createEffects(scene, camera, reduced);
  const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
  root.innerHTML = `<div class="tg-shade"></div><div class="tg-hud">
 <div class="tg-job"><small></small><strong></strong><span></span></div>
 <button class="tg-pause" aria-label="Pause"></button><div class="tg-nav"></div>
 <div class="tg-tip"></div><div class="tg-toast" role="status"></div><div class="tg-ret"><i></i></div>
 ${touch ? '<div class="tg-touch"><button>Use</button><button>Scan</button><button>Fire</button></div>' : ''}
 <div class="tg-life"><strong></strong><i></i></div><div class="tg-damage"></div></div>
 <div class="tg-menu"></div><div class="tg-bar"><a href="#/">Library</a><button>Sound on</button></div>`;
  root.prepend(canvas);
  const get = (s: string) => root.querySelector<HTMLElement>('.tg-' + s)!;
  const hud = get('hud'),
    menu = get('menu'),
    bar = get('bar'),
    tip = get('tip'),
    toast = get('toast'),
    nav = get('nav');
  get('pause').append(icon(Pause));
  get('bar a').prepend(icon(ArrowLeft));
  let muted = false;
  get('bar button').onclick = () => {
    muted = !muted;
    fx.mute(muted || screen === 'pause');
    get('bar button').innerText = muted ? 'Sound off' : 'Sound on';
  };
  const parked = makeBike(false),
    bike = makeBike(true);
  scene.add(parked, bike);
  const chip = new T.Mesh(new T.OctahedronGeometry(0.22), new T.MeshBasicMaterial({ color: 0xffaa42 }));
  scene.add(chip);
  const actors = (['mark', 'guard', 'guard', 'guard', 'civilian', 'civilian'] as const).map((kind) => {
    const model = makePerson(kind),
      label = document.createElement('div');
    scene.add(model.root);
    hud.append(label);
    label.className = 'tg-target';
    return {
      kind,
      ...model,
      label,
      hp: 0,
      alert: false,
      hurt: 0,
      cool: 0,
      home: new V(),
      p: model.root.position,
    };
  });
  // Ground contact and turbine light follow the vehicle even after dismount.
  const shadow = new T.MeshBasicMaterial({
    color: 0x000000,
    map: city.halo,
    transparent: true,
    depthWrite: false,
  });
  const spill = new T.MeshBasicMaterial({
    color: 0xff3918,
    map: city.halo,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const plane = new T.PlaneGeometry();
  function pool(parent: T.Object3D, material: T.Material, x: number, z: number, w: number, d: number) {
    const quad = new T.Mesh(plane, material);
    quad.rotation.x = -Math.PI / 2;
    quad.position.set(x, 0.025, z);
    quad.scale.set(w, d, 1);
    parent.add(quad);
  }
  const wake = new T.Group();
  scene.add(wake);
  pool(wake, shadow, 0, 0, 3.8, 7);
  for (const x of [-0.57, 0.57]) pool(wake, spill, x, 1.65, 1.6, 3.1);
  for (const actor of actors) pool(actor.root, shadow, 0, 0, 1.7, 1.6);
  const player = new V(),
    vel = new V(),
    destination = new V(),
    counter = new V(-3, 0, 0);
  const keys = new Set<string>();
  let screen: Screen = 'title',
    level = 0,
    credits = 0,
    job = jobs[0],
    time = 0,
    yaw = 0,
    pitch = 0,
    hp = 100;
  let riding = false,
    scan = false,
    locked = false,
    carrying = false,
    charge = 0,
    firing = false,
    cool = 0,
    hit = 0,
    damage = 0,
    message = 0,
    boost = 0;
  let stickX = 0,
    stickY = 0,
    drag = false;
  const dist = (p: T.Vector3) => Math.hypot(player.x - p.x, player.z - p.z);
  const say = (s: string) => {
    toast.textContent = s;
    message = 2.3;
    toast.hidden = false;
  };
  function reset() {
    job = jobs[level];
    destination.set(job.x, 0, job.z);
    player.set(0, 0, 6);
    parked.position.set(1, 0, 3);
    parked.rotation.y = 0.32;
    bike.rotation.z = 0;
    vel.setScalar(0);
    hp = 100;
    yaw = pitch = cool = damage = message = boost = hit = 0;
    carrying = locked = riding = scan = false;
    chip.visible = false;
    const offsets = [
      [0, 0],
      [4, 4],
      [-5, -4],
      [6, -9],
      [-4, 6],
      [3, -6],
    ];
    actors.forEach((a, i) => {
      const [x, z] = offsets[i];
      a.home.set(job.x + x, 0, job.z + z);
      a.p.copy(a.home);
      a.root.rotation.set(0, 0, 0);
      a.hp = i === 0 ? 3 + level : 2;
      a.alert = false;
      a.cool = 1 + i * 0.38;
      a.hurt = 0;
      a.label.hidden = true;
      a.root.visible = i === 0 || i <= level + 1 || i >= 4;
    });
  }
  function clearInput() {
    keys.clear();
    stickX = stickY = charge = 0;
    firing = drag = false;
  }
  const instructions = touch
    ? 'Drag left to move and right to look. Use to mount, dismount and collect. Scan on foot, then hold Fire and release.'
    : 'WASD to move, mouse or arrows to look. E to mount, dismount or collect. Shift to boost. Q to scan on foot. Hold fire and release for a charged shot. Esc to pause.';
  function show(next: Screen) {
    clearInput();
    screen = next;
    fx.mute(muted || next === 'pause');
    hud.hidden = next !== 'play';
    bar.hidden = menu.hidden = !hud.hidden;
    if (next === 'play') {
      fx.unlock();
      fx.mute(muted);
      if (!touch) canvas.requestPointerLock?.()?.catch(() => {});
      return;
    }
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    const title = next === 'title';
    const [heading, body, action] = {
      title: [
        '',
        'Three bounties. One exit permit. Ride the flooded streets and bring the ID chips back to Kasa.',
        'Start hunt',
      ],
      help: ['Field manual', instructions + ' Return each chip to the orange booth.', 'Start hunt'],
      pause: ['On hold', instructions, 'Resume'],
      dead: ['Signal lost', 'The bureau restored your backup. Earlier payments are safe.', 'Retry hunt'],
      paid: [
        'Chip verified',
        `+${job.pay} zł deposited. Balance ${credits} / 1,000 zł. Next warrant is for ${jobs[level + 1]?.name} in ${jobs[level + 1]?.zone}.`,
        'Next hunt',
      ],
      win: [
        'Exit granted',
        'Three chips paid for your passage. Behind the barrier, the radio still reads out the names.',
        'Ride again',
      ],
    }[next];
    menu.innerHTML = `<small>${title ? 'Border district  /  09' : 'Kasa   /   Municipal bureau'}</small>
  ${
    title
      ? `<h1 aria-label="Tollgate"><svg class="tg-logo" viewBox="0 0 620 150" aria-hidden="true">
  <defs><filter id="tg-grit"><feTurbulence type="fractalNoise" baseFrequency=".45" numOctaves="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 0 0 0 -3.9"/><feComposite in="SourceGraphic" operator="out"/></filter></defs>
  <text x="0" y="132" textLength="612" lengthAdjust="spacingAndGlyphs" fill="#f3edda" stroke="#f3edda" stroke-width="4" filter="url(#tg-grit)" style="font:900 164px Arial,sans-serif;letter-spacing:-5px">TOLLGATE</text></svg></h1>`
      : `<h2>${heading}</h2>`
  }
  <p>${body}</p><div class="tg-actions"><button class="tg-primary">${action}</button>${title ? '<button>Controls</button>' : next === 'help' ? '<button>Back</button>' : ''}</div>
  <div class="tg-bottom">PL &nbsp; / &nbsp; STREFA 09 &nbsp; &nbsp;  03:17</div>`;
    const [go, more] = menu.querySelectorAll('button');
    go.append(icon(ArrowRight, 22));
    go.onclick = () => {
      if (next === 'win') {
        level = credits = 0;
      }
      if (next === 'paid') level++;
      if (next !== 'pause') reset();
      show('play');
      if (next !== 'pause') say(job.name + '  /  ' + job.crime);
    };
    if (more) more.onclick = () => show(title ? 'help' : 'title');
    if (!title) go.focus({ preventScroll: true });
  }
  reset();
  show('title');
  const pause = () => {
    if (screen === 'play') show('pause');
  };
  get('pause').onclick = pause;
  window.addEventListener('blur', pause, { signal });
  document.addEventListener(
    'pointerlockchange',
    () => {
      if (!document.pointerLockElement) pause();
    },
    { signal },
  );
  function use() {
    if (riding) {
      riding = false;
      parked.position.copy(player);
      parked.rotation.y = yaw;
      move(player, Math.cos(yaw) * 1.5, -Math.sin(yaw) * 1.5, 0.36);
      vel.setScalar(0);
      pitch = 0;
      fx.cue('mount');
    } else if (carrying && dist(counter) < 5) {
      credits += job.pay;
      fx.cue(level === 2 ? 'win' : 'pay');
      show(level === 2 ? 'win' : 'paid');
    } else if (chip.visible && dist(chip.position) < 3.3) {
      chip.visible = false;
      carrying = true;
      fx.cue('chip');
      say('ID chip secured');
    } else if (dist(parked.position) < 4.5) {
      riding = true;
      scan = firing = false;
      charge = pitch = 0;
      player.copy(parked.position);
      fx.cue('mount');
    } else say('Move closer');
  }
  function toggleScan() {
    if (riding) {
      say('Dismount to scan');
      return;
    }
    scan = !scan;
    fx.cue('scan');
  }
  function look(dx: number, dy: number) {
    yaw -= dx * 0.003;
    pitch = clamp(pitch - dy * 0.003, -1.15, 0.95);
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (screen !== 'play') return;
      if (e.code === 'Tab' || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'KeyE') use();
      if (e.code === 'KeyQ') toggleScan();
      if (e.code === 'Escape' || e.code === 'KeyP') pause();
      if (e.code === 'Space' && !riding) firing = true;
    },
    { signal },
  );
  window.addEventListener(
    'keyup',
    (e) => {
      keys.delete(e.code);
      if (e.code === 'Space') shoot();
    },
    { signal },
  );
  canvas.oncontextmenu = (e) => e.preventDefault();
  document.addEventListener(
    'mousemove',
    (e) => {
      if (screen === 'play' && (document.pointerLockElement === canvas || drag))
        look(e.movementX, e.movementY);
    },
    { signal },
  );
  canvas.onpointerdown = (e) => {
    if (screen !== 'play' || e.pointerType === 'touch') return;
    if (e.button === 2) {
      toggleScan();
      return;
    }
    drag = true;
    if (!riding) firing = true;
  };
  window.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'mouse' && e.button === 0) {
        drag = false;
        shoot();
      }
    },
    { signal },
  );
  if (touch) {
    const [useBtn, scanner, fire] = root.querySelectorAll<HTMLButtonElement>('.tg-touch button');
    useBtn.onclick = use;
    scanner.onclick = toggleScan;
    fire.onpointerdown = (e) => {
      fire.setPointerCapture(e.pointerId);
      if (riding) keys.add('ShiftLeft');
      else firing = true;
    };
    fire.onpointerup = fire.onpointercancel = () => {
      keys.delete('ShiftLeft');
      shoot();
    };
    const sticks = new Map<number, { left: boolean; x: number; y: number }>();
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        canvas.setPointerCapture(e.pointerId);
        sticks.set(e.pointerId, {
          left: e.clientX < root.clientWidth * 0.45,
          x: e.clientX,
          y: e.clientY,
        });
      }
    });
    canvas.onpointermove = (e) => {
      const s = sticks.get(e.pointerId);
      if (!s) return;
      const dx = e.clientX - s.x,
        dy = e.clientY - s.y;
      if (s.left) {
        stickX = clamp(dx / 42, -1, 1);
        stickY = clamp(-dy / 42, -1, 1);
      } else {
        look(dx * 2, dy * 2);
        s.x = e.clientX;
        s.y = e.clientY;
      }
    };
    canvas.onlostpointercapture = (e) => {
      if (sticks.get(e.pointerId)?.left) stickX = stickY = 0;
      sticks.delete(e.pointerId);
    };
  }

  // Shared footprints keep bullets, scanners and chase cameras out of concrete.
  const walls = city.blocks.map(
    (b) => new T.Box3(new V(b.x - b.w / 2, -1, b.z - b.d / 2), new V(b.x + b.w / 2, 50, b.z + b.d / 2)),
  );
  const ray = new T.Ray(),
    intersection = new V();
  function range(a: T.Vector3, b: T.Vector3) {
    ray.origin.copy(a);
    ray.direction.subVectors(b, a).normalize();
    let length = a.distanceTo(b);
    for (const wall of walls)
      if (ray.intersectBox(wall, intersection)) length = Math.min(length, a.distanceTo(intersection));
    return length;
  }
  function move(p: T.Vector3, dx: number, dz: number, r: number) {
    for (const axis of ['x', 'z'] as const) {
      const prev = p[axis];
      p[axis] += axis === 'x' ? dx : dz;
      if (
        walls.some(
          ({ min, max }) => p.x > min.x - r && p.x < max.x + r && p.z > min.z - r && p.z < max.z + r,
        )
      )
        p[axis] = prev;
    }
  }
  function shoot() {
    if (!firing) return;
    firing = false;
    const power = charge;
    charge = 0;
    if (screen !== 'play' || cool > 0 || riding) return;
    cool = 0.24;
    const dir = camera.getWorldDirection(new V()),
      from = camera.position;
    const end = from.clone().addScaledVector(dir, 55);
    let best = range(from, end),
      victim: (typeof actors)[number] | undefined;
    if (dir.y < 0) best = Math.min(best, -from.y / dir.y);
    for (const a of actors) {
      if (!a.root.visible || a.hp <= 0) continue;
      const d = dist(a.p),
        v = a.p.clone().sub(from);
      const t = (dir.x * v.x + dir.z * v.z) / (1 - dir.y ** 2);
      const y = from.y + dir.y * t;
      const margin = Math.min(0.7, d * (touch ? 0.045 : 0.018));
      if (
        t > 0 &&
        t < best &&
        y > -0.1 - margin &&
        y < 1.98 + margin &&
        Math.hypot(v.x - dir.x * t, v.z - dir.z * t) < 0.45 + margin
      ) {
        victim = a;
        best = t;
      }
    }
    const valid = victim && victim.kind !== 'civilian' && (victim.kind !== 'mark' || locked);
    fx.shot(from, end.copy(from).addScaledVector(dir, best), false, !!valid);
    if (!victim) return;
    if (!valid) {
      say(victim.kind === 'civilian' ? 'Civilian  /  safety engaged' : 'Scan to verify the warrant');
      return;
    }
    hit = 0.14;
    victim.hp -= power > 0.8 ? 3 : power > 0.35 ? 2 : 1;
    victim.hurt = 0.22;
    actors.forEach((a) => (a.alert = true));
    move(victim.p, dir.x * 0.24, dir.z * 0.24, 0.35);
    if (victim.hp <= 0) {
      fx.cue('down');
      if (victim.kind === 'mark') {
        chip.visible = true;
        chip.position.copy(victim.p);
        chip.position.y = 0.8;
        say('Target down  /  Recover ID chip');
      }
    }
  }
  const key = (k: string) => Number(keys.has(k));
  function drive(dt: number) {
    const side = key('KeyD') - key('KeyA') + stickX,
      forward = key('KeyW') - key('KeyS') + stickY;
    const sprint = key('ShiftLeft') || key('ShiftRight');
    yaw += (key('ArrowLeft') - key('ArrowRight') - (riding ? side : 0)) * dt * 2.15;
    pitch = clamp(pitch + (key('ArrowUp') - key('ArrowDown')) * dt * 1.5, -1.15, 0.95);
    if (riding && sprint && !boost) fx.cue('boost');
    boost = riding ? sprint : 0;
    const wish = new V(riding ? 0 : side, 0, -forward)
      .clampLength(0, 1)
      .applyAxisAngle(new V(0, 1, 0), yaw)
      .multiplyScalar(riding ? (boost ? 32 : 19) : sprint ? 8 : 5);
    vel.lerp(wish, 1 - Math.exp(-dt * (riding ? 4 : 14)));
    const before = player.clone();
    move(player, vel.x * dt, vel.z * dt, riding ? 0.83 : 0.35);
    if (before.x === player.x) vel.x = 0;
    if (before.z === player.z) vel.z = 0;
    bike.visible = riding;
    parked.visible = !riding;
    bike.position.copy(player);
    bike.position.y = reduced ? 0 : Math.sin(time * 3) * 0.055;
    bike.rotation.y = yaw;
    bike.rotation.z = damp(bike.rotation.z, reduced ? 0 : -side * 0.2, 8, dt);
    bike.userData.animate?.(time);
    camera.position.copy(player);
    camera.position.y = 1.62;
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (riding) {
      const back = new V(Math.sin(yaw) * 5, 1.28 + clamp(pitch, -0.6, 1) * 2, Math.cos(yaw) * 5);
      const space = range(camera.position, camera.position.clone().add(back));
      camera.position.add(back.setLength(Math.max(0.1, space - 0.25)));
      camera.rotation.x = -0.28 - clamp(pitch, -0.6, 1) * 0.33;
      bike.visible = space > 2;
    }
    camera.fov = damp(
      camera.fov,
      70 + (reduced ? 0 : riding ? Math.min(12, vel.length() * 0.38) : scan ? -12 : 0),
      7,
      dt,
    );
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function encounter(dt: number) {
    const tags: { x: number; y: number }[] = [];
    for (const [i, a] of actors.entries()) {
      a.label.hidden = true;
      if (!a.root.visible) continue;
      a.hurt = Math.max(0, a.hurt - dt);
      if (a.hp <= 0) {
        a.root.rotation.x = damp(a.root.rotation.x, -1.56, 13, dt);
        continue;
      }
      const d = dist(a.p);
      if (d > 48) continue;
      const hostile = a.kind !== 'civilian';
      const visible = d < 35 && range(player, a.p) >= d - 0.01;
      const pos = a.p.clone();
      pos.y = 2.18;
      pos.project(camera);
      const seen = visible && pos.z < 1 && pos.z > 0 && Math.abs(pos.x) < 1 && Math.abs(pos.y) < 1;
      if (scan && seen && a.kind === 'mark' && !locked) {
        locked = true;
        fx.cue('lock');
        say(job.name + '  /  Warrant verified');
      }
      const armed = hostile && visible && (a.alert || d < 9 || (locked && d < 24));
      if (armed) a.alert = true;
      const target = armed
        ? player
        : a.home.clone().add(new V(Math.sin(time * 0.61 + i) * 2, 0, Math.cos(time * 0.57 + i) * 1.4));
      const delta = target.clone().sub(a.p);
      a.root.rotation.y = Math.atan2(-delta.x, -delta.z);
      const walking = delta.length() > (armed ? 8 : 0.3) && !a.hurt;
      if (walking) {
        delta.setLength(dt * (armed ? 2.2 : 1));
        move(a.p, delta.x, delta.z, 0.38);
      }
      if (armed) {
        a.cool -= dt;
        if (a.cool <= 0) {
          a.cool = 2.4 + Math.random();
          const origin = a.p.clone();
          origin.y = 1.4;
          const impact = player.clone();
          impact.y = 1.25;
          const dodge =
            vel.length() > 10 ||
            (Math.abs(vel.x * delta.z - vel.z * delta.x) > delta.length() * 3.5 && Math.random() < 0.65);
          if (dodge) impact.y = 2.6;
          fx.shot(origin, impact, true, !dodge);
          if (!dodge) {
            damage = 0.36;
            hp = Math.max(0, hp - 10);
            fx.cue('hurt');
          }
          if (!hp) {
            show('dead');
            return;
          }
        }
      }
      a.pose(time + i, Number(walking), false, armed, a.hurt / 0.22);
      if (seen && (scan || armed || (locked && i === 0))) {
        const x = clamp((0.5 + pos.x * 0.5) * root.clientWidth, 46, root.clientWidth - 46);
        let y = (0.5 - pos.y * 0.5) * root.clientHeight;
        while (tags.some((t) => Math.abs(x - t.x) < 92 && Math.abs(y - t.y) < 24)) y -= 24;
        tags.push({ x, y });
        a.label.hidden = false;
        a.label.style.left = x + 'px';
        a.label.style.top = y + 'px';
        a.label.style.color = hostile ? '#ffb78c' : '#8deada';
        a.label.textContent =
          (i === 0 && locked
            ? job.name.toUpperCase()
            : hostile
              ? i === 0
                ? 'UNKNOWN'
                : 'GUARD'
              : 'RESIDENT') + (hostile ? '  ' + a.hp + (armed && a.cool < 0.55 ? '  !' : '') : '');
      }
    }
  }
  function display() {
    const near = dist(destination) < 35;
    const findBike =
      carrying &&
      !riding &&
      dist(counter) > 40 &&
      dist(parked.position) > 4.5 &&
      dist(parked.position) < 40;
    const goal = findBike
      ? parked.position
      : carrying
        ? counter
        : chip.visible
          ? chip.position
          : locked
            ? actors[0].p
            : destination;
    const name = findBike
      ? 'BIKE'
      : carrying
        ? 'KASA'
        : chip.visible
          ? 'CHIP'
          : locked
            ? job.name
            : job.zone;
    const angle = Math.atan2(player.x - goal.x, player.z - goal.z) - yaw;
    const heading = Math.atan2(Math.sin(angle), Math.cos(angle));
    nav.style.left = clamp(50 - heading * 43, 16, 84) + '%';
    nav.textContent =
      (heading > 0.75 ? '◀ ' : '') +
      name.toUpperCase() +
      ' ' +
      Math.round(dist(goal)) +
      ' m' +
      (heading < -0.75 ? ' ▶' : '');
    nav.hidden =
      (near && !locked && !riding && Math.abs(heading) < 0.7) ||
      (locked && !carrying && !chip.visible && dist(goal) < 14 && Math.abs(heading) < 0.7);
    get('job small').textContent = `Warrant 0${level + 1} / 03   +${job.pay} zł`;
    get('job strong').textContent = findBike
      ? 'Return to bike'
      : carrying
        ? 'Return to Kasa'
        : chip.visible
          ? 'Recover ID chip'
          : locked
            ? 'Eliminate ' + job.name
            : near
              ? 'Scan for ' + job.name
              : 'Ride to ' + job.zone;
    get('job span').textContent = `${credits} / 1,000 zł`;
    get('life strong').textContent = riding ? Math.round(vel.length() * 3.6) + ' KM/H' : hp + ' HP';
    get('life i').style.transform = `scaleX(${hp / 100})`;
    get('ret').hidden = riding;
    get('ret').classList.toggle('tg-hit', hit > 0);
    get('ret i').style.transform = `scaleX(${charge})`;
    get('damage').style.boxShadow =
      damage > 0 ? `inset 0 0 14vh rgba(255,56,14,${damage * 1.9})` : 'none';
    toast.hidden = message <= 0;
    const useKey = touch ? 'Use' : '[E]',
      scanKey = touch ? 'Scan' : '[Q]';
    if (touch) get('touch button:last-child').textContent = riding ? 'Boost' : 'Fire';
    tip.textContent = riding
      ? (near && !carrying) || (carrying && dist(counter) < 12)
        ? useKey + ' Dismount'
        : touch
          ? 'Drag to steer'
          : 'W / S  Throttle    A / D  Steer    Shift  Boost    E  Dismount'
      : carrying && dist(counter) < 5
        ? useKey + ' Claim ' + job.pay + ' zł'
        : chip.visible && dist(chip.position) < 3.3
          ? useKey + ' Collect chip'
          : near && !locked
            ? scan
              ? 'Scanner active  /  Look for the red helmet'
              : scanKey + ' Sweep the area'
            : locked && !carrying && !chip.visible
              ? 'Hold fire to charge  /  Release to shoot'
              : dist(parked.position) < 4.5
                ? useKey + ' Mount bike'
                : dist(goal) > 35
                  ? 'Bike   ' + Math.round(dist(parked.position)) + ' m'
                  : '';
    tip.hidden = !tip.textContent;
  }
  const resize = () => {
    const w = root.clientWidth || 1,
      h = root.clientHeight || 1;
    const scale = Math.min(1, 960 / w, 720 / h);
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  resize();
  let last = performance.now(),
    frame = 0;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0, 0.066);
    last = now;
    const splash = screen === 'title' || screen === 'help';
    if (!splash && screen !== 'play') return;
    time += dt;
    city.update(dt, time);
    if (splash) {
      parked.visible = false;
      bike.visible = true;
      bike.position.set(1, 0, 3);
      bike.rotation.y = 0.67;
      bike.userData.animate?.(time);
      camera.position.set(
        1.16,
        1.34,
        camera.aspect < 1 ? 3 + 3.7 / camera.aspect : 3 + Math.max(5.15, 7.65 / camera.aspect),
      );
      camera.fov = 54;
      camera.updateProjectionMatrix();
      camera.lookAt(
        camera.aspect < 1 ? 1 : 1 - Math.max(1.62, 1.09 * camera.aspect),
        camera.aspect < 1 ? -0.63 : 1.26,
        3,
      );
      fx.update(dt, time, 0, true, false, 0);
    } else {
      cool -= dt;
      hit -= dt;
      damage -= dt;
      message -= dt;
      if (firing) charge = Math.min(1, charge + dt * 1.7);
      drive(dt);
      encounter(dt);
      if (!hp) {
        fx.update(0, time, 0, false, false, 0);
        return;
      }
      if (chip.visible) {
        chip.rotation.y = time * 2;
        chip.position.y = 0.85 + Math.sin(time * 3) * 0.1;
      }
      display();
      fx.update(dt, time, vel.length(), riding, scan, charge);
    }
    const vehicle = splash || riding ? bike : parked;
    wake.position.set(vehicle.position.x, 0, vehicle.position.z);
    wake.rotation.y = vehicle.rotation.y;
    spill.opacity = boost ? 1 : 0.55;
    renderer.render(scene, camera);
  }
  tick(last);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    fx.dispose();
    const resources = new Set<T.Material | T.BufferGeometry | T.Texture>();
    scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Sprite || o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
        resources.add(o.geometry);
        for (const m of [o.material].flat()) {
          resources.add(m);
          for (const t of Object.values(m)) if (t instanceof T.Texture) resources.add(t);
        }
      }
    });
    resources.forEach((r) => r.dispose());
    renderer.dispose();
    root.remove();
  };
};
