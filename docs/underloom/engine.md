# Underloom: how the world is put together

The world is 156 rooms in twelve regions, standing in **one shared space** at true positions, so that what you see from a balcony is where it
really is. Nobody ever sees a loading screen between them. Contracts are in `src/prototypes/underloom/world/types.ts`; this says what they mean.

## Files

```
world/plan/index.ts         every region's plan together, and small helpers (import-free data; Node runs it as is)
world/plan/<region>.ts      rooms, doors, items, events, life: the design. The solver, the map and the game all read this
world/plan/stitches.ts      the abilities, upgrades and keys, with names and texts
world/need.ts               reads a Need ('line+glide|wire') against what the hero has. No imports
world/plan/places.ts        where every room and door is, in metres
world/atlas.ts              all plans as one graph; which doors a room has and where, in the room's own space
world/stream.ts             which rooms exist right now, and the hero stepping from one to the next (`game.world`)
world/works.ts, worker.ts   hands rooms to two workers: run `shape`, bake light, build the BVH, paint textures
world/bake.ts, shapes.ts    what the worker does for one room (also runs on the main thread where there are no workers)
world/kit.ts                the `r` that `shape` gets: walls, floors, water, marks
world/hollow.ts             rooms that aren't boxes, hollowed out of the solid piece by piece
world/room.ts               one room while it exists, and the `r` that `live` gets
world/doors.ts              shutters, arches, lifts, latches, seals, drops
world/fall.ts               a drop whose other end is far away (`atB`): down through open air and cloud while the room below is made
world/regions/<region>/shapes.ts   export default { room: Shape }      may import: areas/mason (types), shape kits, three. NOT game code
world/regions/<region>/index.ts    export default { room: Live }       may import anything
world/kits/*.ts             building pieces for shapes, shared by regions
world/vistas.ts             each region's landmark as a far silhouette at its true position
world/vistas/sketcher.ts    draws all of that in a worker of its own, once (sketch.ts); the page only hands it to the card, one list to a picture. No three.js in what it imports
```

## Rules

1. **A room is two halves.** `shape(m, r)` is pure: Mason calls, lamps, zones, bars and marks. It runs in a worker (and in Node, for checks), gives the same
   result every time and never sees the game. `live(r)` puts in creatures, props, items, moving parts and scripts at the marks.
2. **Local coordinates.** (0,0,0) is the middle of the bottom of the room's box, x east, y up, z south, never turned. Both halves work in it.
3. **Only doors join rooms.** Doorways are cut where the plan says. A room's box may not overlap another's.
4. **Around the hero**: the room they're in and every room one door away are built; two doors away when the first is an arch. A shutter won't lift
   until the room behind it is ready. Rooms whose doors are shut are neither drawn nor simulated. Leaving far enough behind drops a room and everything in it.
   A room stays up for about 25 s after the last time anybody needed it, asleep, exactly as it was left.
5. **No hitches.** Work on the main thread to bring in a room comes in slices of 5 ms or less, one room at a time, nearest the hero's way first.
6. **What happened stays happened**: taken items, open latches, dead bosses and room flags live in the save. Animals live on in numbers: see "Life".

## How to build a room

Fill in `shapes.ts` and `index.ts` of your region; both exist and export an empty record. A room that isn't in them yet is a bare box with steps to every door,
plus the plan's items, bed and animals standing about, so the world can always be walked. The keys are the room's short names in the plan. This is a whole room:

```ts
// world/regions/thrums/shapes.ts                    runs in a worker: no game, no document, the same result every time
import type { Coat } from '../../../areas/mason';
import type { Shapes } from '../../types';

const brick: Coat = { tex: 'brick', tint: 0x9a8a78, foot: 0.5 },
  slab: Coat = { tex: 'slab', tint: 0x8a8272 };

const shapes: Shapes = {
  stair(m, r) {
    r.floor(slab);                                   // wall to wall at y 0, open where a door goes down
    r.walls(brick, { reveal: slab });                // all four sides, doorways cut out, their sills laid. `reveal`: inside of the doorways
    r.ceiling(brick);                                // leave it out if the plan says `open`
    m.box(-6, 0, -4, 4, 2, 4, slab);                 // everything else is the Mason's (areas/mason.ts): middle of the bottom, then size
    m.lamp(0, 7, 0, 0xffd09a, 14, 1);                // lights the walls and whoever walks by
    r.halo(0, 7, 0, 0xffd09a, 1.6);                  // the glow you see in the air
    r.water(6, 0.2, 6, 8, 8, 2);                     // y is the surface; look at it and swim in it
    const out = r.doors['th-3'];                     // a doorway in the room's own space: at, face, yaw (as you walk in), wide, high, to
    m.box(out.at[0], 0, out.at[2] + 3, 4, out.at[1], 2, slab);
    r.mark('den', 8, 0, -8, Math.PI);                // a point for the other half; the same name again adds to the list
  },
};
export default shapes;
```

```ts
// world/regions/thrums/index.ts                     runs in the game, when somebody comes near
import type { Lives } from '../../types';

const lives: Lives = {
  async stair(r) {
    r.prop('brazier', [2, 0, 3]);                    // [x, y, z] is the room's own space. r.p(x, y, z) gives the same as a vector in the world
    r.item('th-patch-bob', [-6, 2, -4]);             // by its id in the plan; nothing appears if it has been taken
    r.read('th-ledger', [4, 1.2, 0], { title: 'A Ledger', text: 'Every column is added up. None of them agree.' });
    const lift = r.m.part(() => r.m.box(0, 0, 0, 3, 0.3, 3, { tex: 'plank', solid: 'wood' }), true);
    r.m.place(lift, 0, 1, -6);                       // moving parts are made here. Riders are carried
    const y0 = lift.node.position.y;
    r.every(() => void (lift.node.position.y = y0 + Math.sin(r.game.time) * 2));
    if (r.is('bell')) r.prop('ring', [0, 9, 0]);     // a Need. r.flag('#row') asks about one event, r.done('#row') makes it happen
    await r.breath();                                // between heavy pieces, so that none holds the game up
    await r.life({ dens: { nib: r.marks('den').map((d) => d.at) } }); // as many as the plan and the save say. Last, as it is the slowest
    r.onEnter(() => r.set('visits', r.get('visits') + 1)); // get and set are the room's own memory in the save
  },
};
export default lives;
```

`world/regions/proof` is the same thing for ten rooms with every kind of door. What else is worth knowing:

- **Doors are made for you**: shutter, lift car, hatch, latch lever, threads of a seal. You make the way to them. A door's sill is at `r.doors[id].at`; for `up` and `down` that is the middle of the hole.
  Two rooms' walls stand back to back, 0.6 m each, so a doorway is 1.2 m deep. Behind a lift door the car takes 4.4 m by 4.4 m by 3.9 m outside your box; nothing of yours may stand there.
- **A stitch in a door's `needs` is yours to build** (a gap, a height, a gust). A `#flag` or a key in it is checked by the door itself, which stays shut and says `looks`. An `arch` never shuts, so there everything is yours. A `seal` checks everything. One that needs `unpick`, `toll` or `wick` is opened by hand, by pulling its thread, ringing at it or holding a flame to it; any other gives by itself once what it waits for has happened and you come near. The same things can stand by themselves in a room, over a shelf or a press: `seal()` in `sim/goods/seals.ts`.
- **A room is lit alone.** Light from next door doesn't come through an arch, so put a lamp on both sides or on neither. Under a roof no sky gets in through gaps unless the shape calls `r.daylight()`.
- **`m.part` in a shape, or scenery with `r.m` outside `part` in `live`, is an error.** The console names the room: a shape that breaks leaves a reddish bare box, a `live` that breaks leaves the room without what came after.
- **Use `r.game`**, never a `game` you got elsewhere: what is added through it belongs to this room, sleeps with it and goes with it. Listeners on `r.game.bus` and timers are yours to end: `r.off(() => ...)`.
- **While its doors are shut a room stands still.** `r.every` doesn't run. Compare `r.game.time` if something should have gone on.
- **Zones** (`m.zone`): `water`, `updraft` (`force`), `shelter`, `hurt`, `wind` (`way`, m/s), `cold` (`force` 0..1), `air` (breath under water), `trigger`. Water with `flow` over 0.3 m/s pulls. Animals know two more: a `trigger`
  with `id: 'lint'` is loose lint to swim in, its top the surface; any zone with `id: 'warm'` is a warm spot. A Fleece stops the wind for whoever stands behind it; it needs 1.4 m clear all round and 3.6 m above.
- **Palettes** are named in the plan and live in `areas/palettes.ts`; a region may add its own in `regions/<id>/palette.ts` (`export default { name: {...} }`). `low.y` counts from the bottom of the room.
- **Things that go up and down**: `r.ride({ id, at, size, stops: [0, 12, 30], build? })` is a cage, a hoist, a ferry, with handles at every stop. It starts and stops softly, comes to meet the hero, and never comes down on anybody.
- **Seeing out**: under the open sky (`open` in the plan), or with `r.outlook()` in the shape, the far world is drawn and the air reaches far. `r.show('harness.gantry', true)` in `live` draws another room that can be seen through a gap, without waking it.
- **After an event**: `r.flag('#row')` in a shape asks whether it has happened, and the room is made again when the answer changes. `palettes: { '#row': 'drifts.still' }` in the plan changes light and air. `r.shut(true)` keeps every door of the room shut while something is going on.
- **Where somebody must be able to stand** belongs in the plan as `stands: { barber: 'the Snip with the comb' }`; the shape answers with `r.mark('barber', ...)`, and room.mjs asks for it. A mark called `spawn.gate` is a place `go('world', 'region.room:gate')` sets the hero down.
- **A fresh file isn't seen by the running dev server** until the file that looks for it is touched: `touch src/prototypes/underloom/world/{shapes,room,palettes}.ts`. Never import a file before it exists: that stops the game for everybody.

### Rooms that aren't boxes

`r.walls`, `r.floor` and `r.ceiling` line the box of the plan. `world/hollow.ts` doesn't know the box: you say what is open and what is left standing, in order, and the later word counts. The top of the file has a short example, `proof.hollow`, `proof.nook` and `proof.cellar` are three whole ones.

- `space`: an outline (`bent` corners each with a radius of their own, `oval`, `curve` through points) from floor to roof. The wall is a profile that may lean, belly, step or close to a point, floor and roof may be a height for every place. `mass`: the same, but solid. `way`: a passage along a path, any section, changing as it goes. `band`: a slope or a stair along a path, lying in the open. `mouth`: from a door to the open; at the door it has the door's exact opening.
- Pieces that touch are one room: each surface is cut where another has opened or filled the place, to within a few millimetres. Nothing to line up. A tower over a hall leaves of its floor only the gallery that has the hall's roof under it.
- `h.open(x, y, z)` says how many metres from the next side a place is, so a lamp, a mark or a heap can ask before it stands in the rock. Everything the Mason and `r` can do goes on working beside it; call `h.done()` before or after, once.
- A floor that meets another at a height that is nearly but not quite the same leaves a lip one sees. Take the same height, or a step.
- **An opening two rooms share.** A door of the plan with an `outline` is a hole of that shape, from both sides, up to 12 m wide: no frame, no leaf, whatever its `kind` (which still says what a fight does with it: then the leaf is there). `mouth` takes the shape by itself; a room that is a box calls `rim(m, r, id, coat)` once. What goes through it, a rope, a cloth, a drift, a stain, is written once in the opening's own space and built by both rooms: `half(r, id)` gives `side`, `at(p)` and `mine(path)`. `thrums/well.ts`, `towed`, is the example. Whether one sees through it or is turned away from it is a matter of the `via` of its mouth.
- What changes with an event has to meet in the opening whichever half has been made again and whichever hasn't: let it go through the same point in the same direction before and after. Its light too: each room lights its own half, so near the opening let it shine of itself (`own` of `hawser`, `glow` of `strip`).
- `sight` in the plan is how many metres away one can see into the opening, in a and in b; from there on the other room has to be there. `checks/sight.js` measures it. The longer it is, the longer both rooms are drawn at once.
- Shapes that leave hairline cracks (less than a hand wide, seen from few places): a wall that bellies *and* leans where it runs into the steep foot of a vault; two nearly level floors that cross at a shallow angle; three floors of one height meeting in one point. Let one of the two be upright there, or make a real step.
- What it costs: 1,000 to 10,000 triangles for a room and up to a second in the worker. `cell` makes a curved floor or roof finer.
- After a change to the file itself: `node tools/underloom/hollow.mjs`, which builds rooms from chance and looks for light through their walls.

It makes bends and leaning walls cheap, not good. What the room is for decides its shape ([bar.md](bar.md), section 2), and a room that was a box in life, a drawer or a crate, may stay one.

Look at it: `node tools/underloom/shot.mjs --out a.png --room thrums.stair --door th-3`, with `--cam ~4,3,8 --look ~0,1,0` to stand somewhere in the room, or open `#/underloom?room=thrums.stair&debug=1`. In a script or the console, `__loom.world` has `here`, `sites`,
`doors`, `slow` (the longest single steps on the main thread, by room) and `works.tally` (what each room cost the worker); `__loom.go('world', 'thrums.stair:th-3')` takes you there. A script that waits for rooms must let time pass: `g.frame(1 / 30)`, then `await` a few milliseconds, as in `checks/world.js`.

Check it without a browser: `node tools/underloom/room.mjs thrums.stair` looks for doorways that are blocked, holes you can see out of, faces that flicker, things outside the box, marks that are missing, and says which door can be reached from which by walking and jumping. `--map --out a.png --top` draws it.

Then let the hero walk it. `tools/underloom/drive.js` steers with real input and finds its own way over floors, jumps, ledges, cords, rides, rising air and water, with the lead on where it has been learnt:

```bash
node tools/underloom/shot.mjs --room creel.belts --script tools/underloom/checks/through.js --query "rooms=creel&part=1/3&knows=running+catch"
```

goes from every door of every room to each of the others, and

```bash
node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/through.js --visits 6 --query "to=thrums.knot,+running,%23snarl,th-4,selvage.town,drifts.mill"
```

plays along a road for six sittings of 80 seconds. "Knows no way" is worth reading twice: either the room can't be crossed, or it asks for something the driver can't think of (a ring, a pin, a slide, a wall jump, a lever first). Those ways you write down once, in
`tools/underloom/ways/<region>.js`, as points of the room with a word where walking isn't all; the top of drive.js says how. In a check of your own, `await drive({ stitches: 'running' })` gives you the same hero: `start`, `through`, `go`, `use`, `line`, `until`, `report`.

How much of the game can be played today, in one list: `checks/road.js --keep road.json` plays it, a sitting at a time, in the order somebody would, with exactly what they have by then (the typical player of `plan.mjs --walk`, or with `seed=3` one of `wander.mjs`'s), and says at which doors it stopped and why. Fights, scenes and errands count as done as soon as they begin.

## Games and saves

Three games side by side (`game/save.ts`), chosen on the first screen under Threads. A new one has no stitches and begins with the opening, which ends in the Heap. Opening a room by a link (`?room=`, `?area=`) with nothing saved gives you every stitch, so that anything can be tried; `drive({ stitches: '' })` takes them away again. A game from before there were slots becomes the first.

## Life when you're not there

Each room keeps a head count per species in the save. Every sleep, and every eight minutes awake, the counts take one step: grazers breed towards what the room can
feed, hunters eat, the hungry walk through a door, and an empty niche is refilled slowly from next door. What you killed or freed is felt there and
in the rooms beside it. When a room is made, `r.life()` puts in what the count says.

The hero may come to any place at any hour. `r.life()` sees to it: with no Hands done a kind place never sets two hunters of a kind on you, with one it is as planned, from two on strangers move in, never by a bed, in a `kept` room or just inside a
way in. Who, and where: `nature`, `inner` and `comes` at the top of `world/life.ts`. For what a room does itself (`r.spawn`, timings) ask `game.world.life.hardness('region.room')`: 0 be kind, 1 as planned, 2 and more later on.
What you bring in with `r.spawn` is in no count and comes back every time the room is put up, unless you remember it with `r.set`.

### The first visit is staged

Who is where, doing what, when the hero first lays eyes on a room is data in its plan, next to `life`; after that the living world has them. `fauna/staging.ts` plays it, `r.life()` starts it, and nobody writes code for it:

```ts
life: { ermine: 1, nib: 2 },
staged: [
  { who: 'ermine', at: 'ridge', does: [{ act: 'idle', for: 2 }, { hunts: 'nib' }, { to: 'hole' }] },         // hunts the way it always does, tell and all, and goes home
  { who: 'nib', at: 'crumbs', does: [{ act: 'eat' }] },
  { who: 'nib', at: 'nest', does: [{ act: 'sleep' }], minds: 3, then: [{ act: 'alert', at: 'hero', for: 0.7 }, { to: 'hole', speed: 4 }] },
],
```

- `who` is one of `life`, not one more; it is there even if the numbers say it has been eaten. `at`, `to` and `cue` are marks of the shape, and `room.mjs` asks for them.
- `does`: steps, one after another. `to` a mark, at `speed`; `act` of its rig, for so many seconds (`for`), turned `at` a mark, a species or `'hero'`; `say` a sound; `hunts` a species: its own brain has it until it has eaten. A last step without `for` goes on.
- The curtain: before it, everybody is already at their first step. It rises when the hero can see them (or is within 9 m), or with `cue: ['door', 6]` when they are so near that mark.
- It ends when the hero comes nearer than `minds` (7 m; less in the dark or on tiptoe), hurts it or is loud. Then come the steps of `then`, and it is an animal like any other. Fire, whatever it fears badly go before its part.
- Until it ends, no other animal touches it, and it doesn't notice the hero. Each part is played once per save, and counts as played only if the hero saw it.


## Budgets

| | Limit |
| --- | --- |
| Triangles in a room | 60,000, typical 25,000 |
| The town in the dream (`--flags '#dreamt'`) | 70,000 and 17 draws: the whole picture there is 82,000 to 111,000 triangles, against 435,000 in the town awake, and 13% fewer changed nothing one can measure |
| Scenery draw calls in a room | 16; everything on screen together 120 |
| `shape` in the worker, bake included | 1.5 s on this machine |
| Live creatures at once | 14, plus small swarm life that isn't entities |
| Moving solid parts in a room | 12 |

## Checks

- `node tools/underloom/plan.mjs`: plays the plan. Can the game be finished? Can you get stuck anywhere, with any order of pickups? Which stitches open
  how many old doors? How many ways are open at each point? How many hours, by region? With `--space`: do boxes overlap, do doors lie on shared faces?
- `node tools/underloom/room.mjs <region>[.room]`: runs shapes without a browser. Triangles, textures, time, is each doorway clear and does it have a
  floor, does anything leave the box, can a walker get from door to door.
- `node tools/underloom/shapes.mjs <region> --out a.png`: its rooms from above, to one scale, and in words how much of each runs along its box and how
  level it is. To look with, not to pass.
- `shot.mjs --room region.room [--door id]`: pictures and scripts in the running game. `r.walk` helpers drive the real hero.
