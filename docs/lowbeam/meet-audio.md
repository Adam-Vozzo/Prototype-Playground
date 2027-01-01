# Overlook 07 · The rooftop at night

[Meet audio](../../src/prototypes/lowbeam/meet-audio/index.ts) makes the sound of the deck, traffic, harbour, Night Udon and player actions from synthesized PCM. It reads the same local coordinates and animation clock as [the court](../../src/prototypes/lowbeam/meet/index.ts). The van's programme and the shared limiter live in [sound.ts](../../src/prototypes/lowbeam/sound.ts). This module has no music, speech, fetched samples or extra packages.

## Integration

```ts
import { createMeetAudio, type MeetSoundState, type MeetCue } from './meet-audio/index.ts'

const deck = createMeetAudio(ctx, effects)
const step = (dt: number, state: MeetSoundState | null) => deck.update(dt, state)
const contact = (kind: MeetCue) => deck.cue(kind)
```

Connect the caller's effects fader to the master limiter. Its default gain is 0.57. The rooftop sum is at unity. Creating the controller allocates no audio nodes or sample buffers. The first non-null update opens the scene.

Use seconds for both frame duration and the court clock. Supply the walker's local X and Z, eye height, yaw, speed and integer step count. At yaw zero the walker faces −Z, with +X on the right. Wetness runs from 0 to 1. Use the active host index for focus, −1 for none, and the current car index for keys. Pass the same serve progress that moves the dispenser.

Keep updating during an interaction. The first frame establishes the stride and machine position without replaying contacts. A count reset is silent. A missed stride plays only the latest foot. Switch to null when leaving, then call `dispose()` on final teardown. Neither operation changes the shared listener, bus or context state.

## What moves

- [Traffic](../../src/prototypes/lowbeam/meet-audio/traffic.ts) follows 15 cars on the elevated bend, with a second, quieter stream of 11 cars below the opposite rail. Each approaching car keeps its own pan, distance filtering and Doppler shift until it leaves earshot. The upper lanes use the same 600-division curve, 2.073 m lane offsets, initial spacing and opposing speeds of 17.6 and 21.84 m/s as the rendered fleet. A 53 m cutoff keeps both ends of the bend silent as cars wrap.
- [The harbour](../../src/prototypes/lowbeam/meet-audio/air.ts) places the horn at the feeder's mast, 47 m aft of the ship's centre. Its world position maps to (25, 2.77, 363) on the Terrace. A pressure rise, slight pitch drift and two low-pass returns carry the blast beyond the valve closure. The nearer unloaded engine blips come from parked guests' tailpipes. Each firing pulse excites a fixed collector response while RPM changes. The next car differs from the last, and returning from a menu preserves the intervals between events.
- The shower follows the weather line above 0.85. After rain, wet tread and wet tyres remain audible. The canopy shades the ground beneath the kiosk. Six footfall variations, the keys and the switch share [the player's Bay 06 foley](../../src/prototypes/lowbeam/bay-audio/foley.ts). The other [contacts](../../src/prototypes/lowbeam/meet-audio/foley.ts) belong to this deck.

## Night Udon

The order cue is the brass button. The moving parts read the [kiosk animation](../../src/prototypes/lowbeam/kiosk/index.ts) every frame. The sound of each motor follows the velocity of its own smoothstep and falls away when the part stops. This allows an interrupted or reversed movement to remain in sync without any wall-clock timers.

| Motion | Serve progress | Time from order at normal speed |
| --- | --- | --- |
| Shutter unlatches | 0.24 | 384 ms |
| Tray starts | 0.51 | 816 ms |
| Shutter reaches its stop | 0.59 | 944 ms |
| Tray seats and the bell strikes | 0.92 | 1,472 ms |
| Collection becomes available | 1.00 | 1,600 ms |

Pickup flexes the paper rim. The empty tray and shutter retrace their travel over 550 ms. The latch catches as progress falls through 0.24. The return has no second bell. A handoff follows the focused host. The weather phone, a switch, keys and a short agreement gesture complete the seven interaction cues. Keys and agreement retain their initial contact even if starting a drive leaves the court on the same frame.

## Offline checks

I listened to the stereo captures from the local `final` pass, with gain added only for monitoring. The tests drive the production mixer and use [Visit](../../src/prototypes/lowbeam/meet/visit.ts), [Walker](../../src/prototypes/lowbeam/on-foot/path.ts) and the Terrace floor. A device-free Node reference renderer models the buffer sources, low-pass filters, gains, smoothing and equal-power panning. Its 32-sample control blocks approximate browser rendering. These figures cover the effects bus before the master limiter. The live browser mix with the van and whole-game CPU use require a separate check.

| 48 kHz capture at 0.57 gain | Stereo RMS, dBFS | Peak, dBFS |
| --- | ---: | ---: |
| Spawn, 0.5–6.2 s | −49.2 | −35.7 |
| West rail, 0.5–9.8 s | −43.4 | −27.0 |
| Walking after rain, 0.47–8.98 s | −46.2 | −27.6 |
| Order, collection and handoff, full clip | −46.9 | −27.0 |
| Horn over traffic, first 2.45 s | −43.0 | −28.7 |

The position check compared 16,128 audible vehicle samples with the court paths and lane offsets. The acoustic centre sits 19 cm above the road. At the west rail, a pass at 8.25–8.50 s favoured the left ear by 6.9 dB. Turning the player around put the same pass 7.7 dB to the right. In the listening pass, the canopy reduced the tyre noise enough to separate the shutter from the sliding tray. Softening the thin spray under the toe made the quick steps easier to distinguish.

Two successive orders at 15, 60 and 144 updates per second triggered each contact on the matching animation frame, within one rendered sample of the frame timestamp. A jump from closed to fully open played only the latest contact. Six suspended visits, seven rapid returns, suspension during a fade and repeated disposal ended with zero sources and zero output connections. The separate 44.1 kHz stress render at 120 updates per second fired bursts of twenty cue requests at unity gain. It peaked at −15.3 dBFS and retired all 354 sources.

The ten-minute run covered 954 footfalls, eight horn calls and 27 parked-engine events. It reached 19 simultaneous sources and −22.2 dBFS peak. All 2,513 sources ended. The output was silent after exit. The reference harness measured 0.027 ms at the 99th percentile for JavaScript updates on this machine, excluding sample rendering. The guard can pause work, so individual wall-clock spikes include queue and scheduling effects.

### Local reproduction

The [scripts](../../lowbeam.local/meet-audio/), [capture directory](../../lowbeam.local/meet-audio/final/), [position and timing report](../../lowbeam.local/meet-audio/final/checks.json) and [long-run log](../../lowbeam.local/meet-audio/final/soak.json) are ignored working files. Run commands in sequence from the repository root. The suite writes the new directory used by the longer test.

```powershell
./three-nights.local/gentle.exe 3 node node_modules/typescript/bin/tsc --project lowbeam.local/meet-audio/tsconfig.json --noEmit
./three-nights.local/gentle.exe 3 node lowbeam.local/meet-audio/suite.mjs review
./three-nights.local/gentle.exe 3 node lowbeam.local/meet-audio/soak.mjs review
```
