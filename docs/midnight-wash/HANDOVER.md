# Midnight Wash: where it stands

A night-racing roguelite in watercolour. Start here, then [PLAN.md](PLAN.md) (what it is), [BAR.md](BAR.md) (how good it has to be, and how it is judged), [ROUNDS.md](ROUNDS.md) (what each round changed), [TEAM.md](TEAM.md) (who owns which files).

Play: `npm run dev`, then `#/midnight-wash`. Keys: W drive, A and D steer, S brake, Space slide, Shift boost, F flash to start a duel. Touch and gamepad work too.

## What stands

- A whole night from 21:00 to 05:00: three acts of four legs, a boss at the end of each act, rest areas with a shop, the sunrise ending. About 14 minutes.
- Four places (Bayshore, Inner Loop, Kirimi Pass, Shiokaze coast), forks steered on the road, dry, fog and rain, one staged dawn.
- Five cars to drive, rivals and bosses with their own drivers, about forty parts.
- Synthesised engines, music and road sound. No audio files.

## What nobody has tested

- **A person playing it.** Balance and feel come from simulated drivers. The feel of the steering, slides and duels is unknown.
- **Real frame rate.** It was built on a machine with no graphics card. Draw calls and triangles are counted (about 40-60 calls), frames per second are not.
- **The sound.** It has been measured, never heard.
- **The Japanese on the signs.** No native reader has checked it.

## Checks

```
npx vite --config scripts/midnight-wash/vite.config.mjs     dev server for the scripts below, port 5190
node scripts/midnight-wash/shots.mjs <folder>               sixteen fixed pictures, to compare before and after
node scripts/midnight-wash/test-sim.mjs                     duels, traffic, forks, patrol
node scripts/midnight-wash/test-motion.mjs                  even movement at 60 to 240 Hz
node scripts/midnight-wash/test-ground.mjs                  ground and roads at every kind of fork
node scripts/midnight-wash/test-run.mjs                     whole nights with novice, decent and sharp drivers
node scripts/midnight-wash/test-handling.mjs                the five cars must differ
```

`#/midnight-wash?qa` exposes `window.__mw` for staging a scene. Cars are built in Blender: `scripts/midnight-wash/cars/build.py`.

## Known faults

See the last entry of [ROUNDS.md](ROUNDS.md). Protected, don't lose them: the Bayshore dawn, the jizo by lantern light, the city's neon in the wet road.
