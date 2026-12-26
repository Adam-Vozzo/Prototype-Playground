/**
 * Teasel: a burr with a face in it, always slightly put out. Startle it and it shuts, winds itself up and rolls at you. Shut, it is
 * a ball, and does what a ball does: runs downhill, comes back off walls, and goes a long way if you hit it. What it wants is to be
 * somewhere else without walking there, so it hooks itself to anything woolly that goes by, and rides.
 */
import * as T from 'three';
import type { Entity, Hit, HitResult, SoundLoop } from '../game/types';
import { opine } from './relations';
import { dread, foremost, investigate, panic, shelter, sleep, wander, type Behaviour, type Known } from './brain';
import type { Creature, Nature } from './creature';
import { clamp, flat } from './society';

const TELL = 0.72; // seconds it winds up for
const HOOKED = 2; // riders one animal will put up with
/** Who is carrying whom. */
const riders = new WeakMap<Entity, Set<Creature>>();
const p = new T.Vector3(),
  to = new T.Vector3();
/** Wool, cloth or paper, and big enough to go by on. */
const woolly = (e: Entity) => !e.gone && !!(e.traits?.soft || e.traits?.flammable) && (e.mass ?? 0) >= 12 && e.vel !== undefined && !e.tags.has('prop');

const teasel: Nature = {
  species: 'teasel',
  body: { radius: 0.36, height: 0.75, step: 0.32, up: 0.5, across: 0, drop: 4, climb: false, wade: 0.5 },
  hp: 20,
  mass: 7,
  nourish: 1,
  traits: { flammable: 4 },
  poise: 99,
  daze: 0.8,
  pace: { walk: 1, run: 3.4, accel: 16, turn: 7 },
  sight: { range: 13, cone: -0.2 },
  hearing: 1.1,
  appetite: 260,
  stamina: 260,
  voice: { hurt: 'teasel.hurt', death: 'teasel.death' },
  sizes: (rand) => 0.72 + rand() * 0.34,
  mind(c) {
    const { game } = c,
      { temper } = c.self;
    let shut = false,
      since = 0, // seconds shut and not moving
      host: Entity | null = null,
      ride = 0,
      off = 0, // not again before then
      from: Entity | null = null, // who sent it rolling
      sent = -9,
      loop: SoundLoop | null = null;
    const was = new T.Vector3(),
      hostWas = new T.Vector3(),
      seat = { turn: 0, out: 0, up: 0 },
      touched = new Map<Entity, number>();
    const r = c.body.radius * (c.height / 0.8);

    const close = () => {
      if (!shut) since = 0;
      shut = true;
      c.halt();
    };
    /** Send it off like a ball. */
    const roll = (x: number, y: number, z: number, by: Entity | null) => {
      close();
      from = by;
      sent = game.time;
      since = 0;
      c.launch(x, y, z, 0.3);
      was.copy(c.vel);
    };
    const letGo = (x: number, y: number, z: number) => {
      if (!host) return;
      riders.get(host)?.delete(c);
      touched.set(host, game.time + 2.5);
      host = null;
      off = game.time + 9 + c.rand() * 12;
      c.mode = 'walk';
      c.immovable = false;
      roll(x, y, z, null);
      game.fx.burst('lint', c.pos, { count: 5, speed: 1.5 });
    };
    const hook = (e: Entity) => {
      const on = riders.get(e) ?? new Set<Creature>();
      riders.set(e, on);
      for (const o of on) if (o.gone || o.dead) on.delete(o);
      if (on.size >= HOOKED || c.dead) return false;
      on.add(c);
      host = e;
      hostWas.copy(e.vel);
      ride = 22 + c.rand() * 30;
      // Where it hit, if that is somewhere it can sit, and never in anybody's face.
      const a = Math.atan2(c.pos.x - e.pos.x, c.pos.z - e.pos.z) - e.yaw;
      let turn = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(turn) < 1.5) turn = 1.5 * (Math.sign(turn) || 1);
      if (on.size > 1) for (const o of on) if (o !== c && o.pos.distanceTo(c.pos) < r * 2.2) turn = -turn;
      seat.turn = turn;
      seat.out = Math.max(0.12, e.radius * 0.92) + r * 0.45;
      seat.up = clamp(c.pos.y + c.vel.y * 0.04 - e.pos.y, e.height * 0.3, e.height * 0.62);
      // Some are a good deal bigger than they are round: feel for the outside of it.
      const b = e.yaw + turn;
      p.set(e.pos.x + Math.sin(b) * 5, e.pos.y + seat.up, e.pos.z + Math.cos(b) * 5);
      const skin = game.solids.ray(p, to.set(-Math.sin(b), 0, -Math.cos(b)), 5);
      if (skin?.mover?.owner === e) seat.out = 5 - skin.distance + r * 0.3;
      c.mode = 'root';
      c.immovable = true;
      c.vel.set(0, 0, 0);
      c.say('teasel.stick', 7, 'rustle');
      game.fx.burst('lint', c.pos, { count: 6, speed: 1.2 });
      if (e.tags.has('creature')) opine(e as Creature, c, -0.04);
      return true;
    };

    /** Nothing goes on hitting it: the first blow lands and the rest send it down the road. */
    const plain = c.hit.bind(c);
    c.hit = (hit: Hit, g): HitResult => {
      if (c.dead || c.gone || /burn|shock|beat|drown|fall/.test(hit.kind)) {
        const out = plain(hit, g);
        if (host && !c.dead) letGo(hit.dir.x * 3, 4, hit.dir.z * 3);
        return out;
      }
      const armoured = shut || !!host;
      let out: HitResult = 'hurt';
      if (armoured) {
        if (hit.kind === 'pin') return 'clink';
        c.rig.flash(1);
        g.sound.play('teasel.hurt', c.pos, { pitch: c.self.pitch * 1.1 });
        if (hit.from) {
          opine(c, hit.from, -0.05);
          c.senses.told(hit.from, hit.from.pos, 1);
        }
      } else out = plain(hit, g);
      if (c.dead) return out;
      const { dir } = hit,
        k = 6.5 + Math.min(9, hit.knock * 1.15),
        flatly = Math.hypot(dir.x, dir.z) || 1;
      if (host) letGo(dir.x * 4, 4, dir.z * 4);
      const down = hit.kind === 'plunge';
      roll((dir.x / flatly) * k * (down ? 0.4 : 1), down ? 6 : 3.4 + Math.max(0, dir.y) * k * 0.5, (dir.z / flatly) * k * (down ? 0.4 : 1), hit.from);
      return out;
    };
    /** Anything that bites what it is sitting on gets it in the mouth. */
    const bitten = game.bus.on('hit', ({ target, hit }) => {
      const by = hit.from;
      if (!host || target !== host || !by || by === host || by === c || !/bite|claw|slam|strike/.test(hit.kind) || by.pos.distanceTo(host.pos) > 5) return;
      to.copy(by.pos).sub(c.pos).setY(0).normalize();
      const at = by;
      letGo(to.x * 9, 2.5, to.z * 9);
      touched.delete(at);
    });

    /** Into somebody. True when it is now sitting on them. */
    const meet = (e: Entity, speed: number, up: number) => {
      const v = c.vel;
      touched.set(e, game.time + 1.1);
      const kin = (e as Partial<Creature>).species === c.species;
      // Its own idea, and it spares its friends. Somebody else's, and it has no say.
      const friend = !kin && !from && c.known.some((k) => k.who === e && k.bond === 'tolerates');
      if (kin || (!friend && speed > 4.2)) c.strike(e, 'throw', kin ? 0 : 1, 3 + speed * 0.5, 0.35);
      if (!kin && e !== from && woolly(e) && hook(e)) return true;
      // Off again the way it came, higher and slower.
      p.copy(c.pos).sub(e.pos).setY(0).normalize();
      const into = v.x * p.x + v.z * p.z;
      if (into < 0) {
        v.x -= p.x * into * 1.5;
        v.z -= p.z * into * 1.5;
      }
      c.launch(v.x * 0.7, Math.max(up, 2.6), v.z * 0.7, 0.25);
      was.copy(c.vel);
      knock(speed);
      return false;
    };
    /** Being a ball. */
    const tumble = (dt: number) => {
      const v = c.vel;
      if (c.mode === 'leap') return;
      // A wall takes the speed that went into it. Give half of it back.
      const lx = was.x - v.x,
        lz = was.z - v.z;
      if (lx * lx + lz * lz > 1.4 && lx * was.x + lz * was.z > 0) {
        v.x -= lx * 0.55;
        v.z -= lz * 0.55;
        knock(Math.hypot(lx, lz));
        // Not everything that feels like a wall is one.
        const wall = game.solids.ray(p.copy(c.pos).setY(c.pos.y + r), to.set(lx, 0, lz).normalize(), r + 0.7),
          whose = wall?.mover?.owner;
        if (whose?.hit && !whose.gone && (touched.get(whose) ?? 0) < game.time && !(whose === from && game.time - sent < 0.5) && meet(whose, Math.hypot(lx, lz), v.y)) return;
      }
      let up = v.y;
      if (c.grounded && was.y < -2.6) {
        up = -was.y * 0.42;
        knock(-was.y);
      }
      const n = c.slope,
        speed = Math.hypot(v.x, v.z);
      if (c.grounded) {
        // Slopes are the whole point.
        v.x += n.x * n.y * 17 * dt;
        v.z += n.z * n.y * 17 * dt;
        const drag = Math.exp(-dt * (n.y > 0.985 ? 0.55 + 1.6 * clamp(1 - speed / 2.4) : 0.12));
        v.x *= drag;
        v.z *= drag;
      }
      const top = 15 / Math.max(15, Math.hypot(v.x, v.z));
      c.launch(v.x * top, up, v.z * top, 0.25);
      was.copy(c.vel);
      if (speed > 1.1) since = 0;
      else since += dt;
      if (speed > 1.4 && c.grounded) {
        loop ??= game.sound.loop?.('teasel.roll', () => c.pos, { level: 0 }) ?? null;
        if (loop) {
          loop.level(clamp(speed / 9));
          loop.pitch(0.85 + speed * 0.03);
        }
        if ((noisy -= dt * speed) < 0) {
          noisy = 4;
          game.bus.emit('noise', { at: c.pos.clone(), radius: Math.min(9, 3 + speed * 0.5), source: c, kind: 'rattle' });
          if (speed > 4) game.fx.burst('dust', c.pos, { count: 2, speed: 0.7 });
        }
      } else loop?.level(0);
      if (speed + Math.abs(up) < 2.4) return;
      for (const e of c.society.bodies) {
        if (e === c || e.gone || e === c.carriedBy || !e.hit || (touched.get(e) ?? 0) > game.time) continue;
        const d = flat(e.pos, c.pos);
        if (d > e.radius + r + 0.12 || c.pos.y > e.pos.y + e.height || c.pos.y + r * 2 < e.pos.y) continue;
        // It is no harm to whoever hit it, for as long as it takes to leave.
        if (e === from && game.time - sent < 0.5) continue;
        meet(e, speed, up);
        return;
      }
    };
    let noisy = 0;
    const knock = (v: number) => {
      if (v < 2) return;
      game.sound.play('teasel.stick', c.pos, { gain: clamp(v / 12), pitch: 0.8 });
      if (v > 5) game.fx.burst('dust', c.pos, { count: 4, speed: 1.2 });
    };

    /** Where it is sitting, as its seat moves about. */
    const cling = (dt: number) => {
      const e = host!;
      ride -= dt;
      const jolt = hostWas.distanceTo(e.vel);
      hostWas.lerp(e.vel, 1 - Math.exp(-dt * 14));
      if (e.gone || (e as Partial<Creature>).dead || e.carriedBy) return letGo(0, 3, 0);
      const a = e.yaw + seat.turn;
      if (ride < 0 || jolt > 7.5) return letGo(Math.sin(a) * (3 + jolt * 0.4), 3.4, Math.cos(a) * (3 + jolt * 0.4));
      const jog = Math.sin(game.time * 11) * 0.02 * Math.min(1, e.vel.length() / 3);
      p.set(e.pos.x + Math.sin(a) * seat.out, e.pos.y + seat.up + jog - r * 0.6, e.pos.z + Math.cos(a) * seat.out);
      c.root.lerp(p, 1 - Math.exp(-dt * 40));
      c.up.set(0, 1, 0);
      c.yaw = a;
      // Hooks in the coat: small things feel the weight of it.
      if (e.matter && (e.mass ?? 1) < 200) e.matter.snared = Math.max(e.matter.snared, 0.26);
      // What it finds in there is most of what it lives on.
      c.needs.hunger = clamp(c.needs.hunger - dt * 0.03);
      if (c.needs.hunger > 0.3 && c.rand() < dt * 0.1) c.feed(0.1, 'lint', 0);
      if (e.tags.has('creature') && c.rand() < dt * 0.4) opine(c, e, 0.02);
    };

    c.each = (dt) => {
      if (!host && c.hands && game.time - c.hands.when < 0.12 && c.vel.lengthSq() > 9) {
        const { x, y, z } = c.vel;
        roll(x, y, z, c.hands.who);
        c.hands = null;
      }
      c.carry = shut && !host;
      c.radius = host ? 0.05 : r;
      if (host) return cling(dt);
      if (shut) tumble(dt);
      else if (loop) {
        loop.stop();
        loop = null;
      }
    };
    c.rung = (ring) => {
      if (host && ring.loud > 0.4) letGo(0, 4, 0);
      else if (ring.loud > 0.55 && !shut) close();
      return false;
    };
    c.heard = (_n, loud) => {
      if (loud > 0.72 && !shut && !host && c.rand() < 0.4 + temper.nervous * 0.5) close();
    };
    c.slain = () => {
      shut = false;
      if (host) {
        riders.get(host)?.delete(c);
        host = null;
      }
      loop?.stop();
      loop = null;
    };
    c.ended = () => {
      bitten();
      loop?.stop();
      if (host) riders.get(host)?.delete(c);
    };

    const ball: Behaviour = {
      name: 'being a ball',
      urgent: true,
      want: () => (shut && !host ? 0.97 : 0),
      run() {
        if (!shut) return;
        const speed = Math.hypot(c.vel.x, c.vel.z);
        c.doing = speed > 1 ? 'rolling' : 'shut until further notice';
        c.play(speed > 0.9 || !c.grounded ? 'roll' : 'curl');
        const worry = dread(c),
          stay = 1.5 + temper.nervous * 1.6 + (worry && worry.level > 0.25 ? 3 : 0);
        if (since > stay) {
          shut = false;
          since = 0;
          c.vel.set(0, 0, 0);
          c.play('recover', 0.5, true);
        }
      },
    };
    const riding: Behaviour = {
      name: 'riding',
      urgent: true,
      want: () => (host ? 0.98 : 0),
      run() {
        c.doing = `riding on ${host?.name ?? 'somebody'}`;
        c.play('stuck');
      },
    };
    /** Shut, rock back, and go. For things that startle it, and for things it would like a lift from. */
    const rollAt = (name: string, pick: () => Known | null, want: (k: Known) => number, cross: boolean): Behaviour => {
      let t = 0,
        go = false,
        wait = game.time + c.rand() * 4;
      return {
        name,
        want() {
          if (shut || host || (game.time < wait && !go)) return 0;
          const k = pick();
          return k && k.ghost.certainty > 0.5 ? want(k) : 0;
        },
        enter() {
          t = 0;
          go = false;
          if (cross) c.say('teasel.alert', 8, 'alarm');
        },
        run(dt) {
          const k = pick();
          if (!k) return c.play('alert');
          c.target = cross ? k.who : null;
          // Too far to roll. It walks over, in a manner that suggests it was going there anyway.
          if (!cross && !go && k.d > 6) {
            if (c.go(k.ghost.pos, c.nature.pace.walk * 1.5, 5) === 'lost' || (t += dt) > 14) {
              t = 0;
              wait = game.time + 5;
            }
            return;
          }
          if (!cross && !go && t > 3) t = 0;
          c.watch(k.ghost.pos, 1.4);
          t += dt;
          if (!go) {
            c.menace = cross ? 0.4 : 0;
            if (cross) c.play('alert');
            else c.play('idle');
            const clear = k.ghost.visible && Math.abs(k.ghost.pos.y - c.pos.y) < 2.5 && k.d > 1.2;
            if (t > (cross ? 0.5 : 0.2) && clear && (!cross || c.society.mayAttack(c, k.who))) {
              go = true;
              t = 0;
              c.busy = TELL + 0.1;
              if (cross) c.say('teasel.tell', 10, 'growl');
            } else if (t > 3) wait = game.time + 3;
            return;
          }
          c.menace = cross ? 0.9 : 0;
          c.play('windup', TELL);
          if (t < TELL) return;
          go = false;
          wait = game.time + (cross ? 5 + c.rand() * 4 : 7 + c.rand() * 14);
          c.busy = 0;
          c.menace = 0;
          const fast = cross ? 9.5 : 6.2;
          // Where they will be, if they don't think of moving.
          to.copy(k.ghost.pos).addScaledVector(k.ghost.vel, clamp(k.d / fast) * 0.7).sub(c.pos).setY(0).normalize();
          roll(to.x * fast, 1.6, to.z * fast, null);
        },
        leave() {
          go = false;
          c.menace = 0;
        },
      };
    };
    const lift = () => (game.time < off ? null : (c.known.find((k) => k.bond === 'tolerates' && k.d < 14 && k.d > 1.6 && woolly(k.who) && (riders.get(k.who)?.size ?? 0) < HOOKED) ?? null));
    const flinch: Behaviour = {
      name: 'thinking better of it',
      urgent: true,
      want() {
        const d = dread(c);
        return !shut && !host && d ? d.level * 1.2 : 0;
      },
      run() {
        const d = dread(c);
        if (!d) return;
        c.target = d.of.who;
        // It knows that it can't outrun anything. It can be very unpleasant to pick up.
        if (d.of.d < 4.5) return close();
        const away = c.nav?.refuge(c.pos, d.of.ghost.pos, c.body, c.rand, c.home);
        if (away) c.go(away, c.nature.pace.run, 0.6, 'flee');
        else close();
      },
    };
    let tuft: Entity | null = null,
      seek = 0,
      chew = 0;
    const nibble: Behaviour = {
      name: 'going through some lint',
      want() {
        if (c.needs.hunger < 0.25) return 0;
        if (!tuft || tuft.gone || (seek -= 0.2) <= 0) {
          seek = 3;
          tuft = null;
          let far = 15;
          for (const e of game.things.all) {
            if (e.kind !== 'lint' || e.gone || e.carriedBy || Math.abs(e.pos.y - c.pos.y) > 3 || (e.matter?.heat ?? 0) >= 1) continue;
            const d = e.pos.distanceTo(c.pos);
            if (d < far) {
              far = d;
              tuft = e;
            }
          }
        }
        return tuft ? 0.15 + 0.4 * c.needs.hunger : 0;
      },
      run(dt) {
        const food = tuft;
        if (!food || food.gone) return c.play('graze');
        const went = c.go(food.pos, c.nature.pace.walk * 1.3, 0.5);
        if (went === 'lost') tuft = null;
        if (went !== 'there') return;
        c.watch(food.pos);
        c.play('graze');
        if ((chew += dt) < 1.3) return;
        chew = 0;
        if (food.bite ? food.bite(game) : (food.gone = true)) c.feed(0.24, 'lint', 0);
      },
    };
    let next = game.time + 12 + c.rand() * 30;
    /** There is a hill, and it is on top of it. */
    const downhill: Behaviour = {
      name: 'going down a hill',
      want: () => (game.time > next && c.grounded && c.slope.y < 0.975 && !shut && !host ? 0.36 : 0),
      run() {
        c.play('windup', TELL);
        if (c.actTime < TELL * 0.8) return;
        next = game.time + 25 + c.rand() * 40;
        roll(c.slope.x * 9, 1.2, c.slope.z * 9, null);
      },
    };
    return [
      panic(c),
      riding,
      ball,
      flinch,
      shelter(c, { speed: 3, resting: 'sleep' }),
      rollAt('seeing red', () => foremost(c, 'rivals', 8), (k) => 0.34 + 0.45 * k.force + 0.1 * temper.bold, true),
      rollAt('looking for a lift', lift, () => 0.3 + 0.12 * temper.sociable, false),
      nibble,
      downhill,
      sleep(c, { speed: 1, at: () => c.den ?? c.pos }),
      investigate(c, { speed: 1.4, interest: (kind) => (/eat|chatter|rustle/.test(kind) ? 0.5 : 0) }),
      wander(c, { speed: 0.9, far: 7, pause: [2, 9], idle: () => void c.play((game.time * 0.17 + c.id * 0.37) % 1 < 0.6 ? 'idle' : 'graze') }),
    ];
  },
};
export default teasel;
