/** The Roll: the name at the bottom of the list, and the stitch let go. */
import { S } from '../voices/snell';
import type { SceneBook } from '../scenes';
import { v } from './parts';

export const roll: SceneBook = {
  truth: {
    needs: "roll.names, at the end of the list. Mark: 'list', where the last strip hangs (world/regions/roll/things.ts, `lists`), facing out. Sets #truth.",
    async run(s, b) {
      const hero = b.game.player,
        // The strip is 3.1 m wide and hangs from 0.8 to 4.9 above the mark: what it is a list of at 4, the last name on it at 2.2.
        list = b.at('list'),
        out = v(Math.sin(b.yaw('list')), 0, Math.cos(b.yaw('list'))),
        at = (y: number) => list.clone().add(v(0, y, 0)),
        // So much of it between the bars, from so far, and all of its width in a window of any shape.
        fov = (high: number, far: number) => (Math.atan(Math.max(high / 0.77, 3.3 / b.game.camera.aspect) / 2 / far) * 360) / Math.PI;
      // Down it, as you would read it: what is written here, and which cloth, and who. Then both.
      await s.shot(at(4).addScaledVector(out, 5), at(3.95), { fov: fov(1.9, 5) });
      await s.wait(1.7);
      await s.shot(at(2.7).addScaledVector(out, 4.8), at(2.45), { over: 2.2, fov: fov(1.8, 4.8) });
      s.sound('moment.truth', at(2.4));
      await s.wait(1.2);
      await s.shot(at(3.4).addScaledVector(out, 7.4), at(2.85), { over: 2.2, fov: fov(4.5, 7.4) });
      await s.wait(0.9);
      // The page itself says it. All that is added is that you put your hand up to the knot behind your ear.
      await s.frame(hero, 'face', { over: 0.9 });
      await s.wait(2);
    },
    after: (_g, b) => b.room.done('#truth'),
  },
  core: {
    needs: "roll.core, when the hero lets go of the thread at their wrist. Marks: 'loom' (up, where the thread goes), 'core'. Shake the room when #row is set: it sets that at the end.",
    when: (n) => n.is('#truth+#dyer+#provost+#treadler+#reader'),
    async run(s, b) {
      const hero = b.game.player;
      await s.frame(hero, 'whole', { over: 1 });
      await s.caption('You have been holding this since the Creel. Your hand has gone the shape of it.', 4.2);
      await s.caption('You open your hand.', 2);
      s.sound('moment.stay', hero.pos);
      await s.wait(0.6);
      const up = b.has('loom') ? b.at('loom') : hero.pos.clone().add(v(0, 12, 0)),
        core = b.has('core') ? b.at('core') : hero.pos.clone(),
        // From the far side of it, low down, so that nobody's hat is in the way of where the thread goes.
        past = core.clone().sub(hero.pos).setY(0);
      if (past.lengthSq() < 0.01) past.set(0, 0, 1);
      past.normalize();
      await s.shot(core.clone().addScaledVector(past, 2.6).setY(hero.pos.y + 0.4), core.clone().lerp(up, 0.35), { fov: 56 });
      await s.wait(1.2);
      // Now, so that the room can let the thread go up while there is somebody looking.
      b.room.done('#row');
      s.sound('moment.stay', hero.pos, { pitch: 1.4 });
      b.game.fx.blow(hero.pos.clone(), 1);
      await s.wait(2.1);
      // It takes the slack up for a while, and then the wheel goes round, by one (`ratchet`, in the same room).
      if (b.has('wheel')) {
        // Its middle is ten metres under the floor; the pawl is up at the top of it.
        const w = b.at('wheel');
        await s.shot(w.clone().add(v(-7.4, 16.4, -14)), w.clone().add(v(0, 20.5, -3)), { fov: 64 });
      }
      await s.wait(1.35);
      s.sound('moment.row', up);
      await s.wait(1.5);
      await s.frame(hero, 'whole', { side: -0.6 });
      await s.caption('Somewhere above you, for the first time in eleven generations, it is a different time.', 4.2);
    },
    after: (_g, b) => b.room.done('#row'),
  },
  'snell.office': {
    needs: 'roll.office, on: \'enter\'. `who`: Mr Snell (the Standing), seated. He gets up.',
    when: (n) => n.is('#truth') && !n.is('#row'),
    async run(s, b) {
      const e = b.who as (typeof b.who & { play?(a: string, t: number): void }) | null;
      if (!e) return false;
      await s.frame(e, 'whole', { over: 1.2 });
      e.play?.('stand', 2.2);
      await s.wait(1.4);
      e.play?.('hat', 2);
      s.sound('moment.hat', e.pos);
      await s.wait(1);
      await s.say(e, [S('Ravel. Do come in. I heard you on the stairs, and I thought, there. That is somebody who has not been told what to do about the carpet.', 'bow')]);
    },
  },
};
