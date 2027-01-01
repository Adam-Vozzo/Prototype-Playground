# LOWBEAM · Sound on Nami Pass

[The pass mixer](../../src/prototypes/lowbeam/ridge/sound/index.ts) follows the car from Breakwater to Sunrise Point in either direction. It generates short PCM buffers in memory and plays them through Web Audio. All of its sound comes from the code in [the texture bank](../../src/prototypes/lowbeam/ridge/sound/textures.ts). The existing motor supplies engine, tyre, brake and roof sounds. The radio remains independent.

## Hookup

Use the same effects gain as the Bay and the rooftop. Start the pass at unity with the effects fader at its default 0.57. The caller owns the context, effects volume, compressor and mute.

```ts
import { createPassSound } from './ridge/sound/index.ts'

const pass = createPassSound(ctx, room)
pass.update(dt, state)
pass.update(0, null) // Leave the pass
pass.dispose()       // Final teardown
```

Pass the current state on each draw. Reusing the same object is safe. The first active frame establishes position. Creating the controller or updating it with null before entry builds no audio graph or buffers.

| Field | Meaning |
| --- | --- |
| `s` | Metres up the mountain from Breakwater, from `d.rally.road.world(d.s)`. This decreases on the return run. |
| `down`, `x` | Descent flag and lateral metres, positive to the driver's right in both directions |
| `speed`, `clock` | Absolute metres per second and simulation seconds from `d.clock`. Supply elapsed draw seconds separately as `dt`. |
| `car` | Optional index into [running gear](../../src/prototypes/lowbeam/cars/wheel-angles.ts). The Aster is the fallback. |
| `wet`, `cabin` | Surface water from 0 to 1 and a Boolean for the interior camera |
| `brake`, `slide` | Brake pressure and slide from 0 to 1 |

## What follows the road

**Breakwater and the cedars.** The eastward bay projects onto the road's right vector. A darker wash trails the breaking wave. Wind in the crowns moves separately from the closer flutter of needles. Sparse cries and short woodland calls need quiet time in the relevant habitat. Their waiting time carries through menu visits. Rain above 0.85 wetness suppresses calls and brings up the wet canopy. The cabin attenuates the outdoors more than vibrations through the floor.

**Kite Bridge.** The cleft opens to the uphill right. Wind rises towards that rail and changes ears on descent. The first and last 104 m spans have trusses. Their 13 m members briefly colour the rolling sound. The middle span stays open to the wind. Stopping lets the deck settle.

Four expansion joints sit at 2,880, 2,984, 3,088 and 3,192 m. Each axle must cross the joint itself. A car that stops astride a seam gets the second contact only as the rear wheels roll off. The Aster's axles are 2.58 m apart, the Ibis's 2.52 m and the Tobi's 2.32 m. At 54 m/s those gaps are about 48, 47 and 43 ms. The mixer interpolates the crossing within the update so two axles crossing during one draw still arrive separately. Reversing the clock, changing direction or jumping across the course discards the old crossing history.

**Hairpins.** Both inside wheels are checked against [the road markings](../../src/prototypes/lowbeam/ridge/asphalt.ts) on turns of at least 130°. The narrow broken stripe sits 3.75 m from the centre and repeats every 5.3 m. The wider alternating paint occupies the shoulder near the apex. The short texture follows wheel speed, lateral overlap and load. A clean line off the paint stays quiet.
