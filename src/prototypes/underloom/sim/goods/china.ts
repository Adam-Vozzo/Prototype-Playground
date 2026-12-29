/**
 * The best china: the one thing in the world that only the Loom Weight breaks. White with blue flowers, a star of old cracks, and brass mends across
 * them that have stopped holding. Light comes through the cracks from whatever is behind.
 *
 *   china(r, { id: 'wall', form: 'dish', at: [4, 0, -9], yaw: 0, wide: 3, high: 3.4 });          a dish on edge, walling something up. Two swings
 *   china(r, { id: 'floor', form: 'lid', at: [0, 22, 3], wide: 3.5, high: 3.2 });                a dish over a hole. One plunge, and one goes with it
 *   china(r, { id: 'pot', form: turned(egg(0.8, 2)), at: [2, 0, 1], blows: 1, open: (fresh) => ... })   anything hollow
 *
 * Whoever owns the Weight needn't have it on: china `wants` it, and the hero fits it for that one blow (player/combat.ts).
 * How to use it, and where: docs/underloom/handover/weight.md.
 */
import * as T from 'three';
import type { Entity, Game, Hit, HitResult, V3 } from '../../game/types';
import type { Loom } from '../../game/game';
import { Mover } from '../../game/solids';
import { surfaceNames } from '../../game/surfaces';
import { Skin } from '../../look/materials';
import { texture } from '../../look/paint';
import type { P3, Room } from '../../world/types';
import { thing } from '../../game/registry';
import { chemistry } from '../elements';
import { card, goods } from './base';
import { cut, platter, type Form, type Piece } from './crockery';
import { shards } from './shards';

export { egg, turned } from './crockery';

export interface ChinaOptions {
  /** Its name in this room's save. */
  id: string;
  /** 'dish': stands on its lower edge, facing `yaw`. 'lid': lies over a hole, its rim on the edge of it. Or a form of your own (crockery.ts). */
  form: 'dish' | 'lid' | Form;
  /** In the room's own space. Dish: the middle of its lower edge. Lid: the middle of the hole, on the floor. */
  at: P3;
  yaw?: number;
  /** Dish and lid: how wide and how high (or long, for a lid), metres. It has to lie 0.2 over the edge of the hole all round. */
  wide?: number;
  high?: number;
  /** Lid: the lie of the floor it is in, metres above `at` at (x, z) from the middle. A sagging net, a slope. Left out, level. */
  over?(x: number, z: number): number;
  /** It shows its flowers on both sides. A lid does anyway: one stands under it as well. */
  both?: boolean;
  /** A particular service can carry its own maker's mark. */
  face?: string;
  /** Blows of the Weight it takes. Default 2; a lid always goes at one. */
  blows?: number;
  /** What shines out through the cracks. 0 for nothing. */
  light?: number;
  /** It was broken before anybody came: only the pieces, and what still stands. */
  broken?: boolean;
  /** It has come open: `fresh` just now, else because the save says so. Put out what was in it. */
  open?(fresh: boolean, hit?: Hit): void;
  /** The first blow of the Weight, and it still holds. */
  knock?(hit: Hit): void;
  /** Somebody hit it who couldn't break it. Return true if that was answer enough. */
  tap?(hit: Hit): boolean | void;
  title?: string;
  text?: string;
}
export interface China extends Entity {
  /** 0 whole, 1 cracked, 2 open. */
  stage: number;
}

const G = 24,
  CREAM = [0xf6f0e4, 0xf6f0e4, 0xe8dcc4, 0x3f63b4];
const a = new T.Vector3(),
  b = new T.Vector3(),
  n = new T.Vector3(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  UP = new T.Vector3(0, 1, 0),
  DOWN = new T.Vector3(0, -1, 0),
  ink = new T.Color();
/** Said once in a while, not at every tap. */
let said = -99;

interface Flying {
  piece: Piece;
  at: V3;
  v: V3;
  turn: T.Quaternion;
  spin: V3;
  wait: number;
  floor: number;
  look: number;
  /** 0 in its bed, 1 in the air, 2 lying. 3: gone to bits. */
  state: number;
  fell: number;
  hits: number;
}

/** Has it been broken? For the room on the other side of it, which draws its own half of the hole: the one save is with the room that has the china. */
export const broken = (r: Room, room: string, id: string) => (r.game.save.rooms?.[room]?.[id] ?? 0) > 1;

const seedOf = (name: string) => [...name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 99991, 7);
/**
 * A lid as the room below shows it, where that room has its own picture of what is overhead and the real one is behind it: the same dish with the same
 * cracks, and what is left of it once it is broken. `at`: the middle of it, in the room's own space. Nothing of it is seen from above.
 */
export function beneath(r: Room, o: { room: string; id: string; at: P3; wide: number; high: number }) {
  const parts = cut({ ...platter(o.wide, o.high, false), both: true }, seedOf(o.room + o.id)),
    skin = new Skin(),
    node = new T.Group(),
    body = new T.Mesh(parts.mesh, skin.material(texture('china:face'))),
    cracks = new T.Mesh(parts.cracks, skin.material(null, { glow: 1 })),
    game = r.game as Loom;
  parts.cracks.setDrawRange(0, parts.few);
  skin.uniforms.uThin.value = 0;
  skin.uniforms.uLift.value = 0.5;
  node.add(body, cracks);
  node.position.copy(r.p(...o.at));
  let gone = false;
  r.add({
    ...thing('beneath', node, [], node.position),
    skin,
    update(dt) {
      node.visible = game.camera.position.y < node.position.y;
      if (!gone && broken(r, o.room, o.id)) {
        gone = true;
        cracks.visible = false;
        parts.mesh.setIndex(parts.list.filter((p) => p.stays).flatMap((p) => Array.from({ length: p.to - p.from }, (_, i) => p.from + i)));
      }
      skin.light(game.light, node.position, dt);
    },
    dispose() {
      parts.mesh.dispose();
      parts.cracks.dispose();
      skin.dispose();
    },
  });
}

export function china(r: Room, o: ChinaOptions): China {
  const game = r.game as Game,
    lid = o.form === 'lid',
    dish = o.form === 'dish',
    wide = o.wide ?? 3,
    high = o.high ?? 3,
    form = typeof o.form === 'string' ? { ...platter(wide, high, dish, o.over), both: o.both ?? lid, ...(lid && { framed: 0.8 }) } : o.form,
    seed = seedOf(r.id + o.id),
    parts = cut(form, seed),
    skin = new Skin(),
    node = new T.Group(),
    blows = lid ? 1 : (o.blows ?? 2),
    light = o.light ?? 0xffb860;
  const body = new T.Mesh(parts.mesh, skin.material(texture(o.face ?? form.tex))),
    cracks = new T.Mesh(parts.cracks, skin.material(null, { glow: 1 }));
  parts.cracks.setDrawRange(0, parts.few);
  node.add(body, cracks);
  const e = goods(game, 'china', node, skin, r.p(...o.at), { yaw: (o.yaw ?? 0) }, [], 0) as unknown as China;
  // Whatever the room's own turn is, `at` has been through it already; yaw is as the room says.
  parts.mesh.computeBoundingBox();
  const box = parts.mesh.boundingBox!,
    tall = box.max.y - box.min.y,
    broad = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
  parts.mesh.computeBoundingSphere();
  skin.uniforms.uThin.value = 0;
  skin.uniforms.uLift.value = lid ? 0.5 : 0.88;
  e.stage = o.broken ? 2 : r.get(o.id);
  e.wants = 'weight';
  e.radius = dish ? Math.min(0.5, wide * 0.2) : (broad / 2) * (lid ? 0.75 : 0.9);
  e.height = lid ? 0.3 : tall;
  e.pogo = false;
  e.underfoot = lid;
  e.matter = undefined;
  node.position.copy(e.pos);
  node.rotation.y = e.yaw;
  node.updateMatrixWorld(true);
  const back = node.matrixWorld.clone().invert(),
    turn = new T.Quaternion().setFromAxisAngle(UP, e.yaw),
    unturn = turn.clone().invert(),
    mid = new T.Vector3(0, lid ? 0.1 : tall / 2, 0).applyMatrix4(node.matrixWorld),
    lie = mid.clone(),
    put = (v: V3, p: V3) => v.copy(p).applyMatrix4(node.matrixWorld);
  e.focus = (out) => out.copy(mid);
  e.scan = () =>
    card(
      'china:' + (o.title ?? 'best'),
      o.title ?? 'The Best China',
      e.stage > 1 ? 'BROKEN' : 'MENDED, NOT WELL',
      'use',
      o.text ?? 'From the good service, the one for twelve. It has been broken before, and somebody put it together again with brass, and turned the good side out. Tap it: that is not the note of a thing that holds.',
      e.stage > 1 ? ['Nobody need know'] : ['An ordinary blow only chips it', 'Give it something heavy'],
    );

  /* what stops you */
  const surface = surfaceNames.indexOf(lid ? 'stone' : 'glass');
  let mover: Mover | null = null;
  const solid = (which: (p: Piece) => boolean) => {
    if (mover) game.solids.removeMover(mover);
    mover = null;
    const g = parts.solid(which, surface);
    if (!g.getAttribute('position').count) return;
    mover = game.solids.addMover(new Mover(node, g));
    mover.owner = e;
  };
  solid(() => true);
  const { dispose } = e;
  e.dispose = () => {
    if (mover) game.solids.removeMover(mover);
    parts.mesh.dispose();
    parts.cracks.dispose();
    dispose?.();
  };

  /* the pieces, each on its own way once it goes */
  const bits: Flying[] = parts.list.map((piece) => ({ piece, at: piece.home.clone(), v: new T.Vector3(), turn: new T.Quaternion(), spin: new T.Vector3(), wait: 0, floor: -1e9, look: 0, state: 0, fell: 0, hits: 0 }));
  const pos = parts.mesh.getAttribute('position') as T.BufferAttribute,
    nor = parts.mesh.getAttribute('normal') as T.BufferAttribute;
  const draw = (f: Flying) => {
    const { from, to } = f.piece,
      gone = f.state === 3;
    for (let k = from; k < to; k++) {
      if (gone) {
        pos.setXYZ(k, f.at.x, f.at.y, f.at.z);
        continue;
      }
      a.fromArray(parts.own, k * 3).applyQuaternion(f.turn).add(f.at);
      b.fromArray(parts.nor, k * 3).applyQuaternion(f.turn);
      pos.setXYZ(k, a.x, a.y, a.z);
      nor.setXYZ(k, b.x, b.y, b.z);
    }
  };
  const drawn = () => {
    pos.needsUpdate = true;
    nor.needsUpdate = true;
  };
  /** The lid that has been off already: askew, and `up` metres above where it came down. */
  function seat(f: Flying, up: number) {
    f.at.copy(f.piece.home).y += 0.25 + up;
    f.at.x += 0.1;
    f.turn.setFromAxisAngle(n.set(0.35, 0, -0.94), 0.3 + up * 0.5);
  }
  /** Shaken apart a little: k metres, most where it was hit. */
  function part_(at: V3, dir: V3, k: number) {
    for (const f of bits) {
      if (f.state) continue;
      const far = f.piece.home.distanceTo(at),
        near = Math.exp(-far / (broad * 0.35)),
        s = Math.sin(f.piece.from * 12.9);
      f.at.copy(f.piece.home).addScaledVector(dir, k * near * (0.7 + 0.5 * s));
      f.turn.setFromAxisAngle(n.set(s, Math.cos(f.piece.from), Math.sin(f.piece.from * 7.7)).normalize(), k * near * 0.9);
      // A lid has jumped, and doesn't sit as it did: one sees in all the way round.
      if (form.cap && !f.piece.from) seat(f, 0);
      draw(f);
    }
    drawn();
  }

  let going = false,
    until = 0, // seconds before a lid lets go
    aloft = 0,
    shiver = 0,
    jolt = 9, // seconds since it was knocked off its feet
    leak = e.stage === 1 ? 1 : 0,
    tinkles = 0,
    quiet = 0,
    where = new T.Vector3(),
    way = new T.Vector3(0, -1, 0),
    last: Hit | undefined;

  function crack(at: V3, dir: V3, k: number) {
    e.stage = 1;
    parts.cracks.setDrawRange(0, Infinity);
    part_(at, dir, k);
  }
  /** What the first blow takes off already. */
  function shed(fresh: boolean) {
    const off = bits.filter((f) => f.piece.sheds && !f.state);
    if (!off.length) return;
    for (const f of off) {
      f.state = 1;
      f.wait = f.look = 0;
      f.v.copy(f.piece.out).setY(0).multiplyScalar(2.4).addScaledVector(way, 1.2).setY(5.4);
      f.spin.set((r.rand() - 0.5) * 9, 4, 7);
    }
    going = true;
    body.frustumCulled = false;
    solid((p) => !p.sheds);
    if (!fresh) for (let t = 0; t < 4 && going; t += 1 / 30) fly(1 / 30, false);
  }
  /**
   * Each stretch of crack stays until the pieces beside it are well on their way, or for a moment it would look whole again: so they are put in order, the one
   * furthest from the blow first, and what is drawn of them gets shorter.
   */
  const RUN = lid ? 11 : 17;
  let lasts: Float32Array | null = null;
  function outward() {
    const all = Object.values(parts.cracks.attributes) as T.BufferAttribute[],
      p = parts.cracks.getAttribute('position'),
      many = p.count / 3,
      far = Float32Array.from({ length: many }, (_, i) => a.fromBufferAttribute(p, i * 3).distanceTo(where)),
      order = [...far.keys()].sort((x, y) => far[y] - far[x]);
    for (const at of all) {
      const was = at.array.slice(),
        n = at.itemSize * 3;
      order.forEach((from, to) => at.array.set(was.subarray(from * n, from * n + n), to * n));
      at.needsUpdate = true;
    }
    lasts = Float32Array.from(order, (i) => far[i] / RUN + 0.1);
  }
  function release(fresh: boolean) {
    e.stage = 2;
    e.hit = undefined;
    e.wants = undefined;
    // While the blow holds everything still, the cracks stay: without them it would look whole again for that moment.
    cracks.visible = fresh;
    if (fresh) outward();
    solid((p) => p.stays);
    going = true;
    body.frustumCulled = false;
    const heavy = lid ? 0 : 1;
    for (const f of bits) {
      if (f.state) continue;
      if (f.piece.stays) {
        // What stays has been wrenched as well.
        f.at.copy(f.piece.home);
        f.turn.setFromAxisAngle(n.set(Math.sin(f.piece.from), 0, Math.cos(f.piece.from)), 0.05 * Math.sin(f.piece.from * 3.1));
        draw(f);
        continue;
      }
      const far = f.piece.home.distanceTo(where),
        near = Math.exp(-far / (broad * 0.3)),
        rnd = () => r.rand() - 0.5;
      f.state = 1;
      // It runs outward from the blow.
      f.wait = far / RUN;
      f.v
        .copy(way)
        .multiplyScalar(lid ? 1.2 + 2.5 * near : 2.6 + 6.5 * near)
        .addScaledVector(a.copy(f.piece.home).sub(where).normalize(), lid ? 0.3 : 1.3 + rnd())
        .addScaledVector(f.piece.out, (dish || lid ? 0 : 1.6) + rnd() * 0.4);
      f.v.y += heavy * (0.9 + r.rand() * 1.8);
      // End over end, away from the hammer.
      f.spin.copy(way).cross(UP).multiplyScalar(-(2 + 6 * near) * (0.6 + r.rand())).add(a.set(rnd() * 5, rnd() * 5, rnd() * 5));
      if (form.cap && !f.piece.from) f.v.set(way.x * 3.4 + 1.2, 7.6, way.z * 3.4), f.spin.multiplyScalar(0.7);
      if (lid) f.spin.set(rnd() * 5, rnd() * 3, rnd() * 5);
    }
    drawn();
    if (!fresh) {
      // Long ago, all this: it lies where it fell.
      for (let t = 0; t < 4 && going; t += 1 / 30) fly(1 / 30, false);
      quiet = 9;
    }
    o.open?.(fresh, last);
  }

  function fly(dt: number, loud: boolean) {
    let any = false;
    if (e.stage > 1 && cracks.visible) {
      aloft += dt;
      let left = lasts?.length ?? 0;
      while (left && lasts![left - 1] < aloft) left--;
      parts.cracks.setDrawRange(0, left * 3);
      cracks.visible = left > 0;
    }
    for (const f of bits) {
      if (f.state !== 1) continue;
      any = true;
      if (f.wait > 0) {
        f.wait -= dt;
        continue;
      }
      f.v.y -= G * dt;
      f.fell = Math.max(f.fell, -f.v.y);
      if ((f.look -= dt) <= 0) {
        // What is under it, and is there a wall in the way?
        f.look = 0.1;
        const from = put(a, f.at);
        from.y += 0.15;
        const h = game.solids.ray(from, DOWN, 60, mover ?? undefined);
        f.floor = h ? h.point.y - e.pos.y : -60;
        b.copy(f.v).applyQuaternion(turn).setY(0);
        const go = b.length();
        if (go > 0.6) {
          const w = game.solids.ray(from, b.divideScalar(go), go * 0.12 + f.piece.size * 0.4, mover ?? undefined);
          if (w) {
            n.copy(w.normal).applyQuaternion(unturn).setY(0);
            f.v.addScaledVector(n, -1.35 * Math.min(0, f.v.dot(n)));
            f.v.x *= 0.6;
            f.v.z *= 0.6;
          }
        }
      }
      f.at.addScaledVector(f.v, dt);
      const w = f.spin.length();
      if (w > 0.01) f.turn.premultiply(q.setFromAxisAngle(n.copy(f.spin).divideScalar(w), w * dt)).normalize();
      // How it stands on its edge just now, and which way up it will lie.
      b.copy(f.piece.out).applyQuaternion(f.turn);
      const rest = f.floor + (b.y < 0 ? f.piece.over : f.piece.under) + 0.012 + (f.piece.from % 7) * 0.004;
      const edge = f.piece.size * 0.55 * Math.sqrt(Math.max(0, 1 - b.y * b.y));
      if (f.at.y < rest + edge) {
        const hard = -f.v.y;
        if (hard > 1.2) {
          f.hits++;
          if (loud) strike(f, hard);
          if (hard > 15 && f.piece.size > 0.2 && f.piece.from % 5) {
            // Too far down to have come through it whole.
            f.state = 3;
            draw(f);
            continue;
          }
          f.v.y = hard * 0.2;
        } else f.v.y = 0;
        f.at.y = Math.max(f.at.y, Math.min(rest + edge, f.at.y + dt * 6));
        const drag = Math.exp(-dt * 7);
        f.v.x *= drag;
        f.v.z *= drag;
        f.spin.multiplyScalar(Math.exp(-dt * 9));
        // It falls over on its flat.
        n.set(0, b.y < 0 ? -1 : 1, 0);
        q.setFromUnitVectors(b, n).multiply(f.turn);
        q2.copy(f.turn).slerp(q, 1 - Math.exp(-dt * 13));
        f.turn.copy(q2);
        if (Math.abs(b.y) > 0.995 && f.v.lengthSq() < 0.05) {
          f.state = 2;
          f.turn.copy(q);
          f.at.y = rest;
        }
      }
      draw(f);
    }
    if (any) {
      drawn();
      if (e.stage < 2) return;
      // The light is that of where most of it is by now.
      lie.set(0, 0, 0);
      let n = 0;
      for (const f of bits) if (!f.piece.stays && f.state < 3) lie.add(f.at), n++;
      put(lie, lie.divideScalar(n || 1)).y += 0.4;
    } else {
      going = false;
      parts.mesh.computeBoundingSphere();
      body.frustumCulled = true;
    }
  }
  /** One piece meets the floor. */
  function strike(f: Flying, hard: number) {
    put(a, f.at);
    if (hard > 5) shards(game).burst(a.clone(), b.set(0, 0, 0).clone(), CREAM, hard > 14 ? 5 : 2, 0.055, 1.5);
    if (tinkles < 11 && quiet <= 0) {
      tinkles++;
      quiet = 0.03 + tinkles * 0.012;
      game.sound.play('china.fall', a, { gain: Math.min(1, 0.35 + f.piece.size * 0.5), pitch: Math.min(1.5, Math.max(0.75, 1.35 - f.piece.size * 0.5)) });
    }
  }

  const powder = (at: V3, dir: V3, count: number, speed: number) => game.fx.burst('dust', at, { dir, count, speed, color: 0xe9dcc6 });
  e.hit = (hit, g): HitResult => {
    if (e.stage > 1 || until > 0) return 'none';
    const heavy = hit.from === g.player ? g.player.crook === 'weight' : hit.kind === 'slam';
    if (lid) {
      // One walks and fights on it: only what comes down on it counts, and only if it does come down on it.
      const p = a.copy(hit.from?.pos ?? hit.at).applyMatrix4(back);
      if (Math.abs(p.x) > wide * 0.42 || Math.abs(p.z) > high * 0.42) return 'none';
    }
    const at = hit.at.clone();
    if (dish) {
      // The blow lands on the face of it, in front of whoever struck, and not on the line down its middle that the search goes by.
      a.copy(hit.from?.pos ?? hit.at).setY((hit.from?.pos.y ?? hit.at.y) + 0.85).applyMatrix4(back);
      a.x = Math.min(wide * 0.36, Math.max(-wide * 0.36, a.x));
      a.y = Math.min(tall * 0.8, Math.max(0.3, a.y));
      a.z = 0.1 * Math.sign(a.z || 1);
      at.copy(a).applyMatrix4(node.matrixWorld);
    } else if (lid) at.copy(hit.from?.pos ?? hit.at).setY(e.pos.y + 0.1);
    last = hit;
    where.copy(at).applyMatrix4(back);
    way.copy(lid ? DOWN : hit.dir).applyQuaternion(unturn);
    if (dish) way.set(way.x * 0.35, 0, Math.sign(way.z || -1)).normalize();
    const away = hit.dir.clone().negate();
    if (!heavy) {
      shiver = Math.max(shiver, 0.5);
      g.sound.play('china.chip', at);
      powder(at, away, 5, 1.4);
      shards(g).burst(at, away.multiplyScalar(1.4), CREAM, 3, 0.045, 1.5);
      // A little always runs out of the cracks.
      powder(put(b, bits[(where.x * 7 + 40 | 0) % bits.length].piece.home).clone(), DOWN, 3, 0.5);
      if (!o.tap?.(hit) && g.time - said > 9) {
        said = g.time;
        g.ui.toast(lid ? 'It gives a dull note, and holds. Something heavy would go through.' : 'It gives a dull note, and chips. It wants something heavier.');
      }
      return 'clink';
    }
    said = g.time;
    if (lid) {
      // The breath before it goes.
      until = 0.46;
      crack(where, way, 0.07);
      leak = 1.6;
      r.set(o.id, 2);
      g.hitstop(0.09);
      g.shake(0.35, at);
      g.sound.play('china.crack', at);
      g.sound.play('china.give', at);
      powder(at, UP, 14, 2.4);
      return 'hurt';
    }
    if (e.stage + 1 < blows) {
      crack(where, way, dish ? 0.075 : 0.13);
      shed(true);
      if (!dish) jolt = 0;
      leak = dish ? 1.5 : 2.2;
      o.knock?.(hit);
      shiver = 1;
      r.set(o.id, 1);
      g.hitstop(0.075);
      g.sound.play('china.crack', at);
      powder(at, away, 9, 2);
      shards(g).burst(at, a.copy(away).multiplyScalar(2).clone(), CREAM, 8, 0.07, 1.6);
      return 'hurt';
    }
    r.set(o.id, 2);
    burst(at, hit.dir);
    return 'hurt';
  };
  function burst(at: V3, dir: V3) {
    parts.cracks.setDrawRange(0, Infinity);
    if (!lid) part_(where, way, 0.22);
    release(true);
    game.hitstop(lid ? 0.05 : 0.12);
    game.shake(lid ? 0.4 : 0.55, at);
    (game as Loom).rigging.kick(dir, 0.6);
    game.sound.play('china.break', at, { gain: Math.min(1, 0.65 + broad * 0.12), pitch: Math.min(1.35, Math.max(0.92, 1.5 - broad * 0.17)) });
    shards(game).burst(at.clone(), dir.clone().multiplyScalar(lid ? 1 : 3.4), CREAM, 16, 0.075, 1.7);
    powder(at, dir, 22, 3.4);
    game.fx.burst('smoke', at, { count: 3, color: 0xe9dcc6, speed: 0.8, size: 0.9 });
    game.bus.emit('noise', { at, radius: 14, kind: 'break', source: game.player });
  }

  let first = true;
  e.update = (dt, g) => {
    if (first) {
      first = false;
      if (e.stage === 2) return release(false);
      if (e.stage === 1) crack(where.set(0, tall / 2, 0), way.set(0, 0, -1), 0.05), shed(false);
    }
    skin.light((game as Loom).light, lie, dt);
    quiet -= dt;
    if (until > 0) {
      // Sagging, and saying so.
      part_(where, way, 0.07 + 0.1 * (1 - until / 0.46) ** 2);
      if (Math.random() < dt * 30) powder(put(b, bits[(Math.random() * bits.length) | 0].piece.home).clone(), DOWN, 2, 0.8);
      if ((until -= dt) <= 0) burst(put(b, where).clone(), DOWN);
      return;
    }
    if (e.stage < 2) {
      if (shiver > 0.01) {
        shiver *= Math.exp(-dt * 9);
        node.rotation.z = Math.sin(g.time * 95) * 0.006 * shiver;
        node.position.x = e.pos.x + Math.sin(g.time * 120) * 0.012 * shiver;
      }
      if (jolt < 1.6) {
        // Off its feet, down again, and rocking till it has found them.
        jolt += dt;
        const hop = Math.max(0, 3.1 * jolt - 12 * jolt * jolt) || Math.max(0, 1.3 * (jolt - 0.26) - 12 * (jolt - 0.26) ** 2),
          rock = jolt < 1.6 ? 0.2 * Math.exp(-3.4 * jolt) * Math.sin(jolt * 13) : 0;
        if (jolt - dt < 0.26 && jolt >= 0.26) {
          g.sound.play('china.fall', e.pos, { pitch: 0.7 });
          powder(e.pos, UP, 9, 1.6);
        }
        a.copy(way).applyQuaternion(turn).setY(0).normalize().cross(UP);
        node.quaternion.setFromAxisAngle(a, -rock).multiply(turn);
        node.position.y = e.pos.y + hop + Math.abs(rock) * broad * 0.25;
        if (form.cap && !bits[0].state) seat(bits[0], Math.max(0, 5 * jolt - 11 * jolt * jolt)), draw(bits[0]), drawn();
      }
      if (going) fly(Math.min(dt, 1 / 30), true);
      leak += ((e.stage ? 0.8 : 0.32) - leak) * (1 - Math.exp(-dt * 3));
      // Its light is on the side one breaks it from. From underneath it is china against the day, and no lamp.
      if (light && !(lid && (g as Loom).camera.position.y < e.pos.y)) chemistry(g).strokes.card(put(a, b.set(0, lid ? 0.35 : tall * 0.52, 0)), broad * (0.9 + 0.12 * leak), 'halo', 0, ink.setHex(light), 0.3 * leak * (0.9 + 0.1 * Math.sin(g.time * 2.3)), 1);
      return;
    }
    // In pieces it is no lamp any more, only china.
    skin.uniforms.uLift.value += (0.5 - skin.uniforms.uLift.value) * (1 - Math.exp(-dt * 6));
    if (going) fly(Math.min(dt, 1 / 30), true);
    // Whoever walks through it kicks it about.
    const p = g.player;
    a.copy(p.vel).setY(0);
    const speed = a.length();
    if (speed < 2.5 || !p.grounded || p.pos.distanceTo(e.pos) > 9) return;
    b.copy(p.pos).applyMatrix4(back);
    for (const f of bits) {
      if (f.state !== 2 || f.piece.size > 0.75 || Math.hypot(f.at.x - b.x, f.at.z - b.z) > 0.42 || Math.abs(f.at.y - b.y) > 0.6) continue;
      f.state = 1;
      f.look = 0;
      f.wait = 0;
      f.v.copy(a).applyQuaternion(unturn).multiplyScalar(0.55).setY(1.3);
      f.spin.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6);
      going = true;
      if (quiet <= 0) {
        quiet = 0.12;
        g.sound.play('china.fall', p.pos, { gain: 0.45, pitch: 1.25 });
      }
    }
  };
  return r.add(e);
}
