# Handover: Selvage (`selvage`: town, undercroft, berth, mooring, cellar)

## What this is
The hub town on a stopped shuttle and the four rooms round it; all roads meet here, so every door must work at any time.
Files: `world/regions/selvage/` (`town.ts`, `town.live.ts`, `changes.ts`, `changes.live.ts`, `ways.ts`, `mooring.ts`, `rooms.live.ts`, `habits.ts`), older town art in `areas/selvage/`,
walker hints `tools/underloom/ways/selvage.js`, check `tools/underloom/checks/selvage.js`. (Paths under `src/prototypes/underloom/` unless they begin with `tools/`.)

## Where it stands
through.js `rooms=selvage&knows=running+catch&events=arrived` (last session):
- town (26 Dec): every door to every other, nothing failed, with `running+catch`. The way up to se-mooring is Quillon's stair, the balcony, the pale buttons, the thimble, the belt, the seat in the heddle, then
  three rings with a board to come down on after each of the first two; `ways/selvage.js` walks it in about 35 s. With `ladder` instead of `catch` not tried.
- The town's idea: leaning, mended cottages on a ship, and a red line of flags strung from the gate to Oakum's kettle (`LINE` in `areas/selvage/streets.ts`). Red is only for that. Every wire ends on something; keep it so.
- Things people handle there are 0.8 of what the calls say (`HAND` in `areas/selvage/kit.ts`). Houses and doors aren't.
- Oakum's red sail has to stay higher than 3.2 m over the street, or the walker takes it for a step.
- undercroft (27 Dec, three rafts): every door to every other, and the rope from the hatch to the eye and into the net with the real hero. Blue is the winch's line and nothing else, on both sides of the hatch. What is left to do there is in `docs/underloom/score/selvage.md`.
- berth and cellar (27 Dec, both made anew): all walk. The shuttle comes and carries one to the Fringe: `checks/selvage.js part=shuttle`, from any room. It used to fail from the town. A player could always ride it: the Berth is made anew when nobody has it in sight, and when the Treadler lifts her tail one is a long way off. Only the check raised the flag right beside a Berth that was standing. It now begins at her foot and walks in through the town. The shape of the Berth asks for `#treadler` as well (the signal, the dead lamp).
- mooring (27 Dec, second making, `landing.ts` and `mooring.ts`): one thing used seven times, a round landing on ribs from an iron collar on the still heddle. Where there is a door a gangway goes to it, and its joists hang from two hawsers. Pink is an arm with a ring and nothing else. se-mooring > ha-moor 32 s by the rings, 31 s between the staves; down by jumping off the north-west side, 88 m of nothing on to the big landing; down by the small landings is fifteen leaps (`checks/selvage.js` part `down`).
- the window in the slates (`cr-behind`, `foot()` in `mooring.ts`, the sash in `rooms.live.ts`): it stays a `drop` in the plan, which is one way already. A `latch` would open by itself as one comes near, would hang a reed blind under the glass, and can't yield to skill, so the Dowager would have to be fought. Shut, one can walk on the glass; the brass handle opens it for good (`r.get('window')`), not while one stands on it. One comes down in the Run at (4, 16, 6), 44 m, 2 s without the bell, unhurt. Its coaming is waist high and the landing has a breast of boards where the two all but touch: anybody in the air takes hold of an edge by itself, so running off the coping there one was over the coaming and in without having meant to. Now it takes two jumps. In the Run the day comes down from it (a `shaft` in `creel/index.ts`).
- Washing Day seen from up there has a roof (`lid` in `world/vistas/regions.ts`, put away for whoever is in it), and the uprights that go on over it to the Cards are tied like a trestle (`standing`).
- the wool lift (`woollift.ts`, 27 Dec): the ropes and their far end are `ropeway` in `world/vistas/regions.ts`; they pass 1 m under the Gallery's floor. The canvas is laced till `#carder`, rolled up after (`rooms.live.ts`); the crossed gates behind it stay shut, and are what one bumps into.
- the Mooring's two doors (`moorgate.ts`, 27 Dec, rough): below, the gallows gate; above, the frame round the Mooring Head's plaster. That plaster is drawn by `world/vistas` (`stand.ts`, `harness.moorhead`), 4 m high and half a metre in from the edge: if it moves, `stageEdge` must follow.
- The shuttle's posts are in `regions/selvage/stop.ts`: `shuttleStop(r, post, landing, yaw)` first thing in the `live` of `thrums.fringe`, `creel.counting`, `dye.mixing`, `moth.moonroom` and `harness.moorhead`, and it makes the place `shuttle` one gets off at. It has to come before the first `await` (a room's own `game.area` is only its own while it is being made). Whoever reshapes one of those rooms moves the two points along. Check: `checks/selvage.js` part `back` rides to all five and rings back from each.
- Every door and thing once with each stitch the plan promises and no other (`checks/needs.js`, 27 December): all go. `se-spool-kettle` hung over the eyelet, 24 m above the steam that should carry one; it rides on top of that steam now, and the steam one sees goes up as high as it carries. Up the mooring with `ladder` alone: the fold between the two bones under the ledge, from the sail.
- In the queries of `through.js` events are separated by commas (`events=arrived,treadler,dyer`). With `+` between them it is one event that nobody has heard of, and nothing says so: that is how `dye.mixing` came to "know no way to dy-18". It walks all thirty pairs once `#dyer` has happened.
- The flood after `#treadler` (`wash()`, `froth()`, `floating()` in `changes.live.ts`) is `waterSheet` with a light of its own: `water()` would have asked how light it is in the middle of the room, and that is under a roof. Its geometry has to have normals, or it is a second shader, built in the middle of the game. The froth measures the town once, 0.17 s, and only while it is wet. It goes down once Pim is home and one stands within 15 m of the drain, not already under the gate. In Firefox it looks as in Chromium. To see the flood in a script, start in another room and raise `#arrived` and `#treadler` before the town is built.
- People are solid (`solid: [r, h]` in `people/bodies.ts`), and nobody is spoken to through a wall. The talk camera picks its place out of a few (`SEATS`). Oakum from behind is a stove, and stays one.
- Where a corner is too narrow for the camera (`through.js` doesn't look at that), fill it with something. The kit's porches are steep so that nobody stays up there.
- Not run: `running` alone in the town.
- Habits (seen working, hits applied by script): knocking the west stave at the foot of the mooring drops a button from the top; knocking the port in the undercroft gets food; the berth queue comes out when you stand still. The blind on the town wall was already in; not re-tested.
- Madder stands clear of the crate and talks (pictured and tried, with `#dyer`). The extra hat over Farthing is removed.
- `room.mjs selvage` "wrong: no texture called sv-*" is false: the textures are made in `areas/selvage/paint.ts`, which the tool does not load.
- `room.mjs` "look at": town takes 1.1 to 1.6 s to make (it was 2.6). What cost was not the lamps but the rays each corner sends out, half a million of them; `game/feeler.ts` casts them now; open ground gaps and see-through-ground notes in town, undercroft, berth, mooring, unexamined.

## What I was in the middle of
The judge's list, `docs/underloom/score/selvage-verdict.md`: all twelve are done or found to be none (the tenth). Nobody but me has judged the light, the gate's five moments, the buttons and the kitchen's back.

## How to work on it
    node tools/underloom/room.mjs selvage --brief
    node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/through.js --query "rooms=selvage&knows=running+catch&events=arrived&budget=420"   # ~4 min
    node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/selvage.js --query "part=arrive,pump"

## Learnt the hard way
- Light and colour (`selvageSun` in `world/regions/selvage/palette.ts`, `wash` and `shutter` in `areas/selvage/streets.ts` and `rim.ts`) are one commit, 2fee2f0; the vistas were made again after it, 0e963c3. To take the one back, take both. The grade (`look/post.ts`) pulls everything near the fog's hue towards it: with a warm fog the whole town was one brown, whatever the walls were painted. That is why the fog is cool.
- The town's triangles: `room.mjs` measures it as it is at first and at every later stage of the story, and both have to stay under 60,000, with 16 draws of 16. About 900 faces that nobody can see are there, solid, and not drawn: their names are in `world/regions/selvage/unseen.ts`, found by `node tools/underloom/anatomy/unseen.mjs selvage.town` from every place where one can stand, the Toll Road and the Mooring among them (the exact call stands at the head of the list). A wall that has been moved is simply drawn again. Whoever takes something away that hid a wall must run it again, or there is a hole. In the dream nothing is left out. A cloth that isn't `double` is a seventeenth draw. `stood()` in `kit.ts` is a lathe without the underside.
- Under the drop from the Crown (kr-fall, x 2.3, z 24) the air has to stay free. Madder's green sail lay right there, and a sail throws: who held on to nothing never came down. It covers the east half of the street now.
- With the screens hidden (`shot.mjs` without `--hud`) the hero's keys don't move a talk on. A script has to click, as `thimble` in `checks/selvage.js` does, or whatever comes next is "held by a talk".
- With one's back to a flat wall and the picture turned into it by hand, the camera is about half a metre off and the hero is out of it: at any plain house front. In the oven's house nobody can get that close to a wall any more: flour, logs and ash lie there, steeper than one can stand on. What is left is the closed door's leaf (1.6, 0, 47.7), for a third of a second when one walks round it.
- `trim` on a coat means nobody bumps into it (`solid: false`). Firewood made of it was walked into, and that was how the hero got into the oven's corner. A heap wants a steep clip under it: `heap()` in `ways.ts`.
- Lamps beside one another: one throws the light, the others get `lone: false` and only glow. Wire, brackets and cord take `drawn()` in `kit.ts`: their light is painted on.
- The berth from afar (`world/vistas/stand.ts`) is still the old one; `far.mjs selvage.berth` makes it again.
- Town room space = old area space; its world origin is 0, -14, -4.
- `sway` moves a point by its v squared. A quad with `sway` and no uv of its own gets metres for v and flies about the whole room: this happened to every line of washing in the undercroft and at the mooring.
- People load late and only when the story says (Madder needs `#dyer`): wait in real time for them in scripts.
- `shot.mjs --views` with several cameras crashes (`unlinkSync` not imported); the numbered PNGs are still written.

## Against the bar (docs/underloom/bar.md)
Worst first, from a few views only: nobody new has yet been watched finding the climb out of town; town is slow to make; in the Madder corner a crate, a signpost and an awning crowd the street view; the rest I did not look at.
