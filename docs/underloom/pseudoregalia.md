# What Pseudoregalia does with locked ways, and what Underloom should take

26 December 2026. Marks: **[S]** a source says so, **[C]** counted or measured by us, **[I]** our inference.

## For a designer, in half a page

**Pseudoregalia hardly uses locks.** Most of its obstacles are a height or a gap. Each new move adds height or distance, the moves overlap, and speed carries from one into the next. So there are usually two or three ways past a thing, and a player with good hands needs fewer moves than a careful one. The real locks are few: a low slot, a breakable floor or wall, a counted key.

**It works because the game doesn't mind.** Arriving early is never punished and never commented on. In the year after release the developer gave one of the players' tricks its own animation, and capped another until you own the upgrade it belongs to, with its own colour and sound. The complaints are about something else: no map at first, halls that look alike, long walks back.

**Underloom is closer to this than its plan says.** An ordinary door never asks whether you have a tool; only the shape of the room does. We ran the bare course and walked the four shortcuts with the 1.08 m hero.

- **Four ways open early.** Hop up the Turning Stair, go over the Dry Gallery roof, jump the broken staging in the Weights or cross from the hanging cradle at the mooring. [C]
- **Width is soft, height is hard.** A sprinting jump from the lip crosses 7 m with a catch. Chaining the moves crosses 13.5 m. Even a full jump barely gets hands onto a ledge 3 m up. So a way that skill should open has to be a **gap**, not a wall.
- **The best prize is one obstacle away.** Whoever gets from the town roof to the mooring can drop straight to the line (`catch`), unhurt, hours early. That is where the handover wants it.

**Keep** the four shortcuts, the small cues for speed and the ways back after a miss. **Don't:** copy the missing map, the counted keys, or tricks that need a perfect frame, and don't loosen the first three quarters of an hour.

## 1. How Pseudoregalia does it

### The moves

| Move | What it does |
| --- | --- |
| Dream Breaker | The sword. Breaks things, can be thrown |
| Slide | A burst of speed, under low walls. A jump at the right moment of it is a high backflip |
| Solar Wind | A long jump out of the slide, and a higher limit on the fastest jumps |
| Sun Greaves | Three kicks off walls or air. Heliacal Power adds one |
| Sunsetter | A plunge. A jump on impact goes high; it breaks some floors; cancelled in the air it is a second backflip |
| Cling Gem | Runs along walls, up to six times before landing |
| Ascendant Light | Lights dark rooms; striking things in the air bounces you off them |
| Strikebreak | A charged blow that breaks heavy walls |
| Soul Cutter | Throws a blade |

[S] [players' movement guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3011855017), [item guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3013068019), and the randomizer's [item list](https://github.com/pseudoregalia-modding/pseudoregalia-archipelago/blob/969d71c0254681e4dbe5f8d151769e1f887fffeb/AP_Randomizer/apworld/items.py).

### Soft gates and hard gates

The best evidence is the rule file of the players' [randomizer](https://github.com/pseudoregalia-modding/pseudoregalia-archipelago/tree/969d71c0254681e4dbe5f8d151769e1f887fffeb/AP_Randomizer/apworld). It shuffles the items, so it has to know every way past every obstacle, at four levels of skill. Its [own words](https://github.com/pseudoregalia-modding/pseudoregalia-archipelago/blob/969d71c0254681e4dbe5f8d151769e1f887fffeb/AP_Randomizer/apworld/options.py): normal is for "anyone who has beaten the game"; lunatic is "extremely difficult jumps and creative thinking. No holds barred."

We read the whole file and tried every set of moves on every exit, leaving small keys out. 94 exits between 42 places; 27 are free, 67 ask something. [C]

| Skill | Different sets of moves that pass, per exit | Fewest moves needed, on average | Exits with only one way |
| --- | --- | --- | --- |
| Normal | 2.3 | 1.5 | 21 |
| Hard, with obscure knowledge | 3.0 | 1.1 | 18 |
| Expert | 3.5 | 1.05 | 16 |
| Lunatic | 3.6 | 1.05 | 16 |

- **Skill is worth about as much as a move.** With sword, slide and Sun Greaves a normal player reaches 23 of 42 places, a hard one 34, an expert 40. [C]
- **To stand at the last door** takes six moves on normal, three on hard, two on expert. (To open it always takes five Major Keys.) [C]
- **Beyond expert there is almost nothing left to gain.** The top level adds next to no new ways. [C] So the middle is worth designing for, not the extreme. [I]
- **What stays hard at every level**: the low slot to the Sun Greaves and the way to Solar Wind (Slide), holes in floors (Sunsetter), heavy walls (Strikebreak), key doors, the last door. [C] One plain question each, and most of them early or beside the main way. [I]

What sits behind what, from the castle's middle: [C]

| To reach | Normal | With skill |
| --- | --- | --- |
| Solar Wind | Slide | the same, always |
| Sun Greaves | sword and Slide | sword and Cling Gem |
| Sunsetter | sword, and Greaves or Cling Gem | sword only, by a late jump off a hanging platform you mustn't cut down |
| Cling Gem, up the tower | Slide, Solar Wind, Greaves, and Heliacal Power or Sunsetter | Greaves alone |
| Ascendant Light | sword, Slide, Sunsetter | sword alone |
| Strikebreak | sword, Slide, and a climbing move | sword and Slide |
| Major Keys | one in each of five regions [I] | the same keys; fewer moves to get there |

### How early is done

All [S], from the movement guide unless linked:

- **Hop**: jump again the moment you land from a slide jump and the speed stays. One crossing falls from nine seconds to four.
- **Side flip**: a turn that keeps the speed you had. After a slide jump, flipped the other way at once on landing, it becomes the "ultra" and "can be used to sequence break".
- **Plunge and cancel**: a jump out of the plunge is a second backflip, for half the speed.
- **Kick, then sword**: a slash after an air kick lets you [catch the ledge](https://steamcommunity.com/sharedfiles/filedetails/?id=3012375902) the kick would have knocked you off.
- **Wall runs in a corner**, six in a row: called an exploit by the guide itself.

### What the developer did and said

- The [map update of March 2024](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5688680204374252545) added a map, a "new animation for bunny hopping", and a "lower cap" on the fastest jumps without Solar Wind, "indicated by the blue after image and alternative sound effect". It also added a gate near the first exit "to ensure players find the path forward more easily" and moved a key's entrance "to be more visible". [S]
- So: tricks kept, shown, and limited until the upgrade is owned; the main way made plainer. [I]
- In [an interview](https://www.gamesradar.com/one-of-2023s-best-metroidvanias-was-made-in-4-months-by-a-self-taught-dev-now-its-made-him-a-life-changing-amount-of-money) they are said to have been "slightly alarmed by how long the game took some people", who got lost, and want the next one to have "a little bit less time spent just running in circles". [S]
- We found **no statement on whether the early routes were planned**.

### Praise and complaint

- PC Gamer: it lets you solve things "in a variety of ways, not caring much if you manage to cleverly break what seems to be the intended sequence". Most bad reviews were about [the missing map](https://www.pcgamer.com/this-little-indie-platformer-has-some-seriously-satisfying-movement). [S]
- Players: ["it allows different ways to solve problems"](https://steamcommunity.com/app/2365810/discussions/0/4340986888821661761/), by somebody who did nearly all of it without the Cling Gem. [S]
- Against: ["Locations look almost the same, a huge number of skips, getting lost is easy"](https://steamcommunity.com/app/2365810/discussions/0/3811787298091563111/); worry about [spending keys wrongly](https://steamcommunity.com/app/2365810/discussions/0/4355619782844656673/). [S]
- There is a players' mod only for [getting people unstuck](https://github.com/Mian-K). [S] Freedom without a way out costs something. [I]

## 2. Underloom today

### The hero, by the numbers

Body 1.08 m, 0.64 crouching. Run 6 m/s, sprint 9.5, dash 19 for 0.15 s, slide 11. One dash in the air. A held jump rises 1.79 m. Hands just catch at 3 m, with almost no time to spare. Allow 2.4 m on a main route.

Farthest gap crossed on a bare floor with the real controller and just the dash, including pulling up to stand. [C] Measured on 28e1aa6. The feet start the jump at the lip, with no late jump after leaving the edge. Inputs at 30 Hz, physics at 60 Hz. Half-metre steps, best of air dashes 10, 12, 14, 16, 18 or 20 ticks after jumping (also 9 after a slide). For a slide, press crouch two ticks into the dash, jump two ticks later. A dash in the air is held through landing. These are best tries, not safe room dimensions.

| With | Level | 2 m up | 3 m up |
| --- | --- | --- | --- |
| Running jump | 4.5 | 4 | 2.5 |
| Sprinting jump | 7 | 6 | 4 |
| Sprint, dash in the air | 11 | 9 | 6 |
| Dash, slide, jump | 9.5 | 7.5 | missed |
| All of it, and a dash in the air | 13.5 | 11.5 | missed |

**What carries into what.** [C]

- Dash into slide starts at 13.7 m/s. The jump above leaves at 13.8 and covers 8.27 m on the flat. It rises only 1.66 m, too little for that last column.
- At 30 decisions a second, jumping on landing covered 15.37 m in two jumps against 12.98 m for two sprinting jumps. Checking the very first frame of touchdown at 60 Hz instead gives 14.91 m for the pair from a slide, 4 m for one running jump and 6.33 m for one sprinting jump.
- Sliding out of an ordinary landing starts at 11. Downhill a slide reaches 20.
- Pulling up leaves at 4.8 m/s, or 9.5 with sprint held into open ground. Water takes over half the speed. A fall over 13 m costs a third of a second unless you dash or slide on landing. Falls never hurt.

**Other moves.** On the bare course a jump from a pin rose 2.14 m, a chimney 2.6 m wide gave 8.58 m of climb and the bell sank at 2.6 m/s. The line still reaches 17 m. Everyone can plunge off an animal, a bell or a pin. The test enemy gave a bounce to 2.55 m above its top. [C]

### The gates

A script drove the hero with **only the dash**. The four rows in bold have been walked again at the new scale. The rest are from the original survey.

| Way | What stops you | Kind | Early today? | If somebody does |
| --- | --- | --- | --- | --- |
| Heap, Combings, Stair, Knot | nothing | open | – | – |
| Knot to Slipway | sealed until the Snarl is beaten; the cords up to it come after | **hard**, story | no | – |
| Slipway | gaps of 5.4 and 5.2 m, a low beam, a lint wall | gaps soft, lint hard | everybody has the dash here | – |
| Toll Road to the town | nothing, by design | open | – | – |
| Town to the Ropewalk, to the Low Racks | a lift that comes with arriving; a lift | open | – | – |
| **Town to the mooring** | a torn gangway at the eye | **soft** | **yes**, from the hanging cradle | drop into the Run, take the line and ride the hoist home |
| Ropewalk to Gallery and Creel | 32 m up | hard: height | no | – |
| Ropewalk to Long Drop | a rope fence 5.6 m high | hard: height | not tried | the way home from below is unproven |
| **Weights to the Garden** | broken staging under the door | **soft** | **yes**, with speed or the air dash | down to the Stair or back to the Weights (walked) |
| Weights to the Dry Gallery | loose boards | open drop | – | home is through the Landing |
| **Dry Gallery to the Windlass** | the walk has fallen in; 7.6 m up between two piers | **soft** by accident | **yes**, from the top landing over the railing on to the roof, down to the broken walk, in at the window | a bed, and the lead soles (`plumb`), planned for about 5:30 |
| Bell Pull, West Fray | wants the toll | hard, tool | no | – |
| **Turning Stair to Spindle Wood** | the stair sinks under you | **soft** by accident | **yes**, hopping up the steps (26 s door to door) | Spindle Wood, the High Racks, the Dowager without pin or ladder |
| Dowager's door to the Run | sealed until she is beaten | hard, story | no | – |
| Low Racks to Gallery | a chute 17 m high | hard: height | no | – |

`world/doors.ts` says why this is so: a stitch is something the room asks of you on the way; only a key or an event is asked by the door itself.

The ordinary plan still counts those ways as needing pin, line or ladder. The second reading includes the shortcuts below. The one person who has played was in the Lamp Room and the Dyeworks within 32 minutes, and by the plan both lie behind tools they shouldn't have had. The notes don't say how. Ask them. [I]

## 3. What to change, best first

The changes use the existing rooms, animals and movement.

### 1. The mooring: a gap for good hands, and the line hours early

**In play.** Up to the seat by the usual route. The three rings and their boards still lead up to the door. Without the line, jump sideways from the seat onto the striped sail. Run up it, pull onto the hanging cradle and turn back towards the red scrap. The jump to the second board is **7.9 m across at the centre, 2 m up**. The board sits at an angle, a little nearer on the left. From there one plain jump reaches the landing.

Twenty tries each with the new body. Sprint alone 0, dash then slide and jump 9, sprint and dash in the air 20. Adding the air dash to a slide jump worked even 2.6 m back. Every miss in these trials landed on the sail, including the fast ones under the board. A missed sprint took two seconds to walk and pull back up. [C]

### 2. The Turning Stair: keep it, and tune it by hand

**Observed.** The sinking stair still works. With only the dash the walker hopped from step to step and went from the Low Racks door to Spindle Wood in 26 seconds. Coming down took eight seconds. See the Perch below for the way back. [C]

### 3. The Dry Gallery: make the way over the roof an intended one

**Observed.** At the top landing go over the railing opposite the slate roof. Drop from the far left corner to the broken walk and dash through the window. Seven seconds from door to door in one run. Both lake heights worked going in and coming home. The rail is still intact. [C]

### 4. The Weights: turn the leak into a gate

**In play.** The north shelf ends at −2.4 and the broken beam starts again at −10.55. That is **8.15 m across and 1.95 m up**. Aim for the light, then turn back to pull up to the door. Miss and the fallen length leads straight back to the shelf (two seconds from a missed sprint).

Twenty tries each at 30 decisions a second, varying take-off from half a metre early to 1.21 m late, as at the mooring. Sprint alone 0, dash then slide and jump 12, sprint and dash in the air 19. Allowing for the reach of the hands, the farthest sprint was about a metre short. With both the slide jump and the air dash, taking off **2.95 m early** worked. The pin in the cork, the line and the ladder all reached the Garden too. [C]

### 5. Speed that can be seen and heard, and isn't thrown away at ledges

**In play.** The bare course above gave the same gap results after the changes.

- Take off faster than a sprint and the coat stretches, a golden thread traces the scarf tip’s path for a third of a second and a string twangs. Jump again at running speed or faster within 80 ms of landing and the same cues are smaller. A buffered jump counts.
- Pulling up on a ledge with sprint held leaves at the sprint's 9.5, not at 4.8.

The slide jump leaves at 11.8 m/s or adds 0.8 m/s to a faster slide, up to 14.48 on the flat. A faster downhill slide keeps its speed up to 20 without adding to it.
**Size** small. **Risk** medium, because it touches every room. **Check**: the hero's movement checks, the table above again, then the first eight rooms.

### 6. A second reading of the plan, for the skilful

**In the plan.** `node tools/underloom/plan.mjs` checks the ending, getting stuck and getting home twice. On the second pass `orBySkill: 'running'` lets a player with the dash cross the four obstacles and take the one-way drop from the mooring into the Run without the bell. Explicit return requirements still hold. This changes no door in the game. Both readings pass. [C]

The tool also compares the rooms reached with the Snarl beaten, the dash, arrival in town and any latches opened from the right side. It stops before any other prize, including the line.

#### Twelve early arrivals, walked with the dash [C]

These are linked stretches of play, starting at the incoming door for each test. The walker steered at 30 Hz with damage disabled for the routes. Beds mean the walker reached the bedside. No tools were granted after arrival. The two pickups below were taken in play.

| Arrival | Way out | Bed reached |
| --- | --- | --- |
| Mooring | Back through the arch into town, or drop into the Run | Oakum’s |
| Run | Take the line from its stand. Catch the loose stitch at the cloth, use the ring over the shaft and ride the goods hoist home. One way, before the Dowager | Oakum’s |
| Hanging Garden | Drop to the Dripping Stair, or return through the arch and descend to the Ropewalk | Dripping Stair |
| Spindle Wood | Follow the threads to the High Racks. Coming back, drop south off the spinning frame and walk back to the Turning Stair | High Racks |
| High Racks | Open the rope ladder to the Counting House from above | High Racks and Counting House |
| Wind Gap | Back through the same arch | High Racks |
| Washing Day | Back through the shutter | High Racks |
| Thread Bridge | Ride both threads back towards Washing Day. Jump onto the small north shelf between the two west decks | Perch or High Racks |
| Dowager’s Perch | Turn back to Thread Bridge before the fight | Perch |
| Windlass | Down by the wheels to the Lamp Room. The bottom wheel brings the water back up for the return | Lamp Room |
| Lamp Room | Return to the Windlass, then up to the Dry Gallery | Lamp Room |
| Diving Bell | Back through the shutter and up the Windlass. From the Dry Gallery climb to the Landing and take the lift to the Weights | Lamp Room and Drowned Landing |

**The Dowager can be beaten early.** In the arena check with damage on and only the dash, standing still meant death after 16.9 seconds. The hero woke at the Perch bed and the doors reopened. The careful fighter won in 84.3 seconds and left by both doors, including the seal into the Run. The plan still asks for pin or ladder to win. The seal itself still asks for the Dowager.

Two written return paths missed with the smaller body. The walker caught the wrong thread in Spindle Wood and could not find the intermediate shelf on Thread Bridge. The alternatives in the table passed. The rooms and their usual scripts were left alone.

The lake was tried high and low. The walker left the Diving Bell with the dash alone, then on separate visits took the lead soles at both heights. **Jump back over the hole** in the bell floor after taking them. Walking straight back drops through it.

Pim’s greeting in the High Racks assumes no tool. The hat scene and town news ask for the caught stitch, independent of the Dowager. The Eyelet by the town seat describes charged pins even if the player has none. It does not require them to continue.

## 4. What wouldn't suit Underloom

- **No map, and halls that look alike.** Their most common complaint. The owner's wish for depth is a wish to go down, not to be lost.
- **Counted keys.** They bring worry about spending them. Underloom's locks are events, and read better.
- **Tricks that need a perfect frame.** Aim at their "hard", never at "expert". Rule of thumb: the gap is a metre or more past the sprinting jump, and three or more short of the best possible.
- **Tools that all do the same.** There, any two moves make up for a third. Here each stitch has its own use, twice over. Only some gates should give way to skill.
- **A loose opening.** Heap to town stays one way: its story and its quiet depend on it. Leave the Snarl's seal, the Toll Road without jumps, and the Ropewalk's height alone.
- **Rooms that are only for moving through.** Our rooms are places first. A gap must look like something that fell down.

## 5. What we couldn't make sure of

- **A person's hands.** Every try was a script's, thirty decisions a second. "Just possible" has to be felt. The table's farthest figures needed exact timing.
- The original survey used 2b1bf58. The new room tests ran through a37656b on the movement branch. The Turning Stair and Dry Gallery are being rebuilt, so those routes need another walk after the rebuilds.
- The speedrunners' own site (pseudo-speed.run) didn't answer; the Fandom wiki and Backloggd refuse automatic readers and were left alone. No videos were watched. So the tricks are as the Steam guides tell them.
- Our counts are of the randomizer's rules, which are its authors' judgement, not the game itself.
