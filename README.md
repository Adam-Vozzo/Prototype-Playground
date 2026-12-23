# Prototype Playground

A library of small, self-contained prototype apps and experiences. The home
page lists every prototype; each one is code-split and **only downloaded when
you open it** (or hover its card, as a prefetch), so adding the 50th prototype
costs the home page a few hundred bytes, not another copy of three.js.

**Live:** https://adam-vozzo.github.io/Prototype-Playground/ — every push to `main` is built and
deployed by `.github/workflows/deploy.yml`.

| Prototype | What it is |
| --- | --- |
| 🌓 **[Noon Is a Place](https://adam-vozzo.github.io/Prototype-Playground/#/noon)** (`#/noon`) | A surreal open world where **where you stand is what time it is**. The sun is nailed in place: walk east and it gets later, west and it gets earlier. Walk far enough east through the night and you come out in tomorrow; far enough west and it is yesterday, when all of this was sea. You only ever see yourself as a shadow, and the shadow can touch things and bear your weight. Nothing is locked: what you gain by exploring is how the place works. Each of the thirteen moments you find changes your shadow, leaves its note in that hour, and brings the figure on the southern horizon a step nearer. Tomorrow holds only the ground you walked today. Keyboard and mouse, or two thumbs on a phone; progress is kept in this browser. Everything is modelled, lit and played in code, with no image or sound files. `node scripts/test-noon.mjs` walks it end to end. [Design notes (spoilers)](docs/noon/design.md). |
| 🐈 **Pet the Cat** (`#/pet-the-cat`) | Get right up close to a very furry cat in a sunny living room. Stroke it and the hair bends, parts and piles up under your finger, then slowly settles. Where and how you stroke matters: chins, cheeks and ears earn purring, leaning and slow blinks, while belly rubs or stroking against the fur can end in a huff. Left alone it looks about, kneads, yawns, loafs or flops on its side. Drag the space around it to orbit, pinch or scroll to zoom, tap to pat, or hold Space to stroke from the keyboard. Pick another of the twelve breeds and this cat gets up and saunters out of the door, perhaps with a look back over its shoulder, before the new one strolls in and sits down (nervous ones may bolt). The coat is up to 24 fur shells plus 64,000 separate hairs, driven by a groom texture that remembers every stroke; voices and footsteps are synthesised. The purr is a real one, cleaned up and looped from ["Amelia -cat purrs and kneads"](https://commons.wikimedia.org/wiki/File:Amelia_-cat_purrs_and_kneads.webm) by Paulo O ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)); it fades in as the cat warms to you and dies away a few seconds after you stop. The cat, its poses and the room are built by the scripts in [`tools/cat/`](tools/cat/README.md). Deep links: `#/pet-the-cat?breed=mainecoon`, and `&quality=0` to `3` to lock the detail, which otherwise adapts to frame time. Run `node scripts/test-pet-the-cat.mjs` for the pose, gait and petting checks. |
| 🧫 **[Viscera](https://adam-vozzo.github.io/Prototype-Playground/#/meltagerie)** (`#/meltagerie`) | Toss wax, cartilage, foam and mercury into a shallow dish. Watch a shadow move beneath the fused surface, then pull a fold until it tears into fine threads. Drag the dish to orbit and choose **Start empty** to build from scratch. [Controls, offline build and tests](src/prototypes/meltagerie/README.md). |
| 🐈‍⬛ **Make the Cat Dizzy** (`#/make-the-cat-dizzy`) | Draw loops of light around cats across 100 levels in 10 towns. The card loads the original **Make Kitty Dizzy!** title screen, tutorial, bosses, Daily Challenge and trail collection. [PR #3](https://github.com/Adam-Vozzo/make-the-cat-dizzy/pull/3) merged as [d869cd3](https://github.com/Adam-Vozzo/make-the-cat-dizzy/commit/d869cd3c75fc34bca065561f305b9181f95d0882). The game's 84 runtime files and licences live in `public/make-the-cat-dizzy/`. The local frame keeps the game's scripts and styles separate. Progress stays in this site's browser storage. |
| 🎨 **Darling Street** (`#/darling-street`) | A walkable watercolour of Balmain, Sydney: everything within about 100 metres of 200 Darling Street at true size, with a small dog for company. 223 buildings and rear wings, 185 trees and 98 parked cars were traced from 6 cm aerial imagery over the real lot lines, on the real LiDAR ground. The skyline puts the Harbour Bridge, the city and the Anzac Bridge at their true bearings. About sixty house fronts, along Darling Street, around the block by Stephen, Gladstone and Ann Streets, and down Colgate Avenue, Waterview Street and Queens Place, were checked against street-level imagery; the rest are inferred from their roofs and lots. WASD or arrows to walk, Shift to run, drag to look, or click the ground; on touch, a joystick appears under your thumb in the left third of the picture. **Map** jumps between seven places, **Light** switches between morning, golden hour and dusk, and the view button (or V) steps through following the painter, a bird's eye view of the whole town, and eye level. A three-finger tap, **Hide** or H clears away everything but the picture, and the same tap or key brings it back. All geometry is built in the browser from the survey (`town.ts`, `survey.json`), with no models or image files. Shaders lay the washes, then a Kuwahara pass, pigment pooling, pencil lines and paper grain finish the picture. Resolution adapts to frame time. Add `?debug` before the `#` to expose `window.__darling`, and `&pixels=20000` to test without a GPU. [How it was surveyed, and what is guessed](tools/darling-street/README.md). |
| 🐾 **Four Paws** (`#/four-paws`) | Share one phone, one corner per leg. Hold to lift, drag to aim and release to plant. Explore **Hillside Park** in any order. Get your nose close with three paws down to collect biscuits on the tower, creek rock, picnic table, roundabout, seesaw and muddy hill. Follow the pawprints past the picnic table to the hill. Shift your weight onto the uphill edges of the dry stones before reaching across the long gaps. One paw in mud sends the team sliding back down, but you keep your biscuits. The puppy wags faster near uneaten biscuits and both dogs glance at nearby treats. Open **Pause → Tweaks** to keep the dog facing right with **Rotate world**, or turn on **Hide landing guides** to play by paw shadows alone. Enable **Balance mode** to fall immediately with no paws planted or after more than two seconds on one paw. Planting a second paw resets the timer. **Pause → Dog & location** lets you switch dogs and visit the original playground course (`#/four-paws?place=course`) and industrial canyon (`#/four-paws?mode=robot`), where steel scaffolds, gantries and raised walkways follow rust-coloured cliffs above a turquoise gorge. Both courses end at the flags. On desktop, drag in a quadrant or hold **1–4** and use the arrow keys. Run `node scripts/test-four-paws.mjs` and `node scripts/test-four-paws-park.mjs` for traversal and recovery tests. |
| 🏂 **Carve** (`#/carve`) | A painted snowboarding game you play with your body. Stand side-on to a webcam, about 2 to 3 metres back: lean to steer, crouch to go faster, hop to jump, reach for the board to grab, and raise both arms to start. Setup measures your own range of lean first. It also plays with touch, mouse or keys (arrows or WASD, Space to jump and grab, Shift to tuck, P to pause). One 2.4 km run passes through a blue-ice canyon, an open bowl and firs at golden hour, in about 2½ minutes. **Film** cuts to other cameras when the way ahead is clear; **Follow** stays behind you. After @maxleiter's snowboarding demo; all models, code and sound here are original. The terrain, light and trail are computed in the browser, the rider and boughs are built by the Blender scripts in `tools/carve/`, and an anisotropic Kuwahara filter does the brushwork. Pose tracking is MediaPipe (`@mediapipe/tasks-vision`, model Apache-2.0), self-hosted and run in a worker, and only downloaded (17 MB) if you choose body play; video never leaves the device. The package is pinned to 0.10.35 because 1.x sends usage metrics. Add `?debug` before the `#` to expose `window.__carve`, and `&pixels=20000` to test without a GPU. |
| 🎧 **Characters** (`#/characters`) | Inspect ten animated Blender models in linked portrait, figure and wireframe views. Try [Static](https://adam-vozzo.github.io/Prototype-Playground/#/characters?name=Static) and choose **Crown** for an overhead view in colour, clay and wireframe. Drag to orbit, right-drag or slide two fingers to pan, and pinch or use the wheel to zoom. **Home** resets the view. [Modelling workflow and sources](tools/characters/README.md). |
| 🍂 **Goldfall** (`#/goldfall`) | A pixel-art diorama of Ranni beneath a golden tree. Switch between chibi and realistic figures, change the time of day, or inspect the portrait and hands. It uses the same orbit, pan and zoom controls as Characters. |
| 💬 **Wiki Chat** (`#/wiki-chat`) | Paste a Wikipedia URL and a hyperactive stream chat reads the article to you, one sentence per message, voiced by a single `WikiReader` broadcaster. Everything sits in thumb reach at the bottom: **New topic** (next to the chat box) expands a picker upward (what do you want to learn about today? · clear/paste · Random · suggestions), and the player dock has play/pause, next, seek and **Controls** (section, speed, chat activity, display switches, restart / Wikipedia). Chat uses **Northernlion’s channel emotes** (ICANT, Cereal…) plus the global **7TV, BetterTTV and FFZ** sets (`emotes.ts`, fetched in the browser, cached a day, toggle in Controls). Chat riffs on what it just read from ~1,300 reaction lines and templates (`reactions.ts`), and you can chat back. Deep-linkable: `#/wiki-chat?article=en:Octopus`. |
| 🏓 **Paddle Bounce** (`#/paddle-bounce`) | Your phone is the paddle. In **Timing only** mode (the default) the ball bounces straight up and down in the middle of the screen: push the phone up as the closing ring meets the ball. On the beat is **Perfect** (+2), a little early or late is +1, and holding still lets it die away. Upward paddle speed comes from the accelerometer, with forgiving early and late windows. **Calibrate** sets your level and sensor bias, picks a **Floaty** ball (about twice the hang time), and switches to **Free (tilt & move)**: full 3D physics with the whole screen as a real-size paddle, where tilting and moving the phone steers the ball and it can fly off-screen (an edge arrow shows where). No sensors? Tap to bounce. |
| ⚡ **Swing Synth** (`#/swing-synth`) | Hold the phone like a hilt and sweep arcs: how high you point picks the note (pentatonic or glide), swing speed opens the filter, speeds up a tremolo buzz, and peaks mid-arc (or with G-force, switchable). Layers you can mix under **Sound**: shimmer (overtones), harmony (a trailing second voice), crackle (sparks that build with speed), boom (a thump at each swing's peak), echo, and a wind whoosh (off by default). Three voices, a trail of where you swept, tip speed in km/h and a best-swing record. Drag on desktop. |
| 🕯️ **Pixel Room** (`#/pixel-room`) | One room of a procedural pixel platformer, after Emberwick by @xikhar. No sprites or image files: a 48×27 tile grid is baked into pixels with noise (masonry, moss, crystals, mushrooms), and the hooded player, vines, swinging cage lamp, fire and sparks are redrawn pixel by pixel each frame. A WebGL2 pipeline at 384×216 lights it: a jump-flood distance field and **radiance cascades** global illumination (one bounce) for the static glow of sky, mushrooms and crystals; per-pixel lamps with stepped falloff and marched shadows for the moving lights (lantern, cage lamp, brazier); bloom; then a 58-colour palette snap with two-colour Bayer dithering. **How it's drawn** switches between Final, Albedo, Normals, Emitters, Distance and Light views, and turns the palette, bounce and bloom on and off. Keyboard, or on-screen pad on touch. |
| 🌊 **Ebblight** (`#/ebblight`) | A work in progress: an original pixel ecosystem game in a drowned waterworks where light is food. Twelve connected single-screen rooms flood and drain on a 270-second tide. You are a small amphibious animal with a glowing throat sac: graze the lime growth, hide in dens, and keep clear of the Lintels that hunt along the tide line while Floats raft and Studs crust the iron. No sprites or image files: rooms are baked from code into a 39-colour palette at 320×180, animals are procedural rigs with IK, and a WebGL2 pipeline lights it so that every light stops at the water line. Keyboard, or on-screen pad on touch. Add `?debug=1` for the debug panel. Design, art bible and round log live in `docs/ecosystem-world/`. |
| (◕‿◕) **Kaomoji Library** (`#/kaomoji`) | Nearly a thousand kaomoji in 44 categories (feelings, actions, animals, table flips, decorations…). Tap any one to copy it; the toast offers **Save** and **Remix**. Search matches category words ("happy", "cat", "table flip") or the characters themselves ("ω"), and the category chips jump through the list and follow your scroll. **Builder** assembles your own from eyes, mouth, face, arms, cheeks and extras (or shuffle), with tight or roomy spacing, and you can edit the result by hand. **Saved** keeps your collection in `localStorage`, with copy, edit and delete (with undo). **Garden** is a side-scrolling ASCII garden (its own lazy chunk) where you walk, jump, swim and climb ladders as your Builder kaomoji, visit residents (Mochi, Kuma, Grumbles…) and your own saved kaomoji, pet them, feed them berries you pick around the map, and copy their faces. Map, decorations and residents live in `garden-world.ts`. Data lives in `kaomoji.txt`, one per line. |
| 🪴 **Glass Garden** (`#/glass-garden`) | A three.js garden under a frosted glass dome. Opens at night with fireflies and the wipe tool on: drag the glass to clear the frost, drag elsewhere to orbit. Lift the dome, toggle night and auto-rotate, adjust the frost. |
| 🧊 **Soft Cube** (`#/soft-cube`) | A soft, rounded cube floating in a quiet white room. Tilt, turn or shake your phone and it gets rocked around: it slides, tumbles, squashes against the walls like jelly, then always drifts back to the middle and settles on its nearest face. Only a *change* in tilt pushes it, so holding the phone at an angle lets it come home. Turning the phone also swings your view into the room (the room's open front is pinned to the screen edges, like a box behind the glass). The room is shaded analytically in one fragment shader (`room.ts`): rays to the ceiling panel give a real soft shadow, with contact occlusion, colour bleed and a faint floor reflection. Feel and look constants sit at the top of `index.ts` and `physics.ts`. The picker at the bottom swaps what the cube is made of (`skins/`, one file each, discovered automatically; deep link `#/soft-cube?skin=lava`): **Soft** foam, **Water** with a whirlpool inside that splashes droplets and leaves puddles, **Slime** that splats into walls, strings out strands and drips, **Lava** that lights the room and throws embers, and **Rock** that sheds chunks which tumble to the floor. Swipe the picker or open **All** for ten more materials. Slam **Galaxy** into a wall to tear the room open and release its stars, hold **Plasma** against the wall to sustain branching arcs, or grind **Snow** along the floor to break off chunks and leave a drift. Try **Mercury**, **Prism** and **Opal** for reflections and refraction, **Honey**, **Snow** and **Moss** for sticky or shedding surfaces, **Plasma**, **Galaxy** and **Aurora** for moving light, or **Kintsugi** for porcelain that repairs itself with gold. **Rat King** is ten gutter rats knotted together by their tails: each is a rag doll with shell fur that strains away from the knot, gets knocked limp by a slam, squeals, and leaves hair, fleas and grease on whatever it hits. **Beehive** is a coiled straw skep broken open onto its comb, with a colony that walks it, is thrown off by a knock, swarms in anger and flies home, and honey that splats and runs down the walls. **CRT stack** is three loose television sets on cables with live picture shaders that roll, tear, degauss, collapse to a dot and crack. **Bag of marbles** is a string net of simulated glass marbles that bursts open on a hard hit and gathers them back in. **Meat** is a bone-in rib steak from Blender (`scripts/blender/meat.py` rebuilds `skins/meat.glb`) that flops, sticks, peels, smears and draws flies. **Dust bunny** is an almost weightless clump of lint and hair that drifts, sheds tufts and gathers them back up. **Octopus** is modelled, textured and rigged in Blender (`scripts/blender/octopus.py` rebuilds `skins/octopus.glb`): its arms are muscled chains that take hold of walls with their suckers and peel off with a pop, it blanches to match the room when pressed against it, and it inks when slammed. Each skin sets its own body feel (bounce, squash, how far it sinks into a wall). No sensors? Drag to pull the cube. Try `#/soft-cube?skin=rock&sound=1&haptics=1` for optional impact sounds after a tap and short vibrations on supported devices. Add `&quality=0`, `1` or `2` to lock low, standard or high quality. By default it adapts to frame time. |
| 🏚️ **Strata** (`#/strata`) | Draw rough shapes with a finger and they grow into a layered pixel-art world, with wear, moss, roots, cables and lamps that nobody has to place. Any words make a world: type a name and the same name always gives the same place, in one of three settings (Bell Ravine, Glasshouse Drift, Kiln Ward). **Build**, **Carve**, **Grow** and **Place** work at three depths, **Mood** sets time, water, weather and how overgrown it is, and **Again** rerolls only the details. Sun shafts break around whatever you draw, and birds, bats, butterflies and fish live there by themselves (tap to startle them). Pinch to move, tap with two fingers to undo, press and hold to pick something up. **Share** gives a picture, a six-second loop that repeats without a seam (MP4, `ui/loop.ts`), or a link that opens the world alive with **Remix**. Sound is synthesised (`view/sound.ts`) and off until you turn it on in **Mood** or **Look**. Add `?debug=1` for frame times. A world is stored as a small recipe (`engine/world.ts`), rebuilt as 30 slices of voxels in a worker (`engine/bake.ts`) and lit per pixel in WebGL2 (`view/`). Only the area near an edit is rebuilt, and it must match a full rebuild byte for byte: `node scripts/test-strata.mjs`, `node scripts/test-strata-scenes.mjs` and `node scripts/test-strata-wild.mjs` check that, that every name gives a sound scene, and that the wildlife behaves. |

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

The build uses a relative base and hash routing, so `dist/` can be dropped on
any static host under any path. GitHub Pages deploys need
**Settings → Pages → Source: GitHub Actions**.

## Design standards

[`DESIGN.md`](DESIGN.md) sets the bar for interaction design, UX and motion:
touch targets (24px minimum, 40px default), labels vs icons, toggle semantics,
progressive disclosure, feedback timing, motion durations and easing, reduced
motion and a review checklist. UI icons are [Lucide](https://lucide.dev/icons)
(`icon()` in `src/lib/icon.ts`), never emoji. Shared tokens (`--tap`, `--dur-*`, `--ease-*`)
live in `src/shell/shell.css` and can be used from any prototype's CSS.

## Adding a prototype

```bash
npm run new my-idea "My Idea"
```

That creates `src/prototypes/my-idea/` and it appears in the library
immediately — there is no central list to edit. A prototype is a folder with:

| File | Loaded | Purpose |
| --- | --- | --- |
| `meta.ts` | eagerly, in the main bundle | Title, description, icon, tags, accent, order. **Keep it tiny and import nothing heavy.** |
| `index.ts` | lazily, as its own chunk | `export const mount: MountFn = (container, { slug, signal }) => cleanup` |
| `style.css` | with `index.ts` | Imported with `?inline` and injected via `useStyles(css, signal)` so it is removed on unmount. |

The `mount` contract (`src/types.ts`):

- `container` is a positioned, full-size element below the top bar.
- `signal` aborts when the user leaves — pass it to `addEventListener`,
  `fetch`, and `useStyles` and those clean themselves up.
- Return a cleanup function for anything else (timers, animation loops,
  WebGL contexts, workers). It may be async.
- To take over the whole screen, set `data-bare` on any element inside
  `container`: the top bar hides while it's there. Always give people a way back.
- Prefix CSS classes per prototype (`wc-`, `gg-`, …) to avoid collisions.

## How it's put together

```
index.html
src/
  main.ts            hash router: #/ → library, #/<slug> → prototype
  registry.ts        auto-discovers prototypes with import.meta.glob
                     (meta eager, index lazy, memoised + prefetchable)
  types.ts           PrototypeMeta / MountFn contract
  lib/dom.ts         tiny h() helper + useStyles()
  lib/icon.ts        icon() / setIcon() for Lucide icons
  lib/feedback.ts    setBusy() busy state for buttons
  lib/sensors.ts     motion permission (iOS), sensor detection, wake lock
  lib/audio.ts       Web Audio context (playback session) + noise buffer
  lib/haptics.ts     best-effort haptic tick (iOS switch trick / vibrate)
  shell/             library page, prototype host chrome, global CSS
  prototypes/
    wiki-chat/       Wikipedia → stream-chat reader
    glass-garden/    three.js frosted-dome garden
    paddle-bounce/   phone-as-paddle ball game (motion + Web Audio)
    swing-synth/     motion-controlled energy-beam synth
    pixel-room/      procedural pixel room lit by radiance cascades
    ebblight/        pixel ecosystem game: tidal waterworks, food chain, WebGL2 lighting
    kaomoji/         copyable kaomoji library, builder, saved collection, ASCII garden
    soft-cube/       soft cube floating in a room, rocked by the phone's motion
    make-the-cat-dizzy/   library card and local frame for Make Kitty Dizzy!
    four-paws/       four-player dog walks through Hillside Park and two test courses
    carve/           painted snowboarding, steered by leaning in front of a webcam
    noon/            open world where x is the time of day: three days, shadows you can stand on
    darling-street/  walkable watercolour of the streets around 200 Darling Street, Balmain
    pet-the-cat/     furry cats to stroke, with a groom simulation and a real purr
scripts/new-prototype.mjs
```

Stack: Vite + TypeScript, no UI framework in the shell. Individual
prototypes can pull in whatever they like (three.js, a framework, etc.) —
it all lands in that prototype's chunk.
