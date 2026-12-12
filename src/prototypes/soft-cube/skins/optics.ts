import { ejecta } from './ejecta';
import * as THREE from 'three';
import { denseRoundedBox } from './soft';
import type { SkinContext, Skin } from './types';

const common = /* glsl */ `
uniform vec3 bounds;
uniform float clockT;
uniform int opticalTier;
uniform vec4 strikes[3]; // local point and age, so a wave travels with a spinning cube
uniform vec3 strengths;
varying vec3 localP, worldP, worldN;
float sq(float v) { return v*v; }
`;

// A studio map in world space. The panel, pale floor and dark opening stay
// stationary as the viewer moves. Thin grazing strips give metals a sharp edge.
const studio = /* glsl */ `
vec3 studio(vec3 ray) {
  vec3 sideSign = mix(vec3(-1.),vec3(1.),step(vec3(0.),ray));
  vec3 t = (bounds-sideSign*worldP)/max(abs(ray),vec3(.0001));
  float d = min(t.x,min(t.y,t.z));
  vec3 p = (worldP+ray*d)/bounds;
  float panel = 1.-smoothstep(.48,.54,max(abs(p.x),abs(p.z)));
  float side = 1.-smoothstep(.025,.23,1.-abs(p.x));
  float opening = smoothstep(.87,1.,p.z);
  vec3 room = mix(vec3(.24,.195,.17),vec3(.8,.86,.93),.5+.5*p.y);
  room *= 1.-.6*side-.18*smoothstep(.72,1.,-p.z);
  room += vec3(5.,4.8,4.4)*smoothstep(.94,1.,p.y)*panel;
  room = mix(room,vec3(.017,.025,.045),opening);
  room += vec3(.73,.84,1.)*opening*(1.-smoothstep(.015,.06,abs(abs(p.x)-.8)));
  return room;
}
`;

export function opticalSkin(ctx: SkinContext, kind: 'MERCURY' | 'PRISM' | 'OPAL', color: number, shader: string): Skin {
  const { size, radius, quality, half } = ctx;
  const mercury = kind === 'MERCURY';
  const prism = kind === 'PRISM';
  const geometry = denseRoundedBox(size, radius, mercury ? [30,44,56][quality] : prism ? 8 : 24);
  const strikes = Array.from({length:3}, () => new THREE.Vector4(0,0,0,8));
  const strengths = new THREE.Vector3();
  const uniforms = {
    opticalTier: {value:quality}, bounds: { value: half }, clockT: {value: 0}, strikes: { value: strikes },
    strengths: { value: strengths }, cameraLocal: {value:new THREE.Vector3()},
  };
  const material = new THREE.ShaderMaterial({
    uniforms, defines: { [kind]: 1 },
    vertexShader: common + /* glsl */ `
    void main() {
      localP = position;
      vec3 p = position;
      vec3 n = normal;
      #ifdef MERCURY
        vec3 w = p*7. + vec3(.6,-.85,1.1)*clockT;
        float h = .014*dot(sin(w),cos(w.yzx));
        vec3 slope = .098*(cos(w)*cos(w.yzx)-sin(w)*sin(w.zxy));
        for(int i=0;i<3;i++){
          vec3 delta = p-strikes[i].xyz;
          float r = max(length(delta),.001);
          float phase = r-1.8*strikes[i].w;
          float a = strengths[i]*.037*exp(-5.*phase*phase);
          h -= a*cos(phase*24.);
          slope += a*(24.*sin(24.*phase)+10.*phase*cos(24.*phase))*delta/r;
        }
        p += n*h;
        n = normalize(n - slope + n*dot(slope,n));
      #endif
      #ifndef MERCURY
        for(int i=0;i<3;i++) {
          vec3 delta=p-strikes[i].xyz;
          float radius=length(delta);
          float front=radius-strikes[i].w*1.65;
          float burst=strengths[i]*exp(-front*front*32.);
          #ifdef PRISM
            p-=normal*burst*.082;
          #else
            p+=normal*burst*(.045*sin(20.*front)-.022);
          #endif
        }
      #endif
      worldP = (modelMatrix*vec4(p,1.)).xyz;
      #ifdef MERCURY
        // A displaced liquid bead spreads sideways as the wall flattens it.
        vec3 spill=max(abs(worldP)-bounds+.002,0.);
        vec3 radial=worldP-modelMatrix[3].xyz;
        worldP+=radial*(spill.yzx+spill.zxy)*1.2;
      #endif
      worldP = clamp(worldP,-bounds+.002,bounds-.002);
      worldN = transpose(mat3(viewMatrix))*normalMatrix*n;
      gl_Position = projectionMatrix*viewMatrix*vec4(worldP,1.);
    }`,
    fragmentShader: common + studio + /* glsl */ `
    uniform vec3 cameraLocal;
    `+shader+/* glsl */ `
    void main(){
      vec3 V = normalize(cameraPosition-worldP);
      vec3 N = normalize(worldN);
      gl_FragColor = vec4(shade(N,V),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const object = new THREE.Mesh(geometry,material);
  const inv = new THREE.Matrix4();
  const debris = ejecta(ctx, kind);
  let slot = 0;
  const glow = !mercury && !prism ? new THREE.Vector3() : undefined;
  return {
    object, glow, color: new THREE.Color(color), shadow: mercury ? 1 : prism ? .51 : .76,
    caustic: prism ? .65 : 0,
    update(frame){
      debris.update(frame);
      const {body, dt, eye, reducedMotion, quality} = frame;
      uniforms.opticalTier.value=quality;
      uniforms.cameraLocal.value.copy(eye).applyMatrix4(inv.copy(body.matrix).invert());
      if (!reducedMotion) uniforms.clockT.value += dt;
      for(let i=0;i<3;i++){
        strikes[i].w = Math.min(8,strikes[i].w+dt);
        strengths.setComponent(i,strengths.getComponent(i)*Math.exp(-dt*(mercury ? 2 : prism ? 3 : 1.6)));
      }
      for(const hit of body.hits){
        if (hit.speed < .55) continue;
        const {x,y,z} = hit.localPoint;
        strikes[slot].set(x,y,z,0);
        strengths.setComponent(slot,Math.min(1,hit.speed*.28)*(reducedMotion ? .42 : 1));
        slot = (slot+1)%3;
      }
      if (glow) {
        const fire = Math.max(strengths.x,strengths.y,strengths.z);
        glow.set(.21,.095,.16).multiplyScalar(reducedMotion ? 0 : fire);
      }
    },
    resize: debris.reset,
    dispose(){
      debris.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
