# The look: light, air, grade, paint, kits, and judging pictures (was: look)

## What this is
Everything that decides how the world looks before a region builder has put anything in it, and the verdict on the pictures after.
All under `src/prototypes/underloom/`: `look/*` (air, light, sky, sun, materials, post, paint, recipes, glow, mist, water, weather), `areas/palettes.ts`, `world/kits/*` (building pieces per region). Tools: `tools/underloom/album.mjs`, `kit-sheet.mjs`, `kits/`. Verdicts: `docs/underloom/score/pictures.md`. Art targets with numbers: `docs/underloom/research-art.md`. The bar: `docs/underloom/bar.md`.

## How it works, in the order a pixel meets it
1. **Paint.** `look/recipes/<region>.ts` make small tiling textures in code (`Easel`: tone, height, second pigment, then a short ramp of mixed colours). `metres` in `paint.ts` says how wide a sheet is in the world: keep 32 to 48 texels a metre, or neighbours look like two different games. Names of sheets are the coats a builder passes to `m.box` and friends.
2. **Light is baked into corners** (`look/light.ts` `bake`, called from `areas/mason.ts` when a worker makes a room). No light maps, no shadows at run time. Per corner: `shadow` colour + `ground`→`ambient` by how much the normal looks up and how open it is, times a soft darkening from 14 feelers (corners, eaves, feet of walls) + bounce from sunlit walls + the sun (two rays, so a soft edge) + lamps (each with one ray). So **light can only change where there is a corner**: a wall of one quad has one flat tone, a shaft of sun falling in the middle of it is lost. Big faces need a few cuts (`cell` in a coat) where light should end.
3. **Under a roof there is no sun and no sky** unless the room's shape calls `r.daylight()` (`world/bake.ts`: `light.roofed = !plan.open && !r.sunny`). About 25 of some 110 roofed rooms call it. Without it `ground` and `ambient` fill the whole room evenly and lamps are the only direction there is. This is the main reason interiors look flat and brown.
4. **The sun is in one place** in every room (`look/sun.ts`: low south-west; x east, z south). `SUN_LATER` after the event `row`; `later(palette)` turns a palette to it. Rooms are not turned to the sun: the builder must put the opening on the west or south side.
5. **Moving things** (`Skin` in `materials.ts`) ask `light.at()` every few frames: ambient, plus the single strongest light and its direction. `uLift` is how much more light than the walls a thing gets.
6. **Bleaching** (`uBleach`, palette `faded`): what the sun reaches loses its colour, only shade keeps it.
7. **Air** (`look/air.ts` `airy`, spliced into every shader): fog from `fogNear` to `fogFar`, whose colour is exactly the sky in that direction, so nothing far has an edge; darks go before lights; thinner towards the sun out of doors, so silhouettes stand up against it; `low` fills drops; `mist()` boxes thicken a part of a room; then the Lens and the Beat. In a room that sees out (`r.outlook()`), `vista` replaces near and far, and `out` replaces the colours.
8. **Post** (`look/post.ts`): bloom of what is brighter than .86; to sRGB; highlights roll off above .78; hues near the place's own (its fog colour) are pulled into it, strong other colours stay; blacks lifted to the palette's `shadow`; a light S-curve; a vignette. `grade` in a palette scales it.
9. **A palette** (`areas/palettes.ts`): outdoors `open(fog, thick, vista)` is the one sky seen through a place's haze. Indoors the mood is `ground` (what fills the room), `ambient` (what faces up), `fog`, and the lamps. Many rooms of the Thrums and others have palettes of their own beside their region's code.

## How I judge a picture, step by step
1. **Take it unposed**, through the game's camera: `node tools/underloom/album.mjs --out out/x thrums.stair:th-2>th-3` gives the door, a third in, two thirds in, over the shoulder from the way out. Never judge from a test camera or from a kit sheet: kits look good alone.
2. **`small.jpg` first**: 160 pixels wide, grey. Can I say in one word what it is a picture of, and point to the way on? If not, nothing below matters: the big shapes are wrong.
3. **The never list** (bar.md §1), corner by corner, at full size: camera in something, bare background, things borne by nothing, stretched or repeating paint, a big face with nothing on it, a glow with no lamp. Then the same view ten seconds later, turning the camera slowly: flicker only shows in motion.
4. **Is it a box?** From the door, count the walls I can see whole. Four and a lid is a box, however good the paint. The cure is always shape: bring the roof down, cut a wall open, bend the way so that the far end isn't seen, let a thing from next door through it.
5. **Three depths**: what frames near, where the way runs, what is truly far. Name each. "Nothing" for one of them is the first thing to change.
6. **The light**: where does it come from, what does it point at? Squint: three clear groups of dark, middle and bright? The bright one should lie on the way on or on the great object, never on a random wall.
7. **The hero** is found at once: against something lighter or darker, never brown on brown. The scarf is the only yellow.
8. **Numbers last**, as a lie detector (the album prints them): L is brightness at 2 / 50 / 98 per cent. Out of doors 27-55 / 63-148 / 171-235. Indoors the middle at 1 to 29 with real lights far above it; a middle of 50 to 70 with 98 per cent under 130 is the porridge most of our rooms are now. sat: middle 0.10 to 0.31. hot (strong colour): under 3 per cent.
9. **Put it beside** Metroid Prime, Queen's Domain and Ringwyrm at the same size, and say what they have that ours hasn't. Then write two or three moves, the largest first: shape, light, depth. Never more, and never detail while a big one is open.

## Where it stands
- **Works, and seen:** all kits (every piece and one test room per region, on sheets), every palette including those a place changes to, the one sky and the moved sun, each sort of weather in a yard of its own. Seen in the running game for the first time tonight: the arrivals of all regions and the opening of the Thrums, `docs/underloom/score/pictures.md`. No room passes.
- **Not looked at:** the other nine rooms of the Thrums and everything behind the arrivals; any of it in motion (flicker, far views that change); reduced motion; a real graphics card (all pictures are from a software renderer, without smoothing).
- **Known faults of mine:** faces in one plane (they flicker): `node tools/underloom/kits/flicker.mjs`, 12 s, names piece and spot: thrums tread, brokenEdge, distant; bearers scaffold, girderBeam; drifts dune; dye kettle (inside), nook jars; harness lancet; roll seam. The scarf goes dull olive in shade on pale ground. `cards` and `roll` palettes are too dim in the middle and have no bright.

## What I'd do once for everybody, in order
1. **Daylight under roofs.** Go through the roofed rooms that have any gap to the west or south, call `r.daylight()`, look at each (album, quick). One line a room, and it is the largest gain there is. Rooms with no gap: cut one, or make one lamp three times as strong as the rest.
2. **Deeper fill indoors.** Then lower `ground` by about a third in the indoor palettes, so that light has something to be bright against. Aim at a middle of 15 to 30. In this order: without 1 it only gets dark.
3. **Corners where light ends.** Large walls and floors in kits get a coat with a `cell` of 1.5 to 2 m near openings: baked light can't fall across one big quad.
4. **Value groups in the grade** (`post.ts`, the S-curve line): try .3 → .45 indoors only, after 1 and 2. Never use it to rescue an even light.
5. **Break the repeat.** `worldMaterial` already has patches larger than a sheet (`worn`); raise it from .32 to about .5 on faces over 6 m, and tone down the strongest sheets (planks of the Harness and Creel, flower cloth, punched cards, quilting).
6. **The camera's first second.** With `player/camera.ts`: on arrival, if something stands between lens and hero or within 1.2 m of the lens, start closer. Five of eighteen rooms need it.
7. Depth by region: `fogNear`/`fogFar`/`vista` are one number each in `palettes.ts`; only sensible once rooms have a far to look at.

## What I was in the middle of
The verdicts above, and then the opening with whoever has the Thrums, from the Heap to the first sight of the town, until it is the yardstick for all the rest. I would start with the Toll Road turned round (its best picture is the one behind one's back), then the Heap's first look, then the lid off the Combings.

## How to work on it
- `node tools/underloom/album.mjs --out out/x [--quick] room[:in>out] ...`: 30 s for one room on a quiet machine, 12 minutes for sixteen on a full one. `--stitches running+ladder --events snarl+row`. Many rooms in one run.
- `node tools/underloom/kit-sheet.mjs dye,roll pieces,rooms --cols 3 --out out/x`: a region's pieces and test room; `air rooms` for weather; `later rooms` for changed palettes.
- **Two styles side by side** (`docs/underloom/score/look/`): `node tools/underloom/looks.mjs --out out/x [--views heap,road,town,gate,top] [--looks now,soft,loud]`, about three minutes for the six.
- A view more: one line in `VIEWS` in `tools/underloom/looks.js` (room, door, where one stands, what one looks at, in the room's own metres), and a hue for its room in `FAMILY`. A style more: `resheet` (paint), the wrapped `quad` (cloth on faces), `dress` (air and light).
- None of it reaches a player: the script wraps `Mason.quad` and `Light.bake` in the page and changes nothing on disk. So a style that wins still has to be built, in `areas/palettes.ts`, `look/recipes` and the rooms.
- `npx tsc --noEmit`, then the album before and after of the same view. Say which of the two is better at 160 pixels in grey.

## Learnt the hard way
- `m.box(…, coat, skip, topCoat)`: the third coat is the *top's*. `mix` in `kits/line.ts` is for numbers; colours are `shade` and `mixP`.
- A shader that reads `uv` needs the attribute: rain and lint were invisible for a day because the card had none, and nothing complains.
- Terraced and stacked pieces hide faces in one plane by the hundred; only those on a visible side matter.
- Palettes with one hue at saturation over 0.5 look rich on a sheet and like a filter in the game.
- Numbers never made a picture good. They do find the one that only seems good because it's yours.
