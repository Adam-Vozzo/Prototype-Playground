# North Quay · Listening to Bay 06

The [bay audio module](../../src/prototypes/lowbeam/bay-audio/index.ts) synthesizes the room, the quay and the player's movements in Web Audio. The workshop has no audio downloads, music, recordings or third-party samples. The game supplies the context and a separate effects gain feeding its limiter.

## Using the room

```ts
import { createBayAudio, type BayAudioState } from './bay-audio/index.ts'

const bay = createBayAudio(ctx, effects)
function updateBay(dt: number, listener: BayAudioState | null) {
  bay.update(dt, listener)
}
```

Pass elapsed seconds and the listener every frame that audio is active. Use the player's position and eye height in metres, speed in metres per second and yaw in radians. At zero yaw, the player looks down −Z. A right turn faces +X. Give `wet` the current 0–1 weather setting throughout the visit. The room applies it to rain and displaced water at the south threshold. `car` selects the door's body resonance.

- Set `walk` to false for the inspection camera. The room gets quieter, station actions stay audible and changing `step` never plays a shoe.
- On foot, supply an integer `step` per actual footfall. The first frame establishes the count. A jump plays only the most recent contact. A reset establishes a fresh count.
- Call `cue(kind)` for `switch`, `fit`, `can`, `handle`, `door`, `keys` or `jack`. The counter dispenses a can down a chute. At the office sill, blue drum or end shelf, the same cue sets it down.
- Trigger `handle` as the grip is pulled. The latch opens after about 47 ms and the hinge reaches its stop around 560 ms. Trigger `door` when it shuts. Ease the optional `sealed` value from 0 to 1 as the door closes around the listener. At 1, a high shelf reduces exterior and reflected sound above 730 Hz by up to 19 dB. The direct latch and key sounds stay clear. Omitting `sealed` leaves the room open.
- Pass null to leave. The air fades in 28 ms. On a direct transition to free drive, the latch can finish within 186 ms of the first contact, or the keys within 205 ms. Skipping the swing silences the hinge before the latch lands. Call `dispose()` on teardown. The caller retains its context, bus and listener.

## What moves

The two five-blade extractors follow the angular speeds in [the east wall model](../../src/prototypes/lowbeam/workshop/air.ts). The vending compressor cycles beside the office window. Ballasts sit over the service pad and power bench, with a brief pressure release at the hose reel. The two vents lead into the diagonal loading lane. From inside, the sea comes through the 5.86 m shutter. Crossing it spreads the waves out along the edge of the quay. The more distant low wash is aligned with the ship.

Each mono source follows the listener's right axis, distance and height. Sounds behind the listener lose some high frequencies. The [texture bank](../../src/prototypes/lowbeam/bay-audio/textures.ts) builds one loop per update over the opening fade. Later visits share the samples and start at new offsets. All scheduling uses the audio clock and the frame update.

The [Foley generator](../../src/prototypes/lowbeam/bay-audio/foley.ts) combines damped resonances, filtered noise and small clusters of contacts. Six sole takes vary the heel, toe delay and grit, with a separate layer for water expelled by the tread. A short stereo impulse returns the first reflections at 14 and 16 ms. The send grows in the loading lane and falls away outside. Thirteen loops and at most twelve concurrent contacts feed a live room.

## Listening checks

I listened to stereo Web Audio captures from muted headless Chromium 161.0.8219.4, repeating the same routes with monitoring gain. These checks cover the digital signal only. The original captures retain the game's level. Only the comparison file and listening previews apply additional gain.

### Offline renders

An `OfflineAudioContext` ran the production room at 48 kHz, with a 0.57 effects gain and the game's limiter settings. For the turn test the listener updated at 60 Hz. Measurements cover the last second of each two-second stop, allowing the previous bearing to fade. Positive differences mean the right channel was louder.

| Position | Stereo RMS (dBFS) | R − L (dB) | After a half turn (dB) |
| --- | ---: | ---: | ---: |
| Service pad | −53.8 | +0.9 | −1.1 |
| Extractors | −44.2 | +10.6 | −10.3 |
| Vending machine | −47.9 | −5.4 | +5.2 |
| Bench | −51.2 | −3.4 | +2.5 |
| Shutter | −53.6 | +3.7 | −3.2 |
| Quay | −44.7 | +5.8 | −5.5 |
| Ramp mouth | −48.0 | −6.9 | +6.8 |
| Deep lane | −44.8 | −7.1 | +7.0 |

Replaying one recorded walking path helped separate the brief heel attack from the scrape that follows it. In the [matched comparison](../../lowbeam.local/bay-audio/final/heel-comparison.wav), the first take has a bright hiss on each stride. The second keeps the heel and softens the scrape. Both play at −22.05 dBFS RMS. The second has 3.9 dB less energy relative to the full signal through a 1.8 kHz high-pass filter.

At the same seated position, the open, half-closed and shut door produced −55.9, −59.1 and −61.8 dBFS RMS. The same high-pass measurement fell by 19.8 dB from open to shut. Leaving `sealed` undefined matched zero.

### Live game

An isolated test profile ran the Vite game in studio mode. A silent tap captured just the workshop effects after their volume control, before the shared limiter. Test movement used the game controls, with the player repositioned between distant interactions. The captures exclude the engine and radio.

**Mix change after capture.** The following measurements predate the change in walking radio gain from 0.86 to 0.37 (−7.3 dB). The previous percussion could mask both footfalls and the can. The change affects the radio only. These measurements cannot predict the change in total mix level. The revised balance has not been auditioned in this pass.

| Live section | Workshop RMS (dBFS) | Workshop peak (dBFS) | Full mix RMS (dBFS) |
| --- | ---: | ---: | ---: |
| Garage inspection | −63.1 | −48.2 | −31.6 |
| Walking backwards | −47.1 | −27.4 | −30.8 |
| Through the roller door | −46.1 | −26.3 | −32.0 |
| Berth | −46.2 | −32.4 | −31.2 |

The full mix meter accumulated power at the limiter output without retaining any of that audio. In a separate station pass, the fan favoured the right ear by 10.8 dB and the left by 9.1 dB after a half turn. The can peaked at −26.3 dBFS on collection and −29.3 dBFS on delivery. In the Tobi, the closing impact landed 11 ms after the door crossed 97% sealed. The regular boarding, skipped swing, seated return, walk and photo pause runs had no missing audio blocks or browser errors. Each ended with a silent workshop bus and no active sources.

Six suspended visits, seven rapid returns, suspension during a fade and disposal in both context states ended all 243 sources and released all connections to the effects bus. A separate 44.1 kHz stress render at 120 updates per second and unity gain reached 25 simultaneous sources, peaked at −16.0 dBFS and ended in silence.

### Repeating the checks locally

The [test scripts](../../lowbeam.local/bay-audio/) and [captures](../../lowbeam.local/bay-audio/final/) are ignored local fixtures. The [walk](../../lowbeam.local/bay-audio/final/game-walk.wav), [Tobi boarding](../../lowbeam.local/bay-audio/final/game-stations.wav), [seated return](../../lowbeam.local/bay-audio/final/game-seat.wav) and [loading lane](../../lowbeam.local/bay-audio/final/game-pause.wav) are at game level. The [summary](../../lowbeam.local/bay-audio/final/summary.json) contains the checks and the [balance log](../../lowbeam.local/bay-audio/final/game-balance.json) includes the earlier master readings.

Run one command at a time from the repository root. The live test uses the running Vite studio on port 5273. The final argument selects the Tobi. Use a new output directory to preserve the previous mix reference.

```powershell
./three-nights.local/limit.exe 3 node node_modules/typescript/bin/tsc --project lowbeam.local/bay-audio/tsconfig.json --noEmit
./three-nights.local/limit.exe 3 node lowbeam.local/bay-audio/offline.mjs review places,places-flip,steps,cues,lane,open,half,sealed,unset 48000 60
./three-nights.local/limit.exe 3 node lowbeam.local/bay-audio/offline.mjs review stress 44100 120
./three-nights.local/limit.exe 3 node lowbeam.local/bay-audio/lifetime.mjs
./three-nights.local/limit.exe 3 node lowbeam.local/bay-audio/game.mjs review balance
./three-nights.local/limit.exe 3 node lowbeam.local/bay-audio/game.mjs review stations 2
```
