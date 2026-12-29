import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type casting, orange, steel, randomSource } from './casting';
import type { Solid } from './collision';
import { track } from './course';

type Forms = ReturnType<typeof casting>;
type Point = [number, number, number];
const { sin, cos, PI } = Math;
const pivot = 2.54,
  reach = 0.25,
  mouth = 0.193,
  nickel = 0x9ba6a3,
  rubber = 0x233337;

// Turn the mast and socket as a single profile. The flange follows the
// inclined roof, then the vertical ferrule transitions back to level rings.
function mast(forms: Forms, x: number, y: number, d: number) {
  const { trim } = forms.at(d);
  const { dx, dy: slope } = track(d);
  // The side edge cuts diagonally past the socket on the dogleg roofs.
  const flange = Math.min(0.14, 0.164 / Math.hypot(1, dx));
  const n = 40;
  const circle = Array.from({ length: n }, (_, i) => (2 * PI * i) / n);
  const ring = (r: number, h: number, grade: number) =>
    circle.map((a): Point => [x + r * cos(a), y + h + grade * r * sin(a), -d - r * sin(a)]);
  let radius = flange,
    height = 0,
    rim = ring(radius, height, slope);
  function turn(r: number, h: number, color: number, grade = 0) {
    const next = ring(r, h, grade);
    const normals = circle.map((a): Point => {
      const dr = radius - r,
        rise = h - height;
      const normal = new T.Vector3(rise * cos(a), dr, grade * dr - rise * sin(a));
      return normal.normalize().toArray();
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      trim.face(rim[i], rim[j], next[j], next[i], color, 1, 1, [
        normals[i],
        normals[j],
        normals[j],
        normals[i],
      ]);
    }
    rim = next;
    radius = r;
    height = h;
  }
  turn(flange, 0.012, rubber, slope);
  turn(flange - 0.002, 0.036, steel, slope);
  turn(flange - 0.009, 0.043, nickel, slope);
  turn(0.082, 0.043, 0x617173, slope);
  turn(0.067, 0.057, steel, slope);
  turn(0.067, 0.112, steel);
  turn(0.061, 0.119, nickel);
  turn(0.061, 0.406, orange);
  turn(0.065, 0.409, steel);
  turn(0.065, 0.438, steel);
  turn(0.059, 0.444, nickel);
  turn(0.042, 0.444, rubber);
  turn(0.035, pivot - 0.092, steel);
  turn(0.05, pivot - 0.085, nickel);
  turn(0.05, pivot - 0.068, nickel);
  turn(0.056, pivot - 0.063, rubber);
  turn(0.056, pivot + 0.063, steel);
  turn(0.05, pivot + 0.068, rubber);
  turn(0.05, pivot + 0.085, nickel);
  turn(0.04, pivot + 0.09, nickel);
  turn(0.04, pivot + 0.135, steel);
  turn(0.036, pivot + 0.147, steel);
  turn(0.026, pivot + 0.156, nickel);
  for (let i = 0; i < n; i += 2) trim.face(rim[i], rim[i + 1], rim[(i + 2) % n], [x, y + height, -d], steel);

  const scale = Math.hypot(1, slope),
    bolt = (flange - 0.091) / 2,
    pitch = flange - 0.009 - bolt;
  for (let i = 0; i < 6; i++) {
    const a = (PI * i) / 3;
    const seat: Point = [x + pitch * cos(a), y + 0.043 + pitch * slope * sin(a), -d - pitch * sin(a)];
    const p = (h: number): Point => [seat[0], seat[1] + h / scale, seat[2] + (slope * h) / scale];
    trim.pipe(p(-0.001), p(0.004), bolt * 0.76, rubber, 16);
    trim.pipe(p(0.003), p(0.016), bolt * 0.59, nickel, 6);
  }
}

// The bridle and hoop yaw as a rigid unit around the bearing. The first
// section of the sleeve is locked to that same hoop, even in a gust.
function bridle() {
  const hoop = new T.TorusGeometry(mouth - 0.004, 0.009, 10, 48).rotateY(PI / 2).translate(reach, 0, 0);
  const parts: T.BufferGeometry[] = [hoop];
  for (let i = 0; i < 4; i++) {
    const a = PI * (i / 2 + 0.25);
    const end = new T.Vector3(reach, (mouth - 0.004) * cos(a), (mouth - 0.004) * sin(a));
    const start = new T.Vector3(0.044, end.y * 0.28, end.z * 0.21);
    const arm = end.clone().sub(start);
    const mid = start.lerp(end, 0.5);
    const rod = new T.CylinderGeometry(0.006, 0.008, arm.length(), 10);
    rod.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), arm.normalize()));
    parts.push(rod.translate(mid.x, mid.y, mid.z));
  }
  return mergeGeometries(parts);
}

// One shared UV layout keeps the colour breaks and thread fixed to the
// cloth. Mipmaps filter out the ripstop grid and stitches at running distance.
function ripstop() {
  const fabric = document.createElement('canvas');
  const w = (fabric.width = 1280),
    h = (fabric.height = 640);
  const c = fabric.getContext('2d')!;
  c.fillStyle = '#fa5419';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff9e7';
  for (const band of [1, 3]) c.fillRect((band * w) / 5, 0, w / 5, h);
  c.fillStyle = 'rgba(80,32,16,.23)';
  c.fillRect(0, 0, 34, h);
  c.fillRect(w - 23, 0, 23, h);
  c.setLineDash([5, 3]);
  function hem(x: number, length: number, width: number) {
    c.fillStyle = 'rgba(63,20,4,.16)';
    c.fillRect(x - width, 0, 2 * width, length);
    c.fillStyle = 'rgba(62,21,2,.38)';
    c.fillRect(x - 1, 0, 2, length);
    for (const offset of [-width + 2, width - 2]) {
      c.beginPath();
      c.moveTo(x + offset, 0);
      c.lineTo(x + offset, length);
      c.lineWidth = 2.6;
      c.strokeStyle = 'rgba(80,32,0,.52)';
      c.stroke();
      c.lineWidth = 1.5;
      c.strokeStyle = 'rgba(255,241,204,.95)';
      c.stroke();
    }
  }
  for (let i = 1; i < 5; i++) hem((w * i) / 5, h, 6);
  hem(18, h, 14);
  hem(w - 12, h, 10);
  c.rotate(-PI / 2);
  for (const u of [0.3, 0.7]) hem(-u * h, w, 7);
  const image = c.getImageData(0, 0, w, h);
  const random = randomSource(651);
  for (let i = 0; i < w * h; i++) {
    const yarn = (i % 16 === 0 || Math.floor(i / w) % 16 === 0 ? -15 : 0) + (random() - 0.5) * 27;
    for (let j = i * 4; j < i * 4 + 3; j++) image.data[j] += yarn;
  }
  c.putImageData(image, 0, 0);
  const map = new T.CanvasTexture(fabric);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new T.MeshStandardMaterial({
    map,
    roughness: 0.86,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.13,
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `// Very little light gets into the middle of the sleeve.
       if (!gl_FrontFacing) {
         float depth = min(vMapUv.x, 1. - vMapUv.x);
         outgoingLight *= mix(.44, .075, smoothstep(0., .23, depth));
       }
       #include <opaque_fragment>`,
    );
  };
  return material;
}

function sleeve(length: number, cloth: T.Material, steps: number, sides: number) {
  const stride = sides + 1;
  const angles = Array.from({ length: stride }, (_, j) => (2 * PI * j) / sides);
  const geometry = new T.BufferGeometry();
  const uv = [],
    indices = [];
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= sides; j++) {
      uv.push(i / steps, j / sides);
      if (i === steps || j === sides) continue;
      const a = i * stride + j,
        b = a + stride;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  for (const key of ['position', 'normal']) {
    const data = new Float32Array((steps + 1) * stride * 3);
    geometry.setAttribute(key, new T.BufferAttribute(data, 3).setUsage(T.DynamicDrawUsage));
  }
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), length + mouth);
  const mesh = new T.Mesh(geometry, cloth);
  mesh.receiveShadow = true;
  return { mesh, steps, sides, stride, angles };
}

type Sleeve = ReturnType<typeof sleeve>;

// A loggia can start just beyond the lip. Reserve the sleeve radius and
// limit the down-course component of the wind before a gust reaches a pier.
function crosswind(solids: Solid[], pivot: T.Vector3, length: number) {
  const d = -pivot.z;
  let factor = 1;
  // Yaw contributes at most .37 times the length. The lateral flutter
  // increases linearly along the sleeve from zero to a slope of .36.
  const travel = 0.37 * length + 0.2 * (length - reach);
  for (const s of solids) {
    const start = Math.max(0, d - s.d),
      end = Math.min(s.depth, d + travel + 0.25 - s.d);
    if (end < start) continue;
    const dx = s.dx ?? 0,
      dy = s.dy ?? 0;
    if (s.x + s.width / 2 + Math.max(dx * start, dx * end) < pivot.x + 0.1) continue;
    if (s.x - s.width / 2 + Math.min(dx * start, dx * end) > pivot.x + length + 0.22) continue;
    if (s.y + Math.max(dy * start, dy * end) < pivot.y - 0.85) continue;
    if (s.y - s.height + Math.min(dy * start, dy * end) > pivot.y + 0.22) continue;
    factor = Math.min(factor, Math.max(0, (s.d - d - 0.25) / travel));
  }
  return factor;
}

export function windsocks(scene: T.Scene, forms: Forms, solids: Solid[]) {
  const cloth = ripstop(),
    frame = bridle(),
    alloy = new T.MeshStandardMaterial({ color: nickel, roughness: 0.37, metalness: 0.47 });
  const socks: { mount: T.Mesh; near: Sleeve; far: Sleeve; length: number; wind?: number }[] = [];
  function streamer(x: number, y: number, d: number, length: number) {
    mast(forms, x, y, d);
    solids.push({ x, y: y + pivot + 0.156, d: d - 0.06, width: 0.12, depth: 0.12, height: pivot + 0.22 });
    const mount = new T.Mesh(frame, alloy);
    const near = sleeve(length, cloth, 52, 32),
      far = sleeve(length, cloth, 14, 10);
    mount.position.set(x, y + pivot, -d);
    mount.receiveShadow = true;
    mount.add(near.mesh, far.mesh);
    socks.push({ mount, near, far, length });
    scene.add(mount);
  }

  const centre = new T.Vector3(),
    tangent = new T.Vector3(),
    up = new T.Vector3(),
    side = new T.Vector3(),
    point = new T.Vector3();
  function update(time: number, d: number) {
    for (const sock of socks) {
      const { mount, near, far, length } = sock;
      const distance = Math.abs(mount.position.z + d);
      mount.visible = distance < 150;
      if (!mount.visible) continue;
      // The entire sleeve is only a few pixels across at the next roof.
      near.mesh.visible = distance < 24;
      far.mesh.visible = !near.mesh.visible;
      const { mesh, steps, sides, stride, angles } = near.mesh.visible ? near : far;
      const { geometry } = mesh;
      // The neighbouring buildings are populated after the markers.
      const wind = (sock.wind ??= crosswind(solids, mount.position, length));
      const gust = 1.22 * time + 0.19 * mount.position.z;
      const wave = time * 6.3 + 0.7 * sin(gust) + mount.position.z;
      mount.rotation.y = wind * (0.235 + 0.091 * sin(gust) + 0.043 * sin(gust * 1.73));
      const { position, normal } = geometry.attributes;
      centre.set(reach, 0, 0);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        // Integrate unit tangents, so gusts lift a slack sleeve without
        // stretching it. The faster flutter travels out to the free hem.
        const lift = wave - 6.8 * u;
        const ripple = 13.7 * time - 12 * u + gust;
        const sag = (0.29 - 0.12 * cos(gust - 0.59 * u)) * Math.sqrt(u);
        const bend = u * (0.15 * sin(lift) + 0.079 * sin(ripple));
        const sway = wind * u * (0.26 * cos(lift) + 0.1 * sin(0.83 * ripple));
        tangent.set(1, bend - sag, sway).normalize();
        if (i) centre.addScaledVector(tangent, (length - reach) / steps);
        side.set(-tangent.z, 0, tangent.x).normalize();
        up.crossVectors(side, tangent);
        const radius = mouth - 0.097 * u + (i === steps ? 0.002 : 0);
        const oval = u * (0.11 * sin(lift) + 0.055 * cos(ripple));
        const twist = 0.12 * u * cos(lift);
        const gather = 0.032 * sin(PI * u) * (1 - u);
        for (let j = 0; j <= sides; j++) {
          const a = angles[j] + twist;
          const fold = 0.043 * sin(4 * a + lift) + 0.025 * cos(7 * a - ripple);
          const r = radius * (1 + u * fold + gather * sin(9 * a + 3 * u));
          point
            .copy(centre)
            .addScaledVector(up, r * cos(a) * (1 + oval))
            .addScaledVector(side, r * sin(a) * (1 - oval));
          position.setXYZ(i * stride + j, point.x, point.y, point.z);
        }
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      // Join the lighting across the two coincident edges of the UV unwrap.
      for (let k = 0; k < position.count; k += stride) {
        point
          .fromBufferAttribute(normal, k)
          .add(up.fromBufferAttribute(normal, k + sides))
          .normalize();
        normal.setXYZ(k, point.x, point.y, point.z);
        normal.setXYZ(k + sides, point.x, point.y, point.z);
      }
    }
  }
  return { streamer, update };
}
