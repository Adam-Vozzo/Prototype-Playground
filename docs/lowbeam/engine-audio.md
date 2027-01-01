# Lowbeam vehicle audio

The coupe has a turbo inline-six. A pair of unequal three-cylinder collectors gives it a low growl beneath the six firing pulses per four-stroke cycle. The inlet and exhaust share a play head, so fast gear changes preserve their timing. The pipe, airbox and valve noise have their own resonances. Throttle opens the inlet, wheel speed drives the road and wind, and lift-off releases pressure through a fluttering valve.

## Connecting the motor

Import `createMotor` from `src/prototypes/lowbeam/engine-audio/index.ts` and call it once with the game's `AudioContext` and effects gain. The caller owns the context, volume, mute and music. The motor never connects itself to the destination.

- Call `update(dt, state)` once per rendered frame. Supply elapsed seconds, `rpm` from 850 to 8100, `speed` in m/s, `gear` from 1 to 6 and a Boolean `cockpit`. The other inputs are `throttle`, `brake`, `slip`, `boost` and `tunnel`, each from 0 to 1.
- Normal pressure builds from load and RPM. Lowbeam's `boost` adds overboost. At rest the motor uses rising RPM to make the pre-launch blips audible while the clutch is open.
- Call `cue(kind, strength = 1, pan = 0)` on contact or the game event. The kinds are `shift`, `pass`, `hit`, `scrape`, `start`, `finish` and `boost`. Give strength from 0 to 1. Pan points toward the sound source, with −1 at the left and +1 at the right. For a rail strike the hit and scrape belong on the same side. A physics impulse directed away from the rail needs its sign reversed before it is used as pan.
- A gear change also triggers the shift automatically. A 125 ms guard absorbs a second signal for the same shift. With sustained rail contact, repeated scrape cues use the rubbing portion of the metal sound. An isolated scrape decays on its own.
- Call `dispose()` when leaving the game. It is safe to call more than once. A running motor fades for 12 ms, stops its sources and disconnects its own output. A suspended motor disconnects immediately. A new motor fades in over the same interval.

## Source and mix

The engine, gearbox, compressor, wind, brakes, tyres, pass-by, exhaust pops and event envelopes are synthesized in Web Audio. Entering the tunnel opens a send to a generated stereo impulse response. The first wall returns arrive at 29 and 41 ms. Closing the send lets the reflections finish outside the portal. The cockpit cuts high-frequency air noise and emphasizes chassis vibration.

The Sound plugin generated the original steel panel and rail effects for Lowbeam. Three strikes and two sideswipes were trimmed, downmixed, levelled and faded into `bodywork.wav`, 2.88 seconds of mono 24 kHz PCM. The source take, matching continuation and prompt are kept privately under `lowbeam.local/engine-audio/`. Vite imports the bank with `?url`. The procedural impact and scrape play during loading or if decoding fails. No other audio assets are used by this module.

Eleven continuous sources share cached buffers per context. Cue spacing, a limit on concurrent layers and a soft output curve leave headroom for the game mix. Levels below apply at the motor output, before any gain, compressor or music in the caller.

## Listening checks

The implementing Astra agent listened to direct Web Audio recordings in code mode from the local Vite version of Lowbeam using muted, headless Chromium 161.0.8219.4. The first two runs used the game's `Drive` and `Route` at 120 physics ticks per second with the same state mapping as `sound.ts`. The audio was recorded in isolation. The full soundtrack mix, hardware speakers and mobile browsers were outside this check.

| Local recording | What to listen for | True peak | Integrated |
| --- | --- | ---: | ---: |
| `grid.wav`, 19 s | Pre-launch blips, launch at 2.61 s, upshifts, lift at 8.3 s, overboost, tyre squeal and two lighter impacts | −6.6 dBTP | −18.1 LUFS |
| `narrows.wav`, 24 s | Entry at 4.2 s, close passes on both sides, sixth gear, braking, a hit at 11.53 s, rail contact at 16.5 s and exit at 19.75 s | −6.6 dBTP | −15.9 LUFS |
| `drive.wav`, 19 s | Scripted acceleration, tunnel, scrape, hit and cockpit transition at 30 updates/s and 44.1 kHz | −6.6 dBTP | −16.1 LUFS |
| `stress.wav`, 7 s | Twenty cue requests per frame during the burst at 120 updates/s, six remounts and silence after disposal | −6.2 dBTP | −11.6 LUFS |
| `live.wav`, 13.8 s | Live AudioContext, variable frame timing and six immediate restarts | −6.6 dBTP | −17.7 LUFS |

The live test recorded every render block. All 149 scheduled sources ended and the output reached digital silence after the 12 ms fade. The first motor took 15.4 ms to create in that run. The combined driving and audio update averaged 0.047 ms on the main thread. In a separate minute of sustained load the 3,600 motor updates took 24.8 ms total. Timings are specific to this machine.

The first listening pass exposed a thin upper register and short, similar-sounding transients. The revised collector response, valve texture, Doppler pass and metal layers make the sources easier to distinguish. Matching fade-in and fade-out removed a level spike on immediate restarts. A forced WAV request failure still produced both contact sounds. A separate check found the exact 138,284-byte bank in the existing Studio export and decoded it from a local file URL.

## Repeating the checks locally

The recordings and Playwright harness live in `lowbeam.local/engine-audio/` on the development machine. With Vite already running on port 5273, run one check at a time from the project root.

```powershell
./three-nights.local/budget.exe 4 node lowbeam.local/engine-audio/listen.mjs grid grid 48000 60
./three-nights.local/budget.exe 4 node lowbeam.local/engine-audio/listen.mjs narrows narrows 48000 60
./three-nights.local/budget.exe 4 node lowbeam.local/engine-audio/listen.mjs drive drive 44100 30
./three-nights.local/budget.exe 4 node lowbeam.local/engine-audio/listen.mjs stress stress 44100 120
./three-nights.local/budget.exe 4 node lowbeam.local/engine-audio/live.mjs
./three-nights.local/budget.exe 4 node lowbeam.local/engine-audio/offline-bank.mjs
```
