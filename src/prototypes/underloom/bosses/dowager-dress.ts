/**
 * What the Dowager has on that her daughters haven't: powder, so that there is a face; a bow at the throat, the one loud thing about her; and an edge on
 * the blades. All of it hangs on the bones of the rig they share (fauna/rigs/shears.ts), which stays as it is.
 *
 * The head's own frame: the beak goes out along +z, the blades turn at (0, 0.006, 0.14), an eye sits on either side at (±0.053, 0.016, 0.046).
 */
import * as T from 'three';
import type { Coat, Mason } from '../areas/mason';
import { Clay, mixed, sheet, strand, tau, v3, type Slow } from './clay';

const { lerp, smoothstep } = T.MathUtils;
const powder = { tex: 'bone', cell: 99, solid: false } as const satisfies Coat,
  silk = { tex: 'plain', cell: 99, solid: false, glow: 0.12 } as const satisfies Coat,
  lit = { tex: 'plain', cell: 99, solid: false, glow: 0.95 } as const satisfies Coat;
/** Half mourning. There is violet thread in the Creel, but none as loud. */
const BOW = 0x8f3fd4,
  FOLD = 0x431a70;

/** Of the head, slice by slice along z: how wide, and from where to where in height. */
const SKULL = [[-0.075, 0.032, -0.03, 0.038], [-0.025, 0.053, -0.046, 0.062], [0.025, 0.059, -0.05, 0.066], [0.075, 0.046, -0.046, 0.05], [0.125, 0.029, -0.036, 0.028], [0.15, 0.022, -0.026, 0.022]];
function slice(z: number) {
  let i = 0;
  while (i < SKULL.length - 2 && z > SKULL[i + 1][0]) i++;
  const k = (z - SKULL[i][0]) / (SKULL[i + 1][0] - SKULL[i][0]);
  return SKULL[i].map((x, n) => lerp(x, SKULL[i + 1][n], k));
}
/** A white face under a black cap, laid over the head from ear to ear by way of the chin. The eyes keep their hollows. */
function* faceOf(m: Clay): Slow {
  const at = (u: number, v: number) => {
      const a = (u - 0.5) * 2,
        // Up over the eyes, and down to a point between them, as an owl's is.
        far = 2.3 + 0.2 * Math.cos(a * 5) - 0.1 * v,
        t = a * far,
        [, wide, low, high] = slice(lerp(-0.055, 0.14, v)),
        // Tucked in at the edges.
        lift = 0.0045 - 0.012 * Math.max(smoothstep(Math.abs(a), 0.92, 1), smoothstep(v, 0.94, 1), 1 - smoothstep(v, 0, 0.08));
      return v3(Math.sin(t) * (wide + lift), (low + high) / 2 - Math.cos(t) * ((high - low) / 2 + lift), lerp(-0.055, 0.14, v));
    },
    tint = (u: number, v: number) => {
      const p = at(u, v),
        d = Math.hypot(Math.abs(p.x) - 0.055, p.y - 0.016, p.z - 0.046);
      return mixed(mixed(0x2c2236, 0xb9a3bd, smoothstep(d, 0.026, 0.036)), 0xfff6e6, smoothstep(d, 0.033, 0.05));
    };
  yield* sheet(m, 40, 16, powder, at, { tint, uv: [0.5, 0.3] });
}
/** An eye over the one the model has, which only ever looks out to the side: this one stands out round, and looks half way to the front, so that it finds you from there as well. */
const eyeOf = (s: number) =>
  function* (m: Clay): Slow {
    const look = v3(s * 0.62, 0.06, 0.78).normalize(),
      ball = v3(s * 0.05, 0.016, 0.05),
      at = (u: number, v: number) => {
        const e = (0.5 - v) * Math.PI;
        return v3(Math.cos(u * tau) * Math.cos(e), Math.sin(u * tau) * Math.cos(e), -Math.sin(e));
      },
      turn = new T.Quaternion().setFromUnitVectors(v3(0, 0, 1), look),
      out = (u: number, v: number) => at(u, v).applyQuaternion(turn);
    yield* sheet(m, 24, 16, lit, (u, v) => out(u, v).multiplyScalar(0.03).add(ball), {
      nor: out,
      tint: (u, v) => {
        // A heavy lid. She has seen better.
        if (out(u, v).y > 0.68) return 0x1c1622;
        // From the middle of what it looks with, outwards: black, violet, a dark line, white.
        const far = 1 - v;
        return far < 0.14 ? 0x140a20 : mixed(far < 0.2 ? 0xe0b4ff : 0x9a3cf0, mixed(0x2a1640, 0xf4ecf4, smoothstep(far, 0.33, 0.38)), smoothstep(far, 0.27, 0.32));
      },
    });
  };
/** The way her neck goes from the head, and where along it the ribbon is. */
const DOWN = v3(0, -0.225, -0.131).normalize(),
  THROAT = DOWN.clone().multiplyScalar(0.165),
  /** Off the front of the neck, square to it. */
  FRONT = v3(0, DOWN.z, -DOWN.y).normalize();
function* bowOf(m: Clay): Slow {
  // Round the neck, twice.
  for (const k of [-0.011, 0.011])
    yield* strand(m, Array.from({ length: 13 }, (_, i) => THROAT.clone().addScaledVector(DOWN, k).add(v3(Math.sin((i / 12) * tau) * 0.047, 0, 0)).addScaledVector(FRONT, Math.cos((i / 12) * tau) * 0.047)), () => 0.012, silk, { n: 6, bits: 24, flat: 0.6, out: () => DOWN, tint: (_, u) => mixed(FOLD, BOW, 0.5 + 0.5 * Math.sin(u * tau)) });
  const knot = THROAT.clone().addScaledVector(FRONT, 0.06);
  yield* sheet(m, 10, 6, silk, (u, v) => {
    const e = (v - 0.5) * Math.PI;
    return knot.clone().add(v3(Math.sin(u * tau) * Math.cos(e) * 0.02, Math.sin(e) * 0.022, Math.cos(u * tau) * Math.cos(e) * 0.016));
  }, { tint: (_, v) => mixed(FOLD, BOW, 0.4 + v * 0.6) });
  // A loop to either side, full and a little tired.
  for (const s of [-1, 1])
    yield* strand(m, [v3(0, 0, 0), v3(s * 0.05, 0.03, 0.012), v3(s * 0.105, 0.034, 0.004), v3(s * 0.118, 0.002, -0.004), v3(s * 0.085, -0.022, 0.002), v3(s * 0.035, -0.012, 0.01), v3(0, 0, 0)].map((p) => p.add(knot)), (t) => 0.008 + 0.026 * Math.sin(Math.PI * t) ** 0.7, silk, {
      n: 8,
      bits: 22,
      flat: 0.22,
      out: () => v3(0, 0, 1).applyAxisAngle(v3(0, 1, 0), Math.PI / 2),
      // Creased out from the knot, light along the upper edge.
      tint: (t, u) => mixed(FOLD, mixed(BOW, 0xc890f0, 0.4 * Math.max(0, Math.sin(u * tau)) ** 3), 0.1 + 0.9 * Math.sin(Math.PI * t) ** 0.6 * (0.62 + 0.38 * Math.sin(u * tau * 2 + t * 5))),
    });
}
/** The two ends of it: they hang straight down, however she holds her head. From the knot. */
function* tailsOf(m: Clay): Slow {
  for (const s of [-1, 1])
    yield* strand(m, [v3(0, 0, 0), v3(s * 0.022, -0.05, 0.008), v3(s * 0.03, -0.11, 0), v3(s * 0.05, -0.17 - s * 0.012, 0.006)], (t) => 0.012 + 0.012 * t, silk, { n: 6, bits: 10, flat: 0.16, out: () => v3(0, 0, 1), tint: (t) => mixed(FOLD, BOW, 0.45 + 0.55 * Math.sin(t * 7 + s) ** 2) });
}
/** Where a blade is ground thin: how far out, and at what height. */
const GROUND: Record<string, [number, number][]> = {
  Upper: [[0.04, -0.007], [0.16, -0.004], [0.3, -0.01], [0.44, -0.021], [0.55, -0.033], [0.622, -0.042]],
  Lower: [[0.04, 0.007], [0.16, -0.001], [0.3, -0.009], [0.44, -0.021], [0.55, -0.033], [0.622, -0.042]],
};
const edgeOf = (which: string) =>
  function* (m: Clay): Slow {
    yield* strand(m, GROUND[which].map(([z, y]) => v3(0, y, z)), (t) => 0.0058 * Math.min(1, 6 * t + 0.2, 3.5 * (1 - t) + 0.12), { ...lit, tint: 0xf6f8ff }, { least: 0.0015, n: 4, bits: 16, flat: 0.55, out: () => v3(1, 0, 0) });
  };

/** Over the paint she shares with her daughters, bone by bone: how much of it is let through (red, green, blue). */
const OVER: [RegExp, [number, number, number]][] = [
  [/^(Upper|Lower)$/, [0.4, 0.42, 0.5]],
  [/^Neck/, [1.2, 1.16, 1.14]],
  [/^(Arm|Fore|Wire|Hem|Tail|Body)/, [0.6, 0.56, 0.72]],
];
/** In black, and a colder black than anything in the room. Only where the blades are ground is there any shine left on them. */
function repaint(skin: T.SkinnedMesh) {
  const g = skin.geometry.clone(),
    { color, skinIndex, skinWeight } = g.attributes,
    rgb = new Float32Array(color.count * 3),
    over = skin.skeleton.bones.map((b) => OVER.find(([n]) => n.test(b.name))?.[1] ?? [1, 1, 1]);
  for (let i = 0; i < color.count; i++) {
    let most = 0;
    for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, most)) most = k;
    const o = over[skinIndex.getComponent(i, most)];
    for (let c = 0; c < 3; c++) rgb[i * 3 + c] = color.getComponent(i, c) * o[c];
  }
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  skin.geometry = g;
}

/** Dress her. In small pieces, while somebody is on the way there. `each` picture: her tails hang, and whatever goes over her goes over this. */
export async function dress(m: Mason, node: T.Object3D, breath?: () => Promise<void>) {
  const bone = (n: string) => node.getObjectByName(n)!,
    on = async (name: string, work: (c: Clay) => Slow) => {
      const c = new Clay();
      await c.knead(work(c), breath);
      const part = c.cast(m);
      bone(name).add(part.node);
      part.node.position.set(0, 0, 0);
      await breath?.();
      return part;
    },
    skin = node.getObjectByName('skin') as T.SkinnedMesh;
  repaint(skin);
  await breath?.();
  const tails = await on('Head', tailsOf),
    worn = [await on('Head', faceOf), await on('Head', eyeOf(1)), await on('Head', eyeOf(-1)), await on('Head', bowOf), tails, await on('Upper', edgeOf('Upper')), await on('Lower', edgeOf('Lower'))],
    q = new T.Quaternion(),
    up = v3(0, 1, 0);
  tails.node.position.copy(THROAT).addScaledVector(FRONT, 0.064);
  return {
    each(yaw: number, like: { uFlash: { value: number }; uFlashAt: { value: T.Vector4 }; uHeat: { value: number } }) {
      tails.node.parent!.getWorldQuaternion(q);
      tails.node.quaternion.setFromAxisAngle(up, yaw).premultiply(q.invert());
      for (const p of worn) {
        [p.skin.uniforms.uFlash.value, p.skin.uniforms.uHeat.value] = [like.uFlash.value, like.uHeat.value];
        p.skin.uniforms.uFlashAt.value.copy(like.uFlashAt.value);
      }
    },
    dispose: () => skin.geometry.dispose(),
  };
}
