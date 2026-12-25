/**
 * A fall between two places far apart: out of a window, through open air and cloud, and into the other room from above. You go along `way`,
 * a few metres to either side as you like, slower under the open hat. The room below is made meanwhile; until it is there, the cloud goes on.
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
  'kr-fall': [[-64, 280, -47], [-46, 260, -40], [-30, 244, -36], [-18, 228, -32], [-18, 212, -28], [-10, 196, -20], [2, 180, -4], [2, 164, 12], [2, 116, 16], [0, 80, 20], [0, 34, 20]],
};
/** Metres per second: like a stone, and under the hat. */
const STONE = 15,
  HAT = 8.5;
const v = new T.Vector3(),
  c = new T.Vector3(),
  m = new T.Matrix4();
const ramp = (x: number, a: number, b: number) => T.MathUtils.smoothstep(x, Math.min(a, b), Math.max(a, b));

export class Fall {
  /** Somebody is in it. */
  on = false;
  private t = 0;
  private veil = 0;
  private floor = 0;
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
    this.t = this.veil = 0;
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
      world.veil(cloud, this.veil);
      if (!this.veil) this.end();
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
    // Half way there it is white, and stays so for as long as it takes.
    const thick = y < this.way[0].y - 44 && (y > down + 110 || !ready);
    this.veil = T.MathUtils.clamp(this.veil + (thick ? 0.5 : -0.4) * dt, 0, 1);
    world.veil(cloud, this.veil);
    let sink = (player.move === 'glide' ? HAT : STONE) * ramp(this.t, 0, 1.6);
    if (!ready) sink *= ramp(y, down + 84, down + 104);
    // Free to steer on the way, but not past the opening.
    const free = 1.1 + 4.4 * ramp(y, down + 6, down + 50),
      pull = Math.max(0, off - free) * Math.min(1, 3 * dt);
    m.makeTranslation(off ? ((c.x - pos.x) / off) * pull : 0, (-sink - player.vel.y) * dt * ramp(this.t, 0, 1), off ? ((c.z - pos.z) / off) * pull : 0);
    player.shift(m, 0);
    game.rigging.shift(m, 0);
    this.hum?.level(0.25 + (0.75 * sink) / STONE);
  }
  dispose() {
    this.end();
  }
}

/** Inside a cloud, late in the afternoon. */
const cloud: Partial<Palette> = { fog: 0xe6ddca, skyTop: 0xe0d8c8, skyLow: 0xece2cc, cloud: 0xf0e8d6, far: 0xe6ddca, fogNear: 0.5, fogFar: 15 };
