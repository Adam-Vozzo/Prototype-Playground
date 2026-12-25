# Animals of the air and the water's edge (was: fauna-c)

## What this is
Eight species: Shears, Moth, Chorister, Scald, Kermes, Glim, Kite, Filament. Each is six files:
`src/prototypes/underloom/fauna/<species>.ts` (brain), `fauna/rigs/<species>.ts` (body and movement), `fauna/breeds/<species>.ts` (words), `models/<Species>.glb`, `tools/underloom/<Species>/{paint,build}.py` (makes the glb; the Filament has none, it is all in its rig), `tools/underloom/checks/<species>.js`. They are switched on by one line each in `fauna/fauna.ts` and `fauna/rigs/index.ts`. Who eats and fears whom: `fauna/web.ts`. How many live where: `life` in `world/plan/*.ts`.

## Where it stands
All eight are switched on, in the rooms their plans name, doing their one thing. Checks were run on 25 December; "rooms" means visited in the real world with `films/rooms.js` or `films/count.js`.

| | Gift to the player | Loud answer / quiet answer | Known to work |
|---|---|---|---|
| Kite | flies whoever holds its stick to up to 3 `haunts`/`perches` of the room, waits 2.2 s over each | jump for the stick (passes 2.15 m over floors) / asleep it is floor, and rises after 2.5 s with you on it | check: nothing failed. Rooms: crown.arch (carried 34 m up, two stops), eaves (fell off after 4 s, cause not looked for: lightning or a wall), walk, field, harness.crownstair |
| Scald | a lift, 6 to 7 m by its burst, 12 m in a draught; its rain puts fires out | land on it, 1 stitch / step on in a draught, off within 2 s | check: nothing failed. Rooms: boiler, steamlift, dryingloft, madder |
| Filament | a planted pin takes it, and the shock jumps to metal within 3.8 m | hit it as it pulls in and it goes where you send it / its aim is fixed 0.45 s before the jump: walk off | check: nothing failed (it wants a quiet machine: 0.12 to 0.5 ms a frame measured, 0.35 allowed). Rooms: crown.gutters, walk, eaves, cellar, reed.dents |
| Kermes | dinner, and where it pops (0.45 s after being knocked or thrown) smells for 30 m | throw it / they only move when out of the picture | check: nothing failed. Rooms: kermeswall 8 of 8, mixing (Mordants carry them off) |
| Glim | light, and it points straight away from any hunter within 34 m | none needed: harmless | check: nothing failed. Rooms: firstsump, crankhall, kelp, chapel, drygallery, right, rootdrop, landing, woad: all in the water |
| Moth | its dust sends hunters to sleep; three put a lamp out | hit it beside a hunter / a lit lamp draws it off | check passed 24 December. Not visited room by room |
| Chorister | its note is a bell to whatever listens; five notes, big birds low | startle it / walk slowly, it holds its breath | check passed 24 December. Not visited room by room |
| Shears | takes you up (free if your feet are off the ground), lets go when anything rings | hit the screw while it bows / ring | check: nothing failed. Not visited room by room |

Broken or missing:
- **Kermes smell**: the pop emits `noise` of kind 'smell', radius 30, but nobody comes. `mordant.ts` needs `investigate(c, { speed, interest: (k) => (k === 'smell' ? 1 : 0) })` below its attack. Until then a thrown Kermes is only food.
- `fauna.ts` in the repo leaves out `mordant` unless its owner has committed `mordant.ts`; the two belong in one commit.
- reed.dents shows Filaments; the Kite of reed.batten was not looked at. crown.roost has none on purpose (the Old Kite is there).
- Shears.glb is 153 kB, over the 120 kB rule. Moth dust does nothing to the hero. Nothing tuned to a Chorister's five notes was tried from this side.

## What I was in the middle of
Going over the finished ones by `bar.md` §3, weakest first. In order, next:
1. Mordant and smell (above), then film a thrown Kermes emptying a room of Mordants. It is the Dye Works' best idea and half of it is missing.
2. Shears: play creel.washing and creel.threadbridge: is the shadow seen before the bird, is being carried worth it, does the bell let go in time.
3. First visits: `staged` in the plans (`fauna/staging.ts`). The architect was sent a reason for every room of every one of these; what matters of it is in the table and here: eaves, the first Filament is seen going from rod to rod, never at you; crownstair, the Kite seen from inside through the timber; boiler, a Scald filling out of reach; mixing, a Mordant carries a Kermes past; firstsump, the Glims point and one looks the other way: the first Eel. Acts a staging can use: idle, alert, sleep, eat; shears perch, bow; chorister swell, sing, gulp; kite fly, flap; kermes struggle.

## How to work on it
- Check, blind, 20 to 90 s when the machine is free: `node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/kite.js`. The last field, `failed`, should say "nothing".
- Contact sheet of poses, 10 s: `node tools/underloom/fauna-sheet.mjs out.png '{"species":"kite","size":480,"cols":4,"far":1.25,"cells":[{"act":"fly","on":"air","speed":4,"t":3,"turn":35,"up":-28},{"act":"sleep","t":4,"turn":40,"up":25}]}'`. `far` is a multiple of the animal's size (3.5 for small ones); `up` below 0 needs `"on":"air"`; `rig` sets fields of the rig (`{"taut":1}`).
- Film strips: `node tools/underloom/film.mjs tools/underloom/films/kite.js out.jpg` (also scald, moth, chorister, shears, kermes-filament). In real rooms, two pictures each: `node tools/underloom/film.mjs tools/underloom/films/rooms.js out.jpg --room crown.eaves --query "list=crown.eaves*kite*20|dye.boiler*scald*12"`. Rides in the Crown: `films/kite-rides.js`. Heads and where they are, no pictures: `films/count.js` (list at the top).
- Model: Python with Blender's `bpy` (pip install bpy numpy pillow in a virtual environment), then `python tools/underloom/Kite/paint.py && python tools/underloom/Kite/build.py`.

## Learnt the hard way
- A flier with a deck on its back flies into its own deck. `c.ignoring(mover)` now covers `solids.move` and `steer`; still keep the deck solid only while somebody is above.
- Spawning takes real time, not game time: a room script has to wait up to 10 s of real time for animals, or it reports none.
- Targets of `c.go` are clamped to `c.home` (2 m more at the top). The Kite raises its own copy of the box by its string, or it can't lift anybody to the top of a room.
- `armour` is called on every hit and is the place for "what happens when hit"; it belongs to the nature, so state goes in a WeakMap.
- Water that a wire hangs in kills what swims in it. Glim take no harm from shocks for that reason (dye.woad).
- An animal put down in the world must look for its water or perch in its own room (`c.home`), never in all of `solids.zones`.
- `discharge()` hits everything within 1.1 m, its sender too, and costs the hero 1. Metal is `traits.conductive`; a planted pin has the tags 'pin' and 'anchor'.
- Warnings shorter than 0.45 s after the aim is fixed can't be walked out of (0.28 s failed).
- A stick to hang from is a `Bar` of kind 'rail' in `solids.bars`, moved every frame; `bar.load > 0.004` means somebody has it.
- Rigs that are thin need their uniform `uGlow` (Kite 0.34) or `uLift` (Kermes 1.7), or they are black against the sky or lost in the dark.
- Shared small changes made here: `creature.ts` flying/stroking pass `this.ignore`; `nav.ts` `steer` takes a mover to ignore; `society.ts` shove leaves alone whoever stands on top.

## Against the bar, worst first
1. Kermes have no consequence yet (smell).
2. No first meeting is staged for any of the eight.
3. dye.kermeswall is too dark to see eight red animals. It wants one light across the ledges.
4. The Kite's ride drifts and circles before it settles over a place; it should arrive like something that knows the way. A Kite far below or behind timber can lose its rider.
5. Moth, Chorister and Shears were made before the bar and have not been watched in their real rooms since.
