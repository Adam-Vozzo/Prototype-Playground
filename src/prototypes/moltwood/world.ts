// The same small field drives swimming, the painted banks, habitat spawns and map.
export const WIDTH = 1680;
export const HEIGHT = 1320;
export const HOME = { x: WIDTH / 2, y: HEIGHT / 2 };
export const CELL = 4;
export const COLS = WIDTH / CELL;
export const ROWS = HEIGHT / CELL;
export const TAU = Math.PI * 2;
export interface Point { x: number; y: number }
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const sq = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (v: number) => v * v * (3 - 2 * v);

export function random(seed: number) {
  let x = seed | 0;
  return () => {
    x |= 0;
    x = x + 0x6d2b79f5 | 0;
    let t = Math.imul(x ^ x >>> 15, 1 | x);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/** Continuous value noise at a fixed scale. */
export function noise(seed: number, stride: number) {
  const cols = Math.ceil(WIDTH / stride) + 3;
  const rand = random(seed);
  const v = Float32Array.from({ length: cols * (Math.ceil(HEIGHT / stride) + 3) }, rand);
  return (x: number, y: number) => {
    const u = Math.abs(x) / stride, w = Math.abs(y) / stride;
    const i = (u | 0) + (w | 0) * cols;
    const t = ease(u % 1);
    return lerp(lerp(v[i], v[i + 1], t), lerp(v[i + cols], v[i + cols + 1], t), ease(w % 1));
  };
}

export const habitats = ['Bell meadow', 'Glasswater', 'Ember orchard', 'Moonfen'] as const;
export type Habitat = 0 | 1 | 2 | 3;
export interface Prop extends Point { type: 'tree' | 'log' | 'stone' | 'shrub' | 'fungus' | 'reeds' | 'lily'; variant: number; biome: Habitat }
export const relics = [
  { title: 'Orchard bell', gift: 'A chime draws nearby fruit to you every six seconds.', label: 'Fruit chime', brief: 'Pulls in fruit every 6s.', tint: '#ffd96b' },
  { title: 'Reed weir', gift: 'Swim at full speed. Each crossing restores your pounce.', label: 'River rush', brief: 'Water restores a pounce.', tint: '#7befe2' },
  { title: 'Honey kiln', gift: 'Each landing casts an ember at a nearby predator.', label: 'Ember shot', brief: 'Fire an ember on landing.', tint: '#ff9857' },
  { title: 'Moon loom', gift: 'A silk cocoon saves you from one fatal hit.', label: 'Second chance', brief: 'Survive a fatal hit.', tint: '#e4b4ff' },
] as const;
export interface Roost extends Point {
  region: Habitat;
  seen: boolean;
  awake: boolean;
  elapsed: number;
}
export interface Glade extends Point { region: Habitat; horizontal: boolean }
export interface Land {
  seed: number;
  coast?:boolean;
  glades: Glade[];
  terrain: Int8Array;
  zones: Uint8Array;
  props: Prop[];
  sites: Roost[];
}
export const cell = (x: number, y: number) => (clamp(y, 0, HEIGHT - 1) >> 2) * COLS + (clamp(x, 0, WIDTH - 1) >> 2);
export const habitat = (land: Land, x: number, y: number) => land.zones[cell(x, y)] as Habitat;
export const wet = (land: Land, x: number, y: number) => land.terrain[cell(x, y)] < 0;

export function makeLand(seed: number,coast=false): Land {
  const rand = random(seed ^ 87703);
  const pockets = noise(seed, 138), ribs = noise(seed ^ 95, 53), grains = noise(seed ^ 690, 17);
  const terrain = new Int8Array(COLS * ROWS), zones = new Uint8Array(COLS * ROWS);
  const props: Prop[] = [];
  const map: Land = { seed, coast, terrain, zones, props, sites: [], glades: [] };
  const w = HOME.x, h = HOME.y;
  for (let iy = 0; iy < ROWS; iy++) {
    for (let ix = 0; ix < COLS; ix++) {
      const x = ix * CELL, y = iy * CELL, i = ix + iy * COLS;
      const low = pockets(x, y) - .5, mid = ribs(x, y) - .5, high = grains(x, y) - .5;
      const wave = low * 152 + mid * 52 + high * 13;
      const zone = x + wave < 470 ? 1 : y + wave < 348 ? 3 : x + wave > 1165 ? 2 : 0;
      zones[i] = zone;
      const channel = Math.abs(x - 430 - 111 * Math.sin(y * .008 + (seed % 5)) - wave * .8) - 49;
      const pond = Math.hypot((x - w - 126) * .84, (y - h - 98) * 1.32) - 97;
      const wild = 67 + low * 227 + mid * 67 + high * 16 + (zone === 1 ? -40 : zone === 2 ? 32 : 0);
      const clearing = 245 - Math.hypot(x - w, y - h);
      let ground = Math.min(channel, Math.max(clearing, wild), pond + mid * 18 + high * 8);
      if(coast) {
        const salt=20+low*142+mid*45+high*12;
        const flat=Math.abs(y-h-255-Math.sin(x*.008+seed%8)*64-wave*.45)-38;
        const inlet=Math.abs(x-1290-115*Math.sin(y*.011+seed%4)-wave*.6)-31;
        const spit=142-Math.hypot((x-w)*.86,(y-h)*1.28);
        ground=Math.min(channel+8,Math.max(spit,Math.min(salt,flat,inlet)),pond+18+mid*22+high*10);
      }
      terrain[i] = clamp(Math.round(ground), -126, 126);
    }
  }
  const landmarks = random(seed ^ 177983);
  // Search a neighbourhood of a seed-dependent anchor. The weir belongs on water.
  const anchors = [[w + 264, h + 146], [351, h + 75], [1374, h + 54], [w - 66, 182]];
  for (let i = 0; i < anchors.length; i++) {
    const [ax, ay] = anchors[i];
    const reach = i === 0 ? 84 : 275;
    let site = { x: ax, y: ay }, best = -Infinity;
    for (let j = 0; j < 190; j++) {
      const x = Math.round(clamp(ax + (landmarks() * 2 - 1) * reach, 105, WIDTH - 105));
      const y = Math.round(clamp(ay + (landmarks() * 2 - 1) * reach, 105, HEIGHT - 90));
      const ground = terrain[cell(x, y)];
      if (map.sites.some(p => sq(p, {x, y}) < 348 ** 2)) continue;
      const value = (habitat(map, x, y) === i ? 150 : 0)
        + (i === 1 ? (ground < -6 ? 58 : 0) : Math.min(42, ground)) + landmarks() * 22;
      if (value > best) { best = value; site = { x, y }; }
    }
    map.sites.push({ ...site, region: i as Habitat, seen: false, awake: false, elapsed: 0 });
  }
  // Open quiet crossings where the colour fields meet. Their distant edge carries a landmark.
  const breaks: [Habitat, number, number][] = [
    [2, 1165, h - 146], [2, 1165, h + 256],
    [3, w - 182, 348], [3, w + 268, 348],
    [1, 470, h - 218], [1, 470, h + 306],
  ];
  for (const [region, x0, y0] of breaks) {
    const horizontal = region !== 3;
    let best = -Infinity, glade: Glade | null = null;
    for (let n = 0; n < 95; n++) {
      const x = x0 + Math.round((landmarks() - .5) * 132);
      const y = y0 + Math.round((landmarks() - .5) * 94);
      const soil = terrain[cell(x, y)];
      if (soil < 8 || map.sites.some(p => sq(p, {x, y}) < 122 ** 2)) continue;
      const left = habitat(map, x - (horizontal ? 27 : 0), y - (horizontal ? 0 : 27));
      const right = habitat(map, x + (horizontal ? 27 : 0), y + (horizontal ? 0 : 27));
      const score = Number(left !== right) * 120 + Math.min(soil, 32)
        - Math.hypot(x - x0, y - y0) * .45 + landmarks() * 8;
      if (score > best) { best = score; glade = { region, x, y, horizontal }; }
    }
    if (glade) map.glades.push(glade);
  }
  const place = (x: number, y: number, type: Prop['type'], variant = Math.floor(rand() * 5)) => {
    if (map.sites.some(p => Math.abs(p.x - x) < 49 && p.y - 65 < y && y < p.y + 65)) return;
    const tall = type === 'tree' || type === 'fungus';
    if (map.glades.some(p => Math.hypot(x - p.x, y - p.y - (tall ? 24 : 0)) < (tall ? 86 : 59))) return;
    if (tall) {
      // Keep close crowns rare, and prevent neighbouring stamps of the same tree.
      for (let i = props.length - 1; i >= 0 && props[i].y > y - 74; i--) {
        const q = props[i];
        if (q.type !== 'tree' && q.type !== 'fungus') continue;
        const d = (q.y - y) ** 2 + (q.x - x) ** 2;
        if (d < 34 ** 2) return;
        if (d < 74 ** 2 && q.variant === variant) variant = (variant + 2) % 5;
      }
    }
    props.push({ x: Math.round(x), y: Math.round(y), type, variant, biome: habitat(map, x, y) });
  };
  // Lush, walkable islands of shade. Keep the first path and the view around the player open.
  for (let y = 20; y < HEIGHT; y += 28) {
    for (let x = 10; x < WIDTH; x += 30) {
      const px = x + rand() * 26, py = y + rand() * 26;
      const dist = Math.hypot(px - w, py - h);
      if (dist < 151 || px > WIDTH - 5 || py > HEIGHT - 5) continue;
      const verge = Math.min(px, py, WIDTH - px, HEIGHT - py) < 34;
      const depth = terrain[cell(px, py)];
      const zone = habitat(map, px, py);
      if (depth < 0) {
        if (rand() < .25) place(px, py, depth > -14 ? 'reeds' : 'lily');
      } else if (depth < 9 && rand() < .54) {
        place(px, py, 'reeds');
      } else if (verge || (pockets(px, py) > .44 && rand() < .39)) {
        const species = rand();
        place(px, py, verge || species < .38 ? (zone === 3 ? 'fungus' : 'tree') : species < .82 ? 'shrub' : 'log');
      } else if (rand() < .13) place(px, py, rand() < .46 ? 'stone' : 'shrub');
    }
  }
  for (const [x, y, type] of [
    [-170, -36, 'tree'], [-138, -27, 'shrub'], [-144, 69, 'log'], [-201, 85, 'shrub'],
    [-101, -110, 'tree'], [137, -66, 'tree'], [174, -49, 'shrub'], [217, 28, 'tree'],
    [109, 20, 'reeds'], [145, 80, 'lily'], [76, 110, 'lily'], [6, 80, 'reeds'],
    [-67, 138, 'tree'], [-89, 119, 'shrub'], [-65, -39, 'stone'], [65, -107, 'shrub'],
  ] as const) {
    // Set the framing trees deliberately. Leave the surrounding forest to the seed.
    const kind = x < -150 ? 0 : x < -85 ? 1 : x > 180 ? 4 : x > 90 ? 2 : 3;
    place(w + x, h + y, type, type === 'tree' ? kind : undefined);
  }
  props.sort((a, b) => a.y - b.y);
  // A bush growing directly under a crown reads as a second trunk. Thin
  // the understorey in those stands. Keep every bearing tree and the
  // logs and stones that rebound a Thimble in exactly the same place.
  map.props=props.filter((p,i)=>{
    if(p.type!=='shrub' || sq(p,HOME)<186**2)return true;
    let crowded=0;
    for(let j=i-1;j>=0 && props[j].y>p.y-49;j--) {
      const q=props[j],d=sq(p,q);
      if(q.type==='shrub' && d<39**2)return false;
      if(q.type==='tree'||q.type==='fungus') {
        if(d<30**2)return false;
        if(d<54**2)crowded++;
      }
      if((q.type==='log'||q.type==='stone')&&d<26**2)return false;
    }
    for(let j=i+1;j<props.length && props[j].y<p.y+69;j++) {
      const q=props[j];
      if((q.type==='log'||q.type==='stone')&&sq(p,q)<26**2)return false;
      if(q.type!=='tree' && q.type!=='fungus')continue;
      if(sq(p,q)<30**2)return false;
      const d=(q.x-p.x)**2+(q.y-p.y-19)**2;
      if(d<33**2)return false;
      if(d<52**2)crowded++;
    }
    return crowded<2;
  });
  return map;
}
