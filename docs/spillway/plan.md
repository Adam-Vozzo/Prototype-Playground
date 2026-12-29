# Spillway

[Play in the library](http://127.0.0.1:5173/#/spillway) · [Opening](start.webp) · [Earlier delivery bay climb](crossing.mp4) · [Run, slide, mantle and kick with sound](run.mp4) · [Miss and recovery](miss.mp4) · [Fast opening](speed.mp4) · [Visual review](visual-review.md)

The sea is the destination. The roofs are yours to choose.

## Before changing the buildings

Follow [the builder instructions](../../GAMEPLAN.md#before-modelling-a-player-facing-object) before modelling and [the route survey](visual-review.md) after placement. Use the same concrete finish across a slab and its supports. Keep wear tied to water, exposure or foot traffic. Reserve orange for running cues and moving equipment. Extend the existing assemblies for doors, glazing, stairs and rails. Check a new variant at arm's length before the generator can repeat it.

For a closed service entrance, start with the [steel frame and hinge arrangement](https://steeldoor.org/wp-content/uploads/2020/04/Introduction20to20Steel20Doors20and20Frames-1.pdf#page=3) and [exit hardware](https://us.allegion.com/content/dam/allegion-us-2/web-files/von-duprin-/information-documents/Von_Duprin_98_99_Series_Cut_Sheet_113139.pdf#page=1). At the quay, the concrete returns take the handrails. A separate folded steel frame carries the hinged leaves. Keep both bar mounts on solid steel below the inset wired glass. Leave room between the push pad and the backing channel. Keep the moving edges clear of the fixed rails. Model the sill, drip and hinge barrels before adding fasteners. The closed assembly is scenery.

The builder installing the entrance owns the whole landing, including joints that cross files. [The door kit](../../src/prototypes/spillway/quayExit.ts) supplies the shared leaves, hardware and casing. [The quay](../../src/prototypes/spillway/arcadeQuay.ts) sets the opening, rail ends, decking and café frontage. [The tower](../../src/prototypes/spillway/works.ts) takes a single leaf on a narrow balcony. The double exit has a 2.34 m opening, a 26 mm threshold, two 1.012 m leaves and push bars at 1.035 m. The rail centres are 1.4 m either side of the opening centre, outside the moving leaves.

**First example.** Before multiplying it, use `node scripts/qa-spillway.mjs --builder bridge 8`. Open `spillway.local/builder/bridge-8/review.html` and compare the two hands. Inspect the exit, latch, return, corner, café, pull and serving hatch at native resolution. Use the neighbouring views to check depth and walk past the joint in play. For the single door, use `--builder tower 1`. Supply a view prefix and City seed for another assembly. Add a camera and a fit check when the current ones miss the part. Record the weakest view, the correction and the same view after the fix. Then run the independent survey.

## The playable

One first-person descent through a sunny, overgrown hydroelectric complex. **City, seed 1** travels 589 m down the valley and loses 124 m of elevation. The first 85 m let players choose between a high garden, the sluice or a long staircase beside the falls. The distance counter reports progress along the valley. A detour across a building adds to the distance travelled. The next districts change order, length, slope, turns, obstacles and handedness with the seed. The final channel always leads to the sea.

Choose a layout and seed before starting or from pause. **City** mixes roof crossings, gardens and tight streets. **Flow** gives more space for a run-up and has longer jumps. **Switchbacks** favours sharper bends and narrower passages. On City 1 the two service streets begin at 85.4 m and 460.45 m. Their entrances face opposite ways. Each one has three ways in, a crossing over open water and a turn out of the block.

The brief sets the downhill goal, first-person movement, brutalist architecture grounded in the world, sunny outdoor light, procedural courses and minimal presentation. The waterworks, time trial and per-course records are design decisions to evaluate. Keep it to one descent at a time.

### Boosts

Take a high or outside line and land on the green chevrons facing downhill. The plate accelerates you along your approach to 24 m/s (86.4 km/h). The green meter counts down 1.5 seconds. The speed limit eases back to 19 m/s (68.4 km/h) over the final half second. Turning, braking and collisions can cost you speed sooner. A pad fires once per pass. Jumping over it or crossing it sideways gives no boost.

For a first attempt, choose **City 1** and take the left garden. Aim for the inside edge of the roof after the second jump, then turn toward the main path. Other placements reward taking a service roof, getting on top of a wall, landing wide at a viaduct or crossing the outer shoulder between two roof jumps.

### Gravity in Bloom

Spillway's original instrumental album runs for about 31 minutes. The [Descenders soundtrack](https://store.steampowered.com/app/1079460/Descenders_Soundtrack/) suggested liquid drum and bass for the downhill rhythm. The 12 new recordings were generated with Sound. Their stereo mixes were trimmed, level matched and encoded as separate MP3s. The library streams one song at a time. The standalone HTML includes all twelve.

Choose a song and set the music volume in **Course settings** or **Pause**. Set music to zero to keep only the sounds of the city and runner. **Mute** silences both. During a run, press **N** to skip. A retry keeps your place, a pause stops the track, and a new visit picks up with the next song.

| Track | Length | Track | Length |
| --- | ---: | --- | ---: |
| 01 · Sun on the Sills | 2:33 | 07 · Shallow End | 2:09 |
| 02 · Slipstream | 2:32 | 08 · Service Lift | 2:34 |
| 03 · Ferry Windows | 2:37 | 09 · Salt on the Lens | 2:49 |
| 04 · Pressure Garden | 2:36 | 10 · Floodgate | 2:27 |
| 05 · Cut Across | 2:14 | 11 · Daybreak Relay | 2:53 |
| 06 · Open Circuit | 2:54 | 12 · Water Level | 2:41 |

Run `node scripts/test-spillway-boosts.mjs` for pad contacts. For music, build with `node scripts/build-spillway.mjs`, then run `node scripts/test-spillway-music.mjs` with Playwright available. Pass the library URL ending in `#/spillway` as an argument to also check loading and teardown.

### Comparing courses

City 1 keeps the original teaching run. The generator chooses a sequence of places and uses separate settings for slope, turns and obstacle density. Reroll looks for a change in each of the first two districts and in the finish. Loading the same seed and layout reproduces a run. The eight opening types include the four below, the apartment roofs (City 6), the atrium (8), the delivery yard (10) and the wall crossing (11).

| City seed | First decision | Last decision |
| --- | --- | --- |
| 1 | Take the sluice, stairs or high garden. | Link a slide and jump through the [paired rings](coast.webp). |
| 2 | Descend under the [station](station.webp) or chain the elevated jumps through the concourse. | Slide through the boathouse and carry the bend to the [ferry pier](pier.webp). |
| 3 | Cut through the arcade or take its upper gallery. | Vault the intake or sprint around the planting, then jump to the [sea garden](garden.webp). |
| 17 | Follow the descending switchback, cut through the service alley or change routes at the [viaduct](viaduct.webp). | Read the [turn at the first edge](lockLaunch.webp) and chain three jumps to the [tidal locks](locks.webp). |

The last 14 m of level paving, timing mat and access to the baths stay familiar. The approach and destination above the paving change together.

| Read | Try | Consequence |
| --- | --- | --- |
| A tree on a cylindrical intake | Stay close on either side for the [direct jump](lip.webp), or go wide | The left wing leads to two garden jumps. The [right stair](east.webp) reaches the first ring without a jump. Cut through the [shared court](crossing.webp) to change sides. |
| Orange lip above a gap | Jump close to the stripe | Land on the lower roof. A miss returns you to the last checkpoint with the clock running. |
| [First workshop on City 1](block.webp) | Go left to vault the [pipe bridge](alley.webp), slide through the [delivery door](delivery.webp), or jump onto the 1.08 m [loading dock](loading.webp) on the right | The low routes double back through the alley. The high route uses an awning and [two roof jumps](cut.webp). A running jump clears the first step without a mantle. |
| A sluice gate with downward chevrons | Hold slide through the slot | Gain speed on the slope. Releasing early keeps the player tucked until clear. |
| An intake rising through the arcade | Hold jump and push into the lip, or use the open lane | Catch the edge and climb onto the intake. A clean line past its side avoids the climb. |
| [Stairs beside the arcade](landing.webp) | Climb [two flights](stairs.webp) to the gallery | Stay level or mantle to the [upper roof](summit.webp). Cross the grating or drop through the [skylight](lantern.webp) to rejoin the street. |
| A painted wall opposite a lower roof | Jump beside the wall and kick, or hop via the pump room | Trade a two-jump recovery route for one longer crossing. The next crossing reverses the wall. |
| The roof over a striped wall | Jump out from the numbered building, then follow the twin orange marks | Turn across the [19 m gantry](gantry.webp) to the other gallery or drop onto the pump room midway. |
| [Double rings framing open water](coast.webp) | Link the final slide, bend and jump | Cross the line and practise the same seed or generate another. |

**Controls.** Click Start descent. WASD runs, mouse or arrows look. Space jumps and Shift or C slides. Hold Space into a ledge to mantle. Release early to let go. Tap Space on a wall for a manual kick or keep holding for assistance. Tuck in the air to skip attachment. Hold slide and jump to hop on landing. Press jump within about 100 ms of landing while moving and steering along your line to earn extra speed. Stay tucked and turn gently to carry it. R retries the checkpoint. Shift+R restarts. Esc or P opens pause, where you can hide the crosshair, mute, reduce motion or change courses. On touch use the left stick and drag the scene to look. Jump and Slide can be held together. Checkpoint is available in pause during a touch run.

## Reference decisions

| Reference | First pass | Current direction and next check |
| --- | --- | --- |
| [BETON BRUTAL](https://store.steampowered.com/app/2330500/BETON_BRUTAL/) | Monumental formwork and pockets of green | Contrast heavy concrete with small flowers, damp edges, ivy and layered crowns. Check the [bed](grass.webp) and [canopy from below](canopy.webp) as closely as the [skyline](city.webp). |
| [Haste](https://store.steampowered.com/app/1796470/Haste/) | Momentum carried into a landing | Catch the downhill slope in a slide and spend that speed on another jump. Test whether a player can tell a well-timed landing by feel. |
| [VHOLUME](https://store.steampowered.com/app/4131730/VHOLUME/) | A painted wall shortcut | Use the [interior](arcade.webp), an exposed [wall](wall.webp), its roof and lower terraces to offer different routes through the same building. Test turning across the street, chaining slide hops and declining wall contact. See the developer’s [wall-run advice](https://steamcommunity.com/app/4131730/discussions/0/565919334593129460/) and the [slide-hop discussion](https://steamcommunity.com/app/4131730/discussions/0/563659628006802205/). |
| [Descenders](https://store.steampowered.com/app/681280/Descenders/) | Downhill commitment | Use [directed generation](https://www.youtube.com/watch?v=K9MEkzQB2hI) and [independent track parameters](https://www.pushsquare.com/reviews/ps4/descenders) to change how frequently a runner has to turn, jump or set up a landing. Compare the first choices, full district order and final actions across seeds. |
| [Mirror’s Edge](https://store.steampowered.com/app/17410/Mirrors_Edge/) | First-person framing and selective colour | Build the playable line into complete roofs, arcades, service balconies, an [upstream headhouse](behind.webp) and a [powerhouse](portal.webp) overlooking the [sea](sea.webp). Look away from the route and check that the architecture still makes sense. |

The [water surface](swell.webp) uses intersecting swells, smaller wind ripples, sun transmission through wave crests and foam around piers. The inspiration for compression and scattering comes from Rare’s [technical art presentation](https://history.siggraph.org/wp-content/uploads/2022/09/2018-Talks-Ang_The-Technical-Art-of-Sea-of-Thieves.pdf). This prototype evaluates a small set of waves analytically and samples a precomputed wind field.

Buildings, level layouts, planting and audio are original. The 2K diffuse, OpenGL normal and packed ambient occlusion, roughness and metalness maps come from [Concrete Wall 009 by Charlotte Baglioni](https://polyhaven.com/a/concrete_wall_009), [CC0](https://polyhaven.com/license). The game stores WebP versions locally. The concrete and road paint share surface relief. Glazing and enamel have separate finishes. Warm directional light, shadowed mist, reflections, contact shadows and occlusion from the surrounding roofs separate the open terraces from the sheltered passages.

## Architectural checks

The [visual review](visual-review.md) shows the rejected shapes, the revised models and the checks that reproduce the faults.

- The old marker cut through a planter. [Recessed timing lights](timing.webp) now occupy the walking surface. Check their fit on a grade. The [rail](rail.webp) returns to a foot plate, and the [windsock](sock.webp) hangs from a swivel with a circular mouth.
- The old strips of glass ran behind concrete ribs. Each [window bay](glazing.webp) now has a frame, reveal, sill and view-dependent room effect. The apparent rooms and service doors are decorative. The arcades, stairs, rooftop gardens, galleries and bridges are playable.
- Compare [direct light](start.webp), the [shutter in shade](portal.webp) and the [powerhouse ceiling](overhead.webp). The light sources have brackets and housings. Cool fill shadows separate the concrete faces. The white chevrons retain contrast under cover.
- Turning roofs used to intrude into the street at bends. Side slabs now split at the same corners. The regression compares both ends of each shared interval. The steel approach plate covers the narrow triangular opening at the wall entrance.

## Playtest record · 29 December 2026

- The first build allowed holding slide from the start to clear the early gaps. Long slides now lose speed. Flat running fell from 12.4 to 7.2 m/s, roughly 26 km/h. The speed display measures horizontal velocity. Short tucks, landings and wall kicks can exceed the running speed. The current cap is 19 m/s (68.4 km/h), up from 13.5 m/s.
- The first gap originally read as continuous pavement. Compare the earlier [obscured](before.webp) and [exposed](after.webp) landing. Preserve a view of the opposite face. Check the [arch approach](arch.webp) and [shutter at contact](shutter.webp) for overlapping paint and split chevrons.
- A reverse jump could pass through a rising roof. The controller now checks the previous floor height too. A player grazing the wall entrance in the first wall crossing could stop on its leading corner. A flared entrance guides the player alongside it. Both cases have regression tests.
- The original repeated scrape is now softly filtered continuous friction. The falls pan with the view, the sheltered galleries return short shoe reflections and surf takes over at the finish. None of the three captured replays clipped.
- Pressing jump 400 ms after starting the sideways garden climb used to lose the input. A fresh press can now use the 150 ms buffer while the climb finishes. A tap 250 ms after takeoff beside a painted wall is held until there is enough clearance for the kick. The 60 Hz checks exercised 23 walls and five intake openings.
- The longer course has separate local records for each layout and seed. Earlier best times remain stored under their original keys.

**Reproduce.** Run `npm run dev` or build the self-contained file with `node scripts/build-spillway.mjs`. On Node 24, run `node scripts/test-spillway.mjs` for the main lines and `node scripts/test-spillway-terraces.mjs --generated` for the outer routes. Run `node scripts/qa-spillway.mjs` with Playwright and Chromium installed for the rendered regression. `SPILLWAY_PLAYWRIGHT` can point to an existing Playwright package. That check writes the world collision shapes, generated camera views and a review sheet to `spillway.local/inspection`. Review them against the [gameplan checks](../../GAMEPLAN.md#check-the-views-a-player-can-reach). Camera captures alone cannot prove that a surface supports a landing.

**Results.** Both primary routes passed on 256 seeds for each of the three layouts before scenery. Ignoring handedness and decoration, City produced 256 distinct district orders, Flow 255 and Switchbacks 256. Each layout included all eight opening types and four final action sequences. Counts measure variation in the plan. They cannot tell us how distinct the runs feel.

Both primary and both outer routes reached the finish on 19 City courses with scenery. The intake courses added ten crossover runs. Both primary lines and the high alley crossings also passed on Flow and Switchbacks seeds 1, 5 and 42. The side routes touched at least 19 roofs per run. The tests covered 24 arcades, 23 gantries, 26 upper gardens, 8 raised concourses and 153 viaduct runs.

High routes through the service yards passed 3,450 generated runs at 30, 60 and 120 Hz and 99 more with scenery. The running jump cleared the first step without a mantle or a speed loss above 0.01 m/s. The speed replay reached 68.4 km/h. The first 85 m took 6.43 seconds on that line. The single-file build passed offline seed changes, reroll, persisted crosshair settings, pause and resume.

An earlier real-time Chromium keyboard replay of City 1 finished in 1:31.68 with zero falls at 1440 × 900 on Windows with an RTX 4090. In that run the 95th percentile frame interval was 7 ms and the slowest frame took 27.8 ms. The replay read position from an instrumented build and sent keyboard events. Restart and saved time worked. The clips use 30 fps input replays with a matching offline Web Audio clock and predate the latest architecture.

**Open question.** Can a new player spot the side routes and later switch between levels without stopping? Watch two uncoached runs, including one on a fresh seed. Check whether the player sees the stairs in time, understands the markings and chooses where to drop. Automated runs leave human feel, headphone comfort, physical phones and slower GPUs unverified. The generator recombines authored districts, and the tests sample a subset of seeds.
