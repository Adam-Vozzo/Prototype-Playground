/** Mr Snell: across the gap, with his tape at Vent Foot, and at the Fell. The other meetings are only conversations. */
import type { TalkLine } from '../../game/types';
import { ask } from '../../people/talk';
import type { SceneBook } from '../scenes';
import { S } from '../voices/snell';
import { tape } from '../where';
import { face, guest, v, walk } from './parts';

export const snell: SceneBook = {
  'snell.hat': {
    needs: "creel.run, after learning Catch. Marks: snell on the gallery, snell-way inside the door, snell-turn round the corner.",
    when: (n) => n.is('#caught'),
    async run(s, b) {
      const { room } = b, { player: hero, rigging } = room.game,
        tall = await guest(s, b, 'snell', 'snell'),
        at = b.at('snell'), foot = room.p(-5.6, 16, -2),
        here = Math.abs(hero.pos.y - foot.y) < 2 && hero.pos.distanceTo(foot) < 5;
      // The ordinary shoulder camera backs into the cloth. Stand just inside it, even on a return from below.
      face(tall, here ? hero.pos : foot);
      tall.gaze = (here ? hero.pos : foot).clone().add(v(0, 1, 0));
      if (here) face(hero, at);
      // What has just happened, for whoever has only seen a rope and a ladder; and then who did it, without a word.
      if (here) await s.frame(hero, 'face', { side: 0.65 });
      await s.caption('You have caught the stitch. While you hold it, round your wrist, the tear stays shut.', 4.4);
      await s.caption('The other end is not torn. Somebody cut it.', 3);
      await s.shot(room.p(-9.5, 17, -0.4), at.clone().add(v(0, -3, 0)), { fov: 48 });
      await s.wait(1.35);
      await s.shot(at.clone().add(v(-6.7, 1.05, 2.6)), at.clone().add(v(0, 1.85, 0)), { fov: 39 });
      await s.wait(0.45);
      tall.play('hat', 2.6);
      s.sound('moment.hat', tall.pos);
      await s.wait(2.6);
      if (here) {
        await s.frame(hero, 'face', { side: 0.65 });
        await s.wait(1);
      }
      await s.shot(at.clone().add(v(-6, 1.8, 4)), b.at('snell-way').add(v(-1.8, 1.7, 0)), { fov: 38 });
      tall.gaze = null;
      await walk(s, tall, b.at('snell-way'), 2);
      await walk(s, tall, b.at('snell-turn'), 2);
      // Skipping runs the same last beat. From below, hand back the way to the hoist instead.
      const way = hero.pos.y < foot.y - 3 ? room.p(10.3, 1, 13) : b.at('ring');
      face(hero, way);
      rigging.reset(room.game);
      rigging.pitch = here ? -0.39 : 0.1;
      if (here) {
        await s.shot(room.p(-8.3, 17, -3.4), way, { fov: 57 });
        await s.wait(0.65);
      }
      if (!b.n.been('cards') && !b.n.flag('quillon.sent') && b.n.hands < 4)
        await s.caption('Go back to Selvage. Quillon knows why the loom keeps hitting the town.', 4.5);
    },
  },
  'snell.measure': {
    needs: 'dye.ventfoot, on the way to the Dyer. `who`: Mr Snell, where he waits. Marks: snell, and snell-hero where one is measured.',
    when: tape,
    async run(s, b) {
      const e = b.who;
      if (!e) return false;
      const { player: hero } = b.game,
        act = (a: string, t = 2) => (e as { play?(a: string, s: number): void }).play?.(a, t),
        spot = b.at('snell-hero');
      // However it ends, nobody is there when one looks round.
      s.finally(() => (e.gone = true));
      e.interact = undefined;
      hero.place(spot, Math.atan2(e.pos.x - spot.x, e.pos.z - spot.z));
      face(e, spot);
      const front = v(Math.sin(e.yaw), 0, Math.cos(e.yaw)),
        side = v(front.z, 0, -front.x),
        see = (f: number, w: number, y: number) => e.pos.clone().addScaledVector(front, f).addScaledVector(side, w).add(v(0, y, 0));
      // Him first, all the way up; then the two of them, which is mostly him.
      await s.shot(see(3.4, 1.7, 0.7), see(0, 0, 1.7), { fov: 44 });
      act('hat', 2.6);
      s.sound('moment.hat', e.pos);
      await s.wait(1.8);
      await s.say(e, [S('Good evening. Would you stand quite still for a moment?', 'nod')]);
      await s.shot(see(1.5, 3.3, 1.5), see(0.55, 0, 1.25), { fov: 44, drift: v(0, 0.015, 0) });
      act('measure', 30);
      s.sound('cloth', e.pos, { pitch: 1.7, gain: 0.5 });
      await s.wait(2.4);
      await s.say(e, [
        S('When the cloth is done I cut it, and everybody goes on the roll together.', 'measure'),
        S("You weren't on my list, so I had kept no room for you.", 'measure'),
      ]);
      act('fold', 3);
      s.sound('cloth', e.pos, { pitch: 1.4, gain: 0.5 });
      await s.shot(see(2.5, -1.2, 1.9), see(0, 0, 2.05), { fov: 38 });
      await s.wait(1.2);
      await s.say(e, [
        S('Now I have. I put you next to Mother Oakum.', 'offer'),
        S('The Dyer is through the lit door. Do be kind. He has had no visitors since his flood.', 'point'),
      ]);
      // The hero, who has just been told where they will lie.
      await s.frame(hero, 'face', { side: 0.65 });
      e.gone = true;
      await s.wait(1.5);
    },
    after: (g) => void (g.save.flags['met.snell'] = (g.save.flags['met.snell'] ?? 0) + 1),
  },
  'snell.fell': {
    needs: "reed.fell, before the fight. `who`: Mr Snell. He puts his things down where he stands; mark 'folded' if there's a better place.",
    async run(s, b) {
      const e = b.who;
      if (!e) return false;
      const act = (a: string, t = 2) => (e as { play?(a: string, s: number): void }).play?.(a, t),
        f = b.game.save.flags,
        was: TalkLine[] = f['snell.answer.finish'] ? [S('You once told me to finish the cloth. I kept your answer.')] : f['snell.answer.leave'] ? [S('You once asked me to leave the cloth alone. I kept your answer.')] : f['snell.answer.unsure'] ? [S('You said you didn’t know what to do. I was glad of the company.')] : [];
      await s.frame([e, b.game.player], 'whole', { over: 1.2 });
      await s.say(e, [S('The last row is done. I’m here to cut your world off the loom.', 'nod')]);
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
        S('Everyone will fall asleep when I cut. Last time I cut a thread under you, I didn’t wait for an answer.', 'fold'),
        ask(
          S('May I cut the cloth now?', 'bow'),
          ['No. I want a say.', () => ((no = true), [S('Then stop me, please. You’ll have the last word if you do.', 'bow')])],
          ['Yes. Go on.', [S('You’re very kind. But I won’t take a yes from someone who can’t stop me. Try.', 'fold')]],
          ['(Say nothing.)', [S('I’ll take that as a no. Stop me, and the choice is yours.', 'bow')]],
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
        S('You’ve stopped me. What happens to this world is up to you.', 'sit'),
        S('I’ve never been stopped before. It’s very like sitting down.', 'sit'),
        S('I’ll help if you ask. I shan’t presume to recommend the scissors.', 'offer'),
        S('At the last hook, take the thread and decide what to do with the cloth.', 'nod'),
      ]);
    },
    after: (_g, b) => b.room.done('#finisher'),
  },
};
