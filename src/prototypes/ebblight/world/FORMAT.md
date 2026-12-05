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
| lair | legend `l` (unchanged character) | A Lintel lair: `MarkDef` kind `home-lintel`, nav node kind `home`. One Lintel lives at each lair. Round 2 adds lairs in r01 and r21 |
| roost | legend `r` **(new)** | Where Lintels stand out the flood: `MarkDef` kind `roost-lintel`, nav node kind `roost`. An open tile with solid or `=` below, on wader ground. One in r30. A room's roost nodes come after all its other nodes, so adding one renumbers nothing |
| span | `world.map`: `span <id> <kind> <layer> <wx> <wy> <w> <h> [key=value ...]` **(new)** | A prop that crosses a room edge, written once, in WORLD tiles (`wx` 0-255, `wy` 0-107). The parser copies it into `props` of every room its box touches, moved to that room's tiles, with `span=<id>` added; a `vp=x,y` argument is moved the same way. In a room's copy `x` or `y` may be negative and `x + w` may pass 64: painters clip, and take every phase from world pixels, so the halves meet. Not for `door`, `drain` or `pocket`. The validator's "leaves the room" rule skips a copy |
| fall | `fall=<px>` on a `grille` or on a `slit` with `light=` **(new)** | How far the shaft falls: its darkest step ends `<px>` below the prop's top row, in whatever room that is. Without it the fall is the reference painter's (stone 0.92 / 230, ash 0.95 / 260). The shaft passes through open tiles only, so it reaches the room below only through an exit |
| louvre bars | `bars=<N>` and optional `open=<fraction>` (default 0.72) on a `grille` **(new, B2)** | The parser writes the grille as N grilles across its box, slot i at `x + round(i * w / N)`, `round(w / N * open)` tiles wide with at least a tile of masonry between, each with `bar=i/N`. So the roof throws N separate bars of light (r10's louvre: six) and not one wedge; the light bake, the slot the baker opens and the painter see N ordinary grilles |
| colonnade far hall | `farhall` with `kind=colonnade`, optional `gap=<tiles>`, `lintel=<row>` **(round 2, B3)** | Square far piers under a flat lintel, standing on a floor line, redrawn at each step toward `vp` (RULINGS R12, AD4): piers run from the lintel to the floor in air and through every water band; under the floor line the hall is open (water at flood). `gap` is the clear width between far piers (default 1.6 x the box's half-width), `pitch` the pier spacing, `lintel` the far lintel's soffit (default the box's top row). A farhall over no arch or bay opens the back wall only where nothing nearer stands; a nearer surface painted over it takes light again |
| string under a machine | `!` inside a machine's box, under its body **(round 2, B3)** | Validator rule 5 accepts a string whose tile above lies in a machine's box (a painted lower edge lies inside its box: r11's leaf ends at row 23 of a box to row 30); the bake puts the lip beads on the painted edge up to 3 px above the tile |
| timed door | `timed=clack` on a `door` prop **(new)** | The clock moves this door: open from the start of low slack until the priming knock (`TideState.knocked` false), shut for the rest of the cycle. r22's clack |
| pushed door | `opens-from=<side>` on a `door` prop (unchanged syntax) | Shut until the player pushes it from that side, then open for good. r22's flap |

No slit sits on an exit tile (R13): where a room's light comes down through an exit, the room above
owns the grille and gives it `fall=`. The validator gets this rule in round 2.
