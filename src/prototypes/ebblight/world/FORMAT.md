# Ebblight room and world format, as implemented

Written by the world-data builder (round 1, assignment 2) for the lead to fold into `WORLD.md`
section 4 (4.1, 4.2, 4.4 and 4.5). This is exactly what `world/roomfile.ts` parses and
`world/validate.ts` checks. Where it differs from `WORLD.md` 4 as written in round 0, the
difference is marked **(changed)** or **(new)**.

Files: `src/prototypes/ebblight/world/world.map` and `src/prototypes/ebblight/world/rooms/rCR.room`.
Plain text, UTF-8. In every line except grid rows, `#` starts a comment and blank lines are
ignored. Words are separated by spaces; `"double quotes"` keep a phrase as one word.

## 1. `world.map`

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

## 2. Room files

```text
id r11                     # required, must match the file name
name Gate Gallery          # the rest of the line; quotes optional
biome tidal                # upper | den | tidal | drowned
role hub                   # hub | feeding | gauntlet | den | secret | vista
lut dry                    # dry | ash | den
tide 28 10                 # low row, high row ('above' for a drowned room's high), or '- -'
lag 4                      # seconds
weights shutter=avoid      # optional (new), see 2.3
exit E 12-32 lintel        # side, inclusive range, flags: lintel, secret, door=<id>
pool A 27 18               # name, centre tile; at most 3
prop machine L2 20 3 20 28 kind=sluice-gate
prop drain 28,31 54,31     # (new) see 2.2
prop pocket 10,6 line=10   # (new) see 2.2
grid
...exactly 36 rows of exactly 64 legend characters...
end
```

`id`, `name`, `biome`, `role`, `lut`, `tide` and `lag` are required, each once. Header lines come
before `grid`; nothing but blank lines may follow `end`. Trailing spaces on grid rows are ignored.

### 2.1 Props

`prop <kind> <layer> <x> <y> <w> <h> [key=value ...]`: tiles, the rectangle the prop's painter
owns; layer `L0` to `L5` (or `0` to `5`). Kinds: `machine` (needs `kind=`; one per room), `arch`,
`bay`, `pier`, `farhall`, `grille`, `gauge`, `pipe`, `rod`, `chain`, `fg`, `flange`, `door`
(needs `id=`; may have `state=open`), `slit`. Values are kept as strings in `PropDef.args`
(`vp=56,28`, `steps=0.62,0.38`, `to=S`). A prop with `to=<side>` or `from=<side>` must reach that
edge and have a partner of the same prop kind in the neighbour on the same rows or columns (E3).

### 2.2 The water props (new; RULINGS R5(e))

- `prop drain <x1>,<y1> <x2>,<y2>`: two pools in one room share a level (a hidden pipe joins them).
  Each point is an open tile inside one of the pools. Parsed as `PropDef { kind: 'drain', layer: 4,
  x, y, w, h }` = the box spanning both points, with `args.a = "x1,y1"` and `args.b = "x2,y2"`.
  r11 has `prop drain 28,31 54,31` (west pool to east pool).
- `prop pocket <x>,<y> line=<row>`: pins the line of a trapped-air pocket at `row`; the point is an
  open tile inside the pocket. Parsed as `PropDef { kind: 'pocket', layer: 4, x, y, w: 1, h: 1 }`,
  `args.line = "<row>"`. For r32's air bell: `prop pocket <a tile in the bell> line=10`.

Layer 4 is the water, which is never baked: painters skip these props.

### 2.3 Weights (new; RULINGS R5(e))

`weights <species>=<attract|avoid|forbid> ...` on one line, at most once. Species: `float`, `stud`,
`turnkey`, `lintel`, `shutter`, `caisson`. `RoomDef` has no field for it yet (contract request), so
the parser stores it as an unpainted prop: `PropDef { kind: 'weights', layer: 4, x: 0, y: 0, w: 64,
h: 36, args: { shutter: 'avoid', ... } }`.

### 2.4 Legend

| Char | Tile (`TILE_ID`) | Notes |
| --- | --- | --- |
| `#` | MASONRY | solid |
| `I` | IRON | solid |
| `X` | DOOR | solid while closed; becomes AIR in `WorldGrid.tiles` while its `door` prop is open |
| `%` | PIPE | solid to animals, open to the player |
| `.` | AIR | |
| `=` | GRATE | one-way platform |
| `H` | RUNG | climbable |
| `\|` | CHAIN | climbable |
| `~` | STANDING | standing water, upper and den rooms only |
| `O` | BORE | 2 x 2 blocks; open to the player only |
| `*` `+` `!` | AIR | growth points: `MarkDef` kinds `seam`, `rivet`, `string` |
| `d` `p` | AIR | den rest spot, player start |
| `s` `f` `l` `h` `t` `c` | AIR | homes: stud, float, lintel, Shutter, Turnkey, Caisson |

**(new)** A `f` with `~` directly left or right of it is STANDING, not AIR: it floats in the
standing water it was drawn in (r00, r20).

Marks are listed in `RoomDef.marks` in grid order (row by row, west to east).

## 3. Rooms without a file

A room listed in `world.map` with no room file is built as a solid placeholder: all MASONRY, no
exits, pools, props or marks, with the name, biome, role and tide of its `room` line.
`isPlaceholder(room)` (in `roomfile.ts`) tells it apart. The validator checks it only through
`world.map` and prints "no grid in this file".

## 4. Validator rules as implemented

`node tools/ecosystem-world/validate-rooms.mjs [--strict] [--quiet]` prints the report of `WORLD.md`
5.5 and exits 1 on any error. `WORLD.md` 4.3 rules, with these readings:

1. Shape and legend, checked by the parser.
2. As written. A `secret` exit's tiles are `%` or open; a `door` exit's are `X` or open.
3. Each `#`, `I`, `X` or `%` lies in a 2 x 2 block of such tiles inside the room (kinds may mix).
4. `O` tiles form 2 x 2 blocks. The den region is the flood fill (4-connected) from `d` over tiles
   open to the player, stopping at `O`; it must touch an `O`, hold one `d`, no growth point and no
   water at low or high tide. Every bore must open onto a den region. Every `d` is a `den` line in
   `world.map` and every `den` line has its `d`.
5. 4-neighbours: `*` touches `#` or `%`; `+` touches `I` **or lies inside a `machine` prop's box**
   (R2); `!` has a solid or the top edge of a machine's box directly above it, **or** a solid
   directly below it on a tile that is under water at high tide (a thread anchored on a bed floats
   up: r02). In tidal rooms no growth point lies above the high line. Every growth point is within
   16 tiles (straight line) of a pool; at most 3 pools.
6. As written; `~` beside or below `~` or a solid.
7. `p`, `s`, `l`, `d` have solid or `=` below; `t` touches a solid; `c` has solid below in a
   bottom-row room; `f` is on the low line row or the top row of standing water.
8. Props inside the room; each `door` prop covers only `X` tiles and every `X` is in one; a door is
   named by a link of its room; a door exit's prop exists in one of its two rooms; `drain` and
   `pocket` points are open tiles; one `machine` per room.
9. The walk test, per room at low and at high tide, from every exit: a coarse player 2 tiles tall
   walks, falls, jumps 2 up and lands up to 5 across (a 4-tile gap), climbs rungs and chains, swims
   and jumps 2 out of water, drops through `=`, and **climbs 10 tiles of legal masonry per grip**
   (R5(b): `#` above the crust in the middle row, any `#` in the top row, none in the bottom row,
   never iron), wall-jumping from it (the rise counts against the grip). Every exit must reach every
   other at one tide or the other (secret and door exits excepted); every `d` must be reached from
   every exit at both tides; at least half the growth points must lie within 1 tile of a reached
   tile at some tide (a `!` counts along 8 tiles of thread, down from a ceiling or up from a floor).
   Water for the test: open tiles at or below the room's line (its `tide` header, held between its
   high and low rows), less air that cannot rise out (up or sideways to the air above the line, or
   out by an N, E or W exit), less bodies that drain through an exit into a neighbour whose line
   stands lower (the r11 roof well at low tide); a `pocket` pins its pocket's line; `~` is water.
10. As written; links overlapping on one edge, and a `source` off the outer edge, also fail.

Engine rules (`ENGINE.md` 4.5): E1 and E2 run on water/tide.ts `fillWorld` once that file is not a
stub and every room has a file; E3 as in 2.1 (unchecked while the neighbour has no file); E4 is a
warning while round 1 allows stand-in machines (`--strict` makes it an error), and waits for the
painter list; E5 counts pools plus sides with exits as light groups (at most 12) and growth points
as sites (at most 64); E6 checks each home at six tide steps from low to high: a Stud on a tile
whose back plane is brick or iron (a `machine` box is iron, a `pier` or `bay` brick, a `farhall`
none, anywhere else the back wall), a Float on the line, a Lintel on a floor under 45 px of water
or less, a Shutter in 20 px or more, a Turnkey dry against a solid, a Caisson on a floor in the
bottom row.
