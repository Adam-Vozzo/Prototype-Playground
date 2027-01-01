import * as T from 'three';
import type { Drive } from '../drive.ts';
import { headLight } from '../road.ts';
import { damp, randomStream, route, span } from '../route.ts';

export const MIST = 0, SPRAY = 1, SPARK = 2, RAIN = 3;
const layer = 3;

// Each instance carries a point on the road, its world velocity and the
// illumination at that point. Streaks follow the apparent motion during a
// short exposure. Project first so drops coming straight at us stay small.
const vertexShader = /* glsl */`
attribute vec4 origin;
attribute vec4 flight;
attribute vec4 light;
uniform vec3 eyeVelocity;
uniform float motion;
uniform float pixels;
varying vec2 uvLocal;
varying vec4 tint;
varying vec2 kindSeed;
${headLight}
void main() {
  float kind = flight.w, seed = light.w;
  vec4 view = viewMatrix * vec4(origin.xyz, 1.);
  float depth = -view.z;
  if (depth < .6) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  vec3 v = mat3(viewMatrix) * (flight.xyz - eyeVelocity);
  vec2 apparent = v.xy + view.xy * (v.z / depth);
  float speed = length(apparent);
  vec2 axis = speed > .001 ? apparent / speed : vec2(0., 1.);
  float pixel = 2. * depth / (pixels * projectionMatrix[1][1]);
  float shutter = mix(.002, .0065, motion) * (.76 + .45 * seed);
  float width = max(pixel * .86, origin.w);
  float reach = width + min(.5 * speed * shutter, .008 * depth);
  float strength = light.z * smoothstep(.65, 2.25, depth);
  if (kind < .5) {
    width = min(origin.w, depth * .039);
    reach = width * (1.2 + .63 * seed) + min(.45 * speed * shutter, depth * .018);
  } else if (kind < 1.5) {
    width = max(width, 1.04 * pixel);
    strength *= min(1., 7. / depth) * (.62 + 2.9 * seed * seed * seed * seed);
  } else if (kind < 2.5) {
    width = max(width, (1.1 + .65 * seed) * pixel);
    reach = width + min(speed * shutter * (.47 + .26 * seed), .014 * depth);
  } else {
    width = max(width, 1.04 * pixel);
    strength *= smoothstep(1.3, 3.6, depth) * (1. - smoothstep(16., 27., depth));
  }
  view.xy += axis * position.y * reach + vec2(axis.y, -axis.x) * position.x * width;
  gl_Position = projectionMatrix * view;
  uvLocal = position.xy;
  kindSeed = vec2(kind, seed);
  if (kind == 2.) {
    tint = vec4(5.6, .81 + 1.53 * seed, .08 + .32 * seed, strength);
  } else {
    vec3 lamp = light.x < 0. ? vec3(.55,.78,1.) : vec3(1.,.55,.25);
    vec3 street = abs(light.x) * lamp;
    vec3 stop = light.y * vec3(1., .038, .009);
    vec3 head = beam(origin.xyz);
    vec3 radiance = vec3(.061,.088,.14) + street * .17 + stop * .31 + head * .235;
    if (kind > 2.5) radiance += vec3(.054,.086,.114) + street * .13;
    tint = vec4(radiance, strength);
  }
}`;

const fragmentShader = /* glsl */`
uniform sampler2D eddies;
varying vec2 uvLocal;
varying vec4 tint;
varying vec2 kindSeed;
void main() {
  float kind = kindSeed.x, seed = kindSeed.y;
  vec2 q = uvLocal;
  float a = tint.a;
  if (kind < .5) {
    // Stretch two scales of turbulence along the water's trajectory. A
    // stable offset per parcel keeps the fine breakup attached in motion.
    vec2 uv = q * vec2(.194, .053) + vec2(seed, seed * 13.);
    float n = texture2D(eddies, uv).r + .54 * texture2D(eddies, uv * 3.7).r;
    float rim = max(0., 1. - dot(q,q));
    a *= rim * rim * max(0., n * 2.42 - .94);
  } else {
    float x = max(0., 1. - abs(q.x));
    a *= x * (1. - q.y * q.y) * (.86 + .14 * q.y);
  }
  // Premultiplied linear light. Only the suspended water appreciably
  // attenuates the background. Sparks feed the existing HDR bloom.
  gl_FragColor = vec4(tint.rgb * a, kind < .5 ? .72 * a : 0.);
}`;

export function createBatch(scene: T.Scene, capacity: number, course: Drive['road'] = route) {
  const stride = 12;
  const data = new Float32Array(stride * capacity);
  const buffer = new T.InstancedInterleavedBuffer(data, stride).setUsage(T.DynamicDrawUsage);
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
  geometry.setIndex([0,1,2, 0,2,3]);
  geometry.setAttribute('origin', new T.InterleavedBufferAttribute(buffer, 4, 0));
  geometry.setAttribute('flight', new T.InterleavedBufferAttribute(buffer, 4, 4));
  geometry.setAttribute('light', new T.InterleavedBufferAttribute(buffer, 4, 8));

  const random = randomStream(8119);
  const noise = Uint8Array.from({length: 64 * 64}, () => random() * 256);
  const eddies = new T.DataTexture(noise, 64, 64, T.RedFormat);
  eddies.wrapS = eddies.wrapT = T.RepeatWrapping;
  eddies.magFilter = T.LinearFilter;
  eddies.minFilter = T.LinearMipmapLinearFilter;
  eddies.generateMipmaps = true;
  eddies.needsUpdate = true;
  const uniforms = {
    eddies: {value: eddies}, motion: {value: 1}, pixels: {value: 810},
    eyeVelocity: {value: new T.Vector3()}, lampPos: {value: new T.Vector3()},
    lampDir: {value: new T.Vector3()}, lampSide: {value: new T.Vector3()}, high: {value: 0},
  };
  const material = new T.ShaderMaterial({
    name: 'Lowbeam / water and hot metal', vertexShader, fragmentShader, uniforms,
    transparent: true, depthWrite: false, premultipliedAlpha: true, toneMapped: false,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Lowbeam / weather';
  mesh.layers.set(layer);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const viewport = new T.Vector4();
  mesh.onBeforeRender = renderer => { uniforms.pixels.value = renderer.getCurrentViewport(viewport).w; };
  scene.add(mesh);

  const point = new T.Vector3();
  const velocity = new T.Vector3();
  const zone = Array.from({length: route.blocks}, (_, i) =>
    route.tunnel(i * span) ? 2 : route.bridge(i * span) ? 1 : 0);
  let count = 0;
  function add(kind: number, s: number, x: number, h: number, forward: number, sideways: number,
    rise: number, radius: number, opacity: number, seed: number, stop = 0) {
    if (opacity < .0005 || count >= capacity) return;
    const i = count++ * stride;
    const frame = course.frame(s);
    course.at(s, x, h, point).toArray(data, i);
    data[i+3] = radius;
    velocity.copy(frame.f).multiplyScalar(forward).addScaledVector(frame.r, sideways)
      .addScaledVector(frame.u, rise).toArray(data, i+4);
    data[i+7] = kind;
    const district = course === route ? zone[route.block(s)] : course.tunnel(s) ? 2 : Number(course.bridge(s));
    const inside = district === 2, gap = inside ? 12 : 36;
    const dz = s - 8 - Math.round((s - 8) / gap) * gap;
    const dx = Math.abs(x) - 4.76, dy = h - (inside ? 5.96 : 8.29);
    const pool = (inside ? 42 : 79) / (12 + dx*dx + dy*dy + dz*dz);
    data[i+8] = district ? -pool : pool;
    data[i+9] = stop;
    data[i+10] = opacity;
    data[i+11] = seed;
  }

  let camera: T.PerspectiveCamera | undefined;
  let acquired = false;
  function draw(d: Drive, dt: number, cam: T.PerspectiveCamera, motion: number, park: boolean) {
    if (cam !== camera) {
      if (acquired) camera?.layers.disable(layer);
      camera = cam;
      acquired = !cam.layers.isEnabled(layer);
      cam.layers.enable(layer);
    }
    mesh.visible = count > 0;
    geometry.instanceCount = count;
    const {lampPos, lampDir, lampSide, high, eyeVelocity} = uniforms;
    const frame = course.frame(d.s);
    const dir = course.tangent(d.s, lampDir.value);
    eyeVelocity.value.copy(dir).multiplyScalar(park ? 0 : d.speed).addScaledVector(frame.r, park ? 0 : d.lateral);
    dir.applyAxisAngle(frame.u, d.yaw * .68);
    course.at(d.s, d.x, .64, lampPos.value).addScaledVector(dir, 1.68);
    lampSide.value.crossVectors(dir, frame.u).normalize();
    high.value = damp(high.value, d.speed > 41 ? 1 : 0, 3, dt);
    uniforms.motion.value = motion;
    if (count) {
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, count * stride);
      buffer.needsUpdate = true;
    }
    count = 0;
  }
  function dispose() {
    if (acquired) camera?.layers.disable(layer);
    camera = undefined;
    mesh.removeFromParent();
    geometry.dispose();
    material.dispose();
    eddies.dispose();
  }
  return { add, draw, follow(road: Drive['road']){course=road;}, hide(){mesh.visible=false;}, dispose };
}

export type Batch = ReturnType<typeof createBatch>;
