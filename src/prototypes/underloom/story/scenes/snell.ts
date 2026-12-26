/** Mr Snell: across the gap, and at the Fell. The three meetings between are only conversations. */
import type { TalkLine } from '../../game/types';
import { ask } from '../../people/talk';
import type { SceneBook } from '../scenes';
import { S } from '../voices/snell';
import { face, guest, over, v, walk } from './parts';

export const snell: SceneBook = {
  'snell.hat': {
    needs: "creel.run, once the stitch is caught. Marks: 'snell' (across the gap, in sight of where the hero stands), 'snell-way' (where he goes, out of sight, on the level or down).",
    when: (n) => n.is('#caught'),
    async run(s, b) {
      const hero = b.game.player,
        tall = await guest(s, b, 'snell', 'snell');
      face(tall, hero.pos);
      tall.gaze = hero.pos.clone().setY(hero.pos.y + 0.7);
      await s.shot(over(hero, tall.pos, 2.2, 0.7, 0.1), tall, { over: 1.6, fov: 24 });
      await s.wait(1.2);
      tall.play('hat', 2.6);
      s.sound('moment.hat', tall.pos);
      await s.wait(2.6);
      await s.frame(hero, 'face', { side: 0.9 });
      await s.wait(1.3);
      await s.shot(over(hero, tall.pos, 2.2, 0.7, 0.1), tall, { fov: 24 });
      tall.gaze = null;
      if (b.has('snell-way')) await walk(s, tall, b.at('snell-way'), 1.5);
      else await s.wait(0.6);
    },
  },
  'snell.fell': {
    needs: "reed.fell, before the fight. `who`: Mr Snell. He puts his things down where he stands; mark 'folded' if there's a better place.",
    async run(s, b) {
      const e = b.who;
      if (!e) return false;
      const act = (a: string, t = 2) => (e as { play?(a: string, s: number): void }).play?.(a, t),
        f = b.game.save.flags,
        was: TalkLine[] = f['snell.answer.finish'] ? [S("You told me once that you'd have finished it. I've thought of that a good deal.")] : f['snell.answer.leave'] ? [S("You told me once that you'd have left it alone. I've thought of that a good deal.")] : f['snell.answer.unsure'] ? [S("You told me once you didn't know. I've been glad of that. It was company.")] : [];
      await s.frame([e, b.game.player], 'whole', { over: 1.2 });
      await s.say(e, [S('There you are. I made a pot, and then I thought, no. After.', 'nod')]);
      // Hat, coat, one glove, the other glove. He isn't hurried by being talked to: 7 s and then 8, whatever is being said.
      let bare = 0;
      act('uncoat', 1);
      s.every((dt) => (bare += dt) > 7.6 && bare - dt <= 7.6 && act('unglove', 1));
      await s.frame(e, 'whole', { over: 0.8 });
      await s.wait(4.6);
      let no = false;
      // He bows when he asks. Leave room below him and to one side
      // for the full sweep of the beak.
      const front = v(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      await s.shot(e.pos.clone().addScaledVector(front, 3.55).add(v(front.z * 1.46, 2.35, -front.x * 1.46)), e.pos.clone().add(v(0, 2.06, 0)), { fov: 41 });
      await s.say(e, [
        ...was,
        S('I said something to you when we first met, and I did not give you time to answer. I have been sorry about it ever since. I should like to ask you again.', 'fold'),
        ask(
          S('I am so sorry. Would you mind?', 'bow'),
          ['Yes. I would.', () => ((no = true), [S('Thank you. That is perfectly clear.', 'nod'), S('Then I would like to do it properly, if you would.', 'bow')])],
          ['No. Go on.', [S('That is very kind.', 'nod'), S("I think you had better stop me a little, all the same. I shouldn't like it to have been easy. Nor will they.", 'fold')]],
          ['(Say nothing.)', [S('No. I didn\'t think there was a good answer.', 'sad'), S('Shall we?', 'bow')]],
        ),
      ]);
      if (no) f['snell.minded'] = 1;
      // The gloves, one finger at a time. It is the only thing to look at, so look at it.
      if (bare < 14) await s.shot(e.pos.clone().addScaledVector(front, 1.9).add(v(front.z * 0.7, 1.75, -front.x * 0.7)), e.pos.clone().add(v(0, 1.5, 0)), { over: 0.9, fov: 38, drift: v(0, 0.02, 0) });
      await s.until(() => bare > 14.6, 14);
      await s.frame(e, 'whole', { over: 0.8 });
      act('open', 1.6);
      s.sound('moment.snip', e.pos, { gain: 0.6, pitch: 0.7 });
      await s.wait(0.9);
    },
  },
  'snell.stopped': {
    needs: 'reed.fell, when he is beaten. `who`: Mr Snell. Sets #finisher.',
    async run(s, b) {
      const e = b.who;
      if (!e) return false;
      (e as { play?(a: string): void }).play?.('sit');
      await s.frame(e, 'whole', { over: 1 });
      await s.wait(1.4);
      await s.say(e, [
        S('Thank you.', 'sit'),
        S("I haven't been stopped before. It's very like sitting down.", 'sit'),
        S("There's nobody to cut it now but you. I can't tell you which it ought to be. I looked in your file.", 'offer'),
        S("I'd be glad to help with whichever one. I'd be particularly glad of one of them. I shan't say.", 'sit'),
        S("Mind the last step. It's only just happened.", 'nod'),
      ]);
    },
    after: (_g, b) => b.room.done('#finisher'),
  },
};
