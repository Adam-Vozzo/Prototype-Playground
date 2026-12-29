import * as T from 'three';
import { gardenMaps, tile } from './garden-maps';

const { sin, cos, PI } = Math;
const tau = PI * 2;
const V = T.Vector3;
const color = new T.Color();
const up = new V(0, 1, 0);
const along = (p: T.Vector3, a: number, r: number, h: number) =>
  p.clone().add(new V(r * cos(a), h, r * sin(a)));

// Static geometry is divided into strips of the course. All species share
// one cutout sheet, one lighting model and the same shadow caster.
class Patch {
  positions: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  normals: number[] = [];
  uv: number[] = [];

  vertex(p: T.Vector3, n: T.Vector3, u: number, v: number, light: number, tint = 0xffffff) {
    this.uv.push(u, v);
    this.normals.push(n.x, n.y, n.z);
    color.setHex(tint).multiplyScalar(light);
    this.colors.push(color.r, color.g, color.b);
    return this.positions.push(p.x, p.y, p.z) / 3 - 1;
  }

  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, c, d, a);
  }

  // Leaves are two-sided. Their normals follow the whole canopy, even when
  // a shoot is seen from underneath or a tuft turns edge-on to the sun.
  spray(id: number, p: T.Vector3, q: T.Vector3, span: T.Vector3, n: T.Vector3, light: number, tint = 0xffffff) {
    const u = (id % 4) * 0.25,
      v = 0.75 - Math.floor(id / 4) * 0.25;
    const a = span.clone().multiplyScalar(0.5);
    const edge = a.clone().normalize().multiplyScalar(0.32);
    const left = n.clone().sub(edge).normalize(),
      right = n.clone().add(edge).normalize();
    const base = light * 0.71;
    const i = this.vertex(p.clone().sub(a), left, u + 0.002, v + 0.0004, base, tint);
    this.vertex(p.clone().add(a), right, u + 0.248, v + 0.0004, base, tint);
    this.vertex(q.clone().add(a), right, u + 0.248, v + 0.248, light, tint);
    this.vertex(q.clone().sub(a), left, u + 0.002, v + 0.248, light, tint);
    if (id <= tile.shrub) {
      // Lift the central shoot above the outer twigs. A branch seen along
      // its edge still has volume, especially against bright open sky.
      this.vertex(p, n, u + 0.125, v + 0.0004, base, tint);
      this.vertex(q.clone().addScaledVector(n, a.length() * 0.29), n, u + 0.125, v + 0.248, light, tint);
      this.quad(i, i + 4, i + 5, i + 3);
      this.quad(i + 4, i + 1, i + 2, i + 5);
    } else this.quad(i, i + 1, i + 2, i + 3);
  }

  mesh(material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.indices);
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, material);
    mesh.receiveShadow = mesh.castShadow = true;
    return mesh;
  }
}

export function createFlora(scene: T.Scene, seed = 7751) {
  const strips = new Map<number, { bark: Patch; leaves: Patch; detail: Patch; soil: Patch }>();
  function strip(z: number) {
    const key = Math.floor((z + 9) / 36);
    let beds = strips.get(key);
    if (!beds) {
      beds = { bark: new Patch(), leaves: new Patch(), detail: new Patch(), soil: new Patch() };
      strips.set(key, beds);
    }
    return beds;
  }

  function random(lo = 0, hi = 1) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return lo + ((hi - lo) * seed) / 4294967296;
  }

  // Sweep a taper along a curved, slightly fluted spine. Parallel transport
  // keeps the grain continuous through a bend and prevents cracks at joints.
  function branch(b: Patch, path: T.Curve<T.Vector3>, r: number, end: number, steps: number, sides: number) {
    const u = new V(),
      v = new V(0, 0, 1);
    const phase = random(0, tau);
    path.arcLengthDivisions = steps * 2;
    const length = path.getLength();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = path.getPoint(t),
        dir = path.getTangent(t);
      u.crossVectors(v, dir).normalize();
      v.crossVectors(dir, u);
      const radius = end + (r - end) * (1 - t) ** 1.45;
      for (let j = 0; j <= sides; j++) {
        const a = (tau * j) / sides;
        const n = u.clone().multiplyScalar(cos(a)).addScaledVector(v, sin(a));
        const furrow = sin(a * 5 + phase + t * 3);
        const pt = p.clone().addScaledVector(n, radius * (1 + 0.07 * furrow));
        const i0 = b.vertex(
          pt,
          n,
          j / sides,
          (t * length) / 1.85,
          (0.76 + 0.19 * furrow) * Math.min(1, 0.54 + t * 4),
        );
        if (i && j) b.quad(i0 - sides - 2, i0 - sides - 1, i0, i0 - 1);
      }
    }
  }

  function pine(x: number, y: number, z: number, height: number) {
    const { bark, leaves } = strip(z);
    const h = height;
    const foot = new V(x, y - h * 0.015, z);
    const twist = random(0, tau),
      lean = random(0.055, 0.19);
    const spine = new T.CatmullRomCurve3(
      Array.from({ length: 8 }, (_, i) => {
        const t = i / 7;
        return new V(
          x + h * (lean * t + 0.034 * sin(t * 6.8)),
          foot.y + h * 0.88 * t,
          z + h * 0.042 * sin(twist + 6 * t) * t,
        );
      }),
    );
    branch(bark, spine, 0.036 * h, 0.003 * h, 21, 16);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + twist;
      const root = along(foot, a, h * random(0.056, 0.123), 0);
      const low = along(foot, a, h * 0.042, h * 0.015);
      branch(bark, new T.QuadraticBezierCurve3(spine.getPoint(0.099), low, root), 0.023 * h, 0.007 * h, 4, 7);
    }

    const tint = random() < 0.5 ? 0xcceeff : 0xe5f9c9;
    function crown(limb: T.Curve<T.Vector3>, radius: number, light: number) {
      const phase = random(0, tau);
      for (let i = 0; i < 10; i++) {
        const p = limb.getPoint(1 - (i % 4) * 0.082);
        const a = i * 2.4 + phase;
        const rise = i < 5 ? random(-0.46, 0.56) : random(0.62, 1.32);
        const reach = radius * random(0.95, 1.39) * (i < 5 ? 1 : 0.71);
        const q = along(p, a, reach, rise * radius);
        const span = new V(-sin(a), random(-0.28, 0.28), cos(a)).multiplyScalar(radius * random(1.12, 1.87));
        const n = new V(cos(a), 0.92 + rise, sin(a)).normalize();
        const lum = light * (0.98 + rise * 0.29) * random(0.78, 1.27);
        leaves.spray(tile.crown + Math.floor(random(0, 3)), p, q, span, n, lum, tint);
      }
    }

    // Limbs fork several times. Every spray grows from a woody tip.
    const limbs = 10;
    for (let i = 0; i < limbs; i++) {
      const t = i / limbs;
      const p = spine.getPoint(0.37 + 0.58 * t);
      const a = twist + i * 2.4;
      const reach = h * random(0.17, 0.31) * (1 - 0.63 * t * t);
      const elbow = along(p, a + random(-0.38, 0.38), reach * 0.54, h * random(-0.018, 0.056));
      const end = along(p, a, reach, h * random(0.072, 0.144));
      const limb = new T.QuadraticBezierCurve3(p, elbow, end);
      branch(bark, limb, h * 0.013, h * 0.002, 6, 7);
      const r = random(0.088, 0.133) * h;
      crown(limb, r, 1.1 + 0.41 * t);
      for (const side of [-1, 1]) {
        const start = limb.getPoint(random(0.33, 0.54));
        const tip = along(end, a + side * random(1.39, 2.42), r * random(0.74, 1.21), r * random(-0.38, 0.38));
        const mid = along(start, a + side * 0.54, 0.64 * r, -0.015 * h);
        const fork = new T.QuadraticBezierCurve3(start, mid, tip);
        branch(bark, fork, h * 0.006, h * 0.0016, 6, 6);
        crown(fork, r * random(0.65, 0.94), 1.06 + 0.42 * t);
      }
    }
    crown(spine, h * 0.145, 1.62);
  }

  function shrub(x: number, y: number, z: number, radius: number) {
    const { leaves } = strip(z);
    const r = radius,
      phase = random(0, tau);
    for (let i = 0; i < 31; i++) {
      const a = i * 2.4 + phase,
        t = Math.sqrt(i / 31);
      const p = along(new V(x, y - 0.062, z), a, r * t * 0.34, 0);
      const q = along(p, a, r * t * random(0.52, 0.81), r * (1 - 0.63 * t ** 3) * random(0.74, 1.23));
      const span = new V(-sin(a), random(-0.11, 0.11), cos(a)).multiplyScalar(r * random(0.45, 0.91));
      const n = new V(cos(a) * t, 0.94, sin(a) * t).normalize();
      leaves.spray(i % 5 ? tile.shrub : tile.fern, p, q, span, n, random(1.24, 2.05));
    }
  }

  function vine(x: number, y: number, z: number, length: number, heading = 0) {
    const { leaves } = strip(z);
    // Work in the local frame of the planting lip. Rotate the root, the
    // visible blades and their lighting normals together on return walls.
    const across = (u: number, v: number) =>
      new V(u * cos(heading) + v * sin(heading), 0, v * cos(heading) - u * sin(heading));
    const tipAt = (u: number, h: number, v: number) => across(u, v).add(new V(x, y + h, z));
    const phase = random(0, tau);
    const count = Math.max(1, Math.ceil(length / 0.53));
    // A rooted crest curves out over the wall. Each hanging runner starts
    // slightly inside the last one's leaves and narrows toward its tip.
    const lip = tipAt(0, 0.045, 0.097);
    leaves.spray(tile.ivy, tipAt(0, -0.034, -0.32), lip, across(0.58, 0), up, 1.37);
    let p = lip;
    for (let i = 0; i < count; i++) {
      const t = (i + 1) / count;
      const q = tipAt(0.115 * sin(phase + i * 1.67), -length * t, random(0.064, 0.143));
      const span = across((1.43 - 0.94 * t) * random(0.71, 1), random(-0.11, 0.11));
      const n = across(random(-0.44, 0.44), 1).setY(0.57).normalize();
      leaves.spray(t > 0.84 ? tile.ivy + 1 : tile.ivy, p, p.clone().lerp(q, 1.26), span, n, random(0.99, 1.48));
      if (i < count * 0.72) {
        const tip = q.clone().add(across(0.37 * sin(i + phase), 0.053).setY(-0.24));
        leaves.spray(tile.ivy + 1, p, tip, span.clone().multiplyScalar(0.72), n, 1.24);
      }
      p = q;
    }
  }

  // dy is the signed grade along downhill (-Z). Every stem starts below
  // its support, including at the lip. There is no elevated turf plane.
  function meadow(x: number, y: number, z: number, width: number, depth: number, density = 1, dy = 0) {
    if (width <= 0 || depth <= 0) return;
    const { leaves, detail, soil } = strip(z);
    const area = width * depth;
    const scale = Math.sqrt(density);
    function root() {
      const dz = random(-0.5, 0.5) * Math.max(0, depth - 0.35);
      return new V(x + random(-0.5, 0.5) * Math.max(0, width - 0.35), y - dy * dz - 0.052, z + dz);
    }
    function shoot(
      b: Patch,
      id: number,
      p: T.Vector3,
      a: number,
      w: number,
      h: number,
      reach: number,
      light: number,
    ) {
      const q = along(p, a, reach, h);
      const span = new V(-sin(a), 0, cos(a)).multiplyScalar(w);
      span.y = -dy * span.z;
      const n = new V(cos(a) * 0.38, 1, sin(a) * 0.38).normalize();
      b.spray(id, p, q, span, n, light);
    }
    // One continuous bed all the way to the rim. Only the irregular outer
    // skirt crosses into the concrete. No gaps can open between clumps.
    const nx = Math.ceil(width / 0.3) + 4,
      nz = Math.ceil(depth / 0.3) + 4;
    const normal = new V(0, 1, dy).normalize();
    const coord = (i: number, count: number, span: number, noise: number) => {
      if (i === 0 || i === count) return i ? span / 2 : -span / 2;
      if (i === 1 || i === count - 1)
        return (i === 1 ? -1 : 1) * (span / 2 - Math.min(span * 0.1, 0.062 + 0.021 * noise));
      const inset = Math.min(0.155 + 0.032 * noise, span * 0.24);
      return ((i - 2) / (count - 4) - 0.5) * (span - 2 * inset);
    };
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const wave = sin(i * 34.5 + j * 27.31 + x + z);
        const dx = coord(i, nx, width, wave),
          dz = coord(j, nz, depth, -wave);
        const distance = Math.min(i, j, nx - i, nz - j);
        const mound = !distance ? -0.017 : distance === 1 ? 0.013 + 0.005 * wave : 0.033 + 0.012 * wave;
        const p = new V(x + dx, y - dy * dz + mound, z + dz);
        const k = soil.vertex(
          p,
          normal,
          p.x * 0.67 + p.z * 0.16,
          p.z * 0.67 - p.x * 0.16,
          distance === 0 ? 0.58 : 0.97 + wave * 0.17,
        );
        if (i && j) soil.quad(k, k - nx - 1, k - nx - 2, k - 1);
        // Crooked, short blades lean out over the sides. Varying the tuft
        // lengths breaks up the common edge without exposing any root cards.
        if (distance === 2) {
          const a = Math.atan2(j === 2 ? -1 : j === nz - 2 ? 1 : 0, i === 2 ? -1 : i === nx - 2 ? 1 : 0);
          p.y -= mound + 0.035;
          shoot(
            detail,
            tile.grass + ((i + j) % 2),
            p,
            a + 0.53 * wave,
            0.4 + 0.06 * wave,
            0.22 + 0.056 * wave,
            0.178 + 0.016 * wave,
            1.19,
          );
          shoot(detail, tile.clover, p, a - 0.81 * wave, 0.28 + 0.05 * wave, 0.167 - 0.041 * wave, 0.197, 1.1);
          shoot(detail, tile.sedge, p, a + 1.64, 0.21, 0.181 + 0.027 * wave, 0.156 - 0.04 * wave, 0.94);
        }
      }
    // Small upright rosettes grow out of a shared root, with a different
    // angle, height and pitch for each stem. Full leaf tips stay visible.
    const clumps = Math.ceil(width / 0.54) * Math.ceil(depth / 0.54);
    for (let i = 0; i < clumps; i++) {
      const p = root(),
        phase = random(0, tau),
        size = random(0.76, 1.36);
      for (let j = 0; j < 4; j++) {
        const a = phase + j * 2.4;
        const reach = 0.19 * size;
        shoot(
          detail,
          tile.clover,
          p,
          a,
          0.28 * size,
          0.182 + 0.031 * sin(a) - dy * reach * sin(a),
          reach,
          1.22 + 0.18 * cos(a),
        );
      }
    }
    for (let i = 0; i < area * (5 + scale * 11); i++) {
      const p = root(),
        a = random(0, tau);
      const patch = 0.5 + 0.5 * sin(2.69 * p.z + 1.7 * sin(1.63 * p.x));
      const h = (0.26 + 0.22 * patch) * random(0.79, 1.32);
      shoot(
        i % 3 ? detail : leaves,
        i % 6 ? tile.grass + (i % 2) : tile.sedge,
        p,
        a,
        random(0.39, 0.73),
        h,
        random(0.03, 0.21),
        random(1.16, 1.65),
      );
      if (random() < 0.096) shoot(detail, tile.oat, p, a + 1.4, 0.34, h + 0.23, 0.09, 1.04);
      if (random() < 0.06) shoot(detail, tile.yarrow, p, a, 0.26, h + 0.13, 0.085, 0.86);
    }
    for (let i = 0; i < area * scale * 1.7; i++) {
      const p = root(),
        a = random(0, tau);
      const h = random(0.24, 0.56);
      for (let k = 0; k < 5; k++) {
        shoot(
          detail,
          i % 3 ? tile.fern : tile.nettle,
          p,
          a + k * 2.4,
          random(0.29, 0.44),
          h * random(0.62, 1.19),
          random(0.12, 0.42),
          random(1.13, 1.76),
        );
      }
    }
    for (let i = 0; i < area * density * 0.81; i++) {
      const p = root(),
        red = random() < 0.24;
      const count = Math.ceil(random(2, 4));
      for (let j = 0; j < count; j++) {
        const a = j * 2.4 + random(-0.4, 0.4);
        const q = along(p, a, random(0.07, 0.28), random(0.39, 0.72));
        const w = random(0.13, 0.227);
        const n = new V(0.54 * cos(a), random(0.61, 1), 0.36 + 0.72 * sin(a)).normalize();
        const u = n
          .clone()
          .cross(new V(0, 0, 1))
          .normalize()
          .multiplyScalar(w);
        const v = n.clone().cross(u).multiplyScalar(0.5);
        // Use the solid centre of the daisy tile on the narrow stalk. Each
        // bloom is dished, so it still has a silhouette viewed edge-on.
        for (const s of [new V(0.008, 0, 0), new V(0, 0, 0.008)]) {
          const k = detail.vertex(p.clone().sub(s), up, 0.125, 0.125, 0.68, 0x67b754);
          detail.vertex(p.clone().add(s), up, 0.125, 0.125, 0.68, 0x67b754);
          detail.vertex(q.clone().add(s), up, 0.125, 0.125, 1.16, 0x72c151);
          detail.vertex(q.clone().sub(s), up, 0.125, 0.125, 1.16, 0x72c151);
          detail.quad(k, k + 1, k + 2, k + 3);
        }
        const tex = red ? tile.poppy : tile.daisy;
        const light = red ? 1.09 : 0.79;
        for (let row = -1; row <= 1; row++)
          for (let col = -1; col <= 1; col++) {
            const pos = q
              .clone()
              .addScaledVector(u, col * 0.5)
              .addScaledVector(v, row);
            pos.addScaledVector(n, (row * row + col * col) * w * (red ? 0.21 : 0.115));
            const k = detail.vertex(pos, n, (tex % 4) * 0.25 + 0.125 + col * 0.121, 0.125 + row * 0.121, light);
            if (row > -1 && col > -1) detail.quad(k - 4, k - 3, k, k - 1);
          }
      }
    }
  }

  function build() {
    const { leaves, wood, soil } = gardenMaps();
    const bark = new T.MeshLambertMaterial({ vertexColors: true, map: wood, side: T.DoubleSide });
    const loam = new T.MeshLambertMaterial({ vertexColors: true, map: soil });
    const leaf = new T.MeshLambertMaterial({
      map: leaves,
      vertexColors: true,
      side: T.DoubleSide,
      alphaTest: 0.28,
      alphaToCoverage: true,
    });
    leaf.onBeforeCompile = (shader) => {
      // Sunlight transmitted through the leaves keeps the underside legible.
      // Compress the brightest part of the petal highlights before clipping.
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\nnormal *= faceDirection;',
        )
        .replace(
          '#include <opaque_fragment>',
          `outgoingLight += diffuseColor.rgb * vec3(.085, .096, .052);
          vec3 excess = max(outgoingLight - .68, vec3(0.));
          outgoingLight -= excess * excess / (.32 + excess);
          #include <opaque_fragment>`,
        );
    };
    for (const b of strips.values()) {
      if (b.soil.indices.length) scene.add(b.soil.mesh(loam));
      if (b.bark.indices.length) scene.add(b.bark.mesh(bark));
      if (b.leaves.indices.length) scene.add(b.leaves.mesh(leaf));
      if (!b.detail.indices.length) continue;
      const fine = b.detail.mesh(leaf);
      fine.castShadow = false;
      const bounds = fine.geometry.boundingSphere!;
      const lod = new T.LOD();
      lod.position.copy(bounds.center);
      fine.position.copy(bounds.center).negate();
      lod.addLevel(fine, 0);
      lod.addLevel(new T.Object3D(), 48 + bounds.radius, 0.06);
      scene.add(lod);
    }
    strips.clear();
  }
  return { meadow, pine, shrub, vine, build };
}
