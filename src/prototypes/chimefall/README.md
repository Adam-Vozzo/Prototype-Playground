# Chimefall

An incremental bellfoundry in a mountain valley. Ring the bronze shell, let your sootlings carry the gold home and spend it to automate the foundry. Every delivery counts toward the next peak, even after the gold is spent. The last peak opens daybreak, a flying workshop and the option to start another climb with a companion.

## Playing

Open the Chimefall card in the playground. The standalone game in `chimefall.local/Chimefall.html` also works offline. It embeds the original drawings, font, effects and scores. The stage responds to a mouse, touch or keyboard.

| Control | Action |
| --- | --- |
| Hold the bell or Space | Ring repeatedly. A fresh press as the train passes the bell pays a higher fare. |
| Hold the heap or S | Throw loose gold into the forge. Drag down from the bell to switch actions. |
| P or tap the lit furnace | Clear the heap. Hot drops and a bonus shower earn a premium. |
| M | Change the four tools for sale. Machines first appear after Ember Hill. |
| 1–4 | Buy the tool in that position. The shipyard's fourth button opens plans or launches the ready ship. |
| T | After Moonrise, hold back a third of new landings for the train. |
| N | After four town bells and a Lantern Run, open Night Post. |
| Z or the menu landscape | Look through the live spyglass. In Bellwick, Z still zooms to a street. |
| Tap the passing engine | Signal when its roof flashes green. A perfect signal doubles other sales for a short time. |
| Tap your gold | Open the forge ledger. |
| Esc | Open the menu or return to the valley. |
| Tab, Enter or Space | Move focus and operate buttons with the keyboard. |

If a long hold is uncomfortable, turn on tap-to-toggle in Settings. A second press stops the action. A tap during the signal window upgrades the fare without stopping the bell. Settings also offers reduced motion and separate music and effects levels. A browser may need one interaction to begin audio.

The glowing edge of the heap marks the drops a peal will heat. Each drop delivered between peals stores one ember. A peal spends one ember per hot drop, starting at the furnace end, and casts an extra bonus drop for each spare pair. The bonus always pays at least double. The ledger explains the quote and shows which routes earned your gold.

## Live spyglass

Press Z while in the valley or select the landscape in the menu. Left and right arrows move between the sky bell, first sootling and furnace. Hiring a larger crew and opening the railway and shipyard add more views. Drag the scene to explore. The magnification button switches between two scales. Reduced motion keeps each camera still.

Wake a peak and open its progress list to **Play the lights**. Each lamp adds a different bronze voice. Swipe from one lamp to the next, touch several at once or press 1–7 in the Seven peaks view. After the Bellship leaves, watch the lookout answer with the flags. The lights are free to play and have no score.

The foundry continues working. You can ring, signal or set off a peal while watching. The camera button saves the current view as a PNG on your device. It uses the live game pixels without the controls or any added artwork. Press Z or Escape to return.

The menu pauses the foundry. Settings can export and restore a JSON save. The game also writes a local checkpoint every five seconds, on important choices and when you leave. The newest valid device or tab save wins. The first minute away runs the actual simulation. For longer absences, up to eight hours, the game measures complete rail trips and estimates throughput for that crew. An unattended crew never spends gold or picks a gift. A browser profile, its storage rules and the address or file being opened determine which local checkpoint is available. Use a downloaded copy when moving between browsers or between the standalone game and playground.

After waking seven peaks, open the shipyard or recast with a companion. A first launch earns every future crew a ringer, so the foundry can work from the moment of a recast. Each companion keeps a personal best from the start of a climb to the final lift. After a first launch, the tern, drake, moth and owl each have a separate optional task to earn a pennant and matching airship sail. Open Companions in the menu to see the task, progress and a preview. Keep a favorite design even when travelling with a different companion.

Earn all four colors and the other crews fly alongside your bellship. Open Aloft after the ships depart to replay the flight. The flight log, records and rewards stay the same. Reduced motion keeps the ships together above the platform.

## The Lantern Run

Launching the first ship opens three voluntary sky voyages. Choose Lantern Run in the menu or at the dock. Send two apprentices to a station by selecting the workbench or pressing 1 for Glass, 2 for Rigging or 3 for Flame. They cross the deck in white-feathered hoods. Two trolleys carry the glass and flame along overhead cables to their racks. Rigging starts a lantern as soon as both ingredients arrive in the right amounts. Press 4 or Space to ring the hanging bell and double all work briefly.

Follow the recipe at Pearl Shoals, catch bolts at Thunderhead and earn flowering lanterns at the Star Orchard. A finished route brings an ornament back to the crown of the valley bell. Choose Valley or press Escape to leave at any time. Your foundry continues producing during voyages. Each voyage waits for you to return, even if you recast.

## Bellwick

Open Bellwick from the aloft dock or the menu after launching a ship. Press 1–4 to send the train to a street you have discovered. The four streets match the four destinations reached at Spindle and Hollow Crown. A matching companion and repeat visits let the train carry more. Tap a roof or press Z to inspect a street.

The town uses stone left over from foundry deliveries. The train keeps working while you are away. Tap the engine while it shines green, or press Space, to double the load. Build all four bells to call the festival and gild future freight engines. Your buildings, standing order and even the crates in transit stay with you when you recast.

## Night Post

Build all four bells and finish a Lantern Run. The Bellship now carries a spare crate from Bellwick to a lit island every three minutes. It works between climbs and while you’re away. Each trip brings one letter home. Flying the course yourself brings an extra letter.

Tap the envelope or press N to open all your letters and choose one set of lamps. Pearl lamps pay more for sootlings, the tern and freight. Storm lamps boost moths, magnets and pipes. Orchard lamps boost peals and hand sweeps. Each island lights its four lamps at 1, 4, 12 and 36 letters. Each lit lamp adds 25% to that group’s earnings. Tap the lamps to switch between groups or change the Bellship’s next destination. Any crate on board finishes the journey it began.

In Bellwick, watch the last carriage. When the pouch glows at Clock End, tap it or press F. The clerk lowers the catcher arm. Every three catches add a letter to the next post. Space still calls the festival.

## Structure

- `world.ts` advances the foundry at 60 fixed simulation steps per second. Cargo travels in separate moving, waiting, reserved and delivered states. A busy trajectory can carry several drops.
- `companions.ts`, `rail.ts`, `ledger.ts` and `yard.ts` handle the longer journey, railway, revenue and construction. `save.ts` validates files, `storage.ts` handles competing checkpoints and `sleep.ts` advances the away shift.
- `voyage.ts` holds the optional courses and their records. `airdeck.ts` and `skyisles.ts` paint the airship and islands. `navigation.ts` handles their controls and journey chart.
- `town.ts` manages the street orders, building milestones and cargo train. `civic.ts` handles the town controls. `townview.ts`, `townfield.ts`, `townhouse.ts` and `residents.ts` draw the four districts and their inhabitants.
- `nightpost.ts` keeps the postal circuit, unopened letters and credits. `mailroom.ts` and `postage.ts` show the route options. `postoffice.ts` draws the loading dock at Clock End. `mailflight.ts` flies the Bellship over the valley and hangs the selected lamps below the bridge.
- `heap.ts` renders the two textures of hot and cool gold and the rolling front of a peal. `scoop.ts` draws the operator pushing the hand sweep.
- `striker.ts` times the hammer’s return against the next strike. `actors.ts` and `traffic.ts` draw the workers, suspended load, riders and capstan crew.
- `spyglass.ts` frames the running scene, tracks the chosen subject and exports a whole-pixel enlargement on request.
- `scene.ts` composites pixel art into one low-resolution canvas. Static buildings, castings, backdrops and fabric are cached. The active loads, people, birds, lanterns and wakes are drawn at their real positions.
- `interface.ts`, `shipshop.ts` and `roost.ts` use native controls. `index.ts` handles input, audio lifecycle, resize, time and saves.
- `sound.ts` uses five original effects reels and short synthesised transients. Bellwick loads its own sounds on first entry. `weather.ts` mixes four stereo environments from a sixth reel. `score.ts` blends Nightshift in the valley with Lantern on the deck. Both are original instrumentals made with Sound. The music control adjusts both tracks without changing the system mixer.

## Local checks

Use Node 24 and the repository's installed dependencies. On this workstation run each command separately through the shared CPU limiter.

```powershell
./three-nights.local/limit.exe 4 node --test --test-concurrency=1 scripts/test-chimefall.mjs
./three-nights.local/limit.exe 4 node scripts/build-chimefall.mjs
$env:CHIMEFALL_URL=([uri](Resolve-Path 'chimefall.local/Chimefall.html').Path).AbsoluteUri
./three-nights.local/limit.exe 4 node scripts/qa-chimefall.mjs all
./three-nights.local/limit.exe 4 node scripts/profile-chimefall.mjs
```

The build also writes `chimefall.local/studio/index.html`. Its date stamp and the tuning panel opened by the key above Tab are exclusive to the test build. The studio browser check requires pointing `CHIMEFALL_URL` to that file and passing `studio` in place of `all`. The game build does not show the panel.

Run `scripts/town-chimefall.mjs metro phone` after the five-climb test to check a moving train, load doubling and rerouting on a 320-pixel phone. `finished wide` and `film wide` check the completed town and capture a festival. The opening checkpoints in `scripts/prologue-chimefall.mjs` take `opening`, `sweep`, `middle` and `late` for the first strike, six seconds, 45 seconds and 90 seconds respectively.

Run `scripts/post-chimefall.mjs home phone` for a one-hour return, the 320-pixel postbook, a mail flight, free switching and the next route. Use `city wide` for a complete eight-hour shift or `one phone` to check the first available flight. `catch phone` and `catchKey wide` check the mail crane.

Run `scripts/stroke-chimefall.mjs manual` to track the hammer’s position while holding and releasing the bell. Also try `auto`, `combined` and `phone`. The related `scripts/swing-chimefall.mjs` records a short real-time clip with the actual stereo mix.

Use `scripts/handoff-chimefall.mjs walking` or `raised` to compare basket unloads and the porter return chute. For close views and local photo downloads, use `scripts/glass-chimefall.mjs foundry phone` or `vessel wide`. The second case needs the ready ship from the five-climb run.

Run `scripts/gifts-chimefall.mjs 320` for the complete set of queued gift choices. The dock labels and their prices are covered by `scripts/marks-chimefall.mjs deck` and its phone, touch, short and yard cases. The audio check `scripts/listen-chimefall.mjs voyage-switch-quick` records the shared browser master and checks music position, muting and crossfades in both directions.

The five-climb run in `scripts/colors-chimefall.mjs all` earns the four designs and produces a saved ship ready to fly. Run `scripts/parade-chimefall.mjs` against that crew to check the launch, four viewports, replay, and very wide screens. Run `scripts/voyages-chimefall.mjs` with the same save to check the three routes and their separate checkpoints. Pass `finish` for the arrivals and three souvenirs. Additional scripts check browser returns in two tabs, compare gift routes, inspect Dawnspire, benchmark the shipyard, record the muted Web Audio master and gather comparison clips. They keep their generated files in `chimefall.local/`. The private reference library and harvested frames are excluded from both builds. See the design notes under `docs/chimefall` for research, attribution and balance checks.
