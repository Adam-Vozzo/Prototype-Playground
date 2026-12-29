# Slingkin playtest notes

The team replayed the standalone build in Chromium using mouse and emulated touch input. These automated runs check solvability, controls, scoring and navigation. Physical phone comfort and human completion times still need a human playtest.

## Independent checks and fixes

- The older stepped water drew a bright contour on every cell. Water now renders as uniform opaque black across elevation changes. The test covers both camera pitches, three scales and eight angles. Small groups of grey ripples animate on top.
- Voxel tests check for four distinct landmark silhouettes per chapter, connected moving parts and solid foundations. Smoke, weather and wildlife continue during aim and flight. Reduced motion holds the landscape still.
- The six animal species use short paths on dry ground with at least 14 units between homes on a course. Tests sample each path on every course and in the Orchard and check clearance from scenery and pickups.
- In First Flight, a 91% pull toward gem one touches down about 6.7 units from the sprout. An early grab stops there. A free slide takes the gem and settles about 8.7 units out. The browser replay checks both results, a second launch from the same drag, the direction after landing and an early keyboard catch. A mistimed grab used to orbit the camera. A quick flick just before landing could also lose the next shot. The replay covers both fixes.
- The landing replay also taps across the playfield from the sprout just before and during a slide. It checks that braking takes effect on press and that using Pause lets the slide continue after resuming.
- The first pass at the new art used flat drawings. The mill, trees and other scenery are now 3D voxel models. Shots into the tower and trees drop at the last clear point. The rotating sails contribute to the visible depth of the mill.
- A narrow bank put trees across two slightly off-centre bonus shots. A wider planting margin keeps all verified approaches clear. The course checks replay 4,436 planned shots and check four additional trajectories from each takeoff, varying the angle by two degrees or the pull by four percentage points.
- Revised camera bearings clear the return lanes in Cuckoo Clock, Treehouse and Kite String. A depth check at 1200 × 720 and 390 × 844 found the tee and first landing visible on all 192 courses.
- The first bridge and keeper were outside the portrait camera. The opening now fits the mill, sprout, first gem, bridge and keeper at 390 × 844.
- A real pull across the mill on First Flight showed four hollow cyan beads. The same world direction after an orbit showed five. The camera changed which part of the flight was hidden.
- Wheel, keyboard and pinch zoom passed at both limits. A pinch cancelled a pending shot and the next pull launched normally. Zoom persisted through reload, retry and level selection.
- The map, Story gates, Bonus islands, pause, resume, retry and jumps between zones worked at sizes from 320 × 568 to 1320 × 710. A valid current checkpoint restored, one inside the tower was rejected and a previous-edition score survived migration.

## Completion celebrations

The completion replay loads runs one shot short of the last two flags and plays the deciding shots in both orders. It checks a chest, a reunion, a route award and the overall award from one clear. A separate returning save with no fruit or rescues receives all three awards and can resume a reveal after reloading. The replay also checks distinct audio, persistent equips, reduced motion and master mute.

A second Escape could dismiss the underlying dialog while a new prize was opening. Keyboard dismissal now advances one step at a time. The test covers repeated Escape across three prizes. Manual playtesting should check the timing of back-to-back fanfares on speakers and headphones.

## Models and progression

- All 24 prizes share the same reel for a given chest number. A browser test compares the rendered pixels on both canvases up to the reveal, allowing four different opening ring patterns, and checks that all 24 finished awards are distinct.
- Every model cleared the opening shot and picked up the first gem with mouse and emulated touch controls. The effects tests compare pixel positions and sizes so a colour swap alone cannot pass. They check the pull pitches and all 80 launch and landing gestures before random pitch variation.
- The four model tiers were checked with normal and restored chests, Skip, both confirmation buttons, reduced motion and muted sound. The browser checks measured the actual pitch ramps. The reveal and confirmation voices rose across all tiers. A separate test checks that each higher tier adds layers to every version of the reward.
- A Chromium Web Audio render covered the original 25 sound sets, the full chest reveal, Skip and mute. The muted render stayed silent. After Skip and dismissal, the charge did not sound over the next level.
- In the first camera pass, some high crossings blocked the tee at the summit. Adjusting the route opened the view. Desktop and portrait runs both cleared Home at Last in 13 throws with all gems and the keeper. The final route covers 229 horizontal units and climbs 19.3 units.

## Menus and Orchard

- The title screen leads directly to the playable Orchard. Desktop and emulated touch tests at 1200 × 720, 640 × 320, 390 × 844 and 320 × 568 checked all 13 travel destinations, 48 Story gates and 144 Bonus choices, plus the sprout’s drag area with all rewards collected. A shuffled portrait touch run rescued all 48 Story friends in 424 shots. All 12 reunions fired exactly once. Tests also cover credit for older saves, saved equipment, duplicate prevention, bonus exclusions, and accepting a chest and a reunion on the same clear.
- The menu script checks desktop, portrait touch and reduced motion. It checks that the guide stays hidden for 11 seconds, appears after 12 seconds and dismisses on input. It also checks the return from the Orchard during a jump and after a clear, including direct tree travel, tapping gates and slinging into a gate.
- The first chest is tested by playing a level and clearing it with three gems. Desktop lets the reel stop and equips the model. Phone tests skip the reel or use reduced motion, choose Continue, then equip the stored model from Pause. Save tests cover repeated runs, interrupted reveals and a full collection.
- A browser sweep of all 24 prizes sampled 11,544 frames through eight seconds at 60 Hz. The central animation stayed at least three pixels inside the canvas with 11 pixels or more between the model and the open lid. Switching on reduced motion during the burst used to freeze a small model before its wings opened. All 24 prizes now settle into their full pose, with no second sound or automatic choice.
- Foundation checks test the four corners of each base voxel on solid scenery, including the 192 cottages and their landmarks. A separate sweep of 55,296 shots found no landings inside objects or under overhangs.
- The Orchard test checks all 171 path segments in both directions across 17 stages of growth. Three aim angles and three power settings per direction give 52,326 simulated jumps. It also checks fruit growth, the arrival point beside each tree and clearance for friends.
- The island tests cover all 144 Bonus gates, the central Orchard portal, shoreline support, resident placement and sight lines. They simulate shots from the centre to every gate and between neighbours in both directions.
- Run `node scripts/qa-slingkin-hub.mjs --shots` to exercise travel between groves, islands and courses with mouse, keyboard and emulated touch. The script checks that each tappable area lines up with its gate and that the central portal returns to the right grove.

## Music

The offline playback test checks all twelve loops against decoded audio samples. It crosses the Bonus portal and enters the first course without restarting the track, then visits all twelve groves. It also checks that the previous voice stops after a crossfade, that the music setting survives a reload and that the master switch silences the score.

## Input replays

| Chromium input | Route | Levels | Shots | Result |
| --- | --- | ---: | ---: | --- |
| Emulated touch | Story | 48/48 | 424 | Golden fruit |
| Mouse | Bonus, zones 1–9 | 108/108 | 1,383 | Golden fruit |
| Emulated touch | Bonus, zones 10–12 | 36/36 | 469 | Golden fruit |
| Browser | Story shortcuts | 44/44 | 267 | Objectives met under par |
| Browser | Bonus shortcuts | 24/24 | 238 | Objectives met under par |

The replays used the packaged game with voxel collisions enabled. The final pass moved scenery and adjusted three opening camera angles. The route tests compare trajectories with and without the finished scenery for every course.

Run from the repository root with Node 22.18+ and Playwright Chromium. Set `SLINGKIN_PLAYWRIGHT` to the Playwright package directory if installed elsewhere.

```sh
node --test scripts/test-slingkin*.mjs
npm run build
node scripts/build-slingkin.mjs
node scripts/qa-slingkin-menus.mjs
node scripts/qa-slingkin-chests.mjs
node scripts/qa-slingkin-completions.mjs
node scripts/qa-slingkin-landing.mjs
node scripts/qa-slingkin-music.mjs
node scripts/qa-slingkin.mjs --bonus --shortcut
node scripts/qa-slingkin.mjs --shortcut
node scripts/qa-slingkin.mjs --shortcut --touch
node scripts/qa-slingkin.mjs
node scripts/qa-slingkin.mjs --rescue
node scripts/qa-slingkin.mjs --touch --rescue
node scripts/qa-slingkin.mjs --bonus
node scripts/qa-slingkin.mjs --bonus --rescue --start=120
```

The script advances animation callbacks by 67 ms. It checks the result card after every level and verifies both endings on full story runs. Use `--course=2` for Jack in a Box. The `--start` and `--end` arguments refer to positions on the selected route.

## Real-time frames

A separate real-time check on First Flight measured 95 frame intervals each at rest, while rotating and while rotating at wide zoom. The 95th percentile was 17 ms at both 1280 × 720 and 390 × 844 in Chromium. The longest frame during desktop rotation was 33 ms. These figures describe the test machine.

With wildlife and animated scenery enabled, a second Chromium check covered idle views of First Flight and Home at Last plus the full Legendary reveal for Glacier. At both viewport sizes the 95th percentile frame interval was at most 16.8 ms.
