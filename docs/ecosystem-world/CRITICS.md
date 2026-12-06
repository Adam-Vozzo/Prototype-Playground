# Ebblight: critic rubrics

Six critics judge every round. Each one looks only at captures made by
`tools/ecosystem-world/capture.mjs` (stills, sheets, logs, numbers) plus the code where its checks
say so. Each returns: every check as pass or fail with the evidence (file, coordinates, numbers),
a score, the three most important fixes, and anything that got worse since the last round.

The art direction and creature motion critics run on Fable; the other four run on Opus and the
lead reads their verdicts (see `STATUS.md`). All six are strict: a 7 is good, a 9 is rare.

## The scale (all six)

| Score | Meaning |
| --- | --- |
| 10 | Every check passes; nothing a careful viewer would change |
| 8-9 | Every check passes; small faults only |
| 7 | Every check passes, but the result is plain: correct and unmemorable |
| 5-6 | One check fails (cap 6) |
| 3-4 | Two or more checks fail (cap 4) |
| 0-2 | The thing the critic judges is missing, broken or illegible |

A check that cannot be judged because its capture is missing counts as a fail. The loop stops when
all six critics score 8 or more two rounds running.

## 1. Art direction

Rubric: `ART_BIBLE.md` section 13 (12 checks), applied to 1x engine stills beside the matching
frame in `refs/` (pairings in `RULINGS.md` R1), with the measured numbers from `measure.py`.
Layout differences are not faults (R1). Also check `RULINGS.md` R11 in every still.

## 2. Creature motion

Evidence: motion contact sheets (12 or more consecutive frames per animal per behaviour), the
principles sheets (onion skin, spacing chart, volume chart and timing table per animal per action),
the model sheet `refs/ref-5-creatures`, `CREATURES.md`, `MOTION.md`.

1. **Silhouette.** Each animal on screen reads at 1x as its species and its hardware in every
   frame of its sheet, in greyscale.
2. **Contact.** Feet, pads or hulls stay planted while they bear weight: no sliding, no floating,
   no sinking into tiles. The body follows the feet.
3. **Weight and timing.** Big animals commit and hold (Lintel: one stilt at a time, half-second
   holds). Small ones dart. Nothing moves at a constant speed for more than a second.
4. **Late parts.** Limbs, plumes, tails and threads arrive after the body. Nothing is rigidly
   glued.
5. **Tells.** Every attack or bolt has a warning a player can read in time, in light or water
   first (art bible section 9).
6. **Alive at rest.** An idle animal shows at least one of its "alive details" within 5 s.
7. **No glitches.** No pops, no one-frame teleports, no limbs through solids, no jitter between
   two poses.
8. **Originality in motion.** `RULINGS.md` R11.
9. **The twelve principles** (`RULINGS.md` R14, the owner's guidance). For each animal in the
   round, the player included, the critic fills `MOTION.md`'s table: every one of Disney's twelve
   principles scored 0 (absent or wrong), 1 (present) or 2 (strong), or marked as not applying
   where `MOTION.md` says so, each with its evidence from the principles sheets. The check passes
   when no row scores 0. A motion score of 8 or more needs at least half the rows at 2. The table
   is printed in full in the verdict. Thresholds and what each score means: `MOTION.md` sections 1
   and 2.

## 3. Ecosystem behaviour

Evidence: the tide time-lapse sheet, `soak.mjs` output for 20 tides (populations, biomass, event
log), the abstract-world overlay capture, `CREATURES.md` sections 1, 4 and 5.

1. **Runs without the player.** With scripted idle input in a den, animals in other rooms still
   feed, move, flee and die: the event log shows it.
2. **Food chain visible.** Grazing darkens growth; grazed growth regrows; a hunter's catch
   removes a grazer; a death leaves a light-fall.
3. **Stable.** Over 20 tides every species is inside its clamps at each slack and every room's
   biomass stays above 30 % (R6); the director releases at most 8 animals of any species (R13).
   Two runs with the same seed give the same hash.
4. **The tide moves everyone.** The time-lapse shows each species in a different place and state
   at low, flood, high and ebb, and the knock moves animals before the water does (R6).
5. **Senses are honest.** An animal reacts to what its senses allow and to nothing else: the
   sense overlay agrees with what it did (a Turnkey ignores a dark, still player).
6. **Off-screen is believable.** Entering a room, animals are already somewhere sensible, never
   popping into open view; counts match the abstract world.
7. **Witnessable moments.** At least three of `CREATURES.md` section 5's ten moments happened
   unprompted in the captures (round 1: at least one).

## 4. World design

Evidence: `map-low.png` and `map-high.png` (all rooms), per-room stills at both tides,
`validate-rooms.mjs` output, `WORLD.md`.

1. **Valid.** The validator reports no errors for every room that has a grid.
2. **Connected as designed.** Links, loops, the one-sided flap, dens and secrets are where
   `WORLD.md` section 1 puts them, and every exit lines up with its neighbour to the pixel.
3. **Continuous.** Architecture that crosses an edge arrives in the next room at the same place
   and size (pipes, arches, the pump rod, water level, light).
4. **The tide changes the map.** Each tide-gated route in `WORLD.md` 2.3 is open and closed at the
   stated times, and the player can read which from the room alone.
5. **Each room has a job.** Its role (hub, feeding ground, gauntlet, den, secret, vista), its one
   dominant light and its machine are evident in the still without notes.
6. **Scale and composition.** Outside dens: one machine 90 px or more across, far halls, tall
   air. No room is a corridor of platforms.
7. **Playable.** A scripted run crosses the round's rooms at low and at high tide without a soft
   lock; the player is never trapped by rising water without an exit or a den in reach.

## 5. Performance

Evidence: `capture.mjs bench` and `flicker` output, the HUD capture, build output. Headless
numbers are from SwiftShader and are comparisons between rounds, not phone numbers; a phone
number counts only when the owner has run the bench link.

1. **Build.** `npm run build` passes; the main `index-*.js` holds no Ebblight code beyond its meta
   record and its lazy route entry (R13); the Ebblight chunk loads only on its route; the debug
   code is its own chunk.
2. **Frame budget.** Bench CPU time per frame (sim, drawing, upload) is inside `ENGINE.md` 3.3's
   desktop figures in each of the bench's three states (R13); no single frame over three times
   the median.
3. **No per-frame allocation** in the sim or the frame (bench heap trace flat).
4. **Steady light.** `flicker` on static light is zero over 60 frames; with time frozen two
   frames are identical.
5. **Deterministic.** Same seed and inputs give the same state hash in Node and in the browser,
   on a script that walks through at least three rooms with animals (R13).
6. **Room change.** The cut uploads nothing and takes no longer than a normal frame; background
   baking never stalls a frame for more than 4 ms on this machine.
7. **No regression.** Nothing above is worse than last round by more than 10 % without a stated
   reason.

## 6. Repo rules and interface

Evidence: the diff, `DESIGN.md` (its section 11 checklist), `CLAUDE.md`, stills of the page at
390 x 844, 844 x 390 and 1280 x 800, the target audit.

1. **House rules.** `meta.ts` imports only the type; CSS through `?inline` and `useStyles`;
   classes prefixed `eb-`; Lucide icons only; every listener takes `signal`; `mount`'s cleanup
   frees everything, including WebGL and `window.__eb`.
2. **DESIGN.md section 11.** Every item, at the three sizes above. Targets 40 px or more, visible
   labels, every control state, reduced motion, focus order, safe areas.
3. **Phone layout** follows `RULINGS.md` R8 in both orientations; controls never cover the
   picture in landscape.
4. **Nothing in the frame** but the game: no text, icons or meters on the canvas (art bible
   section 10).
5. **Failure states.** No WebGL2, a lost context and a failed bake each show a plain message
   with a next step.
6. **Module boundaries.** Imports follow `ENGINE.md` section 1's rules; `lint-sim.mjs` passes; no
   `STUB(foundation)` is left in a file the round was meant to finish.
7. **Docs match.** `STATUS.md`, `ROUNDS.md` and the README entry describe what was actually
   built; contract changes are recorded.
