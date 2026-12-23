# Noon Is a Place

A first-person open world for the browser. Code: `src/prototypes/noon/`.

## The one idea

The sun is nailed in place and the world is a small round band. **Where you stand is what time it is.**
Walk east and it gets later; walk west and it gets earlier; stand still, or walk north or south, and time
stops. 100 m is an hour, 2400 m is a day. Walk east through the night and you come out in tomorrow. Walk
west through it and you come out in yesterday.

Everything in the game follows from that. There are no keys, levels, inventories or upgrades, and nothing is
locked. **What you gain by exploring is an understanding of how the place works**, and every one of these is
true from the first second:

1. **Hours are places.** Anything that "happens over time" is a function of the player's x. A falling vase
   falls as you walk east and flies back together as you walk west.
2. **Your shadow has hands.** Red balls are touched by your *shadow* (or by hand, if you can reach). Near noon
   you have no reach. Early and late you are thirty metres long. By lamplight, the nearer the lamp, the bigger
   you are.
3. **A shadow is a floor.** Over a pit, the shadow of a solid thing bears your weight.
4. **Yesterday is upstream.** Yesterday was the sea, twelve metres deep, and you walk on its skin: the tops of
   today's tall things are its little islands. What you do there has had all night to happen by today.
5. **Tomorrow keeps only where you went.** Tomorrow's land is the strip you walked today, torn loose and
   curled up into a ring overhead. If you never went to this morning, tomorrow has no morning.

The end is the far side of tomorrow, the day after, which holds exactly what you found and nothing else. You
can only walk there if you have walked the whole of today.

## Rewards for exploring

- **Rules that reopen old places.** The first thing you see (a red ball across a pit, with the great shadow
  lying over the gap) can be done in the first minute, once you know. The Dial says so: nothing here is locked.
- **Thirteen moments** (`moments.ts`). Finding one makes something spectacular happen in that place, hangs a
  small gold sun over it in every day, adds a part to your shadow (you only ever see yourself as a shadow),
  and gives that hour its sound for good: from then on, crossing that hour plays its note, so your own walking
  slowly turns into music.
- **Tomorrow itself**, which is a map of your curiosity made of land. Every detour today is a place to stand.
- **The sun moves.** The thirteen are the moments missing from the day. Put the last one back and time starts: the
  hours drift across the land at walking pace (`runClock` in `index.ts`, `uShift`, `hourOf`), noon is no longer a
  place, and walking west keeps the light as it is. Everything that moved only while you walked now moves by itself.
  Some things can only be seen then: the disc at Loose Parts eclipses the sun soon after three, the pits fill with night. Always ask `hourOf(x)` / GLSL `hourAt(x)` for the time.
- **You, elsewhere.** After the first moment, someone enormous stands on today's southern horizon wearing your
  shadow (`colossus.ts`). It walks when you walk, turns when you turn, and is nearer with every moment. Tomorrow
  there is a statue of you beside each place you found today (`statues.ts`).
- **Three acts** (`places/seeds.ts`, `places/tomorrow.ts`). Touch the boat, the buoy or the egg yesterday, find what
  became of it today, and tomorrow it comes back for you: a boat that lands when you stand still and can be ridden, a
  lighthouse whose beam is a ramp, a bird the size of a house. Solids that move carry you (`carry` in `types.ts`).
- **A rehearsal.** What you do on the Theatre's stage yesterday, its wall plays back today.
- **Room for the rest.** The day after leaves a dashed plot, with its hour written in it, for each moment not found.
- **Yesterday's night sea** (`places/yesterday.ts`) has the stars that have not been put up yet, and a path of moonlight.
- **Odd things** with no score attached, because an open world should have those.

## How it looks

Metaphysical plaster: de Chirico's empty noon, Barragán's walls, Tanguy's plains, Brancusi's forms, the
Jantar Mantar. Huge simple solids, flat saturated planes, one hard sun, very long coloured shadows, almost no
detail. The eye should read a place from 300 m by silhouette and one or two colours.

- Matte, few colours per place (2–4), chosen against the hour it stands in. Give big faces strong colour.
- **Vermilion red is reserved** for things your shadow can touch. Never use it (or anything close) elsewhere.
  Gold is reserved for found moments.
- Scale is the surreal tool: too big, too thin, too many, too exactly aligned, in the wrong place.
- No crystals, neon, runes, glowing glyphs, floating rocks, mushrooms or fantasy ruins. No faces on things
  except the Sleeper. Night light is lamplight.
- Curves need enough segments to look turned, not low-poly. Flat facets only when they are meant.
- Words in the world are rare, short and plain (`b.words`).

## Where everything is

x is east (hour × 100), z is south (the sun's side), −z is north (where shadows point at noon). Land runs
z −400…400. Hills that were islands: (860,−310) (560,300) (1330,320) (1880,−320) (1960,260) (1130,−330).

| Place | x | z | Hour | Found in | Owner |
| --- | --- | --- | --- | --- | --- |
| Midnight | 0 / 2400 | −380 | 0:00 | any | core |
| The Voice | 220 | −150 | 2:12 | today | night |
| The Far Thing | 420 | −300 | 4:12 | tomorrow | night |
| The Sleeper | 580 | −80 | 5:48 | today | day |
| The Orchard | 780 | 120 | 7:48 | today (seed: yesterday) | day |
| The Curtain (odd) | 900 | 300 | 9:00 | – | day |
| The Drowned Stair | 1000 | 230 | 10:00 | yesterday | day |
| The Long Table (odd) | 1080 | −210 | 10:48 | – | day |
| The Dial (start) | 1200 | −20 | 12:00 | today | core |
| The Vase | 1360 | −150 | 13:36 | today | day |
| Loose Parts | 1520 | 180 | 15:12 | today | day |
| The Arcade (odd, teaches rule 3) | 1560 | −250 | 15:36 | – | day |
| The Follower (odd) | 1450–1800 | 310 | – | – | day |
| The Well (teaches rule 2) | 1700 | 40 | 17:00 | today | day |
| The Long Shadow (`spire`) | 1830 | −150 | 18:12 | today | day |
| The Crowd | 2040 | 120 | 20:24 | today | night |
| The Theatre | 2200 | −120 | 22:00 | today | night |
| The Day After | day 3 | 0 | – | – | night |

Nothing to find, but worth the walk (`giants.ts`, `toys.ts`):

| Thing | x | z | What it does |
| --- | --- | --- | --- |
| The Other Half (two doors) | 315 and 1515 | 222 and 22 | Each shows the sky of twelve hours away. Walk through and you are there. |
| The Spare | 128 | −262 | A moon, on the ground, in case. |
| The balance | 985 | −84 | A sphere standing on a point. It leans as you pass. |
| The fold | 1010 | −368 | The land goes up like the page of a map, with the house and trees still on it. |
| The Level Stair | 1275 | −300 | Its deck is as high as the hour is late: walk along it and it stays level while it rises. |
| The Harp | 1816 | 12 | Rods that ring when your shadow crosses them. |
| The Long Way Up | 1905 | 372 | 300 steps up off the southern edge. The higher you are, anywhere today, the flatter the day lies and the brighter the land you have walked on (`uHigh`). From the top you see the shape tomorrow will have. |
| The Last Room | 2316 | −62 | A model of the whole day on a table: gold pegs for what you found, and you. |
| Two hoops | 500 and 1900 | – | 864 m across. Landmarks for telling where you are from anywhere. |

Smaller scenery between places is in `wilds.ts`, things near your own size in `litter.ts`. What a place says when
you arrive in yesterday or tomorrow is in `lines.ts`.

## Building a place

One file per place in `places/`, exporting a `PlaceSpec` (`types.ts` is the contract; read it first), listed in
`places/index.ts`. `places/dial.ts` is the smallest example.

- `build(b)` runs once per day entered: `b.day` 0 yesterday, 1 today, 2 tomorrow. Tomorrow it is only called if
  the player visited it today. Think about all three forms: **new and mostly under water** (sea level y = 12),
  **standing in the sun**, and **after** (loosened, risen, awake; the pad under it still exists).
- Geometry: `const k = b.kit()`, add primitives (`y` is the base), `b.add(k)`. World coordinates everywhere;
  `b.y` is the pad height. Everything in one kit is one draw call. Moving things: separate kits/meshes, moved in
  `update(f)`. Many repeats: `InstancedMesh` with `dress(geometry, look)` and the `plaster` material.
- Set `flat` (levelled pad radius) for anything with a floor. Pits need `flat` to reach well past the pit.
  A pit has no walls or floor until you build them. Pits are open today only: yesterday the sea is over them and
  tomorrow the ground has healed.
- Collision: `b.solid({kind:'box'|'cyl', …})`. Steps up to 0.55 m are climbed automatically; ramps use `y2`.
- `update(f)`: `f.hour` drives everything that means time. `f.time` is for idle life only, and small.
- Red balls: `b.orb({id, x, y, z, onTouch})`. Moments use the ids in `moments.ts`, only on the day they are
  found in (otherwise show the ball missing, or out of reach). On touch, make the *place* answer, big, over 2–6 s,
  and leave it changed: check `b.found(id)` when building.
- Other balls are switches: their id becomes a lasting flag, readable in any day with `b.has(id)`.
- Lamps light the night and cast real shadows from the player and from `b.lampCaster` uprights.
- Custom shader work: `mat({vertex, fragment, after, uniforms})` in `materials.ts`; shadows follow automatically.
- Budget per place: under 60k triangles, under 10 meshes, build under 30 ms. Dispose nothing: the core does it.
- Sounds: `b.sound(name, x, y, z)`; names are listed at the top of `sound/index.ts`.

### Where the sun is

`sunDir(hour)` points at the sun. Useful numbers (height of the sun, your shadow's length for a 2.3 m body):
5:30 5.6° 23 m · 6:00 11° 12 m · 8:00 32° 3.6 m · 12:00 60° 1.3 m · 15:00 43° 2.5 m · 16:00 33° 3.6 m ·
17:00 22° 5.7 m · 18:00 11° 12 m · 18:30 5.6° 23 m · 19:00 sets. Shadows point west-northwest in the morning,
north at noon, east-northeast in the evening. The sun moves *as the player walks*: 1 m east is 36 seconds later.

## Testing

`npx vite --port 5173`, then open `/?debug#/noon` for `window.__noon`: `go(day,x,z,yaw,pitch)` jumps,
`step(n)` runs frames, `world.solve(orbId)` lists every spot from which a ball can be touched (it must be
non-empty and reachable, and for anything but the easiest places it should be small). Yaw 0 looks north, π/2
west, −π/2 east, π south. `&manual` stops the clock so scripts can step it; `tick(n)` steps without drawing,
which is much faster for walking.

`node scripts/test-noon.mjs` (with the dev server running) finds all thirteen moments by standing or walking where
a player would, then walks through every day to the end. `ONLY=odd` checks the doors, the
long climb and the moving sun; `ONLY=traps` checks two ways the world once broke; `ONLY=well,dial` or `ONLY=walk` runs a part. It draws in
software, so run no more than two at a time on a small machine.

The world is bent in the vertex shader, so three.js can't cull it. `world.ts` culls whole places instead: by the
bent view for the picture, and by each shadow map's own square for the shadows.

Look at the production build too (`npm run build`, `npx vite preview`), not only the dev server. The CSS minifier
drops `translate`, `scale` and `rotate` when `transform` follows them in the same rule, and folds them into it when it
comes first (which `transform: none` in another rule then undoes). Do not use both on one element.
