/**
 * A light somebody carries: it lights what it passes, has a halo, gutters a little, and goes out. For animals whose rig has a `lamp`
 * (where the flame is) and a `flame()` (how the glass looks). It goes where the rig goes, also when its owner is stunned, held or dead.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import type { Rig, V3 } from '../game/types';
import { Glows } from '../look/glow';
import type { Lamp } from '../look/light';
import type { Creature } from './creature';
import { clamp } from './society';

export interface LampRig extends Rig {
  /** Where the flame is. */
  lamp: T.Object3D;
  /** How the glass looks: 0 out .. 1 lit, and 0..1 red. */
  flame(on: number, red: number): void;
}
export class Lantern {
  readonly lamp: Lamp;
  /** What its owner wants: 0 out .. 1 full, and how red. Eased. */
  want = 1;
  red = 0;
  /** How quickly it follows, per second. */
  haste = 6;
  /** What others have left of it: moths sit on lamps. */
  smothered = 1;
  private c: Creature;
  private on = 0;
  private tinge = 0;
  private last = 0;
  private halo = new Glows();
  private at = new T.Vector3();
  private power: number;
  private plain: T.Color;
  private tone = new T.Color();

  constructor(c: Creature, opts: { color: number; radius: number; power: number; halo: number }) {
    this.c = c;
    this.power = opts.power;
    this.plain = new T.Color(opts.color);
    const { light } = c.game as Loom,
      rig = c.rig as LampRig;
    this.lamp = Object.assign(light.lamp(c.pos, opts.color, opts.radius, opts.power), { live: true, on: 0 });
    this.halo.add(c.pos, opts.color, opts.halo, 0, 0.1);
    this.halo.show(c.node);
    const { update } = rig;
    rig.update = (s) => {
      update(s);
      this.step(s.dt, s.time);
    };
    // Its room has gone to sleep, and the light with it.
    const offstage = c.offstage.bind(c);
    c.offstage = () => {
      offstage();
      this.lamp.on = this.last = this.on = 0;
    };
  }
  /** 0..1 as it burns now. */
  get lit() {
    return this.on * this.smothered;
  }
  get pos(): V3 {
    return this.lamp.at;
  }
  private step(dt: number, time: number) {
    const rig = this.c.rig as LampRig,
      { lamp } = this;
    rig.lamp.updateWorldMatrix(true, false);
    lamp.at.setFromMatrixPosition(rig.lamp.matrixWorld);
    if (this.last > 0.02 && lamp.on !== this.last) this.smothered = clamp((this.smothered * lamp.on) / this.last, 0.05, 1);
    const k = 1 - Math.exp(-dt * this.haste);
    this.on += (this.want - this.on) * k;
    if (Math.abs(this.want - this.on) < 0.01) this.on = this.want;
    this.tinge += (this.red - this.tinge) * k;
    lamp.on = this.last = this.on * this.smothered;
    lamp.power = this.power * (1 + 0.05 * Math.sin(time * 9.1 + this.c.id) + 0.04 * Math.sin(time * 23.7));
    lamp.color.copy(this.plain).lerp(this.tone.setRGB(1, 0.13, 0.05), this.tinge);
    rig.flame(this.last, this.tinge);
    const g = this.halo.mesh.geometry,
      at = g.getAttribute('aAt') as T.InstancedBufferAttribute,
      ink = g.getAttribute('aInk') as T.InstancedBufferAttribute;
    at.setXYZ(0, lamp.at.x, lamp.at.y, lamp.at.z);
    ink.setXYZW(0, lamp.color.r, lamp.color.g, lamp.color.b, this.last * 0.9);
    at.needsUpdate = ink.needsUpdate = true;
  }
  /** The strongest light on its owner that isn't its own: 0 none .. 1 full in the face. Walls count. */
  others(at: V3 = this.at.copy(this.c.pos).setY(this.c.pos.y + this.c.height * 0.55)) {
    let most = 0;
    for (const s of this.c.around.lights) {
      if (s.at === this.lamp.at) continue;
      const d = s.at.distanceTo(at);
      if (d >= s.radius) continue;
      const k = Math.min(1, s.power) * (1 - d / s.radius) ** 0.8;
      if (k > most && this.c.game.solids.sight(s.at, at)) most = k;
    }
    return most;
  }
  dispose() {
    const { light } = this.c.game as Loom,
      i = light.lamps.indexOf(this.lamp);
    if (i >= 0) light.lamps.splice(i, 1);
    this.halo.mesh.removeFromParent();
    this.halo.mesh.geometry.dispose();
    this.halo.mesh.material.dispose();
  }
}
