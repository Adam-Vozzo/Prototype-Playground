/**
 * Everything that joins two rooms. A door belongs to neither: it hangs in the plane their boxes share and lives as long as either of
 * them does. It opens only onto a room that is whole, and it never closes on anybody: while something stands in the opening it goes
 * up again, and it is not solid until it is shut and the opening is clear.
 *
 * The looks are plain on purpose. `Shutter`, `Door.tie`, `Door.fit` and `Car` each build their parts in one place; change those and nothing else.
 */
import * as T from 'three';
import { Mason, type Coat, type P } from '../areas/mason';
import type { Loom } from '../game/game';
import type { Mover } from '../game/solids';
import { thing } from '../game/registry';
import { seal, sealFor } from '../sim/goods/seals';
import type { Entity, SoundLoop, V3 } from '../game/types';
import type { Lamp } from '../look/light';
import type { Skin } from '../look/materials';
import { laid } from '../look/paint';
import { HIGH, WIDE, yawOf, type Face } from './atlas';
import { Fall } from './fall';
import { met, readNeed } from './need';
import { heads, stitches } from './plan/stitches';
import type { Site } from './room';
import type { World } from './stream';
import type { DoorPlan } from './types';

const reed: Coat = { tex: 'plank', tint: 0xb9a16c, cell: 9, solid: false },
  cord: Coat = { tex: 'rope', tint: 0x6e5a3c, cell: 9, solid: false },
  red: Coat = { tex: 'rope', tint: 0xb23a2e, cell: 9, solid: false },
  plank: Coat = { tex: 'plank', tint: 0x8a7050, cell: 9, solid: 'wood' },
  iron: Coat = { tex: 'iron', tint: 0x6a6056, cell: 9, solid: 'metal' };
/** Where the plank texture has its joints, of 128: a slat is one board of it, laid across. */
const JOINTS = [0, 15, 28, 45, 59, 71, 87, 100, 115, 128];
const v = new T.Vector3(),
  q = new T.Vector3(),
  back = new T.Matrix4();
type Part = { node: T.Group; skin: Skin };
const scrap = (p: Part) => {
  p.node.removeFromParent();
  for (const o of p.node.children) (o as T.Mesh).geometry.dispose();
  p.skin.dispose();
};

/** One side of a door: x along the sill, y up, z out of the room it belongs to. For a hatch: x east, y along the opening from its near edge, z out. */
function frameOf(at: readonly number[], face: Face, high: number): T.Matrix4 {
  const m = new T.Matrix4();
  if (face === 'up') return m.makeRotationX(-Math.PI / 2).setPosition(at[0], at[1], at[2] + high / 2);
  if (face === 'down') return m.makeRotationX(Math.PI / 2).setPosition(at[0], at[1], at[2] - high / 2);
  return m.makeRotationY(yawOf(face)).setPosition(at[0], at[1], at[2]);
}
const flat = (f: Face) => f === 'up' || f === 'down';

/** Slats on two cords, each lapped over the next so that nothing shows between them. The bottom one goes up first and gathers the others on its way. */
class Shutter {
  /** 0 shut .. 1 out of sight in the lintel. */
  open = 0;
  want = 0;
  /** Can't open yet though somebody wants it to: it shivers. */
  stuck = false;
  /** Nothing hangs there: it opens before anybody can see it, and neither shows nor sounds. */
  bare = false;
  /** Thin laths with air between them, as at a hoist: one sees what is behind. */
  laths = false;
  readonly frame: T.Matrix4;
  readonly back: T.Matrix4;
  readonly wide: number;
  readonly high: number;
  readonly mid = new T.Vector3();
  private game: Loom;
  private part: Part;
  private solid: Mover;
  private cords: T.Object3D | null;
  /** The face somebody can lift the bar from: -1 towards the room `frame` looks out of, 1 away from it. 0: nobody can lift it by hand. */
  private readonly hand: -1 | 0 | 1;
  /**
   * Across a shutter that won't open, so that one sees that from where one stands: on both its faces, or if somebody can lift it, on theirs. The other
   * shows what holds the irons, and that is the wrong end of it. Made when it is first needed.
   */
  private bar: Part | null = null;
  /** It lies across. When it no longer does it falls: `fell` is for how long. */
  barred = false;
  private fell = 9;
  private pos: T.BufferAttribute;
  private rest: Float32Array;
  private slats: number;
  private drawn = -1;
  private thin = false;
  private t = 0;

  constructor(game: Loom, world: World, frame: T.Matrix4, wide: number, high: number, hand: -1 | 0 | 1 = 0) {
    this.game = game;
    this.hand = hand;
    this.frame = frame;
    this.back = frame.clone().invert();
    this.wide = wide;
    this.high = high;
    const m = new Mason(game.solids, game.light),
      n = (this.slats = Math.max(4, Math.round(high / 0.24))),
      tall = high / n;
    this.part = m.part(() => {
      const x = wide / 2 + 0.005,
        long = wide / laid('plank');
      for (let i = 0; i < n; i++) {
        const [y0, y1] = [i * tall, Math.min(high, (i + 1) * tall + 0.03)],
          j = (i * 4) % 9,
          [u0, u1] = [(JOINTS[j] + 2) / 128, (JOINTS[j + 1] - 1) / 128],
          v0 = i * 0.37,
          coat = { ...reed, tint: [0xb9a16c, 0xa98f5c, 0xc2ab78][(i * 7) % 3] },
          grain: [number, number][] = [[u0, v0], [u0, v0 + long], [u1, v0 + long], [u1, v0]];
        // Its foot stands proud of the slat below on the one face, its head on the other.
        const face = (a: P, b: P, c: P, d: P) => m.quad(a, b, c, d, coat, grain);
        face([-x, y0, 0.05], [x, y0, 0.05], [x, y1, 0.014], [-x, y1, 0.014]);
        face([x, y0, -0.014], [-x, y0, -0.014], [-x, y1, -0.05], [x, y1, -0.05]);
        const edge = { ...reed, tint: 0x4e4026 };
        m.quad([-x, y0, -0.014], [x, y0, -0.014], [x, y0, 0.05], [-x, y0, 0.05], edge);
        m.quad([-x, y1, 0.014], [x, y1, 0.014], [x, y1, -0.05], [-x, y1, -0.05], edge);
      }
      for (const s of [-1, 1]) m.box(s * wide * 0.32, 0, 0.06, 0.035, high, 0.035, cord);
    });
    // It never thins out for the camera: a shut door has to look shut.
    this.part.skin.uniforms.uThin.value = 0;
    const wall = m.part(() => m.clip(0, 0, 0, wide, high, 0.16, 'metal'), true);
    this.solid = wall.mover!;
    world.fixed.add(this.solid);
    for (const o of [this.part.node, wall.node]) {
      frame.decompose(o.position, o.quaternion, o.scale);
      game.scene.add(o);
    }
    wall.node.visible = false;
    this.solid.tick(1 / 60);
    // Two cloths, so two meshes: the slats are the one with more corners.
    const meshes = this.part.node.children as T.Mesh[],
      corners = (o: T.Mesh) => o.geometry.getAttribute('position').count,
      most = meshes.reduce((a, b) => (corners(b) > corners(a) ? b : a));
    this.cords = meshes.find((o) => o !== most) ?? null;
    this.pos = most.geometry.getAttribute('position') as T.BufferAttribute;
    this.rest = (this.pos.array as Float32Array).slice();
    most.geometry.computeBoundingSphere();
    this.mid.set(0, high * 0.55, 0).applyMatrix4(frame);
  }
  /** Metres from a point to the opening. */
  distance(p: V3) {
    v.copy(p).applyMatrix4(this.back);
    return Math.hypot(Math.max(0, Math.abs(v.x) - this.wide / 2), Math.max(0, v.y - this.high, -v.y - 1), v.z);
  }
  /** Would it come down on this? */
  private under(e: Entity) {
    // Both ends of it: it may be lying across the sill, or hanging from above.
    for (const h of [0, e.height]) {
      v.copy(e.pos).setY(e.pos.y + h).applyMatrix4(this.back);
      if (Math.abs(v.x) < this.wide / 2 + e.radius && v.y > -e.height - 0.3 && v.y < this.high + 0.2 && Math.abs(v.z) < e.radius + 0.35) return true;
    }
    return false;
  }
  private blocked() {
    return this.game.things.all.some((e) => !e.gone && (e.radius < 1.4 || e.tags.has('creature')) && this.under(e));
  }
  get shut() {
    return this.solid.solid;
  }
  update(dt: number, seen: boolean) {
    const was = this.open,
      { sound, light } = this.game;
    this.t += dt;
    if (!this.want && was && this.blocked()) this.open = Math.min(1, was + dt * 3);
    else this.open = this.want ? Math.min(1, was + dt * 2.6) : Math.max(0, was - dt * 2);
    if (!was && this.open) {
      this.solid.solid = false;
      if (seen && !this.bare) sound.play('door.shutter-up', this.mid);
    }
    if (was && !this.open) {
      if (this.blocked()) this.open = 0.01;
      else {
        this.solid.solid = true;
        if (seen && !this.bare) sound.play('door.shutter-down', this.mid);
      }
    }
    const { node, skin } = this.part;
    this.hang(dt, seen);
    node.visible = seen && !this.bare && this.open < 0.999;
    if (!node.visible) return;
    skin.light(light, this.mid, dt);
    node.position.setFromMatrixPosition(this.frame);
    if (this.stuck && !this.open) node.translateX(Math.sin(this.t * 41) * 0.012);
    if (this.drawn !== this.open || this.thin !== this.laths) this.draw();
  }
  /** The bar: there while it is barred, and when that is over it drops off. */
  private hang(dt: number, seen: boolean) {
    if (this.barred && !this.bar) {
      const m = new Mason(this.game.solids, this.game.light),
        k = this.wide / 2 - 0.03,
        // Where somebody can reach it, on a gate too; and there it is stouter.
        y = Math.min(this.high * 0.42, 1.7),
        g = Math.min(1.8, Math.max(1, this.wide / 4));
      this.bar = m.part(() => {
        for (const s of [-1, 1]) {
          if (s === -this.hand) {
            // Through the slats, and riveted over a plate: two to an iron, and nothing to take hold of.
            for (const x of [-0.72, 0.72])
              for (const q of [-0.19 * g, 0.19 * g]) {
                m.box(x * k, q - 0.12 * g, s * 0.058, 0.24 * g, 0.24 * g, 0.03, { tex: 'iron', tint: 0x4a423a, cell: 9, solid: false });
                m.bar([x * k, q, s * 0.07], [x * k, q, s * 0.1], 0.078 * g, { tex: 'iron', tint: 0xc89c5c, cell: 9, solid: false }, 8, 0.07 * g);
                m.bar([x * k, q, s * 0.1], [x * k, q, s * 0.125], 0.07 * g, { tex: 'iron', tint: 0xe0b878, cell: 9, solid: false }, 8, 0.036 * g);
              }
            continue;
          }
          const box = (x: number, w: number, h: number, z: number, d: number, tint: number) => m.box(x, (-h * g) / 2, s * z, w, h * g, d, { tex: 'iron', tint, cell: 9, solid: false });
          box(0, k * 2, 0.34, 0.13, 0.11, 0x3a3330);
          box(0, k * 2 - 0.02, 0.05, 0.19, 0.02, 0xb08a52);
          // The irons it lies in, and the plate somebody would have to have the key for.
          for (const x of [-0.72, 0.72]) box(x * k, 0.16, 0.56, 0.14, 0.16, 0xb08a52);
        }
      });
      this.bar.skin.uniforms.uThin.value = 0;
      this.bar.node.userData.y = y;
      this.game.scene.add(this.bar.node);
    }
    if (!this.bar) return;
    this.fell = this.barred ? 0 : this.fell + dt;
    const { node, skin } = this.bar,
      t = this.fell;
    node.visible = seen && t < 0.55 && (this.barred || this.open < 0.999);
    if (!node.visible) return;
    this.frame.decompose(node.position, node.quaternion, node.scale);
    node.translateY(Math.max(0.1, node.userData.y - 5 * t * t));
    node.rotateZ(Math.min(0.5, t * 1.6));
    skin.light(this.game.light, this.mid, dt);
  }
  /** Straight to one end or the other, unseen. */
  snap(open: number) {
    this.open = this.want = open;
    this.solid.solid = !open;
  }
  private draw() {
    const { pos, rest, slats, high } = this,
      ease = this.open * this.open * (3 - 2 * this.open),
      each = pos.count / slats,
      a = pos.array as Float32Array,
      lift = ease * high,
      k = this.laths ? 0.4 : 1;
    this.drawn = this.open;
    this.thin = this.laths;
    for (let i = 0; i < slats; i++) {
      const up = Math.max(0, lift + i * 0.03 * ease - (i * high) / slats);
      const foot = (i * high) / slats;
      for (let j = i * each; j < (i + 1) * each; j++) a[j * 3 + 1] = foot + (rest[j * 3 + 1] - foot) * k + up;
    }
    pos.needsUpdate = true;
    if (this.cords) {
      this.cords.scale.y = Math.max(0.001, 1 - ease);
      this.cords.position.y = lift;
    }
  }
  dispose() {
    const { solids } = this.game;
    solids.movers = solids.movers.filter((m) => m !== this.solid);
    this.solid.node.removeFromParent();
    scrap(this.part);
    if (this.bar) scrap(this.bar);
  }
}

/** What stands in the way of going through from one side. */
export type Bar = 'latched' | 'sealed' | 'locked' | 'held' | null;

/** Seals that somebody has to open, by pulling the thread, ringing or melting them. The others give when what holds them has happened. */
// Only the Lens and a hand on the shutter give the answer. The map keeps its visual clue.
const releases: Record<string, string> = {
  '#arrived': 'reach Selvage', '#carder': 'stop the Carder', '#dowager': 'get past the Dowager',
  '#dyer': 'free the fire from Master Murrey', '#finisher': 'stop Mr Snell', '#kite': 'get past the Old Kite',
  '#left': 'cut both ropes on the Left Treadle', '#right': 'open the vent on the Right Treadle',
  '#provost': 'free the Provost’s strings', '#pumps': 'start the pumps at the Woad Vat',
  '#reader': 'get the last card from the Reader', '#row': 'let go of the stitch in the Core',
  '#snarl': 'untie the Snarl', '#tinea': 'get past Tinea', '#treadler': 'free the Last Pedal',
  '#tuned': 'hush all four voices in the Tuning Room', '#proof-bell': 'ring the bell',
  'proof-key': 'bring the Vault Key', bias: 'take the feather from the nest', tacking: 'use a pin from Tacking',
  unpick: 'pull the red thread with Unpick', toll: 'ring Small Toll', wick: 'melt the wax with Lampwick',
};
const hands = ['unpick', 'toll', 'wick'];
export const byHand = (d: DoorPlan) => d.kind === 'seal' && hands.some((id) => String(d.needs ?? '').includes(id));
/** A drop that comes out somewhere else altogether. */
export const long = (d: DoorPlan) => d.kind === 'drop' && !!d.at && !!d.atB && Math.hypot(d.at[0] - d.atB[0], d.at[1] - d.atB[1], d.at[2] - d.atB[2]) > 12;
export const airy = (d: DoorPlan) => d.kind === 'arch' || (d.kind === 'drop' && !long(d));

export class Door {
  readonly plan: DoorPlan;
  readonly id: string;
  /** Its two ends. `frame` looks out of that room. */
  readonly ends: { room: string; frame: T.Matrix4; face: Face }[];
  /** A moving threshold can be absent even while its room is awake. */
  hidden = false;
  /** Local machinery can hold a released shutter down without changing its key or the save. */
  interlock?: () => boolean;
  shutters: Shutter[] = [];
  car: Car | null = null;
  /** The way down, when the other end is far away. */
  fall: Fall | null = null;
  /** One of its rooms has no place in the world yet, so it stays shut. */
  readonly dead: boolean;
  private world: World;
  private game: Loom;
  private seal: (Part & { t: number }) | null = null;
  /** The sides of a hole that goes through more than the two rooms' own floor and ceiling. */
  private shaft: Part | null = null;
  private told = 0;

  constructor(world: World, plan: DoorPlan) {
    this.world = world;
    const game = (this.game = world.game);
    this.plan = plan;
    this.id = plan.id;
    const wide = plan.wide ?? WIDE,
      high = plan.high ?? HIGH;
    this.ends = [plan.a, plan.b].map((room) => {
      const s = world.atlas.sill(plan, room)!;
      return { room, face: s.face, frame: frameOf(s.at, s.face, high) };
    });
    this.dead = this.ends.some((e) => !world.stands(e.room)) || (plan.kind === 'lift' && !(plan.atB && plan.faceB));
    if (plan.kind === 'lift') {
      for (const e of this.ends) this.shutters.push(new Shutter(game, world, e.frame, wide, high));
      if (!this.dead) this.car = new Car(world, this, wide, high);
    } else this.shutters.push(new Shutter(game, world, this.ends[0].frame, wide, high, plan.kind !== 'latch' ? 0 : plan.from === plan.a ? -1 : 1));
    if (plan.kind === 'seal' && !byHand(plan) && !game.save.doors[plan.id]) this.tie(wide, high);
    if (long(plan)) this.fall = new Fall(world, this);
    else if (plan.kind === 'drop' && plan.at && plan.atB && !plan.outline) this.line(plan.at, plan.atB, wide, high);
  }
  /** Boards round what lies between two rooms that do not touch. */
  private line(from: readonly number[], to: readonly number[], wide: number, high: number) {
    const m = new Mason(this.game.solids, this.game.light),
      deep = from[1] - to[1],
      part = m.part(() => {
        // Behind the edges the two rooms cut for themselves, so no two faces lie in one plane.
        for (const s of [-1, 1]) {
          m.box(s * (wide / 2 + 0.13), -deep - 0.1, 0, 0.2, deep + 0.2, high + 0.5, plank);
          m.box(0, -deep - 0.1, s * (high / 2 + 0.13), wide + 0.1, deep + 0.2, 0.2, plank);
        }
      }, true);
    part.node.position.set(from[0], from[1], from[2]);
    part.skin.uniforms.uThin.value = 0;
    this.world.fixed.add(part.mover!);
    this.game.scene.add(part.node);
    part.mover!.tick(1 / 60);
    this.shaft = part;
  }
  /** Red thread across it, and a knot, on both sides. */
  private tie(wide: number, high: number) {
    const m = new Mason(this.game.solids, this.game.light),
      w = wide / 2 - 0.05,
      part = m.part(() => {
        for (const z of [-0.1, 0.14]) {
          m.bar([-w, 0.2, z], [w, high - 0.2, z], 0.035, red, 5);
          m.bar([w, 0.2, z], [-w, high - 0.2, z], 0.035, red, 5);
          m.bar([-w, high / 2, z], [w, high / 2, z], 0.035, red, 5);
          m.lathe(0, high / 2 - 0.16, z, [[0, 0.05], [0.08, 0.17], [0.24, 0.17], [0.32, 0.05]], 7, red);
        }
      });
    this.ends[0].frame.decompose(part.node.position, part.node.quaternion, part.node.scale);
    this.game.scene.add(part.node);
    this.seal = { ...part, t: 0 };
  }
  other = (room: string) => (room === this.plan.a ? this.plan.b : this.plan.a);
  /** An opening rather than a door: whoever is on one side can see the other. */
  get airy() {
    return airy(this.plan);
  }
  /** A drop with a shape of its own is no window: above it the room asks for the one below with `r.show`, below it there is a picture. But not halfway down. */
  veiled(eye: V3) {
    if (this.plan.kind !== 'drop' || !this.plan.outline) return false;
    const [a, b] = this.ends.map((e) => e.frame.elements[13]);
    return eye.y > a + 1 || eye.y < b - 1;
  }
  /** Is this in the opening, in front of it or on the way between its two ends? `pad`: how far beside it still counts. */
  spans(p: V3, pad: number) {
    const [a, b] = this.ends,
      { wide, high } = this.shutters[0],
      between = v.setFromMatrixPosition(a.frame).distanceTo(q.setFromMatrixPosition(b.frame));
    return this.ends.some(({ frame }) => {
      v.copy(p).applyMatrix4(back.copy(frame).invert());
      return Math.abs(v.x) < wide / 2 + pad && v.y > -pad && v.y < high + pad && v.z > -pad - 1 && v.z < between + pad + 1;
    });
  }
  /** Can anything be seen or go through it now? */
  get ajar() {
    if (this.fall) return this.fall.on;
    return this.plan.kind !== 'lift' && (this.shutters[0].open > 0 || this.shutters[0].want > 0);
  }
  /** Wide enough for an animal in a hurry. */
  get clear() {
    return this.plan.kind !== 'lift' && this.shutters[0].open > 0.8;
  }
  barred(room: string): Bar {
    const { plan, game, world } = this;
    if (world.sites.get(plan.a)?.held || world.sites.get(plan.b)?.held) return 'held';
    if (game.save.doors[plan.id]) return null;
    if (plan.kind === 'seal') return 'sealed';
    if (plan.kind === 'arch') return null;
    // A stitch is something the room asks of you on the way here. A key or an event is something only the door can ask.
    const need = room === plan.a ? plan.needs : (plan.back ?? (plan.kind === 'drop' ? undefined : plan.needs));
    // The bar can be under load even on the side that lifts it.
    if (plan.kind === 'latch') return room === plan.from && !met(need, (t) => game.player.has(t)) ? 'locked' : 'latched';
    // A two-way carrier may need a stitch at the catch itself. A climb to a lift (the Vent) only asks on the way up.
    const carrier = plan.kind === 'lift' && plan.back === undefined;
    return met(need, (term) => (!carrier && term in stitches) || game.player.has(term)) ? null : 'locked';
  }
  private unlatch() {
    if (this.game.save.doors[this.id]) return;
    this.game.save.doors[this.id] = 1;
    this.game.persist();
  }
  private instruction(room: string) {
    const bar = this.barred(room), d = this.plan;
    if (!bar) return 'Step up to the door to open it.';
    if (bar === 'held') return 'Finish the fight first.';
    if (bar === 'latched') return room === d.from ? 'Walk up to the lever to lift the latch.' : 'Lift the latch from the other side.';
    const need = room === d.a || bar === 'sealed' ? d.needs : d.back ?? d.needs;
    const ways = readNeed(need).map((all) => all.filter((term) => !this.game.player.has(term)));
    if (ways.some((all) => !all.length)) return 'Step up to the door to open it.';
    // The Reed is a return route, never a reason to send a new arrival past the very door that is shut.
    if (d.id === 'kr-10') ways.splice(1);
    const line = ways.map((all) => all.map((term) => releases[term] ?? 'bring ' + (stitches[term]?.name ?? heads[term]?.name ?? 'the key')).join(' and ')).join(' or ');
    return line ? line[0].toUpperCase() + line.slice(1) + '.' : 'There is no way through from this side.';
  }
  private refuse(room: string) {
    this.game.sound.play('clink', this.shutters[0].mid, { gain: 0.5, pitch: 0.8 });
    this.game.ui.toast(this.instruction(room));
  }
  /** What hangs beside it on one room's side: the lever of a latch, or something to try. Belongs to the room. */
  fit(site: Site) {
    const { plan, game } = this,
      k = site.id === plan.a ? 0 : 1,
      end = this.ends[k],
      s = this.shutters[k] ?? this.shutters[0],
      // Out of the room is forwards for its own frame, and backwards for the other room's.
      into = end.frame === s.frame ? -1 : 1,
      put = (x: number, y: number, z: number) => new T.Vector3(x, y, z * into).applyMatrix4(s.frame);
    if (this.dead) return;
    const door = this;
    const scan = () => ({
      id: 'door.' + plan.id + '.' + site.id, sort: 'DOOR', title: plan.kind === 'latch' ? 'Latch' : 'Shutter',
      tone: 'use' as const, text: this.instruction(site.id),
    });
    const add = (e: Entity) => {
      e.planned = plan.id;
      this.world.owner.set(e, site);
      site.window.things.add(e);
    };
    // Sewn up, waxed shut, or waiting for a bell. One on either side, and whichever is opened opens both.
    if (byHand(plan) && !game.save.doors[plan.id])
      add(
        seal(site.window, sealFor(String(plan.needs)), put(0, 0, 0.16), {
          yaw: yawOf(end.face) + Math.PI,
          wide: s.wide,
          high: s.high,
          solid: false,
          gone: () => !!game.save.doors[plan.id],
          open: () => (this.unlatch(), game.sound.play('door.seal', s.mid)),
        }),
      );
    if (plan.kind === 'latch' && plan.from === site.id && !game.save.doors[plan.id]) {
      const m = new Mason(site.solids, site.light),
        lever = m.part(() => {
          m.box(0, -0.2, 0.03, 0.24, 0.5, 0.06, { ...iron, solid: false });
          m.bar([0, 0, 0.09], [0.02, 0.42, 0.14], 0.03, { ...reed, tint: 0xd8b060 }, 6);
        }),
        up = flat(end.face) ? 0 : 1.15,
        at = flat(end.face) ? put(s.wide / 2 + 0.5, s.high / 2, end.face === 'up' ? 1.4 : 0) : put(s.wide / 2 + 0.5, 0, 0.62);
      let down = 0;
      lever.node.rotation.y = yawOf(end.face) + Math.PI;
      add({
        ...thing('latch', lever.node, [], at),
        radius: 0.3,
        height: 1.4,
        skin: lever.skin,
        scan,
        update(dt) {
          if (game.save.doors[plan.id]) this.scan = undefined;
          down += ((game.save.doors[plan.id] ? 1 : 0) - down) * (1 - Math.exp(-dt * 9));
          lever.node.position.copy(at).y += up;
          lever.node.rotation.x = down * 1.9;
          lever.skin.light(game.light, v.copy(at).setY(at.y + 1.2), dt);
        },
        dispose: () => scrap(lever),
      });
    } else if (!this.airy && !this.fall)
      add({
        ...thing('shut-door', new T.Object3D(), ['interact'], flat(end.face) ? put(0, s.high / 2, 0.2) : put(0, 0, 0.7)),
        radius: 0.2,
        height: 1.4,
        interact: { label: 'Try the shutter', radius: 1.8, ready: () => s.shut && !this.seal?.t && !!this.barred(site.id) && !(byHand(plan) && game.player.has(String(plan.needs))), use: () => this.refuse(site.id) },
        update: function () {
          this.scan = s.shut && !byHand(plan) && game.area.room === site.id && door.barred(site.id) ? scan : undefined;
        },
      });
  }

  update(dt: number) {
    const { world, game, plan } = this,
      [A, B] = this.ends.map((e) => world.sites.get(e.room)),
      seen = !this.hidden && !!(A?.awake || B?.awake),
      both = !this.dead && !!A?.ready && !!B?.ready;
    if (this.car) return this.car.update(dt, seen);
    if (this.fall) {
      // A window over nothing: it is open whenever anybody is there to look out.
      this.fall.update(dt);
      this.shutters[0].want = this.dead || this.barred(plan.a) ? 0 : 1;
      return this.shutters[0].update(dt, seen);
    }
    const s = this.shutters[0],
      here = world.here?.id ?? '',
      mine = here === plan.a || here === plan.b,
      far = s.distance(game.player.pos),
      bar = mine ? this.barred(here) : null;
    s.barred = s.shut && !this.seal && !this.dead && !byHand(plan) && (bar === 'latched' || bar === 'locked');
    if (this.airy) {
      // If the room behind has just been taken down there is nobody near to see the shutter drop.
      if (!both && s.open && far > 6) s.snap(0);
      else s.want = both && !(bar && (!s.open || bar === 'held')) ? 1 : 0;
      s.stuck = mine && !both && far < 4 && !this.dead;
      // A hole with a shape of its own has no blind to let down, not even while the room behind it is late.
      s.bare = !!plan.outline;
    } else {
      // An opening without a leaf is open from as far away as one can see into it. The leaf is there for when it can't be: a fight, or a room that is late.
      const { sight = 12 } = plan,
        reach = plan.outline ? (typeof sight === 'number' ? sight : sight[here === plan.a ? 0 : 1]) : 0,
        near = mine && far < (reach ? reach + (s.open ? 1.5 : 0) : s.open || (plan.stays && !bar) ? (plan.stays ?? 4.4) : 3.3);
      s.bare = !!reach && (!near || (both && !bar));
      // A shutter meant to stand open in sight can shed its ties at the same distance.
      // Wait for the hero to look back up from the gift.
      const inSight = mine && !game.player.learning && far < (plan.stays ?? 0);
      if (this.seal && (this.seal.t || ((near || inSight) && both && met(plan.needs, (t) => game.player.has(t))))) this.untie(dt);
      // Whatever it wanted a hand for may have come about in some other way.
      else if (near && both && bar === 'sealed' && byHand(plan) && met(plan.needs, (t) => !hands.includes(t) && game.player.has(t))) this.unlatch();
      // On its own side an unblocked latch goes up as they come to it, and stays up.
      else if (near && both && bar === 'latched' && here === plan.from) {
        this.unlatch();
        game.sound.play('door.latch', s.mid);
        game.shake(0.08);
      }
      s.want = near && both && !this.barred(here) && !this.seal && !this.interlock?.() ? 1 : 0;
      s.stuck = near && !both && !bar && !this.dead;
    }
    if (s.stuck && (this.told -= dt) < 0) {
      this.told = 0.7;
      game.sound.play('step-wood', s.mid, { gain: 0.4, pitch: 1.6 });
    }
    if (this.seal) {
      this.seal.node.visible = seen;
      if (seen) this.seal.skin.light(game.light, s.mid, dt);
    }
    if (this.shaft) {
      this.shaft.node.visible = seen;
      if (seen) this.shaft.skin.light(game.light, s.mid, dt);
    }
    s.update(dt, seen);
  }
  /** Need met: the threads go slack, fall, and are gone. */
  private untie(dt: number) {
    const k = this.seal!,
      { game } = this,
      { mid } = this.shutters[0];
    if (!k.t) {
      game.sound.play('door.seal', mid);
      k.skin.flash(0.7);
    }
    k.t += dt;
    k.node.scale.y = Math.max(0.02, 1 - Math.max(0, k.t - 0.35) * 1.5);
    if (k.t < 1.05) return;
    game.save.doors[this.id] = 1;
    game.fx.burst('thread', mid, { count: 14, color: 0xb23a2e });
    scrap(k);
    this.seal = null;
    game.persist();
  }
  dispose() {
    if (this.seal) scrap(this.seal);
    if (this.shaft) {
      const { solids } = this.game;
      solids.movers = solids.movers.filter((m) => m.node !== this.shaft!.node);
      scrap(this.shaft);
    }
    for (const s of this.shutters) s.dispose();
    this.car?.dispose();
    this.fall?.dispose();
  }
}

/** Seconds a ride takes at the least; it goes on until the room at the other end is there. */
const RIDE = 3.4;
/** Inside of a car, metres: wide, high, deep. tools/underloom/plan/space.mjs keeps this much clear behind every lift door. */
export const CAR = { w: 4, h: 3.7, d: 4.2 };

/** How far a car that is sent for comes into view from, metres, and how long that takes it, seconds. */
const COMES = 7,
  CALL = 1.7;
/** Behind the car, for its weight. */
const ROOM = 0.9;

/** Where a lift's car or its empty shaft stands behind a sill, in the world. The hill outside is not to run through it (vistas.ts). */
export function wellOf(at: readonly number[], face: Face): T.Box3 {
  return new T.Box3(new T.Vector3(-CAR.w / 2 - 0.4, -COMES - 1, -0.1), new T.Vector3(CAR.w / 2 + 0.4, CAR.h + 3, CAR.d + ROOM + 0.3)).applyMatrix4(frameOf(at, face, 0));
}

/**
 * A lift. It has one door, which you leave by the way you came in. Both ends look the same from inside, so while it is shut the whole of
 * it, with whoever is in it, is set down at the other end, and nobody can tell. From outside its gate is only laths: one sees the car
 * waiting with its light on, or else the shaft, the rope and the weight, and the car coming when one stands there.
 */
class Car {
  /** Which end it stands at. */
  end: number;
  private state: 'idle' | 'coming' | 'closing' | 'going' = 'idle';
  private t = 0;
  private moved = false;
  /** It leaves with you once; you have to step out before it will take you back. */
  private armed = true;
  private inside = 0;
  /** 0..1 how far down the wall the passing lights are. */
  private run = 0;
  private world: World;
  private game: Loom;
  private door: Door;
  private box: Part & { mover: Mover | null };
  private strips: Part;
  private well: Part;
  private weight: Part;
  private lamp: Lamp;
  private hum: SoundLoop | null = null;

  constructor(world: World, door: Door, wide: number, high: number) {
    this.world = world;
    this.door = door;
    const game = (this.game = world.game),
      m = new Mason(game.solids, game.light),
      { w, h, d } = CAR,
      k = w / 2;
    this.box = m.part(() => {
      // Its lamp is on, so from outside it is the lightest thing in the doorway.
      const lit = { ...plank, tint: 0xb08e64, glow: 0.16 };
      m.box(0, -0.2, d / 2, w + 0.3, 0.212, d + 0.3, lit);
      m.box(0, h, d / 2, w + 0.3, 0.2, d + 0.3, plank);
      m.box(0, 0, d + 0.1, w + 0.3, h, 0.2, lit);
      // What it hangs by.
      m.bar([0, h + 0.2, d / 2], [0, h + COMES + 2, d / 2], 0.06, { ...cord, tint: 0xc09a62 }, 6);
      for (const s of [-1, 1]) {
        m.box(s * (k + 0.1), 0, d / 2, 0.2, h, d, plank);
        // Beside the opening, and a bar to hold on to.
        m.box((s * (wide / 2 + k)) / 2, 0, 0.13, k - wide / 2, h, 0.1, plank);
        m.bar([s * (k - 0.12), 1, 0.5], [s * (k - 0.12), 1, d - 0.3], 0.035, { ...iron, solid: false }, 6);
        for (const z of [0.3, d - 0.12]) m.box(s * (k - 0.06), 0, z, 0.12, h, 0.12, { ...iron, solid: false });
      }
      if (h > high) m.box(0, high, 0.13, wide, h - high, 0.1, plank);
      m.lathe(0, h - 0.42, d / 2, [[0, 0.07], [0.06, 0.16], [0.2, 0.16], [0.3, 0.05]], 7, { ...iron, tex: 'plain', tint: 0xffd9a0, glow: 1, solid: false });
    }, true);
    this.strips = m.part(() => {
      for (const s of [-1, 1]) for (const z of [1.3, 2.9]) m.box(s * (k - 0.004), 0, z, 0.02, 0.16, 0.7, { tex: 'plain', tint: 0xffe2ae, glow: 1, solid: false });
    });
    this.well = m.part(() => {
      const x = k + 0.3,
        z = d + ROOM,
        // Boarded near the sill, where the light from the room falls in; further up and down it is only dark.
        rows = [-COMES - 1, -4.5, -2.4, -0.9, 0.9, 2.7, h + 0.8, h + 3],
        dark = [0x060505, 0x0c0908, 0x1a1310, 0x34271d, 0x33261d, 0x18110e, 0x080606];
      for (const [i, tint] of dark.entries()) {
        const [a, b] = [rows[i], rows[i + 1]],
          coat: Coat = { tex: 'plank', tint, cell: 2.4, solid: false };
        m.quad([x, a, z], [-x, a, z], [-x, b, z], [x, b, z], coat);
        m.quad([-x, a, z], [-x, a, 0.1], [-x, b, 0.1], [-x, b, z], coat);
        m.quad([x, a, 0.1], [x, a, z], [x, b, z], [x, b, 0.1], coat);
        // The rails the car runs on.
        for (const s of [-1, 1]) m.box(s * (k + 0.2), a, d / 2, 0.1, b - a, 0.16, { ...iron, tint: i > 1 && i < 6 ? 0x6a5a4c : 0x1c1614, solid: false });
      }
    });
    this.weight = m.part(() => {
      const rope = { ...cord, tint: 0xc09a62 };
      m.bar([0.2, 0, d + 0.4], [0.2, h + 9, d + 0.4], 0.06, rope, 6);
      for (const [i, w0] of [1, 1.08, 0.98, 1.04].entries()) m.box(0.2, -0.36 * (i + 1), d + 0.4, w0, 0.33, 0.5, { ...iron, tint: [0xb09a80, 0x9a846c, 0xb8a286, 0x8c7864][i], glow: 0.06, solid: false });
    });
    this.well.skin.uniforms.uThin.value = this.weight.skin.uniforms.uThin.value = 0;
    this.box.skin.uniforms.uThin.value = this.strips.skin.uniforms.uThin.value = 0;
    this.lamp = Object.assign(game.light.lamp(v, 0xffd0a0, 6.5, 0.9), { live: true });
    world.fixed.add(this.box.mover!).add(this.lamp);
    // It waits where the hero is most likely to come from.
    this.end = world.here && door.ends[1].room === world.here.id ? 1 : 0;
    game.scene.add(this.box.node, this.strips.node, this.well.node, this.weight.node);
    for (const s of door.shutters) s.laths = true;
    this.stand();
  }
  private get frame() {
    return this.door.ends[this.end].frame;
  }
  private stand() {
    this.frame.decompose(this.box.node.position, this.box.node.quaternion, this.box.node.scale);
    this.strips.node.position.copy(this.box.node.position);
    this.strips.node.quaternion.copy(this.box.node.quaternion);
    this.lamp.at.set(0, CAR.h - 0.6, CAR.d / 2).applyMatrix4(this.frame);
    // Twice, so that it has not "moved" and throws nobody.
    this.box.mover!.tick(1 / 60);
    this.box.mover!.tick(1 / 60);
  }
  private holds(p: V3, slack = 0) {
    v.copy(p).applyMatrix4(this.door.shutters[this.end].back);
    return Math.abs(v.x) < CAR.w / 2 + slack && v.y > -0.6 && v.y < CAR.h && v.z > 0.45 - slack && v.z < CAR.d + slack;
  }
  update(dt: number, seen: boolean) {
    const { game, world, door } = this,
      { player, sound } = game,
      here = door.shutters[this.end],
      there = door.shutters[1 - this.end],
      from = door.ends[this.end].room,
      to = door.ends[1 - this.end].room,
      ready = (id: string) => !!world.sites.get(id)?.ready,
      within = this.holds(player.pos) && player.hp > 0;
    this.inside = within ? this.inside + dt : 0;
    if (!within) this.armed = true;
    let pace = 0;
    if (this.state === 'idle') {
      const near = world.here?.id === from && here.distance(player.pos) < (here.open ? 4.4 : 3.3),
        bar = door.barred(from);
      there.want = 0;
      for (const [s, room] of [[here, from], [there, to]] as const) s.barred = world.here?.id === room && s.shut && ['latched', 'locked'].includes(door.barred(room) ?? '');
      here.want = (near || within) && ready(from) && !bar ? 1 : 0;
      if (this.armed && this.inside > 0.45 && !bar) {
        this.state = 'closing';
        this.armed = false;
        world.ride(to);
      }
      // Somebody at the other door: it comes for them.
      if (!within && world.here?.id === to && there.distance(player.pos) < 3.3 && !door.barred(to) && here.shut) {
        this.state = 'coming';
        this.t = 0;
        this.end = 1 - this.end;
        this.stand();
        sound.play('lift.start', there.mid, { gain: 0.6 });
      }
    } else if (this.state === 'coming') {
      this.t += dt;
      if (this.t >= CALL) {
        this.state = 'idle';
        this.stand();
        sound.play('lift.stop', here.mid);
      }
    } else if (!within) {
      // They have left by a way that is none of ours: died, or been called elsewhere.
      this.rest();
    } else if (this.state === 'closing') {
      here.want = 0;
      if (here.shut) {
        this.state = 'going';
        this.t = 0;
        this.moved = false;
        sound.play('lift.start', this.lamp.at);
        this.hum = sound.loop?.('lift', () => this.lamp.at, { level: 0 }) ?? null;
        game.shake(0.12);
      }
    } else {
      this.t += dt;
      if (!this.moved && this.t > 1.1 && ready(to)) {
        this.move(to);
        // At least this much more, so that arriving is never the same moment as being there.
        this.t = Math.max(this.t, RIDE - 1.3);
        this.moved = true;
      }
      // Off slowly, and slowly in.
      pace = Math.min(1, this.t / 0.9) * (this.moved ? Math.min(1, Math.max(0, RIDE - this.t) / 0.9) : 1);
      this.hum?.level(pace);
      if (pace > 0.5) game.shake(0.025);
      if (this.moved && this.t >= RIDE) {
        this.rest();
        sound.play('lift.stop', this.lamp.at);
        game.shake(0.1);
      }
    }
    const [y0, y1] = door.ends.map((e) => e.frame.elements[13]),
      up = y1 >= y0 === (this.moved ? this.end === 1 : this.end === 0),
      at = world.here?.id,
      coming = this.state === 'coming',
      shown = seen && (at === door.ends[this.end].room || door.shutters[this.end].open > 0 || within);
    // The laths are changed for close slats, and back, only while they are out of sight in the lintel.
    for (const s of door.shutters) if (s.open > 0.99 || !s.open) s.laths = !within;
    this.run = (((this.run + (up ? -1 : 1) * pace * dt * 1.7) % 1) + 1) % 1;
    this.box.node.visible = shown;
    this.strips.node.visible = shown && pace > 0.02;
    this.strips.node.position.y = this.box.node.position.y + this.run * (CAR.h - 0.2);
    // It comes from where the other end is, and its weight goes the other way.
    const way = this.end === (y1 >= y0 ? 1 : 0) ? -1 : 1,
      far = coming ? way * COMES * (1 - this.t / CALL) ** 2 : 0,
      sill = this.frame.elements[13];
    if (coming) this.box.node.position.y = sill + far;
    this.box.mover!.solid = seen && !coming && (within || door.ends.some((e) => e.room === at));
    this.lamp.on = shown ? 1 : 0;
    this.lamp.at.y = sill + far + CAR.h - 0.6;
    if (shown) {
      v.copy(this.lamp.at).y -= 1.2;
      this.box.skin.light(game.light, v, dt);
    }
    const well = coming ? this.end : 1 - this.end,
      { well: walls, weight } = this;
    walls.node.visible = weight.node.visible = seen && !within && at === door.ends[well].room;
    if (walls.node.visible) {
      door.ends[well].frame.decompose(walls.node.position, walls.node.quaternion, walls.node.scale);
      weight.node.position.copy(walls.node.position);
      weight.node.quaternion.copy(walls.node.quaternion);
      weight.node.position.y += 2.6 + (coming ? way * COMES - far : 0);
      v.copy(walls.node.position).y += 2;
      walls.skin.light(game.light, v, dt);
      weight.skin.light(game.light, v, dt);
    }
    here.update(dt, seen);
    there.update(dt, seen);
  }
  private rest() {
    this.state = 'idle';
    this.moved = false;
    this.hum?.stop();
    this.hum = null;
    this.world.ride(null);
  }
  /** The whole of it, and everyone in it, to the other end. */
  private move(to: string) {
    const { game } = this,
      was = this.frame.clone(),
      riders = game.things.all.filter((e) => e !== game.player && !e.gone && this.holds(e.pos, 0.3));
    this.end = 1 - this.end;
    this.stand();
    this.world.carry(this.frame.clone().multiply(was.invert()), riders, to);
  }
  dispose() {
    const { solids, light } = this.game;
    this.hum?.stop();
    solids.movers = solids.movers.filter((m) => m !== this.box.mover);
    light.lamps = light.lamps.filter((l) => l !== this.lamp);
    for (const p of [this.box, this.strips, this.well, this.weight]) scrap(p);
  }
}
