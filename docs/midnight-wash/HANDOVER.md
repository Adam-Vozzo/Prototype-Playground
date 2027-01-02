# Midnight Wash: where it stands

A night-racing roguelite in watercolour. Start here, then [PLAN.md](PLAN.md) (what it is), [BAR.md](BAR.md) (how good it has to be, and how it is judged), [ROUNDS.md](ROUNDS.md) (what each round changed), [TEAM.md](TEAM.md) (who owns which files).

Play: `npm run dev`, then `#/midnight-wash`. Keys: W drive, A and D steer, S brake, Space slide, Shift boost, F flash to start a duel. Touch and gamepad work too.

## What stands

- A whole night from 21:00 to 05:00: three acts of four legs, a boss at the end of each act, rest areas with a shop, the sunrise ending. About 14 minutes.
- Four places (Bayshore, Inner Loop, Kirimi Pass, Shiokaze coast), forks steered on the road, dry, fog and rain, one staged dawn.
- Five cars to drive, rivals and bosses with their own drivers, about 76 parts. A rival you pass asks for a race twice at most, driving itself back to you for the second.
- Synthesised engines, music and road sound. No audio files.
- One weather for everything: `core/weather.ts` eases rain, wet and fog over a join, and sky, road, sound and grip all read it.
- A night survives a reload: you restart the road you were on, damage and all.

## What nobody has tested

- **A person playing it.** Balance and feel come from simulated drivers. The feel of the steering, slides and duels is unknown.
- **Real frame rate.** It was built on a machine with no graphics card. Draw calls and triangles are counted (worst seen 73 calls and 366k triangles, on the coast; the budget is 60 and 350k), frames per second are not.
- **A real phone.** Losing the picture, a call, the lock screen, a gamepad and the back swipe are acted out in a desktop browser. iPhones have their own rules for sound after a call.
- **The sound.** It has been measured, never judged by ear.
- **The Japanese on the signs.** No native reader has checked it.

## Checks

```
npx vite --config scripts/midnight-wash/vite.config.mjs     dev server for the scripts below, port 5190
node scripts/midnight-wash/shots.mjs <folder>               sixteen fixed pictures, to compare before and after
node scripts/midnight-wash/test-sim.mjs                     duels, traffic, forks, patrol
node scripts/midnight-wash/test-motion.mjs                  even movement at 60 to 240 Hz
node scripts/midnight-wash/test-ground.mjs                  ground and roads at every kind of fork
node scripts/midnight-wash/test-parcel.mjs                  deliveries: picked up once from any lane at any speed, thrown out once, paid for as they are
node scripts/midnight-wash/test-roads.mjs                   whole nights of road: branches never meet again, no road under the sea, nothing in the lanes, no cliffs
node scripts/midnight-wash/test-run.mjs                     whole nights with novice, decent and sharp drivers
node scripts/midnight-wash/test-handling.mjs                the five cars must differ
node scripts/midnight-wash/test-mods.mjs                    every part does something and breaks nothing
node scripts/midnight-wash/test-strict.mjs                  sums a phone can't do, in every place, weather and hour: run it after any shader change
node scripts/midnight-wash/test-sharpness.mjs               lowers the resolution only when that helps
node scripts/midnight-wash/test-garbage.mjs                 memory thrown away while driving
node scripts/midnight-wash/test-chunks.mjs                  how long building the road ahead takes
node scripts/midnight-wash/test-sturdy.mjs                  real phones: no signal, no WebGL, a call, the picture lost, the back button, two tabs, broken saves, ten visits
```

`#/midnight-wash?qa` exposes `window.__mw` for staging a scene. Cars are built in Blender: `scripts/midnight-wash/cars/build.py`.

## Known faults

Worst first; the history is in [ROUNDS.md](ROUNDS.md).

- Money is rarely a hard choice: decent drivers end a night with 23,000 to 49,000 unspent.
- Good drivers win over 90% of duels in the city and on Kirimi, with one change of lead.
- Always taking the foggy road costs a decent driver half their sunrises (11% against 23%).
- The coast is over its drawing budget, and dark pines fill too many of its views.
- A crest on Kirimi can hide the split signs until 130 to 230 m away.
- City rain still pulses under the lamps, and coast fog is mostly blue.
- One dusk village on the coast sometimes has no train.
 Protected, don't lose them: the Bayshore dawn, the jizo by lantern light, the city's neon in the wet road.
