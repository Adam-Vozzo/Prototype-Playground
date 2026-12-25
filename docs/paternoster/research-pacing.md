# Minecraft Dungeons (2020): systems and pacing notes

Purpose: mechanics, numbers and structure for an original 10-minute hiking-themed crawler. No names, lore or art carry over.

## How to read the labels
- **[S] sourced**: stated by the linked page. Direct page access was blocked by this session's network settings (minecraft.wiki, fandom, minecraft.net, speedrun.com), so every [S] was read as a search-engine extract of the page, not the full page. Treat wiki numbers as community data. Where one extract pooled several pages, the link given is the most likely page, so check it before quoting.
- **[I] inferred**: arithmetic or reasoning from [S] items. Working shown.
- **[G] guess**: a design starting point with no source. Tune by hand.
- "MCD2" = Minecraft Dungeons II (Sept 2026). Search results mix the two games; anything from MCD2 is labelled.

---

## 1. Moment-to-moment combat

### Melee
| Weapon | Combo | Per-hit base damage | Per-hit duration | Notes | Source |
|---|---|---|---|---|---|
| Sword | 3 | 50 / 50 / 80 | 0.40 / 0.40 / 0.242 s | Third is a thrust, 1.6x damage | [S] https://minecraft.wiki/w/Dungeons:Sword |
| Glaive | 3 | 75 / 75 / 110 | 0.5 / 0.6 / 1.0 s | Third has knockback 1, 80 degree area | [S] https://minecraft.wiki/w/Dungeons:Glaive |
| Mace | 3 | n/a | 0.44 / 0.44 / 0.77 s | Slow finisher | [S] https://minecraft.wiki/w/Dungeons:Mace |
| Katana | 3 | n/a | 0.48 / 0.48 / 0.6 s | Sped up 20% in 1.16.2.0 | [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Katana |
| Daggers | 6 (table shows 7) | 25 ... 35, 45 | 0.125 s early, 0.7 s last | Fast flurry, long last hit | [S] https://minecraft.wiki/w/Dungeons:Daggers |
| Gauntlets | 7 | 25 x4 ... 45 | 0.125 s ... 0.7 s | Final knockback 0.2 | [S] https://minecraft.wiki/w/Dungeons:Gauntlets |
| Great hammer | 1 | 100 | 0.7 s | Area slam | [S] https://minecraft.wiki/w/Dungeons:Great_Hammer |
| Axe | 3 | n/a | speed rating 2.1 | Two swings then a spin | [S] https://minecraft.wiki/w/Dungeons:Axe |

- Sword combo = 1.04 s for 180 base damage, about 2.9 hits/s [I, 3 / 1.042].
- Pattern: hits 1-2 (or 1-6) are quick and equal, the last is 1.5-1.8x damage and usually slower. The long tail is the commitment and the gap where enemies answer. [I]
- Weapon identity is mostly rhythm and swing shape, not stats: 0.125 s jabs, 0.4 s swings, 0.7 s slams. [I]
- Early common enemies die in one slash [S] https://techraptor.net/gaming/reviews/minecraft-dungeons-review . The numbers agree, see section 2.
- Feedback carries it: "simple but satisfying", even weak attacks feel rewarding because of the amount of feedback [S] https://attackofthefanboy.com/reviews/minecraft-dungeons-review/ ; "weighty" weapons and knocking enemies into hazards singled out [S] https://windowscentral.com/minecraft-dungeons-review

### Targeting
- No published soft-lock radius or angle found. On PC, move and attack share a click; players complained that it auto-locks onto enemies in the middle of a horde, and asked for separate move-only and attack-only keys. Shift = stand and attack. [S] https://steamcommunity.com/app/1672970/discussions/0/689746766007907386/ , https://steamcommunity.com/app/1672970/discussions/0/3198116134619110474/
- Lesson: separate move and attack; aim-assist by stick or mouse direction, never by dragging the body into a crowd. [I]

### Ranged
- Base bow starts with 80 arrows; a bundle from an enemy or normal chest gives half (40); a supply chest gives a full 80. Ammo was raised 50% in 1.4.3.0, which suggests launch was too stingy [I]. Resets at camp. [S] https://minecraft.wiki/w/Dungeons:Bow , https://minecraft.wiki/w/Dungeons:Quiver
- Bubble/Gloopy bow: 0.35 s charge for 2.5x damage, 2.2 uncharged shots/s [S] https://minecraft.wiki/w/Dungeons:Gloopy_Bow . Power Bow: charge multiplier 3, 26 ammo [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Power_Bow
- Economy: ranged is a spender refilled by killing. [I]

### Dodge
- Roll cooldown about 3 s, with reduced movement speed until it ends [S] https://minecraft.wiki/w/Dungeons:Combat_Roll
- No invulnerability on the base roll; only some armours grant it (cut from 1.1 s to 0.3 s in 1.7.2.0) [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:1.7.2.0
- Heavy armour +100% roll cooldown; an enchant cuts it 15/30/45% [S] https://minecraftdungeons.wiki.fextralife.com/Acrobat
- Roll distance: not found.
- MCD2 added a jump, and critics call it the change that most improved fights [S, MCD2; from a pooled extract, the individual review was not identified; round-up: https://www.windowscentral.com/gaming/minecraft/minecraft-dungeons-2-review-round-up ]

### Healing
- Potion heals about 75% at once. Cooldown 45 s per minecraft.wiki, 30 s per an older Fandom page; unresolved. Two armours cut it 40%. [S] https://minecraft.wiki/w/Dungeons:Health_Potion , https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Health_Potion
- An enchant removes 1/2/3 s of cooldown per kill [S] https://minecraft.wiki/w/Dungeons:Refreshment
- Infinite potion on a cooldown means no hoarding and no potion shopping; the cooldown is the tension clock. [I]

### Artifacts (3 active slots)
| Role | Cooldown | Cost | Source |
|---|---|---|---|
| Speed burst | 5 s | none | [S] https://minecraft.wiki/w/Dungeons:Boots_of_Swiftness |
| Attack-speed mushroom | 30 s | none | [S] https://minecraft.wiki/w/Dungeons:Death_Cap_Mushroom |
| Defence amulet | 25 s | none | [S] https://minecraft.wiki/w/Dungeons:Iron_Hide_Amulet |
| Soul burst | 4 s | 40 souls (was 25) | [S] https://minecraft.wiki/w/Dungeons:Harvester |
| Soul heal | 5 s | 50 souls (was 20) | [S] https://minecraft.wiki/w/Dungeons:Soul_Healer |
- Meter holds 300; souls come from kills only while a soul item is equipped [S] https://minecraft.wiki/w/Dungeons:Soul
- Two families: long-cooldown/free and short-cooldown/kill-fuelled. The second stalls on bosses, which a reviewer flagged as clunky [S] https://windowscentral.com/minecraft-dungeons-review . Fix: bosses must drip fuel. [I]

### Player health and failure
- 100 base health, raised by armour [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Health . Armour adds 0-3 at power 1 and about 4,088-4,259 at power 100 [S] https://minecraft.wiki/w/Dungeons:Champion's_Armor
- Three lives per mission; unlimited in tutorial and camp; out of lives returns you to camp [S] https://minecraft.wiki/w/Dungeons:Utility_Bar
- Level-up refills health [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Level_and_experience

Player hits-to-die on the easiest setting [I: code attack x 0.12 against 100 HP]:
baby 30 -> 28 hits; zombie 70 -> 12; axe grunt 75 -> 12; royal guard 90 -> 10; enderman 125 -> 7; creeper 300 -> 3.
So one exploder is worth about four normal hits. That is the roster's main lesson in positioning.

---

## 2. Enemy roster as roles

Code health/attack are before multipliers; the easiest setting applies 9.6% health and 12% damage [S] https://minecraft.wiki/w/Dungeons:Enderman . Sword damage at power 1 is 10-11 / 10-11 / 16-17, and 828-1324 at power 100 [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Sword . Golem health runs 480 at power 1 to 133,248 at power 103 [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Redstone_Golem .

Hits to kill with an unenchanted sword at matching power [I]:

| Role | Example | Code HP | Code attack | Power 1 | Power 60 | Power 100 | Source for HP |
|---|---|---|---|---|---|---|---|
| Fodder | zombie | 55 | 70 | 1 | 1 | 2 | https://minecraft.wiki/w/Dungeons:Zombie |
| Swarm | spider | 50 | 25 | 1 | 1 | 2 | https://minecraft.wiki/w/Dungeons:Spider |
| Fast swarm | baby zombie | 85 | 30 | 1 | 2 | 3 | https://minecraft.wiki/w/Dungeons:Baby_Zombie |
| Ranged | skeleton | 60 | ? | 1 | 2 | 2 | https://minecraft.wiki/w/Dungeons:Skeleton |
| Exploder | creeper | 100 | 300 | 1 | 2 | 3 | https://minecraft.wiki/w/Dungeons:Creeper |
| Charger | vindicator | 110 | 75 | 2 | 2 | 3 | https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Vindicator |
| Shield + reach | vanguard | 120 + shield | 25 | 2 | 3 | 3 | https://minecraft.wiki/w/Dungeons:Vanguard |
| Area denial | wraith | 300 | ? | 3 | 5 | 7 | https://minecraft.wiki/w/Dungeons:Wraith |
| Spawner | mob spawner | 380 | n/a | 4 | 6 | 9 | https://minecraft.wiki/w/Dungeons:Mob_Spawner |
| Tank | royal guard | 480 + shield | 90 | 5 | 8 | 12 | https://minecraft.wiki/w/Dungeons:Royal_Guard |
| Enchanted fodder | zombie x9 HP | 495 | 70+ | 5 | 8 | 12 | x9: https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Zombie |
| Miniboss | enderman | 2500 | 125 | 21 | 38 | 57 | https://minecraft.wiki/w/Dungeons:Enderman |
| Miniboss | golem | 5000 | ? | 41 | 75 | 114 | above |
| Boss | monstrosity | 12000 | ? | 96 | 180 | 273 | https://minecraft.wiki/w/Dungeons:Redstone_Monstrosity |

Reading it: relative time-to-kill rises about 2.5-3x across the game before enchants, and enchants exist to pull it back. [I]

### Behaviour and telegraphs
- Fodder walks slowly and turns its head to look at you before coming; some sleep until disturbed; zombie strike delay about 0.3 s, reach 2 blocks [S] zombie pages above.
- Charger holds its axe raised while aggressive, retreats after every swing (hit or miss), then charges faster from beyond about 15 blocks. Attack-retreat rhythm thins a crowd without lowering its count. [S] https://minecraft.wiki/w/Dungeons:Vindicator
- Exploder keeps moving after ignition, speeds up, fuse about 1.5 s [S] https://minecraft.wiki/w/Dungeons:Creeper
- Shield users: shield absorbs damage and must break before the body takes any; a ranged shot first is the taught answer [S] https://minecraft.wiki/w/Dungeons:Royal_Guard
- Buffer ("enchanter"): does not attack, links to at most 2 allies, link breaks if they stray or it dies. Linked mobs grow, get about 9x health and double damage or faster attacks [S] https://minecraft.wiki/w/Dungeons:Enchanter , https://game8.co/games/Minecraft-Dungeons/archives/287152
- Boss version of the buffer: up to 5 mobs within about 11 blocks; they take a third of the damage, deal 1.75x and move 2x [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Arch-Illager
- Summoner flees when you close in, then summons; stops at about 7 or more nearby [S] https://minecraft.wiki/w/Dungeons:Necromancer
- Waller raises pillars that last 6 s; cooldowns about 3 s wall, 5-6 s bomb; explosive pillars look different (black) [S] https://minecraft.wiki/w/Dungeons:Geomancer , https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Geomancer
- Golem miniboss: hunches, glows, stands still, scatters 14 mines about every 10 s. The wind-up doubles as the player's damage window. [S] redstone golem page above
- Elite modifiers: double damage, deflect projectiles, quick, 50% less damage taken, heals allies, regeneration after 10 s unhurt, poison cloud, thorns, chilling, burning, leeching, gravity [S] https://minecraft.wiki/w/Dungeons:Enchanted , https://minecraft.wiki/w/Dungeons:Regeneration . Elites are larger and glow [S] https://minecraft.wiki/w/Dungeons:Gilded_Gear
- Kill order guides teach: buffer and waller first [S] https://www.gamesradar.com/minecraft-dungeons-tips

### Group size and mixes
- No published group sizes, density or kills per mission found. Level files carry `mob-groups`, `mob-groups[].types`, `default-mobs.density` and `challenges`, so mixes are authored lists with a density dial, not free random [S] https://github.com/Pyyra09/mcd_difficulty , https://github.com/Dokucraft/Dungeons-Level-Format
- Each room is given suitable mobs by designers [S] https://www.minecraft.net/en-us/article/the-road-dungeons
- Anchors: summoner cap about 7; buffer 2 links; an achievement needs 10 killed by one TNT, so packs of 10+ occur [S] https://www.windowscentral.com/minecraft-dungeons-guide-list-achievements
- Working model: base layer of fodder (60-70% of heads), one or two threats that make you move, at most one force multiplier. [I]

---

## 3. Level pacing

### Length
- About 30 min per mission [S] https://game8.co/games/Minecraft-Dungeons/archives/289528 ; perhaps 20 min [S] https://techcrunch.com/2020/05/22/minecraft-dungeons-has-charm-and-potential-but-needs-lot-more-time-in-the-furnace
- Story 4-5 h [S] https://www.techradar.com/reviews/minecraft-dungeons ; 5 h story, 8 h with secret missions (Game8, above); 8 h on Default [S] https://twinfinite.net/guides/how-long-minecraft-dungeons-how-many-levels/ . Nine missions in 5 h = 33 min each including camp [I].
- Speedruns: first real mission 48.5 s; desert canyon 1:56 [S] https://www.speedrun.com/mcd/levels . Any% (seven levels) about 19-30 min [S] https://www.speedrun.com/mcd . So geography is tiny; the 20-30 min is fighting, looting and wandering, and nothing on the path is truly blocked except set gates. [I]
- Farm runs of a boss level about 2 min [S] https://gameranx.com/features/id/199659/article/minecraft-dungeons-the-best-way-to-farm-for-unique-loot-farming-guide/

### Structure of a mission (first woodland mission as the worked example)
Free one captive, find the caravan, free five captives, find the exit, escape [S] https://minecraft.wiki/w/Minecraft_Wiki:Style_guide/Dungeons_articles . Two supply chests: one before the cave, one at the caravan. One always-present locked side dungeon (puzzle door, scroll, then an ambush as you take it); others by chance; an ambush-then-reward room full of breakables. [S] https://minecraft.wiki/w/Dungeons:Creeper_Woods , https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Creeper_Woods
- Another mission: supply chests before the drawbridge, after it, and in the ship [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Pumpkin_Pastures . Supplies bracket set pieces. [I]
- Approximate beats per 20-30 min mission: 12-18, i.e. one beat per 90-120 s: 5-8 roaming fights, 1-3 lock-ins, 1 objective chain, 2-4 side paths, 0-1 boss. [I, from the mission lists; not measured]

### Lock-ins
Arena battles use only that mission's mobs, start with several weak ones, waves strengthen until the end or a boss appears [S] https://minecraft.wiki/w/Dungeons:Arena_Battle . Some lock treasure behind gates that drop when you win [S] https://minecraft.wiki/w/Dungeons:Gold_Room . Wave counts not published.

### Objectives
Free captives, light beacons, survive ambush, beat a boss, carry a key creature to a gate [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Objective
Key creature: sleeps until approached, runs, hit it to strap it to your back; if you are hurt it escapes and heads home; picking it up usually spawns enemies [S] https://minecraft.wiki/w/Dungeons:Key_Golem . The best single beat in the game: the same fight with one new rule. [I]

### Procedural plus handmade
- Generated room by room from a pool of handmade rooms, not block by block. Designers set how many rooms a level has and which types. Fixed landmark rooms always appear, may have about four variants, and arrive after a set number of random rooms (their example: five). One level always runs outdoors first, then groups inside in a fixed order with random contents. [S] https://www.minecraft.net/en-us/article/the-road-dungeons , https://www.windowscentral.com/minecraft-dungeons-level-designers-talk-about-creating-procedurally-generated-world
- Data calls these `stretches` [S] Pyyra09 repo above. Recipe: fixed macro order, shuffled middle, fixed landmarks. [I]

### Signposting
Always-on waypoint to the objective; everything off it is optional loot. Holding the map stops you and shows how many secrets spawned. Keys and gates are colour matched and never used for secrets. [S] https://www.pcgamer.com/minecraft-dungeons-tips-guide , https://digitaltrends.com/?p=2518698 , https://www.trueachievements.com/game/Minecraft-Dungeons/walkthrough/3 . Some players say the pointer kills exploration [S] https://feedback.minecraft.net/hc/en-us/community/posts/4410748578829-Option-to-turn-off-the-pointer-icon-in-MCD

### Fight frequency
No measured data found. Estimate: a fight every 20-40 s, lasting 8-20 s when roaming and 45-90 s when locked in. [G]
Reference with real numbers, Left 4 Dead (named by the director as a co-op influence [S] https://www.pcgamesn.com/minecraft-dungeons/diablo-left-4-dead ): build up to a peak, hold the peak 3-5 s, let the fight fade, then relax 30-45 s or until players travel far enough [S] https://www.readkong.com/page/the-ai-systems-of-left-4-dead-michael-booth-valve-9664541 , https://developer.valvesoftware.com/wiki/Left_4_Dead_2/Scripting/Director_Scripts

### Mid and end rewards
Supply chest near halfway with arrows and food; a loot chest after mission completion that always holds an artifact; a raid chest for optional captains you beat, unique odds rising with each captain (1-6 per replayed mission) [S] https://minecraft.wiki/w/Dungeons:Chest , https://minecraft.wiki/w/Dungeons:Raid_Captain

---

## 4. Loot and build

- Slots: melee, ranged, one armour, 3 artifacts [S] https://www.digitaltrends.com/gaming/minecraft-dungeons-beginners-guide/ . Armour was one piece on purpose, for simplicity [S] https://gameinformer.com/2020/04/09/mojang-takes-its-biggest-brand-in-a-bold-new-direction-with-minecraft-dungeons . MCD2 split it into pieces and a reviewer said that changed how they looked at new gear [S, MCD2, same pooled extract as the jump comment].
- No classes: "you are what you wear"; appearance and playstyle both come from gear [S] https://gamerant.com/minecraft-dungeons-interview/ , https://www.usgamer.net/articles/minecraft-dungeons-interview . A heavy-looking item must be heavy [S] https://mein-mmo.de/en/minecraft-dungeons-how-the-loot-system-works-in-the-new-dungeon-crawler,383071
- Catalogue: 224 gear pieces, 143 of them uniques [S] https://minecraft.wiki/w/Dungeons:Item
- Rarity: common, rare, unique. No official drop rates published. MCD2: 50/25/20/5% common/rare/special/unique from normal enemies, bosses never common and 16.7% unique [S, MCD2] https://mobalytics.gg/gamebase/guides/minecraft-dungeons-2-best-unique-farm
- A unique is a base item with its look changed and one fixed perk. [I from gear pages]
- Power: sword damage grows 4.6% per power level, enemy health 5.7% [I]. Cap 251-263 [S] https://minecraft.wiki/w/Dungeons:Item . The formula is not published.
- Armour perks sit on the item, not a tree: -40% artifact cooldown and +15% speed aura; +10 arrows per bundle and +30% ranged damage; +20% weapon damage aura [S] https://minecraft.wiki/w/Dungeons:Armor . These are large, readable numbers. [I]
- Enchanting: 1 point per level [S] https://gamerant.com/minecraft-dungeons-interview/ ; up to 3 slots per item, each offering up to 3 random choices, 3 tiers; tiers cost 1/2/3 (common) or 2/3/4 (powerful) [S] https://minecraft.wiki/w/Dungeons:Enchantment . One point can mean +50% damage [S] https://www.digitaltrends.com/gaming/minecraft-dungeons-beginners-guide/
- Salvage gives emeralds and returns every point spent. Rare about 2x, unique about 5x a common's value [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Rarity . Free experimentation is the most praised system decision [S] https://attackofthefanboy.com/reviews/minecraft-dungeons-review/ , https://www.gamesradar.com/minecraft-dungeons-review
- XP: total for level L = 100(L-1)(3L-1): 500, 1,600, 3,300, 5,600, 8,500 for levels 2-6; each step costs 600 more than the last [S formula] https://minecraft.wiki/w/Dungeons:Level_and_experience
- First 30 minutes: no source gives a drop count. "Throws so much loot at you that you're bound to find something" [S] https://www.windowscentral.com/minecraft-dungeons-review . Estimate 6-12 gear pieces in the first two missions [G].

What makes a drop exciting [I]: it changes the body you look at, it changes a verb rather than a digit, it can be tried within one fight, and swapping costs nothing.

---

## 5. Difficulty and replay
- Three tiers, each with threat levels up to VII; enemy health multiplier runs 0.096x to 10.66x and damage 0.12x to 13.3x; enemy count rises with threat; plus +5 to +25 above that [S] https://minecraft.wiki/w/Dungeons:Difficulty
- Slider before each mission raises risk and loot; praised as self-chosen difficulty [S] https://gamingbolt.com/minecraft-dungeons-review-mine-craft-and-dungeon-crawl/amp . PC Gamer kept pushing it up for better drops [S] https://www.pcgamer.com/minecraft-dungeons-review/
- In-mission risk: threat and mystery banners make the rest harder for a better end chest [S] raid captain page above.
- Camp loop: mission, emerald chest waiting (50 emeralds), vendors, next mission [S] https://www.gamesradar.com/minecraft-dungeons-tips . Mystery boxes 300-450 emeralds [S] https://minecraft.wiki/w/Dungeons:Mystery_Merchant ; blacksmith returns the item stronger after 3 missions [S] https://minecraft.fandom.com/wiki/Minecraft_Dungeons:Blacksmith
- The later Tower mode is the closest model for a short run: 18-30 floors of combat arenas, a merchant floor, then a boss floor directly after (merchants 9/19/29, bosses 10/20/30) [S] https://minecraft.wiki/w/Dungeons:The_Tower

---

## 6. Criticism, and what a smaller game should do
| Complaint | Source | Small-game answer [I] |
|---|---|---|
| Combat repeats, variety blurs into chaos | https://www.techradar.com/reviews/minecraft-dungeons | A new rule every 60-90 s, not more enemies |
| First half "mind-numbingly easy" | https://techraptor.net/gaming/reviews/minecraft-dungeons-review | First real threat by 1:00, first lock-in by 3:30 |
| Same loot over and over | same | Small pool, no duplicates within a run |
| Level design differs only on the surface | https://www.nintendolife.com/reviews/switch-eshop/minecraft_dungeons | Three areas with different movement rules |
| Junk clogs the inventory, no sorting | https://www.windowscentral.com/minecraft-dungeons-things-need-be-improved | No bag: wear it or trade it on the spot |
| Vendors sell mostly commons at random | review set, section 4 | Choose 1 of 3, visible |
| Build "always feels fleeting" | https://www.nme.com/reviews/minecraft-dungeons-review-dungeon-crawler-action-rpg-2673293 | Perks belong to the character and survive swaps |
| Scenery hides enemies | https://shacknews.com/article/118259/minecraft-dungeons-review-foundation-for-adventure | Fade cover, outline hidden enemies |
| MCD2: mash attack, dodge sometimes | review round-up, https://www.windowscentral.com/gaming/minecraft/minecraft-dungeons-2-review-round-up | Give each role a distinct answer |

---

## 7. Camera
- Fixed isometric, no rotation or zoom; zooms out when split-screen players separate [S] https://antelope-decagon-jbkk.squarespace.com/con/minecraft-dungeons-review , https://www.gameskinny.com/0r30f/minecraft-dungeons-review-a-diabolical-battle-of-blocks
- Exact angles unpublished. A fan mod imitating it uses yaw 45, pitch 50, distance 12 blocks, FOV 50, follow smoothing 0.28 [S, approximation] https://www.curseforge.com/minecraft/mc-mods/dungeons-controls
- Designers checked every room from the game camera so nothing blocked the view [S] Windows Central level-design article above.
- Starting point: yaw 45 fixed, pitch 48-52, FOV 35-50, player about 8-10% of screen height, 12-14 m of ground visible, 1-1.5 m look-ahead toward movement, pull back 15% in arenas and 25% for the boss. [G]

---

## Could not find
Group sizes, kills per mission, seconds between fights, roll distance, soft-lock geometry, first-game drop rates, wave counts, exact camera values. No GDC talk on this game surfaced. Watching one mission video with a stopwatch would settle most of these.

## Targets for a 10-minute run

Everything here is our tuning guess unless marked **[S]** (sourced) or **[I]** (derived from sourced numbers).

**Points:** fodder F1, swarm S½, ranged R2, exploder X2, ambusher A2, shielded G3, support E4, tank T6, miniboss M15.

### Beat chart and enemy budgets

| Time | Beat | Intensity 0–5 | Enemies | Pts |
|---|---|---|---|---|
| 0:00–0:20 | Trailhead: move, smash 3 breakables, see the summit | 0 | none | 0 |
| 0:20–0:32 | First contact, one asleep | 1 | 3F | 3 |
| 0:32–0:55 | Chest: first wearable by 0:45 | 0 | | |
| 0:55–1:15 | First ranged threat | 2 | 7F 1R | 9 |
| 1:15–1:35 | Perk pick 1, walk | 0 | | |
| 1:35–2:00 | Exploder, shown alone first | 3 | 5F 6S 2X | 12 |
| 2:00–2:20 | Fork: marked trail or side path | 0 | | |
| 2:20–3:05 | Optional ambush, chest | 3 | 2F 4A | 10 |
| 3:05–3:25 | Arena visible ahead | 0 | | |
| 3:25–4:20 | Lock-in, waves of 8/8/7, 4 s gaps | 4 | 12F 6S 2R 2X 1G | 26 |
| 4:20–4:50 | Rest stop: full heal and ammo | 0 | | |
| 4:50–5:45 | Carry objective; a hit makes you drop it | 3 | 8F 4S 2R 2A | 18 |
| 5:45–6:05 | Gate opens, view | 0 | | |
| 6:05–6:55 | Miniboss plus support | 4 | 1M 1E 6F | 25 |
| 6:55–7:25 | Unique drop, hidden secret | 0 | | |
| 7:25–8:15 | Rolling gauntlet, two rooms | 4 | 8F 4S 2R 2X 2G 1E 1T | 34 |
| 8:15–8:40 | Quiet climb, refill | 0 | | |
| 8:40–10:00 | Boss, phases at 66% and 33% | 5 | boss, 6F 8S | |
| 10:00–10:20 | Choose 1 of 3, run tally | 0 | | |

About 112 kills, 65% fighting (63% if the side path is skipped). Rests last 20–30 s. Left 4 Dead uses 30–45 s **[S]**. Cap 12 alive, with 3 melee and 1 ranged attacker acting at once.

### Player

| Item | Target | Dungeons reference |
|---|---|---|
| Combo | 0.35 / 0.35 / 0.5 s, finisher 1.6× plus knockback | Sword 0.4 / 0.4 / 0.24 s, 1.6× **[S]** |
| Working damage | 1.4 hits/s after dodging | 2.9 theoretical **[I]** |
| Dodge | 3.5 m in 0.35 s, 0.25 s invulnerable, 1.2 s cooldown | 3 s cooldown, no invulnerability **[S]** |
| Heal | 70%, 30 s cooldown | 75%, 45 s (one page says 30) **[S]** |
| Throwables | Carry 12, +6 per bundle | Bundle refills half **[S]** |
| Gadgets | 2 slots, 6–25 s cooldowns | 3 slots, 4–30 s **[S]** |
| Lives | 2 | 3 **[S]** |

### Enemies

| Role | Hits to kill | Hits to kill player | Wind-up |
|---|---|---|---|
| Fodder | 2 | 10 | 0.45 s |
| Swarm | 1 | 20 | 0.3 s |
| Ranged | 2 | 10 | 0.7 s aim line |
| Exploder | 2 | 3 | 1.5 s fuse **[S]** |
| Ambusher | 3 | 7 | 0.6 s |
| Shielded | 3 to break shield (1 finisher or throw), then 3 | 8 | 0.6 s |
| Support | 4 | never attacks | links 2 allies **[S]** |
| Tank | 10 | 5 | 0.9 s |
| Elite version | 4× base | 0.6× base | larger, glowing |
| Miniboss | 30 (~35 s) | 5 | 1.0 s |
| Boss | 75 (~75 s) | 4 | 1.0–1.4 s, then 2 s opening |

Dungeons' elites have about 9× health **[S]**. That's spongy at this length.

### Loot cadence

- **Guaranteed gear:** 0:45 wearable, 2:00 throwable or gadget, 3:05 side chest (rare or better), 4:20 weapon, 6:55 unique, 8:15 wearable, 10:00 choose 1 of 3. Add 1–3 random drops.
- **Rarity for random drops:** 60/30/10, no duplicates in a run. Dungeons never published its rates.
- **Perks:** pick 1 of 3 at 10, 25, 45, 70, 100 and 135 points. Costs rise by a fixed step, as in Dungeons **[I]**.
- **Every drop:** visible on the body at gameplay zoom, one changed verb, equipped in under 2 s.

### Five design lessons

1. **Gear is the class.** Dungeons has no classes: looks and playstyle both come from what you wear **[S]**. Each item should change the silhouette and a verb, not only a number.
2. **Make swapping free.** Salvage returns every enchantment point, and reviewers praised the experimentation **[S]**. They disliked junk filling the bag **[S]**. Have no bag: wear it or trade it on the spot.
3. **Fix the order, shuffle the rooms.** Dungeons draws handmade rooms from a pool and places fixed landmark rooms between them **[S]**. Keep the beat order above constant and randomise what's inside.
4. **Mix roles, not numbers.** Use mostly fodder, one or two threats that force movement, and at most one support. Reviewers called the combat repetitive, and one found half the first playthrough far too easy **[S]**, so add a new rule every 60–90 s.
5. **Protect the view.** The fixed camera hid enemies behind scenery **[S]**. Fade cover and outline hidden enemies. A fan mod's approximation to start from: yaw 45°, pitch 50°, FOV 50 **[S]**.
