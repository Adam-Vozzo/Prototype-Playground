import {
  DataTexture, Float32BufferAttribute, Group, LatheGeometry, LinearFilter, LinearMipmapLinearFilter,
  Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, Vector2,
} from 'three';
import { floorHeight } from './game';
import type { Particle } from './game';

// The impact shadow should follow individual folds, including where a mass
// crawls up the lip. Sample the bowl height once and accumulate the projected
// solid angle of nearby lobes on a small, world-space occlusion map.
const resolution = 144;
const pixelsPerUnit = resolution / 8;
const heights = new Float32Array(resolution * resolution);
const shadows = new WeakMap<Group, DataTexture>();
// Broad reflected colours of the five pigments in linear light.
const reflected = [[255, 51, 22], [220, 12, 30], [12, 130, 154], [255, 164, 77], [66, 34, 160]];

function contactMap(group: Group) {
  for (let i = 0; i < heights.length; ++i) {
    const x = (i % resolution + 0.5) / pixelsPerUnit - 4;
    const z = (Math.floor(i / resolution) + 0.5) / pixelsPerUnit - 4;
    heights[i] = floorHeight(Math.hypot(x, z));
  }
  const map = new DataTexture(new Uint8Array(heights.length * 4).fill(255), resolution, resolution);
  map.channel = 1;
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  shadows.set(group, map);
  return map;
}

export function updateBowl(group: Group, particles: readonly Pick<Particle, 'pos' | 'radius' | 'pigment'>[]) {
  const map = shadows.get(group)!;
  const data = map.image.data as Uint8Array;
  data.fill(255);
  for (const { pos, radius, pigment } of particles) {
    const reach = radius * 2.7;
    if (pos.y > reach + 1) continue;
    const color = reflected[pigment];
    const cx = (pos.x + 4) * pixelsPerUnit - 0.5, cz = (pos.z + 4) * pixelsPerUnit - 0.5;
    const w = reach * pixelsPerUnit;
    const left = Math.max(0, Math.ceil(cx - w)), right = Math.min(resolution - 1, cx + w);
    const top = Math.max(0, Math.ceil(cz - w)), bottom = Math.min(resolution - 1, cz + w);
    for (let j = top; j <= bottom; ++j) {
      const dz = (j - cz) / pixelsPerUnit;
      if (dz * dz > reach * reach) continue;
      for (let i = left; i <= right; ++i) {
        const k = j * resolution + i, dx = (i - cx) / pixelsPerUnit;
        const dy = pos.y - heights[k];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= reach * reach) continue;
        const occlusion = Math.min(1, radius * radius / (d2 + 0.0001));
        const falloff = 1 - d2 / (reach * reach);
        // Pack the inverse dye spill into GBA beside the R occlusion.
        const n = 4 * k;
        data[n] *= 1 - occlusion * falloff * falloff;
        const spill = 0.8 * falloff * falloff;
        data[n + 1] += spill * (255 - color[0] - data[n + 1]);
        data[n + 2] += spill * (255 - color[1] - data[n + 2]);
        data[n + 3] += spill * (255 - color[2] - data[n + 3]);
      }
    }
  }
  map.needsUpdate = true;
}

// A tile of worn metal has fine tool marks running along the lathe's
// parallels. The stone uses the same grain at a much coarser scale.
function grain(turned: boolean) {
  let seed = 239;
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647) - 0.5;
  const width = 512, height = turned ? 1024 : 512;
  const pixels = new Uint8Array(width * height * 4);
  const field = new Float32Array(width * height);
  for (const scale of [4, 16, 64, 256]) {
    const grid = Float32Array.from({ length: scale * scale }, random);
    const mask = scale - 1;
    for (let y = 0; y < height; ++y) {
      const v = y * scale / height, r0 = Math.floor(v) * scale, r1 = ((Math.floor(v) + 1) & mask) * scale;
      const f = v % 1;
      for (let x = 0; x < width; ++x) {
        const u = x * scale / width, i = Math.floor(u), j = (i + 1) & mask;
        const a = grid[r0 + i] * (1 - u % 1) + grid[r0 + j] * (u % 1);
        const b = grid[r1 + i] * (1 - u % 1) + grid[r1 + j] * (u % 1);
        field[y * width + x] += a + f * (b - a);
      }
    }
  }
  for (let y = 0; y < height; ++y) {
    const cut = turned ? 0.16 * random() + 0.019 * Math.sin(y * 0.65) : 0;
    for (let x = 0; x < width; ++x) {
      const i = y * width + x;
      const d = 0.74 + cut + field[i] * (turned ? 0.064 : 0.26) + random() * (turned ? 0.18 : 0.25);
      const v = Math.min(255, Math.max(0, 255 * d));
      pixels[4 * i] = pixels[4 * i + 1] = pixels[4 * i + 2] = v;
      pixels[4 * i + 3] = 255;
    }
  }
  // Short, irregular scoring interrupts the otherwise continuous tooling.
  if (turned) {
    for (let j = 0; j < 370; ++j) {
      const x = Math.floor((random() + 0.5) * width);
      const y = Math.floor((random() + 0.5) * height);
      const span = 6 + 100 * (random() + 0.5) ** 3, slope = random() * 0.28;
      const mark = 130 * random();
      for (let i = 0; i < span; ++i) {
        const row = (y + Math.round(i * slope)) & (height - 1);
        const k = 4 * (row * width + ((x + i) & (width - 1)));
        const value = pixels[k] + mark * Math.sin(Math.PI * i / span);
        pixels[k] = pixels[k + 1] = pixels[k + 2] = Math.max(0, Math.min(255, value));
      }
    }
  }
  const map = new DataTexture(pixels, width, height);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.repeat.x = turned ? 7 : 22;
  map.repeat.y = turned ? 1 : 22;
  map.needsUpdate = true;
  return map;
}

function slab() {
  const stone = grain(false);
  const material = new MeshStandardMaterial({
    color: 0x433f3d, map: stone, bumpMap: stone, bumpScale: 0.52, roughness: 0.94, metalness: 0.12,
  });
  // The contact pool is baked into the lighting, so it also attenuates
  // reflections on the ground. Fade distant stone into the studio backdrop.
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 floorPoint = (vMapUv / 22.0 - 0.5) * 144.0;
      float r = length(floorPoint);
      float pool = smoothstep(2.0, 4.7, r) *
        mix(0.16, 1.0, smoothstep(2.8, 5.5, length(floorPoint - vec2(0.57, 0.46))));
      outgoingLight *= (0.36 * pool + 0.008);
      #include <opaque_fragment>
    `).replace('#include <colorspace_fragment>', `
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(22.,20.,22.) / 255., smoothstep(4.3, 12., r));
    `);
  };
  const mesh = new Mesh(new PlaneGeometry(144, 144), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.42;
  return mesh;
}

export function makeBowl(): Group {
  const group = new Group();
  group.add(slab());
  const lathe = grain(true);
  const brass = new MeshStandardMaterial({ color: 0xc2a489, roughness: 0.21, metalness: 0.97 });
  const iron = new MeshStandardMaterial({
    color: 0x69635d, metalness: 0.72, roughness: 0.58,
    map: lathe, roughnessMap: lathe, bumpMap: lathe, bumpScale: 0.18,
  });
  function turn(profile: [number, number][], material: MeshStandardMaterial) {
    const g = new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 192);
    const mesh = new Mesh(g, material);
    mesh.receiveShadow = true;
    group.add(mesh);
    return g;
  }

  // The surface used by the solver, turned inwards starting at the lip.
  const finish = new MeshStandardMaterial({
    color: 0x49484a, roughness: 0.545, metalness: 0.82, aoMap: contactMap(group),
    map: lathe, bumpMap: lathe, bumpScale: 0.21, roughnessMap: lathe,
  });
  finish.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      // Gather a soft, foreshortened pigment reflection along the view ray.
      // The cut metal scatters it rapidly as the ray rises from the dish.
      vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
      vec2 stepUV = ray.xz * 0.125;
      vec3 reflected = vec3(1.0)
        - texture2D(aoMap, vAoMapUv + stepUV * 0.18).gba * 0.35
        - texture2D(aoMap, vAoMapUv + stepUV * 0.49).gba * 0.32
        - texture2D(aoMap, vAoMapUv + stepUV * 0.92).gba * 0.23
        - texture2D(aoMap, vAoMapUv + stepUV * 1.44).gba * 0.10;
      outgoingLight *= ambientOcclusion * 0.86;
      outgoingLight += reflected * (0.015 + 0.135 * ambientOcclusion);
      #include <opaque_fragment>
    `);
  };
  const dish = turn(Array.from({length: 73}, (_, i) => {
    const r = 4 * (1 - i / 72);
    return [r, floorHeight(r)];
  }), finish);
  const p = dish.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; ++i) {
    uv[2 * i] = p.getX(i) / 8 + 0.5;
    uv[2 * i + 1] = p.getZ(i) / 8 + 0.5;
  }
  dish.setAttribute('uv1', new Float32BufferAttribute(uv, 2));

  const outside = Array.from({length: 37}, (_, i): [number, number] => {
    const t = 1 - i / 36;
    return [4.075 - 0.27 * t - 0.49 * t ** 2 - 0.64 * t ** 4 - 0.77 * t ** 7, 0.91 - 1.23 * t];
  });
  turn([[0, -0.42], [1.83, -0.42], [1.86, -0.39], [1.86, -0.335], ...outside,
    [4.066, 0.929], [4.076, 0.954], [4.08, 0.97]], iron);
  // A rolled, polished edge above a single turned witness line.
  turn([[4.076, 0.954], [4.088, 0.965], [4.093, 0.985], [4.09, 1.002],
    [4.076, 1.023], [4.055, 1.034], [4.03, 1.031], [4.009, 1.01], [3.994, 0.972]], brass);
  turn([[4.034, 0.766], [4.045, 0.773], [4.05, 0.79], [4.04, 0.798]], brass);
  return group;
}
