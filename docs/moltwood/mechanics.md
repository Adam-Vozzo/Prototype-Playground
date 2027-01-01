# Moltwood field notes

Run at the meal, skirt the hungry animal, or turn into its telegraphed strike. Pounce is the one timed input. Its direction comes from movement, with a held direction as fallback. A good pounce through a meal chain should give the next decision immediately.

A bright core means the player. A tiny seed means food. Small blue or green noses mind their own business until something disturbs them. Coral motion cues should predict exactly where to move. Animals compete for food and stalk things besides the player. Hungry, fleeing and following all need different movement.

## What the references changed

- In the [Rogueliker developer interview](https://rogueliker.com/everything-is-crab-interview/), look for the questions on the prototype and build synergies. Let the player thrive by avoiding a fight. Build explicit interactions between separately useful adaptations.
- The [PC Gamer review](https://www.pcgamer.com/games/roguelike/everything-is-crab-review/) describes waiting out aggressive visitors. Here, a hungry guardian has its own departure condition. A confident hunter can instead end the chase early for a prize.
- The [public walkthrough](https://www.neoseeker.com/everything-is-crab/walkthrough) explains feeding as progression. Keep visible eating in the world and restrict permanent powers to decisions between runs. 
- The [mobile release](https://www.wearesecretmode.com/news/everything-is-crab-mobile-launch) uses separate thumbs for steering and abilities. Keep our action near the right thumb, allow steering anywhere else, and keep menus usable by keyboard, pointer or touch.

A press article can suggest how something works, never how our implementation feels. Verify routes, cadence, growth, warnings, outcomes and restarts in the game.

## Winter route

The three ordinary guardians each leave after 35 seconds. The optional winter route starts only when the four roosts were awakened before the third guardian left. That win and run count are already saved when the player makes the choice. Taking the trail keeps the build, companions and score, restores health and a shield, replaces streams with ice and starts an 18-second final day. Slip through Rimeheart’s advancing rows of crystals. The second phase narrows the opening and covers the middle with one delayed crystal. A pounce through a gold crystal sends it back. Defeat the guardian or survive 43 seconds to add a thaw to the fieldbook.

## Animal encounters

- Hazards reach other creatures. A hunter can chase a grazer across the player’s path. A well-fed animal grows a flower and leaves a moonfruit.
- A Windhare startled by a predator drops food. A fed Lotus ray can patch up an injured player if it feels safe.
- A Thimble pulls into its shell when struck. Pouncing through it or landing a Thunder tail strike gives the shell momentum. It can ricochet once, flatten several hunters and return incoming spores. A Lotus shell makes the roll last longer and restores the player’s shield. Hunters can trigger this defence on their own.
- Rescue the lost hatchlings on days two and three. Lead each to the marked roost before nightfall. Each becomes a companion that turns away incoming spores and then rests. Keep the routes optional so players can spend a day gathering or exploring instead.


## The flower route and the Echo trail

Two blue marks on the first map pick a pair from the four roosts. Either endpoint can start the Cometwing flight. Catch at least three of the five rings, then reach the awake destination before dusk or the flight timer. Each ring gives a brief tailwind. The next molt offers the available traits from the family at the destination and supplies a redraw. A player seeking a Skipper build can fly toward the Reed weir. A player steering for the Hunter family can choose the Honey kiln. The remaining two labels are Gatherer at the Orchard bell and Keeper at the Moon loom. Giving up still leaves each roost fully useful.

After a victory, the journal remembers the winning shape. The optional Echo trail reads the player's own path from a short delay. Nothing outside the session records movement. A pink strip locks to a predicted interception point. The shadow follows its locked line even if the player turns. Release a pounce into it to borrow the old form. The next pounce sends it past Rye as a cyan helper that can hit hunters, turn darts and break wards. A third successful catch also adds a redraw. The remembered shape's dominant family changes the encounter.

| Family | Pursuit |
| --- | --- |
| Hunter | Copied pounces throw a dart at landing. |
| Skipper | The delay is shorter and interceptions are more frequent. |
| Gatherer | The shadow steals ordinary fruit and returns the same food when scattered. |
| Keeper | The shadow reforms in half the usual time. |

## Guardian responses

The first guard can open early under heavy pressure. A charge that has already been shown still finishes first. Roaming guardians periodically return to their own defensive move. The Echo trail begins these moves earlier and asks for one additional target on multi-target guards.

| Guardian | Opening | Shortcut |
| --- | --- | --- |
| Hollowback | Pounce at a golden root. | Thunder tails can reach the root from farther away. |
| Nightkite | Catch one of the moving feathers during its ascent. | Silk wings or Feather ears let a pounce reach Nightkite directly. |
| The Gullet | Approach during the gold half of its inhale. | Offer a decoy or a rolling shell. An active shield or Burr coat can interrupt earlier. |
| Rimeheart | Break two spires in either order. | Otter fins steady the crossing and widen the reach against spires. |

Any number of threats may be reversed in one pounce. One counter reward covers the whole pounce. The charge takes direct damage, the ground strike launches its dart and each deflected spore continues separately. A hunter's Thimble can still break a guard or redirect a dart. Such wildlife activity gives the player no counter reward or hit pause. When a meal fills the growth bar in mid-air, the landing plays before the cards appear.

## Building a second shape

Field notes preserve a discovery after each molt. Choose one to pin it for the first growth of the next grove. Its entry previews the second rank and names its partner. A family counts both rank I and rank II, unlocking its gift on the third growth. A linked pair requires one growth in each of two distinct parts. In the desktop strip, rank marks sit on each part and pairing adds a mint underline.

| Two parts | How to notice the interaction |
| --- | --- |
| Briar horns and Feather ears | **Gale** sends three thorns out when a pounce counters a threat. |
| Thunder tail and Otter fins | **Stormwater** widens a wet landing and stuns hunters. |
| Sticky tongue and Leaf hood | **Snare** binds a hunter when a snap lands from cover. A lethal snap leaves a bramble that can catch one more hunter for 2.25 seconds. Guardians and grazers ignore the bramble. |
| Silk wings and Glow sacs | **Will-o’-wisp** leaves a lure that bursts as it fades. |
| Nectar crown and Silk whiskers | **Couriers** bring back fruit when the bees have no hunter in reach. |
| Lotus shell and Burr coat | **Briar rose** opens on shield break. Twelve petal blades seek nearby hunters. |

During a Cometwing crossing, the destination determines the family. A cyan diamond and name stay under the experience bar until the promised cards arrive. Redrawing those cards spends the focused offer.


A Snare that catches no second hunter becomes a bellflower for eight seconds. Peaceful grazers within 185 world pixels can investigate it. Nearby predators still take priority. The first visitor digs up two pears and a plum, and receives a meal. If no visitor comes, the flower leaves one pear. Listen for opening petals, then the sound of a clod lifting and three small pops.

Hunter echoes check the landing on the recorded trail when a leap begins during their harmless fade. A pink seed grows at the muzzle of an armed leap. The dart still launches from the echo’s actual landing position. An interception has its own pink strip and never fires a dart.


## Lantern trail

After the first spring, choose Carry light under Trails. Begin with five hearts and your pinned part. The grove stays dark for three watches. Two kits arrive at the start of each watch. Any still asleep remain on the map. The guardians, roosts and optional winter stay in play. The kits replace the Cometwings and hatchlings on this trail.

Eat three fruit to make a portable flame. While carrying it, a hunter can spot Rye from 189 world pixels away instead of 145. Leaf hood still conceals a resting Rye. A kit calls from the direction of the next lamp. The map’s far and near buttons change that destination. Any sleeping kit within 42 pixels can take the flame. Release movement and stay still for 0.52 seconds. A jump, a hit or moving away breaks the attempt and keeps the light.

Waking a kit heals one heart. Its lamp makes ordinary hunters turn back within 82 pixels. An attack already forecast continues along its marked path. The first peaceful visitor to the fire gets one meal and shares a pear. A golden flame increases the shelter to 116 pixels and earns a shield and a redraw. The visitor shares a plum.

The flame turns gold at a displacement of 485 world pixels from the third fruit. Walking in circles or against a wall cannot build up distance. Once golden, the flame keeps its colour for a return trip. When every kit is awake, a carried flame starts measuring its next crossing from dawn. A flame travelling toward an unfinished camp keeps its progress.

Wake six kits and survive the third guardian for a lantern seal. Choosing winter keeps that seal. The winter result, revisiting the Trails page and reopening the summary cannot award a second seal for the same run.


The journal keeps the highest number of gold crossings on a sealed run. Six golden deliveries give the seal a gold finish. If a kit was still sleeping at spring, opening the optional winter lets you reach it on the ice and finish the seal by surviving Rimeheart.


## Wild forms

A first spring unlocks the family roosts in future ordinary groves. This leaves the first run, Echo pursuit and Lantern watches unchanged. A family’s third molt gives its usual gift immediately and adds a crest to its home. After waking that roost, stand in the ring for 1.12 seconds to take its form. Movement, taking a hit or leaving the ring interrupts the change. Other families can still give gifts, and only one form grows each run.

| Family | Home | Play |
| --- | --- | --- |
| Hunter | Honey kiln | **Foxfire** leaves its takeoff print for 3.8 seconds. A return leap from outside the print sets off a 58-pixel burst. A short hop into a wall plants nothing. |
| Skipper | Reed weir | **River kite** leaves a feather ahead of a long landing. Catch it within 2.25 seconds to ride a wave for 2.65 seconds. Its moving wake turns incoming darts. The bow stays exposed. |
| Keeper | Moon loom | **Ironbark** grows a guard after 0.32 seconds of rest. It catches one hit before the ordinary shield. Move 96 pixels from the stump to grow another guard. |
| Gatherer | Orchard bell | **Sunseed** grows a flower every sixth bite. Leap into a flower to scatter seven petals. Let a grazer reach the flower first to share a heart. |

The four emblems in Field notes show each lesson, and a check appears for a spring victory in that form. The family’s usual progression still counts. Taking a form at a roost never spends a redraw, changes the offered traits or replaces a Cometwing flight.


## A first visit to the weir

Before the first spring, a bird perches above the Reed weir. Awakening the wheel outside a guardian fight sends the bird in the direction of the pounce. Its feather waits 3.5 seconds. Walk through it to try the River kite's moving wake for 2.65 seconds. Missing it costs nothing. The bird leaves no permanent ability or entry in the player's record of forms.

## Windfalls

The first dawn ripens a single crop. A pounce, a Thunder tail landing, the Orchard bell, a rolling Thimble or a charge through a trunk can shake its fruit loose. A Coalnut only rattles the branch when it lands. A fruit takes 0.51 seconds to drop and bounce. Then it follows the usual foraging rules, including the brief delay before wildlife can eat fresh fruit. Other animals can knock down their own lunch without crediting Rye with a counter or kill. Winter clears the remaining branches.


## The first dawn

Twelve parts can appear at the start of a new journal. After the first guardian, each of the four families gains another part. The next draw normally offers one of the newcomers. A discovered dawn part can be pinned for the first molt of a later grove. Both ranks then work on the first day. Sixteen parts have two ranks each. Eight pairs add interactions.

| Family | First rank | Second rank |
| --- | --- | --- |
| Hunter | **Silk hook** catches a hunter within 58 pixels of landing. Get 92 pixels apart within 3.6 seconds to cut across the line for 10 damage. A player or companion kill leaves a knot for at most 2.25 seconds. | A burst at the far end also stuns and damages nearby hunters. |
| Keeper | **Mirror scales** catches a dart within 17 pixels of Rye's feet. A pounce shoots it back for 8 damage. Airborne counters still work. | Store up to two darts and fire both. |
| Gatherer | **Root snout** finds a buried pantry within 154 pixels. A pounce within 23 pixels of the sprout digs up four fruit. | Reach 221 pixels and find a heart in each pantry. |
| Skipper | **Spring heels** wind up over 172 pixels of running on the ground. Land to skip the remaining wait for a pounce. A leap already restored by a counter keeps its charge. | Only 106 pixels of running are needed. |

**Glass spinner** fills one empty scale whenever the silk breaks under tension. **Leapfrog** winds the heels when Rye digs up a pantry, so the reward can be spent on that very landing.


## Fishing in Glasswater

Rye can pounce into a Thimble to send it across water. Foam marks the route it actually rolled. Walking in the foam raises swimming speed to 119% of land speed. Otter fins keep their faster stride. On ice the marks restore grip for a turn. Each mark lasts 2.75 seconds. A moving wake can catch one hostile dart, plus two each for Stormwater and Lotus shell. Sparks disappear when the last charge is spent. Movement continues to benefit until the foam disperses. Rolls started by a predator leave no protective path.

The first dawn brings two Needlebills to shallow shelves. A wading bird hears moving prey, splashing feet, a decoy or the fresh wake of a rolled Thimble. A stationary player or one walking with fins makes no splash. The ring locks when the bird lowers its bill. Only the marked 20-pixel circle is dangerous, and only at the instant of impact. Pounce at either end as the gold appears to counter. If a charged shell wake catches the jab, the bird takes damage and leaves a pear on the first such catch. The pair stop fishing while a guardian is near and fly away before the winter crossing.


## Badges and the tide

At dawn a guardian badge records the player’s action for that watch. Defeating the guardian keeps a combat time. Outlasting it gives a dawn badge and increments a separate count. Each badge has an accessible name. Matching profiles in Wildlife record best combat times and the number of times the player survived until dawn. The record is written immediately, so an unsuccessful later watch cannot erase a first victory.

A winning journal opens the Tide trail. The shoreline has the same three watches and optional winter extension. A separate seed pass carves a south flat, a west channel and an eastern inlet. Every 34 seconds the water sweeps inland then drains. Terrain, map and swimming use the same moving row boundary. High water floods all four clams. Low water exposes them. The wave leaves a sheltered first meal east of Rye, even on very watery seeds. Winter suspends the wave on the final shoreline.

Dry clams open when a pounce crosses the shell. A player-launched Thimble opens either colour. A fishing bird jabbing at Rye, a decoy or fresh foam can open a submerged clam, sparing the intended target. Wild rolls and strikes at wildlife give no credit. Each pearl grants one redraw and joins a string. Landing in water near a hunter fires one homing dart for each charged pearl. Otherwise the charges stay on the string. High tide refills it. Reaching spring with a full collection earns one seal even if the player continues through winter.

After the first dawn the rising and falling fronts can each bring one Glintsaw. It needs an uninterrupted wet lane. On the ebb it checks the permanent pool because the water is retreating. The bill follows the locked strip with no tracking. Dry feet are safe. A timely pounce or a charged Thimble wake can turn the fish back through other hunters. Both refill pearls. Only a pounce earns a counter, using the same once-per-pounce rule as a guardian or spore. The fish dives before any guardian wakes.


## A cry from the meadow

A first-day survey of 30 runs saw 221 nearby attacks on grazing animals, with 91 aimed at a Thimble. The player interrupted only eight of those while the animal still lived. A rescue needs time before the strike. In an ordinary grove a predator's chosen prey may now call out during the stalk. One animal calls at a time. The call lingers briefly if Rye draws the hunter away. A Thimble already has its shell, so pouncing still sends it rolling.

Cross the blue ring in a pounce or counter the hunter during its committed attack on the calling animal. The animal comes with you. It keeps its appearance, previous meals and identity throughout the rescue. It cannot die as collateral in the pounce or spend its favour on that very leap. A fresh pounce near a hunter invites its help. An empty leap keeps the guest with you.

| Friend | Answer |
| --- | --- |
| Skypip | A gust stuns nearby hunters and turns back darts. If the danger has passed by the time it arrives it circles back to Rye for another try. |
| Windhare | A digging strike unearths a moonfruit and two plums. |
| Lotus ray | A bubble gives Rye a shield, or mends a heart if a shield is already up. |

Each helper returns to graze and has a brief head start before anything can hurt it. No animal grants two favours. The ordinary grove and its Wild Forms support these calls. The Echo, Lantern and Tide trails have separate objectives. A guardian blocks new calls but a friend that came with Rye may still take part in the fight.


## Taking the grove home

Win or lose, choose **Portrait** to see Rye’s final coat. **Save PNG** writes the illustrated record locally. The seed and trail identify the crossing. One or two gold marks below each trait show the rank. Hatchlings, bee companions and the species Rye rescued appear with them. The lantern and tide trails also show the lights delivered and pearls collected.

The short line below the title comes from this run. For instance, a turn on Glintsaw outranks the raw pearl count. A winter finish records a timed defeat or a survival until dawn. If the expedition ends early, Rye can still remember helping an animal or finding a first meal. Opening and closing the print leaves the result, winter invitation and journal intact.

