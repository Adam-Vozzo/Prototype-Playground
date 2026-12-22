/** Every breed: build, coat, colours and temperament. Colours are sRGB hex. */
export interface Breed {
  id: string;
  name: string;
  /** Shown under the name. */
  note: string;
  shape: { cobby?: number; slim?: number; fold?: number };
  /** Overall size, head size, ear size, eye size. */
  size: number;
  head: number;
  ears: number;
  tail: number;
  fur: {
    /** Multipliers on the baked short and long coat maps. */
    short: number;
    long: number;
    /** How flat the coat lies (radians from upright). */
    lean: number;
    /** Hair spacing in cm: plush coats are fine, long coats clump. */
    spacing: number;
    /** Guard hairs, relative. */
    guard: number;
    sheen: [strength: number, sharpness: number];
    /** Brightness at the roots. */
    under: number;
    droop: number;
  };
  coat: {
    pattern: 'solid' | 'tabby' | 'spotted' | 'point' | 'calico' | 'skin';
    base: string;
    /** Stripes, spots, points or black patches. */
    mark: string;
    /** Second patch colour (calico) or the inside of a rosette. */
    second?: string;
    /** Colour near the skin. */
    root: string;
    markRoot?: string;
    /** 0 none … 1 mostly white, spreading up from the paws and belly. */
    white: number;
    /** Agouti banding on each hair. */
    tick: number;
    /** Pale tips (Russian Blue, silver). */
    tipping?: number;
    /** Pale muzzle, chin and belly even without white spotting. */
    pale: number;
    contrast: number;
  };
  nose: string;
  pads: string;
  rim: string;
  skin: string;
  iris: [outer: string, inner: string];
  whisker: string;
  /** How they take to being petted. */
  mood: { patience: number; chatty: number; pitch: number; nerves: number };
}

const shortFur = { short: 1, long: 0, lean: 1.16, spacing: 0.09, guard: 1, sheen: [0.8, 26] as [number, number], under: 0.46, droop: 0 };
const longFur = { short: 0.35, long: 0.72, lean: 1.0, spacing: 0.17, guard: 1.25, sheen: [0.7, 20] as [number, number], under: 0.3, droop: 0.24 };

export const BREEDS: Breed[] = [
  {
    id: 'ginger', name: 'Ginger tabby', note: 'Domestic shorthair', shape: { cobby: 0.3 }, size: 1, head: 1.04, ears: 0.96, tail: 1,
    fur: shortFur,
    coat: { pattern: 'tabby', base: '#d08c4c', mark: '#a35322', root: '#e0a868', markRoot: '#c08650', white: 0.22, tick: 0.35, pale: 0.75, contrast: 0.9 },
    nose: '#e0a295', pads: '#dd9a90', rim: '#3f2620', skin: '#e3b3a2', iris: ['#a8842a', '#d6b04a'], whisker: '#ffffff',
    mood: { patience: 1.1, chatty: 0.8, pitch: 1, nerves: 0.3 },
  },
  {
    id: 'british', name: 'British Shorthair', note: 'Dense, plush blue coat', shape: { cobby: 0.85 }, size: 1.05, head: 1.08, ears: 0.8, tail: 0.92,
    fur: { ...shortFur, short: 1.22, lean: 0.86, spacing: 0.085, guard: 1, sheen: [0.45, 16], under: 0.5 },
    coat: { pattern: 'solid', base: '#7f8693', mark: '#6d7480', root: '#8d93a0', white: 0, tick: 0.1, tipping: 0.18, pale: 0.1, contrast: 0.12 },
    nose: '#5d5f69', pads: '#6a6a75', rim: '#3a3a42', skin: '#8f8c95', iris: ['#c2661a', '#eda132'], whisker: '#dfe3ea',
    mood: { patience: 1.3, chatty: 0.3, pitch: 0.86, nerves: 0.2 },
  },
  {
    id: 'siamese', name: 'Siamese', note: 'Slender and very chatty', shape: { slim: 1 }, size: 0.95, head: 0.96, ears: 1.2, tail: 1.05,
    fur: { ...shortFur, short: 0.62, lean: 1.12, spacing: 0.075, guard: 0.7, sheen: [1.0, 34], under: 0.5 },
    coat: { pattern: 'point', base: '#e9dcc6', mark: '#3d2b23', root: '#efe6d8', markRoot: '#5a4337', white: 0, tick: 0, pale: 0, contrast: 1 },
    nose: '#33251f', pads: '#4a3630', rim: '#241a17', skin: '#cfae9d', iris: ['#2f62b5', '#79b2ec'], whisker: '#f4efe6',
    mood: { patience: 0.9, chatty: 1.6, pitch: 1.12, nerves: 0.5 },
  },
  {
    id: 'mainecoon', name: 'Maine Coon', note: 'Huge, shaggy and gentle', shape: { slim: -0.12, cobby: 0.12 }, size: 1.18, head: 1.03, ears: 1.16, tail: 1.18,
    fur: { ...longFur, long: 0.86, spacing: 0.18 },
    coat: { pattern: 'tabby', base: '#9c7a55', mark: '#33241a', root: '#a89580', markRoot: '#5c4a3b', white: 0.16, tick: 0.8, pale: 0.6, contrast: 1 },
    nose: '#a8665b', pads: '#3f302b', rim: '#2a1f1b', skin: '#b08d7d', iris: ['#7f8a2c', '#c3b648'], whisker: '#ffffff',
    mood: { patience: 1.4, chatty: 0.9, pitch: 0.9, nerves: 0.15 },
  },
  {
    id: 'persian', name: 'Persian', note: 'Flat face, endless fluff', shape: { cobby: 1.12 }, size: 1, head: 1.12, ears: 0.74, tail: 0.86,
    fur: { ...longFur, short: 0.4, long: 0.95, lean: 0.9, spacing: 0.15, guard: 1.25, sheen: [0.5, 16], under: 0.46, droop: 0.34 },
    coat: { pattern: 'solid', base: '#efe3cf', mark: '#d9bf98', root: '#f4ecdf', white: 0.1, tick: 0, tipping: 0.1, pale: 0.35, contrast: 0.25 },
    nose: '#dd9d92', pads: '#e0a79c', rim: '#4a322b', skin: '#e8c2b2', iris: ['#b35c14', '#ee9a30'], whisker: '#ffffff',
    mood: { patience: 1.2, chatty: 0.25, pitch: 1.04, nerves: 0.2 },
  },
  {
    id: 'bengal', name: 'Bengal', note: 'Rosettes and restless energy', shape: { slim: 0.42 }, size: 1.04, head: 0.96, ears: 0.92, tail: 1,
    fur: { ...shortFur, short: 0.7, lean: 1.14, spacing: 0.075, sheen: [0.8, 38], under: 0.42 },
    coat: { pattern: 'spotted', base: '#c78f50', mark: '#22150e', second: '#96551f', root: '#cfa06a', markRoot: '#5a3d2a', white: 0, tick: 0.2, pale: 0.85, contrast: 1 },
    nose: '#b0665a', pads: '#33251f', rim: '#211713', skin: '#c39a85', iris: ['#6f8f38', '#b9c45a'], whisker: '#ffffff',
    mood: { patience: 0.75, chatty: 1.1, pitch: 1.05, nerves: 0.6 },
  },
  {
    id: 'ragdoll', name: 'Ragdoll', note: 'Goes floppy when stroked', shape: { cobby: 0.34 }, size: 1.12, head: 1.05, ears: 0.88, tail: 1.08,
    fur: { ...longFur, long: 0.76, under: 0.5, droop: 0.28 },
    coat: { pattern: 'point', base: '#ece4d8', mark: '#6c625f', root: '#f3eee6', markRoot: '#8b817c', white: 0.42, tick: 0, pale: 0.05, contrast: 0.95 },
    nose: '#d79a90', pads: '#dda39a', rim: '#544743', skin: '#e3bfb0', iris: ['#2c63ad', '#7db6ef'], whisker: '#ffffff',
    mood: { patience: 1.8, chatty: 0.5, pitch: 0.96, nerves: 0.05 },
  },
  {
    id: 'fold', name: 'Scottish Fold', note: 'Folded ears, round everything', shape: { cobby: 0.9, fold: 1 }, size: 0.98, head: 1.1, ears: 0.92, tail: 0.94,
    fur: { ...shortFur, short: 1.18, lean: 0.92, spacing: 0.085, sheen: [0.55, 18], under: 0.38 },
    coat: { pattern: 'tabby', base: '#b9bcc0', mark: '#4d5056', root: '#dfe1e4', markRoot: '#8c9096', white: 0.26, tick: 0.6, tipping: 0.12, pale: 0.7, contrast: 0.85 },
    nose: '#b5746b', pads: '#c08a82', rim: '#33333a', skin: '#c7a9a0', iris: ['#b98019', '#f0bf48'], whisker: '#ffffff',
    mood: { patience: 1.3, chatty: 0.4, pitch: 1.06, nerves: 0.25 },
  },
  {
    id: 'russian', name: 'Russian Blue', note: 'Silver-tipped and shy', shape: { slim: 0.62 }, size: 0.98, head: 0.97, ears: 1.06, tail: 1,
    fur: { ...shortFur, short: 0.92, lean: 0.84, spacing: 0.072, sheen: [1.15, 30], under: 0.36 },
    coat: { pattern: 'solid', base: '#7b8494', mark: '#687081', root: '#6a7281', white: 0, tick: 0, tipping: 0.5, pale: 0, contrast: 0.1 },
    nose: '#4b4e59', pads: '#8b7c86', rim: '#2e3038', skin: '#8a8790', iris: ['#3f8a49', '#9ccf6c'], whisker: '#eef1f6',
    mood: { patience: 0.8, chatty: 0.35, pitch: 1.08, nerves: 0.9 },
  },
  {
    id: 'bombay', name: 'Bombay', note: 'A tiny black panther', shape: { cobby: 0.28 }, size: 1, head: 1.02, ears: 0.92, tail: 1,
    fur: { ...shortFur, short: 0.72, lean: 1.12, spacing: 0.075, sheen: [1.7, 40], under: 0.5 },
    coat: { pattern: 'solid', base: '#221f26', mark: '#17151a', root: '#262229', white: 0, tick: 0, pale: 0, contrast: 0.1 },
    nose: '#1b191d', pads: '#262227', rim: '#0d0c0f', skin: '#3d3638', iris: ['#b26a12', '#f0a62f'], whisker: '#2c2930',
    mood: { patience: 1.1, chatty: 0.7, pitch: 0.95, nerves: 0.3 },
  },
  {
    id: 'calico', name: 'Calico', note: 'Domestic longhair, strong opinions', shape: { slim: 0.12 }, size: 0.97, head: 1.03, ears: 0.96, tail: 1.02,
    fur: { ...longFur, short: 0.6, long: 0.42, spacing: 0.105, droop: 0.12 },
    coat: { pattern: 'calico', base: '#f4efe7', mark: '#26201f', second: '#cc7a37', root: '#f5f1ea', markRoot: '#4a3f3b', white: 0.55, tick: 0.1, pale: 0.2, contrast: 1 },
    nose: '#dc978c', pads: '#c99087', rim: '#5a4038', skin: '#e4bdae', iris: ['#7c8f34', '#c9c25a'], whisker: '#ffffff',
    mood: { patience: 0.6, chatty: 1, pitch: 1.1, nerves: 0.4 },
  },
  {
    id: 'sphynx', name: 'Sphynx', note: 'Warm suede, no fur', shape: { slim: 0.55 }, size: 0.98, head: 0.98, ears: 1.34, tail: 0.96,
    fur: { ...shortFur, short: 0, lean: 0.8, spacing: 0.06, guard: 0, sheen: [0.3, 14], under: 0.8 },
    coat: { pattern: 'skin', base: '#e4bcab', mark: '#9c8a8c', root: '#e4bcab', white: 0, tick: 0, pale: 0.2, contrast: 0.5 },
    nose: '#c98479', pads: '#cf8b80', rim: '#7c5048', skin: '#dcae9b', iris: ['#5c93a6', '#b5d6cf'], whisker: '#d9c8bf',
    mood: { patience: 1.5, chatty: 1.2, pitch: 1.02, nerves: 0.2 },
  },
];
