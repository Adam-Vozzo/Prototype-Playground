import { useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import type { DeckChoice, PackSize } from './contracts';
import { createExperience, type Experience } from './flow/experience';
import { loadFonts } from './flow/fonts';
import { keptReading } from './flow/trouble';
import { createUI } from './flow/ui';
import css from './style.css?inline';

const store = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(`arcana:${k}`);
      return v == null ? d : (JSON.parse(v) as T);
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(`arcana:${k}`, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  },
};

export const mount: MountFn = async (root, { signal }) => {
  useStyles(css, signal);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const debug = /[?&]debug/.test(location.href);
  const saved = store.get<number>('count', 3);
  const count = ([1, 2, 3, 4].includes(saved) ? saved : 3) as PackSize;
  const deck: DeckChoice = store.get<string>('deck', 'full') === 'major' ? 'major' : 'full';
  const soundOn = store.get<boolean>('sound', true);

  let x: Experience | null = null;
  const ui = createUI(root, signal, {
    count(n) { store.set('count', n); x?.setCount(n); },
    deck(d) { store.set('deck', d); x?.setDeck(d); },
    take: () => x?.take(),
    putBack: () => x?.putBack(),
    pack: () => x?.usePack(),
    card: (i) => x?.inspect(i),
    another: () => x?.backToRack(),
    back: () => x?.toSpread(),
    step: (n) => x?.step(n),
    enter: () => x?.enterWorld(),
    leave: () => x?.leaveWorld(),
    sound(on) { store.set('sound', on); ui.sound(on); x?.sound.unlock(); x?.sound.setMuted(!on); },
    retry: () => x?.retry(),
    way: (reversed) => x?.setWay(reversed),
    original: (v) => x?.showOriginal(v),
    close: (v) => x?.lookClose(v),
    note: (i) => x?.note(i),
    rackMove: (n) => x?.rackMove(n),
    resized: () => x?.relayout(),
    reload() { x?.keep(); location.reload(); },
  }, { count, deck, sound: soundOn, coarse });

  await loadFonts(signal);
  if (signal.aborted) return () => ui.dispose();
  try {
    x = createExperience(ui, signal, { calm, coarse, debug, count, deck, soundOn, kept: keptReading() }, (why) => ui.fail(why));
    x.start();
  } catch (e) {
    console.error(e);
    ui.fail('Arcana needs WebGL 2. Try an up-to-date browser with hardware acceleration on.');
  }
  if (debug && x) (window as unknown as { __arcana: unknown }).__arcana = x.debug;

  return () => {
    x?.dispose();
    x = null;
    ui.dispose();
    if (debug) delete (window as unknown as { __arcana?: unknown }).__arcana;
  };
};
