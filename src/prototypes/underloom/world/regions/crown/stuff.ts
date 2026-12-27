/** What the Lightning Walk is made of, for the two files that build it. */
import { dark, type Coat } from './roof';

export const BLUE = 0x2f6fe0,
  /** Boards that have been out in it longest: nearly white. */
  pale: Coat = { tex: 'washedoak', tint: 0xaebccb, solid: 'wood', foot: 0, cell: 3 },
  /** The same, a board at a time: where on its sheet each of the eight lies (from, to, across). */
  silver: Coat = { ...pale, tint: 0xc2ccd4 },
  STAVES = Array.from({ length: 8 }, (_, i) => [(i * 18 + 1.5) / 144, (i * 18 + 16.5) / 144] as const),
  under: Coat = { ...dark, tint: 0x8a8c94 },
  cloth: Coat = { tex: 'rag', tint: BLUE, solid: false, double: true, cell: 99, uv: 1.8 },
  hemp: Coat = { tex: 'twist', tint: 0xd8d4c8, solid: false, uv: 0.4, cell: 99 };
