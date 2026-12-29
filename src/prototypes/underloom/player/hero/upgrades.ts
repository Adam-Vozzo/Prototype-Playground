/**
 * What Ravel has become, on Ravel: their own copy of the cloth, and the pieces fixed to the hat, back, belt and Crook. One thing for each kind of
 * find, and each a shape one sees from behind and from far off:
 *   a stitch   the scarf: a hand longer, a little broader, one more red band. The Bell mends the crack in the hat with gold, Toll gilds its rim
 *   patches    the coat: each is sewn on where it fits, and three together let it down a hand and put more patchwork on the hem
 *   a temper   the Crook: ribbon, wings, thorns, a second curl, a star
 *   a pocket   a pouch on a red strap across the back;   a spool  a bobbin at the belt;   a pin  one in the cushion on the hat
 * Everything goes through fuse with the original model, including the moving tails.
 */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Player } from '../../game/types';
import { random } from '../../look/noise';
import { pen } from '../../ui/pix';
import { Dangle } from './cloth';
import type { Share } from './fuse';
import type { Joints } from './model';
import { HEM, PINHEADS, sew, TEMPERS } from './trims';

// On Ravel's 256 square sheet (tools/underloom/Ravel/palette.json). The first
// and last columns of each sleeve meet on the back of the arm.
const repairs = [
  [193, 33, 18, 12, 165], [8, 106, 18, 17], [203, 33, 20, 12, 211], [101, 104, 18, 19],
  [69, 72, 15, 15], [32, 100, 17, 17], [84, 104, 14, 16], [25, 66, 14, 14],
  [172, 33, 19, 12, 165], [103, 94, 19, 8], [224, 32, 17, 13, 211], [7, 95, 18, 9],
  [53, 110, 21, 14], [91, 65, 18, 18], [4, 66, 17, 18], [52, 95, 15, 12],
];

/** How many of each. */
export interface Grown {
  patches: number;
  tempers: number;
  pockets: number;
  spools: number;
  pins: number;
  stitches: number;
  /** 1 once it is known. */
  bell: number;
  toll: number;
}
export type Kind = keyof Grown;
const RED = HEM[0], GOLD = '#e8a736', CREAM = '#e2d0a2', LEATHER = '#7c4526';

export function upgrades(j: Joints, material: T.ShaderMaterial, hook: T.Object3D) {
  const original: T.Texture<CanvasImageSource> = material.uniforms.map.value;
  const sheet = pen(256, 256), c = sheet.c;
  const cloth = new T.CanvasTexture(sheet.canvas);
  cloth.flipY = original.flipY;
  cloth.colorSpace = original.colorSpace;
  cloth.magFilter = original.magFilter;
  cloth.minFilter = original.minFilter;
  material.uniforms.map.value = cloth;

  // Move just these parts to unused cloth. The two sleeves start out sharing
  // the same swatch and the Crook shares its brass with the fittings.
  function move(joint: T.Object3D, name: string, x: number, y: number, w: number, h: number, toX: number, toY: number) {
    const uv = (joint.getObjectByName(name) as T.Mesh).geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i) * 256, v = uv.getY(i) * 256;
      if (u >= x && u < x + w && v >= y && v < y + h) uv.setXY(i, (u - x + toX) / 256, (v - y + toY) / 256);
    }
  }
  move(j.crook, 'crook_m', 130, 210, 72, 10, 165, 3);
  move(j.crook, 'hook_m', 203, 210, 24, 10, 165, 17);
  move(j.armL, 'armL_m', 62, 164, 40, 24, 165, 29);
  move(j.armR, 'armR_m', 62, 164, 40, 24, 211, 29);

  function paint({ patches, tempers, stitches }: Grown) {
    sheet.clear();
    c.drawImage(original.image, 0, 0);
    for (const x of [165, 211]) c.drawImage(original.image, 62, 164, 40, 24, x, 29, 40, 24);
    // The shaft stays wood, darker and better oiled the longer it is used. The hook is what goes into the fire.
    for (const [y, w, iron] of [[3, 72, false], [17, 24, tempers > 0]] as const) {
      sheet.box(165, y, w, 10, iron ? TEMPERS[tempers - 1] : ['#76442a', '#6e3a26', '#673322', '#602c1f', '#5a271d', '#54231b'][tempers]);
      sheet.box(165, y + 8, w, 2, iron ? '#364150' : '#3c2018');
      sheet.box(165, y + 3, w, 1, iron ? '#a8b9c5' : tempers ? '#c0703c' : '#aa6e3d');
      if (!iron) for (let x = 165; x < 165 + w; x += 13) sheet.box(x, y + 6, 8, 1, '#4a2618');
    }
    const r = random(77);
    repairs.forEach(([x, y, w, h, sleeve], i) => {
      if (i >= patches) return;
      if (!sleeve) return sew(sheet, i, patches, x, y, w, h, r);
      c.save();
      c.beginPath();
      c.rect(sleeve, 29, 40, 24);
      c.clip();
      for (const dx of [-40, 0, 40]) sew(sheet, i, patches, x + dx, y, w, h, r);
      c.restore();
    });
    // Three patches let the coat down, and what it is let down with is patchwork: one more row of it every time.
    const whole = Math.floor(patches / 3);
    if (whole) {
      const high = 3 + whole * 2;
      for (let x = 0; x < 128; x += 8) {
        const a = HEM[((x >> 3) * 3 + 1) % 4], b = HEM[((x >> 3) * 3 + 2) % 4];
        sheet.box(x, 128 - high, 8, high, a);
        if (high > 7) sheet.box(x, 128 - (high >> 1), 8, high >> 1, b);
        sheet.box(x + 7, 128 - high, 1, high, '#4a1d18');
        for (let q = 1; q < 7; q += 3) sheet.box(x + q, 127 - high, 1, 3, CREAM);
      }
      sheet.box(0, 127, 128, 1, GOLD);
      sheet.box(123, 225, 16, 8, '#8f2a20'); // and a red lining, for when it flies up
    }
    // Plain, thin and washed out to begin with; the more is worked into it, the more of its colour it has back.
    const rich = stitches / 10, dull = new T.Color('#a08e80').lerp(new T.Color('#d6bca8'), rich).getStyle();
    c.drawImage(original.image, 148, 164, 40, 18, 188, 164, 56, 18);
    c.globalCompositeOperation = 'multiply';
    // Keep the weave at noon, including the knot over the shoulder.
    sheet.box(49, 129, 144, 32, dull);
    sheet.box(148, 164, 108, 18, dull);
    c.globalCompositeOperation = 'source-over';
    // One band for each stitch, from the fringe up.
    for (let i = 0; i < stitches; i++) {
      const x = 236 - i * 9;
      sheet.box(x, 164, 5, 18, RED);
      sheet.box(x + 4, 164, 1, 18, '#7d1a14');
      if (i % 5 === 0) sheet.box(x + 5, 164, 2, 18, CREAM); // the first and the sixth, to count by
    }
    cloth.needsUpdate = true;
  }

  // Use the pale bone texel, as in silk.ts. Each fitting has a joint so it can be
  // folded away at its own centre without rebuilding the skeleton.
  function fit(parent: T.Object3D, g: T.BufferGeometry, tint: string, x: number, y: number, z: number) {
    // What was drawn where it goes gets a joint in its own middle too, or it would grow out of somewhere else.
    if (!x && !y && !z) {
      g.computeBoundingBox();
      const mid = g.boundingBox!.getCenter(new T.Vector3());
      g.translate(-mid.x, -mid.y, -mid.z);
      ({ x, y, z } = mid);
    }
    const a = g.attributes, col = new T.Color(tint).multiplyScalar(1.12), rgb = [];
    for (let i = 0; i < a.position.count; i++) {
      a.uv.setXY(i, 242 / 256, 229.5 / 256);
      rgb.push(col.r, col.g, col.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    const mesh = new T.Mesh(g, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  // A pin and its glass head, or the parts of a reel, need only one joint between them.
  const shares: Record<string, Share> = {};
  function detail(parent: T.Mesh, g: T.BufferGeometry, tint: string, y: number, z = 0) {
    const m = fit(parent, g, tint, 0, y, z);
    m.name = 'trim' + parent.id;
    shares[m.name] = () => [[parent, 1]];
    return m;
  }
  const rings = TEMPERS.map((colour, i) => fit(j.crook, new T.CylinderGeometry(0.021, 0.021, 0.027, 6), colour, 0, 0.565 - i * 0.038, 0));
  /** Several shapes as one piece. */
  const one = (...parts: T.BufferGeometry[]) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;
  const rod = (r: number, ...p: [number, number, number][]) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map((v) => new T.Vector3(...v))), p.length * 3, r, 5);
  /** A point of iron, its foot at the origin of its own space, leaning `lean` towards +Z. */
  const thorn = (long: number, wide: number, y: number, z: number, lean: number) =>
    new T.ConeGeometry(wide, long, 4).translate(0, long / 2, 0).scale(0.5, 1, 1).rotateX(lean).translate(0, y, z);

  /* The Crook. What sits below the neck stays whichever head is on; the rest grows out of the hook itself. Its point stays where it was: that is where the flame is. */
  const steel = '#9db6c4', up = -hook.position.y;
  const ribbons = [0, 1].map((i) => {
    const pivot = new T.Group();
    j.crook.add(pivot);
    pivot.position.set(0, 0.585, -0.02);
    pivot.rotation.set(0.5 - i * 0.24, i * 0.5, 0);
    const long = 0.2 + i * 0.07;
    const strip = fit(pivot, new T.BoxGeometry(0.007, long, 0.042), RED, 0, -long / 2, 0);
    detail(strip, new T.BoxGeometry(0.009, 0.022, 0.046), GOLD, -long / 2 + 0.02);
    return { pivot, long, strip };
  });
  const smithy: [from: number, piece: T.Mesh][] = [
    [1, fit(j.crook, new T.CylinderGeometry(0.0205, 0.0205, 0.22, 6), RED, 0, 0.485, 0)],
    [1, ribbons[0].strip],
    [2, fit(j.crook, one(thorn(0.15, 0.036, 0.59, 0.012, 0.62), thorn(0.15, 0.036, 0.59, -0.012, -0.62)), '#8fb2c8', 0, 0, 0)],
    [3, fit(hook, one(thorn(0.075, 0.025, 0.8 + up, -0.012, -1.05), thorn(0.09, 0.027, 0.862 + up, 0.022, -0.45), thorn(0.075, 0.025, 0.872 + up, 0.082, 0.4)), steel, 0, 0, 0)],
    [3, fit(j.crook, new T.CylinderGeometry(0.031, 0.026, 0.045, 6), GOLD, 0, 0.6, 0)],
    [4, fit(hook, rod(0.014, [0, 0.66 + up, 0], [0, 0.72 + up, -0.045], [0, 0.765 + up, -0.095], [0, 0.75 + up, -0.14], [0, 0.708 + up, -0.128]), steel, 0, 0, 0)],
    [4, ribbons[1].strip],
    [5, fit(hook, one(new T.OctahedronGeometry(1).scale(0.012, 0.052, 0.018), new T.OctahedronGeometry(1).scale(0.012, 0.018, 0.052)), GOLD, 0, 0.785 + up, 0.056)],
  ];

  const hoop = (r: number, y: number, thick: number) => new T.TorusGeometry(r, thick, 5, 28).rotateX(Math.PI / 2).translate(0, y, 0);
  /* The hat: gold in the crack and a hoop round it once the bell-maker has had it, and a gilt rim once it can be rung. Back left, as in the model. */
  const crack = Math.PI * 2 * (12 / 14 - 0.5), at = (r: number, y: number): [number, number, number] => [Math.sin(crack) * r, y, Math.cos(crack) * r];
  const staple = (r: number, y: number) => new T.BoxGeometry(0.066, 0.014, 0.014).rotateY(crack).translate(...at(r, y));
  const mended = fit(j.hat, one(rod(0.0095, at(0.127, 0.2), at(0.136, 0.13), at(0.147, 0.075), at(0.174, 0.05), at(0.2, 0.026)), staple(0.133, 0.16), staple(0.138, 0.115), staple(0.152, 0.075), hoop(0.151, 0.066, 0.0095)), GOLD, 0, 0, 0);
  const gilt = fit(j.hat, hoop(0.215, 0, 0.0145), GOLD, 0, 0, 0);

  /* The strap, left shoulder to right hip, clear of where the scarf hangs down, and its pouches from the back round to the side. */
  const strapAt = (a: number, off: number, y = 0): [number, number, number] => [Math.sin(a) * (0.137 + off), 0.115 + 0.095 * Math.sin(a) + y, Math.cos(a) * (0.112 + off)];
  const strap = new T.BufferGeometry();
  {
    const pos: number[] = [], uv: number[] = [], n = 20;
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / n) * Math.PI * 2);
      const q = [strapAt(a, 0, -0.019), strapAt(b, 0, -0.019), strapAt(b, 0.004, 0.019), strapAt(a, 0.004, 0.019)];
      for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...q[k]), uv.push(0, 0);
    }
    strap.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    strap.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    strap.computeVertexNormals();
  }
  const sash = fit(j.chest, strap, RED, 0, 0, 0);
  const pouches = [1.2, 1.4, 1.02, 1.58, 1.75].map((k) => {
    const a = k * Math.PI, m = fit(j.chest, new T.BoxGeometry(0.068, 0.062, 0.04), LEATHER, ...strapAt(a, 0.024, -0.012));
    m.rotation.y = a;
    detail(m, new T.BoxGeometry(0.074, 0.026, 0.046), '#b5713a', 0.022);
    detail(m, new T.BoxGeometry(0.017, 0.019, 0.01), GOLD, 0.006, 0.026);
    return m;
  });

  const gleam = fit(j.crook, new T.OctahedronGeometry(1).scale(0.029, 0.095, 0.029), '#ffffff', 0, 0, 0);
  detail(gleam, new T.OctahedronGeometry(1).scale(0.065, 0.012, 0.065), '#dcf7ff', 0);
  const cushion = fit(j.hat, new T.IcosahedronGeometry(0.065).scale(0.77, 0.74, 1), '#a43f31', 0.126, 0.132, -0.056);
  detail(cushion, new T.CylinderGeometry(0.059, 0.059, 0.009, 8, 1, true).scale(0.78, 1, 1), '#df993c', -0.005);
  const pins = PINHEADS.map((colour, i) => {
    const n = [0, -0.55, 0.55, -1, 1, -0.27, 0.27, 0.8][i];
    const shaft = fit(cushion, new T.CylinderGeometry(0.0038, 0.0038, 0.09, 3, 1, true), '#e6e7d8', 0.032, 0.052, n * 0.057);
    shaft.rotation.set(n * 0.7, 0, -0.55);
    detail(shaft, new T.OctahedronGeometry(0.015), colour, 0.05);
    return shaft;
  });
  // Two loops on the belt, a short cord and a longer one on each side.
  const cords: Dangle[] = [];
  const bobbins = Array.from({ length: 6 }, (_, i) => {
    const side = i % 2 ? -1 : 1, row = i >> 1, length = [0.14, 0.209, 0.235][row];
    const pivot = new T.Group();
    j.hips.add(pivot);
    pivot.position.set(side * 0.096, 0.083, -0.076);
    pivot.rotation.set(0.5, 0, side * [1.27, 0.74, 1.23][row]);
    cords.push(new Dangle(pivot, length, 230, 11, 0.42));
    const reel = fit(pivot, new T.CylinderGeometry(0.041, 0.041, 0.06, 6, 1, true), [GOLD, '#239b97', RED][row], 0, -length, 0);
    for (const end of [-1, 1]) detail(reel, new T.CylinderGeometry(0.052, 0.052, 0.014, 6), '#693420', end * 0.037);
    detail(reel, new T.CylinderGeometry(0.007, 0.007, length, 4, 1, true), '#a96a30', length / 2);
    return reel;
  });

  /** Every piece that is there or isn't, and how much of what it takes. */
  const pieces: [kind: Kind, from: number, piece: T.Object3D][] = [
    ...smithy.map(([from, m]): [Kind, number, T.Object3D] => ['tempers', from, m]),
    ...rings.map((m, i): [Kind, number, T.Object3D] => ['tempers', i + 1, m]),
    ['bell', 1, mended],
    ['toll', 1, gilt],
    ['pockets', 1, sash],
    ...pouches.map((m, i): [Kind, number, T.Object3D] => ['pockets', i + 1, m]),
    ['pins', 1, cushion],
    ...pins.map((m, i): [Kind, number, T.Object3D] => ['pins', i + 1, m]),
    ...bobbins.map((m, i): [Kind, number, T.Object3D] => ['spools', i + 1, m]),
  ];
  const kinds: Kind[] = ['tempers', 'patches', 'spools', 'pockets', 'pins', 'bell', 'toll', 'stitches'];
  let shown: Grown | null = null,
    due: Grown | null = null,
    /** Seconds into the fuss, and since it landed. */
    t = 0,
    since = 9,
    fresh = new Set<T.Object3D>(),
    kind: Kind = 'patches';
  function put(to: Grown, pop: boolean) {
    const was = shown;
    shown = { ...to };
    fresh = new Set();
    for (const [k, from, m] of pieces) {
      m.scale.setScalar(+(to[k] >= from));
      if (pop && was && to[k] >= from && was[k] < from) fresh.add(m);
    }
    if (!was || was.patches !== to.patches || was.tempers !== to.tempers || was.stitches !== to.stitches) paint(to);
    j.spool.scale.setScalar(1 + to.spools * 0.06);
    since = pop ? 0 : 9;
  }
  /** How far the scarf and the coat have been let out, on their way to what they should be. */
  const out = { scarf: -1, coat: 0 };
  const moment: { kind: Kind; t: number; landed: boolean } = { kind, t: 0, landed: false };
  return {
    shares,
    cords: [...cords, ...ribbons.map(({ pivot, long }) => new Dangle(pivot, long, 26, 3, 0.9))],
    out,
    /**
     * Once a step. What is new isn't simply there: while it is being wound on this gives back how far that has got, and `landed` on the step it
     * holds. What a save brings, or a dream, or losing something, is there at once. `calm`: nobody is in the middle of anything.
     */
    update(dt: number, now: Grown, attack: Player['attack'], calm: boolean): typeof moment | null {
      // A single catch of light runs up the polished shaft just as a blow lands.
      const s = now.tempers === TEMPERS.length && attack && attack.kind !== 'throw' ? attack.t / (attack.hitAt + 0.08) : 0;
      gleam.scale.setScalar(s > 0 && s < 1 ? Math.sin(Math.PI * s) : 0);
      gleam.position.y = 0.13 + 0.54 * s;

      let told: typeof moment | null = null;
      if (due) {
        t += dt;
        moment.kind = kind;
        moment.t = t;
        moment.landed = t >= LAND && since > t;
        if (moment.landed) put(due, true);
        if (t >= FUSS) due = null;
        told = moment;
      } else {
        const more = shown ? kinds.reduce((n, k) => n + Math.max(0, now[k] - shown![k]), 0) : 0,
          less = !shown || kinds.some((k) => now[k] < shown![k]);
        if (less || more > 4) {
          put(now, false);
          out.scarf = -1;
        } else if (more && calm) {
          kind = kinds.find((k) => now[k] > shown![k])!;
          due = { ...now };
          t = 0;
          since = 9;
        }
      }
      // A little too big as it lands, and then as it should be.
      if (since < 0.5) {
        since += dt;
        const k = Math.min(1, since / 0.5),
          big = 1 + 1.3 * Math.exp(-5 * k) * Math.cos(k * 11) * (1 - k);
        for (const m of fresh) m.scale.setScalar(k === 1 ? 1 : big);
      }
      const scarf = shown!.stitches / 10,
        coat = Math.floor(shown!.patches / 3) / 5;
      if (out.scarf < 0) Object.assign(out, { scarf, coat });
      const ease = 1 - Math.exp(-5 * dt);
      out.scarf += (scarf - out.scarf) * ease;
      out.coat += (coat - out.coat) * ease;
      return told;
    },
    dispose: () => cloth.dispose(),
  };
}
/** The thread goes round for this long, then it holds, and a moment later all is as before. Nobody is kept standing for it. */
export const LAND = 0.38,
  FUSS = 0.95;
