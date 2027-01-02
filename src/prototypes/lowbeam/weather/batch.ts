import * as T from 'three';
import type { Drive } from '../drive.ts';
import { headLight } from '../road.ts';
import { models } from '../chassis.ts';
import { damp, randomStream, smooth } from '../route.ts';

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
varying vec3 kindSeed;
${headLight}
// The three close fixtures are the same ones that light the bodywork.
// In particular, a lamp over a flyover must not pulse through the deck.
uniform vec3 bulbs[3];
uniform vec3 flux[3];
// The approaching lamps are in world space, in their own lane frame.
uniform vec4 meet, facing;
vec3 streetLight(vec3 p) {
  vec3 sum = vec3(0.);
  for (int i = 0; i < 3; i++) {
    vec3 offset = bulbs[i] - p;
    float d2 = dot(offset, offset);
    sum += flux[i] * ((1. - smoothstep(90., 530., d2)) / (28. + d2));
  }
  return sum / (1. + .28 * max(sum.r, max(sum.g, sum.b)));
}
float oncoming(vec3 p) {
  if (meet.w <= 0.) return 0.;
  vec3 rel = p - meet.xyz;
  float f = dot(rel, facing.xyz);
  vec3 side = normalize(vec3(-facing.z, 0., facing.x));
  float x = abs(dot(side, rel)) - facing.w;
  float h = dot(rel, cross(side, facing.xyz)) + .018 * f;
  float z = max(0., f);
  vec2 delta = vec2(x, h) / (vec2(.37, .26) + z * vec2(.215, .096));
  return meet.w * smoothstep(-.23, .32, f) * (1. - smoothstep(2., 14., f))
    / (1. + dot(delta, delta));
}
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
  float shutter = mix(.0013, .0065, motion) * (.76 + .45 * seed);
  float width = max(pixel * .86, origin.w);
  float reach = width + min(.5 * speed * shutter, .008 * depth);
  float strength = light.z * smoothstep(.65, 2.25, depth);
  if (kind < .5) {
    width = min(origin.w, depth * .039);
    reach = width * (1.12 + .66 * seed) + min(.45 * speed * shutter, depth * .018);
  } else if (kind < 1.5) {
    width = max(width, (.86 + .35 * seed) * pixel);
    strength *= min(1., 7. / depth) * (.47 + 1.83 * seed * seed * seed * seed);
  } else if (kind < 2.5) {
    width = max(width, (1.1 + .65 * seed) * pixel);
    reach = width + min(speed * shutter * (.47 + .26 * seed), .014 * depth);
  } else {
    // A close drop streaks across the lens. Spread its light over the
    // exposure instead of turning it into a solid, constant-length dash.
    float extent = .55 * speed * shutter;
    float limit = depth * mix(.0024, .016, motion) * (.71 + .47 * seed);
    width = max(width, (.86 + .29 * seed) * pixel);
    reach = width + extent * limit / (limit + .68 * extent);
    strength *= smoothstep(1.5, 3.8, depth) * (1. - smoothstep(17., 28., depth));
    strength *= (.54 + .46 * motion) * sqrt(min(1., 3.4 * width / reach));
  }
  view.xy += axis * position.y * reach + vec2(axis.y, -axis.x) * position.x * width;
  gl_Position = projectionMatrix * view;
  uvLocal = position.xy;
  kindSeed = vec3(kind, seed, light.x);
  if (kind == 2.) {
    tint = vec4(5.6, .81 + 1.53 * seed, .08 + .32 * seed, strength);
  } else {
    vec3 street = streetLight(origin.xyz);
    vec3 stop = light.y * vec3(1., .042, .011);
    vec3 head = beam(origin.xyz);
    vec3 incoming = vec3(1., .91, .74) * oncoming(origin.xyz);
    vec3 radiance = vec3(.049,.071,.11) + street * .145 + stop * .38 + head * .25 + incoming * .52;
    if (kind > 2.5) {
      radiance = vec3(.048,.076,.11) + street * .35 + .66 * head + incoming * 1.35;
    }
    tint = vec4(radiance, strength);
  }
}`;

const fragmentShader = /* glsl */`
uniform sampler2D eddies;
varying vec2 uvLocal;
varying vec4 tint;
varying vec3 kindSeed;
void main() {
  float kind = kindSeed.x, seed = kindSeed.y;
  vec2 q = uvLocal;
  float a = tint.a;
  if (kind < .5) {
    // One low, widening tendril. The coarse part curls during flight,
    // leaving the smaller breaks attached to the same parcel of water.
    float age = kindSeed.z;
    vec2 uv = q * vec2(.16, .065) + vec2(seed, seed * 13.);
    float curl = texture2D(eddies, uv + vec2(.016, -.033) * age).r - .5;
    float grain = texture2D(eddies, uv * 3.7).r;
    q.x = q.x * (1.16 - .23 * q.y) + .42 * curl * (.32 + age);
    float rim = max(0., 1. - dot(q,q));
    a *= rim * rim * max(0., .94 + 1.78 * curl + .88 * (grain - .5));
  } else {
    float x = max(0., 1. - abs(q.x) * (1.07 - .17 * q.y));
    a *= x * (1. - q.y * q.y) * (.82 + .18 * q.y);
  }
  // Premultiplied linear light. Only the suspended water appreciably
  // attenuates the background. Sparks feed the existing HDR bloom.
  gl_FragColor = vec4(tint.rgb * a, kind < .5 ? .72 * a : 0.);
}`;

export function createBatch(scene: T.Scene, capacity: number) {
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
  const fixtures = scene.children.filter((n): n is T.PointLight => n instanceof T.PointLight && n.distance > 10);
  const bulbs = Array.from({length: 3}, () => new T.Vector3());
  const flux = bulbs.map(() => new T.Color(0));
  const meet = new T.Vector4(0, 0, 0, 0), facing = new T.Vector4();
  const uniforms = {
    bulbs: {value: bulbs}, flux: {value: flux}, meet: {value: meet}, facing: {value: facing},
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

  let count = 0;
  function add(kind: number, point: T.Vector3, velocity: T.Vector3, radius: number,
    opacity: number, seed: number, stop = 0, age = 0) {
    if (opacity < .0005 || count >= capacity) return;
    const i = count++ * stride;
    point.toArray(data, i);
    data[i+3] = radius;
    velocity.toArray(data, i+4);
    data[i+7] = kind;
    data[i+8] = age;
    data[i+9] = stop;
    data[i+10] = opacity;
    data[i+11] = seed;
  }

  let camera: T.PerspectiveCamera | undefined;
  let acquired = false;
  function draw(d: Drive, elapsed: number, cam: T.PerspectiveCamera, motion: number, park: boolean) {
    if (cam !== camera) {
      if (acquired) camera?.layers.disable(layer);
      camera = cam;
      acquired = !cam.layers.isEnabled(layer);
      cam.layers.enable(layer);
    }
    mesh.visible = count > 0;
    geometry.instanceCount = count;
    const {lampPos, lampDir, lampSide, high, eyeVelocity} = uniforms;
    const road = d.road, frame = road.frame(d.s);
    const dir = road.tangent(d.s, lampDir.value);
    const forward = Math.sqrt(Math.max(0, d.speed * d.speed - d.lateral * d.lateral));
    eyeVelocity.value.copy(dir).multiplyScalar(park ? 0 : d.freeway ? d.roadSpeed : Math.sign(d.signedSpeed) * forward)
      .addScaledVector(frame.r, park ? 0 : d.lateral);
    // Match the three road renderers' placement and high-beam envelopes.
    const short = d.car === 2;
    const nose = d.freeway ? models[d.car].nose - .35 : d.rally ? (short ? 1.44 : 1.81) : (short ? 1.548 : 1.68);
    dir.applyAxisAngle(frame.u, d.yaw * (d.freeway ? 1 : d.rally ? .76 : .68));
    road.at(d.s, d.x, d.rally ? .675 : short ? .566 : .64, lampPos.value).addScaledVector(dir, nose);
    lampSide.value.crossVectors(dir, frame.u).normalize();
    high.value = d.freeway || d.rally ? smooth((d.speed - 21) / 27)
      : damp(high.value, d.speed > 41 ? 1 : 0, 3, elapsed);
    uniforms.motion.value = motion;
    if (count) {
      for (let i = 0; i < bulbs.length && i < fixtures.length; i++) {
        const lamp = fixtures[i];
        bulbs[i].copy(lamp.position);
        flux[i].copy(lamp.color).multiplyScalar(lamp.visible ? lamp.intensity : 0);
      }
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
  return { add, draw, meet, facing, hide(){mesh.visible=false;}, dispose };
}

export type Batch = ReturnType<typeof createBatch>;
