/** The Thrums and Mothwood: waking up, and getting Farthing home. */
import type { Loom } from '../../game/game';
import type { V3 } from '../../game/types';
import { SIZE } from '../../player/me';
import type { SceneBook } from '../scenes';
import { face, guest, v, walk } from './parts';

export const moth: SceneBook = {
  wake: {
    needs: "thrums.heap, as they land in it. Marks: 'wake', 'lookup', 'ahead' (which way they get up); `who`: Farthing, if they are there.",
    when: (n) => !n.is('#snarl'),
    async run(s, b) {
      const { game } = b,
        hero = game.player,
        { rigging } = game as Loom,
        k = SIZE,
        up = b.has('lookup') ? b.at('lookup') : hero.pos.clone().add(v(0, 14, 0)),
        feet = v(Math.sin(hero.yaw), 0, Math.cos(hero.yaw)),
        way = b.has('ahead') ? b.at('ahead').sub(hero.pos).setY(0).normalize() : feet.clone(),
        aside = v(way.z, 0, -way.x),
        // On their back their head is a metre behind where they stood. The picture is what they see: it all, and their own boots.
        eye = hero.pos.clone().addScaledVector(feet, -1.2 * k).add(v(0, 0.42 * k, 0)),
        /** On the floor, this far along the way and to the side of it. */
        floor = (on: number, by: number) => {
          const p = hero.pos.clone().addScaledVector(way, on * k).addScaledVector(aside, by * k),
            h = game.solids.ray(p.clone().setY(p.y + 1.6), v(0, -1, 0), 4);
          // On what lies there, too, which is a rag or two.
          return h ? p.setY(h.point.y + 0.08) : p;
        };
      hero.lie?.(true);
      s.finally(() => hero.lie?.(false));
      // The player's own picture stands behind them from now on, looking the way out, so that all this can end in it.
      rigging.yaw = Math.atan2(way.x, way.z);
      const own = { from: v(0, 0, 0), look: v(0, 0, 0), fov: 60 };
      s.every(() => {
        const { camera } = game;
        own.from.copy(camera.position);
        camera.getWorldDirection(own.look).multiplyScalar(6).add(own.from);
        own.fov = camera.fov;
      });
      // Looking at the hole it all fell through, and at what somebody has hung up beside it.
      await s.shot(eye, up, { fov: 46 });
      s.sound('moment.snip', up, { gain: 0.35, pitch: 0.8 });
      await s.wait(2.8);
      // Down from there, and something walks past, in one boot. It is your boot. The room looks after what happens to it (world/regions/thrums/things.ts).
      const past = eye.clone().addScaledVector(way, 3).add(v(0, 0.28, 0));
      await s.shot(eye, past, { over: 1.5, fov: 44 });
      await s.wait(2);
      const f = b.who as (typeof b.who & { hold?: boolean; play?(a: string, t: number): void }) | null;
      if (f) {
        // Somebody comes and has a look, from the side, on foot. They have somewhere to be, and would be off there.
        const was = f.pos.clone(),
          yaw = f.yaw,
          from = 2.3,
          to = 0.62,
          on = 0.75;
        f.hold = true;
        s.finally(() => {
          f.hold = false;
          if (s.skipped) (f.yaw = yaw), f.pos.copy(was);
        });
        void s.shot(eye, floor(on, to * 0.6).add(v(0, f.height * 0.62, 0)), { over: 1.6, fov: 44 });
        await s.over(1.25, (q) => {
          const hops = q * 4;
          f.pos.copy(floor(on, from + (to - from) * q)).y += Math.abs(Math.sin(hops * Math.PI)) * 0.13;
          if (q < 0.9) f.yaw = Math.atan2(-aside.x, -aside.z);
          else face(f, eye);
        });
        s.sound('talk-farthing', f.pos);
        await s.wait(1.1);
        f.play?.('tap', 1.4);
        await s.wait(1.5);
        // That will do. They are off, the way out.
        f.hold = false;
      }
      // Up, and back out of their own head, to where the player will be looking from: one move, and nothing after it.
      void s.shot(own.from, own.look, { over: 2.4, fov: own.fov });
      await s.wait(0.7);
      hero.lie?.(false);
      // They get up facing the way out, not the wall they fell down beside: the first step anybody takes is forward.
      const want = hero.yaw + Math.atan2(Math.sin(rigging.yaw - hero.yaw), Math.cos(rigging.yaw - hero.yaw));
      s.every((dt) => {
        const left = want - hero.yaw;
        hero.yaw += Math.sign(left) * Math.min(Math.abs(left), dt * 1.5);
      });
      s.finally(() => (hero.yaw = want));
      await s.wait(1.75);
    },
  },
  'farthing.out': {
    needs: "moth.farthing, when they are got out. `who`: Farthing (the Standing from person()). Sets #farthing at the end.",
    async run(s, b) {
      const f = b.who,
        hero = b.game.player;
      if (!f) return;
      const act = (a: string, t = 1.4) => (f as { play?(a: string, t: number): void }).play?.(a, t);
      await s.frame(f, 'whole', { over: 0.7 });
      act('kick', 1);
      await s.wait(1.2);
      face(f, hero.pos);
      await s.frame([f, hero], 'whole');
      await s.wait(1.4);
      await s.say(f, [
        { who: 'Farthing', text: '(Farthing looks at you. They look at the cup. They look as if they had been about to manage it.)', act: 'sulk' },
        { who: 'Farthing', text: '(They hold something up. It is a tin button. It has been held very tightly, for a long time, and has gone warm.)', act: 'crown' },
      ]);
      act('tap');
      await s.wait(0.8);
    },
    after: (_g, b) => b.room.done('#farthing'),
  },
  'farthing.home': {
    needs: "moth.market, on: 'enter'. `who`: the Three (the Standing), who are dressed as two until this. Mark 'farthing-in': where Farthing comes from.",
    when: (n) => n.is('#farthing'),
    async run(s, b) {
      const two = b.who;
      if (!two) return;
      const f = await guest(s, b, 'farthing', b.has('farthing-in') ? 'farthing-in' : two.pos.clone().add(v(Math.sin(two.yaw) * 5, 0, Math.cos(two.yaw) * 5)));
      f.pos.y = two.pos.y;
      await s.frame([two, f], 'whole');
      await s.wait(1);
      await s.say(two, [{ who: 'Third Button Down', text: 'Don’t look round. Is that somebody? What’s it got on its head?', act: 'mid' }]);
      const near = two.pos.clone().add(v(Math.sin(two.yaw), 0, Math.cos(two.yaw)));
      await walk(s, f, near, 1.8);
      f.play('sulk', 2);
      await s.wait(1.2);
      await s.say(two, [
        { who: 'The Ha’penny Three', text: 'We are closed.', act: 'sad' },
        { who: 'The Ha’penny Three', text: 'We are closed for the afternoon. We have family.', act: 'sad' },
      ]);
      // The coat goes up over all of them, and comes down on four.
      s.sound('talk-threes', two.pos, { pitch: 1.3 });
      f.gone = true;
      (two as { wear?(l: string): void }).wear?.('4');
      await s.frame(two, 'whole', { over: 0.8 });
      await s.wait(2.4);
    },
  },
  'tinea.wakes': {
    needs: "moth.tinea, when every light is out and the hero has sat by her head. `who`: Dam Tinea. Sets #tinea.",
    async run(s, b) {
      const e = b.who;
      if (!e) return false;
      await s.frame(e, 'face', { over: 1.4 });
      await s.caption('She wakes. It takes some time to reach the far end.', 3.4);
      await s.wait(0.8);
      await s.frame([e, b.game.player], 'whole', { over: 1.4 });
      await s.caption('There is nothing here to want. She looks at you as if you were furniture, which is a compliment, and moves over.', 5);
    },
    after: (_g, b) => b.room.done('#tinea'),
  },
  'kite.found': {
    needs: "crown.roost, when the lost chick's note has been rung to it. `who`: the Old Kite. Sets #kite.",
    async run(s, b) {
      const e = b.who;
      if (!e) return false;
      // It is a long way up, and nobody else is: so from the roof, looking up under it, wherever it is by now.
      const it = Object.assign(Object.create(e) as typeof e, { focus: (o: V3) => o.copy(e.pos).setY(e.pos.y + e.height / 2) }),
        below = (off: number, side: number) => v(e.pos.x + Math.sin(e.yaw + side) * off, b.game.player.pos.y + 1.4, e.pos.z + Math.cos(e.yaw + side) * off);
      await s.shot(below(11, 0.5), it, { over: 1, fov: 56 });
      await s.wait(1.6);
      await s.shot(below(8.5, 0.15), it, { over: 1, fov: 50 });
      await s.caption('It looks at the arm of the reed. It looks at it for the first time.', 3.4);
      // Not from further off: there are roof timbers there, and they hide it.
      await s.shot(below(11, 0.5), it, { over: 1.4, fov: 62 });
      await s.caption('It lets go, one foot at a time, and goes to see who that was.', 3.6);
    },
    after: (_g, b) => b.room.done('#kite'),
  },
};
