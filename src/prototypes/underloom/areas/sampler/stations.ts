/** The Sampler's stations. Each id is also a spawn name: `game.go('sampler', id)`. */
export interface Station {
  id: string;
  name: string;
  blurb: string;
}
export const stations: Station[] = [
  { id: 'start', name: 'The Hoop', blurb: 'The gate to Selvage, and a map you can stand on.' },
  { id: 'bench', name: 'Workbench', blurb: 'Tune the numbers, try on notions, read the pattern book.' },
  { id: 'running', name: 'Running Stitch', blurb: 'Measured gaps, heights, slopes, surfaces and things that move.' },
  { id: 'ladder', name: 'Ladder Stitch', blurb: 'Everything that goes up: chimney, ledges, cork, rungs, web, warm air.' },
  { id: 'chain', name: 'Chain Stitch', blurb: 'Rings and cables over a long drop, for the line.' },
  { id: 'cross', name: 'Cross Stitch', blurb: 'The pit. Strike a bell and see what comes.' },
  { id: 'knot', name: 'Knot Garden', blurb: 'Fire, water, oil and spark, and things to try them on.' },
  { id: 'terrarium', name: 'The Terrarium', blurb: 'Animals getting on with it. Watch from the walk above.' },
  { id: 'beat', name: 'The Big Bell', blurb: 'Strike it as hard as you like. There is a cot beside it.' },
];
