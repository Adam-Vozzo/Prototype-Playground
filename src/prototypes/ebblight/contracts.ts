// Ebblight contracts: every constant and type shared between modules.
// Constants, types and one-line packing helpers only. No imports, no state, no calls. (`Shell`
// names two DOM types; Node erases them.)
// Owner: foundation. Nobody else edits this file; ask for a change under "Contract requests"
// in docs/ecosystem-world/STATUS.md.
// Syntax rule for this file and for every sim module: erasable TypeScript only (no enum, no
// namespace, no constructor parameter properties), so Node can run the sim with no build step.
// Round 2 (the architect's pass, RULINGS R12 and R13): every member marked "round 2" below was added for
// a seam of the fix round. docs/ecosystem-world/rounds/round-2-interfaces.md says, seam by seam,
// who implements it and who calls it.

/* ---------- 1. Fixed numbers ---------- */

export const W = 320;                       // internal pixels: one room is one screen
export const H = 180;
export const TILE = 5;                      // px per tile
export const COLS = 64;                     // tiles per room
export const ROWS = 36;
export const MAP_COLS = 4;                  // rooms
export const MAP_ROWS = 3;
export const ROOM_COUNT = 12;               // room index = row * MAP_COLS + col
export const WORLD_COLS = 256;              // tiles: COLS * MAP_COLS
export const WORLD_ROWS = 108;              // tiles: ROWS * MAP_ROWS
export const WORLD_W = 1280;                // px
export const WORLD_H = 540;

export const TICK_HZ = 60;                  // the one fixed simulation rate
export const DT = 1 / 60;                   // seconds per tick
export const MAX_TICKS_PER_FRAME = 5;       // beyond this the game slows down instead of spiralling
export const SENSE_EVERY = 6;               // ticks: senses and decisions, 10 Hz per creature, staggered by index
export const ABSTRACT_EVERY = 12;           // ticks: each room's coarse step, 5 Hz, room = tick % 12
export const FX_EVERY = 6;                  // ticks: caustics, row slip and specks step at 10 Hz

export const MAX_CREATURES = 256;           // records in the whole world, real and abstract
export const MAX_DRAWN = 40;                // creatures drawn in the visible room
export const MAX_SMALL_LAMPS = 12;          // unshadowed gut lamps per frame
export const MAX_DYN_PIXELS = 8000;         // pixels written to the dynamic layer per frame
export const MAX_PARTICLES = 256;
export const MAX_LIGHT_GROUPS = 12;         // food-light maps per room: 3 textures of 4 channels
export const MAX_SITES = 64;                // feeding sites per room
export const MAX_BODIES = 8;                // separate water bodies per room
export const FOOD_W = 160;                  // food-light map size
export const FOOD_H = 90;
export const SURF_COLS = 160;               // water surface columns, 2 px each

// Round 2 (WD2, R13): the player's collision boxes and the moves the walk test may assume, in one
// place. player/player.ts moves with these numbers and world/validate.ts derives its walk test
// from them, so the two cannot disagree. Sizes are px; speeds px/s.
export const PLAYER_BODY = {
  RUN_W: 14, RUN_H: 6,                      // standing, running, jumping, swimming level
  LOW_H: 5,                                 // sneak, crawl, rest, curl: RUN_W wide
  CLIMB_W: 5, CLIMB_H: 14,                  // on a wall, a rung or a chain: one tile wide
  UPRIGHT_W: 6, UPRIGHT_H: 14,              // R13: swimming or climbing in a vertical passage two tiles (10 px) wide; UPRIGHT_H is the most it takes
  SHAFT_W: 10,                              // px: the passage width at or under which the swimming body turns upright
  HEAD_OFF: 4.5,                            // the head chunk sits this far from the box's middle
} as const;
export const PLAYER_MOVE = {
  GRAV: 520, JUMP_V: 121, AIR: 50,          // jump apex JUMP_V^2 / (2 GRAV) = 14.1 px (2 tiles); span 2 JUMP_V / GRAV x AIR = 23.3 px (4 tiles)
  CLIMB_UP: 18, GRIP_S: 3,                  // R5(b): 54 px (10 tiles) of climb per grip
  LEAP: 10,                                 // px a swimmer's breach clears above the line (2 tiles)
} as const;

// Round 2 (EB2, R12 and R13): the Float's raft numbers, one set for bodies and for counts.
export const RAFT = {
  SPACING: 26,                              // px between centres in a raft, at least
  POOL_PX: 30,                              // a pool shows at most floor(line width / POOL_PX) Floats
  MIN: 3, REACH: 120,                       // a raft is MIN or more Floats within REACH px on one line
  WAVE_S: 0.3,                              // on the knock the guts go dark one after another, this far apart
} as const;

// Round 2 (EB8, R13): a colony seeded in play. Its site takes one of the room's sprout light groups.
export const SPROUT = { FIRST_GROUP: 7, MAX: 5 } as const;   // slots 7-11 of RoomBake.groups

/* ---------- 2. Palette (ART_BIBLE.md section 2; tools/ecosystem-world/concept/eblib.py PAL) ---------- */

export const PAL = [
  0x04060a, 0x0a1016, 0x121c24, 0x1b2a33,              //  0- 3  K0-K3 ink
  0x283a42, 0x3d5254, 0x5e736c, 0x8fa08f, 0xccd3b8,    //  4- 8  S1-S5 stone
  0x2c2229, 0x47353b, 0x6d5257, 0x9d7d7a, 0xd3b9a7,    //  9-13  A1-A5 ash
  0x2a1311, 0x4f1f19, 0x7f3323, 0xb0532c, 0xdc8a45,    // 14-18  B1-B5 brick
  0xffb44a, 0xffecb0,                                  // 19-20  O1-O2 organ
  0x0b1f1b, 0x11352c, 0x1a5442, 0x2c8160, 0x5fbf8a,    // 21-25  V1-V5 patina
  0x2f9c56, 0x66dc78, 0xb9f79a, 0xf3ffd8,              // 26-29  E1-E4 ebblight
  0x06111a, 0x0a2030, 0x103547, 0x1a5566, 0x30808c,    // 30-34  W1-W5 water
  0x8cdbe4, 0xe0fbff,                                  // 35-36  T1-T2 tide
  0x6e1230, 0xff3f6c,                                  // 37-38  C1-C2 carmine
] as const;

export const P = {
  K0: 0, K1: 1, K2: 2, K3: 3,
  S1: 4, S2: 5, S3: 6, S4: 7, S5: 8,
  A1: 9, A2: 10, A3: 11, A4: 12, A5: 13,
  B1: 14, B2: 15, B3: 16, B4: 17, B5: 18,
  O1: 19, O2: 20,
  V1: 21, V2: 22, V3: 23, V4: 24, V5: 25,
  E1: 26, E2: 27, E3: 28, E4: 29,
  W1: 30, W2: 31, W3: 32, W4: 33, W5: 34,
  T1: 35, T2: 36,
  C1: 37, C2: 38,
} as const;
export type Pal = (typeof P)[keyof typeof P];

// The grade snaps to one sub-palette per pixel, chosen by region, by the light that owns the
// pixel and by the tide line. Emitters (E, O, T, C) are in no sub-palette: they are exact writes.
export const REGION = { DRY: 0, ASH: 1, DEN: 2 } as const;              // a room's `lut` header; per pixel in geom.a
export const OWNER = { NONE: 0, GRATE: 1, FOOD: 2, AMBER: 3 } as const; // NONE = ambient only
export const LUT_COUNT = 16;                                             // 0-11 above the line, 12-15 below it (lutId's range)
// Round 2 (AD5): gfx/palette.ts adds sub-palettes 16-19 after these (LUT_X: amber iron, amber copper, amber
// limescale, wet ash grate), chosen per pixel by the composite; the meta texture's r channel carries ids 0-19.
export const lutId = (region: number, owner: number, wet: boolean): number => (wet ? 12 + owner : region * 4 + owner);

/* ---------- 3. Tiles, rooms, world (WORLD.md section 4) ---------- */

export const TILE_ID = {
  AIR: 0,        // .  and every marker character
  MASONRY: 1,    // #
  IRON: 2,       // I
  DOOR: 3,       // X  solid until its door opens
  PIPE: 4,       // %  solid to animals, open to the player
  GRATE: 5,      // =  one-way platform
  RUNG: 6,       // H  climbable
  CHAIN: 7,      // |  climbable
  STANDING: 8,   // ~  standing water (upper and den rooms)
  BORE: 9,       // O  den mouth: open to the player only
} as const;
export type TileId = (typeof TILE_ID)[keyof typeof TILE_ID];

export const WHO = { ANIMAL: 0, PLAYER: 1, SMALL: 2 } as const;   // SMALL (Studs): open at BORE like the player, solid at PIPE like an animal (RULINGS R5d)
export type Who = (typeof WHO)[keyof typeof WHO];

export type RoomId = `r${0 | 1 | 2 | 3}${0 | 1 | 2}`;
export type Side = 'N' | 'E' | 'S' | 'W';
export type Biome = 'upper' | 'den' | 'tidal' | 'drowned';
export type RoomRole = 'hub' | 'feeding' | 'gauntlet' | 'den' | 'secret' | 'vista';
export type RegionName = 'dry' | 'ash' | 'den';
export type MarkKind =
  | 'seam' | 'rivet' | 'string'                 // growth points  * + !
  | 'rest' | 'start'                            // d p
  | 'home-stud' | 'home-float' | 'home-lintel' | 'home-shutter' | 'home-turnkey' | 'home-caisson'   // s f l h t c
  | 'roost-lintel';                             // r  round 2: where Lintels stand out the flood (r30). `l` is a lair: one Lintel each

export interface ExitDef { side: Side; from: number; to: number; lintel: boolean; secret: boolean; door: string | null }
export interface LinkDef {
  a: RoomId; b: RoomId; side: 'E' | 'S';        // b lies east or south of a
  from: number; to: number;                     // inclusive rows (E) or columns (S)
  lintel: boolean; secret: boolean;
  door: string | null; opensFrom: Side | null;
}
export interface PoolDef { name: string; tx: number; ty: number }
export interface PropDef {
  kind: string;                                 // machine, arch, bay, pier, farhall, grille, gauge, pipe, rod, chain, fg, flange, door, slit, drain, pocket
  layer: number;                                // 0-5, the art bible's L0-L5
  x: number; y: number; w: number; h: number;   // tiles, in the room
  args: Readonly<Record<string, string>>;
  // Round 2 arguments (world/FORMAT.md): `fall=<px>` on a grille or a lit slit (WD5: its darkest step ends that many px
  // below the prop's top row, through any exit under it); `timed=clack` and `opens-from=<side>` on a door (WD4, see
  // Movers); `span=<id>` on every room's copy of a SpanDef (WD3).
}
export interface MarkDef { kind: MarkKind; tx: number; ty: number }
export interface RoomDef {
  id: RoomId; index: number; col: number; row: number; name: string;
  biome: Biome; role: RoomRole; lut: RegionName;
  tideLow: number | null;                       // line row at low tide; null = no tide
  tideHigh: number | 'above' | null;
  lag: number;                                  // seconds
  exits: readonly ExitDef[]; pools: readonly PoolDef[]; props: readonly PropDef[]; marks: readonly MarkDef[];
  weights?: Readonly<Partial<Record<SpeciesName, 'attract' | 'avoid' | 'forbid'>>>;   // RULINGS R5e; absent = neutral
  light?: 'ref-1' | 'ref-2' | 'ref-6';          // round 2 (AD3): the `light` header, the reference a drowned room's ambient follows
  tiles: Uint8Array;                            // COLS * ROWS TileId, row-major
}
// Round 2 (WD3, R13 "a seam is drawn once"): a prop that crosses a room edge, written once in world.layout
// (`span <id> <kind> <layer> <wx> <wy> <w> <h> [key=value ...]`, WORLD tiles). The parser copies it
// into `props` of every room its box touches, moved to that room's tiles (x or y may then be
// negative, x + w may pass COLS) with `args.span = id`; a `vp=` argument is moved the same way.
export interface SpanDef { id: string; prop: PropDef }   // prop.x, prop.y in world tiles
export interface TideParams {
  period: number; lowSlack: number; flood: number; highSlack: number; ebb: number;   // seconds
  low: number; high: number;                    // Lw in world tiles: 103 and 46
  slackJitter: number;                          // seconds, drawn per cycle from the world seed
  knockAt: number;                              // seconds into low slack
}
export interface WorldDef {
  rooms: readonly RoomDef[];                    // by room index
  links: readonly LinkDef[];
  tide: TideParams;
  dens: readonly { id: string; room: RoomId; tx: number; ty: number }[];
  secrets: readonly { id: string; room: RoomId; kind: string }[];
  source: { room: RoomId; side: Side };         // where the river enters: r32 E
  spans: readonly SpanDef[];                    // round 2: props drawn once across room edges (already copied into the rooms' props)
  start: { room: RoomId; tx: number; ty: number; cycleT: number };   // the `p` mark; the game opens at cycle second 200
}
export interface WorldSource { map: string; rooms: Readonly<Record<string, string>> }   // raw file texts by room id

// A machine part that moves with the Heart (crosshead, flap, clack, flywheel spokes), or a body an
// animal leaves to stand on. Round 2; the list is empty in round 1.
export interface Mover {
  readonly id: string;
  readonly room: number;
  x: number; y: number; w: number; h: number;   // world px box
  vx: number; vy: number;                       // px/s, so riders are carried
  solid: boolean;                               // false: not collided; with vx or vy it carries what is in its box (a current), else drawn only
  update(clock: Clock): void;                   // position from the tick and the beat, nothing else
  draw(env: DrawEnv): void;
}

// Round 2 (WD4): the timed and pushed doors and every Mover, stepped by the sim (tick step 2, before the
// water). `step` is the only place a door changes in play: it calls WorldGrid.setDoor and emits
// { kind: 'door' }. A door prop with `timed=clack` follows the clock: open from the start of low slack
// until CLACK.DROP_T (40) ticks after TideState.knocked turns true (MOTION.md 4's anticipation), shut for the
// rest of the cycle. A door prop with `opens-from=<side>` opens for good after FLAP.STRAIN_T (24) ticks of
// unbroken 'push' events naming it from that side (world/movers.ts; player.ts emits 'push' on every tick it
// presses into a shut door tile that touches its box).
export interface Movers {
  readonly list: readonly Mover[];              // the same objects as WorldGrid.movers
  readonly spill: number;                       // round 2: the ebb's spill current now, 0..1 (r31's stair and r32)
  step(env: SimEnv): void;                      // every Mover.update(clock), then the door rules
}

// One tile grid for the whole map. All simulation runs in world pixels: wx 0..1279, wy 0..539.
export interface WorldGrid {
  readonly def: WorldDef;
  readonly tiles: Uint8Array;                   // WORLD_COLS * WORLD_ROWS, index = ty * WORLD_COLS + tx
  readonly movers: Mover[];
  version: number;                              // +1 whenever a door changes collision
  tile(tx: number, ty: number): TileId;         // outside the map: MASONRY
  solid(tx: number, ty: number, who: Who): boolean;
  solidAt(wx: number, wy: number, who: Who): boolean;
  sd(wx: number, wy: number, who: Who): number; // signed distance to the nearest solid tile edge, px; exact within 15, clamped beyond
  // Round 3 (PF4): out[0] = sd(wx, wy), out[1] = sd(wx + 0.5, wy) - sd(wx - 0.5, wy), out[2] = sd(wx, wy + 0.5) - sd(wx, wy - 0.5),
  // the same numbers as those five calls, from one read of the tiles around the point (rope and body collisions)
  sdGrad(wx: number, wy: number, who: Who, out: Float64Array): void;
  doorOpen(id: string): boolean;
  setDoor(id: string, open: boolean): void;
  doorAt(tx: number, ty: number): string | null;   // round 2: the id of the door whose tiles include this world tile (open or shut), else null
  readonly doors: readonly string[];            // round 2: every door id, named by a link or by a door prop (the clack is named by no link), in a fixed order
}

/* ---------- 4. The baked G-buffer: four RGBA8 layers of W x H per room, top row first ---------- */

export const LAYER = { FAR: 0, WALL: 1, MACHINE: 2, SOLID: 3, FRONT: 5 } as const;   // L4 is water and is never baked
//  albedo  rgb = surface colour (sRGB)                      a = height for lamp relief (0 flat .. 255 proud)
//  geom    r,g = unit vector to open air (128 = 0)          b = 128 + signed distance to the play-plane solid edge
//                                                               (air positive, inside a solid negative, px, clamped)
//          a   = layer | flags, see GEOM
//  light   r   = baked ambient x AMB_CODE (0..1.3); in the drowned row x DROWNED_CODE (0..1.75)
//                                                           g = baked grate shaft, already cut to 3 flat steps
//          b   = light factor for every family x 100        a = extra factor for the organ lamp x 255
//  mark    r   = exact palette index + 1 (0 = lit normally) g = feeding site + 1, or the far-hall step if FAR_STEP
//          b   = emitter threshold: the exact colour shows while site biomass x 255 >= b
//          a   = flags, see MARK
export const GEOM = { LAYER_MASK: 0x07, FLAT: 0x08, OVER: 0x10, COPPER: 0x20, REGION_SHIFT: 6 } as const;
//  FLAT: no dither on this pixel (far halls, machine).  OVER: drawn in front of animals (foreground, gratings).
//  COPPER: the back plane here is copper pipe (RULINGS R2: neither growth nor Studs live on it).
export const MARK = { BLOOM_MASK: 0x03, FLOOR: 0x04, KEEP_WET: 0x08, FAR_STEP: 0x10, IRON: 0x20, SCALE: 0x40 } as const;
//  BLOOM: 0 none, 1 half (E1, E2), 2 full (E3).  FLOOR: the exact colour is a minimum; brighter light shows instead.
//  KEEP_WET: keeps its exact colour under the line (hatch, hidden lines, flora).
//  Round 2 (AD2, R12 "what amber shows"): IRON: the surface here is iron (substrate material 2); SCALE: limescale.
//  With GEOM.COPPER these are the material classes the organ's ramp is chosen by; any other lit surface is brick or ashlar.

export interface SiteDef {
  index: number;                                // 0..MAX_SITES-1 within its room
  kind: 'seam' | 'rivet' | 'string';
  tx: number; ty: number;                       // room tiles
  group: number;                                // light group it feeds: 0..2 (pools A-C); round 2: SPROUT.FIRST_GROUP.. for a colony seeded in play
  pixels: number;                               // emitter pixels at full biomass
}
export interface LightGroup {
  kind: 'pool' | 'bleed' | 'sprout';            // a room's own pool; light through an exit; a colony seeded in play
  side: Side | null;                            // bleed only: which edge it enters by
  from: number;                                 // bleed only: the neighbour's room index, else -1
  weights: readonly [number, number, number];   // bleed only: share of the neighbour's pools A-C that reaches the edge
  solved: boolean;
}
export const DIRTY = { ALBEDO: 1, GEOM: 2, LIGHT: 4, MARK: 8, FOOD: 16 } as const;
export interface RoomBake {
  room: RoomId;
  albedo: Uint8Array; geom: Uint8Array; light: Uint8Array; mark: Uint8Array;   // W * H * 4 each
  food: Uint8Array;                             // MAX_LIGHT_GROUPS maps of FOOD_W * FOOD_H bytes, group-major
  poolMask: Uint8Array;                         // W * H: bit g set = pool g may light this pixel (a recessed machine keeps its light in its bay)
  substrate: Uint8Array;                        // round 2: W * H, the back plane kept after the bake (RULINGS R2). Bits 0-1 the feature flora grows on
                                                // (0 none, 1 mortar joint, 2 rivet head, 3 lip or soffit edge), bits 2-3 the material (0 none, 1 brick, 2 iron, 3 copper)
  groups: LightGroup[];                         // slots 0-2 pools A-C, 3-6 bleed N E S W, 7-11 sprouts
  sites: SiteDef[];
  grateIsAsh: boolean;
  shaftShadow: readonly [number, number];       // px offset of an animal's shadow in grate light
  dirty: number;                                // DIRTY bits: layers changed since the pipeline last uploaded them
}

// What a prop painter gets. Painters draw in room pixels but take every noise, course and
// hatch phase from world pixels (ox + x, oy + y), so walls meet across room edges.
export interface PaintCtx {
  readonly room: RoomDef;
  readonly ox: number; readonly oy: number;     // world px of the room's top-left corner
  readonly bake: RoomBake;
  readonly solid: Uint8Array;                   // W * H: 1 = play-plane solid pixel
  readonly substrate: Uint8Array;               // W * H: where flora may grow, packed as RoomBake.substrate (the same array)
  surface(x: number, y: number, rgb: number, height: number, layer: number, flags?: number): void;
  exact(x: number, y: number, pal: Pal, flags?: number): void;
  factor(x: number, y: number, all: number, organ: number): void;   // light.b and light.a
  maskPool(x: number, y: number, bits: number): void;
  hash(wx: number, wy: number, salt: number): number;      // 0..1, the same lattice hash as eblib.hash01
  noise(wx: number, wy: number, salt: number): number;     // value noise 0..1
}
// Round 2: light.r's two codes (AD3). gfx/ and light/ both read them from here.
export const AMB_CODE = 196;
export const DROWNED_CODE = 255 / 1.75;
// Round 2: a painter may be a generator function; bake/bake.ts runs it one step at a time (each yield
// is one step of at most 2 ms, R13). A plain painter runs whole in one step.
export type PropPainter = (ctx: PaintCtx, prop: PropDef) => void | Iterator<unknown>;
export interface Baker {
  register(kind: string, painter: PropPainter): void;      // 'machine:sluice-gate', 'arch', 'pier', ...
  bake(room: RoomDef): Generator<number, RoomBake, void>;  // albedo, geom, mark, sites; yields progress 0..1 every 2 ms or so
  stampBite(bake: RoomBake, x: number, y: number, r: number): void;   // a grazed disc: raises thresholds, sets DIRTY.MARK
  // Round 2 (EB8): paint a colony seeded in play into `mark` on the room's kept substrate (exact E pixels
  // with site.index and thresholds, as a baked colony of its kind), append it to bake.sites, make
  // bake.groups[site.group] an unsolved 'sprout' group and set DIRTY.MARK. False: nothing to grow on there.
  sprout(room: RoomDef, bake: RoomBake, site: SiteDef): boolean;
}
export interface LightBaker {
  solve(room: RoomDef, bake: RoomBake): Generator<number, void, void>;   // light.r, light.g and every food map; sets DIRTY bits
  resolve(room: RoomDef, bake: RoomBake, group: number): Generator<number, void, void>;   // one group again (a sprout)
}

// Round 2 (PF1, R13): every room's CPU bake for one world, the same code in Node and in the browser
// (core/bakery.ts). The sim owns one (Sim.bakery) and attaches the visible room's bake to the light
// field itself (Sim.attachView), so a room is never ticked before its bake is attached and Node cannot
// differ from the browser. core/game.ts steps the same jobs in the background and uploads what they made.
export interface Bakery {
  step(room: number): boolean;                  // one generator step (2 ms or less) of the room's job: terrain, light solve, then sprouts not yet in it. True: nothing left to do
  ensure(room: number): RoomBake;               // run the room's job to the end now and return its bake, every sprout of Ecology.sites(room) in it
  bakeOf(room: number): RoomBake | null;        // the finished bake, or null while its job is not done
  stampBite(room: number, x: number, y: number, r: number): void;   // Baker.stampBite on a finished bake (room px); nothing before that
  pin(room: number): void;                      // the room attached to the light field (-1 none): step() leaves its bake alone, so the sim's light never changes mid-view
  denMask(room: number): Uint8Array | null;     // polish (R15, for the capture tool): W x H, 1 = the den region of a room with a rest mark (bake/bake.ts denRegion over the bake's solids); null without one or before the bake
}

/* ---------- 5. The dynamic pixel layer: everything that moves, redrawn every frame ---------- */

// One RGBA8 buffer of W x H:  r = palette index + 1 (0 = empty)   g = mode | flags   b = parameter   a = bloom 0..255
export const DYN = {
  INK: 0,            // the exact palette colour
  THIN: 1,           // translucent part: 0.35 of what is behind, 0.65 ink
  RIM_LIT: 2,        // the colour shows only where grate light reaches the pixel 2 px toward `param` (16 directions); else K1
  RIM_DARK: 3,       // the colour shows only where the backdrop is darker than L* 24; else the colour in `param` (index + 1)
  GATE_LIT: 4,       // motes: the colour shows only inside grate or amber light
  MODE_MASK: 0x07,
  KEEP_WET: 0x08,    // keeps its colour under the line (organs, pits, slits); every other pixel there turns K1
  NO_SHADOW: 0x10,   // casts no shadow in grate light and does not break the tide line (threads, tines)
  OVER: 0x20,        // drawn over foreground statics (debug marks only)
} as const;

export interface DynLayer {
  readonly px: Uint8Array;                      // W * H * 4
  count: number;                                // pixels written since clear()
  clear(ox: number, oy: number): void;          // also sets the world px of the visible room's top-left corner
  put(wx: number, wy: number, pal: Pal, mode?: number, param?: number): void;   // world px; clipped to the room.
  // Later writes win, except THIN, which never replaces a pixel already written this frame.
  glow(wx: number, wy: number, pal: Pal, bloom: number): void;                  // exact colour that feeds bloom and keeps under the line
  line(wx0: number, wy0: number, wx1: number, wy1: number, pal: Pal, mode?: number): void;   // 1 px, no L corners
  blit(tones: Uint8Array, tw: number, th: number, wx: number, wy: number, flip: boolean, ramp: Uint8Array): void;
  // blit: `tones` is a tw x th grid of tone ids (0 = empty); ramp[tone * 4 ..] = palette index + 1, mode | flags, param, bloom
}

/* ---------- 6. Lamps: the only moving lights ---------- */

export interface LampList {
  heroOn: boolean;                              // the player's organ: amber family, shadowed, four bands and a hot core
  heroX: number; heroY: number;                 // world px
  heroRadius: number;                           // 16 + 40 * glow
  heroGain: number;
  small: Float32Array;                          // MAX_SMALL_LAMPS * 4: wx, wy, radius (7-10), gain. Food family, unshadowed, two bands
  smallCount: number;
  clear(): void;
  addSmall(wx: number, wy: number, radius: number, gain: number): boolean;   // false when the cap is reached
}

// The lighting numbers of eblib.py section 9. The shaders and the light field both read this table,
// so what an animal sees and what is drawn are cut at the same values. Colours are linear RGB.
export const LIGHT = {
  AMBIENT: [0.0715, 0.1014, 0.1235],            // (0.55, 0.78, 0.95) x 0.13
  STONE: [0.80, 0.93, 0.86],                    // grate light of the tidal and drowned rows
  ASH: [1.00, 0.80, 0.74],                      // grate light of the upper works
  FOOD: [0.275, 1.25, 0.625],                   // (0.22, 1.00, 0.50) x 1.25
  AMBER: [1.00, 0.56, 0.22],
  SAT: [0.25, 0.20, 0.0, 1.0],                  // by OWNER: how much of a surface's saturation each light keeps
  CAP: [1.0, 0.80, 0.36, 0.62],                 // by OWNER: lit luminance cap that keeps a family on its ramp
  POOL_CUTS: [0.05, 0.12, 0.26, 0.48, 0.76], POOL_VALS: [0.05, 0.13, 0.30, 0.58, 1.0],   // food light, 5 bands
  HERO_CUTS: [0.035, 0.16, 0.40, 0.72, 0.90], HERO_VALS: [0.07, 0.20, 0.48, 1.0, 1.7],   // organ: 4 bands and a core
  GUT_CUTS: [0.10, 0.45], GUT_VALS: [0.4, 1.0],                                          // small lamps, 2 bands
  SHAFT_CUTS: [0.12, 0.46, 0.74], SHAFT_VALS: [0.45, 0.72, 1.0],                         // grate shaft, 3 steps
  HERO_GAIN: 3.0,
  OWN_CLOSE: 0.8,                               // two families this close in luminance share a one-step dither border
  WOBBLE_PX: 9,                                 // period of the noise that keeps pools from being circles
} as const;

/* ---------- 7. World clock, tide and water ---------- */

export const PHASE = { LOW_SLACK: 0, FLOOD: 1, HIGH_SLACK: 2, EBB: 3 } as const;
export type Phase = (typeof PHASE)[keyof typeof PHASE];

export interface TideState {
  tick: number;                                 // ticks since the world began: the only time the sim knows
  cycle: number;                                // index of the current tide cycle
  t: number;                                    // seconds into this cycle
  period: number;                               // this cycle's length (slacks vary with the seed)
  phase: Phase;
  u: number;                                    // 0..1 through the phase
  level: number;                                // Lw in world px (tiles * 5); smaller is higher water
  rate: number;                                 // px/s, positive while the water rises
  beat: boolean;                                // true on the tick a beat of the Heart lands
  knock: boolean;                               // true on each of the two thuds of the priming knock
  knocked: boolean;                             // round 2 (WD4, R6): this cycle's first thud has landed: false from the start of low slack to the knock, true
                                                // for the rest of the cycle. A pure function of the cycle second, so it also holds while the clock is pinned
  beatInterval: number;                         // seconds between beats now; 0 when the Heart is silent
  step6: number;                                // tide level quantised to 6 steps, for the abstract layer
  pinned: boolean;
}
export interface Clock {
  readonly tide: TideState;
  step(): void;                                 // advance one tick
  pin(cycleT: number | null): void;             // debug: hold the cycle at this second, or release
  levelAt(cycleT: number): number;              // Lw in world px for a second of the nominal 270 s cycle
}

export const LINE_NONE = 32767;                 // no water surface in this column
export const LINE_ABOVE = -32768;               // the surface is above the frame: the column is under water from the top

export interface RoomWater {
  readonly room: number;
  readonly body: Uint8Array;                    // COLS * ROWS: 0 = dry, 1..MAX_BODIES = water body
  readonly level: Float32Array;                 // per body: surface y in room px, fractional; below 0 = above the frame
  readonly lineY: Int16Array;                   // W: row of the line in each column, ripples and lift included
  readonly S: Float32Array;                     // SURF_COLS: light reaching the line, 0..1.4
  readonly lift: Uint8Array;                    // W: 0..3 px
  readonly ring: Uint8Array;                    // W: 1 where a ring or a dash sits on the line
  readonly wet: Uint8Array;                     // W: height of the wet band above a falling line, 0..16 px
  readonly cols: Uint8Array;                    // W * 4, packed for upload: line row (255 none, 254 above), S * 180, lift | ring << 2, wet
                                                // (round 2: gfx/pipeline.ts adds a second texture row of its own, each column's depth origin)
  version: number;                              // +1 when `body` changes
}
export interface Water {
  room(index: number): RoomWater;
  depth(wx: number, wy: number): number;        // px under the surface; negative above it; -Infinity where no water is
  surfaceY(wx: number, wy: number): number;     // world y of the surface over this point; NaN if none
  flow(wx: number, wy: number, out: Float32Array): void;   // current, px/s
  splash(wx: number, wy: number, vy: number, width: number): void;
  ringAt(wx: number, wy: number): void;
  liftOver(wx0: number, wx1: number, wy: number, px: number): void;   // a large body under the line raises it
  shade(wx0: number, wx1: number, wy: number, k: number): void;       // a body under the line dims S(x) over its columns
  step(visibleRoom: number): void;              // once per tick
  refill(): void;                               // after a door or clack changes
}

/* ---------- 8. Random numbers ---------- */

export interface Rng {
  state: number;                                // uint32; save and restore by copying it
  u32(): number;
  next(): number;                               // 0 <= x < 1
  range(lo: number, hi: number): number;
  int(n: number): number;                       // 0..n-1
  chance(p: number): boolean;
  fork(salt: number): Rng;                      // an independent stream
}
export interface RngStreams {
  readonly seed: number;
  readonly world: Rng;                          // tide jitter, restocking, abstract encounters
  readonly cosmetic: Rng;                       // rigs and particles: may be skipped or reordered without changing the sim
  // each creature has its own stream in CreatureStore.rng
}

/* ---------- 9. Input and events ---------- */

export interface Input {
  moveX: number; moveY: number;                 // -1..1; |move| under 0.5 on the touch pad is a sneak
  sneak: boolean;
  jump: boolean; jumpPressed: boolean;          // *Pressed is true for exactly one tick
  eat: boolean; eatPressed: boolean;
  glowUp: boolean; glowUpPressed: boolean;
  glowDown: boolean; glowDownPressed: boolean;
  pause: boolean;
}

export type SoundTag = 'step' | 'land' | 'pry' | 'splash' | 'burst' | 'strike' | 'drip';
export type SimEvent =
  | { kind: 'sound'; wx: number; wy: number; loud: number; tag: SoundTag; by: number }
  | { kind: 'ripple'; wx: number; wy: number }
  | { kind: 'beat' }
  | { kind: 'knock' }
  | { kind: 'ebb' }                               // the tick the tide turns to ebb (RULINGS R6)
  | { kind: 'death'; id: number; species: number; wx: number; wy: number; by: number }
  | { kind: 'bite'; room: number; site: number; wx: number; wy: number; r: number }   // site -1: a light-fall (nothing to stamp)
  | { kind: 'door'; id: string; open: boolean }
  | { kind: 'push'; id: string; from: Side }      // round 2 (WD4): the player pressed against a shut door this tick, from that side of it
  | { kind: 'room'; from: number; to: number };
export interface EventBus {
  readonly now: readonly SimEvent[];            // events of the tick that has just run, in emit order
  emit(e: SimEvent): void;
  flip(): void;                                 // start a new tick
}

/* ---------- 10. Creatures ---------- */

export const SPECIES = { PLAYER: 0, FLOAT: 1, STUD: 2, TURNKEY: 3, LINTEL: 4, SHUTTER: 5, CAISSON: 6 } as const;
export type SpeciesId = (typeof SPECIES)[keyof typeof SPECIES];
export type SpeciesName = 'player' | 'float' | 'stud' | 'turnkey' | 'lintel' | 'shutter' | 'caisson';
export const SPECIES_COUNT = 7;
export const GROWTH = 7;                        // growth as a target column of the relationship table

export const REL = { IGNORES: 0, EATS: 1, FEARS: 2, UNEASY: 3, COMPETES: 4, LURED: 5 } as const;
export const BODY = { LINE: 0, CRAWLER: 1, ROLLER: 2, WADER: 3, SWIMMER: 4, GIANT: 5, AMPHIBIAN: 6 } as const;
export type BodyType = (typeof BODY)[keyof typeof BODY];

// Round 2 (RR3): a debug order for one creature (capture scripts only; null in play). A species that
// takes orders reads CreatureStore.order[i] in sense(); nothing else in the sim may read it.
export interface CreatureOrder { goalX?: number; strike?: boolean; hold?: boolean }   // walk to a world x, strike now, stand still

// Struct of arrays, capacity MAX_CREATURES. Index 0 is always the player. Iterate 0..high-1 in index order.
export interface CreatureStore {
  high: number;
  alive: Uint8Array;
  real: Uint8Array;                             // 1 = full body in or beside the visible room; 0 = abstract record
  species: Uint8Array;
  seed: Uint32Array;                            // looks and temperament
  rng: Uint32Array;                             // this creature's own stream state
  x: Float32Array; y: Float32Array;             // root chunk, world px
  vx: Float32Array; vy: Float32Array;           // px/s
  facing: Int8Array;                            // -1 or 1
  behaviour: Uint8Array;                        // the species' own behaviour id
  hold: Uint16Array;                            // ticks left before the behaviour may change
  hunger: Float32Array; fear: Float32Array; rest: Float32Array; reserve: Float32Array;   // 0..1
  glow: Float32Array;                           // own emission 0..1: what others see
  target: Int16Array;                           // creature index, or -1
  home: Int16Array;                             // nav node
  node: Int16Array;                             // nav node while abstract
  timer: Float32Array;                          // seconds until an abstract creature reaches `node`
  sim: (unknown | null)[];                      // private sim state while real (chunks, ghosts): owned by the species
  rig: (unknown | null)[];                      // cosmetic state while real: never read by any update()
  order: (CreatureOrder | null)[];              // round 2: debug orders, written only by Sim.order(); cleared by spawn(). Not hashed, not saved
  spawn(species: SpeciesId, wx: number, wy: number, seed: number): number;   // -1 when full
  kill(i: number, by: number): void;            // emits 'death'; by = -1 for starvation
}

export interface PlayerView {
  readonly id: 0;
  wx: number; wy: number;                       // head chunk
  glow: number; reserve: number;
  alive: boolean; inWater: boolean; sneaking: boolean; still: boolean; sheltered: boolean;
  curled: boolean;                              // resting in a den: the loop runs 6 ticks per frame (RULINGS R4)
  wakeDen: number;                              // index into WorldDef.dens of the last den curled up in; 0 is D1
}
export interface ViewState { room: number; ox: number; oy: number }   // the visible room and its world px origin

// Round 2 (EB6): what each real animal's last sense() found, for the sense overlay. Debug data: the
// species write it (only while `on`), debug/overlay.ts reads it, and nothing in the sim ever reads
// it, so it cannot change a hash. One slot per creature index; made by kit/senses.ts.
export interface SenseTrace {
  on: boolean;                                  // false in play: writers return at once
  tick: Int32Array;                             // tick of the creature's last sense(), -1 never
  range: Float32Array;                          // reach of its sight in px (0 = it does not see); the cone below
  axisX: Float32Array; axisY: Float32Array;     // unit vector down the middle of the cone
  coneCos: Float32Array;                        // cosine of the cone's half angle (-1 = all round)
  seen: Int16Array; seenA: Float32Array;        // the creature it is most aware of (-1 none) and that awareness, 0..1.4
  heard: Float32Array;                          // loudness of the loudest sound since its last sense (0 none)
  heardX: Float32Array; heardY: Float32Array;   // where that sound was, world px
  felt: Int16Array;                             // pressure or shade: the creature that set it off, -1 none
  note(i: number, tick: number): void;          // start creature i's record for this sense: clears its slots, stamps the tick
}

// Round 2 (R14; MOTION.md section 7): the points one rig tracks, for the capture tool's principles sheets.
// Debug data, like SenseTrace: the rig of creature `id` writes its points in draw(), only while `on`;
// debug/* reads them after the frame; nothing in the sim ever reads them. Made by gfx/dynlayer.ts
// (createMotionTrace); core/game.ts clears it before each frame's draw.
export const TRACK = { CENTRE: 0, HEAD: 1, TAIL: 2, FOOT: 3, KNEE: 4, HEM: 5, PART: 6, ACT0: 7, ACT1: 8 } as const;
//  CENTRE: the body's centre.  FOOT (a foot or a pad), KNEE: one point each, in the rig's own fixed order.
//  HEM: the middle of a comb's hem.  PART: the tip of any other loose part (a gill, an outrigger), in rig order.
//  ACT0, ACT1: two opposite corners of the acting part's box (the snout, the slot, the comb).
export const MAX_TRACK = 24;
export interface MotionTrace {
  on: boolean;                                  // false in play: rigs write nothing
  id: number;                                   // the creature whose rig writes (0 = the player); -1 none
  n: number;                                    // points written since clear()
  kind: Uint8Array;                             // MAX_TRACK: TRACK ids, in the order written
  x: Float32Array; y: Float32Array;             // MAX_TRACK each: world px
  flesh: number; iron: number;                  // px drawn this frame for the body's soft and rigid parts; -1 = the rig did not count them
  clear(): void;                                // n = 0, flesh = iron = -1
  put(kind: number, wx: number, wy: number): void;   // dropped when full
}

export interface SimEnv {
  readonly tick: number;
  readonly world: WorldGrid;
  readonly clock: Clock;
  readonly water: Water;
  readonly light: LightField;
  readonly store: CreatureStore;
  readonly species: SpeciesRegistry;
  readonly eco: Ecology;
  readonly nav: Nav;
  readonly events: EventBus;
  readonly rng: RngStreams;
  readonly player: PlayerView;
  readonly view: ViewState;
  readonly trace: SenseTrace;                   // round 2: debug only (see SenseTrace)
}
export interface DrawEnv {
  readonly sim: SimEnv;
  readonly layer: DynLayer;
  readonly lamps: LampList;
  readonly reducedMotion: boolean;
  readonly motion: MotionTrace;                 // round 2 (R14): debug only (see MotionTrace)
}

export interface SpeciesDef {
  readonly id: SpeciesId;
  readonly name: SpeciesName;
  readonly body: BodyType;
  readonly radius: number;                      // bounding radius, px: decides real or abstract, and draw clipping
  readonly drawOrder: number;                   // back to front
  readonly counted: boolean;                    // true: off-screen it is a count per node (Float, Stud), not a record
  enter(i: number, env: SimEnv): void;          // abstract -> real: place the body, fill store.sim[i]
  sense(i: number, env: SimEnv): void;          // real, every SENSE_EVERY ticks: senses, memory, pick a behaviour
  update(i: number, env: SimEnv): void;         // real, every tick: steer, move chunks, collide, eat, strike
  animate(i: number, env: DrawEnv): void;       // real, every tick: cosmetic rig only, cosmetic stream only
  draw(i: number, env: DrawEnv): void;          // real, once per rendered frame: write pixels, lamps, line lift, shade
  abstractStep(i: number, env: SimEnv, dt: number): void;       // abstract record: needs, travel between nodes, encounters
  abstractCount?(room: number, env: SimEnv, dt: number): void;  // counted species: update that room's census
  leave(i: number, env: SimEnv): void;          // real -> abstract: snap to a node, set the timer, clear sim[i] and rig[i]
}
export interface SpeciesRegistry {
  readonly defs: readonly (SpeciesDef | undefined)[];   // by SpeciesId
  readonly relType: Uint8Array;                 // SPECIES_COUNT x (SPECIES_COUNT + 1): [observer * 8 + target] -> REL
  readonly relK: Uint8Array;                    // same shape: intensity 0..255 (CREATURES.md's 0..9 x 28)
  register(def: SpeciesDef): void;
}

/* ---------- 11. Food, nodes and light the simulation can read ---------- */

export const BITE = { NONE: -1, FALL: -2 } as const;   // what Ecology.bite reports besides a site index
export interface EcoLog {                       // round 2: what the ecosystem did, for soak.mjs and the critics (R9)
  push(tick: number, text: string): void;
  drain(out: string[]): void;                   // moves every entry into `out`
}
export interface Ecology {
  readonly biomass: Float32Array;               // ROOM_COUNT * MAX_SITES, 0..1
  sites(room: number): readonly SiteDef[];
  graze(room: number, site: number, amount: number): number;           // returns what was taken
  bite(wx: number, wy: number, r: number): number;                     // a positional bite: the site index bitten, BITE.FALL for a light-fall, BITE.NONE
  pressure(room: number): number;                                      // the director's pressure valve: 0, or 0.2 for the rest of a tide (CREATURES.md 4.2)
  groupGain(room: number, out: Float32Array): void;                    // 0.25 + 0.75 * biomass, per light group
  count(room: number, node: number, species: SpeciesId): number;       // counted species off-screen
  addCount(room: number, node: number, species: SpeciesId, d: number): void;
  meanReserve(room: number, species: SpeciesId): number;
  lightFall(wx: number, wy: number, pixels: number): void;             // a body that died uneaten
  step(env: SimEnv): void;                      // regrowth, light-falls, population clamps
  // ---- round 2 (RR3): what species and the debug tools used to reach into eco/ for ----
  readonly counts: Float32Array;                // the census of counted species off-screen: [node * SPECIES_COUNT + species]
  readonly reserves: Float32Array;              // same shape: the mean reserve of that count
  readonly log: EcoLog;
  moveCount(from: number, to: number, species: SpeciesId, k: number): void;   // k individuals and their share of reserve, node to node
  fallFood(room: number, wx: number, wy: number, reach: number): number;      // a leaking light-fall within reach px: its time left, 0..1
  fallCount(room: number): number;              // light-falls still leaking in a room
  drawFalls(env: DrawEnv): void;                // the visible room's light-falls: cosmetic, writes only the dynamic layer and the lamp list
  uncovered(room: number, site: number): number;   // seconds since the falling line bared the site (the tender wet band); Infinity if not lately
  siteWet(room: number, site: number): boolean; // under water at the present tide step
  stringLength(room: number, site: number): number;   // full length, px, of a 'string' site's bead-string (20 to 45 by hash, R2); 0 for other kinds
  roomBiomass(room: number): number;            // mean biomass of the room's sites, the figure R6 is judged on; NaN with no sites
  sproutBiomass(room: number): number;          // the same for colonies seeded in play (group >= SPROUT.FIRST_GROUP), reported apart; NaN with none
  sproutsLit(room: number, bake?: RoomBake): void;   // EB8: the colonies seeded in this room whose light group is solved in `bake` (all of them without it) now shine. Only
                                                // Sim.attachView calls it (at a cut, the same tick in Node and in the browser); from then on they count in roomBiomass
  roomRange(room: number, species: SpeciesId): readonly [number, number];   // CREATURES.md 4.1: [fewest, most] a room holds
  total(env: SimEnv, species: SpeciesId): number;                // the whole map: records and counts
  roomTotal(env: SimEnv, room: number, species: SpeciesId): number;
  clampMin(species: SpeciesId): number;         // the director's floor and ceiling for the map (CREATURES.md 4.2 item 4)
  clampMax(species: SpeciesId): number;
  noBreed(species: SpeciesId): boolean;         // at or over the ceiling at the last slack: nothing of this species breeds
  // ---- round 2 (EB1, R13): a room never shows two Lintels ----
  shows(room: number, species: SpeciesId, except: number): boolean;   // a living real body of the species, other than creature `except`, is in that room
  // ---- round 2 (EB2, R13): one raft rule for bodies and counts ----
  raftAt(env: SimEnv, wx: number, wy: number): number;   // Floats, real and counted, within RAFT.REACH px of wx on the line over (wx, wy); a raft is RAFT.MIN or more
}

export interface NavNode {
  id: number;
  room: number;
  kind: 'exit' | 'den' | 'site' | 'home' | 'water' | 'roost' | 'perch';   // 'home': a lair (a home mark). Round 2: 'roost' (the `r` mark). Round 3 (R16): 'perch', a Stud's place above the crust at the knock
  tx: number; ty: number;                       // world tiles
  link: number;                                 // exit nodes: the node on the other side; else -1
}
// Round 2 (RR3): the node tables, built once from the world data (ids are stable for a world).
export interface NavTable {
  readonly byRoom: readonly (readonly number[])[];   // node ids of each room, ascending
  readonly site: Int16Array;                    // node id -> site index in its room ('site' nodes), else -1
  readonly home: Int8Array;                     // node id -> SpeciesId housed by a 'home' node (a lair), else -1
  readonly roost: Int8Array;                    // node id -> SpeciesId of a 'roost' node, else -1
  readonly gridded: Uint8Array;                 // ROOM_COUNT: 1 = the room has a real grid
  readonly back: readonly Uint8Array[];         // per room, COLS * ROWS: the back plane of each tile. 0 none, 1 brick, 2 iron, 3 copper (R2)
  readonly perch: Uint8Array;                   // round 3 (R16): node id -> 1 for a 'perch' node (brick two tiles or more above a tidal room's crust), else 0
}
export interface Nav {
  readonly nodes: readonly NavNode[];
  field(room: number, body: BodyType, goal: number): Int16Array;       // COLS * ROWS: steps to the goal node, -1 unreachable. Cached
  cost(a: number, b: number, body: BodyType, step6: number): number;   // seconds between two nodes at a tide step; Infinity if illegal
  legal(wx: number, wy: number, body: BodyType): boolean;              // may this body type be here at the present water level
  nearest(wx: number, wy: number, body: BodyType): number;             // node id, or -1
  invalidate(room: number): void;               // water crossed a tile row there, or a door moved
  // ---- round 2 (RR3): what species used to reach into eco/nav.ts for ----
  readonly table: NavTable;
  readonly step: number;                        // the tide step (TideState.step6) of the present water snapshot
  anchor(node: number, body: BodyType): number; // room tile index (ty * COLS + tx) where that body stands for the node, or -1
  anchorPx(node: number, body: BodyType, out: Float32Array): void;   // world px of that anchor's centre in out[0], out[1] (the node's own tile if it has none)
  depthAt(room: number, tile: number, step6: number): number;        // px of water over the tile's bottom edge at a tide step; -1 dry
  legalTile(room: number, tile: number, body: BodyType, step6: number): boolean;
  local(a: number, body: BodyType, step6: number): Float32Array;     // seconds from node a to each node of its room, in table.byRoom order; Infinity unreachable
  nextHop(a: number, b: number, body: BodyType, step6: number): number;   // the next node on the cheapest route from a toward b; -1 none; b when a === b
  highestNode(room: number, body: BodyType, step6: number): number;  // the room's highest node that body may stand on at that step, or -1
  // ---- round 2 (EB1, R13): lairs and the roost ----
  lairs(species: SpeciesId): readonly number[]; // the species' 'home' nodes, ascending. Hunters: one animal per lair (CreatureStore.home)
  roosts(species: SpeciesId): readonly number[];   // its 'roost' nodes (Lintel: the `r` mark in r30)
  // ---- round 2 (EB2, R12, R13): pools, their capacity, and where the tide carries a raft ----
  poolWidth(node: number, step6: number): number;   // px of open line through the node's LINE anchor at that step (the wet run at its surface row); 0 dry or no anchor
  poolCap(node: number, step6: number): number;     // Floats that pool shows at once: floor(poolWidth / RAFT.POOL_PX)
  floatCap(room: number, step6: number): number;    // the room's Float capacity: poolCap summed over its distinct pools
  carry(node: number, step6: number): number;       // where the tide takes a raft that cannot stay on `node` (dry, line above the frame, pool over capacity): the
                                                    // nearest node on open line through a wet link, in this room or the next; -1 none
}

// The CPU copy of the light on screen. In the visible room it reads the same baked bytes the GPU
// samples, plus the lamps; in every other room it is a coarse estimate from pool biomass.
export interface LightField {
  at(wx: number, wy: number, except?: number): number;   // all light on that point: ambient + grate + food x gain + lamps; `except` = a creature id whose own lamp is left out (0 = the player)
  food(wx: number, wy: number): number;
  grate(wx: number, wy: number): number;
  line(wx: number, wy: number): number;         // S(x) of the surface over this point; 0 if none
  attach(room: number, bake: RoomBake | null): void;   // the visible room's maps; every other room uses the coarse estimate
  readonly attached: number;                    // round 2 (PF1): the room whose bake is attached, -1 none. core/sim.ts keeps it equal to view.room
}

/* ---------- 12. Rendering ---------- */

export type DebugView =
  | 'final' | 'presnap' | 'albedo' | 'height' | 'geom' | 'layers' | 'owner'
  | 'ambient' | 'grate' | 'food' | 'amber' | 'water' | 'emitters' | 'dyn' | 'exact' | 'lut';
export interface LightSwitches {
  ambient: boolean; grate: boolean; food: boolean; organ: boolean; guts: boolean;
  bloom: boolean; caustics: boolean; mirror: boolean; snap: boolean;
}
export type Tier = 'A' | 'B' | 'C';

export interface FrameInputs {
  dyn: DynLayer;
  lamps: LampList;
  water: RoomWater;
  view: ViewState;
  groupGain: Float32Array;                      // MAX_LIGHT_GROUPS
  siteBiomass: Float32Array;                    // MAX_SITES, the visible room's slice
  fxStep: number;                               // floor(tick / FX_EVERY); frozen under reduced motion
  debugView: DebugView;
  lights: LightSwitches;
}
export interface Pipeline {
  readonly tier: Tier;
  setTier(t: Tier): void;
  hold(bake: RoomBake): void;                   // upload a room's static textures into a spare set, ahead of the cut
  show(room: RoomId): void;                     // make a held room the visible one: no upload
  patch(bake: RoomBake): void;                  // upload `mark` or `food` again after a bite or a new solve
  frame(f: FrameInputs): void;                  // the four passes
  read(out: Uint8Array): void;                  // debug only: the final W x H RGBA, top row first
  passTimes(): Readonly<Record<string, number>> | null;   // ms per pass when timing is on
  dispose(): void;
  // ---- round 2 ----
  // RR1: the pipeline tells the game about the GPU context. 'lost': the context went (nothing can be drawn);
  // 'restored': every texture set is back from the CPU bakes and frame() draws again; 'failed': the restore
  // threw (detail = the error's message). core/game.ts sets it; null = nobody listens.
  onContext: ((state: ContextState, detail?: string) => void) | null;
  // PF8: resolves when every program has compiled and linked (polled with KHR_parallel_shader_compile where the
  // browser has it, so the page keeps painting) and one warm-up frame has been drawn and forced with a 1 x 1 read.
  // Rejects with the compile or link error. core/game.ts awaits it behind the status line.
  warm(): Promise<void>;
  readonly uploadBytes: number;                 // PF3, PF5: running total of texture bytes sent to the GPU (hold, patch and frame)
  readonly roomUploadBytes: number;             // PF5: the part of uploadBytes sent by hold and patch only (a room's own textures)
  readonly uploadMs: number;                    // PF3: CPU ms frame() spent on its own uploads (dynamic layer, cols) in the last frame
  isHeld(room: RoomId, bake: RoomBake): boolean;   // PF5: this bake is on the GPU now (held since its last change)
  // ---- round 3 ----
  // PF7 (ENGINE.md 3.2): hold() spread over frames. Each call sends one part of the room's set (albedo, geom, light,
  // pool mask, mark, the food textures; at most 230 KB) and says whether the set is whole. A part whose layer changed
  // since it was sent goes again. The set is claimed (and the least recent set not on screen evicted) on the first call,
  // as hold() does; isHeld() is false until the last part is up. hold() still sends all of it at once (a cut that waits).
  holdStep(bake: RoomBake): boolean;
}
export type ContextState = 'lost' | 'restored' | 'failed';
// Round 2 (RR1): debug only, for the failure stills. 'lose': the GPU context is lost now (WEBGL_lose_context); 'restore':
// it comes back; 'bake': the next bake step throws.
export type Fault = 'lose' | 'restore' | 'bake';

// Round 2 (RR1): what the failure panel says. Shell.fail(text) is final (Reload is the next step);
// Shell.interrupt(text) is the recoverable state and clears with interrupt(null).
export const FAIL = {
  LOST: 'The picture was lost. Restoring it…',                                         // interrupt: a lost context
  RESTORE: 'The picture was lost and could not be restored. Reload to carry on.',      // fail: 'failed', or no 'restored' within 5 s
  BAKE: 'A room could not be built. Reload to try again.',                             // fail: a bake or a light solve threw
  BOOT: 'The game could not start. Reload to try again.',                              // fail: anything else thrown before the first frame
  CRASH: 'Something went wrong. Reload to carry on.',                                  // fail: a throw in play that is not a bake
} as const;

/* ---------- 13. The simulation, the player, the shell and the game ---------- */

export interface SaveState {
  version: 1; seed: number; tick: number;
  clockOffset: number;                          // the clock's offset; it moves when a debug pin is released
  worldRng: number;                             // state of the world stream
  wakeDen: number;                              // den the player wakes in (RULINGS R4); 0 is D1
  secrets: number;                              // one bit per secret found
  doors: Record<string, boolean>;
  player: { wx: number; wy: number; glow: number; reserve: number };
  biomass: number[];
  creatures: number[];                          // packed records
  census: number[];
}
export interface Population {
  readonly store: CreatureStore;
  stepReal(env: SimEnv): void;                  // sense (staggered) and update every real creature, then resolve bites, strikes, deaths
  stepAbstract(room: number, env: SimEnv): void;   // that room's records and counts; dt = ABSTRACT_EVERY ticks
  retarget(env: SimEnv): void;                  // the view moved or a body crossed the margin: call enter() and leave()
  animate(env: DrawEnv): void;
  draw(env: DrawEnv): void;                     // back to front, up to MAX_DRAWN and MAX_DYN_PIXELS
}
export interface Sim {
  readonly env: SimEnv;
  readonly player: Player;
  readonly population: Population;
  tick(input: Input): void;                     // exactly one fixed step
  hash(): string;                               // FNV-1a over every sim array: equal hashes mean equal worlds
  save(): SaveState;
  load(s: SaveState): void;
  skipTo(tick: number): void;                   // after a death: run every room coarsely, with no real bodies, up to this tick (RULINGS R4)
  // ---- round 2 ----
  readonly seed: number;                        // the seed this world was built from
  readonly bakery: Bakery;                      // PF1: the CPU bakes of this world
  attachView(): RoomBake;                       // PF1: make sure the visible room is baked and its bake is the one attached to the light field (and pinned
                                                // in the bakery); returns it. tick() and skipTo() call it first thing; core/game.ts calls it in a cut, so the
                                                // wait for a bake falls there. Nothing else may call LightField.attach
  readonly movers: Movers;                      // WD4
  readonly deadTicks: number;                   // ticks since the player died; 0 while it is alive
  readonly skipLeft: number;                    // PF7: ticks of world time the death skip still has to run; 0 = not skipping. While it is above 0 each
                                                // tick() runs a share of the skip coarsely (no player, no real bodies, no events) and the picture holds
  order(id: number, order: CreatureOrder | null): void;   // RR3: debug, sets CreatureStore.order[id] for a living creature
}

export interface Player {
  readonly view: PlayerView;
  place(wx: number, wy: number): void;
  wake(wx: number, wy: number, reserve: number): void;   // alive again, curled, at the wake den (RULINGS R4)
  update(input: Input, env: SimEnv): void;      // two half-steps of 1/120 s
  animate(env: DrawEnv): void;
  draw(env: DrawEnv): void;
}
export interface Fx {                           // bead-strings, particles: cosmetic, never read by the sim
  enterRoom(env: DrawEnv): void;
  animate(env: DrawEnv): void;                  // every tick
  draw(env: DrawEnv): void;                     // once per rendered frame
  readonly live?: number;                       // round 2: how many it has alive (fx/particles.ts; Stats.counts.particles)
}
export interface InputSource {
  read(out: Input): void;                       // fill `out` for one tick and clear the edges it handed over
  script(state: Partial<Input>, ticks: number): void;   // debug: hold this input for n ticks
  pad(state: Partial<Input>): void;             // ui/touchpad.ts hands over the on-screen pad's state; read() merges it with the keys
}
export interface Shell {                        // the DOM around the canvas: ui/shell.ts
  readonly canvas: HTMLCanvasElement;           // W x H, scaled by CSS in whole device pixels
  readonly overlay: HTMLCanvasElement;          // debug marks, stacked on the canvas, hidden in normal play
  readonly input: InputSource;
  status(text: string | null): void;            // one narrated line while booting; null hides it
  fail(message: string): void;                  // final: no WebGL2, a restore that failed, a bake that threw. Shows the panel with Reload
  interrupt(message: string | null): void;      // round 2 (RR1): recoverable: the same panel with this line and Reload while the picture is gone; null clears it. No effect after fail()
  setPaused(on: boolean): void;
  setGlow(g: number): void;                     // fill level of the glow rocker
  onPause: ((on: boolean) => void) | null;
  onSetting: ((key: 'tier' | 'reducedMotion', value: string) => void) | null;
  onRestart: (() => void | Promise<void>) | null;   // Restart in the pause menu: core/game.ts resets with the same seed
}
export interface Game {                         // browser only: core/game.ts
  readonly sim: Sim;
  readonly pipeline: Pipeline;
  readonly shell: Shell;
  readonly motion: MotionTrace;                 // round 2 (R14): the same object as DrawEnv.motion, for debug/*
  readonly ready: Promise<void>;
  frozen: boolean;
  timeScale: number;
  debugView: DebugView;
  lights: LightSwitches;
  reducedMotion: boolean;
  autoTier: boolean;
  godmode: boolean;                             // debug: the player neither starves nor dies
  stepTicks(n: number): void;
  render(fxStep?: number): void;                // fxStep: debug override of FrameInputs.fxStep for this frame
  reset(seed: number): void;
  showRoom(index: number, tx?: number, ty?: number): void;
  setView(index: number): void;                 // debug: cut the view to a room and hold it there without moving the player; -1 releases
  bakeOf(room: number): RoomBake | null;
  stats(): Stats;
  resetStats(): void;                           // round 2 (PF3): start a new window for Stats.frames, Stats.heap and Stats.skip
  fault(kind: Fault): void;                     // round 2 (RR1): debug, see Fault
  dispose(): void;
}

/* ---------- 14. Debug API: window.__eb, present only with ?debug=1 or in a dev build ---------- */

export interface CreatureInfo {
  id: number; species: SpeciesName; room: RoomId; real: boolean;
  wx: number; wy: number; behaviour: string;
  hunger: number; fear: number; rest: number; reserve: number; glow: number;
}
// Round 2 (PF3, R13): one figure per rendered frame over a window (since Game.resetStats(), the
// last 1,200 frames at most), in ms unless named.
export interface Series { n: number; median: number; p95: number; p99: number; max: number; over3x: number }   // over3x: frames above 3 x the median
export interface Stats {
  tick: number; room: RoomId; tier: Tier; fps: number;
  ms: { tick: number; animate: number; draw: number; upload: number; render: number; background: number };   // means per rendered frame over the last second
  gpu: Readonly<Record<string, number>> | null;
  counts: { real: number; drawn: number; abstract: number; smallLamps: number; dynPixels: number; particles: number; passes: number };
  tide: { t: number; phase: Phase; level: number };
  // ---- round 2 (PF3, PF5, PF7, PF8) ----
  frames: {
    cpu: Series;                                // ticks + cosmetic steps + draw + upload + render of one rendered frame
    background: Series;                         // bake slices and holds after the frame (R13: 4 ms at most once play has started)
    uploadBytes: Series;                        // texture bytes sent in the frame (not ms)
  };
  heap: { bytesPerFrame: number; gcDrops: number; exact: boolean } | null;   // from performance.memory; null where the browser has none. exact: precise memory info is on
  cut: { tick: number; from: RoomId; to: RoomId; cpuMs: number; waitMs: number; uploadBytes: number; uploadsNext2: number;
    // round 3 (PF4): the cut's own work, part by part (ms): the bake it waited for, show and holds, the light field's
    // attach, the ropes' settle on the cut frame, the particles, the cosmetic settle, the rest; tickMs = the tick that
    // moved the view; laterMs = the settle left to the quiet frames after it (spread: true for a cut in play)
    parts?: { waitMs: number; showMs: number; attachMs: number; stringsMs: number; particlesMs: number; settleMs: number;
      otherMs: number; tickMs: number; laterMs: number; spread: boolean };
  } | null;   // the last room cut: its frame's CPU,
                                                // the time it waited for a bake, bytes uploaded on the cut frame and on the two after it (R13: both 0)
  boot: { totalMs: number; compileMs: number; warmMs: number; longestTaskMs: number };   // mount to the first frame; shader compile; the warm-up frame; the longest task
  skip: { ticks: number; frames: number; maxFrameMs: number } | null;   // the last death skip: world ticks skipped, frames it was spread over, the worst frame
}
export interface CaptureMeta {
  room: RoomId; biome: Biome; seed: number; tick: number; tideT: number; hash: string;
  lineY: number[];                              // W entries, for the rubric's line checks
  waterMask: string;                            // PNG data URL, white = pixel under water
  bodyMask: string;                             // PNG data URL, white = animal, solid or foreground pixel that may break the line
  carmineMax: number;                           // C2 budget of this frame: the sum over hunters on screen, 16 each, 48 for a Shutter
  denMask?: string;                             // round 2 polish (R15): PNG data URL of the den region (bake/bake.ts denRegion), rooms with a rest mark only
}
export interface SheetOpts { id: number; frames: number; every: number; cols: number; scale: number; pad: number }
export interface FlickerResult {
  frames: number;
  staticPixels: number;                         // pixels outside the water zone and away from every animal
  changedStatic: number[];                      // per frame: static pixels whose colour changed since the frame before
  worstPercent: number;                         // max over frames of changedStatic / staticPixels * 100
  heatmap: string;                              // PNG data URL: changes per pixel over the run
}
export interface BenchResult {
  frames: number; room: RoomId; tier: Tier; renderer: string;
  frameMs: { median: number; p95: number; max: number };
  cpuMs: { tick: number; animate: number; draw: number; upload: number; render: number };
  gpuMs: Readonly<Record<string, number>> | null;
  counts: Stats['counts'];
  // ---- round 2 (PF3, R13): the bench calls Game.resetStats() when it starts and copies these from Game.stats() when it ends ----
  state: string;                                // the caller's name for the state benched: 'low', 'flood', 'ebb'
  tide: Stats['tide'];                          // where the tide stood when the bench ended
  series: Stats['frames']; heap: Stats['heap']; cut: Stats['cut']; boot: Stats['boot']; skip: Stats['skip'];
}
export interface EbDebug {
  readonly ready: Promise<void>;                // the start room is baked and one frame is drawn
  // time
  freeze(on?: boolean): void;                   // the frame loop stops ticking; step() and render() still work
  step(ticks?: number): void;                   // run exactly n ticks now, synchronously, without rendering
  render(): void;                               // draw the present state now
  tick(): number;
  seed(seed: number): void;                     // rebuild the world from a seed
  tide(at: 'low' | 'high' | number | null): void;   // pin the cycle (a number is seconds into it), or release
  timeScale(k: number): void;
  // space
  rooms(): { id: RoomId; name: string; baked: boolean; solved: boolean }[];
  go(room: RoomId, tx?: number, ty?: number): void;     // show that room; the player goes to the tile or to a safe one
  door(id: string, open: boolean): void;
  // creatures
  spawn(species: SpeciesName, tx: number, ty: number): number;   // in the visible room; returns the creature id
  kill(id: number): void;
  list(room?: RoomId): CreatureInfo[];
  follow(id: number | null): void;              // the view follows this creature from room to room
  order(id: number, order: CreatureOrder | null): void;   // round 2 (RR3): a debug order for one creature (Sim.order); null takes it back
  // player
  input(state: Partial<Input>, ticks: number): void;    // scripted input held for n ticks
  glow(v: number): void;
  godmode(on: boolean): void;
  // views
  view(name: DebugView): void;
  lights(o: Partial<LightSwitches>): void;      // lights({ food: false, organ: false, guts: false }) is rubric check 6
  overlay(o: { nav?: boolean; senses?: boolean; ids?: boolean; abstract?: boolean; light?: boolean; water?: boolean }): void;
  tier(t: Tier | 'auto'): void;
  reducedMotion(on: boolean): void;
  // capture and checks
  snapshot(scale?: number): string;             // PNG data URL of the final image, nearest-neighbour x scale
  sheet(o: SheetOpts): string;                  // steps the sim itself; PNG data URL of a contact sheet cropped to one creature
  flicker(frames: number, live: boolean): FlickerResult;
  bench(frames: number, state?: string): Promise<BenchResult>;   // round 2: `state` is copied into BenchResult.state ('' when absent)
  fault(kind: Fault): void;                     // round 2 (RR1): Game.fault
  caps(room: RoomId): { float: number; stud: number; lintel: number };   // round 2 (PF3): a room's caps as the sim keeps them
  resetStats(): void;                           // round 2 (PF3): Game.resetStats, the bench's start
  attached(): number;                           // round 2 (PF1): the room index whose bake the sim's light reads (-1 none)
  hash(): string;
  stats(): Stats;
  meta(): CaptureMeta;
}

declare global {
  interface Window { __eb?: EbDebug }
}
