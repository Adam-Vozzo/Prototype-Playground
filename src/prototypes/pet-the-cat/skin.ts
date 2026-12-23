/**
 * Skins the cat on the CPU, once per frame, into two small textures that every fur layer, guard
 * hair and shadow pass reads. Keeping it on the CPU means the finger can be ray-tested against
 * exactly what's on screen, and the flesh can give way under it.
 */
import { DataTexture, FloatType, NearestFilter, RGBAFormat, type Vector3 } from 'three';
import type { CatData } from './data';
import { Rig } from './rig';

/** A fingertip resting on the cat, in cat space. */
export interface Dent {
  x: number; y: number; z: number;
  nx: number; ny: number; nz: number;
  radius: number;
  depth: number;
  /** How far the skin is dragged along with the finger. */
  sx: number; sy: number; sz: number;
}

export interface Hit {
  /** Position and outward normal in cat space. */
  x: number; y: number; z: number;
  nx: number; ny: number; nz: number;
  t: number;
  /** Rest-pose position, which says what part of the cat this is. */
  rx: number; ry: number; rz: number;
  vertex: number;
}

export const TEX_W = 128;

/**
 * The loose skin where thighs and shoulders join the trunk. On its feet a cat swings those legs a
 * long way, so here the pull of each bone is spread much wider than the resting poses need, and
 * the flank stretches instead of creasing.
 */
interface Loose {
  ids: Uint16Array;
  /** PULLS bones and weights for each of `ids`. */
  bone: Uint8Array;
  weight: Float32Array;
}
const PULLS = 6;
/** How many times over it's shared out between neighbours. */
const SPREAD = 30;

export class Skin {
  readonly count: number;
  readonly pos: Float32Array;
  readonly nrm: Float32Array;
  readonly posTex: DataTexture;
  readonly frameTex: DataTexture;
  /** Height rows of the textures. */
  readonly rows: number;
  private posData: Float32Array;
  private frameData: Float32Array;
  private tan: Float32Array;
  private base: Float32Array;
  private tri: Uint16Array;
  private blinkIds: Uint16Array;
  private breath: Float32Array;
  /** 0 around the eyes, where there's no loose flesh to push about, 1 everywhere else. */
  private give: Float32Array;
  private mat = new Float64Array(12);
  private loose: Loose;

  constructor(readonly data: CatData, readonly rig: Rig) {
    const n = (this.count = data.count);
    this.rows = Math.ceil(n / TEX_W);
    this.pos = new Float32Array(n * 3);
    this.nrm = new Float32Array(n * 3);
    this.tan = new Float32Array(n * 3);
    this.base = data.position.slice();
    this.posData = new Float32Array(TEX_W * this.rows * 4);
    this.frameData = new Float32Array(TEX_W * this.rows * 4);
    const tex = (d: Float32Array<ArrayBuffer>) => {
      const t = new DataTexture(d, TEX_W, this.rows, RGBAFormat, FloatType);
      t.minFilter = t.magFilter = NearestFilter;
      t.needsUpdate = true;
      return t;
    };
    this.posTex = tex(this.posData as Float32Array<ArrayBuffer>);
    this.frameTex = tex(this.frameData as Float32Array<ArrayBuffer>);
    this.tri = data.index.map((i) => data.weld[i]);
    const b = data.morph.blink;
    this.blinkIds = Uint16Array.from({ length: n }, (_, i) => i).filter((i) => Math.abs(b[i * 3]) + Math.abs(b[i * 3 + 1]) + Math.abs(b[i * 3 + 2]) > 1e-4);
    const { J, id } = rig;
    this.give = Float32Array.from({ length: n }, (_, i) => {
      let near = Infinity;
      for (const e of [id.eyeL, id.eyeR]) near = Math.min(near, Math.hypot(...[0, 1, 2].map((k) => data.position[i * 3 + k] - J[e * 3 + k])));
      const t = Math.min(1, Math.max(0, (near - 1.7) / 1.9));
      return t * t * (3 - 2 * t);
    });
    this.loose = this.slacken();
    // Ribs swell most behind the elbows, the belly a little less.
    this.breath = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const y = data.position[i * 3 + 1], z = data.position[i * 3 + 2];
      const along = Math.exp(-(((z - 0.5) / 8.5) ** 2));
      this.breath[i] = along * Math.min(1, Math.max(0, (y - 14) / 3)) * Math.min(1, Math.max(0.25, (27 - y) / 6));
    }
  }

  private slacken(): Loose {
    const { data, rig, tri, count } = this, nb = rig.n, own = new Set(['femu', 'tibi', 'hume', 'fore'].flatMap((b) => [rig.id[b + 'L'], rig.id[b + 'R']]));
    const links: Set<number>[] = Array.from({ length: count }, () => new Set());
    for (let t = 0; t < tri.length; t += 3)
      for (let e = 0; e < 3; e++) {
        const a = tri[t + e], b = tri[t + ((e + 1) % 3)];
        links[a].add(b);
        links[b].add(a);
      }
    // start from skin that's partly limb and partly trunk, and fade out a few rings away from it
    const away = new Map<number, number>();
    for (let i = 0; i < count; i++) {
      let w = 0;
      for (let c = 0; c < 4; c++) if (own.has(data.bone[i * 4 + c])) w += data.weight[i * 4 + c] / 255;
      if (w > 0.04 && w < 0.96) away.set(i, 0);
    }
    const RINGS = 7;
    for (let ring = 1; ring <= RINGS; ring++) for (const i of [...away.keys()]) for (const j of links[i]) if (!away.has(j)) away.set(j, ring);
    const ids = [...away.keys()], slot = new Map(ids.map((v, k) => [v, k])), free = ids.map((v) => (1 - away.get(v)! / (RINGS + 1)) * 0.6);
    let now = new Float32Array(ids.length * nb), next = now.slice();
    ids.forEach((v, k) => { for (let c = 0; c < 4; c++) now[k * nb + data.bone[v * 4 + c]] += data.weight[v * 4 + c] / 255; });
    const rings = ids.map((v) => [...links[v]].flatMap((j) => slot.get(j) ?? [])), used = Array.from({ length: nb }, (_, b) => b).filter((b) => ids.some((_, k) => now[k * nb + b] > 0));
    for (let pass = 0; pass < SPREAD; pass++) {
      for (let k = 0; k < ids.length; k++) {
        const ring = rings[k], a = free[k];
        for (const b of used) {
          let sum = 0;
          for (let j = 0; j < ring.length; j++) sum += now[ring[j] * nb + b];
          next[k * nb + b] = now[k * nb + b] * (1 - a) + (sum / ring.length) * a;
        }
      }
      [now, next] = [next, now];
    }
    const bone = new Uint8Array(ids.length * PULLS), weight = new Float32Array(ids.length * PULLS);
    ids.forEach((_, k) => {
      const top = used.slice().sort((a, b) => now[k * nb + b] - now[k * nb + a]).slice(0, PULLS);
      const sum = top.reduce((s, b) => s + now[k * nb + b], 0);
      top.forEach((b, c) => { bone[k * PULLS + c] = b; weight[k * PULLS + c] = now[k * nb + b] / sum; });
    });
    return { ids: Uint16Array.from(ids), bone, weight };
  }

  /** Breed build: weights for the cobby, slim and folded-ear shapes. */
  shape(w: Record<string, number>, head = 1, ears = 1) {
    const { data, base, rig } = this;
    base.set(data.position);
    this.headScale = head;
    for (const [name, k] of Object.entries(w)) {
      const m = this.data.morph[name];
      if (!m || !k) continue;
      for (let i = 0; i < m.length; i++) base[i] += m[i] * k;
    }
    // Bigger heads and ears grow about their own joints.
    const { J, id } = rig;
    const scale = (i: number, joint: number, s: number) => {
      for (let c = 0; c < 3; c++) base[i * 3 + c] = J[joint * 3 + c] + (base[i * 3 + c] - J[joint * 3 + c]) * s;
    };
    const skull = new Set(['head', 'jaw', 'earL', 'earR', 'eyeL', 'eyeR'].map((n) => id[n]));
    for (let i = 0; i < this.count; i++) {
      let h = 0, l = 0, r = 0;
      for (let c = 0; c < 4; c++) {
        const b = data.bone[i * 4 + c], v = data.weight[i * 4 + c] / 255;
        if (skull.has(b)) h += v;
        if (b === id.earL) l += v;
        if (b === id.earR) r += v;
      }
      if (l) scale(i, id.earL, 1 + (ears - 1) * l);
      if (r) scale(i, id.earR, 1 + (ears - 1) * r);
      if (h) scale(i, id.head, 1 + (head - 1) * h);
    }
  }
  headScale = 1;

  update(poses: [string, number][], blinkL: number, blinkR: number, breath: number, purr: number, dents: Dent[], raised: [number, number] = [0, 0]) {
    const { data, rig, base, pos, tan, mat, breath: ribs } = this;
    const { bone, weight, flow } = data;
    const { R, X, J } = rig;
    const n = this.count;
    const nb = rig.n;
    // translation part of each bone's skinning matrix
    const T = new Float64Array(nb * 3);
    for (let b = 0; b < nb; b++) {
      const o = b * 9, jx = J[b * 3], jy = J[b * 3 + 1], jz = J[b * 3 + 2];
      T[b * 3] = X[b * 3] - (R[o] * jx + R[o + 1] * jy + R[o + 2] * jz);
      T[b * 3 + 1] = X[b * 3 + 1] - (R[o + 3] * jx + R[o + 4] * jy + R[o + 5] * jz);
      T[b * 3 + 2] = X[b * 3 + 2] - (R[o + 6] * jx + R[o + 7] * jy + R[o + 8] * jz);
    }
    const blink = data.morph.blink;
    const saved: number[] = [];
    if (blinkL || blinkR)
      for (const i of this.blinkIds) {
        const left = base[i * 3] > 0, k = left ? blinkL : blinkR, e = (left ? rig.id.eyeL : rig.id.eyeR) * 3, h = rig.id.head * 3, s = this.headScale;
        const ex = J[h] + (J[e] - J[h]) * s, ey = J[h + 1] + (J[e + 1] - J[h + 1]) * s, ez = J[h + 2] + (J[e + 2] - J[h + 2]) * s;
        let x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
        saved.push(x, y, z);
        const open = Math.hypot(x - ex, y - ey, z - ez);
        x += blink[i * 3] * k; y += blink[i * 3 + 1] * k; z += blink[i * 3 + 2] * k;
        // lids slide round the eyeball rather than straight through it
        const now = Math.hypot(x - ex, y - ey, z - ez) || 1, least = Math.min(open, 1.37 * s);
        const q = now < least ? least / now : 1;
        base[i * 3] = ex + (x - ex) * q; base[i * 3 + 1] = ey + (y - ey) * q; base[i * 3 + 2] = ez + (z - ez) * q;
      }
    const active = poses.filter(([, w]) => w > 0.001).map(([k, w]) => ({ w, d: data.morph['pose_' + k], ao: data.ao[k] }));
    const total = active.reduce((s, a) => s + a.w, 0) || 1;
    for (let i = 0; i < n; i++) {
      mat.fill(0);
      for (let k = 0; k < 4; k++) {
        const w = weight[i * 4 + k] / 255;
        if (!w) break;
        const b = bone[i * 4 + k], o = b * 9;
        mat[0] += w * R[o]; mat[1] += w * R[o + 1]; mat[2] += w * R[o + 2]; mat[3] += w * T[b * 3];
        mat[4] += w * R[o + 3]; mat[5] += w * R[o + 4]; mat[6] += w * R[o + 5]; mat[7] += w * T[b * 3 + 1];
        mat[8] += w * R[o + 6]; mat[9] += w * R[o + 7]; mat[10] += w * R[o + 8]; mat[11] += w * T[b * 3 + 2];
      }
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      let px = mat[0] * x + mat[1] * y + mat[2] * z + mat[3];
      let py = mat[4] * x + mat[5] * y + mat[6] * z + mat[7];
      let pz = mat[8] * x + mat[9] * y + mat[10] * z + mat[11];
      let cx = 0, cy = 0, cz = 0, ao = 0;
      for (const a of active) {
        cx += a.d[i * 3] * a.w; cy += a.d[i * 3 + 1] * a.w; cz += a.d[i * 3 + 2] * a.w;
        ao += a.ao[i] * a.w;
      }
      const o = bone[i * 4] * 9;
      px += R[o] * cx + R[o + 1] * cy + R[o + 2] * cz;
      py += R[o + 3] * cx + R[o + 4] * cy + R[o + 5] * cz;
      pz += R[o + 6] * cx + R[o + 7] * cy + R[o + 8] * cz;
      const q = ribs[i];
      if (q > 0.02) {
        const s = q * breath;
        px += this.nrm[i * 3] * s; py += this.nrm[i * 3 + 1] * s; pz += this.nrm[i * 3 + 2] * s;
      }
      pos[i * 3] = px; pos[i * 3 + 1] = py + purr * q; pos[i * 3 + 2] = pz;
      const fx = flow[i * 3], fy = flow[i * 3 + 1], fz = flow[i * 3 + 2];
      tan[i * 3] = mat[0] * fx + mat[1] * fy + mat[2] * fz;
      tan[i * 3 + 1] = mat[4] * fx + mat[5] * fy + mat[6] * fz;
      tan[i * 3 + 2] = mat[8] * fx + mat[9] * fy + mat[10] * fz;
      this.posData[i * 4 + 3] = ao / total / 255;
    }
    if (saved.length) {
      let s = 0;
      for (const i of this.blinkIds) {
        base[i * 3] = saved[s++]; base[i * 3 + 1] = saved[s++]; base[i * 3 + 2] = saved[s++];
      }
    }
    const up = Math.min(1, (1.2 * poses.reduce((s, [k, w]) => s + (k === 'stand' ? w : 0), 0)) / total);
    if (up > 0.02 || raised[1] > 0.02) {
      const { ids, bone: by, weight: pull } = this.loose;
      for (let n = 0; n < ids.length; n++) {
        const i = ids[n], x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
        const much = Math.max(up, z > -2 ? raised[1] * Math.min(1, Math.max(0, (raised[0] ? -x : x) + 0.5)) : 0);
        if (!much) continue;
        // how much further the wider pull takes it than the usual one did
        let dx = 0, dy = 0, dz = 0;
        for (let k = 0; k < PULLS + 4; k++) {
          const wide = k < PULLS, w = wide ? pull[n * PULLS + k] : -weight[i * 4 + k - PULLS] / 255;
          if (!w) continue;
          const b = wide ? by[n * PULLS + k] : bone[i * 4 + k - PULLS], o = b * 9;
          dx += w * (R[o] * x + R[o + 1] * y + R[o + 2] * z + T[b * 3]);
          dy += w * (R[o + 3] * x + R[o + 4] * y + R[o + 5] * z + T[b * 3 + 1]);
          dz += w * (R[o + 6] * x + R[o + 7] * y + R[o + 8] * z + T[b * 3 + 2]);
        }
        pos[i * 3] += dx * much; pos[i * 3 + 1] += dy * much; pos[i * 3 + 2] += dz * much;
      }
    }
    for (const d of dents) this.press(d);
    this.normals();
    this.upload();
  }

  /** Soft flesh and loose skin: sink under the fingertip, bulge around it, slide with it. */
  private press(d: Dent) {
    const { pos, nrm, give } = this;
    const reach = d.radius * 3.4;
    const r2 = reach * reach;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i] - d.x, y = pos[i + 1] - d.y, z = pos[i + 2] - d.z;
      const q = x * x + y * y + z * z;
      if (q > r2) continue;
      const face = nrm[i] * d.nx + nrm[i + 1] * d.ny + nrm[i + 2] * d.nz;
      if (face < -0.2) continue;
      const k = Math.sqrt(q) / d.radius;
      const f = Math.min(1, face * 1.4 + 0.3) * give[i / 3];
      const sink = (-Math.exp(-k * k * 0.9) + 0.16 * Math.exp(-((k - 1.9) ** 2) * 1.6)) * d.depth * f;
      const slide = Math.exp(-k * k * 0.22) * f;
      pos[i] += d.nx * sink + d.sx * slide;
      pos[i + 1] += d.ny * sink + d.sy * slide;
      pos[i + 2] += d.nz * sink + d.sz * slide;
    }
  }

  private normals() {
    const { pos, nrm, tri } = this;
    nrm.fill(0);
    for (let i = 0; i < tri.length; i += 3) {
      const a = tri[i] * 3, b = tri[i + 1] * 3, c = tri[i + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      nrm[a] += x; nrm[a + 1] += y; nrm[a + 2] += z;
      nrm[b] += x; nrm[b + 1] += y; nrm[b + 2] += z;
      nrm[c] += x; nrm[c + 1] += y; nrm[c + 2] += z;
    }
    // where an ear meets the head it's shaded as the head, so the join doesn't show
    const { foot, footWeights: fw } = this.data;
    for (let i = 0; i < foot.length; i += 4) {
      const e = foot[i] * 3, k = fw[i] / 255, own = (1 - k) / (Math.hypot(nrm[e], nrm[e + 1], nrm[e + 2]) || 1);
      for (let c = 0; c < 3; c++) nrm[e + c] *= own;
      for (let j = 1; j < 4; j++) {
        const h = foot[i + j] * 3, w = (k * fw[i + j]) / 255 / (Math.hypot(nrm[h], nrm[h + 1], nrm[h + 2]) || 1);
        for (let c = 0; c < 3; c++) nrm[e + c] += nrm[h + c] * w;
      }
    }
  }

  private upload() {
    const { pos, nrm, tan, posData, frameData } = this;
    for (let i = 0, j = 0; i < pos.length; i += 3, j += 4) {
      let x = nrm[i], y = nrm[i + 1], z = nrm[i + 2];
      const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      nrm[i] = x *= l; nrm[i + 1] = y *= l; nrm[i + 2] = z *= l;
      posData[j] = pos[i]; posData[j + 1] = pos[i + 1]; posData[j + 2] = pos[i + 2];
      let tx = tan[i], ty = tan[i + 1], tz = tan[i + 2];
      const d = tx * x + ty * y + tz * z;
      tx -= x * d; ty -= y * d; tz -= z * d;
      const m = 1 / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1);
      octa(frameData, j, x, y, z);
      octa(frameData, j + 2, tx * m, ty * m, tz * m);
    }
    this.posTex.needsUpdate = true;
    this.frameTex.needsUpdate = true;
  }

  /** Nearest front-facing triangle along a ray in cat space. `fat` lets near misses land on the fur. */
  cast(o: Vector3, d: Vector3, fat = 0): Hit | null {
    const { pos, nrm, tri } = this;
    const position = this.data.position;
    let best = Infinity, bi = -1, bu = 0, bv = 0;
    for (let i = 0; i < tri.length; i += 3) {
      const a = tri[i] * 3, b = tri[i + 1] * 3, c = tri[i + 2] * 3;
      const ax = pos[a] + nrm[a] * fat, ay = pos[a + 1] + nrm[a + 1] * fat, az = pos[a + 2] + nrm[a + 2] * fat;
      const e1x = pos[b] + nrm[b] * fat - ax, e1y = pos[b + 1] + nrm[b + 1] * fat - ay, e1z = pos[b + 2] + nrm[b + 2] * fat - az;
      const e2x = pos[c] + nrm[c] * fat - ax, e2y = pos[c + 1] + nrm[c + 1] * fat - ay, e2z = pos[c + 2] + nrm[c + 2] * fat - az;
      const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (det < 1e-9) continue; // back faces
      const tx = o.x - ax, ty = o.y - ay, tz = o.z - az;
      const u = tx * px + ty * py + tz * pz;
      if (u < 0 || u > det) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
      const v = d.x * qx + d.y * qy + d.z * qz;
      if (v < 0 || u + v > det) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (t > 0 && t < best) {
        best = t; bi = i; bu = u / det; bv = v / det;
      }
    }
    if (bi < 0) return null;
    const a = tri[bi] * 3, b = tri[bi + 1] * 3, c = tri[bi + 2] * 3;
    const w = 1 - bu - bv;
    const mix = (s: Float32Array, k: number) => s[a + k] * w + s[b + k] * bu + s[c + k] * bv;
    let nx = mix(nrm, 0), ny = mix(nrm, 1), nz = mix(nrm, 2);
    const l = 1 / (Math.hypot(nx, ny, nz) || 1);
    nx *= l; ny *= l; nz *= l;
    return {
      x: mix(pos, 0), y: mix(pos, 1), z: mix(pos, 2), nx, ny, nz, t: best,
      rx: mix(position, 0), ry: mix(position, 1), rz: mix(position, 2),
      vertex: tri[bi + (bu > bv ? (bu > w ? 1 : 0) : bv > w ? 2 : 0)],
    };
  }

  /** Which way the coat lies at a vertex, in cat space. */
  lie(v: number): [number, number, number] {
    const { tan } = this, l = Math.hypot(tan[v * 3], tan[v * 3 + 1], tan[v * 3 + 2]) || 1;
    return [tan[v * 3] / l, tan[v * 3 + 1] / l, tan[v * 3 + 2] / l];
  }

  dispose() {
    this.posTex.dispose();
    this.frameTex.dispose();
  }
}

/** Octahedral unit vector in two floats. */
function octa(out: Float32Array, o: number, x: number, y: number, z: number) {
  const s = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1);
  x *= s; y *= s; z *= s;
  if (z < 0) {
    const ox = x;
    x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1);
    y = (1 - Math.abs(ox)) * (y >= 0 ? 1 : -1);
  }
  out[o] = x;
  out[o + 1] = y;
}
