import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { quayFrames, quayNames, stageSize, type Resident } from '../../../src/prototypes/characters/landing';
import Vey from '../../../src/prototypes/characters/Vey.glb?url';
import Marrow from '../../../src/prototypes/characters/Marrow.glb?url';
import Rook from '../../../src/prototypes/characters/Rook.glb?url';
import Sable from '../../../src/prototypes/characters/Sable.glb?url';
import { orbitGestures } from '../../../src/lib/orbitGestures';
import { performances } from '../../../src/prototypes/characters/performance';
import { harbour } from './harbour';

import Wick from '../../../src/prototypes/characters/Wick.glb?url';
import Brine from '../../../src/prototypes/characters/Brine.glb?url';
import Mirren from '../../../src/prototypes/characters/Mirren.glb?url';
const models = { Vey, Marrow, Rook, Sable, Wick, Brine, Mirren };
type Profile = {
  trade: string;
  quote: string;
  light: [number, number, number];
  bearing: number;
  eye: number;
  close: number;
  silhouette: number;
};
const profiles: Record<Resident, Profile> = {
  Brine: {
    trade: 'Fishmonger',
    quote: '“Still fresh.\nOne of them just asked the time.”',
    light: [1.12, 0.92, 0.79],
    bearing: 0.37,
    eye: 3.64,
    close: 3.46,
    silhouette: 5.21,
  },
  Wick: {
    trade: 'Lamplighter',
    quote: '“I keep one dark.\nFor the moths.”',
    light: [0.74, 0.86, 1.12],
    bearing: 0.48,
    eye: 6.88,
    close: 3.78,
    silhouette: 5.31,
  },
  Mirren: {
    trade: 'Milliner',
    quote: '“Try this one.\nIt belonged to a very lucky widow.”',
    light: [1.12, 0.81, 0.8],
    bearing: -0.23,
    eye: 5.67,
    close: 3.47,
    silhouette: 6.23,
  },
  Vey: {
    trade: 'Dead-letter clerk',
    quote: '\u201cThere\u2019s one for you.\nIt\u2019s in your handwriting.\u201d',
    light: [1, 1, 1],
    bearing: 0.327,
    eye: 4.93,
    close: 3.35,
    silhouette: 2.6,
  },
  Marrow: {
    trade: 'Keeper of the sounding bell',
    quote: '\u201cOnce for a ship. Twice for a soul.\nThree times means run.\u201d',
    light: [0.72, 1, 1.18],
    bearing: 0.103,
    eye: 4.72,
    close: 4.57,
    silhouette: 8.15,
  },
  Rook: {
    trade: 'Breakwater warden',
    quote: '\u201cI buried my crew at low tide.\nAt high tide, they come looking for me.\u201d',
    light: [0.75, 0.83, 1.16],
    bearing: -0.15,
    eye: 6.15,
    close: 3.85,
    silhouette: 6.6,
  },
  Sable: {
    trade: 'The velvet siren',
    quote: '\u201cStay for the last song, darling.\nYou\u2019ll know the words.\u201d',
    light: [1.22, 0.79, 1.04],
    bearing: 0.32,
    eye: 5.62,
    close: 3.55,
    silhouette: 3.25,
  },
};

async function start() {
  const canvas = document.querySelector('canvas')!;
  const renderer = new T.WebGLRenderer({ canvas, antialias: false });
  renderer.localClippingEnabled = true;
  const world = new T.Scene();
  world.background = new T.Color(0x202524);
  const landing = new T.Scene();
  const settle = harbour(landing);
  world.add(landing);

  const cage = new T.MeshBasicMaterial({ color: 0x261f1c, wireframe: true });
  const paper = new T.MeshBasicMaterial({
    color: 0xe7d9c0,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetUnits: 2,
    polygonOffsetFactor: 2,
  });
  const profilesList = document.querySelector('#cast')!;
  const loader = new GLTFLoader();
  const cast = await Promise.all(
    quayNames.map(async (name) => {
      const { scene: actor, animations } = await loader.loadAsync(models[name]);
      const mixer = new T.AnimationMixer(actor);
      const player = performances(mixer, animations);
      player.select('Idle');
      const layers: { part: T.Mesh; lines: T.Mesh; paint: T.Material | T.Material[] }[] = [];
      actor.traverse((o) => {
        if (o instanceof T.Mesh) layers.push({ part: o, lines: new T.Mesh(o.geometry, cage), paint: o.material });
      });
      for (const { part, lines } of layers) {
        part.add(lines);
        lines.morphTargetInfluences = part.morphTargetInfluences;
        lines.visible = false;
      }
      // Render the stamp from this same GLB. It always agrees with the live portrait.
      const size = quayFrames[name].portraitSpan * 0.41;
      const crop = new T.OrthographicCamera(-size, size, size, -size, 0.1, 40);
      const center = new T.Vector3(...quayFrames[name].portrait);
      if (name === 'Marrow') center.y -= 0.19;
      if (name === 'Sable') center.y += 0.16;
      if (name === 'Vey') center.y -= 0.13;
      crop.position.copy(center).add(new T.Vector3(2, 0.4, 10));
      crop.lookAt(center);
      const stamp = new T.Scene();
      stamp.background = new T.Color(quayFrames[name].background);
      stamp.add(actor);
      renderer.setSize(144, 144, false);
      renderer.render(stamp, crop);
      const pick = document.createElement('button');
      const headshot = document.createElement('img');
      headshot.alt = '';
      headshot.src = canvas.toDataURL();
      pick.append(headshot, name);
      pick.setAttribute('aria-label', name);
      world.add(actor);
      actor.visible = false;
      return { name, actor, player, layers, pick, framing: quayFrames[name], style: profiles[name] };
    }),
  );
  let active = cast[0];
  const motion = document.querySelector<HTMLSelectElement>('#motion')!;
  const seek = document.querySelector<HTMLInputElement>('#seek')!;
  let ground = () => {};

  const camera = new T.PerspectiveCamera(31, 1, 0.045, 200);
  const pivot = new T.Vector3();
  const qs = new URLSearchParams(location.search);
  const plate = qs.has('plate');
  document.body.classList.toggle('plate', plate);
  const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!;
  function press(id: string, value: boolean) {
    button(id).setAttribute('aria-pressed', String(value));
  }
  let close = qs.get('plate') === 'portrait';
  let paused = plate || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let spin = false,
    tPose = false,
    mesh = false;
  let yaw = 0,
    pitch = 0,
    zoom = 1;
  const origin = new T.Vector3();
  const shift = new T.Vector3();
  function resetCamera() {
    shift.set(0, 0, 0);
    const staged = active.player.extended && !tPose;
    const bearing = staged
      ? { Rook: 0.49, Marrow: -0.24, Sable: 0.16, Vey: 0.39, Wick: 0.38, Brine: 0.47, Mirren: -0.28 }[active.name]
      : active.style.bearing;
    yaw = close ? 0.16 : bearing;
    pitch = close ? 0.021 : 0.04;
    zoom = 1;
    press('portrait', close);
    press('figure', !close);
  }
  function stopSpin() {
    spin = false;
    press('spin', false);
  }
  function setNeutral(v: boolean) {
    tPose = v;
    active.player.pose(v);
    ground = settle(active.actor, active.style.light);
    seek.disabled = v;
    seek.value = '0';
    button('prev').disabled = button('next').disabled = v;
    motion.disabled = v;
    press('pose', v);
    button('pause').disabled = v;
    resetCamera();
  }
  function setWire(v: boolean) {
    mesh = v;
    for (const { part, paint, lines } of active.layers) {
      part.material = v ? paper : paint;
      lines.visible = v;
    }
    press('mesh', v);
  }
  function setPause(v: boolean) {
    paused = v;
    press('pause', v);
    button('pause').title = v ? 'Resume animation' : 'Pause animation';
    button('pause').setAttribute('aria-label', button('pause').title);
  }
  function home() {
    stopSpin();
    close = false;
    setWire(false);
    setNeutral(false);
  }
  function navigate(dx: number, dy: number) {
    yaw -= dx * 0.007;
    pitch = T.MathUtils.clamp(pitch + dy * 0.006, -1.5, 1.5);
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio, 1160 / innerHeight, 1960 / innerWidth);
    renderer.setSize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio), false);
    camera.aspect = innerWidth / innerHeight;
  }
  function compact() {
    return !plate && innerWidth < 770 && innerHeight > 480;
  }
  function span() {
    const { style, framing } = active;
    const staged = active.player.extended;
    const space = stageSize[active.name];
    const room = plate
      ? 1
      : compact()
        ? innerHeight / Math.max(230, innerHeight - 247)
        : innerHeight /
          Math.max(175, innerHeight - (innerHeight < 481 ? 77 : !plate && innerWidth < 980 ? 171 : 102));
    const width = close
      ? framing.portraitSpan * 0.89
      : tPose
        ? framing.neutral.width * 1.07
        : staged
          ? space.width
          : style.silhouette;
    const side = !plate && !compact() ? 1.14 : 1;
    // The front pair of Marrow's feet are two units closer than the head.
    // Reserve vertical breathing room for them in the perspective camera.
    const full = (staged ? space.height : framing.span) * (active.name === 'Marrow' ? 1.14 : 1.04);
    return (
      Math.max(
        (close ? style.close * (staged ? space.portrait : 1) : full) * room,
        (width * side) / camera.aspect,
      ) / zoom
    );
  }
  function pan(dx: number, dy: number) {
    shift.add(new T.Vector3(-dx, dy, 0).applyQuaternion(camera.quaternion).multiplyScalar(span() / innerHeight));
    shift.clampLength(0, 4.8);
  }
  function scale(s: number) {
    zoom = T.MathUtils.clamp(s, 0.65, 4.5);
  }
  orbitGestures(canvas, new AbortController().signal, {
    start: stopSpin,
    rotate: navigate,
    pan,
    zoom: (factor) => scale(zoom * factor),
  });
  addEventListener('resize', resize);
  canvas.addEventListener('dblclick', resetCamera);
  button('portrait').onclick = () => {
    close = true;
    resetCamera();
  };
  button('figure').onclick = () => {
    close = false;
    resetCamera();
  };
  button('home').onclick = home;
  button('spin').onclick = () => {
    spin = !spin;
    press('spin', spin);
  };
  motion.onchange = () => {
    active.player.select(motion.value);
    setPause(false);
  };
  for (const [id, step] of [
    ['prev', -1],
    ['next', 1],
  ] as const)
    button(id).onclick = () => {
      active.player.next(step);
      motion.value = active.player.selection;
      setPause(false);
    };
  seek.oninput = () => {
    setPause(true);
    active.player.seek(seek.valueAsNumber / active.player.frames);
  };
  button('pause').onclick = () => setPause(!paused);
  button('pose').onclick = () => setNeutral(!tPose);
  button('mesh').onclick = () => setWire(!mesh);
  canvas.addEventListener('keydown', (e) => {
    const dx = +(e.key === 'ArrowRight') - +(e.key === 'ArrowLeft');
    const dy = +(e.key === 'ArrowDown') - +(e.key === 'ArrowUp');
    if (dx || dy) {
      stopSpin();
      (e.shiftKey ? pan : navigate)(dx * 21, dy * 21);
    } else if (e.key === 'Home') home();
    else if (e.key === '=' || e.key === '+') scale(zoom * 1.15);
    else if (e.key === '-') scale(zoom / 1.15);
    else if (e.key === ' ' && !tPose) setPause(!paused);
    else return;
    e.preventDefault();
  });
  function choose(resident: typeof active) {
    active = resident;
    const { player } = active;
    player.select(qs.get('clip') || (plate ? 'Idle' : 'All'));
    player.populate(motion);
    for (const person of cast) {
      const on = active === person;
      person.actor.visible = on;
      person.pick.setAttribute('aria-pressed', String(on));
    }
    const { name, style } = active;
    document.title = name + ' \u00b7 The Packet Landing';
    document.body.dataset.subject = name;
    document.querySelector('h1')!.textContent = name;
    document.querySelector('header small')!.textContent = style.trade;
    document.querySelector('#note')!.textContent = style.quote;
    button('pose').textContent = name === 'Marrow' ? 'Rest' : 'T-pose';
    setNeutral(tPose);
    if (plate && qs.has('phase')) player.seek(+qs.get('phase')!);
    setWire(mesh);
  }
  cast.forEach((person) => {
    profilesList.append(person.pick);
    person.pick.onclick = () => choose(person);
  });
  addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const pick = cast[Number(event.key) - 1];
    if (pick) choose(pick);
  });
  setPause(paused);
  const initial = qs.get('name') || location.hash.slice(1) || document.body.dataset.first;
  choose(cast.find((c) => c.name === initial) ?? cast[0]);
  resize();

  let last = performance.now();
  function frame(time: number) {
    const dt = T.MathUtils.clamp((time - last) / 1000, 0, 0.08);
    last = time;
    if (!tPose && !paused) active.player.tick(dt);
    seek.max = String(active.player.frames);
    if (!tPose && !paused) seek.value = String(Math.round(active.player.phase * active.player.frames));
    ground();
    if (spin) yaw += dt * 0.36;
    const { framing, style } = active;
    const focus = tPose ? framing.neutral : framing;
    pivot.fromArray(close ? focus.portrait : focus.center);
    if (active.player.extended) pivot.y = stageSize[active.name].y;
    if (close) pivot.y = style.eye;
    else if (active.name === 'Marrow') {
      pivot.y -= 0.27;
      if (!tPose) pivot.x -= 0.13;
    }

    pivot.add(shift);
    camera.fov = close ? 42 : 31;
    if (compact()) camera.setViewOffset(innerWidth, innerHeight, 0, 59, innerWidth, innerHeight);
    else if (!plate)
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        0,
        innerHeight < 481 ? 15 : innerWidth < 980 ? 58 : 30,
        innerWidth,
        innerHeight,
      );
    else camera.clearViewOffset();
    const d = span() / (2 * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)));
    origin.setFromSphericalCoords(d, Math.PI / 2 - pitch, yaw);
    camera.position.copy(origin).add(pivot);
    camera.lookAt(pivot);
    // Let the orbit go under the model without clipping through the quay.
    landing.visible = !mesh && camera.position.y > 0.1;
    renderer.render(world, camera);
  }
  frame(last);
  document.body.dataset.ready = 'true';
  renderer.setAnimationLoop(frame);
}
start().catch((e) => {
  console.error(e);
  document.querySelector('output')!.textContent = 'The viewer needs a browser with WebGL 2 enabled.';
});
