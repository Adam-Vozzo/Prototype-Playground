# Ebblight: world design

Round 0, corrected for `RULINGS.md` in round 1. The map, the tide, the run, the twelve rooms, the
room file format and four full room grids. Visual rules come from `ART_BIBLE.md` and the frames in
`refs/`; species behaviour and the player's exact movement numbers come from `CREATURES.md`. Where
this file and `RULINGS.md` disagree, the rulings win; they are cited as R1 to R11.

The frames lock the look, not the layout (R1): room grids come from this file and serve play, and
a capture is compared with its frame for look only. The six species are the art bible's: Float,
Stud, Turnkey, Lintel, Shutter, Caisson (R7), capitalised when they mean the animal; in lower case
"Float", "Lintel", "Stud" and "hand-wheel" are real hardware.

## 0. Conventions

- **Room id** `rCR`: column C (0 to 3, west to east), then row R (0 top, 2 bottom). `r00` is top left,
  `r32` bottom right.
- **Tiles.** A room is 64 x 36 tiles of 5 px. In-room tile coordinates are `(x, y)`, x 0 to 63 from
  the west, y 0 to 35 from the top; pixel = 5 x tile. A range `14-19` is inclusive.
- **World height.** `Y = 36 x R + y`, in tiles, 0 at the top of the map, 108 at the bottom. The tide is a
  world height `Lw` on this axis; smaller is higher water.
- **Water line row.** "Line y 28" means row 28 is the first wet row: the 1 px line sits on the top edge
  of row 28, pixel y 140. This is how ref-1 reads: line y 140, crust y 50 (row 10).
- **Exits.** On an east or west edge an exit is a range of rows that are open on both rooms' border
  columns (x 63 of the west room, x 0 of the east room). On a north or south edge it is a range of
  columns open on both border rows (y 35 of the upper room, y 0 of the lower). Ranges must be equal on
  both sides. Every border tile outside a declared exit is solid. The outside of the 4 x 3 map is solid.
- **Player for layout.** Art bible: 20 x 6 px, low and long. For layout it needs 2 tiles of clearance
  (10 px), shafts 2 tiles wide or more, and rooms are built to a jump of **2 tiles up and 4 across**
  (`CREATURES.md` 3.3: apex 14 px, about 23 px across; a 3-tile rise or a 5-tile gap cannot be jumped).
  Breaching from water clears 2 tiles.
- **Climbing** (R5b). The player climbs **dry masonry above the crust line** (brick, ashlar, rough
  stone: `#` tiles), with a 3 s grip, then slides. It never climbs iron (`I`, `X`), copper,
  limescale or any masonry below the crust: the stain zone is slick. In tile terms a `#` face is
  climbable when its row is above the room's crust row: in the middle row the crust is row 10 (the
  high line), so rows 0-9 are climbable; the upper works (r00, r10, r20, r30) have no crust, so all
  their masonry is climbable; the bottom row has its crust at or above the ceiling, so nothing there
  is. Rungs (`H`) and chains (`|`) work everywhere. The walk test (4.3 rule 9) uses: jump 2 tiles up
  and 4 across, rungs, chains, and 10 tiles of climb on legal masonry. **A route that must stay
  closed is iron-faced or below the crust.**
- **Lintel corridors** (marked `lintel` below) are at least 21 tiles tall or 12 wide, so the
  11 x 20 tile Lintel fits. Its ground is dry floor, stairs and water up to 45 px deep; it never
  swims, steps up or down at most 3 tiles at a time, and iron gratings (`=`) never block its body
  (R5c, `CREATURES.md` 2.4).

## 1. The map

### 1.1 Diagram

```text
              col 0            col 1            col 2            col 3      
        +----------------+----------------+----------------+----------------+
row 0   | r00            | r10            | r20            | r30            |
upper   | Valve House    = Header Loft    = Pump Hall      = Screen House   |
dry     | DEN D1 (start) | vista          * upper hub, S2  = DEN D3, roost  |
        | amber on brick | ash louvre     | ash shaft      | food on drum   |
        +-------||-------+----------------+-------||-------+------LLLL------+
row 1   | r01            | r11            | r21            | r31            |
tidal   | West Sluice    = Gate Gallery   = Rod Shaft      L Spillway       |
        | feeding        | HUB            L gauntlet, D2   | gauntlet       |
        | food curtain   | food on gate   | the line       | stone column   |
        +-------||-------+------||||------+-------XX-------+------LLLL------+
row 2   | r02            | r12            | r22            | r32            |
drowned | Low Beds       L Volute Cistern L The Heart      L Outfall        |
        | tidal feeding  | feeding, sump  | sump, S3       | vista, S1      |
        | food beds      | food on volute | food, C accent | r31's shaft    |
        +----------------+----------------+----------------+----------------+
 =  east-west link       ||  north-south link (narrow)     L, LLLL  Lintel-wide link
 *  live hidden pipe (secret S2)                            XX  the Heart flap: opens from r22 only
 Line 4 of each cell: the room's dominant light. Ranges for every link: table 1.2.
```

### 1.2 Links

All 19 links with exact ranges. `L` marks a Lintel corridor.

| Link | Edge | Range | What it is | Notes |
| --- | --- | --- | --- | --- |
| r00-r10 | E-W | rows 19-22 | culvert, floor y 23 | the west main runs under it as a hidden line, rows 28-29 |
| r10-r20 | E-W | rows 14-15 | live hidden pipe (secret S2) | drawn as masonry with a dashed hidden line; player only |
| r10-r20 | E-W | rows 18-25 | beam walk, floor y 26 in both | |
| r20-r30 | E-W | rows 11-16 | bearing deck, iron, top y 17 in both | the deck continues as the screen-house gallery |
| r20-r30 | E-W | rows 21-28 | lower floor, top y 29 in both | |
| r01-r11 | E-W | rows 14-19 | gallery walkway, floor y 20 in both | under water from t 111 to 204 |
| r11-r21 | E-W | rows 5-9 | above the high-water gantry | gantry iron is rows 10-11 on both border columns |
| r11-r21 | E-W | rows 12-32 L | east arch, bed y 33 | the arch straddles the edge (section 1.6) |
| r21-r31 | E-W | rows 10-32 L | shaft to spillway, bed y 33 | middle pool runs through rows 28-32 |
| r02-r12 | E-W | rows 7-33 L | colonnade bay, floor y 34 | soffit rows 0-6 continues |
| r12-r22 | E-W | rows 8-32 L | arcade, with the suction main on the bed | |
| r22-r32 | E-W | rows 8-32 L | arcade | |
| r00-r01 | N-S | cols 40-42 | shaft, rungs on x 42 | |
| r20-r21 | N-S | cols 10-12 | rod-house drop, guide chain on x 11 | |
| r30-r31 | N-S | cols 30-43 L | top of the spillway stairwell | |
| r01-r02 | N-S | cols 4-6 | penstock shaft, rungs on x 4 | too narrow for the Shutter (15 px): its one escape |
| r11-r12 | N-S | cols 37-42 | roof well, rungs on x 42 | ref-2's well; at high tide a straight swim |
| r21-r22 | N-S | cols 36-39 | **the Heart flap** (door) | opens from r22 only, then stays open |
| r31-r32 | N-S | cols 28-43 L | bottom of the spillway stairwell | one-way current down from t 180 to 214 |

Closed: r10-r11 only (the gate's head wall: the hub keeps a solid vault over it).

### 1.3 Loops

1. **West ring:** r01 - r11 - r12 - r02 - r01 (walkway, roof well, colonnade, penstock shaft).
2. **East ring:** r20 - r30 - r31 - r21 - r20 (deck, spillway, shaft, rod drop).
3. **Upper ring:** r00 - r10 - r20 - r21 - r11 - r01 - r00. The long dry way home.
4. **Low ring:** r11 - r21 - r31 - r32 - r22 - r12 - r11. From the hub the Heart is two rooms away
   through r12 with or without the flap. From the rod shaft (r21, den D2, the upper hub above it) it
   is three rooms either way round until the flap opens; once it is open the ring shortens to
   r11 - r21 - r22 - r12 - r11.

The room graph has 16 linked room pairs over 12 rooms: cycle rank 5. Every room has at least two
neighbours, so no room is the end of a spoke.

### 1.4 The shortcut

**The Heart flap** (r21/r22, cols 36-39). A non-return flap valve in the ceiling of the Heart, hinged
on its north side. From r21 it is an iron plate at the foot of a short kerbed well in the rod
shaft's bed (cols 36-39, rows 27-35, kerb top y 27, so the middle pool never drains into it), with
no grip; a dashed hidden line drops from it to the Heart. From r22 the player climbs the pump
casing (rungs on x 39, y 2-27) or swims up at high tide, and pushes it: it swings up into r21 and
its counterweight lever falls past the crosshead guide and jams. From then on it stays open (world
state, saved), and r21 to r22 is a climb of rungs on x 39 (r21 rows 28-35, r22 rows 2-27) broken
only by the flap's own 2 tiles, which the walk test's 2-tile rise covers. Before it opens, the rod shaft and den D2 are three rooms from
the Heart (by r11 and r12, or by r31 and r32); after, one. The hub itself is two rooms from the Heart
through r12 either way. The Shutter can use it too once it is open (the flap is 20 px wide): opening it
lets the apex into the rod shaft at high tide. That is the price.

### 1.5 Dens and secrets

| Id | Room | Where | Notes |
| --- | --- | --- | --- |
| D1 | r00 | the whole room: valve chamber x 10-27, y 13-22, bore (28-29, 21-22) | start, the first wake den (1.7); nearest to the west ring |
| D2 | r21 | bore (13-14, 6-7) above the end of the high-water gantry; chamber x 15-26, y 2-8 | the middle den; its sill (row 8) is 2 tiles above the crust row (R1), so it is dry at high tide by two rows |
| D3 | r30 | bore (50-51, 7-8) off a ledge reached by chain; chamber x 52-61, y 2-8 | inside the Lintels' roost |
| S1 | r32 | **air bell**: dome x 4-18, y 2-9 in the ceiling mass, throat x 8-9, y 10-12 | layer 2: needs the tide |
| S2 | r20 | **Gauge Loft**: sealed chamber x 6-16, y 11-15, by the live hidden pipe from r10 | layer 1: needs looking |
| S3 | r22 | **the valve chest**: iron box x 46-53, y 7-14, open only in low slack | layer 3: needs the clock |

Dens follow ref-4 where they can (R1): the bore is the 2 x 2 `O` block (10 px across; a bore may be
any length); each chamber holds a black-iron gate-valve stack taller than it is wide (ref-4: 29 x
61 px), scaled to the chamber: D1 20 x 45 px, D2 and D3 15 x 30 px; the chamber sizes are this
table's, not ref-4's. In a tidal room the bore's sill sits 2 tiles above the room's crust row. A
den's pixels use the den sub-palette over the **den region** (R5f): the flood fill from the room's
`d` tile, bounded by solids and the `O` block, whatever the room's `lut`. A bore passes bodies up
to 10 px: the player and Studs, which may sleep in dens; nothing larger enters (R5d). A secret
counts as found when the player first enters it (the bell above its line, the loft, the chest's
interior); found secrets are saved (1.7).

- **S1 air bell.** The throat's lip is at y 12, 19 tiles above the low line, and nothing in the
  bottom row is climbable (R5b), so at low tide it cannot be reached. From t 80 (flood) to t 236 (ebb) the line is above the lip and
  the player can swim up into it. It never floods: its only opening points down, so it keeps air in
  rows 2-9 with its own line at y 10 (a 40 px pocket). Inside: the one undisturbed colony in the bottom row
  (the densest seam-glow in the row, still with the gaps and ragged edges of art bible section 8,
  and threads hanging in the dome). The throat is 10 px: the Shutter (15 px)
  cannot follow. It is a refuge for the whole flood, and the line inside rises and falls a tile with
  each beat. The engine's vent rule would put this line at the throat's lower lip (row 13), so r32
  pins it at row 10 with a `pocket` prop (`ENGINE.md` 4.3 item 3).
- **S2 Gauge Loft.** In r10 one of the dashed hidden lines in the east wall ends at a broken flange on
  a ledge (x 52-55, y 16-17). It is a real pipe: the player crawls 14 tiles inside masonry (r10 x 56-63,
  r20 x 0-5, rows 14-15) into a sealed chamber above the pump hall's walkway. In it: the master gauge of
  the works, a float on a chain that comes up a hidden line from the Heart, so its pointer stands at
  the tide everywhere in the map (the only place in the top row where the tide is shown directly),
  a dense seam colony, and a view slit onto the flywheel. Rule check: art bible §8, "what looks
  enterable is enterable"; this is the one hidden line that is.
- **S3 the valve chest.** On the Heart's east flank, hung from the soffit. Its clack valve (in its
  east wall, reached from a ledge and rungs) hangs open from the start of low slack until the
  priming knock (t 0 to 35). Inside is dry: the oldest colony in the map on the bolts of the valve
  seat. At the knock the clack drops. A player inside is shut in until the next low slack (about 3.9
  minutes) and is safe there, but it is not a den: it has no `d`, the player cannot rest there and
  it never becomes the wake den. Leaving in time means reading the clock without a clock.

### 1.6 Architecture that crosses edges

Each of these is drawn in both rooms at the same coordinates on the shared edge.

1. **Pump rod.** r20 crank rod (L2, x 30-31) from the flywheel's crank down through the wheel-pit floor
   (hidden line, rows 33-35) -> r21 rod (L2, x 30-31, y 0-35, with the crosshead) -> r22, a hidden
   line through the soffit (rows 0-6), entering the Heart's top cover at x 30-31, y 7. Three rooms,
   one rod.
2. **Header overflow.** r10 tank rim (49, 9) up to y 4-5, east through the r10 east wall (hidden line) ->
   r20 west mass rows 4-5 (hidden) -> the leaking joint at r20 (22, 4) where the spandrel colony starts
   (ref-3's "leaking pipe joint").
3. **Live hidden pipe.** r10 x 56-63, rows 14-15 -> r20 x 0-5, rows 14-15 (S2).
4. **Gallery arcade.** r01, r11 and r21 share one arcade, springing y 14, crowns y 5. The r11 east arch
   straddles the r11/r21 edge: its west jamb and half its crown are in r11 (x 47-63), its east jamb in
   r21 (x 0-8). The high-water gantry (iron, rows 10-11) runs through the arch from r11 x 46-63 into
   r21 x 0-9 and ends three tiles short of den D2's mass, leaving the guide chain on x 11 clear
   (R10); the bore is a jump up from its end.
5. **Roof well.** r11 x 37-42 (kerb top y 27) -> r12 x 37-42, rungs on x 42 in both. In r12 its light
   is ref-2's "three stone steps down the wall".
6. **Rising main.** r12 volute up the west wall (x 2-3) -> r11 walkway block x 2-3, rows 20-35 (hidden
   line), turning east under the gate.
7. **Suction main.** r12 bed (rows 30-32) east through the r12/r22 arcade -> the Heart's suction branch.
8. **Penstock shaft.** r01 x 4-6 -> r02 x 4-6, rungs on x 4 in both.
9. **West main.** r00 rows 28-29 (hidden, full width) -> r10 rows 28-29 under its floor.
10. **Bearing deck.** r20 iron deck rows 17-18 (x 50-63) -> r30 gallery rows 17-18 from x 0.
11. **The spillway.** One stairwell, cols 28-43, from the r30 floor through all of r31 to the r32 bed,
    landings of iron grating (`=`) every 3 rows alternating west (cols 28-35; 30-35 in r30) and
    east (cols 36-42) halves, on world rows 1 more than a multiple of 3, so no landing lies on a
    room's border row: r30 rows 31 W and 34 E; r31 rows 1 W, 4 E, 7 W, ... 31 W, 34 E; r32 rows 1 W,
    4 E, ... 28 E, 31 W, then the bed (y 34). Lintels use it as their stair, 3 rows a step. The
    player cannot jump 3 rows and the walls are below the crust, so a ladder runs beside the
    landings: r30's chain on x 43 (y 3-28) continues as rungs `H` on x 43 (r30 rows 29-35, r31 rows
    0-35, r32 rows 0-33).
12. **Colonnade soffit.** Bottom-row soffit rows 0-6 runs through r02, r12, r22 and r32 at one height.
13. **Stone light down the spillway.** r31's own slit at the top of the stairwell (stone; r30's ash
    slot does not reach it) is marched on the world grid down the stairwell into r32, where it is
    that room's water light (R10).

### 1.7 The run: rest, death, saving, what an outing is for (R4)

Our own loop: nothing here copies another game's sleep-to-save cycle. There is no food threshold
for resting, no cycle counter, no score and no meter.

- **Rest.** In a den region (1.5), hold Down for 1 s to curl up (`CREATURES.md` 3.3). While curled,
  the reserve drains at a quarter of the normal rate and time runs six times faster: the line moves
  in the bore's view and on the gauge board. Any input uncurls. Rest is how the player waits out a
  tide in safety.
- **Wake den.** The last den the player curled up in. The first is D1 in r00, where the game opens.
  Reaching D2 or D3 and curling there moves the wake den and so extends the player's range. S3 is
  not a den.
- **Death.** The body leaves a light-fall where it died. The picture holds for 2 s, then cuts to the
  wake den at the next low slack (cycle second 0 of the next cycle): the clock jumps forward and the
  world is simulated coarsely across the gap. The player wakes curled with reserve 0.35. Nothing
  else is lost or counted: the flap stays open if it was, secrets stay found. What death costs is
  time: the world moved on without you.
- **Saving** (round 2). Saved when the player curls up in a den and when the tab is hidden: wake
  den, reserve, glow, clock, the flap's state, secrets found and the population summary. Restart in
  the pause menu clears it.
- **What an outing is for.** Staying fed, and reaching what only certain tides allow: farther
  feeding grounds as near ones are grazed out (a grazed site takes about 4 tides to recover,
  `CREATURES.md` 1.3), the other two dens (each one reached extends the player's range), the three
  secrets, and the Heart, where the flap can be pushed open from below for good. No collectibles.

## 2. The tide

### 2.1 The clock

The pump-heart in r22 pumps the river in through the outfall (r32) and stalls; the water drains back
out the same way. One cycle, `T = 270 s` (4.5 min):

| Phase | t (s) | Lw (tiles) | The Heart |
| --- | --- | --- | --- |
| Low slack | 0-45 | 103 (bottom row y 31) | silent. Priming knock at t 35: two thuds 0.6 s apart |
| Flood | 45-135 | `103 - 57 x s(u)`, u = (t - 45) / 90 | beats; interval 3.2 s at the ends, 1.8 s at mid-flood (it follows the rise rate) |
| High slack | 135-180 | 46 (middle row y 10) | one slow beat every 8 s |
| Ebb | 180-270 | `46 + 57 x s(u)`, u = (t - 180) / 90 | no beats: drain, gurgle, drips off the crust |

`s(u) = u^2 (3 - 2u)`. Range 57 tiles (285 px); fastest rate 0.95 tiles/s (4.8 px/s) at mid-flood, so
the tide is a deadline, not a chase (the player swims 26 to 32 px/s, the Shutter 40 to 70). Each beat adds a 1 px surge to every
water column in the map, standing water included. Each slack is drawn in `45 +/- 10 s` per cycle
from the world seed; flood and ebb stay 90 s, so a cycle is 250 to 290 s.

Only r01 lags the level: every one of its links is 6 tiles or narrower, so its water follows `Lw`
with a half-life of 10 s (`ENGINE.md` 4.3 item 5). Every other room stands at `Lw` exactly, because
rooms joined by a wide opening share one surface (r11, r21 and r31 are one pool and cannot stand at
three heights). For those rooms the `lag` value (r32 0 s, r12 and r31 2 s, r02 and r22 3 s, r11 and
r21 4 s; "half-life" in the room entries of section 3) delays only the beat's surge and sound in
that room. Rooms keep water up to their lowest outlet (sill pools). Times below are for `Lw` itself
and hold in every room but r01, which follows 10 to 20 s later.

### 2.2 Water in every room

Line rows are in-room (`y`). "Above" means the line is above the room's top edge.

| Room | Low tide line | High tide line | What holds it |
| --- | --- | --- | --- |
| r00 | trough y 24 (fixed) | same | never floods; the den chamber is dry |
| r10 | header tank y 11 (fixed) | same | |
| r20 | wheel pit y 30 (fixed) | same | ref-3 |
| r30 | drum trough y 31 (fixed, x 16-21) | same | |
| r01 | y 29, own sill pool | y 10 | kerb around the penstock shaft mouth, top y 29 (a sill holds its pool with the line on the sill's top row, as the r31 crest does) |
| r11 | y 28, middle pool | y 10 (the crust, ref-1) | the r31 weir crest; the roof-well kerb (top y 27) keeps it out of the well |
| r21 | y 28, middle pool | y 10 | same pool as r11 and r31 |
| r31 | y 28, middle pool | y 10 | weir crest x 22-27, top y 28: the sill of the whole middle pool |
| r02 | y 31 | above; crown pocket x 30-45 keeps air in rows 2-6 (line y 7, 25 px) | |
| r12 | y 31; the volute sump holds y 28 | above; walkway vault x 46-61 keeps rows 2-6 (25 px) | ref-2 is r12 at about t 84 (Lw 80, line y 8); the sump's rims (top y 28) hold 30 px in it at the lowest ebb (R5a) |
| r22 | y 31; the Heart's pit holds y 28 | above; the west vault x 4-12 and the flap shaft x 36-39 (while the flap is shut) keep rows 2-6 | the pit's rims (top y 28) hold 30 px in it at the lowest ebb and strand the Shutter there (R5a) |
| r32 | y 31 | above; air bell (S1) keeps rows 2-9 (line y 10, 40 px) | the outfall is the source: no lag |

At low tide the bottom row is a 15 px sheet over bare beds (line y 31, bed y 34), except in
sumps (R5a). A **sump** is a pit at least 6 tiles deep and 12 tiles wide that keeps 30 px of water
or more at the lowest ebb. There are two, the Shutter's only low-tide homes: the Heart's pit in r22
and the volute sump in r12. Both are stepped (2-row steps up to a rim at y 28, down to the bed
inside) so a Lintel can wade through them and a player can climb out (section 3).

The middle row is "partly flooded" at high tide: rows 0-9 of every middle room stay dry, and that is
where its routes go (r11 and r21 upper exits, the gantry, den D2).

### 2.3 Routes the tide opens and closes

Times are cycle times `t` for `Lw`.

| t (s) | Change |
| --- | --- |
| 0-35 | S3 valve chest open in r22. |
| 0-58 and 257-270 | r02 beds bare (tops y 28-29): a walking feeding ground. Lintels wade the bottom row's 15 px sheets and the sumps' edges. |
| 35 | Priming knock. S3 shuts. Every line in the map twitches twice. Every species answers it (R6, `CREATURES.md` 0.2): Studs below the crust stop grazing and creep above it, Lintels turn toward the r30 roost and start walking, Floats bunch into rafts, Turnkeys roll for high ground. |
| 45-180 | The Heart beats; on the first beat the Shutters uncoil and start to rise: the r21 crosshead strokes 12 rows (y 14 to 26) once per beat, a lift that exists only now; the r20 flywheel turns one revolution per beat. |
| 58 | r02 beds covered: swimming only. |
| 80-236 | r32 air bell (S1) reachable: the line is above its throat lip (y 12). |
| 93-222 | Bottom row fully under water: only the crown pockets (r02 crown, r12 vault, r22 west vault and flap shaft, r32 bell). The Shutter has the whole row. |
| about 101-214 | Middle pool over its sill: r11's two pools and the well merge; the roof well is a straight swim r12-r11 (fast both ways, and the Shutter's road up). r01 follows about 10 s later on both ends. |
| 111-204 | r11 walkway (floor y 20) and the r01-r11 link under water: swim. |
| about 130-185 | Water at the r11 gantry (y 10): the gantry is a walk on the line, the hub's high-water road; r11 and r21 upper exits stay dry. |
| 180 | Turn to ebb: Lintels and Turnkeys come back down within 20 s (R6). |
| 180-214 | Ebb spill: the middle pool pours down the r31 stairwell into r32. One-way current down; climbing the landings against it is slow, swimming up is impossible. |
| 214 | Middle pool back at the weir crest; the spill stops. |

### 2.4 Reading the time (diegetic only)

Nothing is written or drawn on top of the frame (art bible §10). The signs, from most to least direct:

1. **The beat.** Heard and felt; every surface twitches. Silence = low slack; the priming knock = 10 s
   to flood; fast beats = mid-flood; slow single beats = high slack; no beats with dripping = ebb.
2. **The line against the room.** Tick-only gauge boards in every tidal room (r01 x 8, r11 x 23, r21
   x 34, r31 x 20, r02 x 58, r12 x 56, r22 x 48, r32 x 26); the limescale crust at y 10 in the middle
   row is high water; the stain below it darkens toward low water.
3. **The wet band.** 16 px above a falling line, drying at 0.5 px/s: falling means ebb, no band means
   rising. A band that has nearly dried means the line stopped a while ago.
4. **Bead-strings.** Hanging in air at low water, floating up under water: in the hub the curtain under
   the gantry shows at a glance how high the water has been.
5. **Traffic** (R6). At the knock, before any water moves: Studs below the crust stop grazing and
   creep up above it, Lintels turn and walk for the roost, up the spillway, Floats bunch into
   rafts, Turnkeys roll for high ground. On the first beat the Shutters uncoil. At the turn to ebb
   Lintels and Turnkeys come back down within 20 s. Animals going somewhere is the warning.
6. **Upper works.** The r20 flywheel turns only while the Heart beats; dust motes in the r20 and r30
   shafts rise in the flood (air pushed up the works) and settle in the ebb; the Lintels' roost in r30
   fills at high tide.
7. **The Gauge Loft (S2).** The one direct readout, earned.

## 3. Rooms

Accent hue is the ramp that owns the room's dominant light (art bible §2). Food pools: at most 3 per
room. Exits repeat section 1.2 from the room's side. Every room outside a den names one machine 90
px or more across (rubric check 7). A den's valve stack (R1) is a `valve` prop, not the room's
machine; in r00, the den room, it is the machine.

The eight rooms without grids (r10, r30, r01, r21, r31, r12, r22, r32) are given here to the tile,
for assignment 14 to draw (R10). Each entry lists, in in-room tile coordinates: **Solids** (borders,
floors and masses, inclusive ranges; every solid is 2 tiles thick or more, 4.3 rule 3), the
**Machine** and other props as header lines, **Water**, **Climb** (rungs, chains, and which masonry
is climbable under R5b), **Growth** points and pools, **Marks** (homes `s f l h t c`, dens, secrets),
and the **Walk test** the validator must report. Anything not listed is air (`.`). Grid rows 0 and
35 and columns 0 and 63 are the border (4.3 rule 2). Shared-edge tiles match the neighbour's grid in
section 5 or entry here.

### r00 Valve House

- **Role:** den D1, the start and the first wake den. **Biome:** den (`LUT_DEN` over the den region,
  `LUT_ASH` in the antechamber).
- **Dominant light:** the player's own amber on true brick inside the valve chamber; outside the bore a
  single ash slot over the trough. **Accent:** B / O.
- **Set pieces:** a black-iron gate-valve stack 20 x 45 px (x 12-15, y 14-22), taller than it is wide:
  ref-4's 29 x 61 px valve scaled to the 50 px chamber (R1), the only machine in the room, unlit and
  unfed; the verdigris flange round the 10 px bore; a trough with one Float.
- **Food:** two seam points at the trough lip (antechamber only). **Species:** one Float in the trough.
- **Exits:** E rows 19-22 (to r10); S cols 40-42 (to r01, rungs x 42).
- Full grid in section 5.4. All its masonry is climbable (upper works, R5b); nothing here needs to
  stay closed.

### r10 Header Loft

- **Role:** vista and transit, the way to S2. **Biome:** upper, `lut ash`.
- **Dominant light:** the louvre. Six roof grilles (x 16-46) throw six parallel ash bars, leaning, across
  the riveted side of the tank: the only striped light in the map. **Accent:** A.
- **Set pieces:** the header tank, riveted iron, 180 x 50 px, hung from the roof trusses on L2 rods,
  open-topped, standing water at y 11; its overflow pipe up and east (section 1.6 item 2); far halls
  in the west bay show more tanks receding.
- **Machine:** `prop machine L2 14 9 36 10 kind=header-tank` (x 14-49, y 9-18). Its shell is
  play-plane iron, so it holds standing water: end walls `I` x 14-15 and x 48-49, rows 10-18 (rim
  top y 10); bottom `I` x 14-49, rows 17-18; water `~` x 16-47, rows 11-16 (30 px).
- **Solids:** ceiling rows 0-2, all columns. West wall x 0-1, rows 0-18 (the W exit is rows 19-22).
  West floor x 0-29, rows 23-35 (top y 23, the culvert's floor). East floor x 30-63, rows 26-35 (top
  y 26); the 3-row step at x 29 is dry masonry, climbable. East wall x 56-63, rows 2-17, with the
  live hidden pipe `%` x 56-63, rows 14-15 (the secret exit); the E exit rows 18-25 is open at x 63.
  Ledge `#` x 52-55, rows 16-17 (top y 16) against the east wall.
- **Other props:** `prop grille L1 16 0 31 3 light=ash lean=-0.3 steps=3 bars=6`;
  `prop rod L2 20 3 1 7` and `prop rod L2 43 3 1 7` (the tank's hangers);
  `prop farhall L0 2 3 11 16 vp=7,11 steps=0.62,0.38,0.23,0.14` (the west bay);
  `prop pipe L1 49 4 15 6 kind=copper-overflow to=E` (from the rim at (49, 9) up to rows 4-5 and
  east, hidden inside the east wall; its partner is r20's `from=W` pipe on rows 4-5);
  `prop pipe L1 0 28 64 2 hidden=1 kind=west-main from=W` (under the floor, from r00);
  `prop flange L1 52 14 2 2 kind=broken-flange` (the S2 mouth).
- **Climb:** rungs `H` x 13, rows 9-22 (west floor to the tank's west rim) and x 50, rows 9-25 (east
  floor to the east rim). All masonry is climbable (upper works): the step at x 29 and the east
  wall's face.
- **Growth:** `+` under the tank's leaking bottom seam, touching its iron: (18,19), (25,19), (33,19),
  (41,19), (46,19); `!` below the same leak, two strings (a dry room has three at most, R11):
  (22,19), (37,19); `*` down the east wall where the overflow drips: (55,5), (55,8), (55,11). Pools
  A (32,21), B (54,9).
- **Marks:** `f` (24,11), (39,11) on the tank's top water row; `s` (40,25) on the east floor, (53,15)
  on the ledge. No hunters.
- **Water:** the tank, `~`, line y 11, fixed. `tide - -`, `lag 0`.
- **Exits:** W rows 19-22 (r00); E rows 14-15 secret, rows 18-25 (r20).
- **Walk test:** W and E (rows 18-25) reach each other over the floors and the step, or by the rungs
  and the tank rim. The secret exit is reached from the x 50 rungs (the ledge top is level with
  row 15 and one tile east) and leads only to S2. No tide-gated route.

### r20 Pump Hall

- **Role:** upper hub (three links, one secret). **Biome:** upper. This is ref-3.
- **Dominant light:** the ash shaft from the barred slot (x 32-39) leaning left 0.28 px per px in three
  steps across the flywheel; while the Heart beats, the turning spokes chop it into a slow flat strobe
  (one revolution per beat). **Accent:** A.
- **Set pieces:** the 130 px flywheel (centre (41, 17), r 13 tiles), its crank and the rod down to
  r21; the wheel pit (x 24-51, water y 30-32); two round bays behind; a hoist chain in the foreground;
  the Gauge Loft (S2) inside the west mass.
- **Food:** spandrel seam run from the leak at (22, 4) down to (22, 16), out of the player's reach (a
  Stud pasture: Studs walk walls). It stays out of reach under R5b: the west mass's face (x 21) ends
  at row 17, 8 rows above the walkway floor (y 26), past a 2-tile jump, so there is nothing to
  climb from. Thread fringe under the mass (three strings, R11); rivet-buttons under the bearing
  deck; the loft colony. 3 pools.
- **Species:** Studs on the deck and floor, a Float on the pit. No hunters in round 1: the drop to
  r21 is too narrow for Lintels and the room never floods; a Turnkey's home is among the flywheel's
  bosses (round 2, section 7).
- **Exits:** W rows 14-15 secret, 18-25 (r10); E rows 11-16 and 21-28 (r30); S cols 10-12 (r21).
- Full grid in section 5.3.

### r30 Screen House

- **Role:** den D3 and the Lintels' high-tide roost. **Biome:** upper, `lut ash` (the den region
  uses `LUT_DEN`, R5f).
- **Dominant light:** food light on the drum screen, a jammed rotating screen 120 px across: rivet-
  buttons on its iron frame and spokes, and three bead-strings hanging from the leaking spray pipe
  over it (R11: at most three in an upper-works room, each below a leak, beaded, hot-tipped, never a
  curtain). The brightest food the player sees from a dry room. **Accent:** E / V. One ash slot in
  the roof over the drum is the secondary; it falls on the drum and the trough and does not reach
  the stairwell, so no ash light goes down into r31.
- **Machine:** `prop machine L2 14 3 27 26 kind=drum-screen cx=27 cy=15 r=12` (x 14-40, y 3-28).
- **Solids:** ceiling rows 0-1, all columns. West wall x 0-1, rows 0-10 and 19-20 (W exits rows 11-16
  and 21-28). Gallery `I` x 0-7, rows 17-18 (top y 17), the end of r20's bearing deck. Floor x 0-29
  and x 44-63, rows 29-35 (top y 29); between them the stairwell opening, cols 30-43, open to the
  border. Drum trough sunk in the floor: x 16-21, rows 29-32 open (water `~` in rows 31-32), its
  floor rows 33-35. East mass x 50-63, rows 2-28, holding den D3. Ledge `#` x 44-49, rows 9-10 (top
  y 9) against the mass.
- **Den D3:** chamber x 52-61, rows 2-8 (50 x 35 px), floor top y 9; bore `O` (50-51, 7-8), its sill
  level with the ledge top; `d` (54,8); `prop valve L2 58 3 3 6 kind=gate-valve` (15 x 30 px);
  `prop flange L1 49 6 4 4 kind=bore-flange`.
- **The stairwell's top:** landings `=` row 31, cols 30-35, and row 34, cols 36-42 (section 1.6 item
  11).
- **Other props:** `prop grille L1 20 0 6 2 light=ash steps=3` (over the drum, straight down).
- **Climb:** chain `|` x 43, rows 3-28, from the ledge's height down to the floor opening, continuing
  as rungs `H` x 43, rows 29-35, down the stairwell. Rungs `H` x 8, rows 17-28, from the floor to the
  gallery's end. All masonry is climbable (upper works), but the east mass's face is 18 rows from
  the floor to the ledge, past the 10-tile climb: the chain is the way to D3. Lintels cannot climb
  chains.
- **Growth:** `+` on the drum (inside its box): (17,10), (24,6), (35,11), (31,22), (19,24); `!` under
  the roof, below the spray pipe: (22,2), (27,2), (33,2); `*` at the trough lip: (15,28), (22,28).
  Pools A (27,12), B (18,27).
- **Marks:** `s` (24,28) on the floor before the drum, (46,8) on the ledge; `f` (18,31) on the trough's top water
  row. The roost is behaviour, not a mark.
- **Species:** Lintels roost here from their arrival (about t 100: the walk from the bottom row after
  the knock takes about a minute) until the turn to ebb (t 180), leaving within 20 s (R6). They
  stand among the drum frames on the floor x 9-29 (headroom rows 2-28 clear; they straddle the
  6-tile trough) and on the top landings; up to three. Studs. A den among sleeping hunters: the
  bore is too small for them (R5d), but leaving is a walk under their pits.
- **Water:** drum trough y 31, fixed. `tide - -`, `lag 0`.
- **Exits:** W rows 11-16 and 21-28 (r20); S cols 30-43 L (r31).
- **Walk test:** the two W exits reach each other by the rungs on x 8; the S exit by the landings
  and the x 43 rungs; D3 by the chain and the ledge. No tide-gated route.

### r01 West Sluice

- **Role:** feeding ground, the nursery. Its links are 3, 6 and 3 tiles: no Lintel can enter, and the
  Shutter has an "avoid" weight here, written `weights shutter=avoid` in the header (R5e). **Biome:**
  tidal, `lut dry`.
- **Dominant light:** a bead curtain under the penstock headbeam, lit food hanging over the channel
  at low tide and floating up the face of the gates at high. **Accent:** E / V. Cold slot light is
  secondary.
- **Machine:** three penstock gates on screw spindles with their headbeam,
  `prop machine L2 10 4 41 27 kind=penstock-gates` (x 10-50, y 4-30, 205 x 135 px). The headbeam is
  play-plane iron: `I` x 10-38, rows 11-12.
- **Solids:** ceiling rows 0-1 except cols 40-42 (the shaft from r00). West wall x 0-1, full height.
  East wall x 62-63, rows 0-13 and 20-35 (E exit rows 14-19). Walkway `#` x 40-61, rows 20-21 (top y
  20), from the E exit to the foot of the r00 rungs. Channel bed x 9-61, rows 33-35 (top y 33). The
  penstock shaft's kerbed mouth: kerb `#` x 2-3 and x 7-8, rows 29-35 (top y 29); the shaft x 4-6,
  rows 29-35, is open to the border (the S exit). Air above the kerb, x 2-8, rows 2-28.
- **Other props:** `prop grille L1 46 0 6 2 light=stone steps=3`; `prop gauge L1 8 10 1 19`;
  header line `weights shutter=avoid`.
- **Water:** low y 29, the channel's own sill pool held by the kerb (it overflows down the penstock
  shaft); high y 10; `lag 10` (the half-life of 2.1). Channel 20 px deep at low tide.
- **Climb:** rungs `H` x 42, rows 0-19 (from r00, down to the walkway); x 39, rows 20-32 (from the
  walkway's west end down to the channel bed); x 4, rows 29-35 (down the penstock shaft, continuing
  in r02). Masonry above the crust (rows 2-9: the west wall, the north wall) is climbable; nothing
  below row 10 is, and the headbeam and gates are iron. Nothing here needs to stay closed.
- **Growth:** `!` under the headbeam: (13,13), (16,13), (20,13), (25,13), (28,13), (34,13) (a tidal
  room's curtain, uneven); `*` on the kerb below the crust: (3,28), (9,30), (9,32); `+` on the gate
  leaves (inside the machine's box): (15,22), (30,18), (46,24). Pools A (22,15), B (6,27), C
  (42,24).
- **Marks:** `f` (20,29), (33,29), (50,29); `s` (30,10) on the headbeam (a gate behind it), (2,28)
  on the kerb.
- **Exits:** N cols 40-42 (r00); E rows 14-19 (r11); S cols 4-6 (r02).
- **Walk test:** N to E by the x 42 rungs and the walkway; the walkway to the channel by the x 39
  rungs; over the kerb (its top is the line) and down the x 4 rungs to S. At high tide everything
  below row 10 is swum.

### r11 Gate Gallery

- **Role:** hub: four links, the most traffic. **Biome:** tidal. ref-1 is this room at low tide (R1).
- **Dominant light:** food light on the sluice gate (rivet-buttons on the leaf, the curtain under the
  gantry), held inside the gate's bay. Secondary: cold stone light from the barred slot in the east
  arch's crown (x 52-58), three steps, and the far halls through the arch. **Accent:** V.
- **Set pieces:** the sluice gate, 100 x 140 px in guides with rack and hand-wheel (L2, x 20-39,
  y 3-30); the high-water gantry (iron, rows 10-11, x 14-43 and 46-63) carrying the hand-wheel; the
  east arch straddling the edge; the roof-well kerb (x 35-44); the lip step and the walkway.
- **Food:** five rivet points on the gate leaf (R2: a machine in a captured room carries its own
  growth points; `+` is legal inside the machine's box), curtain threads under the gantry (y 12),
  two rivet points on it, seam points on the lip and the kerb, inside the well. 3 pools.
- **Species:** Floats on both pools; Studs on the gantry; Lintels wade the east pool at low tide (ref-1
  has one standing in the arch); the Shutter comes up the roof well at high tide. A Turnkey's home is
  on the gate's hand-wheel (round 2, section 7).
- **Water:** low y 28, high y 10, half-life 4 s. A `drain` joins the west pool and the east pool
  (R5e), so the west pool stands at the weir's row 28, not at the kerb top. Full grid in section
  5.1.
- **Exits:** W rows 14-19 (r01); E rows 5-9 and 12-32 L (r21); S cols 37-42 (r12).

### r21 Rod Shaft

- **Role:** gauntlet (vertical), den D2. **Biome:** tidal, `lut dry` (the den region uses
  `LUT_DEN`, R5f). ref-4 is den D2 at high tide (R1).
- **Dominant light:** the tide itself. Cold stone light from the room's own slit at the top of the
  rod drop (cols 10-12) falls down the drop onto the line, so the line is the brightest thing in the
  shaft and climbs it in the flood, throwing caustic dashes up the walls. Ash stays in the upper
  works (art bible §2), and r20's own slot (x 32-39, leaning left) does not reach the drop, so r21
  carries its own light prop (R10). **Accent:** T.
- **Machine:** the pump rod and its crosshead in their guide frame,
  `prop machine L2 24 0 18 36 kind=crosshead` (x 24-41, full height, 90 x 180 px): the rod (x 30-31,
  from r20's crank to the Heart's top cover), two iron guide columns (x 24-25 and x 40-41) and the
  crosshead, an iron platform 6 x 2 tiles (x 28-33) that strokes y 14-26 once per beat. The
  crosshead is a mover (`world/movers.ts`, round 2); in round 1 it is drawn at the bottom of its
  stroke and does not collide.
- **Solids:** ceiling rows 0-1 except cols 10-12 (the drop from r20). West border x 0-1: rows 0-4 and
  33-35 `#`, rows 10-11 `I` (the gantry); W exits rows 5-9 and 12-32. East border x 62-63: rows 0-9
  and 33-35 (E exit rows 10-32). Bed rows 33-35 (top y 33). Gantry `I` x 0-9, rows 10-11 (top y 10),
  the end of r11's high-water gantry, three tiles short of the guide chain (R10). Den mass `#` x
  13-28, rows 0-11. Ledge `#` x 8-27, rows 17-18 (top y 17), under the den mass; a Lintel walking the
  bed ducks under it (14 rows clear). The flap well: cols 36-39, rows 27-35 open, inside a kerb `#` x
  34-35 and x 40-41, rows 27-35 (top y 27, one row above the low line, so the middle pool never
  drains through the flap once it is open), with 2-row steps on both sides so a Lintel walking the
  bed can cross it, straddling the 4-tile well: `#` x 30-31 (top y 31) and x 32-33 (top y 29) to the
  west, x 42-43 (y 29) and x 44-45 (y 31) to the east, each down to the bed. The flap itself (`X`)
  is r22's rows 0-1, below the well.
- **Den D2:** bore `O` (13-14, 6-7) in the den mass's west face; its sill (row 8) is 2 tiles above
  the crust row (row 10), as R1 asks, so the den is dry at high tide by two rows; chamber x 15-26,
  rows 2-8 (60 x 35 px), floor top y 9, one row below the bore's invert; `d` (16,8);
  `prop valve L2 22 3 3 6 kind=gate-valve` (15 x 30 px); `prop flange L1 11 5 4 4
  kind=bore-flange`. From the gantry's end (x 9, top y 10) a jump of 2 up and 4 across lands on the
  bore's sill (x 13, top y 8); or step off the chain.
- **Other props:** `prop slit L1 10 0 3 1 light=stone steps=3` (R10); `prop arch L1 0 5 9 28
  springing=14` (the east arch's east half, section 1.6 item 4); `prop gauge L1 34 10 1 17`.
- **Climb:** guide chain `|` x 11, rows 0-16, continuing r20's chain on x 11, from the drop to the
  ledge (top y 17). Rungs `H` x 39, rows 28-35, in the flap well. Masonry above the crust (rows 2-9:
  the den mass's west face, the north wall) is climbable; nothing below row 10 is, and the gantry and
  guides are iron.
- **The tide-gated route, closed under R5b:** from the pool (line y 28) to the ledge (top y 17) and
  so to the chain, the gantry and the den. It opens only when the water is up to about row 19 (swim
  and breach), or, from round 2, while the Heart beats (t 45-180), by riding the crosshead: near the
  top of its stroke its deck passes y 17, level with the ledge's east end (x 27/28). At low slack and
  through the ebb the ledge stays out of reach: it is masonry below the crust, so climbing does not
  open it, and it is 11 rows above the line. At low tide the way up from the pool is through r11 (its ladder
  at x 45 to the gantry).
- **Growth:** `+` on the crosshead frame (inside the machine's box, all below the crust): (26,12),
  (35,16), (29,24), (38,20); `*` at the bed: (8,32), (20,32), (46,32), (54,32). Pools A (31,18), B
  (14,30), C (50,30).
- **Marks:** `s` (33,28) on the kerb's west step, in the guide frame, (20,16) on the ledge; `f`
  (20,28), (47,28).
- **Species:** Studs on the crosshead (from round 2 they ride it); Floats ride the line up and down
  the shaft; Lintels pass through at low tide between r11 and r31; the Shutter at high tide (and
  through the flap once it is open).
- **Water:** low y 28 (the middle pool, 25 px over the bed), high y 10, half-life 4 s. The flap well
  keeps its own sill pool to row 27 at low tide, until the flap opens and it drains into r22.
- **Exits:** N cols 10-12 (r20); W rows 5-9, 12-32 L (r11); E rows 10-32 L (r31); S cols 36-39
  `door=flap22` (r22; it opens from r22 only).
- **Walk test:** low tide: W lower, E and S reach each other through the pool and along the bed (S
  up the steps, over the kerb and down the x 39 rungs, to the closed flap); W upper, N and D2 reach each other by the gantry and the
  chain. High tide: all exits and D2 by swimming. D2 is reached in both states.

### r31 Spillway

- **Role:** gauntlet and feeding ground: the Lintels' stair. **Biome:** tidal, `lut dry`.
- **Dominant light:** a column of cold stone light from the room's own slit at the top of the
  stairwell, falling the whole stairwell and laid on each landing as one flat step, three steps
  from top to bottom. In the ebb the spill falls through it as a lit sheet. The shaft goes on down
  into r32 (section 1.6 item 13). **Accent:** S.
- **Machine:** a tilting weir gate with its counterweight arm (R10),
  `prop machine L2 8 12 20 19 kind=weir-gate` (x 8-27, y 12-30, 100 x 95 px): an iron flap hinged on
  the weir crest, its arm rising west to the counterweight near (10,13). It is L2: the crest under it
  is the play-plane sill.
- **Solids:** ceiling rows 0-1 except cols 30-43 (to r30). West border x 0-1, rows 0-9 and 33-35 (W
  exit rows 10-32). The gauge tower, solid x 44-63, rows 0-35 (no east exit). Bed x 0-21, rows 33-35
  (top y 33). Lintel step `#` x 20-21, rows 31-35 (top y 31). Weir crest `#` x 22-27, rows 28-35 (top
  y 28), the sill of the whole middle pool. The stairwell, cols 28-43, open from row 2 (cols 30-43
  from row 0) to the border, where it continues into r32.
- **The stairwell:** landings `=` on rows 1 (cols 30-35), 7, 13, 19, 25, 31 (west, cols 28-35) and
  rows 4, 10, 16, 22, 28, 34 (east, cols 36-42); rungs `H` x 43, rows 0-35 (section 1.6 item 11). A
  Lintel's way up from the pool: bed (y 33) to the step (y 31) to the crest (y 28) to the west
  landing on row 31, then the landings, 3 rows a step.
- **Other props:** `prop slit L1 30 0 14 1 light=stone steps=3`; `prop gauge L1 20 10 1 18`.
- **Water:** low y 28 west of the crest (25 px over the bed), high y 10, half-life 2 s. From t 180 to
  214 the pool spills over the crest and down the stairwell: a one-way current; climbing the rungs
  against it is slow, swimming up is impossible.
- **Climb:** rungs x 43. Masonry above the crust (rows 2-9) is climbable; nothing below row 10.
  Nothing here needs to stay closed.
- **Growth:** `+` on the weir gate (inside its box): (12,15), (18,20), (24,24), (14,26); `*` on the
  step and the crest face below the crust: (21,30), (19,32). Pools A (16,20), B (20,30).
- **Marks:** `t` (2,6) (a Turnkey home, round 2: clamped on the west wall above the high line, by the
  counterweight's winch wheels); `s` (10,32) on the bed under the gate, (38,3) on the landing of row 4; `f` (8,28),
  (16,28).
- **Species:** Lintels (up after the knock, down within 20 s of the ebb), Studs on the landings'
  frames, Floats on the pool. The Shutter at high tide.
- **Exits:** N cols 30-43 L (r30); W rows 10-32 L (r21); S cols 28-43 L (r32).
- **Walk test:** W to S over the crest and down the landings or rungs; N by the x 43 rungs; at high
  tide all by swimming.

### r02 Low Beds

- **Role:** the tidal feeding ground. **Biome:** drowned. ref-6 is this room at low tide (R1, R3):
  bare feeding beds lit by food alone under dark air, never a generic dark cave.
- **Dominant light:** food on the bared beds at low tide under dark air: a field of rivet-buttons on
  fallen penstock plates, seam-glow climbing the brick beds' faces from the channels. At flood the
  same pools light the water from below. **Accent:** E.
- **Set pieces:** a fallen valve disc 115 px across lying half-buried across beds B and C (L2); two
  colonnade piers (L2); the crown pocket in the soffit (x 30-45, rows 2-6); the ledge and ladder under
  the penstock shaft.
- **Food:** 6 rivet, 5 seam and 3 thread points on beds A to C. 3 pools.
- **Species:** Studs graze bed B; Floats work the channels; Lintels wade in from r12 at low tide (the
  15 px sheet is inside their band, R5a); the Shutter sweeps through in the flood. A Lintel home
  (`l`) is on the east floor.
- **Exits:** N cols 4-6 (r01); E rows 7-33 L (r12).
- **Water:** low y 31, high above (crown pocket), half-life 3 s. Full grid in section 5.2. Nothing is
  climbable (bottom row, R5b); the grid's ladders are its only climbs.

### r12 Volute Cistern

- **Role:** feeding ground for the brave, at flood; at low tide the home of one Shutter, in its
  sump. **Biome:** drowned, `lut dry`. ref-2 is this room at flood (R1).
- **Dominant light:** food on the pump volute under water (rivet-buttons and beaded seams, six grazed
  discs), the room's three submerged pools. Secondary: the roof well's own stone light, ref-2's
  three stone steps down the wall (R10: nothing in r11 shines down the well). **Accent:** V, with the
  Shutter's carmine the thing you watch.
- **Machine:** the volute casing, `prop machine L2 4 9 19 19 kind=volute` (x 4-22, y 9-27, 95 x 95 px),
  its suction mouth over the sump. `volute.ts` is required in round 1 (R10).
- **Solids:** soffit rows 0-6, all columns, except the roof-well shaft (cols 37-42, rows 0-6) and the
  walkway vault (x 46-61, rows 2-6). West border x 0-1: open rows 7-33 (W exit), solid rows 34-35.
  East border x 62-63: rows 7 and 33 solid (the arcade's jamb and sill), open rows 8-32. Bed rows
  34-35 (top y 34). Vault shelf `#` x 50-61, rows 7-8 (top y 7) under the vault's east part; x 46-49,
  rows 7-8 stay open, the way up into the vault.
- **The volute sump** (R5a), in front of the volute, in section like the Heart's pit: outer steps `#`
  x 4-5 (top y 32) and x 6-7 (top y 30); rim x 8-9 (top y 28); inner steps x 10-11 (y 30) and x 12-13
  (y 32); floor x 14-27 (the bed, y 34: 14 tiles at full depth); inner steps x 28-29 (y 32) and x
  30-31 (y 30); rim x 32-33 (y 28); outer steps x 34-35 (y 30) and x 36-37 (y 32). Every step block
  runs down to the bed. At the lowest ebb it holds water to row 28: 6 rows, 30 px over its floor,
  22 tiles between the rims. A Lintel wades through it (2-row steps, 30 px of water); a player swims
  it, over a coiled Shutter.
- **Gallery:** iron grating `=` x 8-41, row 9, over the volute's crown, from the roof-well rungs (x 42)
  to rungs `H` x 7, rows 9-29, which stand on the outer step (x 6-7): the player's dry way across the
  room at low tide, in plain view. A Lintel's body passes it (gratings never block it).
- **Other props:** `prop slit L1 37 0 6 1 light=stone steps=3` (R10); `prop pier L2 24 7 5 27` and
  `prop pier L2 52 7 5 27` (the near piers, 25 px); `prop farhall L0 29 7 23 27 kind=colonnade
  vp=40,8 steps=0.62,0.38,0.23,0.14` (between the piers, its vanishing point on ref-2's flood line);
  `prop arch L1 46 2 16 5 kind=vault-crown`; `prop gauge L1 56 7 1 27` (on the east pier);
  `prop pipe L1 2 0 2 10 hidden=1 kind=rising-main to=N` (up into r11's walkway block);
  `prop pipe L1 38 31 26 2 kind=suction-main to=E` (along the bed into r22).
- **Climb:** rungs `H` x 42, rows 0-33 (the roof well, continuing r11's, down to the bed); rungs x 7.
  Nothing is climbable (bottom row, R5b). The vault is reached only by swimming at high tide (from the
  bed it is 26 rows up with no hold), so its gate is the tide.
- **Growth:** `+` on the volute (inside its box): (8,14), (15,11), (20,19), (12,22), (18,25); `*` up
  one arris of each pier: (24,18), (24,24), (56,16), (56,22). Pools A (13,17), B (26,23), C (55,20).
- **Marks:** `h` (20,33) on the sump's floor; `l` (48,33) (a Lintel home, in the 15 px sheet); `f`
  (46,31), (58,31); `s` (6,29) on the outer step, before the volute, (54,33) at the east pier's foot.
- **Species:** Floats on the line, Studs on the volute, Lintels at low tide, one Shutter coiled in the
  sump at low tide and abroad at high.
- **Water:** low y 31 (15 px over the bed) outside the sump, y 28 in it; high above, with the vault
  pocket (rows 2-6, line y 7, 25 px: the shelf top is level with that line, so a player can stand
  in air there). Half-life 2 s.
- **Exits:** N cols 37-42 (r11); W rows 7-33 L (r02); E rows 8-32 L (r22).
- **Walk test:** low tide: W to E through the sump or over the gallery; N by the x 42 rungs. High
  tide: all by swimming, and the vault.

### r22 The Heart

- **Role:** secret (S3), the first Shutter's home; the shortcut. **Biome:** drowned, `lut dry`.
- **Dominant light:** food on the casing's flange bolts and the threads floating up in the pit pool,
  kept sparse. Carmine is the accent, not a light: it never casts (art bible §2, §4) and stays
  inside the Shutter's 48 px. At low tide the Shutter lies coiled in the Heart's pit (its sump,
  R5a), and a coiled Shutter leaks carmine from every bend: the thing you look at in the room.
  **Accent:** C.
- **Machine:** the pump-heart, a double-acting pump body 160 x 105 px,
  `prop machine L2 14 7 32 21 kind=pump-heart` (x 14-45, y 7-27), standing over its pit, with the
  rod entering its top cover at x 30-31 and the suction branch from r12 on the bed.
- **Solids:** soffit rows 0-6, all columns, except the west vault (x 4-12, rows 2-6) and the flap
  shaft (cols 36-39, rows 2-6). The flap `X` cols 36-39, rows 0-1. Borders x 0-1 and x 62-63: rows 7
  and 33 solid, open rows 8-32 (W and E exits). Bed rows 34-35 (top y 34).
- **The Heart's pit**, the sump (R5a), under the pump, stepped like r12's: outer steps `#` x 14-15 (top
  y 32) and x 16-17 (y 30); rim x 18-19 (y 28); inner steps x 20-21 (y 30) and x 22-23 (y 32); floor
  x 24-38 (the bed, y 34: 15 tiles at full depth); inner steps x 39-40 (y 32) and x 41-42 (y 30); rim
  x 43-44 (y 28); outer steps x 45-46 (y 30) and x 47-48 (y 32). At the lowest ebb it holds water to
  row 28: 30 px over its floor, 23 tiles between the rims. The stranded Shutter coils here; a Lintel
  may wade past it (30 px is under 45, `CREATURES.md` 2.5).
- **The valve chest (S3):** an iron box `I` x 46-53, rows 7-14, hung from the soffit, walls 2 thick;
  its dry interior x 48-51, rows 9-12. The clack `X` x 52-53, rows 11-12, in its east wall
  (`prop door L2 52 11 2 2 id=clack22 state=open`; the clock opens it at the start of low slack and
  drops it at the knock, a mover in round 2; in round 1 it stands open). Outside, a ledge `#` x
  54-58, rows 13-14 (top y 13), reached from the bed by rungs `H` x 59, rows 11-33. A Lintel passes
  under the chest and ledge ducking (19 rows from the bed).
- **Gallery:** iron grating `=` x 22-38, row 12, across the pump's front, between rungs `H` x 21, rows
  12-27 (from the west rim, a one-tile gap) and the casing rungs `H` x 39, rows 2-27, which go on up
  the flap shaft to the flap. From the east rim (x 43) the x 39 rungs are a 3-tile jump. This is the
  player's dry way across the pit, and its way to the flap at low tide without entering the
  Shutter's water.
- **Other props:** `prop door L2 36 0 4 2 id=flap22 opens-from=S state=closed`; `prop rod L2 30 0 2 7
  hidden=1 kind=pump-rod to=N`; `prop pipe L1 0 31 14 2 kind=suction-main from=W`; `prop arch L1 4 2
  9 5 kind=vault-crown`; `prop gauge L1 48 15 1 16`.
- **Climb:** rungs x 21, x 39, x 59. Nothing is climbable (bottom row, R5b): the chest, the gallery
  and the flap are reached only by those rungs or by swimming.
- **Growth:** `+` on the casing (inside the machine's box): (17,12), (25,9), (37,15), (42,18); `!`
  hanging from the pump body's lower edge (row 27) into the pit pool, where they float up: (28,28),
  (34,28); the chest's colony, `+` touching its iron: (48,9), (51,10), (49,12). Pools A (28,12), B
  (31,30), C (49,11) masked to the chest.
- **Marks:** `h` (31,33) on the pit's floor; `f` (8,31), (56,31) on the room's line (Floats drift onto
  the pit pool from there); `s` (24,11) on the gallery, (44,27) on the east rim, both before the
  casing.
- **Species:** the Shutter (home); Floats on the pit pool; Studs on the casing.
- **Water:** low y 31 over the bed, the pit y 28; high above, with two pockets: the west vault
  (rows 2-6, line y 7) and, while the flap is shut, the flap shaft (rows 2-6, line y 7). Half-life
  3 s.
- **Exits:** N cols 36-39 `door=flap22` (to r21, opens from here); W rows 8-32 L (r12); E rows 8-32 L
  (r32).
- **Walk test:** low tide: W to E through the pit or by the gallery; the flap from the top of the
  x 39 rungs; S3 by the x 59 rungs while the clack is open. High tide: all by swimming. The flap
  opens from this side only.

### r32 Outfall

- **Role:** vista and secret (S1). **Biome:** drowned, `lut dry`.
- **Dominant light:** no side light (R10). The outfall arch (x 44-61, y 8-33) shows the outside as a
  far hall whose far end is pale grate haze; it casts no light into the room. The room's water light
  comes down the spillway from r31's slit (section 1.6 item 13), laid on the water at the foot of the
  stair; under the full flood `S(x)` comes from r31 (`ENGINE.md` 4.2 item 11). **Accent:** S.
- **Machine:** the bar screen across the arch, with its fallen raking arm lying across the bed at its
  foot, `prop machine L2 44 8 18 26 kind=bar-screen` (x 44-61, y 8-33, 90 x 130 px). It is L2: the
  arch is open water and air up to the east border, which is solid. No exit east.
- **Solids:** soffit rows 0-6, all columns, except the spillway shaft (cols 28-43); row 7 solid at x
  0-1 and x 44-63 (the W arcade's jamb and the arch's head). The air bell's ceiling mass `#` x 2-21,
  rows 7-12, under the soffit, with the dome x 4-18, rows 2-9, hollowed out of mass and soffit, and
  the throat x 8-9, rows 10-12. West border x 0-1: open rows 8-32 (W exit), solid rows 33-35. East
  border x 62-63, full height. Bed rows 34-35 (top y 34).
- **The spillway's foot:** landings `=` on rows 1, 7, 13, 19, 25, 31 (west, cols 28-35) and 4, 10, 16,
  22, 28 (east, cols 36-42); rungs `H` x 43, rows 0-33 (section 1.6 item 11). Below the soffit the
  stair stands free on its iron frame (L2).
- **S1 air bell:** the dome (x 4-18, rows 2-9) with its floor (top y 10) either side of the throat;
  `prop pocket 11,5 line=10` pins its line (R5e). Inside: the bottom row's one undisturbed colony.
- **Other props:** `prop farhall L0 44 8 18 26 kind=outfall vp=52,31 steps=0.62,0.38,0.23,0.14
  haze=1`; `prop arch L1 44 8 18 26 kind=outfall-arch`; `prop gauge L1 26 8 1 25`.
- **Climb:** rungs x 43. Nothing is climbable (bottom row, R5b). The bell's throat lip (row 12) is 19
  rows above the low line with no hold: it is reached only from t 80 to 236, by swimming. That route
  stays closed at low tide because everything here is below the crust.
- **Growth:** `*` at the spillway's foot, on the bed: (24,33), (33,33), (41,33); `+` on the screen and
  its sill (inside the machine's box): (46,30), (52,26), (58,31); the bell colony: `*` (4,5), (11,2),
  (18,7), (13,9) and `!` (15,2). Pools A (11,6) masked to the bell, B (34,30), C (53,28).
- **Marks:** `c` (20,33), the Caisson's home (round 3; 13 columns and 9 rows clear around it); `f`
  (14,31), (50,31); `s` (26,33) on the bed, (50,33) at the screen's foot.
- **Species:** Lintels arrive down the spillway at low tide; Floats come in on the flood; the Shutter
  passes on its way to the river side and back; the Caisson walks the bottom row from here.
- **Water:** low y 31 (15 px over the bed), high above (the bell keeps rows 2-9, line y 10, 40 px).
  The outfall is the source (`source r32 E`): half-life 0.
- **Exits:** N cols 28-43 L (r31); W rows 8-32 L (r22).
- **Walk test:** low tide: W to N along the bed and up the landings or the x 43 rungs; S1 not
  reached. High tide: all by swimming; S1 through the throat.

## 4. Room file format

One file per room, `src/prototypes/ebblight/world/rooms/rCR.room`, and one
`src/prototypes/ebblight/world/world.map` holding the `world` block below (paths from `ENGINE.md`
section 1). Plain text, `#` starts a comment in header lines.

### 4.1 Header

```text
id r11                         # required, must match the file name
name Gate Gallery
biome tidal                    # upper | den | tidal | drowned
role hub                       # hub | feeding | gauntlet | den | secret | vista
lut dry                        # dry | ash | den: the LUT above the line; below the line is always LUT_WET
tide 28 10                     # low and high line rows; '-' for none, 'above' for a drowned room's high
lag 4                          # seconds: in r01 the level's half-life, elsewhere the delay of the beat's surge (2.1)
exit E 12-32 lintel            # one line per opening: side, range, flags (lintel, secret, door=<prop id>)
pool A 27 18                   # food-light group centres, at most 3
weights shutter=avoid          # optional (R5e): per species attract | avoid | forbid (r01's line shown)
prop machine L2 20 3 20 28 kind=sluice-gate
prop drain 28,31 54,31         # two pools share a level (r11's west and east pools)
grid
...36 lines of 64 characters...
end
```

`prop <kind> <layer> <x> <y> <w> <h> [key=value ...]`, tiles, the rectangle the prop's painter owns.
Kinds: `machine` (the room's one colossal machine: `kind=` names its painter), `arch`, `bay`, `pier`,
`farhall` (L0, with `vp=x,y` and `steps=`), `grille` (a light source over solid tiles: `light=ash|stone`,
`lean=`, `steps=`), `gauge` (tick board), `pipe` (`hidden=1` for a dashed line inside solid, `to=` the
edge it leaves by), `rod`, `chain` and `fg` (L5 foreground), `flange`, `door` (an `X` region with
`opens-from=` a side and `state=closed|open`), `slit` (light only, on open or solid tiles:
`light=stone|ash`, `steps=`), and the two water props of section 4.5, `drain` and `pocket`, which
take the point arguments shown there instead of a rectangle, and `valve` (new, for assignment 2: a
den chamber's black-iron gate-valve stack, R1, drawn by the `gate-valve` painter; it is not the
room's machine). Props never change collision except
`door`.

**The back plane** (R2). Collision is tiles only; machines (L2) and the back wall (L1) never collide,
but they are surfaces. In tile terms a tile's back plane is **iron** inside a `machine` prop's
rectangle, **brick** inside a `pier` prop's rectangle, **none** inside a `farhall` prop's rectangle
(an opening onto far halls), and **brick** everywhere else; where props overlap, the first of that
list wins (machine, pier, far hall). Growth points and Studs (4.3 rules 5 and 7) use it.

### 4.2 Legend

| Char | Meaning | Collision |
| --- | --- | --- |
| `#` | masonry (brick, ashlar), drawn in section; climbable above the crust (section 0) | solid |
| `I` | iron plate, riveted; Studs graze it; never climbable | solid |
| `X` | door: solid until its `door` prop opens | solid while closed |
| `%` | live hidden pipe: drawn as masonry with a dashed line | solid to animals, open to the player |
| `.` | air | open |
| `=` | one-way iron grate: stand on it, jump up through it, drop through with down; never blocks a Lintel's body | platform |
| `H` | rungs or iron ladder | open, climbable |
| `\|` | hanging chain | open, climbable, sways |
| `~` | standing water (upper and den rooms only; tidal water comes from `tide`) | open, water |
| `*` | seam-glow growth point (beads in joints); a colony within 14 px (R2) | open |
| `+` | rivet-button growth point; lights rivet heads within 16 px (R2) | open |
| `!` | bead-string anchor: one string 20 to 45 px long by hash (hangs in air, floats up under water) | open |
| `O` | den mouth, the 10 px bore: always a 2 x 2 block | open to bodies up to 10 px: the player and Studs (R5d) |
| `d` | den rest spot, one per den | open |
| `p` | player start, one in the world | open |
| `s` `f` `l` `h` `t` `c` | home node of a Stud, Float, Lintel, Shutter, Turnkey, Caisson (not a trigger: where the abstract simulation starts it and where it returns) | open |

### 4.3 Validator rules

A room file fails if any of these is false:

1. Exactly 36 grid rows of exactly 64 characters, only legend characters; `id` matches the file name.
2. Border: every border tile is `#`, `I`, `X` or `%` except inside declared exits. Each declared exit
   matches a `link` in `world.map` exactly (side, range); open exit tiles are not solid (`%` for a
   `secret` exit; `X` allowed for a `door` exit). The neighbour declares the same range.
3. Solids are 2 tiles thick: every `#`, `I`, `X` or `%` tile lies in some 2 x 2 block of them (art bible
   §5, L3). `=` is exempt.
4. `O` tiles form 2 x 2 blocks. Each den has one `d`, reachable from its `O`; the **den region**,
   the flood fill from `d` bounded by solids and the `O` block (R5f), holds no growth points and no
   water. In a tidal room the bore's sill (the row under its `O` block) is 2 tiles above the crust
   row (R1).
5. Growth points by the back plane (R2, section 4.1): `*` touches `#` or `%`, or lies on a tile whose
   back plane is brick; `+` on a tile that touches `I` **or** lies inside a `machine` prop's
   rectangle; `!` with a solid, or the
   bottom row of a `machine` prop's rectangle, directly above it. (Round-0 anchors with a solid
   directly below, the floating strings on r02's beds, also pass for now: see section 7.2 item 10.)
   In tidal rooms no growth point lies above the high line (the crust). In an upper-works room at
   most three `!` (R11). Every growth point is within 16 tiles of a `pool`; at most 3 pools.
6. `~` only in upper and den rooms; every `~` tile has `~` or solid below and on both sides.
7. `p`, `s`, `l`, `d` stand on solid or `=`; an `s` is also on a tile whose back plane is brick or
   iron (R2, engine rule E6). `t` touches a solid; `c` has solid below in a bottom-row room. `f`
   sits on the room's low line row (tidal, drowned) or on the top row of standing water. `h` lies in
   a sump (R5a: r22's pit, r12's volute sump).
8. Props lie inside the room, and a `door` prop covers exactly the `X` tiles it names. One
   `machine` per room (a den's valve stack is a `valve` prop, 4.1).
9. Walk test at low and at high tide (coarse player: 2 tiles tall, rise 2, gap 4, rungs, chains,
   swimming, breach 2, and 10 tiles of climb on legal masonry, R5b and section 0; the four grids of
   section 5 were run in round 0 without the climb, and must be re-run with it): from every exit the player reaches every other exit in at least one tide
   state (a `secret` exit may lead only to its secret), and every `d` in both. At least half the growth
   points are within 1 tile of the player's path (bead-strings count along 8 tiles of thread) in some
   state; the rest are grazer-only and listed. The report lists which exits each entry reaches in
   each state, so tide-gated routes are visible.
10. World: 12 rooms on the 4 x 3 grid; links only between neighbours; openings 2 tiles or more; Lintel
    links 21 rows or 12 columns or more; the room graph is connected with cycle rank 2 or more; at least
    one `door` link, 3 dens, 3 secrets.

A reference validator implementing rules 1 to 7, 9, 10 and the bounds half of 8 was run on this file
(it parses the `world` and `room` blocks below). Its output is in section 5.5. It is a scratch tool
for round 0; `ENGINE.md` should port it into the repo's tools next to the room loader.

### 4.4 The world block

```world
grid 4 3
tide period=270 phases=45,90,45,90 low=103 high=46 jitter=10 knock=35 start=200
source r32 E
#    id   name               biome   role      low  high
room r00 "Valve House"       den     den       -    -
room r10 "Header Loft"       upper   vista     -    -
room r20 "Pump Hall"         upper   hub       -    -
room r30 "Screen House"      upper   den       -    -
room r01 "West Sluice"       tidal   feeding   29   10
room r11 "Gate Gallery"      tidal   hub       28   10
room r21 "Rod Shaft"         tidal   gauntlet  28   10
room r31 "Spillway"          tidal   gauntlet  28   10
room r02 "Low Beds"          drowned feeding   31   above
room r12 "Volute Cistern"    drowned feeding   31   above
room r22 "The Heart"         drowned secret    31   above
room r32 "Outfall"           drowned vista     31   above
link r00 E r10 19-22
link r10 E r20 14-15 secret
link r10 E r20 18-25
link r20 E r30 11-16
link r20 E r30 21-28
link r01 E r11 14-19
link r11 E r21 5-9
link r11 E r21 12-32 lintel
link r21 E r31 10-32 lintel
link r02 E r12 7-33 lintel
link r12 E r22 8-32 lintel
link r22 E r32 8-32 lintel
link r00 S r01 40-42
link r20 S r21 10-12
link r30 S r31 30-43 lintel
link r01 S r02 4-6
link r11 S r12 37-42
link r21 S r22 36-39 door=flap22 opens-from=S
link r31 S r32 28-43 lintel
den D1 r00 15 22
den D2 r21 16 8
den D3 r30 54 8
secret S1 r32 air-bell
secret S2 r20 gauge-loft
secret S3 r22 valve-chest
```

### 4.5 The format as implemented (R5e; folded from `world/FORMAT.md`)

This section is exactly what `world/roomfile.ts` parses and `world/validate.ts` checks (round 1,
assignments 2 and 15). It was written by the world-data builder as `world/FORMAT.md` and folded in
here at integration; where 4.1 to 4.4 above differ, this section wins. **(changed)** and **(new)**
mark what differs from round 0.

Files: `src/prototypes/ebblight/world/world.map` and `src/prototypes/ebblight/world/rooms/rCR.room`.
Plain text, UTF-8. In every line except grid rows, `#` starts a comment and blank lines are
ignored. Words are separated by spaces; `"double quotes"` keep a phrase as one word.

#### 4.5.1 `world.map`

One line per item, in any order.

```text
grid 4 3
tide period=270 phases=45,90,45,90 low=103 high=46 jitter=10 knock=35 start=200
source r32 E
room r00 "Valve House" den den - -
link r21 S r22 36-39 door=flap22 opens-from=S
den D1 r00 15 22
secret S1 r32 air-bell
```

| Line | Syntax | Meaning |
| --- | --- | --- |
| `grid` | `grid 4 3` | the map is 4 rooms wide and 3 tall; nothing else is accepted |
| `tide` **(changed)** | `tide period=S phases=A,B,C,D low=Lw high=Lw jitter=S knock=S start=S` | all seven keys required, `key=value` words only. `phases`: low slack, flood, high slack, ebb in seconds, summing to `period`. `low`, `high`: `Lw` in world tiles (`high` < `low`). `jitter`: each slack is drawn in `+/- jitter` s per cycle from the world seed (smaller than either slack). `knock`: the priming knock, seconds into low slack (inside it). `start`: the cycle second the game opens at |
| `source` **(new)** | `source <room> <side>` | where the river enters (`ENGINE.md` 4.3 item 1); the side must be on the map's outer edge and the room must have a tide |
| `room` | `room <id> "<name>" <biome> <role> <low> <high>` | every one of the 12 rooms, once. `low`: a row 0-35 or `-`; `high`: a row, `above` or `-`. Must equal the room file's `name`, `biome`, `role` and `tide` |
| `link` | `link <a> <E\|S> <b> <from>-<to> [lintel] [secret] [door=<id> opens-from=<side>]` | `b` lies east (`E`, a range of rows) or south (`S`, a range of columns) of `a`; inclusive range; `door=` and `opens-from=` go together |
| `den` | `den <id> <room> <x> <y>` | the den's `d` tile |
| `secret` | `secret <id> <room> <kind>` | |

Parsed into `WorldDef` (`contracts.ts` section 3): `tide` gives `TideParams` (`slackJitter` from
`jitter`, `knockAt` from `knock`) and `start.cycleT`; `start.room`, `tx`, `ty` come from the one
`p` mark in the room files.

#### 4.5.2 Room files

```text
id r11                     # required, must match the file name
name Gate Gallery          # the rest of the line; quotes optional
biome tidal                # upper | den | tidal | drowned
role hub                   # hub | feeding | gauntlet | den | secret | vista
lut dry                    # dry | ash | den
tide 28 10                 # low row, high row ('above' for a drowned room's high), or '- -'
lag 4                      # seconds
weights shutter=avoid      # optional (new), see 4.5.5
exit E 12-32 lintel        # side, inclusive range, flags: lintel, secret, door=<id>
pool A 27 18               # name, centre tile; at most 3
prop machine L2 20 3 20 28 kind=sluice-gate
prop drain 28,31 54,31     # (new) see 4.5.4
prop pocket 10,6 line=10   # (new) see 4.5.4
grid
...exactly 36 rows of exactly 64 legend characters...
end
```

`id`, `name`, `biome`, `role`, `lut`, `tide` and `lag` are required, each once. Header lines come
before `grid`; nothing but blank lines may follow `end`. Trailing spaces on grid rows are ignored.

#### 4.5.3 Props

`prop <kind> <layer> <x> <y> <w> <h> [key=value ...]`: tiles, the rectangle the prop's painter
owns; layer `L0` to `L5` (or `0` to `5`). Kinds: `machine` (needs `kind=`; one per room), `arch`,
`bay`, `pier`, `farhall`, `grille`, `gauge`, `pipe`, `rod`, `chain`, `fg`, `flange`, `door`
(needs `id=`; may have `state=open`), `slit`, and **(new)** `valve`: a den chamber's gate-valve
stack (1.5, R1), so that a room keeps one `machine` (r21's D2, r30's D3); `core/game.ts` registers
the machine painters' `PROP_PAINTERS` under their bare kind, so `prop valve ... kind=gate-valve` is
drawn by assignment 4's `gate-valve` painter. Values are kept as strings in `PropDef.args`
(`vp=56,28`, `steps=0.62,0.38`, `to=S`). A prop with `to=<side>` or `from=<side>` must reach that
edge and have a partner of the same prop kind in the neighbour on the same rows or columns (E3).

`farhall` args: `vp=x,y` (vanishing point, tiles), `steps=a,b,c,d` (scales), `pitch=` (tiles),
`kind=colonnade`, `lit=1|0` (grate light reaches the halls: the lit ramp S1-S4 or A1-A4), and
**(new)** `haze=1`: the far end beyond the last hall is pale S5 (A5 in the upper works) haze even
when the halls themselves are dark (r32's outfall, R10).

#### 4.5.4 The water props (new; RULINGS R5(e))

- `prop drain <x1>,<y1> <x2>,<y2>`: two pools in one room share a level (a hidden pipe joins the
  open tiles named). Each point is an open tile inside one of the pools. Parsed as
  `PropDef { kind: 'drain', layer: 4, x, y, w, h }` = the box spanning both points, with
  `args.a = "x1,y1"` and `args.b = "x2,y2"`. r11 has `prop drain 28,31 54,31` between its west and
  east pools (5.1): without it the sill rule holds the west pool at the kerb top (row 27) and the
  line of ref-1 (row 28) is not reached.
- `prop pocket <x>,<y> line=<row>`: pins the line of a trapped-air pocket at `row`; the point is an
  open tile inside the pocket. Parsed as `PropDef { kind: 'pocket', layer: 4, x, y, w: 1, h: 1 }`,
  `args.line = "<row>"` (r32: `prop pocket 11,5 line=10` for the S1 air bell).

Layer 4 is the water, which is never baked: painters skip these props.

#### 4.5.5 Weights (new; RULINGS R5(e))

`weights <species>=<attract|avoid|forbid> ...` on one header line, at most once. Species: `float`,
`stud`, `turnkey`, `lintel`, `shutter`, `caisson`. **(changed at integration)** The parser fills
`RoomDef.weights` (`{ shutter: 'avoid' }` for r01); absent means neutral. It is no longer stored as
a prop.

#### 4.5.6 Legend

| Char | Tile (`TILE_ID`) | Notes |
| --- | --- | --- |
| `#` | MASONRY | solid |
| `I` | IRON | solid |
| `X` | DOOR | solid while closed; becomes AIR in `WorldGrid.tiles` while its `door` prop is open |
| `%` | PIPE | solid to animals and Studs, open to the player |
| `.` | AIR | |
| `=` | GRATE | one-way platform |
| `H` | RUNG | climbable |
| `\|` | CHAIN | climbable |
| `~` | STANDING | standing water, upper and den rooms only |
| `O` | BORE | 2 x 2 blocks; open to the player and to Studs (`WHO.SMALL`, R5(d)), solid to every other animal |
| `*` `+` `!` | AIR | growth points: `MarkDef` kinds `seam`, `rivet`, `string` |
| `d` `p` | AIR | den rest spot, player start |
| `s` `f` `l` `h` `t` `c` | AIR | homes: Stud, Float, Lintel, Shutter, Turnkey, Caisson. `t` touches a solid; `c` stands on solid in a bottom-row room |

**(new)** A `f` with `~` directly left or right of it is STANDING, not AIR: it floats in the
standing water it was drawn in (r00, r20). Marks are listed in `RoomDef.marks` in grid order (row
by row, west to east).

A room listed in `world.map` with no room file is built as a solid placeholder: all MASONRY, no
exits, pools, props or marks, with the name, biome, role and tide of its `room` line.
`isPlaceholder(room)` (in `roomfile.ts`) tells it apart; the validator checks it only through
`world.map` and prints "no grid in this file". Round 1 has every room on file.

#### 4.5.7 Validator rules as implemented

`node tools/ecosystem-world/validate-rooms.mjs [--strict] [--quiet]` prints the report of 5.5 and
exits 1 on any error. The rules of 4.3, with these readings:

1. Shape and legend, checked by the parser.
2. As written. A `secret` exit's tiles are `%` or open; a `door` exit's are `X` or open.
3. Each `#`, `I`, `X` or `%` lies in a 2 x 2 block of such tiles inside the room (kinds may mix).
4. `O` tiles form 2 x 2 blocks. The den region is the flood fill (4-connected) from `d` over tiles
   open to the player, stopping at `O`; it must touch an `O`, hold one `d`, no growth point and no
   water at low or high tide. Every bore must open onto a den region. Every `d` is a `den` line in
   `world.map` and every `den` line has its `d`.
5. **(changed, R2)** `*` touches `#` or `%`, **or** stands on any open tile whose back plane is
   brick (the back wall, or a `pier` or `bay` box, even inside a far hall); `+` touches `I` or lies
   inside a `machine` prop's box; `!` has a solid or a machine box's bottom edge directly above it,
   **or**, in the drowned row only, a solid directly below it (a thread anchored on the bed floats
   up under water: r02). In tidal rooms no growth point lies above the high line. Every growth
   point is within 16 tiles (straight line) of a pool; at most 3 pools.
6. As written; `~` beside or below `~` or a solid.
7. `p`, `s`, `l`, `d` have solid or `=` below; `t` touches a solid; `c` has solid below in a
   bottom-row room; `f` is on the low line row or the top row of standing water.
8. Props inside the room; each `door` prop covers only `X` tiles and every `X` is in one; a door
   exit's prop exists in one of its two rooms; `drain` and `pocket` points are open tiles; one
   `machine` per room. **(changed)** A `door` prop that no link names is legal (a door inside a
   room, r22's clack); the report notes it.
9. The walk test, per room at low and at high tide, from every exit: a coarse player 2 tiles tall
   walks, falls, jumps 2 up and lands up to 5 across (a 4-tile gap), climbs rungs and chains, swims
   and jumps 2 out of water, drops through `=`, and climbs 10 tiles of legal masonry per grip
   (R5(b): `#` above the crust in the middle row, any `#` in the top row, none in the bottom row,
   never iron), wall-jumping from it (the rise counts against the grip). Every exit must reach every
   other at one tide or the other (secret and door exits excepted). **(changed, the lead's ruling)**
   A den must be reachable from at least one exit at each tide, and from every exit at some tide; it
   need not be reachable from every exit at both. At least half the growth points must lie within 1
   tile of a reached tile at some tide (a `!` counts along 8 tiles of thread, down from a ceiling
   or up from a floor). Water for the test: open tiles at or below the room's line (its `tide`
   header, held between its high and low rows), less air that cannot rise out (up or sideways to
   the air above the line, or out by an N, E or W exit), less bodies that drain through an exit
   into a neighbour whose line stands lower (the r11 roof well at low tide); a `pocket` pins its
   pocket's line; `~` is water.
10. As written; links overlapping on one edge, and a `source` off the outer edge, also fail.

Engine rules (`ENGINE.md` 4.5): E1 and E2 run on `water/tide.ts`'s `fillWorld`, injected by the
tool, now that every room has a file. **(changed)** E2 reads the low line of a drowned room as its
sheet: a run of columns standing above the header's row is legal when it is a sump (R5(a): 12
side-by-side columns each 6 rows deep under one line, stepped sides included). A header of `above`
holds when no dry open air in the room touches an exit (air held under the ceiling is a pocket, not
a line: r22's bell). E3 as in 4.5.3; E4 is a warning while round 1 allows stand-in machines
(`--strict` makes it an error); E5 counts pools plus sides with exits as light groups (at most 12)
and growth points as sites (at most 64); E6 checks each home at six tide steps from low to high: a
Stud on a tile whose back plane is brick or iron (a `machine` box is iron, a `pier` or `bay` brick,
a `farhall` none, anywhere else the back wall), a Float on the line, a Lintel on a floor under
45 px of water or less, a Shutter in 20 px or more, a Turnkey dry against a solid, a Caisson on a
floor in the bottom row.

## 5. Key room grids

Each grid is 36 rows of 64 characters, row 0 at the top. Column ruler for reading coordinates:

```text
0         1         2         3         4         5         6
0123456789012345678901234567890123456789012345678901234567890123
```

### 5.1 r11 Gate Gallery (hub)

Walk-through at low tide: in from r01 on the walkway (y 19), down the rungs at x 18 to the lip step
(top y 27), into the west pool; the gate stands behind it. Swim to the kerb (top y 27), drop into the
roof well (rungs x 42) for r12, or swim the east pool under the arch to r21. Up: the hoist chain at
x 13 from the walkway, or the ladder at x 45 through the gantry gap, to the gantry (top y 10) and the
upper east exit (rows 5-9) toward den D2. At high tide the line sits on the gantry and everything
below is a lit tank: the roof well becomes the Shutter's way in.

```room
id r11
name Gate Gallery
biome tidal
role hub
lut dry
tide 28 10
lag 4
exit W 14-19
exit E 5-9
exit E 12-32 lintel
exit S 37-42
pool A 27 18
pool B 44 22
pool C 21 28
prop machine L2 20 3 20 28 kind=sluice-gate
prop arch L1 47 5 16 28 springing=14
prop farhall L0 47 5 16 28 vp=56,28 steps=0.62,0.38,0.23,0.14
prop grille L1 52 0 7 4 light=stone steps=3
prop gauge L1 23 10 1 23
prop pipe L1 2 20 2 16 hidden=1 kind=rising-main to=S
prop fg L5 0 22 5 14 kind=fallen-chain
prop drain 28,31 54,31
grid
################################################################
################################################################
################################################################
################################################################
##########...|..............................####################
##########...|..................................................
##########...|..................................................
##########...|..................................................
##########...|..................................................
##########...|................s.................................
##########...|IIIIIIIIIIIIIIIIIIIIIIIIIIIIII.HIIIIIIIIIIIIIIIIII
##########...|IIIIIIIIIIIIIIIIIIIIIIIIIIIIII.HIIIIIIIIIIIIIIIIII
##########...|...+......!..!...!..!.....+....H....!.....!.......
##########...|...............................H..................
.............|...............................H..................
.............|.................+.............H..................
.............|...............................H..................
.............|..........+....................H..................
.............|...............................H..................
..................H..........................H..................
##################H................+.........H..................
##################H..........................H..................
##################H..........................H..................
##################H........+.................H..................
##################H..........................H..................
##################H.............+............H..................
##################H..........................H..................
######################*...........*##.....H##H..................
######################....f....f...##.....H##........f..........
######################.............##.....H##...................
######################*............##*....H##*..................
######################............*##.....H##...................
######################.............##.....H##............l......
#####################################.....H#####################
#####################################.....H#####################
#####################################.....H#####################
end
```

### 5.2 r02 Low Beds (tidal feeding ground)

At low tide (line y 31) four beds stand 2 to 3 tiles out of channels 4 tiles wide: jumpable, or swum.
Bed B is fallen iron and carries the rivet field; A and C are brick with seam-glow climbing from the
water. The way in from r01 is the penstock shaft (rungs x 4) to the ledge and the ladder at x 12; the
way east is the colonnade bay (rows 7-33) to r12, which is where Lintels and the Shutter come from.
The west channel under the ledge (x 2-7) is the darkest place to hide. At flood the beds go under at
t 58 and the room is full by t 93, except the crown pocket (x 30-45, rows 2-6).

```room
id r02
name Low Beds
biome drowned
role feeding
lut dry
tide 31 above
lag 3
exit N 4-6
exit E 7-33 lintel
pool A 29 28
pool B 46 29
pool C 13 29
prop machine L2 22 12 23 22 kind=fallen-valve-disc
prop pier L2 12 6 5 28
prop pier L2 46 6 5 28
prop farhall L0 2 6 61 28 kind=colonnade vp=40,31 steps=0.62,0.38,0.23
prop arch L1 30 2 16 5 kind=vault-crown
prop gauge L1 58 6 1 28
grid
####H..#########################################################
####H..#########################################################
####H..#######################................##################
####H..#######################................##################
####H..#######################................##################
####H..#######################................##################
####H..#######################................##################
##..H...........................................................
##..H...........................................................
##..H...........................................................
##..H...........................................................
##..H...........................................................
##..H...........................................................
##..H...........................................................
##..H...........................................................
##..H.......H...................................................
############H...................................................
############H...................................................
##..........H...................................................
##..........H...................................................
##..........H...................................................
##..........H...................................................
##..........H...................................................
##..........H...................................................
##..........H...................................................
##..........H...................................................
##..........H...................................................
##..........H............+..+.+.s+..............................
##........!.H......*....IIIIIIIIIIII........!...!.s.............
##......############....IIIIIIIIIIII....#############......l....
##.....*############*..+IIIIIIIIIIII...*#############....#####..
##......############.f..IIIIIIIIIIII+f..#############*f..#####..
##......############....IIIIIIIIIIII....#############....#####..
##......############....IIIIIIIIIIII....#############....#####..
################################################################
################################################################
end
```

### 5.3 r20 Pump Hall

From r10 on the walkway (floor y 26, under the west mass), past the rod-house drop (x 10-12, guide
chain x 11) to the pit rungs (x 24). The pit is water y 30-32; swim it, climb out on the east step
(top y 29) to the lower exit, or take the ladder at x 49 up to the bearing deck (top y 17) and the
upper exit. The flywheel (L2) fills x 28-54, y 4-30 behind all of it. S2: the `%` pipe at rows 14-15
enters the sealed Gauge Loft (x 6-16, y 11-15); it has no other way in.

```room
id r20
name Pump Hall
biome upper
role hub
lut ash
tide - -
lag 0
exit W 14-15 secret
exit W 18-25
exit E 11-16
exit E 21-28
exit S 10-12
pool A 22 11
pool B 54 18
pool C 11 13
prop machine L2 28 4 27 27 kind=flywheel cx=41 cy=17 r=13
prop rod L2 30 3 2 33 kind=crank-rod to=S
prop grille L1 32 0 8 3 light=ash lean=-0.28 steps=3
prop bay L1 24 6 16 20
prop bay L1 46 6 16 20
prop pipe L1 0 4 23 2 kind=copper-overflow from=W leak=22,4
prop pipe L1 52 30 12 1 hidden=1 kind=pit-overflow
prop fg L5 0 3 12 18 kind=hoist-chain
prop slit L1 17 12 5 1 kind=view-slit
prop gauge L1 8 11 8 5 kind=master-gauge
grid
################################################################
################################################################
################################################################
######################......................................####
######################*.....................................####
######################......................................####
######################*.....................................####
######################......................................####
######################......................................####
######################*.....................................####
######################......................................####
######*..*..*....#####*.........................................
######..........*#####..........................................
######...........#####..........................................
%%%%%%..........*#####*.........................................
%%%%%%.*.........#####..........................................
######################*..........................H...+..s.......
######################...........................HIIIIIIIIIIIIII
...............!...!.!...........................HIIIIIIIIIIIIII
.................................................H..+..+..+...##
.................................................H............##
.................................................H..............
.................................................H..............
.................................................H..............
.................................................H..............
......s.................H........................H..............
##########.|.###########H........................H..............
##########.|.###########H........................H..............
##########.|.###########H........................H..............
##########.|.###########H........................H..############
##########.|.###########~~~~~~~~~~~~f~~~~~~~~~~~~~~~############
##########.|.###########~~~~~~~~~~~~~~~~~~~~~~~~~~~~############
##########.|.###########~~~~~~~~~~~~~~~~~~~~~~~~~~~~############
##########.|.###################################################
##########.|.###################################################
##########.|.###################################################
end
```

### 5.4 r00 Valve House (den)

Almost all solid: the den value rule (75% or more below L* 12) falls out of the plan. The valve
chamber (x 10-27, y 13-22) is the den: no food, no water, no grate; the player's light on its brick is
the picture, with the black-iron valve stack (x 12-15, y 14-22: 20 x 45 px, taller than wide, R1)
a dark mass against it. The 2 x 2 bore at (28-29, 21-22) is the only way in. The antechamber holds the trough
(standing water y 24-25, one Float), the light well (x 36-39, y 3-9, grille above) and the two exits.

```room
id r00
name Valve House
biome den
role den
lut den
tide - -
lag 0
exit E 19-22
exit S 40-42
pool A 34 22
prop machine L2 12 14 4 9 kind=gate-valve
prop flange L1 27 20 4 4 kind=bore-flange
prop grille L1 35 0 6 3 light=ash steps=3
prop pipe L1 0 28 64 2 hidden=1 kind=west-main to=E
grid
################################################################
################################################################
################################################################
####################################....########################
####################################....########################
####################################....########################
####################################....########################
####################################....########################
####################################....########################
####################################....########################
##############################..................################
##############################..................################
##############################..................################
##########..................##..................################
##########..................##..................################
##########..................##..................################
##########..................##..................################
##########..................##..................################
##########..................##..................################
##########..................##..................................
##########..................##..................................
##########..................OO............H.....................
##########.....d..p.........OO.*......*...H.....................
################################......##..H#####################
################################~~f~~~##..H#####################
################################~~~~~~##..H#####################
########################################..H#####################
########################################..H#####################
########################################..H#####################
########################################..H#####################
########################################..H#####################
########################################..H#####################
########################################..H#####################
########################################..H#####################
########################################..H#####################
########################################..H#####################
end
```

### 5.5 Validator output

```text
  world: 12 rooms, 16 room links, 1 component, cycle rank 5, 1 door, 3 dens, 3 secrets
  r11 low : from entry E->ESW, S->ESW, W->ESW; dens reached True; food in reach 10/14; wet tiles 160
  r11 high: from entry E->ESW, S->ESW, W->ESW; dens reached True; food in reach 14/14; wet tiles 1072
  r02 low : from entry E->EN, N->EN; dens reached True; food in reach 14/14; wet tiles 60
  r02 high: from entry E->EN, N->EN; dens reached True; food in reach 14/14; wet tiles 1458; trapped air tiles 80 rows 2-6
  r20 low : from entry E->ESW, S->ESW, W->ESW, W*->W; dens reached True; food in reach 12/19; wet tiles 84
  r20 high: from entry E->ESW, S->ESW, W->ESW, W*->W; dens reached True; food in reach 12/19; wet tiles 84
  r20: grazer-only growth points (player never in reach): *(22,4) *(22,6) *(22,9) *(22,11) *(22,14) *(22,16) +(58,19)
  r00: den region of (15,22) is 180 tiles
  r00 low : from entry E->ES, S->ES; dens reached True; food in reach 2/2; wet tiles 12
  r00 high: from entry E->ES, S->ES; dens reached True; food in reach 2/2; wet tiles 12
  r01: no grid in this file (exits checked only through links)
  r10: no grid in this file (exits checked only through links)
  r12: no grid in this file (exits checked only through links)
  r21: no grid in this file (exits checked only through links)
  r22: no grid in this file (exits checked only through links)
  r30: no grid in this file (exits checked only through links)
  r31: no grid in this file (exits checked only through links)
  r32: no grid in this file (exits checked only through links)

OK: no errors
```

This is the round-0 run. Since then the r11 grid has gained its five `+` points on the gate leaf and
its `drain` (R2, R5e), r00's valve prop is the R1 size, and rules 4, 5, 7 and 9 follow the rulings;
assignment 2's `validate-rooms.mjs` re-runs all of it on the real room files, the walk test with
the climb of R5b, and replaces this output.

## 6. The first three minutes

The game starts at cycle time t = 200 (mid-ebb), so the first outing shows the water going out,
the low slack, the warning and the flood. g is time since start.

| g | t | Where | Beat |
| --- | --- | --- | --- |
| 0:00 | 200 | r00 den | Black. A dim ember: the throat sac. Holding glow swells it and the chamber's brick comes up in amber around the valve body; letting go, it fades. The only lesson in the den: your light is yours. |
| 0:15 | 215 | r00 antechamber | Through the bore. Ash light in the well; a Float in the trough darts when the sac brightens. Two seam beads at the trough lip: first food. |
| 0:30 | 230 | r00 -> r01 | Down the rungs (x 42). The West Sluice: the line has just settled at the kerb (y 29) and a 16 px wet band dries above it; the bead curtain under the headbeam still drips. The gauge board's ticks above the line are wet. Reading the tide starts here. |
| 0:50 | 250 | r01 | Feeding on the curtain's lower beads; Floats ride the pool. No hunters can get in: a safe room to learn the body. |
| 1:00 | 260 | r01 -> r02 | Down the penstock shaft (rungs x 4) to the ledge. The Low Beds are bare (since t 257): the field of rivet-buttons on bed B, Studs in the dark discs they grazed. |
| 1:10 | 0 | r02 | Low slack: silence, no beats. Feeding across the beds, jumping the 4-tile channels. |
| 1:30 | 20 | r02 | A Lintel steps in through the east bay from r12, a gate walking on stilts, five pits along its soffit. Dimming the sac and lying in the west channel under the ledge hides you; staying bright on bed B gets you seen. |
| 1:45 | 35 | everywhere | The priming knock: two thuds, every line twitches twice. The animals answer before the water does (R6): Studs on the bed faces stop grazing and creep up the walls toward the soffit; Floats bunch into rafts; the Lintel turns toward its roost and starts walking back east, for the spillway. |
| 1:55 | 45 | r02 | Flood: the beat starts, every 3 s. The channels fill; Floats lift off the beds; the line climbs the bed faces. |
| 2:13 | 58 | r02 | Beds under. The thread anchors on bed C lift and float upward: the room is now water. |
| 2:25 | 70 | r02 | Carmine in the east bay, low: the Shutter riding the flood in from r12. The line lifts 3 px over its head before it shows. |
| 2:35 | 80 | r02 | Escape: the ladder at x 12 to the ledge, the rungs at x 4 up the shaft, the water following. The Shutter cannot take the shaft. (The crown pocket is the other choice, and a bad one.) |
| 2:53 | 93 | r01 | Out at the kerb. Below, r02 is full and the shaft is water to the brim. The West Sluice still holds its low pool: it lags the hub by about 10 s. |
| 3:00 | 100 | r01 | The beat quickens. Through the walkway the hub's line starts up the gate (t 101); here the curtain is still hanging. Choice: up the rungs to the den (r00), or east along the walkway to the hub before it goes under at t 111. |

## 7. Open points for the other documents

- **Checked against `CREATURES.md` §3.3 as written in round 0:** jump apex 14 px (2.8 tiles), about
  23 px across at take-off height, breach 10 px, crawl through 1-tile slots. Lintel size 11 x 20
  tiles sets the `lintel` link minimums; the Shutter's 15 px thickness decides the penstock shaft
  (3 tiles) and S1's throat (2 tiles). Climbing is now R5b's rule (section 0), and the walk test
  uses it (4.3 rule 9); under it the r20 spandrel run stays out of reach (section 3, r20).
  Resolved: RULINGS R5.
- **Turnkey** (17 px wheel, 3 in the map; round 2, R7): homes on the hand-wheel of the r11 gate,
  among the r20 flywheel's bosses and on the west wall of r31 (`t` in section 3): places where a
  five-spoke wheel hides among four-spoke ones. **Caisson** (66 x 42 px, needs openings 45 px tall;
  round 3): only the bottom-row arcades qualify (r02-r12 rows 7-33, r12-r22 and r22-r32 rows 8-32),
  so it walks the bottom row, east to west and back, a room every 80 s; its home is `c` in r32. The
  second **Shutter** home is the volute sump in r12, the first the Heart's pit in r22, both sumps
  of R5a. Resolved: RULINGS R5 and R7 (r11's and r20's `t` marks go into their grids in round 2).
- `CREATURES.md`: the per-species response to the tide signals in section 2.4 (knock, beat rate,
  slack). Resolved: RULINGS R6 (`CREATURES.md` 0.2).
- `ENGINE.md`: room files and `world.map` path; the door state in the save; per-room tide lag;
  trapped-air pockets decided on the tile grid when the level crosses a row (techniques §5.1 item 4).
  All four are answered there now (section 1, `SaveState`, 4.3) and folded back into 2.1, 4 and 4.5.
- The eight rooms without grids are specified to the tile in section 3 (R10); their grids are
  round-1 work (engine assignment 14) and must pass the same validator.

### 7.1 Found by the completeness check (round 0)

Each needs a decision before the room or rule it touches is built.

1. **The run.** Nothing says what sleeping in a den does (`CREATURES.md` 3.2 needs R of 0.4 to
   sleep and sends the rule here), what happens after a death, when the game saves, or what an
   outing is for beyond staying fed. It has to be our own loop, not Rain World's hibernate, save
   and skip. Resolved: RULINGS R4 (section 1.7; the R 0.4 rule is deleted).
2. **Dens against ref-4.** The frame was repainted after sections 1.5, 3 and 5.4 were written. It
   locks a chamber of 100 x 75 px with a nook, a valve 29 x 61 px, a bore 30 px long with 6 x 24 px
   flanges, and a sill 9 px above the crust. Here D1 is 90 x 50 px with a valve prop of 80 x 50 px,
   D2 is 60 x 35 px and D3 50 x 35 px, every bore is one 2 x 2 block (10 px long), and D2's sill is
   level with the crust. Either the dens grow to the frame or the frame is accepted as a look, not a
   plan. No room has ref-4's view (a tidal gallery whose crust is at y 124): the middle row's crust
   is at y 50 everywhere. Resolved: RULINGS R1 (the frame is a look; valves now taller than wide,
   D2's bore raised so its sill is 2 tiles above the crust; chamber sizes kept; section 1.5).
3. **r11 against ref-1.** The grid adds a full-width iron gantry at rows 10-11, a chain and two
   ladders the full height of the room, the roof well and its kerbs at the gate's foot, an arch cut
   by the room edge and a gate about 25 px further west. The frame has none of these. Say whether
   the hub moves toward the frame or the compare judges the look only. Resolved: RULINGS R1 (the
   compare judges the look only).
4. **Machine flora.** The gate leaf of r11, the volute of r12, the rod joints of r21, the drum of
   r30 and the Heart's casing carry their rooms' main food light. Rule 5 ties `+` to an `I` tile and
   `!` to a solid, and a machine is an L2 prop behind air. r11's grid hangs bead-strings in front of
   the gate and seeds seam-glow at its foot, but has no rivet point on the leaf, where ref-1 has the
   colony. Nothing says how a colony gets onto a machine or how far one growth point spreads: either
   marks are allowed on air tiles inside a `machine` prop's rectangle, or the spread rule (art bible
   §8) is given a reach in pixels per growth point. Resolved: RULINGS R2 (both: `+` inside a
   machine's rectangle, and a reach per point; r11's leaf has five `+`; 4.3 rule 5).
5. **Depth in the bottom row at low tide.** The line is row 31 and the floor is rows 34-35, so the
   water is 15 px deep at most. The Shutter needs 20 px (`CREATURES.md` 2.5): its second home, the
   r12 suction main, is not legal at low tide. The Lintel hunts in 20 to 45 px, so it cannot hunt
   the bottom row's channels as 2.3 and section 6 have it do. Resolved: RULINGS R5 (sumps; the
   Lintel wades 6 to 45 px and prefers 15 to 45; section 2.2 and the r12 and r22 entries).
6. **Climbable faces.** If the player climbs any `#` face for 6 s (108 px), most rungs are
   optional, S1's "no climbable face" needs iron, and r20's spandrel run is in reach although the
   room entry says it is not. One rule in tile terms is needed, and the walk test should use it.
   Resolved: RULINGS R5 (section 0, 4.3 rule 9).
7. **The knock and the animals.** Sections 2.4 and 6 have Studs shut and Lintels turn at the knock.
   `CREATURES.md` gives no species a response to the knock or the beat (slack is used: Floats doze
   and spawn, Lintels sleep). Its animals leave when the depth at their feet changes, which is
   after the water has come, so the traffic is not yet a warning. Resolved: RULINGS R6 (sections
   2.3, 2.4, 6; `CREATURES.md` 0.2).
8. **r32.** "Outside light through the bar screen" is a grate light in a drowned room (the art
   bible allows a drowned room one roof well and no grate), it cannot "lie flat across the water at
   high tide" because the line has left the frame by then, and the engine's shafts fall from the
   roof, not from a side wall. Resolved: RULINGS R10 (no side light; a far hall with pale haze; the
   water light from r31).
9. **Smaller.** r21: the guide chain on x 11 (y 0-20) runs through the gantry (x 0-12, rows 10-11).
   r31 names no machine of 90 px (rubric check 7). r30 has Lintels roosting on a dry floor, while
   their legal band is water 6 to 45 px deep. r01's "avoid" weight for the Shutter has no field in
   the room format. r12's well light needs its own `slit` prop: nothing in r11 shines down the well.
   Resolved: RULINGS R10 and R5 (the gantry stops at x 9; r31's weir gate; dry floor is Lintel
   ground; `weights shutter=avoid`; r12's and r21's own slits).

### 7.2 Found while applying the rulings (round 1), open

10. **Floating bead-strings anchored below.** R2 says a `!` needs a solid or a machine edge
    directly above it. r02's grid has three anchors on its beds with the solid below them, strings
    that float up from the bed under water (5.2: "the thread anchors on bed C lift and float
    upward"). 4.3 rule 5 accepts them for now. The lead should say whether a drowned room may anchor
    strings from below, or r02's three `!` move under a solid.
11. **The sumps lie across the bottom row's only corridor.** r02, r12, r22 and r32 are joined only
    west to east, so a Lintel walking from r02 or r12 to the r30 roost at the knock must cross both
    sumps, and a player crossing at low tide passes a coiled Shutter. Section 3 steps both sumps
    (2-row steps, 30 px of water) so the Lintel can wade them (R5c) and gives the player a grating
    over each. The lead should confirm the Heart's pit holding 30 px (rim y 28, down from the
    round-0 y 22) rather than 60 px.
