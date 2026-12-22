import {
  BackSide, Data3DTexture, DepthTexture, LinearFilter, Mesh, MeshPhysicalMaterial, NearestFilter,
  RedFormat, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Vector2, WebGLRenderTarget,
} from 'three';
import type { BufferGeometry, PerspectiveCamera, WebGLRenderer } from 'three';
import type { Swimmers } from './swimmers';

// A periodic volume, independent of the topology of the skin. Sampling in
// three dimensions keeps the grain continuous when two surfaces connect.
function noiseVolume() {
  const n = 48;
  const pixels = new Uint8Array(n ** 3 * 4);
  let seed = 71731;
  for (let i = 0; i < pixels.length; ++i) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
  }
  const texture = new Data3DTexture(pixels, n, n, n);
  texture.format = RGBAFormat;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

// Bake the negative space of a foam once. Cutting through a volume of
// round cells exposes a different cross-section as the surface swells.
function porosity() {
  const n = 64, mask = n - 1, pixels = new Uint8Array(n ** 3);
  let state = 1781;
  const random = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296;
  for (let i = 0; i < 810; i++) {
    const x = n * random(), y = n * random(), z = n * random();
    const r = 1.6 + 2.8 * random() ** 2;
    for (let a = Math.ceil(x - r); a <= x + r; a++) {
      for (let b = Math.ceil(y - r); b <= y + r; b++) {
        for (let c = Math.ceil(z - r); c <= z + r; c++) {
          const d = 1 - ((a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2) / (r * r);
          const at = (a & mask) + n * ((b & mask) + n * (c & mask));
          if (d > 0) pixels[at] = Math.max(pixels[at], 255 * d);
        }
      }
    }
  }
  const texture = new Data3DTexture(pixels, n, n, n);
  texture.format = RedFormat;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

const field = `
  uniform highp sampler3D volumeNoise;
  uniform highp sampler3D pores;
  uniform float phase;
  varying vec3 vMaterialPoint;
  varying vec4 vDye;
  varying vec4 vBlend;
  vec4 fieldAt(vec3 p) {
    vec3 i = floor(p);
    vec3 t = p - i;
    t = t * t * (3.0 - 2.0 * t);
    return texture(volumeNoise, (i + t + 0.5) / 48.0) - 0.5;
  }
`;

const deform = `
  vDye = dye;
  vBlend = blend;
  float warmth = 0.25 + dye.z;
  vec3 pulse = vec3(0.27, -0.55, 0.12) * (sin(phase * 0.73 + position.y) * 0.18 + dye.z * 0.7);
  vec3 p = position + flow.xyz + pulse;
  vec3 fleshy = fieldAt(p * 1.86 + 8.13).rgb;
  vec4 ridges = fieldAt(p * 4.24 + fleshy * 1.28);
  float height = (0.083 + warmth * 0.047) * fleshy.x + 0.047 * ridges.y;
  height *= 1.0 - 0.81 * blend.w + 0.4 * blend.z;
  height += blend.z * (0.045 * fieldAt(p * 7.1).z + 0.018);
  vec3 transformed = position + normal * height * (0.28 + 0.72 * dye.w) * flow.w;
  vMaterialPoint = p + fleshy * 0.14;
`;

// Five parent pigments are stored around a circle. When domains collide,
// their partially cancelled vectors mark the join, where more ivory and
// copper are drawn through the film. Pigment proportions come from the
// soft-body kernels, including on long necks and new growth.
const pigment = `
  float heat = vDye.z;
  float wax = vBlend.x, cartilage = vBlend.y, foam = vBlend.z, mercury = vBlend.w;
  vec3 p = vMaterialPoint;
  vec3 curl = fieldAt(p * 1.87 + 21.31).xyz;
  vec3 q = p + curl * 0.61;
  vec4 swell = fieldAt(q * vec3(2.74, 4.6, 2.14) + 0.43);
  vec3 grainPos = q * vec3(4.3, 7.8, 4.8) + vec3(0.54, 0.23, 0.64) * swell.xyz;
  vec4 tissue = fieldAt(grainPos);
  vec4 grain = fieldAt(p * 28.0 + 1.8 * tissue.xyz);
  float signal = swell.y + tissue.z * 0.33 + grain.x * 0.073;
  float thread = 0.5 + 0.5 * sin(36.0 * signal + 8.0 * p.y + 1.3 * tissue.y);
  float filament = pow(thread, 9.0);
  float crease = pow((1.0 - smoothstep(0.0, 0.06, abs(signal + 0.17))), 1.3);
  float seam = 1.0 - clamp(length(vDye.xy), 0.0, 1.0);
  vec2 dyeShift = vDye.xy + vec2(swell.x, tissue.y) * (0.24 + 0.55 * seam);
  vec3 red = vec3(0.64, 0.039, 0.008);
  vec3 blood = vec3(0.27, 0.004, 0.014);
  vec3 petrol = vec3(0.002, 0.127, 0.137);
  vec3 mineral = vec3(0.66, 0.29, 0.082);
  vec3 ink = vec3(0.026, 0.012, 0.054);
  vec4 weight = vec4(dyeShift.x, dot(dyeShift, vec2(0.309, 0.951)),
                     dot(dyeShift, vec2(-0.809, 0.588)), dot(dyeShift, vec2(-0.809,-0.588)));
  weight = exp(7.8 * weight);
  float last = exp(7.8 * dot(dyeShift, vec2(0.309, -0.951)));
  vec3 pigment = (red*weight.x + blood*weight.y + petrol*weight.z + mineral*weight.w + ink*last) /
                  (dot(weight, vec4(1.0)) + last);
  float cavity = 0.32 + 0.68 * vDye.w;
  float pearl = smoothstep(0.23, 0.54, signal + seam * 0.29);
  float dark = smoothstep(-0.01, 0.32, -signal - 0.13 * curl.x);
  float gold = smoothstep(0.78, 0.98, thread) * smoothstep(0.1, 0.31, signal + seam * 0.24);
  vec3 body = pigment * (1.03 + 0.86 * swell.r + 0.27 * tissue.g);
  body = mix(body, vec3(0.008, 0.004, 0.012), dark * 0.77);
  body = mix(body, vec3(0.88,0.67,0.51), pearl * 0.76);
  body = mix(body, vec3(0.96,0.38,0.13), gold * 0.32);
  body *= 1.0 - 0.63 * crease;
  body += heat * vec3(0.18, 0.022, 0.009) * (0.32 + filament);
  // Each phase carries its finish with it, even if dye has already bled
  // into the neighbouring phase. Fibrous striations follow the grain.
  float fibre = sin(86.0 * (p.y + 0.23 * p.x + 0.058 * curl.y) + 6.1 * tissue.x);
  float layer = smoothstep(0.3, 0.99, fibre) * (0.55 + 0.84 * tissue.y);
  float cell = texture(pores, (p + 0.037 * curl) * 1.16).r;
  float pit = smoothstep(0.17, 0.83, cell);
  float cellRim = smoothstep(0.01, 0.19, cell) * (1.0 - smoothstep(0.18, 0.46, cell));
  body = mix(body, body * vec3(1.12, 0.83, 0.77) + vec3(0.06, 0.009, 0.003) * (1.0 + heat), wax);
  vec3 tendon = body * vec3(0.97, 0.68, 1.11) + vec3(0.036, 0.009, 0.047);
  tendon += vec3(0.18, 0.074, 0.134) * layer * (0.35 + pearl);
  body = mix(body, tendon, cartilage);
  vec3 froth = mix(body, vec3(0.93, 0.69, 0.39), 0.39 + 0.19 * swell.y);
  froth *= (1.0 - 0.68 * pit + 0.12 * cellRim) * (0.98 + 0.28 * grain.x);
  vec3 bubble = 0.5 + 0.5 * cos(12.0 * swell.x + 5.0 * cell + vec3(0.0, 2.09, 4.19));
  froth += bubble * (0.28 * cellRim + 0.08 * pit);
  body = mix(body, froth, foam);
  vec3 quicksilver = vec3(0.54, 0.75, 0.79) + body * 0.26;
  quicksilver = mix(quicksilver, vec3(0.025, 0.245, 0.23), 0.55 * dark + 0.29 * crease);
  body = mix(body, quicksilver, mercury);
  diffuseColor.rgb = body * cavity * (0.74 + 0.24 * mercury);
  float depth = 0.0085 * tissue.x + 0.016 * signal - 0.0028 * crease +
                0.00075 * filament + 0.00068 * grain.y;
  depth *= 1.0 - 0.78 * mercury;
  depth += 0.00135 * layer * cartilage + foam * (0.0026 * cellRim - 0.0074 * cell);
`;

// Shade the thin edges with light that has passed through the opposite
// surface. Depth stops at the first exit, even with another fold behind it.
const scatter = `
  float shadow = 0.0;
  if (vSkin.w > 0.01) {
    ivec2 pixel = ivec2(gl_FragCoord.xy);
    float backZ = texelFetch(exitDepth, pixel, 0).x;
    float back = planes.x * planes.y / mix(planes.y, planes.x, backZ);
    float chord = (back - vViewPosition.z) * length(vViewPosition) / vViewPosition.z;
    vec3 eye = normalize(cameraPosition - vSkin.xyz);
    vec3 front = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
    float facing = dot(eye, front);
    float edge = 1.0 - smoothstep(0.38, 0.93, facing);
    float thin = smoothstep(0.0, 0.065, chord) * (1.0 - smoothstep(0.24, 0.87, chord));
    float window = thin * (0.13 + 0.87 * edge) * vSkin.w * cavity;
    float permeability = dot(vBlend, vec4(1.0, 0.91, 0.71, 0.21));
    if (window > 0.001) {
      vec3 rear = texelFetch(exitNormal, pixel, 0).xyz * 2.0 - 1.0;
      float fill = 0.39 + 0.46 * max(0.0, dot(rear, normalize(vec3(4.0,3.0,-5.0))))
                  + 0.34 * max(0.0, dot(rear, normalize(vec3(-5.0,7.0,3.0))));
      vec3 tint = mix(max(body, vec3(0.0)), sqrt(abs(pigment)), 0.56);
      vec3 filtered = exp(-chord * vec3(0.73, 1.38, 1.95));
      vec3 transmitted = mix(vec3(1.0,0.84,0.71), tint, 1.0 - 0.46 * exp(-chord * 4.6));
      totalDiffuse = mix(totalDiffuse, transmitted * filtered * fill, window * permeability * 0.84);
    }
    // Absorb light underneath the wet coat. Keep the surface texture and
    // its highlights undisturbed as the shadow travels under them.
    shadow = insideShadow(eye, facing, chord) * vSkin.w;
    totalDiffuse *= 1.0 - 0.94 * shadow;
    totalSpecular *= 1.0 - shadow * (0.25 + 0.51 * mercury);
  }
  #include <transmission_fragment>
`;

export function membrane(swimmers: Swimmers, geometry: BufferGeometry) {
  const volume = noiseVolume();
  const cells = porosity();
  const phase = { value: 0 };
  const planes = new Vector2();
  const exit = new WebGLRenderTarget(1, 1, {
    minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: new DepthTexture(1, 1),
  });
  const attributes = 'attribute vec4 dye; attribute vec4 flow; attribute vec4 blend;\n';
  const back = new ShaderMaterial({
    side: BackSide,
    uniforms: { volumeNoise: { value: volume }, phase },
    vertexShader: field + attributes + `
      varying vec3 rear;
      void main() {
        ${deform}
        rear = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 rear;
      void main() { gl_FragColor = vec4(normalize(rear) * 0.5 + 0.5, 1.0); }
    `,
  });
  const behind = new Scene();
  const inner = new Mesh(geometry, back);
  inner.frustumCulled = false;
  behind.add(inner);
  const material = new MeshPhysicalMaterial({
    roughness: 0.32, metalness: 0.2, ior: 1.44, clearcoat: 0.68, clearcoatRoughness: 0.179,
    iridescence: 0.26, iridescenceIOR: 1.37, iridescenceThicknessMinimum: 110, iridescenceThicknessMaximum: 410,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.phase = phase;
    shader.uniforms.volumeNoise = { value: volume };
    shader.uniforms.pores = { value: cells };
    shader.uniforms.exitDepth = { value: exit.depthTexture };
    shader.uniforms.exitNormal = { value: exit.texture };
    shader.uniforms.planes = { value: planes };
    shader.vertexShader = field + attributes + shader.vertexShader
      .replace('#include <begin_vertex>', deform);
    shader.fragmentShader = field + `
      uniform highp sampler2D exitDepth;
      uniform sampler2D exitNormal;
      uniform vec2 planes;
    ` + shader.fragmentShader
      .replace('#include <color_fragment>', pigment)
      .replace('#include <metalnessmap_fragment>', `
        float metalnessFactor = clamp(0.11 + gold * 0.59 + dark * 0.34 + tissue.w * 0.13, 0.0, 0.91);
        roughnessFactor = 0.251 + 0.115 * pearl + grain.z * 0.06 - 0.055 * heat;
        metalnessFactor = mix(metalnessFactor * (1.0 - 0.88 * foam - 0.46 * cartilage), 0.936, mercury);
        roughnessFactor = mix(roughnessFactor + (0.17 - 0.23 * cellRim) * foam - 0.033 * cartilage, 0.108 + 0.079 * dark, mercury);
      `)
      .replace('#include <normal_fragment_maps>', `
        vec3 vx = dFdx(-vViewPosition), vy = dFdy(-vViewPosition);
        vec3 ex = cross(vy,normal), ey = cross(normal,vx);
        float det = dot(vx,ex);
        vec3 variation = ex * dFdx(depth) + ey * dFdy(depth);
        normal = normalize(normal - variation * sign(det) / max(abs(det), 0.0000001));
      `)
      .replace('#include <clearcoat_normal_fragment_maps>', `
        clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.28));
      `)
      .replace('#include <lights_physical_fragment>', `
        #include <lights_physical_fragment>
        material.iridescenceThickness = 245.0 + 218.0 * signal + heat * 65.0;
        material.iridescence = 0.15 + 0.29 * dark + 0.22 * seam;
        material.iridescence += 0.32 * foam * cellRim;
        material.clearcoat *= 1.0 - (0.39 - 0.63 * cellRim) * foam;
        material.clearcoatRoughness += (0.08 - 0.13 * cellRim) * foam;
      `)
      .replace('#include <transmission_fragment>', scatter)
      .replace('#include <opaque_fragment>', `
        float rim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.7);
        outgoingLight *= (0.43 + 0.57 * cavity);
        vec3 subsurface = (0.017 + 0.17 * rim + heat * 0.11) * pigment * cavity;
        subsurface += rim * cavity * (wax * vec3(0.26,0.041,0.015) + cartilage * vec3(0.17,0.055,0.13));
        subsurface += heat * wax * body * 0.16;
        outgoingLight += subsurface * (1.0 - 0.94 * shadow);
        #include <opaque_fragment>
      `);
    swimmers.bind(shader);
  };
  return {
    material, phase,
    measure(renderer: WebGLRenderer, camera: PerspectiveCamera) {
      if (!geometry.drawRange.count) return;
      planes.set(camera.near, camera.far);
      exit.setSize(renderer.domElement.width, renderer.domElement.height);
      renderer.setRenderTarget(exit);
      renderer.render(behind, camera);
      renderer.setRenderTarget(null);
    },
    dispose() {
      exit.dispose();
      back.dispose();
      material.dispose();
      volume.dispose();
      cells.dispose();
    },
  };
}
