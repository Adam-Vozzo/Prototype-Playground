import * as T from 'three';
import { habitat, height, radius, riverZ, rng, type Biome } from './geography';
import { runnel, species } from './basin-habitat';
import { Batch, type Point } from './mesh';
import type { Weather } from './seasons';

const { sin, cos, PI, hypot, floor } = Math;
const tau = 2 * PI;

// One clump shape for the whole basin. Seed heads use their own hue,
// while blade width, height, sway and rotation vary across the hillside.
function clump() {
  const b = new Batch();
  const blossom: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = 2.4 * i,
      dx = sin(a),
      dz = cos(a);
    const reach = 0.065 + 0.023 * i;
    const tip: Point = [dx * reach, 0.48 - 0.042 * i, dz * reach];
    const foot: Point = [dx * 0.37 * reach, -0.097, dz * 0.37 * reach];
    const w = 0.043 - 0.003 * i;
    const side: Point = [foot[0] + dz * w, foot[1], foot[2] - dx * w];
    const other: Point = [foot[0] - dz * w, foot[1], foot[2] + dx * w];
    b.tri(side, tip, other, 0xffffff, 0.59 + 0.55 * sin(0.94 * i) ** 2);
    blossom.push(0, 0, 0);
    if (i === 0) {
      const [x, y, z] = tip;
      b.tri([x - 0.06, y, z], [x, y + 0.071, z + 0.02], [x + 0.061, y - 0.017, z], 0xffffff);
      b.tri([x, y - 0.015, z + 0.05], [x, y + 0.06, z], [x + 0.016, y, z - 0.07], 0xffffff);
      blossom.push(1, 1, 1, 1, 1, 1);
    }
  }
  const mesh = b.finish();
  mesh.geometry.setAttribute('bloom', new T.Float32BufferAttribute(blossom, 1));
  mesh.material.dispose();
  return mesh.geometry;
}
function grassMaterial(clock: { value: number }, follow: T.Vector3) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  m.userData.noSnow = true;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.follow = { value: follow };
    shader.uniforms.breeze = clock;
    shader.vertexShader =
      `
    uniform vec3 follow;
    uniform float breeze;
    attribute float bloom;
    attribute vec4 stem;
    attribute vec4 field;
    attribute vec3 flower;
   ` +
      shader.vertexShader
        .replace(
          '#include <color_vertex>',
          `
    #include <color_vertex>
    vec3 summerLeaf=mix(vec3(.38,1.30,1.13),vec3(.63,1.16,.78),yearLight.z);
    vec3 blade=field.rgb*mix(vec3(1.),summerLeaf,min(1.,yearLight.y+yearLight.z));
    blade=mix(blade,vec3(.24,.193,.174)+.53*position.y*vec3(.95,1.,1.2),yearLight.x*.88);
    vec3 petals=flower.r<0.?mix(vec3(1.,.65,.81),vec3(.57,.68,1.),step(5.5,field.w)):flower;
    vColor.rgb*=mix(blade*mix(.58,1.53,position.y*2.),petals,bloom);
   `,
        )
        .replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    float dist=distance(stem.xz,follow.xz);
    float h=stem.w*(1.-smoothstep(18.,29.,dist));
    h *= mix(1.,.08+.57*smoothstep(2.,6.,field.w),yearLight.x);
    // Fold stems beneath the boots. Opening this gap also keeps the
    // footprints readable in a thick bed of ferns.
    h*=mix(.14,1.,smoothstep(.29,1.23,dist));
    vec2 a=vec2(sin(field.w),cos(field.w));
    transformed.xz=mat2(a.y,a.x,-a.x,a.y)*position.xz;
    if(bloom>.5){
      float opening=flower.x<0. ? smoothstep(.0,.12,yearLight.y-.12-(6.28-field.w)*.59) : 1.;
      transformed.xz*=1.+.53*yearLight.y;
      transformed.y+=.051*yearLight.y;
      transformed*=opening*(1.-smoothstep(.025,.18,yearLight.x));
    }
    transformed.y*=h;
    float gust=sin(stem.x*.42+stem.z*.57+breeze*1.74)+.5*sin(stem.x*1.06+breeze*3.2);
    transformed.x+=gust*max(0.,transformed.y)*(.135+.29*weather.z);
    transformed.xz*=min(1.,1.55*h);
    transformed+=stem.xyz;
   `,
        );
  };
  return m;
}
const grass = {
  vale: [0x80833c, 0xb4a040, 0x647637, 0xd6ac5c],
  frost: [0x738295, 0x778690, 0x86736b, 0xb0bbc1],
  fen: [0x527454, 0x95a246, 0x447053, 0x8e9250],
  crag: [0xbd692d, 0xad5127, 0xb79a4a, 0xd18b42],
};
const flowers = {
  vale: [0xffdb6e, 0xffaf28, 0xffedd2],
  frost: [0x88cfed, 0xe4f7ff, 0x87c5e9],
  fen: [0xfbdce6, 0xb8c8ff, 0x8af0d7],
  crag: [0xffc93a, 0xf3ddbd, 0xff7735],
};
const pebble = { vale: 0x725544, fen: 0x405450, crag: 0x563b3a, frost: 0x6c7482 };
const density = { vale: 0.83, fen: 0.92, crag: 0.52, frost: 0.15 };
const rise = { vale: 0.82, fen: 1.24, crag: 0.65, frost: 0.54 };
const patch = 16;

function cleared(x: number, z: number) {
  if (x > -4.1 && x < 4.75 && z > 96.4 && z < 101.2) return true;
  if (Math.abs(z - riverZ(x)) < 8.9) return true;
  if (Math.abs(x - 32) < 2.18 && Math.abs(z - 12) < 11.3) return true;
  if (Math.abs(x + 32) < 2.1 && Math.abs(z - 12) < 20) return true;
  return Math.abs(x + 21) < 6.6 && z > 25 && z < 41;
}

// Reeds only root in the wet hollows. The soft skyline of their seed
// heads contrasts with the short grass of the accessible valley.
function reeds(b: Batch, x: number, z: number, random: () => number) {
  for (let j = 0; j < 5; j++) {
    const u = x + random() - 0.5,
      v = z + random() - 0.5;
    const h = height(u, v);
    const tip: Point = [u + 0.065, h + 0.48 + random() * 0.36, v];
    const foot: Point = [u, h - 0.08, v];
    b.tri([u - 0.029, h - 0.05, v], [u + 0.029, h - 0.05, v], tip, 0x84975b);
    b.tri([u, h - 0.05, v - 0.019], [u, h - 0.05, v + 0.019], tip, 0x697542);
    b.tri(foot, [u + 0.069, h + 0.25, v - 0.081], [u + 0.26, h + 0.37, v - 0.31], 0x627d54);
    if (j % 2 === 0) {
      const y = tip[1];
      b.quad(
        [u + 0.03, y - 0.11, v],
        [u + 0.1, y - 0.11, v],
        [u + 0.11, y + 0.075, v],
        [u + 0.048, y + 0.075, v],
        0xa25b33,
      );
      b.quad(
        [u + 0.068, y - 0.11, v - 0.031],
        [u + 0.068, y - 0.11, v + 0.031],
        [u + 0.078, y + 0.075, v + 0.031],
        [u + 0.078, y + 0.075, v - 0.031],
        0x80452a,
      );
    }
  }
}

function sedge(b: Batch, x: number, z: number, random: () => number) {
  const y = height(x, z);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.399,
      r = 0.15 + 0.19 * random(),
      h = 0.11 + 0.27 * random();
    const tip: Point = [x + r * cos(a), y + h, z + r * sin(a)];
    const k: Point = [x + r * 0.43 * cos(a), y + 0.81 * h, z + r * 0.43 * sin(a)];
    const d: Point = [k[0] + 0.038 * sin(a), k[1] - 0.031, k[2] - 0.038 * cos(a)];
    const reed = i % 3 === 0 ? 0x9e9e49 : i % 2 ? 0x81944a : 0x5a7c4d;
    b.tri([x, y - 0.067, z], k, d, reed, 0.66);
    b.tri(k, d, tip, reed, 1.21);
  }
}

// Eroded ledges break the field into descending shelves at the crags.
// Along the snowline the same strata appear as slaty, frost-capped shards.
function strata(b: Batch, x: number, z: number, red: boolean, random: () => number) {
  const a = 0.29 + 0.47 * sin(0.19 * x + 0.27 * z) + random() * 0.76;
  const l = (red ? 0.53 : 0.27) * (0.52 + random());
  const h = 0.077 + random() * 0.158;
  const span = 0.36 + random() * 0.42;
  const points = Array.from({ length: 7 }, (_, i) => {
    const direction = ((i + 0.35 * random()) * tau) / 7;
    const r = 0.68 + 0.56 * random();
    return [r * cos(direction), span * r * sin(direction), random() * 0.5 - 0.25];
  });
  const ring = (w: number, v: number): Point[] =>
    points.map(([u, d, f]) => {
      const X = x + l * w * (u * cos(a) - d * sin(a)),
        Z = z + l * w * (u * sin(a) + d * cos(a));
      return [X, height(X, Z) + h * (v + 0.39 * d + 0.28 * u + f), Z];
    });
  const base = ring(1.12, -0.87),
    lip = ring(1, 0.57),
    top = ring(0.79, 1);
  b.join(base, lip, red ? 0x6d3630 : 0x515365, 1, 0.21);
  b.join(lip, top, red ? 0xb76a45 : 0xb8ccda, 0.91, 0.14);
  const tint = red ? (random() < 0.48 ? 0xbc6943 : 0x984831) : 0xe0e7e6;
  const apex: Point = [x, height(x, z) + h * 1.26, z];
  for (let i = 0; i < 7; i++) b.tri(top[i], top[(i + 1) % 7], apex, tint, 0.85 + 0.21 * random());
}
function scatter(b: Batch, random: () => number, X: number, Z: number) {
  const margin = habitat(X, Z);
  const stoneCount = 21 + Math.round(29 * margin.red + 16 * margin.ice);
  for (let k = 0; k < stoneCount; k++) {
    const x = X + (random() - 0.5) * patch,
      z = Z + (random() - 0.5) * patch;
    if (cleared(x, z) || hypot(x, z) > radius + 0.48) continue;
    const key = species(x, z, Math.abs(k * 0.618 + X * 0.437 + Z * 0.451) % 1),
      y = height(x, z);
    const scale = 0.056 + 0.15 * random() ** 2;
    if (key === 'fen') {
      const water = runnel(x, z, y);
      if (water > 0.45 && k < 9) reeds(b, x, z, random);
      if (water > 0.11 && water < 0.83)
        for (let h = 0; h < 4; h++) sedge(b, x + 0.76 * random() - 0.38, z + 0.76 * random() - 0.38, random);
    }
    if ((key === 'crag' || key === 'frost') && k % 5 === 0) {
      const n = Math.floor(2 + random() * 3);
      for (let j = 0; j < n; j++)
        strata(b, x + 0.42 * j + random() - 0.5, z + 0.35 * j + random() - 0.5, key === 'crag', random);
    }
    if (key === 'vale') {
      // In small drifts the windfall carries the colour of birch leaves
      // all the way to the ground.
      for (let j = 0; j < 6; j++) {
        const u = x + 2 * random() - 1,
          v = z + 2 * random() - 1;
        const h = height(u, v) + 0.019;
        const w = 0.034 + 0.06 * random(),
          a = random() * tau;
        const l = w * sin(a),
          d = w * cos(a);
        b.quad(
          [u - l, h, v - d],
          [u - d * 0.46, h + 0.017, v + l * 0.46],
          [u + l, h + 0.025, v + d],
          [u + d * 0.56, h + 0.009, v - l * 0.56],
          random() < 0.46 ? 0xdd812b : 0xe9ae42,
        );
      }
    }
    const shard = key === 'crag' || key === 'frost';
    const tip: Point = [x + 0.28 * scale, y + scale * (shard ? 0.89 : 0.63), z];
    const color = key === 'crag' && k % 3 === 0 ? 0xb56236 : pebble[key];
    const facet = (a: number): Point => [x + scale * sin(a), y - 0.054, z + scale * 0.84 * cos(a)];
    for (let s = 0; s < 4; s++)
      b.tri(facet(s * PI * 0.5), facet((s + 1) * PI * 0.5), tip, color, 0.75 + 0.42 * random());
    if (shard && scale > 0.15) {
      const u = x + scale * 1.22;
      b.tri(
        [u - 0.11, y - 0.09, z + 0.08],
        [u + 0.11, y - 0.08, z - 0.16],
        [u + 0.045, y + scale * 1.32, z],
        key === 'frost' ? 0x82b5d9 : 0x9a492b,
      );
    }
  }
}

export function groundCover(seed: number, root: T.Group, clock: { value: number }) {
  const random = rng(seed ^ 0x4d435);
  const shape = clump();
  const follow = new T.Vector3();
  const blades = grassMaterial(clock, follow);
  const samples = new T.Color();
  const cells: { x: number; z: number; tile: T.Group }[] = [];
  const bound = Math.ceil(radius / patch);
  const size = patch / 2;
  const phase = random() * tau;
  for (let i = -bound; i < bound; i++) {
    for (let j = -bound; j < bound; j++) {
      const X = i * patch + size,
        Z = j * patch + size;
      if (hypot(X, Z) > radius + patch) continue;
      const tile = new T.Group(),
        stones = new Batch();
      tile.name = 'Ground cover';
      const stems: number[] = [],
        field: number[] = [],
        flower: number[] = [];
      let low = Infinity,
        high = -Infinity;
      // Broken bands of open grazing and high cover are independent from
      // the placement of resource sites. Each instance stays put on return.
      for (let k = 0; k < patch * patch * 3; k++) {
        const x = X + (random() - 0.5) * patch,
          z = Z + (random() - 0.5) * patch;
        if (cleared(x, z) || hypot(x, z) > radius + 1.35) continue;
        const key = species(x, z, (k * 0.61803) % 1);
        const windrow =
          sin(x * 0.72 + z * 0.64 + phase) * 0.27 +
          cos(z * 0.81 - x * 0.27) * 0.18 +
          sin(x * 0.22 - z * 0.24) * 0.22;
        const shade = 0.54 + windrow;
        if (random() > density[key] * shade) continue;
        const y = height(x, z);
        high = Math.max(high, y);
        low = Math.min(low, y);
        const wet = key === 'fen' && runnel(x, z, y) > 0.28;
        const sway = rise[key] * (0.36 + random() * 0.7 + 0.29 * shade) * (wet ? 0.62 + random() * 0.67 : 1);
        stems.push(x, y - 0.008, z, sway);
        samples.setHex(grass[key][floor(random() * 4)]).multiplyScalar(0.78 + random() * 0.57);
        field.push(samples.r, samples.g, samples.b, random() * tau);
        const bed = cos(0.76 * x + 0.65 * z) * cos(0.54 * z + phase);
        if (random() < (wet ? 0.087 : 0.02 + 0.35 * Math.max(0, bed - 0.32))) {
          samples.setHex(flowers[key][wet ? 0 : bed > 0.72 ? 2 : floor(random() * 2)]).multiplyScalar(1.25);
          flower.push(samples.r, samples.g, samples.b);
        } else flower.push(-1, 0, 0);
      }
      if (!stems.length) continue;
      const geo = new T.InstancedBufferGeometry();
      for (const key of ['position', 'normal', 'bloom', 'color'])
        geo.setAttribute(key, shape.getAttribute(key));
      geo.setAttribute('stem', new T.InstancedBufferAttribute(new Float32Array(stems), 4));
      geo.setAttribute('field', new T.InstancedBufferAttribute(new Float32Array(field), 4));
      geo.setAttribute('flower', new T.InstancedBufferAttribute(new Float32Array(flower), 3));
      geo.instanceCount = stems.length / 4;
      geo.boundingSphere = new T.Sphere(
        new T.Vector3(X, (low + high) * 0.5, Z),
        hypot(0.74 * patch, (high - low) * 0.5) + 2,
      );
      tile.add(new T.Mesh(geo, blades));
      scatter(stones, random, X, Z);
      const gravel = stones.finish();
      // The little copper shapes on the forest floor are last year's
      // leaves. Tuck them under snow and soften their colour in summer.
      gravel.material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          '#include <color_vertex>',
          `
          #include <color_vertex>
          if (vColor.r>.46 && vColor.g>.13) {
            vColor.rgb=mix(vec3(.125,.118,.051),vColor.rgb,yearLight.w);
            vColor.rgb=mix(vColor.rgb,vec3(.51,.626,.75),yearLight.x);
          }
        `,
        );
      };
      if (gravel.geometry.attributes.position.count > 0) tile.add(gravel);
      else {
        gravel.geometry.dispose();
        gravel.material.dispose();
      }
      root.add(tile);
      cells.push({ x: X, z: Z, tile });
    }
  }
  return (eye: T.Vector3, focus: T.Vector3) => {
    follow.copy(focus);
    for (const { x, z, tile } of cells) {
      tile.visible =
        (x - focus.x) ** 2 + (z - focus.z) ** 2 < 42 * 42 && (x - eye.x) ** 2 + (z - eye.z) ** 2 < 58 * 58;
    }
  };
}

// Snow hangs in the air above the ridge even when the observer still
// stands among the birches. The same world space anchors reed lights.
export function drift(seed: number) {
  const random = rng(seed ^ 0x448ef);
  const geom = new T.BufferGeometry();
  const count = 389;
  const position = new T.BufferAttribute(new Float32Array(3 * count), 3);
  const color = new T.BufferAttribute(new Float32Array(3 * count), 3);
  geom.setAttribute('position', position);
  geom.setAttribute('color', color);
  const mat = new T.PointsMaterial({
    size: 0.058,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <logdepthbuf_vertex>',
      `
     gl_PointSize=min(3.,gl_PointSize);
     #include <logdepthbuf_vertex>
   `,
    );
  };
  const root = new T.Points(geom, mat);
  root.frustumCulled = false;
  root.name = 'Wind and fireflies';
  const samples = Float32Array.from({ length: count * 4 }, () => random());
  const tint = {
    vale: new T.Color(0xffc050),
    frost: new T.Color(0xe3f6ff),
    fen: new T.Color(0x81ffcc),
    crag: new T.Color(0xff8942),
  };
  const wrap = (n: number) => n - Math.floor(n);
  function update(
    time: number,
    dark: number,
    reduced: boolean,
    focus: T.Vector3,
    region: Biome,
    weather: Weather,
  ) {
    root.visible = !reduced;
    if (reduced) return;
    mat.size = region === 'frost' ? 0.062 : 0.05;
    tint.vale.setHex(0xffc050).lerp(petal, weather.bloom).lerp(buttercup, weather.sun);
    for (let i = 0; i < count; i++) {
      const u = samples[i * 4],
        v = samples[i * 4 + 1],
        w = samples[i * 4 + 2],
        q = samples[i * 4 + 3];
      const X = focus.x - 12,
        Z = focus.z - 12;
      const x = X + 24 * wrap(u - X / 24 + 0.019 * time + 0.013 * cos(time * 1.4 + u * 47));
      const z = Z + 24 * wrap(v - Z / 24 + 0.007 * time + 0.015 * sin(time + v * 41));
      const key = species(x, z, samples[i * 4]);
      const light = key === 'fen',
        snow = key === 'frost';
      const y = height(x, z);
      const h = light
        ? 0.83 + 0.68 * sin(time * 1.07 + v * 32) + w * 0.56
        : 7 * wrap(w - time * (snow ? 0.16 : 0.043));
      const warm = 1 - Math.max(weather.rain, weather.snow, weather.flurry);
      const live = snow || q < warm * (light ? 0.115 + 0.29 * dark : 0.225 - 0.131 * weather.sun);
      position.setXYZ(i, x, live ? y + h : y - 1, z);
      const glow = light ? 1 + 0.68 * sin(u * 42 + time * 2.9) : 1 - 0.38 * dark;
      const c = tint[key];
      color.setXYZ(i, c.r * glow, c.g * glow, c.b * glow);
    }
    position.needsUpdate = color.needsUpdate = true;
  }
  const petal = new T.Color(0xffdabb);
  const buttercup = new T.Color(0xffed9b);
  return { root, update };
}
