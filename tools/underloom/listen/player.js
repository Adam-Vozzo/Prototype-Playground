/**
 * The game's own player, into a file nobody hears. In the page (checks/*.js import it): everything goes the way it goes in the game, with the room's echo, the music,
 * who gives way to whom and the limiter at the end; only the clock is an OfflineAudioContext's. This file is served as it is, so three.js comes from the check: `T`.
 */
export const SR = 32000;
/** Seconds between two looks at the game. */
export const STEP = 0.04;
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
/**
 * `cues`: [when, what to do then with the player]. `place`: as for `sound.place`; `boss`: [who, phase]. `music`: where its slider is. `ready`: what to have made first.
 * `each`: called at every step with the player and the time.
 */
export async function record(T, { seconds, cues = [], place = null, boss = null, music = 0, wet = false, ready = [], each = null }) {
  const { makeSound } = await import('/src/prototypes/underloom/audio/sound.ts'),
    c = new OfflineAudioContext(2, Math.round(seconds * SR), SR),
    game = { signal: new AbortController().signal, bus: { on: () => () => {} }, camera: new T.PerspectiveCamera(), save: { settings: { sound: 0.8, music }, events: {} }, solids: { zone: () => (wet ? {} : null) }, player: { vel: new T.Vector3(), pos: new T.Vector3(), hp: 6, grounded: true, breath: wet ? 1 : undefined }, things: { all: [] }, ui: { busy: false } },
    s = makeSound(game, c),
    left = [...cues].sort((a, b) => a[0] - b[0]),
    settled = async () => {
      for (const t0 = performance.now(); performance.now() - t0 < 60000; await nap(20)) if (s.state().shelf.jars && !s.state().shelf.waiting) return;
    };
  await settled();
  // Without a place it is nowhere, with the echo of a middling room.
  s.place(place ?? { region: 'nowhere', room: 'nowhere.x', size: [16, 8, 16], open: false });
  // A fight that hasn't begun is silent; a region always has its bed, and something alive in it.
  s.boss(...(boss ?? (place ? [null, 0] : ['snarl', 0])));
  s.ready(ready);
  await settled();
  s.update(0.05, game);
  await settled();
  const step = Math.round(STEP * SR);
  for (let i = step; i < Math.round(seconds * SR); i += step)
    void c.suspend(i / SR).then(() => {
      while (left.length && left[0][0] <= i / SR + 1e-6) left.shift()[1](s);
      each?.(s, i / SR);
      s.update(step / SR, game);
      void c.resume();
    });
  const b = await c.startRendering(),
    [l, r] = [b.getChannelData(0), b.getChannelData(1)];
  s.dispose();
  let peak = 0;
  for (let i = 0; i < l.length; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  return { l, r, x: Float32Array.from(l, (v, i) => (v + r[i]) / 2), peak };
}
