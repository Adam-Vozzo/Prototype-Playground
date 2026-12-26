import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { hunter } from './hunter';
import { zofia } from './zofia';
import { clerk } from './clerk';
import url from './passenger.glb?url';

type Mode = 'idle' | 'neutral' | 'ride' | 'aim' | 'dead';
async function passenger(second: boolean) {
  const root = (await new GLTFLoader().loadAsync(url)).scene;
  const cape = root.getObjectByName(second ? 'Lodestar' : 'Oilskin')!,
    feet = ['StepL', 'StepR'].map((name) => root.getObjectByName(name)!);
  root.getObjectByName(second ? 'Oilskin' : 'Lodestar')!.visible = false;
  const bonnet = cape.getObjectByName(second ? 'Monocular' : 'Bonnet') as T.Mesh;
  const hood = new T.Group();
  cape.add(hood);
  hood.position.set(0, 1.37, -0.04);
  for (const piece of [...cape.children]) {
    if (piece === bonnet || /^(Rain_brim|Rain brim|Filter)/.test(piece.name)) hood.attach(piece);
  }
  const original = bonnet.material as T.MeshStandardMaterial;
  const diffuse = new T.MeshLambertMaterial({
    map: original.map,
    emissiveMap: original.map,
    emissive: new T.Color().setScalar(0.19),
  });
  const lenses = diffuse.clone();
  lenses.emissive.setScalar(0.38);
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.material = o === bonnet ? lenses : diffuse;
  });
  original.dispose();
  if (second) root.scale.set(1.09, 0.92, 1.02);
  return {
    root,
    pose(t: number, walk: number, mode: Mode) {
      const phase = t * (second ? 6.6 : 7.4);
      const step = Math.sin(phase) * walk;
      const rest = mode === 'neutral' ? 0 : 1 - walk;
      const weight = second ? -0.024 : 0.032;
      const breath = Math.sin(t * 2.1) * rest;
      hood.rotation.set(0.031 * breath + 0.051 * walk, 0.12 * rest * Math.sin(t * 0.86), weight * 2);
      cape.rotation.set(-0.055 * walk, step * 0.049, 0.031 * step + weight * rest);
      cape.position.y = 0.022 * Math.abs(step) + 0.005 * breath;
      feet.forEach((foot, i) => {
        const dir = i === 0 ? 1 : -1;
        // The sole spans z=-15 to +7 cm at y=-57 cm in StepL/StepR.
        // Pitch before yaw so the lowest point rolls from heel to toe.
        const pitch = 0.37 * step * dir;
        foot.rotation.set(pitch, 0.12 * dir, 0, 'YXZ');
        foot.position.z = dir * rest * weight * 1.6;
        const contact = Math.sin(pitch) * (pitch < 0 ? -0.15 : 0.07);
        const lift = 0.049 * walk * Math.max(0, dir * Math.cos(phase));
        foot.position.y = 0.57 * Math.cos(pitch) + contact + lift;
      });
    },
  };
}

// Ticket punches salvaged from the gates. Front lens dilates just before firing.
function inspector() {
  const root = new T.Group(),
    hull = new T.Group();
  root.add(hull);
  const surface = document.createElement('canvas');
  surface.width = 256;
  surface.height = 128;
  const ctx = surface.getContext('2d')!;
  let seed = 299;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const wash = ctx.createLinearGradient(0, 0, 0, 128);
  wash.addColorStop(0, '#fffaee');
  wash.addColorStop(0.52, '#dbdcd4');
  wash.addColorStop(0.56, '#a9ada6');
  wash.addColorStop(1, '#837761');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 16000; i++) {
    ctx.fillStyle = i % 2 ? '#ffedd33d' : '#20190d4a';
    ctx.fillRect(rand() * 256, rand() * 128, i % 39 ? 1 : 9, 1);
  }
  for (let i = 0; i < 256; i += 64) {
    ctx.fillStyle = '#130e0b';
    ctx.fillRect(i, 0, 2, 128);
    for (let j = 6; j < 128; j += 24) {
      ctx.fillRect(i + 5, j, 3, 3);
      ctx.fillStyle = '#fff';
      ctx.fillRect(i + 5, j, 2, 1);
      ctx.fillStyle = '#130e0b';
    }
  }
  ctx.fillRect(0, 94, 256, 15);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('M K   /   04      +     380 V', 50, 106);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = '#685142';
    ctx.fillRect(x + 7, 24, 10, 5);
    ctx.fillStyle = '#ffe7b7';
    ctx.fillRect(x + 7, 29, 10, 1);
  }
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  const metal = (color: number) =>
    new T.MeshLambertMaterial({
      color,
      map,
      emissive: color,
      emissiveMap: map,
      emissiveIntensity: 0.2,
    });
  const brass = metal(0xedac53),
    iron = metal(0x3e4249),
    enamel = metal(0x38747a),
    copper = metal(0xb44c33),
    cream = metal(0xe0d6b6),
    eye = new T.MeshBasicMaterial({ color: 0xe79338 });
  function fit(parent: T.Group, g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) {
    const obj = new T.Mesh(g, m);
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  const dome = (a: number, b: number, h: number) => new T.CylinderGeometry(a, b, h, 20);
  const turn = (points: number[][]) =>
    new T.LatheGeometry(
      points.map(([r, y]) => new T.Vector2(r, y)),
      32,
    );
  // Riveted enamel casing with a radial exhaust grille over the back.
  fit(
    hull,
    turn([
      [0, -0.263],
      [0.111, -0.261],
      [0.186, -0.223],
      [0.235, -0.162],
      [0.265, -0.088],
      [0.286, 0.033],
      [0.28, 0.113],
      [0.248, 0.17],
      [0.203, 0.21],
      [0.09, 0.237],
      [0, 0.242],
    ]),
    enamel,
    0,
    0,
    0,
  );
  fit(
    hull,
    turn([
      [0, 0.136],
      [0.292, 0.137],
      [0.296, 0.154],
      [0.276, 0.19],
      [0.24, 0.227],
      [0.18, 0.26],
      [0.116, 0.274],
      [0, 0.276],
    ]),
    cream,
    0,
    0,
    0,
  );
  fit(hull, dome(0.297, 0.303, 0.026), brass, 0, 0.142, 0);
  fit(hull, dome(0.233, 0.223, 0.022), brass, 0, -0.183, 0);
  fit(hull, dome(0.112, 0.148, 0.032), iron, 0, 0.275, 0);
  fit(hull, dome(0.077, 0.099, 0.024), brass, 0, 0.302, 0);
  const ring = (r: number, d: number) => new T.TorusGeometry(r, d, 7, 32);
  fit(hull, ring(0.111, 0.015), brass, 0, 0, 0.256);
  fit(hull, dome(0.105, 0.105, 0.04), iron, 0, 0, 0.273).rotation.x = Math.PI / 2;
  for (let i = -2; i <= 2; i++)
    fit(hull, new T.BoxGeometry(0.165 - 0.011 * i * i, 0.011, 0.026), cream, 0, 0.032 * i, 0.301);
  // Raise the sight above the barrel. A recessed bezel leaves room for dilation.
  fit(hull, dome(0.065, 0.057, 0.25), iron, 0, -0.191, -0.217).rotation.x = Math.PI / 2;
  fit(hull, dome(0.065, 0.063, 0.06), brass, 0, -0.191, -0.353).rotation.x = Math.PI / 2;
  fit(hull, dome(0.04, 0.04, 0.021), iron, 0, -0.191, -0.383).rotation.x = Math.PI / 2;
  fit(hull, ring(0.153, 0.026), iron, 0, 0.048, -0.257);
  fit(hull, ring(0.14, 0.027), brass, 0, 0.048, -0.279);
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    fit(
      hull,
      new T.SphereGeometry(0.009, 8, 5),
      cream,
      Math.sin(a) * 0.144,
      0.048 + Math.cos(a) * 0.144,
      -0.305,
    );
  }
  const lens = fit(hull, new T.SphereGeometry(0.115, 24, 16), eye, 0, 0.048, -0.297);
  // Punched aperture and etched range scale survive the inspector's red warning flash.
  const aperture = new T.Group();
  hull.add(aperture);
  aperture.position.copy(lens.position);
  fit(aperture, new T.TorusGeometry(0.081, 0.006, 6, 28), iron, 0, 0, -0.082);
  fit(aperture, new T.TorusGeometry(0.047, 0.008, 6, 28), brass, 0, 0, -0.105);
  fit(aperture, new T.SphereGeometry(0.041, 18, 8), iron, 0, 0, -0.109).scale.z = 0.45;
  fit(
    aperture,
    new T.SphereGeometry(0.014, 10, 8),
    new T.MeshBasicMaterial({ color: 0xfff3c8 }),
    0.017,
    0.02,
    -0.12,
  );
  // Both ends of each conductor are socketed on the rotating assembly.
  const wings = [-1, 1].map((s) => {
    const vane = new T.Group();
    hull.add(vane);
    vane.position.set(0.249 * s, 0.032, 0);
    fit(vane, dome(0.082, 0.082, 0.327), iron, 0.029 * s, 0, 0).rotation.x = Math.PI / 2;
    fit(vane, dome(0.068, 0.068, 0.043), brass, 0.029 * s, 0, -0.164).rotation.x = Math.PI / 2;
    fit(vane, dome(0.04, 0.04, 0.022), copper, 0.029 * s, 0, -0.193).rotation.x = Math.PI / 2;
    fit(vane, new T.BoxGeometry(0.211, 0.085, 0.1), brass, 0.094 * s, 0, 0);
    const x = 0.175 * s;
    fit(
      vane,
      turn([
        [0, -0.25],
        [0.056, -0.25],
        [0.069, -0.183],
        [0.075, -0.03],
        [0.102, 0.042],
        [0.1, 0.106],
        [0.084, 0.135],
        [0.046, 0.16],
        [0, 0.16],
      ]),
      iron,
      x,
      0,
      0,
    );
    fit(
      vane,
      turn([
        [0, 0.067],
        [0.123, 0.067],
        [0.126, 0.097],
        [0.1, 0.148],
        [0.062, 0.175],
        [0, 0.178],
      ]),
      enamel,
      x,
      0,
      0,
    );
    fit(vane, dome(0.122, 0.126, 0.023), brass, x, 0.071, 0);
    fit(vane, dome(0.099, 0.088, 0.052), copper, x, 0.021, 0);
    for (const [y, r, h] of [
      [-0.033, 0.121, 0.046],
      [-0.093, 0.104, 0.036],
      [-0.142, 0.086, 0.026],
    ]) {
      fit(vane, dome(r, 0.071, h), cream, x, y, 0);
      fit(vane, dome(r + 0.001, r, 0.009), brass, x, y + h * 0.5, 0);
    }
    fit(vane, dome(0.072, 0.079, 0.027), brass, x, -0.211, 0);
    fit(vane, dome(0.046, 0.073, 0.05), eye, x, -0.254, 0);
    const cord = new T.CatmullRomCurve3([
      new T.Vector3(0.012 * s, -0.008, 0.047),
      new T.Vector3(0.043 * s, -0.248, 0.138),
      new T.Vector3(0.127 * s, -0.24, 0.103),
      new T.Vector3(x, -0.19, 0.012),
    ]);
    fit(vane, new T.TubeGeometry(cord, 20, 0.013, 7), copper, 0, 0, 0);
    return vane;
  });
  // Batch fixed fittings at each hinge. The lens, pupil and conductors
  // stay subject to their own parent transforms during the warning cue.
  for (const group of [hull, aperture, ...wings]) {
    const buckets = new Map<T.Material, T.BufferGeometry[]>();
    for (const part of [...group.children]) {
      if (!(part instanceof T.Mesh) || part === lens) continue;
      part.updateMatrix();
      const list = buckets.get(part.material) ?? [];
      list.push(part.geometry.applyMatrix4(part.matrix));
      buckets.set(part.material, list);
      group.remove(part);
    }
    for (const [material, parts] of buckets) {
      group.add(new T.Mesh(mergeGeometries(parts), material));
      parts.forEach((g) => g.dispose());
    }
  }
  return {
    root,
    pose(t: number, walk: number, mode: Mode) {
      const off = mode === 'dead',
        fire = mode === 'aim';
      hull.position.y = off ? 0.31 : 1.32 + 0.054 * Math.sin(t * 3);
      hull.rotation.set(off ? -1.19 : -0.13 * walk, 0, off ? 0.68 : 0.08 * Math.cos(t * 2));
      lens.scale.setScalar(fire ? 1.13 : 1);
      aperture.scale.copy(lens.scale);
      aperture.visible = !off;
      eye.color.setHex(off ? 0x140908 : fire ? 0xff2512 : 0xffb84a);
      wings.forEach(
        (v, i) => (v.rotation.z = (i ? 1 : -1) * (fire ? 1.18 : 0.22 + 0.06 * Math.sin(4 * t + i))),
      );
    },
  };
}
export async function loadActor(role: 'hunter' | 'broker' | 'mark' | 'guard' | 'civilian' | 'traveller') {
  switch (role) {
    case 'hunter':
      return hunter();
    case 'broker':
      return clerk();
    case 'mark':
      return zofia();
    case 'guard':
      return inspector();
    default:
      return passenger(role === 'traveller');
  }
}
