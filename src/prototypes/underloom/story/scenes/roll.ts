/** The Roll: the name at the bottom of the list, and the stitch let go. */
import { S } from '../voices/snell';
import type { SceneBook } from '../scenes';
import { v } from './parts';

export const roll: SceneBook = {
  truth: {
    needs: "roll.names, at the end of the list. Marks: 'list-top', 'list' (the last name, readable), 'list-cam'. Sets #truth.",
    async run(s, b) {
      const hero = b.game.player,
        list = b.at('list'),
        cam = b.has('list-cam') ? b.at('list-cam') : hero.pos.clone().add(v(0, 1.2, 0));
      if (b.has('list-top')) {
        await s.shot(cam, b.at('list-top'), { fov: 40 });
        await s.wait(0.8);
        await s.shot(cam, list, { over: 3.4, fov: 34 });
      } else await s.shot(cam, list, { over: 1.4, fov: 34 });
      s.sound('moment.truth', list);
      await s.wait(1.6);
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
      const up = b.has('loom') ? b.at('loom') : hero.pos.clone().add(v(0, 12, 0));
      await s.shot(hero.pos.clone().add(v(0.4, 0.5, 0.4)), up, { over: 1.2, fov: 52 });
      await s.wait(1.2);
      b.game.shake(1.2);
      s.sound('moment.row', up);
      b.game.fx.blow(hero.pos.clone(), 1);
      await s.wait(1.8);
      await s.caption('Somewhere above you, for the first time in eleven generations, it is a different time.', 4.2);
    },
    after: (_g, b) => b.room.done('#row'),
  },
  'snell.office': {
    needs: 'roll.office, on: \'enter\'. `who`: Mr Snell (the Standing), seated. He gets up.',
    when: (n) => n.is('#truth') && !n.is('#row'),
    async run(s, b) {
      const e = b.who as (typeof b.who & { play?(a: string, t: number): void }) | null;
      if (!e) return;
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
