# Rain World: scale, regions and ecology

Reference for growing Underloom to twelve regions and about 29 species. It adds to [research-systems.md](../research-systems.md), which already covers movement, the cycle, AI modules and ghosts.

## What the second reading changed
The two developer talks, which the first version of this file couldn't open, have now been read from their transcripts: the [2025 look back at the AI](https://www.youtube.com/watch?v=7wZmOEovSdc) and the [2016 animation talk](https://www.youtube.com/watch?v=sVntwsrjNe4). They matter more than anything else here.

1. **The makers say the living world couldn't be paced.** They managed a difficulty curve for the first couple of regions. After that it was, in their words, "an impossible task", and they ended up writing in exceptions by hand (§8).
2. **What an animal does out of sight can break a room.** They placed worms for you to swing from, and found them gone: the blind, listening rot had heard them flopping about and eaten them. Our first version told only half of that story (§8).
3. **Most players never see the depth.** The makers put it at 98%: to them it might as well not be there. For the other two in a hundred, they hope it adds "a little bit of magic". What everyone sees is a mood, and that comes from movement (§8).
4. **Two lengths were wrong.** Story and extras is 35 hours, not 30, and everything 70, not 65.5 (§3). The makers themselves reckon 40 to 60 hours to reach the end.
5. **The screen count is in doubt.** The wiki says 1,414, the makers about 1,600. The room count is our own and stands.
6. **How far people get:** on Steam [23.3% have the Survivor passage](https://steamcommunity.com/stats/312520/achievements/), the commonest one we could name. The ending itself is hidden there, so the finishing rates in §3 are still extracts.

**Numbers in our plan that rest on the wiki**

The [wiki](https://rainworld.miraheze.org/wiki/Rain_World_Wiki) has not been read, only lines of it in search results, and it won't be unless the owner says so. Everything marked [W], and **every link to rainworld.miraheze.org**, is second-hand.

| In the plan | Rests on | If the wiki is wrong |
| --- | --- | --- |
| The calm lasts 12 minutes | A cycle of 6:40 to 13:20 ([research-systems.md](../research-systems.md)) | Little: time it in play |
| No hunted music in the Drifts and the Roll | Three regions said to have none | Nothing: silence there is good on its own |
| Reputation needs a witness | The scavenger page. The makers' log says more onlookers count for more [D] | Nothing |
| Empty places fill slowly from next door | The *1 in 3 per cycle* in §6. The plan gives no figure; target 8 in §10 does | Pick our own |

Safe, because we counted them ourselves from the game's files: rooms, dens, animals per region, which regions share a species, and lineages. So the plan's animals per room and species per region don't depend on the wiki.

**How to read the claims**

- **[C]** We computed it from the base game's own world files, as exported by the [interactive map project](https://github.com/henpemaz/Rain-World-Interactive-Map) (`docs/tiles/vanilla/*/region.json`), Survivor difficulty.
- **[D]** From the developers' own log, 2011-2017 ([archive](https://github.com/candlesign/Rain-World-Devlog)), opened directly: searched, and the key passages read. Joar = Joar Jakobsson (art, code, design). James = James Primate (levels, music).
- **[T]** From the makers' two talks, read as transcripts.
- **[W]** Second-hand: the official wiki, seen only in search results. Good for the gist; don't build on an exact number.
- **[R]** Recall, no source opened. **[E]** Our estimate for Underloom: tune it.

## 1. Size of the world
The base game is **12 regions, 596 rooms, 1,414 screens, 74 shelters and 18 gates**. Room counts agree between [C] and [W]; screens and shelters are [W]. The makers say [about 1,600 screens](https://www.youtube.com/watch?v=7wZmOEovSdc) [T], and don't say what they count.

| Region (code) | Rooms / screens | Shelters | Leads to | Animals placed [C]* | Rooms with a den [C] |
|---|---|---|---|---|---|
| [Outskirts](https://rainworld.miraheze.org/wiki/Outskirts) (SU) | 51 / 70 | 3 | HI, DS, LF | 35 | 37% |
| [Industrial Complex](https://rainworld.miraheze.org/wiki/Industrial_Complex) (HI) | 46 / 77 | 6 | SU, GW, CC, SH | 37 | 39% |
| [Drainage System](https://rainworld.miraheze.org/wiki/Drainage_System) (DS) | 42 / 67 | 4 | SU, GW, SB | 38 + 102 leeches | 48% |
| [Garbage Wastes](https://rainworld.miraheze.org/wiki/Garbage_Wastes) (GW) | 49 / 94 | 8 | HI, DS, SL | 72 + 146 leeches | 45% |
| [Chimney Canopy](https://rainworld.miraheze.org/wiki/Chimney_Canopy) (CC) | 34 / 76 | 4 | HI, SI, UW | 35 | 41% |
| [Sky Islands](https://rainworld.miraheze.org/wiki/Sky_Islands) (SI) | 36 / 78 | 3 | CC, LF | 60 | 50% |
| [Farm Arrays](https://rainworld.miraheze.org/wiki/Farm_Arrays) (LF) | 46 / 128 | 7 | SU, SI, SB | 71 | 39% |
| [Shaded Citadel](https://rainworld.miraheze.org/wiki/Shaded_Citadel) (SH) | 68 / 144 | 10 | HI, SL, UW | 94 + 317 tiny spiders | 54% |
| [Shoreline](https://rainworld.miraheze.org/wiki/Shoreline) (SL) | 55 / 146 | 10 | GW, SH, SB | 51 + 105 sea leeches | 44% |
| [The Exterior](https://rainworld.miraheze.org/wiki/The_Exterior) (UW) | 46 / 138 | 7 | CC, SH, Five Pebbles (x2) | 57 | 41% |
| [Five Pebbles](https://rainworld.miraheze.org/wiki/Five_Pebbles_(region)) (SS) | 67 / 187 | 5 | UW (x2) | 6 | 7% |
| [Subterranean](https://rainworld.miraheze.org/wiki/Subterranean) (SB) | 56 / 209 | 7 | DS, LF, SL, then the Depths | 96 | 38% |

- **0.7 to 1.7 animals per room** outside Five Pebbles, and about **40% of rooms hold a den**. No single room has more than 8. Emptiness is most of the texture. (*Swarms, batflies, garbage worms and overseers are not counted.)
- 652 placed animals split into 241 predators, 285 prey or neutral, 77 scavengers and 49 ambush plants. **Hunters and prey are near 1:1**, which no real ecosystem could feed. It is a stage, not a food pyramid.
- Nine regions also have an off-screen den (vultures, miros birds, scavengers) of 5-29 animals that arrive as visitors.

### Gates: the cost depends on which way you go
Each gate has a requirement per side ([W](https://rainworld.miraheze.org/wiki/Karma_Gate)). Wiki extracts looked contradictory until read this way: each region's page lists the price *leaving* it. This reading is our inference; it fits every pair we found.

| Gate | Out / back | Gate | Out / back | Gate | Out / back |
|---|---|---|---|---|---|
| SU → HI | 3 / 2 | HI → GW | 2 / not found | SL → SB | 5 / 2 |
| SU → DS | 4 / 2 | DS → GW | 1 / 3 | LF → SB | 4 / 5 |
| SU → LF | 5 / 2 | DS → SB | 4 / 1 | LF → SI | 3 / 3 |
| HI → CC | 3 / 3 | CC → UW | 4 / 1 | SH → SL | 3 / 2 |
| HI → SH | 5 / 1 | CC → SI | 2 / 3 | SH → UW | 1 / 1 |

- The first region's exits cost 3, 4 and 5: the cheapest is the main road, the others are visible ambitions. Going back is usually cheap. The Depths, at the bottom of Subterranean, need [karma 10](https://rainworld.miraheze.org/wiki/Subterranean).
- A hard region has a bypass: a bridge from Chimney Canopy to The Exterior [skips Shaded Citadel entirely](https://rainworld.miraheze.org/wiki/Chimney_Canopy). James: "if a player cant deal with the mechanics of one region, they can just find another way!" and each region is "its own puzzle of those puzzles": room, sub-region, region, world. [D]
- Gate rooms were invented to unload a region and to "make the palette change less abrupt". They became the game's strongest ritual. [D]

## 2. What makes each region feel different
Light and sound notes are [R] unless linked. "Taxa" counts creature types that can appear from dens, including lineages [C].

| Region | Light and air | Movement demand | Main hazard | Taxa | Signature life |
|---|---|---|---|---|---|
| Outskirts | Warm grey daylight, ruins | Poles, gaps, pipes | First lizards | 13 | Batflies, squidcadas, green and pink lizards |
| Industrial | Rust, machinery thump | Vertical shafts, ambush corners | [First blue and white lizards and vultures](https://rainworld.miraheze.org/wiki/Industrial_Complex) | 11 | The mixed bag; the hub |
| Drainage | Dark green, dripping | Swimming, breath | [Flooded lower half, one-way drops](https://rainworld.miraheze.org/wiki/Drainage_System) | 11 | Leeches, snails, salamanders |
| Garbage Wastes | Sickly yellow-green, murk | Junk mounds, foul water | [A toll you must pay to reach the Shoreline gate; vultures above](https://rainworld.miraheze.org/wiki/Garbage_Wastes) | 15 | Scavengers, garbage worms |
| Chimney Canopy | Open pale sky | Climbing, long falls | Exposure to vultures | 14 | White lizards, grapple worms |
| Sky Islands | High wind, bright | Precision leaps, flying mounts | Falls | 15 | Centiwings, noodleflies, yellow packs |
| Farm Arrays | Wide, hazy fields | [Crossing on the back of a rain deer](https://rainworld.miraheze.org/wiki/Farm_Arrays) | Worm grass | 13 | Rain deer, centipedes |
| Shaded Citadel | [Pitch black but for fireflies](https://rainworld.miraheze.org/wiki/Shaded_Citadel) | Carrying a light, routes by memory | Spiders, then miros birds in the Crypts | 11 | Lantern mice above, birds below |
| Shoreline | Blue, open, calm | Long swims, riding jetfish | Leviathan | 9 | Jetfish, sea leeches, Looks to the Moon |
| The Exterior | Black undersides, then sunlit wall | Grapples, hanging, huge drops | Rot (blind, listening) | 8 | Grapple worms, yellow lizards |
| Five Pebbles | Clean, white, electric | Low gravity | Rot only | 1 | Almost nothing. Silence after a zoo |
| Subterranean | [Dark maze](https://rainworld.miraheze.org/wiki/Subterranean) | Everything at once | Black lizards, centipedes | 13 | A crossroads of every web |

**Regions differ by what they take away** (light, floor, air, cover, trust) more than by what they add. Subterranean works as an exam: "a good selection of creatures from all the different regions represented, in many cases together for the first time... Unexpected allies emerge" (James). [D]

### Sharing between regions [C]
| How widely | Examples (regions out of 12) |
|---|---|
| Everywhere glue | Red lizard 11 (only through lineage), scavenger 9, white lizard 9, blue 8, pole plant 8, monster kelp 8 |
| Half the map | Pink 7, centipede 7, green 6, yellow 6, vulture 6, squidcada 5 |
| Neighbours only | Snail 4, big spider 4, noodlefly 3, eggbug 3, salamander 3, leeches 3, dropwig 3, rot 3; grapple worm, black lizard, miros bird, leviathan, king vulture 2 |
| **One region, the postcard** | Lantern mouse and coalescipede (Shaded), jetfish (Shoreline), rain deer (Farm), centiwing (Sky) |

## 3. Length, and where people stop
| Measure | Value |
|---|---|
| Main story | [20.5 h; 35 h with extras; 70 h for everything](https://www.gog.com/en/game/rain_world), so about 29 rooms per hour (corrected from 30 and 65.5). The makers: [40 to 60 hours](https://www.youtube.com/watch?v=7wZmOEovSdc) of concentration to reach the end [T] |
| Survivor passage | [23.3% on Steam](https://steamcommunity.com/stats/312520/achievements/); Monk 8.3%, Friend 3.5% |
| Finished it ("Ascension") | [10% on Epic](https://store.epicgames.com/achievements/rain-world-4c860c?lang=en-US), [11% on completionist.me](https://completionist.me/steam/app/312520), [25% on Xbox](https://www.exophase.com/game/rain-world-xbox/achievements/), [43% among achievement hunters](https://steamhunters.com/apps/312520/achievements) |

- **The wall named most in the threads we found is Drainage as a second region**: new players [drop in from the start area, struggle to get back, and stop](https://steamcommunity.com/app/312520/discussions/0/3361398061431585966/). That is anecdote, but the shape is clear: a one-way fall into a new skill (swimming) with no easy retreat.
- At launch ([Metacritic 66 on PC](https://en.wikipedia.org/wiki/Rain_World); a cult hit later) critics blamed [re-crossing the same rooms after each death, thin checkpoints, clumsy throwing, and karma gates that waste time](https://en.wikipedia.org/wiki/Rain_World). They praised the animals and the place.
- **Luck decided who stayed.** Playtesting a week before release, the makers saw people [warm or cool to the game by what the animals happened to do](https://en.wikipedia.org/wiki/Rain_World). In one test of the first room you might meet [30 lizards squabbling, or none at all, because a vulture had been](https://www.youtube.com/watch?v=7wZmOEovSdc) [T].
- **What the people who stayed describe is learning.** Critics who warmed to it treated each new animal [as a puzzle, with rules nobody tells you](https://en.wikipedia.org/wiki/Rain_World): a mouse as a lamp, a spear as a ladder, one enemy led into another. The makers call it [levelling up by knowing](https://www.youtube.com/watch?v=7wZmOEovSdc) [T]: the animals get no weaker and you get no stronger.

## 4. The creatures
### One body, nine lizards
| Lizard | Placed [C] | Starts in [C] | What changed from the base |
|---|---|---|---|
| Green | 28 | SU HI GW LF SB | Slow tank, [cannot climb at all](https://rainworld.miraheze.org/wiki/Green_Lizard) |
| Pink | 28 | SU HI CC GW SH | The standard: climbs poles, chases |
| Blue | 24 | HI CC SI LF UW SB | Smallest; walls and ceilings; [short tongue (140)](https://rainworld.miraheze.org/wiki/Lizards) |
| White | 23 | HI CC SI SL UW | [Long tongue (440)](https://rainworld.miraheze.org/wiki/Lizards); camouflaged, sits still [R] |
| Yellow | 25 | SI LF UW | [Hunts in a telepathic pack](https://rainworld.miraheze.org/wiki/Lizards) |
| Black | 23 | SH SB | [Vision 0](https://rainworld.miraheze.org/wiki/Lizards); hunts by ear [R] |
| Salamander | 17 | DS SL SB | The swimmer |
| Cyan | 0 (43 for Hunter) | lineage only | [Energy leaps](https://rainworld.miraheze.org/wiki/Lizards) |
| Red | 0 (3 for Hunter) | lineage only | [Toughest (3) and farthest-sighted (2300)](https://rainworld.miraheze.org/wiki/Lizards) |

- Lizards are **a quarter of all placed animals** (168 of 652) [C]. Head colour is the label: you learn a colour once and read it across a dark room. Joar: "just some small differences in speed, size etc drastically change the personalities you project on these boxes", and once inheritance worked, another breed was "like a day to add". [D]

### Everyone else
About **44 creatures on roughly 25 bodies**, and 28 of them come from just 9 bodies (counted by us, colours and sizes included). "Eats / fears" is partial.

| Creature | Niche | Eats / fears | Senses and movement | Why it is remembered |
|---|---|---|---|---|
| Batfly | Base prey, swarms | Feared by none | Flits from swarm rooms | [Main food; also thrown to distract plants and win friends](https://rainworld.miraheze.org/wiki/Batfly) |
| Squidcada (SU GW SI LF) | Rival grazer | [Batflies, leeches, tiny centipedes](https://rainworld.miraheze.org/wiki/Squidcada) / vultures | Flies, tires, rests | [Hold one to jump further; it remembers kindness](https://rainworld.miraheze.org/wiki/Squidcada) |
| Noodlefly (SU SI LF) | Parent and young | / lizards | Adult stabs, then is [stuck in the wall 3-4 s](https://rainworld.miraheze.org/wiki/Noodlefly) | Hurt the infant and the adult [stays angry all cycle](https://rainworld.miraheze.org/wiki/Noodlefly) |
| Lantern mouse (SH) | Living lamp | / [every large spider wants it first](https://rainworld.miraheze.org/wiki/Big_Spider) | Hangs to [recharge its glow](https://rainworld.miraheze.org/wiki/Lantern_Mouse) | The torch squeaks, weighs you down and attracts spiders |
| Vulture, king vulture (6 regions) | Sky apex | [Lizards, scavengers](https://rainworld.miraheze.org/wiki/Vulture) / almost nothing | Tracks you between rooms; [cannot enter pipes, so blocks them](https://rainworld.miraheze.org/wiki/Vulture) | Knock off its mask and it [hunts you for it, across cycles](https://rainworld.miraheze.org/wiki/Vulture) |
| Miros bird (SH SB) | Ground-running raid | [Big spiders, you](https://rainworld.miraheze.org/wiki/Miros_Bird) / rot, red centipedes | [Deaf, superb sight, groups of 3-5, long flat rooms, soon bored](https://rainworld.miraheze.org/wiki/Miros_Bird) | Scissor beaks in the dark. [They wait off-map until there is a gang](https://github.com/candlesign/Rain-World-Devlog) [D] |
| Leviathan (SL SB) | Water apex | [Anything it closes on](https://rainworld.miraheze.org/wiki/Leviathan) | Sees all round; [hunts a room for a time, then leaves](https://rainworld.miraheze.org/wiki/Leviathan) | Only three are placed [C]. The time limit makes the monster fair |
| Jetfish (SL) | Mount | [Batflies, leeches, squidcadas](https://rainworld.miraheze.org/wiki/Jetfish) / leviathan | Fast swimmer | [A lift through water that also keeps leeches off](https://rainworld.miraheze.org/wiki/Jetfish) |
| Snail, leeches (DS GW HI SL) | Water swarm and its foil | Leech: anything swimming / snail | Drift to disturbance [R] | [A rare pair with custom code between them](https://github.com/candlesign/Rain-World-Devlog) [D] |
| Rain deer (LF) | Neutral giant | [Spore puffs](https://rainworld.miraheze.org/wiki/Rain_Deer) | Stilts over [worm grass that eats all that falls in](https://rainworld.miraheze.org/wiki/Worm_Grass); sits to feed | [The ferry. Its paths can strand you](https://rainworld.miraheze.org/wiki/Rain_Deer) |
| Centipedes, 4 kinds | Armoured hunter | [Shock kills lighter bodies, stuns heavier](https://rainworld.miraheze.org/wiki/Centiwing) | Wall-crawler; one flies; red is a boss | One rule (weight) covers every meeting |
| Spiders, 3 kinds (SH SB GW CC) | Dark swarm and pouncer | Lantern mice first / [light, more so in darker rooms](https://rainworld.miraheze.org/wiki/Big_Spider) | Coalescipedes clump into one mass [R] | Your lamp is both shield and lure |
| Dropwig (CC UW SB) | Ceiling trap | Whatever walks under | Hangs still | [Leaves fruit or a spear below itself as bait](https://rainworld.miraheze.org/wiki/Trivia) |
| Daddy, brother long legs (GW UW SS) | Rot, the illness made flesh | [Nearly everything](https://rainworld.miraheze.org/wiki/Daddy_Long_Legs) | [Blind; hears and feels; lingers minutes at a sound; bombs deafen it](https://rainworld.miraheze.org/wiki/Daddy_Long_Legs) | Making grapple worms quieter ["completely affected how the sound-hunting Daddies behaved"](https://github.com/candlesign/Rain-World-Devlog) [D] |
| Scavenger (9 regions) | Peer society | Trades, raids / vultures, rot | Uses your weapons, in groups | See below |
| Garbage worm (GW) | Weird neighbour | [Steals spears](https://tvtropes.org/pmwiki/pmwiki.php/Characters/RainWorldCreatures) | Rooted in junk | "It doesn't want anything from you, it just wants to live its own weird life in peace" (Joar) [D] |
| Pole plant, monster kelp (8 regions each) | Terrain that bites | [Drags prey to its den](https://rainworld.miraheze.org/wiki/Monster_Kelp) | Looks like [a pole you wanted to climb](https://rainworld.miraheze.org/wiki/Pole_Plant) | Makes every ordinary pole a question |
| Eggbug, hazer, vulture grub, grapple worm | Utility prey | / lizards | Small, held in hand | Dropped eggs, ink cloud, summoned vulture, living grapple [R] |

### Scavengers: people, not vendors
- [Reputation runs -100 to 100 and moves at most 50 per cycle. No witnesses, no penalty](https://rainworld.miraheze.org/wiki/Scavenger). More onlookers multiply the effect [D]. [A toll costs goods worth 10; one pearl is enough. At 50 standing you may pass unpaid, at 90 you may take from their treasury](https://rainworld.miraheze.org/wiki/Scavenger).
- Both ends pay out: hated, you get a **kill squad** that tracks you region-wide; loved, a **chill squad** walks with you and fights for you [D].

## 5. Plants and objects are species too
| Thing | Ecology | Use |
|---|---|---|
| Blue fruit | [1 pip, regrows in 2-3 cycles, can be stockpiled](https://rainworld.miraheze.org/wiki/Blue_Fruit) | Food, and bait for jetfish |
| Popcorn plant | [Endless for one cycle, then bare for 7-10](https://rainworld.miraheze.org/wiki/Popcorn_Plant) | A feast you plan a trip around; needs a spear [R] |
| Spore puff | Grows indoors in Farm Arrays | [Calls and seats a rain deer](https://rainworld.miraheze.org/wiki/Spore_Puff) |
| Flashbang, cherrybomb | Hang like fruit in dark places [R] | [Blinds miros birds up to 10 s](https://rainworld.miraheze.org/wiki/Miros_Bird); [deafens the rot](https://rainworld.miraheze.org/wiki/Daddy_Long_Legs) |
| Vulture mask | Taken from a vulture | [Pays a toll (king's)](https://rainworld.miraheze.org/wiki/Scavenger); frightens lizards [R] |
| Bubble weed, mushroom, lantern, karma flower | Water, caves, scavenger goods, your last grave | Breath, slowed time, light, safety net [R] |

Every item is the key to one animal. Food also regrows at different speeds, so routes go fallow and the player starts to migrate.

## 6. Dens and lineages: the world answers back
| Rule | Detail |
|---|---|
| Lineage | [A den is a chain. When *you* kill its owner, a dice roll may replace it for good with the next in line](https://rainworld.miraheze.org/wiki/Lineage_System) |
| Refill | [An emptied den has a 1 in 3 chance per cycle. If something else did the killing, it refills next cycle](https://rainworld.miraheze.org/wiki/Lineage_System) |
| Scale [C] | 89 of 543 dens (16%) are lineages. **41 of the 89 end in a red lizard**, 12 in monster kelp, 9 in a spitter spider |
| Examples [C] | Garbage Wastes: green, 0.2 → yellow, 0.5 → red. Outskirts: empty, 0.3 → eggbug, so new animals can simply move in |
| By character [C] | Monk has 21% fewer lizards. Hunter swaps early colours for 43 cyans |
| Why | "More like an abstraction for how someone leaving a wake of death would over time be recognized for it, combined with a more game-y dynamic difficulty mechanic" (Joar, on reputation) [D] |

## 7. Story through place
- **Iterators** are regions. You cross Five Pebbles' shadow, climb his outside, walk his insides, then meet him. Looks to the Moon lies ruined on the Shoreline, so his crime is a place you have already swum through. [R]
- **Echoes** ask you to know a room: [most need a first visit, then a return with enough karma. Each raises your cap, and four can replace the trip to Five Pebbles](https://rainworld.miraheze.org/wiki/Echo).
- **Pearls** are litter to you, money to scavengers and memories to Moon, who reads them. One object, three meanings. [R] **Hunter** [counts cycles down from about 20](https://steamcommunity.com/sharedfiles/filedetails/?id=2649891074): the same map becomes a race.
- **The overseer** is a creature, not a marker. It [points at food, shelters, dangers and the way to Five Pebbles](https://rainworld.miraheze.org/wiki/Overseer), helps [less over time](https://en.wikipedia.org/wiki/Rain_World), and [abandons you if you eat Moon's neurons, until you bring some back](https://rainworld.miraheze.org/wiki/Overseer). Guidance with an opinion.
- **Music.** The game has [160 tracks, with 8 to 12 layered in a chase](https://en.wikipedia.org/wiki/Rain_World). Region threat music is [an ordered stack: it starts above 5% threat, and at 60% threat about 60% of layers play](https://rainworld.miraheze.org/wiki/Threat). It follows the animals' real intentions, so [a predator that wanders off lets the tension drop](https://www.lacedrecords.com/blogs/blog/rain-world-audio-design-stories-part-1-maze-runner). Drainage, Shaded Citadel and The Exterior [have none](https://rainworld.miraheze.org/wiki/Threat): silence is a regional choice.

## 8. Simulate, but only what can be felt
| Decision | In their words, or the number |
|---|---|
| Design question | How can this creature [find food, move around and get home before night](https://www.vice.com/en/article/rain-world-is-like-stalker-but-a-platformer-and-youre-a-rodent/), not how can it be an obstacle |
| **No real food web** | A proper simulation "would just not be possible to keep it stable, and the effort would be humongous with really no payout in terms of player experience" (Joar, Feb 2015) [D] |
| Three resolutions | On screen: full. Rest of region: rooms and dice, "4% risk of eating per tick while they occupy the same node". Other regions: catch up on arrival [D] |
| What off-screen life is for | "I want you to be able to follow a creature and see it go about its day." Knowing a far-off lizard is simulated "is less important than the actual game experience" [D] |
| Relations | One line each way. Vulture eats squidcada 0.1; squidcada fears vulture 0.7. Growth is n², "sort of acceptable if it's only two lines of code" [D] |
| No species-specific fleeing | Fleeing a green lizard makes floors costly, so prey climbs. Fleeing a vulture makes narrow places cheap [D] |
| Steering | "Room attractiveness" per species, to "fix problem areas, shape the player experience / difficulty curve" and set up "soft" set-pieces (James) [D] |
| Pacing it | A curve for "the first couple of regions", then "an impossible task" ([T](https://www.youtube.com/watch?v=7wZmOEovSdc)). Exceptions were hard-coded, with spares in case one slipped through. In the same breath they say the missing curve is what makes it interesting: when you get past something, it was your own wit and not a trail left for you |
| The worms that were eaten | Rooms needed a grapple worm to cross. It flops, flopping makes a noise, and the rot hunts by noise. By the time you came there was no worm ([T](https://www.youtube.com/watch?v=7wZmOEovSdc)) |
| Who sees it | Depth that isn't visible might as well not exist "to 98% of the players" ([T](https://www.youtube.com/watch?v=7wZmOEovSdc)) |
| Too clever, too stupid | An animal too stupid can't be fooled in a way that satisfies: it has to have an idea of where you are for you to spoil ([T](https://www.youtube.com/watch?v=7wZmOEovSdc)) |
| Where feeling comes from | Cause and effect you can see. A lizard that misses and scrabbles looks *frustrated*, though nothing of the kind is modelled. Simple bodies, looks laid on top; fake it before you simulate it ([T](https://www.youtube.com/watch?v=sVntwsrjNe4)) |
| The danger | Creatures going anywhere "can be both the main strength of the game if handled well, and completely destroy all your well-laid plans if not" (James). Their fix: side paths round bottlenecks, and barring some species from shortcuts [D] |

**How two people made this many species** [D]: (1) creature templates inherit, so a child lists only what differs; (2) one pathfinder and tracker serve all, terrain is a ladder (floor, vertical corridor, pole, wall, ceiling) and each species is given a rung; (3) bodies are a few physics chunks with drawn-on limbs, so no walk cycles, and bites, drags and falls come free; (4) the animal's ID seeds its looks and temper, so each deer grows its own antlers; (5) behaviour modules (prey, threat, den, noise, item) are switched on and weighted per species.

## 9. Real biology worth borrowing for a loom world
| Animal | What it does | In Underloom |
|---|---|---|
| [Caddisfly larvae](https://uwm.edu/field-station/bug-of-the-week/caddisfly-revisited/), [bagworm moths](https://en.wikipedia.org/wiki/Bagworm_moth) | Glue a case from local stones, sand or twigs; the case names the species. Bagworm females never leave theirs, males fly | One worm body, a different case per region: beads, pins, buttons, splinters. Worm and moth are two halves of one life |
| [Clothes moths](https://en.wikipedia.org/wiki/Tineola_bisselliella) | Larvae eat wool, shun light and live in silk tubes; adults cannot eat | The base grazer. It un-makes the world, and light herds it |
| [Fungus gnat glow-worms](https://en.wikipedia.org/wiki/Arachnocampa) | Hang up to 70 sticky threads 30-40 cm long under a false starry sky; need still air; eat each other when hungry | A cave of "stars". A draught tangles the snares and opens the way |
| [Bolas spiders](https://en.wikipedia.org/wiki/Bolas_spider) | Fake a moth's scent, then swing one sticky drop | A fisher whose lure is a sound: it rings like a shelter bell |
| [Lacewing larvae](https://en.wikipedia.org/wiki/Chrysopidae) | Wear their victims' empty skins to pass as harmless; eggs stand on stalks | Something wearing Nib felt, grazing among Nibs, slightly too long |
| [Ant-nest guests](https://en.wikipedia.org/wiki/Myrmecophily) | Beetles, mites and caterpillars live inside by smell, song and bribes | Smell or ring right and Beadles let you pass |
| [Whale falls](https://en.wikipedia.org/wiki/Whale_fall) | Scavengers for months, colonists for years, then bacteria-fed life for 50 years or more | A dead Heddle is a region that changes over the game |
| [Sociable weavers](https://en.wikipedia.org/wiki/Sociable_weaver) | Nests for over 100 pairs, shared with finches, lovebirds, skinks and falcons that sometimes eat the chicks; snakes raid every chamber | A thatched city where predator and prey lodge together, uneasily |
| [Bogong moths](https://en.wikipedia.org/wiki/Bogong_moth) | Fly up to 965 km to cool caves and pack 17,000 to the square metre; possums depend on them | A migration that fills a dead region for a few Beats, with hunters behind it |
| [Cave tetra](https://en.wikipedia.org/wiki/Mexican_tetra) | The same species as its surface kin, about 30 cave populations, eyeless, feels pressure | Pale, blind variants of known animals. Your stillness is your cover |
| Silkmoths, cicadas, tiger moths, book lice [R] | Farmed silkmoths cannot live without keepers; cicadas all emerge at once and glut the hunters; tiger moths click to jam bats; book lice graze mould on paper | A farmed animal whose farmers are gone; a safe hour when everything is fed; prey that blinds the Lens; fauna for the archive |

## 10. What Underloom should copy, change and avoid
1. (Numbers in this section are [E] unless marked.) **Copy the density, not the size.** 10 regions of 12-16 rooms, 18-28 individual animals per region plus one swarm. That is 1.5-2 per room, just above Rain World's 0.7-1.7 because our rooms are larger. Den 40-50% of rooms and leave the rest quiet. Never den more than 6 in one room.
2. **About 8 species per region, from 24 in all:** 7 postcard species found in one region only, 8 shared by 2-3 neighbouring regions, 7 widespread (5-6 regions) and 2 almost everywhere. That averages 8.3 per region. Rain World's species average 4 regions each [C]. (The plan has settled on twelve regions and its own roster; [world.md](../world.md) §5 is what counts.)
3. **Nine bodies, about 24 species.** A plan, not a roster. Build the relation table and inheritance first, then the crawler variants (they test everything), case-worm, rooted things, swarm and swimmer:

| Body | Status | Variants | Vary by |
|---|---|---|---|
| Shuttlejaw crawler | have it | 5 | terrain rung, sense, pack or solitary, bite or line; this is our lizard |
| Nib hopper | have it | 3 | herd size, coat, warning or glow |
| Snips flier | have it | 3 | what it steals or cuts; one tows you |
| Heddle strider | have it | 2 | rideable grazer; blind drowned one |
| Beadle biped | have it | 2 | what it enforces |
| Case-worm (segment chain) | new | 3 | case material; adult moth form |
| Swimmer | new | 2 | mount; apex |
| Rooted thing (snare, false pole, carpet) | new | 3 | disguise and trigger |
| Mote swarm (instanced) | new | 1-2 | food; hazard |

4. **Spend on what shows.** Before giving an animal another thought, give it a way to show the one it has: head, ears, a wrong step, a look back.
5. **A variant must change the player's plan**, not the hit points. Each needs a new sense, terrain rung or relation, and a colour or outline you can name at 20 m in fog.
6. **Every region's web needs seven roles:** something that grows, a grazer, a swarm, a hunter, an ambusher, a cleaner-up, and a big neutral that ignores you. One animal may hold two roles.
7. **Every species needs four relations:** eats, fears, tolerates or needs, and competes. At least one must be with something other than the hero, and each must be visible within five minutes of watching. If one can't be staged, cut the species.
8. **Fake the food web, as they did.** No populations that crash or boom. Hunger drives behaviour; dens refill at 1 in 3 per Beat (their figure is [W], so choose ours by playing); numbers are clamped per region.
   - **An animal a room depends on is kept safe until you've crossed once.** This is the worms' lesson, and the plan now has it (`kept`).
   - **Place the animals of the first two regions by hand**, and see that they are there. Luck is for later.
9. **Give roaming a budget.** Small animals: 1-2 rooms from the den. Hunters: 3-5 rooms, a third of the region. One apex: 60-80% of it, always with a tell before it enters and a hunt timer of 60-90 s, like the leviathan [W]. Set room attractiveness by hand, and give every apex route a bypass.
10. **Lineage for a minority of dens (15-20%).** Killing by the hero can bring something worse; feeding or sparing can bring something kinder. Rain World mostly escalates. Ours should go both ways, and Quillon should notice.
11. **Price gates by direction** (theirs is [W] and partly our inference, but it is good sense anyway). Onward costs a skill or tool; home is cheap. Show at least one gate per region well before it can be opened. **Never put a one-way drop before hour four**, and always leave a visible way back.
12. **One item opens one animal.** Each plant or notion has a creature it calls, calms, blinds or feeds. Vary regrowth (2 Beats, 8 Beats) so routes rotate.
13. **Reputation needs witnesses.** Track it per people and per species, cap the change per Beat, and pay at both extremes: a hunting party or an escort.
14. **Let threat drive the music.** Four to six bell and thread layers per region, set by real pursuit. Give two regions no threat music at all.
15. **The guide is an animal** with a stake in the story. It points, fades after region three, and leaves if you do something it can't forgive.
16. **Avoid what made people quit.** No long re-crossing after death (wake within 3 rooms), no waiting to raise a gate number, and no second region that needs a skill the first did not teach. Aim for 40% or more finishing, against Rain World's 10-25%.

## Gaps and honesty
- **Read this time:** both talks as transcripts, [Wikipedia](https://en.wikipedia.org/wiki/Rain_World) in full, the GOG page and the Steam achievement page.
- **Left alone on purpose:** the wiki, which doesn't let our reader in. Reddit, for the same reason.
- **Still search extracts only:** the Steam threads (so the Drainage wall in §3 is one thread's word), Vice, TV Tropes, Epic, Xbox and other achievement sites, Laced Records.
- **Not found:** prices for GW → HI, GW → SL and the Five Pebbles gates (The Exterior's side is 1); any survey of where players quit by region. The map export may miss a few spawns, and we merged its inconsistent names by hand. Predator and prey totals use our own sorting. Wiki extracts garbled the lizard ability columns, so camouflage and hearing are marked as recall.
