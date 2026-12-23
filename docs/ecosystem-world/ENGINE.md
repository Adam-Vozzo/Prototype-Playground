# Ebblight: engine

Round 0. The module map, the contracts, the frame, how the art bible's light and water become
passes, room changes, determinism, the tools and the round-1 work split. Visual rules come from
`ART_BIBLE.md`; rooms and the tide from `WORLD.md`; animals from `CREATURES.md`; measurements from
`research/techniques.md` (cited as T §x). The painters in `tools/ecosystem-world/concept/` are the
executable spec of the look: where this file and a painter disagree about a pixel, the painter wins.
Where this file and `RULINGS.md` disagree, the rulings win; they are cited as R1 to R14. Species
names are capitalised when they mean the animal (Float, Stud, Turnkey, Lintel, Shutter, Caisson).

**`contracts.ts` is the truth.** Since round 2 section 2.1 points to the file instead of copying
it, and 2.4 lists every change made to it. Contract requests are filed in `STATUS.md`; those made by
the rulings in round 0 are listed in 9.2. Round 2 brought this file in line with what is built and
with R12 and R13: the background budget (3.2f), the bench state (3.3), the failure states (3.5),
the import rule and its lint (1), one light in Node and in the browser (5.1), and the round's
debug and capture calls (6.1).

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
| `meta.ts` | F | | Library card. Imports only the `PrototypeMeta` type. `hidden: true` until the lead lists it (R13: when the loop ends or the owner asks); listing it means setting the flag false, adding its row to `README.md`'s table and its line to the prototypes tree | default |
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
| `core/loop.ts` | F | | rAF accumulator, pause on a hidden tab, freeze and step hooks; round 2: `halted` stops ticks, frames and idle work while the picture is gone | `startLoop(hooks, signal)` |
| `world/roomfile.ts` | W | . | Parse `.room` files and `world.layout` | `parseWorld(src)` |
| `world/validate.ts` | W | . | Validator rules (WORLD.md 4.3 and 4.5 below) | `validate(def)` |
| `world/grid.ts` | W | . | `WorldGrid`: tiles, doors, `sd()` | `createGrid(def)` |
| `world/movers.ts` | W | . | `Movers`: the door rules and every door drawn per frame (r22's clack and flap), and the r31 / r32 ebb spill as non-solid movers that carry what is in them (round 2, WD4). The crosshead's lift and the flywheel's spokes are still to come | `createMovers(world)` |
| `world/world.layout`, `world/rooms/rCR.room` | W | | The data: 12 room files and the world block | read as raw text |
| `bake/bake.ts` | T | . | `Baker`: step list, `PaintCtx`, solid mask, distance field, normals | `createBaker(world, seed)` |
| `bake/materials.ts` | T | . | Brick, ashlar, iron plate, rivets, copper pipe, limescale: albedo and height | 2.2 |
| `bake/section.ts` | T | . | Play-plane solids as a section: K0, K2 hatch, cut lines, hidden lines, rim rings | |
| `bake/tidechart.ts` | T | . | Stain, crust, mineral rings, gauge boards from a room's `tide` rows | |
| `bake/farhalls.ts` | T | . | L0 arcades in flat steps, with their step numbers | |
| `bake/flora.ts` | T | . | Growth points to colonies on the substrate; site ids, thresholds, bloom class; bites | `stampBite` through `Baker` |
| `bake/props.ts` | T | . | Generic props: arch, bay, pier, grille bars, gauge, pipe, rod, chain, fg, flange, door, slit, and a plain stand-in machine | |
| `bake/machines/<kind>.ts` | M | . | One painter per machine (12 in the end; all seven of round 1's stand-ins painted in round 2). A painter may be a generator, run one step at a time; `draw.ts` holds the strokes the round-2 painters share | `paint: PropPainter` |
| `bake/machines/index.ts` | M | . | The list of machine painters | `MACHINES` |
| `light/lightbake.ts` | L | . | Ambient map, grate shafts, food-map solver, bleed groups | `createLightBaker(world)` |
| `light/lightfield.ts` | L | . | `LightField`: what the senses read | `createLightField(...)` |
| `gfx/gl.ts` | R | | Program, texture, target, uniform cache, dispose (from `pixel-room/gfx.ts`) | |
| `gfx/pipeline.ts` | R | | `Pipeline`: texture sets, the four passes, views, tiers, context loss and restore, shader warm-up | `createPipeline(canvas, tier, signal?)` |
| `gfx/shaders/{common,composite,bloom,grade}.ts` | R | | GLSL sources as strings | |
| `gfx/palette.ts` | R | | Linear palette, the 16 sub-palettes, lookup atlas builder, mirror table | |
| `gfx/dynlayer.ts` | R | . | `DynLayer`, `LampList` and (round 2) `MotionTrace` | `createDynLayer`, `createLampList`, `createMotionTrace` |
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
| `kit/motion.ts` | K | . | Round 2 (R14; written by the motion workflow, owner K for the lint): eases, the area-keeping squash pair, move envelopes, swing arcs, follow presets (`MOTION.md` 6) | 2.2 |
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
| `player/rig.ts` | P | . | The player's rig and drawing (round 2: the spine rig, `MOTION.md` 3.1) | `createRig()` |
| `ui/shell.ts` | U | | `Shell`: stage, canvas fit, boot status, failure and interrupt panel (each failure with its own next step, RR2), pause menu (a "More below" fade on its bottom edge while it scrolls, RR5), settings | `createShell(root, signal, input)` |
| `ui/touchpad.ts` | U | | Move pad and buttons; writes pad state for `input.ts` | |
| `ui/audio.ts` | U | | Beat, knock, drips and splashes from `events`, through `src/lib/audio.ts`; a haptic tick on the beat. Still the foundation's stub at the end of round 2 (the only one left) | |
| `debug/api.ts` | D | | `window.__eb` (6.1) | `install(game, signal)` |
| `debug/overlay.ts` | D | | 2D marks over the canvas: nav, senses, ids, abstract world, light, water | |
| `debug/hud.ts` | D | | Frame-time graph and counters | |
| `debug/capture.ts` | D | | In-page snapshot, contact sheet, flicker and bench | |

Dev tools, in `tools/ecosystem-world/` (plain Node `.mjs` and Python, never bundled):

| File | Owner | Purpose |
| --- | --- | --- |
| `lib/ts-loader.mjs` | W | Loader hook: extension-less imports resolve to `.ts`, `?raw` becomes a string module |
| `validate-rooms.mjs` | W | Runs `validate()` on the real room files; prints the report of WORLD.md 5.5 |
| `soak.mjs` | E | Headless sim for N tides: populations, biomass, hashes |
| `lint-sim.mjs` | F | Two checks. Node marks: a Node-marked file may not use `Math.random`, `Date`, `performance`, DOM globals, timers, `globalThis` or `window` in any form (R13: no debug globals in the sim), `import.meta`, `?raw` imports, non-erasable TypeScript, or relative imports of files that are not Node-marked. Owners (round 2, R13): on every `.ts` file of the game, any import across owners that the rule below does not allow, type-only imports included, fails, and so does a file with no owner in its `OWNERS` list |
| `capture.mjs`, `lib/browser.mjs` | D | Playwright capture commands (6.2) |
| `measure.py` | D | The art bible's measured rubric on a capture, through `eblib.rubric()` |
| `scenarios.json` | D | The fixed list of shots: room, tide, seed, player tile and glow, scripted input |
| `concept/` | (exists) | Reference painters. Read-only for builders |

Rules for every file:

- **The import rule** (R13: it stands, and the lint checks owners). Across owners a file imports
  only `contracts.ts`, `core/rng.ts`, `core/shapes.ts`, `kit/*` and, for machine painters, the
  `bake/materials.ts` helpers of 2.2. Type-only imports count: a type another owner needs belongs
  in `contracts.ts`. Factories are wired together in `index.ts`, `core/sim.ts`, `core/game.ts` and
  (round 2) `core/bakery.ts`, the composition roots, which are exempt, and nowhere else. Species
  reach the world only through `SimEnv` (`Nav`, `Ecology`); `debug/*` imports nothing from `eco/`,
  `species/` or `core/` and reaches the sim through `Game`. `lint-sim.mjs` checks this rule on every
  file and fails a file that has no owner; a new sim file outside `species/`, `kit/` and
  `bake/machines/` is not Node-checked until the lead lists it.
- `index.ts` reads `world/world.layout` and `world/rooms/*.room` as raw text (`?raw`, through
  `import.meta.glob`) and hands them to `createGame` as a `WorldSource`. Tools read the same files
  with `fs`. No other file knows where the data lives.
- Only `debug/api.ts` adds anything to `window`. Nothing in a Node-marked file touches `window`,
  `globalThis`, `document`, `performance` or WebGL (R13). Debug orders reach animals only through
  typed calls (`__eb.order` -> `Sim.order` -> `CreatureStore.order`, read in `sense()`). The list of
  Node-marked files lives once, in `lint-sim.mjs`, copied from the table above.
- No allocation per tick or per frame: buffers are made once and reused (T §1.4 item 8).
- The foundation leaves a stub in every file it does not own, first line
  `// STUB(foundation): replace this file`. The owner replaces the whole file.
  `grep -r "STUB(foundation)" src/prototypes/ebblight` lists what is still fake (at the end of
  round 2: `ui/audio.ts` only).
- Repo rules (`CLAUDE.md`): `meta.ts` stays import-free apart from the type; CSS comes in through
  `?inline` and `useStyles(css, signal)`; icons are Lucide through `src/lib/icon.ts`; every listener
  takes `signal`; `mount` returns `game.dispose`, which stops the loop, frees every GL object and
  deletes `window.__eb`. `debug/*` is loaded with `import()` only when the route has `?debug=1` or
  in a dev build, so it is its own chunk. After `npm run build` the main `index-*.js` holds no
  Ebblight code beyond its meta record and its lazy route entry (R13; `CRITICS.md` 5.1).

## 2. Contracts

### 2.1 `contracts.ts`

**`src/prototypes/ebblight/contracts.ts` is the contract; read it there.** Round 0 printed the
whole file here; it has changed every round since, and a copy in a document can only fall behind,
so from round 2 this section points to it instead (the round-0 text is in git history, `git show
17e7792:docs/ecosystem-world/ENGINE.md`). The file holds constants, types and one-line packing
helpers only: no imports, no state, no calls. It is type-checked with the repo's compiler and
`--erasableSyntaxOnly` and loaded by Node 22. Its sections:

| § | Section | What it holds |
| --- | --- | --- |
| 1 | Fixed numbers | `W`, `H`, `TILE`, `COLS`, `ROWS`, the map grid, `DT`, `MAX_TICKS_PER_FRAME`, `SENSE_EVERY`, caps; round 2: `PLAYER_BODY`, `PLAYER_MOVE` (the player's boxes and moves, shared with the validator's walk test), `RAFT` (the Float's raft numbers), `SPROUT` |
| 2 | Palette | the art bible's ramps as indices (`P`) |
| 3 | Tiles, rooms, world | `TILE_ID`, `WHO`, `RoomDef`, `PropDef`, `MarkDef` (round 2: `roost-lintel`), `WorldDef` (round 2: `spans`, `SpanDef`), `Mover`, `Movers`, `WorldGrid` (round 2: `doorAt`, `doors`) |
| 4 | The baked G-buffer | `RoomBake`, its four layers and bit fields (`GEOM`, `MARK`; round 2: `MARK.IRON`, `MARK.SCALE`, the kept `substrate`), `Baker`, `PaintCtx`, `PropPainter`, `Bakery` (round 2) |
| 5 | The dynamic layer | `DYN` draw modes, `DynLayer` |
| 6 | Lamps | `LampList` |
| 7 | Clock, tide and water | `TideState` (round 2: `knocked`), `Clock`, `Water`, `RoomWater` |
| 8 | Random numbers | `Rng`, the three streams |
| 9 | Input and events | `Input`, `InputSource`, `SimEvent` (round 2: `push`) |
| 10 | Creatures | `SPECIES`, `BODY`, `CreatureStore` (round 2: `order`), `CreatureOrder`, `SenseTrace`, `MotionTrace` and `TRACK`, `SimEnv`, `DrawEnv`, `SpeciesDef` |
| 11 | Food, nodes, light | `Ecology` and `Nav` (round 2: widened with what species need, R13: counts, `moveCount`, `stringLength`, `roomRange`, `shows`, `raftAt`, `table`, `anchor`, `local`, `nextHop`, `lairs`, `roosts`, `poolWidth`, `poolCap`, `floatCap`, `carry`), `NavNode`, `NavTable`, `LightField` (round 2: `attached`) |
| 12 | Rendering | `FrameInputs`, `Pipeline` (round 2: `onContext`, `warm`, `uploadBytes`), `ContextState`, `Fault`, `FAIL` |
| 13 | Sim, player, shell, game | `Sim` (round 2: `bakery`, `attachView`, `order`, `skipLeft`), `PlayerView`, `SaveState`, `Shell` (round 2: `interrupt`), `Game` (round 2: `motion`, `resetStats`, `fault`) |
| 14 | Debug API | `Stats` (round 2: `frames`, `heap`, `cut`, `boot`, `skip`), `BenchResult`, `EbDebug` (round 2: `order`, `fault`, `bench(frames, state)`) |

Every member added in round 2 is marked "round 2" in the file, and `rounds/round-2-interfaces.md`
says, seam by seam, who implements it and who calls it. Section 2.4 lists the changes.

### 2.2 Shared helpers: shapes, materials, the kit

Helpers that cross an owner boundary but are not in `contracts.ts`. They are frozen the same way:
the foundation's stubs export exactly these signatures, the owner fills them in, the users code
against them. All are allocation-free; arrays are passed in. The listing below is round 0's; the
files are the truth where they have grown since. Round 2 added **`kit/motion.ts`** (R14, the motion
workflow's file; `MOTION.md` 6): the shared eases, the area-keeping squash-and-stretch pair,
anticipation and settle envelopes (`Move`, `makeMove`, `moveAt`), a swing arc and the follow
presets. Every rig uses them rather than its own copies; the lint Node-checks every kit file, so it
holds no clock, DOM or random reads and only erasable TypeScript. `kit/senses.ts` gained `makeEar`
and `listen` (hearing loses nothing, R13), `kit/gait.ts` `padLanding`, and the machine painters
share strokes in `bake/machines/draw.ts` (machines' own).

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

### 2.4 Contract changes

`contracts.ts` is the truth. Round 2's changes come first, then round 1's.

**Round 2** (the architect's pass, R12 and R13; seam by seam in `rounds/round-2-interfaces.md`,
whose section numbers are given here):

| Change | Seam | Notes |
| --- | --- | --- |
| `PLAYER_BODY`, `PLAYER_MOVE` | 6, WD2 | the player's boxes (upright 6 x 14 in a passage 10 px wide or less) and moves; `player/player.ts` moves with them and `world/validate.ts` derives its walk test from them; neither writes one of the numbers as a literal |
| `RAFT`, `SPROUT` | 3, 10 | the Float's raft numbers (spacing 26, 30 px of line a Float, raft of 3 within 120 px, knock wave 0.3 s); a colony seeded in play takes light group 7 to 11, at most 5 a room |
| `MarkDef` kind `roost-lintel`, `NavNode` kind `roost`, `NavTable.roost`, `Nav.lairs`, `Nav.roosts` | 2, EB1 | the Lintel's tide |
| `Nav.poolWidth`, `poolCap`, `floatCap`, `carry`; `Ecology.raftAt`, `moveCount` | 3, EB2 | one raft rule for bodies and counts |
| `Ecology.shows` | 2, EB1 | a room never shows two Lintels |
| `Ecology` and `Nav` widened (`counts`, `reserves`, `log`, `fallFood`, `fallCount`, `drawFalls`, `uncovered`, `siteWet`, `stringLength`, `roomBiomass`, `sproutBiomass`, `sproutsLit`, `roomRange`, `total`, `roomTotal`, `clampMin`, `clampMax`, `noBreed`; `table`, `step`, `anchor`, `anchorPx`, `depthAt`, `legalTile`, `local`, `nextHop`, `highestNode`) | 1, RR3 | what species used to reach into `eco/` for; species reach the world only through `SimEnv` |
| `CreatureOrder`, `CreatureStore.order`, `Sim.order`, `EbDebug.order` | 1, RR3 | debug orders through typed calls; no debug globals in the sim (R13) |
| `SenseTrace` (`SimEnv.trace`), `MotionTrace` and `TRACK` (`DrawEnv.motion`, `Game.motion`) | 12, 13 | debug data for the sense overlay and the principles sheets (R14); the sim never reads them |
| `SpanDef`, `WorldDef.spans` | 5, WD3 | a seam is drawn once |
| `PropDef` arguments `fall=`, `head=flat`, `bars=`, `timed=` | 4, 5, 7 | the room-file syntax is `WORLD.md` 4.5.8 |
| `WorldGrid.doorAt`, `WorldGrid.doors`; `SimEvent` `push`; `TideState.knocked`; `Movers` stepped by the sim | 7, WD4 | the timed routes |
| `Bakery`, `Sim.bakery`, `Sim.attachView`, `LightField.attached` | 9, PF1 | one light for the sim, in Node and in the browser (3.3, 5.1) |
| `Baker.sprout`, `LightBaker.resolve`, `RoomBake.substrate` | 10, EB8 | a sprouted colony |
| `MARK.IRON`, `MARK.SCALE` | 13, AD2 | what amber shows |
| `Pipeline.onContext`, `ContextState`, `Shell.interrupt`, `FAIL`, `Fault`, `Game.fault`, `EbDebug.fault` | 8, RR1 | lost context and failed bake (3.5) |
| `Pipeline.warm`, `Pipeline.uploadBytes`; `Stats.frames`, `heap`, `cut`, `boot`, `skip`; `Game.resetStats`; `Sim.skipLeft`; `EbDebug.bench(frames, state)`, `BenchResult.state` | 11, PF3, PF5, PF7, PF8 | the bench numbers, shader warm-up and the death skip (3.3, 5.3) |

Wired in round 2 outside the contract, as builders reported (each also has a `// CONTRACT:` note
in its file until the lead files it): `createPipeline(canvas, tier, signal?)` takes the mount
signal, and `gfx/pipeline.ts`'s `PipelineExt` adds `roomUploadBytes` (bytes sent by `hold` and
`patch` only) and `isHeld(room, bake)`; `light.r` is coded x 196, except in the drowned row, where
it is x 255 / 1.75 (`gfx/pipeline.ts` keeps its own copy of both, since `gfx` may not import
`light`); sub-palettes 16 to 19 exist in `gfx/palette.ts` (amber on iron, copper and limescale, and
the wet ash grate), so the meta texture's id runs to 19 while `LUT_COUNT` says 16; the pipeline's
`cols` texture row 1 carries each column's depth origin (the body's level + 2048, 16 bits, in g and
b, a = 255 when present); `RoomDef.light` (`ref-1`, `ref-2`, `ref-6`) is set by the parser and read
by `light/lightbake.ts` by name; a `PropPainter` may be a generator function, which `bake/bake.ts`
runs one step at a time; `world/movers.ts`'s `MoversExt.spill` is the r31 down-current, and a
mover that is not solid but has `vx`/`vy` carries what is in its box; `WorldWater.stepCoarse(ticks)`
exists for the death skip and `water.step(-1)` is safe; `core/game.ts` uses `FAIL.BOOT` for a throw
in play that is not a bake until a `FAIL.CRASH` text exists.

**Round 1**, every change, in order:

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
First of all (round 2, R13) it calls `Sim.attachView()`: the visible room's bake is finished if it
is not, attached to the light field and pinned, so a room is never ticked before its bake is
attached (`VIEW_BAKE` in `core/sim.ts`, true since round 2; 5.1 rule 4).

| # | Step | Reads | Writes |
| --- | --- | --- | --- |
| 0 | `events.flip()` | | last tick's events become `events.now` |
| 1 | `clock.step()` | tick, world stream | `TideState`: level, phase, beat, knock |
| 2 | `movers.step(env)` | clock, events | mover boxes and velocities; then the door rules (round 2: r22's clack and flap, `WORLD.md` 2.3); a door that moved raises `world.version` and the sim calls `water.refill()` |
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
| d | Pack and upload | `RoomWater`, layer, dirty bits | `cols` 320 x 1 (1.3 KB; round 2: a second row carries each column's depth origin, the body's level + 2048 in 16 bits, for the pipeline's own use) and the dynamic layer (230 KB) every frame; the water tile map 64 x 36 when `version` changed; `mark` or `food` when dirty |
| e | Four GPU passes | below | the canvas |
| f | Background work, once play has started: at most **4 ms** of the frame (R13; `CRITICS.md` wins over round 0's 1.8 ms) | bake queue | at most one texture job (a `hold`, or a `patch` of a held room whose bake changed), then generator steps of `Sim.bakery` (terrain bake, light solve, sprouts), each started only while the time left covers the running estimate of a step; no single step may run over 2 ms; nothing is uploaded on the frame of a cut or the two after it |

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
returns at once. As built (round 2, PF8): the pipeline is made after the first status line has
painted; boot bakes run in slices of 40 ms or less (under the 50 ms long-task line, so the page
stays responsive); then `Pipeline.warm()` finishes and links the programs (polled with
`KHR_parallel_shader_compile` where present) and forces one warm-up frame, behind the status line
"Lighting the first frame…"; the first real frame is drawn and forced with a read, and only then is
the status line cleared and the loop started. Before play starts the bake may take the whole frame
(R13). `Stats.boot` records `totalMs`, `compileMs`, `warmMs` and `longestTaskMs`, the longest task
in the first 5 s of play where the browser reports them.

The loop draws only when a tick is due and does not interpolate between ticks; on a 90 Hz phone
that shows as uneven motion. R13 leaves it as it is until the owner's phone run decides.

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
| Background work once play has started (bakes, holds, patches) | 4 ms at most (R13) | |

Pass: 60 fps for five minutes in the busiest room with work at or under 8 ms, so thermal throttling
has room (T §7.7). The HUD and `__eb.bench` report against these lines from the first build.

**The bench state** (R13). Until the Shutter exists, the state this budget is judged in is r11 at
mid-flood with one Lintel striking and the grazers at their caps. The bench also runs at low slack
and at ebb, and records per state: the per-frame CPU series (median, p95, p99, max, and frames over
three times the median: `Stats.frames.cpu`), background time per frame (`Stats.frames.background`),
upload bytes per frame, heap growth per frame (`Stats.heap`, where `performance.memory` exists),
the cost of one cut (`Stats.cut`: its CPU and wait time, and the bytes uploaded on the cut and the
two frames after it, both 0 by R13), boot (`Stats.boot`) and the last death skip (`Stats.skip`).
`__eb.bench(frames, state)` returns them as `BenchResult` with the state's name; `Game.resetStats()`
starts a new window. No single frame may be over three times the median (`CRITICS.md` 5.2).

**The limits as ruled** (R16). A slow frame is one over 3 times the median or 2 ms, whichever is
larger (the bench's timer steps in 0.1 ms); the frame of a cut has the same limit. The death skip
has 4 ms a frame, like background work. Heap growth has a target of 1 KB a frame, and round 1's
22.7 KB a frame is the line not to cross. Round 3 (PF4): `Stats.cut.parts` splits a cut's own time
(the bake it waited for, show, attach, the ropes, the particles, the cosmetic settle, the tick that
moved the view, and the settle left to the quiet frames), so a regression shows its cause. A cut in
play settles the ropes until they are still (at least 50 of their 150 ticks) and leaves the ticks
that would move them less than 0.002 px to the quiet frames after it; a cut outside the loop (a
debug jump, a still) settles at once. A rope settle is cheaper since round 3 (the water's column
walk is remembered per tile, and a collision reads its tiles once: `WorldGrid.sdGrad`).

**Draw budget per animal** (R16). One draw call, desktop, Node, scene held still, the layer's clear
left out (`captures/round-3/P3-cost/draw-species.txt`; the phone is about 4 times this):

| Animal | Budget | Round 2 polish (round 3 start) | Round 3 |
| --- | --- | --- | --- |
| Lintel | 30 us | 59 us | 48 us (over: rims, capsules and the blit of some 1,900 px) |
| Float (grazer) | 5 us | 2.9 us | 2.7 us |
| Stud (grazer) | 5 us | 0.2 us | 0.3 us |
| The player | 10 us | 36 us | 27 us (over: the sheet sampled along the spine, about 3,000 px) |

The Lintel comes down to its budget before any new animal is built (R16). Its draw writes about
1,900 pixels a frame; of its 48 us the blit is about a fifth, the six rim passes (`rimBox`, each
rescanning its box and hashing its breaks) about a sixth, the fourteen capsules an eighth and the
leg clip a fifteenth. The player's is mostly `sampleSpine` (rig.ts), a nearest-segment search per
pixel of its box; round 3 skips segments out of reach, and caching the sheet per pose is next.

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

### 3.5 Failure states (R13, RR1, RR2)

A lost context or a failed bake stops the sim and says so, with a next step, like the no-WebGL2
panel. The causes are `FAIL` in `contracts.ts`; nobody writes its own. Each final panel has its own
next-step line (`ui/shell.ts` `failCopy`; R16: the no-WebGL2 panel and the failed-restore panel
get their own, since reloading cannot add WebGL2). Wiring: `core/game.ts` sets
`Pipeline.onContext` right after `createPipeline`; the shell (`ui/shell.ts`) shows the panel.

| What happens | The game | The player sees |
| --- | --- | --- |
| No WebGL2 | `Shell.fail` before anything is built, with the pipeline's own cause | the failure panel: a plain title ("The picture can't be drawn"), the cause, a next step and Reload (with a busy state). The next step: reloading won't change this; try another browser, or turn on hardware acceleration in this browser's settings and restart the browser |
| The context is lost (`onContext('lost')`) | stops ticking and drawing (`Loop.halted`: no ticks, frames or idle work, so the player cannot drown unseen), `Shell.interrupt(FAIL.LOST)`, starts a 5 s wait | "The picture was lost. Restoring it…" with Reload; the controls are disabled and the pause menu stays shut |
| It comes back within 5 s (`'restored'`) | every texture set is rebuilt from the CPU bakes, one frame is drawn, `Shell.interrupt(null)`, play carries on (the shell reopens the pause menu if the game was paused) | the game, as it was |
| It does not, or the restore throws (`'failed'`) | stops the loop, `Shell.fail(FAIL.RESTORE)` | "The picture couldn't be brought back": "The picture was lost and could not be restored. Reload to carry on." The next step: reloading usually brings it back, and the world starts again from its first tide; if not, close other tabs or apps and reload again |
| A bake step or light solve throws, at boot, in a cut or in a background slice | `console.error`, stops the loop, `Shell.fail(FAIL.BAKE)` once | "A room could not be built. Reload to try again." |
| Anything else throws before the first frame (a shader that will not compile: `warm()` rejects) | `Shell.fail(FAIL.BOOT)` | "The game could not start. Reload to try again." |
| A throw in play that is not a bake | stops the loop, `Shell.fail(FAIL.CRASH)` | "Something went wrong. Reload to carry on." |

`Shell.fail` is final; after it `interrupt` does nothing. `__eb.fault('lose' | 'restore' | 'bake')`
(`Game.fault`) makes each state on demand for the capture tool's stills.

## 4. Light, water and room changes

### 4.1 The art bible's lighting recipe, pass by pass

| Art bible class | Computed | Stored | Used |
| --- | --- | --- | --- |
| **Ambient**, a cool scalar map near 0.13 | `light/lightbake.ts`, at bake: 0.50 plus a bump near the low line and one toward open halls, clipped to 1.3 | `light.r` | composite: the floor under every family, saturation 0.25, hard edge |
| **Grate shaft**, parallel rays, 3 flat steps | `lightbake.ts`, at bake: rays from each `grille` or `slit` prop, leaning by its `lean`, stopped by play-plane solids, dimming down the wall, cut to 0.45, 0.72, 1.0 with a Bayer edge. Rays are marched on the world tile grid, so a shaft that leaves through a south exit lights the room below too. The machine and proud pipes (L2) shadow the wall behind them at bake, also with one offset read: shaft x 0.45 on a wall pixel that the L2 mask shifted by (-3, 5) px covers (`ref3_pumphall.py` stage 5b; an animal's offset there is (-3, 3), `ref1_gallery.py`) | `light.g` | composite: grate family (stone, or ash where `grateIsAsh`), saturation 0.2, cap 0.80. An animal's shadow is one read of the dynamic layer at `shaftShadow`: x 0.5 |
| **Food light**, solved once per emitter group, 5 bands | `lightbake.ts`, at bake, per group: up to 56 emitter pixels of the group's sites picked by hash; for each map texel the sum of `(1 - (d/r)^2)^2 x visibility`, visibility sphere-traced on the room's distance field (16 steps at most); blurred 1 to 3 texels; times `poolMask` | `food`, 12 one-byte maps of 160 x 90, uploaded as 3 RGBA8 textures | composite: `sum(gain[g] x map[g])`, 9 px noise wobble, cut by `POOL_CUTS`; small lamps are taken in with `max`. Food family, saturation 0, cap 0.36. `gain = 0.25 + 0.75 x biomass`. Cut at the line (R15): nothing of it lands under water, and a group's gain is also multiplied by the share of its emitters still in air, so a pool keeps its baked shape and dims and goes out as the water climbs (`eblib.air_share`, `dry_pool`; the engine cuts at the line, the share is round 3's to build) |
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

**R12 and R13 on this table** (round 2). *The organ's light stops at the line:* above water it
lights surfaces above the line and the line itself, never anything below it; under water it lights
no surface at all, only a small unshadowed halo of lit water round the animal (the wet rule's top
two bands, radius `6 + 10 x glow` px), so the flat dark body is seen because it blocks lit water.
*Under the line the wet rule wins:* a swimming player is flat K1 with its sac lit. *What amber
shows:* brick and ashlar take the B ramp; iron (`MARK.IRON`) takes K with B1 or B2 at most; copper
(`GEOM.COPPER`) takes V; limescale (`MARK.SCALE`, which wins over iron) takes S; nothing else leaves
the B ramp. *Far halls and piers never take the organ's light, wet or dry* (R13). The ambient byte
`light.r` is coded x 196, except in a drowned room, where it is x 255 / 1.75; a drowned room takes
the ambient of the reference its header names (`light ref-2` or `ref-6`).

**R15 on this table** (round 2's polish; the references were repainted to it in round 3). *Every
light stops at the line*, for every owner: under water no pool, gut lamp, shaft wash or lamp lands
on any surface, and the surface behind the water carries the ambient floor alone. *Under the line a
light is seen as itself*: an emitter is its own pixels plus a halo of lit water 1 px wide, and a
colony tints only the solid it grows on within 3 px (4.2 item 3). *Far is far*: no far hall takes
any owner's light, wet or dry. Bloom does not spread onto wet pixels. `eblib.py`'s block "every
light stops at the line" (`dry_light`, `air_share`, `dry_pool`, `wet_food`, `wet_draw`) is the
painter side of the same rule.

**Hue ownership** (art bible pillar 3), in the composite, after the four families are known: each
family colours `desat(albedo, s) x colour x I` and is capped at its luminance. The brightest by
luminance owns the pixel. Where the second is within a ratio of 0.8 a one-step Bayer threshold
picks between them. Where the ambient floor is brighter than the winner the owner is `NONE`, with
a hard edge. The owner goes to `meta` and picks the sub-palette: `lutId(region, owner, wet)`.

**The 16 sub-palettes** (`gfx/palette.ts`; membership from art bible section 2 and `eblib.LUT_*`;
round 2 added four more of the palette's own, ids 16 to 19: amber on iron, on copper and on
limescale, and the wet ash grate, so the meta texture's id runs to 19):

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
| the Turnkey and Caisson painters of `ref5_creatures.py` (they move into `eblib.py` when those species are built, R7 as changed by R13) | `species/turnkey.ts` and `species/shutter.ts` (the first round after the motion and ecosystem critics both score 6 or more, R13), `species/caisson.ts` (a round after them) |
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
   No pool reaches under the line (R15; round 1's `food x e^(-d/16)` is gone). Food under water is
   a level found from the emitters themselves (`floraNear`, `eblib.wet_food`): 3 (V3) on any pixel
   an emitter touches, static or drawn, the halo of lit water; 2 (V2) and 1 (V1) at 2 and 3 px, on
   the layer the colony grows on only (wall or machine, never a far layer or a play-plane solid).
   A level shows only where it is at least as bright as the band, and is an exact write.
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
   R15: the tank's own light and the shaft count their depth from the pool's lid once the level
   stands above it (the tank origin, `pipeline.ts`; `eblib.wet_water(lid=)`), so a room flooded
   past its soffit keeps ref-2's bands under the lid; the skin and `S(x)` still die with the real
   depth. A machine whose layer the tank has made ink keeps its drawing (`wetDraw`,
   `eblib.wet_draw`): K1 for grooves, cut lines and a shaded belly, V1 for plate, V2 for ribs,
   rims, flanges and bolt heads, read from albedo and height, never from light. Piers and masonry
   stay ink with faint courses.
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
    room above, through `LightField.line`. The tank's light counts from the lid (item 4), so the far
    bays keep their bands under a dark lid and the machine stands dark against them (ref-7 panel 5).

### 4.3 Where the water is (`water/tide.ts`)

Computed on the world tile grid, so rooms agree at every open edge by construction.

1. **Level.** `Lw(t)` from the clock, in world px. The source is the outfall (`source r32 E` in
   `world.layout`).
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
   0.2 ms [E]) or a door moves. `~` tiles are bodies with a fixed level. R13: a level crossing a
   tile row may cost no more than an ordinary tick, so the fill and its projection are to be cached
   per row or spread over ticks.
5. **Lag.** A room lags only when every one of its links is 6 tiles or narrower: r01, half-life
   10 s. Its level follows `Lw` through its own inlet. While a link between it and a neighbour is
   wet on the neighbour's side and dry on its own, the neighbour spills into it (9 below); once both
   are over the link's floor its level closes on the neighbour's at 12 px/s and then stays locked
   to it. Every other room uses `Lw` exactly; its `lag` header delays the beat's surge and sound in
   that room by that many seconds instead.
6. **Surface.** In the visible room 160 spring columns (tension 0.025, damping 0.025, spread 0.1,
   T §5.2), part of the sim: Floats ride them. Each beat adds a 1 px surge. Elsewhere the surface is
   flat.
7. **Currents.** A flow field at tile resolution, through the openings, scaled by `rate`
   (`water.flow(wx, wy, out)`, px/s). As built (round 2, WD4) the ebb spill down the r31 stairwell
   (about t 180 to 214) is a pair of non-solid movers in `world/movers.ts` that carry what is in
   them (the column, up to 60 px/s down, and the draw over the weir); the swimming player is carried
   by `water.flow` plus any such mover it is in, so the stairwell is one-way while it runs; animals
   feel `water.flow` through `kit/body.ts`, and Floats only lean with the spill.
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
   ahead of the others. A room is 0.2 to 0.4 s of CPU on a phone [E]: under 2 s of wall time at
   the 4 ms a frame of background work R13 allows (3.2 f); all twelve are done inside the first
   minute. Nothing is uploaded on the frame of a cut or the two after it (R13): the cut only shows
   a held set, unless the room was never held (a debug jump), when it waits and uploads and
   `Stats.cut` says so. The
   pipeline keeps five texture sets (the view and up to four neighbours, 5.5 MB); `show` swaps
   which one is bound. CPU bakes of all twelve rooms stay in memory (13 MB).
4. **If the next room is not ready** (a debug jump, or a very fast player): the cut waits inside the
   frame while the bake finishes. The tick sequence is the same either way, so the sim cannot tell.
5. **Animals.** `retarget()` calls `leave()` for bodies now farther than `radius + 48` px from the
   new room and `enter()` for records within `radius + 16` px. A record entering is placed at its
   node or along its route by elapsed time, never in open view of the player's exit (T §4.5).
   Before the first frame the cosmetic step runs 20 times so tails and legs are settled, and the
   surface springs start flat at the level.
6. **Doors.** When a door opens or shuts, the grid's `version` rises; the water refills and nav
   drops that room's fields. As built (round 2) the room is not baked again: every bake is made on
   `world.bakeView`, the grid with every door open and frozen (`core/sim.ts`), so a bake is a pure
   function of the world data and the seed, and `world/movers.ts` draws every door per frame, shut
   or open, swinging or still (a shut door is drawn as the bake drew iron).

### 4.5 What keeps neighbouring rooms continuous

- **Collision:** one grid. An exit is the same tiles seen from both sides.
- **Masonry:** every painter takes noise, brick courses and the hatch phase from world pixels.
  Bricks are 10 x 5 and rooms 320 x 180, so courses meet; the hatch is `(wx + wy) % 8`; the Bayer
  and ripple matrices repeat every 4 and 8 px, which divide both room sizes.
- **Architecture that crosses an edge** (WORLD.md 1.6): the prop is declared in both rooms and its
  painter draws in world coordinates, clipped to the room. Validator rule: a prop with `to=` or
  `from=` a side has a partner of the same kind in that neighbour, meeting it on the same rows or
  columns. **A seam is drawn once** (R13, round 2): a prop whose halves could differ is a `span` in
  `world.layout`, written once in world tiles; the parser copies it into every room it touches, and
  its painter works out its shape from the whole box and takes every phase, course and centre line
  from world pixels (`WORLD.md` 4.5.8). The east arch of r11 and r21 and its far hall are spans.
- **Tide marks:** the crust and stain are world heights, so they run through.
- **Water:** 4.3.
- **Food light:** bleed groups. The open border pixels of each side with an exit are an emitter
  group of their own, solved like any pool. Its gain is the neighbour's pool gains times `weights`:
  for each neighbour pool, `(1 - (d/80)^2)^2` of the distance in px from the pool's centre to the
  middle of the opening, zero where the tile line of sight is blocked. A grazed-out neighbour stops
  leaking light through the arch.
- **Grate light:** shafts are marched on the world grid and cross edges, but only through open
  exits. No light prop sits on an exit tile (R13): the room above owns the opening, and `fall=`
  says how far down its shaft goes (`light/lightbake.ts` `shaftSources(world)`: one source per
  light prop on the map, with the room that owns it). A shaft is drawn in the light kind of the
  room it is seen in (`RoomBake.grateIsAsh` stays one flag per room).
- **No bake depends on another room's bake.** A room's terrain bake and light solve are a pure
  function of the world data and the seed (every door open, 4.4 item 6), so rooms can be baked in
  any order.
- **Animals:** bodies live in world pixels and may straddle an edge (the Shutter is 200 px long);
  they are drawn clipped. A hunter that loses the player through an exit follows after its travel
  time.
- **The check:** `capture.mjs stills` also writes `map-low.png` and `map-high.png`, the twelve
  stills laid out 4 x 3. A seam shows there at a glance.

Validator rules the engine adds to WORLD.md 4.3: (E1) one surface per column at 12 tide levels;
(E2) the line rows the water model gives at `Lw` low and high equal the room's `tide` header; (E3)
cross-edge props have partners; (E4) every `machine` prop names a registered painter; (E5) at most
12 light groups and 64 sites per room; (E6) every home mark is on a tile legal for that body type
at some tide step, and (round 2) the Lintels' roost on a floor dry at every tide step. Round 2 also
made rule 8 fail a light prop on an exit tile (R13), and rule 9's walk test take its body sizes
and moves from `PLAYER_BODY` and `PLAYER_MOVE` (`WORLD.md` 4.5.8).

### 4.6 The back plane (R2)

Collision is tiles only. Machines (L2) and the back wall (L1) never collide, but they are surfaces
for flora and Studs.

- **Substrate.** The terrain bake keeps a per-pixel class: none (an opening or far hall), brick,
  iron, copper. It is already in the bake's layers: `geom.a`'s layer is `FAR` (none), `WALL` (brick)
  or `MACHINE`, where machine painters write iron or copper wherever they draw plate or pipe
  through the `bake/materials.ts` helpers (2.2). The layer alone does not tell iron from copper;
  `GEOM.COPPER` (round 1, 9.2 item 6) marks copper, and since round 2 `MARK.IRON` and `MARK.SCALE`
mark iron and limescale for the organ's ramp (R12, "what amber shows"). This class is the rule for flora and Studs; the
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
   biomass everywhere else. **Animals sense the light the screen shows, in Node as well** (R13,
   round 2): the bake is pure CPU code, so `Sim.bakery` (`core/bakery.ts`) holds every room's bake
   in Node and in the browser alike, and `Sim.attachView()` bakes, attaches and pins the visible
   room before any tick (`Sim.tick` and `Sim.skipTo` call it first; `core/game.ts` calls it in every
   cut). The Node tools (soak, events, determinism, the critics' probes) therefore read the same
   light as the browser, and the browser never ticks a room whose bake is not attached: a cut waits
   for it. Coarse light is for unwatched rooms only. `eco.sproutsLit` is called only by
   `attachView`, so a seeded colony starts to count on the same tick in Node and in the browser.
   The determinism capture walks through at least three rooms with animals.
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

Becoming real: counts become individuals seeded by `hash(world seed, room, node, k)`, with reserves
spread round the mean, spread over their species' own places, never stacked on one node (R13;
`eco/population.ts` decides where, then calls the species' `enter()`, which may snap a few px to
legal ground but never to the node's anchor): Studs on dry back-plane tiles two tiles apart or more,
Floats along their pool's line `RAFT.SPACING` apart and at most `poolCap` of them, a Lintel at its
node. A count that arrives while the room is on screen becomes a body at the exit it came through,
or at the next cut. Grazing Studs stamp the disc they sit in. Becoming abstract: individuals are
counted back to their nearest node and their mean reserve stored; a record snaps to its nearest
node and stores the distance as its timer. A third hunter bound for a room that already has two
real ones waits at the exit node (CREATURES.md 4.1); a Lintel bound for a room that already shows
one waits at the link (R13: a room never shows two Lintels; `eco.shows`). R16 relaxes this for a
Lintel passing on its route (no room holds two standing, but one may walk through a watched room);
the engine does not do that yet (`CREATURES.md` 2.4). A record in the visible
room that is not shown is still stepped with `abstractStep`.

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
- **As built (round 2, PF7; R13 "death does not freeze the picture").** The skip runs coarse
  (unwatched rules for every room) and is spread over the 2 s hold: on the death tick the sim sets
  its target to the next low slack, and while the player is dead each `tick()` runs a share of the
  remaining world ticks coarsely (no player, no real bodies, events of the gap dropped), so
  `Sim.skipLeft` is 0 when the hold ends and `revive()` wakes the player. `core/game.ts` holds the
  picture while `skipLeft` is above 0 and fills `Stats.skip` (`ticks`, `frames`, `maxFrameMs`); no
  frame of it may be over budget. `Sim.skipTo(tick)` still runs a whole skip at once, for tools.
  The water's coarse forms are `water.step(-1)` (no visible room) and `WorldWater.stepCoarse(ticks)`.
  The soak's idle player cannot die (R13): it rests curled in a den in god mode, so 20 tides are 20
  real tides and none of them runs through `skipTo`.
- **Saving** (designed; not built: it waits until the fix rounds end, `STATUS.md`, so today a reload
  or a failure panel's Reload starts the world again from its first tide; `core/sim.ts` has
  `save()` and `load()`, and nothing writes them to storage yet. The design: `core/game.ts`,
  `localStorage` under `ebblight:`). Saved when the player curls
  up in a den and when the tab is hidden: `SaveState` holds the wake den, reserve, glow, the clock
  (`tick`, `clockOffset`), the doors (the flap), `secrets` (one bit per secret found), and the
  population summary (`biomass`, `creatures`, `census`, `worldRng`). Restart in the pause menu
  clears it, behind `setBusy`.

## 6. Debug and capture tools

### 6.1 `window.__eb`

Present with `#/ebblight?debug=1` or in a dev build; the interface is `EbDebug` in `contracts.ts`
section 14, installed by `debug/api.ts` `install(game, signal)`, which follows mount's signal. With
`&capture=1` the loop starts frozen, so a script owns every tick; with `&bench=N` the HUD runs the
bench in the busiest room.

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
| Timing | `await bench(600, 'mid-flood')` (round 2: the state's name is copied into the result; 3.3) |
| State | `hash()`, `stats()`, `meta()`, `tick()`, `rooms()` (id, name, baked, solved) |
| Time scale | `timeScale(k)` |
| Debug order (round 2, RR3) | `order(id, { goalX?, strike?, hold? })`, `order(id, null)`: through `Sim.order` to `CreatureStore.order`, read in `sense()`; null in play, not hashed |
| Failure stills (round 2, RR1) | `fault('lose')`, `fault('restore')`, `fault('bake')` (3.5); a lose with no restore gives the failed-restore panel after 5 s |
| Caps and stats window (round 2, PF3) | `caps(room)`: a room's caps as the sim keeps them; `resetStats()`: `Game.resetStats`, the bench's start |
| Attached bake (round 2, PF1) | `attached()`: the room index whose bake the sim's light reads (-1 none) |

`debug/api.ts` also offers calls beyond `EbDebug` (its `EbDebugExtra`; debug tooling only, used
by the capture script and the critics' probes):

| Call | What it returns or does |
| --- | --- |
| `snapshotOverlay(scale)` | the final picture with the overlay marks over it |
| `tideState()` | seconds into the cycle, phase, level, cycle, pinned, knocked |
| `seedOf()` | the seed the present world was built from |
| `playerState()` | alive, curled, wake den, reserve, glow, room, dead ticks, god mode |
| `fallCount(room?)` | light-falls still leaking in a room |
| `ecoLog()` | the ecosystem's log lines (deaths, light-falls, sprouts, moves), drained |
| `biteAt(wx, wy, r?)` | eats once at that point, as a held Eat bite would; what `Ecology.bite` reports |
| `flicker(...)`, `bench(...)` | the contract's results with extra detail (`FlickerFull`, `BenchFull`) |
| `water()` (round 2) | the visible room's water as the tide model holds it, and the capture's water mask |
| `tiles(room)` (round 2) | a room's tiles as the player collides with them, and its links |
| `lineY()` (round 2) | the visible room's line row per column |
| `senses()` (round 2, EB6) | what every real animal in view last sensed (`SimEnv.trace`) and what it is doing |
| `census()` (round 2, EB6) | the unwatched world per room: real bodies, records and counts by species, and every nav node |
| `principles(o)` (round 2, R14) | one creature's principles sheet (`MOTION.md` 7), with an optional input script |
| `principlesPoses(o)` (round 2 polish) | stills of the named key-pose ticks and the rest pose of the sheet just made (`{ ticks, labels?, rest, clear? }`), for the key-pose rows beside ref-5 |
| `sheet(o)` (round 2) | the sheet with a minimum crop |
| `events()` (round 2) | this tick's events as plain objects |
| `sites(room)` (round 2) | a room's growth sites (tiles, kind, biomass) |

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
| `compare --room r11 --tide low --ref ref-1-gallery-lowtide` | Still beside its reference at 4x, both measured. The compare is for look only (R1): a layout difference is never a fault. Pairs (`scenarios.json` compares): ref-1 r11 low; ref-2 r12 at flood (t 80.5 of cycle 1, the line 2 px over the volute's lid, as ref-2 paints it, R15); ref-3 r20; ref-4 r00, the den room, at high tide, measured over the whole frame on the den row (R15, R16: D2 in r21 and D3 in r30 are dens inside larger rooms, judged by eye beside ref-4 and by who owns their pixels, and are not a measured compare); ref-6 r02 low | `compare-<room>.png`, both rubric tables |
| `timelapse --room r11 [--heights 5]` | The tide strip (R3): one room at five tide heights, the same five as the painted strip of assignment R, from low to high; and a tide time-lapse of one cycle for the critics (R9) | `strip-<room>.png`, `timelapse-<room>.png` |
| `rubric DIR` | `measure.py`: palette only, 36 colours, value table, emitter share, carmine budget, E runs, the line checks, using `meta.lineY` and the masks | PASS or FAIL per check per still |
| `determinism [--ticks 3600]` | Two fresh pages, same seed and script: hashes every 600 ticks and the final PNG bytes must match | exit code |
| `phone` | Full-page screenshots at 390 x 844 and 844 x 390; runs the target audit of DESIGN.md section 11 | two PNGs, a list of small targets |
| `all --name round-1` | Room validation, stills (final and lights off), maps, the compares (ref-1, ref-2, ref-3, ref-4 with r00, ref-6), the tide strip and time-lapse, flicker in the four key rooms, sheets for the player and every species present (the Lintel walking, the leaf dropping as one plate), bench, rubric, determinism, and the soak run's event log (R9) | the round's capture set |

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

This is the record of round 1's assignments. Round 2's lanes are in `STATUS.md` and its seams in
`rounds/round-2-interfaces.md`; where a line below and those differ, they win.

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
   list), `world/world.layout`, `world/rooms/r11.room`, `r02.room`, `r20.room`, `r00.room`,
   `tools/ecosystem-world/lib/ts-loader.mjs`, `tools/ecosystem-world/validate-rooms.mjs`.
   Delivers: the format of WORLD.md section 4 with the additions of WORLD.md 4.5 (R5e: marks `t`
   and `c`, `prop drain`, `prop pocket`, the `weights` header line, `source` and the start second in
   `world.layout`; this assignment owns the exact syntax and writes it into WORLD.md 4.5 as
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
    **As built after round 2 (R13, "R8 is an outcome")**, replacing the 132 px rule above: compact
    88 px gutters with one column of controls apply under 700 px wide, and also wherever they give
    a bigger whole-scale picture (844 x 390 with a notch, tablets); every target stays 40 px or more
    and Pause grows to 48 px on coarse pointers; fine pointers put Pause under the picture when the
    gutters are too narrow for it. The "turn the phone" line shows only when turning would give a
    bigger picture. On desktop the key list sits in the gutter only when it fits beside the largest
    whole scale, else in the pause menu's Controls (the `ebblight:ui` key stores whether Controls is
    open). The glow read-out is a gauge strip along the rocker's inner edge, neither face filled.
    Escape closes the innermost thing first. Lost context and failed bake: 3.5.
    Depends on: contracts 9, 13. Check: DESIGN.md section 11, at 390 x 844 and 844 x 390.

12. **Debug API and capture tools.**
    Files: `debug/*`, `tools/ecosystem-world/capture.mjs`, `lib/browser.mjs`, `measure.py`,
    `scenarios.json`.
    Delivers: all of section 6. Scenarios copy the references' player tile, glow and tide (R1):
    ref-1 is r11 at low tide, glow 1; ref-3 is r20, glow 1; ref-2 is r12 at flood (tide second 84),
    glow 0.55 (r02 at flood until 14 lands); ref-4 is den D2 in r21 at high tide (r00 until 14
    lands; superseded by R15 and R16: ref-4 is compared with r00); ref-6 is r02 at low tide (once assignment R locks it). The compares are for look only.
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
  `weights` header line; in `world.layout`, `source r32 E` and a start second on the `tide` line.
  Paths: `src/prototypes/ebblight/world/world.layout` and `world/rooms/rCR.room`. Resolved: RULINGS R5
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
(2.3). All six were applied in round 1 (2.4).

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
