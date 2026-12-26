/** A shoal of Glims: a dozen lamps with tails, drawn in one go. Each keeps a place in the shoal in its own time; together they point. */
import * as T from 'three';
import type { Rig, RigMaker, V3 } from '../../game/types';
import { air, fogPars, type Skin } from '../../look/materials';
import { Body, clamp, mix } from './kit';

const MODEL = new URL('../../models/Glim.glb', import.meta.url).href;
export const MANY = 13;

/** What the brain may ask of the shoal. */
export interface Shoal extends Rig {
  /** Which way to point, or null to swim about. */
  aim: V3 | null;
  /** 0 all over the place .. 1 one arrow. */
  tight: number;
  /** 0 out .. 1 lit. */
  lit: number;
  /** How many are left. */
  many: number;
}
const vertexShader = /* glsl */ `
  attribute vec3 state; // brightness, stroke, how hard it is swimming
  uniform float uTime;
  varying vec2 vUv; varying vec3 vN; varying vec3 vWorld; varying float vLit, vPaint;
  void main(){
    vec3 p = position;
    // It swims with everything behind its shoulders.
    float back = clamp(.05 - p.z, 0., .3);
    p.x += sin(state.y - back * 14.) * back * back * (2.2 + 5. * state.z);
    vUv = uv; vLit = state.x; vPaint = color.r;
    vec4 w = instanceMatrix * vec4(p, 1.);
    vWorld = w.xyz;
    vN = mat3(instanceMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const fragmentShader = /* glsl */ `
  varying vec2 vUv; varying vec3 vN; varying float vLit, vPaint;
  uniform sampler2D map;
  uniform vec3 uAmbient, uKey, uKeyDir, uTone;
  uniform float uFade, uFlashed;
  ${fogPars}
  void main(){
    vec4 t = texture2D(map, vUv);
    if(t.a < .5) discard;
    if(uFade < 1. && fract(dot(floor(gl_FragCoord.xy), vec2(.5, .25))) > uFade) discard;
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
    vec3 paint = t.rgb * vPaint;
    vec3 c = paint * (uAmbient * (.8 + .3 * n.y) + uKey * smoothstep(-.3, .85, dot(n, uKeyDir))) * mix(.55, 1., vLit);
    // Its own light comes from inside, so the pale glass has most of it and the cap none.
    c += paint * paint * uTone * vLit;
    // It gets through water that nothing else does.
    c = mix(airy(c), c, vLit * .5);
    c = mix(c, vec3(1., .97, .88), step(.3, uFlashed));
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`;

/** The shoal's own material. `own` is what is its animal's: the light on it, its paint and its tone. */
export const glimMaterial = (own: Record<string, T.IUniform>) =>
  new T.ShaderMaterial({ uniforms: { ...air, ...own }, side: T.DoubleSide, vertexColors: true, vertexShader, fragmentShader });

const one = new T.Vector3(1, 1, 1),
  up = new T.Vector3(0, 1, 0),
  a = new T.Vector3(),
  b = new T.Vector3(),
  side = new T.Vector3(),
  m = new T.Matrix4(),
  q = new T.Quaternion();

interface Fish {
  at: V3;
  dir: V3;
  /** Its place in the crowd, and in the arrow: across, up, along. */
  loose: V3;
  row: V3;
  size: number;
  quick: number;
  stroke: number;
  lit: number;
}

const glim: RigMaker = async (seed, size = 1) => {
  const body = await Body.make(MODEL, seed, 4, size),
    { rand } = body,
    node = body.node;
  let source!: T.SkinnedMesh;
  body.root.traverse((o) => o instanceof T.SkinnedMesh && (source = o));
  const skin: Skin = body.skin,
    map = (source.material as T.ShaderMaterial).uniforms.map.value as T.Texture;
  body.root.removeFromParent();
  const geo = source.geometry.clone();
  geo.deleteAttribute('skinIndex');
  geo.deleteAttribute('skinWeight');
  const state = new T.InstancedBufferAttribute(new Float32Array(MANY * 3), 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('state', state);
  const tint = rand();
  const material = glimMaterial({
    uAmbient: skin.uniforms.uAmbient,
    uKey: skin.uniforms.uKey,
    uKeyDir: skin.uniforms.uKeyDir,
    uFade: skin.uniforms.uFade,
    uFlashed: skin.uniforms.uFlash,
    map: { value: map },
    // From candle to dishwater, shoal by shoal.
    uTone: { value: new T.Vector3(1.55, mix(1.02, 1.3, tint), mix(0.42, 0.86, tint)) },
  });
  const mesh = new T.InstancedMesh(geo, material, MANY);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // The matrices are the world's own, whatever the node does.
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.4, 0), 5);
  node.add(mesh);
  const shoal: Fish[] = Array.from({ length: MANY }, (_, i) => {
    // An arrow with some depth to it: the first in front, then in pairs, outwards and back.
    const k = Math.ceil(i / 2),
      s = i % 2 ? 1 : -1;
    return {
      at: new T.Vector3(),
      dir: new T.Vector3(0, 0, 1),
      loose: new T.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(0.5 + 1.1 * rand()).multiply(a.set(1, 0.62, 1)),
      row: new T.Vector3(s * k * 0.27, (rand() - 0.5) * 0.24, 1.15 - k * 0.42),
      size: (0.86 + 0.4 * rand()) * (size ?? 1),
      quick: 0.75 + 0.5 * rand(),
      stroke: rand() * 6.3,
      lit: 1,
    };
  });
  const mouth = new T.Object3D(),
    eye = new T.Object3D();
  mouth.position.set(0, 0.45, 0.6);
  eye.position.set(0, 0.45, 0.3);
  node.add(mouth, eye);
  let placed = false;

  const rig: Shoal = {
    node,
    skin,
    mouth,
    eye,
    size: { radius: 0.5, height: 0.9, length: 2.4 },
    aim: null,
    tight: 0,
    lit: 1,
    many: MANY,
    update(s) {
      const { dt, time } = s,
        dead = s.dead || s.act === 'dead',
        tight = dead ? 0 : rig.tight,
        front = b.set(Math.sin(s.yaw), 0, Math.cos(s.yaw));
      if (rig.aim) front.lerp(rig.aim, tight).normalize();
      side.crossVectors(up, front).normalize();
      const rush = clamp(s.vel.length() / 4);
      mesh.count = rig.many;
      shoal.forEach((f, i) => {
        const t = time * 0.5 * f.quick + i * 2.1;
        // Round and round its own place, unless there is something to point at.
        a.copy(f.loose);
        a.x += 0.35 * Math.sin(t * 1.3);
        a.y += 0.22 * Math.sin(t * 0.9 + 1);
        a.z += 0.35 * Math.cos(t);
        const x = mix(a.x, f.row.x, tight),
          y = mix(a.y, f.row.y, tight),
          z = mix(a.z, f.row.z, tight);
        a.copy(s.pos).addScaledVector(side, x).addScaledVector(front, z);
        a.y += 0.45 + y;
        if (dead) a.y = f.at.y - dt * 0.4;
        if (!placed || f.at.distanceToSquared(a) > 60) f.at.copy(a);
        a.sub(f.at);
        const far = a.length();
        f.at.addScaledVector(a, 1 - Math.exp(-dt * (1.1 + 2.6 * tight + 2.5 * rush) * f.quick));
        // Nose where it is going; when they point, where they point.
        if (far > 1e-3) a.divideScalar(far);
        a.lerp(front, clamp(tight * 1.4 + (far < 0.25 ? 0.6 : 0.15)));
        if (dead) a.set(0.2, -1, 0.1);
        a.y *= dead ? 1 : 0.6;
        f.dir.lerp(a, 1 - Math.exp(-dt * (4 + 8 * tight))).normalize();
        f.stroke += dt * (5 + 13 * clamp(far * 0.7 + rush));
        const flick = 0.9 + 0.1 * Math.sin(time * 3.1 * f.quick + i);
        f.lit += ((dead ? 0 : rig.lit) - f.lit) * (1 - Math.exp(-dt * 4 * f.quick));
        m.lookAt(f.dir, a.set(0, 0, 0), up);
        q.setFromRotationMatrix(m);
        m.compose(f.at, q, a.copy(one).multiplyScalar(f.size * (placed ? 1 : 1)));
        mesh.setMatrixAt(i, m);
        state.setXYZ(i, f.lit * flick, f.stroke, clamp(0.25 + far * 0.5 + rush));
      });
      placed = true;
      mesh.instanceMatrix.needsUpdate = true;
      state.needsUpdate = true;
    },
    flash: (v) => skin.flash(v),
    dispose() {
      mesh.dispose();
      geo.dispose();
      material.dispose();
      body.dispose();
    },
  };
  return rig;
};
export default glim;
