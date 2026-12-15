// Kao Garden: the world map, the ASCII decorations and the residents.
//
// The map is a grid of cells, built with a few helpers instead of typed by hand so
// ladders and platforms always line up. Cell codes:
//   '.' air   '#' ground (solid)   '=' wooden platform (jump up through, stand on)
//   '~' pond water (swim)
// Ladders are kept in their own list and drawn over whatever they cross.
// A thing "on" a surface at row r stands with its feet at y = r (the top edge
// of that row), so it occupies row r - 1.

export const COLS = 150;
export const ROWS = 22;
export const GROUND = 17;

export interface Ladder {
  x: number;
  /** Row of the surface at the top (a platform); climbing up past it stands you there. */
  top: number;
  /** Last ladder row; the surface you step off onto is the row below. */
  bottom: number;
}

export const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));
const fill = (x0: number, x1: number, y0: number, y1: number, ch: string) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y][x] = ch;
};

// Meadow floor.
fill(0, COLS - 1, GROUND, ROWS - 1, '#');
// A little hill you can walk up: one-row steps.
fill(43, 46, 16, 16, '#');
fill(47, 50, 15, 16, '#');
fill(51, 59, 14, 16, '#');
fill(60, 61, 15, 16, '#');
fill(62, 62, 16, 16, '#');
// The pond, with a stepping stone, a dock and another stone.
fill(64, 76, 17, 18, '~');
fill(66, 66, 17, 17, '=');
fill(68, 72, 17, 17, '=');
fill(74, 74, 17, 17, '=');
// Platforms up in the trees.
fill(86, 98, 13, 13, '='); // A
fill(96, 110, 9, 9, '='); // B
fill(113, 118, 15, 15, '='); // low step
fill(122, 133, 12, 12, '='); // C, Grumbles' perch
fill(135, 139, 10, 10, '='); // D, a jump up from C

export const ladders: Ladder[] = [
  { x: 88, top: 13, bottom: 16 },
  { x: 97, top: 9, bottom: 12 },
  { x: 132, top: 12, bottom: 16 },
];

export const PLAYER_START = { x: 12.5, y: GROUND };

/** Berry bushes: [column, surface row]. Berries regrow a while after you pick them. */
export const BERRY_SPOTS: [number, number][] = [
  [7, 17], [46, 16], [55, 14], [70, 17], [78, 17], [92, 13], [99, 9], [116, 15], [128, 12], [138, 10], [145, 17],
];

// ───────────────────────── Decorations ─────────────────────────
// Each stamp is ASCII art plus a same-shaped colour mask. Spaces in the art are
// see-through. Mask letters index PALETTE; a space in the mask means ink.

export const PALETTE: Record<string, string> = {
  k: '#4a3550', // ink
  g: '#3f9e5c', // leaf
  G: '#2f7d47', // dark leaf
  b: '#9b6b43', // wood
  B: '#6e4a2e', // dark wood
  p: '#ff5fa2', // pink
  P: '#ff9cc8', // light pink
  y: '#e0a21c', // yellow
  r: '#e5484d', // red
  w: '#ffffff', // white
  s: '#7d8297', // stone
  u: '#3d8fd1', // water blue
  l: '#9b83d3', // lavender
  o: '#ee7d2f', // orange
};

export interface Stamp {
  art: string[];
  mask: string[];
}
const stamp = (art: string, mask: string): Stamp => {
  const a = art.split('\n').slice(1, -1);
  const m = mask.split('\n').slice(1, -1);
  return { art: a, mask: a.map((_, i) => m[i] ?? '') };
};

export const STAMPS = {
  tree: stamp(
    String.raw`
    .-""""-.
  .'  @   @ '.
 (  @   @    @)
 (   @    @   )
  '-._ ,, _.-'
      |  |
      |  |
`,
    String.raw`
    gggggggg
  gg  r   r gg
 g  r   r    rg
 g   r    r   g
  gggg GG gggg
      bBBb
      bBBb
`,
  ),
  pine: stamp(
    String.raw`
     *
    /\
   /  \
  / *  \
 /______\
    ||
`,
    String.raw`
     y
    GG
   G  G
  G y  G
 GGGGGGGG
    BB
`,
  ),
  house: stamp(
    String.raw`
      ___________
     /    ___    \
    /____/ _ \____\
     |  [o] [o]  |
     |     v     |
     |    .-.    |
     |____| |____|
`,
    String.raw`
      ppppppppppp
     p    ppp    p
    pppppp p pppppp
     b  yyy yyy  b
     b     k     b
     b    BBB    b
     bbbbbB Bbbbbb
`,
  ),
  sign: stamp(
    String.raw`
.--------------.
|  KAO GARDEN  |
| hello! (^_^) |
'--------------'
      |  |
`,
    String.raw`
bbbbbbbbbbbbbbbb
b  pppppppppp  b
b kkkkkkkkkkkk b
bbbbbbbbbbbbbbbb
      B  B
`,
  ),
  fence: stamp(
    String.raw`
|--|--|--|
|  |  |  |
`,
    String.raw`
bbbbbbbbbb
b  b  b  b
`,
  ),
  mushroom: stamp(
    String.raw`
 .-o-.
(o_._o)
  |_|
`,
    String.raw`
 rrwrr
rwrrrwr
  www
`,
  ),
  shroomSmall: stamp(
    String.raw`
 .^.
(_o_)
 |_|
`,
    String.raw`
 ooo
ooooo
 www
`,
  ),
  rock: stamp(
    String.raw`
 .--.
(____)
`,
    String.raw`
 ssss
ssssss
`,
  ),
  bush: stamp(
    String.raw`
  .--.--.
 (  , ,  )
(_________)
`,
    String.raw`
  ggggggg
 g  G G  g
ggggggggggg
`,
  ),
  sunflower: stamp(
    String.raw`
\|/
-o-
/|\
 |
`,
    String.raw`
yyy
yoy
yyy
 g
`,
  ),
  tulip: stamp(
    String.raw`
(v)
 |
`,
    String.raw`
ppp
 g
`,
  ),
  daisy: stamp(
    String.raw`
@
|
`,
    String.raw`
P
g
`,
  ),
  star: stamp(
    String.raw`
*
|
`,
    String.raw`
y
g
`,
  ),
  reed: stamp(
    String.raw`
 i
\|
`,
    String.raw`
 B
gg
`,
  ),
  lantern: stamp(
    String.raw`
 _
(*)
 |
 |
`,
    String.raw`
 B
yoy
 B
 B
`,
  ),
} satisfies Record<string, Stamp>;

/** [stamp, left column, row the stamp's bottom line sits on]. Drawn in order. */
export const PLACEMENTS: [keyof typeof STAMPS, number, number][] = [
  ['tree', -8, 16],
  ['sign', 8, 16],
  ['tulip', 24, 16],
  ['house', 25, 16],
  ['star', 44, 15],
  ['daisy', 48, 14],
  ['tree', 50, 13],
  ['tulip', 61, 14],
  ['reed', 63, 16],
  ['reed', 77, 16],
  ['mushroom', 80, 16],
  ['bush', 90, 16],
  ['star', 93, 12],
  ['daisy', 95, 12],
  ['pine', 100, 8],
  ['fence', 102, 16],
  ['tulip', 115, 14],
  ['rock', 119, 16],
  ['lantern', 124, 11],
  ['sunflower', 126, 16],
  ['daisy', 129, 11],
  ['tulip', 134, 16],
  ['star', 136, 9],
  ['sunflower', 137, 16],
  ['tree', 140, 16],
];

/** Little flowers dotted along the ground between the big pieces: [stamp, column]. */
export const SPRINKLES: [keyof typeof STAMPS, number][] = [
  ['daisy', 3], ['star', 5], ['star', 45], ['daisy', 53], ['tulip', 56], ['daisy', 62], ['star', 79],
  ['daisy', 101], ['star', 112], ['daisy', 130], ['star', 135],
];

export const SKY_STAMPS = {
  sun: stamp(
    String.raw`
  \  |  /
-- ( ^_^ ) --
  /  |  \
`,
    String.raw`
  y  y  y
yy o kkk o yy
  y  y  y
`,
  ),
  cloudA: stamp(
    String.raw`
    .--.
 .-(-.- )-.
(__________)
`,
    '',
  ),
  cloudB: stamp(
    String.raw`
  .---.  .-.
 ( ^ _ ^ )   )
  '------'--'
`,
    '',
  ),
  cloudC: stamp(
    String.raw`
   .-~~-.
 .(  u u )--.
(___________)
`,
    '',
  ),
};

// ───────────────────────── Residents ─────────────────────────

export interface ResidentDef {
  id: string;
  name: string;
  idle: string;
  walk: string[];
  happy: string;
  sleep: string;
  eat: string;
  /** Idle faces by friendship hearts (0–5), for residents who warm up to you. */
  moods?: string[];
  hello: string[];
  pet: string[];
  eatLines: string[];
  chatter: string[];
  /** Column range it wanders. */
  roam: [number, number];
  /** Chance of choosing a nap when it picks what to do next. */
  nap: number;
  hops: number;
  /** True for the player's own saved kaomoji. */
  yours?: boolean;
}

const r = (d: Omit<ResidentDef, 'nap' | 'hops'> & Partial<Pick<ResidentDef, 'nap' | 'hops'>>): ResidentDef => ({
  nap: 0.08,
  hops: 0.08,
  ...d,
});

export const RESIDENTS: ResidentDef[] = [
  r({
    id: 'mochi',
    name: 'Mochi',
    idle: '(=^･ω･^=)',
    walk: ['(=^･ω･^=)', '(=^･ｪ･^=)'],
    happy: '(=⌒‿‿⌒=)',
    sleep: '(=－ω－=)',
    eat: '(=^･ڡ･^=)',
    hello: ['nya~ welcome!', 'oh! a visitor ♪', 'mrrp?'],
    pet: ['*purrrr*', 'nya ♡', 'more scritches pls'],
    eatLines: ['nom nom nya!', 'berries!! ♡'],
    chatter: ['♪', 'nya', '…'],
    roam: [4, 41],
  }),
  r({
    id: 'kuma',
    name: 'Kuma',
    idle: 'ʕ•ᴥ•ʔ',
    walk: ['ʕ•ᴥ•ʔ', 'ʕ·ᴥ·ʔ'],
    happy: 'ʕ ᵔᴥᵔ ʔ',
    sleep: 'ʕ – ᴥ – ʔ',
    eat: 'ʕっ•ᴥ•ʔっ',
    hello: ['hi hi! nice hill, right?', 'you found my hill ♪'],
    pet: ['bear hug!', 'hehe ♡', 'fluffy, i know'],
    eatLines: ['better than honey', 'mmm berry ♡'],
    chatter: ['♪', 'hmm', '…'],
    roam: [47, 60],
    nap: 0.15,
  }),
  r({
    id: 'kumo',
    name: 'Kumo',
    idle: '( ˘ω˘ )',
    walk: ['( ˘ω˘ )', '( ˘▽˘ )'],
    happy: '( ᵔ ω ᵔ )',
    sleep: '( ˘ω˘ )',
    eat: '(っ˘ڡ˘ς)',
    hello: ['…mm? oh, hello', 'shh, the pond is napping'],
    pet: ['…so cozy', 'zz… ♡', 'five more minutes'],
    eatLines: ['sleepy snack…', 'mm ♡'],
    chatter: ['zzZ', '…'],
    roam: [68, 72],
    nap: 0.6,
    hops: 0,
  }),
  r({
    id: 'usagi',
    name: 'Usagi',
    idle: '／(･ × ･)＼',
    walk: ['／(･ × ･)＼', '／(^ × ^)＼'],
    happy: '／(≧ x ≦)＼',
    sleep: '／(－ x －)＼',
    eat: '／(˃ᆺ˂)＼',
    hello: ['hop hop! hi!', 'you climbed all the way up!'],
    pet: ['*happy hops*', 'ears! ♡', 'hehehe'],
    eatLines: ['crunchy!', 'best berry ever'],
    chatter: ['♪', 'hop', '!'],
    roam: [87, 97],
    hops: 0.3,
  }),
  r({
    id: 'piyo',
    name: 'Piyo',
    idle: '(・θ・)',
    walk: ['(・θ・)', '(・Θ・)'],
    happy: '(ᵔΘᵔ)',
    sleep: '(－θ－)',
    eat: '(・θ・)ﾉ',
    hello: ['piyo piyo!', 'the view up here ♪', 'tweet!'],
    pet: ['piyo ♡', '*fluffs feathers*'],
    eatLines: ['peck peck!', 'yum ♪'],
    chatter: ['♪♪', 'piyo', '♫'],
    roam: [98, 109],
    hops: 0.35,
  }),
  r({
    id: 'pochi',
    name: 'Pochi',
    idle: 'U・ᴥ・U',
    walk: ['U・ᴥ・U', 'U^ｪ^U'],
    happy: '∪＾ェ＾∪',
    sleep: '∪￣-￣∪',
    eat: '∪･ω･∪',
    hello: ['woof! a friend!', 'wanna play?!', 'hi hi hi hi!'],
    pet: ['*tail wags*', 'good human ♡', 'woof!'],
    eatLines: ['WOOF thank you!', 'crunch crunch'],
    chatter: ['woof', '!', '♪'],
    roam: [99, 130],
    hops: 0.12,
  }),
  r({
    id: 'grumbles',
    name: 'Grumbles',
    idle: '(￣ヘ￣)',
    walk: ['(￣ヘ￣)', '(￣︿￣)'],
    happy: '(＾▽＾)',
    sleep: '(－_－) ',
    eat: '(￣ڡ￣)',
    moods: ['(￣ヘ￣)', '(￣ヘ￣)', '(￣～￣)', '(￣_￣)', '(￣ー￣)', '(￣▽￣)'],
    hello: ['hmph. what.', '…it’s you again.', 'this is MY perch.'],
    pet: ['h-hey! …fine.', 'don’t tell anyone.', '…hmph ♡'],
    eatLines: ['…is that a berry?', 'okay you can stay.', '…thanks.'],
    chatter: ['hmph', '…', 'tch'],
    roam: [123, 133],
    nap: 0.05,
    hops: 0.02,
  }),
  r({
    id: 'hana',
    name: 'Hana',
    idle: '(✿◠‿◠)',
    walk: ['(✿◠‿◠)', '(✿◕‿◕)'],
    happy: '(✿≧▽≦)',
    sleep: '(✿ᴗ‿ᴗ)',
    eat: '(✿˘ڡ˘)',
    hello: ['the sunflowers say hi ♪', 'welcome to my field!'],
    pet: ['tehe ♡', 'you’re sweet', '✿ ✿ ✿'],
    eatLines: ['so fresh!', 'thank you ♡'],
    chatter: ['♪', '✿', 'la la'],
    roam: [134, 148],
  }),
];

/** Where saved kaomoji live, in turn. */
export const PLOTS: [number, number][] = [[4, 41], [77, 86], [99, 130], [134, 148], [47, 60]];
const NAMES = ['Kiki', 'Nori', 'Yuzu', 'Pudding', 'Biscuit', 'Momo', 'Sora', 'Pico', 'Tofu', 'Dango', 'Bean', 'Peach'];

/** Turn one of the player's saved kaomoji into a resident. */
export function savedResident(text: string, i: number): ResidentDef {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return {
    id: `saved:${text}`,
    name: NAMES[h % NAMES.length],
    idle: text,
    walk: [text],
    happy: text,
    sleep: text,
    eat: text,
    hello: ['you made me! ♪', 'i live here now ♡', 'hi, maker!'],
    pet: ['♡ ♡ ♡', 'hehe, thank you', 'i like it here'],
    eatLines: ['my first berry!', 'nom ♡'],
    chatter: ['♪', '♡', '…'],
    roam: PLOTS[i % PLOTS.length],
    nap: 0.06,
    hops: 0.1,
    yours: true,
  };
}
