import * as T from 'three';
import type { Game, Player } from '../game/types';
import type { Tuned } from '../game/tuning';
import { thing } from '../game/registry';
import { makeHero } from './hero';
import type { Loom } from '../game/game';

/** STAND-IN controller: run, jump, strike. The player agent owns this file and replaces it. */
export async function makePlayer(game: Game): Promise<Player> {
  const hero = await makeHero();
  const mid = new T.Vector3();
  const p: Player = {
    ...thing('hero', hero.node, ['player']),
    radius: 0.28,
    height: 1.35,
    move: 'ground',
    moveTime: 0,
    grounded: false,
    groundSurface: 'stone',
    groundNormal: new T.Vector3(0, 1, 0),
    wallNormal: null,
    wish: new T.Vector3(),
    attack: null,
    aiming: false,
    aim: new T.Vector3(),
    lens: false,
    lock: null,
    line: null,
    carrying: null,
    crouch: false,
    visibility: 1,
    landed: 0,
    hp: 5,
    hpMax: 5,
    thread: 4,
    threadMax: 9,
    food: 2,
    foodMax: 7,
    foodSleep: 4,
    pins: 3,
    pinsMax: 3,
    notions: new Map(Object.entries(game.save.notions)),
    lint: game.save.lint,
    matter: { wet: 0, heat: 0, charge: 0, snared: 0 },
    mass: 34,
    seizedBy: null,
    cutLine() {},
    seize: () => false,
    letGo() {},
    skin: hero.skin,
    hit(hit, g) {
      return p.hurt(hit, g);
    },
    hurt(hit) {
      if (game.cheats.god) return 'none';
      p.hp = Math.max(0, p.hp - hit.damage);
      p.vel.addScaledVector(hit.dir, hit.knock);
      return 'hurt';
    },
    heal(n) {
      p.hp = Math.min(p.hpMax, p.hp + n);
    },
    feed(n) {
      p.food = Math.min(p.foodMax, p.food + n);
    },
    place(pos, yaw) {
      p.pos.copy(pos);
      p.vel.set(0, 0, 0);
      p.yaw = yaw;
    },
    freeze() {},
    launch(v) {
      p.vel.copy(v);
      p.grounded = false;
    },
    update(dt, g) {
      const t = g.tuning as Tuned,
        yaw = (g as Loom).rigging.yaw;
      const { x, y } = g.input.move;
      p.wish.set(Math.sin(yaw) * y - Math.cos(yaw) * x, 0, Math.cos(yaw) * y + Math.sin(yaw) * x);
      const a = p.grounded ? t.move.accel : t.move.airAccel;
      const want = p.wish.clone().multiplyScalar(g.input.held('dash') ? t.move.sprint : t.move.run);
      const dv = want.sub(p.vel).setY(0);
      p.vel.add(dv.clampLength(0, a * dt));
      if (p.wish.lengthSq() > 0.01) {
        const to = Math.atan2(p.wish.x, p.wish.z);
        p.yaw += Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)) * (1 - Math.exp(-dt * t.move.turn));
      }
      if (p.grounded && g.input.buffered('jump', t.move.buffer)) {
        g.input.consume('jump');
        p.vel.y = t.jump.speed;
        p.grounded = false;
        g.bus.emit('jump', { at: p.pos, kind: 'ground' });
      }
      const was = p.grounded;
      p.vel.y -= (p.vel.y > 0 ? t.jump.rise : t.jump.fall) * dt;
      p.vel.y = Math.max(p.vel.y, -t.jump.max);
      const r = g.solids.move(p.pos, p.vel.clone().multiplyScalar(dt), p.radius, p.height, { step: 0.4, snap: was && p.vel.y <= 0 ? 0.35 : 0 });
      p.landed = 0;
      if (r.grounded && p.vel.y <= 0) {
        if (!was) {
          p.landed = -p.vel.y;
          g.bus.emit('land', { at: p.pos, surface: r.surface, speed: p.landed });
        }
        p.vel.y = 0;
      }
      p.grounded = r.grounded && p.vel.y <= 0;
      p.move = p.grounded ? 'ground' : 'air';
      p.lens = g.input.held('lens');
      if (p.pos.y < g.area.floor) p.place(g.area.spawns.start.pos, 0);
      if (g.input.pressed('strike'))
        for (const e of g.things.near(mid.copy(p.pos).setY(p.pos.y + 0.7), t.combat.reach))
          if (e !== p && e.hit)
            e.hit({ kind: 'strike', damage: t.combat.damage, from: p, at: e.pos.clone(), dir: e.pos.clone().sub(p.pos).setY(0).normalize(), knock: t.combat.knock }, g);
      if (g.input.pressed('use'))
        for (const e of g.things.near(p.pos, 2)) if (e.interact && e.interact.ready?.() !== false) return e.interact.use(g);
      hero.skin.light((g as Loom).light, mid.copy(p.pos).setY(p.pos.y + 0.8), dt);
      hero.update(dt, p, g);
    },
    dispose() {
      hero.dispose();
    },
  };
  return p;
}
