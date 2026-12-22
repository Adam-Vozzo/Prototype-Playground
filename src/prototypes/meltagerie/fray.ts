import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, Vector3 } from 'three';
import type { MeshPhysicalMaterial } from 'three';
import type { Particle } from './game';
import type { Tissue } from './surface';

// A torn neck separates into bundles. Each fibre already has two halves,
// coincident at its own weak spot until the instant it snaps.
const bundles = 14, fibres = 16, maxTears = 2;
const steps = 13, sides = 5, rings = 2 * (steps + 1);
const capacity = maxTears * bundles * fibres * rings * sides;
const tau = 2 * Math.PI;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const circle = Array.from({ length: sides }, (_, i) => [Math.cos(i * tau / sides), Math.sin(i * tau / sides)]);
const up = new Vector3(0, 1, 0), right = new Vector3(1, 0, 0);
const along = new Vector3(), across = new Vector3(), tangent = new Vector3();
const side = new Vector3(), cross = new Vector3(), radial = new Vector3(), normal = new Vector3();
const from = new Vector3(), to = new Vector3(), ray = new Vector3();

type Root = {
  pos: Vector3; direction: Vector3; size: number;
  tint?: ReturnType<Tissue['collar']>;
};
const root = (): Root => ({ pos: new Vector3(), direction: new Vector3(), size: 0 });

// All sixteen fibres in a bundle share a meniscus. Start inside the
// particle and stop at its first exit, including any folds draped over it.
function exit(tissue: Tissue, origin: Vector3, target: Vector3, out: Root) {
  const p = out.pos;
  const distance = ray.subVectors(target, origin).length();
  ray.normalize();
  let lo = 0;
  for (let hi = 0.043; hi < distance; hi += 0.043) {
    p.copy(origin).addScaledVector(ray, hi);
    if (tissue.evaluate(p.x, p.y, p.z).density >= 1) { lo = hi; continue; }
    for (let i = 0; i < 6; ++i) {
      const mid = 0.5 * (lo + hi);
      p.copy(origin).addScaledVector(ray, mid);
      if (tissue.evaluate(p.x, p.y, p.z).density >= 1) lo = mid; else hi = mid;
    }
    p.copy(origin).addScaledVector(ray, lo);
    const skin = tissue.evaluate(p.x, p.y, p.z);
    out.direction.copy(ray).lerp(skin.normal, 0.58).normalize();
    return true;
  }
  return false;
}

function spin(seed: number) {
  // Keep the simulation's random sequence independent of the visual effect.
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const groups = [];
  for (let i = 0; i < bundles; i++) {
    const strands = [];
    const angle = i * 2.39996 + rnd() * 0.29;
    const reach = 0.24 + rnd() * 0.56;
    const twist = (rnd() - 0.5) * 1.45;
    const bend = (i % 3 ? 0.85 : 0.34) + rnd() * 0.46;
    const breakTime = 0.15 + 1.03 * (i / (bundles - 1));
    const cut = 0.31 + rnd() * 0.38;
    for (let j = 0; j < fibres; j++) {
      const core = j === 0;
      const feather = core ? 0 : rnd() ** 2;
      const theta = angle + (rnd() - 0.5) * feather * 1.07;
      const tail = theta + twist + (rnd() - 0.5) * feather * 0.53;
      const r = reach + (rnd() - 0.5) * feather * 0.19;
      strands.push({
        ax: r * Math.cos(theta), ay: r * Math.sin(theta),
        bx: r * Math.cos(tail), by: r * Math.sin(tail),
        bend: bend + (rnd() - 0.5) * feather * 0.62,
        phase: rnd() * tau, sag: 0.18 + 0.94 * bend + 0.38 * feather,
        wind: 2.5 * twist + (rnd() - 0.5) * feather * 0.49,
        width: core ? 0.014 + 0.009 * rnd() : (j === 1 ? 0.008 : 0.0021 + 0.0028 * rnd()),
        cut: cut + (rnd() - 0.5) * 0.16,
        // The last, thicker cord in a bundle holds after the hairs around it go.
        snap: breakTime + (core ? 0.245 : rnd() * 0.245 - 0.094),
        duration: 0.28 + rnd() * 0.21, kick: (0.54 + rnd() * 0.7) * (j % 2 ? 1 : -1),
      });
    }
    groups.push({ strands, a: root(), b: root(), gap: 0, end: Math.max(...strands.map(s => s.snap + s.duration)) });
  }
  return groups;
}

type Bundle = ReturnType<typeof spin>[number];
type Strand = Bundle['strands'][number];
type Tear = {
  a: Particle; b: Particle; axis: Vector3; across: Vector3; age: number; span: number;
  groups: Bundle[];
};

export class Fray {
  private tears: Tear[] = [];
  private serial = 1;
  private geometry = new BufferGeometry();
  readonly mesh: Mesh<BufferGeometry, MeshPhysicalMaterial>;
  private position = this.attribute('position', 3);
  private normal = this.attribute('normal', 3);
  private dye = this.attribute('dye', 4);
  private flow = this.attribute('flow', 4);
  private blend = this.attribute('blend', 4);
  private centres = Array.from({ length: rings }, () => new Vector3());
  private radii = new Float32Array(rings);
  private fractions = new Float32Array(rings);
  private count = 0;
  private reduced = false;
  active = false;

  constructor(material: MeshPhysicalMaterial) {
    this.mesh = new Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    const indices = new Uint16Array(capacity / sides / (steps + 1) * steps * sides * 6);
    let k = 0;
    for (let base = 0; base < capacity; base += (steps + 1) * sides) {
      for (let i = 0; i < steps; ++i) for (let j = 0; j < sides; ++j) {
        const a = base + i * sides + j, b = base + i * sides + (j + 1) % sides;
        indices[k++] = a; indices[k++] = b; indices[k++] = a + sides;
        indices[k++] = a + sides; indices[k++] = b; indices[k++] = b + sides;
      }
    }
    this.geometry.setIndex(new BufferAttribute(indices, 1));
    this.reset();
  }

  private attribute(name: string, size: number) {
    const attr = new BufferAttribute(new Float32Array(capacity * size), size).setUsage(DynamicDrawUsage);
    this.geometry.setAttribute(name, attr);
    return attr;
  }

  start(a: Particle, b: Particle) {
    if (a === b) return;
    if (this.tears.length >= maxTears) this.tears.shift();
    const span = a.pos.distanceTo(b.pos);
    this.tears.push({ a, b, span, axis: new Vector3(), across: new Vector3(), age: 0, groups: spin(this.serial++ * 29347) });
  }

  update(dt: number, nodes: readonly Particle[], reduced: boolean) {
    // Keep the mesh dirty for one last frame to remove the lips.
    this.active = this.tears.length > 0;
    this.reduced = reduced;
    let snaps = 0;
    for (let i = this.tears.length - 1; i >= 0; i--) {
      const tear = this.tears[i], { a, b, axis, groups } = tear;
      if (!nodes.includes(a) || !nodes.includes(b)) {
        this.tears.splice(i, 1);
        continue;
      }
      const distance = along.subVectors(b.pos, a.pos).length();
      along.normalize();
      // Parallel transport keeps the bundle from flipping as the grip crosses vertical.
      axis.addScaledVector(along, -axis.dot(along));
      if (axis.lengthSq() < 0.0001) axis.crossVectors(along, Math.abs(along.y) > 0.9 ? right : up);
      axis.normalize();
      tear.across.crossVectors(along, axis);
      const extension = distance / Math.max(0.05, tear.span);
      const old = tear.age;
      const rate = a.matter === 'mercury' ? 1.23 : a.matter === 'cartilage' ? 0.94 : 1;
      tear.age += dt * rate * (1 + 0.38 * clamp(extension - 1));
      let live = false;
      for (const group of groups) {
        if (tear.age < group.end) live = true;
        for (const strand of group.strands) {
          if (old < strand.snap && tear.age >= strand.snap) snaps++;
        }
      }
      if (!live) this.tears.splice(i, 1);
    }
    if (!this.tears.length) {
      this.mesh.visible = false;
      this.geometry.setDrawRange(0, 0);
    }
    return snaps;
  }

  // Run between splatting the bulk and meshing it, so every group sees
  // the same unmodified field and the emerging folds merge into the body.
  attach(tissue: Tissue) {
    for (const tear of this.tears) {
      const { a, b, axis, across, age } = tear;
      const separation = this.reduced ? 1 : 0.69 + 0.31 * smooth(age / 0.34);
      for (const group of tear.groups) {
        group.gap = 0;
        if (age >= group.end || Math.min(a.radius, b.radius) < 0.025) continue;
        const s = group.strands[0], left = group.a, right = group.b;
        from.copy(a.pos).addScaledVector(axis, separation * a.radius * s.ax).addScaledVector(across, separation * a.radius * s.ay);
        to.copy(b.pos).addScaledVector(axis, separation * b.radius * s.bx).addScaledVector(across, separation * b.radius * s.by);
        if (!exit(tissue, from, to, left) || !exit(tissue, to, from, right)) continue;
        const gap = left.pos.distanceTo(right.pos);
        if (gap < 0.07) continue;
        group.gap = gap;
        const wet = smooth((group.end - age) / 0.28) * smooth((gap - 0.07) / 0.25);
        // Small lobes have many overlapping mouths. Limit each one's
        // contribution so the skin still dimples between adjacent roots.
        left.size = Math.min(0.143, a.radius * 0.32 + 0.032, 0.22 * gap);
        right.size = Math.min(0.143, b.radius * 0.32 + 0.032, 0.22 * gap);
        left.tint = tissue.collar(left.pos, left.direction, left.size, wet * Math.min(1, a.radius / 0.38));
        right.tint = tissue.collar(right.pos, right.direction, right.size, wet * Math.min(1, b.radius / 0.38));
      }
    }
  }

  draw(tissue: Tissue) {
    this.count = 0;
    for (const tear of this.tears) {
      along.subVectors(tear.b.pos, tear.a.pos).normalize();
      across.copy(tear.across);
      for (const group of tear.groups) {
        if (!group.gap) continue;
        for (const s of group.strands) {
          if (tear.age < s.snap + s.duration) this.drawFibre(tear, group, s, tissue);
        }
      }
    }
    this.mesh.visible = !!this.count;
    this.geometry.setDrawRange(0, this.count / rings * 2 * steps * 6);
    if (this.count) for (const attr of [this.position, this.normal, this.dye, this.flow, this.blend]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, this.count * attr.itemSize);
      attr.needsUpdate = true;
    }
  }

  private drawFibre(tear: Tear, group: Bundle, s: Strand, tissue: Tissue) {
    const { axis, age, span } = tear;
    const { a, b, gap } = group;
    const first = a.tint!, last = b.tint!;
    const opening = this.reduced ? 1 : smooth(age / 0.38);
    const breadth = Math.min(0.36, 0.151 * gap) * s.bend * (0.4 + 0.6 * opening);
    const sag = Math.min(0.19, 0.061 * gap) * s.sag;
    const wet = smooth(Math.min(tear.a.radius, tear.b.radius) / 0.105) * smooth((gap - 0.07) / 0.14);
    const width = s.width * Math.min(1.35, Math.sqrt(span / gap)) * wet;
    const recoil = clamp((age - s.snap) / s.duration);
    const hold = (1 - recoil) ** 1.65;
    const pulse = Math.sin(Math.PI * recoil);
    const freed = smooth(recoil * 9);
    const neck = smooth((age - s.snap + 0.22) / 0.22);
    const core = s === group.strands[0];
    const flick = this.reduced ? 0 : pulse * s.kick * (core ? 0.125 : 0.038);
    for (let i = 0; i < rings; ++i) {
      const left = i <= steps;
      const v = (left ? i : rings - 1 - i) / steps;
      // Densely sample the flared roots and, after a snap, the free bead.
      const pull = v * (0.1 + 0.9 * v) * (1 - freed) + smooth(v) * freed;
      const travel = (left ? s.cut : 1 - s.cut) * hold;
      const t = left ? pull * travel : 1 - pull * travel;
      const w = 1 - t, arc = 4 * t * w;
      // Bend the whole loose end. A kick confined to the last few rings
      // would push a tip sideways just as the fibre becomes shortest.
      const angle = s.phase + (1 - pull) * 1.82 + 2.65 * recoil;
      const lash = flick * pull * pull * (left ? 1 : -1) * smooth(travel * gap / 0.83);
      const spread = breadth * arc * arc;
      const wind = s.wind * arc * (2 * t - 1);
      const dx = s.ax + (s.bx - s.ax) * t, dy = s.ay + (s.by - s.ay) * t;
      const x = spread * (dx - dy * wind) + lash * Math.cos(angle);
      const y = spread * (dy + dx * wind) + lash * Math.sin(angle);
      // Leave along each mouth's normal, then turn into the direction
      // of tension. Limit the bend to the shoulders even on long pulls.
      const A = t * w * w / (1 + 1.57 * gap * t), B = w * t * t / (1 + 1.57 * gap * w);
      const p = this.centres[i].lerpVectors(a.pos, b.pos, t - A + B)
        .addScaledVector(a.direction, gap * A)
        .addScaledVector(b.direction, gap * B)
        .addScaledVector(axis, x).addScaledVector(across, y);
      p.y -= sag * arc * arc;
      this.fractions[i] = t;
      const distance = gap * Math.min(t, w);
      const root = t < 0.5 ? a : b;
      const tuck = smooth(1 - distance / (0.48 * root.size));
      p.addScaledVector(root.tint!.normal, -tuck * Math.min(0.052, root.size * 0.48));
      const lip = core ? root.size * 1.03 : width * 1.75;
      const socket = lip * Math.exp(-distance / (0.79 * root.size));
      const pinched = width * (1 + (core ? 1.32 : 0.25) * (1 - opening) - neck * v ** 8 * 0.72);
      const bead = (core ? 0.034 : 0.008) * pulse * Math.exp(-((v - 0.91) ** 2) * 137);
      const cap = v === 1 ? 1 - freed : 1;
      const fade = smooth((travel * gap) / (root.size * 1.65));
      this.radii[i] = (pinched + wet * (socket + bead)) * cap * fade * (1 - 0.94 * tuck);
    }
    side.copy(axis);
    for (let i = 0; i < rings; ++i) {
      const p = this.centres[i], r = this.radii[i], t = this.fractions[i];
      const lo = i === steps + 1 ? (recoil ? i : steps - 1) : Math.max(0, i - 1);
      const hi = i === steps ? (recoil ? i : steps + 2) : Math.min(rings - 1, i + 1);
      const d = tangent.subVectors(this.centres[hi], this.centres[lo]).length();
      if (d < 0.00001) tangent.copy(along); else tangent.divideScalar(d);
      const slope = (this.radii[hi] - this.radii[lo]) / Math.max(d, 0.0001);
      if (recoil && i === steps + 1) side.copy(axis);
      cross.crossVectors(tangent, side);
      if (cross.lengthSq() < 0.00001) cross.crossVectors(tangent, Math.abs(tangent.y) > 0.9 ? right : up);
      cross.normalize();
      side.crossVectors(cross, tangent).normalize();
      const mix = smooth(t), inv = 1 - mix;
      const stress = 4 * mix * inv;
      const heat = Math.min(1, first.heat * inv + last.heat * mix + stress * (0.46 + 0.25 * neck));
      const fx = first.flow.x * inv + last.flow.x * mix, fy = first.flow.y * inv + last.flow.y * mix;
      const fz = first.flow.z * inv + last.flow.z * mix;
      const u = first.dye.x * inv + last.dye.x * mix, v = first.dye.y * inv + last.dye.y * mix;
      const wax = first.blend.x * inv + last.blend.x * mix;
      const cartilage = first.blend.y * inv + last.blend.y * mix;
      const foam = first.blend.z * inv + last.blend.z * mix;
      const mercury = first.blend.w * inv + last.blend.w * mix;
      // Hairs thinner than a pixel can share the centreline sample. On
      // the thicker cords evaluate each vertex where it meets the body.
      const centre = tissue.evaluate(p.x, p.y, p.z);
      const perVertex = r > 0.012 && (centre.density > 0.01 || Math.min(t, 1 - t) * gap < 0.22);
      for (let j = 0; j < sides; ++j) {
        const id = this.count++;
        radial.copy(side).multiplyScalar(circle[j][0]).addScaledVector(cross, circle[j][1]);
        const x = p.x + r * radial.x, y = p.y + r * radial.y, z = p.z + r * radial.z;
        const skin = perVertex ? tissue.evaluate(x, y, z) : centre;
        const contact = smooth((skin.density - 0.035) / 0.905);
        normal.copy(radial).addScaledVector(tangent, -slope).normalize().lerp(skin.normal, contact).normalize();
        this.position.setXYZ(id, x, y, z);
        this.normal.setXYZ(id, normal.x, normal.y, normal.z);
        this.dye.setXYZW(id, u + contact * (skin.dye.x - u), v + contact * (skin.dye.y - v),
          heat + contact * (skin.heat - heat), 1 + contact * (skin.cavity - 1));
        this.flow.setXYZW(id, fx + contact * (skin.flow.x - fx), fy + contact * (skin.flow.y - fy),
          fz + contact * (skin.flow.z - fz), contact + (1 - contact) * 3.2 * r);
        this.blend.setXYZW(id, wax + contact * (skin.blend.x - wax), cartilage + contact * (skin.blend.y - cartilage),
          foam + contact * (skin.blend.z - foam), mercury + contact * (skin.blend.w - mercury));
      }
    }
  }

  reset() {
    this.tears.length = 0;
    this.serial = 1;
    this.active = false;
    this.mesh.visible = false;
    this.geometry.setDrawRange(0, 0);
  }

  dispose() {
    this.reset();
    this.geometry.dispose();
  }
}
