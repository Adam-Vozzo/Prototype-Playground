import * as T from 'three';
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
        foot.rotation.y = 0.12 * dir;
        foot.position.y = 0.57 - 0.021 * step * step + 0.049 * walk * Math.max(0, dir * Math.cos(phase));
        foot.rotation.x = 0.37 * step * dir + dir * rest * weight * 3;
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
  ctx.fillStyle = '#c4c0af';
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 16000; i++) {
    ctx.fillStyle = i % 2 ? '#ffedd33d' : '#20190d4a';
    ctx.fillRect(Math.random() * 256, Math.random() * 128, i % 39 ? 1 : 9, 1);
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
    iron = metal(0x45484b),
    cream = metal(0xe0d6b6),
    eye = new T.MeshBasicMaterial({ color: 0xe79338 });
  function fit(parent: T.Group, g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) {
    const obj = new T.Mesh(g, m);
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  const dome = (a: number, b: number, h: number) => new T.CylinderGeometry(a, b, h, 20);
  fit(hull, new T.SphereGeometry(0.305, 24, 16), iron, 0, 0, 0).scale.x = 0.83;
  fit(hull, dome(0.17, 0.315, 0.185), cream, 0, 0.184, 0);
  fit(hull, dome(0.325, 0.325, 0.038), brass, 0, 0.1, 0);
  fit(hull, dome(0.07, 0.07, 0.24), iron, 0, -0.18, -0.27).rotation.x = Math.PI / 2;
  fit(hull, dome(0.055, 0.055, 0.05), brass, 0, -0.18, -0.39).rotation.x = Math.PI / 2;
  fit(hull, new T.TorusGeometry(0.133, 0.032, 10, 24), brass, 0, 0.008, -0.277);
  const lens = fit(hull, new T.SphereGeometry(0.11, 20, 12), eye, 0, 0.008, -0.29);
  // Punched aperture and etched range scale survive the inspector's red warning flash.
  const aperture = new T.Group();
  hull.add(aperture);
  aperture.position.copy(lens.position);
  fit(aperture, new T.TorusGeometry(0.081, 0.005, 6, 28), iron, 0, 0, -0.074);
  fit(aperture, new T.TorusGeometry(0.047, 0.008, 6, 28), brass, 0, 0, -0.101);
  fit(aperture, new T.SphereGeometry(0.041, 18, 8), iron, 0, 0, -0.106).scale.z = 0.45;
  fit(
    aperture,
    new T.SphereGeometry(0.014, 10, 8),
    new T.MeshBasicMaterial({ color: 0xfff3c8 }),
    0.017,
    0.02,
    -0.12,
  );
  fit(hull, dome(0.033, 0.032, 0.019), iron, 0, -0.18, -0.413).rotation.x = Math.PI / 2;
  const wings = [-1, 1].map((s) => {
    const vane = new T.Group();
    hull.add(vane);
    vane.position.set(0.234 * s, 0.05, 0);
    fit(vane, dome(0.086, 0.05, 0.41), iron, 0.124 * s, -0.117, 0);
    for (let i = 0; i < 5; i++)
      fit(vane, dome(0.135 - i * 0.009, 0.09, 0.045), i === 0 ? brass : cream, s * 0.124, -i * 0.056, 0);
    fit(vane, dome(0.041, 0.057, 0.055), eye, 0.124 * s, -0.32, 0);
    const cord = new T.CatmullRomCurve3([
      new T.Vector3(0.11 * s, -0.16, 0),
      new T.Vector3(0.21 * s, -0.46, 0.15),
      new T.Vector3(0.33 * s, -0.19, 0.04),
    ]);
    fit(hull, new T.TubeGeometry(cord, 14, 0.016, 6), iron, 0, 0, 0);
    return vane;
  });
  return {
    root,
    pose(t: number, walk: number, mode: Mode) {
      const off = mode === 'dead',
        fire = mode === 'aim';
      hull.position.y = off ? 0.31 : 1.32 + 0.054 * Math.sin(t * 3);
      hull.rotation.set(off ? -1.19 : -0.13 * walk, 0, off ? 0.68 : 0.08 * Math.cos(t * 2));
      lens.scale.setScalar(fire ? 1.4 : 1);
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
