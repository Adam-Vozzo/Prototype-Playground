# The hero: how Ravel moves, fights and grows

## What this is
Everything under the player's hands: walking, jumping, the ten stitches, the Crook and its heads, pins, notions, growing, and the camera.
- `player/player.ts` puts it together and reads the stick. `moves.ts` ground, air, walls, dash, slide, ledges. `turn.ts` On the Bias. `line.ts` Catch. `flight.ts` the opening. `deep.ts` water. `combat.ts` blows, `heads.ts` the four Crook heads. `pins`, `toll`, `wick`, `unpick`, `weather` (wind, cold), `lesson` (learning a stitch), `tricks` (notions), `holds` (saffron lacing on climbable walls). `me.ts` is the state they share, private to this folder.
- `player/hero.ts` and `player/hero/*` only draw what `Player` says: `acting.ts` has every pose, `pose.ts` the blending, `cloth.ts` scarf and smock. Model: `models/Ravel.glb` from `tools/underloom/Ravel/build.py` (Blender).
- `player/camera.ts` the camera. Something that towers says how high it reaches (`Entity.tops`: the Dowager's blades, the Provost's trumpets, the Reader's cards). Locked on to it, the picture steps back until that and the hero's boots both fit, and tips as little as it takes. Say it a second early, at the start of a warning, and nobody notices the camera. It never turns the picture against a hand: whoever looks up by themselves gets to (`byHand`). `game/tuning.ts` every number of the feel, live in the Sampler's workbench.
- `sim/notions.ts`, `sim/items.ts` (`give`, `learn`, `growth`, `setHead`, `itemEntity`), `sim/goods/standing.ts` (items in rooms), `sim/goods/seals.ts` (doors of thread, bell, wax, glass), `areas/dream/*` (the flying dream: `opening.ts` the bells and the two scenes, `town.ts` Selvage's own shape as a drawing, `linen.ts` how it is coloured, `needle.ts`).

## Where it stands
All ten stitches, four heads, 26 notions and all growth work. `test-underloom-move.mjs` 130 of 130, `test-underloom-grow.mjs` 117 of 117, `checks/first.js` all right, production build passes.

| Stitch | Numbers | Tried in the real room |
|---|---|---|
| none: run, sprint, jump | 6 and 9.5 m/s; jump up 2.2 m (1.0 if tapped), 0.73 s in the air; across 4.3 running, 6.8 sprinting; ledge +1.3 m | heap to slipway |
| running (dash, slide) | 19 m/s for 0.15 s = 2.85 m, once in the air; slide 11 m/s, under 1 m beams | slipway |
| tacking (pins) | one pin: throw, stand, call back, 0.6 s a lap, 6.7 m in four laps; 7 pins at most | drifts.needleroom |
| catch (line) | reaches 17 m | creel.run |
| ladder (walls) | two walls 2.4 m apart: 20 m in 5 s, on Jump alone 19 m in 4 s; to 5 m apart; not 7. One wall: 4.6 m edge, not 5.6 | moth.hall, creel.turning |
| bell (glide) | sinks 2.6 m/s; rising air lifts | harness.updraft |
| toll | heard 9 m; opens bell seals | thrums.westfray |
| wick | burns wax, webs; out in water and wind | dye.waxworks |
| plumb | walks on the bottom, 45 s of air | treadles.divingbell |
| bias (turn) | fall 5/10/20/40 m gives up 3.6/6.7/12.5/21 or across 7/13/24/41; hat opened at the top 10/20/40/70. Build to 85% | moth.hall, creel.crabshelf (10 of 12 approaches) |
| unpick | red thread, held to a rhythm | moth.hole |

- **Untested**: the turn at the Weathercock (kr-6) and in the Batten (re-2); seals on dy-12, dy-13 and ca-9/11/17 with the hero; the second dash in flowing water; pad and touch by a hand.
- **Missing**: armour on ordinary animals has no `seam`, so Unpick strips only bosses' and doors' red thread. `hit.pierce` (gaff plunge) is ignored by animals.
- The four openings of the last day: they wake on their back (`player.lie(true/false)`), chase their own boot out of the hollow (3.2 s to the top), the camera ducks under beams with them, a hit can take half a stitch (`settings.assist.hurt`).

## What I was in the middle of
The [walk from Combings to town](firstroad.md) starts with nothing learned. Small Bight takes hold at size 0.55 and every struggle input worked. The Snarl calls `rig.skin.light` itself. The film catches the white hit and its return to rope colour. Check the other bosses separately.

1. **Stair**. The camera is often close under the treads. See whether a first player can spot the reed through the window.
2. **The plain moves by hand** (list below), before any new stitch work. Then the wide camera:

**The camera on coming out into a wide place** (thought through, nothing built, not yet agreed with architecture or look). Two parts.
*By itself, everywhere*: each frame one ray of a fan (five across, two up) from the pivot forward, 60 m at most; the slow mean of their lengths is how open it is, 0 to 1. Tight (under 4 m): `back` 5 to 3.8, `up` 1.55 to 1.35. Opening quickly (0.35 more within a second): over 1.8 s, eased, `back` to 6.6, pitch 0.24 to 0.12, so the horizon stands in the upper third and the hero low in the picture. Keep the lens at 60: a wider one makes the far thing small. Coming in is slower than going out.
*Where somebody composed a view*: a mark `view` with a yaw, a pitch and a radius, on the route. Walking outward through it, the yaw drifts at most 25 degrees towards the mark's, 0.5 rad/s, strongest at the mark. Data in the room, no cutscene, no lock.
*Never against the hand*: only when `idle` (time since the look stick moved) is over 0.4 s, not with a foe, a friend, aiming, on a wall or on the line; any touch of the look ends it for that visit. While it turns by itself add the angle to `hold`, as the wall turn does, or the stick changes its meaning underfoot. Reduced motion: the distance only.
Copy how `duck`, `scale` and `flung` are done in `camera.ts`: one eased number each, added to `back`, `up`, `pitch`. Try it at th-1, the toll road and the Mothwood's hall.

## How to work on it
- `node scripts/test-underloom-move.mjs --all` prints every measurement of the bare course. `node scripts/test-underloom-grow.mjs` learning, items, notions, opening. Each took 1 to 4 minutes here without a graphics card.
- `node tools/underloom/shot.mjs --room moth.hall --size 320x180 --script tools/underloom/checks/stitches.js --query only=ladder,bias` real rooms, real way there.
- `node tools/underloom/shot.mjs --room thrums.heap --size 320x180 --script tools/underloom/checks/first.js` waking, chase, beam.
- `node tools/underloom/film.mjs tools/underloom/films/slipway.js out/slipway.jpg --room thrums.slipway` a sheet of what the player sees. Look at one after any change to `camera.ts` or `acting.ts`; numbers never showed me an ugly pose.
- The feel in numbers, from the first script: 90% of run speed in 0.10 s, stops in 0.21 m, jump still taken 0.12 s after an edge and 0.12 s before landing, 3.4 m ledge to standing in 0.72 s, a blow shoves the camera on the same step.
- A new pose: a name in `cue()`, a seam time in `seam()`, a function on `Pose` in `acting.ts`.

## Learnt the hard way
- Seconds between pictures hide a dash (0.15 s). Sample densely before calling a move broken.
- `drive.js`: `d.aim` has the pitch upside down (set `d.tilt = -1`); the sprint button is `dash`, held; positive pitch looks down; land before testing a turn, the old one is kept in the air.
- In a chimney the camera was once squeezed to 0.45 m and the hero faded away. Any new narrow place: check the distance from camera to hero, not only that the move works.
- Edges flatter than about 41 degrees are grabbed. A hood over a hole must be steeper, or hands stay on it (creel's crab shelf).
- Anybody who lies, sits or is held must be let go in `s.finally`, or a skipped scene leaves them there.
- `setHead`, `wear`, `growth` are the interface's way in; `Seam` on any entity gives it a red thread.

## Against the bar, worst first
1. **No hand has ever played it.** Everything was tuned by numbers and pictures, in software rendering. First by hand, in this order: `accel` 60 (0.1 s to full speed, perhaps too sudden; try 40), `turn` 16, the pull of `fall` 54 against `rise` 34, `hang` 0.55, `hitstop` 0.06, camera `ease` 9, look speed, the pad's dead zone 0.16.
2. The camera follows; it doesn't yet show. No answer to wide places (above), and it swings round behind a runner by one rule everywhere.
3. Landing: over 13 m it costs 0.35 s on the knees, unless you dash or slide out of it. Under that every landing is the same but for sound and dust; between a hop and 12 m the body should say how far it was.
4. Turning round at a sprint is a quick rotation, no skid, no planted foot. Coming off an edge has no teeter.
5. Slide dust is large and square close to the low camera.
6. The weight head is slow and heavy as meant, but its first swing is hard to read from behind.
7. On the Bias reads as a fling. It should be the move people talk about: it needs a sound that rises with the fall before it, and rooms built for two in a row.
