# Nami Pass handling

Brake on the approach, release as the bend tightens and steer towards the striped inside edge. Unwind the wheel before using boost. The climb and descent share the same 6 km of road, twenty bends and five hairpins.

## Reading the board

The entry target is `sqrt(radius × lateral acceleration)`, in m/s for a radius in metres. The stock Aster in default rain has room to adjust its line at 6.0 m/s² in hairpins and 6.4 m/s² elsewhere. That yields 59 km/h for the tightest fold and 127 km/h for the broadest sweep. The posted speeds stay fixed across cars, tyres and weather.

The brake call aims to reach the posted speed 35% into the entry transition. The estimate assumes 8 m/s² braking on level wet pavement, corrected for the grade midway to that point. Gravity helps uphill and works against the brakes downhill. The HUD lights about 0.58 s before braking is due at the current speed. The call clears within 1.2 m/s of the target or after the apex.

A clean apex requires at least 72% of the posted speed, at least 0.7 m inside the centre line and a clean exit. Aim within 0.77 m of the 2.5 m line for a perfect corner. Scuffing the rail breaks the chain. Clean corners refill boost on exit.

| Medal | Minimum clean apexes | First light | Down the wire |
| --- | ---: | ---: | ---: |
| Bronze | 7 | 4:15 | 4:10 |
| Silver | 12 | 3:45 | 3:42 |
| Gold | 16 | 3:24 | 3:20 |

Time and apex count must qualify on the same run. The time limits leave a cautious driver room to recover for bronze. Holding the posted speeds earns silver on a tidy line. Gold takes faster entries and clean exits.

## Reproducing the comparison

Run from the repository root with Node 24 or later. On the shared Windows release machine prefix each Node command with the usual `gentle.exe 2` CPU guard.

```sh
node tools/three-nights/lowbeam/ridge-line.mjs control --check
node --test --test-isolation=none --test-name-pattern='Nami|mountain|keyboard.trip|pace.board' scripts/test-lowbeam.mjs
```

Each trial starts a fresh `Drive`, calls `begin()` and changes only control inputs. Physics runs at 120 Hz. The digital profiles hold full left, full right or neutral and use binary pedals. They look ahead along the road and account for lateral velocity and rotation when deciding to hold, release or countersteer. The live harness sends the same decisions as key events. It uses the boosted driver at 1.04× with a minimum 140 ms between decisions. Check both directions after rebuilding the studio.

The report in `lowbeam.local/pass-handling/control.json` includes first brake call distance in metres before the curve, speed at the target point, interpolated inside distance at the apex and the exit verdict. Each run also reports pedal use, steering holds and releases, boost, rail contacts and impacts. For separate studies, replace `--check` with `--cars` for all three chassis, `--max` for full upgrades or `--sweep` for five keyboard pace settings.

## Calibration

The table gives seconds and clean apexes for a stock Aster in 79% wet conditions. The pace multiplier applies to the sign. Keyboard decisions are 150 ms apart unless stated otherwise.

| Profile | First light | Down the wire |
| --- | ---: | ---: |
| Novice, 250 ms, 0.92× | 235.38 / 16 | 234.03 / 20 |
| Lift without braking | 220.50 / 20 | 216.88 / 18 |
| Brake from HUD call | 216.64 / 20 | 214.05 / 20 |
| Keyboard, 1.00× | 216.08 / 20 | 213.48 / 20 |
| Analogue, 100 ms, 1.06× | 206.01 / 20 | 203.54 / 20 |
| Keyboard, 1.10× | 201.28 / 20 | 198.73 / 20 |
| Keyboard with boost, 1.10× | 201.50 / 20 | 198.62 / 20 |
| Late braking, 250 ms, 1.10× | 198.56 / 18 | 193.12 / 17 |
| Skip braking on four hairpins | 205.67 / 16 | 200.69 / 16 |
| Steer at full throttle | 218.68 / 2 | 216.88 / 0 |
| Full throttle without steering | 307.63 / 0 | 282.50 / 0 |

The `board` run holds gas for 350 ms after BRAKE appears and responds on the next key decision. It reached all forty turn-in points within 5 km/h of the sign. The 1.10× keyboard driver earned 19 and 20 perfect corners with no rail contacts. Boost alone gained little on the short straights. Skipping the brakes on the four hairpins signed below 83 km/h left enough apexes for gold, but cost 4.39 s uphill and 1.96 s downhill against that same driver.

The same 1.10× keyboard driver in a stock Ibis earned 20 apexes each way at 195.18 and 193.86 s. The front-drive Tobi took 201.53 and 197.82 s with 17 and 19 apexes. It brushed the uphill rail twice. At the posted speeds the Tobi cleared all forty corners perfectly in 215.49 and 212.94 s. All three cars earned zero apexes on both full-throttle runs without steering.

At 0.85× the Aster earned bronze on both stages. At 0.70× it crossed 19 uphill and 18 downhill apexes below the speed floor despite staying clear of both rails, earning no medal.

## Human playtest

Ask a first-time driver to run the descent on keys without coaching. Watch whether they notice the brake call at Paper Folds, release the brake before turning and recognise why an exit scrape broke a chain. Compare their second attempt after they learn when to unwind. The measured runs are scripted inputs. How quickly people learn these cues still needs a playtest.
