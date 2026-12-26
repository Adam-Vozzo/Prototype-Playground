# Metroid Prime: world structure in numbers

What Prime's world is made of, room by room, and what Underloom should take from it. Companions: [dark-souls.md](dark-souls.md), [hollow-knight-silksong.md](hollow-knight-silksong.md).

## What the second reading changed

The first version of this study was written with the video, the interviews and most articles out of reach. On a second pass most of them opened. What is different:

- **The video's words are now read in full** (15:47, every line), so section 1 is his argument and not a reconstruction. The biggest correction: he praises the flooded wreck as one of the *best* gates in the game. The first version gave only two viewers' complaint about it. Both are true, and the difference between them is the lesson (section 1).
- **The drawn maps in the video were not seen.** YouTube asks for a human check before it will show a frame. What stands in for them: [Falcon Zero's maps](https://metroid.retropixel.net/games/mprime/maps.php) of every region, and the true position and size of every room, taken from the same data as the tables below.
- **New: every joined pair of rooms touches.** 275 rooms, no gap as big as a millimetre. The regions were placed on the elevators only roughly. All of that, and what it means for us, is in [cohesion.md](cohesion.md).
- **New: how the first two hours teach** the map and the locked door, room by room (section 4).
- **New: the makers in their own words** (section 10): why there are elevators, why halls bend, what playtests changed, how a room was built.
- **Still second-hand:** how long the game takes (HowLongToBeat is closed to automated browsers; the figures are Deku Deals quoting it), and anything only the Fandom wiki, StrategyWiki or the Reddit thread would settle.

**How to read this.** Every claim carries a tag.

- **[L]** computed for this file from [Randovania's logic database](https://github.com/randovania/randovania/tree/main/randovania/games/prime1/logic_database), a fan-made, machine-readable list of every room, door, pickup and requirement in the game. "Opens" columns come from simulating the intended item order with tricks switched off. Room counts can be out by one or two.
- **[V]** the GMTK video: its full transcript, chapter list, description and 240 viewer comments. **[R]** the linked page itself, read on the second pass. **[W]** Wikipedia, opened. **[S]** a search extract only; the page itself was not opened. **[D]** our arithmetic. **[K]** general knowledge, not checked today. **[E]** our proposal for Underloom.

**What still could not be opened**

- *The video's pictures* (human check on YouTube) and *the Reddit thread* (asks automated readers to stay out). [ResetEra's thread](https://www.resetera.com/threads/game-makers-toolkit-the-world-design-of-metroid-prime-boss-keys.105334/) on the same video is read in full.
- metroid.fandom.com and strategywiki.org ("verify you are human"); HowLongToBeat; Giant Bomb and Goomba Stomp (both turn automated browsers away).

## 1. What the video argues, and what viewers answered
[The World Design of Metroid Prime](https://www.youtube.com/watch?v=zyoGD6uwCmk), Mark Brown, 14 March 2019. All of this section is **[V]**. His verdict: a good attempt whose structure "can make it quite tedious".

| At | What he argues | Best reply from viewers |
| --- | --- | --- |
| 1:21 | The frigate is prologue, tutorial and preview in one: you use the big kit, then lose it | |
| 2:21 | **The game is keeping dead ends in your head.** The test comes the second you get an upgrade: "where can I use it?" | |
| 3:11 | **Four ways to make a dead end stick.** See where you want to go and what holds you back (the flooded shaft in the wreck). Let it hurt (Magmoor's heat). Put a copy beside the upgrade (the half pipe out of the Boost Ball room recalls the other two). Show the next lock straight after giving a key (missile door, then a hole too small for you) | Rain visibly lands on an invisible platform in Tallon, which teaches that one. Scanning names each material, so a dead end tells you what would break it |
| 4:55 | **Two ways to spoil it.** Coloured doors drawn on the map turn play into following a marker. And a thing you can't see can't be remembered: the Quarantine room looks as if it wants a Phazon suit, and wants the X-Ray Visor | |
| 5:53 | When you don't know, three things help. Hints: Prime's are "heavy handed", optional, and a shame to have on by default. Plenty of small prizes on the way: Prime has them. A map that shows where you haven't been: good, except that the Spider Ball's place isn't on it (6:58) | Hints wait until you have wandered a while, and mark a *room*, never a route |
| 7:11 | **Limits.** After the Morph Ball there are about 25 rooms to search; near the end, hundreds. Super Metroid shuts you into one region for a while. Prime never does | The player never has to leave Chozo Ruins until the Varia Suit |
| 8:16 | Five regions you would know from a blurred screenshot. "Really good design" | |
| 8:52 | **The links are the trouble.** Phendrana hangs off Magmoor alone, so Magmoor is crossed at least five times: "basically just a subway station". Take it out and the structure hardly changes | Every new tool makes it quicker (he agrees, 10:05), and that feels like mastery. ResetEra calls it "the sore spot" and guesses the missing link was lost to time |
| 10:16 | The 3D map reads well in one region and badly across the world, and riding between regions in a cutscene breaks the picture in your head. Dark Souls, where you walk it, doesn't | |
| 11:43 | **The artifacts are a good idea fluffed.** Non-linear, and found by riddle, but nobody says clearly that they are the goal, and nine of twelve need the Gravity Suit or later. (By the data it is eight: Nature needs only the Space Jump [L].) The Witness shows its mountain from everywhere, and a beam goes to it each time | "A victory lap": the only time you own the whole kit. On ResetEra: a last exam in whether you know the map |
| 14:12 | **Three lessons:** make dead ends memorable; map the ground covered between items, and if one path is walked five times move something; make the goal "crystal clear" and let people work on it all game | |

- **One gate, two verdicts.** He loves the wrecked frigate's shaft: you see where you want to go and what stops you. Two viewers call it the worst moment in the game: you come in with the Ice Beam, get most of the way through, are stopped for want of the Gravity Suit, and walk back **15-20 minutes and three elevators**. A gate can be perfect to look at and still stand in the wrong place. Show it at the front door.
- Artifacts are the loudest topic: 42 of the 240 comments mention them, 29 Magmoor, 28 hints, 26 scanning. [D from V]
- One viewer stopped for good around the Gravity Suit because it "felt like a chore". Several want to pin their own notes on the map.

## 2. The regions
| Region | Rooms | Links inside | Loops | Dead ends | Pickups | Elevators out | Saves | Main lock on its doors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Frigate Orpheon (prologue, then gone) | 28 | 30 | 3 | - | 0 | 1, one-way | 2 | none |
| Tallon Overworld | 44 | 44 | 1 | 5 | 15 | 5 + the crater | ship + 1 | Ice 20% |
| Chozo Ruins | 64 | 68 | 5 | 8 | 35 | 4 | 3 | open 58%, missile 18% |
| Magmoor Caverns | 29 | 29 | 1 | 4 | 10 | 5 | 2 | open 67%, Wave 16% |
| Phendrana Drifts | 56 | 59 | 4 | 10 | 23 | 2, **both to Magmoor** | 4 | Wave 55% |
| Phazon Mines | 42 | 43 | 2 | 7 | 17 | 2 | 3 | Ice 56%, Plasma 30% |
| Impact Crater | 12 | 11 | 0 | 2 | 0 | 1 | 1 | none |
| **On the planet** | **247** | **254 + 10** | **13 + 5** | **36** | **100** | **10 two-way** | **14 + ship** | |

All [L]. "Loops" is the number of independent rings: links minus rooms plus one.

- **Two rooms in three (66%) have exactly two exits**, and 37% are named as an access, tunnel or entryway. Prime is long strings of beads joined at a few big hubs: Main Plaza and Phendrana Shorelines (6 exits each), Landing Site, Great Tree Hall and Hall of the Elders (5 each).
- The two rooms furthest apart are **19 to 23 doors** from each other in all five main regions, whatever the room count. Connectors hide the loading of the next room and set the rhythm: quiet, then spectacle. [K]

## 3. How the regions connect
There are ten two-way elevators and one one-way arrival (frigate to Landing Site). Every door on the planet works in both directions, though some unlock from one side first. [L]

| Link | Opened by | Doors from there to the next elevator |
| --- | --- | --- |
| Tallon - Chozo (north) | Start | |
| Tallon - Magmoor (east) | Missile Launcher, but heat turns you back until Varia | Magmoor east to Phendrana north: 6 |
| Chozo - Magmoor (north) | Morph Ball, same heat | Magmoor north to Phendrana north: 9 |
| Magmoor - Phendrana (north) | Varia Suit | |
| Magmoor - Phendrana (south) | Spider Ball | Magmoor south to Tallon: 8, to Mines: 4 |
| Chozo - Tallon (east, wreck side) | Spider Ball | |
| Chozo - Tallon (south, Great Tree) | Ice Beam | |
| Tallon - Mines (east) | Gravity Suit | |
| Mines - Magmoor (west) | Power Bomb | Mines to Magmoor's north end: 19 |
| Tallon - Impact Crater | 12 artifacts | |

- **The flaw is one missing link.** Phendrana's two exits both lead to Magmoor, so every trip there and back is a Magmoor trip. On the shortest route through the game you pass through Magmoor **8 times**. [L] A ResetEra poster guesses that a Phendrana-Tallon or Phendrana-Mines link was lost to the schedule [R]; no developer source found.
- What works: each new elevator lands *behind* somewhere you have been, so the far end of a region joins up with its start. Four of the ten open in the middle third of the game (Spider to Gravity).

## 4. Item order, what opens, and how far you walk
"Doors" is the shortest legal walk from the previous item. "Seen" is how many of those rooms you have already been in. "Old gates" is doors that open plus pickups you can now take, *inside rooms you could already reach*. "Depends" is how many of the 100 pickups you would lose without the item.

| # | Item | Found in | Doors | Seen | % of walk so far | New rooms | New pickups | Old gates | Regions touched | Depends |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | start | Landing Site | | | 0 | 21 | 1 | | Tallon, Chozo | |
| 1 | Missile Launcher | Chozo, Hive Totem | 14 | 0 | 4 | 12 | 5 | 6 | 2 | |
| 2 | Morph Ball | Chozo, Ruined Shrine | 9 | 7 | 6 | 25 | 5 | 6 | 2 | 90 |
| 3 | Charge Beam | Chozo, Watery Hall | 10 | 2 | 9 | 0 | 0 | 0 | 0 | 15 |
| 4 | Morph Ball Bombs | Chozo, Burn Dome | 7 | 2 | 11 | 6 | 7 | 8 | 1 | 44 |
| 5 | Varia Suit | Chozo, Sunchamber | 10 | - | 13 | 21 | 4 | 2 | 1 | |
| 6 | Boost Ball | Phendrana, Canyon | 24 | 0 | 20 | 2 | 3 | 5 | 2 | 19 |
| 7 | Space Jump Boots | Tallon, Alcove | 21 | 11 | 25 | 5 | 4 | 4 | 3 | 59 |
| 8 | Wave Beam | Phendrana, Chapel | 21 | 17 | 31 | 19 | 5 | 1 | 1 | 48 |
| 9 | Super Missile | Phendrana, Observatory | 14 | 6 | 34 | 0 | 2 | 2 | 2 | 8 |
| 10 | Thermal Visor | Phendrana, Research Core | 8 | 0 | 36 | 3 | 1 | 1 | 1 | 5 |
| 11 | Spider Ball | Phendrana, Quarantine Cave | 17 | 14 | 41 | 25 | 10 | 10 | 3 | 25 |
| 12 | Ice Beam | Chozo, Antechamber | 39 | 20 | 51 | 30 | 4 | 11 | 3 | 34 |
| 13 | Gravity Suit | Phendrana, Gravity Chamber | 35 | 18 | 60 | 32 | 9 | 10 | 3 | 5 |
| 14 | Power Bomb | Mines, Central Dynamo | **58** | 22 | 76 | 9 | 11 | **13** | 4 | 20 |
| 15 | Grapple Beam | Mines, Storage Depot B | 9 | 8 | 78 | 7 | 8 | 10 | 4 | 17 |
| 16 | X-Ray Visor | Tallon, Life Grove | 10 | 7 | 81 | 2 | 4 | 5 | 3 | 12 |
| 17 | Plasma Beam | Magmoor, Plasma Processing | 23 | 16 | 87 | 16 | 15 | **13** | 4 | 17 |
| 18 | Phazon Suit | Mines, Elite Quarters | 26 | 14 | 94 | 0 | 2 | 2 | 1 | 2 |
| - | walk to Artifact Temple | Tallon | 24 | 19 | 100 | | | | | |

All [L]. Three optional beam combos (Wavebuster, Ice Spreader, Flamethrower) make 21 upgrades in all.

- **The critical path is 379 doors and 22 elevator rides. Half of it (50%) is through rooms already seen.** The longest unbroken run of old rooms is **21**, from Gravity Suit to the Mines. The next worst: 20 (to the Ice Beam) and 19 (back to the temple).
- **Shape:** five upgrades in the first 13% of the walk, all in one region. Then a hub-and-spoke middle. The biggest hole, Gravity to Power Bomb, is 15% of the walk: about two hours of a 13-hour run [D], and the Mines' hardest fights are inside it.
- **Old gates grow with the kit.** Items 1-10 reopen a median of 3; items 11-17 reopen a median of 10, across 3 or 4 regions. The world folds back on itself just when the player knows it well.
- **Quiet items pay later.** Charge Beam opens nothing on the day, but 15 pickups need it once Super Missiles arrive.

### The first two hours: how the map and the locked door are taught
From the room data [L], two walkthroughs ([Metroid Recon, chapters 3-5](https://metroid.retropixel.net/games/mprime/walkthrough/3.php), [Davenport](https://games.davenportz.com/nintendo/gamecube/Metroid-Prime/Metroid-Prime-2-Tallon-IV.php)) [R] and the video [V]. Percentages are of the critical path.

| When | What you meet | What it teaches, without saying so |
| --- | --- | --- |
| Prologue | A map room you walk straight through; every big tool in your hands, then gone | What a map is; what your hands will do one day |
| Tallon, on the way there | Blue doors open to any shot. A half pipe, and a door on a ledge you can't reach, both beside the only easy way on | Doors are friendly. The world is bigger than you |
| **Main Plaza**, the first hub | From one floor: a door behind a metal shield, a tunnel too small for you, a half pipe, a prize on a ledge only a grapple reaches. **Four locks, four different tools, none of them yours**, and a plain door | Locks are shapes you can name. You are in a place that will change |
| | If hints are on, one "?" on one *room*, six doors off | The map tells you where, not how |
| Ruined Gallery, two rooms short of the prize | **The map station, behind the same metal shield** | You want a map. You can't have it yet |
| Hive Totem (4%) | Missiles in plain view across a bridge; the boss comes down on top of them | See it, want it, earn it |
| The same room | The same shield on the next door. Behind it a tank, and a hole too small for you | **First key, first use: no walk at all.** And the next lock, at once |
| Two rooms back | The shield on the map station. The whole region appears, unexplored rooms in another colour | **Second use: the map.** You learn to read it when you've walked enough of it to check it |
| Six rooms back | The shield in the plaza | Third use: the one you remembered by yourself |
| Ruined Shrine (6%) | Morph Ball on a ledge in view. The way out is a hole under the half pipe | You can't leave without using what you got |
| Charge Beam (9%), Bombs (11%) | The eyes that hem in the way out, which a plain shot only shuts for a moment, now burst for good. The bombs' own room has a crack in the wall; the toad that filled the passage on the way in can now be blown apart | Every tool is tried within a room of being found |
| Varia Suit (13%) | Behind the big tree you saw first two tools ago | The region folds shut, and the hot place you may have fled is open |

- **Five tools in five shapes of the same sentence:** see the lock, find the key, use it on the spot, use it again on the way home, use it a third time from memory. About an hour and forty minutes of a 13-hour run [D].
- The later map stations are no longer prizes: Phendrana's is off the main road nine rooms in, the Mines' eleven rooms in behind an Ice door, and Magmoor has none. [L]
- **What playtests changed** [R]: strangers played with no help in the last months. They missed tunnel mouths, so spotlights went over them. They missed the steps up to the plaza's bridge, so the steps got a different stone and better light, and "our next set of testers noticed it immediately". The look of the thing was the fix, not a message.

## 5. Bosses and saves
| Where | Boss | Doors to nearest save | Guards |
| --- | --- | --- | --- |
| Frigate | Parasite Queen | right outside | the escape, and losing your kit |
| Chozo | Hive Mecha / Plated Beetle / Incinerator Drone | 5 / 6 / 6 | Missiles / Morph Ball / Bombs |
| Chozo | **Flaahgra** | 6 | Varia Suit; its death cleans the region's poisoned water [V] |
| Phendrana | Sheegoth / **Thardus** | 5 / 4 | Wave Beam / Spider Ball |
| Mines | Cloaked Drone / Phazon Elite / **Omega Pirate** | 1 / 5 / 3 | Power Bomb / an artifact / Phazon Suit |
| Tallon | **Meta Ridley** | 4 | the crater |
| Crater | **Metroid Prime**, two forms | 9-10 | the ending |

Distances [L]; who guards what [K] except where tagged.
- One save per 16 rooms, 3.7 doors away on average; 81% of rooms are within 5 doors of one. The worst are 8-9 (Tower Chamber, Life Grove). [L]
- **The Mines break the rule on purpose**: 12 doors from the first save to the second, and 12 more to the third [L], packed with fights. Viewers remember it as a trap you *choose* to stay in, because going back means the same enemies again. [V]

## 6. Length and expansions
- **First run: about 13 h main story, 15 h with extras, 15.5 h for everything** ([Deku Deals, quoting HowLongToBeat](https://www.dekudeals.com/items/metroid-prime-remastered)) [R, but second-hand]; [Grouvee](https://www.grouvee.com/games/194058-metroid-prime-remastered/) says 12.6 and 17.1 [S]. That is about 3 minutes per room over the whole game, revisits included [D].

| Pickups | Tallon | Chozo | Magmoor | Phendrana | Mines | Total |
| --- | --- | --- | --- | --- | --- | --- |
| Missile expansions | 9 | 19 | 3 | 9 | 9 | 49 |
| Energy tanks | 2 | 5 | 2 | 3 | 2 | 14 |
| Power bomb expansions | - | 1 | 1 | 2 | - | 4 |
| Artifacts | 2 | 3 | 2 | 3 | 2 | 12 |
| Upgrades | 2 | 7 | 2 | 6 | 4 | 21 |

- One pickup per 2.5 rooms; Chozo, the training region, has one per 1.8. [L] Each uncollected pickup *hums*, so you can hear one you can't see yet. [V] That sound does the job of a map marker.

## 7. The artifact hunt
| Reachable once you own | Artifacts |
| --- | --- |
| Missiles / Space Jump / Spider / Gravity | Truth / Nature, Strength / Wild / Lifegiver (the video counts Nature with the late ones; the room data doesn't) |
| Power Bomb | Warrior, Chozo |
| **Plasma Beam** (87% of the walk) | **World, Sun, Elder, Spirit** |
| Phazon Suit (94%) | Newborn |

- A perfect explorer still has 5 of 12 to fetch after the last upgrade. The shortest possible lap for those five is **98 doors, a quarter of the whole critical path again**. Someone who missed them all walks **146, or 39%**. [L]
- **Why people dislike it** [V]: the goal is told only in optional scans; it arrives when momentum is highest; three of the late ones are back in Phendrana, through Magmoor; and enemies refill every room you left.
- **Why others love it** [V]: it is the only stretch with the full kit, each artifact hides under a small secret, and the riddles test whether you remember the world. One viewer's fix: give each artifact a small power of its own, so it is wanted for itself.

## 8. Hints, and keeping old ground fresh
- **Hints** are on by default and can be turned off [V, S]. After a stretch without progress a **?** marks a *room*, usually one you haven't entered, with no route. Viewers say the trigger is rooms visited [V]; forum posters say 10-30 minutes elapsed [S]. The trigger was not confirmed. The complaint is that it fires while you are happily collecting.
- **Traversal gets faster, not just stronger.** Boost half-pipes, spider tracks and grapple points cut across rooms you once crossed on foot, above all in Magmoor. [V]
- **Rooms are kept in layers** that are switched on and off by what you have done, a few hundred in the whole game: that is how Flaahgra's hall becomes a hall of ghosts with an artifact in it ([Zoid Kirsch's stories](https://metroiddatabase.com/?p=20734)) [R].
- **Enemies change with your kit** [S]: Chozo Ghosts move into the Ruins after the Spider Ball; Parasites vanish after the Wave Beam, Ice Shriekbats after the Thermal Visor, Puddle Spores after the Grapple Beam.
- **One item turns a place inside out.** Taking the Thermal Visor kills the power in Phendrana's labs. You leave the way you came, in the dark, hunted, and the door out can only be woken by finding its warm wire with the thing you just took ([walkthrough](https://games.davenportz.com/nintendo/gamecube/Metroid-Prime/Metroid-Prime-4-Phendrana-Drifts-Core.php)) [R]. Same rooms, new game, no new geometry. **This is Prime's best trick.**
- **What stays stale:** ordinary enemies come back once you are about two rooms away. [V]

## 9. Identity and story
| Region | Light and matter | Creatures | History it holds | Music |
| --- | --- | --- | --- | --- |
| Tallon | rain, roots, green dusk | wildlife | the ship, the wreck you escaped, the temple | Metroid's Brinstar theme, remade [W] |
| Chozo Ruins | sand, warm stone, poisoned water | wasps, beetles, later ghosts | a people who foresaw the poison | percussion and chant |
| Magmoor | red rock, then machines | fire-breathers | ruins giving way to pirate industry | Super Metroid's Lower Norfair, remade [W] |
| Phendrana | snow at the shore, labs, then deep ice | ice beasts, then pirates, then Metroids | a temple the pirates built over | piano; [one critic hears a funeral hymn](https://digitaltrends.com/gaming/metroid-prime-remastered-soundtrack-analysis), sung by the same voices as Magmoor's chant [R] |
| Mines | dark metal, then blue phazon and fungus | elite pirates | what the pirates are doing, and why | industrial drone |

Untagged cells [K]. The strong regions **change once inside themselves**: Phendrana goes shore, lab, cavern; the Mines go works, then infection.

- **Scan lore in four layers** [V, K]: use (this material breaks to that weapon), creature (weak spots), Pirate Data (the villain's memos, funny and petty), Chozo Lore (prophecy on walls). The first two help you today, which trains you to read the other two. Pirate Data sits mostly in the Mines and labs, Chozo Lore mostly in the Ruins. [S]
- Two enemies describe the same crater from opposite sides, and the reader joins it up. The cost: players who skip scans reach the end not knowing what the artifacts are for. [V]

## 10. How it was made, and how it was broken
- "The challenge of the game was finding your way around." Director Mark Pacini wanted only the bosses to be hard, so nobody would fear exploring. Mike Wikan put platforming first and called shooting "secondary". [W]
- The first approved level took nearly **six months**; the rest of the game took **under a year**. [W] Get one region right, then build the others with its parts.
- Retro worked from **large printed maps of every world on the meeting-room wall**, reprinted on each change, and never had a tool for it ([Paul Tozour](https://www.gamedeveloper.com/design/decision-modeling-and-optimization-in-game-design-part-8-graph-search)) [R]. He calls re-planning who can go where, each time a room or an item moves, one of the major challenges of such a game. We have the tool.
- On Prime 2 the team laid out the whole map, room links and player path before anything else. Rooms and halls plug together at standard "docks" and could be rearranged, but had to "cohesively fit together in terms of real world space". Seven days for a room, three for a hall, one for a pickup room ([Kynan Pearson](https://www.nme.com/news/metroid-prime-2-dev-talks-about-construction-of-series-level-design-3094370)) [R]. He once [turned a whole room by 23 degrees](https://shinesparkers.net/interviews/interview-kynan-pearson/) so that it lined up with the sun in its sky [R].
- On Prime itself an artist got a grey "Blue Room" from a designer, **then looked at the rooms joined to it, being worked on or finished, to keep one style**, and drew on a pool of textures everybody added to: two to four weeks a room ([LeRoy Strauss](https://shinesparkers.net/interviews/leroy-strauss/)) [R].
- **Why the halls, why the elevators** ([Kirsch](https://metroiddatabase.com/?p=20734)) [R]: at most two rooms are in memory, the one you're in and the one you're going to, so only one door opens at a time. Elevators exist for three reasons: positions lose their precision too far from a world's middle, **each world has its own set of sounds to load**, and memory has to be cleared. So no sound of one region can be heard in the next. That is a limit we don't have.
- No environment is used twice, and difficulty was made "full of spikes" on purpose: calm while you explore, danger at the boss. In Prime 2 they pressed all the time instead and concluded that "gamers got lost too easily, too" ([Kelbaugh and Pacini, 2007](https://www.gamedeveloper.com/game-platforms/migs-2007-retro-studios-on-the-journey-of-i-metroid-prime-i-)) [R]. The scan visor came late, and only one artist and one programmer worked on it.
- **Sequence breaks**: runners grab Space Jump early with a trick jump at the Landing Site; Kirsch calls such breaks "very much part of Metroid" [R]. The Trilogy re-release [took out the scan dash and changed the map in small ways](https://shinesparkers.net/features/amazing-speedruns-you-need-to-witness/) [R], and fans still hold that against it [K]. Boots that 59 pickups depend on are the best prize to steal early.

## 11. What Underloom should copy, change and avoid
All numbers here are proposals [E] for a 14-18 h game of ten regions, derived from the figures above. Each can be checked against a room graph kept as data, which is how this file's tables were made. **Pass these checks before building rooms.**

**Size to plan for:** 170-210 rooms, 14-24 per region (Selvage fewer), at about 5 minutes each with revisits. Over a third of Prime's 247 are corridor; ours should be fewer and busier.

**Copy**

1. **One region first.** The first 3-4 abilities come inside a single region in the first 75-90 minutes, and nothing sends the player out of it before then. *Check:* the first four items share a region.
2. **Steady upgrades.** 11-13 movement or access abilities; one every 45-75 minutes after the opening, and never more than **90**. (Prime's worst gap is about two hours.) *Check:* doors between consecutive items never exceed 30.
3. **Each ability reopens old ground.** At least **4 old gates in 2 regions** in the first half, **8 in 3 regions** in the second. An ability that opens nothing at once (one allowed) must open 6 or more later. *Check:* rerun section 4's "old gates" column.
4. **Lose it, then earn it.** Prime lends you a big kit on the frigate, then takes it. Ravel already dashes, lines, pins and glides in the prototype: a 10-minute prologue with everything, ending in a loss, makes gates of them without cutting anything.
5. **Flip one place per region.** A single event reuses 4 or more built rooms with new light, animals or water: a drained floor, a dead lamp, a den that moved. *Check:* every region's plan names its flip.
6. **Two save spacings.** Shelter within 5 rooms of 80% of rooms, and 3-6 rooms before a boss. Just **one** region may stretch to 10-12, and it must say so at its door.
7. **Let the Lens teach today, then tell stories.** Every gate can be read, and the reading names what would open it. Key story facts appear in three separate places, one of them not a reading.

**Change**

8. **No region with a single neighbour.** Each region touches at least 2 others, 3 for most; 15 or more links among ten regions, giving **6 or more loops between regions**. *Check:* remove any one region other than the start or finale; the rest stays connected.
9. **2-4 loops inside each region**, and at least one shortcut that opens from the far side back to the shelter. Prime's Tallon and Magmoor have one loop each, and they are the two that feel like corridors. *Check:* links minus rooms plus one.
10. **Longest legal backtrack: 10 rooms or 6 minutes** through ground already seen, before something new happens. Prime allows 21. Old rooms make up no more than **35%** of the critical path (Prime: 50%). *Check:* the "Seen" column.
11. **A thoroughfare must pay its way.** No region is crossed more than 4 times on the critical path, and every crossing after the second uses a new way through (a line anchor, a drained shaft, a Heddle to ride).
12. **Refresh by the Beat, not by respawn.** Rooms you have emptied stay empty until the next Beat, then refill from the ecology, different from before. This fixes the complaint Prime never answered, and Underloom already has the clock.

**Avoid**

13. **No block after the walk.** If an area needs an ability to finish, stop the player within **2 rooms** of its entrance and show them why. No frigate.
14. **No late key hunt.** If the ending needs keys: **6 at most**, the first in the player's hands by hour 3, two thirds of them on or beside the critical path, none needing the final ability, and the last lap under **10%** of the critical path. Each key also does something for you. The place they open is visible from the first hour, and somebody says aloud what it is for.
15. **No invisible or merely coloured gates.** Every gate has a silhouette you could describe to a friend, plus a pin on the map that the player can place. Hints are a character's rumour (Quillon, the board) naming a *place*, offered after about 20 minutes with nothing new found, and never while the player is still finding things.

## Sources
**Read:** [GMTK video](https://www.youtube.com/watch?v=zyoGD6uwCmk) (transcript, page, comments; not its pictures) · [Randovania's Prime data](https://github.com/randovania/randovania/tree/main/randovania/games/prime1/logic_database) (raw files, December 2026) · [Falcon Zero's maps](https://metroid.retropixel.net/games/mprime/maps.php) · [Wikipedia](https://en.wikipedia.org/wiki/Metroid_Prime) · [ResetEra on the video](https://www.resetera.com/threads/game-makers-toolkit-the-world-design-of-metroid-prime-boss-keys.105334/) · every page marked [R] above
**Search extracts only:** GameFAQs guides ([enemies](https://gamefaqs.gamespot.com/switch/395915-metroid-prime-remastered/faqs/80364/enemies-strategies-and-locations), [hint thread](https://gamefaqs.gamespot.com/boards/395915-metroid-prime-remastered/80357430)) and [Bilibili's record of the video's date](https://www.bilibili.com/video/BV1Ab411E7YC/)
**Not read:** [the r/nintendo thread](https://www.reddit.com/r/nintendo/comments/b3dizs/the_world_design_of_metroid_prime_game_makers/), the Fandom wiki, StrategyWiki, HowLongToBeat, Giant Bomb, Goomba Stomp
