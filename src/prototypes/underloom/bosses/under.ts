import * as T from 'three';
import type { V3 } from '../game/types';
import type { Fight } from './fight';

const DOWN = new T.Vector3(0, -1, 0);

/** The shadow's own shader, out here so that it can be built before the fight (world/warm.ts). */
export const underMaterial = () =>
  new T.ShaderMaterial({
    uniforms: { uK: { value: 0 } },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -8,
    side: T.DoubleSide,
    vertexShader: 'attribute vec2 flat2; varying vec2 vP; void main(){ vP = flat2; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 vP; uniform float uK;
      void main(){
        float r = length(vP), a = atan(vP.x, vP.y);
        float edge = .95 + .008 * sin(a * 11.);
        float in1 = 1. - smoothstep(edge - .07, edge, r);
        float rim = smoothstep(edge - .02, edge, r) * (1. - smoothstep(edge, edge + .09, r));
        // Never quite shut: folds of the floor go on under it, or it is a hole and not a shadow.
        float k = max(in1 * mix(.76, .9, uK) * mix(.93, 1., r), rim * .22) * min(1., uK * 9.);
        if(k < .01) discard;
        gl_FragColor = vec4(mix(vec3(.5, .4, .7), vec3(.022, .008, .045), in1), k);
        #include <colorspace_fragment>
      }`,
  });

/**
 * What something throws on the floor before it comes down on it: as wide as what it will hit, near black, and with an edge.
 * Dust in the air doesn't lie over it (the shader leaves it out). It follows the ground.
 * What comes through instead of down has a long one, from where it is to where it is going: `set(at, r, k, to)`, and round a bend if it takes one, `by`.
 */
export class Under {
  private n = 20;
  private rows = [0, 0.55, 1.06];
  private spot = new T.BufferAttribute(new Float32Array((1 + this.n * 2) * 3), 3);
  private ray = new T.Vector3();
  private mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  constructor(private game: Fight['game']) {
    const g = new T.BufferGeometry(),
      { n, rows } = this,
      flat: number[] = [0, 0],
      index: number[] = [];
    for (const k of [1, 2]) for (let i = 0; i < n; i++) flat.push(Math.sin((i / n) * Math.PI * 2) * rows[k], Math.cos((i / n) * Math.PI * 2) * rows[k]);
    for (let i = 0; i < n; i++) {
      const [a, b] = [1 + i, 1 + ((i + 1) % n)];
      index.push(0, a, b, a, a + n, b + n, a, b + n, b);
    }
    g.setAttribute('position', this.spot);
    g.setAttribute('flat2', new T.Float32BufferAttribute(flat, 2));
    g.setIndex(index);
    this.mesh = new T.Mesh(g, underMaterial());
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
    game.scene.add(this.mesh);
  }
  /** `k` 0..1: how near it is. */
  set(at: V3, r: number, k: number, to = at, by?: V3) {
    const { n, rows, spot, ray, game } = this,
      y0 = at.y,
      // Half of the round goes to the other end, and the long sides between them are straight.
      way = to === at ? 0 : Math.atan2((by ?? to).x - at.x, (by ?? to).z - at.z),
      on = by ? Math.atan2(to.x - by.x, to.z - by.z) - way : 0,
      // A few steps round a corner don't turn it all the way.
      bent = by ? Math.atan2(Math.sin(on), Math.cos(on)) * Math.min(1, Math.hypot(to.x - by.x, to.z - by.z) / r) : 0,
      half = to === at ? 0 : Math.PI / n;
    for (let j = 0; j < spot.count; j++) {
      const i = (j - 1) % n,
        front = i < n / 4 || i >= (n * 3) / 4,
        // At the bend: the middle, and one point of each long side.
        corner = !!by && (!j || i === n / 4 || i === (n * 3) / 4 - 1),
        a = way + (corner ? bent / 2 + (i < n / 2 ? 1 : -1) * (Math.PI / 2) : (i / n) * Math.PI * 2 + half + (front ? bent : 0)),
        l = r * (j ? rows[j <= n ? 1 : 2] : 0),
        far = !j ? 0.5 : front ? 1 : 0,
        x = (corner ? by.x : at.x + (to.x - at.x) * far) + Math.sin(a) * l,
        z = (corner ? by.z : at.z + (to.z - at.z) * far) + Math.cos(a) * l,
        hit = game.solids.ray(ray.set(x, y0 + 2.4, z), DOWN, 5);
      spot.setXYZ(j, x, (hit && hit.point.y < y0 + 2 ? hit.point.y : y0) + 0.03, z);
    }
    spot.needsUpdate = true;
    this.mesh.material.uniforms.uK.value = k;
    this.mesh.visible = true;
  }
  hide() {
    this.mesh.visible = false;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
