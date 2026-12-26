import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A painted station blind with ticket punches down both ends.
function board(name: string, i: number) {
  const panel = document.createElement('canvas');
  panel.width = 896;
  panel.height = 160;
  const g = panel.getContext('2d')!;
  g.fillStyle = '#18213a';
  g.fillRect(0, 0, 896, 160);
  g.fillStyle = '#efddaf';
  g.fillRect(53, 14, 128, 132);
  g.strokeStyle = '#e5ca92';
  g.lineWidth = 4;
  g.strokeRect(9, 9, 878, 142);
  g.lineWidth = 2;
  g.strokeRect(16, 16, 864, 128);
  for (let h = 0; h < 6; h++)
    for (const x of [34, 862]) {
      g.beginPath();
      g.arc(x, 31 + 19 * h, 4, 0, 2 * Math.PI);
      g.fill();
    }
  g.textAlign = 'center';
  g.fillStyle = '#14223a';
  g.font = 'bold 92px serif';
  g.fillText('0' + (i + 1), 117, 111);
  g.fillStyle = '#fff0c8';
  g.font = '900 100px sans-serif';
  g.fillText(name.toUpperCase(), 509, 115, 612);
  for (let p = 0; p < 2500; p++) {
    g.fillStyle = p % 2 ? '#11090042' : '#d5d0c327';
    g.fillRect((p * 739) % 896, (p * 43 + Math.cos(p) * 9) % 160, p % 18 === 0 ? 7 : 2, 2);
  }
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}

// The viaduct carries three signal wickets. A mechanical blade on each post
// latches upright when the ticket is punched. It stays up on the return trip.
export function makeGates(scene: T.Scene) {
  const track = new T.Group();
  scene.add(track);
  const v = new T.Vector3();
  const stops = ['Bobrek', 'Szombierki', 'Rozbark'];
  const enamel = 0x24385a,
    ink = 0x121932,
    brass = 0xc79a4f,
    bone = 0xf1e2bf;
  // Rain-streaked paint. Keep the lenses separate so grime never obscures the signal.
  const streaks = document.createElement('canvas');
  streaks.width = 128;
  streaks.height = 256;
  const g = streaks.getContext('2d')!;
  g.fillStyle = '#f5f4f7';
  g.fillRect(0, 0, 128, 256);
  let seed = 283;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2200; i++) {
    g.fillStyle = i % 6 ? '#231e2829' : '#59351072';
    g.fillRect(random() * 128, random() * 256, 1 + random() * 1.4, i % 7 ? 1 : random() * 16);
  }
  const plate = new T.MeshBasicMaterial({ vertexColors: true, map: new T.CanvasTexture(streaks) });
  const parts: T.BufferGeometry[] = [];
  // The arch and both blades share their geometry across all three crossings.
  // Apply fixed skylight to the small facets while batching the pressings.
  function part(shape: T.BufferGeometry, c: number, x: number, y: number, z: number) {
    const n = shape.attributes.normal,
      colors = new Float32Array(n.count * 3),
      base = new T.Color(c);
    for (let i = 0; i < n.count; i++) {
      const k = 0.48 + 0.38 * Math.abs(n.getZ(i)) + 0.39 * n.getY(i) - 0.13 * n.getX(i);
      const value =
        k * (0.61 + 0.39 * T.MathUtils.smoothstep(y + shape.attributes.position.getY(i), 0, 4));
      colors[3 * i] = base.r * value;
      colors[3 * i + 1] = base.g * value;
      colors[3 * i + 2] = base.b * value;
    }
    shape.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(shape.translate(x, y, z));
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    part(new T.BoxGeometry(w, h, d), c, x, y, z);
  }
  function batch() {
    const combined = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    parts.length = 0;
    return combined;
  }
  // A deep horseshoe lintel, fluted posts and sprung feet. The jambs stand
  // strictly outside the original detection radius in the road's own frame.
  for (const side of [-1, 1]) {
    const x = side * 4.48;
    box(ink, x, 0.034, 0, 1.25, 0.14, 1.29);
    box(ink, x, 2.17, 0, 0.81, 4.81, 0.79);
    for (const face of [-1, 1]) {
      box(brass, x, 2.24, 0.4 * face, 0.64, 4.44, 0.08);
      box(enamel, x, 2.29, 0.45 * face, 0.53, 4.39, 0.09);
      for (let j = -1; j < 2; j++)
        box(bone, x + j * 0.16, 2.44, 0.51 * face, 0.066, 3.98 - 0.65 * Math.abs(j), 0.069);
    }
    for (const [y, h, w, c] of [
      [0.09, 0.61, 1.08, enamel],
      [0.43, 0.11, 1.04, brass],
      [0.58, 0.19, 0.91, ink],
      [3.02, 0.13, 0.92, brass],
      [4.29, 0.23, 1.01, enamel],
      [4.45, 0.09, 0.97, bone],
    ]) {
      box(c, x, y, 0, w, h, w);
    }
    part(new T.CylinderGeometry(0.34, 0.34, 1.17, 16).rotateX(Math.PI / 2), brass, x, 3.7, 0);
    part(new T.CylinderGeometry(0.27, 0.27, 1.24, 16).rotateX(Math.PI / 2), ink, x, 3.7, 0);
    // Wing spars run up the spring line in three stepped lengths.
    for (let j = 0; j < 3; j++) {
      const w = 2.64 - 0.42 * j;
      box(ink, side * (4.39 - w * 0.5), 4.21 - 0.18 * j, 0, w, 0.167, 0.33);
      box(brass, side * (4.39 - w * 0.5), 4.23 - 0.18 * j, 0, w, 0.06, 0.38);
    }
  }
  function bow(r: number, thickness: number, z: number, c: number) {
    const arc = new T.TorusGeometry(r, thickness, 8, 44, Math.PI);
    arc.scale(1, 0.72, 1);
    part(arc, c, 0, 1.18, z);
  }
  bow(4.37, 0.37, 0, enamel);
  for (const z of [-0.288, 0.288]) {
    bow(4.47, 0.055, z, brass);
    bow(4.13, 0.051, z, bone);
  }
  box(ink, 0, 4.81, 0, 5.37, 1.05, 0.57);
  box(brass, 0, 5.36, 0, 5.56, 0.075, 0.72);
  box(brass, 0, 4.26, 0, 5.53, 0.065, 0.72);
  for (const side of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const w = 1.49 - 0.19 * j;
      box(enamel, side * (2.62 + w / 2), 5.18 - j * 0.19, 0, w, 0.18, 0.39);
      box(bone, side * (2.62 + w / 2), 5.2 - j * 0.19, 0, w, 0.064, 0.4);
    }
  const arch = batch();
  // White cuffs on the signalling arms read from either direction.
  box(ink, 0, 0.68, 0, 0.32, 1.64, 0.122);
  box(bone, 0, 0.73, 0, 0.236, 1.45, 0.147);
  for (const y of [0.52, 1.18]) box(0xb53546, 0, y, 0, 0.25, 0.36, 0.157);
  part(new T.CylinderGeometry(0.18, 0.18, 0.18, 12).rotateX(Math.PI / 2), brass, 0, 0, 0);
  const blade = batch();
  bow(4.01, 0.065, 0, bone);
  for (const side of [-1, 1]) {
    box(bone, side * 4.01, 0.56, 0, 0.118, 1.3, 0.18);
    part(new T.CylinderGeometry(0.11, 0.11, 1.71, 12).rotateX(Math.PI / 2), bone, side * 4.48, 3.7, 0);
    for (const z of [-0.366, 0.366]) box(bone, side * 2.49, 4.81, z, 0.12, 0.85, 0.08);
  }
  const lamps = batch();
  const loops = stops.map((name, i) => {
    const u = [0.14, 0.5, 0.86][i],
      frame = new T.Group();
    track.add(frame);
    frame.position.set(32 * Math.sin(Math.PI * u) + [0.9, -1.8, 1.3][i], u * 10, -25 - u * 180);
    frame.rotation.y = -Math.atan(((32 * Math.PI) / 180) * Math.cos(u * Math.PI));
    frame.add(new T.Mesh(arch, plate));
    const label = board(name, i);
    const arms: T.Mesh[] = [];
    for (const d of [-1, 1]) {
      const face = new T.Mesh(new T.PlaneGeometry(4.78, 0.875), label);
      face.position.set(0, 4.81, d * 0.3);
      face.rotation.y = d < 0 ? Math.PI : 0;
      frame.add(face);
      for (const s of [-1, 1]) {
        const arm = new T.Mesh(blade, plate);
        arm.position.set(s * 4.48, 3.7, d * 0.707);
        frame.add(arm);
        arms.push(arm);
      }
    }
    const light = new T.MeshBasicMaterial({ color: 0xffefb3 });
    frame.add(new T.Mesh(lamps, light));
    return { name, frame, arms, light, taken: false, stamp: -10 };
  });
  const ready = new T.Color(0xffefab),
    flash = new T.Color(0xf4fffd),
    passed = new T.Color(0x41a997);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    get count() {
      return loops.filter((l) => l.taken).length;
    },
    last: '',
    reset(retry: boolean) {
      track.visible = false;
      for (const l of loops) {
        if (!retry) l.taken = false;
        l.stamp = -10;
      }
    },
    hide() {
      track.visible = false;
    },
    update(p: T.Vector3, riding: boolean, time: number) {
      track.visible = true;
      let collected = false;
      for (const l of loops) {
        l.frame.worldToLocal(v.copy(p));
        if (!l.taken && riding && Math.abs(v.z) < 1.25 && Math.hypot(v.x, v.y + 0.95) < 4.1) {
          l.taken = true;
          l.stamp = time;
          collected = true;
          this.last = l.name;
        }
        const t = reduced ? 1 : T.MathUtils.smoothstep(time - l.stamp, 0, 0.32);
        if (l.taken) l.light.color.lerpColors(flash, passed, t);
        else l.light.color.copy(ready);
        for (const arm of l.arms)
          arm.rotation.z = -Math.sign(arm.position.x) * (l.taken ? 1.14 * (1 - t) : 1.14);
      }
      return collected;
    },
  };
}
