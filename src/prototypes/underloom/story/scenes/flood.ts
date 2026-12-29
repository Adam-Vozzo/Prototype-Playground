/**
 * Two short scenes that answer each other. `flood`: the Treadler lets go, and what she held back comes up in Selvage. `pim.drain`: Pim goes down the drain
 * after the hat that stops it. The square loses its lights in the one, from the basin outwards, down to a candle in Oakum's window; the other begins with that
 * candle and gives them back.
 * What they do to the town they do through story/tide.ts, and put back; what lasts is in `after`, seen or skipped.
 */
import * as T from 'three';
import type { Loom } from '../../game/game';
import type { Entity, Game, V3 } from '../../game/types';
import type { Person } from '../../people/people';
import { focusOf } from '../../game/registry';
import { chemistry } from '../../sim/elements';
import type { Stage } from '../director';
import type { SceneBook } from '../scenes';
import { tideOf, type Tide } from '../tide';
import { face, v } from './parts';

const town = 'selvage.town:start';
const mix = T.MathUtils.lerp;
const smooth = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b);
const silver = new T.Color(0xd4f2ea);

/** Out of the picture, and back to where they stood when it is over. */
function away(s: Stage) {
  const { player, rigging } = s.game as Loom,
    at = player.pos.clone(),
    { yaw } = player,
    look = [rigging.yaw, rigging.pitch];
  let off = false;
  // In the picture they stay where they were: whoever is in deep water goes up like a cork otherwise, with nobody swimming.
  s.every(() => {
    player.node.visible = !off;
    if (!off) player.pos.copy(at), player.vel.set(0, 0, 0);
  });
  const show = () => ((off = false), (player.node.visible = true));
  s.finally(show);
  return {
    hide: () => ((off = true), (player.node.visible = false)),
    back() {
      show();
      player.place(at, yaw);
      rigging.reset(s.game as Loom);
      [rigging.yaw, rigging.pitch] = look;
    },
  };
}
/** Air going up from a place that may move, as long as `on` says. */
function bubbles(s: Stage, from: () => V3, rate: () => number, high: number, fast = 2.2, spread = 0.25) {
  const list: { at: V3; t: number; k: number }[] = [];
  let due = 0;
  s.every((dt, t) => {
    for (due += rate() * dt; due >= 1; due--) list.push({ at: from().clone().add(v((Math.random() - 0.5) * spread, 0, (Math.random() - 0.5) * spread)), t: 0, k: 0.05 + Math.random() * 0.12 });
    const { strokes } = chemistry(s.game);
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i];
      q.t += dt;
      q.at.y += dt * fast * (0.7 + q.k * 3);
      q.at.x += Math.sin(t * 5 + q.k * 90) * dt * 0.15;
      if (q.t * fast > high) list.splice(i, 1);
      else strokes.card(q.at, q.k * (1 + q.t * 0.4), 'bubble', 0, silver, 0.9 * Math.min(1, q.t * 6), 0.2);
    }
  });
}
/** The way back is in one's hand before it is wanted, or it would be dark for as long as it takes to put up. */
const expect = (game: Game, room: string) => (game as Loom).world?.expect(room);
/** Water thrown up: thin streaks of it, no puffs. */
const spray = (s: Stage, at: V3, dir: V3, n: number) => s.skipped || s.game.fx.streaks(at, dir, n, 0x9db8c0);
const now = (p: { entity: Entity | null } | undefined) => (p?.entity ?? null) as Person | null;
/** Somebody of the town, moved about for the film: where they stood is where they'll stand. */
function lend(s: Stage, e: Person | null) {
  if (!e) return null;
  const at = e.pos.clone(),
    { yaw, interact } = e;
  e.interact = undefined;
  s.finally(() => {
    e.pos.copy(at);
    e.yaw = yaw;
    e.node.rotation.set(0, yaw, 0);
    e.node.visible = true;
    e.interact = interact;
  });
  return e;
}

/** The three pictures. Each from where the water and what it does can be seen in one look. */
const square = (s: Stage, t: Tide, drift: V3) => s.shot(t.p(-6.4, 8.6, 15.6), t.p(4, 0.6, -1.2), { fov: 58, drift });
const boatside = (s: Stage, t: Tide) => s.shot(t.p(-5.1, 0.95, 10.9), t.p(-7.5, 0.5, 7.4), { fov: 42, drift: v(-0.05, 0.04, -0.08) });
/** Where that boat lies. */
const BOAT = [-7.6, 7.4] as const;
const kitchen = (s: Stage, t: Tide) => s.shot(t.p(8.9, 2.3, -1.5), t.p(13.7, 1.75, 2.6), { fov: 58, drift: v(0.08, 0.03, 0.05) });
/** Where she stands of a day; and the shelf she sleeps on, from which one can still stir. */
const hearth = (t: Tide) => t.p(13.4, 0.05, 0.6);

/** The hero, as big as they are, and her face behind them, as big as it is. */
function beside(s: Stage, seat: V3) {
  const { game } = s,
    her = game.things.all.find((e) => e.name === 'treadler' && !e.gone),
    p = game.player.pos.clone().add(v(0, 1, 0)),
    face = her ? focusOf(her, v(0, 0, 0)) : seat.clone().add(v(0, 12, 2)),
    back = p.clone().sub(face).setY(0);
  if (back.lengthSq() < 9) back.set(0.35, 0, 1);
  back.normalize();
  const side = v(back.z, 0, -back.x),
    way = back.clone().multiplyScalar(8).addScaledVector(side, 3.2).add(v(0, 1.4, 0)),
    far = way.length();
  way.normalize();
  // Not through the wall, if they are near one.
  const from = p.clone().addScaledVector(way, Math.max(3, game.solids.sweep(p, way, far, 0.3) - 0.2));
  void s.shot(from, p.clone().lerp(face, 0.42), { fov: 58, drift: way.multiplyScalar(0.4) });
}

export const flood: SceneBook = {
  flood: {
    needs: 'treadles.foot, when the Treadler has let go and said so. Goes to the town, and comes back to where the hero stood.',
    when: (n) => n.is('#treadler') && !n.is('#drained'),
    travels: true,
    async run(s, b) {
      const { game } = s,
        hero = away(s),
        seat = b.at('treadler');
      if (s.skipped) return;
      // Up past her from the floor, the way it goes: everything that was held down is on its way.
      s.sound('water.up', seat);
      bubbles(s, () => seat.clone().add(v((Math.random() - 0.5) * 16, 1, (Math.random() - 0.5) * 14 + 7)), () => (game.area.room === 'treadles.foot' ? 38 : 0), 26, 7, 1);
      void s.shot(seat.clone().add(v(7.5, 2.6, 19)), seat.clone().add(v(0.5, 15, -1)), { fov: 62, drift: v(0, 1.5, 0) });
      await s.caption('The water had to go somewhere.', 3);
      if (s.skipped) return;
      let t: Tide | null = null,
        oakum: Person | null = null;
      await s.travel(town, 0.35, () => {
        hero.hide();
        t = tideOf(game);
        if (!t) return;
        const tide = t;
        tide.held = true;
        s.finally(() => ((tide.held = false), tide.water(1), tide.basin(1), tide.spill(0), tide.adrift(true), tide.lights(0), tide.stove(game.save.flags['oakum.lit'] ? 1 : 0), tide.shelf(1), tide.cloud('basin', 0), tide.cloud('stove', 0)));
        tide.water(0);
        tide.basin(0.05);
        tide.adrift(false);
        tide.lights(1);
        tide.stove(1);
        tide.shelf(0);
        oakum = lend(s, now(tide.folk.oakum));
        oakum?.pos.copy(hearth(tide));
        void s.shot(tide.p(5.4, 2.5, 5.2), tide.p(0, 0.95, 0), { fov: 46, drift: v(-0.12, 0.05, -0.12) });
      });
      expect(game, 'treadles.foot');
      if (t) await over(s, t, oakum);
      await s.travel('treadles.foot', 0.35, () => {
        hero.back();
        beside(s, seat);
        // And again once she has moved: where her face is she knows only then. It is still dark.
        void s.wait(0.05).then(() => s.skipped || beside(s, seat));
      });
      await s.wait(3);
    },
  },
  'pim.drain': {
    needs: "crown.loft, once Pim has said yes, while Selvage is under water. Mark 'pim'. Goes to the town, and comes back to where the hero stood. Sets #drained.",
    when: (n) => !!n.flag('pim.down') && n.is('#treadler') && !n.is('#drained'),
    travels: true,
    async run(s, b) {
      const { game } = s,
        hero = away(s),
        up = game.things.all.find((e) => e.name === 'pim' && !e.gone) as Person | undefined;
      if (s.skipped) return;
      if (up) {
        // Backwards off his own ledge, down the steps he came up by.
        const from = b.at('pim').add(v(-3.1, 0.1, -0.6)),
          to = from.clone().add(v(-2.5, -2.45, 0));
        up.interact = undefined;
        // However it ends, he isn't up here any more.
        s.finally(() => (up.gone = true));
        up.pos.copy(from);
        up.yaw = Math.PI / 2;
        up.wear('climb');
        up.node.rotation.x = 0.5;
        void s.shot(from.clone().add(v(-5.2, -0.9, 4.6)), from.clone().add(v(-1.2, -0.5, 0)), { fov: 44, drift: v(0.1, -0.12, 0) });
        await s.over(2.9, (k) => up.pos.lerpVectors(from, to, k));
      }
      if (s.skipped) return;
      let t: Tide | null = null,
        threes: Person | null = null;
      await s.travel(town, 0.35, () => {
        hero.hide();
        t = tideOf(game);
        if (!t) return;
        const tide = t;
        tide.held = true;
        tide.lights(0);
        s.finally(() => ((tide.held = false), tide.shaft.show(false)));
        tide.shaft.show(true);
        threes = lend(s, now(tide.folk.threes));
        threes?.pos.copy(tide.shaft.at(0.1, 9.4, 0));
        void inside(s, tide, 4.3);
      });
      expect(game, 'crown.loft');
      if (t) await down(s, t, threes);
      await s.travel('crown.loft', 0.35, hero.back);
      await s.wait(0.5);
    },
    after(g) {
      g.save.flags['oakum.lit'] = 1;
      g.done('#drained');
    },
  },
};

/** Up out of the basin, across the square, in at her door, and under the boat. */
async function over(s: Stage, t: Tide, oakum: Person | null) {
  const basin = t.p(0, 1, 0);
  s.sound('water.up', basin);
  await s.over(2.7, (k) => {
    t.basin(smooth(0, 0.62, k));
    t.spill(k < 0.6 ? 0 : mix(3.2, 6.5, (k - 0.6) / 0.4));
    t.cloud('basin', 0.5 * smooth(0.1, 0.5, k));
    if (s.skipped || Math.random() > 0.1 + k * 0.7) return;
    const a = Math.random() * 6.28,
      r = k < 0.6 ? Math.random() * 2.6 : 3.1;
    spray(s, t.p(Math.sin(a) * r, 0.5 + 0.5 * k, Math.cos(a) * r), v(Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3), 1 + Math.round(k * 2));
  });
  // The stones are gone from the middle outwards, and the lights with them.
  void square(s, t, v(0.12, 0.1, 0));
  s.sound('water.down', t.p(2, 0, 4), { pitch: 0.8 });
  let out = 5;
  await s.over(4.6, (k) => {
    t.spill(mix(6, 30, k));
    t.water(smooth(0.5, 1, k) * 0.45);
    t.lights(1 - 0.96 * smooth(0.06, 1, k));
    t.cloud('basin', 0.5 * (1 - smooth(0, 0.4, k)));
    if (!s.skipped && out > 0 && k > 1 - out / 6) {
      out--;
      s.sound('steam', t.p(out * 3 - 8, 1.5, 6 - out * 4), { gain: 0.5, pitch: 0.8 + out * 0.08 });
    }
  });
  t.spill(0);
  if (oakum) {
    // It takes the fire; the soup she takes herself.
    const from = oakum.pos.clone(),
      foot = t.p(12.9, 0.05, 3.4),
      shelf = t.p(14.3, 2.38, 4.95),
      { yaw } = oakum;
    void kitchen(s, t);
    s.sound('steam', from);
    await s.over(4.6, (k) => {
      t.water(mix(0.45, 0.8, k));
      t.stove(1 - smooth(0.08, 0.2, k) * 0.75 - smooth(0.2, 0.32, k) * 0.25);
      t.cloud('stove', smooth(0.07, 0.14, k) * (1 - smooth(0.3, 0.6, k)));
      // Up there she lights a candle. It is all the light there is.
      t.shelf(smooth(0.9, 0.94, k));
      const walk = smooth(0.26, 0.5, k),
        climb = smooth(0.5, 0.92, k),
        // A step at a time, and each with all of her in it.
        steps = (Math.floor(climb * 6) + smooth(0.35, 1, (climb * 6) % 1)) / 6;
      oakum.pos.lerpVectors(from, foot, walk);
      if (climb > 0) oakum.pos.lerpVectors(foot, shelf, steps).setY(mix(foot.y, shelf.y, Math.min(1, steps * 1.25)));
      oakum.pos.y += Math.abs(Math.sin(walk * Math.PI * 4)) * 0.08;
      oakum.node.rotation.z = (walk < 1 ? Math.sin(walk * Math.PI * 4) : climb < 1 ? Math.sin(climb * Math.PI * 6) : 0) * 0.07;
      oakum.yaw = yaw;
    });
  }
  t.lights(0);
  t.shelf(1);
  // The square again, from where it was seen going under.
  void square(s, t, v(0.1, -0.06, -0.1));
  s.sound('step-wood', t.p(BOAT[0], 0.4, BOAT[1]), { gain: 0.8, pitch: 0.5 });
  await s.over(3.4, (k) => t.water(mix(0.8, 1, smooth(0, 0.7, k))));
}

/** In the shaft, from so high up in it, up past whoever comes down it, to the day. */
const inside = (s: Stage, { shaft: q }: Tide, y: number) => s.shot(q.at(-1.0, y, 0.5), q.at(0.42, y + 3.6, -0.05), { fov: 62, drift: v(0.015, 0.03, 0) });

async function down(s: Stage, t: Tide, threes: Person | null) {
  const { shaft: q, drain, folk } = t,
    { hat } = q,
    lies = hat.position.clone();
  // He is at home in the town from the moment he said yes; only nobody has looked yet.
  await folk.pim.settle();
  const pim = lend(s, now(folk.pim)),
    oakum = lend(s, now(folk.oakum));
  s.finally(() => (hat.position.copy(lies), (hat.rotation.z = 0), q.lamp(null)));
  if (!pim) return;
  pim.node.visible = false;
  s.every(() => pim.node.visible || (pim.pos.y = q.at(0, 9.6, 0).y));
  let air = 0;
  const who = { e: pim as Person };
  bubbles(s, () => who.e.pos.clone().add(v(0, who.e.height * 0.8, 0)), () => air, 9, 2.4);

  if (threes) {
    // In it goes, as far as a coat full of air will, and up again a good deal quicker.
    who.e = threes;
    void s.caption('The Ha’penny Three went first. They float.', 3.1);
    s.sound('water.down', threes.pos, { pitch: 1.3 });
    threes.play('shake');
    const top = q.at(0.1, 9.4, 0);
    await s.over(3.2, (k) => {
      const deep = k < 0.55 ? 4.6 * Math.sin((k / 0.55) * Math.PI * 0.5) : 4.6 - 6.4 * ((k - 0.55) / 0.45) ** 1.7;
      threes.pos.copy(top).y -= deep;
      threes.pos.x = top.x + Math.sin(k * 21) * 0.1;
      threes.yaw = -Math.PI / 2 + (k < 0.55 ? Math.sin(k * 24) * 0.3 : (k - 0.55) * 13);
      threes.node.rotation.x = k < 0.55 ? 0 : Math.sin(k * 17) * 0.35;
      air = k < 0.9 ? 16 : 0;
    });
    threes.node.visible = false;
    threes.play('');
  }

  /* and now him */
  who.e = pim;
  pim.wear('climb');
  pim.yaw = Math.PI / 2;
  pim.gaze = null;
  pim.node.visible = true;
  // Between him and the wall, so that he stands dark and whole before what it shines on.
  let jar = true;
  s.every((_, t) => jar && q.lamp(pim.pos.clone().add(v(0.26 + 0.03 * Math.sin(t * 2.1), 1.05, 0.34 + 0.05 * Math.sin(t * 1.4)))));
  const wall = (y: number) => q.at(q.wide - 0.56, y, 0);
  pim.pos.copy(wall(8.2));
  // From beside him, and what there is under him.
  void s.shot(q.at(-0.85, 8.3, 0.98), q.at(0.7, 7.75, -0.05), { fov: 68, drift: v(0, -0.17, 0) });
  air = 1.5;
  const words = s.caption('Left foot. No. The other left.', 3.4);
  await s.over(1, (k) => pim.pos.copy(wall(mix(8.2, 7.1, k))));
  pim.play('left', 0.9);
  await s.wait(1);
  pim.play('right', 0.9);
  s.sound('talk-pim', pim.pos, { pitch: 0.9 });
  await s.wait(1);
  await words;
  // And then there is no stopping it: one after another, all the way down.
  void inside(s, t, 0.9);
  await s.over(2.8, (k) => pim.pos.copy(wall(mix(5.2, 0.35, k * (0.6 + 0.4 * k)))));

  void s.shot(q.at(-1.15, 3.5, 0.75), q.at(0.2, 0.35, 0), { fov: 56, drift: v(0, -0.1, 0) });
  pim.wear();
  pim.pos.copy(q.at(0.92, 0, 0));
  pim.yaw = -Math.PI / 2;
  pim.play('offer');
  await s.over(1.9, (k) => {
    // Once, twice, and out.
    const tug = Math.max(0, Math.sin(k * Math.PI * 4.4)) * (0.5 + k);
    hat.rotation.z = -0.3 * tug;
    hat.position.y = lies.y + 0.09 * tug;
    air = 3 + 22 * tug;
  });
  s.sound('thud', pim.pos, { pitch: 1.6 });
  await s.over(0.55, (k) => {
    hat.position.y = lies.y + 5.5 * k * k;
    hat.position.x = lies.x - 0.35 * k;
    hat.rotation.z = -0.3 - 5 * k;
    air = 60;
  });
  air = 0;

  /* the same three pictures, the other way round */
  jar = false;
  q.show(false);
  hat.visible = !s.skipped;
  pim.wear('happy');
  pim.play('');
  pim.pos.copy(drain);
  pim.yaw = 2.6;
  if (threes) {
    threes.node.visible = true;
    threes.node.rotation.x = 0;
    threes.pos.copy(t.p(9.5, 3.42, 10.9));
    threes.yaw = -Math.PI / 2;
  }
  // Out of the grate like a cork, and it comes down beside him.
  face(pim, t.p(1.6, 0, 11.8));
  void s.shot(t.p(1.7, 1.25, 12), t.p(4.3, 1.05, 8.4), { fov: 50, drift: v(0.04, 0, -0.04) });
  s.sound('water.down', drain);
  spray(s, drain.clone().setY(drain.y + 0.5), v(0, 1, 0), 16);
  const shows = s.caption('It was a hat.', 2.1);
  await s.over(2.1, (k) => {
    const fly = Math.min(1, k * 1.45);
    hat.position.copy(drain).add(v(-1.05 * fly, mix(0.3, 0.46, fly) + Math.sin(fly * Math.PI) * 1.5, 0.3 * fly));
    hat.rotation.z = fly * Math.PI * 4;
  });
  void square(s, t, v(0.12, -0.05, 0));
  await s.over(4.6, (k) => {
    hat.position.y = drain.y + 0.46 * (1 - smooth(0.05, 0.75, k)) - 0.04;
    t.water(1 - smooth(0.02, 0.8, k));
    t.basin(1 - smooth(0.2, 0.9, k));
    t.lights(smooth(0.22, 0.97, k));
    if (k < 0.8 && Math.random() < 0.2) spray(s, drain, v(0, 1, 0), 1);
  });
  await shows;
  t.water(0.55);
  void boatside(s, t);
  await s.over(1.9, (k) => t.water(0.72 * (1 - smooth(0, 0.8, k))));
  t.water(0);
  t.adrift(false);
  s.sound('step-wood', t.p(BOAT[0], 0.2, BOAT[1]), { gain: 0.8, pitch: 0.45 });
  if (oakum) {
    oakum.pos.copy(hearth(t));
    void kitchen(s, t);
    await s.wait(0.9);
    s.sound('moment.kettle', oakum.pos);
    oakum.play('laugh', 2);
    await s.over(1.3, (k) => t.stove(k < 0.25 ? 0.35 * Math.abs(Math.sin(k * 40)) : smooth(0.25, 0.8, k)));
    await s.wait(0.6);
  } else t.stove(1);
  // He has never sat this low in his life.
  face(pim, t.p(9.4, 0, 14.6));
  await s.frame(pim, 'whole', { drift: 0.08 });
  await s.caption('Nobody had to carry him.', 3);
}
