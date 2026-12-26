# What Pseudoregalia does with locked ways, and what Underloom should take

26 December 2026. Marks: **[S]** a source says so, **[C]** counted or measured by us, **[I]** our inference.

## For a designer, in half a page

**Pseudoregalia hardly uses locks.** Most of its obstacles are a height or a gap. Each new move adds height or distance, the moves overlap, and speed carries from one into the next. So there are usually two or three ways past a thing, and a player with good hands needs fewer moves than a careful one. The real locks are few: a low slot, a breakable floor or wall, a counted key.

**It works because the game doesn't mind.** Arriving early is never punished and never commented on. In the year after release the developer gave one of the players' tricks its own animation, and capped another until you own the upgrade it belongs to, with its own colour and sound. The complaints are about something else: no map at first, halls that look alike, long walks back.

**Underloom is closer to this than its plan says.** An ordinary door never asks whether you have a tool; only the shape of the room does. The room trials below used the old body. The bare course has since been run again with the 1.08 m hero.

- **Three were open in those trials** — from the Weights to the Garden, up the Turning Stair, and past the fallen gallery in the Dry Gallery. Two of them are good shortcuts nobody planned. One is just a leak.
- **Width is soft, height is hard.** A sprinting jump from the lip crosses 7 m with a catch. Chaining the moves crosses 13.5 m. Even a full jump barely gets hands onto a ledge 3 m up. So a way that skill should open has to be a **gap**, not a wall.
- **The best prize is one obstacle away.** Whoever gets from the town roof to the mooring can drop straight to the line (`catch`), unhurt, hours early. That is where the handover wants it.

**Do:** make the mooring a gap for good hands, keep the two good shortcuts, mend the leak, let speed be seen and heard, and make sure nobody who is early gets stuck. **Don't:** copy the missing map, the counted keys, or tricks that need a perfect frame, and don't loosen the first three quarters of an hour.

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

These are the original room trials, before the change of scale. A script drove the hero in the room with **only the dash**. The ordinary climb to the mooring has since been repaired.

| Way | What stops you | Kind | Early today? | If somebody does |
| --- | --- | --- | --- | --- |
| Heap, Combings, Stair, Knot | nothing | open | – | – |
| Knot to Slipway | sealed until the Snarl is beaten; the cords up to it come after | **hard**, story | no | – |
| Slipway | gaps of 5.4 and 5.2 m, a low beam, a lint wall | gaps soft, lint hard | everybody has the dash here | – |
| Toll Road to the town | nothing, by design | open | – | – |
| Town to the Ropewalk, to the Low Racks | a lift that comes with arriving; a lift | open | – | – |
| **Town to the mooring** | from the seat in the wire 4.2 m to a bar, then 4.9 m to the door | **hard**: height | no: 1,838 tries, none got up | drops to the line; see change 1 |
| Ropewalk to Gallery and Creel | 32 m up | hard: height | no | – |
| Ropewalk to Long Drop | a rope fence 5.6 m high | hard: height | not tried | the way home from below is unproven |
| **Weights to the Garden** | a shelf 4.6 m up | meant soft, **leaks** | **yes**, two running jumps (24 of 24, 40 of 40), by a beam on the wall | nothing: the Garden lets you down to the Stair (walked) |
| Weights to the Dry Gallery | loose boards | open drop | – | home is through the Landing |
| **Dry Gallery to the Windlass** | the walk has fallen in; 7.6 m up between two piers | **soft** by accident | **yes**, from the top landing over the railing on to the roof, down to the broken walk, in at the window | a bed, and the lead soles (`plumb`), planned for about 5:30 |
| Bell Pull, West Fray | wants the toll | hard, tool | no | – |
| **Turning Stair to Spindle Wood** | the stair sinks under you | **soft** by accident | **yes**: walking fails, hopping climbs 30 m in 12 s | Spindle Wood, the High Racks, the Dowager without pin or ladder |
| Dowager's door to the Run | sealed until she is beaten | hard, story | no | – |
| Low Racks to Gallery | a chute 17 m high | hard: height | no | – |

`world/doors.ts` says why this is so: a stitch is something the room asks of you on the way; only a key or an event is asked by the door itself.

The ordinary plan still counts those ways as needing pin, line or ladder. The second reading includes the shortcuts below. The one person who has played was in the Lamp Room and the Dyeworks within 32 minutes, and by the plan both lie behind tools they shouldn't have had. The notes don't say how. Ask them. [I]

## 3. What to change, best first

Nothing here is a new room, animal or system.

### 1. The mooring: a gap for good hands, and the line hours early

**Keep the repaired plain climb.** The dimensions below were proposed for the old jump and need a room trial with the new one.
**Change** (`mooring` in `selvage/ways.ts`): lower the first bar so that its top is 3.1 m over the seat; anybody can pull up. Beside the door hang one crow's nest, the kind the mooring already uses, long enough for a run-up of 5 m. From it to the door's landing: **a gap of 8 m, 2 m up**. A sprinting jump falls a metre and a half short. A dash in the air, or dash, slide, jump, just makes it. With line or ladder it is easy.
**What it gives**: the hole at the mooring's foot drops into the Run. We walked in with the dash only: a stagger, no harm, and the line taken off its stand.
**Must be safe**: after a miss, back on a roof, not at the last bed. The line taken before the Dowager: the town's lines ask for `#caught` and not for her, which reads right, but nobody has heard it. The way home by the hoist opens on the town and closes the loop; not yet walked in this order.
**Size** medium: one piece of one room, and its ways. **Risk** medium: the script and people must see where to go. **Check**: twenty tries each by sprint alone (none may pass) and by dash, slide, jump (some must); then a person; then walk Run, hoist, town.

### 2. The Turning Stair: keep it, and tune it by hand

**Now** it is the best soft gate in the game and nobody planned it. Seven of ten steady ways of hopping got a script to the top. The pin still makes it easy.
**Change** (`stairOnThread` in `creel/machines.ts`): perhaps only the two numbers for how fast it sinks (at most 4.6 m/s) and how soon it answers. Aim: somebody who sees that it sinks gets up at the third or fourth try. Let the creak rise with the sinking, so one hears that hopping helps.
**Must be safe**: everything after it, for somebody without pin or ladder. The plan says the Dowager needs one of them. Either she can be fought without, or it must be plain that she can't be yet, with the way back open.
**Size** small, plus the Dowager check. **Risk** low for the stair, unknown for her. **Check**: a person first; then the script from Spindle Wood to her door and back with the dash only.

### 3. The Dry Gallery: make the way over the roof an intended one

**Now** ordinary jumps do it, if one thinks of it. That is a reward for looking, and it should stay easy.
**Change** (`drygallery` in `treadles/shore.ts`): no new measurements. Leave the railing broken where one goes over, and light the window so that it can be seen from up there. Then take it seriously: finish what one meets behind it.
**Must be safe**: the Windlass, Lamp Room and Diving Bell with the dash only, and the lead soles hours early. The way home was the worry: from the Landing's quay up the shelves to the Weights every jump passes with the dash only, tried one at a time. Not proven with the lake at its other height.
**Size** small. **Risk** low. **Check**: walk window to Diving Bell and home, with the lake high and low.

### 4. The Weights: turn the leak into a gate

**Originally** two plain jumps went round the cork strip. Recheck the proposed dimensions below against the smaller jump.
**Change** (`weights` in `thrums/hub.ts`): end the long shelf at the cork (its west end from −6.3 to −2.4), and start the wall beam again only at −10.4. That leaves **a gap of 8 m, 1.9 m up**, then an easy pull to the door. The pin on the cork stays the plain way.
**Must be safe**: nothing new; the Garden only leads down and home.
**Size** small: a shelf and a beam. **Risk** low. **Check**: sprint alone must fail, dash, slide, jump must pass sometimes, pin, ladder and line must still pass.

### 5. Speed that can be seen and heard, and isn't thrown away at ledges

**In play.** The bare course above gave the same gap results after the changes.

- Take off faster than a sprint and the coat stretches, a golden thread trails from the hem and a string twangs. Jump again at running speed or faster within 80 ms of landing and the same cues are smaller. A buffered jump counts.
- Pulling up on a ledge with sprint held leaves at the sprint's 9.5, not at 4.8.

The slide jump leaves at 11.8 m/s or adds 0.8 m/s to a faster slide, up to 14.48 on the flat. A faster downhill slide keeps its speed up to 20 without adding to it.
**Size** small. **Risk** medium, because it touches every room. **Check**: the hero's movement checks, the table above again, then the first eight rooms.

### 6. A second reading of the plan, for the skilful

**In the plan.** `node tools/underloom/plan.mjs` checks the ending, getting stuck and getting home twice. On the second pass `orBySkill: 'running'` lets a player with the dash cross the four obstacles and take the one-way drop from the mooring into the Run without the bell. Explicit return requirements still hold. This changes no door in the game. Both readings pass. [C]

The tool also compares the rooms reached with the Snarl beaten, the dash, arrival in town and any latches opened from the right side. It stops before any other prize, including the line. **Twelve early rooms to walk** on this plan, with exits and beds still to check in play.

- Mooring and Run. The hoist requires taking the line first.
- Garden.
- Spindle Wood, High Racks, Wind Gap, Washing Day, Thread Bridge and the Dowager’s Perch. Her seal still holds.
- Windlass, Lamp Room and Diving Bell.

For each arrival, check the way out, the closest bed and whether anyone assumes you already have a tool.

## 4. What wouldn't suit Underloom

- **No map, and halls that look alike.** Their most common complaint. The owner's wish for depth is a wish to go down, not to be lost.
- **Counted keys.** They bring worry about spending them. Underloom's locks are events, and read better.
- **Tricks that need a perfect frame.** Aim at their "hard", never at "expert". Rule of thumb: the gap is a metre or more past the sprinting jump, and three or more short of the best possible.
- **Tools that all do the same.** There, any two moves make up for a third. Here each stitch has its own use, twice over. Only some gates should give way to skill.
- **A loose opening.** Heap to town stays one way: its story and its quiet depend on it. Leave the Snarl's seal, the Toll Road without jumps, and the Ropewalk's height alone.
- **Rooms that are only for moving through.** Our rooms are places first. A gap must look like something that fell down.

## 5. What we couldn't make sure of

- **A person's hands.** Every try was a script's, thirty decisions a second. "Just possible" has to be felt. The table's farthest figures needed exact timing.
- The original room trials used 2b1bf58 and two rooms still being edited that day. The new jump measurements are dated separately above.
- **Not walked**: the Windlass and beyond with the dash only; the Dowager without pin or ladder; the Run to the hoist after taking the line early. The scene there needs a real page.
- The speedrunners' own site (pseudo-speed.run) didn't answer; the Fandom wiki and Backloggd refuse automatic readers and were left alone. No videos were watched. So the tricks are as the Steam guides tell them.
- Our counts are of the randomizer's rules, which are its authors' judgement, not the game itself.
