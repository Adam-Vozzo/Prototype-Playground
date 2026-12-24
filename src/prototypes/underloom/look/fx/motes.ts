/** Lint in the air: a box of it goes round with the camera, drifting on the GPU. During the Beat it comes down like rain. */
import * as T from 'three';
import type { Palette } from '../../game/types';
import { air, calm, fogPars } from '../air';
import { random } from '../noise';
import { frame, sprites } from './sprites';

const COUNT = 230,
  WIDE = 24,
  TALL = 13;
export class Motes {
  mesh: T.Mesh;
  private geo = new T.InstancedBufferGeometry();
  private u = {
    ...air,
    map: { value: sprites() },
    /** How far everything has drifted and fallen so far. */
    uRun: { value: new T.Vector3() },
    uTone: { value: new T.Color() },
    uLong: { value: 0 },
  };
  constructor(scene: T.Scene) {
    const g = this.geo,
      r = random(73),
      at = new Float32Array(COUNT * 4),
      uv = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i++) {
      at.set([r(), r(), r(), r()], i * 4);
      uv.set(r() < 0.4 ? frame('lint', (r() * 8) | 0) : frame('dash', 5 + ((r() * 3) | 0)), i * 4);
    }
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setAttribute('aAt', new T.InstancedBufferAttribute(at, 4));
    g.setAttribute('aUv', new T.InstancedBufferAttribute(uv, 4));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.instanceCount = calm ? COUNT / 2 : COUNT;
    const m = new T.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */ `
        attribute vec4 aAt, aUv;
        varying vec2 vUv, vAt; varying vec3 vWorld; varying float vShade;
        uniform vec3 uRun; uniform float uTime, uLong;
        const vec3 box = vec3(${WIDE}., ${TALL}., ${WIDE}.);
        void main(){
          // Everyone falls the same way at the same speed, so the box can wrap without a jump.
          vec3 p = aAt.xyz * box + uRun;
          p.x += sin(uTime * .5 + aAt.w * 40.) * .5; p.y += sin(uTime * .37 + aAt.x * 50.) * .3;
          p = mod(p - cameraPosition + box * .5, box) - box * .5;
          float near = length(p), s = (.055 + .1 * aAt.w * aAt.w) * smoothstep(1., 4.5, near) * smoothstep(12., 9., near);
          vAt = uv; vUv = aUv.xy + uv * aUv.zw; vShade = .7 + .5 * aAt.y;
          vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          float a = (uTime * (aAt.x - .5) * 1.6 + aAt.z * 6.28) * (1. - uLong), sn = sin(a), cs = cos(a);
          vec2 q = mat2(cs, sn, -sn, cs) * position.xy * vec2(1. - uLong * .55, 1. + uLong * 7.);
          vWorld = cameraPosition + p + (right * q.x + mix(up, vec3(0., 1., 0.), uLong) * q.y) * s;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv, vAt; varying float vShade;
        uniform sampler2D map; uniform vec3 uTone; uniform float uLong;
        ${fogPars}
        void main(){
          // A pinch of fluff that drifts, or in the Beat a needle of dust with its point down.
          if(uLong > .4 ? abs(vAt.x - .5) > .2 * vAt.y : texture2D(map, vUv).a < .5) discard;
          gl_FragColor = vec4(airy(uTone * vShade), 1.);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'motes';
    scene.add(this.mesh);
  }
  set(p: Palette) {
    this.u.uTone.value.setHex(p.cloud).lerp(new T.Color(p.sun), 0.35);
  }
  update(dt: number) {
    const beat = air.uBeat.value,
      run = this.u.uRun.value;
    run.x = (run.x + dt * 0.16) % WIDE;
    run.z = (run.z + dt * 0.09) % WIDE;
    run.y = (run.y - dt * (0.05 + beat * beat * (calm ? 1.5 : 9))) % TALL;
    this.u.uLong.value += (Math.min(1, beat * 1.3) - this.u.uLong.value) * Math.min(1, dt * 4);
  }
  dispose() {
    this.geo.dispose();
    (this.mesh.material as T.Material).dispose();
    this.mesh.removeFromParent();
  }
}
