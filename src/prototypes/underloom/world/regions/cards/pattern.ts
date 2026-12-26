/**
 * What is written on the cards, for both halves of a room: the shape paints these holes on the wall and `live` runs the machines by them, so
 * that what somebody reads is what happens. No imports: the worker, the game and the checks all read it.
 *
 * A card has eight columns, read left to right, one a step. A row is one machine: 'x' is a hole, and a hole is always for something.
 */
/** Seconds a column lasts. Eight of them are nine seconds: that is when a card falls. */
export const STEP = 9 / 8;
export const COLS = 8;

export interface Card {
  id: string;
  rows: string[];
}
export const cards = {
  /** Six stamps across the floor of the Press, north to south. The wave goes away from whoever comes in; then all but one, together. */
  press: { id: 'press', rows: ['x...x...', '.x...x..', '..x...x.', '...x...x', 'x.x.x.x.', '..xx..xx'] },
  /** Drawers of the Index, from the floor up: out for five steps of eight, each a step after the one under it. */
  index: { id: 'index', rows: ['xxxxx...', '.xxxxx..', '..xxxxx.', '...xxxxx', 'x...xxxx', 'xx...xxx', 'xxx...xx', 'xxxx...x'] },
  /** Three great cards in the Canyon: a hole is a quarter turn, edge-on. */
  canyon: { id: 'canyon', rows: ['xxxx....', '....xxxx', 'xx....xx'] },
  /** The Chain Drive: three holes and it goes on by one link, no hole and it stands, which is when one gets on or off. */
  chain: { id: 'chain', rows: ['xxx.xxx.'] },
} satisfies Record<string, Card>;
/** Two cards for the lamp in the Hall of Holes. Each is a floor plan: a letter is a square of light, in the order one walks on them. */
export const lights = {
  road: 'abcdefgh',
  shelf: 'abcijkl',
};
export const column = (time: number) => Math.floor(time / STEP) % COLS;
