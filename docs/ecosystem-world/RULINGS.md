# Ebblight: lead's rulings

Decisions by the lead on points the design documents left open or in conflict (round 0 completeness
check). **Where another document disagrees with this file, this file wins** until that document is
corrected. Builders: read the rulings that name your assignment before you start.

Species names are capitalised everywhere: Float, Stud, Turnkey, Lintel, Shutter, Caisson. In lower
case, "float", "lintel", "stud" and "hand-wheel" mean real hardware.

## R1. Reference frames lock the look, not the layout

- The frames in `refs/` lock palette, value structure, light, materials, machines, water and how
  animals are drawn. They do not lock where walls, ladders or exits are. Room grids come from
  `WORLD.md` and serve play.
- Critics compare an engine capture with its frame for look only. A layout difference is never a
  fault; a difference in how a brick, a gate, a pool of light or an animal is drawn is.
- Dens follow ref-4 where they can: the bore is 10 px in diameter (the 2 x 2 tile `O` block) and
  may be any length; the valve stack is taller than it is wide (ref-4: 29 x 61 px), scaled to the
  chamber; a den's sill sits 2 tiles above the room's crust row. Chamber sizes stay as `WORLD.md`
  gives them.
- Scenarios for the compares: ref-1 is r11 at low tide; ref-2 is r12 at flood; ref-3 is r20;
  ref-4 is the den room r00 (R16: D2 and D3, dens inside larger rooms, are judged by eye); ref-6
  (R3) is r02 at low tide.

## R2. The back plane: where growth lives and Studs walk

Collision is tiles only. Machines (layer L2) and the back wall (L1) never collide, but they are
surfaces.

- **Substrate.** The terrain bake keeps a per-pixel substrate class: none (an opening or far hall),
  brick, iron, copper. Machine painters write iron or copper where they draw plate or pipe. This is
  already in the bake's layers; this ruling makes it the rule for flora and Studs.
- **Growth points.** `*` (seam-glow) is legal on any tile whose back plane is brick. `+`
  (rivet-button) is legal on any tile whose back plane is iron, which includes a machine's plates:
  the validator checks `+` against iron tiles **or** a machine prop's box. `!` (bead-string) needs
  a solid or a machine edge directly above it. In the drowned row a `!` may instead be anchored to
  the bed directly below it: that string lies along the bed at low tide and floats up under water.
- **Spread.** One `*` grows a colony along joints within 14 px. One `+` lights rivet heads within
  16 px. One `!` hangs one string 20 to 45 px long (by hash). Colonies keep gaps and ragged edges
  (art bible section 8).
- **Studs** walk the back plane: any non-solid tile whose back plane is brick or iron, 4-connected,
  at tile resolution. They are drawn on the wall, behind the player and every other animal. They
  cannot cross openings or far halls. Under water they clamp shut where they are.
- A machine in a captured room must carry its own growth points on its plates. r11's gate leaf
  gets `+` points (assignment 2).

## R3. One wet rule, and a frame for the drowned row at low tide

- A sixth frame is painted in round 1: **ref-6-beds-lowtide**, r02 Low Beds at low tide, bare
  feeding beds lit by food alone under dark air. It is the room most likely to turn into a generic
  dark cave, so it gets a locked target.
- The wet rule becomes one function in `eblib.py`, continuous in the depth below the line and the
  height of the water column, that reproduces ref-1's sheet and ref-2's tank at their own depths.
  The engine ports that function.
- A tide strip is painted with it: one room at five tide heights. Round captures include the same
  five heights from the engine.

## R4. The run: rest, death, saving, what an outing is for

Nothing here may copy another game's sleep-to-save loop. There is no food threshold for resting, no
cycle counter, no score and no meter.

- **Rest.** In a den, hold Down for 1 s to curl up. While curled, the reserve drains at a quarter
  of the normal rate and time runs six times faster: the line moves in the bore's view and on the
  gauge board. Any input uncurls. Rest is how the player waits out a tide in safety.
  `CREATURES.md` 3.2's "sleeping needs R >= 0.4" is deleted.
- **Wake den.** The last den the player curled up in. The first is D1 in r00.
- **Death.** The body leaves a light-fall where it died. The picture holds for 2 s, then cuts to
  the wake den at the next low slack: the clock jumps forward and the world is simulated coarsely
  across the gap. The player wakes curled with reserve 0.35. Nothing else is lost or counted. What
  death costs is time: the world moved on without you.
- **Saving** (round 2). Saved when the player curls up in a den and when the tab is hidden: wake
  den, reserve, glow, clock, the flap's state, secrets found, and the population summary. Restart
  in the pause menu clears it.
- **What an outing is for.** Staying fed, and reaching what only certain tides allow: farther
  feeding grounds as near ones are grazed out, the other two dens (each one reached extends the
  player's range), the three secrets, and the Heart, where the flap can be pushed open from below
  for good. No collectibles.

## R5. Numbers

- **(a) Sumps.** At low tide the bottom row is a 15 px sheet over bare beds, except in sumps. A
  sump is a pit at least 6 tiles deep and 12 tiles wide that keeps 30 px of water or more at the
  lowest ebb. The Shutter's low-tide homes are sumps only: the Heart's pit in r22 and the volute
  sump in r12. Both are stepped (2-row steps, rim at row 28, 30 px of water at the lowest ebb) so a
  Lintel can wade through them: the bottom row is joined only west to east, and a deeper pit would
  cut Lintels off from their roost. A Lintel standing in the Shutter's home at low tide is intended. The Lintel wades in water 6 to 45 px deep and prefers 15 to 45.
- **(b) Climbing.** The player climbs **dry masonry above the crust line** (brick, ashlar, rough
  stone), grip 3 s, then slides. It never climbs iron, copper, limescale, or any masonry below the
  crust: the stain zone is slick. Upper-works rooms have no crust, so all their masonry is
  climbable. Bottom-row rooms have their crust at or above the ceiling, so nothing there is
  climbable. Rungs and chains work everywhere. The validator's walk test uses: jump 2 tiles up and
  4 across, rungs, chains, and 10 tiles of climb on legal masonry. A route that must stay closed
  is iron-faced or below the crust.
- **(c) Lintel ground.** A Lintel may stand on dry floor and stairs as well as in water up to
  45 px. It never swims.
- **(d) Den mouths.** A bore passes bodies up to 10 px: the player and Studs. Studs may sleep in
  dens. Nothing larger enters.
- **(e) Format additions.** Assignment 2 owns the exact syntax and writes it into `WORLD.md` 4.5 as
  implemented. Defaults: `prop drain x1,y1 x2,y2` (two pools share a level); `prop pocket x,y
  line=ROW` (pin an air pocket's line); marks `t` and `c` (Turnkey and Caisson homes); in
  `world.layout`, `tide period=270 start=200` and `source r32 E`; in a room header, `weights
  species=attract|avoid|forbid`. r11 gets a `drain` joining its two pools.
- **(f) Den palette.** The den region is the flood fill from a room's `d` tile, bounded by solids
  and the `O` block. Pixels in it use the den sub-palette, in any room.

## R6. The tide warns through animals

- Every species listens to the clock's events. On the priming knock (10 s before the flood): Studs
  below the crust stop grazing and creep above it; Lintels turn toward their roost and start
  walking; Floats bunch into rafts; Turnkeys roll for high ground. On the first beat the Shutter
  uncoils. At the turn to ebb, Lintels and Turnkeys come back down within 20 s.
- Each species has a number for what one bite or one catch restores (assignment 13 for the grazers,
  round 2 for hunters), written into `CREATURES.md`.
- Grazing must not out-eat regrowth: `soak.mjs --tides 20` has to show every room's biomass
  staying above 30 % of its maximum, with every species inside its clamps.

## R7. The species set

- **Turnkey and Caisson are accepted** into the art bible (section 8), as painted on ref-5. Their
  painters move into `eblib.py` in round 2.
- **Lintel in round 1** (R10). Turnkey and Shutter in round 2. Caisson in round 3.
- The Caisson's air pocket is not a second water surface in the first version: its bell is drawn
  dark inside. No animal can be ridden or grabbed by the player.

## R8. Phone layout

- The game is tuned for **landscape** on a phone. Move pad left, buttons right, both outside the
  picture. If a side gutter is narrower than 132 px, the picture drops one whole-pixel scale step
  to make room; controls never cover the frame in landscape.
- In **portrait** the picture sits full width at the top and the pad sits below it, with one
  dismissible line: "Turn your phone sideways for a bigger picture."
- Button labels are verbs: **Jump**, **Eat**, **Brighten**, **Dim**. Buttons that start work
  (Restart) use `setBusy`.
- Nobody has run this on a phone. At the end of round 1 the owner is asked to open the bench link
  on one.

## R9. Critics

Six critics score every round on one 0 to 10 scale. Their checks are in `CRITICS.md`. Captures for
them include a tide time-lapse and an event log from the soak run, so behaviour over time can be
judged.

## R10. Round-1 scope changes to `ENGINE.md` section 7

- Assignment 4: `volute.ts` (r12's machine) is required, not optional.
- New assignment 13b, **Lintel**, after 8 and 10: `species/lintel.ts`. A jointed body must walk in
  round 1 so the creature kit is tested by a real rig. Its leaf follows R11.
- New assignment R, **ref-6 and the wet rule** (R3), a painter, in parallel with the builders.
- Before assignment 14, `WORLD.md` section 3 is corrected for the eight ungridded rooms: r21's
  chain clear of its gantry and its own cold light prop; r32 with no side light (its vista is a
  far hall whose far end is pale grate haze; its water light comes down from r31); r31 gains a
  machine 90 px or more across (a tilting weir gate with its counterweight arm); r12's well gets
  its own light prop; r01's avoid weight uses R5(e).
- The render pipeline (assignment 6) is escalated to Fable after **one** failed compare, not two.

## R11. Originality watch (critics check these every round)

- **Lintel.** The leaf is one rigid toothed plate that drops and lifts as a whole. It never sways
  as separate strands, reaches toward sounds or lifts prey: nothing about it may read as tentacles.
  The strike is a drop; the prey is pinned, not carried.
- **Shutter.** It bends only at its plate gaps, as a chain of straight plates (15 px deep, at the
  painted 7 px pitch) that telescope ("squeeze, then glide"). It never makes a smooth wave like an
  eel.
- **Player.** The sac hangs under the chin, never on the head or back. Warm ink body, never black.
- **Caisson.** A shelter by standing near or under it. Never ridden.
- **Bead-strings in dry rooms.** At most three per upper-works room, only below a leak, always
  beaded with a hot tip. Never leafy, never a curtain.
- The art bible's section 11 "never" lists apply to motion and behaviour as well as to pictures.

## R12. Rulings on the round-1 critics' questions

From the art and motion critics' notes on round 1. Builders: these change what you build.

**Look**

- **Far halls are look, and the critic may fail them.** Every tidal and drowned room shows open far
  bays (layer L0, painted as arcades in flat steps) across at least half its width, one of them
  behind its machine. Without them a flood is black water with dots, and "the gate is a silhouette
  in lit water" cannot happen. Room files change to make room for them.
- **The organ's light stops at the line.** Above water the organ lights surfaces above the line and
  the line itself, never anything below it. Under water the organ lights no surface at all: it lights
  the water round the animal, a small unshadowed halo of lit water (the wet rule's top two bands,
  radius `6 + 10 x glow` px), so the flat dark body is seen because it blocks lit water. This is how
  refs 2, 6 and 7 paint it, and it is how the player is found in a deep flood.
- **Under the line the wet rule wins.** A swimming player is flat K1 with its sac lit; "warm ink,
  never black" is the rule above the line.
- **What amber shows.** Under the organ's light: brick and ashlar take the B ramp; iron takes K
  with B1 or B2 at most (dark and warm); copper takes V; limescale takes S. Nothing else may leave
  the B ramp. Pale grey iron or stone in the player's pool is a fault.
- **Gantries at the crust are open gratings.** A solid deck on the crust row hides the line at high
  slack. Decks at that height are drawn and collide as one-way grates (`=`), so the line reads
  through them. r11 and r21 change.
- **Measuring dens.** r00 is measured as an upper-works room; the den value row applies to the den
  region only, in any room.
- **Bead-strings in dry rooms need their leak drawn.** r30 gets the spray pipe above its three
  strings, or loses the strings.
- **Open Stud slots are rationed.** A slot is open only while its Stud is grazing, and at most four
  are open in view at once. A resting Stud is shut: one more bolt. No Stud rests 4-adjacent to
  another (two tiles apart at least), so two slots never read as a pair of eyes.

**Motion**

- **Lintel speed.** About 12 px/s, which is what one stilt at a time with half-second holds gives.
  `CREATURES.md`'s 18 to 22 px/s and the navigation speed for waders are corrected to match.
- **Float spacing.** Floats in a raft keep 26 px or more between centres; a pool shows at most
  `pool width / 30` of them at once and the rest stay counted off-screen. The doze ring with pads
  touching is dropped. A pad or outrigger is never drawn inside a solid.
- **The strike's tell is in the body and the water as well as the pits.** Keep the pits flashing
  twice. Add: a ring at each stilt on the first flash and the second, the beam rising 2 px through
  the tell and holding, and the plate's hem shadow darkening the line under it. The tell may last up
  to 30 ticks.
- **The leaf is a rigid comb of fixed size.** Its tines never change length. At rest it hangs about
  30 px below the soffit, as ref-1 paints it; the strike is the beam sinking plus the whole comb
  sliding down its guides. The web between the tines is filled all the way down (translucent, 0.35
  of what is behind), so a still reads as one plate, not as bars on a thread.
- **The player gets three alive details** (written into `CREATURES.md` 3): the gill plumes flick
  1 px every 2 to 4 s; the sac swells and settles 1 px on a 3 s breath at rest; after 5 s idle the
  tail tip curls and the snout turns toward the last sound or the nearest change of light.
- **The player's spine rig is round 2's first motion task.** The animal on screen all the time may
  not be a rigid stamp: a spine chain with a late tail, a take-off stretch and a landing squash,
  legs that plant.

## R13. Rulings on the round-1 critics' questions, part two

From the ecosystem, world, performance and repo critics' notes on round 1
(`rounds/round-1-critics.md`). Builders: these change what you build.

**Scope**

- **Round 2 is a fix round.** No new species, no new rooms. R7 changes: the Turnkey and the Shutter
  come in the first round after the motion and ecosystem critics both score 6 or more, the Caisson
  a round after them. Three animals that live are worth more than six that are counted.
- **A critic's fix list is the plan.** Every fix in `rounds/round-N-critics.md` is either built in
  the next round or listed in `STATUS.md` with the reason it waits.

**Ecosystem**

- **Clamps, and a limit on topping up.** "Inside its clamps" means at each slack, after that
  slack's restock. A species the director refills is not stable: over 20 tides the director may
  release at most 8 animals of any one species. More than that fails `CRITICS.md` 3.3, whatever the
  counts say. The soak prints releases, births and deaths per species.
- **One Float rule, watched or not.** A raft is three or more Floats within 120 px on one line.
  Spawning needs a raft. On the knock the raft does not bunch: the guts go dark one after another
  along the raft (a wave of lights going out, about 0.3 s apart) and the Floats drift toward the
  deepest water in their pool. A room holds at most the sum of its pools' capacities (pool width /
  30, R12); the rest ride the tide through water links into the next room, off-screen as well.
  `CREATURES.md` 0.2, 4.1 and moment 2 are corrected to match; the 8 px bunch is dropped.
- **The Lintel has a tide now.** With no Shutter yet, Retreat and Roost must work on
  their own. At the knock a Lintel leaves its pool and walks its route to the roost in r30 (r11,
  r21, r31's stair, r30), stands there through the flood, and walks back on the ebb. Lairs are in
  r11, r21 and r31 (see "Rulings made during round 2" below); one Lintel per lair; r30 gets a roost mark and shows the roosting animal at
  high tide. **A room never shows two Lintels at once**: the second waits at the link. This is also
  the look rule (one colossal thing per room). It means one real body per room: the unwatched
  world may count any number in a room, so all of them can be at the roost in r30 at high slack
  while one is drawn and the next waits at the link.
- **The strike in view is the reference.** Fix the hit test first, measure catches per low slack
  with the room watched, then set the unwatched rate to the same figure. A Lintel does not strike
  more often than once in 8 s.
- **Unwatched animals obey the same places.** Counts that become bodies are spread over their
  species' own places (Studs on dry anchors apart from each other, Floats on a line at raft
  spacing, a Lintel at its lair), never stacked on one node. A count that arrives while the room is
  on screen comes in through an exit or waits for the next cut. The knock sends unwatched Studs to
  the nearest dry anchor in their own range, not to one tile.
- **Hearing loses nothing.** Every sound in range in a tick reaches every listener in range. A
  sense that is really a distance test is named a distance test in `CREATURES.md`, or is made a
  sense.
- **A sprout is one per tile and counts for nothing until it shines.** A sprouted colony gets its
  light group and a re-solve before it adds to the biomass figure R6 is judged on.
- **The soak's idle player cannot die.** It rests curled in a den in god mode, so 20 tides are 20
  real tides and none of it runs through `skipTo`.

**World**

- **The player turns upright in a narrow shaft.** In a vertical passage two tiles wide the swimming
  and climbing body is 6 px wide and up to 14 px tall. S1 keeps its 10 px throat, which is also
  what keeps large bodies out. The validator's walk test uses the engine's own body sizes and
  moves: the two must not be able to disagree.
- **Light needs an opening you can see.** No slit sits on an exit tile. Where a room's dominant
  light comes down through an exit from the room above, the room above owns the grille and the
  bake carries the shaft through the exit (fall length is an argument of the prop). r31's
  spillway light arrives in r32 this way.
- **r21's dominant light is the line.** The ledge under the slit is notched so the shaft reaches
  the water.
- **Every den can be walked out of.** D2's bore floor is lowered to the den floor, as in D1 and D3.
- **Every r02 channel has a way out** (rungs or a broken bed edge). Falling in costs time, not the
  whole low-water window.
- **The timed routes are round 2's.** The clack, the flap and the ebb current are built in round 2
  (`world/movers.ts`); the crosshead's moving rod follows when its machine is painted.
- **Stand-ins.** Six machines bake as plain plates (header-tank r10, drum-screen r30,
  penstock-gates r01, weir-gate r31, pump-heart r22, bar-screen r32) and the crosshead (r21) has
  only a plain drawing. All seven are round 2's, r32 and r22 first.
- **A seam is drawn once.** Anything that crosses a room edge (an arch, a pipe, the suction main)
  is painted from one description that both rooms read, so the two halves cannot differ.
- **Organ light on far halls.** Under water the organ lights only its halo (R12). A far hall or
  pier never takes the organ's light, wet or dry: far is far.

**Performance**

- **Animals sense the light the screen shows, in Node as well.** The sim reads the baked light of
  the visible room. The bake is pure CPU code, so the Node tools (soak, events, determinism, the
  critics' probes) bake and attach the visible room exactly as the browser does, and the browser
  never ticks a room whose bake is not attached: a cut waits for it. Coarse light is for unwatched
  rooms only. The determinism capture must walk through at least three rooms with animals.
- **Background work: 4 ms.** `CRITICS.md` wins over `ENGINE.md` 3.2f. Once play has started, baking
  and holding textures take at most 4 ms of a frame on this machine, no single bake step runs
  longer than 2 ms, and nothing is uploaded on the frame of a cut or the two after it. Before play
  starts (the status line is up) the bake may take the whole frame.
- **The tick does not rebuild the world's water.** A level crossing a tile row costs no more than
  an ordinary tick; the fill and its projection are cached per row or spread.
- **Death does not freeze the picture.** The skip to the next low slack runs coarse (unwatched
  rules for every room) and is spread over the 2 s hold; no frame of it is over budget.
- **The bench state.** Until the Shutter exists, the state `ENGINE.md` 3.3's budget is judged in
  is r11 at mid-flood with one Lintel striking and the grazers at their caps. The bench also runs
  at low slack and at ebb and records, per state: the per-frame CPU series (median, p95, max),
  heap growth per frame, the cost of one cut, and background time per frame.
- **Main chunk.** `CRITICS.md` 5.1 means: the main chunk holds no Ebblight code beyond its meta
  record and its lazy route entry.
- **No debug globals in the sim.** Nothing in a Node-marked file reads `globalThis` or `window`.
  Debug orders reach animals through typed calls on the debug API. `lint-sim.mjs` checks it.
- **Drawing between ticks.** The loop draws only when a tick is due and does not interpolate. On a
  90 Hz phone that will show as uneven motion. Not round 2's work; it is decided after the owner's
  phone run.

**Interface and repo**

- **R8 is an outcome: the picture is as big as the phone allows.** In landscape under 700 px wide
  the gutters and pad go compact (88 px gutters, one column of controls, every target still 40 px
  or more). Measured at real device pixel ratios: a 667 x 375 phone at 2x shows the picture at 480
  x 270 or more, a 568 x 320 phone at 2x at 320 x 180 or more. The "turn the phone" line shows only
  when turning would give a bigger picture. Whole device pixels per game pixel stays the rule, so
  portrait at 320 of 390 px is accepted.
- **On desktop the picture comes first.** The key list sits in the gutter only when it fits beside
  the largest whole scale; otherwise it lives in the pause menu's Controls.
- **The glow read-out is a gauge, not a filled button.** A level strip along the rocker's inner
  edge, at 3:1 contrast or better, with neither button face filled. This satisfies `CREATURES.md`
  3.4.
- **Escape closes the innermost thing first.** With focus inside the open Controls disclosure,
  Escape collapses it; the next Escape resumes the game (`DESIGN.md` section 4, no exception).
- **A lost context or a failed bake stops the sim and says so**, with a next step, like the
  no-WebGL2 panel.
- **Species talk to the world through `contracts.ts`.** `Nav` and `Ecology` are widened with what
  species need (anchor positions, room range, string length, the bite). `ENGINE.md`'s import rule
  stands, and `lint-sim.mjs` checks owners as well as Node marks.
- **Images in git.** From round 2 a round adds at most 3 MB under `updates/round-N/` (the images
  sent to the owner, nothing else). Capture sets stay out of git; `ROUNDS.md` records the commit
  and the one command that regenerates each round's set.
- **Listed since 17 December** (the owner asked; `hidden` removed, README entry added). The rule as first written: **Hidden, but public.** Merging deploys the game at `#/ebblight`, unlisted (`hidden: true`). It
  is listed when the loop ends or when the owner asks, whichever is first.

**Rulings made during round 2** (from the builders' reports).

- **Lairs are in the tidal row only: r11, r21 and r31.** This replaces "lairs go into r01 and r21".
  No wader can enter r01 (its links are 6 tiles tall and a Lintel needs 14), so r01 is the room
  where grazers are safe from it. The drowned row has no lair: a Lintel there has no route to the
  roost. Bottom-row rooms are hunted only by what lives in them.
- **A lair is where the food is.** A lair's pool is one the room's Floats use at low slack, and a
  wader can reach it from the room's other pools. r11's lair moves or its pools are joined. The
  route from each lair to the roost has ground a wader can stand on at every tide step until the
  Lintel has passed.
- **In r11 the Lintel's place is the arch.** ref-1 is the rule here (R1): the lair mark sits in
  the east pool under the arch, where the animal stands as one more doorway against the far hall.
  That picture is the art critic's first "do not break". The basins stay joined for a wader, so
  the Lintel can reach the gate's strings to hunt, and a colony at the line on the arch's pier
  gives Floats a reason to drift under it. A lair in front of the gate's plate loses the picture.
- **The Lintel's economy.** It is a patient, heavy animal: one catch feeds it for two tides, and it
  starves only after six tides without one. It hunts from its return on the ebb until the knock
  and strikes no more often than once in 8 s. With that and prey in its lair pool, a Lintel that
  dies in 20 tides is a fault to find, not a number to restock.
- **The Float's economy.** Floats cross between rows with the tide (`nav.carry`), breed where a
  raft has food, and are not restocked into a room that cannot feed them. Births make up for
  deaths over 20 tides; the director's releases are for a room emptied by a hunter, never the
  species' main supply.
- **Food light does not grow in step with food.** A colony's light rises more slowly than its
  pixel count, so a room can carry 0.5 % of emitters or more without a green wash and without
  breaking the limit above L* 70. This is a picture change and is made in the art pass after
  integration, not by a cost task.
- **Round 2 ends with a polish pass before the critics.** After integration the lead looks at the
  captures, then two small builder tracks run: an art pass (the wash, the volute as a solid shape,
  the still-water mirror, the low-tide mid band lost in r22, r31 and r32) and a motion pass (what
  `MOTION.md` asks for and no builder built: the Lintel step's anticipation and un-twinned knees,
  the player's area limits on the turn and uncurl). Then the captures are made again.

## R14. The twelve principles of animation are the motion standard (owner's guidance)

The owner's guidance: creature animation is designed with, and judged against, Disney's twelve
principles of animation (Thomas and Johnston, *The Illusion of Life*, 1981). They apply to every
animal, to the player and to every moving piece of hardware. `MOTION.md` holds the detail for each
animal; this ruling fixes how each principle is read in this game: 320 x 180, 60 ticks a second,
bodies drawn by code from rigs, one pixel the smallest thing a viewer can see.

Two house rules sit over all twelve.

- **Flesh deforms, iron does not.** Soft bodies (the player, a Float's dome and gut, sacs, plumes)
  squash and stretch. Plates, combs, bolts and beams never change shape (R11). Hardware shows the
  same principles at its joints: knees flex, a beam sinks on its stilts, a slot narrows, a spring
  settles. Flesh moves on arcs and eases; iron slides straight on its guides and stops with a jolt.
  That contrast is the game's language and must be kept.
- **The player's hands come first.** No principle may delay control. The player's physics stays as
  it is in `player/player.ts` (jump apex 14.08 px, landing on tick 28; run 56 px/s after 0.12 s).
  The test is that the physics trace is the same with the rig on and off. On the player, anticipation,
  stretch and settle are poses laid over that physics: the take-off stretch starts on the tick of
  the press, and the crouch is shown on landing and while a jump is buffered. An animal's attack is
  the opposite case: its anticipation is the player's warning and must be long enough to read.

The twelve, with what each means here and how it is measured.

1. **Squash and stretch.** A soft body changes length by 1 px or more (15 % or more of that
   dimension) on take-off, landing, a dart and a recoil, and keeps its drawn area within 15 %.
   A rigid part's area never changes.
2. **Anticipation.** Every action that changes an animal's state starts with a move the other way:
   3 ticks or more for a small animal, 12 or more for a big one, up to 30 for an attack (R12). On a
   spacing chart the displacement goes negative before it goes positive.
3. **Staging.** One idea at a time, and it reads. The acting part is the strongest moving contrast
   in its part of the frame (a dark shape on lit water, or a light of its owner's hue); the rest of
   that body goes quiet during a tell; a tell shows in light or water first (art bible section 9).
4. **Straight ahead and pose to pose.** Both. Each action is designed as named key poses with tick
   counts (contact, down, passing, up for a walk; anticipation, action, overshoot, settle for a
   single move), and what lies between is simulated (springs, chains, two-bone legs), seeded so no
   two cycles match to the pixel. The key poses can be found in a contact sheet and match the model
   sheet.
5. **Follow-through and overlapping action.** Loose parts (tail, plumes, strings, a comb's sway,
   outriggers) start 2 to 6 ticks after the body, pass their rest position by 1 px or more, and
   settle. The parts of one body stop on different ticks.
6. **Slow in and slow out.** Bodies ease: the distance covered per tick rises and falls across a
   move. Driven hardware (a comb on its guides, a door on a rack) may run at a steady rate but
   starts and stops with a jolt and a settle.
7. **Arcs.** Feet, heads, tail tips and thrown bodies travel on arcs: a swinging foot lifts 2 px
   or more mid-swing; a dart bobs. Only hardware on guides travels in a straight line.
8. **Secondary action.** Each main action carries at least one smaller motion that supports it
   (rings where feet break the line, drips after the comb lifts, the sac's breath on a walk). It is
   never brighter or larger than the main action.
9. **Timing.** Weight is tick counts. `MOTION.md` gives each action's ticks; bigger is slower;
   alarm shortens holds but never the anticipation of an attack. Measured within 15 % of the table.
10. **Exaggeration.** Every pose change that matters is 1 px or more at 1x and reads in greyscale.
    Go further than physics would: a 2 px landing squash on a 6 px body is right.
11. **Solid drawing.** The same volume and the model sheet's silhouette in every pose; weight over
    the feet that carry it; no twins (two limbs of one body never hold mirror-image poses on the
    same tick, and neighbours of one species never move in step); no stray single pixels on turning
    parts.
12. **Appeal.** An animal can be described in three words from its sheets alone, and they are the
    words `MOTION.md` gives it. Appeal comes from behaviour and the hardware rhyme. No animal gains
    a face: hardware animals have no eyes, no pupils and no light that moves to look at something.
    The player keeps the one eye pixel its model sheet gives it, and blinks it.

**Building.** Shared helpers live in `kit/motion.ts` (eases, the squash-and-stretch pair that keeps
area, anticipation and settle envelopes, a swing arc). Every rig uses them rather than its own
copies. A builder fills `MOTION.md`'s table for its own animal before it reports.

**Judging.** `CRITICS.md` 2.9. The capture tool makes a principles sheet per animal per action: an
onion skin of consecutive ticks (arcs, staging), a spacing chart (anticipation, slow in and out,
follow-through, settle), a volume chart (squash and stretch) and a timing table.

**Rulings on `MOTION.md`'s open points** (after the animation director's review).

- `MOTION.md` is accepted as the home of every motion number. Where it changes a number in
  `CREATURES.md` or in the code (its section 8 lists them: the Float's 17-tick dart and 6-tick pad
  step, the Lintel's 28-tick tell with the hit test on tick 34 and a steady comb lift, the Stud's
  personal hop period of 18 to 22 ticks, and the rest), `MOTION.md` wins and `CREATURES.md` is
  corrected to point to it.
- **An attack's tell lasts 18 to 30 ticks**, light or water first. **Settle** is 4 to 30 ticks.
  **Timing tolerance** is 15 % of the designed phase or 1 tick, whichever is larger. On any
  dimension under 10 px, a 1 px change meets the 15 % rule.
- **The Stud is iron.** Its squash is scored at the slot and its arc on the fall. A light sliding
  inside its slot is a pupil and is not built (this replaces part of the motion critic's fix 3);
  the slot's bite and a falling crumb are its life at rest.
- **The player blinks.** One eye pixel, shut for 3 to 4 ticks every 4 to 7 seconds, seeded, never
  starting on the same tick as another alive detail. It is a fourth alive detail beside R12's
  three, as the motion critic asked.
- **The player's feet**: the foot point lifts 2 px mid-swing; the drawn stub shows at most 1 px of
  daylight under the belly.
- **A comb's sway** is the whole rigid comb running 1 px past its stop along its guides and back.
  It never rotates and no tine moves alone (R11).
- **Anticipation is designed, not left to a spring.** A move's wind-up comes from the move
  envelope in `kit/motion.ts`. The `FOLLOW.WIND` preset does not wind up in practice (measured
  0 px) and is removed or corrected by the kit's owner.

## R15. Every light stops at the line (the lead's look at round 2's captures)

Round 2's flood and high-tide stills are dominated by green blobs: a machine's food light washes
the water, the piers and the far halls round it, a quarter of a room at a time, and r12 at flood
is darker and muddier than ref-2 and than round 1. The measured rubric passes most of these
stills, so this is a ruling for the eye.

- **The two rules apply to every owner's light, not only the organ's.** Above the line, light lands
  on things (the dry rule): pools on brick, iron and copper, as now. Below the line no light lands
  on anything (the wet rule): there is no pool and no wash under water, for food, organ, carmine
  or ash.
- **Under the line a light is seen as itself.** An emitter shows as its own pixels in its owner's
  ramp plus a halo of lit water one pixel wide. A colony tints only the solid it grows on, within
  3 px of its emitters. Machines, piers and bodies under water are flat shapes in their wet ramps
  that block lit water; that is how ref-2 paints the volute: crisp rivet lights on a dark casing.
- **A pool is cut at the line exactly as the organ's is** (R12): a colony above the line lights
  what is above the line and the line itself; a colony the tide has covered has lost its pool.
  Watching the pools go out as the water climbs is the tide made visible.
- **Far is far for every light.** No far hall, far pier or far machine takes any owner's light.
- **Lit water is what a flood is made of.** At flood and at high tide the picture's middle values
  come from the water's own bands between dark piers and from the far bays behind them, as ref-2
  and ref-7 paint them, never from a wash. r12 at t 84 beside ref-2 is the test: the same bright
  top band under the line, the same pier silhouettes, the far colonnade read as light between
  them.
- The emitter floor (0.5 % of pixels) is met with emitters, which this rule leaves alone.

**After the light builder's pass** (the lead's look at its stills; these complete R15).

- R15 stands. The green blobs are gone and a flooded room is lit water between dark shapes. Eleven
  stills lost the rubric's middle-band check when the wash went, because the wash had been their
  middle band. They get it back from water, not from a wash.
- **A machine under water keeps its drawing.** Flat ink is for bodies. A machine or pier under the
  line is drawn in the two or three darkest steps of its own wet ramp, with its ribs, rims, bolt
  circles and cut lines kept, as ref-2 paints the volute. It must be nameable at 1x in a flood.
- **A flood's middle values come from far water.** In ref-2 most of the width behind the water is
  open far cistern, and near walls are only the piers. A tidal or drowned room whose flood still
  fails the middle band opens more far bay behind its water (R12 asked for half the width; a room
  that still fails needs more), with the far vanishing point on the flood line so the bright top
  band is in view, as the light builder's experiment on r12 showed.
- **A compare is staged as its reference is.** ref-2 has the line 2 px over the lid, Floats on the
  line and their strings below; the r12 compare is taken at that moment of the tide.
- **Prey read the tell too.** A strike can miss. Floats under a Lintel answer its tell: they dart
  away on the second flash, and those still within 10 px of the comb's middle when it lands are
  caught. The Lintel strikes when it is hungry and prey is under its span, so with misses a watched
  Lintel strikes about once a low slack and catches about half the time. One catch still feeds it
  for two tides (R13).
- **A shut Stud has no slot to narrow.** `MOTION.md` 3.3's hop anticipation does not apply while
  R12 keeps a creeping Stud shut; its hop is scored on its ease, its jolt and its untwin.
- **A string may rise from any pool's bed** (this widens R2). A bed-anchored bead-string is legal
  in a tidal pool as well as in the drowned row, and since each string is its own small light
  group the validator's reach-to-a-pool rule does not bind it. This is how r22's Float lines and
  the tidal lairs are fed.

**After the flood builder's pass** (the lead's look at its stills, and its questions).

- The flood look is accepted: r12 at flood has ref-2's composition, flooded machines keep their
  drawing, and the eleven stills pass their middle band again from far water.
- **A still is measured on the row of the reference it shows.** A room flooded past its soffit
  whose tank is lit from its lid (R15) shows ref-2's picture and is measured on ref-2's row at
  every tide from t 84 on. The deep row is for a still with no line and no lit band in frame
  (ref-7's last panel). A t 84 still of a tidal room whose line has not yet risen is a low-tide
  picture and is measured as one. The den row is measured on the den region only (R12).
- **A far hall may end in dim stone light where the room has an opening to the sky** (a roof
  well, a grille, a shaft arriving from above): r12, r32 and the tidal rooms. A drowned room with
  no opening (r02, r22) keeps its far halls in K, as ref-6 paints r02.
- **A string may rise from a machine's top edge under the line** (this widens R2 again), as ref-2's
  rise from the volute's crown to the Floats. It is not built in round 2: it changes food late in
  a round whose Float numbers have just been tuned. Round 3 builds it, with a larger volute.

**Measuring, corrected after the recapture.** Two of the lead's own measuring rules were wrong and
are replaced.

- **The den row is ref-4's whole-frame row**: a small lit chamber in a mass of section masonry.
  r00 is that picture and is measured on the den row over the whole frame (this replaces R12's
  "r00 is measured as an upper-works room"). A den inside a larger room (D2 in r21, D3 in r30) is
  not measured on the value table at all: its room is measured on its own row, and the den is
  judged by eye beside ref-4 and by who owns its pixels (inside the amber pool only K0, K1, B and
  the bore's V; nothing cool).
- **A drowned room is measured on the row of the reference its room file names.** `light ref-2`
  (r12, far water in stone light) is ref-2's row once it is flooded past its soffit. `light ref-6`
  (r02, r22, r32, far halls in K) is the deep row once its line is above the frame, however its
  tank is lit. This replaces "a room whose tank is lit from its lid is on ref-2's row".
- Round 2's set measured this way: 62 of 80 stills pass every check and 20 checks fail (middle
  band 9, emitters 5, above L* 50 4, below L* 12 2). Round 1: none of 39, and 70.

## R16. Rulings on the round-2 critics' questions

From the six verdicts on round 2 (`rounds/round-2-critics.md`: art 4, motion 4, ecosystem 4,
world 6, performance 4, repo 6). Round 3 is a second fix round: no new species (R13's gate is
motion and ecosystem at 6 or more; both are at 4).

**Look**

- **The references are repainted under R15, first thing in round 3.** ref-2, ref-4 and ref-7 still
  paint food pools under water, and the value table's flood row was derived from them, so the
  engine fails a row by obeying a ruling. `eblib` learns R15 (no light lands under the line; a
  flooded machine keeps its drawing; far water carries the middle values), ref-2, ref-6 and ref-7
  are painted again, the value table is derived again from the repainted frames, and the lead art
  director accepts or rejects each before any builder works to it.
- **ref-4 is compared with r00.** r00 is the den room and is ref-4's picture; D2 and D3, dens
  inside larger rooms, are judged by eye. D2 at full glow may not be a lit box: its chamber grows
  toward ref-4's (the pool needs a wall to fall off on) or the den valve's recess takes the pool.
  The den valve is drawn to ref-4's proportions (wider at the bonnet), on the amber owner's ramp
  inside the pool.
- **The line is drawn over a grating's rail.** At high slack the T1 line overdraws the crust-row
  rail, and the measure does not count a grate column as a body.
- **One owner per pixel where two lights meet.** Where amber and food are level the border is a
  line, never a field of speckle wider than 9 px, as in the references.
- **The player is always findable.** Its rim is decided by what is behind it, not by its own lamp.
  Under water the halo is never smaller than 12 px, so at ember the body still lies on lit water.
  No capture stages the player inside another animal.
- **Floats raft, they do not string.** Capacity stays at pool width / 30, but in view Floats stand
  in rafts of two to four at 26 px with 60 px or more of open line between rafts; a pool shows at
  most two rafts. An even row of lit guts across the frame is a fault.
- **Food reads as eaten.** At low slack about a third of a room's Studs are grazing (R12's limit of
  four open slots stands), a grazed disc reads at 1x in every tidal room at some point of each
  tide, and strings over a Float line are eaten short. Three lit rivet heads in a row at the rivet
  pitch never happen (art bible section 8): growth is beaded seams, not columns of lamps.
- **Food light in air is pools, not fields.** r20 was the nearest room to its reference in round 1
  and is now too green (the V family at 16.7 % of the frame against ref-3's 8.2 %). No upper-works
  room may carry more V than its reference by half again.
- **A gauge is a quadrant with one pointer**, no full dial and no second hand: nothing in the frame
  may read as a clock.

**Motion**

- **A sat Stud breathes.** Every 3 to 8 s (seeded, never in step with a neighbour) a shut Stud's
  slot cracks to a dark slit for 4 to 6 ticks and shuts. It is dark, it is one slot, and no two
  within 12 px crack together, so it is not an eye. That is its life sign (`CRITICS.md` 2.6).
- **The comb is rigid with the beam.** When the beam tilts the comb tilts with it, drawn by
  shifting whole columns, never by rotating pixels, so no wedge opens at the soffit. `MOTION.md`
  3.4 takes the build's numbers: the comb slides 20 px on its guides in 6 ticks while the beam
  sinks 22 px, and the hem stops dead on its tick (no creep after it; the settle is the 1 px jolt).
- **Spacing is scored on screen.** A move too short to show an ease on whole pixels (fewer than
  four distinct steps) is scored on its simulated spacing instead.
- **The player's diagonal pairs plant two ticks apart**, so the twin log does not count them.
- **Only the official capture set counts from round 3.** A sheet that fails to show an action that
  exists is a failed capture; the critic may still make its own to find out why. The motion critic
  writes its three words for each animal before opening `MOTION.md` section 3.

**Ecosystem**

- **Capacity is the world's, watched or not.** The unwatched step obeys pool capacity, so a cut
  shows the census and nothing is counted unseen in the room on screen.
- **At the knock a Stud climbs to a perch.** A perch is any brick back-plane tile two tiles or more
  above the crust; no food is needed there. Navigation offers perches in every tidal room, and
  round 1's nine of eleven climbing before the water is the mark to beat.
- **Grazing must show.** The floor on biomass (30 %) stays, and each tidal room has a site under
  0.6 at some point of each tide. Growth that never dips is not the base of a food chain.
- **Three lairs, three Lintels.** The third lair fills once r21 holds a raft at low slack. A Lintel
  starts down when the ebb starts and is at its lair by the start of low slack; with R15's misses
  a watched Lintel strikes about once a low slack.

**World**

- **S1 opens when the engine says** (t 87 to 230); `WORLD.md` is corrected. A document that
  contradicts the engine fails the check it belongs to, so the integrator sweeps `WORLD.md` and
  `STATUS.md`'s tables at the end of every pass.
- **Readable from the room means readable in a still.** The ebb spill, the clack and the flap each
  have a form a still shows.
- **r30's dominant light is the ash shaft**, as in every upper-works room; `WORLD.md` is corrected.
- **The walk proves routes as well as links**: six legs from one exit to another across a room, and
  every timed-route still and leg runs on the released clock, not a pinned tide.

**Performance**

- **A slow frame is one over 3 times the median or 2 ms, whichever is larger** (the bench's timer
  steps in 0.1 ms). The same line is the limit for the frame of a cut. The death skip's budget is
  4 ms a frame, like background work.
- **Each species has a draw budget** (`ENGINE.md` 3.3): 30 microseconds a Lintel, 5 a grazer, 10
  the player. The Lintel is over it now and comes down before any new animal is built.
- **Heap per frame has a target of 1 KB** and round 1's 22.7 KB as the line not to cross in the
  meantime. The game chunk (514 kB, was 352) is recorded each round.

**Interface and process**

- The no-WebGL2 panel and the failed-restore panel get their own next-step lines. The menu shows a
  scroll cue in short landscape. Portrait keeps the pad low for thumbs.
- Sound and the beat's haptic wait until the fix rounds end.

**After the references were repainted** (round 3, step 1; the lead art director's verdict and its
questions).

- **The repainted frames and the new value table are accepted**: ref-1, ref-2, ref-4, ref-6 and
  ref-7 as the art director left them, with the rows low 55-70 / 22-35 / 4, flood (ref-2) 50 or
  more / 25-40 / 3, flood6 (a `light ref-6` room, flooded, its line in frame) 55 or more / 17-30 /
  3, deep 71 or more / 8-24 / 3, upper 50-65 / 22-35 / 5, den 75 or more / 15 or less / 1.
  ref-6's change above its line (far bays opened between the piers, the player 22 px west) is
  confirmed: R12 asked for those bays and r02's room file has had them since round 2.
- **A pool dims as its colony drowns.** A colony's pool keeps its baked shape and its strength
  follows the share of its emitters still in air; a colony wholly under water lights nothing above
  the line. The references do this now and the engine follows (one gain per emitter group).
- **The mirror keeps the colour of what it reflects.** In the mirror rows under a line, dashes are
  brick under the amber, verdigris under food and the water's own ramp under unlit masonry, as the
  art bible's sections 2 and 6 say and the references paint. This is reflection on the surface,
  not light landing under water: R12's "nothing below the line" excepts it, and a critic counts
  it so. The engine's mirror, which snaps to K and W, changes.
- **A halo is drawn on open water only.** The solid a colony grows on takes the dark tint (V1, V2)
  and never the halo's V3, so a seam colony under water is beads on a dark joint, not a bright
  tablet. A bead-string's halo is two steps under its beads, so it reads as beads on a thread and
  not as a tube. `eblib.wet_food` and the engine's `floraNear` change together.
- **The submerged player gets a painted target.** ref-5's flood strip is repainted under R15 with
  the player under water at ember and at full glow in its halo (never under 12 px, R16).
- Reference PNGs are saved as palette images, like the rest of the tree.

**During round 3's builders** (from their reports).

- **Two Lintels may be in view while one is passing.** R13's "a room never shows two Lintels" is
  about rest: no room holds two Lintels standing. A Lintel on its route walks through a watched
  room, past the one that lives there, and does not wait at the link. With r31 held in view the
  old rule kept r11's and r21's Lintels at the r30 link until they starved.
- **A full pool still rafts.** Where a pool holds more Floats than rafts with 60 px gaps allow, the
  gap between rafts shrinks before the raft spacing does, and the surplus leaves by the next tide.
- **r11's east far hall** (the span in `world/world.layout`) is dimmed until r11 at mid tide is under
  the limit above L* 50. The integrator owns the map file.
