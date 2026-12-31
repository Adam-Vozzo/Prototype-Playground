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
