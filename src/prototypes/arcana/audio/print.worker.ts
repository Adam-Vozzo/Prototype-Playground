/**
 * The studio with nobody in it. The same Engine that plays the sounds runs here on a context that makes none, only so
 * that every buffer it asks for gets synthesised, off the main thread and before anybody has touched the screen.
 * Each finished print is sent to the page, whose own Kit then finds it ready.
 */
import type { SoundscapeRecipe } from '../contracts';
import { Engine } from './engine';
import type { Print } from './kit';

const RATE = 48000;
/** Seconds of a world played to itself, and of its loop, to come by the grains its layers and events reach for as they go. */
const REHEARSE = 60, LOOP = 8;
/** Prints that others are made from: these are copied out, all the rest handed over. */
const KEEP = ['bowl-0', 'glass-84', 'tine-86'];

/** Stands in for every node, parameter and answer: whatever is asked of it, it is there and does nothing. */
const dummy: object = new Proxy(function () {}, {
  get: (_t, k) => (k === Symbol.toPrimitive ? () => 1 : dummy),
  set: () => true,
  apply: () => dummy,
});
let clock = 0;
const context = new Proxy({}, {
  get: (_t, k) =>
    k === 'sampleRate' ? RATE
    : k === 'currentTime' ? clock
    : k === 'createBuffer' ? (n: number, length: number, sampleRate: number) => {
      const chs = Array.from({ length: n }, () => new Float32Array(length));
      return { numberOfChannels: n, length, sampleRate, duration: length / sampleRate, getChannelData: (i: number) => chs[i] };
    }
    : () => dummy,
}) as BaseAudioContext;

const send = self.postMessage.bind(self) as (m: unknown, t?: Transferable[]) => void;
const engine = new Engine(context, (key, buf) => {
  const chs = Array.from({ length: buf.numberOfChannels }, (_, i) => (KEEP.includes(key) ? buf.getChannelData(i).slice() : buf.getChannelData(i)));
  send({ key, sr: buf.sampleRate, chs } satisfies Print, chs.map((c) => c.buffer));
});
const run = (): void => { while (engine.kit.idle()); };

run();
send('ready');

// Turn over a card of every kind, and touch things, until nothing new is asked for.
const { sfx } = engine;
for (let i = 0; i < 6; i++) {
  for (const reversed of [false, true]) for (const mood of [0, 1, -1]) {
    sfx.reveal('major', reversed, undefined, mood);
    for (const suit of ['wands', 'cups', 'swords', 'pentacles'] as const) sfx.reveal('minor', reversed, suit, mood);
    sfx.turn(reversed);
    clock += 10;
  }
  sfx.flip(); sfx.cardDown(); sfx.cardOut('major'); sfx.packLift();
}
engine.cosmos(1);
for (const end = clock + 90; clock < end; clock += 0.4) engine.tick();
engine.cosmos(0);

self.onmessage = (e: MessageEvent<SoundscapeRecipe>) => {
  engine.prepare(e.data);
  run();
  const world = engine.enterWorld(e.data);
  for (let i = 0; i < 8; i++) sfx.note(i);
  for (const end = clock + REHEARSE; clock < end; clock += 0.4) {
    engine.tick();
    world.cue((clock / LOOP) % 1);
  }
  world.stop();
};
