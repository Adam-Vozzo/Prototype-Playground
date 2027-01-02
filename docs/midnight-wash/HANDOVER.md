# Midnight Wash: where it stands

A night-racing roguelite in watercolour. Start here, then [PLAN.md](PLAN.md) (what it is), [BAR.md](BAR.md) (how good it has to be, and how it is judged), [ROUNDS.md](ROUNDS.md) (what each round changed), [TEAM.md](TEAM.md) (who owns which files), [MENUS.md](MENUS.md) (how every page looks; read it before touching one), [CARS.md](CARS.md) (the thirty cars, and how to add one).

Play: `npm run dev`, then `#/midnight-wash`. Keys: W drive, A and D steer, S brake, Space slide, Shift boost, F flash to start a duel. On touch the gas pedal past its top is Boost, and the brake past its top is the handbrake. Gamepads work too.

## What stands

- A whole night from 21:00 to 05:00: three acts of four legs, a boss at the end of each act, rest areas with a shop, the sunrise ending. About 14 minutes.
- Four places (Bayshore, Inner Loop, Kirimi Pass, Shiokaze coast), forks steered on the road, dry, fog and rain, one staged dawn.
- Thirty cars to drive (`run/cars.ts`): five you earn on the road, 25 from the shrine. Each has one thing it's good at and one it costs you, in numbers, and eight to twelve skins: six free colours, graphics for 5 charms each, and what rivals race in, won by beating them 10 times (boss two 5, boss three 3; `winsFor` in run/charms.ts). The pictures are painted like watercolour in cars/livery-art.ts and cars/livery-famous.ts, off the main thread. All are homages with names of our own: no real badge, maker, team, sponsor or character, though many graphics recreate a famous design on purpose. Each shrine car's body is a file of its own (`cars/box/<id>.bin`, about 100 KB), fetched when it's wanted: `fetchCar()` before `makeCar()`. To add one, see `scripts/midnight-wash/cars/boxed.py`.
- Two currencies kept between nights. Street cred, paid for how the night went, buys lasting upgrades. Charms (omamori) buy cars at the shrine and graphics, never power alone: one hangs over most roads and three over a quiet one (`charmsOf` in core/loose.ts), a boss gives 3, sunrise 5 (`run/charms.ts`), and those hop into the car one at a time (`give` in game.ts). None hangs where a rest area takes the wheel. A car costs 10, then one more each time up to 20, and never holds a car you have.
- Rivals and bosses have their own drivers, about 76 parts. Rivals never get weaker: each time you beat somebody, and each sunrise, they come back a little stronger (`GROWN` in run/run.ts). A rival you pass asks for a race twice at most, driving itself back to you for the second.
- Synthesised engines, music and road sound. No audio files.
- One weather for everything: `core/weather.ts` eases rain, wet and fog over a join, and sky, road, sound and grip all read it.
- The garage, from the title: Upgrades, Car, Rivals, Nights, and the way to the shrine, which the title has too. `PAY` and prices of the eleven upgrades are in run/upgrades.ts; the first night buys two or three, all of them take some thirty-five good nights, and you can take it all back for free. One upgrade lets you choose a part to start each night with.
- A boss has one long bar. At each stage they drive harder, with a horn and a shake of their seal; bells, gold and ink are only for races won and parcels delivered.
- The shrine: your car drives up beside a garage with a mural on its shutter, the door opens in a blaze, and the one you got drives out. `world/shrine/visit.ts` is the clock everything follows, `stage.ts` what moves, `shot.ts` the camera, `ui/pages/shrine.ts` the words, `audio/shrine.ts` the sound. Paid and saved before the door moves; any press skips. The mural is painted by `scripts/midnight-wash/mural.mjs`.
- You drive into a rest area and out again, filmed (`world/parking/way.ts`, `Film` in game.ts). Out, any press skips it; in, only the Skip button, Enter, Esc or a pad's B, because thumbs are still driving; reduced motion gets a fade.
- Forks are signed at 500 m, 250 m and the split. The card with each side's place and what waits there shows from 600 m, or 320 m while you're racing (`ROADS` in ui/hud.ts).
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
node scripts/midnight-wash/test-lamps.mjs                   every tail-lamp trail leaves from the middle of its lamp
node scripts/midnight-wash/test-ground.mjs                  ground and roads at every kind of fork
node scripts/midnight-wash/test-parcel.mjs                  deliveries and charms: picked up once from any lane at any speed, deliveries thrown out once and paid for as they are
node scripts/midnight-wash/test-roads.mjs                   whole nights of road: nothing steps where two roads join, branches never meet again, no road under the sea, nothing in the lanes, no cliffs
node scripts/midnight-wash/test-run.mjs                     whole nights with novice, decent and sharp drivers, the garage's sums and the shrine's odds; use 96 players, 24 raise false alarms; `--cars` sets every car against the others
node scripts/midnight-wash/test-touch.mjs                   the pedals and wheel under real fingers
node scripts/midnight-wash/test-handling.mjs                all thirty cars must differ
node scripts/midnight-wash/test-mods.mjs                    every part does something and breaks nothing
node scripts/midnight-wash/test-strict.mjs                  sums a phone can't do, in every place, weather and hour: run it after any shader change
node scripts/midnight-wash/test-sharpness.mjs               lowers the resolution only when that helps
node scripts/midnight-wash/test-hitch.mjs [seed]            anything that stops the picture: a shader made on the road, too much sent to the graphics card in one frame
node scripts/midnight-wash/test-garbage.mjs                 memory thrown away while driving
node scripts/midnight-wash/test-chunks.mjs                  how long building the road ahead takes
node scripts/midnight-wash/test-rest.mjs                    in and out of the rest area in every car: what it passes, skipping, pausing, reloading
node scripts/midnight-wash/test-shrine.mjs                  the shrine: odds, paying, skipping, a slow or failed download, graphics bought and won
node scripts/midnight-wash/test-cat.mjs                     the cat never comes through the glass, in any car
node scripts/midnight-wash/liveries.mjs [car|design]        paints the graphics on cars (cars/art/): after changing anything in dev/art/, or a car's body. Then portraits.mjs
node scripts/midnight-wash/portraits.mjs                    repaints the cars shown in menus (ui/portraits/): run it after changing a car, a paint or the painter
node scripts/midnight-wash/test-sturdy.mjs                  real phones: no signal, no WebGL, a call, the picture lost, the back button, two tabs, broken saves, ten visits
```

`#/midnight-wash?qa` exposes `window.__mw` for staging a scene. Cars are built by `scripts/midnight-wash/cars/build.py` (Python, no Blender); `turntable.mjs` beside it takes pictures of them.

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
