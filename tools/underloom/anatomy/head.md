# Underloom: what holds it up

The skeleton of the world, in metres, for whoever builds a room. Why it exists: [world.md](world.md) §3, and the owner's first note, that the place looked like platforms floating in the sky. Everything here comes from
`src/prototypes/underloom/world/frame.ts` (the frame, as data) and the plan. **Don't edit this page**: change `tools/underloom/anatomy/words.mjs` or `frame.ts` and run `node tools/underloom/anatomy/make.mjs`.

World axes: x east, y up, z south.

## 1. The picture to have in your head

A river gorge, 570 m from bank to bank, running north to south, with a lake in the bottom of it. In it stands a loom like a four-poster bed, as a mill stands over its stream. A cliff to the north, brick works in terraces up the east bank, folded linen that has gone to wood up the west, and to the south the Downs,
rolled hills in rows, to the horizon. Sky over all of it, and a low sun in the south-west that hasn't moved for eleven generations. The mill that stood round the loom has mostly come down: `world/land.ts` has the ground and what is left.

```
  SECTION, from the west (north on the left)                              LOOKING NORTH
  y 294                    hen                       (sun: s-w)                hen
    228   ______________  _| |_ (sky) __P___ slates ___P                 P______         _____P
    212        CARDS       CROWN        P  sword arm    P                P     CROWN         P
    143     #########======ridge========P===top beams===P \              P===================P  HARNESS
            #  Cards #   HARNESS (hangs) P              P  \  REED       P   (strings)       P  hangs
     57   racks      o~~~~the Warp~~~~~~~P~~~~heddles~~~P~~~|||          P~~~~~~~Warp~~~~~~~~P
            CREEL    |  hoist  SELVAGE   P              P    ~~~last row P                   P
    -16   racks  ===sill===joists=======toll beam=======girt     \       P====toll beam======P=
    -28   ==================west and east rails======================(o) breast beam
            |                THRUMS (hang)                      cloth|   P Thrums            P  DRIFTS (stand)
   -102   racks                          P              P ( ROLL )   |   P                   P  DYEWORKS (brick)
   -137  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ water ~~~~~~~~~~~~~~~~~~~~~~    MOTHWOOD (the west slope)
   -188            TREADLES              P     axle (o) P                P======axle=========P
   -252  ================================ the river's bed ==============================================
         z -204 (cliff, to y 150)       z 4            z 88      z 212  x -260   x -92      x 62     x 310
                                                    then the Downs, z 270 to 4000       slope to y 54   bank to y 40
```

- **Four Posts**, black oak, 12 m square with cut corners, iron-strapped, from the rock to far above the cliffs. White numerals every ten metres say how many metres you are above the river's bed: Selvage's square is at 236, the Toll Road at 230,
  the Creel's top at 300, the slates at 468. Middles at x -92 and 62, z 4 and 88.
- **Two rails** run the length of the gorge through the Posts, at y -32 to -24, from the north wall and the cliff behind it to two brick piers in the shallows of the south. **Three beams** lie across them at y -28 to -20: the sill in the north, the *toll beam* between the north Posts, the south girt between the south Posts.
  **Six joists** lie across those, north to south, and Selvage lies on the joists.
- **The top beams** join the Posts at y 138 to 148. The Harness hangs from them.
- **The Warp** leaves the Creel over the whip roll at y 57, passes over the town at y 50, opens into two sheets at the heddles (z 44 to 84) and closes at the last row (z 160). **The cloth** goes on over the breast beam (z 200), and down
  and back to the Roll. The Warp always runs north to south: it is the compass.
- **The reed** is a comb 240 m wide on two sword arms from the slates. At rest it hangs at z 141, y 56 to 150, south of the town.
- **What is left of the mill:** the north wall behind the racks, with bays of it down in the west and east; its south-west corner, arches with ivy on them, standing in the lake; four bays of piers between the works and the Downs; and a piece of roof on top of the loom, from the north wall to the Posts, with nothing over the west
  (x -114 to 0, z -110 to 8), where the Weathercock stands: from the Toll Road he is up in the north-west.
- **The sun** stands in the south-west, a hand and a half above the hills. What faces it is cream, what doesn't is its own colour in shadow. Shadows fall north-east.
- **Water** lies at y -137, with the lamps of the pedals' street under it.

What each region is: Selvage **lies on** joists, a shuttle on its slip. The Thrums **hang** from the same joists. The Harness **hangs** from the top. The Creel and the Cards **stand** on uprights from the river's bed up the north wall and the cliff. The Drifts and the Dyeworks **are a brick
works** in the east bank. Mothwood **is the west slope**. The Treadles are **the bottom of the lake**. The Crown is **the top, and what is left of a roof**. The Roll and the Reed are **the loom's own moving parts**.

## 2. Using it

- **Is it bare anywhere?** `node tools/underloom/pink.mjs <region>[.room]` stands in every door and in the middle, looks with the whole outside round it, and says what is bare below the horizon (the most is 0) and which floors look like card. `--out a.png` shows the worst view.
- **You get the frame without asking.** After your `shape` the engine calls `frame(m, r)`: every Post, beam and joist in your box, right place, straps, numerals and collision. Don't build one yourself, and keep your walls and floors from
  filling it: a Post comes *through* a floor, with a gap round it that somebody has stuffed with felt.
- **Ask what's there** (`import { here, overhead, underfoot } from '../../frame'`): `here(r)` lists the pieces in your box with their corners; `overhead(r, x, z)` is the first timber over a point, also far above your box, to tie a cord to;
  `underfoot(r, x, z)` the first one below, to stand a leg on. All in the room's own space.
- **What bears your room must be seen in your room**: the line under "Bears it" is a thing to build. In a closed room it is the ribs, the tie rod through the ceiling, the upright in the corner; in an open one the whole length of it.
- **To look out**, be `open` in the plan, or call `r.outlook()` in the shape and leave a real hole. Sky is welcome; what is below the horizon is land, water or somebody's roof, and is there already. Never close a hole with a pale pane: the outside is really there (`world/vistas.ts`), at true positions.
- **Things that leave your box** go on outside it only if the outside draws them. Cords: end them on a timber, or let them leave through the top where a room or a timber stands over them. Pipes, chains, cables that go somewhere particular:
  tell `architect` both ends.
- **One room, printed:** `node tools/underloom/anatomy/make.mjs --room thrums.tollroad`.
