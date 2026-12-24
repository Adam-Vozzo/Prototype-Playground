import * as T from 'three';
import { Forms, type P } from './forms';
import { halo, turn } from './paint';
import { quayFrames, type Resident } from '../characters/landing';
import type { Walker } from './walk';

export type SiteKind = 'fountain' | 'lamp' | 'post' | 'garden';
export type Visit = { kind: SiteKind; x: number; z: number; actor: Walker; elapsed: number; duration: number };

// Each effect works in a frame with its origin at the prop and +Z toward
// the visitor. Sampled from visit time so a pause also holds every wing beat.
const V = T.Vector3;
const { sin, cos, PI } = Math;
const { smoothstep: ease, lerp, clamp } = T.MathUtils;
const pulse = (t: number, a: number, b: number, c: number, d: number) => ease(t, a, b) * (1 - ease(t, c, d));
const cream = 0xfff5bd,
  gold = 0xffbe52,
  jade = 0x84e9df;

function assembled(draw: (shape: Forms) => void) {
  const object = new T.Group(),
    shape = new Forms();
  draw(shape);
  shape.finish(object);
  return object;
}

function glow(parent: T.Group, color: string) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: halo(color, 'ad', true),
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  parent.add(s);
  return (p: T.Vector3, diameter: number, power = 1) => {
    s.position.copy(p);
    s.scale.setScalar(diameter);
    s.material.opacity = power;
    s.visible = power > 0 && diameter > 0;
  };
}

// One dynamic draw per burst, with no particle timers or transient scene nodes.
function sparks(parent: T.Group, count: number) {
  const motes = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), count);
  motes.frustumCulled = false;
  motes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(motes);
  const m = new T.Matrix4(),
    tint = new T.Color();
  return {
    begin() {
      motes.count = 0;
    },
    add(p: T.Vector3, size: number, color: number, stretch = 1) {
      if (size < 0.001) return;
      m.makeScale(size, size * stretch, size).setPosition(p);
      motes.setMatrixAt(motes.count, m);
      motes.setColorAt(motes.count++, tint.setHex(color));
    },
    end() {
      motes.instanceMatrix.needsUpdate = true;
      if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
    },
  };
}

function winged(parent: T.Group, kind: 'letter' | 'moth' | 'butterfly', tint: number) {
  const letter = kind === 'letter';
  const body = assembled((f) => {
    if (letter) {
      f.box(0, -0.23, 0, 0.78, 0.46, 0.066, 0xf8d59a);
      for (const s of [-1, 1]) {
        const z = s * 0.037;
        for (const side of [-1, 1]) {
          f.bar([side * 0.39, -0.222, z], [0, 0.032, z], 0.012, 0x996258, 0.011, 4);
        }
        f.face(
          [
            [-0.39, 0.228, z],
            [0.39, 0.228, z],
            [0, -0.072, z],
          ],
          0xfff3cd,
        );
        for (const side of [-1, 1]) f.bar([side * 0.39, 0.224, z], [0, -0.065, z], 0.013, 0xab7959, 0.012, 4);
        f.bar([0, -0.04, z], [0, -0.04, z * 1.6], 0.086, 0xbd273c, 0.081, 9);
        f.bar([0, -0.04, z * 1.6], [0, -0.04, z * 1.69], 0.041, gold, 0.04, 4);
      }
    } else {
      f.lathe(
        0,
        0,
        0,
        [
          [-0.15, 0.008],
          [0.045, 0.024],
          [0.096, 0.017],
        ],
        0x381d33,
        5,
      );
      for (const s of [-1, 1]) f.bar([0, 0.09, 0], [s * 0.06, 0.15, 0], 0.01, 0x29172d, 0.004, 4);
    }
  });
  const wings = [-1, 1].map((side) => {
    const wing = assembled((f) => {
      if (letter) {
        for (let j = 0; j < 3; j++) {
          const y = 0.165 - j * 0.114,
            tail = 0.37 - 0.059 * j;
          f.face(
            [
              [0, y - 0.108, 0],
              [tail * 0.78, y - 0.035, 0],
              [tail, y + 0.12 - j * 0.016, 0],
              [0, y, 0],
            ],
            j === 0 ? 0xfffee7 : 0xffdd9f,
          );
          f.face(
            [
              [0, y - 0.108, 0.004],
              [tail * 0.78, y - 0.035, 0.004],
              [0, y - 0.077, 0.004],
            ],
            0xaa6949,
          );
        }
      } else {
        const outline = [
          [0.084, 0.164],
          [0.238, 0.226],
          [0.275, 0.155],
          [0.216, 0.028],
          [0.134, -0.014],
          [0.2, -0.069],
          [0.17, -0.155],
          [0.086, -0.206],
          [0.037, -0.152],
        ];
        for (let j = 1; j < outline.length; j++) {
          const [x, y] = outline[j - 1],
            [u, v] = outline[j];
          const q = (a: number, b: number, r: number): P => [a * r, b * r, 0];
          f.face([[0, 0, 0], q(x, y, 0.8), q(u, v, 0.8)], j % 3 === 0 ? 0xd9f5e6 : tint);
          f.face([q(x, y, 0.8), q(u, v, 0.8), q(u, v, 1), q(x, y, 1)], kind === 'moth' ? 0x502040 : 0x391d36);
        }
        for (const [x, y, w] of [
          [0.162, 0.126, 0.032],
          [0.112, -0.107, 0.024],
        ]) {
          f.bar([x, y, -0.006], [x, y, 0.006], w * 1.55, 0x55304c, w * 1.55, 6);
          for (const s of [-1, 1]) f.bar([x, y, 0.006 * s], [x, y, 0.011 * s], w, cream, w, 5);
        }
      }
    });
    wing.scale.x = side;
    wing.position.x = letter ? side * 0.38 : 0;
    body.add(wing);
    return wing;
  });
  parent.add(body);
  return (p: T.Vector3, scale: number, phase: number, yaw: number, bank: number) => {
    body.visible = scale > 0.001;
    body.position.copy(p);
    body.scale.setScalar(Math.max(0.0001, scale));
    body.rotation.set(-0.29, yaw, bank, 'YXZ');
    for (const wing of wings) {
      wing.rotation.y = wing.scale.x * (letter ? 0.34 + 0.75 * sin(phase) : 0.48 + 0.81 * sin(phase));
      wing.rotation.z = wing.scale.x * 0.17 * cos(phase);
    }
  };
}

// Follow a specific articulated hand, not a fixed screen position. Wick
// can also pass the flame from the centre of the glass of his lantern.
const palms: Record<Resident, [string, ...P]> = {
  Wick: ['Hand_-1', 0, -0.32, 0],
  Brine: ['Wrist_-1', 0, -0.33, 0],
  Mirren: ['Fingers_-1', 0, -0.3, 0],
  Marrow: ['Striker__wrist', 0, 1.61, 0],
  Vey: ['Wrist_1', 0, -0.32, 0],
  Rook: ['Wrist_-1', 0, -0.46, 0],
  Sable: ['Wrist_-1', 0, -0.34, 0],
};
function emission(actor: Walker, origin: T.Group, flame = false) {
  const [name, x, y, z] = flame && actor.name === 'Wick' ? (['Beacon', 0, -1.3, 0] as const) : palms[actor.name];
  const pivot = actor.node.getObjectByName(name);
  if (!pivot) return new V(0, 1.5, origin.position.distanceTo(actor.node.position) - 0.5);
  return origin.worldToLocal(pivot.localToWorld(new V(x, y, z)));
}
function eyes(actor: Walker) {
  return quayFrames[actor.name].portrait[1] * actor.route.size;
}

function wish(parent: T.Group) {
  const coin = assembled((f) => {
    f.lathe(
      0,
      0,
      0,
      [
        [-0.026, 0.118],
        [-0.017, 0.138],
        [0.022, 0.138],
        [0.028, 0.118, 0xffde72],
      ],
      0xc67d2a,
      14,
    );
    for (const s of [-1, 1]) f.bar([0, s * 0.028, 0], [0, s * 0.034, 0], 0.074, 0xaf6128, 0.07, 4);
  });
  const halo = glow(parent, '#ffac1c'),
    mist = glow(parent, '#40f9f2');
  const spray = sparks(parent, 256);
  const splash = new V(0, 0.805, 1.45),
    jet = new V(),
    start = new V();
  parent.add(coin);
  const rings = Array.from({ length: 3 }, () => {
    const ring = new T.Mesh(
      new T.RingGeometry(0.927, 1, 36),
      new T.MeshBasicMaterial({ color: 0xeaffff, transparent: true, depthWrite: false, side: T.DoubleSide }),
    );
    ring.rotation.x = -PI / 2;
    ring.position.copy(splash);
    parent.add(ring);
    return ring;
  });
  function arc(u: number) {
    jet.lerpVectors(start, splash, u);
    jet.y += 5.34 * u * (1 - u);
    return jet;
  }
  return (t: number, actor: Walker) => {
    if (t <= 1.1 || start.lengthSq() === 0) start.copy(emission(actor, parent));
    const u = clamp((t - 1.1) / 1.01, 0, 1);
    coin.visible = t > 0.86 && t < 2.11;
    coin.position.copy(arc(u));
    coin.scale.setScalar(ease(t, 0.86, 1.11));
    coin.rotation.set(PI * 0.36 + turn * 2.7 * u, 0, 0.47);
    halo(coin.position, 1.02, pulse(t, 0.81, 1.14, 1.96, 2.14));
    mist(splash, 2.18, pulse(t, 2.08, 2.25, 2.4, 3.22));
    spray.begin();
    for (let j = 0; j < 16; j++) {
      const a = (t - 1.1 - 0.017 * j) / 1.01;
      if (a > 0 && a < 1) spray.add(arc(a), 0.039 * (1 - j / 16), j % 3 ? cream : gold);
    }
    for (let j = 0; j < 3; j++) {
      const v = clamp((t - 2.11 - j * 0.115) / 0.97, 0, 1);
      rings[j].scale.setScalar(0.31 * Math.sqrt(v));
      rings[j].material.opacity = 1 - v;
    }
    // The impact branches into a crown of spray and three rising helices.
    for (let j = 0; j < 28; j++) {
      const v = (t - 2.11) / (j % 2 ? 0.73 : 1.08);
      if (v <= 0 || v >= 1) continue;
      const a = j * 2.4,
        d = (j % 2 ? 0.66 : 0.41) * v;
      jet.set(d * cos(a), v * (1 - v) * (j % 2 ? 2.72 : 5.23), d * 0.61 * sin(a)).add(splash);
      spray.add(jet, 0.036 * (1 - 0.5 * v), j % 2 ? jade : cream, 2.2);
    }
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 64; i++) {
        const v = (t - 2.13 - i * 0.021) / 1.93;
        if (v <= 0 || v >= 1) continue;
        const a = (j * turn) / 3 + turn * v * 1.12,
          d = 1.39 + 0.24 * sin(v * PI);
        jet.set(sin(a) * d, 0.79 + 14.1 * v * (1 - v), cos(a) * d);
        const size = 0.058 * (1 - i / 76) * (1 + 0.16 * sin(i * 3 + 11 * t));
        spray.add(jet, size, i % 7 ? 0x97ffff : 0xffec97, i % 7 ? 1.21 : 2.8);
      }
    }
    spray.end();
  };
}

function kindle(parent: T.Group) {
  const fire = glow(parent, '#ffc43d'),
    lit = glow(parent, '#ff9d3b'),
    motes = sparks(parent, 96);
  const moths = Array.from({ length: 5 }, () => winged(parent, 'moth', 0xffab57));
  const lamp = new V(0, 3.91, 0),
    start = new V(),
    p = new V();
  const spill = new T.Mesh(
    new T.PlaneGeometry(5.18, 5.18),
    new T.MeshBasicMaterial({
      map: halo('#ffac50', 'df'),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  spill.rotation.x = -PI / 2;
  spill.position.y = 0.028;
  parent.add(spill);
  return (t: number, actor: Walker) => {
    if (t < 0.85 || start.lengthSq() === 0) start.copy(emission(actor, parent, true));
    const brightness = pulse(t, 2.13, 2.4, 3.87, 5.7);
    spill.material.opacity = brightness * 0.7;
    lit(lamp, 4.22, brightness * (0.68 + 0.08 * sin(13 * t)));
    motes.begin();
    for (let i = 0; i < 27; i++) {
      const u = ease(t - i * 0.021, 0.84, 2.37);
      // Peel away from the raised lantern, curl around the shaft and
      // disappear into the lit chamber instead of crossing the carrier.
      const a = Math.atan2(start.x, start.z) - u * 3.54;
      const r = lerp(Math.hypot(start.x, start.z), 0.48, u) * (1 - ease(u, 0.82, 1));
      p.set(r * sin(a), lerp(start.y, lamp.y, u), r * cos(a));
      const strength = pulse(t, 0.5, 0.82, 2.23, 2.48);
      if (i === 0) fire(p, 1.21, strength);
      motes.add(p, (i ? 0.064 * (1 - i / 27) : 0.115) * strength, i % 4 ? gold : cream);
    }
    moths.forEach((draw, i) => {
      const a = (i * turn) / 5 + t * 1.67;
      const s = pulse(t, 1.64 + i * 0.21, 2.4 + i * 0.2, 4.67, 5.2 + i * 0.17);
      const r = 1.06 + 0.21 * sin(i * 6.8 + 2.73 * t) + (1 - s) * 0.71;
      p.set(cos(a) * r, 3.78 + 0.52 * sin(a * 2.13) + 0.08 * cos(16 * t + i) + 0.86 * (1 - s), sin(a) * r);
      draw(p, 0.84 * s, 28 * t + 3 * i, -a + 0.67, 0.45 * sin(t * 4 + i));
    });
    for (let i = 0; i < 42; i++) {
      const v = (t - 2.22 - i * 0.035) / 1.42;
      if (v <= 0 || v >= 1) continue;
      const a = i * 2.4 + v * 2.67,
        r = 0.35 + v * 0.89;
      p.set(r * sin(a), 3.93 + (1.18 + sin(i)) * v - 2.82 * v * v, r * cos(a));
      motes.add(p, 0.035 * (1 - v), i % 2 ? gold : cream, 2);
    }
    motes.end();
  };
}

function dispatch(parent: T.Group) {
  const letter = winged(parent, 'letter', cream),
    light = glow(parent, '#ffb540'),
    motes = sparks(parent, 36);
  const start = new V(0, 1.32, 0),
    end = new V(0, 5, 0.13),
    perch = new V(),
    p = new V();
  function fly(t: number) {
    const u = ease(t, 0.48, 2.35),
      v = ease(t, 3.58, 5.53);
    p.lerpVectors(start, perch, u).lerp(end, v);
    p.x += 0.74 * sin(PI * u) - 0.87 * sin(PI * v);
    p.y += 0.76 * sin(PI * u) + 0.63 * sin(PI * v) + 0.084 * sin(t * 6);
    p.z += 0.36 * sin(PI * v);
    return p;
  }
  return (t: number, actor: Walker, d: number) => {
    perch.set(
      0.08,
      eyes(actor) * 0.81,
      d - (actor.name === 'Marrow' ? 1.8 : actor.name === 'Mirren' ? 1.48 : 1.21),
    );
    if (actor.name === 'Vey') {
      const seal = actor.node.getObjectByName('Custody');
      if (seal) {
        const hand = parent.worldToLocal(seal.localToWorld(new V(0, 0.06, 0)));
        perch.copy(hand);
        perch.z -= 0.59;
        perch.y += 0.19;
      }
    }
    // The door and transom remain fixed when the visitor approaches off-axis.
    start.set(-4.25, 1.26, -8.58);
    parent.worldToLocal(start);
    end.set(-4.25, 5.12, -8.89);
    parent.worldToLocal(end);
    const size = pulse(t, 0.42, 0.97, 4.93, 5.51);
    const yaw = 0.16 * sin(4 * t) - 1.23 * ease(t, 1.28, 2.55) + ease(t, 3.62, 5.2) * (turn + 1.23);
    letter(fly(t), size, 17 * t, yaw, 0.17 * sin(3.74 * t));
    light(p, 1.45, size * 0.47);
    motes.begin();
    for (let i = 0; i < 32; i++) {
      const a = t - i * 0.021;
      const spread = 0.26 + i * 0.015;
      fly(a);
      p.x += spread * sin(i * 2.4);
      p.y += spread * cos(i * 2.4) - i * 0.012;
      motes.add(p, 0.039 * (1 - i / 35) * size, i % 3 ? cream : gold, 1.82);
    }
    motes.end();
  };
}

function bloom(parent: T.Group) {
  const colors = [0x37ddd9, 0xf37d8c, 0xffc93c, 0xb6a0ff];
  const butterflies = Array.from({ length: 9 }, (_, i) => winged(parent, 'butterfly', colors[i % colors.length]));
  const pollen = sparks(parent, 64),
    p = new V();
  return (t: number, actor: Walker, d: number) => {
    const height = eyes(actor);
    pollen.begin();
    butterflies.forEach((draw, i) => {
      const age = t - i * 0.127;
      const size = pulse(age, 0.28, 0.88, 3.95, 4.89);
      const rise = ease(age, 0.32, 2.27);
      const scatter = ease(age, 3.29, 4.98);
      const angle = i * 2.399 + age * 1.57;
      const r = 0.81 + 0.47 * sin(i * 7.56 + 1.19 * t);
      const startX = (i % 2 ? 1 : -1) * (1.07 + i * 0.14);
      const x = lerp(startX, cos(angle) * r, rise) + scatter * startX;
      const y =
        lerp(0.46, height - 0.28 + 0.55 * sin(angle * 1.13), rise) + scatter * 1.22 + 0.12 * sin(6.56 * age + i);
      const z = lerp(2.19, d - 1.24 + 0.49 * sin(angle), rise) - scatter * 1.53;
      p.set(x, y, z);
      draw(p, size * (0.77 + i * 0.033), 20 * age + i, -0.48 + 0.76 * sin(angle), 0.43 * sin(age * 3 + i));
      for (let k = 0; k < 6; k++) {
        const a = (turn * k) / 6 + angle;
        p.set(x + 0.39 * sin(a), y - 0.19 * k + 0.19 * sin(age * 4 + i), z + 0.36 * cos(a));
        pollen.add(p, size * (0.014 + 0.008 * cos(age * 7 + k * 2)), k % 2 ? cream : gold, 1.9);
      }
    });
    pollen.end();
  };
}

// Lazily allocate one set of effects per visited site, then reuse it.
// Groups remain in the scene so the prototype's normal disposal releases
// all resources, including pooled objects currently out of sight.
export function responses(scene: T.Scene) {
  const create = { fountain: wish, lamp: kindle, post: dispatch, garden: bloom };
  type Effect = { group: T.Group; draw: ReturnType<(typeof create)[SiteKind]> };
  const pool = new Map<string, Effect>();
  return (_time: number, visits: Visit[]) => {
    for (const effect of pool.values()) effect.group.visible = false;
    for (const { kind, x, z, actor, elapsed, duration } of visits) {
      if (duration <= 0 || elapsed < 0 || elapsed >= duration) continue;
      const key = kind + ':' + x + ',' + z;
      let effect = pool.get(key);
      if (!effect) {
        const group = new T.Group();
        effect = { group, draw: create[kind](group) };
        scene.add(group);
        pool.set(key, effect);
      }
      const dx = actor.position.x - x,
        dz = actor.position.y - z;
      effect.group.position.set(x, 0, z);
      effect.group.rotation.y = Math.atan2(dx, dz);
      effect.group.visible = actor.node.visible;
      effect.draw((6 * elapsed) / duration, actor, Math.hypot(dx, dz));
    }
  };
}
