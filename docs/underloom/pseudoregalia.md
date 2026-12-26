# What Pseudoregalia does with locked ways, and what Underloom should take

26 December 2026. Marks: **[S]** a source says so, **[C]** counted or measured by us, **[I]** our inference.

## For a designer, in half a page

**Pseudoregalia hardly uses locks.** Most of its obstacles are a height or a gap. Each new move adds height or distance, the moves overlap, and speed carries from one into the next. So there are usually two or three ways past a thing, and a player with good hands needs fewer moves than a careful one. The real locks are few: a low slot, a breakable floor or wall, a counted key.

**It works because the game doesn't mind.** Arriving early is never punished and never commented on. In the year after release the developer gave one of the players' tricks its own animation, and capped another until you own the upgrade it belongs to, with its own colour and sound. The complaints are about something else: no map at first, halls that look alike, long walks back.

**Underloom is closer to this than its plan says.** An ordinary door never asks whether you have a tool; only the shape of the room does. We tried the locked ways with the real hero and only the dash:

- **Three are open already**: from the Weights to the Garden, up the Turning Stair, and past the fallen gallery in the Dry Gallery. Two of them are good shortcuts nobody planned. One is just a leak.
- **Width is soft, height is hard.** A sprinting jump crosses 7.5 m. The same hero with perfect timing crosses 14. But nobody gets up more than about 3.4 m, however good they are. So a way that skill should open has to be a **gap**, not a wall.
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

Body 1.35 m, 0.8 crouching. Run 6 m/s, sprint 9.5, dash 19 for 0.15 s, slide 11. One dash in the air. Jump 2.2 m; with the hands, up to about 3.4 m from floor to standing.

Farthest gap crossed by the real hero on a bare test floor, catching the far edge with the hands. Best of a handful of timings, in steps of half a metre. [C]

| With | Level | 2 m up | 3 m up |
| --- | --- | --- | --- |
| Running jump | 5 | 4.5 | 3.5 |
| Sprinting jump | 7.5 | 6.5 | 5.5 |
| Sprint, dash in the air | 10 | 8.5 | 7.5 |
| Dash, slide, jump | 10 | 8.5 | 7.5 |
| All of it, and a dash in the air | 14 | 12.5 | 10.5 |

**What carries into what.** [C]

- Dash into slide keeps 13.7 m/s; a jump out of that leaves at up to 13.8 (8 to 9 m from take-off to landing, without the hands).
- A jump at the moment of landing keeps nearly all of it: two in a row covered 16.3 m, two sprinting ones 13.6. So the hop exists already. Nobody is told, and nothing shows it.
- A slide out of a landing starts again at 11, so chains settle at 11.8 and never build. Downhill a slide reaches 20.
- Lost: catching a ledge stops you dead and you leave it at 4.8. Water halves it. A fall of more than 13 m costs a third of a second unless you dash or slide on landing. Falls never hurt.

**The other stitches.** Pin (`tacking`): a step in soft walls, about 6.7 m up in four laps. Line (`catch`): 17 m to a ring. Ladder: up between two walls as much as 5 m apart. Bell: sinks at 2.6 m/s. The plunge bounces 2.3 m off animals, bells and pins, and everybody has it: the one way to more height by skill.

### The gates

"Tried" means real input to the real hero in the real room, by a script, with **only the dash**.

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

The plan tool sees none of it. It counts those three ways as needing pin, line or ladder. The one person who has played was in the Lamp Room and the Dyeworks within 32 minutes, and by the plan both lie behind tools they shouldn't have had. The notes don't say how. Ask them. [I]

## 3. What to change, best first

Nothing here is a new room, animal or system.

### 1. The mooring: a gap for good hands, and the line hours early

**Now** nobody gets up there, and the walking script has found no way even with the line. It has to be mended anyway.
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

**Now** two plain jumps go round the cork strip, so the room teaches nothing.
**Change** (`weights` in `thrums/hub.ts`): end the long shelf at the cork (its west end from −6.3 to −2.4), and start the wall beam again only at −10.4. That leaves **a gap of 8 m, 1.9 m up**, then an easy pull to the door. The pin on the cork stays the plain way.
**Must be safe**: nothing new; the Garden only leads down and home.
**Size** small: a shelf and a beam. **Risk** low. **Check**: sprint alone must fail, dash, slide, jump must pass sometimes, pin, ladder and line must still pass.

### 5. Speed that can be seen and heard, and isn't thrown away at ledges

**Change** (`player/moves.ts`): two things.

- A jump that leaves faster than a sprint gets its own sound, a stretch of the coat and a line of thread behind it. A clean hop on landing gets the same, smaller. That teaches the trick without a word.
- Pulling up on a ledge with sprint held leaves at the sprint's 9.5, not at 4.8.

Keep the limits: about 14 m/s on the flat, 20 downhill, and no way to build beyond that. The rooms are measured by it.
**Size** small. **Risk** medium, because it touches every room. **Check**: the hero's movement checks, the table above again, then the first eight rooms.

### 6. A second reading of the plan, for the skilful

**Change**: what the randomizer does. Mark a door's need as "or by skill", and let `plan.mjs` play twice, as now and with those opened. Both must end in OK: the game can be finished, nobody can be stuck. Mark changes 1 to 4 that way. The Garden, the stair and the window are open today whether marked or not.
**With it, a list to walk by hand**: for each early arrival, a way out with the same tools, a bed, and nobody saying "now that you have".
**Size** small to medium: the tool and four doors. **Risk** low; no room changes. **Check**: the tool itself, then the walking script with the dash only through every room it says can be reached.

**In what order to build**: 6 first, since it shows what 1 to 4 open; then 4, 2, 3, 1; 5 whenever the hero is being worked on.

## 4. What wouldn't suit Underloom

- **No map, and halls that look alike.** Their most common complaint. The owner's wish for depth is a wish to go down, not to be lost.
- **Counted keys.** They bring worry about spending them. Underloom's locks are events, and read better.
- **Tricks that need a perfect frame.** Aim at their "hard", never at "expert". Rule of thumb: the gap is a metre or more past the sprinting jump, and three or more short of the best possible.
- **Tools that all do the same.** There, any two moves make up for a third. Here each stitch has its own use, twice over. Only some gates should give way to skill.
- **A loose opening.** Heap to town stays one way: its story and its quiet depend on it. Leave the Snarl's seal, the Toll Road without jumps, and the Ropewalk's height alone.
- **Rooms that are only for moving through.** Our rooms are places first. A gap must look like something that fell down.

## 5. What we couldn't make sure of

- **A person's hands.** Every try was a script's, thirty decisions a second. "Just possible" has to be felt. The table's farthest figures needed exact timing.
- Tries were made on commit 2b1bf58 and, for the hero's figures and two of the rooms, on the folder as it stood that day, while others were working in it.
- **Not walked**: the Windlass and beyond with the dash only; the Dowager without pin or ladder; the Run to the hoist after taking the line early. The scene there needs a real page.
- The speedrunners' own site (pseudo-speed.run) didn't answer; the Fandom wiki and Backloggd refuse automatic readers and were left alone. No videos were watched. So the tricks are as the Steam guides tell them.
- Our counts are of the randomizer's rules, which are its authors' judgement, not the game itself.
