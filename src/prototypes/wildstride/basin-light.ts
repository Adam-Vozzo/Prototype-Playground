import * as T from 'three';
import { height, radius, riverZ } from './geography';
import { cooldown, type Valley } from './roam';
import { bareBoughs } from './wild-boughs';
import { climateUniforms, leaves, patina } from './season-light';
import type { Weather } from './seasons';

// A low-frequency lighting field in world metres. R = occluded sky, G = sun
// shadow, B = local floor, A = warm bounce from deciduous leaves. The same
// samples light grass, scenery and moving actors on either side of a clearing.
const size = 768;
const width = (radius + 8) * 2;
const scale = size / width;
function lightField(v: Valley) {
  const data = new Uint8Array(size * size * 4);
  const map = new T.DataTexture(data, size, size);
  map.magFilter = map.minFilter = T.LinearFilter;
  const trees = v.sites.filter((p) => p.kind === 'wood');
  const cut = new Uint8Array(trees.length);
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5) / scale - width / 2,
      z = (Math.floor(i / size) + 0.5) / scale - width / 2;
    data[4 * i + 2] = Math.min(255, Math.max(0, Math.round((height(x, z) + 8) * 8)));
  }
  function shade(
    x: number,
    z: number,
    rx: number,
    rz: number,
    channel: number,
    strength: number,
    soft = 0.78,
  ) {
    const a = (x + width / 2) * scale - 0.5,
      b = (z + width / 2) * scale - 0.5;
    const w = rx * scale,
      h = rz * scale;
    for (let j = Math.max(0, Math.ceil(b - h)); j <= Math.min(size - 1, b + h); j++) {
      const dz = ((j - b) / h) ** 2;
      for (let i = Math.max(0, Math.ceil(a - w)); i <= Math.min(size - 1, a + w); i++) {
        const k = 4 * (j * size + i) + channel;
        const d = 1 - dz - ((i - a) / w) ** 2;
        if (d <= 0) continue;
        data[k] += (255 - data[k]) * strength * Math.min(1, d / soft);
      }
    }
  }
  let dirty = true;
  function update() {
    for (let i = 0; i < trees.length; i++) {
      const now = Number(cooldown(v.s, trees[i]));
      if (now !== cut[i]) {
        cut[i] = now;
        dirty = true;
      }
    }
    if (!dirty) return;
    dirty = false;
    for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 3] = 0;
    trees.forEach(({ x, z, size: s, area, id }, i) => {
      if (cut[i]) return;
      const r = area === 'crag' ? 0.55 * s : s;
      shade(x, z, 4.7 * r, 4.7 * r, 0, 0.55, 1);
      shade(x, z, 1.6 * s, 1.6 * s, 0, 0.78);
      if (area === 'vale') shade(x, z, 5 * s, 5 * s, 3, 0.79, 1);
      // Broken perimeter and trunk cast in the same direction as the sun.
      for (let k = 0; k < 8; k++) {
        const a = k * 2.4 + id;
        const l = (k + 1) * 0.46 * s;
        shade(x - l, z - l * 0.65, 0.32 * s, 0.32 * s, 1, 0.87);
        shade(
          x - 3.6 * s + r * Math.cos(a) * 1.48,
          z - 2.3 * s + r * Math.sin(a) * 1.21,
          (1.62 + 0.57 * Math.cos(5 * a)) * r,
          1.34 * r,
          1,
          0.74,
          0.59,
        );
      }
    });
    for (const { x, z, kind } of v.sites) {
      if (kind === 'tower' || kind === 'frost' || kind === 'fen' || kind === 'crag') {
        shade(x, z, 6, 6, 0, 0.78);
        shade(x - 2, z - 1.5, 4, 3, 1, 0.89);
      }
    }
    if (v.s.opening) {
      shade(-21, 32, 11, 10, 0, 0.84);
      shade(-24, 30, 10, 8, 1, 0.99, 0.43);
      shade(-20, 39, 4, 4, 3, 0.88);
      for (let x = -radius; x <= radius; x += 4) shade(x, riverZ(x), 5, 10, 0, 0.92);
    }
    map.needsUpdate = true;
  }
  return { map, update };
}

// Stable screen-space coverage at the game's native pixel resolution. Dither
// a capsule around each projected subject only where a *nearer* surface
// occludes them. One tree may simultaneously frame the shot and reveal a face.
const pattern = `
float ordered(vec2 uv){
  vec2 a=mod(floor(uv),2.), b=mod(floor(uv*.5),2.);
  return (.5+4.*(a.y+2.*abs(a.x-a.y))+b.y+2.*abs(b.x-b.y))/16.;
}
float peel(vec4 head, vec4 foot){
  vec2 axis = foot.xy-head.xy;
  float u=clamp(dot(gl_FragCoord.xy-head.xy,axis)/max(.1,dot(axis,axis)),0.,1.);
  vec4 p=mix(head,foot,u);
  // A wall pressed to the lens would otherwise fill the entire frame,
  // leaving only the red hood visible through a pinhole.
  float depth=1./gl_FragCoord.w;
  float close=1.-smoothstep(.98,3.64,depth);
  float r=length(gl_FragCoord.xy-p.xy)/max(.1,p.w*(1.+4.*close));
  float dz=p.z-depth;
  return (1.-smoothstep(.6,1.38,r))*smoothstep(.13,.52,dz);
}
`;
const floorSample = `
  vec2 uvLight=basinWorld.xz/${width.toFixed(1)}+.5;
  vec4 probe=texture2D(skyField,uvLight);
  float clearance=basinWorld.y+8.-31.875*probe.b;
`;
const fill = `
  float shelter=1.-smoothstep(1.6,7.5,clearance);
  vec2 shift=vec2(.66,.43)*max(0.,clearance)
      +.19*vec2(sin(basinWorld.z*2.4+windTime*1.17),sin(basinWorld.x*2.9+windTime));
  float cover=texture2D(skyField,uvLight+shift/${width.toFixed(1)}).g;
  float dapples=sin(3.7*basinWorld.x+windTime+sin(2.4*basinWorld.z))
      *cos(4.1*basinWorld.z-.71*windTime);
  float occluded=probe.r*shelter;
  float thaw=1.-.55*yearLight.x*probe.a;
  float shadowed=shelter*smoothstep(.15,.97,cover+dapples*.23*cover)*thaw;
  reflectedLight.directDiffuse *= mix(vec3(1.),vec3(.105,.16,.24),shadowed);
  reflectedLight.indirectDiffuse *= mix(vec3(1.),vec3(.43,.59,.73),occluded);
  // The snow layer becomes a broad cool reflector in the gaps between
  // trunks. The leafy canopy returns green in summer, ochre in autumn.
  vec3 bounce=mix(vec3(.077,.037,.009),vec3(.032,.066,.016),min(1.,yearLight.y+yearLight.z));
  vec3 canopyLight = bounce * probe.a * (1.-yearLight.x);
  vec3 coldLight = vec3(.067,.112,.174)*yearLight.x*(1.-occluded*.71);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (canopyLight+coldLight) * shelter * (.32+.68*sunFill);
`;
const haze = `
#ifdef USE_FOG
  float mist=1.+.31*(1.-smoothstep(-3.,4.,basinWorld.y))-.69*smoothstep(7.,69.,basinWorld.y);
  float veil=vFogDepth*fogDensity*mist;
  float amount=1.-exp(-veil*veil);
  vec3 airColour=fogColor*mix(vec3(.68,.79,.91),vec3(1.),smoothstep(.1,.89,amount));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,airColour,amount);
#endif
`;

export function atmosphere(v: Valley) {
  const field = lightField(v);
  const uniforms = {
    yearLight: { value: new T.Vector4() },
    weather: { value: new T.Vector4() },
    skyField: { value: field.map },
    windTime: { value: 0 },
    sunFill: { value: 1 },
    haloStrength: { value: 0 },
    bootLevel: { value: 0 },
    subjects: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4(), new T.Vector4()] },
  };
  const applied = new WeakSet<T.Material>();
  function apply(root: T.Object3D, cut = false, actor = false) {
    root.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      let mask = cut;
      for (let o: T.Object3D | null = obj; o; o = o.parent) if (o.userData.noCutaway) mask = false;
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        if (mat instanceof T.MeshLambertMaterial || mat instanceof T.MeshStandardMaterial) {
          obj.receiveShadow = !mat.transparent;
          obj.castShadow =
            (cut || actor) && !mat.transparent && !mat.userData.crown && !obj.userData.noShadow;
        }
        if (
          applied.has(mat) ||
          (!(mat instanceof T.MeshLambertMaterial) &&
            !(mat instanceof T.MeshStandardMaterial) &&
            !(mat instanceof T.MeshBasicMaterial))
        )
          continue;
        applied.add(mat);
        const previous = mat.onBeforeCompile,
          key = mat.customProgramCacheKey();
        const branch = !!mat.userData.crown,
          trunk = !!mat.userData.stem;
        const limbs = branch && mat.map && bareBoughs.get(mat.map);
        const exposed =
          !actor &&
          !branch &&
          !trunk &&
          !mat.userData.animal &&
          !mat.userData.noSnow &&
          !(mat instanceof T.MeshBasicMaterial);
        const fade = mat.userData.fade as number | undefined;
        const carve = mask && mat.depthWrite;
        mat.userData.cutaway = carve;
        const dither = carve || fade || branch || trunk;
        mat.customProgramCacheKey = () =>
          key + '-basin' + [carve, branch, trunk, fade, actor, !!limbs, exposed].join('/');
        mat.onBeforeCompile = (shader, renderer) => {
          previous.call(mat, shader, renderer);
          Object.assign(shader.uniforms, uniforms);
          if (limbs) {
            shader.uniforms.bareMap = { value: limbs.limbs };
            shader.uniforms.twigMask = { value: limbs.sprigs };
          }
          shader.vertexShader =
            climateUniforms +
            'varying vec3 basinWorld; varying vec2 lod; uniform float windTime;\n' +
            shader.vertexShader.replace(
              '#include <project_vertex>',
              `
            ${
              branch
                ? `
            vec2 rootXZ=modelMatrix[3].xz;
            float wind=sin(dot(rootXZ,vec2(.52,.37))+windTime*1.33)+.42*sin(windTime*2.98+position.z+rootXZ.y);
            transformed.xz+=vec2(.103,.064)*wind*(.75+weather.z*1.45)*smoothstep(2.,8.,position.y);
            transformed.y+=.026*wind*position.x*smoothstep(2.,6.,position.y);`
                : ''
            }
            #include <project_vertex>
            vec4 local=vec4(transformed,1.);
            #ifdef USE_INSTANCING
              local=instanceMatrix*local;
            #endif
            basinWorld=(modelMatrix*local).xyz;
            lod=vec2(distance(cameraPosition.xz,modelMatrix[3].xz),position.y);
          `,
            );
          shader.fragmentShader =
            climateUniforms +
            (limbs ? 'uniform sampler2D bareMap,twigMask;\n' : '') +
            `
             varying vec3 basinWorld; varying vec2 lod;
             uniform vec4 subjects[4]; uniform sampler2D skyField; uniform float windTime,sunFill,haloStrength,bootLevel;
             ${dither ? pattern : ''}\n` +
            shader.fragmentShader
              .replace(
                '#include <alphatest_fragment>',
                `
             #include <alphatest_fragment>
             ${dither ? 'float grain=ordered(gl_FragCoord.xy);' : ''}
             ${carve ? 'if(basinWorld.y>bootLevel+.051 && max(peel(subjects[0],subjects[1]),peel(subjects[2],subjects[3]))>grain) discard;' : ''}
             ${branch ? 'if(lod.y<2.09 && abs(fract(vMapUv.x*4.)-.5)<.031 && grain>smoothstep(18.,23.,lod.x))discard;' : ''}
             ${trunk ? 'if(grain<=smoothstep(25.,29.,lod.x))discard;' : ''}
             ${fade ? 'if(grain<smoothstep(' + (0.73 * fade).toFixed(1) + ',' + fade.toFixed(1) + ',lod.x)) discard;' : ''}
           `,
              )
              .replace(
                '#include <normal_fragment_maps>',
                '#include <normal_fragment_maps>\n' + floorSample + (exposed ? patina : ''),
              )
              .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + fill)
              .replace('#include <fog_fragment>', haze);
          if (branch)
            shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', leaves(!!limbs));
          if (actor && !(mat instanceof T.MeshBasicMaterial))
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              `
            float edge=pow(max(0.,1.-abs(normal.z)),2.3)*smoothstep(-.33,.71,normal.y-normal.x*.71);
            vec3 rim=mix(vec3(.08,.13,.21),vec3(.28,.142,.042),sunFill);
            outgoingLight+=edge*(rim+haloStrength*vec3(.58,.351,.111))*smoothstep(.38,1.1,basinWorld.y-bootLevel);
            #include <opaque_fragment>
          `,
            );
        };
      }
    });
  }
  const screen = new T.Vector2(),
    p = new T.Vector3();
  function update(
    camera: T.PerspectiveCamera,
    renderer: T.WebGLRenderer,
    hero: T.Vector3,
    pup: T.Vector3,
    night: number,
    reduced: boolean,
    weather: Weather,
    flock?: T.Vector3,
  ) {
    field.update();
    uniforms.yearLight.value.set(weather.snow, weather.bloom, weather.sun, weather.leaf);
    uniforms.weather.value.set(
      weather.rain,
      weather.flurry,
      weather.wind,
      T.MathUtils.smoothstep(v.s.farm?.fire ?? 0, 0, 7),
    );
    uniforms.windTime.value = reduced ? 0 : v.s.time;
    uniforms.sunFill.value = 1 - 0.9 * night;
    uniforms.bootLevel.value = hero.y;
    const t = v.s.opening?.reveal ?? 0;
    uniforms.haloStrength.value = reduced
      ? 0
      : T.MathUtils.smoothstep(t, 0, 0.45) - T.MathUtils.smoothstep(t, 1.9, 2.58);
    renderer.getDrawingBufferSize(screen);
    const focal = camera.projectionMatrix.elements[5] * screen.y * 0.5;
    function project(index: number, position: T.Vector3, h: number, r: number) {
      p.copy(position);
      p.y += h;
      p.applyMatrix4(camera.matrixWorldInverse);
      const depth = -p.z;
      p.applyMatrix4(camera.projectionMatrix);
      uniforms.subjects.value[index].set(
        (1 + p.x) * screen.x * 0.5,
        (1 + p.y) * screen.y * 0.5,
        depth,
        (focal * r) / Math.max(0.1, depth),
      );
    }
    project(0, flock ?? hero, flock ? 0.65 : 1.57, flock ? 1.36 : 0.83);
    project(1, flock ?? hero, flock ? -0.28 : 0.36, flock ? 1.72 : 0.72);
    if (flock) {
      // The deck and rail should stay opaque beneath and around the flock.
      uniforms.subjects.value[0].z -= 3;
      uniforms.subjects.value[1].z -= 3;
      uniforms.subjects.value[2].set(0, 0, -1, 0);
      uniforms.subjects.value[3].set(0, 0, -1, 0);
    } else {
      project(2, pup, 0.59, 0.54);
      project(3, pup, 0.19, 0.57);
    }
  }
  // Re-evaluate the same Bayer cell for a pointer hit. A transparent
  // pixel should pass a tap on to the visible site behind it.
  function clipped(hit: T.Intersection, camera: T.PerspectiveCamera) {
    const obj = hit.object;
    if (!(obj instanceof T.Mesh)) return false;
    const mat = obj.material;
    if (!mat.userData.cutaway) return false;
    p.copy(hit.point).applyMatrix4(camera.matrixWorldInverse);
    const z = -p.z;
    p.applyMatrix4(camera.projectionMatrix);
    const x = Math.floor((1 + p.x) * screen.x * 0.5),
      y = Math.floor((1 + p.y) * screen.y * 0.5);
    const cell = (i: number, j: number) => (j & 1) + 2 * ((i ^ j) & 1);
    const threshold = (0.5 + 4 * cell(x, y) + cell(x >> 1, y >> 1)) / 16;
    const dist = Math.hypot(
      camera.position.x - obj.matrixWorld.elements[12],
      camera.position.z - obj.matrixWorld.elements[14],
    );
    const { smoothstep, clamp } = T.MathUtils;
    if (mat.userData.stem && threshold <= smoothstep(dist, 25, 29)) return true;
    if (
      mat.userData.crown &&
      hit.uv &&
      Math.abs(((4 * hit.uv.x) % 1) - 0.5) < 0.031 &&
      obj.worldToLocal(p.copy(hit.point)).y < 2.09 &&
      threshold > smoothstep(dist, 18, 23)
    )
      return true;
    if (hit.point.y <= uniforms.bootLevel.value + 0.051) return false;
    const actors = uniforms.subjects.value;
    for (const i of [0, 2]) {
      const a = actors[i],
        b = actors[i + 1],
        dx = b.x - a.x,
        dy = b.y - a.y;
      const u = clamp(((x + 0.5 - a.x) * dx + (y + 0.5 - a.y) * dy) / Math.max(0.1, dx * dx + dy * dy), 0, 1);
      const range =
        Math.hypot(x + 0.5 - a.x - u * dx, y + 0.5 - a.y - u * dy) /
        Math.max(0.1, (a.w + (b.w - a.w) * u) * (1 + 4 * (1 - smoothstep(z, 0.98, 3.64))));
      if ((1 - smoothstep(range, 0.6, 1.38)) * smoothstep(a.z + (b.z - a.z) * u - z, 0.13, 0.52) > threshold)
        return true;
    }
    return false;
  }
  return { apply, update, clipped, dispose: () => field.map.dispose() };
}
