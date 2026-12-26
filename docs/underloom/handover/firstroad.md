# From Combings to Selvage

One walk took 370.6 seconds of play. The town gate opened at 210.0. This was the input driver with the game's camera and no stitches at the start. It knows the way and steers the camera as it goes. The careful fighter used seed 9. The walker waited for every line to finish and chose the last answer. These are places to watch with a new player, not measurements of how long people take.

| Seconds from the start | What I could lose sight of |
| --- | --- |
| Combings, 0–7 | The first view ends at a wall. Turning brings the wads and climbing cord into sight. At 10.5 the catch interrupts the strike tip. On release the tip comes back, even on the way out. |
| Dripping Stair, 24–28 and 35–62 | The page and Farthing get the first few seconds after the bell. The warning then says the roof is safe. Looking back from the landing I saw bars, a change of light and the clock counting down. I couldn't pick out the falling reed. Waiting there was the longest quiet stretch. |
| Knot Hall, 82–84, 99–104, 112–114 and 157–166 | A turn of rope can still hide part of the hero. When the Snarl jumps it can leave the picture. After the win the lesson draws the eye at floor level. The way out starts on the hanging cords behind you. |
| Slipway, 177–191 and 192–199 | Little to do on the ride. The landing is dark and the turn onto the first run is easy to miss. The gap and low beam follow in quick succession. The second jump looks straight into the lint. |
| Toll Road, 202–210 | The spools are left of the first view. The Lens tip turns up on the way to the stairs. The gate looks like more wall until it opens. No long wait. |
| Selvage, 210–218, 267–273 and 315–325 | Oakum's light is easy to pick out. Quillon is high on the broken bridge and the rail cuts across the conversation. I could pass the shop on the way back. Stand in the street to see the Three over the counter. All three first conversations ended normally. |

## Play it again

Run from the root. The film writes a numbered picture every 2.5 seconds or less, as well as the catch, hits, lesson, ride and replies. Use a fresh directory each time.

```sh
node tools/underloom/shot.mjs --room thrums.combings --door th-1 --script tools/underloom/films/opening.js --film out/opening-film/walk
node tools/underloom/shot.mjs --room thrums.combings --script tools/underloom/checks/firstroad.js
node tools/underloom/shot.mjs --room thrums.combings --script tools/underloom/checks/firstbeds.js --resume --visits 7
node tools/underloom/shot.mjs --eyes --size 1920x1080 --lines 1080 --room thrums.heap --script tools/underloom/checks/firstdoors.js
node tools/underloom/shot.mjs --eyes --size 1920x1080 --lines 1080 --room thrums.knot --script tools/underloom/checks/frames.js --query rooms=thrums.knot --stalls 5 --profile
```

The separate checks place the hero for specific accidents, supply lethal bites and set up the later rooms with the Snarl beaten. On the Stair it goes up as a new player does, over the board where a tread is gone; a leg it doesn't reach is named, and ends that walk. The Stair is sheltered even in the middle. The check for an exposed blow calls a later Toll on the road. Reload and death both return to the last bed, or the Combings start before sleeping in this walk.

At 1080p on the 4090, the far view stalled on the first use of its shaders. Compiling for the game's render target and reading the shader logs during loading brought the worst measured frame in Knot Hall from 854.2 ms here to 20.8 ms. Loading itself is outside that measurement. The five forward crossings peaked at 34.7, 7.0, 13.9, 20.9 and 38.8 ms on the repeat. One earlier crossing into the Stair took 76.4 ms. Keep checking it.

A long picture isn't always ours. `node tools/underloom/doors.mjs . 5 --first` walks the same doors and says for each long picture how much of it was work, and `--first` has it served before whatever else the machine is doing. On 27 December what was ours was the Garden's eleven cups set at once (35 ms) and the map of the town for one tame nib, drawn whole (45 ms) while the town was being made. Both come in pieces now, and nothing of ours at these doors takes 50 ms. Without `--first`, on a machine at 55 to 95 %, one run in two still has a picture of 100 to 200 ms in which the page worked for 5 to 20.
