import type { Sweep } from './voices.ts';
import { completionModelStart } from './wardrobe.ts';

export type CompletionCue = 'gather' | 'reveal';

// Each beat lights a pair of zone lanterns. The next downbeat releases
// the model. Skip cancels the pickup and plays the downbeat immediately.
const scores = [
  { beat: .19, root: 329.63, steps: [0, 4, 7, 14, 16, 19] },
  { beat: .16, root: 293.66, steps: [0, 12, 7, 16, 14, 19] },
  { beat: .27, root: 261.63, steps: [0, 7, 12, 16, 19, 26] },
];

export function revealTime(id: number) {
  const score = scores[id - completionModelStart];
  return score.beat * score.steps.length;
}

export function playFanfare(hit: Sweep, id: number, cue: CompletionCue) {
  const which = id - completionModelStart;
  const { beat, root, steps } = scores[which];
  const pitch = (step: number) => root * 2 ** (step / 12);
  function bell(step: number, at: number, volume: number, pan = 0) {
    const f = pitch(step);
    hit(f, f, 1.09, volume, at, 'sine', .006, pan);
    hit(f * 2, f * 2, .45, volume * .39, at, 'sine', .004, -pan);
    hit(f * 3.01, f * 3, .17, volume * .23, at, 'sine', .002, pan);
  }
  function brass(step: number, at: number, length: number, volume: number) {
    const f = pitch(step);
    for (const pan of [-.45, .45]) {
      hit(f * .996, f * (1 + pan * .006), length, volume, at, 'triangle', .036, pan);
      hit(f * 2, f * 2, length * .8, volume * .47, at, 'sine', .054, pan);
    }
  }
  if (cue === 'gather') {
    steps.forEach((step, i) => {
      const at = i * beat, side = i % 2 ? .52 : -.52;
      if (which === 0) {
        bell(step, at, .097, side);
        bell(step + 12, at + .07, .034, -side);
      } else if (which === 1) {
        hit(pitch(step), pitch(step), .125, .056, at, 'chip', .004, side);
        hit(pitch(step + 7), pitch(step + 7), .09, .085, at + .08, 'triangle', .002, -side);
      } else {
        brass(step - 12, at, .58, .063);
        bell(step, at + .021, .078, side);
        hit(152, 108, .31, .09, at);
      }
    });
    const duration = revealTime(id);
    hit(740, 5300, duration, which === 2 ? .107 : .082, 0, 'air', duration - .075);
    return;
  }

  // Keep these on the same cancellable bus as the chests. The player can
  // equip immediately, even in the middle of the final chord.
  hit(2300, 7200, .65, .12, 0, 'air', .012);
  hit(root / 2, root / 2, 1.4, .14);
  if (which === 0) {
    // Bloom opens in two sprays of bright, answering bells.
    [0, 4, 7, 12, 19, 16, 21, 24].forEach((step, i) =>
      bell(step, [0, .057, .114, .174, .29, .465, .59, .77][i], .11 - i * .005, .42 * Math.sin(i * 2)));
    for (const step of [-5, 0, 4, 12]) brass(step, .765, 1.32, .037);
  } else if (which === 1) {
    // A pair of short arcade stabs, then a shower of coins.
    for (const at of [0, .155, .465]) {
      for (const step of [0, 7, 16]) {
        const f = pitch(step + (at === .155 ? 2 : 0));
        hit(f, f, at > .4 ? .98 : .127, .048, at, 'chip', .008, (step - 7) / 20);
      }
    }
    [12, 16, 19, 24, 28, 31].forEach((step, i) => bell(step, .32 + i * .074, .073, i % 2 ? -.6 : .6));
  } else {
    // Solstice answers the rising fifths with a full three-register cadence.
    for (const [i, chord] of [[-7, 0, 9, 12], [-5, 2, 11, 14], [0, 7, 12, 16, 24]].entries()) {
      const at = [0, .38, .79][i];
      for (const step of chord) brass(step, at, i === 2 ? 1.88 : .67, .049);
      hit(135, 91, .33, .14, at);
      hit(3100, 7200, .65, .085, at, 'air');
      bell(chord.at(-1)!, at, .104);
    }
    [12, 16, 19, 24, 28, 31, 36].forEach((step, i) => bell(step, .79 + i * .09, .081 - i * .006, i % 2 ? .6 : -.6));
  }
}
