import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Vector2, Vector3, Vector4 } from 'three';
import type { Particle, Bond, Matter } from './game';
import type { Filament, Silk } from './silk';
import type { Fray } from './fray';

const fractions: Record<Matter, Vector4> = {
  wax: new Vector4(1, 0, 0, 0), cartilage: new Vector4(0, 1, 0, 0),
  foam: new Vector4(0, 0, 1, 0), mercury: new Vector4(0, 0, 0, 1),
};
type Tint = Particle | Sample;
const blendOf = (source: Tint) => 'blend' in source ? source.blend : fractions[source.matter];
class Sample {
  dye = new Vector2();
  flow = new Vector3();
  blend = new Vector4();
  heat = 0;
  normal = new Vector3();
  cavity = 1;
  density = 0;
  gradient = 0;
}
const point = new Vector3(), tangent = new Vector3(), radial = new Vector3();
const side = new Vector3(), across = new Vector3(), normal = new Vector3();
const rings = 32, sides = 10;
const circle = Array.from({ length: sides }, (_, i) => {
  const a = 2 * Math.PI * i / sides;
  return [Math.cos(a), Math.sin(a)];
});
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

// A compact C2 density kernel. Its support extends beyond its visible radius,
// so two lobes develop a meniscus before their material points meet.
type Kernel = {
  x: number; y: number; z: number;
  range: number; inv: number; strength: number;
  u: number; v: number; heat: number;
  fx: number; fy: number; fz: number;
  blend: Vector4;
};
const corners = [0, 1, 0, 1, 0, 1, 0, 1];
const edges = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
const binSize = 0.46;
const dynamic = (length: number, components = 3) =>
  new BufferAttribute(new Float32Array(length * components), components).setUsage(DynamicDrawUsage);

/**
 * Extract the bulk isosurface from a changing set of particles.
 * Only positive lattice points visit their neighbours. The coarser bins are
 * used for analytic normals, pigment advection and a final Newton projection.
 * The reconstructed surface also casts the shadows.
 */
export class Tissue extends BufferGeometry {
  private field = new Float32Array(0);
  private lookup = new Int32Array(0);
  private inside = new Uint32Array(0);
  private nx = 0;
  private ny = 0;
  private nz = 0;
  private bx = 0;
  private by = 0;
  private x0 = 0;
  private y0 = 0;
  private z0 = 0;
  private h = 0;
  private cells: Kernel[][] = [];
  private kernels: Kernel[] = [];
  private count = 0;
  private positives = 0;
  private verts = 0;
  private indices = 0;
  private values = new Float32Array(8);
  private offsets = new Int32Array(8);
  private pos: BufferAttribute;
  private nor: BufferAttribute;
  private paint: BufferAttribute;
  private flow: BufferAttribute;
  private blend: BufferAttribute;
  private faces: BufferAttribute;
  private samplePoint = new Sample();

  constructor(capacity = 78000) {
    super();
    this.pos = dynamic(capacity);
    this.nor = dynamic(capacity);
    this.paint = dynamic(capacity, 4);
    this.flow = dynamic(capacity, 4);
    this.blend = dynamic(capacity, 4);
    this.faces = new BufferAttribute(new Uint32Array(capacity * 7), 1).setUsage(DynamicDrawUsage);
    this.setAttribute('position', this.pos);
    this.setAttribute('normal', this.nor);
    this.setAttribute('dye', this.paint);
    this.setAttribute('flow', this.flow);
    this.setAttribute('blend', this.blend);
    this.setIndex(this.faces);
    this.setDrawRange(0, 0);
  }

  private drop(x: number, y: number, z: number, r: number, a: Tint, b: Tint = a, t = 0, strength = 1) {
    const range = r * 1.55 + 0.04;
    const k = this.kernels[this.count] ??= {
      x, y, z, range, u: 0, v: 0, heat: 0, inv: 0, strength: 0, fx: 0, fy: 0, fz: 0, blend: new Vector4(),
    };
    k.x = x; k.y = y; k.z = z;
    k.range = range;
    k.inv = 1 / (range * range);
    k.strength = strength / (1 - r * r * k.inv) ** 3;
    const w = 1 - t;
    k.u = a.dye.x * w + b.dye.x * t;
    k.v = a.dye.y * w + b.dye.y * t;
    k.heat = a.heat * w + b.heat * t;
    k.fx = a.flow.x * w + b.flow.x * t;
    k.fy = a.flow.y * w + b.flow.y * t;
    k.fz = a.flow.z * w + b.flow.z * t;
    k.blend.lerpVectors(blendOf(a), blendOf(b), t);
    this.count++;
  }

  private sample(nodes: readonly Particle[], bonds: readonly Bond[]) {
    this.count = 0;
    for (const p of nodes) {
      this.drop(p.pos.x, p.pos.y, p.pos.z, p.radius, p);
      if (p.cut && p.radius > 0.08) this.tornEdge(p, p.cut);
    }
    // Stretched fibres yield thin, drooping threads. Where two regions are
    // compressed the same field fills their creases without internal faces.
    for (const bond of bonds) {
      if (bond.film) this.film(bond, bond.film);
      const { a, b, kind } = bond;
      const A = a.pos, B = b.pos, d = A.distanceTo(B);
      const span = a.radius + b.radius;
      if (d < span * 0.76) continue;
      const extension = 1 - Math.min(1, span / d);
      const r = Math.max(0.071, Math.min(a.radius, b.radius) * (kind === 'weld' ? 0.83 : 0.7) *
        Math.sqrt(1 - extension));
      const start = a.radius * 0.64 / d, end = 1 - b.radius * 0.64 / d;
      const slices = Math.max(1, Math.min(24, Math.round(d * (end - start) / r)));
      for (let i = 0; i < slices; i++) {
        const f = (i + 0.5) / slices, t = start + (end - start) * f;
        const sag = Math.max(0, d - span) * f * (1 - f) * 0.21;
        const flare = extension * (a.radius * (1 - f) ** 3 + b.radius * f ** 3);
        const width = r * (0.86 + (f - 0.5) ** 2) + flare * 0.64;
        this.drop(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t - sag, A.z + (B.z - A.z) * t,
          width, a, b, t);
      }
    }
  }

  // Keep a pulled-out fold on the severed lobe. Its tips contract with
  // the fibres and leave a crease facing the original attachment.
  private tornEdge(p: Particle, cut: Vector3) {
    const r = p.radius;
    const reach = 0.82 + 0.7 * p.tension + 0.24 * p.heat;
    side.set(0, 1, 0);
    if (Math.abs(cut.y) > 0.91) side.set(1, 0, 0);
    side.cross(cut).normalize();
    across.crossVectors(side, cut);
    for (let i = 0; i < 3; ++i) {
      const angle = p.piece * 1.89 + i * 2.09;
      radial.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(across, Math.sin(angle));
      for (let j = 0; j < 3; ++j) {
        const length = (0.57 + reach * j * 0.32) * (1 - i * 0.095);
        point.copy(p.pos).addScaledVector(cut, length * r).addScaledVector(radial, r * (0.43 + j * 0.064));
        const width = r * (0.52 - j * 0.153);
        this.drop(point.x, Math.max(point.y, width * 0.9), point.z, width, p);
      }
    }
  }

  // Two curving ribs carry a yielding lamella. Interpolate across their
  // current shapes so a tug on either side stretches the same skin. Leave
  // an opening in the film when unlike materials have drawn apart.
  private film(rib: Bond, { opposite, row, perforated }: NonNullable<Bond['film']>) {
    const a = rib.a, b = rib.b, c = opposite.a, d = opposite.b;
    const wet = Math.min(1, Math.min(b.radius, d.radius) / 0.082);
    if (wet < 0.46 || row === 0) return;
    const length = Math.max(a.pos.distanceTo(b.pos), c.pos.distanceTo(d.pos));
    const rows = Math.min(9, Math.ceil(length / 0.105));
    for (let j = 0; j < rows; ++j) {
      const t = (j + 0.5) / rows, v = (row + t) / 6;
      const x = a.pos.x + (b.pos.x - a.pos.x) * t;
      const y = a.pos.y + (b.pos.y - a.pos.y) * t;
      const z = a.pos.z + (b.pos.z - a.pos.z) * t;
      const dx = c.pos.x + (d.pos.x - c.pos.x) * t - x;
      const dy = c.pos.y + (d.pos.y - c.pos.y) * t - y;
      const dz = c.pos.z + (d.pos.z - c.pos.z) * t - z;
      const width = Math.hypot(dx, dy, dz);
      const cols = Math.min(25, Math.ceil(width / 0.1));
      for (let i = 1; i < cols; ++i) {
        const u = i / cols, curve = 4 * u * (1 - u);
        if (v > 1 - 0.19 * curve) continue;
        if (perforated && ((u - 0.52) * width) ** 2 + ((v - 0.57) * 2) ** 2 < 0.071) continue;
        const fold = curve * (0.18 * Math.sin(10 * v + 3 * u) - 0.08) * width;
        this.drop(x + dx * u - dz * fold * 0.34, y + dy * u + fold, z + dz * u + dx * fold * 0.34,
          wet * (0.123 - 0.038 * v), b, d, u);
      }
    }
  }

  private bounds(resolution: number, margin: number) {
    let x = Infinity, y = Infinity, z = Infinity, X = -Infinity, Y = -Infinity, Z = -Infinity;
    for (let i = 0; i < this.count; i++) {
      const k = this.kernels[i], r = k.range;
      x = Math.min(x, k.x - r); X = Math.max(X, k.x + r);
      y = Math.min(y, k.y - r); Y = Math.max(Y, k.y + r);
      z = Math.min(z, k.z - r); Z = Math.max(Z, k.z + r);
    }
    x -= margin; y -= margin; z -= margin;
    X += margin; Y += margin; Z += margin;
    const h = this.h = Math.max(resolution, Math.cbrt((X - x) * (Y - y) * (Z - z) / 2600000));
    this.x0 = Math.floor(x / h - 2) * h;
    this.y0 = Math.floor(y / h - 2) * h;
    this.z0 = Math.floor(z / h - 2) * h;
    const nx = this.nx = Math.ceil((X - this.x0) / h) + 3;
    const ny = this.ny = Math.ceil((Y - this.y0) / h) + 3;
    this.nz = Math.ceil((Z - this.z0) / h) + 3;
    const n = nx * ny * this.nz;
    if (n > this.field.length) {
      const cap = Math.ceil(n * 1.42);
      this.field = new Float32Array(cap);
      this.lookup = new Int32Array(cap);
      this.inside = new Uint32Array(cap);
    } else {
      this.field.fill(0, 0, n);
      this.lookup.fill(0, 0, n);
    }
    this.bx = Math.ceil(nx * h / binSize) + 1;
    this.by = Math.ceil(ny * h / binSize) + 1;
    this.offsets.set([0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * (ny + 1), nx * (ny + 1) + 1]);
    for (const cell of this.cells) if (cell) cell.length = 0;
  }

  private splat(k: Kernel) {
    const h = this.h;
    const X = k.x - this.x0, Y = k.y - this.y0, Z = k.z - this.z0, r = k.range;
    const nx = this.nx, plane = nx * this.ny, field = this.field;
    const u0 = Math.ceil((X - r) / h), v0 = Math.ceil((Y - r) / h), w0 = Math.ceil((Z - r) / h);
    const u1 = Math.floor((X + r) / h), v1 = Math.floor((Y + r) / h), w1 = Math.floor((Z + r) / h);
    for (let w = w0; w <= w1; w++) {
      const depth = 1 - (w * h - Z) ** 2 * k.inv;
      for (let v = v0; v <= v1; v++) {
        const d = depth - (v * h - Y) ** 2 * k.inv;
        if (d <= 0) continue;
        let index = w * plane + v * nx + u0;
        for (let u = u0; u <= u1; ++u, ++index) {
          const a = d - (u * h - X) ** 2 * k.inv;
          if (a <= 0) continue;
          const old = field[index];
          field[index] = old + a * a * a * k.strength;
          if (old < 1 && field[index] >= 1) this.inside[this.positives++] = index;
        }
      }
    }
    for (let z = Math.floor((Z - r) / binSize); z <= (Z + r) / binSize; ++z) {
      for (let y = Math.floor((Y - r) / binSize); y <= (Y + r) / binSize; ++y) {
        for (let x = Math.floor((X - r) / binSize); x <= (X + r) / binSize; ++x) {
          const cell = x + this.bx * (y + this.by * z);
          (this.cells[cell] ??= []).push(k);
        }
      }
    }
  }

  private vertex(index: number) {
    const found = this.lookup[index];
    if (found) return found - 1;
    const f = this.values;
    for (let i = 0; i < 8; i++) f[i] = this.field[index + this.offsets[i]] - 1;
    let x = 0, y = 0, z = 0, count = 0;
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i], b = edges[i + 1];
      if ((f[a] >= 0) === (f[b] >= 0)) continue;
      const t = f[a] / (f[a] - f[b]);
      x += i < 8 ? t : corners[a];
      y += i >= 8 && i < 16 ? t : (a >> 1) & 1;
      z += i >= 16 ? t : (a >> 2);
      count++;
    }
    const h = this.h;
    x = ((index % this.nx) + x / count) * h;
    y = ((Math.floor(index / this.nx) % this.ny) + y / count) * h;
    z = (Math.floor(index / (this.nx * this.ny)) + z / count) * h;
    const cell = Math.floor(x / binSize) + this.bx *
      (Math.floor(y / binSize) + this.by * Math.floor(z / binSize));
    x += this.x0; y += this.y0; z += this.z0;
    const surface = this.evaluate(x, y, z, cell);
    const push = Math.max(-0.36 * h, Math.min(0.36 * h, (surface.density - 1) / surface.gradient));
    const id = this.verts++, n = surface.normal;
    this.pos.setXYZ(id, x + n.x * push, y + n.y * push, z + n.z * push);
    this.nor.setXYZ(id, n.x, n.y, n.z);
    this.flow.setXYZW(id, surface.flow.x, surface.flow.y, surface.flow.z, 1);
    surface.blend.toArray(this.blend.array, 4 * id);
    this.paint.setXYZW(id, surface.dye.x, surface.dye.y, surface.heat, surface.cavity);
    this.lookup[index] = id + 1;
    return id;
  }

  private bin(x: number, y: number, z: number) {
    return Math.floor((x - this.x0) / binSize) + this.bx *
      (Math.floor((y - this.y0) / binSize) + this.by * Math.floor((z - this.z0) / binSize));
  }

  // The default result is scratch storage, valid until the next sample.
  evaluate(x: number, y: number, z: number, cell = this.bin(x, y, z), out = this.samplePoint) {
    let gx = 0, gy = 0, gz = 0, density = 0, u = 0, v = 0, heat = 0, magnitude = 0;
    let fx = 0, fy = 0, fz = 0;
    let wax = 0, cartilage = 0, foam = 0, mercury = 0;
    const kernels = this.cells[cell] ?? [];
    for (let i = 0; i < kernels.length; i++) {
      const k = kernels[i], dx = x - k.x, dy = y - k.y, dz = z - k.z;
      const d = 1 - (dx * dx + dy * dy + dz * dz) * k.inv;
      if (d <= 0) continue;
      const s = d * d * k.strength, w = s * d;
      const g = s * (6 * k.inv);
      density += w; u += w * k.u; v += w * k.v; heat += w * k.heat;
      fx += w * k.fx; fy += w * k.fy; fz += w * k.fz;
      wax += w * k.blend.x; cartilage += w * k.blend.y;
      foam += w * k.blend.z; mercury += w * k.blend.w;
      gx += g * dx; gy += g * dy; gz += g * dz;
      magnitude += g * Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    const len = Math.max(0.00001, Math.sqrt(gx * gx + gy * gy + gz * gz));
    const w = 1 / Math.max(0.001, density);
    out.density = density;
    out.gradient = len;
    out.normal.set(gx / len, gy / len, gz / len);
    out.flow.set(fx * w, fy * w, fz * w);
    out.blend.set(wax * w, cartilage * w, foam * w, mercury * w);
    out.dye.set(u * w, v * w);
    out.heat = heat * w;
    // Opposing gradients identify squeezed, shadowed fissures in the skin.
    out.cavity = Math.min(1, len / (magnitude + 0.0001));
    return out;
  }

  // Both the resting silk and a tearing bundle pull out a little of the
  // existing skin. Sample the actual mouth, which may be on a different
  // fold than the particle underneath it.
  collar(pos: Vector3, direction: Vector3, r: number, wet: number) {
    const tint = this.evaluate(pos.x, pos.y, pos.z, undefined, new Sample());
    // A broad, shallow collar under the skin and a smaller lip above it.
    // Leave the smaller kernel below the iso threshold on its own.
    this.drop(pos.x, pos.y, pos.z, r, tint, tint, 0, wet * 0.49);
    point.copy(pos).addScaledVector(direction, r * 0.64);
    this.drop(point.x, point.y, point.z, r * 0.68, tint, tint, 0, wet * 0.31);
    return tint;
  }

  private mouth(f: Filament, end: boolean) {
    const { start, path, length, fine, wet } = f;
    const t = end ? f.end : start;
    const dt = (end ? -1 : 1) * (f.end - start) / length;
    const r = Math.min(length * 0.22, fine ? 0.064 : 0.108);
    const pos = path.getPoint(t, point);
    path.getPoint(t + dt * r * 0.64, tangent).sub(pos).divideScalar(r * 0.64);
    return this.collar(pos, tangent, r, wet);
  }

  // The filament waist can be narrower than a grid cell by an order of
  // magnitude. Sweep it directly into the same draw buffer so two threads
  // can run side by side without the lattice filling the gap.
  private bridge(f: Filament, a: Sample, b: Sample) {
    const { path, length, start, end, wet, fine, seed } = f;
    const base = this.verts;
    const width = wet * (fine ? 0.008 : 0.015) / Math.sqrt(Math.max(length, 0.64));
    const flare = wet * Math.min(length * 0.21, fine ? 0.059 : 0.098);
    const falloff = Math.min(length * 0.18, fine ? 0.069 : 0.107);
    const bead = 0.31 + seed * 0.38;
    const mixAtRing = new Vector4(), materials = new Vector4();
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, u = start + t * (end - start);
      const centre = path.getPoint(u, point);
      tangent.subVectors(path.v1, path.v0).multiplyScalar(1 - u)
        .addScaledVector(path.v2, u).addScaledVector(path.v1, -u).normalize();
      across.crossVectors(tangent, f.side).normalize();
      side.crossVectors(across, tangent).normalize();
      const left = Math.exp(-length * t / falloff), right = Math.exp(-length * (1 - t) / falloff);
      const drop = Math.exp(-((t - bead) ** 2) * 165) * wet * (fine ? 0.005 : 0.021);
      // Turn the open rims inwards under the collar. This also buries the
      // outside edge of a strand that meets the surface at a grazing angle.
      const tuck = smooth(1 - Math.min(t, 1 - t) * length / (0.58 * falloff));
      centre.addScaledVector(t < 0.5 ? a.normal : b.normal, -0.036 * tuck);
      const radius = (width + flare * (left + right) + drop) * (1 - 0.94 * tuck);
      const slope = flare * (right - left) / falloff - 330 * (t - bead) * drop / length;
      const mix = smooth(t);
      mixAtRing.lerpVectors(a.blend, b.blend, mix);
      const dyeX = a.dye.x + (b.dye.x - a.dye.x) * mix;
      const dyeY = a.dye.y + (b.dye.y - a.dye.y) * mix;
      const heat = a.heat + (b.heat - a.heat) * mix;
      const fx = a.flow.x + (b.flow.x - a.flow.x) * mix;
      const fy = a.flow.y + (b.flow.y - a.flow.y) * mix;
      const fz = a.flow.z + (b.flow.z - a.flow.z) * mix;
      for (let j = 0; j < sides; j++) {
        const id = this.verts++;
        radial.copy(side).multiplyScalar(circle[j][0]).addScaledVector(across, circle[j][1]);
        const x = centre.x + radial.x * radius, y = centre.y + radial.y * radius, z = centre.z + radial.z * radius;
        const skin = this.evaluate(x, y, z);
        const contact = smooth((skin.density - 0.06) / 0.9);
        // The normals, material point and displacement converge on the
        // body's values at the lip. A hair-thin waist only ripples slightly.
        normal.copy(radial).addScaledVector(tangent, -slope).normalize().lerp(skin.normal, contact).normalize();
        this.pos.setXYZ(id, x, y, z);
        this.nor.setXYZ(id, normal.x, normal.y, normal.z);
        materials.lerpVectors(mixAtRing, skin.blend, contact).toArray(this.blend.array, 4 * id);
        this.paint.setXYZW(id, dyeX + contact * (skin.dye.x - dyeX), dyeY + contact * (skin.dye.y - dyeY),
          heat + contact * (skin.heat - heat), 1 + contact * (skin.cavity - 1));
        this.flow.setXYZW(id, fx + contact * (skin.flow.x - fx), fy + contact * (skin.flow.y - fy),
          fz + contact * (skin.flow.z - fz), contact + (1 - contact) * Math.min(1, 3.3 * radius));
        if (i === rings) continue;
        const next = base + i * sides + (j + 1) % sides;
        const q = this.faces.array, at = this.indices;
        q[at] = id; q[at + 1] = next; q[at + 2] = id + sides;
        q[at + 3] = id + sides; q[at + 4] = next; q[at + 5] = next + sides;
        this.indices += 6;
      }
    }
  }

  private quad(index: number, a: number, b: number) {
    const i = this.indices;
    const q = this.faces.array;
    const p0 = this.vertex(index), p1 = this.vertex(index - a);
    const p2 = this.vertex(index - a - b), p3 = this.vertex(index - b);
    q[i] = p0; q[i + 1] = p1; q[i + 2] = p2;
    q[i + 3] = p2; q[i + 4] = p3; q[i + 5] = p0;
    this.indices += 6;
  }

  rebuild(nodes: readonly Particle[], bonds: readonly Bond[], spacing: number, silk?: Silk, fray?: Fray) {
    if (!nodes.length) { this.setDrawRange(0, 0); return; }
    this.sample(nodes, bonds);
    this.bounds(spacing, silk || fray?.active ? 0.23 : 0);
    this.verts = this.indices = this.positives = 0;
    const bulk = this.count;
    for (let i = 0; i < bulk; ++i) this.splat(this.kernels[i]);
    // Locate all exits against the unmodified skin before adding any lips.
    const bridges = silk?.exposed(p => this.evaluate(p.x, p.y, p.z).density).map(f =>
      ({ f, a: this.mouth(f, false), b: this.mouth(f, true) }));
    fray?.attach(this);
    for (let i = bulk; i < this.count; ++i) this.splat(this.kernels[i]);
    const y = this.nx, z = this.nx * this.ny, f = this.field;
    for (let k = 0; k < this.positives; k++) {
      const i = this.inside[k];
      if (f[i + 1] < 1) this.quad(i, y, z);
      if (f[i + y] < 1) this.quad(i, z, 1);
      if (f[i + z] < 1) this.quad(i, 1, y);
      if (f[i - 1] < 1) this.quad(i - 1, z, y);
      if (f[i - y] < 1) this.quad(i - y, 1, z);
      if (f[i - z] < 1) this.quad(i - z, y, 1);
    }
    if (bridges) for (const { f, a, b } of bridges) this.bridge(f, a, b);
    // A deeply folded mass may outgrow its vertex budget. Remesh it more
    // coarsely instead of reallocating WebGL buffers during a throw.
    if (this.verts > this.pos.count || this.indices > this.faces.count) {
      this.rebuild(nodes, bonds, this.h * 1.25, silk, fray);
      return;
    }
    fray?.draw(this);
    this.setDrawRange(0, this.indices);
    for (const attr of [this.pos, this.nor, this.paint, this.flow, this.blend, this.faces]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, attr === this.faces ? this.indices : this.verts * attr.itemSize);
      attr.needsUpdate = true;
    }
    this.boundingSphere = null;
  }
}
