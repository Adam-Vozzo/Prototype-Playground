# Round 2 interfaces: the seams between builders

Written by the architect's pass from `src/prototypes/ebblight/contracts.ts`, which is the truth if the two differ. Every name
below exists in the tree now, as a thin version or a stub that keeps round 1's behaviour (the soak, seed 1, 20 tides, ends on
hash `07079fb9` before and after the pass). "Implements": you write the body in your own files. "Calls": you use the name and
never reach past it. `contracts.ts` changes only between waves: if a name is wrong or missing, leave `// CONTRACT:` in your
own file, work round it and report it. Lanes are `STATUS.md`'s.

## 1. Rules for every builder (RR3)

- **Imports.** Across owners a file imports only `contracts.ts`, `core/rng.ts`, `core/shapes.ts` and `kit/*` (machine painters
  also `bake/materials.ts`). Type-only imports count. `index.ts`, `core/sim.ts`, `core/game.ts` and `core/bakery.ts` wire
  factories together and are exempt. `node tools/ecosystem-world/lint-sim.mjs` now fails on any other import, on a file with
  no owner, and on `globalThis` or `window` in a Node-marked file. A new sim file outside `species/`, `kit/` and
  `bake/machines/` is not Node-checked until the lead lists it: report it.
- **Species** reach the world only through `SimEnv`: what they imported from `eco/` and `bake/` is on `Nav` and `Ecology`.
- **Debug orders.** `__eb.order(id, { goalX?, strike?, hold? } | null)` calls `Sim.order`, which sets
  `CreatureStore.order[id]` (`CreatureOrder`). A species reads `env.store.order[i]` in `sense()` and nowhere else. It is null
  in play, not hashed, cleared by `spawn`. Lane T uses `__eb.order` in every script: `window.__ebLintel` is gone.
- **Files with no lane.** `core/bakery.ts` is lane G's. `contracts.ts`, `lint-sim.mjs` and `world/FORMAT.md` (the round's
  room-file syntax, which lane D folds into `WORLD.md` 4.5) are the lead's.

## 2. The Lintel's tide (EB1, R13)

Marks, by lane B (B4): `l` is a lair (`home-lintel`), `r` is the roost (`roost-lintel`, new). Add `l` in r01 and r21 (r11, r02
and r12 keep theirs) and one `r` in r30 at the drum frames, each on an open tile with solid or `=` below. Give r11, r21 and
r31 ground a wader may stand on at every tide step of the route r11, r21, r31's stair, r30. Add `r` to validator rules 7 and
E6. Lane E (E1) implements the calls below in `eco/nav.ts`. The lists are real today; round 1's tile rules give no route past
r21. E1's target, printed as a table in its report: from each middle-row lair the cost to the roost is finite from the knock's
tide step until the water closes the route, and finite back on the ebb.

| Call | Meaning |
| --- | --- |
| `nav.lairs(SPECIES.LINTEL)` | the `l` nodes, ascending ids (`nav.table.home[node]`, kind `'home'`) |
| `nav.roosts(SPECIES.LINTEL)` | the `r` nodes (`nav.table.roost[node]`, kind `'roost'`); a roost is not a home |
| `nav.cost(a, b, BODY.WADER, step6)` | seconds along the whole route, `Infinity` if there is none. Wader speed is 12 px/s (R12) |
| `nav.nextHop(a, b, BODY.WADER, step6)` | the next node on that route, -1 none |

1. **One Lintel per lair.** `store.home[i]` is a Lintel's lair node. `eco/director.ts` (E1) stocks and releases only at a lair
   that no living Lintel has as home, spreads over the lairs before it weighs prey, uses a lair with no route to the roost
   last, and mixes the count into the seed.
2. **One Lintel body per room.** `eco.shows(room, SPECIES.LINTEL, i)`: a living real Lintel other than `i` is in that room.
   - `eco/population.ts` (E1): `retarget` never calls `enter()` for a Lintel where `shows` is true. At a cut the record with
     the lowest index in the room is the one shown. A record in the visible room that is not shown is still stepped with
     `abstractStep` (today it is frozen).
   - `species/lintel.ts` (S1): `abstractStep` never moves a record's node into `env.view.room` while `eco.shows(env.view.room,
     SPECIES.LINTEL, i)`. It holds on the exit node on its own side: it waits at the link. Unwatched rooms may hold several
     records (all roost in r30).
3. **The tide** (S1). While `env.clock.tide.knocked` is true and the phase is not `PHASE.EBB`, the goal is
   `nav.roosts(SPECIES.LINTEL)[0]`; at any other time it is `store.home[i]`. Where the cost to the roost is `Infinity` the
   animal keeps round 1's retreat (`nav.highestNode`). Bodies and records use the same goal and `nextHop`.

## 3. The Float's tide (EB2, R12, R13)

`RAFT = { SPACING: 26, POOL_PX: 30, MIN: 3, REACH: 120, WAVE_S: 0.3 }`; nobody keeps a copy. Lane E (E1) implements in
`eco/nav.ts` and `eco/growth.ts`; thin versions exist. A `step6` argument is exact for `nav.step`; for a tide step this run
has not reached yet nav answers from an estimate.

| Call | Meaning |
| --- | --- |
| `nav.poolWidth(node, step6)` | px of open line through the node's `BODY.LINE` anchor at that tide step; 0 when dry, with no anchor, or with the line above the frame |
| `nav.poolCap(node, step6)` | `floor(poolWidth / RAFT.POOL_PX)`: the Floats that pool shows at once |
| `nav.floatCap(room, step6)` | `poolCap` summed over the room's distinct pools |
| `nav.carry(node, step6)` | where the tide takes Floats that cannot stay on `node`: the nearest node on open line with room for them, in this room or through a link wet on both sides (S and N exits both ways); -1 none |
| `eco.raftAt(env, wx, wy)` | Floats, bodies and counts, within `RAFT.REACH` px of `wx` on the line over that point. `RAFT.MIN` or more is a raft |
| `eco.moveCount(from, to, SPECIES.FLOAT, k)` | k counted Floats and their share of reserve, node to node |

- Lane S (S2) calls them in `species/float.ts`, with one rule for bodies and for counts. Spawning needs a raft: `raftAt` of
  `RAFT.MIN` or more.
- `abstractCount` (S2): a node holding more than `poolCap(node, nav.step)` sends the surplus to `carry(node, nav.step)` with
  `moveCount`; a node whose `poolWidth` is 0 sends all of them. With `carry` -1 they stay and round 1's stranded rule applies.
  Log a move across a room edge with `eco.log.push`. It must be right when called for the visible room: it steps counts only.
- Bodies (S2) keep `RAFT.SPACING` px between centres. On the knock the guts go dark one after another along the raft,
  `RAFT.WAVE_S` apart, and the Floats drift to the deepest water of their pool.
- `eco/population.ts` (E1): at a cut it makes at most `poolCap` bodies for a pool, `RAFT.SPACING` apart along its line, and
  leaves the rest as counts on the node; it runs `abstractCount` for the visible room's slot too. `eco/abstract.ts`'s
  `floatStep`, `studStep` and record step do not run for a species that has a def (all three have): shared rules go behind
  `Nav` and `Ecology`, not there.

## 4. Light through an exit (WD5, R13)

- **The prop argument** is `fall=<px>` on a `grille`, or on a `slit` that has `light=`: the shaft's darkest step ends that
  many px below the prop's top row, in whatever room that is. Without it the fall is the reference painter's.
- **The bake entry** is `shaftSources(world)` in `light/lightbake.ts`: one `ShaftSource` for every light prop on the map, with
  `fallA`, `fallB` (from `fallOf(prop, ash)`) and `room` (the owner). Shafts are traced over world tiles, so a shaft already
  passes any open exit under it; the light field's coarse estimate uses the same list. On a copy, r31's slit with `fall=335`
  lit r32 down to its line (row 5 without it).
- Lane B (B4) writes the rooms. No `grille` and no lit `slit` covers an exit tile (today r31's `slit 30 0 14 1`, r21's `slit
  10 0 3 1` and r12's `slit 37 0 6 1` do). The room above owns the opening: r30 for r31 and r32, r20 for r21, r11 for r12,
  each with `fall=` counted from its own top row to the low line it must reach (r30 row 0 to r32's line is 2 x 180 + 155 = 515
  px). Add the validator rule: a light prop on an exit tile is an error.
- Lane P (P1) owns how the arriving shaft looks. `RoomBake.grateIsAsh` stays one flag per room: a shaft is drawn in the light
  kind of the room it is seen in. No per-shaft colour in the G-buffer.

## 5. A seam is drawn once (WD3, R13)

- `world.layout` takes `span <id> <kind> <layer> <wx> <wy> <w> <h> [key=value ...]`: a prop in WORLD tiles (`SpanDef`,
  `WorldDef.spans`). The parser copies it into `RoomDef.props` of every room its box touches, in that room's tiles, with
  `args.span = id`; a `vp=` argument moves with it. In a copy `x` or `y` may be negative and `x + w` may pass `COLS`.
- Lane B (B4): write the east arch of r11 and r21 as one span and delete the two halves from the room files; do the same for
  any pipe or main whose halves differ. A painter that can be a span works out its shape from the whole box, clips to the
  room, and takes every phase, course and centre line from world pixels (`ctx.ox + x`, `ctx.oy + y`). The validator's "leaves
  the room" rule already skips a copy. Not for `door`, `drain` or `pocket`.

## 6. The player's bodies (WD2, R13)

`PLAYER_BODY` (`RUN_W` 14, `RUN_H` 6, `LOW_H` 5, `CLIMB_W` 5, `CLIMB_H` 14, `UPRIGHT_W` 6, `UPRIGHT_H` 14, `SHAFT_W` 10 px)
and `PLAYER_MOVE` (`GRAV`, `JUMP_V`, `AIR`, `CLIMB_UP`, `GRIP_S`, `LEAP`) are in `contracts.ts`. `player/player.ts` moves with
them and `world/validate.ts` derives `WALK` from them (2, 2, 4 and 10 tiles, as in round 1).

- Lane Y (Y2): swimming or climbing in a vertical passage `SHAFT_W` px wide or less, the box is `UPRIGHT_W` wide and up to
  `UPRIGHT_H` tall. S1's 10 px throat opens; a 5 px passage does not.
- Lane B (B4): the walk test passes a vertical water or climb passage two tiles wide and fails one tile, and takes every size
  and move from these constants.
- Neither file writes one of these numbers as a literal.

## 7. Movers (WD4)

- **Who steps.** `core/sim.ts`, tick step 2, calls `sim.movers.step(env)` once a tick, before the water, and calls
  `water.refill()` when `world.version` moved (wired). Nothing else changes a door in play.
- **Lane M implements** `createMovers(world): Movers` in `world/movers.ts`. `step(env)` runs every `Mover.update(env.clock)`,
  then the door rules. Door ids are in `world.doors`; a door's arguments are on its `door` prop in
  `world.def.rooms[..].props`.
  - `timed=clack` (r22's `clack22`; already in the room file): open while `env.clock.tide.knocked` is false, else shut.
  - `opens-from=<side>` (r22's `flap22`): opens on a `{ kind: 'push', id, from }` event in `env.events.now` whose `from` is
    that side, and never shuts again (`SaveState.doors`).
  - When the wanted state differs: `world.setDoor(id, open)`, then `env.events.emit({ kind: 'door', id, open })`.
- **The push.** `player/player.ts` emits `'push'` on a tick the player presses into a shut door tile (lane M edits there).
  `world.doorAt(tx, ty)` gives the id; `from` is the side of the door the player is on (`'S'` under the flap). Events of tick
  N are in `events.now` in tick N + 1.
- **The current** is `env.water.flow(wx, wy, out)`, px/s (`water/tide.ts`, lane P: keep its sign and units). Animals feel it
  through `kit/body.ts` already. Lane M adds it to the swimming player.
- Rungs in the open flap (x 39) are lane M's, in `world/grid.ts`.

## 8. Lost context and failed bake (RR1)

| Name | Implements | Calls |
| --- | --- | --- |
| `Pipeline.onContext(state, detail?)`, `state`: `'lost'`, `'restored'`, `'failed'` | lane P (wired in `gfx/pipeline.ts`) | lane G sets it right after `createPipeline` |
| `Shell.interrupt(message \| null)` | lane U (`ui/shell.ts`; a stub that does nothing today) | lane G |
| `Shell.fail(message)` | exists | lane G |
| `FAIL.LOST`, `FAIL.RESTORE`, `FAIL.BAKE`, `FAIL.BOOT` | the texts, in `contracts.ts` | lane G; nobody writes its own |
| `Game.fault(kind)`, `__eb.fault(kind)`, `kind`: `'lose'`, `'restore'`, `'bake'` | wired in `core/game.ts`; lane G keeps it working | lane T (T2), for the stills of a lost context and a failed bake |

- Lane G, in `core/game.ts`, on `'lost'`: stop ticking and drawing, `shell.interrupt(FAIL.LOST)`, start a 5 s wait.
- On `'restored'`: hold and show the rooms again, draw one frame, `shell.interrupt(null)`, carry on.
- On `'failed'`, or with no `'restored'` within 5 s: stop the loop, `shell.fail(FAIL.RESTORE)`.
- A bake step or light solve that throws, at boot, in a cut or in a background slice: `console.error` it, stop the loop,
  `shell.fail(FAIL.BAKE)` once. Anything else thrown before the first frame: `shell.fail(FAIL.BOOT)`.
- Lane U: `interrupt(text)` shows the failure panel with that line and Reload, disables the controls and keeps the pause menu
  shut; `interrupt(null)` gives play back; after `fail()` it does nothing. Nobody changes `game.dispose`, the signal wiring,
  `pipeline.dispose` or the no-WebGL2 panel.

## 9. One light for the sim, in Node and in the browser (PF1, R13)

- `Sim.bakery: Bakery` (`core/bakery.ts`, CPU only, runs in Node) holds every room's bake: `step(room)` (one generator step),
  `ensure(room)` (to the end), `bakeOf(room)`, `stampBite(room, x, y, r)`, `pin(room)`.
- `Sim.attachView()` makes sure the visible room is baked, attaches its bake to the light field and pins it.
  `LightField.attached` is the room attached, -1 for none. Nothing else calls `LightField.attach` or makes a baker.
- **The rule: a room is never ticked before its bake is attached.** `Sim.tick` and `Sim.skipTo` call `attachView()` first when
  `VIEW_BAKE` in `core/sim.ts` is true. It is `false` now, so that the pass moved no hash.
- **Lane E (E1): set `VIEW_BAKE = true` as your first edit**, and record the soak before and after. On the architect's tree
  the soak passes both ways and ends on `07079fb9` off, `068e3db5` on. Browser hashes do not move: `core/game.ts` already
  calls `sim.attachView()` in every cut. With it on, Node and the browser gave the same 12 hashes through r00, 1,800 ticks in
  r11 with 14 to 22 animals in view, and a cut into r21; off, they split inside 300 ticks. If a later builder finds it still
  false: M turns it on, the others report it first in `contractRequests`.
- Lane G: a cut waits for the bake (it does, through `attachView`); background slices call `sim.bakery.step(room)`, 2 ms a
  step at most, 4 ms a frame once play has started. Lane P (P2): `light/lightfield.ts` reads the attached bake for the
  attached room and the coarse estimate for every other. Lane T (T2) and `soak.mjs`: Node tools need nothing new.

## 10. A sprouted colony (EB8, R13)

- Lane E (E1), `eco/growth.ts`: one colony per tile (a second light-fall on a tile feeds the one there); at most `SPROUT.MAX`
  (5) a room; the k-th sprout of a room has `group = SPROUT.FIRST_GROUP + k` (7 to 11) and is appended to `eco.sites(room)`
  after the room file's sites, which keep their order. Today a sprout still joins a pool's group.
- Lane E (E1): `eco.roomBiomass(room)`, the figure R6 is judged on, counts the room file's sites, and a sprout only after
  `eco.sproutsLit(room)` has been called since it was seeded. `eco.sproutBiomass(room)` reports sprouts apart; the soak prints
  both. Only `Sim.attachView` calls `sproutsLit`, at a cut, so it lands on the same tick in Node and in the browser. The
  ecology never reads a bake. `eco.groupGain` must fill the sprout groups too (0.25 + 0.75 x biomass; 1 today).
- Lane B (B4): `Baker.sprout(room, bake, site)` paints the colony into `bake.mark` on `bake.substrate` as a baked colony of
  its kind, appends it to `bake.sites`, sets `bake.groups[site.group]` to an unsolved `'sprout'` group and `DIRTY.MARK`; false
  when nothing can grow there. A stub that returns false today.
- Lane P: `LightBaker.resolve(room, bake, group)` exists; make it right for a `'sprout'` group (`poolParams`, and groups 8 to
  11, which have no bit in the 8-bit pool mask).
- `core/bakery.ts` (wired) applies every sprout of `eco.sites(room)` that a finished bake lacks, except in the pinned room,
  whose bake changes only at the next cut. Lane G patches a held room after a background step changed it.

## 11. Bench numbers, shader warm-up, the death skip (PF3, PF5, PF7, PF8)

`Stats` gained the fields below; all are zero or null today. Lane G fills them in `core/game.ts`.

| Field | Meaning |
| --- | --- |
| `frames.cpu`, `frames.background`, `frames.uploadBytes` | `Series { n, median, p95, p99, max, over3x }`, one figure per rendered frame since `Game.resetStats()` (the last 1,200 frames). `cpu`: ticks, cosmetic steps, draw, upload and render, ms. `background`: bake slices and holds after the frame, ms. `uploadBytes`: bytes |
| `heap` | `{ bytesPerFrame, gcDrops, exact }` from `performance.memory`; null without it |
| `cut` | the last cut: `{ tick, from, to, cpuMs, waitMs, uploadBytes, uploadsNext2 }` (R13: both upload figures 0) |
| `boot` | `{ totalMs, compileMs, warmMs, longestTaskMs }` |
| `skip` | the last death skip: `{ ticks, frames, maxFrameMs }` |

- Lane P (P2), `gfx/pipeline.ts`: `uploadBytes`, a running total of texture bytes sent by `hold`, `patch` and `frame` (0
  today), and `warm()`, which resolves when every program has linked (polled with `KHR_parallel_shader_compile` where present)
  and one warm-up frame was forced with a 1 x 1 read, and rejects with the compile error (it resolves at once today). A new
  parameter of `createPipeline` must be optional.
- Lane G: `await pipeline.warm()` behind the status line; a rejection is `shell.fail(FAIL.BOOT)`. `ms.upload` includes the
  pipeline's own upload and `counts.particles` is the real count.
- Lane E (E2), `core/sim.ts`: `Sim.skipLeft` is the world ticks the death skip still has to run (always 0 today: the skip runs
  in one tick). Spread it over the 2 s hold: while `deadTicks > 0` each `tick()` runs a share coarsely (unwatched rules for
  every room, no player, no real bodies, no events), so `skipLeft` is 0 when the hold ends. `Sim.skipTo` stays for tools. Lane
  G holds the picture while `sim.skipLeft > 0` and fills `Stats.skip`.
- Lane T (T2): `__eb.bench(frames, state)` returns `BenchResult` with `state`, `tide`, `series`, `heap`, `cut`, `boot` and
  `skip` copied from `Game.stats()` (wired in `debug/capture.ts`). Run it in R13's three states.

## 12. Debug data for captures (EB6)

- `env.trace: SenseTrace`, one slot per creature index: `on`, `tick`, `range`, `axisX`, `axisY`, `coneCos`, `seen`, `seenA`,
  `heard`, `heardX`, `heardY`, `felt`, and `note(i, tick)`.
  - Lane S writes it at the end of each `sense()`: `if (env.trace.on) { env.trace.note(i, env.tick); ... }`. Lintel: the cone,
    `seen`, `seenA`, `heard*`. Float and Stud: `felt`, `heard*`. The sim never reads it; writing it draws no random number.
  - Lane T (T1): `__eb.overlay({ senses })` sets `game.sim.env.trace.on`; `debug/overlay.ts` draws the cone, a line to `seen`,
    the heard point and `felt` for slots whose `tick` is recent.
- The unwatched world: `env.eco.counts[node * SPECIES_COUNT + species]` and `env.eco.reserves`, `env.nav.nodes[node]`,
  `env.nav.table.byRoom[room]`, and records (`store.real[i] === 0`) at `store.node[i]`. `env.eco.log.drain(out)` is the event
  log (`__eb.ecoLog()`). `debug/*` imports nothing from `eco/`, `species/` or `core/`: all of this hangs off `Game`.

## 13. Smaller seams

- **What amber shows (AD2, R12).** The material the organ's ramp is chosen by, per pixel: `GEOM.COPPER` in `geom.a` (copper,
  V); `MARK.SCALE` in `mark.a` (limescale, S; it wins over iron); `MARK.IRON` in `mark.a` (iron, K with B1 or B2 at most);
  anything else is brick or ashlar (the B ramp). The bake writes all three today (`bake/bake.ts`'s last pass, the crust in
  `bake/tidechart.ts`); nothing reads the two new bits yet. Lane P reads them in the shaders; lane B flags any other limescale
  it paints. `LUT_COUNT` stays 16: more sub-palettes are `gfx/palette.ts`'s own.
- **Hearing loses nothing (EB7, R13).** `kit/senses.ts` has `makeEar()` and `listen(env, i, range, ear)`. Call `listen` from
  `update()` every tick; `sense()` reads `ear.loud`, `ear.x`, `ear.y`, then sets `ear.loud = 0`. Lane S uses it in all three
  species (the `Ear` lives in `store.sim[i]`); lane E (E2) may change its inside only.
- **Counts and bodies (EB5, CM7, R13).** `eco/population.ts` (E1) decides where a count becomes a body: it sets `store.x`,
  `store.y`, `store.node` and `store.home`, then calls the species' `enter(i, env)`. `enter` (lane S) builds the body where it
  is put; it may snap a few px to legal ground, never to the node's anchor. Studs go on dry back-plane tiles two tiles apart
  or more, Floats along their pool's line, a Lintel at its node. A count that arrives while the room is on screen becomes a
  body at the exit it came through, or at the next cut.
- **The knock for the unwatched (EB4, R13)** is `species/stud.ts` `abstractCount` (S2): the nearest dry node of a Stud's own
  range, one or two to a node, through `nav.local`, `nav.depthAt`, `nav.legalTile`, `nav.table.site`. Lane E keeps no copy.
- **`env.clock.tide.knocked`** (new): false from low slack's start to the first thud, then true; right while pinned.
- **Motion (R14).** `kit/motion.ts` (the motion workflow's; the lint Node-checks it) holds the shared eases, squash pair,
  envelopes and arcs: lanes Y, S and M use it and keep no copies. A rig's tracked points (`MOTION.md` 7) go through
  `env.motion: MotionTrace` on `DrawEnv`: `on`, `id`, `n`, `kind`, `x`, `y`, `flesh`, `iron`, `clear()`, `put(kind, wx, wy)`;
  kinds in `TRACK`, `MAX_TRACK` points. A rig writes in `draw()`, the player as id 0: `if (env.motion.on && env.motion.id ===
  i) env.motion.put(TRACK.CENTRE, x, y)`. `core/game.ts` clears it before each frame's draw; lane T (T1) sets `game.motion.on`
  and `id`, renders and reads.
- **For lane B (B4).** r30's header says the parser refuses `prop valve`; it accepts it, so D3's valve stack can go back.
