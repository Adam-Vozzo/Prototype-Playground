import * as THREE from 'three';
import type { CarState } from '../core/types';
import { celMaterial, shadowMaterial, shared } from '../paint/materials';
import type { CarLook, CarModel } from './cars';
import { Cat, catPieces, type CatSpot } from './cat';
import { glassMaterial } from './glass';
import { findLamps, lampOn } from './lamps';
import { assemble, geometry, info, type Piece } from './load';
import { PEOPLE, styleOf } from './looks';
import { artSample, Livery } from './liveries';
import { Scarf } from './scarf';
import { Signature } from './signature';

const V = (p: number[], side = 1): THREE.Vector3 => new THREE.Vector3(p[0]! * side, p[1], p[2]);
/** What moves within the car: aBone in its geometry. */
const enum Bone { Body, Lids, Torso, Head, Wheel, Charm, Long, Lamp, Bumper, Scrape, ScrapeB, Lens, Tape, Lid, Cat, Count = Cat + 6 }
/** With 80, 60, 40, 20 and 5 % of its body left: how far gone (0 whole, 1 wrecked) it has to be for each thing you can see from behind. In order: scratched, dented with a broken lamp, bumper hanging and taped up, lamp dead and the boot taped down, sagging. The painted car at the top of the screen (ui/sketch.ts) goes through the same steps, and materials.ts kills the lamp. */
const STEP = { scraped: 0.199, dented: 0.399, hanging: 0.599, open: 0.799, sagging: 0.949 } as const;
const NECK = [0, 0.6, 0.035], HELM = [0, 0.43, -0.44], TILT = 0.38; // as in people.py
const AXIS = new THREE.Vector3(0, -Math.sin(TILT), Math.cos(TILT));
const clamp = (v: number, m: number): number => (v > m ? m : v < -m ? -m : v);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), T = new THREE.Vector3();

/** A car seen close: yours or a rival's. Four draws: everything solid with whoever's driving, glass, wheels, shadow. A rival far off has a fifth: their lamps. */
export class Hero implements CarModel {
  power = 1; cat: CatSpot | null = null;
  readonly root = new THREE.Group();
  readonly points: CarModel['points'];
  private body = new THREE.Group(); scoot = false;
  get inside(): THREE.Object3D { return this.body; } get shelf(): readonly number[] | undefined { return this.i.cat?.[1]; } get tall(): number { return this.i.size[1]!; }
  hop = 1; blink = 0;
  thump(power: number): void { this.pitchV -= power; }
  private mat = celMaterial(); private wmat = celMaterial(true); private gmat = glassMaterial(); private smat = shadowMaterial();
  private bones = Array.from({ length: Bone.Count }, () => new THREE.Matrix4()); private slow: THREE.InstancedMesh; private fast: THREE.InstancedMesh; private at: THREE.InstancedBufferAttribute;
  private i; private made: THREE.BufferGeometry[] = [];
  private pitch = 0; private pitchV = 0; private roll = 0; private rollV = 0; private spin = 0; private lift = 1; private steer = 0; private t = 0;
  private puss: Cat | null = null; private sign: Signature | null = null; private scarf: Scarf | null = null; art: Livery | null = null; private spare: THREE.ShaderMaterial[] = []; private lens: [Float64Array, Float64Array]; private low = 0; private best = 60; private dice = false; private bash = new THREE.Vector4(); private hang = 0; private hangV = 0; private sag = 0; private hurt = 0;
  private lean = 0; private yaw = 0; private nod = 0; private look = 0; private glance = 5; private swingX = 0; private swingZ = 0; private swingXV = 0; private swingZV = 0; private hairX = 0; private hairZ = 0;

  constructor(look: CarLook) {
    const its = styleOf(look.who, look.id), st = info(its.body) ? its : { ...its, body: 'hachi' }, l = { ...st.look, ...look, parts: [...(look.livery && !look.who ? [] : st.look.parts ?? []), ...(look.parts ?? [])] }, i = this.i = info(st.body)!;
    const col = { ...st.colours, paint: l.paint, paint2: l.paint2 ?? l.paint, ...(l.rims && { rim: l.rims, rim2: l.rims, gold: l.rims, paint2w: l.rims }), ...(l.stripe && { stripe: l.stripe }) };
    if (l.parts.includes('cut')) this.low = -0.028; // cut springs
    const own = (g: THREE.BufferGeometry): THREE.BufferGeometry => { this.made.push(g); return g; };
    const who = l.driver === undefined ? (look.who && PEOPLE[look.who] ? look.who : 'you') : l.driver, seat = i.seat!, parts = l.parts.map((p) => (p === 'wing' ? 'gt' : p)); this.dice = parts.includes('dice');
    const pieces: Piece[] = [{ id: st.body, names: ['body', 'one', ...(look.who ? [`sign_${look.who}`] : []), ...parts.filter((p) => p !== 'scarf'), ...(l.crew ? [`crew_${l.crew}`] : [])] }, { id: st.body, names: ['lids'], bone: Bone.Lids },
      { id: st.body, names: ['bumper', 'bumper1', ...parts.map((p) => `${p}.low`)], bone: Bone.Bumper }, { id: st.body, names: ['scrape'], bone: Bone.Scrape }, { id: st.body, names: ['scrapeb'], bone: Bone.ScrapeB }, { id: st.body, names: ['shard'], bone: Bone.Lens }, { id: st.body, names: ['mend', 'crack'], bone: Bone.Tape }, { id: st.body, names: ['ajar'], bone: Bone.Lid },
      { id: 'people', names: [this.dice ? 'dice' : 'charm'], at: this.dice ? i.dice : i.charm, bone: Bone.Charm }, { id: st.body, names: parts.map((p) => `${p}.lamp`), bone: Bone.Lamp }, { id: 'people', names: ['helm'], at: seat, bone: Bone.Wheel }];
    if (who) pieces.push({ id: 'people', names: [`${who}.torso`], at: seat, bone: Bone.Torso }, { id: 'people', names: [`${who}.head`], at: seat, bone: Bone.Head }, { id: 'people', names: [`${who}.long`], at: seat, bone: Bone.Long }, { id: 'people', names: [`${who}.arms`], at: seat, bone: Bone.Torso, blend: [Bone.Wheel, 0, -0.36] });
    const mine = !look.who && look.driver === undefined && !!i.cat; if (mine) { pieces.push(...catPieces(Bone.Cat)); this.puss = new Cat(this.bones, Bone.Cat, i.cat!); } else pieces.push({ id: st.body, names: ['rests'] }); // headrests where the cat would lie
    this.mat.defines.LIMBS = mine ? Bone.Count : Bone.Cat; this.mat.uniforms.uBones = { value: this.bones }; this.mat.uniforms.uBash = { value: this.bash.set(-i.size[0] / 2 - (i.lantern ? 0.17 : 0), i.tail[1]! - 0.06, i.tail[2]! + 0.02, 0) };
    const solid = new THREE.Mesh(own(assemble(pieces, who ? { ...col, ...PEOPLE[who], ...(parts.includes('gloves') && { hand: [0.88, 0.88, 0.85] as const }) } : col)), this.mat); solid.frustumCulled = false; this.body.add(solid); this.lens = findLamps(solid.geometry, this.bash); if (parts.includes('scarf') && i.scarf) { this.scarf = new Scarf(this.mat, i.scarf, solid.geometry); this.body.add(this.scarf.mesh); }
    const glass = new THREE.Mesh(own(geometry(st.body, ['glass'], col)), this.gmat); glass.renderOrder = 5; this.body.add(glass);
    if (l.livery) { this.art = new Livery(l.id, l.livery); this.mat.defines.ART = 1; Object.assign(this.mat.uniforms, this.art.uniforms); }
    if (mine) for (const limbs of [Bone.Count, Bone.Cat]) for (const art of [false, true]) { if (limbs === Bone.Count && art === !!l.livery) continue; const m = celMaterial(); this.spare.push(m); m.defines.LIMBS = limbs; m.uniforms.uBones = { value: this.bones }; m.uniforms.uBash = { value: this.bash }; const q = artSample(m, art); own(q.geometry); this.root.add(q); } // the shaders of every other kind of car, ready before you meet one or change into it
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(16), 4);
    const paint = new THREE.InstancedBufferAttribute(new Float32Array(16).fill(-1), 4); this.wmat.defines.WHEEL = 1;
    const wheels = (n: string): THREE.InstancedMesh => { const g = own(geometry(st.body, [n], col)); g.setAttribute('iAt', this.at); g.setAttribute('iPaint', paint); const m = new THREE.InstancedMesh(g, this.wmat, 4); m.frustumCulled = false; this.root.add(m); return m; };
    this.slow = wheels('wheel'); this.fast = wheels('fast'); this.fast.visible = false;
    const dark = new THREE.Mesh(own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), this.smat); dark.position.set(0, 0.03, (i.axles[0] + i.axles[1]) / 2 + 0.1); dark.scale.set(i.size[0] + 0.7, 1, i.size[2] + 0.7); dark.renderOrder = 1; (this.smat.uniforms.uFeet!.value as THREE.Vector4).set((i.track[0]! + i.track[1]!) / 2, i.axles[0]! - dark.position.z, i.axles[1]! - dark.position.z, 0.11);
    this.root.add(this.body, dark); if (look.who) { this.sign = new Signature(look.who, st.body, i.tail, i.sign?.[look.who]); this.root.add(this.sign.mesh); }
    this.points = {
      tail: [V(i.tail, -1), V(i.tail)], head: [V(i.head, -1), V(i.head)], exhaust: i.exhaust.map((p) => V(p)),
      tyres: [0, 1].flatMap((k) => [-1, 1].map((s) => new THREE.Vector3(s * i.track[k]!, 0, i.axles[k]!))),
    };
    this.glance = 3 + (l.id.length % 5); this.place(); this.pose(1);
  }
  /** Bone `b` turned about a point: `from` as built, `to` where it sits now. `on` is the bone it's fixed to. */
  private turn(b: Bone, x: number, y: number, z: number, fx: number, fy: number, fz: number, on?: Bone, dy = 0, dz = 0): THREE.Matrix4 {
    const m = this.bones[b]!; Q.setFromEuler(E.set(x, y, z, 'YXZ')); m.compose(T.set(fx, fy + dy, fz + dz), Q, S.set(1, 1, 1)).multiply(M.makeTranslation(-fx, -fy, -fz));
    return on === undefined ? m : m.premultiply(this.bones[on]!);
  }
  private pose(hurt: number): void {
    const i = this.i, [x, y, z, wy, wz] = i.seat!;
    if (i.pop) this.turn(Bone.Lids, (this.lift - 1) * i.pop[2], 0, 0, 0, i.pop[0], i.pop[1]);
    this.turn(Bone.Torso, this.nod * 0.35, 0, this.lean, x, y + 0.1, z + 0.05);
    this.turn(Bone.Head, this.nod, this.yaw + this.look, this.lean * 0.45, x + NECK[0]!, y + NECK[1]!, z + NECK[2]!, Bone.Torso);
    this.turn(Bone.Long, this.hairX, 0, this.hairZ, x, y + 0.74, z + 0.1, Bone.Head);
    // Hands go round with the wheel, about the column, wherever this car has it.
    const w = this.bones[Bone.Wheel]!, a = -this.steer * 2.4, hx = x + HELM[0]!, hy = y + HELM[1]!, hz = z + HELM[2]!;
    Q.setFromAxisAngle(AXIS, a); w.compose(T.set(hx, y + wy, z + wz), Q, S.set(1, 1, 1)).multiply(M.makeTranslation(-hx, -hy, -hz));
    const c = this.dice ? i.dice! : i.charm!; this.turn(Bone.Charm, this.swingX, 0, this.swingZ, c[0], c[1], c[2]);
    if (i.lantern) this.turn(Bone.Lamp, this.swingX * 0.7, 0, this.swingZ * 0.7, i.lantern[0], i.lantern[1], i.lantern[2]);
    this.bash.w = hurt < STEP.dented ? 0 : hurt < STEP.hanging ? 0.6 : hurt < STEP.open ? 0.8 : 1;
    const show = (b: Bone, from: number): void => { if (hurt < from) this.bones[b]!.makeScale(0, 0, 0); else this.bones[b]!.identity(); };
    show(Bone.Scrape, STEP.scraped); show(Bone.Lens, STEP.dented); show(Bone.Tape, STEP.hanging); show(Bone.Lid, STEP.open);
    // The bumper lets go at one end and swings from the other.
    if (i.hang) this.turn(Bone.Bumper, 0, -0.5 * this.hang, this.hang, i.hang[0], i.hang[1], i.tail[2]!);
    if (hurt < STEP.scraped) this.bones[Bone.ScrapeB]!.makeScale(0, 0, 0); else this.bones[Bone.ScrapeB]!.copy(this.bones[Bone.Bumper]!);
  }

  private place(): void {
    const i = this.i, a = i.axles;
    for (let k = 0; k < 4; k++) {
      const back = k > 1 ? 1 : 0, side = k % 2 ? 1 : -1;
      // Wheels are drawn facing right: the left pair is turned round, so it spins the other way about its own axle.
      E.set(-this.spin * side + k * 0.7, (side < 0 ? Math.PI : 0) - (back ? 0 : this.steer), 0, 'YXZ'); Q.setFromEuler(E);
      const g = back ? i.grow ?? 1 : 1; T.set(side * (i.track[back]! - (g - 1) * 0.3), i.tyre * g, a[back]!); S.set(i.wide[back]!, g, g); M.compose(T, Q, S);
      this.slow.setMatrixAt(k, M); this.fast.setMatrixAt(k, M);
    }
    this.slow.instanceMatrix.needsUpdate = this.fast.instanceMatrix.needsUpdate = true;
  }

  update(c: CarState & { waiting?: boolean }, dt: number): void {
    const i = this.i, fast = Math.abs(c.vs) > 14, first = this.t === 0; this.t += dt;
    // Springs: a little overshoot, so it settles instead of stopping dead.
    const k = 90, damp = 10.5, h = Math.min(dt, 0.033);
    const wantP = Math.max(-0.045, Math.min(0.05, c.ax * 0.0042)), wantR = Math.max(-0.062, Math.min(0.062, c.ay * 0.0046));
    this.pitchV += ((wantP - this.pitch) * k - this.pitchV * damp) * h; this.pitch += this.pitchV * h;
    this.rollV += ((wantR - this.roll) * k - this.rollV * damp) * h; this.roll += this.rollV * h;
    const buzz = Math.min(1, c.speed / 60) * 0.0016;
    this.body.rotation.set(this.pitch + this.sag * 0.018, 0, this.roll + this.sag * 0.035); this.body.position.y = this.low + (c.heave || 0) + Math.sin(this.t * 31) * buzz + Math.sin(this.t * 17.3) * buzz - Math.abs(this.roll) * 0.12 + this.pitch * i.axles[1] * 0.7 - this.sag * 0.02; // squats about a point near the back axle, so the tail stays off its tyres
    this.steer += (c.steer * 0.42 - this.steer) * Math.min(1, dt * 14);
    // Past walking pace a real wheel is a blur; turn that slowly so the brush marks read instead of strobing.
    this.spin = (this.spin + (fast ? Math.min(9, c.vs * 0.2) : c.vs / i.tyre) * dt) % (Math.PI * 200);
    this.slow.visible = !fast; this.fast.visible = fast;
    this.place();
    this.lift += ((c.waiting && c.flash <= 0 ? 0.45 : 1) - this.lift) * Math.min(1, dt * 12); // half asleep until somebody asks for a race
    // Whoever's driving leans in, looks where the road goes rather than where the nose points, and checks the mirror now and then.
    const ease = (r: number): number => 1 - Math.exp(-r * dt);
    this.lean += (clamp(-c.ay * 0.014, 0.17) - this.lean) * ease(5); this.nod += (clamp(c.ax * 0.011 + (c.boosting ? 0.05 : 0), 0.14) - this.nod) * ease(6);
    this.yaw += (clamp(c.yaw * 0.7 - c.steer * 0.34, 0.55) - this.yaw) * ease(5); this.glance -= dt; if (this.glance < -0.55) this.glance = 6 + ((Math.sin(this.t * 12.9898) * 43758.5453) % 1) * 3;
    this.look += ((this.glance < 0 ? 0.62 : 0) - this.look) * ease(13);
    // Charm: a real pendulum, hardly damped. Hair: the same pull, soaked up.
    const px = clamp(-c.ax * 0.07, 0.6), pz = clamp(-c.ay * 0.075, 0.75) - this.roll;
    this.swingXV += ((px - this.swingX) * 52 - this.swingXV * 1.7 + Math.sin(this.t * 6.1) * buzz * 900) * h; this.swingX += this.swingXV * h; this.swingZV += ((pz - this.swingZ) * 52 - this.swingZV * 1.7 + Math.sin(this.t * 4.7) * buzz * 900) * h; this.swingZ += this.swingZV * h;
    this.hairX += (clamp(px * 0.3, 0.12) - this.hairX) * ease(4); this.hairZ += (pz * 0.5 - this.look * 0.2 - this.hairZ) * ease(4);
    const u = this.mat.uniforms; u.uAt.value.set(c.s, c.d, 0); u.uBrake.value = c.braking ? this.power : 0; u.uLights.value = (c.flash > 0 ? 2 : 1) * this.power; u.uBlink.value = this.blink;
    this.best = Math.max(this.best, c.body); const hurt = this.hurt = u.uHurt.value = Math.max(0, Math.min(1, 1 - c.body / (c.stats?.bodyMax ?? this.best)));
    const down = hurt < STEP.hanging ? 0 : hurt < STEP.sagging ? 0.1 : 0.15; if (first) this.hang = down; this.hangV += ((down - this.hang) * 70 - this.hangV * 4 + (down ? buzz * 260 * Math.sin(this.t * 13.7) - c.ay * 0.05 : 0)) * h; this.hang = Math.max(0, this.hang + this.hangV * h);
    this.sag += ((hurt < STEP.sagging ? 0 : 1) - this.sag) * (first ? 1 : ease(3)); this.pose(hurt); this.scarf?.update(c, dt, this.roll); this.puss?.pose(this.cat, dt, c.ax, c.ay, this.scoot, this.hop);
    this.gmat.uniforms.uAt.value.copy(u.uAt.value); this.sign?.update(this.root.position.distanceTo(shared.uBeamAt.value), c.braking ? 1 : 0);
    for (let n = 0; n < 4; n++) this.at.setXYZW(n, c.s, c.d, 0, 0); this.at.needsUpdate = true; this.body.updateWorldMatrix(true, false); // whatever asks where its lamps and pipes are gets this frame's answer, not the last one's
  }
  lamp(side: 0 | 1, out: THREE.Vector3): number { lampOn(this.lens[side], this.bash.w, out).applyMatrix4(this.body.matrixWorld); return side || this.hurt < STEP.hanging ? 1 : this.hurt < STEP.open ? 0.5 : 0; }
  spot(p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 { return out.copy(p).applyMatrix4(this.body.matrixWorld); }
  dispose(): void { this.art?.dispose(); for (const m of this.spare) m.dispose(); this.sign?.dispose(); this.scarf?.dispose(); for (const g of this.made) g.dispose(); this.slow.dispose(); this.fast.dispose(); this.mat.dispose(); this.wmat.dispose(); this.gmat.dispose(); this.smat.dispose(); }
}
