import { quartz } from './crystal';
import { surfaceMaps } from './scans';
import * as T from 'three';
import type { Game } from './game';

const tau = Math.PI * 2;
const V = T.Vector3;
// Batch the small parts of each model into a single coloured mesh.
function model() {
  const xyz: number[] = [],
    rgb: number[] = [];
  function add(geo: T.BufferGeometry, tint: number, shade = 1) {
    const pos = geo.getAttribute('position'),
      index = geo.getIndex(),
      color = new T.Color(tint).multiplyScalar(shade);
    for (let i = 0; i < (index?.count ?? pos.count); i++) {
      const j = index ? index.getX(i) : i;
      xyz.push(pos.getX(j), pos.getY(j), pos.getZ(j));
      rgb.push(color.r, color.g, color.b);
    }
    geo.dispose();
  }
  function disk(r: number, z: number, h: number, color: number, bevel = 0) {
    add(new T.CylinderGeometry(r - bevel, r, h, 64).rotateX(Math.PI / 2).translate(0, 0, z), color);
  }
  function band(r: number, z: number, w: number, color: number, angle = 0, length = tau) {
    add(
      new T.TorusGeometry(r, w, 6, Math.max(6, Math.ceil((72 * length) / tau)), length)
        .rotateZ(angle)
        .translate(0, 0, z),
      color,
    );
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    geo.computeVertexNormals();
    return geo;
  }
  return { add, disk, band, finish };
}

function courtyard(seed: number, evergreen: boolean) {
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  const { add, disk, band, finish } = model();
  disk(62, 5, 7, 0x323932);
  disk(64, 10, 6, 0xb8ac8b, 1);
  band(62, 13, 1.3, 0xe2cb98);
  for (const [x, y, r] of [
    [-17, 2, 22],
    [5, -12, 14],
    [-12, 20, 11],
    [29, -15, 7],
    [-35, -12, 9],
  ]) {
    const rock = new T.DodecahedronGeometry(r, 1);
    const points = rock.getAttribute('position');
    for (let i = 0; i < points.count; i++) {
      const k = 1 + 0.15 * Math.sin(points.getX(i) * 0.34 + points.getZ(i) * 0.27);
      points.setXYZ(i, points.getX(i) * k, points.getY(i) * k, points.getZ(i) * k);
    }
    add(
      rock
        .scale(1, 0.77, 0.83)
        .rotateZ(r)
        .translate(x, y, 14 + r * 0.24),
      0x534f43,
    );
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        d = r * 0.84 * random();
      add(
        new T.IcosahedronGeometry(r * (0.14 + 0.17 * random()))
          .scale(1, 0.87, 0.6)
          .translate(x + d * Math.cos(a), y + d * Math.sin(a), 14 + r * 0.97 - d * 0.45),
        0x697334,
        0.52 + 0.5 * random(),
      );
    }
  }
  function branch(a: T.Vector3, b: T.Vector3, r: number, end: number) {
    const v = b.clone().sub(a),
      centre = a.clone().lerp(b, 0.5);
    const stick = new T.CylinderGeometry(end, r, v.length() + 0.6, 7);
    stick.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), v.normalize()));
    add(stick.translate(centre.x, centre.y, centre.z), 0x493629);
  }
  const root = new V(8, 5, 13),
    fork = new V(1, 9, 32);
  branch(root, fork, 5.5, 3.5);
  const colors = evergreen
    ? [0x405337, 0x677236, 0x768344, 0xa4a856]
    : [0x66190f, 0x932111, 0xb23812, 0xe06c23];
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      reach = i === 7 ? 8 : 21 + random() * 20;
    const joint = new V(4 + reach * 0.55 * Math.cos(a), 6 + reach * 0.55 * Math.sin(a), 32 + random() * 12);
    branch(fork, joint, 2.8, 1.6);
    for (let j = -1; j <= 1; j++) {
      const angle = a + j * 0.42;
      const end = new V(reach * Math.cos(angle), reach * Math.sin(angle), joint.z + 5 + random() * 9);
      branch(joint, end, 1.36, 0.45);
      for (let k = 0; k < 56; k++) {
        const u = k * 2.4,
          dist = Math.sqrt(random()),
          r = dist * 13;
        const x = end.x + r * Math.cos(u) + 5,
          y = end.y + r * Math.sin(u) + 3,
          z = end.z + 8 * (1 - dist) + random() * 5;
        const size = 1.5 + random() * 2;
        // Folded leaves catch a different highlight on either side of the midrib.
        const leaf = new T.BufferGeometry();
        leaf.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            [0, -1, 0, 0.52, 0, 0.26, 0, 1.35, 0, 0, -1, 0, 0, 1.35, 0, -0.52, 0, 0.26],
            3,
          ),
        );
        add(
          leaf
            .scale(size, size, size)
            .rotateX(random() - 0.6)
            .rotateZ(u + random())
            .translate(x, y, z),
          colors[Math.floor(random() * 4)],
          0.6 + random() * 0.54,
        );
      }
    }
  }
  return finish();
}

function station(repair: boolean, active: boolean) {
  const { add, disk, band, finish } = model();
  const trim = repair ? 0xbccbc2 : 0xbe9050;
  disk(49, 3.5, 3, 0x263330);
  disk(48, 6, 3, trim, 1.2);
  disk(44, 7.5, 1, 0x303e3e);
  band(42, 8, 1.1, trim);
  disk(37, 8, 2, 0x667575);
  disk(31, 9, 2, 0x192827);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    band(36, 9, 3, trim, a, 0.46);
    add(new T.BoxGeometry(10, 1.5, 2).translate(37, 0, 9).rotateZ(a), 0x212c2d);
  }
  disk(26, 10, 3, repair ? 0xe1e4d5 : 0x4f4434, 2);
  if (repair) {
    for (const a of [0, Math.PI / 2])
      add(new T.BoxGeometry(32, 10, 2).rotateZ(a).translate(0, 0, 12), active ? 0x088674 : 0x64736b);
  } else {
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3;
      add(new T.BoxGeometry(16, 7, active ? 9 : 3).translate(24, 0, active ? 14 : 10).rotateZ(a), trim);
    }
  }
  return finish();
}
function sandBed() {
  const maps = surfaceMaps('sand');
  const material = new T.MeshStandardMaterial({ color: 0xd3b787, roughness: 1, vertexColors: true });
  maps.apply(material);
  material.normalScale.set(1.7, 1.7 * maps.normalY);
  // Preserve individual light and dark grains as the scan mips down.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 bedPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    bedPoint=position.xy;
   `,
      );
    shader.fragmentShader =
      'varying vec2 bedPoint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 cell=floor(bedPoint*1.85);
    float grit=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
    diffuseColor.rgb*=.79+.31*grit-.22*step(.967,grit);
   `,
      );
  };
  const bed = new T.RingGeometry(0.001, 61, 128, 60);
  const pos = bed.getAttribute('position'),
    uv = bed.getAttribute('uv');
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      r = Math.hypot(x, y);
    // Wind-shaped ripples bend around the rocks and taper into the lip.
    const phase = (x * 0.43 + y + 0.0027 * x * x + 3 * Math.sin(x * 0.09)) * 0.78;
    const ridge = Math.sin(phase) + 0.24 * Math.sin(2 * phase + 0.8);
    const falloff = T.MathUtils.smoothstep(61 - r, 0, 7);
    const grain = Math.sin(x * 81.32 + y * 31.27) * 0.5 + Math.sin(y * 43.82) * 0.5;
    pos.setZ(i, 13 + falloff * (0.95 + ridge * 0.5 + grain * 0.18));
    uv.setXY(i, x / 204 + 0.52, y / 204 + 0.5);
    const tone =
      (0.66 + 0.31 * falloff) *
      (0.93 + 0.13 * grain + 0.08 * ridge) *
      (0.56 + 0.44 * T.MathUtils.smoothstep(r, 13, 39));
    colors.push(tone, tone * 0.974, tone * 0.94);
  }
  bed.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  bed.computeVertexNormals();
  return {
    bed,
    material,
    dispose() {
      maps.dispose();
      material.dispose();
      bed.dispose();
    },
  };
}
export function installations(scene: T.Scene) {
  const gardens = [courtyard(109, false), courtyard(431, true), courtyard(796, false)];
  const stations = [station(false, false), station(false, true), station(true, false), station(true, true)];
  const stone = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: T.DoubleSide });
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.58 });
  const gold = new T.MeshStandardMaterial({
    color: 0xffcf63,
    emissive: 0xff910c,
    emissiveIntensity: 0.7,
    metalness: 0.46,
    roughness: 0.13,
    flatShading: true,
  });
  const mint = new T.MeshBasicMaterial({ color: 0x83ffe2 });
  const crystal = quartz();
  const sand = sandBed();
  const halo = new T.TorusGeometry(29, 1.4, 8, 56);
  const pool: T.Group[] = [];
  function update(g: Game, t: number) {
    let i = 0;
    for (const s of g.sites) {
      if (Math.abs(s.x - g.bot.x) > 455 || Math.abs(s.y - g.bot.y) > g.h / 2 + 160) continue;
      const garden = s.kind === 'garden',
        repair = s.kind === 'cache',
        active = !g.claimed.has(s.id);
      let group = pool[i++];
      if (!group) {
        group = new T.Group();
        pool.push(group);
        scene.add(group);
        const base = new T.Mesh(gardens[0], stone);
        base.castShadow = base.receiveShadow = true;
        const bed = new T.Mesh(sand.bed, sand.material);
        bed.receiveShadow = true;
        group.add(base, new T.Mesh(crystal.geometry, crystal.material), new T.Mesh(halo, mint), bed);
      }
      const [base, gem, ring, bed] = group.children as T.Mesh[];
      group.position.set(s.x, -s.y, 0);
      group.rotation.z = garden ? s.angle : 0;
      group.scale.setScalar(garden ? s.r / 64 : 1);
      base.material = garden ? stone : metal;
      base.geometry = garden ? gardens[s.angle % 3] : stations[Number(repair) * 2 + Number(active)];
      bed.visible = garden;
      gem.visible = active && s.kind === 'relay';
      gem.rotation.set(0.98 + 0.09 * Math.sin(t), 0, t * 0.65, 'ZXY');
      gem.castShadow = true;
      gem.position.z = 39 + Math.sin(2 * t) * 2;
      ring.visible = !garden && active;
      ring.material = repair ? mint : gold;
      ring.position.z = 10.5;
    }
    pool.forEach((group, index) => (group.visible = index < i));
  }
  return {
    update,
    dispose() {
      for (const asset of [
        ...gardens,
        ...stations,
        stone,
        metal,
        gold,
        mint,
        crystal.geometry,
        crystal.material,
        sand,
        halo,
      ])
        asset.dispose();
    },
  };
}
