# Kogane Tobi 16T and road sound

The 1988 Tobi is a 900 kg, front-drive hatch with a turbocharged 1.6 L inline-four. Listen for a short intake bark when the pedal opens, a quick chirp during a shift and a longer, slowing flutter on a loaded lift. Drive changes gear at 15, 27, 41 and 57 m/s. Fifth reaches the 7,600 rpm redline at 81 m/s.

## Using the motor

[createMotor](../../src/prototypes/lowbeam/engine-audio/index.ts) accepts `(ctx, output, model = false)`. The caller retains the effects bus, radio, limiter and context. The [original controls and cue lifetimes](engine-audio.md) still apply.

| Model argument | Car | Crank |
| --- | --- | --- |
| Omitted or `false` | Aster 26R | Turbo inline-six |
| `true` | Ibis M36 | Mid-engine V6 |
| `'tobi'` | Kogane Tobi 16T | Turbo inline-four |

Two optional `MotorState` values default to zero. Supply each on a scale from 0 to 1.

- `wet` controls water on the road. At the default 0.79 the tyres throw spray while the roof stays quiet. Spray builds above 4 m/s and recedes inside tunnels. Road texture follows wheel speed and the distance travelled. Slip reduces the spray layer so the skidding tyres stay distinct.
- `rain` controls impacts on the glass and roof, including at rest. The caller passes the result of `world.rainAt(s, wet)`, which already accounts for tunnels, crossbeams and overpasses. The motor uses a 31 ms smoothing time constant. On a short covered section the driver can still hear water beneath the tyres.

## How it works

The [Tobi crank](../../src/prototypes/lowbeam/engine-audio/tobi.ts) fires 1–3–4–2 every 180 crank degrees. Unequal runner transit times, cylinder charge, turbulent gas and a reflected pressure pulse shape the exhaust. Intake draw and closure use the other channel of the same play head. This preserves the timing of the ports through a rapid upshift. The body, collector and airbox have fixed resonances as the firing frequency rises.

The small turbo builds pressure with a 93 ms time constant and coasts down over 255 ms. Flow and shaft whistle change with pressure. A single filtered noise source carries the recirculation valve, with three closely spaced releases on a shift and up to five on lift. Each release falls in pitch and level. Low-load shifts need no discharge.

The [surface generator](../../src/prototypes/lowbeam/engine-audio/ambience.ts) scatters taps across two stereo buffers. Each event has its own position, level and interaural delay. Decays wrap across the buffer boundary. The wet contact opens a low-pass filter on the wheel texture, while the wind softens under cover. Fine drops mix with larger beads resonating on the roof. Their separate filter keeps the attacks audible inside the car. These layers add no audio files or per-droplet Web Audio nodes. The existing panel and rail bank still handles body contact.

## Listening and measurements

The implementing Astra agent listened to digital recordings from Lowbeam builds `2027-01-01-f` and `2027-01-01-g` in muted headless Chromium 161.0.8219.4. The 19-second grid and 24-second Narrows tests on build `f` used the game's Drive and Route with physics at 120 Hz and motor updates at 60 Hz. All three cars followed the same driving script, with steering adjusted for traffic and bends. The two original cars also ran against a saved copy of the earlier motor. All 1,140 grid states and cue lists matched within each before-and-after pair.

These 48 kHz stereo measurements are at the motor output. FFmpeg measured integrated loudness and true peak. The side level uses the RMS of half the left-minus-right difference. Update times cover the main-thread motor call, excluding physics and audio rendering.

| Grid, wetness 0.79 | True peak, dBTP | LUFS | Side, dBFS | L/R correlation | Mean update, µs | p95, µs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Aster before | −6.6 | −18.1 | −31.08 | 0.813 | 10.28 | 15 |
| Aster after | −6.6 | −18.2 | −31.28 | 0.820 | 11.50 | 15 |
| Ibis before | −6.6 | −18.5 | −31.51 | 0.808 | 8.64 | 15 |
| Ibis after | −6.6 | −18.5 | −31.74 | 0.817 | 9.27 | 15 |
| Tobi | −8.9 | −17.7 | −31.22 | 0.825 | 10.57 | 15 |

With identical random seeds, the original cars' crank, noise and tunnel buffers were byte-identical at 44.1 and 48 kHz. Across eight-second parked rev tests the rendered differences were −82.8 dBFS RMS for the Aster and −80.7 dBFS RMS for the Ibis. In a separate test on one audio clock, the old and new parked motors differed by less than −104 dBFS RMS, comparable to two copies of the old motor.

At 4,500 rpm under load, the strongest measured engine order in the Tobi was 150 Hz, followed by 300 Hz. Both six-cylinder cars led at 112.5 Hz from their paired collectors. The first Tobi take had a dominant low note. Reducing that resonance brought the grid run from −16.0 to −17.7 LUFS. The third take made the short shift release and longer lift easier to distinguish. The hatch reached fifth at 13.24 seconds in the grid fixture.

| Narrows, full rain | True peak, dBTP | LUFS | L/R correlation | Tunnel entry / exit, s |
| --- | ---: | ---: | ---: | ---: |
| Aster | −6.5 | −16.4 | 0.608 | 4.17 / 16.37 |
| Ibis | −6.6 | −16.5 | 0.574 | 4.03 / 14.95 |
| Tobi | −6.6 | −15.8 | 0.580 | 4.18 / 17.02 |

Two cockpit drives at about 28 m/s used the actual viaduct triangles and shelter mask. Both runs had full road wetness. Subtracting the run with no falling rain isolated the roof contribution. Across the first overpass it fell from −38.8 to −99.6 dBFS RMS, then returned to −38.2. The second crossing went from −37.3 to −99.9 and back to −38.4. This check also caught an early take whose long ringing drops sounded like bubbling water.

## Release and cost

A production Vite build in memory kept the 138,284-byte contact bank intact. The 48 kHz context held seven shared procedural buffers across all three cars and both surface layers, totalling 4,508,576 bytes of sample data. Eighteen suspended remounts allocated no further procedural buffers and rendered silence. The Aster and Ibis use 12 continuous sources each and the Tobi uses 13. Each adds one more source the first time rain reaches the roof.

The live test on build `f` used the real mixer, pursuit and limiter with music at zero, pausing and resuming once and changing cars nine times. All 161 live sources ended. The recording had no missing blocks and became silent 18.9 ms after disposal, including limiter delay. The 458 sources from the suspended test also ended. After garbage collection, none of the 619 tracked source objects remained reachable through weak references. A separate 44.1 kHz test requested twenty cues per frame at 120 Hz, changed cars six times, tried weather inputs outside their usual range and called disposal twice. It peaked at −6.4 dBTP and produced no audio after suspended disposal.

On this workstation, total host CPU sampled every 750 ms during the live browser test averaged 9.9% and peaked at 16.7%. The shared CPU guard can delay an entire timing sample. These numbers describe the test machine. The radio stayed off, and hardware playback and mobile browsers were outside this check.

The production test on build `2027-01-01-g` also checked menu previews while the saved car differed from the preview. All nine switches selected the expected crank. All 159 live and 458 suspended sources ended, with no retained source objects after garbage collection. The limiter output fell silent after 18.6 ms. Host CPU averaged 8.7% and peaked at 14.3% in that run.

In the same build, 3,600 updates during a minute of wet cockpit driving at 4,500 rpm took 21.32 ms of main-thread elapsed time in total. At a fixed 36 m/s, full rainfall and surface water together raised the exterior RMS by 0.13 dB over dry pavement. The side signal rose from −33.05 to −32.37 dBFS. A 30 Hz update run at 44.1 kHz with the contact bank deliberately unavailable still produced a hit and scrape at 16.28 seconds.

## Local checks

The listening files and fixture code live in the private `lowbeam.local/engine3/` directory. In `engines.wav` the Aster, Ibis and Tobi start at 0, 5.23 and 10.46 seconds. `valves.wav` repeats that order at a fixed 4,500 rpm. Each comparison matches the excerpt RMS before joining the takes. `weather.wav` preserves the relative levels of the parked shower, overpass and Narrows exit.

With the shared Vite instance running at `127.0.0.1:5273`, these checks use one muted browser per invocation. Run one line at a time from the repository root.

```powershell
./three-nights.local/limit.exe 3 node lowbeam.local/engine3/listen.mjs after-aster:aster:grid:wet after-ibis:ibis:grid:wet tobi-grid:tobi:grid:wet
./three-nights.local/limit.exe 3 node lowbeam.local/engine3/listen.mjs aster-hold:aster:hold ibis-hold:ibis:hold v3-hold:tobi:hold v3-park:tobi:still:toggle
./three-nights.local/limit.exe 3 node lowbeam.local/engine3/listen.mjs tobi-overpass:tobi:bridge:mask tobi-covered:tobi:bridge:covered stress:tobi:stress:invalid:120:44100
./three-nights.local/limit.exe 3 node lowbeam.local/engine3/check.mjs narrows
./three-nights.local/limit.exe 3 node lowbeam.local/engine3/check.mjs surface
./three-nights.local/limit.exe 3 node lowbeam.local/engine3/check.mjs failure
./three-nights.local/limit.exe 3 node lowbeam.local/engine3/release.mjs production
```
