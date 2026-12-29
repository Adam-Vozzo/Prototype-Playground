import * as T from 'three';
import { roomGlass } from './fenestration';
import diffuse from './surfaces/diff.webp';
import normals from './surfaces/nor_gl.webp';
import packed from './surfaces/arm.webp';

export function randomSource(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// One small, mipmapped tile for all the finishes. RG are the slopes of the
// fine grain in B. Alpha holds a seamless wash for use at much larger scales.
function grainData(n: number) {
  const random = randomSource(431);
  const data = new Uint8Array(n * n * 4);
  const noise = Float32Array.from({ length: n * n }, () => random() - 0.5);
  const at = (x: number, y: number) => noise[(y & (n - 1)) * n + (x & (n - 1))];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = 4 * (y * n + x);
      data[k] = 128 + 126 * (at(x - 1, y) - at(x + 1, y));
      data[k + 1] = 128 + 126 * (at(x, y - 1) - at(x, y + 1));
      data[k + 2] = 128 + 254 * at(x, y);
      let wash = 0.5,
        weight = 0.5;
      for (let scale = 64; scale >= 1; scale /= 2) {
        // Offset the sample lattice so each octave gets fresh random values.
        const a = x - (x % scale) + (scale >> 1),
          b = y - (y % scale);
        const u = T.MathUtils.smoothstep(x % scale, 0, scale),
          v = T.MathUtils.smoothstep(y % scale, 0, scale);
        const lo = T.MathUtils.lerp(at(a, b), at(a + scale, b), u);
        const hi = T.MathUtils.lerp(at(a, b + scale), at(a + scale, b + scale), u);
        wash += weight * T.MathUtils.lerp(lo, hi, v);
        weight *= 0.74;
      }
      data[k + 3] = 255 * T.MathUtils.clamp(wash, 0, 1);
    }
  return data;
}

const detailSize = 256,
  grain = grainData(detailSize);
function surfaceDetail() {
  const detail = new T.DataTexture(grain, detailSize, detailSize);
  detail.wrapS = detail.wrapT = T.RepeatWrapping;
  detail.generateMipmaps = true;
  detail.minFilter = T.LinearMipMapLinearFilter;
  detail.magFilter = T.LinearFilter;
  detail.anisotropy = 4;
  detail.needsUpdate = true;
  return detail;
}

// Poly Haven's Concrete Wall 009. The packed data is linear AO / roughness / metal.
// Keep decoded image sources between seeds. The GPU textures belong to one view.
const tiles = new Map(
  [diffuse, normals, packed].map((url) => {
    const image = new Image();
    image.src = url;
    return [url, image] as const;
  }),
);
function concrete(detail: T.Texture) {
  function tile(url: string) {
    const image = tiles.get(url)!;
    const texture = new T.Texture(image);
    texture.needsUpdate = true;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  }
  const map = tile(diffuse),
    arm = tile(packed),
    relief = tile(normals);
  map.colorSpace = T.SRGBColorSpace;
  const cast = new T.MeshStandardMaterial({ vertexColors: true, color: 0xc3c4c1 });
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.69,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  paint.defines = { ...paint.defines, ROAD_PAINT: 1 };
  function apply() {
    if (!Array.from(tiles.values()).every((image) => image.complete && image.naturalWidth > 0)) return;
    cast.color.set(0xffffff);
    for (const material of [cast, paint]) {
      material.map = map;
      material.normalMap = relief;
      material.roughnessMap = arm;
      material.normalScale.setScalar(material === cast ? 1.32 : 0.72);
      material.needsUpdate = true;
    }
  }
  apply();
  if (!cast.map)
    void Promise.all(Array.from(tiles.values(), (img) => img.decode()))
      .then(apply)
      .catch(() => {});
  // Both finishes follow the same casting, including pores beneath the paint.
  cast.onBeforeCompile = paint.onBeforeCompile = (shader) => {
    if (!cast.map) return;
    shader.uniforms.detailMap = { value: detail };
    shader.vertexShader =
      'varying vec4 vCast;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vCast = vec4(position, normal.y);
    `,
      );
    shader.fragmentShader =
      'varying vec4 vCast; uniform sampler2D detailMap;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        // The scan contains three courses. Stagger by whole courses to avoid
        // mirrored chips at joints. Take derivatives before the UV breaks.
        float offset = floor(3. * fract(floor(vMapUv.x) * .618 + .41)) / 3.;
        vec2 form = vMapUv + vec2(0., offset);
        ivec2 panel = ivec2(floor(form)) & (textureSize(detailMap, 0) - 1);
        vec2 turn = step(vec2(.5), texelFetch(detailMap, panel, 0).rg) * 2. - 1.;
        vec2 st = form * turn;
        vec2 dx = dFdx(vMapUv) * turn, dy = dFdy(vMapUv) * turn;
        vec3 raw = textureGrad(map, st, dx, dy).rgb;
        vec2 pores = textureGrad(roughnessMap, st, dx, dy).rg;
        vec3 relief = textureGrad(normalMap, st, dx, dy).xyz * 2. - 1.;
        vec3 grit = texture2D(detailMap, vMapUv * 10.7).rgb - .5;
        float value = dot(raw, vec3(.27,.62,.11));
        float wet = 0.;
        #ifdef ROAD_PAINT
          // The darker steel channels share the offset batch with the white
          // and orange paint, but have their own relief and reflectance.
          float inlay = 1. - smoothstep(.5, .75, vColor.r);
          pores = mix(pores, vec2(1., .64), inlay);
          relief = mix(relief, vec3(0.,0.,1.), inlay);
          float wear = smoothstep(.04, .24, .36 - value - grit.b * .16);
          diffuseColor.rgb *= (1. + .15 * grit.b - .48 * wear * (1. - inlay)) * mix(.76, 1., pores.r);
        #else
          // Wash and fine bloom continue across multiple pours. Project the
          // narrower rivulets along gravity, even on inclined spillways.
          vec2 plane = vCast.xz + vCast.y * vec2(.66,-.74);
          float mineral = texture2D(detailMap, plane * .052).a - .5;
          float bloom = texture2D(detailMap, plane * .39 + .27).a - .5;
          float wall = 1. - smoothstep(.2, .85, abs(vCast.w));
          float across = dot(vCast.xz, vec2(.91,.82));
          float flow = texture2D(detailMap, vec2(across * .47, vCast.y * .018 + across * .069)).a;
          float rain = wall * smoothstep(.5,.88, flow + bloom * .23 + mineral * .28)
                     * (.24 + .76 * exp(-abs(vMapUv.y) * 1.18));
          // Wet feet near mean sea level (-129 m). Break the splash line
          // into pockets and reserve green growth for damp vertical pores.
          float height = vCast.y + 129. + 2.9 * mineral + 1.3 * bloom;
          float spray = 1. - smoothstep(.2, 12., height);
          wet = .1 * rain + .19 * spray + .66 * (1. - smoothstep(.25, 2.3, height));
          vec2 shore = mat2(.83,.45,-.45,.83) * vec2(across, vCast.y);
          float colony = texture2D(detailMap, shore + .23 * vec2(mineral, bloom)).a;
          float mottling = colony + .4 * mineral + .35 * bloom + .36 * (flow - .5) + .3 * (1. - pores.r);
          float growth = wall * (1. - smoothstep(1., 7., height)) * smoothstep(.71, .94, mottling);
          vec3 stone = mix(raw, vec3(value), .74) * vec3(1.38,1.45,1.57);
          stone *= 1. + .19 * mineral + .09 * bloom + .11 * grit.b;
          stone *= 1. - rain * vec3(.17,.15,.13) - wet * vec3(.33,.27,.21);
          diffuseColor.rgb *= stone * (1. - growth * vec3(.37,.22,.48));
        #endif
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        float roughnessFactor = roughness * clamp(pores.g + grit.b * .11 - wet * .38, .32, 1.);
      `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        #ifdef ROAD_PAINT
          metalnessFactor += .4 * inlay;
        #endif
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        relief.xy = (relief.xy * turn + grit.rg * .14) * normalScale;
        normal = normalize(tbn * relief);
      `,
        )
        .replace(
          '#include <aomap_fragment>',
          `
        reflectedLight.indirectDiffuse *= pores.r;
        reflectedLight.indirectSpecular *= computeSpecularOcclusion(
          saturate(dot(geometryNormal, geometryViewDir)), pores.r, material.roughness);
      `,
        );
  };
  return { stone: cast, paint };
}

// Fine stipple of powder-coated metal, independent of the formwork seams.
function coating(detail: T.Texture) {
  const enamel = new T.MeshStandardMaterial({
    vertexColors: true,
    normalMap: detail,
    roughness: 0.48,
    metalness: 0.34,
  });
  enamel.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vShop;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShop=position;');
    shader.fragmentShader =
      'varying vec3 vShop;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec4 grain = texture2D(normalMap, vNormalMapUv * 9.5) - .5;
        float fade = texture2D(normalMap, vNormalMapUv * 1.36).a - .5;
        // Broad salt deposits and fine vertical runs continue across panels.
        float u=dot(vShop.xz,vec2(.86,-.72));
        float salt=texture2D(normalMap, vShop.xz*.33+vShop.y*vec2(.25,.13)).a-.5;
        float run=texture2D(normalMap,vec2(u*1.65,vShop.y*.05)).a-.5;
        float patina=smoothstep(.19,.45,salt + .29 * run + .3 * grain.b);
        float metal=1.-smoothstep(.35,.81,vColor.r);
        diffuseColor.rgb *= 1. + .23*fade + .19*grain.b + metal*(.28*salt+.15*run);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.25,.238,.20),metal*patina*.26);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        float roughnessFactor = roughness + .18 * fade + .13 * grain.a + .19 * patina;
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        normal = normalize(tbn * vec3(grain.rg * .22, 1.));
      `,
        );
  };
  return enamel;
}

type Point = [number, number, number];
export const orange = 0xff6022,
  pale = 0xfffefa,
  steel = 0x3d5053;
const colour = new T.Color();
const formSize = 3.15;
const span = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

class Batch {
  constructor(
    private obstruction?: (
      x: number,
      z: number,
      w: number,
      depth: number,
      top: number,
      dx?: number,
      dy?: number,
      bottom?: number,
    ) => void,
  ) {}
  position: number[] = [];
  tint: number[] = [];
  uv: number[] = [];
  index: number[] = [];
  normal: number[] = [];

  face(
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    color: number,
    low = 1,
    high = 1,
    normals?: Point[],
    uv?: number[],
  ) {
    const n = this.position.length / 3;
    this.position.push(...a, ...b, ...c, ...d);
    if (normals) for (const dir of normals) this.normal.push(...dir);
    else {
      const origin = new T.Vector3(...a);
      const normal = new T.Vector3(...b)
        .sub(origin)
        .cross(new T.Vector3(...d).sub(origin))
        .normalize();
      for (let i = 0; i < 4; i++) this.normal.push(normal.x, normal.y, normal.z);
    }
    colour.setHex(color);
    for (const light of [low, low, high, high]) {
      this.tint.push(colour.r * light, colour.g * light, colour.b * light);
    }
    // All deck faces and their road paint share a projection through bends.
    // Project walls along the elevation, measuring down from the coping.
    if (uv) this.uv.push(...uv);
    else if (!normals && Math.abs(this.normal[3 * n + 1]) > 0.8) {
      for (const [x, , z] of [a, b, c, d]) this.uv.push(x / formSize + 0.5, -z / formSize + 0.5);
    } else {
      const left = (a[0] * this.normal[3 * n + 2] - a[2] * this.normal[3 * n]) / formSize + 0.5;
      const right = left + span(a, b) / formSize,
        bottom = -span(a, d) / formSize;
      this.uv.push(left, bottom, right, bottom, right, 0, left, 0);
    }
    this.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }

  // +Z is the near face. Shift the far face to follow the slope and bend.
  box(
    x: number,
    top: number,
    z: number,
    w: number,
    h: number,
    depth: number,
    color = pale,
    dx = 0,
    dy = 0,
    base = 0.65,
  ) {
    if (top - h <= -129 || (w > 4 && depth > 4 && h > 2))
      this.obstruction?.(x + dx / 2, z, w, depth, top, dx, dy, top - h);
    const l = x - w / 2,
      r = x + w / 2,
      f = z + depth / 2,
      b = z - depth / 2,
      y = top - h;
    const A: Point = [l, top, f],
      B: Point = [r, top, f],
      C: Point = [r + dx, top + dy, b],
      D: Point = [l + dx, top + dy, b];
    const a: Point = [l, y, f],
      u: Point = [r, y, f],
      c: Point = [r + dx, y + dy, b],
      d: Point = [l + dx, y + dy, b];
    this.face(A, B, C, D, color);
    this.face(a, u, B, A, color, base);
    this.face(c, d, D, C, color, base);
    this.face(u, c, C, B, color, base);
    this.face(d, a, A, D, color, base);
    this.face(d, c, u, a, color, 0.5, 0.5);
  }

  // Import the indexed vertices together with the analytic normals. Adjacent
  // segments around a sweep share a tangent, and end caps keep their hard rim.
  add(g: T.BufferGeometry, color: number, width: number, length: number) {
    const base = this.position.length / 3;
    const { position, normal, uv } = g.attributes;
    // Cylinder sides unwrap to circumference by length. Each cap occupies
    // a unit square after the two rings of side vertices.
    const caps = g instanceof T.CylinderGeometry ? (g.parameters.radialSegments + 1) * 2 : position.count;
    const diameter = width / Math.PI;
    colour.setHex(color);
    for (let i = 0; i < position.count; i++) {
      this.position.push(position.getX(i), position.getY(i), position.getZ(i));
      this.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      this.tint.push(colour.r, colour.g, colour.b);
      this.uv.push(
        (uv.getX(i) * (i < caps ? width : diameter)) / formSize,
        (uv.getY(i) * (i < caps ? length : diameter)) / formSize,
      );
    }
    if (g.index) for (const i of g.index.array) this.index.push(base + i);
    else for (let i = 0; i < position.count; i++) this.index.push(base + i);
    g.dispose();
  }
  pipe(a: Point, b: Point, radius: number, color: number, sides = 28) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      direction = end.clone().sub(start);
    const cylinder = new T.CylinderGeometry(radius, radius, direction.length(), sides);
    cylinder.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize()),
    );
    const mid = start.lerp(end, 0.5);
    cylinder.translate(mid.x, mid.y, mid.z);
    this.add(cylinder, color, 2 * Math.PI * radius, cylinder.parameters.height);
  }
  bend(a: Point, control: Point, b: Point, radius: number, color: number) {
    const path = new T.QuadraticBezierCurve3(
      new T.Vector3(...a),
      new T.Vector3(...control),
      new T.Vector3(...b),
    );
    this.add(new T.TubeGeometry(path, 16, radius, 28, false), color, path.getLength(), 2 * Math.PI * radius);
  }

  draw(scene: T.Scene, material: T.Material) {
    if (!this.index.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.position, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    geo.setIndex(this.index);
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3));
    const mesh = new T.Mesh(geo, material);
    mesh.receiveShadow = true;
    mesh.castShadow = !material.polygonOffset && !material.transparent;
    scene.add(mesh);
  }
}

export function casting(
  scene: T.Scene,
  obstruction?: (
    x: number,
    z: number,
    w: number,
    depth: number,
    top: number,
    dx?: number,
    dy?: number,
    bottom?: number,
  ) => void,
) {
  const detail = surfaceDetail(),
    { stone, paint } = concrete(detail),
    metal = coating(detail);
  const hardwood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.63, normalMap: detail });
  hardwood.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      // Board UVs run along the grain. Bend the grain around growth rings
      // and attenuate the fine pores through the mip chain.
      vec2 board=vNormalMapUv*vec2(1.45,13.);
      board.y+=.018*sin(39.*board.x+4.*board.y)+.024*cos(21.*board.x);
      float stripe=texture2D(normalMap,board).a-.5;
      vec3 pores=texture2D(normalMap,board*vec2(3.,2.4)).rgb-.5;
      diffuseColor.rgb*=1.+.76*stripe+.4*pores.b;
    `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
      normal=normalize(tbn*vec3(pores.xy*vec2(.09,.3),1.));
    `,
      );
  };
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.125,
    metalness: 0.48,
    envMap: scene.environment,
    envMapIntensity: 0.62,
  });
  // Windows onto built interiors need the actual room to show through.
  const clear = glass.clone();
  clear.transparent = true;
  clear.opacity = 0.31;
  clear.depthWrite = false;
  clear.envMapIntensity = 1.1;
  // Cast-in safety wire at 22 mm pitch. Filtering its footprint keeps
  // two-millimetre wires from breaking into dashes on an oblique pane.
  const safety = glass.clone();
  const cell = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 1024; i++) {
    const ink = i % 32 < 3 || i < 96 ? 136 : 255;
    cell.set([ink, ink, ink, 255], 4 * i);
  }
  const grid = new T.DataTexture(cell, 32, 32);
  grid.generateMipmaps = true;
  grid.wrapS = grid.wrapT = T.RepeatWrapping;
  grid.minFilter = T.LinearMipmapLinearFilter;
  grid.magFilter = T.LinearFilter;
  grid.anisotropy = 8;
  grid.repeat.setScalar(formSize / 0.022);
  grid.needsUpdate = true;
  safety.map = grid;
  const rooms = glass.clone();
  roomGlass(rooms, detail);
  const chunks = new Map<
    number,
    {
      rock: Batch;
      trim: Batch;
      markings: Batch;
      windows: Batch;
      wired: Batch;
      shopfront: Batch;
      panes: Batch;
      wood: Batch;
    }
  >();
  function at(d: number) {
    const id = Math.floor(d / 45);
    if (!chunks.has(id))
      chunks.set(id, {
        rock: new Batch(obstruction),
        trim: new Batch(),
        markings: new Batch(),
        windows: new Batch(),
        wired: new Batch(),
        shopfront: new Batch(),
        panes: new Batch(),
        wood: new Batch(),
      });
    return chunks.get(id)!;
  }
  return {
    at,
    build() {
      chunks.forEach(({ rock, trim, markings, windows, wired, shopfront, panes, wood }) => {
        rock.draw(scene, stone);
        trim.draw(scene, metal);
        markings.draw(scene, paint);
        windows.draw(scene, glass);
        wired.draw(scene, safety);
        shopfront.draw(scene, clear);
        panes.draw(scene, rooms);
        wood.draw(scene, hardwood);
      });
      chunks.clear();
    },
  };
}
