# Underloom: systems research

What Rain World, Metroid Prime and Silksong do mechanically, and the numbers to start from.

**How to read this**

- A linked claim is sourced. **[D]** is arithmetic on a sourced number. **[R]** is recall with no source found. **[E]** is our estimate: tune it.
- Most wikis and dev blogs were blocked from this container, so linked claims were read as search extracts of those pages, not full pages. Only the three Wikipedia articles were opened. Re-check any number before quoting it publicly.
- Units: metres and seconds. The hero is 1.4 m tall.

---

## 1. Rain World

### Slugcat movement

Physics ticks [40 times a second](https://rainworldmodding.miraheze.org/wiki/Rain_World_Code_Structure/UpdatableAndDeletable), so 1 tick = 25 ms.

| Move | Input and rule | Timing |
|---|---|---|
| Pole | [Up grabs and climbs; up + jump boosts, and re-grabbing resets the boost lag](https://rainworld.miraheze.org/wiki/Controls) | |
| Slide | [Diagonal down + jump while moving](https://rainworld.miraheze.org/wiki/Remix) | [17 ticks](https://rwtechwiki.github.io/Movement/slide) = 0.43 s [D] |
| Slide pounce | [Jump on tick 3 (instant) or ticks 14-16 (regular)](https://rwtechwiki.github.io/Movement/slide) | 75 ms, or 0.35-0.40 s [D] |
| Slide flip | [Release down and forward, hold back, then jump mid-slide](https://rainworld.miraheze.org/wiki/Controls/Slides) | same window |
| Roll | [Hold diagonally down on landing from a long enough fall](https://rwtechwiki.github.io/Movement/roll) | [15-60 ticks](https://rwtechwiki.github.io/Movement/roll) = 0.38-1.5 s [D] |
| Roll pounce | Jump out of a roll. [A longer roll gives a higher arc](https://rwtechwiki.github.io/Movement/roll) | |
| Backflip | [Jump immediately after turning around during a run](https://rainworld.miraheze.org/wiki/Controls); goes higher | |
| Throw boost | [Throwing a rock or spear early in a jump adds horizontal speed](https://rainworld.miraheze.org/wiki/Controls) | |

### Spears and rocks

- A thrown spear [lodges in most solid surfaces and becomes a short climbable pole](https://rainworld.miraheze.org/wiki/Spear): horizontal in a wall, vertical in a floor.
- It sticks only if [flight distance is limited, the tile is solid and not a slope, and no other spear is there](https://rainworld.miraheze.org/wiki/Spear/Lodging). It can be dislodged.
- Lizard skulls [deflect spears; a rock flips and stuns most lizards](https://www.touchtapplay.com/rain-world-creatures-guide/), exposing the body.

### Survival loop

| Rule | Value |
|---|---|
| Cycle (Survivor) | [6:40 to 13:20, uniform random](https://rainworld.miraheze.org/wiki/Rain/Cycle_Duration); 1 HUD pip = 30 s |
| Rain onset | [Drizzle to lethal over 45 s](https://rainworld.miraheze.org/wiki/Rain) |
| Food (Survivor) | [4 pips to hibernate, up to 3 stored](https://rainworld.miraheze.org/wiki/Survivor) |
| Karma | [+1 for a fed hibernation, down on death unless a karma flower protects you](https://rainworld.miraheze.org/wiki/Karma) |
| Karma flower | [Replanted where you die](https://en.wikipedia.org/wiki/Rain_World) |
| Gate | [Stand still about 3 s inside with enough karma; each side has its own requirement](https://rainworld.miraheze.org/wiki/Karma_Gate); [the timer pauses in an active gate room](https://rainworld.miraheze.org/wiki/Rain) |

### Creature AI

- **Relationships.** Each creature has [a table of relationships to other creatures, objects and locations](https://unity.com/blog/exploring-procedural-design-rain-world). Each entry is a type plus an [intensity of 0-1](https://rainworld.miraheze.org/wiki/Behavior): Ignores, Eats, Afraid, Attacks, Uncomfortable, Antagonizes, AgressiveRival, Pack.
- **Routing.** The type picks the module: [Eats, Attacks and Antagonizes go to the prey tracker, Afraid to the threat tracker, AgressiveRival to the aggression tracker](https://rainworld.miraheze.org/wiki/User:Alphappy/Artificial_intelligence) (community draft page).
- **Modules.** [Prey, Threat, Friend, Item, DenFinder and Discomfort](https://unity.com/blog/exploring-procedural-design-rain-world), attached and weighted per species. There is also a [NoiseTracker for investigating sounds and a RainTracker](https://rainworld.miraheze.org/wiki/Behavior).
- **Ghost, not omniscience.** On sight a lizard makes [a ghost of you. While you are visible it is pinned to you; when you are not, it moves by the lizard's guess. The AI can only query the ghost](https://candlesign.github.io/Rain-World-Devlog/Full%20devlog). It is [forgotten after a set time](https://rainworld.miraheze.org/wiki/User:Alphappy/Live/Modules/Basic_tracker).
- **Vision.** Lizards average [about 250 degrees and 50 tiles](https://rainworld.miraheze.org/wiki/Lizards). [At very close range the angle test is skipped](https://candlesign.github.io/Rain-World-Devlog/Full%20devlog).
- **Dens.** In the devlog, lizards [hunted pups and carried them back to their dens](https://candlesign.github.io/Rain-World-Devlog/Full%20devlog) as soon as pups were made visible to them. It was not scripted.
- **Reputation.** Lizards tame with food ([1-3 feedings for a pink](https://rainworld.miraheze.org/wiki/Pink_Lizard)). Opinion [decays each cycle and must pass 25% to persist](https://rainworld.miraheze.org/wiki/Eel_Lizard). Scavengers can shift [from Afraid/Attacks to Pack](https://rainworld.miraheze.org/wiki/Behavior).

### Procedural animation

The slugcat is [two spherical chunks at a fixed distance, with cosmetic limbs and tail animated on top](https://unity.com/blog/exploring-procedural-design-rain-world). A biter [grips a specific chunk](https://candlesign.github.io/Rain-World-Devlog/Full%20devlog), so struggles and dragging need no special animation. Primary source to watch: [GDC 2016 talk](https://www.youtube.com/watch?v=sVntwsrjNe4).

### Why it feels independent of the player

1. Creatures [search for food and shelter on their own](https://blog.playstation.com/?p=187776), and flee the rain too.
2. Rooms have two levels of detail. [The abstract layer keeps updating every few frames, even for realised rooms](https://rainworldmodding.miraheze.org/wiki/Rain_World_Code_Structure/Rooms), and [destinations survive the switch](https://candlesign.github.io/Rain-World-Devlog/Full%20devlog).
3. Rooms are [weighted as more or less attractive to certain species](https://www.gamedeveloper.com/design/crafting-the-complex-chaotic-ecosystem-of-i-rain-world-i-), so territories emerge.

**Take for our game:**

- One `Creature` class with a data table `relations[speciesA][speciesB] = {type, intensity}`. No player-specific code: the hero is just another row.
- Utility pick at 5 Hz [E]: `max(prey, threat, rival, noise, den, curiosity)`, then one of the states `IDLE, FORAGE, INVESTIGATE, STALK, CHASE, GRAB, DRAG_TO_DEN, FLEE, SLEEP`.
- Ghost record `{pos, vel, lastSeen, certainty}`. Extrapolate for 1.5 s, then search nearby, and forget at 12 s [E].
- Being grabbed should not mean instant death: 2.5 s to struggle or stab free, then you are dragged [E].
- Thrown needles stick in soft surfaces as climbable or perchable poles (maximum 3 live) [E].
- Off-screen creatures: a node graph of rooms, one hop every 8-20 s, with dice-roll encounters [E].
- Prototype cycle: 6-8 min, with 45 s of rising warning before the lethal phase [E].

---

## 2. Metroid Prime

### Lock-on, and doing it from behind

Prime's lock-on [keeps aim on an enemy while you circle-strafe](https://en.wikipedia.org/wiki/Metroid_Prime). The project was [first planned in third person](https://en.wikipedia.org/wiki/Metroid_Prime), and Miyamoto thought third-person shooting unintuitive. We inherit that problem, so aim must be target-based rather than reticle-based.

Best documented model, [Psychonauts 2's target search](https://www.doublefine.com/news/devin-target-search):

- Each condition returns a score, for example `1 - distance / maxDistance`, multiplied by a weight. The highest total wins.
- For grabbing throwables, the weights were world radius 3, screen box 1 and line of sight 0. *Near* beat *centred*. For aimed shots the screen box dominated.

A Dark Souls-style plugin [unlocks past a distance, or after a *delay* once the target goes behind cover](https://github.com/mklabs/ue4-targetsystemplugin/wiki/Configuration). Another [picks the next target in the direction of the stick flick](https://www.github.com/donanroherty/UE4_DarkSoulsCamera).

### Platforming aid

Retro moved from auto-landing to [a subtle camera nudge near the jump apex](https://metroid.fandom.com/wiki/Development_of_Metroid_Prime). Wikan describes [pitching the camera down after the apex, then standardising platform sizes, jump heights and gravity](https://kotaku.com/metroid-prime-team-discusses-their-decade-of-samus-pon-5363971).

### Scan visor

| Rule | Detail |
|---|---|
| Colour (Prime 1) | [Orange = minor; red = critical action or logbook entry](https://metroid.fandom.com/wiki/Scan_Point). Echoes adds [green = already scanned](https://metroid.fandom.com/wiki/Scan_Visor) |
| Input | [Hold until the gauge fills; it breaks if you are hit, and resumes where it stopped](https://metroid.fandom.com/wiki/Scan_Visor) |
| Creature scan | [Gives weak points and behaviour; the combat visor then locks on to the weak spot](https://metroid.fandom.com/wiki/Scan_Visor) |
| World scan | [Runs elevators, drops force fields](https://metroid.fandom.com/wiki/Scan_Visor) |
| Logbook | [First scan only; doors, crates and function scans are not recorded](https://metroid.fandom.com/wiki/Logbook). Trilogy headings: [Lore, Creatures, Research](https://metroid.fandom.com/wiki/Logbook) |

### World structure

- **Gating:** door shields are colour-coded. [Blue is basic](https://metroid.fandom.com/wiki/Blue_Door), [purple needs Wave, white Ice, red Plasma](https://metroid.fandom.com/wiki/Door). The lock is legible before the key is owned.
- **Hub:** Tallon Overworld is [a simple-to-cross "home base"](https://goombastomp.com/metroid-prime-level-level-tallon-overworld/). Elevator rooms join regions.
- **Rooms:** [every room has a name](https://metroid.fandom.com/wiki/List_of_rooms_in_Metroid_Prime), and in the Chozo Ruins almost every room is [built around one ability or item](https://goombastomp.com/metroid-prime-level-level-chozo-ruins/). Doors hide loading [R].
- **Save stations** [also refill energy](https://metroid.fandom.com/wiki/Save_Station).
- **HUD:** drawn as [the inside of the helmet](https://en.wikipedia.org/wiki/Metroid_Prime).

**Take for our game:**

- Lock-on score = `3 * near + 2 * screenCentre + 1 * threat`. Acquire at 14 m, release at 18 m or after 1.0 s occluded, with a 0.25 s cooldown between switches [E].
- When locked: the hero strafes relative to the target, the camera looks at a point 35-40% of the way from hero to target, distance grows with separation (4.5 to 7 m), and pitch is clamped to -10/+35 degrees [E].
- Scan ("Read the thread") takes 0.8 s for ordinary objects and 1.8 s for creatures, with progress kept on interruption [E]. Colour *plus shape*: unread critical, unread flavour, read.
- A creature scan writes its real relationship row to the logbook ("eats X, fears fire") and unlocks weak-spot lock-on. This makes scanning feed the immersive-sim layer.
- Name every room and show the name on entry. Use diegetic doors as chunk-load boundaries.
- Fix jump metrics before building rooms, and pitch the camera down 6-8 degrees after the apex [E].

---

## 3. Hollow Knight: Silksong

### Movement

| Move | Known facts |
|---|---|
| Run | The original Knight has [no horizontal acceleration](https://ludonauta.itch.io/platformer-essentials/devlog/1069670/hollow-knight-inspired-movement-with-the-moving-character-recipe): full speed or still |
| Swift Step | [Tap = dash, ground or air. Hold = sprint, 112% faster, with a longer jump](https://hollowknight.wiki/w/Swift_Step). So about 2.1x run speed [D] |
| Dash cooldown | Hollow Knight's Mothwing Cloak: [0.6 s](https://hollowknight.wiki/w/Mothwing_Cloak). Silksong: not found |
| Run-slash | [Resets the needle cooldown](https://hollowknight.wiki/w/Swift_Step) |
| Cling Grip | [Wall cling and climb](https://en.wikipedia.org/wiki/Hollow_Knight:_Silksong) |
| Drifter's Cloak | [Hold jump to glide; rides updrafts](https://hollowknight.wiki/w/Drifter's_Cloak) |
| Clawline | [Costs 1 silk. On an enemy hit: 0.5x damage, pull in, 0.5x damage, refund 1 silk, small launch up](https://hollowknight.wiki/w/Clawline) |
| Silk Soar | [Vertical leap](https://en.wikipedia.org/wiki/Hollow_Knight:_Silksong), [1 silk](https://hollowknight.wiki/w/Silk_Soar) |

Hornet also grabs and mantles ledges, which the Knight could not [R].

### Pogo

Down-strikes [bounce off enemies, spikes and certain objects](https://hollowknight.wiki/w/Needle), and [a successful bounce refreshes mid-air abilities](https://hollowknight.wiki/w/Needle). The shape is set by the crest: [Hunter is a diagonal dash strike and harder to bounce with](https://hollowknight.wiki/w/Hunter_Crest); [Wanderer is a quick slash straight down](https://hollowknight.wiki/w/Wanderer_Crest); [Reaper is a wide half-circle](https://hollowknight.wiki/w/Reaper_Crest).

### Silk, crests, tools

| System | Rule |
|---|---|
| Spool | [9 strands, up to 18 with fragments](https://hollowknight.wiki/w/Spool_Fragment) |
| Gain | [1 strand per hit](https://hollowknight.wiki/w/Silk) |
| Bind | [Full 9-strand spool heals 3 masks](https://hollowknight.wiki/w/Silk). Cast [about 1.2 s](https://lootlore-d2ce2.web.app/en/hollow-knight-silksong/mechanics/silk-economy-bind-healing-explained) (one weak source) |
| Silk skill | [4 strands](https://hollowknight.wiki/w/Silk), so healing competes with offence |
| Crests | [Change attack speed, reach and tool slots](https://en.wikipedia.org/wiki/Hollow_Knight:_Silksong). Wanderer is [34% faster than Hunter](https://hollowknight.wiki/w/Wanderer_Crest) |
| Tools | [Red = limited-use offensive; blue and yellow = passive](https://en.wikipedia.org/wiki/Hollow_Knight:_Silksong) |
| Shards | [Cap 400, up to 800. A full tool refill at a bench costs about 40, split per charge](https://hollowknight.wiki/w/Tool_Pouch_%26_Crafting_Kit) |

### Hub and quests

Bellhart starts as [Haunted Bellhart: residents hung in silk, every building shut except the Bellway](https://hollowknight.wiki/w/Haunted_Bellhart). Beating Widow opens NPCs, shops and a Wishwall. Then donation wishes rebuild it: [250 rosaries for repairs](https://hollowknight.wiki/w/Restoration_of_Bellhart) [bring more residents](https://www.nintendolife.com/guides/hollow-knight-silksong-wish-quest-list-all-tasks-and-rewards), and [400 for Bellhart's Glory leads to your own house key](https://hollowknight.wiki/w/Bellhart's_Glory). Wish types include [Gather, Hunt, Grand Hunt, Donate and Wayfarer](https://www.nintendolife.com/guides/hollow-knight-silksong-wish-quest-list-all-tasks-and-rewards).

### Attack timing

No reliable Silksong frame data was found. Nearest references: Street Fighter V hit pause of [8/12/15 frames for light/medium/heavy](https://threadreaderapp.com/thread/1385104062157254660.html); indie guides suggest [2-4 light and 6-10 heavy](https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026). Hit pause [freezes attacker and victim while the world keeps running](https://threadreaderapp.com/thread/1385104062157254660.html).

| Attack (all [E]) | Startup | Active | Recovery | Hit-stop |
|---|---|---|---|---|
| Slash 1 / 2 | 0.06 | 0.09 | 0.20 (cancel after 0.10) | 0.05 |
| Slash 3 | 0.10 | 0.11 | 0.30 | 0.08 |
| Down-strike | 0.05 | until landing or 0.35 | 0.12 | 0.05 + bounce |
| Run-slash | 0.04 | 0.14 | 0.22 | 0.06 |
| Charged | 0.45 hold | 0.18 | 0.35 | 0.12 |

**Take for our game:**

- One button for dash (tap) and sprint (hold, more than 0.18 s) [E].
- In 3D a diagonal pogo needs aim help: snap the strike to the best-scored bounceable within a 35 degree cone and 4 m [E]. A bounce restores the air dash and double jump, and sets upward velocity to 85% of a jump [E].
- One silk pool pays for grapple (1), sticky trap (2), skill (4) and heal (all of 9). Hits refill it.
- Hub growth in three visible states: silenced, waking, thriving. Each is driven by board quests, never by a menu.

---

## 4. Immersive-sim systems

### What the references say

- Breath of the Wild's chemistry engine is [a rule-based *state* calculator beside physics as a rule-based *movement* calculator](https://gamesbeat.com/the-legend-of-zelda-breath-of-the-wild-makes-chemistry-just-as-important-as-physics/). Its three rules are:
  1. [Elements can change the state of materials.](https://gamesbeat.com/the-legend-of-zelda-breath-of-the-wild-makes-chemistry-just-as-important-as-physics/)
  2. Elements can change each other's state.
  3. Materials cannot change each other's state.
- Rule 3 is what keeps it cheap: you never write material x material cases.
- Thief stores awareness as [discrete states in "sense links" from an AI to an entity or a position](https://www.gamedeveloper.com/programming/building-an-ai-sensory-system-examining-the-design-of-i-thief-the-dark-project-i-). Visibility is a 0-1 value from lighting, movement and exposure. Viewcones are ordered, 3D and follow the head.
- Mark of the Ninja uses [three cones: a short one that works in the dark, a longer one if you are lit, and an outer one that only raises suspicion. Sound never triggers a full alarm](https://critpoints.net/2015/03/30/stealth-game-spotting-deconstruction/).
- Harvey Smith on Dishonored 2: [they rely on it being systemic, then sometimes tweak the encounter too](https://www.gamespot.com/articles/dishonored-2-designer-dives-deep-into-assassin-abi/1100-6442571/).

### Recommended minimal matrix (all [E])

**Four elements:** Fire, Water, Spark, Silk. Every object carries tags such as `flammable, conductive, porous, light, heavy, organic, brittle`.

Element on target:

| | Flammable | Conductive or wet | Organic creature | Another element |
|---|---|---|---|---|
| **Fire** | Burning 6 s, spreads within 1.2 m after 1 s | Removes Wet | 1 dmg/s, panics and runs to water | Burns Silk along its length at 3 m/s |
| **Water** | Extinguishes, sets Wet 20 s | Wet counts as conductive | Slowed 15%, scent cleared | Puts out Fire |
| **Spark** | Ignites if dry | Chains to all connected wet or conductive within 4 m, max 6 | Stunned 1.5 s, drops held item | Travels along *wet* Silk |
| **Silk** | Links two objects | Links two objects | Slowed 60% for 4 s, or tethered | Soaks up Water and becomes a conductor |

**Stim bus:** everything emits `{type, position, radius, strength, source}`. Objects and creatures subscribe by tag. Noise and light are stims too.

| Noise source | Radius (m) | Light rule | Value |
|---|---|---|---|
| Crouch step | 1.5 | Visibility | `light * (0.6 + 0.4 * moving) * (crouched ? 0.6 : 1)` |
| Run step | 6 | Detection fill | `visibility * (1 - d/range) / 0.8 s` |
| Sprint step / hard landing | 11 | Suspicious at | 0.35, investigates the ghost |
| Thrown rock impact | 12 | Alarmed at | 1.0 |
| Chime or bell | 22 | Decay | 0.15/s |

**Emergent example:** string silk from a lamp to a nest and light it: the prey bolt into a pool. Soak the silk instead and it carries a spark into the hunter that followed them.

**Take for our game:**

- One `applyStim(target, stim)` function and one tag table. No pairwise object scripts.
- Everything under 40 kg can be picked up, thrown, and heard when it lands [E].
- Give each hub-side test bay one element pair, to teach and to test.
- Cap active state effects at about 64 and propagate at 10 Hz, to hold the browser frame budget [E].

---

## 5. 3D platformer feel

### Reference numbers

| Game | Values |
|---|---|
| Celeste | [Coyote 0.1 s; variable jump 0.2 s; air control multiplier 0.65; wall-speed retention 0.06 s](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs). [Half gravity at the apex while jump is held, jump buffering and corner nudges](https://maddymakesgames.com/articles/celeste_and_forgiveness/) |
| Psychonauts 2 (hero 1.25 m) | [Launch gravity x1.45, float x0.26, fall x1.5. Coyote 0.2 s, the first 0.15 s at 25% gravity](https://www.doublefine.com/news/devin-article-raz-jump) so a late jump starts at the same height |
| Risk of Rain 2 | [Base speed 7 m/s, sprint x1.45](https://riskofrain2.wiki.gg/wiki/Movement_Speed) = 10.15 m/s [D]. Acceleration [80 on the Heretic](https://riskofrain2.wiki.gg/wiki/Heretic). Camera defaults not found |

Jump maths: set height `h` and time to apex `t`, then [`g = 2h / t^2`](https://www.gdquest.com/library/kinematic_jump_formulas) and `v0 = 2h / t`.

### Starting table for a 1.4 m hero

All [E], but the jump rows were run through a small simulation, so they are consistent with each other.

| Parameter | Value |
|---|---|
| Walk / run / sprint | 2.2 / 6.0 / 9.5 m/s |
| Ground acceleration / braking / turn-around | 60 / 70 / 90 m/s² (full run in 0.10 s) |
| Air acceleration | 35 m/s², above-cap speed decays at 6 m/s² |
| Rise gravity / jump speed | 34 m/s² / 12.2 m/s |
| Apex hang | gravity x0.5 while \|vy\| < 1.5 m/s and jump held |
| Fall gravity / terminal speed | x1.6 (54 m/s²) / 22 m/s |
| Early release | vy x0.45, once |
| **Result, full jump** | apex 2.2 m at 0.40 s, airtime 0.75 s, covers 4.5 m running or 7.1 m sprinting |
| **Result, tap jump** | apex 1.3 m, airtime 0.46 s |
| Double jump | 10 m/s, adds 1.5 m |
| Coyote / jump buffer | 0.12 s / 0.13 s (coyote at 25% gravity) |
| Dash | 16 m/s for 0.17 s = 2.7 m, cooldown 0.45 s, one in the air |
| Wall slide / wall jump | 2.5 m/s / 7 out + 11 up, steering locked 0.15 s |
| Ledge grab | hands within 0.35 m of a lip that is 1.0-1.7 m above the feet; mantle 0.30 s |
| Auto step-up / corner nudge | 0.35 m / 0.25 m |
| Glide | fall 2.5 m/s, horizontal 7 m/s |
| Landing squash | scale y 0.82 for 0.10 s, only if impact > 8 m/s; roll or stumble > 18 m/s |
| Footsteps | one every 1.5 m running (4 per s), 2.1 m sprinting (4.5 per s). Drive by distance, not time |

**Level metrics that follow [E]:** comfortable ledge 1.8 m, comfortable running gap 3.5 m, sprint gap 6 m, sprint plus dash 8.5 m. Build "hard" gaps at 90% of maximum, never at 100%.

### Camera

- Mark Haigh-Hutchinson, who [built Prime's camera](https://metroid.fandom.com/wiki/Development_of_Metroid_Prime), warns that [blocking the view of what matters to the current action is very frustrating, and that camera control helps players feel in charge](https://media.gdcvault.com/gdc05/slides/GD_Haigh-Hutchinson_FundamentalsReal-TimeCameraDesign2.pdf).
- [Players dislike being forced to move their view](https://www.gamedeveloper.com/design/the-poor-man-s-3d-camera), so automatic motion must yield to input.

| Camera parameter (all [E]) | Value |
|---|---|
| Distance / pivot height | 5.0 m / 1.5 m; 3.2 m indoors; 7 m when locked on at range |
| Field of view | 60 degrees, +8 at sprint over 0.25 s |
| Follow damping | horizontal 0.08 s; vertical 0.25 s, and hold height during a jump until the hero leaves a 1.2 m band |
| Collision | sphere cast 0.25 m; pull in within 0.05 s, ease out over 0.5 s |
| Auto-align behind hero | after 1.5 s with no camera input, at most 60 degrees/s, never while standing still |
| Pitch limits | -35 to +70 degrees |
| Hero too close (< 1.2 m) | dither the hero out |

**Take for our game:**

- Put all of these values in one live-tunable object with a debug panel in the testing space.
- Always draw a blob shadow or a thread-line straight down: depth judgement is the largest cost of 3D platforming.
- Tune in this order: camera, coyote and buffer, ledges, jump arc, then juice.

---

## Gaps to verify

- Silksong: run speed in units, dash length, Bind timing and attack frames. No trustworthy source found; time them from 60 fps footage.
- Risk of Rain 2: camera distance and field of view.
- Metroid Prime: scan durations in seconds.
- Mario 64 and Odyssey movement constants: the [SM64 decompilation](https://github.com/n64decomp/sm64) would settle the former.
