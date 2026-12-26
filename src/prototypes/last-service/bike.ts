import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createAudio, noiseBuffer } from '../../lib/audio';

type City = {
  blocks: { x: number; z: number; w: number; d: number; h: number }[];
  floor: (x: number, z: number) => number;
};
type Input = {
  gas: number;
  steer: number;
  lift: number;
  boost: boolean;
  brake: boolean;
  look: number;
};
const { clamp, damp } = T.MathUtils;
const V = T.Vector3;
const limits = [-55, 170, -290, 35];
const radius = 0.88;
const top = 16;

type Point = [number, number, number];

function hull(root: T.Group, scene: T.Scene) {
  const graphite = 0x404844,
    dark = 0x151b1c,
    bone = 0xd6caa4,
    metal = 0x899790,
    oxide = 0xa94c25;
  const tail = 0xff3b0a;
  const body = new T.Group();
  root.add(body);
  const paint: T.BufferGeometry[] = [],
    lights: T.BufferGeometry[] = [];
  function add(shape: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.translate(x, y, z);
    g.computeVertexNormals();
    const n = g.attributes.position.count,
      colors = new Float32Array(n * 3);
    const c = new T.Color(color);
    if (!shape.userData.panel) {
      const uv = g.attributes.uv;
      for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * 0.245, 0.755 + uv.getY(i) * 0.24);
    }
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    if (color >= 0xff0000) lights.push(g);
    else paint.push(g);
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
    add(new T.BoxGeometry(w, h, d).rotateX(a), c, x, y, z);
  }
  function tube(c: number, r: number, ...path: Point[]) {
    add(
      new T.TubeGeometry(new T.CatmullRomCurve3(path.map((p) => new V(...p))), path.length * 3, r, 6),
      c,
    );
  }
  // Each longitudinal station describes z, bottom, top, half-beam, centreline.
  // Offset centres give the outriggers their sweep and tapered exhaust jackets.
  function fairing(color: number, ...sections: [number, number, number, number, number?][]) {
    const pts: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    sections.forEach(([z, y0, y1, w, x = 0], i) => {
      const ring = [
        [-0.63, 0],
        [0.63, 0],
        [1, 0.22],
        [1, 0.78],
        [0.66, 1],
        [-0.66, 1],
        [-1, 0.78],
        [-1, 0.22],
      ];
      ring.forEach(([a, b], j) => {
        pts.push(x + a * w, y0 + (y1 - y0) * b, z);
        const row = color === bone ? 2 : color === graphite ? 1 : 3;
        uv.push(j / 8, 1 - (row + 0.02 + (0.96 * i) / (sections.length - 1)) * 0.25);
        const k = i * 8 + j,
          l = i * 8 + ((j + 1) % 8);
        if (i) idx.push(k - 8, l - 8, l, l, k, k - 8);
      });
    });
    const last = pts.length / 3 - 8;
    for (let i = 1; i < 7; i++) idx.push(0, i + 1, i, last, last + i, last + i + 1);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.userData.panel = true;
    add(geo, color);
  }
  // Ventral keel, battery spine, split saddle and cowl.
  fairing(
    graphite,
    [-1.59, 0.48, 0.71, 0.16],
    [-0.65, 0.29, 0.91, 0.21],
    [0.32, 0.33, 0.91, 0.18],
    [1.35, 0.62, 0.85, 0.23],
  );
  fairing(dark, [-1.04, 0.23, 0.4, 0.13], [0.63, 0.24, 0.55, 0.17], [1.25, 0.51, 0.69, 0.15]);
  fairing(
    dark,
    [-0.52, 0.72, 0.95, 0.13],
    [-0.31, 0.74, 1.02, 0.136],
    [0.1, 0.77, 0.93, 0.17],
    [0.42, 0.8, 1.04, 0.19],
    [0.7, 0.84, 1.06, 0.19],
  );
  fairing(
    graphite,
    [-1.68, 0.59, 0.92, 0.17],
    [-1.19, 0.54, 1.05, 0.31],
    [-0.81, 0.55, 1.13, 0.255],
    [-0.38, 0.61, 0.96, 0.13],
  );
  fairing(bone, [-1.675, 0.825, 0.959, 0.164], [-1.12, 0.9, 1.115, 0.226], [-0.84, 1, 1.144, 0.198]);
  fairing(dark, [-1.3, 1, 1.07, 0.099], [-0.86, 1.06, 1.285, 0.137], [-0.77, 1.1, 1.28, 0.135]);
  box(0xffbf54, 0, 1.19, -0.768, 0.168, 0.049, 0.009);
  box(dark, 0, 0.743, -1.69, 0.324, 0.19, 0.053);
  box(0xffefbb, 0, 0.763, -1.72, 0.267, 0.103, 0.02);
  for (let i = -2; i <= 2; i++) box(graphite, i * 0.055, 0.755, -1.736, 0.009, 0.165, 0.009);
  fairing(
    graphite,
    [0.29, 0.74, 1, 0.165],
    [0.58, 0.72, 1.15, 0.245],
    [1.22, 0.73, 1.08, 0.23],
    [1.43, 0.81, 0.995, 0.163],
  );
  box(dark, 0, 0.895, 1.43, 0.326, 0.147, 0.058);
  box(tail, 0, 0.918, 1.462, 0.305, 0.064, 0.018);
  box(0xffb039, 0, 0.921, 1.474, 0.28, 0.018, 0.01);
  box(dark, 0, 1.118, 0.902, 0.268, 0.019, 0.586, 0.11);
  for (let i = 0; i < 8; i++) {
    const y = 1.154 - i * 0.0084,
      z = 0.658 + i * 0.073;
    box(metal, 0, y, z, 0.237, 0.017, 0.043, 0.38);
    box(0xd2af74, 0, y + 0.009, z - 0.019, 0.23, 0.006, 0.007);
  }
  tube(
    graphite,
    0.026,
    [-0.34, 1.2, -0.59],
    [-0.2, 1.186, -0.676],
    [0, 1.086, -0.704],
    [0.2, 1.186, -0.676],
    [0.34, 1.2, -0.59],
  );
  for (const s of [-1, 1]) {
    const x = 0.321 * s;
    box(dark, 0.34 * s, 1.2, -0.59, 0.18, 0.047, 0.052);
    box(graphite, 0.38 * s, 1.178, -0.667, 0.189, 0.101, 0.036, 0.26);
    box(metal, 0.235 * s, 0.424, 0.05, 0.215, 0.037, 0.213);
    tube(
      metal,
      0.021,
      [0.184 * s, 0.42, -0.25],
      [0.31 * s, 0.431, -0.1],
      [0.31 * s, 0.432, 0.143],
      [0.186 * s, 0.461, 0.31],
    );
    tube(
      oxide,
      0.018,
      [0.178 * s, 0.44, -0.57],
      [0.215 * s, 0.45, -0.12],
      [0.22 * s, 0.46, 0.33],
      [x, 0.73, 0.57],
    );
    for (let i = 0; i < 8; i++) box(metal, s * 0.177, 0.352, -0.4 + i * 0.11, 0.041, 0.126, 0.027, -0.3);
    // Forward lifting vanes with fluted heat exchangers.
    fairing(
      graphite,
      [-1.51, 0.34, 0.64, 0.065, x],
      [-1.29, 0.311, 0.843, 0.107, x],
      [-0.86, 0.252, 0.807, 0.105, x],
      [-0.565, 0.312, 0.5, 0.066, 0.206 * s],
    );
    fairing(
      bone,
      [-1.44, 0.595, 0.79, 0.087, x],
      [-1.24, 0.69, 0.878, 0.123, x],
      [-0.85, 0.59, 0.823, 0.122, x],
    );
    box(0xff671e, s * 0.448, 0.74, -1.13, 0.01, 0.058, 0.156);
    for (let i = 0; i < 5; i++)
      box(dark, s * 0.419, 0.528, -1.29 + i * 0.077, 0.035, 0.191, 0.044, -0.31);
    // Turbine banks, hot cores, bolted-on side panels and insulated feeds.
    tube(dark, 0.047, [0.18 * s, 0.56, 0.11], [x, 0.756, 0.37], [x, 0.77, 0.69]);
    tube(metal, 0.019, [0.16 * s, 0.65, 0.23], [0.38 * s, 0.869, 0.484], [x, 0.82, 1.07]);
    fairing(
      graphite,
      [0.23, 0.46, 0.62, 0.054, 0.22 * s],
      [0.59, 0.32, 0.789, 0.142, x],
      [1.27, 0.4, 0.811, 0.152, x],
      [1.529, 0.46, 0.76, 0.125, x],
    );
    fairing(
      bone,
      [0.49, 0.656, 0.823, 0.118, x],
      [0.69, 0.596, 0.872, 0.164, x],
      [1.195, 0.603, 0.854, 0.165, x],
    );
    for (const angle of [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5]) {
      add(
        new T.CylinderGeometry(0.012, 0.012, 0.012, 6).rotateX(Math.PI / 2),
        0xd4a456,
        x + 0.153 * Math.cos((angle * Math.PI) / 3),
        0.6 + 0.153 * Math.sin((angle * Math.PI) / 3),
        1.564,
      );
    }
    box(oxide, x, 0.857, 1.063, 0.218, 0.018, 0.066);
    box(dark, x, 0.864, 1.142, 0.187, 0.018, 0.04);
    for (let i = 0; i < 4; i++) {
      const z = 0.786 + 0.084 * i;
      box(dark, 0.484 * s, 0.711, z, 0.018, 0.127, 0.046, -0.21);
      box(metal, 0.496 * s, 0.711, z - 0.023, 0.016, 0.127, 0.009, -0.21);
      box(0xff681a, 0.494 * s, 0.693, z, 0.004, 0.052, 0.009, -0.21);
    }
    for (let i = 0; i < 5; i++)
      box(metal, s * 0.439, 0.53, -1.316 + i * 0.077, 0.012, 0.191, 0.009, -0.31);
    tube(
      0xd4a456,
      0.008,
      [s * 0.197, 0.959, 0.564],
      [s * 0.182, 1.058, 0.763],
      [s * 0.166, 1.026, 1.18],
      [s * 0.139, 0.963, 1.337],
    );
    for (const [z, r, c] of [
      [1.48, 0.178, dark],
      [1.534, 0.155, metal],
      [1.57, 0.139, dark],
      [1.577, 0.112, tail],
      [1.589, 0.077, 0xffce6a],
      [1.6, 0.041, dark],
    ]) {
      add(new T.CylinderGeometry(r, r, 0.055, 12).rotateX(Math.PI / 2), c, x, 0.6, z);
    }
    for (let i = 0; i < 2; i++) box(graphite, x, 0.572 + i * 0.066, 1.619, 0.24, 0.013, 0.02);
  }
  tube(graphite, 0.009, [-0.19, 0.82, 1.226], [-0.22, 1.3, 1.26], [-0.236, 1.58, 1.31]);
  box(tail, -0.236, 1.58, 1.31, 0.016, 0.048, 0.016);

  // Chipped enamel and grit over the entire machine.
  const surface = document.createElement('canvas');
  surface.width = surface.height = 128;
  const ctx = surface.getContext('2d')!;
  // Four horizontal swatches. The second and third are unrolled armour:
  // each faceted panel gets a separate seam, wear pattern and lighting ramp.
  const painted = document.createElement('canvas');
  painted.width = painted.height = 1024;
  const brush = painted.getContext('2d')!;
  let seed = 719;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let row = 0; row < 4; row++) {
    brush.save();
    brush.translate(0, row * 256);
    brush.beginPath();
    brush.rect(0, 0, 1024, 256);
    brush.clip();
    brush.fillStyle = '#eee9e2';
    brush.fillRect(0, 0, 1024, 256);
    if (row === 1 || row === 2) {
      for (let j = 0; j < 8; j++) {
        brush.save();
        brush.translate(128 * j, 0);
        const ramp = brush.createLinearGradient(0, 0, 128, 0);
        ramp.addColorStop(0, '#4c4440');
        ramp.addColorStop(0.04, '#fffbea');
        ramp.addColorStop(0.17, '#e9e1d8');
        ramp.addColorStop(0.77, '#fbfbfb');
        ramp.addColorStop(0.95, '#adaba6');
        ramp.addColorStop(1, '#54443e');
        brush.fillStyle = ramp;
        brush.fillRect(0, 0, 128, 256);
        if (row === 2) {
          brush.fillStyle = '#B2401F';
          brush.fillRect(0, 156, 128, 38);
          brush.fillStyle = '#292b2c';
          brush.fillRect(0, 199, 128, 8);
          brush.fillStyle = '#e9bc69';
          brush.fillRect(0, 149, 128, 4);
          if (j === 4) {
            // Two swept wings around the axle bearing of the transit insignia.
            brush.translate(64, 98);
            brush.rotate(Math.PI);
            for (const s of [-1, 1]) {
              brush.save();
              brush.scale(s, 1);
              for (let n = 0; n < 3; n++) {
                brush.fillStyle = '#232a2e';
                brush.beginPath();
                brush.moveTo(12, -8 + n * 9);
                brush.lineTo(53 - n * 7, -24 + n * 11);
                brush.lineTo(48 - n * 7, -14 + n * 11);
                brush.lineTo(12, -1 + n * 9);
                brush.fill();
              }
              brush.restore();
            }
            for (const [r, c] of [
              [19, '#1c2825'],
              [13, '#d37728'],
              [6, '#302721'],
            ] as const) {
              brush.fillStyle = c;
              brush.beginPath();
              brush.arc(0, 0, r, 0, Math.PI * 2);
              brush.fill();
            }
            brush.font = '900 22px monospace';
            brush.textAlign = 'center';
            brush.fillText('ST  07', 0, 44);
          }
        } else if (j === 2 || j === 6) {
          brush.save();
          brush.translate(64, 128);
          brush.rotate(j === 2 ? -Math.PI / 2 : Math.PI / 2);
          brush.fillStyle = '#090b0c';
          brush.fillRect(-98, -29, 196, 57);
          brush.fillStyle = '#e9c593';
          brush.font = 'bold 30px monospace';
          brush.textAlign = 'center';
          brush.fillText('SILESIA   7', 0, 9);
          brush.restore();
        }
        brush.restore();
        for (const u of [14, 114])
          for (const v of [20, 230]) {
            const x = 128 * j + u;
            brush.fillStyle = '#211916';
            brush.beginPath();
            brush.arc(x, v, 5, 0, 6.29);
            brush.fill();
            brush.fillStyle = '#fff';
            brush.fillRect(x - 3, v - 3, 4, 2);
          }
      }
      for (const y of [9, 220]) {
        brush.fillStyle = '#332d30';
        brush.fillRect(0, y, 1024, 3);
        brush.fillStyle = '#fbecd8';
        brush.fillRect(0, y + 3, 1024, 2);
      }
    }
    for (let i = 0; i < 8900; i++) {
      const x = random() * 1024,
        y = random() * 256;
      brush.fillStyle = i % 31 === 0 ? '#171310a8' : i % 7 ? '#1c161231' : '#ffffee71';
      brush.fillRect(x, y, i % 31 ? 1 : random() * 8, random() * 5);
      if (i % 53 === 0) {
        brush.fillStyle = '#66351e61';
        brush.fillRect(Math.round(x / 128) * 128 + random() * 9, y, random() * 5, random() * 37);
      }
    }
    brush.restore();
  }
  const map = new T.CanvasTexture(painted);
  body.add(
    new T.Mesh(
      mergeGeometries(paint),
      new T.MeshPhongMaterial({
        map,
        vertexColors: true,
        shininess: 16,
        specular: 0x4d5551,
        emissive: 0x0d1413,
      }),
    ),
  );
  body.add(new T.Mesh(mergeGeometries(lights), new T.MeshBasicMaterial({ vertexColors: true })));
  for (const geo of [...paint, ...lights]) geo.dispose();

  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'white');
  grad.addColorStop(0.31, '#ffffff64');
  grad.addColorStop(1, '#ffffff00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const halo = new T.CanvasTexture(surface);
  const jets = [-0.321, 0.321, 0].map((x) => {
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color: x ? 0xff3709 : 0xffe092,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.position.set(x, x ? 0.604 : 0.76, x ? 1.704 : -1.812);
    body.add(glow);
    return glow;
  });
  const footprint = new T.Mesh(
    new T.PlaneGeometry(2.64, 5),
    new T.MeshBasicMaterial({ map: halo, color: 0x000000, transparent: true, depthWrite: false }),
  );
  footprint.rotation.x = -Math.PI / 2;
  scene.add(footprint);
  return {
    update(floor: number, power: number, juice: number) {
      footprint.position.copy(root.position);
      footprint.position.y = floor + 0.035;
      footprint.rotation.z = root.rotation.y;
      footprint.visible = floor >= 0;
      footprint.material.opacity = Math.max(0, 0.93 - 0.22 * (root.position.y - floor));
      jets.forEach((j, i) => {
        j.material.opacity = juice * (i === 2 ? 0.52 : 0.8);
        j.scale.setScalar(i === 2 ? 1.34 : 0.67 + power * 0.53);
      });
    },
    dispose() {
      footprint.removeFromParent();
      footprint.geometry.dispose();
      footprint.material.dispose();
      map.dispose();
      halo.dispose();
      body.traverse((node) => {
        if (node instanceof T.Mesh || node instanceof T.Sprite) {
          if (node instanceof T.Mesh) node.geometry.dispose();
          node.material.dispose();
        }
      });
    },
  };
}
// Dual turbines share a common drive speed, with a small detune on one shaft.
// Use a separate band of noise for the radiator, brakes and impacts.
function engine(signal: AbortSignal) {
  const ctx = createAudio(signal),
    output = ctx.createGain(),
    hum = ctx.createGain();
  output.connect(ctx.destination);
  hum.connect(output);
  hum.gain.value = 0;
  const rotors = [1, 1.053, 3.12].map((ratio, i) => {
    const osc = ctx.createOscillator(),
      level = ctx.createGain();
    osc.type = i === 2 ? 'sine' : 'triangle';
    level.gain.value = i === 2 ? 0.12 : 0.68;
    osc.connect(level).connect(hum);
    osc.start();
    return { osc, ratio };
  });
  const flow = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    air = ctx.createGain();
  air.gain.value = 0;
  flow.buffer = noiseBuffer(ctx, 3);
  flow.loop = true;
  filter.type = 'bandpass';
  flow.connect(filter).connect(air).connect(output);
  flow.start();
  let recent = 0;
  return {
    enable(on: boolean) {
      if (on) void ctx.resume();
      output.gain.setTargetAtTime(+on, ctx.currentTime, 0.015);
    },
    tune(active: boolean, juice: number, speed: number, boost: boolean, brake: boolean, impact: number) {
      const t = ctx.currentTime,
        load = speed / 23;
      hum.gain.setTargetAtTime(active ? juice * (0.065 + 0.097 * load) : 0, t, 0.055);
      for (const { osc, ratio } of rotors)
        osc.frequency.setTargetAtTime((48 + load * 77 + (boost ? 18 : 0)) * ratio, t, 0.092);
      filter.frequency.setTargetAtTime((brake ? 2100 : boost ? 960 : 380) + load * 850, t, 0.058);
      air.gain.setTargetAtTime(
        active ? juice * (0.03 + load * (brake ? 0.29 : boost ? 0.22 : 0.12)) : 0,
        t,
        0.047,
      );
      if (impact > 0.21 && t > recent) {
        recent = t + 0.23;
        const osc = ctx.createOscillator(),
          gain = ctx.createGain();
        osc.type = 'triangle';
        osc.connect(gain).connect(output);
        osc.frequency.setValueAtTime(179 + Math.random() * 43, t);
        osc.frequency.exponentialRampToValueAtTime(38, t + 0.2);
        gain.gain.setValueAtTime(impact * 0.34 * juice, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        osc.start();
        osc.stop(t + 0.29);
      }
    },
  };
}

// Fixed world-space samples keep the exhaust wake curved through a skid.
function wake(scene: T.Scene) {
  const count = 14;
  const tail = Array.from({ length: count }, () => [new V(), new V()]);
  const geometry = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(12 * count), 3);
  const colors: number[] = [],
    faces: number[] = [];
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 4; j++) {
      const k = i * 4 + j,
        intensity = (1 - i / count) ** 2;
      colors.push(intensity, 0.095 * intensity, 0.008 * intensity);
      if (i && j % 2 === 0) faces.push(k - 4, k - 3, k, k, k + 1, k - 3);
    }
  }
  geometry.setAttribute('position', vertices);
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  const material = new T.MeshBasicMaterial({
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexColors: true,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.visible = false;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    update(dt: number, bike: T.Group, power: number) {
      const fresh = !mesh.visible;
      mesh.visible = power > 0.01;
      if (!mesh.visible) return;
      material.opacity = power;
      for (const j of [0, 1]) {
        tail[0][j]
          .set(j ? 0.321 : -0.321, 0.6, 1.63)
          .applyQuaternion(bike.quaternion)
          .add(bike.position);
        for (let i = 1; i < count; i++) {
          const v = tail[i][j];
          v.lerp(tail[i - 1][j], fresh ? 1 : dt / (dt + 0.009));
        }
        for (let i = 0; i < count; i++) {
          const v = tail[i][j],
            w = (1 - i / count) * 0.083;
          vertices.setXYZ(i * 4 + j * 2, v.x, v.y - w, v.z);
          vertices.setXYZ(i * 4 + j * 2 + 1, v.x, v.y + w, v.z);
        }
      }
      vertices.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      material.dispose();
      geometry.dispose();
    },
  };
}

export function makeBike(scene: T.Scene, city: City) {
  const root = new T.Group();
  root.rotation.order = 'YXZ';
  scene.add(root);
  const shell = hull(root, scene);
  const abort = new AbortController(),
    trails = wake(scene);
  let motor: ReturnType<typeof engine> | undefined;
  const p = root.position,
    r = root.rotation;
  const v = new V(),
    fwd = new V(),
    right = new V();
  const anchor = new V(),
    eye = new V(),
    behind = new V(),
    ray = new T.Ray(),
    contact = new V();
  const boxes = [
    ...city.blocks,
    { x: -10, z: 10, w: 10, d: 10, h: 40 },
    { x: 0, z: -254, w: 22, d: 24, h: 40 },
  ].map(
    (b) =>
      new T.Box3(new V(b.x - b.w / 2, -100, b.z - b.d / 2), new V(b.x + b.w / 2, b.h, b.z + b.d / 2)),
  );
  let turn = 0,
    running = false,
    height = 0,
    follow = 0,
    drift = 0,
    camHeight = 0,
    acceleration = 0,
    speed = 0;
  let bump = 0,
    overlook = 0;
  function integrate(dt: number, key: Input) {
    const prevSpeed = speed;
    turn = damp(turn, key.steer * (2.85 - Math.min(1, speed / top) * 1.14), 11, dt);
    r.y -= turn * dt;
    fwd.set(-Math.sin(r.y), 0, -Math.cos(r.y));
    right.set(-fwd.z, 0, fwd.x);
    // Rather than rotating the velocity with the body, bleed sideways momentum
    // through the skirts. Braking locks their vanes and lets the tail swing.
    const thrust = key.gas > 0 ? (key.boost ? 23 : top) : 10;
    const longitudinal = damp(
      v.dot(fwd),
      key.brake ? 0 : key.gas * thrust,
      key.brake ? 6.3 : !key.gas ? 1.54 : 1.84,
      dt,
    );
    drift = damp(v.dot(right), 0, key.brake ? 2.1 : 6.7, dt);
    v.copy(fwd).multiplyScalar(longitudinal).addScaledVector(right, drift);
    p.addScaledVector(v, dt);
    if (p.x < limits[0] || p.x > limits[1]) v.x = 0;
    if (p.z < limits[2] || p.z > limits[3]) v.z = 0;
    p.x = clamp(p.x, limits[0], limits[1]);
    p.z = clamp(p.z, limits[2], limits[3]);
    const ground = city.floor(p.x, p.z);
    // A terrain follower scans ahead through the void. It raises the minimum
    // height, while manual flight sets a persistent barometric hold above it.
    let approach = 0;
    const travel = Math.max(1, v.length());
    for (let i = 1; i <= 8; i++) {
      const h = city.floor(p.x + (v.x / travel) * 3 * i, p.z + (v.z / travel) * 3 * i);
      if (h > 0) approach = Math.max(approach, h * (1 - (i - 1) / 8));
    }
    height = clamp(height + key.lift * dt * 11, 0, 35);
    if (ground < 0 && !key.lift) {
      // Climb early enough to see the transmitter above the lip of the landing deck.
      const east = p.z > -204 && p.z < -90 && v.x > 0;
      const glide = east ? 18 * T.MathUtils.smoothstep(p.x, 25, 85) : 0;
      approach = Math.max(approach, p.y, glide);
    }
    p.y = Math.max(ground, damp(p.y, Math.max(height, approach, ground), 11, dt));
    for (const box of boxes) {
      if (p.y + 0.005 > box.max.y) continue;
      box.clampPoint(p, contact);
      const dx = p.x - contact.x,
        dz = p.z - contact.z,
        d = Math.hypot(dx, dz);
      if (d >= radius) continue;
      if (d === 0) {
        p.y = box.max.y;
        continue;
      }
      const nx = dx / d,
        nz = dz / d;
      p.x += (radius - d) * nx;
      p.z += (radius - d) * nz;
      const impact = Math.max(0, -nx * v.x - nz * v.z);
      bump = Math.max(bump, Math.min(1, impact / top));
      v.x += nx * impact * 1.12;
      v.z += nz * impact * 1.12;
    }
    speed = v.length();
    acceleration = damp(acceleration, clamp((speed - prevSpeed) / dt / 35, -1, 1), 7, dt);
  }
  function chase(dt: number, camera: T.PerspectiveCamera, juice: number) {
    const delta = r.y - follow;
    follow += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-10 * dt));
    const heading = T.MathUtils.lerp(r.y, follow, juice);
    behind.set(Math.sin(heading), 0, Math.cos(heading));
    camHeight = damp(camHeight, p.y, 10, dt);
    const zoom = (juice * speed) / 23;
    anchor.copy(p);
    anchor.y += 1.26;
    eye.copy(p).addScaledVector(behind, 4.7 + zoom);
    // Pitch down gradually over the open city, then settle at deck height.
    const gap = city.floor(p.x, p.z) < 0 && p.x > 38;
    const reveal = T.MathUtils.smoothstep(p.x, 48, 79);
    overlook = damp(overlook, gap ? 1 - reveal : 0, 2.1, dt);
    eye.y = 3 + 2.65 * overlook + Math.max(camHeight, p.y - 0.4);
    ray.origin.copy(anchor);
    ray.direction.subVectors(eye, anchor).normalize();
    let reach = eye.distanceTo(anchor);
    for (const b of boxes)
      if (ray.intersectBox(b, contact))
        reach = Math.min(reach, Math.max(0.16, contact.distanceTo(anchor) - 0.22));
    ray.at(reach, camera.position);
    anchor.addScaledVector(behind, -5);
    anchor.y += 0.25 - 3.25 * overlook;
    camera.lookAt(anchor);
  }
  function stop() {
    running = false;
    overlook = 0;
    v.setScalar(0);
    speed = turn = acceleration = drift = bump = 0;
    r.x = r.z = 0;
  }
  return {
    stop,
    root,
    get speed() {
      return speed;
    },
    update(dt: number, key: Input, camera: T.PerspectiveCamera | null, juice: number) {
      dt = Math.min(0.075, dt);
      if (camera) {
        if (!running) {
          height = p.y - city.floor(p.x, p.z) < 2 ? 0 : p.y;
          camHeight = p.y;
          follow = r.y;
          running = true;
        }
        r.y -= key.look * 0.0032;
        const steps = Math.ceil(dt * 120);
        for (let i = 0; i < steps; i++) integrate(dt / steps, key);
        r.z = juice * clamp(-turn * speed * 0.013 + drift * 0.009, -0.49, 0.49);
        r.x = juice * (acceleration * 0.084 - bump * 0.065);
        chase(dt, camera, juice);
      } else {
        stop();
      }
      const boost = key.boost && key.gas > 0 && !key.brake;
      shell.update(city.floor(p.x, p.z), key.brake && camera ? 1.2 : speed / 23, juice);
      trails.update(dt, root, ((juice * speed) / 23) * (boost ? 1 : 0.45));
      motor?.tune(!!camera, juice, speed, boost, key.brake, bump);
      bump *= Math.exp(-dt * 12);
    },
    audio(on: boolean) {
      if (on && window.AudioContext) motor ??= engine(abort.signal);
      motor?.enable(on);
    },
    dispose() {
      abort.abort();
      trails.dispose();
      shell.dispose();
      root.removeFromParent();
    },
  };
}
