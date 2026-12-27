/**
 * A fall between two places far apart: out of a window, through open air, and into the other room from above. You go along `way`,
 * a few metres to either side as you like, slower under the open hat. The room below is made meanwhile; only where it isn't there in time does one
 * come into a cloud. The camera leans over to look at where one is going, unless a hand turns it.
 * Nothing is written down before you arrive, so whoever leaves in the middle of it wakes in the bed they last slept in.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import type { Palette, SoundLoop, V3 } from '../game/types';
import type { Door } from './doors';
import type { World } from './stream';
import type { P3 } from './types';

/** From the window to the opening, clear of every room by ten metres (checked against plan/places.ts). */
const ways: Record<string, P3[]> = {
  'kr-fall': [[-71.6, 280, -47], [-71, 268, -46.5], [-44, 250, -38], [-27, 236, -33], [-20, 226, -31], [-21, 204, -29], [-13, 190, -16], [-2, 176, 5], [2, 162, 21], [2, 60, 22], [0, 34, 20]],
};
/** Metres per second: like a stone, and under the hat. */
const STONE = 15,
  HAT = 8.5,
  /** Metres to every side of the way that are one's own, and how far down the camera looks. */
  FREE = 5.5,
  LOOK = 0.86;
const v = new T.Vector3(),
  c = new T.Vector3(),
  m = new T.Matrix4();
const ramp = (x: number, a: number, b: number) => T.MathUtils.smoothstep(x, Math.min(a, b), Math.max(a, b));

export class Fall {
  /** Somebody is in it. */
  on = false;
  private t = 0;
  private veil = 0;
  /** How much of the air down there one is in already, and what it is like. */
  private tone = 0;
  private there: Palette | null = null;
  private floor = 0;
  /** Somebody has turned the camera since: from there on it is theirs. */
  private led = false;
  private hum: SoundLoop | null = null;
  private way: V3[];
  private world: World;
  private door: Door;
  private game: Loom;

  constructor(world: World, door: Door) {
    this.world = world;
    this.door = door;
    this.game = world.game;
    const { at, atB } = door.plan;
    this.way = (ways[door.id] ?? [at!, atB!]).map((p) => new T.Vector3(...p));
  }
  /** The middle of the way at a height. */
  private middle(y: number, out: V3) {
    const { way } = this;
    let k = 1;
    while (k < way.length - 1 && way[k].y > y) k++;
    const a = way[k - 1],
      b = way[k];
    return out.lerpVectors(a, b, T.MathUtils.clamp((a.y - y) / (a.y - b.y || 1), 0, 1));
  }
  private begin() {
    const { world, door, game } = this,
      { area } = world.here!;
    this.on = true;
    this.t = this.veil = this.tone = 0;
    this.there = null;
    this.led = false;
    this.floor = area.floor;
    // Below the room is not out of the world today.
    area.floor = -1e4;
    world.ride(door.plan.b);
    game.sound.play('door.drop', game.player.pos);
    this.hum = game.sound.loop?.('updraft', () => game.player.pos, { level: 0 }) ?? null;
  }
  private end() {
    if (!this.on) return;
    const from = this.world.sites.get(this.door.plan.a);
    if (from) from.area.floor = this.floor;
    this.on = false;
    this.hum?.stop();
    this.hum = null;
    this.world.ride(null);
    this.world.veil(cloud, 0);
  }
  update(dt: number) {
    const { world, door, game } = this,
      { a, b } = door.plan,
      { player } = game,
      { pos } = player,
      A = world.sites.get(a),
      B = world.sites.get(b),
      sill = door.shutters[0];
    if (!this.on) {
      if (world.here !== A || !A?.ready || player.hp <= 0) return;
      v.copy(pos).applyMatrix4(sill.back);
      if (v.z < 0.7 || v.z > 8 || Math.abs(v.x) > 6 || A.contains(pos)) return;
      this.begin();
    }
    if (world.here === B) {
      // In. What is left of the cloud clears by itself.
      this.veil = Math.max(0, this.veil - dt * 0.8);
      this.tone = Math.max(0, this.tone - dt * 0.8);
      this.air();
      // Straight on, down between the roofs: whoever holds the stick forward would be out over the far side of a small place before reaching the ground.
      const [x, , z] = door.plan.atB!,
        out = Math.hypot(pos.x - x, pos.z - z),
        aloft = !player.grounded && (player.move === 'air' || player.move === 'glide') && out < 16;
      if (aloft && out > FREE) player.shift(m.makeTranslation(((x - pos.x) / out) * (out - FREE) * Math.min(1, 3 * dt), 0, ((z - pos.z) / out) * (out - FREE) * Math.min(1, 3 * dt)), 0);
      if (!this.veil && !this.tone && !aloft) this.end();
      return;
    }
    if (world.here !== A || player.hp <= 0) return this.end();
    this.t += dt;
    const { y } = pos,
      down = door.plan.atB![1],
      ready = !!B?.ready;
    this.middle(y, c);
    const off = Math.hypot(pos.x - c.x, pos.z - c.z);
    // Died, or somebody has set them down elsewhere.
    if (off > 45) return this.end();
    // It is white where the room below isn't there yet, and stays so for as long as it takes.
    const thick = y < down + 150 && !ready;
    this.veil = T.MathUtils.clamp(this.veil + (thick ? 0.5 : -0.4) * dt, 0, 1);
    // Long before one is there the light is the one down there, or one would go into the Crown's gold haze and out of it into another evening.
    if (ready) this.there ??= { ...world['tuned'](B!), blind: Math.max(1e-3, B!.palette.blind ?? 0) };
    const aim = this.there && !this.veil ? 1 - ramp(y, down + 80, down + 170) : 0;
    this.tone += T.MathUtils.clamp(aim - this.tone, -0.5 * dt, 0.5 * dt);
    this.air();
    let sink = (player.move === 'glide' ? HAT : STONE) * ramp(this.t, 0, 1.6);
    if (!ready) sink *= ramp(y, down + 84, down + 104);
    // Free to steer on the way, but not past the opening.
    const free = 1.1 + (FREE - 1.1) * ramp(y, down + 6, down + 50),
      pull = Math.max(0, off - free) * Math.min(1, 3 * dt);
    m.makeTranslation(off ? ((c.x - pos.x) / off) * pull : 0, (-sink - player.vel.y) * dt * ramp(this.t, 0, 1), off ? ((c.z - pos.z) / off) * pull : 0);
    player.shift(m, 0);
    game.rigging.shift(m, 0);
    this.lean(dt);
    this.hum?.level(0.25 + (0.75 * sink) / STONE);
  }
  private air() {
    if (this.veil || !this.there) this.world.veil(cloud, this.veil);
    else this.world.veil(this.there, this.tone);
  }
  /** Over to where one is going to come down. One's own hand on the camera has it at once, and keeps it. */
  private lean(dt: number) {
    const { rigging, input, player } = this.game,
      to = this.way[this.way.length - 1];
    if (Math.abs(input.look.x) + Math.abs(input.look.y) > 1e-4) this.led = true;
    if (this.led) return;
    const k = ramp(this.t, 0.2, 1.6) * dt,
      [x, z] = [to.x - player.pos.x, to.z - player.pos.z];
    rigging.pitch += (LOOK - rigging.pitch) * Math.min(1, 1.5 * k);
    if (Math.hypot(x, z) < 14) return;
    const off = Math.atan2(x, z) - rigging.yaw;
    rigging.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, 0.9 * k);
  }
  dispose() {
    this.end();
  }
}

/** Inside a cloud, late in the afternoon. */
const cloud: Partial<Palette> = { fog: 0xe6ddca, skyTop: 0xe0d8c8, skyLow: 0xece2cc, cloud: 0xf0e8d6, far: 0xe6ddca, fogNear: 0.5, fogFar: 15 };
