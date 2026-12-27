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

### Every member, in world metres

| | Lowest corner x, y, z | Highest corner | Rests on | Rooms it passes through |
| --- | --- | --- | --- | --- |
| the north-west Post | -98, -252, -2 | -86, 228, 10 | the floor of the pit | thrums.tollroad, moth.hem, treadles.kelp, crown.cellar |
| the north-east Post | 56, -252, -2 | 68, 228, 10 | the floor of the pit | selvage.undercroft, thrums.warrens, thrums.gallery, creel.lowracks, dye.tidemark, harness.nave, harness.vergers |
| the south-west Post | -98, -252, 82 | -86, 228, 94 | the floor of the pit | roll.outer |
| the south-east Post | 56, -252, 82 | 68, 228, 94 | the floor of the pit | thrums.pipe, drifts.lintgate, treadles.left, reed.shed |
| the west rail | -96, -32, -204 | -88, -24, 212 | the two west Posts, the north wall and a brick pier in the south | creel.threadbridge |
| the east rail | 58, -32, -204 | 66, -24, 212 | the two east Posts, the north wall and a brick pier in the south | selvage.undercroft, thrums.fringe, thrums.gallery, treadles.climb |
| the toll beam | -86, -28, -1 | 56, -20, 9 | the two north Posts | selvage.undercroft, thrums.tollroad, thrums.ropewalk, thrums.westfray, thrums.gallery |
| the south girt | -86, -28, 84 | 56, -20, 92 | the two south Posts | roll.stairs |
| the sill | -88, -28, -56 | 58, -20, -52 | the two rails | creel.run |
| the whip roll | -86, 55, -48 | 56, 59, -44 | the uprights of the Creel | creel.spindles |
| the north top beam | -86, 138, 0 | 56, 148, 8 | the two north Posts | harness.nave |
| the south top beam | -86, 138, 84 | 56, 148, 92 | the two south Posts | (seen, not touched) |
| the west top beam | -96, 138, 10 | -88, 148, 82 | the two west Posts | (seen, not touched) |
| the east top beam | 58, 138, 10 | 66, 148, 82 | the two east Posts | harness.nave |
| the ridge beam | -48, 138, -110 | -40, 148, 84 | the Cards' last pier and both top beams | (seen, not touched) |
| the axle | -86, -191, 85 | 56, -185, 91 | iron shoes on the two south Posts | treadles.crankhall, treadles.left, treadles.right, treadles.eelrace |
| the breast beam | -98, -24, 192 | 68, -8, 208 | the south ends of the two rails | (seen, not touched) |
| the Roll | -86, -153, 65 | -2, -51, 167 | iron cheeks on the two south Posts | (seen, not touched) |
| Selvage's six joists | x -20, -12, -4, 4, 12, 20 (2.4 wide), y -20, z -54 | y -16, z 88 | the sill, the toll beam, the south girt | thrums.slipway, roll.stairs |

### One great thing for each region

Something that runs through at least four rooms, always at the same place in the world. Whoever has seen it in two rooms knows how they lie. `frame(m, r)` puts it into your rooms like a Post; say what it's for, let people hang things on it.

| Region | What | Rooms, in its order |
| --- | --- | --- |
| Selvage | the shuttle's hull and the six joists it lies on | town, undercroft, cellar, and the Slipway under its prow |
| Thrums | the toll beam | tollroad, ropewalk, westfray, gallery, and the undercroft |
| Drifts | the wind main, riveted sheet iron 2.6 m thick (built by the Drifts themselves) | pickerhall, fold, field, walk |
| Treadles | the axle | left, crankhall, eelrace, right |
| Reed | the west sword arm | armfoot, dents, and the Crown's swordarm |
| Roll | the beam and the cloth's own turns | galleries, rubbings, names, core |
| Creel | the long tie, an iron rod that holds the west racks to the cliff | washing, threadbridge, run, hoist |
| Mothwood | the curtain pole, with its rings | hall, tinea, firstfold, hem |
| Harness | the long string, felted, thick as a tree | court, tuning, vergers, stopped |
| Dyeworks | the main drain, cast iron, with three colours running out of its joints | kermeswall, weld, mixing, tidemark |
| Crown | the split rafter, bound with rope where it went | loft, eaves, arch, gutters |
| Cards | the chain of cards | chain, lacestair, blanks, reading, chute |

## 3. Seams

A border is forty metres long, twenty on each side of its door: over them stuff, light and sound of the two places mix, and the loudest steady sound of the next one is heard first, before anything of it is seen. Both builders do their half; whoever builds second looks at what the first did. One thing crosses every border whole.

| Door | From, to | What crosses it | What has got from the first into the second | And back | Heard first |
| --- | --- | --- | --- | --- | --- |
| th-gate | thrums.tollroad, selvage.town | The toll beam goes in under the arch; the first joist sticks out over it. | Rust-red bundle ends lie swept against the inside of the gate; green light on the threshold stone; the last rope of the road is tied to a town railing. | Lamplight on the last ten metres of road, a cobble or two among the bundles, washing overhead on a line that starts in the town, stove smoke, voices. | from The Toll Road: voices and a stove door; from Selvage: rope, creaking, a long way up and down |
| th-hatch | selvage.undercroft, thrums.ropewalk | The winch's cable, in plain sight all the way. | A cold green draught up the hatch, and cord ends tied to the winch frame. | The bucket is painted in the town's green. A lamp is let down on a second line, and has dripped. | from The Undercroft: rope, creaking, a long way up and down; from The Ropewalk: voices and a stove door |
| dr-road | thrums.fringe, drifts.lintgate | The road's bundle ends in an iron shoe on the gatehouse wall; a roof truss of the mill sticks out over the last tassels. | Tassels frozen white at the tips, green lint in the gate's corners. | Snow of lint on the last tassels and in the road's ruts, a cold draught, sound going dull ten metres before the door. | from The Fringe: nothing, more and more of it, and then the belt; from Lint Gate: rope, creaking, a long way up and down |
| dr-warm | drifts.drums, dye.dryingloft | The party wall, brick on one side and brick on the other, and the drums' bed plates through it; the dripping bolts hang from the beam the drums stand on. | Lint round the shutter, singed brown at the tips; none of it further in than the first bolt. | Red light round the shutter's edges, two metres of floor with no snow on them, a puddle with a skin of blue. | from Carding Drums: something simmering; from The Drying Loft: nothing, more and more of it, and then the belt |
| dr-wool | drifts.lintgate, selvage.undercroft | The lift's two cables, white with wool. | Lint in the undercroft round the cage, a drift against the hatch. | A mooring rope's end used as the cage's gate; a town lamp. | from Lint Gate: voices and a stove door; from The Undercroft: nothing, more and more of it, and then the belt |
| cr-belt | drifts.belt, creel.beltfoot | The belt itself, on two cables. | White fleece on the racks nearest the drum, thinning over two bays. | Brown dust on the belt; a bobbin that rolled all the way down. | from The Roving Belt: bobbins turning, thousands, each a little off; from Belt Foot: nothing, more and more of it, and then the belt |
| cr-thrums | thrums.gallery, creel.lowracks | The north-east Post stands on both sides of the door; the toll beam lies along the gallery's wall under it. | Cords wound on the first two bobbins, green ones; a Snips' nest in the lowest rack. | Amber light under the door, dust in a shaft of it, an oxblood thread hanging down into the gallery with an empty bobbin on it. | from Snips' Gallery: bobbins turning, thousands, each a little off; from The Low Racks: rope, creaking, a long way up and down |
| cr-waiter | selvage.undercroft, creel.lowracks | The hoist's rope, over one wheel in each place, and the second joist's end, which its frame is bolted to. | A mooring rope's frayed end for a counterweight; a slate with bobbins counted in fives, in the town's chalk. | Two crates of bobbins in the undercroft and brown dust down the hoist's back board; amber light at the top of the shaft. | from The Undercroft: bobbins turning, thousands, each a little off; from The Low Racks: voices and a stove door |
| cr-behind | selvage.mooring, creel.run | The still heddle's east stave, on down past the hatch, with rungs as far as anybody has needed them. | The knot of a mooring rope as big as a table, tied off to a rack; a drip of candle on it. | Warm air and oiled wood, coming up; a saffron thread on the last rung. | from The Mooring: bobbins turning, thousands, each a little off; from The Run: voices and a stove door |
| cr-wind | creel.windgap, harness.stopped | One string of the Harness, brought in at the window and tied to a rack's upright: the shutter is hung on it. | Planks from the racks, laid over the porch's missing boards; a Snips' tail feather. | Felt round the window's edge, one bone-white bell on a nail, and no wind for the last four metres. | from The Wind Gap: one string, and somebody saying ssh; from The Gallery of Stopped Bells: bobbins turning, thousands, each a little off |
| cr-hoist | creel.hoist, selvage.town | The hoist's cable and the town's first joist, that its cage is tied to. | Bobbins in the market, stacked for sale; brown dust on the cage's step. | The smell and light of stoves through the boards from y -6 to 32; a handbill of the town's pasted in the shaft. | from The Hoist Head: voices and a stove door; from Selvage: bobbins turning, thousands, each a little off |
| cr-harness | creel.flue, harness.stopped | The flue's own boards go on up through the gallery's floor. | Feathers and warm brown air round the hole; two bobbins used as stops for bells. | Grey felt nailed over the flue's last rungs, and a card: HUSH. Pale gold light down the shaft. | from The Rising Room: one string, and somebody saying ssh; from The Gallery of Stopped Bells: bobbins turning, thousands, each a little off |
| dy-vent | drifts.vent, dye.ventfoot | The chain, and the brick flue on both sides of the drop. | Lint coming down and never landing; a white ring of it on the floor. | Red light up the walls, and a warm wind; the lowest snow is pink. | from The Warm Vent: something simmering; from Vent Foot: nothing, more and more of it, and then the belt |
| dy-14 | dye.waxworks, thrums.pipe | The iron pipe, the same bore on both sides. | Wax run out along the pipe's floor for twelve metres; three stripes of dye. | A cord or two that floated in, and green slime to the door. | from The Wax Room: rope, creaking, a long way up and down; from The Runoff: something simmering |
| dy-sluice | dye.sluicehead, treadles.left | The handrail, which goes on down under water. | Three colours in the current, red over blue over yellow, that keep apart for forty metres. | Black water at the foot of the slope, and a lamp burning under it. | from Sluice Head: water under boards, and a beat every twelve seconds that is more in the feet than in the ears; from The Left Treadle: something simmering |
| mo-road | thrums.westfray, moth.hem | The toll beam's rags on one side and the pinned hem on the other; the north-west Post stands in the hem. | Rags of the Thrums' green caught on the hem's stitches. | Blue dusk in the last rags, a cold light that bows, two small mushrooms on the last cord. | from The West Fray: chewing, very small and very many; from The Hem: rope, creaking, a long way up and down |
| mo-root | moth.rootdrop, treadles.kelp | The threads: roots on one side, kelp on the other, the same ones. | Mothwood's spores, still alight, sinking. | Drips that go upward; the tide's green line on the cloth. | from The Ravelled Root: water under boards, and a beat every twelve seconds that is more in the feet than in the ears; from Tangle Kelp: chewing, very small and very many |
| ha-moor | selvage.mooring, harness.moorhead | The still heddle's two staves. | Town washing on the topmost rung, and stove smoke gone thin. | One string of the Harness tied to the stave; felt round the last ten rungs; quiet. | from The Mooring: one string, and somebody saying ssh; from Mooring Head: voices and a stove door |
| tr-door | thrums.landing, treadles.drygallery | The stair goes on down under the water; the plank walk is pinned to its string. | Tassel ends floating at the door; a stair tread used as the walk's first plank. | Black water, webs on the last rail, a lamp under the surface. | from The Drowned Landing: water under boards, and a beat every twelve seconds that is more in the feet than in the ears; from The Dry Gallery: rope, creaking, a long way up and down |
| tr-hole | thrums.weights, treadles.drygallery | A clay weight's cord: the weight hangs in the Drying Gallery and dips when anybody steps on the frame above. | Cord ends with weed on them, and a drip that lands twice. | Green light moving on the undersides of the boards; the tide's smell; one Barnacle on the wrong side. | from The Loom Weights: water under boards, and a beat every twelve seconds that is more in the feet than in the ears; from The Dry Gallery: rope, creaking, a long way up and down |
| tr-climb | treadles.climb, selvage.undercroft | The east rail crosses both; the tread-wheel's chain goes round it. | Wet footprints of somebody very big, dried years ago; a treader's lamp on a hook. | A mooring rope's end down the shaft, and warm light at the top. | from The Treaders' Climb: voices and a stove door; from The Undercroft: water under boards, and a beat every twelve seconds that is more in the feet than in the ears |
| ca-lock | harness.cardlock, cards.ear | The bridge's two rails, let into card at the north end. | Bone dust and a bell-rope that has been threaded through a punched card. | White dots of light on the floor of the lock, in rows; card shavings. | from The Ringing Lock: pages; from The Ear: one string, and somebody saying ssh |
| ca-chute | cards.chute, creel.highracks | The slide's trestles, on the same uprights. | White dots, everywhere on the shelves under the flap, like snow that is round. | Brown dust up the slide as far as the first bend. | from The Waste Chute: bobbins turning, thousands, each a little off; from The High Racks: pages |
| kr-stair | harness.crownstair, crown.eaves | The tower's timbers go through the slates. | Felt slippers left on the top step, four pairs, wet. | Rain down the stair from twenty metres off, and grey daylight on the timbers' north sides. | from The Crown Stair: wind and slates; from The Eaves: one string, and somebody saying ssh |
| kr-storm | cards.stormdoor, crown.arch | The roof's truss; the laced stair's chain goes over it. | Swollen cards blown along the gutter. | Rain through the door on every bang; a puddle; card curling away from it. | from The Storm Door: wind and slates; from The King Post: pages |
| kr-fall | crown.weathercock, selvage.town | Nothing but air: that is what it is for. | A copper-green feather on the green, now and then. | The town's lamps, all the way down. | from The Weathercock: voices and a stove door; from Selvage: wind and slates |
| ro-moth | moth.hole, roll.outer | The sheet: sewn to the linen store's last fold, it runs on to the Roll with the south-west Post between its layers. | Grub holes that stop at the stitches; one mushroom inside. | Warm brown light through the seam, a red thread end, a woven hand at the edge. | from The Hole in the Wood: a creak, once a minute, as if it might go on turning; from The Outside of It: chewing, very small and very many |
| ro-treadles | treadles.underbeam, roll.galleries | The Roll's outside, on both sides of the seam. | Wet to knee height, and a tide line across the woven people's feet. | Red thread, and gilt that has washed off on to the floor. | from Under the Beam: a creak, once a minute, as if it might go on turning; from Bristletail Galleries: water under boards, and a beat every twelve seconds that is more in the feet than in the ears |
| ro-cellar | roll.stairs, selvage.cellar | The third joist: it is the doorstep, and the stair's last beam. | A smell of kettle and dust, and one red thread under the draught excluder. | Soup. Lamplight under the door on the last six steps, a saucer. | from The Back Stairs: voices and a stove door; from Oakum's Cellar: a creak, once a minute, as if it might go on turning |
| re-arm | crown.swordarm, reed.armfoot | The west sword arm, from its pivot to its elbow. | Slates and a rope, carried down on the arm. | Iron filings and glare; a hum in the beam. | from The Sword-Arm: a hum in the teeth; from Foot of the Arm: wind and slates |
| re-7 | reed.shed, selvage.berth | The Warp: its lower sheet goes over the berth's roof; the shuttle's track runs up on to it. | White light down the track, and quiet. | A timetable, a bench, and the town's lamps behind you. | from The Shed: voices and a stove door; from The Berth: a hum in the teeth |

## 4. The judge

Each room is looked at from every door and every view, against the seven rules in [world.md](world.md) §3 and the test: could somebody who knows nothing say what holds the ground up, what is below it, and what kind of place it belongs to?

| Room | Passes | When | What was seen |
| --- | --- | --- | --- |
| thrums.tollroad | yes | 25 Dec | a road on a beam between a Post and a town, a slope with a viaduct across the water, the lake below |
| thrums.heap | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| thrums.combings | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| thrums.stair | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| thrums.knot | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| thrums.slipway | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| thrums.ropewalk | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| thrums.weights | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| thrums.bellpull | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| thrums.longdrop | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| thrums.landing | no | 25 Dec | the same green to 15 m, then a flat pale green: what bears it and what is overhead cannot be seen, and no colour of its own |
| drifts.lintgate | yes | 25 Dec | a broken gatehouse, bales, the field through the arch |
| drifts.field | yes | 25 Dec | a mill hall under lint, its trusses, the works and the rolled hills over the wall |
| drifts.fold | yes | 25 Dec | iron columns and planks, two animals asleep below |
| drifts.thicket | yes | 25 Dec | a yard, rows of teasels, broken walls with sky in the windows |
| drifts.walk | yes | 25 Dec | a lane between a wall and drums half drowned in lint |
| drifts.whiteout | yes | 25 Dec | nothing to be seen, which is what it is for; the flags stand on ground |
| drifts.belt | yes | 25 Dec | a belt as high as a house, in lint |
| creel.lowracks | yes | 25 Dec | a floor among racks; uprights go on through floor and lid |
| creel.counting | yes | 25 Dec | a desk as big as a cottage, racks to the lid |
| creel.turning | yes | 25 Dec | bobbins going down into a well in the floor |
| creel.spindles | yes | 25 Dec | spindles on stone feet between racks |
| creel.highracks | yes | 25 Dec | top floor, gaps between the boards, light behind them |
| creel.windgap | yes | 25 Dec | a porch over the works; Posts, rails, town and lake |
| creel.threadbridge | yes | 25 Dec | a landing, and nine threads to a Post |
| creel.washing | yes | 25 Dec | lines of sheets between uprights |
| creel.beltfoot | no | 25 Dec | a wide empty floor in grey haze; the belt cannot be seen from the door |
| creel.dowager | no | 25 Dec | a wide empty floor; nothing says whose it is |
| creel.run | no | 25 Dec | haze hides the length it is named for |
| moth.hem | yes | 25 Dec | the edge of the cloth, trees in a hollow, the slope outside |
| moth.firstfold | yes | 25 Dec | a wood at the foot of folded linen |
| moth.lantern | yes | 25 Dec | a dome with a lamp in a hollow |
| moth.market | yes | 25 Dec | stalls in a warm hollow under roots |
| moth.garden | yes | 25 Dec | mushrooms in rows between cliffs of cloth |
| moth.casemakers | yes | 25 Dec | two cases like towers, lamps between them |
| moth.silkshaft | yes | 25 Dec | a well between folds, threads down the middle |
| moth.hall | yes | 25 Dec | a wood with a road; eaten cloth hanging in it |
| moth.gully | yes | 25 Dec | a dell under one large tree |
| moth.moonroom | yes | 25 Dec | a clearing with the works through the trees |
| moth.larder | yes | 25 Dec | a cellar with a jelly mould in it |
| moth.farthing | yes | 25 Dec | a round floor in a clearing |
| moth.tinea | yes | 25 Dec | the curtain pole with its rings, a clearing under it |
| moth.rootdrop | yes | 25 Dec | roots going down between folds |
| moth.hole | yes | 25 Dec | a hole gnawed through the folds |
| harness.moorhead | yes | 25 Dec | a yard on the loom, chained off, Posts on both sides |
| harness.narthex | yes | 25 Dec | a porch with a gallery and a chain |
| harness.nave | yes | 25 Dec | tall windows, beams, a string down the middle |
| harness.vergers | yes | 25 Dec | pillars and bells |
| harness.choir | yes | 25 Dec | galleries under lancets |
| harness.refectory | yes | 25 Dec | long tables under round lamps |
| harness.bellmaker | yes | 25 Dec | bells on the floor in casting light |
| harness.updraft | yes | 25 Dec | a high shaft with one round window |
| harness.tuning | yes | 25 Dec | marks on a floor round a bell |
| harness.penitents | yes | 25 Dec | organ pipes over a felt floor |
| harness.court | yes | 25 Dec | a tall room with chains across it |
| harness.confessional | yes | 25 Dec | two curtains and a bench |
| harness.stopped | yes | 25 Dec | bells that hang in felt |
| harness.gallery | yes | 25 Dec | an outside walk with benches, the reed beyond |
| harness.cardlock | yes | 25 Dec | a plain porch |
| harness.crownstair | yes | 25 Dec | a stair in scaffolding, sky on two sides |
| dye.ventfoot | yes | 25 Dec | the brick foot of a chimney |
| dye.dryingloft | yes | 25 Dec | cloths on lines over a drop |
| dye.mixing | yes | 25 Dec | vaults over vats of three colours |
| dye.weld | yes | 25 Dec | a flooded yellow vault on piers |
| dye.kermeswall | yes | 25 Dec | a red stair along a wall |
| dye.boiler | yes | 25 Dec | an arch with fire under it |
| dye.waxworks | yes | 25 Dec | columns of wax in a vault |
| dye.samplebook | yes | 25 Dec | a gallery wall with a large window |
| dye.prentice | yes | 25 Dec | a pipe through a small vault |
| dye.redroom | yes | 25 Dec | red vaults |
| dye.sluicehead | yes | 25 Dec | a mill wheel in a shaft |
| dye.tidemark | yes | 25 Dec | a blue street under water, with a pump |
| dye.madder | no | 25 Dec | three plain red blocks; nothing says what they are |
| dye.woad | no | 25 Dec | empty but for one blue tank |
| dye.steamlift | no | 25 Dec | a dark shaft; the lift cannot be made out |
| treadles.drygallery | yes | 25 Dec | a drowned street with a stair down to it |
| treadles.windlass | yes | 25 Dec | a square with houses under a wheel |
| treadles.lamproom | yes | 25 Dec | racks of lamps behind a counter |
| treadles.divingbell | yes | 25 Dec | a boat hall with helmets on hooks |
| treadles.firstsump | yes | 25 Dec | house fronts across still water |
| treadles.crankhall | yes | 25 Dec | the axle on its feet, houses behind |
| treadles.left | yes | 25 Dec | a quay, houses, a long treadle overhead |
| treadles.right | yes | 25 Dec | benches and steps on a treadle |
| treadles.eelrace | yes | 25 Dec | trams under water |
| treadles.chapel | yes | 25 Dec | desks in two rows, each with a candle |
| treadles.kelp | yes | 25 Dec | weed as thick as trees |
| treadles.pikepool | yes | 25 Dec | a deep floor with a stove |
| treadles.lowroad | yes | 25 Dec | a street with lamps and washing lines |
| treadles.foot | no | 25 Dec | a wide floor; nothing on it is larger than a person |
| treadles.climb | no | 25 Dec | an empty shaft from most sides |
| treadles.underbeam | no | 25 Dec | posts in the dark; the beam it is under cannot be seen |

## 5. Every room

Written by script; the first line of each by hand. x is east, y up, z south, counted from the middle of the bottom of the room's box, as in `shape`.

### Selvage

Stands on the toll beam, the sill and six joists (world x -20, -12, -4, 4, 12, 20, running north to south, top at y -16). Anything that leans out has a bracket from a joist end.

#### selvage.town, Selvage (open)

Box 48 x 48 x 96, the middle of its floor at world (0, -14, -4).
- **Bears it:** The stopped shuttle, lying across six joists. The joists go on out of its walls north and south; the town is pegged and roped to them, and the still heddle steadies it from above.
- **Over it, to tie to:** the whip roll (z -44..-40, y 69..73); the north top beam (z 4..12, y 152..162).
- **Under it, to stand on:** Selvage's first joist from the west (x -21.2..-18.8, y -6..-2); Selvage's second joist from the west (x -13.2..-10.8, y -6..-2).
- **Next to it:** north creel.dowager 4 m off; south selvage.berth, selvage.cellar; east selvage.undercroft, thrums.gallery 8 m off, creel.turning 8 m off; west thrums.tollroad, creel.hoist; above creel.spindles 2 m off; below thrums.slipway, thrums.ropewalk 6 m off, thrums.westfray 12 m off.
- **Seen from it** (from 0, 6, 0): thrums.ropewalk, the Thrums, south, 37° down, 14 m; thrums.slipway, the Thrums, north-west, 35° down, 11 m; the toll beam south-south-west, 68° down, 12 m; thrums.gallery, the Thrums, east-south-east, level, 33 m; thrums.knot, the Thrums, north-north-east, 49° down, 41 m; creel.hoist, the Creel, north-west, 18° up, 40 m; creel.turning, the Creel, north-east, 30° up, 42 m; creel.dowager, the Creel, north, level, 52 m; creel.spindles, the Creel, north-north-east, 47° up, 58 m; the north-east Post east, 16° up, 56 m; thrums.warrens, the Thrums, east, 51° down, 60 m; the north-west Post west, 16° up, 86 m; harness.nave, the Harness, south-east, 61° up, 124 m; thrums.stair, the Thrums, straight down, 54 m.

#### selvage.undercroft, The Undercroft (open)

Box 48 x 28 x 48, the middle of its floor at world (48, -36, -22).
- **Bears it:** The bay under the shuttle's east flank, open between beams. Its boards hang on mooring ropes from the joist ends; the toll beam runs along its south side into the north-east Post, and the east rail crosses over your head.
- **In it:** the east rail, x 10..18, y 4..12, z -24..24; goes on north, south.
- **In it:** the north-east Post, x 8..20, y 0..28, z 20..24; goes on south, above, below. Its numbers start with 220 at y 6, then every 10 m.
- **In it:** the toll beam, x -24..8, y 8..16, z 21..24; goes on south, west.
- **Over it, to tie to:** the whip roll (z -24..-22, y 91..95); the north top beam (z 22..24, y 174..184).
- **Next to it:** north treadles.climb; south thrums.ropewalk 2 m off, thrums.gallery 2 m off, thrums.fringe 8 m off; east drifts.whiteout 150 m off; west selvage.town; above creel.lowracks, creel.turning 14 m off; below thrums.knot 8 m off, thrums.jawrun 14 m off, thrums.warrens 22 m off.
- **Seen from it** (from 0, 2, 0): the east rail east, 26° up, 10 m; selvage.town, Selvage, west, 44° up, 31 m; thrums.warrens, the Thrums, south, 68° down, 24 m; thrums.knot, the Thrums, north-west, 35° down, 14 m; thrums.ropewalk, the Thrums, south-west, 16° down, 31 m; thrums.jawrun, the Thrums, east, 37° down, 26 m; the north-east Post south-south-east, level, 22 m; treadles.climb, the Treadles, north-north-east, 23° down, 28 m; the toll beam south-south-west, 21° up, 22 m; creel.turning, the Creel, north, 69° up, 40 m; thrums.gallery, the Thrums, south, 44° up, 31 m; the sill north-north-west, 17° up, 31 m; thrums.slipway, the Thrums, west, level, 54 m; thrums.stair, the Thrums, west-south-west, 36° down, 56 m.

#### selvage.berth, The Berth (open)

Box 32 x 24 x 32, the middle of its floor at world (34, 4, 60).
- **Bears it:** A loading stage off the shuttle's south end, on two brackets from the sixth joist and one stay up to the south top beam.
- **Under it, to stand on:** Selvage's sixth joist from the west (x -15.2..-12.8, y -24..-20).
- **Next to it:** north selvage.town, thrums.gallery 8 m off; south reed.shed; east the east bank 280 m off; west the west slope 326 m off; above harness.gallery 76 m off, harness.nave 80 m off; below thrums.ropewalk 24 m off, thrums.fringe 30 m off.
- **Seen from it** (from 0, 8, 0): selvage.town, Selvage, north-west, level, 19 m; thrums.gallery, the Thrums, north-north-east, 19° down, 24 m; the south-east Post south-east, level, 31 m; selvage.cellar, Selvage, west, 38° down, 26 m; thrums.ropewalk, the Thrums, north-north-west, 60° down, 33 m; the east rail east-south-east, 53° down, 43 m; harness.nave, the Harness, north-east, 71° up, 96 m; the south girt south, 51° down, 40 m; thrums.longdrop, the Thrums, straight down, 70 m; the north-east Post north-north-east, 22° up, 57 m; roll.stairs, the Roll, south-west, 38° down, 45 m; the breast beam south-south-west, 11° down, 134 m; the south-west Post west-south-west, 16° up, 122 m; harness.narthex, the Harness, north, 45° up, 104 m.

#### selvage.mooring, The Mooring (open)

Box 36 x 96 x 36, the middle of its floor at world (-34, 20, -70).
- **Bears it:** The still heddle itself: two iron staves and the space between. It hangs from the ridge beam 22 m over its top, and its foot is pinned to the first joist.
- **Over it, to tie to:** the ridge beam (x -14..-6, y 118..128).
- **Under it, to stand on:** Selvage's first joist from the west (x 12.8..15.2, y -40..-36); the sill (z 14..18, y -48..-40).
- **Next to it:** north creel.washing 16 m off, cards.lacestair 24 m off; south creel.hoist; east creel.spindles 8 m off; west air; above crown.walk 32 m off; below creel.threadbridge, creel.run, creel.dowager 12 m off.
- **Seen from it** (from 0, 40, 0): creel.spindles, the Creel, east, 8° down, 26 m; creel.dowager, the Creel, east-north-east, 68° down, 52 m; selvage.town, Selvage, south-east, 38° down, 34 m; creel.run, the Creel, west-south-west, 75° down, 40 m; creel.hoist, the Creel, south, 48° down, 26 m; the whip roll south, level, 22 m; cards.reading, the Cards, east-north-east, 35° up, 56 m; the north-west Post south-west, level, 86 m; cards.lacestair, the Cards, north, 50° up, 62 m; harness.narthex, the Harness, south-east, 32° up, 55 m; cards.blanks, the Cards, north-north-east, 44° up, 61 m; the west rail west, 56° down, 100 m; cards.holes, the Cards, north, 26° up, 78 m; the ridge beam straight up, 78 m.

#### selvage.cellar, Oakum's Cellar

Box 24 x 12 x 28, the middle of its floor at world (2, -16, 58).
- **Bears it:** The shuttle's stern, below the stove. Its floor lies straight on the third and fourth joists: they are the two dark bands across the floor.
- **Under it, to stand on:** Selvage's third joist from the west (x -7.2..-4.8, y -4..0); Selvage's fourth joist from the west (x 0.8..3.2, y -4..0).
- **Next to it:** north selvage.town; south roll.stairs; east drifts.lintgate 52 m off; west the west slope 274 m off; above harness.gallery 108 m off; below thrums.ropewalk 4 m off.

### The Thrums

Hangs. Never end a cord in the air: `overhead(r, x, z)` gives the timber over it. Cords that leave through the top of a box go on in the outside view, so keep them on the lines given here. Lower rooms hang from the rooms above them and those from the timber.

#### thrums.heap, The Heap

Box 24 x 28 x 24, the middle of its floor at world (-58, -114, -38).
- **Bears it:** A hammock of net that caught what was swept off the town. Four corner cords: two to the sill, two to the first joist; it sags between them.
- **Over it, to tie to:** the whip roll (z -10..-6, y 169..173); the ridge beam (x 10..12, y 252..262).
- **Next to it:** north the cliff 158 m off; south thrums.garden 10 m off; east thrums.combings; west moth.rootdrop 14 m off; above thrums.slipway 36 m off; below the ground 44.8 m off.

#### thrums.combings, Combings

Box 28 x 24 x 40, the middle of its floor at world (-32, -114, -44).
- **Bears it:** The next hammock along, slung under the hoist shaft. Its north edge is tied to the sill, its south edge to the first joist.
- **Over it, to tie to:** the sill (z -12..-8, y 86..94); Selvage's first joist from the west (x 10.8..13.2, y 94..98); the whip roll (z -4..0, y 169..173); the ridge beam (x -14..-8, y 252..262).
- **Next to it:** north the cliff 144 m off; south thrums.stair, thrums.garden 8 m off; east treadles.climb 80 m off; west thrums.heap; above creel.hoist 20 m off; below treadles.lowroad 48 m off, the ground 44.2 m off.

#### thrums.stair, The Dripping Stair

Box 28 x 40 x 28, the middle of its floor at world (-14, -102, -10).
- **Bears it:** A stairwell cut from a much bigger house and left hanging: tie rods through its top tread go up to the first two joists. Its foot stands on the Windlass.
- **Over it, to tie to:** the toll beam (z 9..14, y 74..82); Selvage's first joist from the west (x -7.2..-4.8, y 82..86); Selvage's second joist from the west (x 0.8..3.2, y 82..86); Selvage's third joist from the west (x 8.8..11.2, y 82..86).
- **Next to it:** north thrums.combings; south thrums.ropewalk, thrums.weights 12 m off; east thrums.warrens 32 m off; west thrums.garden; above thrums.slipway 12 m off; below treadles.windlass 4 m off.
- **Seen from it** (from 15, 28, 0): thrums.ropewalk, the Thrums, south, level, 14 m; thrums.knot, the Thrums, north-north-east, 34° up, 15 m; thrums.garden, the Thrums, west-south-west, 11° down, 29 m; thrums.slipway, the Thrums, west-north-west, 49° up, 25 m; thrums.warrens, the Thrums, east, 10° up, 31 m; thrums.combings, the Thrums, north-west, 33° down, 29 m; treadles.windlass, the Treadles, south-west, 73° down, 32 m; selvage.town, Selvage, straight up, 60 m; treadles.climb, the Treadles, east-north-east, 22° down, 71 m; the toll beam south-south-west, 73° up, 47 m; the north-east Post east-south-east, 14° down, 57 m; creel.hoist, the Creel, north-west, 20° up, 37 m; treadles.lowroad, the Treadles, straight down, 88 m; dye.tidemark, the Dyeworks, east, 50° down, 100 m.

#### thrums.knot, Knot Hall

Box 44 x 24 x 44, the middle of its floor at world (16, -68, -46).
- **Bears it:** One knot, as big as a hall, in the cords that hang from joists three to six. They go in through its crown and come out frayed at the bottom.
- **Over it, to tie to:** the sill (z -10..-6, y 40..48); Selvage's third joist from the west (x -21.2..-18.8, y 48..52); Selvage's fourth joist from the west (x -13.2..-10.8, y 48..52); Selvage's fifth joist from the west (x -5.2..-2.8, y 48..52).
- **Next to it:** north the cliff 142 m off; south thrums.ropewalk 28 m off, thrums.fringe 34 m off; east treadles.climb 24 m off, thrums.jawrun 30 m off; west creel.hoist 18 m off; above selvage.undercroft 8 m off, creel.dowager 20 m off; below treadles.lowroad 94 m off, the ground 90.5 m off.

#### thrums.slipway, The Slipway

Box 64 x 36 x 24, the middle of its floor at world (-38, -50, -22).
- **Bears it:** A chute of finished cloth, pegged along its top to the first two joists and at its low west end to a cable from the sill.
- **In it:** Selvage's first joist from the west, x 16.8..19.2, y 30..34, z -12..12; goes on north, south.
- **In it:** Selvage's second joist from the west, x 24.8..27.2, y 30..34, z -12..12; goes on north, south.
- **Over it, to tie to:** the ridge beam (x -10..-2, y 188..198).
- **Next to it:** north creel.hoist 2 m off; south thrums.tollroad, thrums.ropewalk 14 m off, thrums.westfray 14 m off; east thrums.knot; west moth.moonroom 106 m off; above selvage.town; below thrums.stair 12 m off, thrums.garden 16 m off.

#### thrums.tollroad, The Toll Road (open)

Box 80 x 44 x 36, the middle of its floor at world (-64, -24, 8).
- **Bears it:** The toll beam between the north-west Post and the town, with bundles of ends lashed across the top of it for a road.
- **In it:** the north-west Post, x -34..-22, y 0..44, z -10..2; goes on above, below. Its numbers start with 230 at y 4, then every 10 m.
- **In it:** the toll beam, x -22..40, y 0..4, z -9..1; goes on east, below.
- **Over it, to tie to:** the north top beam (z -8..0, y 162..172); the west top beam (x -32..-24, y 162..172); the ridge beam (x 16..24, y 162..172).
- **Next to it:** north thrums.slipway; south air; east selvage.town; west the west slope 186 m off; above crown.walk 128 m off; below thrums.westfray 2 m off.
- **Seen from it** (from 0, 8, 0): the toll beam north, 64° down, 4 m; selvage.town, Selvage, east, 26° up, 40 m; thrums.slipway, the Thrums, north-north-east, 8° down, 18 m; the north-west Post west, 26° up, 22 m; the Roll south, 33° down, 67 m; thrums.ropewalk, the Thrums, east-south-east, 23° down, 48 m; the west rail west-south-west, 22° down, 26 m; the south-west Post south-south-west, 16° up, 77 m; moth.hem, Mothwood, south-south-west, 63° down, 37 m; creel.hoist, the Creel, north-north-east, 25° up, 51 m; moth.firstfold, Mothwood, south-west, 40° down, 57 m; thrums.weights, the Thrums, south-east, 60° down, 70 m; roll.stairs, the Roll, south-east, 10° down, 78 m; creel.run, the Creel, north-north-east, 18° up, 61 m.

#### thrums.ropewalk, The Ropewalk

Box 48 x 80 x 48, the middle of its floor at world (8, -100, 28).
- **Bears it:** The shaft where the ropes were laid, a barrel of staves and rope. It hangs from the toll beam, which crosses its north side near the top, and from joists two to six; the plumb-bob hangs from the toll beam.
- **In it:** the toll beam, x -24..24, y 72..80, z -24..-19; goes on north, east, west.
- **Over it, to tie to:** Selvage's second joist from the west (x -21.2..-18.8, y 80..84); Selvage's third joist from the west (x -13.2..-10.8, y 80..84); Selvage's fourth joist from the west (x -5.2..-2.8, y 80..84); Selvage's fifth joist from the west (x 2.8..5.2, y 80..84).
- **Next to it:** north thrums.stair, thrums.slipway 14 m off; south thrums.longdrop; east thrums.fringe; west thrums.westfray, thrums.weights, thrums.garden 12 m off; above selvage.cellar 4 m off, selvage.town 6 m off; below thrums.landing 4 m off, treadles.windlass 6 m off.

#### thrums.warrens, Nib Warrens

Box 36 x 20 x 36, the middle of its floor at world (50, -78, -6).
- **Bears it:** A ball of rope wound round the north-east Post, forty years' worth, and dug out by Nibs. The Post goes through one side of it.
- **In it:** the north-east Post, x 6..18, y 0..20, z 4..16; goes on above, below. Its numbers start with 180 at y 8, then every 10 m.
- **Over it, to tie to:** the east rail (x 8..16, y 46..54); the toll beam (z 5..15, y 50..58); the north top beam (z 6..14, y 216..226); the east top beam (x 8..16, y 216..226).
- **Next to it:** north thrums.knot; south thrums.longdrop 40 m off; east thrums.jawrun; west thrums.ropewalk; above selvage.undercroft 22 m off, thrums.gallery 32 m off; below dye.tidemark 74 m off, treadles.lowroad 84 m off, the ground 80.1 m off.

#### thrums.fringe, The Fringe (open)

Box 44 x 32 x 44, the middle of its floor at world (54, -58, 32).
- **Bears it:** The fringe of the town's own cloth. The road through it is a bundle slung from the east rail, which runs overhead, to the Drifts' gatehouse wall.
- **In it:** the east rail, x 4..12, y 26..32, z -22..22; goes on north, south, above.
- **Over it, to tie to:** the east top beam (x 4..12, y 196..206).
- **Next to it:** north selvage.undercroft 8 m off; south air; east drifts.field 26 m off; west thrums.ropewalk; above thrums.gallery; below dye.tidemark 94 m off, the ground 99.6 m off.
- **Seen from it** (from 0, 8, 0): thrums.ropewalk, the Thrums, west, level, 22 m; thrums.gallery, the Thrums, north-north-west, 72° up, 24 m; thrums.warrens, the Thrums, north, 33° down, 22 m; the east rail east-south-east, 68° up, 18 m; the north-east Post north-north-east, level, 22 m; thrums.longdrop, the Thrums, south-south-west, 34° down, 29 m; the south-east Post south, level, 50 m; thrums.jawrun, the Thrums, north-east, 15° down, 26 m; dye.mixing, the Dyeworks, east, 58° down, 94 m; the toll beam north-north-west, 38° up, 32 m; the south girt south-south-west, 24° up, 57 m; thrums.knot, the Thrums, north-north-west, level, 58 m; treadles.crankhall, the Treadles, west-north-west, 74° down, 114 m; dye.madder, the Dyeworks, east-south-east, 42° down, 107 m.

#### thrums.garden, The Hanging Garden

Box 28 x 32 x 32, the middle of its floor at world (-42, -98, 0).
- **Bears it:** Teacups on strings from the toll beam. Its frame is an old birdcage, hung by one ring.
- **Over it, to tie to:** the toll beam (z -1..9, y 70..78); the north top beam (z 0..8, y 236..246); the ridge beam (x -6..2, y 236..246).
- **Next to it:** north thrums.combings 8 m off, thrums.heap 10 m off; south thrums.weights; east thrums.stair, thrums.ropewalk 12 m off; west moth.hem 4 m off; above thrums.westfray; below treadles.kelp 44 m off, treadles.divingbell 56 m off, treadles.lamproom 58 m off, the ground 60 m off.

#### thrums.jawrun, Jaw Run

Box 28 x 20 x 56, the middle of its floor at world (82, -70, -18).
- **Bears it:** A gutter that fell and stuck: its high end is lodged between the north-east Post and the Creel's first upright, its low end lies on a rope from the east rail.
- **Next to it:** north treadles.climb; south thrums.fringe; east drifts.belt 102 m off; west thrums.warrens; above selvage.undercroft 14 m off; below dye.tidemark 82 m off, the ground 79.2 m off.

#### thrums.westfray, The West Fray (open)

Box 44 x 40 x 40, the middle of its floor at world (-38, -66, 24).
- **Bears it:** The west edge of the cloth, torn off, hanging from the toll beam and the first joist in rags.
- **In it:** the toll beam, x -22..22, y 38..40, z -20..-15; goes on north, east, west, above.
- **Over it, to tie to:** Selvage's first joist from the west (x 16.8..19.2, y 46..50); the north top beam (z -20..-16, y 204..214); the ridge beam (x -10..-2, y 204..214).
- **Next to it:** north thrums.slipway 14 m off; south thrums.bellpull; east thrums.ropewalk; west moth.hem; above thrums.tollroad 2 m off, selvage.town 12 m off; below thrums.garden.
- **Seen from it** (from 0, 8, 0): thrums.ropewalk, the Thrums, east, level, 22 m; thrums.weights, the Thrums, south-south-east, 75° down, 24 m; thrums.garden, the Thrums, north, 42° down, 11 m; moth.hem, Mothwood, west, 12° down, 22 m; thrums.slipway, the Thrums, north, 29° up, 35 m; the Roll south, 24° down, 44 m; thrums.bellpull, the Thrums, south, level, 20 m; the toll beam north-north-west, 58° up, 34 m; selvage.town, Selvage, east, 69° up, 46 m; the west rail west, 29° up, 56 m; roll.stairs, the Roll, south-south-east, 24° up, 53 m; the north-west Post west-north-west, 29° up, 52 m; thrums.stair, the Thrums, north-north-east, 14° down, 23 m; the south-west Post south-west, 36° up, 76 m.

#### thrums.gallery, Snips' Gallery

Box 48 x 44 x 32, the middle of its floor at world (56, -26, 20).
- **Bears it:** The bay between the town, the north-east Post and the east rail. The rings hang on the toll beam, which runs along the north wall at floor height, and on a cable from the Post to the rail.
- **In it:** the north-east Post, x 0..12, y 0..44, z -16..-10; goes on north, above, below. Its numbers start with 230 at y 6, then every 10 m.
- **In it:** the toll beam, x -24..0, y 0..6, z -16..-11; goes on north, west, below.
- **In it:** the east rail, x 2..10, y 0..2, z -16..16; goes on north, south, below.
- **Over it, to tie to:** the north top beam (z -16..-12, y 164..174); the east top beam (x 2..10, y 164..174).
- **Next to it:** north creel.lowracks, selvage.undercroft 2 m off; south selvage.berth 8 m off, drifts.lintgate 18 m off; east drifts.thicket 110 m off; west thrums.ropewalk, selvage.town 8 m off; above harness.nave 90 m off; below thrums.fringe.

#### thrums.weights, The Loom Weights

Box 36 x 28 x 36, the middle of its floor at world (-34, -110, 34).
- **Bears it:** Where the clay weights hang. All their cords go up through the roof to the first joist; the floor is a drying frame they carry between them.
- **Over it, to tie to:** Selvage's first joist from the west (x 12.8..15.2, y 90..94); the ridge beam (x -14..-6, y 248..258).
- **Next to it:** north thrums.garden, thrums.stair 12 m off; south roll.rubbings 16 m off, roll.stairs 20 m off; east thrums.ropewalk, thrums.landing; west moth.firstfold 40 m off; above thrums.bellpull 14 m off, thrums.westfray 16 m off; below treadles.drygallery 2 m off.

#### thrums.bellpull, The Bell Pull

Box 20 x 16 x 20, the middle of its floor at world (-40, -68, 54).
- **Bears it:** A closet at the end of the bell-wire from Selvage's south gate. It hangs from the south girt on that wire and two chains.
- **Over it, to tie to:** the ridge beam (x -8..0, y 206..216).
- **Next to it:** north thrums.westfray; south air; east thrums.ropewalk 14 m off; west moth.firstfold 42 m off; above air; below thrums.weights 14 m off.

#### thrums.pipe, The Runoff

Box 48 x 12 x 16, the middle of its floor at world (60, -148, 76).
- **Bears it:** The Dyeworks' waste pipe, iron, on its way from their brick wall to the Long Drop. The south-east Post stands beside it and carries it on an iron collar.
- **In it:** the south-east Post, x -4..8, y 0..12, z 6..8; goes on south, above, below. Its numbers start with 110 at y 8, then every 10 m.
- **Over it, to tie to:** the east rail (x -2..6, y 116..124); the east top beam (x -2..6, y 286..296).
- **Next to it:** north treadles.climb 114 m off; south the Downs 186 m off; east dye.waxworks, the east bank 4 m off; west thrums.longdrop; above drifts.lintgate 104 m off; below treadles.left 34 m off, the ground 8.1 m off.

#### thrums.longdrop, The Long Drop

Box 36 x 88 x 36, the middle of its floor at world (18, -146, 70).
- **Bears it:** A lift shaft of planks. It hangs from the south girt and joists four to six; its foot is spiked to the crank hall's roof.
- **Over it, to tie to:** the south girt (z 14..18, y 118..126); Selvage's fourth joist from the west (x -15.2..-12.8, y 126..130); Selvage's fifth joist from the west (x -7.2..-4.8, y 126..130); Selvage's sixth joist from the west (x 0.8..3.2, y 126..130).
- **Next to it:** north thrums.ropewalk, thrums.landing; south roll.core 4 m off; east dye.waxworks 48 m off; west roll.stairs; above selvage.cellar 42 m off; below treadles.crankhall 16 m off, the ground 14.8 m off.

#### thrums.landing, The Drowned Landing

Box 40 x 32 x 32, the middle of its floor at world (4, -136, 36).
- **Bears it:** The bottom of a stair that goes on under water. Iron straps hang it from the foot of the Ropewalk; its legs stand on the crank hall's roof.
- **Over it, to tie to:** Selvage's second joist from the west (x -17.2..-14.8, y 116..120); Selvage's third joist from the west (x -9.2..-6.8, y 116..120); Selvage's fourth joist from the west (x -1.2..1.2, y 116..120); Selvage's fifth joist from the west (x 6.8..9.2, y 116..120).
- **Next to it:** north treadles.windlass 4 m off; south thrums.longdrop; east dye.samplebook 114 m off, dye.weld 122 m off, the east bank 116 m off; west thrums.weights, treadles.drygallery; above thrums.ropewalk 4 m off; below treadles.crankhall 26 m off, treadles.firstsump 30 m off, the ground 24.2 m off.

### The Drifts

Stands. Iron columns on a grid of 8 m (world x and z = 8k + 4) through every floor, on the Dyeworks' brick, on the upper terraces of the east bank. What has no roof has walls, and lint to the sills.

#### drifts.lintgate, Lint Gate (open)

Box 36 x 28 x 36, the middle of its floor at world (84, -32, 72).
- **Bears it:** The mill's gatehouse, brick, on a corbel out of the mill's west wall. The south-east Post stands in its corner and takes the other side.
- **In it:** the south-east Post, x -18..-16, y 0..28, z 10..18; goes on south, west, above, below. Its numbers start with 220 at y 2, then every 10 m.
- **Next to it:** north thrums.gallery 18 m off; south air; east drifts.field; west selvage.cellar 52 m off, roll.stairs 66 m off; above harness.choir 96 m off; below thrums.pipe 104 m off, dye.waxworks 106 m off, the ground 114.5 m off.
- **Seen from it** (from 0, 8, 0): the south-east Post south-west, level, 19 m; the east rail west, 12° down, 18 m; thrums.gallery, the Thrums, north-north-west, 21° up, 36 m; thrums.longdrop, the Thrums, west, 44° down, 59 m; thrums.ropewalk, the Thrums, north-west, 30° down, 56 m; selvage.town, Selvage, west-north-west, 23° up, 68 m; dye.mixing, the Dyeworks, north-east, 66° down, 115 m; the north-east Post north-north-west, 15° down, 64 m; thrums.jawrun, the Thrums, north, 25° down, 67 m; harness.nave, the Harness, north-north-west, 75° up, 132 m; dye.madder, the Dyeworks, east, 63° down, 112 m; drifts.mill, the Drifts, east, 20° down, 114 m; thrums.warrens, the Thrums, north-north-west, 30° down, 72 m; dye.waxworks, the Dyeworks, straight down, 114 m.

#### drifts.field, First Field (open)

Box 88 x 32 x 88, the middle of its floor at world (146, -58, 88).
- **Bears it:** The top floor of the carding mill, under metres of lint. Iron columns every 8 m go down through every floor to the Dyeworks' brick; the roof's trusses stand on the same columns, and half its panes are gone.
- **Next to it:** north the cliff 264 m off; south air; east drifts.walk, drifts.mill 4 m off; west drifts.lintgate; above air; below dye.madder 72 m off, dye.waxworks 80 m off, the ground 58.4 m off.
- **Seen from it** (from 0, 8, 0): drifts.mill, the Drifts, east, 18° down, 48 m; dye.madder, the Dyeworks, straight down, 80 m; the south-east Post west, level, 78 m; thrums.ropewalk, the Thrums, west-north-west, level, 120 m; drifts.ermineden, the Drifts, east, 9° up, 68 m; the Roll west-south-west, 18° down, 149 m; the east rail west, 15° up, 82 m; thrums.gallery, the Thrums, north-west, 25° up, 89 m; dye.mixing, the Dyeworks, north-north-west, 55° down, 93 m; thrums.longdrop, the Thrums, west-north-west, 21° down, 111 m; drifts.drums, the Drifts, north-east, 26° down, 66 m; the north-east Post north-west, level, 111 m; dye.weld, the Dyeworks, north-north-east, 54° down, 93 m; dye.waxworks, the Dyeworks, west, 63° down, 93 m.

#### drifts.fold, Wray's Fold

Box 24 x 12 x 24, the middle of its floor at world (192, -64, 32).
- **Bears it:** A foreman's office on the floor below the field, on the same columns.
- **Next to it:** north drifts.belt; south drifts.field, drifts.mill 12 m off; east drifts.pickerhall 22 m off, the east bank 48 m off; west thrums.fringe 104 m off; above drifts.thicket 18 m off; below drifts.drums 14 m off, dye.dryingloft 22 m off, the ground 38.7 m off.

#### drifts.thicket, Teasel Thicket (open)

Box 44 x 20 x 44, the middle of its floor at world (212, -34, 34).
- **Bears it:** The glazed store under the roof of the mill's north wing: brick, tall windows, trusses with panes gone, and burrs grown up through them to the light.
- **Next to it:** north drifts.whiteout; south drifts.ermineden; east the east bank 58 m off; west drifts.field; above air; below drifts.belt, drifts.pickerhall 8 m off.
- **Seen from it** (from 0, 6.7, 0): drifts.belt, the Drifts, north-north-east, 38° down, 16 m; drifts.pickerhall, the Drifts, east, 46° down, 20 m; drifts.ermineden, the Drifts, south-south-east, 18° down, 22 m; drifts.fold, the Drifts, west, 58° down, 26 m; drifts.mill, the Drifts, south, 47° down, 33 m; drifts.drums, the Drifts, straight down, 51 m; the south-east Post west-south-west, 9° up, 152 m; treadles.climb, the Treadles, west-north-west, 18° down, 153 m; the north-east Post west-north-west, level, 146 m; thrums.ropewalk, the Thrums, west, 11° down, 180 m; thrums.jawrun, the Thrums, west-north-west, 14° down, 122 m; thrums.longdrop, the Thrums, west, 20° down, 181 m; thrums.gallery, the Thrums, west, 9° up, 132 m; creel.flue, the Creel, north-west, 25° up, 168 m.

#### drifts.walk, The Fleece Walk (open)

Box 36 x 28 x 80, the middle of its floor at world (208, -66, 140).
- **Bears it:** The long roof of the mill's south wing. Its ridge is under the lint; brick below it to the ground.
- **Next to it:** north drifts.ermineden, drifts.mill; south air; east the east bank 36 m off; west drifts.field; above air; below the ground 24.4 m off.
- **Seen from it** (from 0, 8, 0): drifts.mill, the Drifts, north, 12° down, 40 m; drifts.vent, the Drifts, north-east, 21° down, 41 m; drifts.ermineden, the Drifts, north-north-east, 20° up, 42 m; the south-east Post west-north-west, level, 148 m; dye.madder, the Dyeworks, north-west, 43° down, 95 m; the Roll west, 12° down, 210 m; the east rail west-north-west, 11° up, 145 m; thrums.ropewalk, the Thrums, west-north-west, level, 198 m; dye.weld, the Dyeworks, north-north-west, 36° down, 121 m; the north-east Post north-west, level, 194 m; thrums.gallery, the Thrums, north-west, 17° up, 171 m; treadles.climb, the Treadles, north-west, level, 226 m; thrums.longdrop, the Thrums, west-north-west, 12° down, 182 m; harness.choir, the Harness, north-west, 49° up, 194 m.

#### drifts.ermineden, White Den

Box 44 x 20 x 44, the middle of its floor at world (236, -48, 78).
- **Bears it:** A drying floor drifted full, on the picker hall's columns.
- **Next to it:** north drifts.thicket, drifts.pickerhall 2 m off; south drifts.walk; east the east bank 20 m off; west drifts.field 24 m off; above air; below drifts.sortingloft, drifts.mill 4 m off, drifts.vent 8 m off, the ground 20.8 m off.

#### drifts.mill, The Buried Mill

Box 36 x 32 x 44, the middle of its floor at world (212, -84, 78).
- **Bears it:** Two storeys of the mill itself. Columns, beams, brick to the ground.
- **Next to it:** north drifts.drums, drifts.pickerhall 2 m off, drifts.fold 12 m off; south drifts.walk; east drifts.vent, the east bank 8 m off; west drifts.field 4 m off; above drifts.ermineden 4 m off; below the ground 2.7 m off.

#### drifts.drums, Carding Drums

Box 28 x 20 x 52, the middle of its floor at world (208, -98, 30).
- **Bears it:** The drum shop, on the Dyeworks' vaults: machines this heavy stand on brick.
- **Next to it:** north the cliff 168 m off; south drifts.mill; east drifts.needleroom, drifts.pickerhall 4 m off, in the east bank; west dye.dryingloft; above drifts.belt, drifts.fold 14 m off; below dye.kermeswall 4 m off, in the ground.

#### drifts.needleroom, The Needle Room

Box 24 x 12 x 32, the middle of its floor at world (234, -90, 6).
- **Bears it:** A store beside the drums, on the same vaults.
- **Next to it:** north in the east bank; south drifts.pickerhall, in the east bank; east drifts.blowroom 12 m off, in the east bank; west drifts.drums, in the east bank; above drifts.belt; below dye.kermeswall 12 m off, in the ground.

#### drifts.pickerhall, Picker Hall

Box 32 x 48 x 32, the middle of its floor at world (242, -90, 38).
- **Bears it:** Four storeys with the floors rotted out. The cork pillars stand where the columns stood; the walls are the mill's.
- **Next to it:** north drifts.needleroom, drifts.belt 2 m off, in the east bank; south drifts.sortingloft, drifts.ermineden 2 m off, drifts.mill 2 m off, in the east bank; east drifts.blowroom, in the east bank; west drifts.drums 4 m off; above drifts.thicket 8 m off; below in the ground.

#### drifts.blowroom, The Blow Room

Box 48 x 32 x 48, the middle of its floor at world (282, -80, 4).
- **Bears it:** The machine at the end of the mill, dug into the bank. Its bed is bolted to the rock.
- **Next to it:** north in the east bank; south drifts.sortingloft 26 m off, in the east bank; east in the east bank; west drifts.pickerhall, drifts.belt, in the east bank; above drifts.whiteout 24 m off; below in the ground.

#### drifts.belt, The Roving Belt

Box 60 x 44 x 24, the middle of its floor at world (228, -78, 8).
- **Bears it:** A belt as wide as a road on trestles: one end on the drum shop, the other at the mill's own wall, where it goes north to the Creel on two cables.
- **Next to it:** north the cliff 206 m off; south drifts.pickerhall 2 m off; east drifts.blowroom, in the east bank; west thrums.jawrun 102 m off; above drifts.thicket, drifts.whiteout 10 m off; below drifts.drums, drifts.needleroom, in the ground.

#### drifts.sortingloft, The Sorting Loft

Box 24 x 12 x 24, the middle of its floor at world (262, -60, 66).
- **Bears it:** A loft between two trusses, on the mill's east columns.
- **Next to it:** north drifts.pickerhall, in the east bank; south drifts.vent, in the east bank; east in the east bank; west drifts.mill 20 m off; above drifts.ermineden; below in the ground.

#### drifts.vent, The Warm Vent

Box 28 x 48 x 28, the middle of its floor at world (244, -104, 92).
- **Bears it:** A brick flue from the Dyeworks' boilers through every floor of the mill.
- **Next to it:** north drifts.pickerhall 24 m off, in the east bank; south in the east bank; east in the east bank; west drifts.mill, in the east bank; above drifts.ermineden 8 m off; below in the ground.
- **Seen from it** (from 0, 2, 0): drifts.mill, the Drifts, west-north-west, 45° up, 23 m; drifts.pickerhall, the Drifts, north, 31° up, 40 m; drifts.ermineden, the Drifts, straight up, 54 m; drifts.sortingloft, the Drifts, north-east, 57° up, 45 m; drifts.drums, the Drifts, north-west, 11° up, 43 m; dye.kermeswall, the Dyeworks, north-north-west, 13° down, 80 m; drifts.blowroom, the Drifts, north-north-east, 23° up, 72 m; dye.weld, the Dyeworks, north-west, 22° down, 74 m; dye.madder, the Dyeworks, west, 23° down, 85 m; the Roll west, level, 246 m; dye.boiler, the Dyeworks, north-north-west, 38° down, 108 m; dye.redroom, the Dyeworks, west, 38° down, 97 m; thrums.ropewalk, the Thrums, west-north-west, 10° up, 217 m; thrums.longdrop, the Thrums, west, level, 209 m.

#### drifts.whiteout, White-Out (open)

Box 48 x 24 x 48, the middle of its floor at world (246, -24, -12).
- **Bears it:** The mill's flat north roof, glazed once. Trusses under the snow, the blow room under the trusses.
- **Next to it:** north the cliff 174 m off; south drifts.thicket; east the east bank 34 m off; west creel.lowracks 126 m off; above air; below drifts.belt 10 m off, drifts.blowroom 24 m off, the ground 38.9 m off.
- **Seen from it** (from 0, 8, 0): drifts.belt, the Drifts, south-south-west, 53° down, 20 m; drifts.blowroom, the Drifts, east-south-east, 49° down, 34 m; drifts.ermineden, the Drifts, south, 14° down, 69 m; treadles.climb, the Treadles, west-north-west, 25° down, 169 m; the south-east Post west-south-west, 11° up, 202 m; drifts.pickerhall, the Drifts, south, 26° down, 53 m; creel.flue, the Creel, west-north-west, 21° up, 173 m; cards.chute, the Cards, west-north-west, 23° up, 191 m; the north-east Post west, level, 178 m; creel.crabshelf, the Creel, west-north-west, level, 124 m; thrums.jawrun, the Thrums, west, 15° down, 154 m; dye.ventfoot, the Dyeworks, west, 48° down, 134 m; thrums.gallery, the Thrums, west, level, 167 m; harness.updraft, the Harness, west, 41° up, 162 m.

### The Creel

Stands. Uprights on a grid of 12 m (world x and z multiples of 12), from the river's bed to the Cards, tied back through the mill's north wall (z -204) to the cliff. South is open, and full of sun.

#### creel.beltfoot, Belt Foot

Box 28 x 24 x 36, the middle of its floor at world (62, -20, -86).
- **Bears it:** The Creel's loading floor. It lies on the east rail, four metres below, and on uprights to the pit.
- **Under it, to stand on:** the east rail (x -4..4, y -12..-4).
- **Next to it:** north the cliff 108 m off; south creel.lowracks, treadles.climb 2 m off; east creel.crabshelf 20 m off; west creel.dowager 36 m off; above creel.counting 2 m off, creel.highracks 4 m off, creel.flue 10 m off; below treadles.foot 188 m off, the ground 135.5 m off.

#### creel.lowracks, The Low Racks (open)

Box 36 x 32 x 72, the middle of its floor at world (78, -8, -32).
- **Bears it:** Racks. The uprights go down past the east rail to the ground; the north-east Post is its south-west corner.
- **In it:** the north-east Post, x -18..-10, y 0..32, z 30..36; goes on south, west, above, below. Its numbers start with 250 at y 8, then every 10 m.
- **Under it, to stand on:** the east rail (x -18..-12, y -24..-16).
- **Next to it:** north creel.beltfoot, creel.flue; south thrums.gallery; east drifts.whiteout 126 m off; west creel.counting, creel.turning; above harness.stopped 40 m off; below selvage.undercroft, treadles.climb 4 m off.
- **Seen from it** (from 0, 8, 0): creel.turning, the Creel, west-north-west, 36° up, 19 m; treadles.climb, the Treadles, north-north-west, 44° down, 19 m; the north-east Post south-south-west, level, 32 m; thrums.gallery, the Thrums, south-south-west, level, 36 m; selvage.town, Selvage, west-south-west, level, 54 m; thrums.jawrun, the Thrums, straight down, 50 m; creel.crabshelf, the Creel, north-east, 19° down, 26 m; creel.flue, the Creel, north, 35° up, 39 m; the east rail west-south-west, 59° down, 27 m; harness.stopped, the Harness, straight up, 64 m; creel.beltfoot, the Creel, north-north-west, level, 36 m; thrums.knot, the Thrums, west, 39° down, 60 m; creel.dowager, the Creel, west-north-west, level, 71 m; creel.counting, the Creel, north-north-west, 15° up, 29 m.

#### creel.counting, The Counting House

Box 20 x 12 x 28, the middle of its floor at world (50, 6, -68).
- **Bears it:** A box of planks between two racks, on their shelves.
- **Under it, to stand on:** the sill (z 12..14, y -34..-26); the east rail (x 8..10, y -38..-30).
- **Next to it:** north creel.highracks; south creel.turning; east creel.lowracks, creel.flue 4 m off; west creel.dowager 28 m off; above creel.windgap 16 m off; below creel.beltfoot 2 m off.

#### creel.turning, The Turning Stair

Box 28 x 48 x 28, the middle of its floor at world (46, 6, -40).
- **Bears it:** The well between four uprights, with a stair of bobbins on a thread from the whip roll.
- **Under it, to stand on:** the sill (z -14..-12, y -34..-26); the east rail (x 12..14, y -38..-30).
- **Next to it:** north creel.counting, creel.windgap; south thrums.gallery 30 m off; east creel.lowracks; west creel.spindles, selvage.town 8 m off; above harness.narthex 32 m off, harness.vergers 34 m off; below selvage.undercroft 14 m off.

#### creel.spindles, Spindle Wood

Box 40 x 36 x 40, the middle of its floor at world (12, 36, -62).
- **Bears it:** The top of the Creel's south face, where the threads leave. The spindles stand in a sill on the racks; the whip roll lies across the south end and every thread goes over it.
- **In it:** the whip roll, x -20..20, y 19..23, z 14..18; goes on east, west.
- **Under it, to stand on:** Selvage's third joist from the west (x -17.2..-14.8, y -56..-52); Selvage's fourth joist from the west (x -9.2..-6.8, y -56..-52).
- **Next to it:** north creel.highracks; south reed.shed 118 m off, reed.rowend 124 m off; east creel.turning, creel.windgap 4 m off; west selvage.mooring 8 m off; above harness.moorhead 36 m off; below selvage.town 2 m off.

#### creel.crabshelf, Vacant Possession

Box 32 x 24 x 36, the middle of its floor at world (112, -26, -68).
- **Bears it:** A shelf out over the Drifts' roofs, on brackets from the east uprights and one stay.
- **Next to it:** north the cliff 132 m off; south drifts.lintgate 104 m off; east the east bank 174 m off; west creel.lowracks, creel.reacher, treadles.climb 14 m off; above harness.penitents 128 m off; below the ground 100.5 m off.

#### creel.highracks, The High Racks (open)

Box 72 x 40 x 36, the middle of its floor at world (24, 8, -100).
- **Bears it:** Racks, a hundred metres of them, along the one wall of the mill that still stands. Tie beams go back through it into the cliff.
- **Under it, to stand on:** the east rail (x 34..36, y -40..-32).
- **Next to it:** north the cliff 92 m off; south creel.counting, creel.spindles, creel.windgap; east cards.chute, creel.flue 4 m off; west creel.washing, selvage.mooring 4 m off; above cards.reading 44 m off, cards.blanks 56 m off; below creel.dowager, creel.beltfoot 4 m off.
- **Seen from it** (from 0, 32, -18.5): cards.chute, the Cards, east, 16° up, 36 m; creel.spindles, the Creel, south-south-west, 16° up, 37 m; creel.flue, the Creel, south-east, 12° up, 48 m; cards.reading, the Cards, south-south-east, 72° up, 52 m; creel.dowager, the Creel, south-west, 43° down, 40 m; cards.index, the Cards, north, 56° up, 65 m; creel.beltfoot, the Creel, south-east, 45° down, 47 m; selvage.town, Selvage, south-south-west, 18° down, 67 m; cards.holes, the Cards, north-west, 45° up, 64 m; creel.turning, the Creel, south-south-east, level, 66 m; cards.lastcard, the Cards, east-north-east, 59° up, 47 m; cards.blanks, the Cards, west-north-west, 65° up, 66 m; creel.counting, the Creel, south-south-east, 28° down, 47 m; the east rail east-north-east, 57° down, 73 m.

#### creel.windgap, The Wind Gap (open)

Box 28 x 52 x 28, the middle of its floor at world (50, 34, -68).
- **Bears it:** Behind the Creel's outer boarding, where one plank is gone. On the counting house's uprights.
- **Under it, to stand on:** the sill (z 12..14, y -62..-54); the east rail (x 8..14, y -66..-58).
- **Next to it:** north creel.highracks; south creel.turning; east creel.flue, harness.stopped; west creel.spindles 4 m off; above cards.reading 6 m off; below creel.lowracks 10 m off, creel.counting 16 m off.
- **Seen from it** (from 0, 8, 0): creel.turning, the Creel, south, 8° down, 14 m; creel.flue, the Creel, east-north-east, level, 14 m; creel.spindles, the Creel, west, 19° up, 18 m; creel.counting, the Creel, straight down, 24 m; harness.stopped, the Harness, east-south-east, 45° up, 26 m; creel.dowager, the Creel, west, 41° down, 51 m; cards.chute, the Cards, north-north-east, 17° up, 45 m; cards.reading, the Cards, north-north-west, 60° up, 51 m; selvage.town, Selvage, west-south-west, 34° down, 32 m; harness.narthex, the Harness, south-south-west, 53° up, 52 m; harness.vergers, the Harness, south, 55° up, 53 m; creel.beltfoot, the Creel, north-north-east, 56° down, 41 m; harness.court, the Harness, straight up, 100 m; creel.crabshelf, the Creel, east, 42° down, 64 m.

#### creel.washing, Washing Day (open)

Box 64 x 32 x 32, the middle of its floor at world (-44, 14, -120).
- **Bears it:** A hoop frame hung with line, held to the north wall by two tie beams and standing on uprights to the pit.
- **Through it:** the long tie, an iron rod that holds the west racks to the cliff, 0.68 m thick, from 7, 3.3, -16 to 7, 3.3, 16. The engine draws it.
- **Next to it:** north the cliff 72 m off; south creel.threadbridge; east creel.highracks; west the west slope 246 m off; above cards.blanks 58 m off, cards.lacestair 60 m off; below the ground 172.6 m off.
- **Seen from it** (from 0, 8, 0): creel.dowager, the Creel, south-east, 32° down, 28 m; creel.run, the Creel, south, 27° down, 40 m; creel.spindles, the Creel, south-east, 23° up, 55 m; the west rail west, 46° down, 64 m; cards.holes, the Cards, north-north-east, 62° up, 75 m; cards.reading, the Cards, east-south-east, 47° up, 89 m; selvage.town, Selvage, south-south-east, level, 71 m; creel.flue, the Creel, east-south-east, 15° up, 112 m; cards.index, the Cards, north-east, 45° up, 92 m; the north-west Post south-south-west, 15° up, 126 m; cards.blanks, the Cards, east, 67° up, 84 m; cards.chute, the Cards, east, 17° up, 104 m; moth.rootdrop, Mothwood, south-west, 52° down, 129 m; cards.lacestair, the Cards, straight up, 84 m.

#### creel.threadbridge, The Thread Bridge (open)

Box 72 x 48 x 24, the middle of its floor at world (-68, -28, -92).
- **Bears it:** Nine threads. East they are made fast to the Creel's uprights, west they go round the west rail and on up to the wall.
- **In it:** the west rail, x -28..-20, y 0..4, z -12..12; goes on north, south, below.
- **Through it:** the long tie, an iron rod that holds the west racks to the cliff, 0.68 m thick, from 31, 45.3, -12 to 31, 45.3, 12. The engine draws it.
- **Next to it:** north creel.washing; south creel.run; east creel.dowager; west the west slope 184 m off; above selvage.mooring; below the ground 127.5 m off.
- **Seen from it** (from 0, 8, 0): creel.run, the Creel, south-east, level, 14 m; the west rail west, 19° down, 20 m; creel.dowager, the Creel, east, 15° up, 36 m; moth.rootdrop, Mothwood, south-south-west, 52° down, 74 m; the north-west Post south-south-west, 10° up, 92 m; the sill south, level, 36 m; thrums.heap, the Thrums, south-south-east, 55° down, 79 m; cards.holes, the Cards, north-north-east, 58° up, 127 m; thrums.combings, the Thrums, south-east, 57° down, 80 m; cards.reading, the Cards, east, 51° up, 137 m; treadles.climb, the Treadles, east-south-east, 32° down, 134 m; moth.firstfold, Mothwood, south-south-west, 23° down, 130 m; thrums.slipway, the Thrums, south, 13° down, 58 m; cards.index, the Cards, north-east, 47° up, 151 m.

#### creel.dowager, The Dowager's Perch

Box 44 x 32 x 44, the middle of its floor at world (-10, -24, -78).
- **Bears it:** The top rail of a rack that has lost the rest. Its south edge lies on the sill.
- **Next to it:** north the cliff 108 m off; south selvage.town 4 m off, creel.hoist 4 m off; east creel.beltfoot 36 m off, creel.lowracks 48 m off, treadles.climb 50 m off; west creel.threadbridge, creel.run; above creel.highracks, selvage.mooring 12 m off; below thrums.knot 20 m off.

#### creel.run, The Run

Box 28 x 60 x 28, the middle of its floor at world (-46, -40, -66).
- **Bears it:** A strip of cloth hung to dry and forgotten, from the mooring down to the sill, which crosses it near the bottom of the ladder.
- **In it:** the sill, x -14..14, y 12..20, z 10..14; goes on east, west.
- **Through it:** the long tie, an iron rod that holds the west racks to the cliff, 0.68 m thick, from 9, 57.3, -14 to 9, 57.3, 14. The engine draws it.
- **Next to it:** north creel.threadbridge; south creel.hoist; east creel.dowager; west the west slope 222 m off; above selvage.mooring; below thrums.combings 50 m off.

#### creel.hoist, The Hoist Head

Box 16 x 112 x 16, the middle of its floor at world (-32, -70, -44).
- **Bears it:** A goods shaft of four uprights between the Creel and the town, tied to the town's first joist and to the ridge beam by its own cable.
- **Through it:** the long tie, an iron rod that holds the west racks to the cliff, 0.68 m thick, from -5, 87.3, -8 to -5, 87.3, -6.4. The engine draws it.
- **Next to it:** north selvage.mooring, creel.run, creel.dowager 4 m off; south thrums.slipway 2 m off; east selvage.town; west the west slope 238 m off; above harness.moorhead 66 m off; below thrums.combings 20 m off.
- **Seen from it** (from 8.5, 80, 0): creel.dowager, the Creel, north-north-east, 33° down, 12 m; creel.run, the Creel, north-west, 9° down, 12 m; thrums.slipway, the Thrums, south-south-west, 56° down, 26 m; creel.spindles, the Creel, east-north-east, 47° up, 30 m; creel.turning, the Creel, east, 14° up, 56 m; the north-west Post south-west, 18° up, 76 m; thrums.knot, the Thrums, east, 59° down, 57 m; the sill north-east, 67° down, 31 m; thrums.gallery, the Thrums, south-east, level, 74 m; the north-east Post east-south-east, level, 90 m; thrums.ropewalk, the Thrums, south-south-east, 26° down, 59 m; the toll beam south, 34° down, 53 m; the south-west Post south-south-west, 13° up, 141 m; harness.narthex, the Harness, east-south-east, 60° up, 82 m.

#### creel.reacher, The Last Reacher

Box 20 x 12 x 20, the middle of its floor at world (86, -30, -76).
- **Bears it:** The last seat on the lowest rack, on the uprights of the flue.
- **Next to it:** north the cliff 128 m off; south treadles.climb; east creel.crabshelf; west creel.beltfoot; above creel.lowracks 10 m off; below the ground 113.5 m off.

#### creel.flue, The Rising Room

Box 24 x 104 x 24, the middle of its floor at world (76, 14, -80).
- **Bears it:** A chimney of boards, standing on the reacher's uprights, guyed to the east top beam.
- **Under it, to stand on:** the east rail (x -12..-10, y -46..-38).
- **Next to it:** north cards.chute 20 m off; south creel.lowracks, harness.stopped; east air; west creel.windgap, creel.highracks 4 m off, cards.reading 10 m off; above harness.penitents 8 m off; below creel.beltfoot 10 m off.
- **Seen from it** (from 0, 103, 0): harness.penitents, the Harness, east, 57° up, 9 m; cards.canyon, the Cards, north, 29° up, 26 m; cards.chute, the Cards, north, 28° down, 32 m; cards.reading, the Cards, west-north-west, 18° down, 22 m; harness.tuning, the Harness, south, 9° up, 20 m; harness.court, the Harness, south-west, 48° up, 27 m; harness.stopped, the Harness, south, 57° down, 31 m; harness.vergers, the Harness, south-south-west, 24° down, 39 m; creel.spindles, the Creel, west-south-west, 43° down, 63 m; cards.ear, the Cards, west-north-west, 46° up, 53 m; harness.narthex, the Harness, south-west, 14° down, 50 m; harness.refectory, the Harness, south-west, level, 38 m; cards.press, the Cards, west-north-west, 20° up, 57 m; harness.updraft, the Harness, south-south-east, 22° down, 57 m.

### The Dyeworks

Is the ground: brick four metres thick, piers under vaults, dug into the east bank from the rock (y -252) to the mill's floor. Its yards are open to the gorge on the west.

#### dye.ventfoot, Vent Foot

Box 32 x 28 x 32, the middle of its floor at world (142, -144, -10).
- **Bears it:** The bottom of the vent, in the vaults' roof, on the woad vat's walls.
- **Next to it:** north in the east bank; south dye.mixing, dye.weld, in the east bank; east dye.kermeswall 36 m off, in the east bank; west treadles.windlass 120 m off, in the east bank; above air; below dye.woad, in the ground.

#### dye.dryingloft, The Drying Loft (open)

Box 36 x 36 x 52, the middle of its floor at world (176, -122, 26).
- **Bears it:** The one tall hall of the Dyeworks, brick, its roof the mill's floor. The bolts hang from the beams that carry the drums.
- **Next to it:** north the cliff 174 m off; south air; east drifts.drums, dye.kermeswall, in the east bank; west dye.samplebook; above drifts.fold 22 m off, drifts.field 28 m off; below dye.weld 8 m off, dye.woad 22 m off, in the ground.
- **Seen from it** (from 0, 8, 0): dye.weld, the Dyeworks, straight down, 16 m; drifts.drums, the Drifts, east, 42° up, 24 m; dye.kermeswall, the Dyeworks, north-east, level, 22 m; dye.samplebook, the Dyeworks, west-south-west, level, 18 m; dye.ventfoot, the Dyeworks, north-west, 16° down, 27 m; dye.madder, the Dyeworks, south-south-west, 24° down, 35 m; drifts.fold, the Drifts, east-south-east, 74° up, 50 m; drifts.mill, the Drifts, south-south-east, 36° up, 49 m; thrums.jawrun, the Thrums, west-north-west, 28° up, 94 m; treadles.climb, the Treadles, north-west, 16° up, 120 m; thrums.ropewalk, the Thrums, west, 21° up, 145 m; drifts.vent, the Drifts, south-east, 12° up, 77 m; the north-east Post west, 12° up, 109 m; the east rail west, 37° up, 137 m.

#### dye.mixing, The Mixing Floor

Box 56 x 32 x 48, the middle of its floor at world (118, -168, 30).
- **Bears it:** A cellar under vaults. Its piers go down to the river's bed, and up under the field.
- **Through it:** the main drain, cast iron, with three colours running out of its joints, 2.2 m thick, from 28, 29.7, -19.4 to -20, 27, -19.4. The engine draws it.
- **Through it:** the main drain, cast iron, with three colours running out of its joints, 2.2 m thick, from -20, 27, -19.4 to -26, 11.6, -19.4. The engine draws it.
- **Through it:** the main drain, cast iron, with three colours running out of its joints, 2.2 m thick, from -26, 11.6, -19.4 to -28, 11.5, -19.4. The engine draws it.
- **Next to it:** north dye.ventfoot, dye.woad, in the east bank; south dye.madder, dye.redroom, dye.waxworks 8 m off, in the east bank; east dye.weld, dye.prentice, in the east bank; west dye.tidemark, in the east bank; above dye.samplebook 12 m off; below dye.sluicehead 2 m off, in the ground.

#### dye.madder, The Madder Vat

Box 44 x 24 x 44, the middle of its floor at world (142, -154, 76).
- **Bears it:** A vat house: brick walls four metres thick, standing on the red room's.
- **Next to it:** north dye.mixing, dye.weld 8 m off, in the east bank; south in the east bank; east in the east bank; west dye.waxworks, in the east bank; above drifts.field 72 m off; below dye.redroom 2 m off, in the ground.

#### dye.weld, The Weld Vat

Box 48 x 20 x 40, the middle of its floor at world (170, -150, 26).
- **Bears it:** A vat house on the prentice's vault.
- **Through it:** the main drain, cast iron, with three colours running out of its joints, 2.2 m thick, from 24, 15.6, -15.4 to -23, 11.8, -15.4. The engine draws it.
- **Through it:** the main drain, cast iron, with three colours running out of its joints, 2.2 m thick, from -23, 11.8, -15.4 to -24, 11.7, -15.4. The engine draws it.
- **Next to it:** north dye.ventfoot, dye.woad, in the east bank; south dye.madder 8 m off, in the east bank; east dye.kermeswall, in the east bank; west dye.mixing, in the east bank; above dye.samplebook 6 m off, dye.dryingloft 8 m off; below dye.prentice 12 m off, dye.boiler 18 m off, in the ground.

#### dye.woad, The Woad Vat

Box 44 x 24 x 44, the middle of its floor at world (156, -168, -16).
- **Bears it:** A vat house on the boiler's walls.
- **Next to it:** north in the east bank; south dye.mixing, dye.weld, dye.prentice, in the east bank; east dye.steamlift, in the east bank; west dye.tidemark 44 m off, in the east bank; above dye.ventfoot; below dye.boiler, in the ground.

#### dye.kermeswall, The Kermes Wall

Box 32 x 44 x 28, the middle of its floor at world (210, -146, 0).
- **Bears it:** The retaining wall at the back, seen from its foot. The mill's drums stand on it.
- **Through it:** the main drain, cast iron, with three colours running out of its joints, 2.2 m thick, from 12, 12.4, 10.6 to -16, 11.6, 10.6. The engine draws it.
- **Next to it:** north in the east bank; south in the east bank; east in the east bank; west dye.dryingloft, dye.weld, in the east bank; above drifts.drums 4 m off, drifts.needleroom 12 m off; below dye.boiler 22 m off, in the ground.

#### dye.prentice, The 'Prentice's Room

Box 20 x 12 x 20, the middle of its floor at world (156, -174, 16).
- **Bears it:** A cupboard in the thickness of the weld vat's foundation.
- **Next to it:** north dye.woad, in the east bank; south dye.redroom 28 m off, in the east bank; east dye.boiler, in the east bank; west dye.mixing, in the east bank; above dye.weld 12 m off; below in the ground.

#### dye.steamlift, The Steam Lift

Box 24 x 56 x 24, the middle of its floor at world (190, -198, -26).
- **Bears it:** A flue in the back wall, brick to the ground.
- **Next to it:** north in the east bank; south dye.boiler, in the east bank; east in the east bank; west dye.woad, in the east bank; above air; below in the ground.

#### dye.boiler, The Boiler

Box 36 x 28 x 36, the middle of its floor at world (184, -196, 4).
- **Bears it:** On the ground.
- **Next to it:** north dye.steamlift, in the east bank; south in the east bank; east in the east bank; west dye.prentice, in the east bank; above dye.woad; below in the ground.

#### dye.waxworks, The Wax Room

Box 36 x 24 x 36, the middle of its floor at world (102, -162, 80).
- **Bears it:** A cellar over the sluice, on its arches. The wall it shares with the gorge is where the pipe goes out.
- **Next to it:** north dye.mixing 8 m off, in the east bank; south in the east bank; east dye.madder, dye.redroom, in the east bank; west thrums.pipe, in the east bank; above drifts.field 80 m off; below dye.sluicehead 8 m off, in the ground.

#### dye.samplebook, The Sample Book

Box 20 x 16 x 24, the middle of its floor at world (148, -124, 38).
- **Bears it:** A gallery in the drying loft's west wall, on corbels.
- **Next to it:** north dye.ventfoot 20 m off; south the Downs 32 m off; east dye.dryingloft, in the east bank; west thrums.landing 114 m off; above drifts.field 50 m off; below dye.weld 6 m off, dye.mixing 12 m off, in the ground.

#### dye.redroom, The Red Room

Box 44 x 24 x 44, the middle of its floor at world (142, -180, 76).
- **Bears it:** On the ground, under the madder vat. The vat's bottom is its ceiling.
- **Next to it:** north dye.mixing, in the east bank; south in the east bank; east in the east bank; west dye.waxworks, dye.sluicehead, in the east bank; above dye.madder 2 m off; below in the ground.

#### dye.sluicehead, Sluice Head

Box 48 x 24 x 32, the middle of its floor at world (96, -194, 52).
- **Bears it:** On the ground, at the edge of the pit.
- **Next to it:** north dye.tidemark, in the east bank; south in the east bank; east dye.redroom, in the east bank; west treadles.left, in the east bank; above dye.mixing 2 m off, dye.waxworks 8 m off; below in the ground.

#### dye.tidemark, Tidemark Street

Box 28 x 24 x 72, the middle of its floor at world (76, -176, 0).
- **Bears it:** A street along the pit's edge, on a brick quay. The north-east Post stands on its pavement.
- **In it:** the north-east Post, x -14..-8, y 0..24, z -2..10; goes on west, above, below. Its numbers start with 80 at y 6, then every 10 m.
- **Through it:** the main drain, cast iron, with three colours running out of its joints, 2.2 m thick, from 14, 19.5, 10.6 to -12, 18.6, 10.6. The engine draws it.
- **Next to it:** north treadles.climb 10 m off, in the east bank; south dye.sluicehead, in the east bank; east dye.mixing, in the east bank; west treadles.lowroad 12 m off, in the east bank; above thrums.warrens 74 m off, thrums.jawrun 82 m off; below in the ground.

### Mothwood

The west slope: shelves on iron brackets, one every 40 m or so (tops at y -160, -126, -92, -58), each 150 m deep, long since buried in what lay on them. Cloth folded, stacked and grown over; the outermost folds are thrown over the west rail.

#### moth.hem, The Hem

Box 32 x 28 x 28, the middle of its floor at world (-76, -80, 18).
- **Bears it:** The edge of the top sheet, where it was pinned to the north-west Post so that it shouldn't slip. The Post goes through its corner.
- **In it:** the north-west Post, x -16..-10, y 0..28, z -14..-8; goes on north, west, above, below. Its numbers start with 180 at y 10, then every 10 m.
- **Through it:** the curtain pole, with its rings, 0.84 m thick, from -16, 14, 9 to 15.6, 14, 9. The engine draws it.
- **Over it, to tie to:** the west rail (x -16..-12, y 48..56); the toll beam (z -14..-9, y 52..60); the north top beam (z -14..-10, y 218..228); the west top beam (x -16..-12, y 218..228).
- **Next to it:** north the cliff 214 m off; south air; east thrums.westfray, thrums.garden 4 m off; west moth.firstfold; above thrums.tollroad 28 m off; below treadles.drygallery 32 m off.

#### moth.firstfold, First Fold

Box 72 x 48 x 36, the middle of its floor at world (-128, -106, 42).
- **Bears it:** One fold of cloth lying over a shelf's edge, held up by the west rail 26 m above, that it is thrown over.
- **Through it:** the curtain pole, with its rings, 0.84 m thick, from -36, 40, -15 to 36, 40, -15. The engine draws it.
- **Over it, to tie to:** the west rail (x 32..36, y 74..82); the west top beam (x 32..36, y 244..254).
- **Next to it:** north moth.gully; south moth.hole; east moth.hem; west moth.garden, moth.tinea 4 m off; above air; below treadles.pikepool 52 m off, the ground 23.6 m off.

#### moth.lantern, Lantern Hollow

Box 20 x 16 x 20, the middle of its floor at world (-166, -86, 14).
- **Bears it:** A niche between two folds, on the shelf below.
- **Next to it:** north the cliff 224 m off; south moth.firstfold, moth.tinea; east moth.hem 64 m off; west moth.moonroom; above air; below moth.garden 4 m off, moth.market 16 m off, the ground 18 m off.

#### moth.market, The Tatter Market

Box 36 x 20 x 32, the middle of its floor at world (-190, -122, 2).
- **Bears it:** On a shelf: the boards show between the stalls. The shelves stand on iron brackets out of the west slope, and the slope has grown round them.
- **Next to it:** north in the west slope; south moth.garden, in the west slope; east moth.farthing, in the west slope; west moth.casemakers, moth.silkshaft 4 m off, in the west slope; above moth.moonroom 26 m off; below in the ground.

#### moth.garden, The Mushroom Beds

Box 44 x 24 x 40, the middle of its floor at world (-186, -114, 38).
- **Bears it:** The next shelf down, damp from the pit.
- **Next to it:** north moth.market, in the west slope; south in the west slope; east moth.firstfold; west moth.casemakers, in the west slope; above moth.tinea; below in the ground.

#### moth.casemakers, The Case-Makers

Box 36 x 40 x 32, the middle of its floor at world (-226, -138, 16).
- **Bears it:** A stack of folded linen from one shelf to the next.
- **Next to it:** north moth.silkshaft, in the west slope; south in the west slope; east moth.market, moth.garden, in the west slope; west in the west slope; above moth.moonroom 22 m off, moth.hall 26 m off; below in the ground.

#### moth.silkshaft, The Silk Shaft

Box 24 x 88 x 24, the middle of its floor at world (-224, -154, -12).
- **Bears it:** The gap between the stacks and the wall. The wall is brick on its west side.
- **Next to it:** north in the west slope; south moth.casemakers, in the west slope; east moth.moonroom, moth.market 4 m off, in the west slope; west in the west slope; above air; below in the ground.

#### moth.hall, The Eaten Hall

Box 36 x 32 x 56, the middle of its floor at world (-234, -72, 28).
- **Bears it:** A hanging, the length of a hall, on a rail let into the west slope.
- **Through it:** the curtain pole, with its rings, 0.84 m thick, from -18, 6, -1 to 18, 6, -1. The engine draws it.
- **Next to it:** north moth.silkshaft, moth.larder; south air; east moth.tinea, moth.moonroom 4 m off; west in the west slope; above air; below moth.casemakers 26 m off, in the ground.

#### moth.gully, Linkman's Gully

Box 32 x 28 x 64, the middle of its floor at world (-132, -126, -8).
- **Bears it:** A trough between two folds that slid. It lies on the bottom shelf.
- **Next to it:** north the cliff 178 m off; south moth.firstfold; east moth.rootdrop; west moth.farthing, the west slope 10 m off; above air; below the ground 1.5 m off.

#### moth.moonroom, The Moon Room (open)

Box 36 x 44 x 36, the middle of its floor at world (-194, -76, 0).
- **Bears it:** The top fold on the top shelf, with a hole eaten through it to the sky.
- **Next to it:** north the cliff 202 m off; south moth.tinea 6 m off; east moth.hem 84 m off; west moth.silkshaft, moth.hall 4 m off, the west slope 28 m off; above air; below moth.market 26 m off, the ground 12 m off.
- **Seen from it** (from 0, 8, 0): moth.tinea, Mothwood, south, 9° down, 24 m; moth.silkshaft, Mothwood, west-north-west, 26° down, 18 m; moth.hall, Mothwood, west-south-west, 19° up, 22 m; moth.market, Mothwood, straight down, 34 m; moth.lantern, Mothwood, east-south-east, 21° down, 19 m; moth.casemakers, Mothwood, west-south-west, 46° down, 33 m; moth.garden, Mothwood, south-south-east, 52° down, 29 m; moth.farthing, Mothwood, east-north-east, 43° down, 36 m; moth.gully, Mothwood, east, 34° down, 55 m; moth.larder, Mothwood, west-north-west, 27° up, 46 m; the north-west Post east, 16° up, 96 m; the west rail east, 21° up, 105 m; moth.firstfold, Mothwood, east-south-east, level, 38 m; moth.rootdrop, Mothwood, east-north-east, 13° down, 82 m.

#### moth.larder, Mother's Larder

Box 20 x 16 x 24, the middle of its floor at world (-246, -50, -12).
- **Bears it:** A cupboard in the west wall.
- **Next to it:** north the cliff 156 m off; south moth.hall; east moth.moonroom 24 m off; west in the west slope; above air; below in the ground.

#### moth.farthing, Under the Cup

Box 24 x 16 x 24, the middle of its floor at world (-160, -112, -16).
- **Bears it:** Under a cup, on the bottom shelf.
- **Next to it:** north the cliff 150 m off; south moth.garden 22 m off, moth.firstfold 28 m off; east moth.gully; west moth.market, in the west slope; above air; below in the ground.

#### moth.tinea, Dam Tinea

Box 48 x 32 x 48, the middle of its floor at world (-192, -90, 48).
- **Bears it:** The best quilt, on a shelf of its own.
- **Through it:** the curtain pole, with its rings, 0.84 m thick, from -24, 24, -21 to 24, 24, -21. The engine draws it.
- **Next to it:** north moth.lantern, moth.moonroom 6 m off; south air; east moth.firstfold 4 m off; west moth.hall, the west slope 2 m off; above air; below moth.garden, in the ground.

#### moth.rootdrop, The Ravelled Root

Box 32 x 80 x 32, the middle of its floor at world (-100, -158, -36).
- **Bears it:** A sheet that slipped off the shelf and hangs into the water. It is caught over the west rail.
- **Over it, to tie to:** the west rail (x 4..12, y 126..134); the whip roll (z -12..-8, y 213..217).
- **Next to it:** north the cliff 160 m off; south moth.firstfold 44 m off; east thrums.heap 14 m off; west moth.gully; above crown.weathercock 256 m off; below in the ground.

#### moth.hole, The Hole in the Wood

Box 28 x 20 x 24, the middle of its floor at world (-154, -104, 72).
- **Bears it:** The corner where the linen store's last sheet is sewn to the sheet that runs to the Roll.
- **Next to it:** north moth.firstfold, moth.garden 2 m off; south air; east roll.outer; west moth.tinea, the west slope 10 m off; above air; below the ground 10.4 m off.

### The Harness

Hangs from the top beams (y 138 to 148) and, higher, from the trusses on it. Strings go through floors and come out below: a string that enters the ceiling at one place leaves the floor at the same x and z.

#### harness.moorhead, Mooring Head (open)

Box 32 x 28 x 32, the middle of its floor at world (-10, 108, -36).
- **Bears it:** The top of the still heddle: a stage on its upper stave, hung from the ridge beam beside it.
- **Next to it:** north selvage.mooring; south reed.armfoot 120 m off; east harness.narthex; west air; above harness.crownstair; below creel.spindles 36 m off.
- **Seen from it** (from 0, 8, 0): harness.narthex, the Harness, east-south-east, 30° down, 16 m; the ridge beam west, 38° up, 37 m; harness.court, the Harness, east, 37° up, 46 m; selvage.town, Selvage, south-south-east, 70° down, 82 m; the north top beam south, 34° up, 42 m; creel.spindles, the Creel, north-east, 59° down, 44 m; harness.nave, the Harness, south-east, 12° up, 55 m; cards.reading, the Cards, north-east, 10° down, 47 m; the north-west Post west-south-west, 10° down, 84 m; cards.lacestair, the Cards, north-north-west, 14° up, 78 m; harness.refectory, the Harness, east, 8° up, 40 m; cards.canyon, the Cards, north-east, 14° up, 86 m; cards.blanks, the Cards, north, level, 74 m; cards.press, the Cards, north-north-east, 21° up, 61 m.

#### harness.narthex, The Narthex

Box 36 x 28 x 32, the middle of its floor at world (24, 86, -28).
- **Bears it:** The porch. It hangs on eight strings from the refectory's sill, and they on the loom's top.
- **Next to it:** north cards.reading 34 m off; south harness.gallery 68 m off; east harness.nave, harness.vergers; west harness.moorhead; above harness.refectory; below creel.turning 32 m off.

#### harness.nave, The String Nave

Box 44 x 48 x 96, the middle of its floor at world (64, 108, 26).
- **Bears it:** Hung in the angle of the north and east top beams: both cross it under the roof, every string is tied to one of them, and the north-east Post goes up through its floor.
- **In it:** the north-east Post, x -8..4, y 0..48, z -28..-16; goes on above, below. Its numbers start with 360 at y 2, then every 10 m.
- **In it:** the east top beam, x -6..2, y 30..40, z -16..48; goes on south.
- **In it:** the north top beam, x -22..-8, y 30..40, z -26..-18; goes on west.
- **Next to it:** north harness.refectory, harness.court, harness.tuning 6 m off; south reed.batten 40 m off; east harness.choir, harness.bellmaker, harness.updraft 6 m off; west harness.gallery; above air; below harness.vergers.

#### harness.vergers, Vergers' Walk

Box 44 x 20 x 44, the middle of its floor at world (64, 88, -20).
- **Bears it:** A cloister slung under the nave. The north-east Post is its south-west pier.
- **In it:** the north-east Post, x -8..4, y 0..20, z 18..22; goes on south, above, below. Its numbers start with 340 at y 2, then every 10 m.
- **Through it:** the long string, felted, thick as a tree, 1 m thick, from 5, 20, -19 to 5, 0, -19. The engine draws it.
- **Over it, to tie to:** the north top beam (z 20..22, y 50..60).
- **Next to it:** north creel.flue 26 m off, cards.reading 36 m off; south reed.batten 112 m off; east harness.updraft 6 m off; west harness.narthex; above harness.nave, harness.tuning 4 m off, harness.refectory 6 m off; below harness.stopped.

#### harness.choir, The Choir

Box 36 x 28 x 36, the middle of its floor at world (104, 92, 42).
- **Bears it:** A box of stalls hung on strings from the east top beam, out over the Drifts.
- **Next to it:** north harness.bellmaker; south air; east air; west harness.nave; above air; below drifts.lintgate 96 m off.

#### harness.refectory, The Refectory

Box 36 x 16 x 24, the middle of its floor at world (48, 114, -34).
- **Bears it:** Between the porch and the court, carried by the same strings that go through its tables.
- **Next to it:** north cards.reading 32 m off; south harness.nave; east harness.tuning; west harness.moorhead 24 m off; above harness.court 12 m off; below harness.narthex, harness.vergers 6 m off.

#### harness.bellmaker, The Bell-Maker's

Box 24 x 16 x 28, the middle of its floor at world (98, 102, 10).
- **Bears it:** A workshop bolted to the nave's east wall, with one stay to the roof.
- **Next to it:** north harness.updraft; south harness.choir; east air; west harness.nave, harness.vergers; above air; below creel.lowracks 78 m off.

#### harness.updraft, The Breath

Box 24 x 72 x 24, the middle of its floor at world (104, 80, -16).
- **Bears it:** A pipe of the organ, standing in a socket on the choir's frame, hung from the roof by its lip.
- **Next to it:** north harness.tuning; south harness.bellmaker; east air; west harness.nave 6 m off, harness.vergers 6 m off; above air; below creel.lowracks 56 m off.

#### harness.tuning, The Tuning Room

Box 32 x 24 x 32, the middle of its floor at world (82, 112, -44).
- **Bears it:** A loft slung under the court.
- **Through it:** the long string, felted, thick as a tree, 1 m thick, from -13, 24, 5 to -13, 0, 5. The engine draws it.
- **Next to it:** north harness.penitents, creel.flue 8 m off; south harness.updraft, harness.nave 6 m off; east air; west harness.refectory; above harness.court 6 m off; below harness.vergers 4 m off.

#### harness.penitents, Penitents' Stair

Box 24 x 48 x 32, the middle of its floor at world (88, 126, -76).
- **Bears it:** A stair of hung treads round the top of the Creel's flue.
- **Next to it:** north cards.canyon 14 m off; south harness.tuning; east air; west harness.court; above air; below creel.flue 8 m off.

#### harness.court, The Provost's Court

Box 48 x 32 x 48, the middle of its floor at world (52, 142, -46).
- **Bears it:** The top storey: it hangs straight from the roof trusses by four strings as thick as trees. All the storeys below hang from it.
- **Through it:** the long string, felted, thick as a tree, 1 m thick, from 17, 32, 7 to 17, 0, 7. The engine draws it.
- **Next to it:** north cards.ear 18 m off; south harness.nave; east harness.penitents; west harness.crownstair 10 m off; above crown.roost 42 m off; below harness.tuning 6 m off, harness.refectory 12 m off.

#### harness.confessional, The Confessional

Box 16 x 12 x 16, the middle of its floor at world (26, 128, 48).
- **Bears it:** A cupboard at the end of the nave's loft, on the south top beam's brace.
- **Next to it:** north cards.press 134 m off; south harness.gallery; east harness.nave 8 m off; west air; above air; below selvage.town 94 m off, selvage.berth 100 m off.

#### harness.stopped, The Gallery of Stopped Bells

Box 28 x 24 x 52, the middle of its floor at world (78, 64, -42).
- **Bears it:** The lowest storey, slung under the vergers. The Creel's flue comes up beside it.
- **Through it:** the long string, felted, thick as a tree, 1 m thick, from -9, 24, 3 to -9, 0, 3. The engine draws it.
- **Next to it:** north creel.flue; south reed.batten 130 m off; east harness.updraft; west creel.windgap; above harness.vergers; below creel.lowracks 40 m off.

#### harness.gallery, The West Window (open)

Box 32 x 44 x 28, the middle of its floor at world (26, 104, 70).
- **Bears it:** The west window's balcony, hung from the south top beam.
- **Next to it:** north harness.confessional; south reed.batten 30 m off; east harness.nave; west air; above air; below reed.shed 56 m off.
- **Seen from it** (from 0, 8, 0): harness.nave, the Harness, east-north-east, 23° up, 16 m; the south-east Post east-south-east, level, 32 m; the south top beam south-south-west, 58° up, 30 m; harness.confessional, the Harness, north, 46° up, 21 m; selvage.town, Selvage, north-north-west, 54° down, 83 m; the Roll south-west, 62° down, 170 m; the ridge beam west-north-west, 22° up, 71 m; the north top beam north-north-west, 23° up, 67 m; the north-east Post north-north-east, 29° down, 68 m; the south-west Post west, level, 113 m; the north-west Post west-north-west, 8° down, 128 m; thrums.gallery, the Thrums, north-north-east, 62° down, 101 m; harness.narthex, the Harness, north, level, 82 m; the breast beam south-south-west, 44° down, 172 m.

#### harness.cardlock, The Ringing Lock

Box 20 x 16 x 24, the middle of its floor at world (18, 160, -76).
- **Bears it:** The bridge between the court and the Cards. One end lies on each.
- **Next to it:** north cards.ear; south harness.crownstair; east harness.court; west crown.eaves 8 m off; above crown.roost 40 m off, crown.field 42 m off; below cards.reading 40 m off.

#### harness.crownstair, The Crown Stair (open)

Box 28 x 80 x 28, the middle of its floor at world (4, 136, -50).
- **Bears it:** What holds the Harness up: a tower of bare timber from the ridge beam to the slates, and through them.
- **Next to it:** north harness.cardlock, crown.eaves; south reed.dents 168 m off; east harness.court 10 m off; west crown.gutters 20 m off, crown.walk 20 m off; above crown.roost; below harness.moorhead.
- **Seen from it** (from 0, 8, 0): harness.court, the Harness, east, 22° up, 24 m; cards.reading, the Cards, north-north-east, 37° down, 38 m; harness.narthex, the Harness, south-east, 56° down, 31 m; harness.cardlock, the Harness, north-north-east, 40° up, 22 m; the ridge beam west, level, 44 m; harness.refectory, the Harness, east-south-east, 29° down, 30 m; cards.lacestair, the Cards, north-north-west, level, 69 m; cards.press, the Cards, north, level, 44 m; creel.spindles, the Creel, straight down, 72 m; harness.nave, the Harness, south-east, 11° down, 48 m; cards.canyon, the Cards, north-east, level, 66 m; the north top beam south, level, 50 m; creel.flue, the Creel, east-north-east, 37° down, 69 m; the north-west Post west-south-west, 9° down, 103 m.

### The Treadles

Stands on the bed of the river, under a lake. The axle runs along z 88 at y -188 between the south Posts and everything that turns is on it.

#### treadles.drygallery, The Dry Gallery

Box 60 x 40 x 24, the middle of its floor at world (-46, -152, 28).
- **Bears it:** A plank walk on pegs, along the outside of the Long Drop and the Windlass, just over the water.
- **Next to it:** north treadles.windlass, treadles.kelp; south roll.rubbings 28 m off; east thrums.landing; west moth.gully 40 m off, the west slope 48 m off; above thrums.weights 2 m off; below treadles.divingbell 2 m off, treadles.pikepool 6 m off, treadles.firstsump 14 m off, the ground 5.1 m off.

#### treadles.windlass, The Windlass

Box 28 x 56 x 28, the middle of its floor at world (-8, -162, 2).
- **Bears it:** The pump shaft: brick from the river's bed to the stair above.
- **Next to it:** north the cliff 196 m off; south treadles.drygallery, thrums.landing 4 m off; east dye.tidemark 56 m off; west treadles.divingbell; above thrums.stair 4 m off, thrums.ropewalk 6 m off; below treadles.crankhall, in the ground.

#### treadles.lamproom, The Lamp Room

Box 20 x 12 x 24, the middle of its floor at world (-32, -168, -14).
- **Bears it:** A room in the side of the pump shaft's brick.
- **Next to it:** north in the west slope; south treadles.divingbell 2 m off, in the west slope; east treadles.windlass, treadles.lowroad, treadles.crankhall 10 m off, in the west slope; west treadles.kelp 12 m off, in the west slope; above thrums.combings 42 m off, thrums.stair 54 m off; below in the ground.

#### treadles.divingbell, The Diving Bell

Box 28 x 20 x 28, the middle of its floor at world (-36, -174, 14).
- **Bears it:** A bell on a chain from the dry gallery's beams, its rim on the bottom step.
- **Next to it:** north treadles.lamproom 2 m off, in the west slope; south treadles.firstsump, in the west slope; east treadles.windlass, treadles.crankhall 10 m off, in the west slope; west treadles.pikepool, treadles.kelp 4 m off, in the west slope; above treadles.drygallery 2 m off; below in the ground.

#### treadles.firstsump, First Sump

Box 36 x 32 x 36, the middle of its floor at world (-30, -198, 46).
- **Bears it:** The well under the landing stair, on the river's bed.
- **Next to it:** north treadles.divingbell, in the west slope; south treadles.eelrace, in the west slope; east treadles.crankhall, in the west slope; west treadles.pikepool 2 m off, in the west slope; above treadles.drygallery 14 m off; below in the ground.

#### treadles.crankhall, Crank Hall

Box 44 x 40 x 104, the middle of its floor at world (10, -202, 36).
- **Bears it:** The crankshaft lies in brick cradles on the river's bed. Its south end is in the axle.
- **In it:** the axle, x -22..22, y 11..17, z 49..52; goes on south, east, west.
- **Next to it:** north treadles.lowroad, in the west slope; south treadles.right, in the west slope; east treadles.left, in the west slope; west treadles.firstsump, treadles.eelrace, treadles.divingbell 10 m off, in the west slope; above treadles.windlass; below in the ground.

#### treadles.left, The Left Treadle

Box 40 x 36 x 52, the middle of its floor at world (52, -218, 62).
- **Bears it:** A pedal: hinged on the axle at its south end, its north end on a chock. The south-east Post is the wall beside it.
- **In it:** the south-east Post, x 4..16, y 0..36, z 20..26; goes on south, above, below. Its numbers start with 40 at y 8, then every 10 m.
- **In it:** the axle, x -20..4, y 27..33, z 23..26; goes on south, west.
- **Next to it:** north treadles.chapel 52 m off, in the east bank; south in the east bank; east dye.sluicehead, in the east bank; west treadles.crankhall, in the east bank; above thrums.pipe 34 m off, thrums.longdrop 36 m off; below in the ground.

#### treadles.right, The Right Treadle

Box 52 x 36 x 40, the middle of its floor at world (-32, -206, 108).
- **Bears it:** The other pedal: hinged on the axle at its north end, and up, so that it is a ceiling.
- **In it:** the axle, x -26..26, y 15..21, z -20..-17; goes on north, east, west.
- **Next to it:** north treadles.crankhall, treadles.eelrace, in the west slope; south in the west slope; east dye.redroom 126 m off, in the west slope; west in the west slope; above roll.galleries 24 m off; below in the ground.

#### treadles.eelrace, The Eel Race

Box 64 x 20 x 24, the middle of its floor at world (-44, -194, 76).
- **Bears it:** The channel along the axle, between the two south Posts' feet.
- **In it:** the axle, x -32..32, y 3..9, z 9..12; goes on south, east, west.
- **Next to it:** north treadles.firstsump, treadles.pikepool, in the west slope; south treadles.right, in the west slope; east treadles.crankhall, in the west slope; west in the west slope; above roll.rubbings 58 m off; below in the ground.

#### treadles.chapel, The Treaders' Chapel

Box 44 x 24 x 28, the middle of its floor at world (38, -220, -30).
- **Bears it:** On the river's bed, built against the crank hall's north end.
- **Next to it:** north treadles.foot, in the east bank; south treadles.crankhall, in the east bank; east dye.steamlift 118 m off, in the east bank; west in the east bank; above treadles.lowroad 14 m off; below in the ground.

#### treadles.kelp, Tangle Kelp

Box 36 x 36 x 36, the middle of its floor at world (-72, -178, -2).
- **Bears it:** Threads from Mothwood, rooted in the silt round the foot of the north-west Post.
- **In it:** the north-west Post, x -18..-14, y 0..36, z 0..12; goes on west, above, below. Its numbers start with 80 at y 8, then every 10 m.
- **Next to it:** north moth.rootdrop, in the west slope; south treadles.drygallery, treadles.pikepool, in the west slope; east treadles.divingbell 4 m off, treadles.lamproom 12 m off, in the west slope; west moth.silkshaft 122 m off, in the west slope; above moth.hem 62 m off; below in the ground.

#### treadles.pikepool, Pike Pool

Box 48 x 28 x 48, the middle of its floor at world (-74, -186, 40).
- **Bears it:** A dip in the river's bed between the west Posts.
- **Next to it:** north treadles.kelp, in the west slope; south treadles.eelrace, in the west slope; east treadles.divingbell, treadles.firstsump 2 m off, in the west slope; west in the west slope; above treadles.drygallery 6 m off; below in the ground.

#### treadles.foot, The Foot

Box 52 x 44 x 48, the middle of its floor at world (36, -252, -68).
- **Bears it:** The lowest floor in the world: rock.
- **Next to it:** north in the east bank; south treadles.chapel, in the east bank; east treadles.climb, in the east bank; west in the east bank; above thrums.knot 140 m off; below in the ground.

#### treadles.lowroad, The Low Road

Box 72 x 20 x 28, the middle of its floor at world (14, -182, -30).
- **Bears it:** A street on the river's bed. The crank hall's roof is its north end.
- **Next to it:** north in the west slope; south treadles.crankhall, in the west slope; east dye.tidemark 12 m off, in the west slope; west treadles.lamproom, in the west slope; above thrums.stair 60 m off; below treadles.chapel 14 m off, in the ground.

#### treadles.climb, The Treaders' Climb

Box 20 x 216 x 20, the middle of its floor at world (72, -228, -56).
- **Bears it:** A tread-wheel shaft of planks up the back of the pit to the town. The east rail crosses it 12 m from the top, and its cage is bolted there.
- **In it:** the east rail, x -10..-6, y 196..204, z -10..10; goes on north, south, west.
- **Next to it:** north the cliff 146 m off; south thrums.jawrun, dye.tidemark 10 m off; east the east bank 52 m off; west treadles.foot; above creel.lowracks 4 m off; below in the ground.

#### treadles.underbeam, Under the Beam

Box 48 x 36 x 28, the middle of its floor at world (-74, -176, 142).
- **Bears it:** The floor under the Roll.
- **Next to it:** north roll.galleries, in the west slope; south in the west slope; east the east bank 100 m off; west in the west slope; above roll.presser 8 m off; below in the ground.

### The Cards

Stands on the Creel's tallest uprights (the same 12 m grid) on the clifftop, half in the rock, and is tied to the north wall. What is left of the mill's roof is just over it.

#### cards.ear, The Ear

Box 28 x 48 x 28, the middle of its floor at world (24, 152, -102).
- **Bears it:** A horn of card, screwed to the reading room's roof. Its narrow end is held by the ridge beam's end pier.
- **Next to it:** north cards.yard 30 m off; south harness.cardlock; east cards.canyon; west crown.eaves 10 m off; above crown.field 18 m off; below cards.press.

#### cards.canyon, Pasteboard Canyon

Box 72 x 52 x 40, the middle of its floor at world (74, 120, -126).
- **Bears it:** Cards hung over a rail between the reading gallery and the north wall.
- **Under it, to stand on:** the east rail (x -16..-8, y -152..-144).
- **Next to it:** north cards.copyists 30 m off; south harness.penitents 14 m off; east air; west cards.ear, cards.press 14 m off; above air; below cards.reading, cards.chute.

#### cards.index, The Index

Box 48 x 40 x 48, the middle of its floor at world (22, 98, -170).
- **Bears it:** A drum of drawers on the Creel's tallest uprights, tied to the north wall.
- **Next to it:** north the cliff 16 m off; south cards.canyon, cards.press, cards.blanks 8 m off; east cards.copyists; west cards.holes, cards.misfile; above cards.yard 8 m off; below the ground 255.6 m off.

#### cards.copyists, The Copyists' Dormitory

Box 36 x 12 x 24, the middle of its floor at world (64, 120, -188).
- **Bears it:** Cut into the cliff behind the mill's north wall, on its corbels.
- **Under it, to stand on:** the east rail (x -6..2, y -152..-144).
- **Next to it:** north the cliff 12 m off; south cards.canyon 30 m off; east air; west cards.index; above air; below the ground 267.6 m off.

#### cards.press, The Press

Box 32 x 20 x 52, the middle of its floor at world (8, 132, -120).
- **Bears it:** The press stands on the blanks: solid card.
- **Next to it:** north cards.index, cards.yard; south harness.crownstair 30 m off, harness.moorhead 42 m off; east cards.canyon 14 m off; west cards.lacestair 18 m off; above cards.ear; below cards.blanks, cards.reading 12 m off.

#### cards.holes, The Hall of Holes

Box 48 x 36 x 36, the middle of its floor at world (-26, 94, -158).
- **Bears it:** A gallery on the uprights, beside the drum.
- **Next to it:** north the cliff 32 m off; south cards.lacestair, cards.blanks 2 m off; east cards.index; west air; above cards.misfile; below the ground 252.3 m off.

#### cards.lacestair, The Laced Stair

Box 28 x 72 x 28, the middle of its floor at world (-40, 106, -126).
- **Bears it:** Cards on a chain that hangs from the roof and dips to the holes.
- **Through it:** the chain of cards, 1.6 m wide, from 2, 67.2, -14 to 0, 62, -11. The engine draws it.
- **Through it:** the chain of cards, 1.6 m wide, from 0, 62, -11 to 0, 21, -2. The engine draws it.
- **Through it:** the chain of cards, 1.6 m wide, from 0, 21, -2 to 14, 17.5, 0.8. The engine draws it.
- **Next to it:** north cards.holes, cards.chain; south selvage.mooring 24 m off; east cards.blanks; west air; above cards.stormdoor 16 m off, crown.loft 26 m off; below creel.washing 60 m off.

#### cards.yard, Deckle Yard (open)

Box 44 x 24 x 44, the middle of its floor at world (22, 146, -168).
- **Bears it:** The flat roof of the drum of drawers.
- **Next to it:** north the cliff 250 m off; south cards.canyon, cards.press; east air; west cards.chain 8 m off; above air; below cards.index 8 m off.
- **Seen from it** (from 0, 8, 0): cards.index, the Cards, straight down, 16 m; cards.canyon, the Cards, south-east, level, 27 m; cards.chain, the Cards, west-south-west, 20° up, 30 m; cards.press, the Cards, south-south-west, 18° down, 22 m; cards.ear, the Cards, south, 19° up, 52 m; cards.misfile, the Cards, west, 25° down, 27 m; cards.copyists, the Cards, east-north-east, 26° down, 41 m; cards.lacestair, the Cards, south-west, level, 58 m; cards.holes, the Cards, west-south-west, 25° down, 45 m; cards.reading, the Cards, south, 29° down, 59 m; crown.loft, the Crown, south-west, 37° up, 80 m; the north-west Post south-west, 9° up, 200 m; harness.refectory, the Harness, south, 14° down, 126 m.

#### cards.chain, The Chain Drive

Box 44 x 60 x 28, the middle of its floor at world (-30, 146, -154).
- **Bears it:** The wheel's case. Its axle lies on two trusses of the roof.
- **Through it:** the chain of cards, 1.6 m wide, from 0, 48, 2 to -8, 27.2, 14. The engine draws it.
- **Next to it:** north air; south cards.lacestair; east cards.yard 8 m off; west air; above crown.field 12 m off; below cards.misfile 4 m off, cards.holes 16 m off.

#### cards.misfile, Misfiled

Box 20 x 12 x 20, the middle of its floor at world (-12, 130, -172).
- **Bears it:** A gap between the yard's wall and the chain's, floored by nobody.
- **Next to it:** north the cliff 26 m off; south cards.press 16 m off, cards.blanks 24 m off; east cards.index; west air; above cards.chain 4 m off; below cards.holes.

#### cards.blanks, The Blanks

Box 36 x 28 x 28, the middle of its floor at world (-8, 104, -124).
- **Bears it:** A stack of card thirty metres high, on uprights.
- **Through it:** the chain of cards, 1.6 m wide, from -18, 19.5, -1.2 to -12, 18, 0. The engine draws it.
- **Through it:** the chain of cards, 1.6 m wide, from -12, 18, 0 to 18, 13.9, 4.1. The engine draws it.
- **Next to it:** north cards.holes 2 m off, cards.index 8 m off; south selvage.mooring 22 m off; east cards.reading; west cards.lacestair; above cards.press; below creel.highracks 56 m off, creel.washing 58 m off.

#### cards.reading, The Reading

Box 44 x 28 x 44, the middle of its floor at world (32, 92, -100).
- **Bears it:** The reading gallery's front room, on the shoulders of the high racks.
- **Through it:** the chain of cards, 1.6 m wide, from -22, 25.9, -19.9 to -18, 25.4, -19.4. The engine draws it.
- **Through it:** the chain of cards, 1.6 m wide, from -18, 25.4, -19.4 to 16, 20, -19.4. The engine draws it.
- **Through it:** the chain of cards, 1.6 m wide, from 16, 20, -19.4 to 22, 18.5, -19.4. The engine draws it.
- **Next to it:** north cards.lastcard; south harness.refectory 32 m off, harness.narthex 34 m off, harness.vergers 36 m off; east cards.chute 6 m off, creel.flue 10 m off; west cards.blanks; above cards.canyon, cards.press 12 m off; below creel.highracks 44 m off.

#### cards.lastcard, The Last Card

Box 20 x 20 x 24, the middle of its floor at world (50, 84, -134).
- **Bears it:** A frame on the canyon's end wall, under its rail.
- **Under it, to stand on:** the east rail (x 8..10, y -116..-108).
- **Next to it:** north cards.index; south cards.reading; east cards.chute; west cards.holes 42 m off; above cards.canyon 16 m off; below the ground 242.2 m off.

#### cards.stormdoor, The Storm Door

Box 24 x 24 x 32, the middle of its floor at world (-56, 194, -124).
- **Bears it:** The last landing of the laced stair, in the roof's thickness.
- **Under it, to stand on:** the ridge beam (x 8..12, y -56..-46).
- **Next to it:** north cards.chain; south crown.arch; east crown.loft 2 m off; west air; above air; below cards.lacestair 16 m off.

#### cards.chute, The Waste Chute

Box 32 x 92 x 24, the middle of its floor at world (76, 28, -124).
- **Bears it:** A slide on trestles, from the canyon down the back of the racks.
- **Through it:** the chain of cards, 1.6 m wide, from -16, 81, 4.6 to -8, 79, 4.6. The engine draws it.
- **Under it, to stand on:** the east rail (x -16..-10, y -60..-52).
- **Next to it:** north the cliff 76 m off; south creel.flue 20 m off, creel.windgap 30 m off; east air; west cards.lastcard, cards.reading 6 m off; above cards.canyon; below the ground 179.8 m off.

### The Crown

Is the top of the loom, and what is left of the mill's roof on it: trusses from y 206 to 212 between the north wall and the Posts, slates at 218, and no roof at all in the west (x -114..0, z -110..8). The heads of the four Posts come through the slates to y 228. The cliffs are lower than this.

#### crown.eaves, The Eaves (open)

Box 36 x 36 x 44, the middle of its floor at world (-18, 174, -86).
- **Bears it:** The edge of what is left of the mill's roof: slates on rafters, one side gone. The rafters end in the crown stair's tower.
- **Through it:** the split rafter, bound with rope where it went, 1.24 m thick, from -16.6, 33.1, -22 to -18, 32.4, -14.6. The engine draws it.
- **Next to it:** north crown.loft; south harness.crownstair, crown.gutters; east cards.ear 10 m off; west crown.arch; above crown.field 8 m off; below cards.press 22 m off.
- **Seen from it** (from 0, 8, 0): cards.ear, the Cards, east-north-east, level, 28 m; cards.lacestair, the Cards, north-north-west, 30° down, 28 m; cards.chain, the Cards, north, level, 54 m; cards.press, the Cards, north-east, 48° down, 33 m; harness.cardlock, the Harness, east-south-east, 23° down, 27 m; the ridge beam west-south-west, 53° down, 41 m; cards.stormdoor, the Cards, north-west, 24° up, 37 m; crown.loft, the Crown, north-north-west, 40° up, 32 m; cards.blanks, the Cards, north, 59° down, 56 m; the north-west Post south-west, 11° down, 109 m; harness.court, the Harness, south-east, 16° down, 57 m; the north top beam south, 23° down, 93 m; cards.reading, the Cards, east, 58° down, 68 m; harness.narthex, the Harness, south-east, 50° down, 84 m.

#### crown.loft, The Kite Loft

Box 20 x 12 x 20, the middle of its floor at world (-32, 204, -118).
- **Bears it:** A hut in the roof's thickness, between two trusses.
- **Through it:** the split rafter, bound with rope where it went, 1.24 m thick, from 1, 5, -9.6 to -2.6, 3.1, 10. The engine draws it.
- **Under it, to stand on:** the ridge beam (x -10..-8, y -66..-56).
- **Next to it:** north cards.chain 12 m off; south crown.eaves, crown.arch; east air; west cards.stormdoor 2 m off; above crown.field 2 m off; below cards.lacestair 26 m off.

#### crown.gutters, Gutter Run (open)

Box 40 x 40 x 72, the middle of its floor at world (-50, 184, -28).
- **Bears it:** Copper on rafters across the hole, over the walk, propped on the masts.
- **Through it:** the split rafter, bound with rope where it went, 1.24 m thick, from 7.2, 18.9, -36 to -6, 12, 35.6. The engine draws it.
- **Under it, to stand on:** the north top beam (z 28..36, y -46..-36); the ridge beam (x 2..10, y -46..-36).
- **Next to it:** north crown.eaves, crown.arch; south air; east crown.swordarm 14 m off, harness.crownstair 20 m off, crown.roost 24 m off; west crown.weathercock 4 m off; above air; below crown.walk.
- **Seen from it** (from 0, 8, 0): the north-west Post south-west, 12° down, 45 m; the ridge beam straight down, 44 m; the north top beam south-south-east, 55° down, 53 m; harness.nave, the Harness, east-south-east, 25° down, 100 m; harness.court, the Harness, east, 20° down, 80 m; cards.lacestair, the Cards, north, 22° down, 85 m; crown.cellar, the Crown, south-south-west, 27° up, 44 m; cards.ear, the Cards, north-east, level, 85 m; the south-west Post south-south-west, 14° down, 116 m; cards.press, the Cards, north-north-east, 26° down, 89 m; selvage.town, Selvage, east-south-east, 69° down, 162 m; cards.reading, the Cards, north-east, 40° down, 108 m; cards.chain, the Cards, north-north-east, level, 112 m; harness.narthex, the Harness, east, 53° down, 96 m.

#### crown.walk, The Lightning Walk (open)

Box 28 x 36 x 88, the middle of its floor at world (-44, 148, -20).
- **Bears it:** The ridge beam's own top: you walk on the loom.
- **Under it, to stand on:** the north top beam (z 20..28, y -10..0); the ridge beam (x -4..4, y -10..0).
- **Next to it:** north crown.arch; south reed.armfoot 76 m off; east harness.crownstair 20 m off; west crown.weathercock 16 m off; above crown.gutters; below selvage.mooring 32 m off.
- **Seen from it** (from 0, 8, 0): the ridge beam straight down, 8 m; the north top beam south, 28° down, 22 m; the north-west Post west-south-west, level, 46 m; harness.nave, the Harness, east-south-east, 12° down, 86 m; harness.court, the Harness, east-north-east, level, 72 m; harness.narthex, the Harness, east, 41° down, 65 m; cards.reading, the Cards, north-east, 26° down, 88 m; cards.lacestair, the Cards, north, level, 92 m; cards.ear, the Cards, north-east, 12° up, 88 m; the north-east Post east-south-east, level, 102 m; cards.press, the Cards, north-north-east, 8° down, 83 m; the south-west Post south-south-west, 10° up, 111 m; crown.cellar, the Crown, south-west, 51° up, 67 m; the south top beam south, level, 105 m.

#### crown.arch, The King Post (open)

Box 52 x 56 x 44, the middle of its floor at world (-62, 178, -86).
- **Bears it:** The king post truss at the north edge of the hole, one foot on the north wall, one on the Posts' plate. What is left of the roof hangs from it, and so does the loom.
- **Through it:** the split rafter, bound with rope where it went, 1.24 m thick, from 26, 28.4, -14.6 to 19.2, 24.9, 22. The engine draws it.
- **Under it, to stand on:** the ridge beam (x 14..22, y -40..-30).
- **Next to it:** north cards.stormdoor; south crown.gutters, crown.weathercock; east crown.eaves, crown.field; west air; above air; below selvage.mooring 62 m off.
- **Seen from it** (from 0, 8, 0): cards.stormdoor, the Cards, north-north-east, 31° up, 23 m; cards.lacestair, the Cards, north-north-east, 32° down, 29 m; the ridge beam east-south-east, 63° down, 41 m; cards.chain, the Cards, north-north-east, level, 55 m; cards.ear, the Cards, east-north-east, level, 72 m; the north-west Post south-south-west, 17° down, 88 m; cards.press, the Cards, east-north-east, 32° down, 65 m; crown.loft, the Crown, north-east, 30° up, 35 m; the north top beam south-south-east, 24° down, 94 m; harness.court, the Harness, east-south-east, 15° down, 96 m; harness.nave, the Harness, south-east, 18° down, 134 m; harness.cardlock, the Harness, east, 13° down, 71 m; cards.reading, the Cards, east, 43° down, 98 m; harness.narthex, the Harness, south-east, 41° down, 109 m.

#### crown.weathercock, The Weathercock (open)

Box 36 x 116 x 36, the middle of its floor at world (-92, 178, -46).
- **Bears it:** A mast in the hole, stepped on the west top beam and stayed to the King Post and the north-west Post.
- **Under it, to stand on:** the whip roll (z -2..2, y -123..-119); the sill (z -10..-6, y -206..-198).
- **Next to it:** north crown.arch; south air; east crown.gutters 4 m off; west air; above air; below moth.rootdrop 256 m off.
- **Seen from it** (from 0, 8, 0): the north-west Post south, 10° down, 44 m; the ridge beam east, 42° down, 58 m; cards.lacestair, the Cards, north-north-east, 22° down, 77 m; the north top beam south-east, 34° down, 61 m; selvage.town, Selvage, east-south-east, 59° down, 168 m; cards.stormdoor, the Cards, north-north-east, 14° up, 68 m; harness.nave, the Harness, east-south-east, 18° down, 142 m; cards.ear, the Cards, east-north-east, level, 110 m; harness.court, the Harness, east, 12° down, 121 m; cards.chain, the Cards, north-north-east, level, 103 m; cards.press, the Cards, north-east, 21° down, 105 m; crown.cellar, the Crown, south-south-east, 26° up, 61 m; the Roll south-south-east, 58° down, 265 m; creel.spindles, the Creel, east, 53° down, 142 m.

#### crown.cellar, The Storm Cellar

Box 24 x 12 x 20, the middle of its floor at world (-76, 212, 18).
- **Bears it:** A box under the slates at the hole's south edge, beside the head of the north-west Post.
- **In it:** the north-west Post, x -12..-10, y 0..12, z -10..-8; goes on north, west, above, below. Its numbers start with 470 at y 8, then every 10 m.
- **Under it, to stand on:** the toll beam (z -10..-9, y -240..-232).
- **Next to it:** north crown.gutters; south air; east crown.swordarm 48 m off; west air; above air; below thrums.tollroad 192 m off.

#### crown.field, The Slate Field (open)

Box 56 x 28 x 72, the middle of its floor at world (-8, 218, -110).
- **Bears it:** Slates.
- **Next to it:** north air; south crown.roost; east air; west crown.arch; above air; below crown.loft 2 m off, crown.eaves 8 m off.
- **Seen from it** (from 0, 8, 0): crown.loft, the Crown, west-north-west, 35° down, 17 m; cards.ear, the Cards, east-south-east, 51° down, 32 m; cards.chain, the Cards, north-north-west, 39° down, 36 m; cards.press, the Cards, straight down, 74 m; cards.canyon, the Cards, east-north-east, 42° down, 73 m; cards.lacestair, the Cards, north-west, 64° down, 52 m; harness.court, the Harness, south-east, 33° down, 79 m; cards.index, the Cards, north-north-east, 53° down, 99 m; the ridge beam south-west, 53° down, 85 m; cards.stormdoor, the Cards, west-north-west, 12° down, 37 m; the north-west Post south-west, 24° down, 134 m; the north top beam south, 36° down, 136 m; harness.cardlock, the Harness, south-south-east, 52° down, 58 m; the north-east Post south-south-east, 13° down, 126 m.

#### crown.roost, The Roost (open)

Box 56 x 44 x 56, the middle of its floor at world (22, 216, -46).
- **Bears it:** Slates, over the crown stair's head.
- **Under it, to stand on:** the whip roll (z -2..2, y -161..-157); Selvage's third joist from the west (x -27.2..-24.8, y -236..-232).
- **Next to it:** north crown.field; south crown.swordarm; east air; west crown.gutters 24 m off, crown.arch 30 m off; above air; below harness.crownstair.
- **Seen from it** (from 0, 8, 0): harness.court, the Harness, east, 65° down, 50 m; cards.ear, the Cards, north, 36° down, 49 m; cards.canyon, the Cards, north-east, 38° down, 84 m; the north-east Post south-east, 21° down, 56 m; harness.nave, the Harness, south-south-east, 44° down, 79 m; harness.cardlock, the Harness, north, 62° down, 52 m; the ridge beam west, 50° down, 98 m; cards.lacestair, the Cards, north-west, 35° down, 96 m; cards.chain, the Cards, north-north-west, 21° down, 102 m; the north top beam south-south-west, 55° down, 89 m; the north-west Post west-south-west, 26° down, 117 m; harness.penitents, the Harness, east-north-east, 38° down, 76 m; creel.spindles, the Creel, straight down, 152 m; the south-west Post south-west, 21° down, 168 m.

#### crown.swordarm, The Sword-Arm (open)

Box 28 x 40 x 80, the middle of its floor at world (-2, 212, 22).
- **Bears it:** The arm's pivot: two iron trunnions on trestles that stand on the slates over the trusses.
- **Under it, to stand on:** the north top beam (z -22..-14, y -74..-64); Selvage's second joist from the west (x -11.2..-8.8, y -232..-228).
- **Next to it:** north crown.roost; south air; east air; west crown.gutters 14 m off; above air; below selvage.town 178 m off.
- **Seen from it** (from 0, 8, 0): harness.nave, the Harness, east, 52° down, 78 m; harness.court, the Harness, north-east, 36° down, 72 m; the north-east Post east-north-east, 20° down, 59 m; the ridge beam west-north-west, 61° down, 81 m; the north top beam straight down, 74 m; the south-east Post south-east, 19° down, 84 m; the south top beam south, 49° down, 95 m; the south-west Post south-west, 23° down, 103 m; the north-west Post west-north-west, 26° down, 86 m; cards.lacestair, the Cards, north-north-west, 26° down, 145 m; selvage.town, Selvage, straight down, 186 m; the Roll south-south-west, 69° down, 276 m; crown.cellar, the Crown, west, level, 62 m; harness.narthex, the Harness, north-north-east, 64° down, 113 m.

### The Roll

Turns on a beam between the two south Posts, in iron cheeks: middle at y -102, z 116, half as wide as it is thick, 51 m to the outside.

#### roll.outer, The Outside of It

Box 64 x 32 x 24, the middle of its floor at world (-108, -130, 88).
- **Bears it:** The sheet that was on its way to the linen store, still pinned to the shelves at its west end and to the Roll at its east. The south-west Post stands between its two layers.
- **In it:** the south-west Post, x 10..22, y 0..32, z -6..6; goes on above, below. Its numbers start with 130 at y 10, then every 10 m.
- **Next to it:** north moth.firstfold 16 m off; south roll.presser 4 m off, roll.before 12 m off; east roll.rubbings; west moth.hole, the west slope 14 m off; above air; below the ground 9.8 m off.

#### roll.galleries, Bristletail Galleries

Box 60 x 28 x 28, the middle of its floor at world (-54, -146, 114).
- **Bears it:** In the outermost turns, at the bottom, where the weight is.
- **Next to it:** north treadles.drygallery 60 m off; south treadles.underbeam; east the east bank 120 m off; west roll.presser; above roll.rubbings 2 m off, roll.before 4 m off; below treadles.right 24 m off, the ground 13.2 m off.

#### roll.rubbings, The Long Dance

Box 40 x 20 x 44, the middle of its floor at world (-56, -116, 90).
- **Bears it:** Between two turns, on the north side.
- **Next to it:** north thrums.weights 16 m off, treadles.drygallery 28 m off; south roll.before; east roll.stairs 16 m off; west roll.outer, roll.presser 8 m off; above roll.names 6 m off; below roll.galleries 2 m off.

#### roll.before, Selvage, Before

Box 72 x 36 x 48, the middle of its floor at world (-48, -114, 136).
- **Bears it:** Between two turns, on the south side.
- **Next to it:** north roll.rubbings, roll.names, roll.stairs 12 m off; south air; east roll.core 12 m off; west roll.presser; above reed.dents 162 m off; below roll.galleries 4 m off.

#### roll.names, The Selvedge List

Box 44 x 20 x 24, the middle of its floor at world (-42, -90, 100).
- **Bears it:** The end of the Roll, seen edge-on: every turn's selvedge.
- **Next to it:** north thrums.weights 36 m off; south roll.before; east roll.office, roll.stairs; west the west slope 148 m off; above reed.rowend 108 m off; below roll.rubbings 6 m off.

#### roll.office, Mr Snell's Office

Box 20 x 12 x 20, the middle of its floor at world (-10, -76, 110).
- **Bears it:** A hollow near the beam, where the winding was careless.
- **Next to it:** north roll.stairs; south air; east roll.core; west roll.names; above reed.rowend 102 m off; below roll.before 2 m off.

#### roll.presser, The Pressing Room

Box 28 x 24 x 48, the middle of its floor at world (-98, -132, 128).
- **Bears it:** The pressing rollers, on an iron frame bolted to the south-west Post and the west rail's hangers.
- **Next to it:** north roll.outer 4 m off; south the Downs 342 m off; east roll.galleries, roll.before; west the west slope 34 m off; above air; below treadles.underbeam 8 m off, the ground 13.4 m off.

#### roll.core, The Core

Box 32 x 28 x 32, the middle of its floor at world (16, -92, 108).
- **Bears it:** On the beam itself.
- **Next to it:** north thrums.longdrop 4 m off; south air; east drifts.mill 162 m off; west roll.office, roll.stairs, roll.before 12 m off; above reed.shed 84 m off; below the ground 67.4 m off.

#### roll.stairs, The Back Stairs

Box 20 x 88 x 28, the middle of its floor at world (-10, -98, 86).
- **Bears it:** A carpeted stair up the end of the Roll, hung from the south girt, which crosses it near the top; the last steps are Selvage's first three joists.
- **In it:** the south girt, x -10..10, y 70..78, z -2..6; goes on east, west.
- **In it:** Selvage's third joist from the west, x 4.8..7.2, y 78..82, z -14..2; goes on north.
- **In it:** Selvage's second joist from the west, x -3.2..-0.8, y 78..82, z -14..2; goes on north.
- **In it:** Selvage's first joist from the west, x -10..-8.8, y 78..82, z -14..2; goes on north, west.
- **Next to it:** north thrums.ropewalk 20 m off, thrums.westfray 28 m off; south roll.office, roll.before 12 m off; east thrums.longdrop, roll.core; west roll.names; above reed.rowend 48 m off; below treadles.crankhall 64 m off, treadles.right 72 m off, treadles.eelrace 76 m off, the ground 61.2 m off.

### The Reed

Hangs from the Crown on two sword arms, 6 m wide, that come through the slates at z 66 and end in the comb at z 141.

#### reed.armfoot, Foot of the Arm (open)

Box 32 x 36 x 32, the middle of its floor at world (-30, 124, 116).
- **Bears it:** The elbow of the west sword arm.
- **Next to it:** north crown.walk 76 m off; south reed.dents; east air; west air; above air; below reed.rowend 38 m off.
- **Seen from it** (from 0, 8, 0): the south top beam north, 22° up, 25 m; the south-west Post west-north-west, level, 60 m; the south-east Post east-north-east, level, 89 m; the Roll straight down, 183 m; harness.nave, the Harness, north-east, level, 84 m; selvage.town, Selvage, north-north-east, 47° down, 124 m; the north-west Post north-north-west, 19° down, 120 m; the breast beam south, 60° down, 160 m; the north top beam north, level, 108 m; the west rail north-west, 64° down, 167 m; thrums.gallery, the Thrums, north-east, 45° down, 156 m; harness.narthex, the Harness, north-north-east, 12° down, 135 m; the north-east Post north-east, 16° down, 141 m; creel.spindles, the Creel, north-north-east, 24° down, 172 m.

#### reed.dents, The Dents (open)

Box 60 x 64 x 36, the middle of its floor at world (-22, 84, 150).
- **Bears it:** The comb, west half. It hangs from the arms.
- **Next to it:** north reed.armfoot; south air; east reed.batten; west air; above air; below reed.hook 32 m off.
- **Seen from it** (from 0, 8, 0): the south-west Post north-west, level, 85 m; the Roll straight down, 143 m; the south-east Post north-east, level, 96 m; the south top beam north, 39° up, 74 m; the breast beam south, 65° down, 109 m; selvage.town, Selvage, north, 30° down, 121 m; harness.nave, the Harness, north-east, 15° up, 102 m; the north-west Post north-north-west, level, 155 m; the west rail north-west, 55° down, 134 m; thrums.gallery, the Thrums, north-north-east, 32° down, 148 m; the south girt north, 62° down, 127 m; the east rail east-north-east, 53° down, 142 m; the north-east Post north-north-east, 9° down, 161 m; the north top beam north, 19° up, 150 m.

#### reed.batten, The Batten (open)

Box 72 x 56 x 40, the middle of its floor at world (44, 56, 134).
- **Bears it:** The beam under the comb, east half, between the two arms' ends.
- **Under it, to stand on:** the east rail (x 14..22, y -88..-80).
- **Next to it:** north harness.gallery 30 m off; south air; east air; west reed.dents; above air; below reed.shed 8 m off, reed.fell 18 m off.
- **Seen from it** (from 0, 8, 0): the south-east Post north-north-east, level, 42 m; the Roll west, 58° down, 124 m; the breast beam south-south-west, 47° down, 93 m; selvage.town, Selvage, north-north-west, 23° down, 98 m; harness.nave, the Harness, north, 37° up, 75 m; the south-west Post west-north-west, level, 137 m; the south top beam north-west, 54° up, 86 m; thrums.gallery, the Thrums, north, 31° down, 108 m; the east rail straight down, 89 m; the north-west Post north-west, level, 180 m; roll.stairs, the Roll, north-west, 51° down, 95 m; the north-east Post north, 9° down, 125 m; the south girt north-west, 57° down, 94 m; harness.choir, the Harness, north-east, 22° up, 93 m.

#### reed.rowend, The End of the Row (open)

Box 72 x 48 x 32, the middle of its floor at world (-22, 38, 98).
- **Bears it:** The last heddles: rags of the row, hung from the south top beam.
- **Under it, to stand on:** Selvage's first joist from the west (x 0.8..3.2, y -58..-54); Selvage's second joist from the west (x 8.8..11.2, y -58..-54).
- **Next to it:** north creel.spindles 124 m off, selvage.mooring 134 m off; south reed.hook 12 m off; east reed.shed; west the west slope 378 m off; above reed.armfoot 38 m off; below roll.stairs 48 m off.
- **Seen from it** (from 0, 8, 0): the Roll south-west, 73° down, 97 m; selvage.town, Selvage, north-north-east, 24° down, 55 m; the south-west Post west, level, 64 m; harness.nave, the Harness, north-east, 39° up, 94 m; the south-east Post east, level, 78 m; the breast beam south, 31° down, 109 m; the north-west Post north-west, level, 109 m; roll.stairs, the Roll, north-east, 74° down, 56 m; the west rail west, 46° down, 96 m; the south girt straight down, 66 m; selvage.cellar, Selvage, north-north-east, 51° down, 59 m; thrums.gallery, the Thrums, north-east, 24° down, 87 m; the south top beam straight up, 92 m; the east rail east, 41° down, 107 m.

#### reed.shed, The Shed (open)

Box 52 x 28 x 48, the middle of its floor at world (40, 20, 100).
- **Bears it:** The air between the two sheets of the Warp. What you stand on is thread, tight from the heddles to the last row. The south-east Post is at its north-east corner.
- **In it:** the south-east Post, x 16..26, y 0..28, z -18..-6; goes on east, above, below. Its numbers start with 280 at y 10, then every 10 m.
- **Under it, to stand on:** Selvage's sixth joist from the west (x -21.2..-18.8, y -40..-36); the south girt (z -16..-8, y -48..-40).
- **Next to it:** north selvage.berth; south reed.fell; east the east bank 280 m off; west reed.rowend; above reed.batten 8 m off; below thrums.longdrop 78 m off, roll.core 84 m off.
- **Seen from it** (from 0, 8, 0): the south-east Post east-north-east, level, 17 m; selvage.town, Selvage, north-north-west, 12° down, 58 m; thrums.gallery, the Thrums, north-north-east, 22° down, 65 m; the Roll west-south-west, 49° down, 90 m; the east rail east-south-east, 67° down, 55 m; harness.nave, the Harness, north-north-east, 55° up, 85 m; the breast beam south-south-west, 23° down, 99 m; the south girt north-west, 70° down, 49 m; roll.stairs, the Roll, west-north-west, 45° down, 55 m; thrums.ropewalk, the Thrums, north-north-west, 47° down, 69 m; selvage.cellar, Selvage, north-west, 35° down, 51 m; the north-east Post north-north-east, level, 91 m; the south-west Post west, 9° up, 126 m; roll.core, the Roll, straight down, 92 m.

#### reed.fell, The Fell (open)

Box 40 x 40 x 72, the middle of its floor at world (34, -2, 160).
- **Bears it:** The cloth, just made, tight over the breast beam.
- **Under it, to stand on:** the breast beam (z 32..36, y -22..-6).
- **Next to it:** north reed.shed; south air; east the east bank 278 m off; west reed.hook; above reed.batten 18 m off; below the ground 157.1 m off.
- **Seen from it** (from 0, 8, 0): the breast beam south-south-west, 29° down, 35 m; the Roll west-north-west, 47° down, 68 m; the east rail east-north-east, 50° down, 39 m; the south-east Post north-north-east, level, 70 m; roll.stairs, the Roll, north-north-west, 24° down, 72 m; roll.core, the Roll, north-north-west, 56° down, 79 m; selvage.town, Selvage, north-north-west, level, 117 m; the south-west Post west-north-west, 16° up, 137 m; the south girt north-north-west, 22° down, 73 m; thrums.longdrop, the Thrums, north, 40° down, 97 m; thrums.gallery, the Thrums, north, level, 124 m; harness.nave, the Harness, north, 45° up, 134 m; the north-east Post north, level, 154 m; the north-west Post north-west, 16° up, 193 m.

#### reed.hook, The Last Row (open)

Box 32 x 32 x 32, the middle of its floor at world (-2, 20, 142).
- **Bears it:** The last row, in the bend of the shears.
- **Next to it:** north reed.rowend 12 m off; south air; east reed.fell; west the west slope 310 m off; above reed.batten 4 m off; below roll.before 98 m off.
- **Seen from it** (from 0, 8, 0): the Roll west-north-west, 65° down, 79 m; the breast beam south, 37° down, 62 m; the south-east Post north-east, level, 75 m; the south-west Post west-north-west, 9° up, 97 m; selvage.town, Selvage, north, 8° down, 98 m; roll.stairs, the Roll, north, 44° down, 57 m; the east rail east, 41° down, 80 m; the south girt north, 44° down, 70 m; harness.nave, the Harness, north-north-east, 40° up, 116 m; thrums.gallery, the Thrums, north-north-east, 14° down, 112 m; the west rail west-north-west, 31° down, 101 m; the north-west Post north-north-west, 10° up, 157 m; roll.core, the Roll, north-north-east, 69° down, 94 m; the south top beam north, 65° up, 121 m.
