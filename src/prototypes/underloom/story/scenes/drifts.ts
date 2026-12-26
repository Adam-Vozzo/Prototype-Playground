/** The Drifts, once the wind has stopped. */
import type { SceneBook } from '../scenes';
import { speaker } from '../../people/talk';
import { face } from './parts';

const W = speaker('Teasel Wray');
export const drifts: SceneBook = {
  'wray.hatch': {
    needs: "drifts.fold, on: 'enter', after #carder. `who`: Wray (the Standing). Mark 'hatch': the coal hatch behind her stove, painted over. Sets flags['wray.down'] at the end: show the hatch open from then on (she'll have gone to Selvage when you next look).",
    when: (n) => n.is('#carder'),
    async run(s, b) {
      const e = b.who as (typeof b.who & { play?(a: string, t: number): void; gaze?: unknown }) | null;
      if (!e) return false;
      const hatch = b.has('hatch') ? b.at('hatch') : e.pos.clone();
      await s.frame(e, 'whole', { over: 1.1 });
      e.play?.('hark', 3);
      await s.wait(0.9);
      await s.say(e, [W('Shut the door.', 'hark'), W('No. Leave it. I want to hear that.', 'hark')]);
      // Nothing, for as long as it takes to notice.
      await s.wait(2.2);
      await s.frame(e, 'face', { over: 0.8 });
      await s.say(e, [
        W("I've been shouting over that wind for nine years.", 'comb'),
        W("I've just heard what I sound like.", 'sad'),
        W("There's a hatch behind this stove. I painted it shut, to keep the draught out. Nine coats. It got in every year, and every year I gave it another.", 'point'),
      ]);
      if (b.has('hatch')) face(e, hatch);
      await s.frame(e, 'whole', { over: 0.7 });
      e.play?.('clap', 1.2);
      await s.wait(0.6);
      s.sound('crate-break', hatch, { gain: 0.9 });
      b.game.fx.burst('dust', hatch, { count: 24 });
      await s.wait(1.2);
      await s.say(e, [W("There. It was only ever a door.", 'nod'), W("Go on through. I'm going to count this lot, and then I'm going to take them to see some grass.", 'comb')]);
    },
    after: (g) => void (g.save.flags['wray.down'] = 1),
  },
};
