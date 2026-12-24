import * as T from 'three';
import type { Area, V3 } from '../game/types';
import type { Loom } from '../game/game';
import { air } from '../look/materials';

const TEETH = 64;
/**
 * The reed: a comb as wide as the city, ringed round the place. It lowers through the fog during the Toll and falls
 * once for every wave of the Beat. Always a flat shade darker than the sky behind it, never closer than the fog.
 */
export class Reed {
  mesh: T.Mesh;
  /** 0 out of sight .. 1 hanging over the horizon. */
  private show = 0;
  private y = 160;
  private v = 0;
  private R = 100;
  private mat: T.ShaderMaterial;

  constructor() {
    const pos: number[] = [],
      deep: number[] = [];
    const quad = (a: number[], b: number[], c: number[], d: number[], k: number) => {
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) deep.push(k);
    };
    // Unit ring; heights are in metres already.
    const at = (t: number, r: number, y: number) => [Math.sin(t) * r, y, Math.cos(t) * r];
    const step = (Math.PI * 2) / TEETH;
    for (let i = 0; i < TEETH; i++) {
      const t0 = i * step,
        t1 = t0 + step;
      // The baulk every tooth is set in: a face, a chamfer under it, a lip above.
      quad(at(t0, 1, 0), at(t1, 1, 0), at(t1, 1, 9), at(t0, 1, 9), 0.88);
      quad(at(t0, 1.025, -4), at(t1, 1.025, -4), at(t1, 1, 0), at(t0, 1, 0), 1.12);
      quad(at(t0, 0.985, 9), at(t1, 0.985, 9), at(t1, 0.985, 11.5), at(t0, 0.985, 11.5), 1.2);
      // One in seven is missing.
      if (i % 7 === 3) continue;
      const w = step * (0.3 + 0.03 * Math.sin(i * 5.1));
      const m = t0 + step / 2;
      quad(at(m - w / 2, 1.01, 9), at(m + w / 2, 1.01, 9), at(m + w / 2, 1.01, 260), at(m - w / 2, 1.01, 260), 0.96 + 0.1 * Math.sin(i * 2.7));
      quad(at(m - w * 0.62, 1.0, 9), at(m - w / 2, 1.0, 9), at(m - w / 2, 1.0, 260), at(m - w * 0.62, 1.0, 260), 1.25);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1));
    this.mat = new T.ShaderMaterial({
      uniforms: { ...air, uShow: { value: 0 } },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float deep; varying float vDeep; varying vec3 vWorld;
        void main(){ vDeep = deep; vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        varying float vDeep; varying vec3 vWorld;
        uniform vec3 uFog, uFogHigh; uniform float uBeat, uShow, uLens;
        void main(){
          float d = distance(vWorld, cameraPosition);
          float up = clamp((vWorld.y - cameraPosition.y) / d * 1.3, 0., 1.);
          vec3 sky = mix(uFog, uFogHigh, up * up);
          vec3 c = sky * mix(.5, .74, up) * vDeep;
          c = mix(c, vec3(dot(c, vec3(.3, .59, .11))) * vec3(.55, .78, .86), uLens * .8);
          c *= 1. - uBeat * .35;
          // Its top is lost in the same fog everything else is.
          float a = uShow * (1. - smoothstep(.25, .72, up));
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    // Behind the world, in front of the sky.
    this.mesh.renderOrder = -1;
  }
  fit(game: Loom, area: Area) {
    if (!this.mesh.parent) game.scene.add(this.mesh);
    const size = area.bounds.getSize(new T.Vector3());
    this.R = Math.min(190, Math.max(85, Math.hypot(size.x, size.z) / 2 + 55));
    area.bounds.getCenter(this.mesh.position);
    this.mesh.scale.set(this.R, 1, this.R);
  }
  /** `want` is how high the bar should hang, metres above the hero; `hard` 1 when it is being thrown down. */
  update(dt: number, visible: boolean, want: number, hard: number, eye: V3) {
    this.show += ((visible ? 1 : 0) - this.show) * (1 - Math.exp(-dt * (visible ? 0.35 : 0.8)));
    if (!visible) want = 170;
    const k = hard ? 900 : visible ? 9 : 0.6,
      c = hard ? 40 : visible ? 5 : 1.6;
    this.v += ((want - this.y) * k - this.v * c) * dt;
    this.y += this.v * dt;
    if (hard && this.y < want) {
      this.y = want;
      this.v *= -0.12;
    }
    this.mesh.visible = this.show > 0.01;
    this.mesh.position.y = eye.y + this.y;
    this.mat.uniforms.uShow.value = this.show;
  }
  hide() {
    this.show = 0;
    this.y = 170;
    this.v = 0;
    this.mesh.visible = false;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.mesh.removeFromParent();
  }
}
