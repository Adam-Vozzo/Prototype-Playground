/** One pool of small bright things: star dust, foil flecks and gold sparks. One draw call. */
import { BufferAttribute, BufferGeometry, Color, CustomBlending, DynamicDrawUsage, OneFactor, OneMinusSrcAlphaFactor, Points, ShaderMaterial } from 'three';

const MAX = 320;
export const DUST = 0, FLECK = 1, SPARK = 2;

export interface Mote { x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; life: number; kind: number; color?: Color; drag?: number; gravity?: number }

export function createMotes() {
  const pos = new BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(DynamicDrawUsage);
  const col = new BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(DynamicDrawUsage);
  const data = new BufferAttribute(new Float32Array(MAX * 4), 4).setUsage(DynamicDrawUsage); // size, alpha, kind, spin
  const vel = new Float32Array(MAX * 3), life = new Float32Array(MAX), full = new Float32Array(MAX), drag = new Float32Array(MAX), grav = new Float32Array(MAX), spin = new Float32Array(MAX);
  const g = new BufferGeometry();
  g.setAttribute('position', pos);
  g.setAttribute('aC', col);
  g.setAttribute('aD', data);
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    uniforms: { uScale: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec3 aC; attribute vec4 aD; uniform float uScale; varying vec3 vC; varying vec4 vD;
      void main(){ vC = aC; vD = aD; vec4 v = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*v; gl_PointSize = max(1.5, aD.x*uScale/-v.z); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC; varying vec4 vD;
      void main(){
        vec2 p = gl_PointCoord*2.-1.;
        if(vD.z>.5 && vD.z<1.5){
          // A fleck of foil, tumbling: a sliver that flashes when it faces the lamp.
          float s = sin(vD.w), c = cos(vD.w); p = mat2(c,-s,s,c)*p; float w = abs(sin(vD.w*1.7+1.))*.62+.08;
          float a = smoothstep(.08,.0,max(abs(p.x)-.72+.3*p.y*p.y, abs(p.y)-w*(1.-.35*p.x)));
          float gl = pow(abs(sin(vD.w*1.7+1.)),6.);
          a *= vD.y; gl_FragColor = vec4(vC*(.55+1.15*gl)*a, a);
        } else {
          float r = length(p), a = vD.z<.5 ? pow(max(1.-r,0.),2.2) : smoothstep(.35,.12,r)+.6*smoothstep(.09,.0,min(abs(p.x),abs(p.y)))*smoothstep(1.,.0,r);
          gl_FragColor = vec4(vC*a*vD.y, 0.);
        }
      }`,
  });
  const points = new Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 20;
  let next = 0, alive = 0;
  const gold = new Color(1, 0.78, 0.42);
  return {
    points,
    set scale(v: number) { mat.uniforms.uScale.value = v; },
    add(m: Mote) {
      const i = next;
      next = (next + 1) % MAX;
      pos.setXYZ(i, m.x, m.y, m.z);
      vel.set([m.vx, m.vy, m.vz], i * 3);
      const c = m.color ?? gold;
      col.setXYZ(i, c.r, c.g, c.b);
      data.setXYZW(i, m.size, 1, m.kind, Math.random() * 6);
      life[i] = full[i] = m.life;
      drag[i] = m.drag ?? 1.6;
      grav[i] = m.gravity ?? 0;
      spin[i] = (Math.random() - 0.5) * 16;
      col.needsUpdate = true;
      alive = Math.max(alive, 1);
    },
    update(dt: number) {
      if (!alive) { points.visible = false; return; }
      let n = 0;
      for (let i = 0; i < MAX; i++) {
        if (life[i] <= 0) { if (data.getY(i) !== 0) data.setY(i, 0); continue; }
        n++;
        life[i] -= dt;
        const k = Math.exp(-drag[i] * dt), j = i * 3;
        vel[j] *= k; vel[j + 1] = vel[j + 1] * k - grav[i] * dt; vel[j + 2] *= k;
        pos.setXYZ(i, pos.getX(i) + vel[j] * dt, pos.getY(i) + vel[j + 1] * dt, pos.getZ(i) + vel[j + 2] * dt);
        const t = Math.max(0, life[i] / full[i]);
        data.setY(i, Math.min(1, t / 0.7));
        data.setW(i, data.getW(i) + spin[i] * dt);
      }
      alive = n;
      points.visible = true;
      pos.needsUpdate = data.needsUpdate = true;
    },
    clear() { life.fill(0); },
    dispose() { g.dispose(); mat.dispose(); },
  };
}
export type Motes = ReturnType<typeof createMotes>;
