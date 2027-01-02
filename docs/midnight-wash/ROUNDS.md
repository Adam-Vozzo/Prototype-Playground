# Rounds

Newest last. Scores are out of 10, letters as in [BAR.md](BAR.md).

## 0: Grey box

Boxes for cars and scenery, real road generator, forks, spirit duel, traffic, mood by the clock, first paint pass. Sixteen fixed shots.

## 1: First build, first blind critique

Ten builders replaced the grey box: painted sky, four places, road and signs, cars, driving, run, interface, effects, sound. Then an art director who had built none of it
took 95 pictures, most of them at random.

| A Painting | B Light | C Composition | D Places | E Cars | F Readability |
|---|---|---|---|---|---|
| 7.5 | 7 | 7.5 | 7 | 6.5 | 7 |

Worst first: a bare hill swallows the city at forks into the pass; cars hover (no rear tyres, displaced shadow); staircase reflections; 03:20–04:00 reads as midday;
headlights light nothing; the road is speckle, not wash; rain bursts from the vanishing point; scenery fades in through a dot mesh; forks say everything three times;
blank driver and dotted ink close up. **Protect:** `dawn-bay`, the jizo in lantern light, the city's warm windows and neon.

Before this: draw calls 67–103 → 47–59 on the driving shots (culled separately for picture and mirror); a crash at the start of some bayshore legs; effects no longer cover bumpers.

**Motion test, same round.** No seams, gaps or shimmer worth the name, and chunks arrive unseen. But: the sim steps at 1/120 s and the picture ignored the remainder, so 90, 144 and 240 Hz screens
would judder (the harness always steps 1/60 s, which hid it); wet reflections blink; the car's light and the other branch's scenery change in one frame at forks; coast pines lose their trunks first.
Lesson: test at frame rates other than the harness's own.

**Driving, back first.** Cars are drawn at their exact display time, so every refresh rate from 60 to 240 Hz moves them within 2% of their speed (`test-motion.mjs`). Forks: 192/192 went the way they
meant to; the road is one-way around each split (orange line, then white). Still open: the five cars turn in alike (`test-handling.mjs` fails on purpose until `run/save.ts` separates them);
novices escape about one patrol in four in the city and on the coast; slide smoke swamps portrait phones. No person and no real fast screen has tested any of it.

**Sky, paint and nature, back next.** Night now holds until about 04:00, then a staged blue hour (lemon seam, rose low cloud, lilac, pastel by about 04:42) with lamps going out in ones and twos.
The road is brushed in long washes, blue between lamps; staircase reflections are gone and wet flashing fell from 681 to 68 pixels a frame in the pass, 611 to 171 in the city (builder's count).
Forks into the pass start level, so no hill swallows the city (`test-ground.mjs`, 144/144). Compared as strips, before and after; kept. Sent back: hard edge on the high beam, glow round the car's roofline,
bare shoulder at the fork, lamp lenses that stay lit at dawn.

**Cars, city and effects, back next.** Drivers have bodies that lean and steer, rear tyres show under every bumper, Hako is a noodle van. The city gained staged moments (lit rooms, shrine, ramen cart, beer
garden) but lost neon in five of nine same-spot pictures, so its balance went back: neon is protected. Rain falls as rain instead of bursting from the vanishing point, smoke stays at the tyres,
lamp glow has no rim. Still open: the cars' body shadow lies behind the tyres, so they hover; about 3.8 MB/s of garbage outside effects, with pauses up to 28 ms.

**Road and paint, and the sixteen fixed shots retaken.** Better than round 1's in nearly every one. Forks no longer pop, posts are slim, coast is cheaper (44 random places: median 47 draw calls, worst 61, builder's
count), and a stray bad pixel can't stain the wet road any more. Cars sit on the road: the shadow starts under them. Lesson: photograph a frozen commit on its own port, not the tree people are editing.

**First merge to main** (pull request 166), with round 1 done apart from the interface, the city's neon and the garbage. The pass also gained a maple tunnel, fireflies, lanterns and town lights in the valley.

## 2: Second blind critique

Under way: a new art director and a playtester with real keys, on the merged version.

**Interface and run, back.** The gantry carries the fork; each side gets one short slip after it. Habit sentence said once under the reward cards. A boss could fail to appear when the last rival lingered: fixed.
Early bosses ease off after each loss: novices beat boss one in 134 of 191 tries (was 73 of 135), boss two in 15 of 127 (was 1 of 31), 192 simulated nights a pilot. Sunrise is still 2% for novices.
All five cars are worth taking (decent drivers 40-56% each). **Found, not fixed yet:** 61 of 70 sharp-driver wrecks are silent damage from leaning on the car ahead.

**Art critic, blind, on the merged version** (203 pictures, 76 of them random):

| A Painting | B Light | C Composition | D Places | E Cars | F Readability |
|---|---|---|---|---|---|
| 6.5 | 7 | 6 | 7 | 6.5 | 7 |

Not comparable line by line with round 1: another critic, more random pictures, and the weakest shots weigh most. "It has the colour, not yet the silence." Worst first: no darkness and one blue for the whole
night; one composition; fog that looks like a clear night; far cars without shadows; smudged concrete; slab buildings; stars in the rain; stair-stepped ink; plastic ribbons; phone framing.
Answer: a single page of direction, [NIGHT.md](NIGHT.md), that every builder works from.

**Playtester with real keys and touch, on the merged version.** Two unfair deaths in the live build: contact drains body without an event, and left exits onto two-way roads leave you facing traffic (30 of 30, hands off).
Also: the first road needs no steering and pays for it; leading a duel is driving alone; hints jam; the wreck isn't a moment; every night opens the same; a night can't be resumed; held keys pick your reward.
Keep: boost, driven forks, rival writing, reward cards, the painted world. Lesson: a script that knows the rules doesn't find what a beginner hits in the first 77 seconds.

**Round 2, cars:** accepted. Eleven traffic bodies with people, a dog and lace seat covers; lettering turns into one mark when small; body colours hold in the dark. Sent back: rivals' personal lamps are as big as the car at 150 m and sit beside it.

**Round 2, paint:** accepted. Paper floor lowered from about 0.033 (0.075 in blue) to 0.016, 0.013, 0.014; fog in flat sheets with soft lamp discs; concrete as one wash. Yardstick, seed 1: blue-violet over 60% in 8 of 22 (was 20 of 24),
39% of the frame under 0.14 (was 9%), darkest twentieth 0.063 (was 0.107), sky and road 0.066 apart (was 0.062; wanted 0.08). Weakest: rain and coast fog.
Lead fixed a graphics error in the new upload step (`send()` filled one of two outputs): 62 errors in 12 seconds, now none.

**Lead's readability check before release** (7daad833, 20 random stills from 23:45 to 03:55, panels on). Passes: edges, lanes, signs, rival and panels read at every hour; blue-violet over 60% in 5 of 20; 43% of the frame under 0.14.
Short: darkest twentieth 0.063, sky and road 0.067 apart. Must be fixed first: a hard seam across the road in city fog; rain as flat grey spikes; oncoming headlamp streaks like white blades. Also: black boards floating over the bayshore rail; bare city slabs behind the pass.
**Round 2, cars, second pass:** accepted. Rivals' lamps sit on the body and shrink with distance; crew names become one mark. Left: five amber rivals look alike at 150 m; decorated lorry 2.87k and bus 2.70k triangles near.

**Round 2, driving:** accepted for release. Exits: own lane 504 of 504 hands off (240 before). A real wall found and fixed: two lorries abreast taking the same two-lane exit; 0 walls in 413,380 looks. Silent damage 0. A crashed lorry no longer sweeps you off your line.
96 players: decent drivers win boss two 67 of 142 and see the sun on 20% of first nights; sharp 86% (too easy); novices 0% (a wall). Garbage 4535/2199/2189/1977 KB/s down to 2348/1831/1319/1134. Lesson: 24 simulated players raised a false alarm about boss two; use 96.
**Round 2, nature:** pass accepted (lantern strings, inn, dark approach). Coast sent back: four of twelve spots lost their lit houses, and dark without a subject is only empty.
**Round 2, city:** accepted. A lantern street and an electric street in every leg, dark tenements with one bright room, a refinery as a dark tangle with one flame. Spots with no strong coloured sign before 01:15: 6 of 37 (29 at the start of the second list). Weak: the canyon at 03:13; crests don't reveal.
**Round 2, effects, two release faults:** fixed. The grey spikes were water dripping off gantries; the white blade was the near-miss stroke drawn over everything.

**Second merge (#167, 87631703).** Six simulation tests, a production play-through with real keys, CI green. Before it went out the lead's own pictures caught five faults the builders hadn't: a shop window's glow cut off by the road in fog, drips like splinters,
near-miss strokes like white blades, glare boards floating, and road lettering shining through the car's shadow. Lesson: photograph random places on the release itself, with the panels on, every time.
**Round 2, sky:** accepted. 24 same stills, before and after: blue-violet over 60% in 20, now 10; frame under 0.14 9%, now 34%; darkest twentieth 0.107, now 0.063; sky and road apart 0.062, now 0.072. Weak: coast fog near 03:40, coast rain at 00:25.

## 3: Rivals that fight back, a kinder start

Under way: duels with lead changes, the first minute, balance (sharp 86% of first nights, novices 0%), a wreck that says what hit you, nights you can resume, coast lights, rest areas for each place.

**Round 3, coast:** accepted. A village on a bend towards the sea in every leg, with the train timed to it (6 of 6 dusk legs); longest planned unlit run 100 m over 60 legs. Subject nameable in 10 of a new random 12. Watch: about 17 cottages a leg may repeat; nobody has driven a whole leg to judge.
**Round 3, first minute and wreck:** in, not yet played by real hands. First night, median of 30 bots: something to steer round at 5 s, near miss at 8.5 s, a rival in reach at 17 s (65 s in the first playtest). Nights can be resumed from the last fork; later nights open on any road; fog pays double.
**Round 3, paint:** accepted. Overhead lamps in fog no longer leave a tan sheet; white cars stay white away from lamps; near ground darker in fog and rain on the coast. Small gain only: coast fog is still mostly blue because the sky fills half the frame (darkest twentieth 0.095, wanted 0.06).
**Round 3, road:** open rails and low walls accepted. The longer coast bends wait outside the tree until test-sim and test-motion are clean.
**Regression, open:** on a6b2c1c0, test-sim 12 sends 1 of 192 the wrong way at a fork, and test-motion has the rival jump one frame in 5 of 14 runs. Both passed on the release a3daea83. Blocked roads (0 on a6b2c1c0) came later, uncommitted. No release until all three are gone. Lesson: run test-sim and test-motion on every checkpoint that touches sim/, not only before a merge.
**Round 3, interface critic (blind, release 87631703):** clarity 5.5, legibility 7.5, touch 7, keyboard 6.5, feedback 7, beauty 9. DESIGN.md section 11 fails on 320 wide, control states and tab order. Worst: goal never stated (since fixed), first fork a riddle, cargo gauge covers Pause on small phones, buying by keyboard moves focus to the next price, end pages cut off. Sent to the run and interface builder.
**Crash, live since #167 or before:** when the only rivals left for a fork come out in rain and it's dry, the picker had nobody and threw. 27 of 120,000 random nights on 87631703, all at leg 9 or 10; 86 of 120,000 on a6b2c1c0. One line in run/night.ts; 0 in both after it. Reaches players with the next merge.
**Round 3, saved nights:** a reload can't undo damage, losses or a wreck (212 random interruptions, by the builder).
**Whole nights on 449d942b:** test-run 24 3 (216 nights), all limits hold. First-night sunrise: sharp 54% (86% on the last release), decent 25%. No silent damage. Only 24 players, and the driving code is still changing: settle balance with 96 once the fork faults are fixed.
**Round 3, motion critic (blind, release 87631703, clock stepped by hand, no real frame rate):** picture 6.5, camera 6, cars 7, effects 7, arrival of the world 8. Worst: weather switches in one frame at a join, the car snaps up to 48 degrees at a wall, the near road pulses every 0.66 s, the camera twitches at every fork and judders in mountain bends. Split between sky, driving, paint and effects. Praised: nothing crawls when still, no pops at the horizon.
**Round 3, driving:** fork faults cured, each with a cause (shoulder price measured from the lanes, buses stopping behind broken-down cars, the nose pushing at once, two car widths at the join); test-sim gained four checks, no limit loosened. Duels, 96 players: lead changes 1.1/1.5/1.4 to 2.5/2.6/2.1, within 40 m 75/78/72% of the time. Holding the left edge no longer pays. Weak: inner and Kirimi duels (1.3 to 2.0 changes). Nights got harder: first-night sunrise 0/8/45%.
**Round 3, wreck and strokes:** accepted. A dry-brush burst at the point of contact (orange for a wall, red for a lorry, white for an oncoming car), glass that hangs in slowed time, lamps that stutter out; speed strokes slide every frame. Open: the car straightens itself 2.3 s into a wreck (sim/car.ts, with the driving builder).
**Lead's repeat on the exact copy cff9db78:** test-motion, test-ground (144/144), test-handling, test-mods and test-sim 12 all pass; forks 194/194, blocked roads 0 of 209,684, an even duel changes lead 3.0 times. The fork regression is closed. Asked: the nose of a fork can still move a car sideways at 20.6 m/s in the hardest hit (216 km/h, steering into it); how much of that is the car's own.
**Round 3, sound:** accepted on measurements only; nobody has listened. A wreck for barrier, lorry, head-on and ordinary car, slowed with the game's clock, music shut behind a door, a ticking engine; rivals audible behind with their own engines; the band goes home in the green hour, fog and rain muffle. -14.4 to -17.7 LUFS, peaks at most -1.3 dB. Duels run about 1.5 dB over target.
**Round 3, coast line:** in. More long bends towards the sea (1.35 to 1.74 a leg; legs with none 7 to 2 in 120). test-sim 12, test-motion and test-ground clean on cff9db78 plus these files. The nature builder can put villages on the new bends.
**Round 3, rest areas and towns:** rest areas are built 2 ms at a time while you drive (longest pause pulling in 245 to 5086 ms before, 2 to 16 after, on this machine without a graphics card); 12 restarts and resumes leave nothing half-built. Towns stay down behind the pass until 200 m before the fork. Open: two unexplained stalls in one early run (1.4 s, 32 s); trees in front of the fork signs leaving the pass.
**Round 3, weather at joins:** accepted. One eased rain, wet and fog value per sim (core/weather.ts), read by sky, road, effects and sound; the change per dot at a join is now the same as in the frame before it (was 5 to 7 times as much). Rain takes about 4 s to arrive, the road dries over about 25. Open: grip still switches at the join, so the road is slippery before it looks wet. test-garbage fails on Bayshore (1034 KB/s against 900, mostly sim).
**Round 3, balance:** on target, 96 players on a frozen tree (sim/ has changed since; repeat before release). First-night sunrise: sharp 47%, decent 21%; novices 32% by night six, 58% by night eight, 88% past boss two within three meetings. Help is shown, not hidden: a boss who beat you starts the next meeting further down, the glovebox takes better parts after a loss. Fog was a trap (decent 4% against 29%), now even (17 against 21, sharp 46 against 43); how well bots see in fog is a guess.
**Interface critic's list:** 1 to 10 in. DESIGN.md section 11 pass still to come.
**Round 3, light at speed:** accepted. Near-road brightness swing on Bayshore 5.4:1 to 1.47:1, reduced motion 3.9 to 1.21, fog 3.6 to 1.40; slow driving keeps its pools of light. Road joints fade with speed and sit where the sim plays them (80 m Bayshore, 56 m city). Weak: city rain 2.9:1, and below about 44 m/s the pulse comes back bit by bit.
**Lead looked at 11 screens on e067bdd2:** fork notes say what waits, Pause is free and has settings first, end pages fit.
**Round 3, second playtester (a6b2c1c0, real keys and touch, rough first half):** goal understood at 0.5 s, wrecks told the truth 5 of 5, held keys chose nothing, fork signs excellent. Worst: on a phone the steering hint is covered until 4.1 s and a lorry sits in your lane by 6.1 s; two first roads with nobody to race for over a minute; praise stays up while you take damage; the first rival starts 47 m behind, unseen; the end page at 960x540 shows no button. Reloading undid damage there; fixed since.
**Round 3, camera, walls, grip, bosses:** accepted. A hit wall turns the car 4.8 degrees in a frame (24.2), both forks 0.5 degrees a second in a frame (27.5), Kirimi bends 3.5 (11.0), the crest dips 9.4 in a second (15.8). Wrecks stay as they slewed. Grip follows the weather you see. Bayshore garbage 641 KB/s (1,055; limit 900). Bosses were hard because of thin traffic in duels: decent/sharp win 43/35 of 96 now, 38/52 on the release. Weak: sharp drivers win 91 to 93% of duels in the city and on Kirimi, one lead change.
**Lead's repeat on the exact copy bf1434ff:** test-motion, test-ground, test-handling, test-mods, test-garbage and test-sim 12 all pass. Forks 194/194, blocked roads 0 of 238,721, an even duel changes lead 4.4 times with 86% of it within 40 m, bosses 38 of 96 won. The committed test-ground doesn't have the covered-sign check yet; it fails on Kirimi in the tree.
**Round 3, the playtester's list:** six of seven in, not yet played. Steering hint and goal from the first second, an empty lane until you've steered (hands off on a phone: body 100 after 9 s); something happens on every first road within 16 s typically, 23 s at worst (140 openings); praise goes when you're hit; "Aoi is 21 m ahead of you" and a red seal over the rival; look back hinted the first time you lead; end page keeps its buttons at 960x540.
**Round 3, second playtester, final (7241c86c):** clarity 7, fun 7, fairness 6, another go 6. Left exits, resuming, held keys and rewards right. Left: the pager covers the rival's card on an upright phone and pushes it over the road; the pager sits under the left thumb in landscape; money is rarely a hard choice. Lead: a key already held as the road starts was ignored until pressed again (also after a pause, also in the live version); fixed in core/input.ts, shown with real keys on production builds (14 s with W held: 89 to 81 km/h before, 95 to 152 after; let go in a pause, it coasts).
**Round 3, last set:** a rival you pass drives back to about 28 m behind you and asks once more, 11 s later at the earliest, never in the last 700 m. Fork signs on Kirimi: something in front in 50 of 5,904 looks (1,791). The coast has a bathhouse, a boatyard, a station and a breakwater; 3.8 cottages a leg (17.2). Weak: the coast is over budget (73 draw calls of 60, 366k triangles of 350k); a crest on Kirimi can hide the split signs until 130 to 230 m; one dusk village has no train.
**Round 3, phones:** the pager waits for the rival's card, forks, hints and talk, and sits top left on a sideways phone; the card shrinks to one line when somebody talks. Nothing overlaps at 390x844. 96 players on the final rules see the sun: sharp 44% and decent 23% on the first night, decent 55% by the second, novices 46% by night six.
**Release of round 3 (code a3678dc3):** test-sim 12, motion, ground, handling, mods, garbage, test-run 24 3 and 60,000 random nights pass on the exact copy; test-chunks on fcb1e9c1, the same world. Production build played with keys at 960x540 and touch at 390x844, opening minute only: no errors, nothing left behind after three visits, hands off on the phone body 100 after 18 s. Owner hasn't played it yet: feel, frame rate and sound are still open.
**Round 4, the owner played it on a phone (951x669 at 3x, touch).** Black sky with a straight edge and round holes: `pow(x, 2.0)` of a negative number, undefined in GLSL; this machine squares it, Apple's chips answer "not a number". Reproduced with `strict-gpu.js`, which makes a driver that strict: broken dots in 9 of 9 Bayshore scenes on the release, none in 36 scenes now (`test-strict.mjs`). Use `sq()` and `pw()` in shaders, never a bare `pow()` of something that can be negative. Blocky trees: a phone capped at 30 pictures a second was taken for a slow one and lost its pixels for good; `paint/sharpness.ts` now gives them back if fewer didn't help (`test-sharpness.mjs`).
**Round 4, terrain (the owner's pictures of Kirimi Pass and the coast).** One cause for most of it: the two branches of a fork could turn back and cross each other 600 to 1,000 m after the split (172 of 650 legs). Ground is shared half-way between them, so where they met it was cut off beside the road, and the other road's trucks, walls, streets and flat sea came through yours. Branches now lean apart for 1,250 m (`APART` in core/line.ts), a pass keeps above the sea next door (`shore` in core/leg.ts), the coast's woods level off and a hill has a far side. `test-roads.mjs` finds all of it on the old code and nothing on the new (1,950 legs laid, 130 built).
**Round 4, wrecks and posts:** a wreck turned back and forth up to 84 times because the yaw rate the picture is drawn from was nonsense; now once at most in 70. Posts and the arrow board are loose things (core/loose.ts, world/road/loose.ts) and fly when hit, at no cost in speed.
**Round 4, words and pages:** pager, night link and seed gone; every line reworded (part lines are built from the numbers); settings its own page; swap cards in pairs, each row worded so up is good. 15,196 swaps and 2,096 sales checked against the car and the money. test-motion now ignores errors under a centimetre: a rival braking hard at walking pace was off by 9 mm in one frame, in the old code too.
**Round 5, the owner on the same phone: where things sit.** The run is top left (Progress, the dots, money, which now always shows), the car top right (speed, pause, Condition with a percentage, heat, boost on keys, parcel or police), parts top centre, 38 px and wrapping. Only the top right corner gives way to a phone's clock (`--c` in style.css: the inset less 16 px, since the clock is narrower than it); everything centred uses `--m` and is centred on the glass. The pedals ignore a side inset on anything over 480 px on its short side. The picture was 820x577 with insets of about 84 right and 34 bottom, not 951x669: measured from the dots and the pause button. Copy it with CDP `Emulation.setSafeAreaInsetsOverride`. No overlaps at 820x577, 844x390, 667x375, 390x844, 320x568 and 1280x720.
**Round 5, deliveries:** a parcel waits 120 m down the road (`parcelOf` in core/loose.ts) under an orange arrow, leaps over the roof and in through the back window from whatever lane you pass in, rides beside the cat, which moves over, gets crushed as it's knocked, and is thrown out where the road ends (world/parcel.ts). The sim only says 'parcel' in and out. Cargo can't be hurt before it's aboard, and a delivery that runs straight into another is now paid by its own shape. `test-parcel.mjs`: 270 of 270. Still to judge by hand: whether it reads at a glance on a phone, and its sound. Left: on a 667x375 phone the money button covers the end of "You won. Take a part", and the third column of the rest area runs off the page.

**Round 6, the owner played it again: what the picture says.** Winning effects showed when a boss lost a stage; a boss now has one long bar, and a stage is a quiet horn and a harder drive. The police meter is a siren closing in on your car along a dashed road, with words; the patrol car is new (`cars/patrol.py`) and its beams sweep the road. Free Boost shows as a strip under its part, gold on the gas pedal and a glow at the exhaust. The brake slides up into the handbrake. A delivery is stamped like a race won. The sunrise says "You made it!".
**Round 6, the garage.** Lasting gains were automatic and nobody noticed them. Now every night pays points for distance, rivals, bosses, deliveries and the sunrise, and the title leads to a garage where you spend them. Taken from Vampire Survivors: one shop on the main menu, levels as pips, rising prices, free refunds, and even a bad night pays. Rivals no longer weaken when they beat you; they grow with every win of yours and every sunrise, so the help for a weaker driver is now what they buy, mostly Race craft.
**Round 6, rest areas.** Tyres weren't in the ground: the car's shadow was drawn over them. People were rebuilt; signs were stretched because their drawing and their board had different shapes.
**Round 6, forks.** Gantries at 2 km and 1 km, and a card from 2 km with each place's picture and what waits there.
**Round 6, balance,** 96 simulated players of each kind: novices see the sun on 47% of first eight nights and beat boss two within three meetings 49% of the time (the limit was 65% while bosses still weakened after beating you; it's 40% now).

**Round 7, the menus.** Every page was its own idea of torn paper. Now there's one set of parts (`ui/kit.ts`) and one rule, in [MENUS.md](MENUS.md): ink is where you are, paper is what you can have, red is the next thing to press. The owner asked for the real car instead of the drawing, so the pause and end pages take a photograph of it in the scene, dents, paint and parts included; rivals and cars you haven't won are portraits painted by the game's own engine.
**Round 7, sturdiness.** 16 faults, each acted out in a browser: a failed or stalled download hung on "Loading" for good, lost graphics memory ended the game, the back swipe threw you out of a race, two tabs overwrote each other's saves, a pulled gamepad didn't pause. `test-sturdy.mjs` keeps them fixed. None of it has been tried on a real phone.
**Round 7, whole nights.** Five nights played by a bot and two first roads by real keys and touches. A beaten rival could sit in your lane so the next race never came; it moves over now. Bridge anchorages glowed blank; they're concrete. One name for each thing on signs, cards and pages, and every message sits on the menus' ink. Left: a lorry right beside the lens can hide your car, and some roads after a boss hold 40 to 48 seconds of nothing but traffic.

**Round 8, the owner played it again.** Reward cards are centred. Forks are signed from 500 m and the card shows from 600 m (they were 2 km). Kirimi began 26 cm up whenever it followed the sea (303 of 1,828 joins), and the tarmac's colour and pattern jumped at every join; all of it runs on now, and `test-roads` measures it. The cat's place is measured against each car's glass and roof in every pose (`test-cat`). Roof edges, tree crowns and trunks mended. Rest areas are driven into and out of.
**Round 8, two currencies.** Points became street cred and cost about four times as much: some thirty-five good nights for every upgrade, two or three on the first. Charms hang over the road and come from bosses and the sunrise (a decent driver brings home 6 to 15 a night), and buy a mystery car or a graphic.
**Round 8, thirty cars.** First nine more, then sixteen when the owner asked for "way more, iconic from JDM culture, and pop culture, like tokyo drift". Each is a homage with a strength and a cost in numbers, and eight or nine skins. Simulated against each other they sit between about 10 and 14 points of road a night. A light car could push at a parked lorry's tail for ever; it slides off the corner now (sim/sim.ts).
