# Ebblight: world design

Round 0. The map, the tide, the twelve rooms, the room file format and four full room grids.
Visual rules come from `ART_BIBLE.md` and the frames in `refs/`; species behaviour and the player's
exact movement numbers come from `CREATURES.md`. Room entries name the art bible's four species
(stud, float, lintel, Shutter); `CREATURES.md` adds the Turnkey and the Caisson, placed in section 7.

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
  The walk test climbs rungs and chains only. The real player also climbs brick and ashlar faces for
  up to 6 s and never iron (`CREATURES.md` 3.3), so the test under-counts its reach; which faces
  count is an open point (section 7). Breaching from water clears 2 tiles. Lintel corridors (marked
  `lintel` below) are at least 21 tiles tall or 12 wide, so the 11 x 20 tile lintel fits.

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
        | tidal feeding  | feeding        | lair, S3       | vista, S1      |
        | food beds      | food on volute | food, C accent | outside light  |
        +----------------+----------------+----------------+----------------+
 =  east-west link       ||  north-south link (narrow)     L, LLLL  lintel-wide link
 *  live hidden pipe (secret S2)                            XX  the Heart flap: opens from r22 only
 Line 4 of each cell: the room's dominant light. Ranges for every link: table 1.2.
```

### 1.2 Links

All 19 links with exact ranges. `L` marks a lintel corridor.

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
on its north side. From r21 it is an iron plate in the floor of the rod shaft, flush, with no grip; a
dashed hidden line drops from it to the Heart. From r22 the player climbs the pump casing (rungs on
x 40, y 2-21) or swims up at high tide, and pushes it: it swings up into r21 and its counterweight
lever falls past the crosshead guide and jams. From then on it stays open (world state, saved), and
r21 to r22 is a 4-tile drop or climb. Before it opens, the rod shaft and den D2 are three rooms from
the Heart (by r11 and r12, or by r31 and r32); after, one. The hub itself is two rooms from the Heart
through r12 either way. The Shutter can use it too once it is open (the flap is 20 px wide): opening it
lets the apex into the rod shaft at high tide. That is the price.

### 1.5 Dens and secrets

| Id | Room | Where | Notes |
| --- | --- | --- | --- |
| D1 | r00 | the whole room: valve chamber x 10-27, y 13-22, bore (28-29, 21-22) | start; nearest to the west ring |
| D2 | r21 | bore (13-14, 8-9) on the high-water gantry; chamber x 15-26, y 3-9 | the middle den; dry at high tide by one row |
| D3 | r30 | bore (50-51, 7-8) off a ledge reached by chain; chamber x 52-61, y 2-8 | inside the lintels' roost |
| S1 | r32 | **air bell**: dome x 4-18, y 2-9 in the ceiling mass, throat x 8-9, y 10-12 | layer 2: needs the tide |
| S2 | r20 | **Gauge Loft**: sealed chamber x 6-16, y 11-15, by the live hidden pipe from r10 | layer 1: needs looking |
| S3 | r22 | **the valve chest**: x 46-52, y 20-27, open only in low slack | layer 3: needs the clock |

- **S1 air bell.** The throat's lip is at y 12, 19 tiles above the low line with no climbable face, so
  at low tide it cannot be reached. From t 80 (flood) to t 236 (ebb) the line is above the lip and
  the player can swim up into it. It never floods: its only opening points down, so it keeps air in
  rows 2-9 with its own line at y 10 (a 40 px pocket). Inside: the one undisturbed colony in the bottom row
  (seam-glow on every course, threads lying on the floor). The throat is 10 px: the Shutter (15 px)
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
- **S3 the valve chest.** On the Heart's east flank. Its clack valve hangs open from the start of low
  slack until the priming knock (t 0 to 35). Inside is dry: the oldest colony in the map on every bolt
  of the valve seat. At the knock the clack drops. A player inside is shut in until the next low slack
  (about 3.9 minutes) and is safe there: the map's unmarked fourth den. Leaving in time means reading
  the clock without a clock.

### 1.6 Architecture that crosses edges

Each of these is drawn in both rooms at the same coordinates on the shared edge.

1. **Pump rod.** r20 crank rod (L2, x 30-31) from the flywheel's crank down through the wheel-pit floor
   (hidden line, rows 33-35) -> r21 rod (L2, x 30-31, y 0-35, with the crosshead) -> r22, entering the
   Heart's top cover at x 30-31. Three rooms, one rod.
2. **Header overflow.** r10 tank rim (49, 9) up to y 4-5, east through the r10 east wall (hidden line) ->
   r20 west mass rows 4-5 (hidden) -> the leaking joint at r20 (22, 4) where the spandrel colony starts
   (ref-3's "leaking pipe joint").
3. **Live hidden pipe.** r10 x 56-63, rows 14-15 -> r20 x 0-5, rows 14-15 (S2).
4. **Gallery arcade.** r01, r11 and r21 share one arcade, springing y 14, crowns y 5. The r11 east arch
   straddles the r11/r21 edge: its west jamb and half its crown are in r11 (x 47-63), its east jamb in
   r21 (x 0-8). The high-water gantry (iron, rows 10-11) runs through the arch from r11 x 46-63 into
   r21 x 0-12 and ends at den D2's bore.
5. **Roof well.** r11 x 37-42 (kerb top y 27) -> r12 x 37-42, rungs on x 42 in both. In r12 its light
   is ref-2's "three stone steps down the wall".
6. **Rising main.** r12 volute up the west wall (x 2-3) -> r11 walkway block x 2-3, rows 20-35 (hidden
   line), turning east under the gate.
7. **Suction main.** r12 bed (rows 30-32) east through the r12/r22 arcade -> the Heart's suction branch.
8. **Penstock shaft.** r01 x 4-6 -> r02 x 4-6, rungs on x 4 in both.
9. **West main.** r00 rows 28-29 (hidden, full width) -> r10 rows 28-29 under its floor.
10. **Bearing deck.** r20 iron deck rows 17-18 (x 50-63) -> r30 gallery rows 17-18 from x 0.
11. **The spillway.** One stairwell, cols 28-43, from the r30 floor through all of r31 to the r32 bed,
    landings every 3 rows alternating west and east halves. Lintels use it as their stair.
12. **Colonnade soffit.** Bottom-row soffit rows 0-6 runs through r02, r12, r22 and r32 at one height.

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
| r30 | drum trough y 31 (fixed) | same | |
| r01 | y 29, own sill pool | y 10 | kerb around the penstock shaft mouth, top y 28 |
| r11 | y 28, middle pool | y 10 (the crust, ref-1) | the r31 weir crest; the roof-well kerb (top y 27) keeps it out of the well |
| r21 | y 28, middle pool | y 10 | same pool as r11 and r31 |
| r31 | y 28, middle pool | y 10 | weir crest x 22-27, top y 28: the sill of the whole middle pool |
| r02 | y 31 | above; crown pocket x 30-45 keeps air in rows 2-6 (line y 7, 25 px) | |
| r12 | y 31 | above; walkway vault x 46-62 keeps rows 2-6 (25 px) | ref-2 is r12 at about t 84 (Lw 80, line y 8) |
| r22 | y 31; the heart pit holds y 22 | above; west vault x 4-12 keeps rows 2-6 | pit rim at y 22 strands the Shutter at low |
| r32 | y 31 | above; air bell (S1) keeps rows 2-9 (line y 10, 40 px) | the outfall is the source: no lag |

The middle row is "partly flooded" at high tide: rows 0-9 of every middle room stay dry, and that is
where its routes go (r11 and r21 upper exits, the gantry, den D2).

### 2.3 Routes the tide opens and closes

Times are cycle times `t` for `Lw`.

| t (s) | Change |
| --- | --- |
| 0-35 | S3 valve chest open in r22. |
| 0-58 and 257-270 | r02 beds bare (tops y 28-29): a walking feeding ground. Lintels hunt the bottom row. |
| 35 | Priming knock. S3 shuts. Every line in the map twitches twice. |
| 45-180 | The Heart beats: the r21 crosshead strokes 12 rows (y 14 to 26) once per beat, a lift that exists only now; the r20 flywheel turns one revolution per beat. |
| 58 | r02 beds covered: swimming only. |
| 80-236 | r32 air bell (S1) reachable: the line is above its throat lip (y 12). |
| 93-222 | Bottom row fully under water: only the four crown pockets. The Shutter has the whole row. |
| about 101-214 | Middle pool over its sill: r11's two pools and the well merge; the roof well is a straight swim r12-r11 (fast both ways, and the Shutter's road up). r01 follows about 10 s later on both ends. |
| 111-204 | r11 walkway (floor y 20) and the r01-r11 link under water: swim. |
| about 130-185 | Water at the r11 gantry (y 10): the gantry is a walk on the line, the hub's high-water road; r11 and r21 upper exits stay dry. |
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
5. **Traffic.** Lintels walk east and up the spillway after the knock and come back down in the ebb;
   floats ride the line up shafts; studs shut their gut slots at the knock and open them at high
   slack. Animals going somewhere is the warning.
6. **Upper works.** The r20 flywheel turns only while the Heart beats; dust motes in the r20 and r30
   shafts rise in the flood (air pushed up the works) and settle in the ebb; the lintels' roost in r30
   fills at high tide.
7. **The Gauge Loft (S2).** The one direct readout, earned.

## 3. Rooms

Accent hue is the ramp that owns the room's dominant light (art bible §2). Food pools: at most 3 per
room. Exits repeat section 1.2 from the room's side.

### r00 Valve House

- **Role:** den D1, the start. **Biome:** den (`LUT_DEN` in the chamber, `LUT_ASH` in the antechamber).
- **Dominant light:** the player's own amber on true brick inside the valve chamber; outside the bore a
  single ash slot over the trough. **Accent:** B / O.
- **Set pieces:** a 75 x 50 px gate-valve body with its spindle in the chamber, the only machine in a
  den, unlit and unfed; the verdigris flange round the 10 px bore; a trough with one float.
- **Food:** two seam points at the trough lip (antechamber only). **Species:** one float in the trough.
- **Exits:** E rows 19-22 (to r10); S cols 40-42 (to r01, rungs x 42).
- Full grid in section 5.4.

### r10 Header Loft

- **Role:** vista and transit, the way to S2. **Biome:** upper.
- **Dominant light:** the louvre. Six roof grilles (x 16-46) throw six parallel ash bars, leaning, across
  the riveted side of the tank: the only striped light in the map. **Accent:** A.
- **Set pieces:** the header tank, riveted iron, 180 x 50 px (x 14-49, y 9-18), hung from the roof
  trusses on L2 rods, open-topped, standing water at y 11; its overflow pipe up and east (section 1.6
  item 2); under it the far halls show more tanks receding.
- **Layout:** floor top y 23 west of x 30 (from the culvert), y 26 east of it. Rungs x 13 (y 9-22) and
  x 50 (y 9-25) up the tank's ends. A ledge x 52-55, y 16-17 under the east wall holds the broken
  flange of S2.
- **Food:** rivet-buttons along the tank's leaking bottom seam (row 19); seam-glow down the east wall
  where the overflow drips (x 55, y 5-12). 2 pools.
- **Species:** floats in the tank, studs on its plates. No hunters.
- **Exits:** W rows 19-22 (r00); E rows 14-15 secret, rows 18-25 (r20). Water: tank y 11, fixed.

### r20 Pump Hall

- **Role:** upper hub (three links, one secret). **Biome:** upper. This is ref-3.
- **Dominant light:** the ash shaft from the barred slot (x 32-39) leaning left 0.28 px per px in three
  steps across the flywheel; while the Heart beats, the turning spokes chop it into a slow flat strobe
  (one revolution per beat). **Accent:** A.
- **Set pieces:** the 130 px flywheel (centre (41, 17), r 13 tiles), its crank and the rod down to
  r21; the wheel pit (x 24-51, water y 30-32); two round bays behind; a hoist chain in the foreground;
  the Gauge Loft (S2) inside the west mass.
- **Food:** spandrel seam run from the leak at (22, 4) down to (22, 16), out of the player's reach (a
  stud pasture: studs walk walls); thread fringe under the mass; rivet-buttons under the bearing deck;
  the loft colony. 3 pools.
- **Species:** studs on the deck and floor, a float on the pit. No hunters: the drop to r21 is too
  narrow for lintels and the room never floods.
- **Exits:** W rows 14-15 secret, 18-25 (r10); E rows 11-16 and 21-28 (r30); S cols 10-12 (r21).
- Full grid in section 5.3.

### r30 Screen House

- **Role:** den D3 and the lintels' high-tide roost. **Biome:** upper.
- **Dominant light:** food light on the drum screen: a jammed rotating screen 120 px across (L2,
  x 14-40, y 3-28) whose mesh carries the densest bead-strings in the top row; the brightest food the
  player sees from a dry room. **Accent:** E / V. One ash slot over the stairwell is the secondary.
- **Set pieces:** the drum; the top of the spillway (the floor opens cols 30-43 into r31); a drum
  trough with standing water y 31 (x 16-27). The gallery (rows 17-18) continues r20's deck.
- **Layout:** lower floor top y 29; a ledge x 44-49, y 9-10 against the east mass, whose west wall
  (x 50-51) holds den D3's bore at (50-51, 7-8); a chain at x 43 (y 3-28) from the floor to the ledge.
  Lintels cannot climb chains.
- **Food:** threads on the drum (machine flora), seam-glow at the trough lip. 2 pools.
- **Species:** lintels roost here from about t 100 to 200, standing among the drum frames like more
  frames; studs. A den among sleeping hunters: the bore is too small for them, but leaving is a walk
  under their pits.
- **Exits:** W rows 11-16 and 21-28 (r20); S cols 30-43 L (r31).

### r01 West Sluice

- **Role:** feeding ground, the nursery. Its links are 3, 6 and 3 tiles: no lintel can enter, and the
  Shutter has "avoid" weight here. **Biome:** tidal.
- **Dominant light:** a bead curtain under the penstock headbeam, lit food hanging over the channel
  at low tide and floating up the face of the gates at high. **Accent:** E / V. Cold slot light is
  secondary.
- **Set pieces:** three penstock gates on screw spindles (L2, x 10-50, y 4-30) with their headbeam;
  the kerbed mouth of the penstock shaft (x 4-6, kerb top y 28); the landing under the r00 shaft
  (rungs x 42). Gauge x 8.
- **Food:** the curtain (threads from the headbeam soffit, y 12), seam-glow on the kerb and gate jambs
  below the crust. 3 pools.
- **Species:** floats, studs on the gate leaves.
- **Exits:** N cols 40-42 (r00); E rows 14-19 (r11); S cols 4-6 (r02).
- **Water:** low y 29 (own sill pool), high y 10, half-life 10 s.

### r11 Gate Gallery

- **Role:** hub: four links, the most traffic. **Biome:** tidal. This is ref-1's room.
- **Dominant light:** food light on the sluice gate (rivet-buttons on the leaf, the curtain under the
  gantry), held inside the gate's bay. Secondary: cold stone light from the barred slot in the east
  arch's crown (x 52-58), three steps, and the far halls through the arch. **Accent:** V.
- **Set pieces:** the sluice gate, 100 x 140 px in guides with rack and hand-wheel (L2, x 20-39,
  y 3-30); the high-water gantry (iron, rows 10-11, x 14-43 and 46-63) carrying the hand-wheel; the
  east arch straddling the edge; the roof-well kerb (x 35-44); the lip step and the walkway.
- **Food:** curtain threads under the gantry (y 12), two rivet points on it, seam points on the lip and
  the kerb, inside the well. 3 pools.
- **Species:** floats on both pools; studs on the gantry; lintels wade the east pool at low tide (ref-1
  has one standing in the arch); the Shutter comes up the roof well at high tide.
- **Exits:** W rows 14-19 (r01); E rows 5-9 and 12-32 L (r21); S cols 37-42 (r12).
- **Water:** low y 28, high y 10, half-life 4 s. Full grid in section 5.1.

### r21 Rod Shaft

- **Role:** gauntlet (vertical), den D2. **Biome:** tidal.
- **Dominant light:** the tide itself. Grate light falling down the rod drop from r20 (cols 10-12)
  lands on the line, so the line is the brightest thing in the shaft and climbs it in the flood,
  throwing caustic dashes up the walls. Below the room edge this light is cold stone: ash stays in
  the upper works (art bible §2), and r20's own slot (x 32-39, leaning left) does not reach the
  drop, so r21 needs a `grille` or `slit` prop of its own over cols 10-12. **Accent:** T.
- **Set pieces:** the pump rod (L2, x 30-31, full height) and its crosshead, an iron platform 6 x 2
  tiles (x 28-33) that strokes y 14-26 once per beat (the beat-driven lift); the flap plate in the floor
  (cols 36-39); the gantry end and den D2 at the top of the west side.
- **Layout:** guide chain x 11 from the drop (y 0-20) to a ledge x 8-15 at y 21-22; the gantry
  (rows 10-11, x 0-12) to the bore (13-14, 8-9); den chamber x 15-26, y 3-9 in a mass x 13-28,
  y 0-11. Middle pool on the bed y 33.
- **Food:** rivet-buttons on the crosshead and the rod's bolted joints (machine flora), seam-glow at the
  bed. 2 pools.
- **Species:** studs on the crosshead (they ride it); floats ride the line up and down the shaft;
  lintels pass through at low tide between r11 and r31; the Shutter at high tide (and through the
  flap once it is open).
- **Exits:** N cols 10-12 (r20); W rows 5-9, 12-32 L (r11); E rows 10-32 L (r31); S cols 36-39 door
  (r22).
- **Water:** low y 28, high y 10, half-life 4 s.

### r31 Spillway

- **Role:** gauntlet and feeding ground: the lintels' stair. **Biome:** tidal.
- **Dominant light:** a column of cold stone light from r30's slot falling the whole stairwell, laid on
  each landing as one flat step, three steps from top to bottom. In the ebb the spill falls through it
  as a lit sheet. **Accent:** S.
- **Set pieces:** the weir crest (x 22-27, top y 28), the sill of the middle pool; the stairwell
  (cols 28-43, full height) with iron-nosed landings every 3 rows; the gauge tower east of it.
- **Food:** rivet-buttons on the landing nosings and on the crest plates; seam-glow on the crest face.
  3 pools.
- **Species:** lintels (up after the knock, down in the ebb), studs on the nosings, floats on the pool.
  The Shutter at high tide.
- **Exits:** N cols 30-43 L (r30); W rows 10-32 L (r21); S cols 28-43 L (r32).
- **Water:** low y 28, high y 10, half-life 2 s.

### r02 Low Beds

- **Role:** the tidal feeding ground. **Biome:** drowned.
- **Dominant light:** food on the bared beds at low tide under dark air: a field of rivet-buttons on
  fallen penstock plates, seam-glow climbing the brick beds' faces from the channels. At flood the
  same pools light the water from below. **Accent:** E.
- **Set pieces:** a fallen valve disc 115 px across lying half-buried across beds B and C (L2); two
  colonnade piers (L2); the crown pocket in the soffit (x 30-45, rows 2-6); the ledge and ladder under
  the penstock shaft.
- **Food:** 6 rivet, 5 seam and 3 thread points on beds A to C. 3 pools.
- **Species:** studs graze bed B; floats work the channels; lintels wade in from r12 at low tide; the
  Shutter sweeps through in the flood.
- **Exits:** N cols 4-6 (r01); E rows 7-33 L (r12).
- **Water:** low y 31, high above (crown pocket), half-life 3 s. Full grid in section 5.2.

### r12 Volute Cistern

- **Role:** feeding ground for the brave, at flood. **Biome:** drowned. This is ref-2's room.
- **Dominant light:** food on the pump volute under water (rivet-buttons and beaded seams, six grazed
  discs), the room's three submerged pools. Secondary: the roof well's stone steps. **Accent:** V,
  with the Shutter's carmine the thing you watch.
- **Set pieces:** the volute casing 92 px across (L2, x 2-20, y 14-33), the rising main up the west
  wall into r11, the suction main along the bed into r22; near piers 25 px wide at x 20-24 and
  x 52-56; the walkway shelf x 46-61, rows 7-8, under its vault (rows 2-6).
- **Food:** volute and main (machine flora), seam-glow up one arris of each pier. 3 pools.
- **Species:** floats on the line, studs on the volute, lintels at low tide, the Shutter at high.
- **Exits:** N cols 37-42 (r11); W rows 7-33 L (r02); E rows 8-32 L (r22).
- **Water:** low y 31, high above (walkway vault pocket), half-life 2 s.

### r22 The Heart

- **Role:** secret (S3) and the Shutter's lair; the shortcut. **Biome:** drowned.
- **Dominant light:** food on the casing's flange bolts and the threads floating up in the pit pool,
  kept sparse. Carmine is the accent, not a light: it never casts (art bible §2, §4) and stays
  inside the Shutter's 48 px. At low tide the Shutter lies coiled in the heart pit, stranded, and a
  coiled Shutter leaks carmine from every bend: the thing you look at in the room. **Accent:** C.
- **Set pieces:** the pump-heart, a double-acting pump body 160 x 155 px (L2, x 14-46, y 2-33) with the
  rod entering its top cover at x 30-31; the heart pit (x 18-44, rim y 22, holds water at low); the
  valve chest (S3) on its east flank; the flap in the ceiling (cols 36-39); rungs up the casing (x 40,
  y 2-21).
- **Food:** threads in the pit, rivet-buttons on the casing's flange bolts; the chest's colony (S3).
  3 pools, one masked to the chest.
- **Species:** the Shutter (home); floats on the pit pool; studs on the casing.
- **Exits:** N cols 36-39 door (r21, opens from here); W rows 8-32 L (r12); E rows 8-32 L (r32).
- **Water:** low y 31, pit y 22; high above (west vault pocket), half-life 3 s.

### r32 Outfall

- **Role:** vista and secret (S1). **Biome:** drowned.
- **Dominant light:** outside light. The outfall arch (x 50-63, y 8-33) is barred by an iron screen;
  through it the palest stone light in the lower works lies flat across the water at high tide and
  across the mud at low. It is the only sight of the outside. **Accent:** S.
- **Set pieces:** the bar screen 140 px tall with a fallen raking arm; the foot of the spillway
  (cols 28-43 down to the bed); the air bell (S1) in the west ceiling.
- **Food:** seam-glow at the foot of the spillway and on the screen's sill; the bell colony (S1). 3
  pools, one masked to the bell.
- **Species:** lintels arrive down the spillway at low tide; floats come in on the flood; the Shutter
  passes on its way to the river side and back.
- **Exits:** N cols 28-43 L (r31); W rows 8-32 L (r22). The screen is solid: no exit east.
- **Water:** low y 31, high above (bell keeps rows 2-9), half-life 0.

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
prop machine L2 20 3 20 28 kind=sluice-gate
grid
...36 lines of 64 characters...
end
```

`prop <kind> <layer> <x> <y> <w> <h> [key=value ...]`, tiles, the rectangle the prop's painter owns.
Kinds: `machine` (the room's one colossal machine: `kind=` names its painter), `arch`, `bay`, `pier`,
`farhall` (L0, with `vp=x,y` and `steps=`), `grille` (a light source over solid tiles: `light=ash|stone`,
`lean=`, `steps=`), `gauge` (tick board), `pipe` (`hidden=1` for a dashed line inside solid, `to=` the
edge it leaves by), `rod`, `chain` and `fg` (L5 foreground), `flange`, `door` (an `X` region with
`opens-from=` a side and `state=closed|open`), `slit` (light only), and the two water props of
section 4.5, `drain` and `pocket`. Props never change collision except `door`.

### 4.2 Legend

| Char | Meaning | Collision |
| --- | --- | --- |
| `#` | masonry (brick, ashlar), drawn in section | solid |
| `I` | iron plate, riveted; studs graze it | solid |
| `X` | door: solid until its `door` prop opens | solid while closed |
| `%` | live hidden pipe: drawn as masonry with a dashed line | solid to animals, open to the player |
| `.` | air | open |
| `=` | one-way grate: stand on it, jump up through it, drop through with down | platform |
| `H` | rungs or iron ladder | open, climbable |
| `\|` | hanging chain | open, climbable, sways |
| `~` | standing water (upper and den rooms only; tidal water comes from `tide`) | open, water |
| `*` | seam-glow growth point (beads in joints) | open |
| `+` | rivet-button growth point | open |
| `!` | bead-string anchor (hangs in air, floats up under water) | open |
| `O` | den mouth, the 10 px bore: always a 2 x 2 block | open to the player only |
| `d` | den rest spot, one per den | open |
| `p` | player start, one in the world | open |
| `s` `f` `l` `h` `t` `c` | home node of a stud, float, lintel, Shutter, Turnkey, Caisson (not a trigger: where the abstract simulation starts it and where it returns) | open |

### 4.3 Validator rules

A room file fails if any of these is false:

1. Exactly 36 grid rows of exactly 64 characters, only legend characters; `id` matches the file name.
2. Border: every border tile is `#`, `I`, `X` or `%` except inside declared exits. Each declared exit
   matches a `link` in `world.map` exactly (side, range); open exit tiles are not solid (`%` for a
   `secret` exit; `X` allowed for a `door` exit). The neighbour declares the same range.
3. Solids are 2 tiles thick: every `#`, `I`, `X` or `%` tile lies in some 2 x 2 block of them (art bible
   §5, L3). `=` is exempt.
4. `O` tiles form 2 x 2 blocks. Each den has one `d`, reachable from its `O`; the region reachable from
   `d` without passing `O` holds no growth points and no water.
5. `*` touches `#` or `%`; `+` touches `I`; `!` has a solid directly above or below. In tidal rooms no
   growth point lies above the high line (the crust). Every growth point is within 16 tiles of a
   `pool`; at most 3 pools.
6. `~` only in upper and den rooms; every `~` tile has `~` or solid below and on both sides.
7. `p`, `s`, `l`, `d` stand on solid or `=`. `f` sits on the room's low line row (tidal, drowned) or on
   the top row of standing water.
8. Props lie inside the room, and a `door` prop covers exactly the `X` tiles it names.
9. Walk test at low and at high tide (coarse player: 2 tiles tall, rise 2, gap 4, rungs, chains,
   swimming, breach 2; the four grids of section 5 were run at the first draft's rise 3 and gap 5
   for 5.5, and re-run at these numbers with the same result, section 7): from every exit the player reaches every other exit in at least one tide
   state (a `secret` exit may lead only to its secret), and every `d` in both. At least half the growth
   points are within 1 tile of the player's path (bead-strings count along 8 tiles of thread) in some
   state; the rest are grazer-only and listed. The report lists which exits each entry reaches in
   each state, so tide-gated routes are visible.
10. World: 12 rooms on the 4 x 3 grid; links only between neighbours; openings 2 tiles or more; lintel
    links 21 rows or 12 columns or more; the room graph is connected with cycle rank 2 or more; at least
    one `door` link, 3 dens, 3 secrets.

A reference validator implementing rules 1 to 7, 9, 10 and the bounds half of 8 was run on this file
(it parses the `world` and `room` blocks below). Its output is in section 5.5. It is a scratch tool
for round 0; `ENGINE.md` should port it into the repo's tools next to the room loader.

### 4.4 The world block

```world
grid 4 3
tide period 270 phases 45 90 45 90 low 103 high 46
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
den D2 r21 16 9
den D3 r30 54 8
secret S1 r32 air-bell
secret S2 r20 gauge-loft
secret S3 r22 valve-chest
```

### 4.5 Additions the engine needs

`ENGINE.md` (sections 4.3 and 9) adds these to the format. They are part of it; the blocks above
were validated before they existed and do not use them yet.

- **Marks** `t` (Turnkey home) and `c` (Caisson home). `t` touches a solid (it clamps on a floor, a
  wall or a ceiling); `c` stands on solid in a bottom-row room. Engine rule E6 also checks that
  every home mark is on a tile its body type may use at some tide step. Homes proposed in section 7
  are not yet in any grid.
- **Prop `drain`:** two pools in one room share a level (a hidden pipe joins them). r11 needs one
  between its west pool and its east pool: without it the sill rule holds the west pool at the kerb
  top (row 27) and the line of ref-1 (row 28) is not reached.
- **Prop `pocket`:** pins the line of a trapped-air pocket at a row (`line=10` for the S1 air bell).
- **`world.map`:** a `source r32 E` line (where the river enters) and the start second of the cycle
  (200) on the `tide` line.

The exact arguments of `drain` and `pocket`, and how the `tide` line carries the start second, the
slack jitter (10 s) and the knock (35 s into low slack), are not written anywhere yet: the world-data
builder (engine assignment 2) fixes them in `world/roomfile.ts` and records them here.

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
.............|...............................H..................
.............|...............................H..................
.............|...............................H..................
.............|...............................H..................
..................H..........................H..................
##################H..........................H..................
##################H..........................H..................
##################H..........................H..................
##################H..........................H..................
##################H..........................H..................
##################H..........................H..................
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
way east is the colonnade bay (rows 7-33) to r12, which is where lintels and the Shutter come from.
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
the picture. The 2 x 2 bore at (28-29, 21-22) is the only way in. The antechamber holds the trough
(standing water y 24-25, one float), the light well (x 36-39, y 3-9, grille above) and the two exits.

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
prop machine L2 11 13 16 10 kind=gate-valve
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

## 6. The first three minutes

The game starts at cycle time t = 200 (mid-ebb), so the first outing shows the water going out,
the low slack, the warning and the flood. g is time since start.

| g | t | Where | Beat |
| --- | --- | --- | --- |
| 0:00 | 200 | r00 den | Black. A dim ember: the throat sac. Holding glow swells it and the chamber's brick comes up in amber around the valve body; letting go, it fades. The only lesson in the den: your light is yours. |
| 0:15 | 215 | r00 antechamber | Through the bore. Ash light in the well; a float in the trough darts when the sac brightens. Two seam beads at the trough lip: first food. |
| 0:30 | 230 | r00 -> r01 | Down the rungs (x 42). The West Sluice: the line has just settled at the kerb (y 29) and a 16 px wet band dries above it; the bead curtain under the headbeam still drips. The gauge board's ticks above the line are wet. Reading the tide starts here. |
| 0:50 | 250 | r01 | Feeding on the curtain's lower beads; floats ride the pool. No hunters can get in: a safe room to learn the body. |
| 1:00 | 260 | r01 -> r02 | Down the penstock shaft (rungs x 4) to the ledge. The Low Beds are bare (since t 257): the field of rivet-buttons on bed B, studs in the dark discs they grazed. |
| 1:10 | 0 | r02 | Low slack: silence, no beats. Feeding across the beds, jumping the 4-tile channels. |
| 1:30 | 20 | r02 | A lintel steps in through the east bay from r12, a gate walking on stilts, five pits along its soffit. Dimming the sac and lying in the west channel under the ledge hides you; staying bright on bed B gets you seen. |
| 1:45 | 35 | everywhere | The priming knock: two thuds, every line twitches twice. Studs shut their slots and go dark. The lintel turns and wades back east. |
| 1:55 | 45 | r02 | Flood: the beat starts, every 3 s. The channels fill; floats lift off the beds; the line climbs the bed faces. |
| 2:13 | 58 | r02 | Beds under. The thread anchors on bed C lift and float upward: the room is now water. |
| 2:25 | 70 | r02 | Carmine in the east bay, low: the Shutter riding the flood in from r12. The line lifts 3 px over its head before it shows. |
| 2:35 | 80 | r02 | Escape: the ladder at x 12 to the ledge, the rungs at x 4 up the shaft, the water following. The Shutter cannot take the shaft. (The crown pocket is the other choice, and a bad one.) |
| 2:53 | 93 | r01 | Out at the kerb. Below, r02 is full and the shaft is water to the brim. The West Sluice still holds its low pool: it lags the hub by about 10 s. |
| 3:00 | 100 | r01 | The beat quickens. Through the walkway the hub's line starts up the gate (t 101); here the curtain is still hanging. Choice: up the rungs to the den (r00), or east along the walkway to the hub before it goes under at t 111. |

## 7. Open points for the other documents

- **Checked against `CREATURES.md` §3.3 as written in round 0:** jump apex 14 px (2.8 tiles), about
  23 px across at take-off height, breach 10 px, crawl through 1-tile slots, climb on brick. The walk
  test re-run at rise 2 and gap 4 passes all four grids unchanged. Its coarse player climbs only rungs
  and chains, so it under-counts what the real player reaches (the r20 spandrel run is reachable by
  climbing brick). Lintel size 11 x 20 tiles sets the `lintel` link minimums; the Shutter's 15 px
  thickness decides the penstock shaft (3 tiles) and S1's throat (2 tiles).
- **Turnkey** (17 px wheel, 3 in the map): homes on the hand-wheel of the r11 gate, among the r20
  flywheel's bosses and on the r31 landings: places where a five-spoke wheel hides among four-spoke
  ones. **Caisson** (66 x 42 px, needs openings 45 px tall): only the bottom-row arcades qualify
  (r02-r12 rows 7-33, r12-r22 and r22-r32 rows 8-32), so it walks the bottom row, east to west and back,
  a room every 80 s. Second **Shutter** home: the suction main in r12, the first in the r22 pit.
- `CREATURES.md`: the per-species response to the tide signals in section 2.4 (knock, beat rate, slack).
- `ENGINE.md`: room files and `world.map` path; the door state in the save; per-room tide lag;
  trapped-air pockets decided on the tile grid when the level crosses a row (techniques §5.1 item 4).
  All four are answered there now (section 1, `SaveState`, 4.3) and folded back into 2.1, 4 and 4.5.
- The eight rooms without grids are specified to the level of exits, set pieces and key coordinates
  here; their grids are round-1 work and must pass the same validator.

### 7.1 Found by the completeness check (round 0), still open

Each needs a decision before the room or rule it touches is built.

1. **The run.** Nothing says what sleeping in a den does (`CREATURES.md` 3.2 needs R of 0.4 to
   sleep and sends the rule here), what happens after a death, when the game saves, or what an
   outing is for beyond staying fed. It has to be our own loop, not Rain World's hibernate, save
   and skip.
2. **Dens against ref-4.** The frame was repainted after sections 1.5, 3 and 5.4 were written. It
   locks a chamber of 100 x 75 px with a nook, a valve 29 x 61 px, a bore 30 px long with 6 x 24 px
   flanges, and a sill 9 px above the crust. Here D1 is 90 x 50 px with a valve prop of 80 x 50 px,
   D2 is 60 x 35 px and D3 50 x 35 px, every bore is one 2 x 2 block (10 px long), and D2's sill is
   level with the crust. Either the dens grow to the frame or the frame is accepted as a look, not a
   plan. No room has ref-4's view (a tidal gallery whose crust is at y 124): the middle row's crust
   is at y 50 everywhere.
3. **r11 against ref-1.** The grid adds a full-width iron gantry at rows 10-11, a chain and two
   ladders the full height of the room, the roof well and its kerbs at the gate's foot, an arch cut
   by the room edge and a gate about 25 px further west. The frame has none of these. Say whether
   the hub moves toward the frame or the compare judges the look only.
4. **Machine flora.** The gate leaf of r11, the volute of r12, the rod joints of r21, the drum of
   r30 and the Heart's casing carry their rooms' main food light. Rule 5 ties `+` to an `I` tile and
   `!` to a solid, and a machine is an L2 prop behind air. r11's grid hangs bead-strings in front of
   the gate and seeds seam-glow at its foot, but has no rivet point on the leaf, where ref-1 has the
   colony. Nothing says how a colony gets onto a machine or how far one growth point spreads: either
   marks are allowed on air tiles inside a `machine` prop's rectangle, or the spread rule (art bible
   §8) is given a reach in pixels per growth point.
5. **Depth in the bottom row at low tide.** The line is row 31 and the floor is rows 34-35, so the
   water is 15 px deep at most. The Shutter needs 20 px (`CREATURES.md` 2.5): its second home, the
   r12 suction main, is not legal at low tide. The Lintel hunts in 20 to 45 px, so it cannot hunt
   the bottom row's channels as 2.3 and section 6 have it do.
6. **Climbable faces.** If the player climbs any `#` face for 6 s (108 px), most rungs are
   optional, S1's "no climbable face" needs iron, and r20's spandrel run is in reach although the
   room entry says it is not. One rule in tile terms is needed, and the walk test should use it.
7. **The knock and the animals.** Sections 2.4 and 6 have studs shut and lintels turn at the knock.
   `CREATURES.md` gives no species a response to the knock or the beat (slack is used: floats doze
   and spawn, lintels sleep). Its animals leave when the depth at their feet changes, which is
   after the water has come, so the traffic is not yet a warning.
8. **r32.** "Outside light through the bar screen" is a grate light in a drowned room (the art
   bible allows a drowned room one roof well and no grate), it cannot "lie flat across the water at
   high tide" because the line has left the frame by then, and the engine's shafts fall from the
   roof, not from a side wall.
9. **Smaller.** r21: the guide chain on x 11 (y 0-20) runs through the gantry (x 0-12, rows 10-11).
   r31 names no machine of 90 px (rubric check 7). r30 has lintels roosting on a dry floor, while
   their legal band is water 6 to 45 px deep. r01's "avoid" weight for the Shutter has no field in
   the room format. r12's well light needs its own `slit` prop: nothing in r11 shines down the well.
