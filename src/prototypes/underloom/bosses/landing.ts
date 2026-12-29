/**
 * What a blow sounds like when it comes. Nobody writes it: how is read off the move (it falls, goes round, goes by, or sends something out along the floor),
 * and of what is one word for each of them, below, with the few moves done with something else. The sounds: audio/bank/blows.ts, `blow.<stuff>.<how>`.
 */
import type { Move } from './moves';

export type Stuff = 'wood' | 'rope' | 'iron' | 'blade' | 'bronze' | 'wet' | 'slipper' | 'stone' | 'cards' | 'cloth' | 'wool' | 'bone' | 'water';
export type How = 'hit' | 'slam' | 'round' | 'past' | 'out';
export interface Landing {
  name: string;
  /** For what goes on as long as the blow does, s. */
  lasts?: number;
  /** When it is heard: 0 as the blow begins, 1 as it ends. */
  when: number;
  /** Where: the place aimed at, so many metres in front, or wherever the body is, and with it. */
  where: 'aim' | 'body' | number;
}
type Odd = { stuff?: Stuff; how?: How; when?: number; then?: How } | null;
/** null: it brings its own (thunder). `also`: what its body plays by itself in the middle of a fight, so that it is ready in time as well. */
const made: Record<string, { stuff: Stuff; odd?: Record<string, Odd>; also?: string[] }> = {
  straw: { stuff: 'wood', odd: { hop: { how: 'slam', when: 0.5 } } },
  // `swing` skims the floor in the middle and comes down at the far end.
  snarl: { stuff: 'rope', odd: { swing: { then: 'slam' }, haul: { then: 'hit' } } },
  carder: { stuff: 'iron', odd: { lap: { stuff: 'wool' }, burst: { stuff: 'wool' }, bale: { stuff: 'wool', how: 'slam' }, draw: { stuff: 'iron' } }, also: ['boss.carder.jam', 'carder.arm-off', 'clink'] },
  dowager: { stuff: 'blade', odd: { buffet: { stuff: 'cloth' }, gust: { stuff: 'cloth' }, pass: { stuff: 'cloth' }, drop: { stuff: 'wood' }, stoop: { how: 'slam' } }, also: ['line-snap', 'crate-smash'] },
  provost: { stuff: 'bronze', odd: { string: null }, also: ['pluck'] },
  murrey: { stuff: 'wet', also: ['splash', 'clink'] },
  treadler: { stuff: 'slipper', odd: { stones: { stuff: 'stone' }, puff: { stuff: 'water' }, flap: { stuff: 'cloth' }, brush: { stuff: 'cloth' }, shrug: { stuff: 'cloth' } }, also: ['bell-low'] },
  reader: { stuff: 'cards', also: ['card-flip'] },
  snell: { stuff: 'blade', also: ['shears.snip', 'reed.swish', 'clink'] },
  tinea: { stuff: 'cloth', also: ['crate-smash'] },
  kite: { stuff: 'cloth', odd: { bolt: null, bolt2: null, stoop: { stuff: 'stone' }, swing: { stuff: 'iron' }, peck: { stuff: 'wood' } }, also: ['thunder', 'kite.flap', 'line-taut'] },
  pike: { stuff: 'bone', odd: { pass: { stuff: 'water' }, tail: { stuff: 'water' }, rush: { stuff: 'water' }, rush2: { stuff: 'water' }, rise: { how: 'slam' }, drop: { how: 'slam' } } },
};
const howOf = ({ danger: [d], active, harm }: Move): How =>
  d.kind === 'ring' ? 'out' : d.kind === 'sweep' ? 'round' : d.kind === 'body' || (d.kind === 'lane' && active > 0.25) ? 'past' : harm === 2 || (d.kind === 'disc' && d.r > 1.6) ? 'slam' : 'hit';

export function landings(who: string, id: string, m: Move): Landing[] {
  const foe = made[who],
    odd = foe?.odd?.[id];
  if (!foe || odd === null || !m.danger.length) return [];
  const [d] = m.danger,
    stuff = odd?.stuff ?? foe.stuff,
    how = odd?.how ?? howOf(m),
    one = (h: How, when: number): Landing => ({
      name: `blow.${stuff}.${h}`,
      lasts: h === 'hit' || h === 'slam' ? undefined : m.active,
      when,
      where: h === 'past' || d.kind === 'body' ? 'body' : 'on' in d && d.on === 'aim' ? 'aim' : d.kind === 'lane' ? Math.min(5, d.long * 0.75) : 0,
    });
  return [one(how, odd?.when ?? 0), ...(odd?.then ? [one(odd.then, 1)] : [])];
}
/** What else it plays, its warnings and words aside. */
export const alsoOf = (who: string): string[] => made[who]?.also ?? [];
