# Slingkin

Fling a sprout from the mill at Shardwood to the mother tree in the Last Orchard. The story has **48 self-contained levels** across 12 zones. Each zone has four story levels and 12 optional challenges. Choose **Play** on the title screen to enter the Orchard beside your current zone. Sling into a numbered gate or tap it to enter a Story level. The gold star portal between gates 2 and 3 takes you to that zone’s **Bonus island**.

Open `#/slingkin` in Prototype Playground. For an offline copy, run `node scripts/build-slingkin.mjs` at the repository root and open `slingkin.local/Slingkin.html`. All art, type, music and sound effects run locally.

## Play

Pull the white sprout away from the intended landing. After 12 seconds of inactivity a hand briefly demonstrates the pull beside the sprout. Any input dismisses it. Release to launch, or drag back to the starting point to cancel. The dotted arc ends at the ring where you first touch down. Bounces, redirects and slides happen after that point.

The sprout turns to face its direction of travel on landing. On open ground a full pull slides about two body lengths in half a second. A half pull slides about one body length. Short hops settle quickly for small corrections. The sprout stays airborne longer on tight approaches to bridges and pads.

**Tap anywhere on the playfield** to stop a slide on ordinary ground. To chain another shot, grab the sprout itself and pull back before releasing. Time the catch to save a shot near water, or let the sprout coast through a gem first. A catch is free. Ice and launch pads carry you through.

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Aim and set power | Pull back on the sprout | Left and Right aim, Up and Down adjust power, Shift makes finer adjustments |
| Launch | Release | Space or Enter |
| Stop a slide | Tap or click anywhere on the playfield | Space or Enter |
| Orbit | Drag elsewhere | Q or E |
| Zoom | Wheel or pinch | − and +, 0 resets |
| Survey the route | Map button | M |
| Pause or cancel | Pause or return to the start of a pull | Esc |
| Restart this course | Retry | R |

The camera widens for a long shot and returns to your chosen zoom, between 45% and 220%. Behind scenery the white dots become hollow cyan rings. A shot into a tree, building or post loses forward speed and drops at the last spot with enough headroom for the next launch. A red X warns of a miss. Landing in a hazard costs a shot and returns you to the takeoff point with your pickups. Aim through gems and pink keepers to collect them in flight.

The marker at the edge points to the next required pickup or the orange flag. A lock means there is still something to do. The map keeps your camera bearing, marks the next objective with a dotted circle and shows solid footprints in gray. Land inside the flag ring once the objective is complete. At a relay, follow the numbers in order.

## A road through twelve zones

| Zone | What to try |
| --- | --- |
| Shardwood | Hop the stream or try the bridge to find a keeper. |
| Glassworks | Strike a pink spring squarely to continue along the same bearing. Line up two for a long rebound. |
| The Kilns | Fly over the red thorns. Leave a clear landing between their tips. |
| Rimewater | Allow for the extra slide after touching blue ice. |
| Kite Cliffs | The mint fans aim your next flight at the far bank and give you enough lift to clear a ravine. |
| Bellfoundry | Brass banks redirect the jump. A wide hit carries that offset through the turn. |
| Starwell | Violet doors take you directly to the other side. The gap between the rings collects nothing. |
| Honeyfen | Wax stops a chain and shortens your next pull. Take a short hop back to firm ground. |
| Tidegarden | Look for keepers away from the road. Combine ice and fans on the way back. |
| Night Market | Read the relay numbers before committing to a portal. |
| Ash Crater | Pick a launch line through the thorns and use the switchbacks. |
| The Last Orchard | Combine the earlier moves on the final climb. Bring the last keeper home. |

The four story routes in each zone grow from an average of 55 world units in Shardwood to 192 in the Last Orchard. Early forks teach shortcuts. From the Kilns onward, each zone builds toward its longest crossing. Launch pads narrow as the climbs get steeper, and the last shot in Home at Last strings together five launches to reach the mother tree.

Look for narrower paths and dotted branches on the map. There are 44 Story shortcuts and 24 Bonus shortcuts across the 12 zones. The low route through Cloverleaf trades gems for speed. In Double Tongue three banks volley you up one wall and two send you back down. In Home at Last you can skip a sticky climb and still collect every gem and rescue the keeper.

Watch the banks for hares, wrens, frogs, beetles, moths and bees. They keep moving during a shot and give the sprout and pickups space. You can fly straight through them. The four story levels in each zone visit different landmarks, from the Rimewater lighthouse and icehouse to the Bellfoundry clock and belfry.

## Bonus islands

The gold portal leads to twelve challenges in each zone. Each island uses all seven devices, even ones that turn up much later in the story. Watch the coloured squares at the bottom count the devices you hit in one shot. A violet mark shows where a portal drops you.

Try Jack in a Box in Shardwood. Hit the spring straight on to string together a fan and a bank and take all three gems in one pull. In Seed Spinner each petal has its own gem and a return portal. Choose the petals in relay order. The Last Orchard’s World Tour finishes with a six-device chain.

## Music

Each zone has an original instrumental loop. The track keeps playing between the grove, island and courses, then crossfades when you change zones. It drops in volume on pause and gives way to the chest or reunion fanfare. **Music** in Pause switches off just the score. **Sound** mutes the whole game. Both settings are saved.

## Gem chests and models

Your first three banked gems open a chest after a level. Each additional six open another chest. A clear banks the improvement to that level’s best gem count, so taking a one-gem score to three adds two to the meter. Story and Bonus both count. Your gem records, golden fruit and unlocked models are permanent.

Each chest holds a random 3D model you don’t own. The 24 prizes include 10 Classic, 7 Rare, 5 Epic and 2 Legendary models. Every remaining chest model has the same chance of appearing. The tier is shown above the prize and in the Models menu.

Watch the first silver rings around the chest for a hint. The models spin past in full colour. A mystery token hides the prize until the reel stops and the tier effects appear. Classic gets a lime starburst. Rare sets two blue gems in orbit. Epic raises a fan of violet crystals. Legendary unfolds golden wings on the final chimes and showers the sky with shooting stars. Skip and reduced motion show the finished pose. You can choose your model as soon as its name appears.

Choose **Equip now** to play as it, or **Continue** to keep your current model. Skip or Esc jumps straight to the reveal. **Models** is available from the Orchard and the pause menu. Select an unlocked model to hear its launch sound. Each model has its own pull, launch and landing sounds, plus matching takeoff particles, trails and impact effects. All 40 models use the same physics. An older save receives models for the gems it already has. Closing a chest mid-reveal keeps its prize for the next launch.

## Completion rewards

| Clear | Model | Fanfare |
| --- | --- | --- |
| 48 Story levels | Bloom | A flower opens in time with two sprays of bells. |
| 144 Bonus levels | Jackpot | Arcade lights pulse with a burst of chiptune chords. |
| All 192 levels | Solstice | A solar phoenix rises through fireworks in all twelve zone colours. |

A finish counts at any score. Extra gems, friends and golden fruit are optional. Select a locked model under **Models → Level completion** to check your progress. You can complete Story or Bonus first. The last clear earns both its route prize and Solstice.

Each award is saved before the reveal. A chest opens first, followed by any friend reunions, then each completion reward. **Equip now** changes your model and **Continue** keeps the current one. A reload resumes pending awards, including any already earned on an older save.

## The Orchard

**Rescue the four Story friends in a zone** to unlock its exclusive model. Bring each friend to the flag, in any order and across as many visits as you like. The four friends gather in the courtyard as you rescue them. Bonus friends count toward the Orchard population. Only Story friends fill the four places beside the model.

Each reunion has a fanfare and a choice to **Equip now** or **Continue**. If the same clear also earns a gem chest, the chest opens first and you keep both models. Returning players get credit for friends already rescued. **Keep all** accepts a backlog of reunions without changing your current model.

| Zone | Model | Zone | Model |
| --- | --- | --- | --- |
| Shardwood | Acorn | Starwell | Eclipse |
| Glassworks | Prism | Honeyfen | Nectar |
| The Kilns | Stoker | Tidegarden | Pinch |
| Rimewater | Floe | Night Market | Glimmer |
| Kite Cliffs | Gust | Ash Crater | Caldera |
| Bellfoundry | Ding | The Last Orchard | Pippin |

Follow the ring road to a neighbouring grove in two jumps, or take a path inwards to the Mother Tree. The gates light up when you reach a grove. While aiming, the name above a gate shows which level you’ll enter on touchdown. Finishing a short slide on the threshold also works.

The arrows beside the zone name and Page Up or Page Down move between groves. Choose **Orchard map** or press M to jump directly to any of the twelve groves or the Mother Tree. On the map, use the arrow keys and Enter. Tap a distant tree, landmark or dim gate to travel there. Tap the Mother Tree to open the map.

In a grove, press 1 to 4 for a Story gate or Enter for the highlighted level. The arrow keys aim a shot. Choose **Orchard** from a Story course to return to its grove. Orchard jumps are free. Re-enter your original level to pick up where you left off, even mid-jump.

Sling into the gold portal or tap it to visit the local island. Twelve gates run clockwise around its shore. Tap a gate or land on it to play. A rescued Bonus friend waits by that gate. The arrows beside the zone name move between islands. Choose **Bonus island** from a challenge to return to its island. Sling into the green sprout portal in the middle, tap it or press Esc to go back to the matching Orchard grove.

Each zone starts with a sapling that grows into a tree on your first clear. Each level can grow one golden fruit on its zone’s tree. To grow it, finish with all three gems and your friend in a single run within two shots over par. The game records your best shot count, gems and rescues separately.

Bonus levels also grow fruit. Clear all 48 story levels to finish the journey, or grow all 48 story fruit for the golden ending.

The game saves to local storage after landings. Closing the game mid-flight restores the last safe landing. Switching levels preserves unfinished runs. Retry clears only the current attempt. Older saves keep scores and compatible preferences. Checkpoints from earlier layouts are discarded because the ground and obstacles have moved. With storage disabled, progress lasts until you close or reload the game.

## Pacing and verification

The story route takes 393 shots in the automated par run and 424 on the golden fruit route. Including all 144 bonus levels brings these totals to 2,160 and 2,276. Five hours would mean an average of about eight seconds per shot on a complete golden fruit run. No timed human playthrough has established typical completion time.

See the [campaign plan](PLAN.md) and [playtest notes](PLAYTEST.md). Run the following at the root with Node 22.18 or newer.

```sh
node --test scripts/test-slingkin*.mjs
npm run build
node scripts/build-slingkin.mjs
node scripts/qa-slingkin-hub.mjs
node scripts/qa-slingkin-menus.mjs
node scripts/qa-slingkin-chests.mjs
node scripts/qa-slingkin-reunion.mjs
node scripts/qa-slingkin-completions.mjs
node scripts/qa-slingkin-landing.mjs
node scripts/qa-slingkin-music.mjs
node scripts/qa-slingkin.mjs --bonus --shortcut
node scripts/qa-slingkin.mjs --shortcut
node scripts/qa-slingkin.mjs --rescue
node scripts/qa-slingkin.mjs --touch
node scripts/qa-slingkin.mjs --bonus --rescue --shuffle
node scripts/qa-slingkin.mjs --bonus --touch
```

The browser runs need Playwright with Chromium. Set `SLINGKIN_PLAYWRIGHT` to the package directory if installed elsewhere. A URL ending in `?test&level=0#/slingkin` starts the level with that zero-based save ID, disables storage and exposes shot telemetry on the canvas. The offline file accepts the same query without the hash.

## Renderer and sources

The terrain is a grid of solid quarter-unit columns. The renderer traverses each sight line, drawing filled caps and walls with one depth sample per pixel. The same column heights govern landing, sliding and water. Individual water cells have no outlines. Neutral materials define the land and the buildings. Small areas of neon call out pad types, objectives, pickups and zone details.

The buildings, trees, rocks and rotating sails are three-dimensional voxel volumes with a shared voxel size. The renderer traces rays through occupied cells and caches the result until the viewing angle, pitch or scale changes. The static buildings and trees use those same cells for collisions. The turning sails, small plants and bridge posts are decorative. The rounded models have bevelled 3D bodies that squash and roll around the axis of flight. The pink friend in the world and its icons share a single 3D model.

The project began with the [SpriteCook stacking guide](https://www.spritecook.ai/blog/sprite-stacking-pixel-art). The black silhouettes, white faces and bright accents draw on the graphic language of [(the) Gnorp Apologue](https://store.steampowered.com/app/1473350/the_Gnorp_Apologue/). All models and art are generated in the game. Jersey and Lucide are bundled with their licences.
