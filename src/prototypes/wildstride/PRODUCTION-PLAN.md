# Wildstride · Lantern Roads

**Playable release**

[Game and guide](README.md) · [Play Wildstride in Prototype Playground](https://adam-vozzo.github.io/Prototype-Playground/#/wildstride)

The proposal below records the original direction. The shipped prototype keeps the crossing optional. Players can build a home, grow food and outfit themselves in any order. Ordinary work reveals clues. Public projects and the final route require a deliberate order. The lodge, three staffed shelters and their seasonal work carry progression beyond the caravan.

### What we measured

Ten simulation runs with early home improvements reached the caravan in 98–115 minutes at 1×. The routes used both cable choices and included switching to the second crossing. In a separate continuous run from the same start in valley 2102985368, the caravan was home at roughly 101 minutes. Automatic deliveries finished the 36 different seasonal jobs near minute 296. The ranger celebrated Lantern Night and went on to plant all 17 cairns by minute 563. These are simulation times including independent travel, repeated chores and the seasonal growth cycle. The controls allow 2× and 4× play. This is not a measurement of human playtime.

The 304 m valley supports an open-ended life after the last planting. The working ferry, suspended mine, chapel, regional shelters, tower, signal line and two convoy routes replace the earlier single-prop recoveries. The proposed tunnel layer and a strict 24-episode story were left out as the design moved toward autonomous survival. The artistic lighting uses local and precomputed fill, atmospheric scattering, shadows and post-processing. Physical phone performance and the five-person onboarding target need field testing.

**Production proposal for review**  ·  29 December 2026  ·  Playable baseline `b7518fcb`

[Art direction and lighting](ART-DIRECTION.md) · [Enshrouded research](ENSHROUDED-STUDY.md) · [Current game](README.md)

> “I could see that broken bridge from the first clearing. Hours later I watched a line of lanterns cross the valley on the route Moss and I opened.”

**Test the same crossing twice before building the rest.** In the first encounter the ranger must get across a ravine. In the second, a flock must get across it. A climbing line solves the first problem. Seeing the sheep stop at the edge should make the player understand the second without a tutorial. This is the test for a longer game.

## The decision

Keep the red hood, Moss's pale coat and red scarf, the low-resolution forest, the brass clock and the relief map. Keep four large orders, automatic travel and work, tap-to-target resources, camera orbit and zoom, live Map and Pack, and no ground walking, Camp or Lake screens. Prioritise a clear view of the current action, then landscape composition, then spectacle. A player who looks away should come back to a small discovery or a safe decision.

My recommendation is to give the player **authority over where the valley grows**. The ranger handles how to get there. The player chooses which sight to investigate, where scarce equipment gets installed and who gets a safe passage first. Ordinary work should remain satisfying to watch unattended.

### Where the current build runs out

In the supplied frame, **Forage · Full** and **Explore · Cleared** take half the action bar. The remaining two choices are place names. The tree disappears when the camera crosses it, so an order can appear to point at an empty ring. The richer silhouettes are all close to the camera. Little above the treetops explains which horizon matters.

I loaded the offline build at seed `2102985368`, changed the destination, ordered a chop, orbited, inspected Pack and checked all three relic sites. The shrine, boat and mine are readable objects, but each encounter ends within a few steps of its central prop. When every pair of materials automatically solves an entire region, the decision ends at the map pin.

| Current milestone | Median at 1× |
| --- | ---: |
| First gear equipped | 29.2 s |
| First relic recovered | 58.5 s |
| All three relics | 3 min 46 s |
| Bell repaired | 4 min 22 s |

Two independent measurements agreed on the 48-run medians. About 220 seconds of the median run involve movement. Tripling even **every** duration would yield about 13 minutes. Longer walks and bigger recipe counts would amplify the weakest part of the current game.

## First playable target · 18–22 minutes

| Target time | What the player sees and does | What should be different afterward |
| --- | --- | --- |
| 0–2 min | The bell rope in Birch Vale has been cut. A distant bell sounds. Lanterns move toward the broken span. Moss noses a strand of blue wool on the fence. **Follow Moss** is gold. **Check tower** is the detour. | The shepherd has led the travellers to shelter. “The bridge is gone. They're still following the bell.” The tower's arched break is visible from either route. |
| 2–5 min | At the old mill a lantern is moving behind the stopped wheel. Follow the rope across the dry service walk or lever the sluice from the bank with a fallen branch. The ranger gathers and works. | Iva, the ropewright, steps out. She starts the wheel. Lowering the water exposes a ladder, still out of reach across deep mud. The new **Braid line** order shows what she needs nearby. The first few useful discoveries should arrive within a minute each. |
| 5–8 min | Iva hooks the finished line to the ranger's pack. Moss races to the old cable post. Tap **Cross the cut**. The new line and the ranger's weight carry the reveal. | The ranger can cross any pegged gap. From the far bank the player sees a high winch, a flooded path and a bell turning in the wind. |
| 8–14 min | The flock cannot follow. One load-bearing cable is ready. **Rig lift** opens the high route for the flock in small groups and later ore. **Tow ferry** opens the lower route for the flock together and later wagons. | Show the difference before spending. Never auto-spend on this fork. Either solution works now. A spare drum guaranteed at the Red Crags mine later funds the other crossing. |
| 14–22 min | Follow the first sheep across, or have Moss scout while the shepherd works. The shepherd returns a torn survey flag bearing the same mark as the silent tower. | People use the new crossing unprompted. The map shows a working link. If the ranger returns by the new crossing, **Replay trail** shows both paths. A shepherd-only trip stays out of the ranger's history. The first regional kit is in view. |

This slice tests the premium art treatment in one clearing, the mill, two crossings and one overlook. Build two real approaches and endings. Offer only useful actions. For example, when the flock stops at the ravine, show **Rig lift · High route**, **Tow ferry · Wagon route**, **Scout bank · Moss**, **Map · Compare paths**. Move progress totals to the objective. If the pack is full or no reachable cairns remain, show a relevant job or a hint about the nearest unsolved barrier.

### How autonomy works

- **Immediate.** Gold marks the ranger's next step. A tap acknowledges instantly, finishes any committed contact once and changes the plan. Ordinary tasks select tools, gather and craft automatically.
- **A little later.** A new sight, footprint, sound or person offers a useful detour. An optional **Resume** order remembers the previous intention. Moss can find alternative entrances and point with his body.
- **Consequential.** Spending a unique part, picking a public route and beginning the finale require the player. While undecided, the pair scout safe ground, gather useful supplies up to capacity, then settle near the choice. No forced menu, repeating full-pack loop or offscreen death.
- **Survival.** Berries maintain pace. A packed meal later buys an exposed shortcut shown before departure. Ordinary safe routes always work. A storm can redirect a journey to a sheltered path. A missing coat still blocks the snow line even in good weather.

## Growing from a walker to a guide

Each permanent tool needs a visible form, an immediate use and a second use somewhere familiar. New ordinary materials reveal plans automatically. First-time discoveries unlock techniques. Avoid a separate currency for each system.

| Before | Permanent change | First use | Earlier place to revisit |
| --- | --- | --- | --- |
| Can only gather nearby and walk easy ground | Coiled line and shoulder hook | Cross paired posts at the mill | Descend below the broken span |
| Cold stops progress at the shelter | Wool mantle with brass throat clasp | Reach the ice shrine | Stay above the mill in falling snow to follow tracks |
| Deep mud closes the reed beds | Waxed gaiters with pale stitching | Follow the ferry rope through the mud | Reach the muddy ladder below the mill wheel |
| Loose cliffs defeat the ranger | Twin picks carried outside the pack | Traverse the quarry face | Reach the tower's upper bell chamber |
| Only the ranger can use a difficult path | Iva's cable drum and working crew | Reopen a lift or ferry | Return with tools, people and freight |
| Fog conceals safe exits | Hooded signal lantern and shutters | Signal another relay through the mist | Read brass reflectors at previously empty cairns |
| The ranger must lead each passage | A linked chain of staffed beacons | Send a party along a proven route | See traffic taking the route while the ranger explores elsewhere |

Keep **Frostfell, Reed Marsh and Red Crags** open in any order once the tutorial crossing is complete. At the first safe border show the blocked action, the missing kit and its effect. For example, **Sew coat · Cross the snow line**. The ranger can source all three base kits without stepping into a locked biome. Use existing wool/flax, wax/flax and flint/timber recipes as starting points. Test optional, switchable priorities later. **Track** favours clues, **Rig** favours shortcuts, **Shelter** favours low exposure. Core traversal remains available to everyone.

## A four-hour story to test

A storm has torn down the viaduct. The local keeper cut the rope to stop people following its signal. She cached the clapper at the chapel and took the spare rope to the ferry. The cracked rim needs copper from the mine. An unattended wind bell on the far side still repeats the old crossing call. The mystery changes from who is ringing to how to guide the people who are listening.

The following is a **content budget at normal speed**. Each numbered journey needs a distinct problem, an optional diversion and a lasting result. The player chooses the order within each region. The groups describe dramatic pacing. They are not a compulsory chain of waypoints.

| Act and target | Expeditions | Payoff in the world |
| --- | --- | --- |
| I · Broken span, 0–20 min | 1. Rescue Iva. 2. Move the flock. | A working mill and one public crossing. A second bell calls from an empty ridge. |
| II · The local bell, 20–75 min | 3–4. Follow winter tracks and release the clapper from a glacier chapel. 5–6. Find the high-water mark and free the ferry's old bell rope. 7–8. Descend through the suspended mine and reforge the cracked rim. | Six site problems in three interchangeable pairs. The repaired bell rings. Another bell answers with precisely the interval the keeper tried to silence. Lights head for the gap. |
| III · The answering ridge, 75–145 min | 9. Read the keeper's cut marks. 10. Trace a covered channel. 11. Reopen a workers' gallery. 12. Hoist a signal lens. 13. Align the ridge mirrors. 14. Find the wind-driven repeater. 15. Silence its false call. | The tower's upper window now frames a stranded winter caravan. The player understands why silence alone cannot get anyone home. |
| IV · A road for others, 145–210 min | 16. Survey the load-bearing route. 17. Move the forge. 18. Shelter the orchard. 19. Repair a weather station. 20. Mark the lee side of the pass. 21. Send the first load through. | If both crossings work, choose the caravan route. On the high route, split freight into baskets and reload a waiting wagon on the far bank. On the low route, fit storm shutters and tow loaded wagons. |
| V · The crossing, 210–240 min | 22. Scout the whiteout with Moss. 23. Pass the signal between crews. 24. Bring the last party through. | The opening view returns. This time the lights turn away from the broken span and move along the player's route. Across the valley the shepherd answers with a handbell. The world stays open. |

A party waits under cover if the player looks away. Maintain pressure through visibility, sound and who is waiting. No real-time rescue deadline. Keep dialogue to a short line at the point of discovery. The player can revisit the evidence on the map.

**Feasibility check.** Four hours means 24 expeditions averaging ten minutes. A 305 m valley is about two minutes across at the current fed pace. Fund the next district only when two finished expeditions earn their length through different decisions. If the honest median stays at four minutes per expedition, that is a 96-minute game. Rebudget content or ship the shorter length. Measure at 1× and 4× separately. Four hours of accelerated simulation can fit into roughly an hour of wall time before choices and scenes.

## A world that gets larger as you learn it

**Sizing assumption for review.** Triple the playable surface. With a circular footprint, radius 88 m becomes 152.4 m, roughly 305 m across. Tripling the diameter to 528 m would give nine times the area. Do a rough terrain and visibility test at both sizes before committing scenery. Count navigable surface, excluding decorative cliffs. Keep the opening clearing dense.

Author the geography, approaches and rewards first. Vary incidental groves, wildlife routes, gathering patches and a few tested entrances by seed. Every landmark gets a distant silhouette, a close interaction, a lower or upper route and a visible restored state.

| Landmark | Far view | At its feet | Later use |
| --- | --- | --- | --- |
| Birch Vale | The missing arch frames a turning bell | Cut rope, fresh tool marks and abandoned handcart | A public route curls past the old approach |
| Reed Marsh | A tipped mast against a pale bank of fog | A rope leads inland above the flood line | A working towpath under the mill |
| Red Crags | A crane spans an empty quarry | Wind moves an unloaded chain over a shaft | An ore lift takes workers up the cliff |
| Frostfell | A roof ridge protrudes from a suspended ice shelf | A buried nave has a warm air vent | Open a sheltered passage above the storm |
| The far pass | A line of lights with a conspicuous gap | The wrong bell keeps turning | The route lights in the order the player connected it |

### Replay trail

Place **Replay trail** beside the map controls. [Nintendo’s account of map history](https://www.nintendo.com/en-gb/News/2017/May/The-Legend-of-Zelda-Breath-of-the-Wild-The-Master-Trials-DLC-revealed--1219205.html) is the interaction reference. Open on the most recent outing with **Whole journey** and chapter jumps. Keep the live red diamond moving. Draw recorded positions as a pale stitched line behind a hollow brass cursor, leaving the planned path dotted. Label both cursors by shape as well as colour. Provide play, pause, scrub, speeds, previous/next milestone and **Live**. Fit a whole outing into about 20 seconds by default. A timestamp and event labels explain compressed waits.

Keep orbit and zoom live. Selecting a past event shows a short label. Only **Live** restores destination controls. End playback at the captured endpoint. Do not move the actual ranger, consume items, reissue orders, replay rewards or freeze the world. At stacked crossings use the recorded floor, with a dashed underground trace. A first-time player sees “Your trail starts when the ranger moves.”

The existing [discovery list](roam.ts) stores unique cells and loses return trips. Record timestamped positions as the ranger moves, including every turn, arrival, interrupted order, layer change and milestone, with a maximum gap of 2 m while walking. At 2.64 m/s for four hours, distance sampling alone could add about 19,000 points. Delta-code positions and elapsed time. Aim for under 1 MB per campaign, measured after serialisation. Store route/layer ID, height and gear changes. Pin event points during simplification. Append compact chunks in local storage or IndexedDB after a persistence test. Keep a small active tail in the save, include history in export, cap at a tested budget and handle quota failure without losing the game. Older saves retain discoveries. Start a trace at migration, clearly marked. Never invent a historical path.

## Delivery order

| Step | Owner and parallel work | Exit test |
| --- | --- | --- |
| 1 · Establish the look | Art lead owns one birch, one rocky bank, ranger, Moss and one tool. Rendering lead tests dither, bounce and fog on that scene. | Fixed-seed comparisons pass the [shot list](ART-DIRECTION.md). The hood is visible between two trunks throughout a full orbit. |
| 2 · Prove scale and memory | World lead blocks out both footprints. Simulation lead versions saves and starts recording actual motion. Map lead builds the replay controls. | Compare a detour and a shortcut before and after save/load. One entrance passes beneath another. No lost visits or phantom orders. |
| 3 · Finish the mill | Environment and animation leads build the two approaches, Iva, wheel and flock. Narrative and systems leads own the choice and consequences. | Two playable solutions, one earned reveal, a working return route. Test with five unfamiliar players with no spoken tutorial. |
| 4 · Validate a regional pair | The next team builds one full gear gate and landmark, then revisits the mill through a new entrance. Independent review checks pacing, quality and feasibility. | All four buttons earn their space. Players can name the upgrade's second use. Publish measured time, detours, idle behaviour and device performance before scaling production. |
| 5 · Expand and finish | Produce remaining districts in small batches. A reviewer who did not author the scene owns its acceptance capture. | Verify all six regional orders, both cable choices, 1× and 4×, returns from older saves and the final procession on the actual chosen route. |

**Engineering dependencies.** Use one versioned world definition across [geography](geography.ts), [navigation and persistence](roam.ts), [terrain](basin.ts), [distant scenery](basin-horizon.ts), [map](valley-map.ts) and [relief](valley-relief.ts). Replace fixed 177² navigation, 44² discovery, hard-coded site limits and four-pin assumptions. Current density would give about 1,521 sites against a 1,200-ID load limit. Key sites by stable identity. Preserve old seeds and completed objectives in a tested migration with an untouched backup. Replace global 16-bit terrain indices before increasing tessellation. Share boundary samples and normals across locally indexed tiles. Retain spatial bins for obstacles, stream visible detail and keep distant landmark silhouettes. Layered paths need explicit bridge and tunnel connections. A height function alone cannot describe both.

**Go or revise.** Target four of five fresh players recognising a blocked route and its remedy, three choosing a detour without prompting and four identifying the changed crossing on return. After two minutes away they should be able to say what the ranger did. If they only follow gold, improve the view and the consequence before adding objectives. If the crossing feels automatic, let the player decide the destination of the first cable sooner. These are proposed decision thresholds for a small formative test.

**Evidence and method.** Review used the supplied Birch Vale frame, the current playable build, three independent reviews, [GAMEPLAN](../../../GAMEPLAN.md) and [GAMEFEEL at c113f2c4](https://github.com/Adam-Vozzo/Prototype-Playground/blob/c113f2c4/GAMEFEEL.md). The simulation test used seeds 15, 16, 32, 73, 2102985368, 2800430982, 4953283 and 42. Each fresh state chose all six permutations across runs. Advance in 0.1 s steps. Choose the next region immediately on recovery and seek the tower after the third. All 48 finished in 220.8–306.0 s. These are simulation results. Human comprehension, hardware costs, visual quality and proposed campaign length remain untested.
