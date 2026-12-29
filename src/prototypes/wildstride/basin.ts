import * as T from 'three';
import { biome, habitat, height, radius, riverZ, rng } from './geography';
import { groundCover, drift } from './basin-flora';
import { runnel } from './basin-habitat';
import { skyline } from './basin-horizon';
import type { Weather } from './seasons';

const { sin, cos, hypot, floor, max, min } = Math;
const { smoothstep, lerp } = T.MathUtils;
const sea = -2.72;

// Only the far side of the bluff drops away. The playable surface uses
// precisely the same height field as footprints, resources and pathfinding.
function ground(x: number, z: number) {
  const r = hypot(x, z);
  return lerp(
    height(x, z),
    sea - 2,
    smoothstep(r, radius + 1.4, radius + 7.6 + 1.4 * sin(x * 0.38) * cos(z * 0.42)),
  );
}

// Tile a coarse value map with pits, grains and patches of finer lichen.
// Both water and rock sample it, at unrelated scales.
function grit(seed: number) {
  const random = rng(seed);
  const n = 128;
  const values = new Float32Array(n * n);
  for (let grid = 4; grid <= n; grid *= 2) {
    const layer = Float32Array.from({ length: grid * grid }, () => random() - 0.5);
    const noise = (x: number, y: number) => layer[(y % grid) * grid + (x % grid)];
    for (let j = 0; j < n; j++) {
      const v = (j * grid) / n,
        y = floor(v);
      for (let i = 0; i < n; i++) {
        const u = (i * grid) / n,
          x = floor(u);
        values[j * n + i] +=
          lerp(
            lerp(noise(x, y), noise(x + 1, y), u - x),
            lerp(noise(x, y + 1), noise(x + 1, y + 1), u - x),
            v - y,
          ) * (grid === 4 ? 58 : 39);
      }
    }
  }
  const pixels = new Uint8Array(n * n * 4);
  for (let i = 0; i < values.length; i++) {
    const p = random(),
      noise = max(55, min(255, 202 + values[i] + (p < 0.022 ? -57 : p > 0.98 ? 62 : 0)));
    pixels.set([noise, noise, noise, 255], 4 * i);
  }
  const map = new T.DataTexture(pixels, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = T.NearestFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

const paint = {
  vale: [0x5e7343, 0xb49b55, 0x875d48],
  crag: [0x944533, 0xbd7544, 0x653b3c],
  fen: [0x274f43, 0x537452, 0x29393c],
  frost: [0xa6bdd1, 0xf0efe8, 0x607086],
};
type Uniform = { value: number };

// Shadows and target outlines sit on the rendered triangles. The smooth
// simulation field alone can differ by several centimetres on a steep slope.
export function surfaceSampler(p: Pick<T.BufferAttribute, 'getY'>, n: number, size: number) {
  return (x: number, z: number) => {
    const u = T.MathUtils.clamp((x * n) / size + n / 2, 0, n - 1e-6),
      v = T.MathUtils.clamp((z * n) / size + n / 2, 0, n - 1e-6),
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      k = i + j * (n + 1);
    const right = p.getY(k + 1),
      bottom = p.getY(k + n + 1);
    return a + b < 1
      ? p.getY(k) * (1 - a - b) + right * a + bottom * b
      : p.getY(k + n + 2) * (a + b - 1) + right * (1 - b) + bottom * (1 - a);
  };
}

export function drape(mesh: T.Mesh, surface: (x: number, z: number) => number, lift: number) {
  // RingGeometry and PlaneGeometry are both XY meshes turned down onto XZ.
  const p = mesh.geometry.getAttribute('position'),
    { position, scale } = mesh;
  for (let i = 0; i < p.count; i++) {
    const x = position.x + p.getX(i) * scale.x,
      z = position.z - p.getY(i) * scale.y;
    p.setZ(i, surface(x, z) + lift - position.y);
  }
  p.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
}

function land(seed: number, map: T.DataTexture, t: Uniform) {
  const random = rng(seed);
  const phase = random() * Math.PI * 2;
  const size = 2 * (radius + 12),
    n = 328;
  const grid = new T.PlaneGeometry(size, size, n, n);
  grid.rotateX(-Math.PI / 2);
  const p = grid.attributes.position;
  const hue = new T.Color(),
    temp = new T.Color(),
    water = new T.Color(0x235a65),
    shale = new T.Color(0x595966),
    rust = new T.Color(0xb35834),
    peat = new T.Color(0x243b34);
  const rgb = new Float32Array(3 * p.count);
  const wet = new Float32Array(p.count);
  const meadow = new Float32Array(2 * p.count);
  const dry = new T.Color(0x8c7655),
    stone = new T.Color(0x60545a);
  const palette = (k: keyof typeof paint) => paint[k].map((c) => new T.Color(c));
  const a = palette('vale'),
    b = palette('crag'),
    c = palette('fen'),
    d = palette('frost');
  const fill = (colors: T.Color[], warm: number, bare: number) =>
    temp.copy(colors[0]).lerp(colors[1], warm).lerp(colors[2], bare);
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)));
  grid.computeVertexNormals();
  const normal = grid.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i);
    const slope = max(0, 1 - normal.getY(i));
    const broad =
      sin(0.19 * x + 0.13 * z + phase) * cos(0.21 * z - 0.04 * x) + 0.48 * sin(0.31 * z - 0.26 * x + phase);
    const spots = 0.46 * sin(0.65 * x + 0.48 * z) * cos(0.81 * z + 0.23 * x) + 0.34 * (random() - 0.5);
    const variation = broad + spots;
    const high = smoothstep(variation, -1.1, 1.22);
    const exposed = smoothstep(slope + 0.007 * broad, 0.025, 0.115);
    const bald = 0.62 * smoothstep(sin(0.44 * x - 0.71 * z + phase) * 0.43 + variation, -0.2, 1.4);
    const { ice, bog, red } = habitat(x, z);
    hue.copy(fill(a, high, bald));
    if (red > 0) {
      // Thin red bands follow the exposed strata outside the grass line.
      const bedding = sin(y * 5.14 + 0.32 * x - 0.11 * z + 0.14 * variation);
      const rusty = smoothstep(red + 0.25 * variation + 0.21 * bedding, 0.17, 0.93);
      hue.lerp(fill(b, high, 0.23 * bald + 0.45 * exposed), red);
      hue.lerp(rust, rusty * (0.21 + 0.46 * smoothstep(bedding, 0.56, 0.91)));
    }
    if (bog > 0) {
      const puddle = runnel(x, z, y) * smoothstep(bog, 0.12, 0.84);
      hue.lerp(fill(c, high, bald), bog);
      hue.lerp(peat, smoothstep(puddle, 0, 0.51));
      hue.lerp(water, smoothstep(puddle, 0.18, 0.88));
      wet[i] = puddle;
    }
    if (ice > 0) {
      // Wind exposes dark shale first, then lays uneven tongues of snow
      // in the lee of each outcrop, leaving islands of exposed heath.
      const snow = smoothstep(
        ice - 0.23 * exposed - 0.26 * variation - 0.09 * sin(z * 0.6 + x * 0.7),
        0.32,
        0.68,
      );
      hue.lerp(shale, smoothstep(ice + variation * 0.15, 0.07, 0.6) * 0.84);
      hue.lerp(fill(d, 0.4 + 0.57 * high, 0.21 * bald + 0.38 * exposed), snow);
    }
    const shoreline = smoothstep(hypot(x, z), radius + 1, radius + 4.8);
    if (shoreline > 0) hue.lerp(ice > 0.4 || red > 0.35 ? stone : dry, shoreline * 0.92);
    const wall = smoothstep(9.3 - Math.abs(z - riverZ(x)) + variation * 0.29, 0, 2.1);
    if (wall > 0) hue.lerp(stone, wall * (0.66 + random() * 0.3));
    if (Math.abs(z - riverZ(x)) < 12 && Math.abs(z - riverZ(x)) > 8) hue.lerp(dry, 0.46 * exposed);
    // Broad shadows read at distance. Small pebbles and the grain map
    // only resolve when the camera comes close to the ranger's boots.
    const light = 1.08 + 0.19 * broad + 0.23 * spots - 0.14 * exposed + 0.055 * sin(z * 0.55 + x * 0.84);
    hue.multiplyScalar(lerp(light, 1.16 + spots * 0.15, ice));
    // The snow line follows pockets of damp, exposed rock and slope.
    // Green-up belongs to the valley floor and fades at each biome edge.
    meadow[i * 2] = (1 - Math.max(ice, bog, red, exposed, wall, shoreline)) * (1 - 0.54 * bald);
    meadow[i * 2 + 1] = 0.32 + 0.21 * variation - 0.4 * exposed - 0.42 * red - 0.18 * bog - 0.49 * wall;
    hue.toArray(rgb, 3 * i);
    grid.attributes.uv.setXY(i, x * 0.105, z * 0.105);
  }
  grid.setAttribute('color', new T.BufferAttribute(rgb, 3));
  grid.setAttribute('wet', new T.BufferAttribute(wet, 1));
  grid.setAttribute('meadow', new T.BufferAttribute(meadow, 2));
  const material = new T.MeshLambertMaterial({ vertexColors: true, map });
  material.userData.noSnow = true;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = t;
    shader.vertexShader =
      'attribute vec2 meadow; varying vec2 lea; attribute float wet; varying float marsh;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    marsh=wet;
    lea=meadow;
  `,
      );
    shader.fragmentShader =
      'uniform float breeze; varying float marsh; varying vec2 lea;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float cloud=texture2D(map,vMapUv*.157+vec2(.0032,.0011)*breeze).r;
    diffuseColor.rgb*=.79+.28*cloud;
    float shoots=min(1.,yearLight.y+yearLight.z);
    vec3 growth=mix(vec3(.43,1.18,.87),vec3(.55,1.06,.58),yearLight.z);
    diffuseColor.rgb*=mix(vec3(1.),growth,shoots*lea.x);
    float deposit=texture2D(map,vMapUv*.419).r-.79;
    float grit=texture2D(map,vMapUv).r-.79;
    if (yearLight.x>.0) {
      float amount=smoothstep(.595,.99,yearLight.x+lea.y-.43*deposit-.31*grit);
      amount*=smoothstep(.0,.3,yearLight.x);
      // Under the cauldron, heat exposes the earth through the snowfall.
      float hearth=distance(basinWorld.xz,vec2(-.24,100.04)) + .91*deposit+.43*grit;
      amount*=1.-weather.w*(1.-smoothstep(.56,1.91,hearth));
      vec3 frost=vec3(.53,.65,.764)*(.83+.39*grit+.21*deposit+.21*lea.y);
      diffuseColor.rgb = mix(diffuseColor.rgb,frost,amount*.965);
    }
    if (weather.x>0.) {
      float puddle=smoothstep(.0,.137,-deposit-.41*grit-.04);
      float ripple=texture2D(map,vMapUv*vec2(1.63,3.7)+breeze*vec2(.014,.093)).r;
      float fleck=smoothstep(.88,1.,ripple);
      float horizon=1.-smoothstep(.19,.65,normalize(vViewPosition).y);
      vec3 grey=vec3(.093,.139,.19)*(.64+.68*horizon+.69*fleck);
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.25*weather.x),grey,weather.x*puddle);
    }
    if(marsh>.04){
      float ripple=texture2D(map,vMapUv*vec2(.72,4.4)+vec2(.009,.025)*breeze).r;
      float glint=smoothstep(.82,.95,ripple);
      float bank=1.-smoothstep(.017,.12,abs(marsh-.53+.14*(cloud-.8)));
      diffuseColor.rgb+=vec3(.144,.26,.25)*marsh*marsh*glint;
      diffuseColor.rgb+=vec3(.039,.063,.04)*bank*(.4+.6*glint);
    }
  `,
      );
  };
  // Split the indices after computing the normals. Adjacent cells keep
  // precisely the same vertices and lighting while Three culls behind us.
  const tiles = new T.Group();
  tiles.name = 'Meadow, peat, scree and snow';
  const across = 8,
    step = n / across;
  for (let j = 0; j < n; j += step) {
    for (let i = 0; i < n; i += step) {
      const cell = new T.BufferGeometry();
      const faces = new Uint32Array(step * step * 6);
      for (let k = 0; k < step; k++) {
        const first = 6 * ((j + k) * n + i);
        faces.set(grid.index!.array.subarray(first, first + 6 * step), k * 6 * step);
      }
      cell.setIndex(new T.BufferAttribute(faces, 1));
      for (const key in grid.attributes) cell.setAttribute(key, grid.attributes[key]);
      const a = j * (n + 1) + i,
        b = (j + step) * (n + 1) + i + step;
      cell.boundingSphere = new T.Sphere(
        new T.Vector3((p.getX(a) + p.getX(b)) / 2, 5, (p.getZ(a) + p.getZ(b)) / 2),
        hypot(size / (across * Math.SQRT2), 14),
      );
      tiles.add(new T.Mesh(cell, material));
    }
  }
  return { tiles, surface: surfaceSampler(p, n, size) };
}

function seaShelf(map: T.DataTexture, t: Uniform) {
  const material = new T.MeshLambertMaterial({ map, color: 0x285d70 });
  material.userData.noSnow = true;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = t;
    shader.fragmentShader =
      'uniform float breeze;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    if(length(vMapUv-.5)<${((radius + 0.75) / 620).toFixed(6)})discard;
    vec2 p=vMapUv*55.;
    float wave=texture2D(map,p*vec2(.9,4.9)+vec2(.029,.018)*breeze).r;
    float chop=texture2D(map,p*vec2(1.1,1.8)-vec2(.013,.039)*breeze).r;
    diffuseColor.rgb*=.7+.66*wave;
    diffuseColor.rgb+=smoothstep(.76,.93,chop*wave)*vec3(.38,.51,.53);
   `,
      );
  };
  const coast = new T.Mesh(new T.PlaneGeometry(620, 620), material);
  coast.rotation.x = -Math.PI / 2;
  coast.position.y = sea;
  coast.name = 'Outer sound';
  return coast;
}

export function basin(seed: number) {
  const root = new T.Group();
  root.name = 'The four valleys';
  const map = grit(seed ^ 0x69d6be),
    clock = { value: 0 };
  const plants = groundCover(seed, root, clock);
  const particles = drift(seed);
  const { tiles, surface } = land(seed, map, clock);
  root.add(tiles, seaShelf(map, clock), skyline(seed, ground, sea), particles.root);
  function update(
    time: number,
    dark: number,
    reduced: boolean,
    camera: T.PerspectiveCamera,
    focus: T.Vector3,
    weather: Weather,
  ) {
    clock.value = reduced ? 0 : time;
    plants(camera.position, focus);
    particles.update(time, dark, reduced, focus, biome(focus.x, focus.z), weather);
  }
  return { root, update, surface };
}
