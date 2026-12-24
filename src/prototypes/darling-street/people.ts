import * as THREE from 'three';
import { Frame, Mesher, type V3 } from './mesher';


type Part = THREE.Mesh;

/** Turns an outline of radii and heights round an upright line, shaded as one smooth surface. `deep` is how far it goes back for each metre across. */
function lathe(m: Mesher, line: [r: number, y: number][], c: string, deep = 1, sides = 24, ripple = 0) {
  const at = ([r, y]: [number, number], i: number): V3 => { const a = (i / sides) * Math.PI * 2; return [Math.sin(a) * r, y + Math.sin(a * 5) * ripple * r, Math.cos(a) * r * deep]; };
  const lean = line.map((_, k): [number, number] => {
    const [r0, y0] = line[Math.max(0, k - 1)], [r1, y1] = line[Math.min(line.length - 1, k + 1)], l = Math.hypot(r1 - r0, y1 - y0) || 1;
    return [(y1 - y0) / l, (r0 - r1) / l];
  });
  const out = ([n, y]: [number, number], i: number): V3 => { const a = (i / sides) * Math.PI * 2; return [Math.sin(a) * n, y, Math.cos(a) * n]; };
  for (let k = 0; k + 1 < line.length; k++) for (let i = 0; i < sides; i++)
    m.poly([at(line[k], i), at(line[k], i + 1), at(line[k + 1], i + 1), at(line[k + 1], i)], c, undefined, [0, 0, 1, 0, 1, 1, 0, 1], [out(lean[k], i), out(lean[k], i + 1), out(lean[k + 1], i + 1), out(lean[k + 1], i)]);
}

/** A painter out for a walk: straw hat, blue smock, satchel, and a brush in one hand. */
export class Painter {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private head: Part;
  private arms: [Part, Part];
  private legs: [Part, Part];
  private phase = 0;
  private stride = 0;

  constructor(mat: THREE.Material) {
    const part = (draw: (m: Mesher) => void, at: V3, parent: THREE.Object3D): Part => {
      const m = new Mesher();
      draw(m);
      const mesh = new THREE.Mesh(m.geometry(), mat);
      mesh.position.set(...at);
      mesh.frustumCulled = false;
      parent.add(mesh);
      return mesh;
    };
    const smock = '#5f83ad', skin = '#f0c3a0', straw = '#e6c878', hair = '#6b4433';
    this.root.add(this.body);
    part((m) => {
      // Smock: a bell that flares at the hem. Facing is +z.
      lathe(m, [[0.238, 0.36], [0.2, 0.5], [0.155, 0.72], [0.12, 0.86]], smock, 0.83, 20);
      m.blob([0, 0.86, 0], [0.135, 0.055, 0.115], '#d8574a', 1, 0, 16); // scarf
      m.rod([0.05, 0.86, 0.1], [0.09, 0.7, 0.16], 0.035, 0.05, '#d8574a', 6);
      m.box(new Frame(0, 0, 0, 1, 0), -0.27, 0.4, -0.13, -0.17, 0.62, 0.13, '#a9714a'); // satchel
      m.rod([-0.2, 0.6, 0], [0.12, 0.85, 0.05], 0.016, 0.016, '#8d5b3c', 4);
      m.rod([-0.18, 0.62, -0.17], [0.2, 0.9, -0.17], 0.045, 0.045, '#f7f1e0', 8); // rolled paper
      m.rod([0.0, 0.75, -0.17], [0.02, 0.765, -0.17], 0.052, 0.052, '#d8574a', 8);
    }, [0, 0, 0], this.body);
    this.head = part((m) => {
      m.blob([0, 0.16, 0], [0.168, 0.172, 0.16], skin, 1, 0, 24);
      m.blob([0, 0.168, -0.034], [0.18, 0.176, 0.152], hair, 3, 0, 22);
      m.blob([0.128, 0.055, -0.05], [0.058, 0.11, 0.06], hair, 4, 0, 12);
      m.blob([-0.128, 0.055, -0.05], [0.058, 0.11, 0.06], hair, 5, 0, 12);
      for (const s of [-1, 1]) {
        m.blob([s * 0.062, 0.165, 0.151], [0.017, 0.026, 0.012], '#33282b', 1, 0, 6);
        m.blob([s * 0.1, 0.112, 0.128], [0.03, 0.02, 0.015], '#eb9a86', 1, 0, 6);
      }
      m.blob([0, 0.13, 0.163], [0.018, 0.015, 0.016], '#e8ab88', 1, 0, 6);
      m.rod([-0.024, 0.088, 0.152], [0.024, 0.088, 0.152], 0.006, 0.006, '#a8554a', 4);
      // The hat: a brim with a wave in it, lined in shaded straw so there's nothing to see up inside the crown.
      lathe(m, [[0.34, 0.25], [0.27, 0.268], [0.2, 0.281], [0.166, 0.287]], straw, 0.97, 32, 0.03);
      lathe(m, [[0.001, 0.274], [0.172, 0.274], [0.2, 0.275]], '#cda95f', 0.97, 32, 0.03);
      m.rod([0, 0.28, 0], [0, 0.326, 0], 0.17, 0.166, '#d8574a', 24);
      lathe(m, [[0.164, 0.326], [0.156, 0.372], [0.138, 0.402], [0.095, 0.42], [0.04, 0.428], [0.001, 0.43]], straw, 1, 24);
    }, [0, 0.86, 0], this.body);
    const arm = (s: number) => part((m) => {
      m.rod([0, 0, 0], [s * 0.05, -0.27, 0.02], 0.05, 0.062, smock, 7);
      m.blob([s * 0.055, -0.3, 0.025], [0.04, 0.045, 0.04], skin, 1, 0, 7);
      if (s > 0) {
        m.rod([0.055, -0.36, 0.0], [0.055, -0.2, 0.12], 0.009, 0.009, '#b98a5c', 5);
        m.rod([0.055, -0.2, 0.12], [0.055, -0.16, 0.15], 0.014, 0.004, '#3f7fb3', 6);
      }
    }, [s * 0.135, 0.81, 0], this.body);
    this.arms = [arm(-1), arm(1)];
    const leg = (s: number) => part((m) => {
      m.rod([0, 0.02, 0], [0, -0.3, 0], 0.058, 0.05, '#efe2c6', 7);
      m.blob([0, -0.36, 0.03], [0.062, 0.05, 0.1], '#7d4a35', 1, 0, 8);
    }, [s * 0.078, 0.41, 0], this.root);
    this.legs = [leg(-1), leg(1)];
  }

  update(dt: number, speed: number, calm: boolean) {
    this.stride += (Math.min(speed / 3, 1.7) - this.stride) * Math.min(1, dt * 10);
    this.phase += dt * (speed > 0.05 ? 3 + speed * 2.1 : 0);
    const s = Math.sin(this.phase), k = this.stride, t = performance.now() / 1000, breath = calm ? 0 : Math.sin(t * 1.9) * 0.012;
    this.legs[0].rotation.x = s * 0.62 * k;
    this.legs[1].rotation.x = -s * 0.62 * k;
    this.arms[0].rotation.set(-s * 0.55 * k, 0, -0.16 - breath);
    this.arms[1].rotation.set(s * 0.55 * k, 0, 0.16 + breath);
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.035 * k;
    this.body.rotation.set(0.07 * k, s * 0.06 * k, s * 0.03 * k);
    this.body.scale.set(1, 1 + breath * 0.5, 1);
    this.head.rotation.set(-0.05 * k, calm ? 0 : Math.sin(t * 0.43) * 0.24 * (1 - Math.min(1, k)), 0);
  }
  dispose() {
    this.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}

/** A small white terrier with one tan ear, who follows wherever the painter goes. */
export class Dog {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private legs: Part[] = [];
  private tail: Part;
  private head: Part;
  private phase = 0;
  readonly at = new THREE.Vector2();
  private yaw = 0;
  private v = 0;

  constructor(mat: THREE.Material) {
    const part = (draw: (m: Mesher) => void, at: V3, parent: THREE.Object3D): Part => {
      const m = new Mesher();
      draw(m);
      const mesh = new THREE.Mesh(m.geometry(), mat);
      mesh.position.set(...at);
      mesh.frustumCulled = false;
      parent.add(mesh);
      return mesh;
    };
    const fur = '#f6eedd', tan = '#c98d5a';
    this.root.add(this.body);
    part((m) => {
      m.blob([0, 0.26, 0], [0.115, 0.115, 0.22], fur, 4, 0.08, 16, undefined, true);
      m.blob([0.03, 0.31, -0.08], [0.09, 0.075, 0.1], tan, 5, 0.06, 12, undefined, true);
      m.rod([0, 0.3, 0.13], [0, 0.35, 0.19], 0.082, 0.075, '#4f8f8c', 9);
    }, [0, 0, 0], this.body);
    this.head = part((m) => {
      m.blob([0, 0.06, 0.03], [0.098, 0.095, 0.1], fur, 7, 0.05, 16, undefined, true);
      m.blob([0, 0.025, 0.13], [0.052, 0.045, 0.06], fur, 8, 0.03, 12, undefined, true);
      m.blob([0, 0.045, 0.187], [0.02, 0.016, 0.014], '#33282b', 1, 0, 6);
      for (const s of [-1, 1]) {
        m.blob([s * 0.042, 0.08, 0.118], [0.013, 0.016, 0.01], '#33282b', 1, 0, 6);
        m.poly([[s * 0.09, 0.11, 0.02], [s * 0.03, 0.14, 0.02], [s * 0.095, 0.2, 0.03]], s > 0 ? tan : fur);
        m.poly([[s * 0.09, 0.11, 0.02], [s * 0.095, 0.2, 0.03], [s * 0.06, 0.12, -0.03]], s > 0 ? tan : fur);
      }
    }, [0, 0.35, 0.18], this.body);
    this.tail = part((m) => m.rod([0, 0, 0], [0, 0.15, -0.07], 0.028, 0.016, fur, 6), [0, 0.31, -0.2], this.body);
    for (const [x, z] of [[-0.06, 0.13], [0.06, 0.13], [-0.06, -0.13], [0.06, -0.13]]) this.legs.push(part((m) => { m.rod([0, 0, 0], [0, -0.17, 0], 0.032, 0.028, fur, 6); m.blob([0, -0.175, 0.012], [0.034, 0.024, 0.042], fur, 1, 0, 6); }, [x, 0.2, z], this.root));
  }

  place(x: number, z: number, yaw: number) {
    this.at.set(x, z);
    this.yaw = yaw;
    this.v = 0;
  }
  /** Trot after a point just behind the painter's heel. */
  update(dt: number, tx: number, tz: number, faceX: number, faceZ: number, ground: (x: number, z: number) => number, calm: boolean) {
    const dx = tx - this.at.x, dz = tz - this.at.y, d = Math.hypot(dx, dz);
    if (d > 9) this.place(tx, tz, this.yaw);
    const want = d > 0.35 ? Math.min(7.4, (d - 0.25) * 3.6) : 0;
    this.v += (want - this.v) * Math.min(1, dt * 7);
    if (d > 0.02) { this.at.x += (dx / d) * Math.min(this.v * dt, d); this.at.y += (dz / d) * Math.min(this.v * dt, d); }
    const aim = this.v > 0.25 ? Math.atan2(dx, dz) : Math.atan2(faceX - this.at.x, faceZ - this.at.y);
    let q = aim - this.yaw;
    q = Math.atan2(Math.sin(q), Math.cos(q));
    this.yaw += q * Math.min(1, dt * (this.v > 0.25 ? 9 : 3));
    this.phase += dt * this.v * 5.4;
    const k = Math.min(1, this.v / 2), t = performance.now() / 1000;
    this.legs.forEach((l, i) => (l.rotation.x = Math.sin(this.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.72 * k));
    this.body.position.y = Math.abs(Math.sin(this.phase)) * 0.03 * k;
    this.tail.rotation.z = calm ? 0 : Math.sin(t * 13) * 0.5;
    this.head.rotation.set(k > 0.2 ? 0 : -0.3, 0, calm ? 0 : Math.sin(t * 0.7) * 0.16 * (1 - k));
    this.root.position.set(this.at.x, ground(this.at.x, this.at.y), this.at.y);
    this.root.rotation.y = this.yaw;
  }
  dispose() {
    this.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}

/** Lorikeets on the wires and ibises working the bins. They leave if you hurry them. */
export class Birds {
  readonly root = new THREE.Group();
  private list: { g: THREE.Group; body: Part; wings: [Part, Part]; ibis: boolean; home: THREE.Vector3; yaw: number; t: number; fly: number; seed: number }[] = [];

  constructor(mat: THREE.Material, spots: { p: V3; ibis: boolean; yaw: number }[]) {
    const geo = (draw: (m: Mesher) => void) => { const m = new Mesher(); draw(m); return m.geometry(); };
    const ibis = geo((m) => {
      m.blob([0, 0.42, 0], [0.12, 0.13, 0.23], '#f4eee0', 2, 0.05, 9);
      m.blob([0, 0.41, -0.22], [0.06, 0.05, 0.09], '#3d3a40', 2, 0.1, 7);
      m.rod([0, 0.48, 0.16], [0, 0.68, 0.24], 0.04, 0.032, '#3d3a40', 7);
      m.blob([0, 0.7, 0.26], [0.045, 0.045, 0.055], '#3d3a40', 1, 0, 8);
      m.rod([0, 0.7, 0.3], [0, 0.65, 0.42], 0.016, 0.012, '#3d3a40', 5);
      m.rod([0, 0.65, 0.42], [0, 0.55, 0.49], 0.012, 0.006, '#3d3a40', 5);
      for (const s of [-0.05, 0.05]) m.rod([s, 0.32, 0], [s, 0, 0.02], 0.012, 0.012, '#8a4f44', 4);
    });
    const lori = geo((m) => {
      m.blob([0, 0.13, 0], [0.055, 0.09, 0.06], '#5fa552', 2, 0, 8);
      m.blob([0, 0.12, 0.03], [0.045, 0.06, 0.045], '#e5743a', 2, 0, 7);
      m.blob([0, 0.24, 0.015], [0.045, 0.045, 0.048], '#3f64b0', 2, 0, 8);
      m.blob([0, 0.235, 0.064], [0.013, 0.018, 0.018], '#e0452f', 2, 0, 5);
      m.rod([0, 0.06, -0.02], [0, -0.1, -0.05], 0.03, 0.012, '#6db35a', 5);
    });
    const wing = (c: string, l: number, w: number, s: number) => geo((m) => { m.poly([[0, 0, w / 2], [s * l * 0.6, 0.01, w * 0.6], [s * l, 0, 0], [s * l * 0.6, 0, -w * 0.5], [0, 0, -w / 2]], c); });
    const w = { i: [wing('#f4eee0', 0.5, 0.26, -1), wing('#f4eee0', 0.5, 0.26, 1)], l: [wing('#4c9a55', 0.17, 0.11, -1), wing('#4c9a55', 0.17, 0.11, 1)] };
    spots.forEach((s, i) => {
      const g = new THREE.Group(), mk = (q: THREE.BufferGeometry, y: number) => { const o = new THREE.Mesh(q, mat); o.position.y = y; g.add(o); return o; };
      const body = mk(s.ibis ? ibis : lori, 0), k = s.ibis ? w.i : w.l, y = s.ibis ? 0.48 : 0.17;
      this.list.push({ g, body, wings: [mk(k[0], y), mk(k[1], y)], ibis: s.ibis, home: new THREE.Vector3(...s.p), yaw: s.yaw, t: 0, fly: 0, seed: i * 1.7 });
      g.position.set(...s.p);
      g.rotation.y = s.yaw;
      this.root.add(g);
    });
  }
  update(dt: number, x: number, z: number, calm: boolean) {
    const now = performance.now() / 1000;
    for (const b of this.list) {
      const near = Math.hypot(b.home.x - x, b.home.z - z);
      if (!b.fly && b.ibis && near < 2.6) { b.fly = 1; b.t = 0; b.yaw = Math.atan2(b.home.x - x, b.home.z - z); }
      if (b.fly) {
        // Up in an arc, away, and quietly back again once you've gone.
        b.t += dt;
        const out = Math.min(b.t / 2.6, 1), far = 26 * out;
        b.g.visible = out < 1;
        b.g.position.set(b.home.x + Math.sin(b.yaw) * far, b.home.y + 11 * Math.sin(out * 1.5), b.home.z + Math.cos(b.yaw) * far);
        if (out >= 1 && b.t > 12 && near > 14) { b.fly = 0; b.g.visible = true; b.g.position.copy(b.home); }
      }
      const flap = b.fly ? Math.sin(now * 17 + b.seed) * 0.9 : 0;
      b.wings[0].rotation.z = b.fly ? -flap : 1.35;
      b.wings[1].rotation.z = b.fly ? flap : -1.35;
      const peck = !calm && !b.fly ? Math.max(0, Math.sin(now * 0.9 + b.seed * 3)) ** 6 : 0;
      b.g.rotation.set(b.ibis ? peck * 0.62 : peck * 0.3, b.yaw + (calm || b.fly ? 0 : Math.sin(now * 0.31 + b.seed) * 0.5), 0, 'YXZ');
    }
  }
  dispose() {
    this.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}

