# An ordinary computer · 29 December 2026

## What we actually tested

One muted headless Chromium tab, ANGLE D3D11 on an RTX 4090, with other work on the same machine. Nobody has measured a laptop here. These are costs and comparisons. They do not predict its frame rate.

At revision `176fbffa`, enter every room at its ordinary starting point, let its neighbours arrive, then take four headings a quarter turn apart. Keep the highest sum of draws and thousands of triangles for each room, then rank those sums. That is a reproducible way to find busy pictures for timing. It gives equal weight to one extra draw and 1,000 extra triangles by convention. It can miss busy moments away from the entrance, particularly fights. All draws include finishing passes and the corner map. The picture here is 1,920 × 1,080, with the world at 1,280 × 720, four samples. Browser zoom and device density do not multiply that buffer.

| Entrance | Draws | Triangles | Lamps¹ | Programs | 2D textures, MiB² | Turn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| The Berth | 244 | 707,556 | 140 | 59 | 29.3 | 2 |
| Washing Day | 271 | 669,342 | 180 | 59 | 42.1 | 1 |
| The Storm Cellar | 209 | 683,167 | 115 | 59 | 51.2 | 2 |
| The Sword-Arm | 213 | 674,965 | 9 | 59 | 51.2 | 2 |
| The High Racks | 225 | 660,972 | 188 | 59 | 42.0 | 3 |
| The Case-Makers | 240 | 641,342 | 185 | 62 | 45.3 | 2 |
| The Slate Field | 183 | 696,595 | 80 | 59 | 51.2 | 3 |
| The Low Racks | 234 | 643,844 | 162 | 59 | 41.3 | 0 |
| Spindle Wood | 209 | 668,107 | 212 | 59 | 42.0 | 3 |
| The Roost | 187 | 680,979 | 65 | 59 | 51.2 | 3 |

¹ Registered lamps in resident rooms. Only four feed the live lighting shader. Shadow maps have no pass here. The walls already carry their shadows. Moving shadows are soft ovals and also tell you where a jump will land.

² GL storage requested, including colour textures for the render targets. The first sweep counted 2D only. Add 3.67 MiB when the 44-layer, 128-square landscape atlas and its mipmaps are up. Buffer counts exclude driver padding and browser compositing. “Turn” counts quarter turns from the starting yaw.

## An hour of rooms

156 rooms plus six revisits, 4,040 seconds of game time. Travel between rooms by the game's own arrival routine. Run play at 60 ticks a second, with the camera drawn for the four headings and every five seconds during each stay. This exercises loading and disposal, not an hour of continuous drawing or ordinary input. Force a collection every tenth arrival. Heap figures are for the main isolate only. Memory used by workers, the driver and the rest of the browser is unknown. Backing storage can also hold the CPU copy of a GL buffer. Do not add the columns to infer total RAM.

| Arrival | Game time | JS heap, MiB | Backing storage, MiB | GL buffers, MiB | 2D textures, MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Town | 0m23 | 37.1 | 125.8 | 61.7 | 24.9 |
| The Outside of It | 59m14 | 96.9 | 204.8 | 69.6 | 52.4 |
| The Dents | 63m03 | 63.6 | 224.5 | 76.4 | 53.4 |
| Heap, return | 67m20 | 73.4 | 236.5 | 72.7 | 53.5 |

Backing storage grew over the sweep. There is no second full lap to establish whether it levels out. The highest requested geometry storage was 96.9 MiB at the Eaves. There were 59–62 linked shader programs. Even the quietest room still paid for the scene target, two bloom targets and the final grade.

## New resources during the sweep

Window resource timing, encoded response body bytes, attributed to the arrival window in which the request began. The test harness bundles game code ahead of time. Neighbours can fetch their models in advance and workers fetch resources separately. This is not the published game's download size.

| Room | Bytes | Room | Bytes |
| --- | ---: | --- | ---: |
| selvage.mooring | 178,048 | thrums.heap | 184,628 |
| thrums.combings | 46,516 | thrums.stair | 247,900 |
| thrums.ropewalk | 499,572 | thrums.fringe | 111,664 |
| thrums.pipe | 57,016 | drifts.lintgate | 449,604 |
| drifts.drums | 249,636 | creel.lowracks | 42,128 |
| creel.turning | 247,836 | creel.spindles | 153,408 |
| dye.ventfoot | 33,172 | dye.mixing | 130,972 |
| moth.hem | 123,384 | harness.bellmaker | 229,212 |

The other 140 rooms had no additional window resources recorded. First and repeat times to control on a 20 Mbit/s connection remain unmeasured.

## Following up the expensive entrances

In a second pass on `25a69e80`, return to those rooms with the same quarter turn from the arrival camera, then freeze the picture. Neighbours, the starting camera and the cast vary with the preceding room. Compare **within** these pairs. The first survey above determines the order only.

“Before” draws all eight sections as before, subject to their original sphere tests, and resolves depth. “After” keeps colour, skips the unread depth copy and skips groups of landscape triangles wholly outside the frustum. All 16 pairs of 1,920 × 1,080 Full captures were byte-identical PNGs. This isolates those two switches in one build. It does not compare different playthroughs or test automatic changes.

| Room | Draws, before → after | Triangles, before → after | Far triangles left | Scenery triangles left | Actor draws | Layers¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| selvage.berth | 246 → 255 | 708,185 → 601,496 | 258,769 | 282,508 | 126 | 14.9 |
| creel.washing | 276 → 286 | 762,254 → 667,368 | 270,572 | 324,224 | 116 | 15.3 |
| crown.cellar | 161 → 173 | 550,331 → 320,885 | 130,060 | 148,694 | 47 | 8.2 |
| crown.swordarm | 121 → 136 | 511,205 → 257,891 | 99,852 | 119,993 | 23 | 10.7 |
| creel.highracks | 169 → 185 | 595,257 → 392,250 | 156,111 | 215,183 | 36 | 14.8 |
| moth.casemakers | 146 → 146 | 497,904 → 302,716 | 170,732 | 102,372 | 50 | 13.2 |
| crown.field | 189 → 207 | 662,574 → 440,555 | 143,439 | 237,995 | 52 | 10.1 |
| creel.lowracks | 235 → 249 | 644,209 → 488,306 | 197,263 | 237,621 | 78 | 17.3 |
| creel.spindles | 204 → 226 | 663,623 → 442,615 | 132,158 | 251,325 | 51 | 19.0 |
| crown.roost | 146 → 152 | 523,852 → 262,333 | 97,987 | 118,550 | 40 | 7.8 |
| dye.ventfoot | 84 → 85 | 398,381 → 141,430 | 37,130 | 83,912 | 16 | 6.6 |
| dye.woad | 67 → 67 | 94,050 → 94,050 | 0 | 69,905 | 21 | 4.8 |
| cards.chute | 176 → 187 | 541,859 → 450,058 | 273,657 | 150,375 | 58 | 16.9 |
| harness.nave | 129 → 147 | 515,915 → 336,010 | 185,553 | 127,328 | 12 | 14.2 |
| treadles.pikepool | 82 → 82 | 69,121 → 69,121 | 0 | 23,391 | 28 | 3.5 |
| selvage.town | 156 → 161 | 577,222 → 412,103 | 193,999 | 182,035 | 67 | 14.7 |

¹ A 320 × 180 additive pass with the same vertex programs, no depth rejection and no discard. Mean potential layers per pixel, clipped at 32 (at worst 3.85% of pixels saturated). This counts possible coverage, including transparent sheets. It cannot tell how many fragments the driver actually shaded.

* At the Berth and Washing Day the actor materials alone take over a hundred draws each. The walls and the other scenery in the foreground account for over a quarter of a million triangles each.
* The four Crown entrances submit great stretches of country outside the picture. Between 219,000 and 262,000 triangles each disappeared without changing the image.
* At the High and Low Racks and Spindle Wood, the room itself still costs over 200,000 triangles. Spindle Wood has 37 shafts of light and the most overlapping layers of these views.
* The Case-Makers still has more far geometry than foreground walls. Keeping the view costs 170,732 triangles in this direction.
* Across the 16 pairs, 8,315,942 triangles became 5,679,187 (31.7% fewer), costing 157 extra draws. There is a real trade between submission work and geometry. No wall-clock speedup for Full was established.

## Timing the same pictures

GPU times in ms from `EXT_disjoint_timer_query_webgl2`, median of seven valid queries after two preparatory pictures. The game, corner map and finishing passes are included. 480, 720 and 1080 are internal heights in Full, with a 1080-line output throughout. The second 720 column repeats the first after trying the parts below. Light caps the scene at 480 lines, removes multisampling, pares back distant texture work, shortens light shafts' reach and keeps nearby landing shadows. Renderbuffer allocations went from 45.92 to 1.78 MiB. The three half-float colour targets (including both quarter-size bloom buffers) require another 7.91 or 3.51 MiB respectively, included in the texture figures above when present.

CPU readings are separate. With the Chromium main thread slowed 4× by CDP, take the median of 24 advancing frames. Step includes world work, input and UI. Submission includes rendering calls and any wait for the driver. Do not add CPU and GPU times to estimate a frame.

| Room | GPU 480 | 720 | 1080 | 720 again | Light | CPU step 4× | CPU submit 4× |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| selvage.berth | 0.35 | 0.77 | 0.68 | 13.94 | 1.96 | 11.7 | 5.5 |
| creel.washing | 4.24 | 1.94 | 4.88 | 2.07 | 2.97 | 13.4 | 29.3 |
| crown.cellar | 2.29 | 3.63 | 4.62 | 3.61 | 2.02 | 4.2 | 1.8 |
| crown.swordarm | 0.23 | 0.34 | 0.41 | 0.49 | 0.96 | 2.5 | 9.3 |
| creel.highracks | 4.61 | 4.75 | 6.91 | 3.99 | 2.63 | 5.5 | 2.7 |
| moth.casemakers | 4.12 | 5.06 | 7.47 | 4.37 | 3.03 | 8.3 | 10.6 |
| crown.field | 1.53 | 1.14 | 1.05 | 1.14 | 0.83 | 5.6 | 3.5 |
| creel.lowracks | 6.68 | 1.15 | 8.04 | 1.18 | 1.27 | 7.9 | 22.0 |
| creel.spindles | 10.87 | 8.54 | 8.74 | 4.71 | 4.58 | 13.1 | 24.8 |
| crown.roost | 2.94 | 3.85 | 5.43 | 0.81 | 0.65 | 10.0 | 17.6 |
| dye.ventfoot | 1.02 | 2.56 | 2.44 | 1.11 | 0.67 | 16.0 | 11.5 |
| dye.woad | 2.32 | 1.10 | 6.89 | 0.28 | 0.30 | 3.1 | 1.0 |
| cards.chute | 1.40 | 1.93 | 3.08 | 2.00 | 1.45 | 2.0 | 2.2 |
| harness.nave | 0.41 | 0.68 | 0.98 | 0.68 | 0.37 | 5.7 | 5.8 |
| treadles.pikepool | 0.18 | 0.52 | 0.25 | 0.25 | 0.19 | 14.2 | 4.0 |
| selvage.town | 3.90 | 4.47 | 7.40 | 3.87 | 2.63 | 18.9 | 15.6 |

Across the views the first 720 result had a median of 1.94 ms, the repeat 1.59 ms, and Light 1.36 ms. The median absolute difference between identical 720 draws was 0.43 ms. The Berth alone went from 0.77 to 13.94 ms. Other work ran during the test. The ordering of small timings, even that of 480 and 720, is unreliable. The 4× medians were 8.10 ms to step and 7.55 ms to submit.

### What each part costs

For each room, omit one part and subtract the median time without it from that room's 720 time. Below is the median of those paired differences. For the Lens, add an extra through-wall pass over marked skins and subtract the ordinary picture instead. **Differences of the same order as the 0.43 ms repeat error are inconclusive.** These are neither independent nor additive.

| Part | Views | Median difference, ms | What was changed |
| --- | ---: | ---: | --- |
| Far view | 14 | 0.53 | Omit the outside group, up to 31 draws |
| Water | 3 | 0.16 | Omit the 1–3 water sheets |
| Shafts | 16 | 0.04 | Omit the 2–37 strips of light |
| Shadows | 16 | 0.16 | Omit one batched draw of moving shadows |
| Halos | 16 | 0.23 | Omit the batched lamp halos |
| Final grade | 16 | 0.34 | Omit the whole last pass, including colour and grain |
| Bloom | 16 | 0.28 | Omit the bright pass and two blurs |
| Grain | 16 | 0.20 | Remove only half a step of dither in the grade |
| Air and fog | 16 | 0.50 | Bypass the shared airy function, including mist and atmospheric tint |
| Edge smoothing | 16 | 0.57 | Turn four samples into one |
| Lens outlines | 16 | 0.52 | Force marked skins on and turn the Lens fully up |

## Checks and limits

* The same two-second run, jump and stop at 30, 60 and 144 Hz gave 120 identical position and velocity samples each. The jump rose 1.788 m. Simulation is now fixed at 60 Hz, so high-refresh displays can repeat a pose.
* A controlled slow sequence held the setting during a still look and with the Lens up, then switched on a stride. The idle title switched after two slow seconds. The three choices in Screen persisted as Full, Light and Automatic. Automatic can only step down once per visit. The user can always change it.
* Types clean and plan OK. No further build or loading trial after the stop request. Neither a laptop nor Firefox was tested.

To repeat, run the room sweep first and leave its JSONL in place for the second command. Use the muted, headless queue as in the brief.

```
node tools/underloom/ordinary.mjs census out/ordinary/tour.jsonl 162 22
node tools/underloom/ordinary.mjs detail out/ordinary/detail.jsonl out/ordinary/tour.jsonl dye.ventfoot dye.woad cards.chute harness.nave treadles.pikepool selvage.town
```
