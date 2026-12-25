# Underloom: how the world is put together

The world is about 140 rooms in ten regions, standing in **one shared space** at true positions, so that what you see from a balcony is where it
really is. Nobody ever sees a loading screen between them. Contracts are in `src/prototypes/underloom/world/types.ts`; this says what they mean.

## Files

```
world/plan/index.ts         every region's plan together, and small helpers (import-free data; Node runs it as is)
world/plan/<region>.ts      rooms, doors, items, events, life: the design. The solver, the map and the game all read this
world/plan/stitches.ts      the abilities, upgrades and keys, with names and texts
world/need.ts               reads a Need ('line+glide|wire') against what the hero has. No imports
world/stream.ts             which rooms exist right now
world/worker.ts             runs `shape` halves, bakes light, builds the BVH, off the main thread
world/room.ts               the Room object `live` gets
world/doors.ts              shutters, arches, lifts, latches, seals, drops
world/regions/<region>/shapes.ts   export default { room: Shape }      may import: areas/mason (types), shape kits, three. NOT game code
world/regions/<region>/index.ts    export default { room: Live }       may import anything
world/kits/*.ts             building pieces for shapes, shared by regions
world/vistas.ts             each region's landmark as a far silhouette at its true position
```

## Rules

1. **A room is two halves.** `shape(m, r)` is pure: Mason calls, lamps, zones, bars and marks. It runs in a worker (and in Node, for checks), gives the same
   result every time and never sees the game. `live(r)` puts in creatures, props, items, moving parts and scripts at the marks.
2. **Local coordinates.** (0,0,0) is the middle of the bottom of the room's box, x east, y up, z south, never turned. Both halves work in it.
3. **Only doors join rooms.** Doorways are cut where the plan says. A room's box may not overlap another's.
4. **Around the hero**: the room they're in and every room one door away are built; two doors away when the first is an arch. A shutter won't lift
   until the room behind it is ready. Rooms whose doors are shut are neither drawn nor simulated. Leaving far enough behind drops a room and everything in it.
5. **No hitches.** Work on the main thread to bring in a room comes in slices of 5 ms or less, one room at a time, nearest the hero's way first.
6. **What happened stays happened**: taken items, open latches, dead bosses and room flags live in the save. Animals live on in numbers: see "Life".

## Life when you're not there

Each room keeps a head count per species in the save. Every Beat (and every sleep) the counts take one step: grazers breed towards what the room can
feed, hunters eat, the hungry walk through a door, and an empty niche is refilled slowly from next door. What you killed or freed is felt there and
in the rooms beside it. When a room is made, `r.life()` puts in what the count says.

## Budgets

| | Limit |
| --- | --- |
| Triangles in a room | 60,000, typical 25,000 |
| Scenery draw calls in a room | 16; everything on screen together 120 |
| `shape` in the worker, bake included | 1.5 s on this machine |
| Live creatures at once | 14, plus small swarm life that isn't entities |
| Moving solid parts in a room | 12 |

## Checks

- `node tools/underloom/plan.mjs`: plays the plan. Can the game be finished? Can you get stuck anywhere, with any order of pickups? Which stitches open
  how many old doors? How many ways are open at each point? How many hours, by region? With `--space`: do boxes overlap, do doors lie on shared faces?
- `node tools/underloom/room.mjs <region>[.room]`: runs shapes without a browser. Triangles, textures, time, is each doorway clear and does it have a
  floor, does anything leave the box, can a walker get from door to door.
- `shot.mjs --room region.room [--door id]`: pictures and scripts in the running game. `r.walk` helpers drive the real hero.
