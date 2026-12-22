/** The thirteen moments missing from the day. `hour` is where each is found, and when it sounds ever after. */
export interface Moment {
  id: string;
  hour: number;
  /** Which day it has to be found in. */
  day: 0 | 1 | 2 | 'any';
  name: string;
  /** Shown when it is found: what the place was telling you. */
  line: string;
}
export const MOMENTS: Moment[] = [
  { id: 'midnight', hour: 0, day: 'any', name: 'Midnight', line: 'It was never a wall. It has a length, too.' },
  { id: 'voice', hour: 2.2, day: 1, name: 'The Voice', line: 'You stood still, and the dark came to you.' },
  { id: 'far', hour: 4.2, day: 2, name: 'The Far Thing', line: 'Nothing was here until you had been here.' },
  { id: 'sleeper', hour: 5.8, day: 1, name: 'The Sleeper', line: 'Your shadow has hands.' },
  { id: 'orchard', hour: 7.8, day: 1, name: 'The Orchard', line: 'What you touch yesterday has had all night to grow.' },
  { id: 'stair', hour: 10, day: 0, name: 'The Drowned Stair', line: 'The top of today was the shore of yesterday.' },
  { id: 'dial', hour: 12, day: 1, name: 'The Dial', line: 'You could have done this in the first minute.' },
  { id: 'vase', hour: 13.6, day: 1, name: 'The Vase', line: 'Come at a thing from later, and it is already open.' },
  { id: 'parts', hour: 15.2, day: 1, name: 'Loose Parts', line: 'Everything is whole from somewhere.' },
  { id: 'well', hour: 17, day: 1, name: 'The Well', line: 'By evening you reach further than you are.' },
  { id: 'spire', hour: 18.2, day: 1, name: 'The Long Shadow', line: 'A shadow is a floor for as long as it lasts.' },
  { id: 'crowd', hour: 20.4, day: 1, name: 'The Crowd', line: 'They were only ever facing one way.' },
  { id: 'theatre', hour: 22, day: 1, name: 'The Theatre', line: 'Small is only a distance from the light.' },
];
export const momentById = new Map(MOMENTS.map((m) => [m.id, m]));
