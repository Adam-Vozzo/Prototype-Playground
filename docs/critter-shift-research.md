# Critter Shift — game design and research

A swipe can grow two species, earn stars and open a new road. Each zone keeps a separate board for each mode. The collection and XP travel with the player.

## Learning through play

The first two matches happen on a practice board. An animated hand traces the swipe. The Spriggle pair earns one star. The Gillip pair earns two stars plus one from a gold badge. In the game, a critter’s XP bar below the board fills as it trains. Tapping a creature opens its entry in **Critters**. Players can keep swiping while a creature evolves.

Each stop has its own [animated scenery](../src/prototypes/critter-shift/zones/README.md). A hand-drawn frame reflects the place, from the wooden pier and lanterns at Dewdrop Dock to the crystal trim at Aurora Peak. Tap the zone name to open the map. **Settings → Arrows** adds optional movement buttons.

Adventure and Challenge each resume their last board. Travelling back to another zone with a stuck board brings a pair together for free. **Make room** on a stuck board keeps the eight largest tiles and any remaining moves. It shows the price before the player commits, then stars fall from the meter. The price is 2% of the zone goal rounded up, capped at the spendable balance. A rescue preserves completed goals.

The winning match launches a burst of stars and a winged medal. After 1.35 seconds, a diagonal flip reveals the next board over 1.16 seconds. One swipe during the celebration can carry into the next board if the result is playable. At the final stop the medal celebrates the completed map for 2.45 seconds, then play continues. The game saves both boards before travel begins.

## 2048 — make each swipe predictable

Gabriele Cirulli’s [movement rules](https://raw.githubusercontent.com/gabrielecirulli/2048/master/js/game_manager.js) resolve pairs from the destination edge. Each tile can merge once per turn. A move that changes the board adds one tile in a [random empty cell](https://raw.githubusercontent.com/gabrielecirulli/2048/master/js/grid.js). Cirulli [describes how hard it was to follow a predecessor without animation](https://www.hey.gg/blog/2048).

Critter Shift keeps the 4×4 geometry. Sliding a row of **2, 2, 4, 4** left produces **4, 8**. The two pairs earn three stars at level 1 before badge bonuses. A blocked swipe spends nothing. The preview below the board shows which critter will join after a successful slide.

Each zone opens with three or four tiles, with a match available in every direction. [The engine](../src/prototypes/critter-shift/engine.ts) gives each arrival a 90% chance of being a 2 and a 10% chance of being a 4. The odds stay the same even after making a 2048. Every higher rank comes from a merge.

[A mathematical analysis of classic 2048](https://jdlm.info/articles/2017/08/05/markov-chain-2048.html) gives a lower bound of about 939 moves **on average** to reach 2048, even without spatial constraints. This helps explain why Critter Shift allows continued play on completed boards. Players can keep chasing the rarest species after filling the star meter.

## Pokémon — make a discovery useful

In [Nintendo’s interview with the developers](https://iwataasks.nintendo.com/interviews/ds/pokemon-black2-white2/0/4/), appearance, abilities and rarity all help explain why players choose different favorites. [Pokémon Legends: Arceus](https://legends.arceus.pokemon.com/en-us/gameplay/) rewards repeated study and separates the collection from the active party. Pokémon GO uses [silhouettes for seen species](https://scopelyexplore.helpshift.com/hc/en/5-pokemon-go/faq/1089-viewing-the-pokedex/) and gives [a selected buddy practical ways to help](https://scopelyexplore.helpshift.com/hc/en/5-pokemon-go/faq/1131-buddy-adventure/).

The collection tracks eleven original species from 2 through 2048. Each has twelve forms. The palette and face stay familiar while its body, stance and proportions change. In Critters, the player can scroll back through every earlier form, compare star rewards per pair and preview the next form. The history uses lifetime XP, so earlier forms are also available to returning players.

Each match grants one XP to the paired species and one to the resulting species. A pair of Gillips trains both Gillip and Cindercub. Ordinary arrivals grant no XP. Tiles above 2048 share Solstice’s forms, so a match that both uses and makes Solstice trains it once.

Rare species need fewer encounters to evolve. Spriggle only trains as a pair, while Gillip trains as both an ingredient and a result. The [growth rules](../src/prototypes/critter-shift/scoring.ts) track lifetime XP. The player sees the XP earned within the current level. For example, Spriggle starts level 2 at 22 lifetime XP with a fresh bar that takes 33 XP to fill.

| Species | Tile | XP to reach level 2 | Level 6 | Level 9 | Level 12 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Spriggle | 2 | 22 | 212 | 457 | 800 |
| Gillip | 4 | 32 | 350 | 760 | 1,330 |
| Cindercub | 8 | 22 | 198 | 425 | 740 |
| Noctuft | 16 | 13 | 114 | 243 | 420 |
| Honeybun | 32 | 8 | 57 | 116 | 196 |
| Peonip | 64 | 5 | 31 | 61 | 100 |
| Glacielle | 128 | 3 | 17 | 33 | 54 |
| Kelpurr | 256 | 2 | 11 | 21 | 34 |
| Pyroplume | 512 | 2 | 8 | 14 | 24 |
| Moondrift | 1,024 | 2 | 6 | 10 | 16 |
| Solstice | 2,048 | 2 | 6 | 9 | 12 |

## Nubby’s Number Factory — let players build a combination

The [developer’s game description](https://store.steampowered.com/app/3191030/Nubbys_Number_Factory/) puts a production quota behind a simple launch. A hit awards the peg’s value and halves it, so there is still value to collect. Beating a target by a wide margin helps future rounds. [The Mancunion’s review and developer comments](https://mancunion.com/games/nubbys-number-factory-review-a-chaotic-twist) explain how shops, item triggers and perks change which targets matter. [Ethan Anderson’s design account](https://gamemaker.io/en/blog/following-the-fun-nubbys-number-factory) credits playtesting for the emphasis on spectacular scores. [PC Gamer’s account](https://www.pcgamer.com/games/roguelike/nubbys-number-factory-is-like-balatro-if-it-were-a-plinko-roguelike-and-instead-of-jokers-had-items-like-squirmy-pedro-and-a-ton-of-feathers/) also describes how automated effects can turn a surprise penalty into an unavoidable loss.

In Critter Shift, a level 1 pair pays half the matched tile’s value, up to 1,024 stars for Solstice. Each evolution triples that reward in all four directions. Every pair uses the levels earned on that swipe, so resolving the rows in a different order cannot change the payout. A Spriggle pair earns one star at level 1, three at level 2 and 177,147 at level 12.

A badge adds its face value for each marked critter that merges. At Snowbell Pass, matching two level 12 Spriggles from the middle squares pays 187,147 stars including both 5,000-star badges. At the first five stops, occupied bonus squares get fresh badges after the slide. At Aurora Peak, badges travel with new arrivals through slides without matches. The next match collects the badges it uses and clears the rest. Tapping the zone symbol shows the last match’s rewards.

## Pacing simulation

The [simulation test](../scripts/test-critter-shift.mjs) runs 60 seeded Adventure journeys. It cycles left, down, right, up from the start of each zone, using **Make room** when stuck. Blocked swipes advance the cycle without spending a move. These results describe that fixed input pattern. They do not measure how children play.

| Stop | Bonus location | Stars per badge | Stars to clear | Challenge moves | Runs within limit out of 60 |
| --- | --- | ---: | ---: | ---: | ---: |
| Dewdrop Dock | Middle two squares of the top row | 1 | 2,500 | 205 | 36 |
| Petal Path | Four corners | 10 | 27,500 | 260 | 29 |
| Raindrop Port | Second column from the left | 50 | 230,000 | 305 | 32 |
| Honeyhill Town | Outer edge except corners | 500 | 1,650,000 | 360 | 41 |
| Snowbell Pass | Middle four squares | 5,000 | 10,000,000 | 400 | 30 |
| Aurora Peak | New arrivals | 50,000 | 62,000,000 | 475 | 45 |

The first evolution came after a median of 45 successful slides. All 60 runs reached their first level 12 critter during Aurora Peak, at a median of 1,841 slides from the start. Every run saw at least six evolutions at each stop. For badge coverage, the simulation totals badged tiles and occupied tiles after each successful slide, then takes the median of the 60 ratios at each stop.

| Stop | Median successful slides | Median evolutions | Median badge coverage |
| --- | ---: | ---: | ---: |
| Dewdrop Dock | 202.5 | 12 | 12.1% |
| Petal Path | 261 | 14 | 23.9% |
| Raindrop Port | 305 | 13 | 26.1% |
| Honeyhill Town | 357 | 15 | 48.4% |
| Snowbell Pass | 400 | 11 | 28.1% |
| Aurora Peak | 464.5 | 14 | 12.7% |

Across 360 boards, the simulation used **Make room** 871 times before reaching a goal. Seven boards became stuck on the winning slide and still allowed travel or rescue. All 60 journeys collected every species by continuing at Aurora Peak.

Run `node --test scripts/test-critter-shift*.mjs` from the repository root to reproduce the measurements. The [journal tests](../scripts/test-critter-shift-journal.mjs) also check that migrating active and parked boards to the longer routes preserves earned forms, unlocked places and completed goals. [Save details](../src/prototypes/critter-shift/README.md#saved-games) explain how stars, moves and XP convert.
