export const placeNames = {
  pine:'Bellpine Gorge',
  inlet:'Hushwater Bay',
  cinder:'Cinder Basin',
  ice:'The Northworks',
  city:'The Hanging City',
  dawn:'Daybreak',
} as const;

export type Place = keyof typeof placeNames;
export type Branch = Exclude<Place, 'pine' | 'dawn'>;

export function destination(peak: number, side: number): Branch | undefined {
  if (peak === 2) return side === 0 ? 'inlet' : 'cinder';
  if (peak === 4) return side === 0 ? 'ice' : 'city';
}

export function placeAt(choices: number[]): Place {
  if (choices.length >= 7) return 'dawn';
  if (choices.length >= 5) return destination(4, choices[4])!;
  if (choices.length >= 3) return destination(2, choices[2])!;
  return 'pine';
}
