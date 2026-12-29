# The Treadles: handover

## What this is
The drowned region (16 rooms; water is matter; the stitch `plumb` lets the hero walk the bed; `#treadler` drops the water).
Plan `src/prototypes/underloom/world/plan/treadles.ts`; code `world/regions/treadles/*`; check `tools/underloom/checks/treadles.js`; hand-written ways `tools/underloom/ways/treadles.js`.

## Where it stands
- 29 Dec, two rooms for review. Door and landing notes for both waters are at the top of [the score](../score/treadles.md). The only shapes changed are Low Road and First Sump. The houses opt into `washed` in the region kit. Number 4 and the way in are in `gardens.ts`. The Sump keeps its half step and the breach. Neither the levels nor the doors changed. Flooded Low Road is a test view only. The street one can visit at both heights in ordinary play is in the Dry Gallery.
- Walked 29 Dec. All four ways through the Sump at each height and both ways across Low Road at the ebb went through. Took the spool from all three starts with Plumb alone, the seed and page from the Hall with just the ebb. Both rooms clear in `loose --in`. The wider check still finds one loose piece in the shared view at (−44.8, 22.6, −61.8).
- 27 Dec: every door and find that asks for a stitch, tried with each of its alternatives alone (`checks/needs.js`, 84 ways): all go. With jumps 0.3 m lower the same, but for five that were tried again one by one after their scripts were mended. Loose still, by `loose.mjs`: the sluice sheet in the Eel Race, lamps on strings that end short of the wall in Crank Hall and both Treadles, the boat and three shelves Under the Beam.
All rooms furnished; `room.mjs treadles` has nothing wrong. Walked with the real hero on 25 Dec (check parts, the part name in brackets):
- goes: in by the hole in the Weights and home by the stairs (`hole`, 12 s); bell, first sump, crank hall, eel race and back (`stairs`, 88 s); eel race to pike pool (first leg of `kelp`).
- goes, 26 Dec: `ladder`, `catch`, `over` (only the dash: over the broken rail, roof, window, Windlass, Lamp Room, Diving Bell and home, 72 s) and `overlow` (the same after `#treadler`, 79 s).
- goes, 26 Dec: `stairs`, `dry`, `low`, and every door to every other in the Windlass, Lamp Room, Diving Bell and First Sump, water high and low. `dry` used to wait for ever when it was started from the gallery: a hero put down in a room that had gone out of date stopped it from being made again. That was the game's (world/stream.ts), not the harness's, and is mended.
- goes, 26 and 27 Dec, for the first time: `left` and `right` (both events with the real hero), `sluice`, `rightway`, `chapel`, `back`, `home`, `hall`, `ladder`, `catch`, `over`, `kelp`. `roll` goes as far as Under the Beam: `ro-treadles` wants `unpick`, which that part doesn't give it. And every door to every other in Crank Hall, both Treadles, the Chapel and the Foot, water high and low (`through.js`, `knows=running%2Bplumb`: without the soles one only floats).
- A way called `>door` must not end in `d.walk('door')`: it finds itself again, for ever, and the page dies without a word when its memory is full.
- Put down at the bottom of the full Windlass, one floats and rides it down at 1.9 m/s (it was 5). Nobody is hurt. From the Lamp Room and the bell it is dry before one is in.
- After `#treadler` nobody could get from the Right Treadle's water up to tr-17, 5.4 m above it. There are three stones in the corner now.
- The vent's steps in the Right Treadle had a two-metre gap in them; they touch now.
- goes: `bell` (ride down in the bell with a ladder, then to the crank hall, 37 s); the check now walks into the bell by named points.
- goes, 27 Dec, after the last rooms were remade: `kelp`, `root`, `home`, `low`, `back`, `left`, `right`; every door to every other in Pike Pool, Kelp, Crank Hall, both Treadles, Low Road, Under the Beam (with `unpick`) and the Foot.
- 27 Dec: First Sump and Crank Hall are joined by a breach (`breach.ts`, tr-5, 8 x 10 m). Both rooms build their half with it. Where the courses end in the thick of the wall is in `THICK_`, and is the same for both; where they end on its face is each room's own, at the joints the texture has (`SHEET` in breach.ts repeats the courses of `quaystone`: change one, change the other). For that both rooms' walls are laid at 4 m to the sheet (`LAID`). The plan's `outline` now only says that it has no blind to let down. The underside opens towards both rooms: whoever floats up under it is carried out without a key in some 20 s, and with one at once. One lamp in the middle of it is in both rooms, or the two rooms' light would meet in a line on the sill. `stairs`, `dry`, `low`, `bell`, `hall`, `root` go.
- The Climb: down goes, and up by the real door (`home`). `through.js` can't go up in it: it puts the hero down at the bottom while the lift stands at the second ledge, and the driver doesn't call it.
- Right Treadle after `#treadler`: a floating hat used to catch on the ribs and rims under the lifted lid. They are only to look at now, and a smooth clip as low as the ribs is what it touches.
- **A change of the water while one is in the region** left rooms in their old shape: everything joined by open arches is awake at once, and only sleeping rooms were ever made again. `renew()` in world/stream.ts makes them again one at a time, nearest first, unless the hero stands in one or close at its open door. Walked by both pedals, and after a fight really won, without loading again: by tr-14 up the Climb to the Undercroft, by tr-13 through the Chapel, Crank Hall and Low Road to the Lamp Room. The room one stands in changes by its own animation only; the Foot is made again when one is two rooms off.
- Windlass: by reading, nobody can be stranded (every water stop is 1 m under a landing with its own wheel; entering from below snaps the water down). Not played at every level, or after dying.
- Moved: the cushion's mark in street.ts `foot` was inside the Treadler's skirt (unreachable); now at -8, 0.3, -12. boss-a measured tr-14 reachable after `#treadler`.
- Not walked by a person: any of it below the First Sump.
- Old Pike (`bosses/pike-body.ts`): the water takes most colours away, so he parts from it by light and dark, a pale head of bone and a nearly black body. The one loud thing is the red inside his mouth, and that is where to strike. Where there is no room under his chin (`floor`) the upper jaw goes up by that much more; it used to go down into the ground. In his murk (`hid`) one reads him by what mist doesn't dim: an eye in front, a weaker pale light through both gills, a string of air left behind him. Red is the mouth, where to strike; the gills turn red only for a warning. Before the drop he blows his bubbles down to where he will land. All of it grows with the distance and with the warning (`tells`). Walked with the lead soles only: 31 s from tr-11 down to him, 24 s from tr-12.

## Remaking the rooms
Order and a verdict for each room: ../score/treadles.md. Done: Dry Gallery (`gallery.ts`), Windlass (`well.ts`), Lamp Room and Diving Bell (`shore.ts`, and the bell itself in `things.ts`), First Sump (`sump.ts`). Then Crank Hall, both Treadles, Chapel, the Foot (`deep.ts`, `street.ts`, moving parts in `things.ts`). Then Low Road and the Climb (`street.ts`), Under the Beam, Tangle Kelp and the Pike Pool's two ends (`pools.ts`). Left as they were: Eel Race, the middle of the Pike Pool.

- Under water the picture takes two thirds of its colour from the water's own (`look/post.ts`), so a room's depth of light is mostly the colour given to `flood` or `pool`: GREEN in well.ts, INK in things.ts, NIGHT in sump.ts, the rest in HUE in bed.ts. The darker that is, the more the lamps count.

- In `things.ts`: `glance` turns the view of whoever really comes in at a door (a hero put down by a script doesn't get it: go through the door), `watch` does the same on a lift, `beams` hangs a shaft of light at every mark of a name. A mark near a ceiling makes `room.mjs` say that one can see out: put it a few metres down and use `up`.
- A water can say how clear it is: `clear` on a `Flood` (0 to 1; bed.ts, handed to `Zone.clear` in game/solids.ts). In clear water what is near keeps its own colours. The Foot has 0.85, the Eel Race 0.6, the rest none. The Foot's palette also has `grade: 0.5` and a nearly neutral ambient, or the hero's bell and coat go teal: the distance gets its colour from the fog alone. It is the water the camera is in that counts, not the hero's.
- The grade in `look/post.ts` pulls whatever is close to a room's fog in hue all the way into it. A pale thing lit only by teal goes teal: give it a warm lamp, a warm tint, or a little glow.
- The Treadler's head and hands are in `bosses/treadler-head.ts`, modelled in `Clay` (`bosses/clay.ts`, for anybody's; how to use it is at its top): curved sheets whose neighbours share their points, with their own normals, cast as one mesh for each sort of cloth. They are written as generators and `woman()` waits for `ring.breath()` between rows, because all of her is made while the hero walks up to two rooms away: 103 ms in one piece before, now none over 9 ms. Anything added to her has to go the same way. `breath()` only answers while the room is being made: a second bout, if she ever gets one, has to do without.
- Falling water (`ebb` in things.ts) stops 0.035 over the floor. At the floor's own height it flickered after the real fight.
- What a room keeps when the water is gone: `sheen` in bed.ts lays a skin of water on a floor; `sole` and `wool` are in town.ts.
- A scripted hero with the lead off goes up to the surface and can't be sent to a depth: `adrift` and `heavy` in ways/treadles.js.
- The way over the roof is meant (pseudoregalia.md). The plan says `ladder|catch|running` for tr-1 since 26 December: a scripted hero up to 0.7 m off at every jump got in 20 times of 20, up to 1.5 m off 14 of 20.
- The second ring hangs at 17.6, 23.2, -7.5. At 25.2 it threw one on to the roof.
- The vault stands away from the room's box, so `anatomy/holes.mjs` takes the slack above it for windows. The gallery's lines in `vistas/holes.ts` are put in by hand: keep them when you run it.
- The spawn a link to tr-hole uses stands beside the hole, between the two rooms, and can't get to it. It was so before. Falling through from the Weights is fine.

## How to work on it
- `node tools/underloom/walk-node.mjs --room treadles.drygallery --script tools/underloom/checks/treadles.js --query part=hole` — the whole game in Node, no browser queue; `hole` takes 60 s, long parts several minutes. Prints only when a part ends.
- `node tools/underloom/shot.mjs ... --query "part=hole,ladder,catch" --visits 3` — the browser; the queue added 3 to 10 minutes per run on the shared machine.
- `node tools/underloom/room.mjs treadles --brief` (seconds), `plan.mjs`.

## Learnt the hard way
- To see a room after `#treadler`, start `shot.mjs` in another region's room: one already built keeps its water.
- Ring marks are in gallery.ts; `furnish()` in things.ts makes the rings. A new room needs `furnish` or `wet` in index.ts.
- `fold()` from ways/thrums.js can return with the hero on the wrong wall, then let go; it is not enough where the top is uneven.
- `drive.js` finds no floor on a moving thing (the bell): walk it by points.
- Shapes are built in a worker and must be deterministic; water that moves is made in the live half.

## Against the bar
See the table in ../score/treadles.md, from pictures at every door on 26 December.
