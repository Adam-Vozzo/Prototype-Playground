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
  ref-4 is den D2 in r21 at high tide; ref-6 (R3) is r02 at low tide.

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
  `world.map`, `tide period=270 start=200` and `source r32 E`; in a room header, `weights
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
