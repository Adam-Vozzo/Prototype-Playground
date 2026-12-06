# Ebblight room and world format

Folded into `docs/ecosystem-world/WORLD.md` section 4.5 at integration (round 1, assignment 15).
That section is the format as `world/roomfile.ts` parses it and `world/validate.ts` checks it; this
file is kept only so old links land somewhere.

## Round 2 additions (the architect's pass, RULINGS R13)

What `world/roomfile.ts` parses since round 2, on top of `WORLD.md` 4.5. The docs builder folds this
into 4.5; until then this section is the format. Who uses each item is in
`docs/ecosystem-world/rounds/round-2-interfaces.md`.

| Item | Syntax | Meaning |
| --- | --- | --- |
| lair | legend `l` (unchanged character) | A Lintel lair: `MarkDef` kind `home-lintel`, nav node kind `home`. One Lintel lives at each lair. Since round 2 (R13) the lairs are r11 (57,32, the east pool under the arch, R13 'the Lintel's place is the arch'), r21 (22,32) and r31 (12,32), each on its pool's floor by the Floats; none in r01 (no wader enters it) or the drowned row |
| roost | legend `r` **(new)** | Where Lintels stand out the flood: `MarkDef` kind `roost-lintel`, nav node kind `roost`. An open tile with solid or `=` below, on wader ground. One in r30. A room's roost nodes come after all its other nodes, so adding one renumbers nothing |
| span | `world.map`: `span <id> <kind> <layer> <wx> <wy> <w> <h> [key=value ...]` **(new)** | A prop that crosses a room edge, written once, in WORLD tiles (`wx` 0-255, `wy` 0-107). The parser copies it into `props` of every room its box touches, moved to that room's tiles, with `span=<id>` added; every point or row argument is a world tile too and is moved the same way (`vp=x,y`, `springing=`, `lintel=`; a `leak=x,y` stays only in the room that holds it). The east arch of r11 and r21 is `span arch-e11` with its far hall `span hall-e11`. In a room's copy `x` or `y` may be negative and `x + w` may pass 64: painters clip, and take every phase from world pixels, so the halves meet. Not for `door`, `drain` or `pocket`. The validator's "leaves the room" rule skips a copy |
| fall | `fall=<px>` on a `grille` or on a `slit` with `light=` **(new)** | How far the shaft falls: its darkest step ends `<px>` below the prop's top row, in whatever room that is. Without it the fall is the reference painter's (stone 0.92 / 230, ash 0.95 / 260). The shaft passes through open tiles only, so it reaches the room below only through an exit. In the rooms: r30 `grille 33 0 11 2 fall=515` (to r32's line), r20 `grille 10 16 3 2 fall=240` (to r21's), r11 `grille 37 27 5 1 fall=200` (to r12's) |
| grille over a grating | a `grille` whose box lies on a row of `=` **(round 2, B4)** | The grating is the opening (r11's well mouth): the grille paints no bars of its own on `=` tiles, the fixture painter draws them. A grille need not sit on solid tiles |
| flat arch head | `head=flat` on an `arch` **(round 2, WD3)** | The head is elliptic, from the `springing=` row up to the box's top less the 5 px ring, so every arch of the gallery arcade springs at row 14 with its crown at row 5 whatever its span (flatter than round for r11's 26-tile arch, taller for r01's 10-tile one). Without it the head is round and the springing drops until it fits, as in round 1 |
| a drowned room's light | header `light ref-2` or `light ref-6` **(round 2, lane P's request)** | The reference whose ambient light a drowned room takes (`roomLight()` in `world/roomfile.ts`; `light/lightbake.ts` reads it). r12 `ref-2`; r02, r22, r32 `ref-6`. Only a drowned room may name one |
| louvre bars | `bars=<N>` and optional `open=<fraction>` (default 0.72) on a `grille` **(new, B2)** | The parser writes the grille as N grilles across its box, slot i at `x + round(i * w / N)`, `round(w / N * open)` tiles wide with at least a tile of masonry between, each with `bar=i/N`. So the roof throws N separate bars of light (r10's louvre: six) and not one wedge; the light bake, the slot the baker opens and the painter see N ordinary grilles |
| colonnade far hall | `farhall` with `kind=colonnade`, optional `gap=<tiles>`, `lintel=<row>` **(round 2, B3)** | Square far piers under a flat lintel, standing on a floor line, redrawn at each step toward `vp` (RULINGS R12, AD4): piers run from the lintel to the floor in air and through every water band; under the floor line the hall is open (water at flood). `gap` is the clear width between far piers (default 1.6 x the box's half-width), `pitch` the pier spacing, `lintel` the far lintel's soffit (default the box's top row). A farhall over no arch or bay opens the back wall only where nothing nearer stands; a nearer surface painted over it takes light again |
| arcade far hall | `farhall` with `kind=arcade`, optional `gap=<tiles>`, `pitch=<tiles>`, `lintel=<row>` **(round 2 polish, A2)** | Round-headed far arches on piers (ref-6's east end; RULINGS R12 "arcades in flat steps"): the crown of each far arch stands at the `lintel` row, its half-width is `gap` x 2.5 px, piers every `pitch`; the arcade stands on a floor line like the colonnade's and is open under it (water at flood). r02's far hall |
| string under a machine | `!` inside a machine's box, under its body **(round 2, B3)** | Validator rule 5 accepts a string whose tile above lies in a machine's box (a painted lower edge lies inside its box: r11's leaf ends at row 23 of a box to row 30); the bake puts the lip beads on the painted edge up to 3 px above the tile |
| timed door | `timed=clack` on a `door` prop **(new)** | The clock moves this door: open from the start of low slack until the priming knock (`TideState.knocked` false), shut for the rest of the cycle. r22's clack |
| pushed door | `opens-from=<side>` on a `door` prop (unchanged syntax) | Shut until the player pushes it from that side, then open for good. r22's flap |

No slit sits on an exit tile (R13): where a room's light comes down through an exit, the room above
owns the grille and gives it `fall=`. Validator rule 8 fails a `grille`, or a `slit` with `light=`,
that covers an exit tile, and a `fall=` that is not a positive length.

The walk test (validator rule 9) takes its body sizes and moves from contracts `PLAYER_BODY` and
`PLAYER_MOVE` (round 2, WD2): the coarse body is 1 tile across and `ceil(RUN_H / 5)` tall, but a
move up or down needs a passage as wide as the body that makes it: swimming `ceil(UPRIGHT_W / 5)`
(2 tiles: a two-tile water shaft passes, a one-tile one does not), climbing a rung, chain or wall
`ceil(CLIMB_W / 5)` (1), falling and jumping `ceil(RUN_W / 5)` (3). A leap out of water climbs
`1 + floor((LEAP - e) / 5)` rows (2 for LEAP 10: a rim one tile above the line, not two).

## Round 2 polish (A2)

- `Baker.sprout` paints a colony seeded in play (bake/flora.ts `growSprout`): a seam on the brick
  joints within 7 px of the site's tile, or the one or two free rivet heads within 8 px, E1-E3
  exact pixels with the usual biomass thresholds, never above the crust (+4 px), on a far step or on
  another colony's pixels. It appends the site to the bake and makes its group an unsolved
  `'sprout'` group for `LightBaker.resolve`. False when nothing can grow there.
- A `door` with `timed=clack` paints its box as an open passage (K0 throat, K1 rim, S1 sill), which
  the mover's shut plate covers: open and shut differ in value at 1x.
