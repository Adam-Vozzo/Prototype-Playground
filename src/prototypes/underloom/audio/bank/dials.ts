/**
 * Who sounds like what, in one place: one line to each great opponent, for everything it says (all its warnings, waking, hurt, its end). Change a number, run
 * `node tools/underloom/listen.mjs fights`, and listen. What a voice is made of is in foes.ts, foes2.ts and foes3.ts, one `Throat` each; what the gestures
 * mean is in warn.ts, and shouldn't be touched for one of them alone.
 */
export interface Dial {
  /** Pitch of everything: 0.5 an octave down and twice the size, 2 an octave up. */
  high: number;
  /** dB more or less for all of it. Warnings have to stay 6 dB over music and room: checks/voices.js, part=loud. */
  loud: number;
  /** Nothing over this many Hz gets out. 16000 is all of it, 2000 is a pillow. */
  dark: number;
  /** Torn at the edges: 0 not at all, 1 a little, 4 a lot. */
  grit: number;
}
export const dials: Record<string, Dial> = {
  straw: { high: 1, loud: 0, dark: 16000, grit: 0 }, // a dry post and a plank; for practice
  snarl: { high: 1, loud: 0, dark: 16000, grit: 0 }, // rope as thick as a leg, straining and slipping
  carder: { high: 1, loud: 0, dark: 16000, grit: 0 }, // gears, comb teeth, iron on iron; no breath in it but the one it takes
  dowager: { high: 1, loud: 0, dark: 16000, grit: 0 }, // big, old, blunt blades: Mr Snell's steel an octave down, and scraping
  provost: { high: 1, loud: 0, dark: 16000, grit: 0 }, // a bell rubbed round its lip; and a hush
  murrey: { high: 1, loud: 0, dark: 16000, grit: 0 }, // a wooden paddle, and a vat that bubbles
  treadler: { high: 1, loud: 0, dark: 16000, grit: 0 }, // an old woman humming at the bottom of a pond
  reader: { high: 1, loud: 0, dark: 16000, grit: 0 }, // a card held into a turning wheel
  snell: { high: 1, loud: 0, dark: 16000, grit: 0 }, // two thin blades, pure and exact, and a watch
  tinea: { high: 1, loud: 0, dark: 16000, grit: 0 }, // a hum with wings in it, soft at the edges, dusty
  kite: { high: 1, loud: 0, dark: 16000, grit: 0 }, // its own cry, up a fourth, over a rope and a sail
  pike: { high: 1, loud: 0, dark: 16000, grit: 0 }, // a growl under water, and a jaw
};
