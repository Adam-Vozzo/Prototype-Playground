# Ebblight: engine

Round 0. The module map, the contracts, the frame, how the art bible's light and water become
passes, room changes, determinism, the tools and the round-1 work split. Visual rules come from
`ART_BIBLE.md`; rooms and the tide from `WORLD.md`; animals from `CREATURES.md`; measurements from
`research/techniques.md` (cited as T §x). The painters in `tools/ecosystem-world/concept/` are the
executable spec of the look: where this file and a painter disagree about a pixel, the painter wins.
Where this file and `RULINGS.md` disagree, the rulings win; they are cited as R1 to R11. Species
names are capitalised when they mean the animal (Float, Stud, Turnkey, Lintel, Shutter, Caisson).

**`contracts.ts` is the truth where it differs from section 2.1.** Section 2 is the round-0 text and
is not edited between waves; the foundation (assignment 1) applied two accepted changes in the
file: `SaveState` gained `clockOffset`, `worldRng`, `wakeDen` and `secrets`, and `InputSource`
gained `pad()`. Contract requests made by the rulings are listed in 9.2, to be filed in `STATUS.md`.

Evidence labels: **[V]** measured for this file (4-core Xeon VM, Node 22.23.5, Playwright Chromium
on SwiftShader); **[T]** measured in `techniques.md`; **[E]** estimate. Phone CPU numbers are desktop
numbers x 4 [E]. Nobody has run this project on a phone yet.

## 0. The decisions

1. **One world, one tile grid, world pixels.** The simulation runs in world pixels (1280 x 540). A
   room is a 320 x 180 window on it. Collision is tiles only, everywhere: the art bible already makes
   every play-plane solid straight and on the 5 px grid, so the visible room, the other eleven and a
   Node run all collide the same way.
2. **The simulation runs without a browser.** Every sim, bake and light module is free of DOM and
   WebGL and uses erasable TypeScript only. Node 22 runs them directly through a 30-line loader hook
   [V]. Room validation, ecosystem soak runs and determinism checks use the real code.
3. **Static light is baked on the CPU and never solved on the GPU.** Ambient, grate shafts and one
   food-light map per emitter group are computed once per room. The food maps come from a direct
   area-light solve, a port of `eblib.pool()`, the function the reference frames were painted with.
   It costs 1 to 14 ms per group here [V]. The GPU samples the same bytes the animals' senses read.
   This changes one clause of art bible section 4 ("cascades run at room load"): the mechanism, not
   the result. Reasons are in 4.1.
4. **Four GPU passes per frame:** composite, bloom across, bloom down, grade. No jump flood and no
   per-frame global illumination.
5. **Hue ownership is decided per pixel in the composite.** The grade snaps with one of 16
   sub-palettes chosen by region, owner and the tide line. Emitters and inks are exact palette
   writes that never pass through a lookup table.
6. **Everything that moves is palette-indexed pixels in one RGBA8 layer** with five draw modes.
   Moving lights are a lamp list: the organ, and at most 12 small unshadowed gut lamps. Predators
   cast nothing.
7. **Water belongs to the world, not to a room.** One level `Lw`; pools held by sills; trapped air
   decided by a vent rule; one lagging room. Open edges therefore always agree. A room may hold at
   most one water surface per pixel column, and the validator enforces it.
8. **A room change is a hard cut** on the tick the player's head crosses an edge. Neighbours are
   baked and uploaded in the background beforehand, so the cut uploads nothing.
9. **Only the visible room is real.** The other rooms take turns: room `tick % 12` gets a coarse
   step every 12 ticks.
10. **`window.__eb` and the capture script exist from the foundation on.** Critics judge captures
    made through them and nothing else.

## 1. Module map

All game code is in `src/prototypes/ebblight/`. Owner roles: **F** foundation, **W** world, **T**
terrain bake, **M** machines, **L** light bake, **R** render, **H** water, **K** creature kit, **S**
species, **E** ecosystem, **P** player, **U** interface, **D** debug and capture. A dot in the Node
column means the file runs in Node: no DOM, no WebGL, no `import.meta`, erasable syntax only.

| File | Owner | Node | One responsibility | Exports other modules use |
| --- | --- | --- | --- | --- |
| `meta.ts` | F | | Library card. Imports only the `PrototypeMeta` type. `hidden: true` until the lead lists it | default |
| `index.ts` | F | | `mount`: styles, shell, world sources, game, optional debug chunk, cleanup | `mount` |
| `style.css` | U | | Every class prefixed `eb-` | |
| `contracts.ts` | F | . | Section 2, plus the accepted changes (the file is the truth) | everything |
| `core/rng.ts` | F | . | mulberry32 streams; `hash2`, `vnoise`, `fbm` with eblib's lattice hash | `makeRng`, `makeStreams`, `rnd`, `hash2`, `vnoise`, `fbm` |
| `core/shapes.ts` | F | . | Point tests ported from `eblib.py` section 5: rect, disc, ring, ellipse, arch, capsule, hand-wheel | 2.2 |
| `core/clock.ts` | F | . | Tick counter, tide cycle, `Lw(t)`, beats, knock, pin | `createClock` |
| `core/events.ts` | F | . | Per-tick event list | `createEvents` |
| `core/sim.ts` | F | . | Builds `SimEnv`; owns the tick order (3.1), the state hash, save and load | `createSim(src, seed)` |
| `core/bakery.ts` | F | . | Round 2: `Bakery`, every room's CPU bake for one world (terrain, light solve, sprouts), the same code in Node and in the browser. The third composition root: it wires the terrain baker, the machine painters and the light baker | `createBakery(world, seed, sites)` |
| `core/game.ts` | F | | Browser composition root: sim, bakers, pipeline, shell; view, bake queue, room cut, tier governor; the save in `localStorage` under `ebblight:` (round 2) | `createGame(shell, src, opts)` |
| `core/loop.ts` | F | | rAF accumulator, pause on a hidden tab, freeze and step hooks | `startLoop` |
| `world/roomfile.ts` | W | . | Parse `.room` files and `world.map` | `parseWorld(src)` |
| `world/validate.ts` | W | . | Validator rules (WORLD.md 4.3 and 4.5 below) | `validate(def)` |
| `world/grid.ts` | W | . | `WorldGrid`: tiles, doors, `sd()` | `createGrid(def)` |
| `world/movers.ts` | W | . | `Movers`: crosshead, flap, clack, flywheel spokes and the door rules (round 2; an empty list in round 1) | `createMovers(world)` |
| `world/world.map`, `world/rooms/rCR.room` | W | | The data: 12 room files and the world block | read as raw text |
| `bake/bake.ts` | T | . | `Baker`: step list, `PaintCtx`, solid mask, distance field, normals | `createBaker(world, seed)` |
| `bake/materials.ts` | T | . | Brick, ashlar, iron plate, rivets, copper pipe, limescale: albedo and height | 2.2 |
| `bake/section.ts` | T | . | Play-plane solids as a section: K0, K2 hatch, cut lines, hidden lines, rim rings | |
| `bake/tidechart.ts` | T | . | Stain, crust, mineral rings, gauge boards from a room's `tide` rows | |
| `bake/farhalls.ts` | T | . | L0 arcades in flat steps, with their step numbers | |
| `bake/flora.ts` | T | . | Growth points to colonies on the substrate; site ids, thresholds, bloom class; bites | `stampBite` through `Baker` |
| `bake/props.ts` | T | . | Generic props: arch, bay, pier, grille bars, gauge, pipe, rod, chain, fg, flange, door, slit, and a plain stand-in machine | |
| `bake/machines/<kind>.ts` | M | . | One painter per machine (12 in the end) | `paint: PropPainter` |
| `bake/machines/index.ts` | M | . | The list of machine painters | `MACHINES` |
| `light/lightbake.ts` | L | . | Ambient map, grate shafts, food-map solver, bleed groups | `createLightBaker(world)` |
| `light/lightfield.ts` | L | . | `LightField`: what the senses read | `createLightField(...)` |
| `gfx/gl.ts` | R | | Program, texture, target, uniform cache, dispose (from `pixel-room/gfx.ts`) | |
| `gfx/pipeline.ts` | R | | `Pipeline`: texture sets, the four passes, views, tiers, context loss | `createPipeline(canvas, tier)` |
| `gfx/shaders/{common,composite,bloom,grade}.ts` | R | | GLSL sources as strings | |
| `gfx/palette.ts` | R | | Linear palette, the 16 sub-palettes, lookup atlas builder, mirror table | |
| `gfx/dynlayer.ts` | R | . | `DynLayer` and `LampList` | `createDynLayer`, `createLampList` |
| `gfx/caustics.ts` | R | | The 64 x 64 filament tile, made in code at boot | |
| `water/tide.ts` | H | . | Levels, sills, pockets, the lagging room, per-room bodies, wet band, currents | `createWater(...)`, `fillWorld(...)` |
| `water/surface.ts` | H | . | Surface springs, splashes, rings, lift, `S(x)`, column packing | |
| `fx/particles.ts` | H | | Drips, motes, bubbles, splash droplets (cosmetic) | `createParticles(): Fx` |
| `kit/body.ts` | K | . | Chunks, bonds, tile and mover collision, buoyancy | 2.2 |
| `kit/chain.ts` | K | . | Verlet rope; follow-the-leader chain | 2.2 |
| `kit/ik.ts` | K | . | Two-bone IK; FABRIK | 2.2 |
| `kit/gait.ts` | K | . | Foot homes, the step rule, footing | 2.2 |
| `kit/spring.ts` | K | . | Second-order follower, exact damper | 2.2 |
| `kit/raster.ts` | K | . | Tone grid: capsule, 1 px line, polygon, stamp, broken rim | 2.2 |
| `kit/senses.ts` | K | . | Sight, sound, pressure, awareness, ghosts | 2.2 |
| `kit/brain.ts` | K | . | Needs, utility pick with inertia, relationship lookups | 2.2 |
| `fx/strings.ts` | K | | Bead-strings: ropes that hang or float, shortened by grazing | `createStrings(): Fx` |
| `species/<name>.ts` | S | . | One file per species: `float`, `stud`, `turnkey`, `lintel`, `shutter`, `caisson` | `def: SpeciesDef` |
| `species/index.ts` | S | . | The list of species | `SPECIES_DEFS` |
| `eco/registry.ts` | E | . | `SpeciesRegistry` and the relationship table of CREATURES.md 1.2 | `createRegistry()` |
| `eco/population.ts` | E | . | `CreatureStore`, real or abstract, caps, bites, strikes, deaths | `createPopulation(reg)` |
| `eco/abstract.ts` | E | . | The coarse room step, census, encounters | |
| `eco/growth.ts` | E | . | Biomass, grazing, light-falls, group gains | `createEcology(world)` |
| `eco/director.ts` | E | . | Population clamps, restocking, the pressure valve | |
| `eco/nav.ts` | E | . | Nodes, tile classes, distance fields, jump links, tide-step costs | `createNav(world, water)` |
| `player/input.ts` | P | | `InputSource`: keyboard, pad state, scripted input | `createInput(signal)` |
| `player/player.ts` | P | . | The player's body, moves, glow, reserve, eating, dying | `createPlayer()` |
| `player/rig.ts` | P | . | The player's rig and drawing | |
| `ui/shell.ts` | U | | `Shell`: stage, canvas fit, boot status, failure, pause menu, settings | `createShell(root, signal)` |
| `ui/touchpad.ts` | U | | Move pad and buttons; writes pad state for `input.ts` | |
| `ui/audio.ts` | U | | Round 2: beat, knock, drips and splashes from `events`, through `src/lib/audio.ts`; a haptic tick on the beat | |
| `debug/api.ts` | D | | `window.__eb` | `install(game)` |
| `debug/overlay.ts` | D | | 2D marks over the canvas: nav, senses, ids, abstract world, light, water | |
| `debug/hud.ts` | D | | Frame-time graph and counters | |
| `debug/capture.ts` | D | | In-page snapshot, contact sheet, flicker and bench | |

Dev tools, in `tools/ecosystem-world/` (plain Node `.mjs` and Python, never bundled):

| File | Owner | Purpose |
| --- | --- | --- |
| `lib/ts-loader.mjs` | W | Loader hook: extension-less imports resolve to `.ts`, `?raw` becomes a string module |
| `validate-rooms.mjs` | W | Runs `validate()` on the real room files; prints the report of WORLD.md 5.5 |
| `soak.mjs` | E | Headless sim for N tides: populations, biomass, hashes |
| `lint-sim.mjs` | F | Fails on `Math.random`, `Date`, `performance.now`, DOM globals, `globalThis`, `enum` or `namespace` in a Node-marked file, and (round 2) on any import across owners that the rule below does not allow, type-only imports included |
| `capture.mjs`, `lib/browser.mjs` | D | Playwright capture commands (6.2) |
| `measure.py` | D | The art bible's measured rubric on a capture, through `eblib.rubric()` |
| `scenarios.json` | D | The fixed list of shots: room, tide, seed, player tile and glow, scripted input |
| `concept/` | (exists) | Reference painters. Read-only for builders |

Rules for every file:

- Across owners a file imports only `contracts.ts`, `core/rng.ts`, `core/shapes.ts`, `kit/*` and,
  for machine painters, the `bake/materials.ts` helpers of 2.2. Factories are wired together in
  `core/sim.ts`, `core/game.ts` and (round 2) `core/bakery.ts`, and nowhere else. `lint-sim.mjs`
  checks this rule on every file; a type another owner needs belongs in `contracts.ts`.
- `index.ts` reads `world/world.map` and `world/rooms/*.room` as raw text (`?raw`, through
  `import.meta.glob`) and hands them to `createGame` as a `WorldSource`. Tools read the same files
  with `fs`. No other file knows where the data lives.
- Only `debug/api.ts` adds anything to `window`. Nothing in a Node-marked file touches `window`,
  `document`, `performance` or WebGL. The list of Node-marked files lives once, in `lint-sim.mjs`,
  copied from the table above.
- No allocation per tick or per frame: buffers are made once and reused (T §1.4 item 8).
- The foundation leaves a stub in every file it does not own, first line
  `// STUB(foundation): replace this file`. The owner replaces the whole file.
  `grep -r "STUB(foundation)" src/prototypes/ebblight` lists what is still fake.
- Repo rules (`CLAUDE.md`): `meta.ts` stays import-free apart from the type; CSS comes in through
  `?inline` and `useStyles(css, signal)`; icons are Lucide through `src/lib/icon.ts`; every listener
  takes `signal`; `mount` returns `game.dispose`, which stops the loop, frees every GL object and
  deletes `window.__eb`. `debug/*` is loaded with `import()` only when the route has `?debug=1` or
  in a dev build, so it is its own chunk. After `npm run build` the main `index-*.js` must not have
  grown by more than the size of `meta.ts`.

## 2. Contracts

### 2.1 `contracts.ts`

The exact text. It was type-checked with this repo's compiler and flags plus `--erasableSyntaxOnly`,
and loaded by Node 22 [V].

```ts
// Ebblight contracts: every constant and type shared between modules.
// Constants, types and one-line packing helpers only. No imports, no state, no calls. (`Shell`
// names two DOM types; Node erases them.)
// Owner: foundation. Nobody else edits this file; ask for a change under "Contract requests"
// in docs/ecosystem-world/STATUS.md.
// Syntax rule for this file and for every sim module: erasable TypeScript only (no enum, no
// namespace, no constructor parameter properties), so Node can run the sim with no build step.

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
export const LUT_COUNT = 16;                                             // 0-11 above the line, 12-15 below it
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

export const WHO = { ANIMAL: 0, PLAYER: 1 } as const;
export type Who = (typeof WHO)[keyof typeof WHO];

export type RoomId = `r${0 | 1 | 2 | 3}${0 | 1 | 2}`;
export type Side = 'N' | 'E' | 'S' | 'W';
export type Biome = 'upper' | 'den' | 'tidal' | 'drowned';
export type RoomRole = 'hub' | 'feeding' | 'gauntlet' | 'den' | 'secret' | 'vista';
export type RegionName = 'dry' | 'ash' | 'den';
export type MarkKind =
  | 'seam' | 'rivet' | 'string'                 // growth points  * + !
  | 'rest' | 'start'                            // d p
  | 'home-stud' | 'home-float' | 'home-lintel' | 'home-shutter' | 'home-turnkey' | 'home-caisson';   // s f l h t c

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
}
export interface MarkDef { kind: MarkKind; tx: number; ty: number }
export interface RoomDef {
  id: RoomId; index: number; col: number; row: number; name: string;
  biome: Biome; role: RoomRole; lut: RegionName;
  tideLow: number | null;                       // line row at low tide; null = no tide
  tideHigh: number | 'above' | null;
  lag: number;                                  // seconds
  exits: readonly ExitDef[]; pools: readonly PoolDef[]; props: readonly PropDef[]; marks: readonly MarkDef[];
  tiles: Uint8Array;                            // COLS * ROWS TileId, row-major
}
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
  solid: boolean;                               // false: drawn only
  update(clock: Clock): void;                   // position from the tick and the beat, nothing else
  draw(env: DrawEnv): void;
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
  doorOpen(id: string): boolean;
  setDoor(id: string, open: boolean): void;
}

/* ---------- 4. The baked G-buffer: four RGBA8 layers of W x H per room, top row first ---------- */

export const LAYER = { FAR: 0, WALL: 1, MACHINE: 2, SOLID: 3, FRONT: 5 } as const;   // L4 is water and is never baked
//  albedo  rgb = surface colour (sRGB)                      a = height for lamp relief (0 flat .. 255 proud)
//  geom    r,g = unit vector to open air (128 = 0)          b = 128 + signed distance to the play-plane solid edge
//                                                               (air positive, inside a solid negative, px, clamped)
//          a   = layer | flags, see GEOM
//  light   r   = baked ambient x 196 (0..1.3)               g = baked grate shaft, already cut to 3 flat steps
//          b   = light factor for every family x 100        a = extra factor for the organ lamp x 255
//  mark    r   = exact palette index + 1 (0 = lit normally) g = feeding site + 1, or the far-hall step if FAR_STEP
//          b   = emitter threshold: the exact colour shows while site biomass x 255 >= b
//          a   = flags, see MARK
export const GEOM = { LAYER_MASK: 0x07, FLAT: 0x08, OVER: 0x10, REGION_SHIFT: 6 } as const;
//  FLAT: no dither on this pixel (far halls, machine).  OVER: drawn in front of animals (foreground, gratings).
export const MARK = { BLOOM_MASK: 0x03, FLOOR: 0x04, KEEP_WET: 0x08, FAR_STEP: 0x10 } as const;
//  BLOOM: 0 none, 1 half (E1, E2), 2 full (E3).  FLOOR: the exact colour is a minimum; brighter light shows instead.
//  KEEP_WET: keeps its exact colour under the line (hatch, hidden lines, flora).

export interface SiteDef {
  index: number;                                // 0..MAX_SITES-1 within its room
  kind: 'seam' | 'rivet' | 'string';
  tx: number; ty: number;                       // room tiles
  group: number;                                // light group it feeds: 0..2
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
  readonly substrate: Uint8Array;               // W * H: where flora may grow. 0 none, 1 mortar joint, 2 rivet head, 3 lip or soffit edge
  surface(x: number, y: number, rgb: number, height: number, layer: number, flags?: number): void;
  exact(x: number, y: number, pal: Pal, flags?: number): void;
  factor(x: number, y: number, all: number, organ: number): void;   // light.b and light.a
  maskPool(x: number, y: number, bits: number): void;
  hash(wx: number, wy: number, salt: number): number;      // 0..1, the same lattice hash as eblib.hash01
  noise(wx: number, wy: number, salt: number): number;     // value noise 0..1
}
export type PropPainter = (ctx: PaintCtx, prop: PropDef) => void;
export interface Baker {
  register(kind: string, painter: PropPainter): void;      // 'machine:sluice-gate', 'arch', 'pier', ...
  bake(room: RoomDef): Generator<number, RoomBake, void>;  // albedo, geom, mark, sites; yields progress 0..1 every 2 ms or so
  stampBite(bake: RoomBake, x: number, y: number, r: number): void;   // a grazed disc: raises thresholds, sets DIRTY.MARK
}
export interface LightBaker {
  solve(room: RoomDef, bake: RoomBake): Generator<number, void, void>;   // light.r, light.g and every food map; sets DIRTY bits
  resolve(room: RoomDef, bake: RoomBake, group: number): Generator<number, void, void>;   // one group again (a sprout)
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
  | { kind: 'death'; id: number; species: number; wx: number; wy: number; by: number }
  | { kind: 'bite'; room: number; site: number; wx: number; wy: number; r: number }
  | { kind: 'door'; id: string; open: boolean }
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
  spawn(species: SpeciesId, wx: number, wy: number, seed: number): number;   // -1 when full
  kill(i: number, by: number): void;            // emits 'death'; by = -1 for starvation
}

export interface PlayerView {
  readonly id: 0;
  wx: number; wy: number;                       // head chunk
  glow: number; reserve: number;
  alive: boolean; inWater: boolean; sneaking: boolean; still: boolean; sheltered: boolean;
}
export interface ViewState { room: number; ox: number; oy: number }   // the visible room and its world px origin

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
}
export interface DrawEnv {
  readonly sim: SimEnv;
  readonly layer: DynLayer;
  readonly lamps: LampList;
  readonly reducedMotion: boolean;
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

export interface Ecology {
  readonly biomass: Float32Array;               // ROOM_COUNT * MAX_SITES, 0..1
  sites(room: number): readonly SiteDef[];
  graze(room: number, site: number, amount: number): number;           // returns what was taken
  bite(wx: number, wy: number, r: number): number;                     // a positional bite in the visible room
  groupGain(room: number, out: Float32Array): void;                    // 0.25 + 0.75 * biomass, per light group
  count(room: number, node: number, species: SpeciesId): number;       // counted species off-screen
  addCount(room: number, node: number, species: SpeciesId, d: number): void;
  meanReserve(room: number, species: SpeciesId): number;
  lightFall(wx: number, wy: number, pixels: number): void;             // a body that died uneaten
  step(env: SimEnv): void;                      // regrowth, light-falls, population clamps
}

export interface NavNode {
  id: number;
  room: number;
  kind: 'exit' | 'den' | 'site' | 'home' | 'water';
  tx: number; ty: number;                       // world tiles
  link: number;                                 // exit nodes: the node on the other side; else -1
}
export interface Nav {
  readonly nodes: readonly NavNode[];
  field(room: number, body: BodyType, goal: number): Int16Array;       // COLS * ROWS: steps to the goal node, -1 unreachable. Cached
  cost(a: number, b: number, body: BodyType, step6: number): number;   // seconds between two nodes at a tide step; Infinity if illegal
  legal(wx: number, wy: number, body: BodyType): boolean;              // may this body type be here at the present water level
  nearest(wx: number, wy: number, body: BodyType): number;             // node id, or -1
  invalidate(room: number): void;               // water crossed a tile row there, or a door moved
}

// The CPU copy of the light on screen. In the visible room it reads the same baked bytes the GPU
// samples, plus the lamps; in every other room it is a coarse estimate from pool biomass.
export interface LightField {
  at(wx: number, wy: number): number;           // all light on that point: ambient + grate + food x gain + lamps
  food(wx: number, wy: number): number;
  grate(wx: number, wy: number): number;
  line(wx: number, wy: number): number;         // S(x) of the surface over this point; 0 if none
  attach(room: number, bake: RoomBake | null): void;   // the visible room's maps; every other room uses the coarse estimate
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
}

/* ---------- 13. The simulation, the player, the shell and the game ---------- */

export interface SaveState {
  version: 1; seed: number; tick: number;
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
}

export interface Player {
  readonly view: PlayerView;
  place(wx: number, wy: number): void;
  update(input: Input, env: SimEnv): void;      // two half-steps of 1/120 s
  animate(env: DrawEnv): void;
  draw(env: DrawEnv): void;
}
export interface Fx {                           // bead-strings, particles: cosmetic, never read by the sim
  enterRoom(env: DrawEnv): void;
  animate(env: DrawEnv): void;                  // every tick
  draw(env: DrawEnv): void;                     // once per rendered frame
}
export interface InputSource {
  read(out: Input): void;                       // fill `out` for one tick and clear the edges it handed over
  script(state: Partial<Input>, ticks: number): void;   // debug: hold this input for n ticks
}
export interface Shell {                        // the DOM around the canvas: ui/shell.ts
  readonly canvas: HTMLCanvasElement;           // W x H, scaled by CSS in whole device pixels
  readonly overlay: HTMLCanvasElement;          // debug marks, stacked on the canvas, hidden in normal play
  readonly input: InputSource;
  status(text: string | null): void;            // one narrated line while booting; null hides it
  fail(message: string): void;                  // no WebGL2, lost context
  setPaused(on: boolean): void;
  setGlow(g: number): void;                     // fill level of the glow rocker
  onPause: ((on: boolean) => void) | null;
  onSetting: ((key: 'tier' | 'reducedMotion', value: string) => void) | null;
}
export interface Game {                         // browser only: core/game.ts
  readonly sim: Sim;
  readonly pipeline: Pipeline;
  readonly shell: Shell;
  readonly ready: Promise<void>;
  frozen: boolean;
  timeScale: number;
  debugView: DebugView;
  lights: LightSwitches;
  reducedMotion: boolean;
  autoTier: boolean;
  stepTicks(n: number): void;
  render(): void;
  reset(seed: number): void;
  showRoom(index: number, tx?: number, ty?: number): void;
  bakeOf(room: number): RoomBake | null;
  stats(): Stats;
  dispose(): void;
}

/* ---------- 14. Debug API: window.__eb, present only with ?debug=1 or in a dev build ---------- */

export interface CreatureInfo {
  id: number; species: SpeciesName; room: RoomId; real: boolean;
  wx: number; wy: number; behaviour: string;
  hunger: number; fear: number; rest: number; reserve: number; glow: number;
}
export interface Stats {
  tick: number; room: RoomId; tier: Tier; fps: number;
  ms: { tick: number; animate: number; draw: number; upload: number; render: number; background: number };
  gpu: Readonly<Record<string, number>> | null;
  counts: { real: number; drawn: number; abstract: number; smallLamps: number; dynPixels: number; particles: number; passes: number };
  tide: { t: number; phase: Phase; level: number };
}
export interface CaptureMeta {
  room: RoomId; biome: Biome; seed: number; tick: number; tideT: number; hash: string;
  lineY: number[];                              // W entries, for the rubric's line checks
  waterMask: string;                            // PNG data URL, white = pixel under water
  bodyMask: string;                             // PNG data URL, white = animal, solid or foreground pixel that may break the line
  carmineMax: number;                           // C2 budget of this frame: the sum over hunters on screen, 16 each, 48 for a Shutter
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
  bench(frames: number): Promise<BenchResult>;
  hash(): string;
  stats(): Stats;
  meta(): CaptureMeta;
}

declare global {
  interface Window { __eb?: EbDebug }
}
```

### 2.2 Shared helpers: shapes, materials, the kit

Helpers that cross an owner boundary but are not in `contracts.ts`. They are frozen the same way:
the foundation's stubs export exactly these signatures, the owner fills them in, the users code
against them. All are allocation-free; arrays are passed in.

```ts
// core/rng.ts
export function makeRng(seed: number): Rng;
export function makeStreams(seed: number): RngStreams;
export function rnd(states: Uint32Array, i: number): number;            // advance creature i's own stream; 0 <= x < 1
export function hash2(x: number, y: number, salt?: number): number;     // eblib.hash01: 374761393, 668265263, 2246822519, 1274126177
export function vnoise(x: number, y: number, salt?: number): number;
export function fbm(x: number, y: number, salt?: number, octaves?: number): number;

// core/shapes.ts   (pure point tests for painters; x, y are pixel centres)
export function inRect(x: number, y: number, x0: number, y0: number, x1: number, y1: number): boolean;
export function inDisc(x: number, y: number, cx: number, cy: number, r: number): boolean;
export function inRing(x: number, y: number, cx: number, cy: number, r0: number, r1: number): boolean;
export function inEllipse(x: number, y: number, cx: number, cy: number, rx: number, ry: number): boolean;
export function inArch(x: number, y: number, cx: number, half: number, spring: number, base: number): boolean;
export function capsuleDist(x: number, y: number, ax: number, ay: number, bx: number, by: number, ra: number, rb: number): number;   // < 0 inside
export function inHandwheel(x: number, y: number, cx: number, cy: number, r: number, spokes: number, rot: number): boolean;

// bake/materials.ts   (helpers a machine painter may call; all write albedo, height, layer and substrate)
export function ironPlate(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, salt: number, layer: number): void;
export function rivetRow(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, pitch: number, size: number): void;
export function copperPipe(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, layer: number): void;
export function hiddenLine(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number): void;   // dashed K3 inside masonry

// kit/body.ts
export interface Chunk { x: number; y: number; px: number; py: number; r: number; m: number }
export function stepChunk(c: Chunk, ax: number, ay: number, drag: number): void;                     // position verlet, one tick
export function bond(a: Chunk, b: Chunk, rest: number, stiff: number, mode?: 0 | 1 | 2): void;       // 0 exact, 1 not closer, 2 not farther
export function collide(c: Chunk, world: WorldGrid, who: Who, friction: number): boolean;            // tiles and movers; true if it touched
export function buoy(c: Chunk, water: Water, buoyancy: number, drag: number): number;                // returns the submerged share 0..1

// kit/chain.ts   (points are packed x, y, px, py for ropes and x, y for chains)
export function rope(pts: Float32Array, n: number, seg: number, gx: number, gy: number, drag: number, iters: number): void;
export function follow(pts: Float32Array, n: number, seg: number, maxTurn: number): void;            // point 0 is the head

// kit/ik.ts
export function twoBone(hx: number, hy: number, fx: number, fy: number, a: number, b: number, side: 1 | -1, out: Float32Array): void;
export function fabrik(pts: Float32Array, n: number, lens: Float32Array, tx: number, ty: number, iters: number): void;

// kit/gait.ts
export interface Foot { x: number; y: number; homeX: number; homeY: number; fromX: number; fromY: number; toX: number; toY: number; t: number; planted: boolean }
export function stepFeet(feet: Foot[], groups: Uint8Array, reach: number, vx: number, vy: number, world: WorldGrid, who: Who, stepTicks: number): number;   // returns footing 0..1

// kit/spring.ts
export interface Follower { y: number; yd: number; xp: number; k1: number; k2: number; k3: number }
export function follower(f: number, z: number, r: number, y0: number): Follower;
export function track(s: Follower, x: number): number;                   // one tick; returns y
export function damp(x: number, goal: number, halfLifeTicks: number): number;

// kit/raster.ts   (one shared scratch grid, 224 x 224 tones, cleared per creature over the used box only)
export interface Tones { data: Uint8Array; w: number; h: number; ox: number; oy: number }
export function clearTones(t: Tones, w: number, h: number, ox: number, oy: number): void;
export function capsule(t: Tones, ax: number, ay: number, bx: number, by: number, ra: number, rb: number, tone: number): void;
export function line1(t: Tones, ax: number, ay: number, bx: number, by: number, tone: number): void;
export function poly(t: Tones, xy: Float32Array, n: number, tone: number): void;
export function stamp(t: Tones, rows: readonly string[], x: number, y: number, flip: boolean, map: Readonly<Record<string, number>>): void;
export function rim(t: Tones, body: number, tone: number, dx: number, dy: number, gap: number, salt: number): void;   // broken rim on the side facing (dx, dy)

// kit/senses.ts
export function los(world: WorldGrid, ax: number, ay: number, bx: number, by: number, who: Who): boolean;
export function sight(env: SimEnv, i: number, j: number, d0: number, coneCos: number, axisX: number, axisY: number): number;   // CREATURES.md 0.1
export function hear(env: SimEnv, i: number, range: number, out: Float32Array): number;     // loudest event this tick: writes wx, wy; returns loudness
export function pressure(env: SimEnv, i: number, radius: number): number;                   // nearest fast mover in water, or -1
export interface Ghosts { id: Int16Array; x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array; a: Float32Array; n: number }
export function aware(g: Ghosts, target: number, stimulus: number, leak: number, wx: number, wy: number): number;   // returns awareness

// kit/brain.ts
export function pick(scores: Float32Array, n: number, current: number, inertia: number, holdLeft: number): number;
export function logistic(x: number, mid: number, k?: number): number;
export function relation(reg: SpeciesRegistry, observer: SpeciesId, target: number): number;   // REL << 8 | intensity
```

**Added by the creature kit in round 1 (assignment 8).** Every species may use these as well:

```ts
// kit/body.ts
export function speedOf(c: Chunk): number;                                // px/s
export function placeChunk(c: Chunk, x: number, y: number): void;         // move with no velocity (placement, a cut)
export function bendLimit(a: Chunk, b: Chunk, c: Chunk, len: number, maxBend: number): void;   // a mode-1 bond from a to c

// kit/brain.ts
export function urgency2(x: number): number;                              // x^2 clamped to 0..1 (techniques.md 3.2 item 6)
export function decay(x: number, halfLifeTicks: number): number;          // one tick of a need decaying
export const relType: (rel: number) => number;                            // REL from relation()
export const relIntensity: (rel: number) => number;                       // 0..1 from relation()

// kit/chain.ts
export function push(pts: Float32Array, i: number, ax: number, ay: number, drag: number): void;   // before rope()
export function layRope(pts: Float32Array, n: number, seg: number, dx: number, dy: number): void;
export function ropeCollide(pts: Float32Array, n: number, world: WorldGrid, who: Who, r: number, friction: number): number;
export function nearSolid(world: WorldGrid, x: number, y: number, r: number, who: Who): boolean;   // the cheap test before sd()

// kit/gait.ts   (stepFeet gains three optional arguments: holdTicks = 0, lift = 2, snap: 0 | 1 = 0)
export function makeFoot(x: number, y: number): Foot;
export function snapToSurface(world: WorldGrid, x: number, y: number, who: Who, out: Float32Array): boolean;
export function ground(world: WorldGrid, x: number, y: number, maxDrop: number, who: Who): number;   // NaN if none
export function holdBack(x: number, y: number, fx: number, fy: number, reach: number, len: number, out: Float32Array): boolean;

// kit/ik.ts
export function pole(pts: Float32Array, n: number, px: number, py: number, k: number): void;     // bend toward a pole before fabrik

// kit/raster.ts
export const TONES_MAX = 224;
export function createTones(size?: number): Tones;
export const SCRATCH: Tones;                                               // the one shared grid
export function toneAt(t: Tones, x: number, y: number): number;
export function dot(t: Tones, x: number, y: number, tone: number): void;
export function outline(t: Tones, tone: number): void;
export function steady(prev: number, x: number): number;                   // hysteresis for a pixel position

// kit/senses.ts
export function makeGhosts(slots: number): Ghosts;
export function driftGhosts(g: Ghosts, slow: number): void;
export function ghostOf(g: Ghosts, target: number): number;               // slot or -1

// kit/spring.ts
export function reset(s: Follower, y: number): void;                       // re-seat with no motion
```

`collide`, `ropeCollide`, `nearSolid`, `ground` and `stepFeet` take a `Who`: Studs pass
`WHO.SMALL` (open at `BORE`, solid at `PIPE`, `world/grid.ts`), every other animal `WHO.ANIMAL`.

### 2.3 Changing a contract

`contracts.ts` and 2.2 change only between waves, by the foundation owner, after a line under
"Contract requests" in `STATUS.md` naming the type, the change and who needs it. A builder who is
blocked casts locally with a `// CONTRACT:` comment and files the request; the integration pass
removes every such comment.

### 2.4 Contract changes in round 1

`contracts.ts` is the truth; these are every change made to it in round 1, in order.

| Change | Asked by | Notes |
| --- | --- | --- |
| `SaveState` gains `clockOffset`, `worldRng`, `wakeDen`, `secrets` | foundation, R4 | `Sim.save` writes the clock offset, the world stream, the wake den; `secrets` stays 0 and `Sim.load` restores them in round 2 |
| `InputSource.pad(state)` | foundation | the touch pad hands its state to `read()` |
| State hash leaves out the cosmetic stream | foundation | 5.1 |
| `WHO.SMALL` | doc sweep, R5d | Studs: open at `BORE`, solid at `PIPE` (`world/grid.ts`) |
| `RoomDef.weights?` | doc sweep, R5e | filled by `world/roomfile.ts` from the `weights` header (`WORLD.md` 4.5.5) |
| `PlayerView.curled`, `Player.wake()` | doc sweep, R4 | 5.3 |
| `Sim.skipTo(tick)` | doc sweep, R4 | every real body becomes abstract first; events of the gap are dropped (5.3) |
| `GEOM.COPPER` | doc sweep, R2 | the back plane is copper: no growth, no Studs |
| `SimEvent { kind: 'ebb' }` | doc sweep, R6 | emitted by `core/sim.ts` on the tick the phase turns to ebb |
| `LightField.at(wx, wy, except?)` | light bake | leaves one creature's own lamp out |
| `PaintCtx.surface()` passes `GEOM.COPPER` | machines | |
| **integration:** `PlayerView.wakeDen` | 15, R4 | index into `WorldDef.dens` of the last den curled up in; 0 is D1 |
| **integration:** `BITE = { NONE: -1, FALL: -2 }`; `Ecology.bite()` returns what it bit | 15 | a site index, `BITE.FALL` (a light-fall: 6 bites of 15 s each) or `BITE.NONE`, so the player's values for a swollen rivet-button (+0.08, a rivet site at 0.9 biomass or more) and a light-fall bite (+0.02) work. The `bite` event's `site` is -1 for a light-fall (nothing to stamp) |
| **integration:** `Ecology.pressure(room)` | 15 | the director's pressure valve (`CREATURES.md` 4.2 item 6) |
| **integration:** `Shell.onRestart` | interface shell | `core/game.ts` sets it: a reset with the same seed. Pause stays the shell's: the sim never reads `Input.pause` |
| **integration:** `Game.godmode` | debug | the player neither starves nor dies (`__eb.godmode`) |
| **integration:** `Game.render(fxStep?)` | debug | a one-frame override of `FrameInputs.fxStep` (the flicker check's frozen run) |
| **integration:** `Game.setView(index)` | debug | cuts the view to a room and holds it there without moving the player; -1 releases it (`__eb.follow`) |

Other wiring done at integration that the contract does not show: the debug API is
`install(game, signal)` and follows mount's signal; `DynLayer.glow`'s bloom byte means bloom
strength = byte / 170 (E3 = 170, E2 = 94, E1 = 102: `EMIT x 170`, `gfx/palette.ts`); the player
writes its glow `g` (not its emission) to `store.glow[0]` (`core/sim.ts` `syncPlayerRecord`); a
`bite` event has the baker stamp the grazed disc and the next frame patches the changed layers to
the GPU (`core/game.ts`); light-falls are drawn by `eco/growth.ts` `drawFalls` (E1/E2 on the spot,
one gut lamp r 8 at 0.4, fading with the 90 s).

## 3. The frame

### 3.1 One tick (60 Hz, fixed)

`Sim.tick(input)` runs these in this order and nothing else. Arrays are walked in index order.

| # | Step | Reads | Writes |
| --- | --- | --- | --- |
| 0 | `events.flip()` | | last tick's events become `events.now` |
| 1 | `clock.step()` | tick, world stream | `TideState`: level, phase, beat, knock |
| 2 | movers | clock | mover boxes and velocities |
| 3 | `water.step(view.room)` | clock, world, light field | levels; when a level crosses a tile row: bodies of every room, then `nav.invalidate(room)`. In the visible room: springs, rings, lift decay, wet band, `S(x)` |
| 4 | room slot `r = tick % 12` | biomass, census, records in room r | `eco.step`: regrowth and light-falls for room r; if r is not visible, `population.stepAbstract(r)` with `dt` = 12 ticks |
| 5 | `player.update(input)` | input, world, water, movers, eco | the player's chunks, glow, reserve; two half-steps of 1/120 s |
| 6 | `population.stepReal()` | everything through `SimEnv` | for each real creature i: `sense(i)` if `(i + tick) % 6 == 0`, then `update(i)`. Then bites, strikes and deaths, resolved in index order |
| 7 | view | the player's head | if the head is 2 px or more outside the room: `view` moves and a `room` event is emitted |
| 8 | `population.retarget()` | positions, `view` | `enter()` for records now within the margin of the visible room, `leave()` for bodies now beyond it |

After each tick, in the browser only: `population.animate()`, `player.animate()`, `strings.animate()`,
`particles.animate()`. These use the cosmetic stream and never write to anything step 0 to 8 reads.
The light field needs no step: it reads the player's glow, creature glows and the baked maps when asked.

### 3.2 One rendered frame

| # | Step | Reads | Writes |
| --- | --- | --- | --- |
| a | Count due ticks (0 to 5; exactly 6 per frame while the player is curled in a den, R4 and 5.3). None due: skip the frame (120 Hz screens draw every second refresh) | time | |
| b | Run them: 3.1, then the cosmetic step, per tick | input | sim state, rigs |
| c | Draw | rigs, sim | `layer.clear`, `lamps.clear`; then strings, creatures back to front (stop at 40 creatures or 8,000 pixels, farthest from the player dropped first), movers, the player, particles, debug marks |
| d | Pack and upload | `RoomWater`, layer, dirty bits | `cols` 320 x 1 (1.3 KB) and the dynamic layer (230 KB) every frame; the water tile map 64 x 36 when `version` changed; `mark` or `food` when dirty |
| e | Four GPU passes | below | the canvas |
| f | Background slice, only while rooms are still unbaked: 1.8 ms, or whatever is left under 12 ms of frame work | bake queue | one slice of the nearest unfinished room: terrain bake, then light solve, then `pipeline.hold` one texture per frame |

The passes. All targets are 320 x 180; "set" is the visible room's static texture set.

| # | Pass | Target | Reads | Writes | Phone budget [E] |
| --- | --- | --- | --- | --- | --- |
| 1 | composite | `hdr` RGBA16F and `meta` RGBA8, two colour attachments | set (`albedo`, `geom`, `light`, `mark`), 3 food textures (160 x 90, linear), dynamic layer, `cols`, water tile map, caustic tile; uniforms: organ lamp, 12 small lamps, 12 group gains, 64 site biomasses, `fxStep` | `hdr.rgb` = lit linear colour before bloom and snap, or the linear value of an exact colour; `hdr.a` = bloom source strength. `meta` = sub-palette id, exact index + 1, flags (wet, flat, ripple dither, blocks bloom), owner | 2.2 ms |
| 2 | bloom across | `bloomA` RGBA16F | `hdr` | `hdr.rgb x hdr.a` blurred, sigma 3 px, 13 taps as 7 linear fetches | 0.5 ms |
| 3 | bloom down | `bloomB` RGBA16F | `bloomA` | the same, vertical | 0.5 ms |
| 4 | grade | canvas | `hdr`, `meta`, `bloomB`, lookup atlas (1024 x 512), palette strip | exact pixels straight from the palette; the rest: `hdr` + 0.30 x (3 x 3 sigma-1 blur of emitters, taken here) + 0.16 x `bloomB`, both zero on bloom blockers; mirror fetch; tonemap; sub-palette snap; specks; debug views | 0.8 ms |

Mixed-format attachments, `fwidth` and 11 texture units were checked in headless WebGL2 [V].
Nothing is read back from the GPU in play. Nothing is solved on the GPU at room load: `hold` is
seven `texSubImage2D` calls (1.1 MB), spread one per frame in the background.

Boot, behind the shell's narrated status line: compile the four programs, build the lookup atlas
and the caustic tile, parse and validate the world, bake and light-solve the start room and the
rooms through its exits, draw one frame, resolve `ready`: about 1.5 s on a phone [E]. `mount` itself
returns at once.

### 3.3 Budgets on a mid-range phone

One tick per frame. Desktop numbers are T §9 [T] and the solve times of 4.1 [V].

| Item | Here | Phone |
| --- | --- | --- |
| Clock, movers, water levels, springs, `S(x)` | 0.02 ms | 0.1 ms |
| Room slot: growth and one abstract room | 0.01 ms | 0.05 ms |
| Player | 0.01 ms | 0.05 ms |
| Senses, decisions, fields for 40 real animals | 0.10 ms | 0.4 ms |
| Bodies, chains, IK, cosmetic step | 0.07 ms | 0.3 ms |
| Clear and draw 40 animals, strings, particles | 0.18 ms | 0.7 ms |
| Pack and upload | 0.10 ms | 0.4 ms |
| GL calls for four passes | 0.05 ms | 0.2 ms |
| **CPU per frame** | **0.55 ms** | **2.2 ms** |
| GPU, four passes | not comparable | 4.0 ms |
| **Work per frame, steady** | | **6.2 ms of 16.6** |
| Background slice, until all twelve rooms are baked | | 1.8 ms or more |

Pass: 60 fps for five minutes in the busiest room (r11 at mid-flood with a Lintel, a raft and the
Shutter) with work at or under 8 ms, so thermal throttling has room (T §7.7). The HUD and
`__eb.bench` report against these lines from the first build.

Hard caps, enforced in code and reported by `__eb.stats()`: 256 creature records, 40 drawn, 12
small lamps, 8,000 dynamic pixels, 256 particles, 12 light groups and 64 sites per room, 5 ticks per
frame for catch-up (6, by design, while the player rests, 5.3).

### 3.4 Quality tiers

The palette, the bands, hue ownership, the tide line, the animals and the simulation are the same in
every tier. Tiers only remove secondary effects.

| | A (default) | B | C |
| --- | --- | --- | --- |
| Passes | 4 | 4, bloom at 160 x 90 | 2: composite, grade |
| Organ shadow march | 14 fetches | 8 | 6, no band wobble |
| Relief | organ, food, grate | organ only | none |
| Caustics | two reads, gated | one read | none |
| Row slip, mirror, specks | on | on | off |
| Bloom | sigma 1 and sigma 3 | sigma 1 and sigma 3 at half size | sigma 1 only (inside the grade) |
| Small lamps | 12 | 12 | 6 |
| `hdr` format | RGBA16F | RGBA16F | RGBA16F, or RGBA8 with square-root coding where float targets are missing |

- The governor takes the median of the last 120 frame intervals. Above 18.5 ms twice running (4 s):
  one tier down. It never goes up by itself. Below C it draws every second tick (30 pictures a
  second, 60 Hz simulation). The pause menu and `__eb.tier()` set a tier by hand.
- A GPU without float render targets starts in C. A context that cannot do WebGL2 at all gets the
  shell's failure state with a plain sentence.
- `prefers-reduced-motion` freezes `fxStep` and motes (art bible section 9) in every tier. Tide and
  animals continue.

## 4. Light, water and room changes

### 4.1 The art bible's lighting recipe, pass by pass

| Art bible class | Computed | Stored | Used |
| --- | --- | --- | --- |
| **Ambient**, a cool scalar map near 0.13 | `light/lightbake.ts`, at bake: 0.50 plus a bump near the low line and one toward open halls, clipped to 1.3 | `light.r` | composite: the floor under every family, saturation 0.25, hard edge |
| **Grate shaft**, parallel rays, 3 flat steps | `lightbake.ts`, at bake: rays from each `grille` or `slit` prop, leaning by its `lean`, stopped by play-plane solids, dimming down the wall, cut to 0.45, 0.72, 1.0 with a Bayer edge. Rays are marched on the world tile grid, so a shaft that leaves through a south exit lights the room below too. The machine and proud pipes (L2) shadow the wall behind them at bake, also with one offset read: shaft x 0.45 on a wall pixel that the L2 mask shifted by (-3, 5) px covers (`ref3_pumphall.py` stage 5b; an animal's offset there is (-3, 3), `ref1_gallery.py`) | `light.g` | composite: grate family (stone, or ash where `grateIsAsh`), saturation 0.2, cap 0.80. An animal's shadow is one read of the dynamic layer at `shaftShadow`: x 0.5 |
| **Food light**, solved once per emitter group, 5 bands | `lightbake.ts`, at bake, per group: up to 56 emitter pixels of the group's sites picked by hash; for each map texel the sum of `(1 - (d/r)^2)^2 x visibility`, visibility sphere-traced on the room's distance field (16 steps at most); blurred 1 to 3 texels; times `poolMask` | `food`, 12 one-byte maps of 160 x 90, uploaded as 3 RGBA8 textures | composite: `sum(gain[g] x map[g])`, 9 px noise wobble, cut by `POOL_CUTS`; small lamps are taken in with `max`. Food family, saturation 0, cap 0.36. `gain = 0.25 + 0.75 x biomass` |
| **Organ lamp**, analytic | composite, per pixel | uniforms | `r = 16 + 40 x glow`; `(1 - (d/r)^2)^2`; shadow by marching `geom.b` toward the lamp, 14 fetches at most; wobble; `HERO_CUTS` (four bands and a core); x 3; relief from two reads of `albedo.a` 1 and 3 px toward the lamp; x `light.a` (iron 0.8, the den valve 0.3). Amber family, saturation 1, cap 0.62 |
| **Gut lamps**, 12 at most | composite, per pixel | uniforms | radius 7 to 10 px, two bands, no shadow; part of the food family |
| **Water light `S(x)`** | `water/surface.ts`, per tick on the CPU: 0.2 + shaft at 2 rows above the line x 0.95 + food at 4 rows x 0.9 + organ at 3 rows x 0.7, capped at 1.4, less `shade()` from bodies under the line | `cols.g` | line colour, caustics, in-scatter; and the animals, through `LightField.line` |
| **Bloom**, emitters only | passes 2 to 4 | | sigma 1 px at 0.30 and 3 px at 0.16, full resolution; E1 and E2 feed it at half strength; zero on foreground, solid interiors and animal bodies |
| **Grade** | pass 4 | lookup atlas | luminance tonemap, snap split by region, owner and line, exact writes |

Why the food maps are solved on the CPU and not by cascades at load:

1. The references were painted with `eblib.pool()`. Porting it gives their pools, including the
   rule that a pool takes the architecture's shape. Cascades with 2 px probe spacing miss or hit
   1 px beads on alternate pixels, so the solved field is blotchy before it is banded.
2. The art bible says hunters "read CPU copies of the same maps". Solved on the CPU, the maps are
   the CPU copy: nothing is read back and the display and the senses cannot disagree (T §10 risk 2).
3. It keeps the simulation deterministic and lets Node run it.
4. It removes the jump flood, five cascade targets and the float-target requirement from room load.
5. Cost [V], one group, 160 x 90, this machine: 24 samples with reach 20 px 1.2 ms; 24 samples
   with reach 48 px 2.6 ms; 56 samples with reach 72 px (the r11 gate) 14 ms. One shaft 0.4 ms.
   On a phone at most about 60 ms a group, cut into row slices of 2 ms.

The cascade chain of `pixel-room` stays the documented fallback for the same maps (section 8).

Every cut, value, colour, saturation and cap in this table is in `LIGHT` in `contracts.ts`.

**Hue ownership** (art bible pillar 3), in the composite, after the four families are known: each
family colours `desat(albedo, s) x colour x I` and is capped at its luminance. The brightest by
luminance owns the pixel. Where the second is within a ratio of 0.8 a one-step Bayer threshold
picks between them. Where the ambient floor is brighter than the winner the owner is `NONE`, with
a hard edge. The owner goes to `meta` and picks the sub-palette: `lutId(region, owner, wet)`.

**The 16 sub-palettes** (`gfx/palette.ts`; membership from art bible section 2 and `eblib.LUT_*`):

| Region | `NONE` | `GRATE` | `FOOD` | `AMBER` |
| --- | --- | --- | --- | --- |
| dry | K, S1, V1 | K, S | K, V | K0, K1, B, V, S2-S5 |
| ash | K, A1, V1 | K, A | K, V | K0, K1, B, V, A2-A5 |
| den | K, S1, S2, V1-V3 | K, A | K, V1-V3 | K0, K1, B |
| below the line | K, W | K, W, S1-S3 | K, W, V1-V4 | K, W, B1-B3 |

**The den region** (R5f) is the flood fill from a room's `d` tile, bounded by solids and the `O`
block, plus the rims of the solids round it. The terrain bake writes `REGION.DEN` into `geom.a` on
those pixels, in any room whatever its `lut` (D2 is in a `dry` room, D3 in an `ash` one); every other
pixel takes the room's `lut`.

Each table is 32 x 32 x 32 cells of (nearest colour, dither partner, share), a port of
`eblib.quantise()`: the partner must be the neighbour on the same ramp or an ink against a ramp's
dark end; dead zone 0.44; a `FLAT` pixel or a water pixel takes the nearest colour only. All 16 sit
in one 1024 x 512 RGBA8 atlas (2 MB), built at boot in about 40 ms here [E].

**Exact pixels** never pass a table: flora (E1 to E3 and V3 threads, while the site's biomass is
over the pixel's threshold), section ink, hatch and hidden lines, cut lines (`FLOOR`: the lit colour
shows instead when it is brighter), far halls above the line, the den bore's copper, grate bars,
foreground, every dynamic `INK` pixel, the tide line and specks.

**Solids.** Interior pixels are exact K0, K2 or K3. The two outer rings are lit from the air: the
light is evaluated at `p + n x (depth + 2)` along `geom.rg`, with the neutral rim albedo of
`eblib.section_cut`, x 1.5 on top edges, capped at 0.30, then the `FLOOR` colour if that is brighter.
A rim therefore takes the owner of the air beside it, which is the art bible's "3 px of solid rim".

**Painter to engine.** A builder ports the named function and keeps its constants.

| `eblib.py` | Engine |
| --- | --- |
| `hash01`, `vnoise`, `fbm` | `core/rng.ts` |
| `brick_wall`, `ashlar`, `iron`, `rivets_along`, `verdigris_pipe` | `bake/materials.ts` |
| `tide_stain`, `crust_line`, `mineral_rings`, `gauge_board` | `bake/tidechart.ts` |
| `far_halls`, `far_coords` | `bake/farhalls.ts` |
| `section_cut`, `rim_gather`, `dashes`, `grate` | `bake/section.ts`, `bake/props.ts`; the rim light itself in the composite |
| `seam_glow`, `rivet_buttons`, `bead_strings` | `bake/flora.ts`; strings move in `fx/strings.ts` |
| `shaft`, `pool`, `visibility`, `falloff` | `light/lightbake.ts` |
| `lamp`, `organ_lamp`, `small_lamp`, `relief`, `wobble`, `bands` | composite shader |
| `desat`, `own`, `light_families`, `FAMILY_CAP` | composite shader |
| `surface_row`, `column_shadow` | `water/surface.ts` |
| `caustics`, `filaments`, `water_light`, `water_ramp`, `water_body`, `wet_rule`, `row_wobble`, `tide_line`, `wet_band` | composite shader (4.2) |
| `mirror_rows`, `halo`, `tonemap`, `quantise`, `grade` | grade shader, `gfx/palette.ts` |
| `player`, `stud`, `floater`, `lintel`, `shutter`, `ink_actor`, `put_*` | `species/*`, `player/rig.ts`, through `kit/raster.ts` and the `DYN` modes |
| the Turnkey and Caisson painters of `ref5_creatures.py` (they move into `eblib.py` in round 2, R7) | `species/turnkey.ts` (round 2), `species/caisson.ts` (round 3) |
| the one wet rule (R3; written in `eblib.py` by assignment R) | composite shader, 4.2 item 4 |
| `rubric`, `report` | `tools/ecosystem-world/measure.py` calls them unchanged |

**How an animal reaches the screen.** A species draws tones into the scratch grid, then `blit`s
them with a ramp: body `K1` as `INK` (the player `B1`); the translucent part as `THIN`; a broken
K3 top rim as `INK`; one lit rim as `RIM_LIT` (S2 to S4, or A2 to A4) on the side the grate light
comes from; the player's B3 rim as `RIM_DARK`; organs, pits and slits as `glow` or `INK` with
`KEEP_WET`. The composite turns every other dynamic pixel below the line to K1: the wet rule costs
a species nothing. Carmine gets bloom 0. A body under the line calls `water.shade()`; the Shutter's
head calls `water.liftOver()`; feet and barbels call `water.ringAt()`.

### 4.2 Water on screen

All of it is in the composite and the grade. Inputs: `cols` (per pixel column: line row, `S`,
lift, ring, wet band height), the 64 x 36 water tile map, `fxStep`.

1. **Wet or dry.** A pixel is water if its tile is in a water body and its row is at or below the
   column's line row. A column whose surface is above the frame has line row `LINE_ABOVE`.
2. **Row slip.** Under water, far halls, wall and machine are read at `x + slip`, slip -1, 0 or 1
   from the row and `fxStep`. Solids and dynamic pixels are never moved.
3. **Body.** `wl = 0.10 e^(-d/6) + 0.42 S e^(-d/10) + 0.25 grate e^(-d/40)`, d = depth under the
   line in px; cut to W1..W5 at 0.07, 0.22, 0.45, 0.75 with the ripple matrix, edges 3 rows at most.
   Food light turns bands V1..V3: `food x e^(-d/16)` cut at 0.10, 0.28, 0.55.
4. **Behind the water: one wet rule** (R3). Wall, machine and far halls follow a single function of
   the depth below the line and the height of the water column, continuous in both, written in
   `eblib.py` by assignment R and ported here unchanged. At ref-1's depth it gives the sheet (the
   round-0 murk blend, `lit x (1 - murk) x (0.5, 0.85, 0.9) + water x murk`, murk 0.72 on wall and
   0.8 on machine); at ref-2's it gives the tank (far halls hold the tank light,
   `min(0.70, 1.5 e^(-d/40))`, shown as the water band stepped down by the far-hall step in
   `mark.g`; the wall 3 steps down, the machine 4; `ref2_cistern.py` is the worked example). A room
   passes from one to the other as the line rises with no jump. Until assignment R lands, the
   pipeline uses those two round-0 forms as its stand-in, the sheet in middle-row rooms and the
   tank in bottom-row rooms, and is checked against the tide strip and ref-6 once they exist.
5. **Solids and animals.** Solid interior K0; ring 0 `max(water x 0.45, K1)`; bed top
   `max(water x 0.85, W2)`. Dynamic pixels K1 unless `KEEP_WET`.
6. **Caustics.** Within 20 px above and below the line: the 64 px tile read twice at two scales
   (min), gated by 160 px noise, times `S`, cut to 0.5 and 1.0; a gain `1 + 1.3 c` on whatever owns
   the pixel. Never on exact pixels.
7. **The line.** On the line row: W5; T1 where `S > 0.40`; T2 where `S > 0.95` or `ring` is set;
   over lifted columns T2 dashes, two on, two off. W1 on the row beneath. It is not written where a
   dynamic pixel without `NO_SHADOW` or an `OVER` static stands: only a body breaks it.
8. **Wet band.** Dry pixels up to `wet(x)` px above the line: albedo x 0.7, top edge broken by a
   per-column hash. `water/tide.ts` raises it to 16 px behind a falling line and dries it at
   0.5 px/s.
9. **Mirror** (grade). A water pixel 1 to 22 rows under the line reads `hdr` at row
   `line - 1 - 2 x dy` with a stepped 1 px slip; every fourth row and hashed 3 px gaps are skipped;
   where the source's luminance is over 0.05 the pixel becomes `source x 0.62` before the snap.
10. **Specks** (grade). Water of band W3 or lighter, more than 3 px under the line, hash under
    0.008, positions stepping with `fxStep`: W5.
11. **Full flood in the bottom row.** Line row `LINE_ABOVE` everywhere except under a crown pocket,
    where the pocket's own line shows. `S(x)` for a column with no line in the frame comes from the
    room above, through `LightField.line`.

### 4.3 Where the water is (`water/tide.ts`)

Computed on the world tile grid, so rooms agree at every open edge by construction.

1. **Level.** `Lw(t)` from the clock, in world px. The source is the outfall (`source r32 E` in
   `world.map`).
2. **Sills.** Once per door state: a flood from the source over open tiles gives each tile its sill,
   the lowest height water must reach to get from that tile to the source. A tile is a candidate for
   water when it lies below the higher of the tide and its sill. A sill counts only if high water
   reaches it; standing water above that is declared with `~`. This holds the middle pool at the
   r31 weir crest and strands rafts and the Shutter in pits, with no per-room special case.
3. **Trapped air.** A candidate tile holds water only if its air can leave: it is reachable from
   open tiles above the surface by moving down or sideways, never up. What fails is a pocket with
   its own line at its lowest opening. A `pocket` prop may pin that line where WORLD.md wants
   another row.
4. **Bodies.** The result is written per room as `RoomWater.body` and one level per body, when a
   level crosses a tile row (about every 1 to 2 s at mid-tide; one fill of 27,648 tiles is under
   0.2 ms [E]) or a door moves. `~` tiles are bodies with a fixed level.
5. **Lag.** A room lags only when every one of its links is 6 tiles or narrower: r01, half-life
   10 s. Its level follows `Lw` through its own inlet. While a link between it and a neighbour is
   wet on the neighbour's side and dry on its own, the neighbour spills into it (9 below); once both
   are over the link's floor its level closes on the neighbour's at 12 px/s and then stays locked
   to it. Every other room uses `Lw` exactly; its `lag` header delays the beat's surge and sound in
   that room by that many seconds instead.
6. **Surface.** In the visible room 160 spring columns (tension 0.025, damping 0.025, spread 0.1,
   T §5.2), part of the sim: Floats ride them. Each beat adds a 1 px surge. Elsewhere the surface is
   flat.
7. **Currents.** A flow field at tile resolution, through the openings, scaled by `rate`; the ebb
   spill down the r31 stairwell (t 180 to 214) is this field made one-way.
8. **One surface per column.** In any room at any tide a pixel column holds at most one surface.
   The validator fills the world at 12 levels and fails a room that breaks this.
9. **Spill.** Where a link's two sides stand at different levels, `fx/particles.ts` draws a falling
   sheet from the link's floor to the lower line, with rings where it lands.

### 4.4 Changing rooms

1. **When.** Step 7 of the tick: the player's head chunk is 2 px or more past a room edge. The
   validator guarantees that is inside a declared exit. The player's world position and velocity
   are untouched; only `view` changes. Going back needs 4 px, so standing on an edge does not flip.
2. **What the player sees.** A hard cut on that frame: one room, one composition. No slide, no fade.
3. **Why it costs nothing.** `core/game.ts` keeps a bake queue. The start room and the rooms
   through its exits are baked, light-solved and uploaded behind the boot status line. The rest
   follow in background slices, nearest first, the room beyond the exit the player is closest to
   ahead of the others. A room is 0.2 to 0.4 s of CPU on a phone [E]: 2 to 4 s of wall time at
   1.8 ms a frame, less when the frame has room; all twelve are done inside the first minute. The
   pipeline keeps five texture sets (the view and up to four neighbours, 5.5 MB); `show` swaps
   which one is bound. CPU bakes of all twelve rooms stay in memory (13 MB).
4. **If the next room is not ready** (a debug jump, or a very fast player): the cut waits inside the
   frame while the bake finishes. The tick sequence is the same either way, so the sim cannot tell.
5. **Animals.** `retarget()` calls `leave()` for bodies now farther than `radius + 48` px from the
   new room and `enter()` for records within `radius + 16` px. A record entering is placed at its
   node or along its route by elapsed time, never in open view of the player's exit (T §4.5).
   Before the first frame the cosmetic step runs 20 times so tails and legs are settled, and the
   surface springs start flat at the level.
6. **Doors.** When a door opens, the grid's `version` rises; the water refills, nav drops that
   room's fields, and the room is baked again in slices while the door's mover swings; the new bake
   replaces the old on the tick the swing ends.

### 4.5 What keeps neighbouring rooms continuous

- **Collision:** one grid. An exit is the same tiles seen from both sides.
- **Masonry:** every painter takes noise, brick courses and the hatch phase from world pixels.
  Bricks are 10 x 5 and rooms 320 x 180, so courses meet; the hatch is `(wx + wy) % 8`; the Bayer
  and ripple matrices repeat every 4 and 8 px, which divide both room sizes.
- **Architecture that crosses an edge** (WORLD.md 1.6): the prop is declared in both rooms and its
  painter draws in world coordinates, clipped to the room. Validator rule: a prop with `to=` or
  `from=` a side has a partner of the same kind in that neighbour, meeting it on the same rows or
  columns.
- **Tide marks:** the crust and stain are world heights, so they run through.
- **Water:** 4.3.
- **Food light:** bleed groups. The open border pixels of each side with an exit are an emitter
  group of their own, solved like any pool. Its gain is the neighbour's pool gains times `weights`:
  for each neighbour pool, `(1 - (d/80)^2)^2` of the distance in px from the pool's centre to the
  middle of the opening, zero where the tile line of sight is blocked. A grazed-out neighbour stops
  leaking light through the arch.
- **Grate light:** shafts are marched on the world grid and cross edges.
- **No bake depends on another room's bake.** A room's terrain bake and light solve are a pure
  function of the world data, the seed and the door states, so rooms can be baked in any order.
- **Animals:** bodies live in world pixels and may straddle an edge (the Shutter is 200 px long);
  they are drawn clipped. A hunter that loses the player through an exit follows after its travel
  time.
- **The check:** `capture.mjs stills` also writes `map-low.png` and `map-high.png`, the twelve
  stills laid out 4 x 3. A seam shows there at a glance.

Validator rules the engine adds to WORLD.md 4.3: (E1) one surface per column at 12 tide levels;
(E2) the line rows the water model gives at `Lw` low and high equal the room's `tide` header; (E3)
cross-edge props have partners; (E4) every `machine` prop names a registered painter; (E5) at most
12 light groups and 64 sites per room; (E6) every home mark is on a tile legal for that body type
at some tide step.

### 4.6 The back plane (R2)

Collision is tiles only. Machines (L2) and the back wall (L1) never collide, but they are surfaces
for flora and Studs.

- **Substrate.** The terrain bake keeps a per-pixel class: none (an opening or far hall), brick,
  iron, copper. It is already in the bake's layers: `geom.a`'s layer is `FAR` (none), `WALL` (brick)
  or `MACHINE`, where machine painters write iron or copper wherever they draw plate or pipe
  through the `bake/materials.ts` helpers (2.2). The layer alone does not tell iron from copper;
  9.2 item 6 asks for one free `GEOM` bit for that, and until it lands `MACHINE` counts as iron. This class is the rule for flora and Studs; the
  flora `substrate` byte of `PaintCtx` (joint, rivet head, lip) says where on that surface beads sit.
- **Growth points.** `*` grows on brick, `+` on iron (a machine's plates included), `!` hangs from a
  solid or a machine edge; the validator's tile-level form is `WORLD.md` 4.3 rule 5. One `*` grows a
  colony along joints within 14 px, one `+` lights rivet heads within 16 px, one `!` hangs one
  string 20 to 45 px long by hash; colonies keep gaps and ragged edges (art bible section 8). In an
  upper-works room there are at most three strings, each below a leak (R11).
- **Studs** walk the back plane at tile resolution: a non-solid tile whose back plane is brick or
  iron (`WORLD.md` 4.1: iron inside a `machine` rectangle, brick inside a `pier` rectangle, none
  inside a `farhall` rectangle, brick elsewhere), 4-connected. `eco/nav.ts` builds this as the tile
  class of `BODY.CRAWLER`, from the room's props, so Node needs no bake. They cannot cross openings
  or far halls; under water they clamp shut where they are. They are drawn first, on the wall,
  behind the player and every other animal. A bore passes them (R5d; contract request in 9.2).

## 5. Determinism and the off-screen world

### 5.1 Rules

1. Time is the tick counter. No sim file reads a clock. Speeds are px/s with `DT` fixed at 1/60.
2. Randomness comes from three places only: the world stream (tide jitter, restocking, encounters),
   one stream per creature (`CreatureStore.rng`), and the cosmetic stream (rigs, particles). The
   bake uses the stateless lattice hash on world coordinates and the world seed.
3. Cosmetic code never writes anything the sim reads. `lint-sim.mjs` checks the forbidden names;
   the hash check in 6.2 catches the rest.
4. Background work cannot change the sim: the light field uses baked maps only for the visible
   room, which is always complete before it is shown (4.4 item 4), and a coarse estimate from pool
   biomass everywhere else.
5. `Sim.hash()` is FNV-1a over the tick, tide state, doors, water levels and springs, every store
   array up to `high`, biomass, census, the world stream and every creature stream. The cosmetic
   stream is left out: it never changes the sim (rule 3), and only the browser advances it (Node
   runs no cosmetic step), so the browser and Node agree. Equal hashes mean equal worlds.
6. Promise: the same build, seed and input script give the same hashes and the same PNG bytes in
   the same browser engine. Under SwiftShader that is already true of rendering [T]. Nothing is
   promised across engines (`Math.sin` may differ).
7. Input is sampled once per tick. `__eb.input(state, ticks)` and `scenarios.json` are the only
   inputs in captures.

### 5.2 Three levels of detail

- **Real:** bodies within `radius + 16` px of the visible room (leaving beyond `radius + 48`).
  Full senses, chunks, rigs.
- **Abstract record:** Turnkeys, Lintels, Shutters and the Caisson elsewhere: store entries with
  `real = 0`, a nav node and a timer. `abstractStep` moves needs at their normal rates, runs the
  same utility pick with opportunity taken from room stocks, travels node to node by `nav.cost` at
  the current `step6`, and rolls one encounter per step against whoever shares its node.
- **Count:** Floats and Studs elsewhere are a number and a mean reserve per node (`Ecology.count`).
  `abstractCount` moves rafts with the tide step, applies grazing to the node's sites, budding and
  spawning by CREATURES.md 4.2, and predation as one roll weighted by the hunters present.

Room `tick % 12` gets its step every 12 ticks with `dt` = 0.2 s; growth uses the same slot for all
twelve rooms, the visible one included. The cadence does not depend on which room is visible, only
whether that room's creature step is skipped. Cost for 240 creatures in one pass: 11 microseconds [T].

Becoming real: counts become individuals at their nodes, seeded by `hash(world seed, room, node, k)`,
with reserves spread round the mean; grazing Studs stamp the disc they sit in. Becoming abstract:
individuals are counted back to their nearest node and their mean reserve stored; a record snaps to
its nearest node and stores the distance as its timer. A third hunter bound for a room that already
has two real ones waits at the exit node (CREATURES.md 4.1).

The abstract world is visible from day one: `__eb.overlay({ abstract: true })` draws nodes, counts,
routes and stocks; `soak.mjs` prints them per tide.

### 5.3 Rest, death and saving (R4)

The run is `WORLD.md` 1.7. What the engine does:

- **Rest.** `player.ts` curls the player when Down is held for 1 s inside a den region (pose `curl`;
  `CREATURES.md` 3.3) and uncurls it on any input; while curled the reserve drains at a quarter
  rate. Time runs six times faster by running the sim six times per rendered frame: `core/loop.ts`
  steps exactly 6 ticks a frame while the player is curled (the 5-tick cap is for catch-up only).
  A den is a quiet room, so 6 ticks fit the frame budget (3.3: under 0.6 ms of CPU per tick on a
  phone outside the draw). Curling records the den as the wake den (`SaveState.wakeDen`).
- **Death.** The picture holds for 2 s on the light-fall (the sim keeps running), then the game
  skips to the next low slack (cycle second 0 of the next cycle): every room, the visible one
  included, gets coarse steps only (water levels, growth, the abstract population of 5.2; no real
  bodies, no surface springs) from the death tick to the target tick, the clock advancing by its
  own `step()` so beats, knocks and tide jitter stay those of the world stream. The player is
  placed curled at the wake den's `d` with reserve 0.35, the view cuts to the wake den's room (4.4;
  its animals enter by item 5 there), and play resumes. A skip of one cycle is 16,200 ticks, about 1,350 coarse passes: tens of ms
  here [E], behind the cut. Nothing else is reset: doors, secrets and biomass carry over.
- **As built (round 1, integration).** Rest: `core/loop.ts` asks `burst()` each tick, and while
  `PlayerView.curled` a due frame runs exactly 6 ticks (the accumulator decides only whether a
  frame is due); it drops back the tick the player uncurls. Death: `core/sim.ts` step 9 counts the
  ticks since `PlayerView.alive` went false; at `DEATH_HOLD` (120) it calls `revive()`:
  `skipTo(nextLowSlack())`, then `player.wake()` at `denWorldPoint(def, player.wakeDen)` with
  reserve 0.35 and the view on the den's room, which `core/game.ts` cuts to like any other room
  change. Because it is in the sim, Node tools (`soak.mjs`) die and wake the same way. The one
  light-fall comes from `CreatureStore.kill(0, by)`, which emits the `death` event.
- **Saving** (round 2, `core/game.ts`, `localStorage` under `ebblight:`). Saved when the player curls
  up in a den and when the tab is hidden: `SaveState` holds the wake den, reserve, glow, the clock
  (`tick`, `clockOffset`), the doors (the flap), `secrets` (one bit per secret found), and the
  population summary (`biomass`, `creatures`, `census`, `worldRng`). Restart in the pause menu
  clears it, behind `setBusy`.

## 6. Debug and capture tools

### 6.1 `window.__eb`

Present with `#/ebblight?debug=1` or in a dev build; the interface is `EbDebug` in 2.1. With
`&capture=1` the loop starts frozen, so a script owns every tick.

| Need | Call |
| --- | --- |
| Wait for boot | `await __eb.ready` |
| Go to a room | `go('r11')`, `go('r11', 12, 19)` |
| Set the tide | `tide('low')` (cycle second 20), `tide('high')` (157), `tide(84)`, `tide(null)` to release |
| Freeze, step, draw | `freeze()`, `step(120)`, `render()` |
| Seed | `seed(1)` rebuilds the world |
| Spawn, list, kill, follow | `spawn('lintel', 50, 30)`, `list('r11')`, `kill(id)`, `follow(id)` |
| Drive the player | `input({ moveX: 1, jump: true }, 30)`, `glow(0.72)`, `godmode(true)` |
| Debug view | `view('final' \| 'presnap' \| 'albedo' \| 'height' \| 'geom' \| 'layers' \| 'owner' \| 'ambient' \| 'grate' \| 'food' \| 'amber' \| 'water' \| 'emitters' \| 'dyn' \| 'exact' \| 'lut')` |
| Lights off (rubric check 6) | `lights({ food: false, organ: false, guts: false })` |
| Overlays | `overlay({ nav, senses, ids, abstract, light, water })` |
| Tier, motion, doors | `tier('B')`, `reducedMotion(true)`, `door('flap22', true)` |
| Picture | `snapshot(4)`: `render()` then the canvas, in one task; nearest-neighbour x 4 |
| Motion sheet | `sheet({ id, frames: 24, every: 2, cols: 8, scale: 4, pad: 8 })`: steps the sim itself, crops to the union of the creature's boxes |
| Flicker | `flicker(60, false)` and `flicker(60, true)` |
| Timing | `await bench(600)` |
| State | `hash()`, `stats()`, `meta()` |

Overlays are drawn on the second canvas, never in the game's shaders. `snapshot` works without
`preserveDrawingBuffer` because it reads in the task that drew [T].

### 6.2 `tools/ecosystem-world/capture.mjs`

Needs `npm run build` first. It starts no server: Playwright (resolved from
`/opt/node22/lib/node_modules/`, never added to `package.json`) answers `http://eb.test/**` from
`dist/` and opens `http://eb.test/#/ebblight?debug=1&capture=1` with the SwiftShader flags of
T §8.2. Any console error, page error or shader log fails the run. Output goes to
`docs/ecosystem-world/captures/<name>/`.

| Command | What it does | Output |
| --- | --- | --- |
| `stills [--rooms r11,r02] [--tides low,high] [--views final,lightsoff] [--seed 1]` | For each room and tide in `scenarios.json`: `seed`, `freeze`, `tide`, `go`, place the player and glow, `step(120)`, `snapshot(1)`. `lightsoff` is the final view with food, organ and guts switched off | `<room>-<tide>.png`, `@4x.png`, `.json` (meta, stats, hash); `map-low.png`, `map-high.png` (1280 x 540) |
| `sheet --room r11 --species lintel [--frames 24 --every 2 --cols 8 --scale 4] [--script wade]` | Finds or spawns one animal of that species, runs the named input or behaviour script, calls `__eb.sheet` | `sheet-<species>-<script>.png`: N consecutive frames of one creature |
| `flicker --room r11 [--tide low] [--frames 60]` | Run 1, sim frozen, only `fxStep` advancing: counts pixels that change outside the water zone (under water, or within 22 px above a line). Run 2, sim live, player still: the same, also leaving out pixels within 6 px of a dynamic pixel | Worst and mean percent per frame, a heat map PNG. Fails if run 1 is above 0 or run 2 above 0.05% of static pixels in any frame (art bible check 10: static light does not crawl) |
| `bench [--room r11] [--frames 600] [--tier A]` | Unfrozen run on a driven clock. CPU split per phase; GPU per pass by timer query where the browser has one, else a 1 x 1 read after each pass less the measured sync cost (T §8.2 item 15) | A table and `bench.json`. Headless numbers rank passes and catch regressions; they are not phone numbers |
| `compare --room r11 --tide low --ref ref-1-gallery-lowtide` | Still beside its reference at 4x, both measured. The compare is for look only (R1): a layout difference is never a fault. Pairs: ref-1 r11 low, ref-2 r12 at flood (t 84), ref-3 r20, ref-4 den D2 in r21 at high tide, ref-6 r02 low | `compare-<room>.png`, both rubric tables |
| `timelapse --room r11 [--heights 5]` | The tide strip (R3): one room at five tide heights, the same five as the painted strip of assignment R, from low to high; and a tide time-lapse of one cycle for the critics (R9) | `strip-<room>.png`, `timelapse-<room>.png` |
| `rubric DIR` | `measure.py`: palette only, 36 colours, value table, emitter share, carmine budget, E runs, the line checks, using `meta.lineY` and the masks | PASS or FAIL per check per still |
| `determinism [--ticks 3600]` | Two fresh pages, same seed and script: hashes every 600 ticks and the final PNG bytes must match | exit code |
| `phone` | Full-page screenshots at 390 x 844 and 844 x 390; runs the target audit of DESIGN.md section 11 | two PNGs, a list of small targets |
| `all --name round-1` | Room validation, stills (final and lights off), maps, the compares (ref-1 to ref-4, and ref-6 once it is locked), the tide strip and time-lapse, flicker in the four key rooms, sheets for the player and every species present (the Lintel walking, the leaf dropping as one plate), bench, rubric, determinism, and the soak run's event log (R9) | the round's capture set |

On a real phone: open `#/ebblight?debug=1&bench=600`; the HUD runs the bench in the busiest room
and shows the table with a labelled Copy button.

Headless tools, no browser:

- `node tools/ecosystem-world/validate-rooms.mjs`: WORLD.md rules 1 to 10 and E1 to E6.
- `node tools/ecosystem-world/soak.mjs --tides 20 --seed 1`: population per species and mean
  biomass per tide, and an event log (knocks, beats, deaths, light-falls, migrations) for the
  critics (R9); fails on a clamp breach, a NaN, two runs with different hashes, or any room's
  biomass falling to 30% of its maximum or below (R6: grazing must not out-eat regrowth).
- `node tools/ecosystem-world/lint-sim.mjs`.

## 7. Round 1 work split

Round 1 ends when: the four gridded rooms (r11, r02, r20, r00) run through the whole pipeline at
low and high tide and are captured beside the references (for look only, R1); the player walks,
climbs (R5b), swims, glows and rests through them; the tide floods and drains them; bead-strings,
Floats and Studs live in them and answer the knock (R6); a Lintel walks (13b); the other eight
rooms have validated grids and bake with stand-in machines (r12 with its real volute); ref-6 and
the one wet rule exist (assignment R); `soak.mjs` holds the populations and the biomass for 20
tides; every command of 6.2 runs; `npm run build` passes with no stub left in a round-1 file; and
the owner is asked to open the bench link on a phone (R8). Round 2: the Turnkey and the Shutter
(R7), the remaining machines, movers, the player's spine rig, sound and saving. Round 3: the
Caisson. The round-1 scope changes of R10 are folded into the assignments below.

Order: 1 first and alone. 2 to 12 and R then run in parallel in any grouping; their files do not
overlap. 13, 13b and 14 start when the named input has landed. 15 closes the round. Each builder runs
`npm run build` and `lint-sim.mjs` before reporting, and never commits.

Models, by the rule in `STATUS.md` (Fable decides and judges, Opus builds): every assignment below
is an Opus builder, assignment R included (its review is Fable's). The contract text in section 2
is what makes that safe for assignment 1. **Escalation** (R10): the render pipeline (assignment 6)
carries the look, so it goes to Fable after **one** failed compare, not two.

1. **Foundation.**
   Files: `contracts.ts`, `meta.ts`, `index.ts`, `core/*` (rng, shapes, clock, events, sim, game,
   loop), `tools/ecosystem-world/lint-sim.mjs`, and a stub of every other file in section 1.
   Delivers: `npm run new ebblight "Ebblight"`, then the layout of section 1. `contracts.ts` copied
   from 2.1 without edits; the signatures of 2.2 as stubs; `core/shapes.ts` complete. `rng` with
   eblib's hash constants.
   The clock of WORLD.md 2.1 (levels, slack jitter, beats, knock, start at cycle second 200). The
   tick and frame order of section 3, the bake queue, the room cut, the tier governor, stats. A
   walking skeleton: stub bake paints tiles flat, stub pipeline shows them, a box walks and collides,
   the cut works between two rooms.
   Depends on: nothing. Check: the build passes; the main bundle grew only by `meta.ts`;
   `clock.levelAt` prints WORLD.md's table.
   **Done.** Accepted contract changes, now in `contracts.ts` (the truth where it differs from
   2.1): `SaveState` gained `clockOffset`, `worldRng`, `wakeDen`, `secrets`; `InputSource` gained
   `pad()`.

2. **World data, loader and validator.**
   Files: `world/roomfile.ts`, `world/validate.ts`, `world/grid.ts`, `world/movers.ts` (empty
   list), `world/world.map`, `world/rooms/r11.room`, `r02.room`, `r20.room`, `r00.room`,
   `tools/ecosystem-world/lib/ts-loader.mjs`, `tools/ecosystem-world/validate-rooms.mjs`.
   Delivers: the format of WORLD.md section 4 with the additions of WORLD.md 4.5 (R5e: marks `t`
   and `c`, `prop drain`, `prop pocket`, the `weights` header line, `source` and the start second in
   `world.map`; this assignment owns the exact syntax and writes it into WORLD.md 4.5 as
   implemented); the four grids copied from WORLD.md section 5 (r11 with its `drain` and the `+`
   points on its gate leaf, R2); `WorldGrid` with doors and `sd`; rules 1 to 10 as corrected by the
   rulings (rule 5 by the back plane of R2, rule 9's walk test with R5b's climb: jump 2 up and 4
   across, rungs, chains, 10 tiles of climb on dry masonry above the crust) and E3 to E6 (E1 and E2
   call `fillWorld` and switch on when assignment 7 lands).
   Depends on: contracts 3. Check: the validator prints WORLD.md 5.5 for these rooms.

3. **Terrain bake and materials.**
   Files: `bake/bake.ts`, `bake/materials.ts`, `bake/section.ts`, `bake/tidechart.ts`,
   `bake/farhalls.ts`, `bake/flora.ts`, `bake/props.ts`.
   Delivers: `Baker` and `PaintCtx`; the four layers except `light.rg` and `food`; distance field
   and normals; every generic prop; flora by art bible section 8 with site ids, thresholds and bloom
   classes, on the back plane of 4.6 with the reaches of R2 (14, 16, 20 to 45 px); `REGION.DEN`
   over each den region (R5f, 4.1); `stampBite`; a plain riveted stand-in for any machine without a
   painter; all noise in world coordinates; slices of about 2 ms.
   Depends on: contracts 2, 3, 4. Reference: `eblib.py` sections 5 to 8 and 11; `ref1_gallery.py`
   stages 1 to 3 and 7. Check: views `albedo`, `height`, `geom`, `layers`, `exact` of the four
   rooms; bake under 40 ms a room here; lights-off stills show cut lines and four different darks.

4. **Machines.**
   Files: `bake/machines/index.ts`, `sluice-gate.ts` (r11), `flywheel.ts` (r20), `gate-valve.ts`
   (r00, and the dens of r21 and r30: a stack taller than it is wide, R1), `valve-disc.ts` (r02),
   and `volute.ts` (r12), which is required (R10): r12 is captured beside ref-2.
   Delivers: one `PropPainter` each, at the sizes of WORLD.md section 3 and the references; rivets
   at 6 px pitch written to the substrate; iron or copper written to the back plane wherever plate
   or pipe is drawn (4.6, R2); `FLAT`; light factors (iron 0.8 of the organ, the den valve 0.3);
   `maskPool` for a recessed bay.
   Depends on: contracts 4 (`PaintCtx`); `core/shapes.ts` and the `bake/materials.ts` helpers of
   2.2 (flat stubs until 3 lands). Reference: `ref1_gallery.py`, `ref3_pumphall.py`, `ref4_den.py`,
   `ref2_cistern.py`. Check: each machine reads as its hardware in the `albedo` and
   lights-off views at 1x; 90 px or more across outside dens.

5. **Light bake and light field.**
   Files: `light/lightbake.ts`, `light/lightfield.ts`.
   Delivers: 4.1's first three rows: ambient, shafts marched on the world grid, the food-map
   solver with masks, bleed groups with weights; `resolve` for one group; `LightField` with the
   hero lamp and guts through a tile line of sight, and the coarse estimate.
   Depends on: contracts 3, 4, 6 (`LIGHT`), 11. Reference: `eblib.py` section 9. Check: views `ambient`, `grate`,
   `food` of r11 beside the same stages of `ref1_gallery.py`; solve time per group printed.

6. **Render pipeline.**
   Files: `gfx/*`.
   Delivers: `Pipeline` with five texture sets; the composite of 4.1 and 4.2; bloom; the grade with
   mirror and specks; the 16 sub-palettes; `DynLayer` and `LampList`; every debug view and light
   switch; tiers A to C; context loss and restore from the CPU bakes; `read`; pass timing.
   Depends on: contracts 2, 4, 5, 6, 7, 12. Reference: `eblib.py` sections 3, 9, 10, 13; the ref
   scripts' stages 5 to 9; `pixel-room/gfx.ts` for the GL plumbing only.
   The wet rule of 4.2 item 4 is assignment R's function once it lands.
   Check: `rubric` palette-only passes on every view `final`; `flicker` run 1 is zero; r11 at low
   tide beside ref-1, for look only. One failed compare escalates this assignment to Fable (R10).

7. **Water and tide.**
   Files: `water/tide.ts`, `water/surface.ts`, `fx/particles.ts`.
   Delivers: 4.3 in full, with `fillWorld` exported pure for the validator; `Water` of contracts 7;
   springs, beat surge, rings, lift, shade, wet band, `S(x)`, column packing; drips, motes,
   droplets, the spill sheet.
   Depends on: contracts 3, 7, 9, 11. Check: a Node script prints each room's line row at low and
   high against WORLD.md 2.2, and the times of 2.3 (r02 beds covered at t 58, bottom row full 93
   to 222, the r11 walkway under 111 to 204).

8. **Creature kit and bead-strings.**
   Files: `kit/*`, `fx/strings.ts`.
   Delivers: 2.2 in full, by T §2.2 to 2.8 and 3.4 to 3.5; bead-strings as the first client: 1 px
   thread, a bead every 4 px, a hot tip, hanging in air and floating up under water, shortened by
   the site's biomass and eaten short above a Float.
   Depends on: contracts 3, 5, 7, 10; 2.2. Check: a Node benchmark against T §2.9; a motion sheet of
   the r11 curtain through a rising tide.

9. **Player and input.**
   Files: `player/input.ts`, `player/player.ts`, `player/rig.ts`.
   Delivers: `InputSource` (keys of CREATURES.md 3.4, pad state through `pad()`, scripts); the move
   set of 3.3 on tiles and movers, climbing by R5b (dry `#` above the crust only, grip 3 s, then a
   slide; never iron, copper or stained masonry; rungs and chains everywhere); rest (curl in a den
   region, 5.3) and waking at the wake den; glow and reserve of 3.2; eating growth; `PlayerView`;
   the organ lamp. Round 1
   draws the locked bit patterns (`PLAYER_STAND`, `PLAYER_DIM`, `PLAYER_REST`, `PLAYER_CURL` of
   `eblib.py` section 12) with the sac sizes of 3.2 and the `RIM_DARK` rim; the spine rig is round 2.
   Depends on: contracts 3, 5, 6, 7, 9, 10, 13. Check: a scripted run measures the jump (apex 14 px,
   about 23 px across); the four poses beside ref-5; the player found at glow 0.05 in each room.

10. **Ecosystem and navigation.**
    Files: `eco/*`, `tools/ecosystem-world/soak.mjs`.
    Delivers: the store; real and abstract switching; census; growth with CREATURES.md 1.3's
    numbers; light-falls; group gains with bleed; the relationship table of 1.2; clamps and
    restocking of 4.2; nodes from exits, dens, pools and home marks; tile classes per body type;
    fields; tide-step costs; the soak tool. Until 13 lands it runs on plain count rules.
    Studs' tile class is the back plane of 4.6 (R2); the bore passes Studs (R5d).
    Depends on: contracts 3, 7, 10, 11, 13. Check: `soak.mjs --tides 20` stays inside the clamps,
    keeps every room's biomass above 30% of its maximum (R6), writes its event log (R9) and gives
    the same hash twice.

11. **Interface shell and touch pad.**
    Files: `ui/shell.ts`, `ui/touchpad.ts`, `style.css`.
    Delivers: `Shell`. The canvas scaled by whole device pixels (`fit()` of `pixel-room`); the pad
    of CREATURES.md 3.4 (a 120 px analog move pad with a deflection ring; buttons labelled with
    verbs, **Jump**, **Eat**, **Brighten**, **Dim** (R8), with pressed, focus and held states; the
    glow fill), handed to `input.ts` through `InputSource.pad()`; a labelled Pause and a pause menu
    (Resume, Restart, Controls, a Quality segmented control, a Reduced motion toggle; Restart and any
    other button that starts work call `setBusy()` from `src/lib/feedback.ts`); one narrated boot
    line; the failure state. **Layout (R8):** tuned for landscape on a phone, the move pad left of
    the picture and the buttons right of it, both outside it; if a side gutter is narrower than 132
    px, the picture drops one whole-pixel scale step to make room; in landscape the controls never
    cover the frame. In portrait the picture sits full width at the top with the pad below it and
    one dismissible line: "Turn your phone sideways for a bigger picture." K and S colours only;
    Lucide icons; safe areas; `touch-action: none` on the pad only.
    Depends on: contracts 9, 13. Check: DESIGN.md section 11, at 390 x 844 and 844 x 390.

12. **Debug API and capture tools.**
    Files: `debug/*`, `tools/ecosystem-world/capture.mjs`, `lib/browser.mjs`, `measure.py`,
    `scenarios.json`.
    Delivers: all of section 6. Scenarios copy the references' player tile, glow and tide (R1):
    ref-1 is r11 at low tide, glow 1; ref-3 is r20, glow 1; ref-2 is r12 at flood (tide second 84),
    glow 0.55 (r02 at flood until 14 lands); ref-4 is den D2 in r21 at high tide (r00 until 14
    lands); ref-6 is r02 at low tide (once assignment R locks it). The compares are for look only.
    The tide strip and time-lapse, and the soak event log in `all` (R3, R9).
    Depends on: contracts 12, 13, 14. Check: `capture.mjs all` completes on the skeleton.

13. **Grazers** (after 8 and 10).
    Files: `species/index.ts`, `species/float.ts`, `species/stud.ts`.
    Delivers: both species by CREATURES.md 2.1 and 2.2: every method of `SpeciesDef`, hulls and
    shells as stamped patterns from `eblib.py` section 12, gut lamps, rings, the three "alive
    details" each; Studs on the back plane (4.6, R2), drawn behind every other animal; the knock,
    beat and ebb responses of CREATURES.md 0.2 (R6); the bite values of CREATURES.md 4.3, set from
    the soak run and written there (R6). Depends on: contracts 5, 6, 7, 10, 11; 2.2. Check: motion
    sheets; `soak.mjs --tides 20` with the real count rules keeps every room's biomass above 30% of
    its maximum and every species inside its clamps.

13b. **Lintel** (after 8 and 10; R10).
    Files: `species/lintel.ts`.
    Delivers: the Lintel of CREATURES.md 2.4, so a jointed body walks in round 1 and the creature
    kit is tested by a real rig: two hip chunks, two-bone IK stilts, one stilt at a time with
    half-second holds; its ground (dry floor, stairs, water up to 45 px; never swims; steps of 3
    tiles at most; gratings never block it, R5c); the knock walk to the r30 roost and the return
    within 20 s of the ebb (R6). The leaf is **one rigid toothed plate** that drops and lifts as a
    whole, with a single `drop` parameter (R11): no ropes, no per-tooth motion, never reaching
    toward a sound or lifting prey; the strike pins the prey where it is. Catches set hunger to 0
    until round 2 sets its numbers. Depends on: contracts 5, 6, 7, 10, 11; 2.2; 8 and 10. Check: a
    motion sheet of a wade and a strike (`sheet --species lintel`) beside ref-5, judged by the
    motion critic for R11; a Lintel walking r31's stair in a scripted run.

14. **The other eight rooms** (after 2).
    Files: `world/rooms/r10.room`, `r30`, `r01`, `r21`, `r31`, `r12`, `r22`, `r32`.
    Delivers: grids to WORLD.md section 3 that pass the validator, r12 and r21 first (ref-2 and
    ref-4 are theirs). WORLD.md section 3 has been corrected for these eight rooms as R10 asks
    (r21's chain clear of its gantry and its own cold light prop; r32 with no side light; r31's
    weir gate; r12's well light; r01's `weights`) and gives each to the tile; the sumps of R5a are
    in r12 and r22. Depends on: contracts 3; WORLD.md sections 3 and 4; assignment 2. Check:
    `validate-rooms.mjs` with no errors; `map-low.png` and `map-high.png`.

R. **ref-6 and the one wet rule** (R3; a painter, in parallel with the builders).
    Files: a new painter script beside the others in `tools/ecosystem-world/concept/`, the
    wet-rule function in `eblib.py`, `refs/ref-6-beds-lowtide*.png` and its `.md`, the tide strip.
    Delivers: ref-6, r02 Low Beds at low tide, bare feeding beds lit by food alone under dark air,
    passing every measured check of `rubric()`; the wet rule as one function continuous in the
    depth below the line and the height of the water column, reproducing ref-1's sheet and ref-2's
    tank at their own depths (ref-1 and ref-2 re-rendered through it unchanged); a tide strip, one
    room at five tide heights. Depends on: nothing in the engine. Check: Fable's review; the engine
    ports the function (4.2 item 4) and the round's captures include the same five heights.

15. **Integration and the round's captures** (last; the foundation owner).
    Files: `core/game.ts`, `core/sim.ts`, `scenarios.json` by agreement with 12.
    Delivers: every stub gone from round-1 files, every `// CONTRACT:` comment resolved; rest at 6
    ticks a frame and the death skip of 5.3 (R4); `capture.mjs all --name round-1`, a first bench,
    and `STATUS.md` updated, with a request to the owner to open the bench link on a phone (R8).

## 8. Risks and fallbacks

| # | Risk | How we will know | Fallback |
| --- | --- | --- | --- |
| 1 | No phone has run this. The 4 ms GPU budget is an estimate | At the end of round 1 the owner is asked to open `?debug=1&bench=600` on a real phone (R8) | Tiers B and C; 30 pictures a second under C; then merge bloom into the grade for all tiers |
| 2 | The composite shader is long: slow to compile, or over a driver limit | Boot time in `stats`; a compile error fails every capture | Compile behind the boot line (with `KHR_parallel_shader_compile` where present); split wet and dry into two programs drawn with a scissor at the line |
| 3 | Two colour attachments of different formats fail on some GPU | Framebuffer status at boot | Pack `meta` into a second RGBA8 pass that repeats only the cheap tests; or tier C's RGBA8 `hdr` |
| 4 | CPU-solved pools lack something critics want (bounce, softer penumbra) | The food view beside the reference | Run `pixel-room`'s jump flood and cascades once per group at load into the same `food` maps and read them back once; nothing downstream changes. Costs the determinism of rule 5.1.6 across GPUs |
| 5 | Ownership borders look noisy or leave a seam between sub-palettes | Views `owner` and `lut`; art critic | Widen or narrow the 0.8 ratio; give border pixels the union sub-palette of the two owners |
| 6 | The water model disagrees with WORLD.md's table (r11 west pool, the S1 bell) | Validator rule E2 | `drain` and `pocket` props (section 9); or change the room |
| 7 | A room needs two surfaces in one column | Validator rule E1 | Change the room. The format is kept single-valued on purpose |
| 8 | The lagging room looks wrong at its links | Motion sheet of the r01 link at t 100 to 130 | Set r01's lag to 0: every level is then exact everywhere |
| 9 | Uploading the dynamic layer stalls a phone driver | Bench "upload" line | Two textures used in turn; upload only the rows that hold pixels |
| 10 | Baking twelve rooms hitches the frame | Bench "background" line; the HUD graph | Smaller slices; then a Web Worker for bake and light solve (both are already DOM-free) |
| 11 | Big animals pass 8,000 dynamic pixels (Shutter 3,000, Caisson 2,700, Lintel 1,200) | `stats().counts.dynPixels` | The cap drops the farthest small animals first; hunters are never dropped |
| 12 | Node's type stripping changes, or a file uses non-erasable syntax | `lint-sim.mjs`; the tools fail to start | Load the same files through Vite's `ssrLoadModule` in middleware mode (no listening server) |
| 13 | Contract churn stalls parallel builders | Count of `// CONTRACT:` comments | Requests are applied between waves only (2.3) |
| 14 | The sim's light and the picture drift apart after shader tuning | `overlay({ light: true })` over the `presnap` view | Cuts, caps and colours are the `LIGHT` table in `contracts.ts`; the shaders and the light field both read it, so tuning one tunes both |
| 15 | 90 Hz screens get an uneven two-one cadence | By eye on such a phone | Accept in round 1 (T §4.2 item 9); later, draw at half rate there |
| 16 | The context is lost when a phone leaves the tab | `webglcontextlost` | Every texture is re-uploaded from the CPU bakes on restore; the sim never stopped being valid |
| 17 | The frame reads as a dark cave with glowing growths | `compare` beside the references, art critic | Machines and section drawing are separate assignments (3, 4) so they get full attention; nothing ships with a stand-in machine in a captured room |

## 9. Open points for the other documents

Status after the round-0 completeness check: the points marked done are now written into the
documents they name; the rest are still open.

- **ART_BIBLE.md section 4 (done):** "cascades run at room load" should read "solved once per room
  on the CPU". Same maps, same bands, same rule (never per frame, never from moving emitters).
- **WORLD.md 2.1, lag (done):** only r01 lags (4.3 item 5). The other rooms' half-lives would put a
  step of up to 20 px in the line at open edges; they become the delay of the beat's surge instead.
  Events for the bottom and middle rows then happen at the `Lw` times of 2.3 with nothing added.
- **WORLD.md 2.2, r11:** by the sill rule the west pool is held by the kerb top (row 27), not the
  weir (row 28). Either lower the kerb or add `prop drain` joining the two pools. Resolved: RULINGS
  R5 (the `drain` is in the r11 header of WORLD.md 5.1).
- **WORLD.md 1.5, S1 (done):** the vent rule puts the bell's line at the throat's lower lip (row
  13); WORLD.md says row 10. `prop pocket ... line=10` pins it, and WORLD.md 1.5 now says so.
- **Room format additions (listed in WORLD.md 4.2 and 4.5):** marks `t` (Turnkey home) and `c`
  (Caisson home); props `drain` (two pools share a level) and `pocket` (pin a pocket's line); the
  `weights` header line; in `world.map`, `source r32 E` and a start second on the `tide` line.
  Paths: `src/prototypes/ebblight/world/world.map` and `world/rooms/rCR.room`. Resolved: RULINGS R5
  (R5e's default syntax is in WORLD.md 4.5; assignment 2 owns the exact syntax and records it
  there).
- **WORLD.md 2.3, moving machine parts** (crosshead lift, flap, clack, flywheel spokes): the
  `Mover` type is in the contract; they are round 2, with r21. (WORLD.md section 3 now says what the
  crosshead lift reaches and that the clack is clock-driven.)
- **CREATURES.md 0.1:** `light_at` is `LightField.at`: baked maps in the visible room, a coarse
  estimate elsewhere. The 64 x 36 grid is not kept as a separate model.
- **T §6, the mist grid:** dropped. The art bible has no drifting mist; motes are particles and the
  far-hall "mist" of ref-3 is baked.

### 9.1 Found by the completeness check (round 0)

1. **The back plane.** Decision 1 makes collision tiles only, but Studs graze the gate leaf, the
   volute and the wall in every frame, and flora grows there. Nothing says how a crawler moves over
   wall and machine pixels (which are not tiles), how the sim knows where the wall stops at an arch
   or a bay, or what an abstract Stud count stands on. Resolved: RULINGS R2 (4.6).
2. **Den region.** `REGION.DEN` is per pixel in `geom.a`, but a room file has one `lut`. D2 is in a
   `dry` room and D3 in an `ash` room, and ref-4's rule (amber-owned pixels snap to K0, K1 and B
   only) needs the den table inside the chamber. Proposed: the baker writes DEN on the tiles
   reachable from `d` without passing `O` (validator rule 4) and on their rims. Resolved: RULINGS
   R5 (R5f; 4.1).
3. **Two wet rules, one tide.** 4.2 item 4 has a murk blend (0.72 wall, 0.8 machine: ref-1's sheet)
   and a stepped tank (wall 3 steps down, machine 4: ref-2, whose script uses murk 0.42 and 0.30).
   Nothing says when a pixel uses which, and a room passes from one to the other as the line rises.
   It needs one rule that is continuous in depth, and a tide time-lapse to check it. Resolved:
   RULINGS R3 (one function in `eblib.py` by assignment R, ported in 4.2 item 4; the tide strip in
   6.2).
4. **Machine flora and colony size.** How a growth point becomes a colony on a machine's rivets,
   and how far it spreads, is not specified here or in WORLD.md (its 7.1 item 4). The reference
   scripts place zones and densities by hand. Resolved: RULINGS R2 (4.6; WORLD.md 4.3 rule 5).
5. **The Caisson's air pocket** (CREATURES.md 2.6) is a moving dry volume with its own line under
   the room's water. One surface per column and tile bodies cannot hold it. Round 2, but the
   contract (`Water.depth`, `RoomWater`) may need a hook. Resolved: RULINGS R7 (not a second water
   surface in the first version: the bell is drawn dark inside; no hook needed).
6. **Studs and the bore.** `BORE` is open to the player only and `WHO` has two classes, yet Studs
   sleep in dens (CREATURES.md 2.2, 4.1; ref-4). Either Studs collide as `WHO.PLAYER` at a bore or
   `enter()` places them inside. Resolved: RULINGS R5 (R5d: a bore passes bodies up to 10 px, the
   player and Studs). The contract change is a request: `TILE_ID.BORE` open to `WHO.PLAYER` and to
   a new small-body class for Studs (for example `WHO.SMALL`, solid at `PIPE` like `ANIMAL`), with
   `WorldGrid.solid` and `kit/body.ts collide` taking it. Until it lands, `eco/population.ts` may
   place a sleeping Stud inside with `enter()`, with a `// CONTRACT:` comment.
7. **Save.** `SaveState` has no sprouted sites (colonies seeded by light-falls) and no record of
   where the player wakes; what triggers a save is WORLD.md 7.1 item 1. Partly resolved: RULINGS R4
   (triggers and contents in 5.3; `wakeDen` and `secrets` are in `contracts.ts`). Still open:
   sprouted sites are not in `SaveState`, so a colony a light-fall seeded is lost on reload.
8. **Phone layout.** The pad goes "outside the canvas where the viewport allows". On a phone with a
   device pixel ratio of 3, `fit()` gives: at 390 x 844 a picture 320 CSS px wide (3 device pixels,
   1 CSS px, per game pixel: the player is 20 x 6 CSS px); at 844 x 390, under the host's top bar,
   6 device pixels per game pixel (640 x 360 CSS px) does not fit, and 5 (533 x 300) leaves about
   155 px each side before safe areas, against a 120 px move pad. The shell needs a stated rule per
   orientation, which orientation the game is tuned for, and what happens when the pad cannot stay
   outside the frame (the art bible puts nothing inside it). Resolved: RULINGS R8 (assignment 11).
9. **Round-1 scope.** Assignment 4 makes `volute.ts` optional, but assignment 12 compares r12 with
   ref-2 and risk 17 forbids a stand-in machine in a captured room. The creature kit's only client
   in round 1 is bead-strings, and the player is four stamped poses: no jointed body is animated
   until round 2, so the kit and the motion critic are untested for a whole round. Resolved:
   RULINGS R10 (`volute.ts` required; assignment 13b, the Lintel).
10. **Repo rules.** The boot is asynchronous: besides the narrated line, any button that starts
    work (Restart, Quality) calls `setBusy()` from `src/lib/feedback.ts` (CLAUDE.md, DESIGN.md §5).
    DESIGN.md §3 asks for verb labels: "Brighten" and "Dim" (the move names of CREATURES.md 3.3)
    fit better than "Glow +" and "Glow -". Resolved: RULINGS R8 (assignment 11).

### 9.2 Contract requests made by the rulings (for `STATUS.md`)

Section 2 is not edited here; these are requests to the foundation owner, applied between waves
(2.3).

1. **Bore and Studs** (R5d; needed by 10 and 13): 9.1 item 6.
2. **Room weights** (R5e; needed by 2 and 10): `RoomDef` gains
   `weights: Readonly<Partial<Record<SpeciesName, 'attract' | 'avoid' | 'forbid'>>>` from the
   `weights` header line.
3. **Rest** (R4; needed by 9 and 15): `PlayerView` gains `curled: boolean`, so `core/loop.ts` can run
   6 ticks a frame and the den view can show the line moving; `Player` gains `wake(wx, wy, reserve)`
   to place the player curled at the wake den.
4. **Death skip** (R4; needed by 15): `Sim` gains `skipTo(tick: number): void`, the coarse run of
   5.3 (every room abstract, no real bodies), so the game can jump to the next low slack.
5. **Tide events** (R6; optional, for 13 and 13b): a `{ kind: 'ebb' }` `SimEvent` on the tick the
   tide turns to ebb, beside `beat` and `knock`; without it each species reads `TideState.phase`.
6. **Copper on the back plane** (R2; needed by 3, 4 and 10): `GEOM` gains `COPPER: 0x20` (bit 5 is
   free), set by `copperPipe`, so the back-plane class (none, brick, iron, copper) reads from
   `geom.a` alone.
