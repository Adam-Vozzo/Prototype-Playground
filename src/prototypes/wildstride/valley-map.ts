import { districts, stations, has } from './roads';
import * as T from 'three';
import { poseCompanion } from './companion';
import { drawTrail } from './map-history';
import { orchardMap } from './map-groves';
import { species } from './basin-habitat';
import { ground, height, riverZ, rng, across, radius } from './geography';
import { cooldown, isRealm, type Valley } from './roam';
import { Batch } from './mesh';
import { relief } from './valley-relief';
import { waymark } from './waymarks';
import { climate } from './seasons';
import { makeHero } from './hero';
import { makePup } from './wonders';
import { h } from '../../lib/dom';
const { sin, cos, PI, hypot, min, max } = Math;
const { clamp, damp } = T.MathUtils;
const elevation = (x: number, z: number) => 2.15 * height(x, z);

// A carved miniature of this save's terrain. Every tree and landmark has
// the same x/z as its counterpart on the ground. Only elevation is amplified.
function woodcut(v: Valley) {
  const batch = new Batch();
  const shade = new Batch(),
    trees = new T.Group();
  for (const p of v.sites) {
    const { x, z } = p,
      y = elevation(x, z),
      random = rng(v.s.seed + 905 + 137 * p.id);
    if (cooldown(v.s, p)) continue;
    if (p.kind === 'cairn') {
      for (let i = 0; i < 3; i++)
        batch.rock(x, y + i * 0.65, z, 1.1 - i * 0.2, 0.81, 1.1 - i * 0.2, i === 2 ? 0xffc25d : 0x666276);
      continue;
    }
    if (p.kind === 'flint') {
      batch.rock(x, y, z, 1.8, 0.93, 1.52, 0x645766, random(), 1, p.area === 'frost' ? 0xffffff : 0x97857a);
      continue;
    }
    if (p.kind !== 'wood') continue;
    const H = (4.55 + random() * 3.8) * p.size;
    const canopy = species(x, z, rng(p.id * 2653 + v.s.seed)()),
      snow = canopy === 'frost',
      green = canopy === 'fen';
    const fir = snow || random() < (green ? 0.64 : canopy === 'crag' ? 0.06 : 0.32);
    batch.beam([x, y - 0.34, z], [x, y + H * 0.79, z], 0.39, 0.2, 0x593036, 5);
    if (fir) {
      for (let i = 0; i < 3; i++) {
        const u = y + H * (0.15 + i * 0.224),
          w = H * (0.27 - i * 0.043);
        batch.beam(
          [x, u, z],
          [x, u + H * 0.45, z],
          w,
          0.05,
          i === 0 ? 0x143039 : i === 1 ? 0x1b4340 : 0x316350,
          6,
        );
        if (snow)
          batch.beam(
            [x, u + 0.54, z],
            [x, u + H * 0.455, z],
            w * 0.94,
            0.073,
            i === 2 ? 0xf6fbff : 0xc3dce2,
            6,
          );
      }
    } else {
      const color = green
        ? [0x265d4a, 0x386846, 0x1f4644]
        : canopy === 'crag'
          ? [0x974030, 0x6b382d, 0xad5334]
          : [0xd16627, 0xc7421f, 0xe7a136, 0x9e6b27];
      const c = color[Math.floor(random() * color.length)];
      batch.rock(x, y + H * 0.55, z, H * 0.32, H * 0.44, H * 0.29, c, random(), 0.94, green ? 0x629559 : c);
      batch.rock(x + 0.42, y + H * 0.74, z - 0.18, H * 0.21, H * 0.28, H * 0.25, c, 0.12, 1.21);
    }
    shade.tri(
      [x - 1.6, y + 0.12, z],
      [x + 1.25, y + 0.12, z + 1.2],
      [x + H * 0.7, y + 0.13, z - 1.3],
      0x1e1726,
    );
  }
  const shadows = shade.finish(true);
  shadows.material.transparent = true;
  shadows.material.opacity = 0.23;
  shadows.material.depthWrite = false;
  trees.add(batch.finish(), shadows);
  return trees;
}

function waterworks(v: Valley) {
  const b = new Batch(),
    o = v.s.opening!;
  const log = 0x754136,
    trim = 0xf0ce8e,
    roof = 0xb6432a,
    blue = 0x1a4651;
  const surface = -4.58 * 2.15;
  for (let x = -151; x < 151; x += 2) {
    const a = riverZ(x),
      d = riverZ(x + 2);
    b.quad(
      [x, surface, a - 6.5],
      [x, surface, a + 6.5],
      [x + 2, surface, d + 6.5],
      [x + 2, surface, d - 6.5],
      0x40818a,
    );
    if (x % 3 === 0) b.box(x, surface + 0.45, a + Math.cos(x) * 4, 2, 0.2, 0.6, 0x73b4b1);
  }
  for (const z of [0, 24]) {
    for (const x of [11.5, 16.5]) b.beam([x, -9, z], [x, 10, z], 1.85, 1.44, 0x62575b, 7);
    b.box(14, 10, z, 8, 1.4, 11, 0xa69983);
    b.box(14, 11, z, 6.6, 0.74, 10.8, log);
  }
  b.box(-21, 9, 32, 16, 12, 15, 0xd7a16a);
  for (const side of [-1, 1]) {
    const p = side * 5;
    b.quad(
      [-30, 15, 32 + p * 2],
      [-12, 15, 32 + p * 2],
      [-12, 22, 32],
      [-30, 22, 32],
      roof,
      side < 0 ? 0.7 : 1,
    );
    for (const x of [-30, -12]) b.tri([x, 15, 32 + p * 2], [x, 15, 32], [x, 22, 32], log);
  }
  b.beam([-27, 12, 36], [-27, 24, 36], 1.2, 1.2, 0x534655, 5);
  b.box(-21, 8, 39.6, 4, 8, 0.5, log);
  for (const x of [-26, -16]) b.box(x, 11, 39.6, 2, 3, 0.5, trim);
  const wheel = new Batch();
  for (let i = 0; i < 14; i++) {
    const a = (i * PI) / 7;
    wheel.beam([0, 0, 0], [0, 5.4 * sin(a), 5.4 * cos(a)], 0.22, 0.25, log, 4);
    wheel.box(0, 5.4 * sin(a), 5.4 * cos(a), 3, 2, 1.7, i % 2 ? log : trim);
  }
  const root = new T.Group(),
    mill = wheel.finish();
  mill.position.set(-11, 8.5, 32);
  // Hand-sized landmarks let the player recognise a destination by shape.
  for (const p of v.destinations.values()) {
    if (!p.place) continue;
    const { x, z, place } = p,
      y = elevation(x, z);
    if (['loom', 'smith', 'canvas', 'flag'].includes(place)) {
      b.box(x, y + 1.3, z - 2, 6.4, 4.2, 5.4, log);
      for (const side of [-1, 1]) {
        const ridge = z - 2,
          edge = ridge + side * 3.4;
        b.quad(
          [x - 4, y + 3, edge],
          [x + 4, y + 3, edge],
          [x + 4, y + 6, ridge],
          [x - 4, y + 6, ridge],
          place === 'smith' ? 0x493743 : 0x974633,
          side === 1 ? 1 : 0.67,
        );
      }
      b.box(x, y + 2, z + 0.75, 2, 2, 0.24, trim);
    }
    if (place === 'watcher' || place === 'overlook' || place === 'vane') {
      b.rock(x, y + 1, z, 4, 3.8, 4, 0x726260);
      b.beam([x, y + 1, z], [x, y + 10, z], 0.62, 0.28, log);
      b.tri([x, y + 10, z], [x + 5, y + 8, z], [x, y + 6, z], roof);
    }
  }
  const winch = new Batch(true),
    tow = new Batch(true);
  for (const z of [1, 23]) {
    for (const side of [-1, 1]) {
      const x = 32 + side * 3;
      winch.beam([x, 2, z], [x, 13, z], 1, 0.76, log);
      winch.beam([x, 12, 1], [x, 12, 23], 0.25, 0.25, 0x2e252b);
      tow.beam([-32 + side * 3, -9, z], [-32 + side * 3, 7, z], 0.86, 0.66, log);
    }
    winch.box(32, 13, z, 9, 1.4, 2, log);
    winch.box(32, 14, z, 10, 1, 2.7, roof);
  }
  winch.box(32, 11, 12, 6, 0.8, 6, trim);
  winch.box(32, 8, 12, 6, 1.1, 6, log);
  for (const i of [-2.6, 2.6]) winch.box(32 + i, 9.4, 12, 0.54, 3, 5.4, trim);
  tow.box(-32, -5, 12, 7, 2, 10, log);
  tow.box(-32, -3.8, 12, 6.8, 0.75, 9, trim);
  tow.beam([-32, -4, 12], [-32, 5, 12], 0.49, 0.4, log);
  tow.tri([-32, 5, 12], [-32, -2, 12], [-27, -2, 12], 0xffd381);
  for (const side of [-1, 1]) tow.beam([-32 + side * 3, 4, 0], [-32 + side * 3, 4, 24], 0.27, 0.27, log);
  const lift = winch.finish(),
    ferry = tow.finish();
  const cable = new T.Mesh(new T.BoxGeometry(1.34, 0.6, 21), new T.MeshLambertMaterial({ color: blue }));
  cable.position.set(2, 4, 12);
  // The little house grows in the same clearing as the live buildings.
  const hut = new Batch(),
    hearth = new Batch(),
    apron = elevation(0, 99);
  b.box(0, apron, 99, 7, 1, 6, 0x766066);
  hut.box(0, apron + 1.8, 99, 6.9, 3.9, 5.6, log);
  for (const side of [-1, 1]) {
    const e = 99 + side * 3.7;
    hut.quad(
      [-4.5, apron + 3, e],
      [4.5, apron + 3, e],
      [4.5, apron + 6, 99],
      [-4.5, apron + 6, 99],
      roof,
      side === 1 ? 1 : 0.75,
    );
    hut.box(side * 2, apron + 2, 101.9, 1.1, 1.5, 0.25, trim);
  }
  hut.box(-2, apron + 5, 98.5, 1.4, 5, 1.4, log);
  hearth.rock(0, apron + 1.15, 103, 1.7, 2, 1.7, 0xf69437, 0, 1, trim);
  const bed = new Batch();
  bed.box(5.6, apron + 0.38, 100, 3.25, 0.64, 4.8, 0x723c2c);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      bed.rock(4.87 + 1.48 * j, apron + 1, 98.5 + i * 1.5, 0.82, 0.69, 0.63, i === 1 ? 0xb3ce55 : 0x7eae45);
    }
  const plot = bed.finish();
  root.add(plot);
  const building = hut.finish(),
    fire = hearth.finish(true);
  root.add(b.finish(), mill, lift, ferry, cable, building, fire);
  function update() {
    const base = v.s.home?.built;
    building.visible = !!(base?.includes('lodge') || base?.includes('leanTo'));
    const k = base?.includes('lodge') ? 1 : 0.61;
    building.scale.y = k;
    building.position.y = apron * (1 - k);
    plot.visible = !!base?.includes('garden');
    plot.scale.y = v.s.farm?.planted ? 0.48 + 0.52 * v.s.farm.growth : 0.37;
    plot.position.y = apron * (1 - plot.scale.y);
    fire.visible = !!base?.includes('hearth') || !!v.s.farm?.fire;
    if (o.mill) mill.rotation.x = 0.55 * v.s.time;
    lift.visible = o.built && (o.choice === 'lift' || has(v.s, 'spare'));
    ferry.visible = o.built && (o.choice === 'ferry' || has(v.s, 'spare'));
    cable.visible = o.tasks.includes('post');
  }
  update();
  return { root, update };
}

export function fieldMap(v: Valley, reduced: boolean) {
  const { s } = v,
    world = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 900);
  world.background = new T.Color(0x19242f);
  const sun = new T.DirectionalLight(0xffe9c9, 2.06);
  sun.position.set(-95, 138, 79);
  const rim = new T.DirectionalLight(0x9ed6ff, 1.12);
  rim.position.set(33, 51, -96);
  const hiddenSites = () =>
    Object.keys(s.harvested)
      .filter((id) => {
        const p = v.sites[+id];
        return p && (p.kind === 'wood' || p.kind === 'flint' || p.kind === 'cairn') && cooldown(s, p);
      })
      .join(',');
  let trees = woodcut(v),
    lastHarvest = hiddenSites();
  const island = relief(s.seed);
  // Wash the miniature with the same thaw and leaf-out as the live terrain.
  // Only the relief surface and the forest change. Roads and markers keep their ink.
  const tint = { value: new T.Vector2() };
  const glaze = (obj: T.Object3D) => {
    if (!(obj instanceof T.Mesh)) return;
    const m = obj.material as T.MeshLambertMaterial;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.annual = tint;
      shader.fragmentShader =
        'uniform vec2 annual;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        vec3 pigment=diffuseColor.rgb;
        float green=smoothstep(.02,.32,pigment.r-pigment.b)*(1.-smoothstep(.37,.62,pigment.r-pigment.g*2.));
        float luminance=dot(pigment,vec3(.299,.587,.114));
        vec3 leaves=vec3(.41,1.07,.38)*(.04+luminance);
        pigment=mix(pigment,leaves,annual.y*green*.88);
        float powder=smoothstep(.012,.35,luminance)*(1.-smoothstep(.1,.38,pigment.b-pigment.r));
        diffuseColor.rgb=mix(pigment,vec3(.64,.795,.9)*(.44+.59*luminance),annual.x*powder*.91);
      `,
        );
    };
  };
  glaze(island.children[0]);
  glaze(trees.children[0]);
  world.add(island, trees, sun, rim, new T.HemisphereLight(0xfff5e1, 0xb69592, 1.79));
  const replay = drawTrail(world),
    works = s.opening ? waterworks(v) : undefined;
  if (works) world.add(works.root);
  const orchards = orchardMap(world, v, reduced);
  // Three carved lodges and the reflected line of sight over the ridge.
  const inns = districts.map((g) => {
    const [x, z] = stations[g],
      y = elevation(x, z);
    const b = new Batch(true);
    const tint = { frost: 0x485371, fen: 0x27736d, crag: 0xb94528 }[g];
    b.box(x, y + 2, z, 8.4, 6, 6.8, 0x895535);
    for (const d of [-1, 1]) {
      b.quad(
        [x + d * 5.1, y + 4, z - 4.2],
        [x + d * 5.1, y + 4, z + 4.2],
        [x, y + 8, z + 4.2],
        [x, y + 8, z - 4.2],
        tint,
        d === 1 ? 1 : 0.7,
      );
      b.tri([x - 4.2, y + 4, z + d * 3.4], [x + 4.2, y + 4, z + d * 3.4], [x, y + 8, z + d * 3.4], 0x8d5a37);
      b.box(x + d * 2.55, y + 3, z + 3.45, 1.2, 1.8, 0.25, 0xffce82);
    }
    b.beam([x, y + 6, z], [x, y + 13, z], 0.68, 0.51, 0x3c2c2f);
    const house = b.finish();
    const beacon = new T.Mesh(new T.OctahedronGeometry(2.7), new T.MeshBasicMaterial({ color: 0xffdd79 }));
    beacon.position.set(x, y + 14, z);
    const rays = new T.QuadraticBezierCurve3(
      beacon.position,
      new T.Vector3((x - 10) * 0.5, y + 28, (z - 32) * 0.5),
      new T.Vector3(-10, 13, -32),
    );
    const path = new T.Line(
      new T.BufferGeometry().setFromPoints(rays.getPoints(24)),
      new T.LineDashedMaterial({
        color: 0xffd97b,
        dashSize: 2,
        gapSize: 1.6,
        transparent: true,
        opacity: 0.84,
      }),
    );
    path.computeLineDistances();
    world.add(house, beacon, path);
    return () => {
      house.visible = has(s, 'hut-' + g);
      beacon.visible = has(s, 'light-' + g);
      path.visible = beacon.visible && has(s, 'relay');
      if (!reduced) beacon.rotation.y = s.time * 0.7;
    };
  });
  const pins = [...v.sites.slice(0, 4), ...v.sites.filter((p) => p.kind === 'home')].map((p) => {
    if (p.kind === 'home') return { p, model: null };
    const k = p.kind;
    const model = waymark(
      k === 'tower' ? 'bell' : k === 'frost' ? 'chapel' : k === 'crag' ? 'mine' : 'ferry',
      s.seed + p.id,
      k === 'fen' ? 2 : k === 'frost' ? 6 : k === 'crag' ? 3 : 0,
    );
    const size = k === 'tower' ? 2.83 : 2.3;
    model.root.scale.setScalar(size);
    model.root.position.set(p.x, elevation(p.x, p.z), p.z);
    model.root.rotation.y = k === 'fen' ? PI / 2 : k === 'crag' ? -PI / 2 : 0.36;
    world.add(model.root);
    return { p, model };
  });
  const figure = makeHero(),
    moss = makePup();
  const jewel = h('div', { class: 'ranger-gem', 'aria-hidden': 'true' });
  const task = h('strong');
  const status = h('div', { class: 'map-status' }, h('span', {}, 'Ranger'), task);
  const pool = new T.Mesh(
    new T.RingGeometry(0.84, 1, 36),
    new T.MeshBasicMaterial({
      color: 0xfff4bf,
      side: T.DoubleSide,
      depthTest: false,
      transparent: true,
      opacity: 0.93,
    }),
  );
  pool.rotation.x = -PI * 0.5;
  pool.renderOrder = 5;
  world.add(figure.root, moss.root, pool);
  // The moving dotted line follows the obstacle-avoiding path, not a chord through a cliff.
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(0.61, 6, 4),
    new T.MeshBasicMaterial({ color: 0xffda67, depthTest: false }),
    176,
  );
  dots.frustumCulled = false;
  dots.renderOrder = 4;
  const trace = new T.InstancedMesh(
    new T.SphereGeometry(0.47, 5, 4),
    new T.MeshBasicMaterial({ color: 0xffe7a8, transparent: true, opacity: 0.67 }),
    across * across,
  );
  trace.frustumCulled = false;
  world.add(dots, trace);
  trace.count = 0;
  const m = new T.Matrix4(),
    pt = new T.Vector3(),
    focus = new T.Vector3();
  let yaw = 0.21,
    pitch = 0.82,
    zoom = 1,
    yawGoal = yaw,
    pitchGoal = pitch,
    zoomGoal = zoom,
    pan = 0;
  const points = new Map<number, { x: number; y: number }>();
  const gap = () => {
    const [a, b] = points.values();
    return max(10, hypot(a.x - b.x, a.y - b.y));
  };
  const sheet = h('div', {
    class: 'sheet',
    'aria-label': '3D valley. Drag to turn or tilt. Pinch or scroll to zoom.',
  });
  const compass = h('div', { class: 'north-star' }, h('span', {}, 'N'), h('i'));
  sheet.append(compass, jewel, status, replay.cursor);
  function scale(f: number) {
    zoomGoal = clamp(zoomGoal * f, 0.76, 3.65);
  }
  function reset() {
    zoomGoal = 1;
    yawGoal = yaw + Math.atan2(sin(0.21 - yaw), cos(0.21 - yaw));
    pitchGoal = 0.82;
  }
  sheet.onpointerdown = (e) => {
    if (e.button !== 0 || points.size >= 2 || (!points.size && (e.target as HTMLElement).closest('button')))
      return;
    e.preventDefault();
    sheet.setPointerCapture(e.pointerId);
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  sheet.onpointermove = (e) => {
    const prev = points.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    if (points.size === 2) {
      const old = gap();
      points.set(e.pointerId, next);
      scale(gap() / old);
    } else {
      yawGoal += ((prev.x - next.x) * 4.12) / max(300, sheet.clientWidth);
      pitchGoal = clamp(pitchGoal + ((next.y - prev.y) * 2.15) / max(275, sheet.clientHeight), 0.28, 1.4);
      points.set(e.pointerId, next);
    }
  };
  sheet.onlostpointercapture = sheet.onpointercancel = sheet.onpointerup = (e) => points.delete(e.pointerId);
  sheet.onwheel = (e) => {
    e.preventDefault();
    scale(Math.exp(-e.deltaY * 0.0015));
  };
  function draw(renderer: T.WebGLRenderer, dt: number, puppy: Parameters<typeof poseCompanion>[1]) {
    const rect = sheet.getBoundingClientRect(),
      canvas = renderer.domElement;
    const outer = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const W = outer.width,
      H = outer.height,
      pixels = min(1.45, 1610 / max(W, H));
    if (canvas.width !== Math.floor(W * pixels) || canvas.height !== Math.floor(H * pixels))
      renderer.setSize(Math.floor(W * pixels), Math.floor(H * pixels), false);
    works?.update();
    for (const update of inns) update();
    const past = replay.advance(dt);
    const n = reduced ? 1 : dt;
    yaw = damp(yaw, yawGoal, 22, n);
    pitch = damp(pitch, pitchGoal, 21, n);
    zoom = damp(zoom, zoomGoal, 15, n);
    const tilt = sin(pitch),
      horizontal = cos(pitch);
    const usableH = max(90, rect.height - (rect.height < 345 ? 60 : 28));
    const px =
      zoom *
      min(
        max(90, rect.width - 14) / (radius * 2 + 18),
        usableH / ((radius * 2 + 8) * tilt + 53 * horizontal + 17),
      );
    const X = rect.left - outer.left + rect.width * 0.5,
      Y = rect.top - outer.top + rect.height * 0.5 - (rect.height < 345 ? 14 : 0);
    camera.left = -X / px;
    camera.right = (W - X) / px;
    camera.top = Y / px;
    camera.bottom = -(H - Y) / px;
    pan = damp(pan, clamp((zoom - 1) * 1.37, 0, 1), 9, n);
    const look = past ?? s;
    focus.set(look.x * pan, 8 * (1 - pan) + pan * elevation(look.x, look.z), look.z * pan);
    camera.position.set(sin(yaw) * horizontal * 351, tilt * 351, cos(yaw) * horizontal * 351).add(focus);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    replay.project(camera, px, outer.left - rect.left, outer.top - rect.top, W, H);
    compass.style.transform = 'rotate(' + yaw + 'rad)';
    const c = climate(s);
    tint.value.set(c.snow, Math.max(c.sun, c.bloom));
    const hidden = hiddenSites();
    if (lastHarvest !== hidden) {
      world.remove(trees);
      trees.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      trees = woodcut(v);
      glaze(trees.children[0]);
      world.add(trees);
      lastHarvest = hidden;
    }
    const scale = clamp(13 / px, 4.5, 9),
      y = ground(s.x, s.z) * 2.15;
    pt.set(s.x, y + 0.55, s.z).project(camera);
    const centreX = (pt.x * 0.5 + 0.5) * W + outer.left - rect.left,
      centreY = (0.5 - pt.y * 0.5) * H + outer.top - rect.top;
    const topY = centreY - (2.05 * horizontal + 0.48) * px * scale - 7;
    jewel.style.left = centreX + 'px';
    jewel.style.top = topY + 'px';
    const placed = [{ left: centreX - 13, right: centreX + 13, top: topY - 9, bottom: centreY + 7 }];
    for (const { p, model } of pins) {
      const k = p.kind,
        delivered = k === 'tower' ? s.done : isRealm(k) && s.parts.includes(k);
      model?.update(s.time, Number(delivered), 0, reduced);
      const b = sheet.querySelector<HTMLElement>('[data-site="' + p.id + '"]');
      if (!b) continue;
      pt.set(p.x, elevation(p.x, p.z) + (k === 'tower' ? 12 : 11), p.z).project(camera);
      const left = (pt.x * 0.5 + 0.5) * W + outer.left - rect.left,
        top = (0.5 - pt.y * 0.5) * H + outer.top - rect.top;
      const outside = left < -7 || left > rect.width + 7 || top < -7 || top > rect.height + 24;
      if (outside) {
        b.hidden = true;
        continue;
      }
      b.hidden = false;
      const half = b.offsetWidth * 0.5,
        height = b.offsetHeight;
      const beside =
        k === 'home' &&
        placed.some(
          (box) =>
            left + half + 3 > box.left &&
            left - half - 3 < box.right &&
            top > box.top - 6 &&
            top - height < box.bottom + 6,
        );
      const x = clamp(
        left + (beside ? (left > rect.width / 2 ? -41 : 41) : 0),
        half + 2,
        rect.width - half - 2,
      );
      b.classList.toggle('beside', beside);
      let y = clamp(top, height + 2, rect.height - 5);
      // Keep labels clear of the ranger and stack near-aligned peaks when viewed side-on.
      for (const box of placed) {
        if (
          x + half + 2 > box.left &&
          x - half - 2 < box.right &&
          y > box.top - 6 &&
          y - height < box.bottom + 6
        )
          y = box.top - 7;
      }
      if (y < height || top - y > 76) {
        b.hidden = true;
        continue;
      }
      placed.push({ left: x - half, right: x + half, top: y - height, bottom: y });
      b.style.left = x + 'px';
      b.style.top = y + 'px';
    }
    orchards(camera, px, W, H, outer.left - rect.left, outer.top - rect.top, placed);
    figure.root.position.set(s.x, y + 0.55, s.z);
    figure.root.scale.setScalar(scale);
    figure.root.rotation.y = s.yaw - PI;
    figure.equip(s.worn.includes('fen'), s.worn.includes('crag'));
    figure.pose(
      s.time,
      v.walking ? (s.metres * 2 * PI) / 2.5 : 0,
      0,
      0,
      0,
      0,
      false,
      0,
      s.bag.wood / 3,
      false,
      null,
      0,
      undefined,
      s.worn.includes('frost'),
      { line: !!s.opening?.line },
    );
    poseCompanion(moss, puppy, s.time + 16);
    const stretch = min(scale, (scale * 1.35) / max(0.1, hypot(puppy.x - s.x, puppy.z - s.z)));
    const dx = s.x + stretch * (puppy.x - s.x),
      dz = s.z + stretch * (puppy.z - s.z);
    moss.root.position.set(dx, ground(dx, dz) * 2.15 + 0.55, dz);
    moss.root.scale.setScalar(scale * 0.91);
    pool.position.set(s.x, y + 0.56, s.z);
    pool.scale.setScalar(scale * (0.94 + (reduced ? 0 : 0.06 * sin(s.time * 3))));
    let count = 0,
      from = { x: s.x, z: s.z };
    for (const p of v.moves) {
      const d = hypot(from.x - p.x, from.z - p.z);
      for (let i = 1; i < d && count < 176; i += 2.35) {
        const x = from.x + ((p.x - from.x) * i) / d,
          z = from.z + ((p.z - from.z) * i) / d;
        dots.setMatrixAt(count++, m.makeTranslation(x, ground(x, z) * 2.15 + 0.66, z));
      }
      from = p;
    }
    dots.visible = !past;
    trace.visible = !past;
    dots.count = count;
    dots.instanceMatrix.needsUpdate = true;
    if (trace.count < s.explored.length) {
      for (let i = trace.count; i < s.explored.length; i++) {
        const tile = s.explored[i],
          x = (tile % across) * 4 - radius + 2,
          z = Math.floor(tile / across) * 4 - radius + 2;
        trace.setMatrixAt(i, m.makeTranslation(x, elevation(x, z) + 0.52, z));
      }
      trace.count = s.explored.length;
      trace.instanceMatrix.needsUpdate = true;
    }
    renderer.render(world, camera);
  }
  return { world, sheet, task, draw, reset, scale, replay, cancel: () => points.clear() };
}
