/** Marks on surfaces. Each is a small patch pressed onto what is really there, so it bends over steps and stops at edges. */
import * as T from 'three';
import type { Solids } from '../../game/solids';
import { air, fogPars } from '../air';
import { Easel } from '../easel';

const MAX = 56,
  GRID = 5,
  CELLS = GRID * GRID,
  names = ['splat', 'scorch', 'puddle', 'scuff'] as const;
export type MarkName = (typeof names)[number];
/** Seconds before each has dried up or worn away. */
const lasts: Record<MarkName, number> = { splat: 26, scorch: 60, puddle: 20, scuff: 14 };

/** Four columns, two of each, 48 texels square. Mid grey leaves the wall alone; darker stains it, lighter scrapes it. */
function paintMarks() {
  const e = new Easel(192, 96, 401).clear(),
    lump = e.noise(20),
    fine = e.noise(80),
    r = e.r;
  names.forEach((name, k) => {
    for (let v = 0; v < 2; v++) {
      const legs = Array.from({ length: 9 }, () => ({ a: r() * 6.283, l: 0.5 + r() * 0.5 }));
      e.rect(k * 48, v * 48, 48, 48, (i, x, y) => {
        const dx = (x - 23.5) / 23.5,
          dy = (y - 23.5) / 23.5,
          d = Math.hypot(dx, dy),
          n = lump[i] * 0.9 + fine[i] * 0.4;
        let on: boolean, tone: number;
        if (name === 'splat') {
          let reach = 0.36;
          for (const s of legs) {
            const q = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - s.a), Math.cos(Math.atan2(dy, dx) - s.a)));
            reach = Math.max(reach, s.l * Math.max(0, 1 - q * (3.4 + d * 5)) + 0.12);
          }
          on = d < reach + n * 0.22;
          tone = 0.18 + fine[i] * 0.2 + (d > reach - 0.09 ? 0.12 : 0);
        } else if (name === 'scorch') {
          const s = 1 - d + n * 0.6;
          on = s > 0.12;
          tone = 0.5 - Math.min(0.42, s * 0.62) + fine[i] * 0.16;
        } else if (name === 'puddle') {
          const s = d - lump[i] * 0.55;
          on = s < 0.82;
          // Dark lip, and the sky caught along the near edge of the water.
          tone = s > 0.7 ? 0.2 : s > 0.54 && s < 0.62 && dx + dy < -0.3 ? 0.66 : 0.3;
        } else {
          // Three strokes of a hook, pale where the skin of the stone came off.
          const s = Math.abs((((dx * 0.86 + dy * 0.5) * 3 + 6) % 1) - 0.5);
          on = d < 0.9 && s < 0.17 * (1 - d) + 0.03 && fine[i] > -0.3;
          tone = s < 0.07 ? 0.86 : 0.3;
        }
        if (!on || d > 0.99) return;
        e.solid[i] = 1;
        e.tone[i] = tone;
      });
    }
  });
  return e.done(['#000000', '#808080', '#ffffff'], undefined, 14);
}

export class Marks {
  mesh: T.Mesh;
  private geo = new T.BufferGeometry();
  private map = paintMarks();
  private now = { value: 0 };
  private next = 0;
  private used = 0;

  constructor(scene: T.Scene) {
    const n = MAX * CELLS * 4;
    for (const [name, k] of [
      ['position', 3],
      ['uv', 2],
      ['aTone', 3],
      ['aLife', 2],
    ] as const)
      this.geo.setAttribute(name, new T.BufferAttribute(new Float32Array(n * k), k).setUsage(T.DynamicDrawUsage));
    const index: number[] = [];
    for (let i = 0; i < MAX * CELLS; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    this.geo.setIndex(index);
    this.geo.setDrawRange(0, 0);
    const m = new T.ShaderMaterial({
      uniforms: { ...air, map: { value: this.map }, now: this.now },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      // Twice the product of the mark and what's under it, so marks sit in the wall's own light.
      blending: T.CustomBlending,
      blendSrc: T.DstColorFactor,
      blendDst: T.SrcColorFactor,
      vertexShader: /* glsl */ `
        attribute vec3 aTone; attribute vec2 aLife;
        varying vec2 vUv; varying vec3 vTone; varying vec2 vLife; varying vec3 vWorld;
        void main(){
          vUv = uv; vTone = aTone; vLife = aLife; vWorld = position;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vTone; varying vec2 vLife;
        uniform sampler2D map; uniform float now;
        ${fogPars}
        void main(){
          vec4 t = texture2D(map, vUv);
          float age = (now - vLife.x) / vLife.y;
          // It dries up texel by texel.
          if(t.a < .5 || age >= 1. || airHash(floor(vUv * vec2(192., 96.))) < smoothstep(.55, 1., age)) discard;
          float k = t.r * 4.67; // the sheet is linear by now: .214 is its mid grey
          vec3 c = k < 1. ? mix(vTone * .5, vec3(.5), k) : vec3(.5 + (k - 1.) * .09);
          float f = clamp((distance(vWorld, cameraPosition) - uFogRange.x) / (uFogRange.y - uFogRange.x) * 1.6, 0., 1.);
          gl_FragColor = vec4(mix(c, vec3(.5), f), 1.);
        }`,
    });
    this.mesh = new T.Mesh(this.geo, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.name = 'marks';
    scene.add(this.mesh);
  }
  add(solids: Solids, name: MarkName, at: T.Vector3, normal: T.Vector3, size: number, color: T.Color) {
    const n = normal.clone().normalize(),
      u = new T.Vector3(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize().applyAxisAngle(n, Math.random() * 6.283),
      v = new T.Vector3().crossVectors(n, u),
      down = n.clone().negate(),
      o = new T.Vector3();
    // Feel for the surface under a grid of points; cells that miss are left out.
    const pts: (T.Vector3 | null)[] = [];
    for (let j = 0; j <= GRID; j++)
      for (let i = 0; i <= GRID; i++) {
        o.copy(at)
          .addScaledVector(u, (i / GRID - 0.5) * size)
          .addScaledVector(v, (j / GRID - 0.5) * size)
          .addScaledVector(n, 0.3);
        const h = solids.ray(o, down, 0.75);
        pts.push(h && !h.mover && h.normal.dot(n) > 0.5 ? h.point.clone().addScaledVector(h.normal, 0.012) : null);
      }
    const slot = this.next,
      [p, t, c, l] = ['position', 'uv', 'aTone', 'aLife'].map((k) => this.geo.getAttribute(k) as T.BufferAttribute),
      col = names.indexOf(name),
      row = Math.random() < 0.5 ? 0 : 1,
      long = lasts[name] * (0.8 + Math.random() * 0.4);
    this.next = (this.next + 1) % MAX;
    this.used = Math.max(this.used, slot + 1);
    const wide = GRID + 1;
    for (let j = 0; j < GRID; j++)
      for (let i = 0; i < GRID; i++) {
        const base = (slot * CELLS + j * GRID + i) * 4,
          q = [pts[j * wide + i], pts[j * wide + i + 1], pts[(j + 1) * wide + i + 1], pts[(j + 1) * wide + i]],
          whole = q.every(Boolean);
        for (let k = 0; k < 4; k++) {
          const w = whole ? q[k]! : at,
            s = (i + (k === 1 || k === 2 ? 1 : 0)) / GRID,
            z = (j + (k > 1 ? 1 : 0)) / GRID;
          p.setXYZ(base + k, w.x, w.y, w.z);
          t.setXY(base + k, (col + 0.01 + s * 0.98) / 4, (row + 0.01 + z * 0.98) / 2);
          c.setXYZ(base + k, color.r, color.g, color.b);
          l.setXY(base + k, this.now.value, long);
        }
      }
    for (const x of [p, t, c, l]) {
      x.addUpdateRange(slot * CELLS * 4 * x.itemSize, CELLS * 4 * x.itemSize);
      x.needsUpdate = true;
    }
    this.geo.setDrawRange(0, this.used * CELLS * 6);
  }
  update(dt: number) {
    this.now.value += dt;
    this.mesh.visible = this.used > 0;
  }
  clear() {
    this.used = this.next = 0;
    this.geo.setDrawRange(0, 0);
  }
  dispose() {
    this.geo.dispose();
    this.map.dispose();
    (this.mesh.material as T.Material).dispose();
    this.mesh.removeFromParent();
  }
}
