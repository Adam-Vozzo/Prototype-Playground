/** The red balls, and the small gold suns they become. */
import { AdditiveBlending, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3, type IUniform } from 'three';
import { COMMON } from './glsl';
import { dress } from './kit';
import { mat, U } from './materials';
import type { Orb, OrbSpec } from './types';

const ball = dress(new SphereGeometry(1, 40, 28), '#ffffff');

export class LiveOrb implements Orb {
  readonly id: string;
  readonly pos: Vector3;
  readonly r: number;
  readonly mesh: Mesh;
  readonly spec: OrbSpec;
  found: boolean;
  /** 0–1: how close your shadow is to it. */
  heat = 0;
  hold = 0;
  /** Seconds since it was touched, or -1. */
  age = -1;
  private u: Record<string, IUniform>;
  constructor(spec: OrbSpec, found: boolean) {
    this.spec = spec;
    this.id = spec.id;
    this.r = spec.r ?? 0.75;
    this.pos = new Vector3(spec.x, spec.y, spec.z);
    this.found = found;
    this.u = { uHeat: { value: 0 }, uGold: { value: 0 } };
    this.mesh = new Mesh(
      ball,
      mat({
        head: 'uniform float uHeat,uGold;',
        uniforms: this.u,
        fragment: `gloss=.35;
          vec3 red=vec3(.80,.035,.012),gold=vec3(1.,.55,.10);
          alb=mix(red,gold,uGold);
          emi=mix(red*(.62+.95*uHeat*(.75+.25*sin(uTime*9.))),gold*1.6,uGold);
          emi+=red*.5*pow(1.-max(dot(normalize(uCam-P),N),0.),2.5);`,
      }),
    );
    this.mesh.scale.setScalar(this.r);
    this.mesh.position.copy(this.pos);
    this.mesh.visible = !found;
  }
  get visible() {
    return this.mesh.visible;
  }
  set visible(v: boolean) {
    this.mesh.visible = v && (!this.found || this.age >= 0);
  }
  update(dt: number, time: number) {
    // The player has no height for the first frame after a jump; don't let that stick.
    if (!Number.isFinite(this.heat)) this.heat = 0;
    this.u.uHeat.value += (this.heat - this.u.uHeat.value) * Math.min(1, dt * 8);
    if (this.age >= 0) {
      this.age += dt;
      const a = this.age;
      this.u.uGold.value = Math.min(1, a / 0.7);
      const rise = Math.max(0, a - 0.5);
      this.mesh.position.set(this.pos.x, this.pos.y + rise * rise * 3.4, this.pos.z);
      this.mesh.scale.setScalar(this.r * (1 + 0.5 * Math.exp(-a * 5) * Math.sin(a * 22) + Math.min(1.4, rise * 0.5)));
      if (a > 4.4) {
        this.mesh.visible = false;
        this.age = -1;
      }
    } else {
      this.mesh.position.set(this.pos.x, this.pos.y + Math.sin(time * 0.9 + this.pos.x) * 0.06, this.pos.z);
      this.mesh.scale.setScalar(this.r * (1 + 0.06 * this.u.uHeat.value * Math.sin(time * 14)));
    }
  }
  dispose() {
    (this.mesh.material as ShaderMaterial).dispose();
  }
}

export interface Suns {
  mesh: Mesh;
  set(at: { x: number; y: number; z: number; born: number }[]): void;
  dispose(): void;
}
/** Found moments hang over their places in every day, seen through any distance. */
export function createSuns(): Suns {
  const g = new InstancedBufferGeometry();
  const quad = new PlaneGeometry(2, 2);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  const at = new InstancedBufferAttribute(new Float32Array(16 * 4), 4);
  g.setAttribute('at', at);
  g.instanceCount = 0;
  const m = new ShaderMaterial({
    glslVersion: '300 es',
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `in vec4 at;out vec2 q;out float k;${COMMON}
      void main(){q=position.xy;vec3 b=bend(at.xyz);float d=distance(b,uCam);k=smoothstep(at.w,at.w+1.6,uTime);
      float s=11.+d*.02;vec4 v=viewMatrix*vec4(b,1.);v.xy+=q*s*k;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `in vec2 q;in float k;out vec4 o;${COMMON}
      void main(){float r=length(q);float core=1.-smoothstep(.115,.13,r);float ringg=1.-smoothstep(.008,.016,abs(r-.21));float halo=exp(-r*5.)*(1.-smoothstep(.7,1.,r));
      o=vec4((vec3(1.,.72,.26)*core+vec3(1.,.6,.2)*ringg*.55+vec3(1.,.45,.12)*halo*.42)*k,1.);}`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  mesh.userData.noShadow = true;
  return {
    mesh,
    set(list) {
      list.slice(0, 16).forEach((s, i) => at.setXYZW(i, s.x, s.y, s.z, s.born));
      at.needsUpdate = true;
      g.instanceCount = Math.min(16, list.length);
      mesh.visible = list.length > 0;
    },
    dispose() {
      g.dispose();
      quad.dispose();
      m.dispose();
    },
  };
}
