import * as THREE from 'three';
import type { CarState } from '../core/types';
import { celMaterial, shadowMaterial } from '../paint/materials';
import type { CarLook, CarModel } from './cars';
import { glassMaterial } from './glass';
import { geometry, info } from './load';
import { styleOf } from './looks';

const V = (p: number[], side = 1): THREE.Vector3 => new THREE.Vector3(p[0]! * side, p[1], p[2]);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), T = new THREE.Vector3();

/** A car seen close: yours or a rival's. Six draws at most: body, glass, wheels, shadow, lamp lids if they pop up, tape once it's been knocked about. */
export class Hero implements CarModel {
  readonly root = new THREE.Group();
  readonly points: CarModel['points'];
  private body = new THREE.Group();
  private mat = celMaterial(); private wmat = celMaterial(true); private gmat = glassMaterial(); private smat = shadowMaterial();
  private lids: THREE.Mesh | null = null; private slow: THREE.InstancedMesh; private fast: THREE.InstancedMesh; private at: THREE.InstancedBufferAttribute;
  private i; private made: THREE.BufferGeometry[] = [];
  private pitch = 0; private pitchV = 0; private roll = 0; private rollV = 0; private spin = 0; private lift = 1; private steer = 0; private t = 0;
  private low = 0; private best = 60; private tape: THREE.Mesh | null = null;

  constructor(look: CarLook) {
    const st = styleOf(look.who, look.id), l = { ...st.look, ...look }, i = this.i = info(st.body)!;
    const col = { ...st.colours, paint: l.paint, paint2: l.paint2 ?? l.paint, ...(l.rims && { rim: l.rims, rim2: l.rims, gold: l.rims, paint2w: l.rims }), ...(l.stripe && { stripe: l.stripe }) };
    if (l.parts?.includes('cut')) this.low = -0.028; // cut springs
    const own = (g: THREE.BufferGeometry): THREE.BufferGeometry => { this.made.push(g); return g; };
    this.body.add(new THREE.Mesh(own(geometry(st.body, ['body', 'one', ...(l.parts ?? []).map((p) => (p === 'wing' ? 'gt' : p)), ...(l.crew ? [`crew_${l.crew}`] : [])], col)), this.mat));
    const glass = new THREE.Mesh(own(geometry(st.body, ['glass'], col)), this.gmat); glass.renderOrder = 5; this.body.add(glass);
    if (i.groups.lids) { this.lids = new THREE.Mesh(own(this.hinged(geometry(st.body, ['lids'], col))), this.mat); this.lids.position.set(0, i.pop![0], i.pop![1]); this.body.add(this.lids); }
    if (i.groups.speedtape && !l.parts?.includes('speedtape')) { this.tape = new THREE.Mesh(own(geometry(st.body, ['speedtape'], col)), this.mat); this.tape.visible = false; this.body.add(this.tape); }
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(16), 4);
    const paint = new THREE.InstancedBufferAttribute(new Float32Array(16).fill(-1), 4); this.wmat.defines.WHEEL = 1;
    const wheels = (n: string): THREE.InstancedMesh => { const g = own(geometry(st.body, [n], col)); g.setAttribute('iAt', this.at); g.setAttribute('iPaint', paint); const m = new THREE.InstancedMesh(g, this.wmat, 4); m.frustumCulled = false; this.root.add(m); return m; };
    this.slow = wheels('wheel'); this.fast = wheels('fast'); this.fast.visible = false;
    const dark = new THREE.Mesh(own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), this.smat); dark.position.set(0, 0.03, (i.axles[0] + i.axles[1]) / 2 + 0.1); dark.scale.set(i.size[0] + 0.7, 1, i.size[2] + 0.7); dark.renderOrder = 1;
    this.root.add(this.body, dark);
    this.points = {
      tail: [V(i.tail, -1), V(i.tail)], head: [V(i.head, -1), V(i.head)], exhaust: i.exhaust.map((p) => V(p)),
      tyres: [0, 1].flatMap((k) => [-1, 1].map((s) => new THREE.Vector3(s * i.track[k]!, 0, i.axles[k]!))),
    };
    this.place();
  }
  /** Move the lids so they turn about their hinge. */
  private hinged(g: THREE.BufferGeometry): THREE.BufferGeometry { return g.translate(0, -this.i.pop![0], -this.i.pop![1]); }

  private place(): void {
    const i = this.i, a = i.axles;
    for (let k = 0; k < 4; k++) {
      const back = k > 1 ? 1 : 0, side = k % 2 ? 1 : -1;
      // Wheels are drawn facing right: the left pair is turned round, so it spins the other way about its own axle.
      E.set(-this.spin * side + k * 0.7, (side < 0 ? Math.PI : 0) - (back ? 0 : this.steer), 0, 'YXZ'); Q.setFromEuler(E);
      T.set(side * i.track[back]!, i.tyre, a[back]!); S.set(i.wide[back]!, 1, 1); M.compose(T, Q, S);
      this.slow.setMatrixAt(k, M); this.fast.setMatrixAt(k, M);
    }
    this.slow.instanceMatrix.needsUpdate = this.fast.instanceMatrix.needsUpdate = true;
  }

  update(c: CarState & { waiting?: boolean }, dt: number): void {
    const i = this.i, fast = Math.abs(c.vs) > 14; this.t += dt;
    // Springs: a little overshoot, so it settles instead of stopping dead.
    const k = 90, damp = 10.5, h = Math.min(dt, 0.033);
    const wantP = Math.max(-0.045, Math.min(0.05, c.ax * 0.0042)), wantR = Math.max(-0.062, Math.min(0.062, c.ay * 0.0046));
    this.pitchV += ((wantP - this.pitch) * k - this.pitchV * damp) * h; this.pitch += this.pitchV * h;
    this.rollV += ((wantR - this.roll) * k - this.rollV * damp) * h; this.roll += this.rollV * h;
    const buzz = Math.min(1, c.speed / 60) * 0.0016;
    this.body.rotation.set(this.pitch, 0, this.roll); this.body.position.y = this.low + (c.heave || 0) + Math.sin(this.t * 31) * buzz + Math.sin(this.t * 17.3) * buzz - Math.abs(this.roll) * 0.12;
    this.steer += (c.steer * 0.42 - this.steer) * Math.min(1, dt * 14);
    // Past walking pace a real wheel is a blur; turn that slowly so the brush marks read instead of strobing.
    this.spin = (this.spin + (fast ? Math.min(9, c.vs * 0.2) : c.vs / i.tyre) * dt) % (Math.PI * 200);
    this.slow.visible = !fast; this.fast.visible = fast;
    this.place();
    if (this.lids) { const to = c.waiting && c.flash <= 0 ? 0.45 : 1; // half asleep until somebody asks for a race
      this.lift += (to - this.lift) * Math.min(1, dt * 12); this.lids.rotation.x = (this.lift - 1) * i.pop![2]; }
    const u = this.mat.uniforms; u.uAt.value.set(c.s, c.d, 0); u.uBrake.value = c.braking ? 1 : 0; u.uLights.value = c.flash > 0 ? 2 : 1;
    this.best = Math.max(this.best, c.body); const hurt = u.uHurt.value = Math.max(0, Math.min(1, 1 - c.body / this.best)); if (this.tape) this.tape.visible = hurt > 0.45;
    this.gmat.uniforms.uAt.value.copy(u.uAt.value);
    for (let n = 0; n < 4; n++) this.at.setXYZW(n, c.s, c.d, 0, 0); this.at.needsUpdate = true;
  }
  dispose(): void { for (const g of this.made) g.dispose(); this.slow.dispose(); this.fast.dispose(); this.mat.dispose(); this.wmat.dispose(); this.gmat.dispose(); this.smat.dispose(); }
}
