# Selvage · an outside eye

**Keep the town, change its light, and tell people where the trapdoor is.** Nothing needs rebuilding. The four new rooms each have a light of their own. The town has the best shapes and the best talk of the five, under one mauve wash. Reviewed at `20e9478`.

| Room | Verdict | One reason |
|---|---|---|
| Town | mend | Crooked street, square, pump and skyline all hold, but wall, roof, sky and far country share one colour. |
| Undercroft | keep | Every door opens on a clear picture, and the rope as thick as a house leads the eye down (`u-hatch.jpg`). |
| Mooring | mend | Five bold floors, but the plain grey staves take the middle of the picture on most of them. |
| Berth (without the quay) | keep | Clock, hoops and sunset make a place to wait in (`b-door.jpg`). |
| Cellar (without the middle floor) | keep | From the stair one sees the whole rack of colours at once (`j-top.jpg`). |

## Three questions

**Does the town hold up?** In shape, yes: `t-pump.jpg` and `t-square.jpg` stand beside anything next door. In light it is now the weakest of the five. Red flags and a green pump are the only colours that carry, lamps hardly part from the haze, and from the pump, the belt or a roof it all goes flat brown-pink. It wants **one pass on light and colour, not a rebuild**: a warm sunny side against cool shade, far things going to blue as they now do at the Mooring, painted fronts and shutters so each quarter has its colour, warmer windows. Red stays with the line of flags. After that, the backs of the houses.

**The first ten minutes?** The arrival works. Street, flags, painted kettle and two Nibs come first (`in-01-door.jpg`). The Threes call out, Oakum says to mind the pot, and the red line ends at Oakum’s. All four people answer the key, each with a worry of their own, and the talk is the best thing here. Tray, soup and job board work. Then it stops. **For a new player the trapdoor is the only way on, and nobody and no sign mentions it.** It lies in the north-east yard behind the houses. Oakum worries about the chimneys and Quillon looks up past the Creel, whose hoist is still latched. The oven is latched, the Mooring needs the catch or the ladder, and the Berth is a dead end with a fine view. Nothing asks a new player up the Mooring either. That is fine as a promise for later.

**Three moments?** One **hears** it at once. Everybody’s first lines change, from “Mind the pot” to “You went all the way in. You have it on your boots.” One **sees** it once inside: awnings over the street (`s2-street.jpg`), Fleeces on the green (`s2-green.jpg`, the best change of all). From the gate, where every return begins, the three pictures are nearly the same (`s1-0gate.jpg`, `s2-0gate.jpg`, `s4-0gate.jpg`).

## Mends in the order a player would notice · pictures in this checkout’s `out/v/`

| Room and spot | Picture | What would settle it |
|---|---|---|
| 1. Town, trapdoor (24, 0, −17.7) | `way-h1.jpg`, `way-h3.jpg` | One line from Oakum or Hob, and something blue seen from the square that leads to the winch. Somebody new finds it without help. |
| 2. Town, everywhere, worst from above | `t-square.jpg`, `e-belt.jpg` | The light and colour pass above. Side by side with the Mooring, near, middle and far should each have their own hue. |
| 3. Town, Hob and Quillon; later Wray, Madder, Pim | `talk-new-hob.jpg`, `talk-half-wray.jpg` | I walked to within 0.25 m of the middle of Hob and Quillon, and the talk was filmed from inside the bell. Make them as solid as Oakum and the Threes. |
| 4. Town, flood after the Treadler | `s3wet-square.jpg`, `s3wet-green.jpg` | It reads as a grey floor. Give it shine, a moving edge along the walls and some of the sky. Its shader is also built late: put a sample in `world/warm.ts`. |
| 5. Town, from the Toll Road gate | `s1-0gate.jpg`, `s4-0gate.jpg` | One large change per moment inside the arch, such as an awning across the first bend. |
| 6. Town, Quillon’s bridge | `ok-talk-quillon.jpg` | A post stands before Quillon in the first talk. Move the camera or the spot one step. |
| 7. Town, behind the oven; behind the tall houses (16.2, 0, 20); ledge (−15, 3.2, 11.8) | `r-town-04.jpg`, `e-tall-back.jpg`, `e-ledge.jpg` | The camera is about a metre off and the hero is out of the picture. Close the gaps or let the walls fade. |
| 8. Mooring, by the staves (−1.2, 0, 3.6), (3.7, 0, 0.5) | `r-mooring-05.jpg`, `r-mooring-11.jpg` | The same fault: hero gone, camera half a metre away. |
| 9. Mooring, staves on most floors | `f-35.jpg`, `f-71.jpg` | Seven metres of bare grey. The numeral is good; add wear, old line, notices, and different ones on each floor. |
| 10. Town, under the west jetties (−11, 0, 10) | `e-westjet.jpg` | A blank plaster ceiling. Joists, a lamp, washing. |
| 11. Town, white button steps by the tower | `e-buttons2.jpg` | Blank discs like plates. Four holes and a rim, as at the Mooring, and a bit of thread. |
| 12. Town, back wall of kitchen and stall (11.5, 0, 13.2) | `e-stall-back.jpg` | Two notices on a wide empty orange wall. A shuttered window, a pipe, a stack of crates. |

**What I suppose.** The Fleeces’ wool burns out white in the sun, and a light pass may cure it. Madder’s big red awning weakens the rule that red is the line. From the Cellar’s far door one sees the rack edge-on (`j-far.jpg`), which the work on the middle floor may change. When Quillon and Hob have gone I noticed nothing that marks it, but I didn’t search their places.

**Checks and limits.** With running and the catch, every door led to every other in all five rooms. With running alone only the Mooring stays shut, as planned. `room.mjs` found nothing wrong and `people.js` had 0 wrong of 31. `checks/selvage.js` passes part by part except `below`, which wants a floor in the eye of the rope. There is none: I walked off the rope and got the lint, so the check is out of date. Run in one go, `bell`, `wash` and `below` also fail because `thimble` leaves a talk open. The hero was scripted with real input, and the three moments were set by events, not played. I took pictures at 1600×900 in one browser only, and tested neither sound, a human hand, nor Firefox. The way through Hob’s gate I left alone. The machine was busy (48 to 85 %), so I give no verdict on speed. The shuttle’s return stops, the Berth’s quay and the Cellar’s middle floor are left out, as asked.
