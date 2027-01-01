# Chimefall

## First watch

Tap or hold the bell. Six drops fall, bounce on a narrow deck and roll into lower columns. The two sootlings collect actual pieces, turn toward the forge, then deposit them. The wallet changes at the furnace mouth. Drag from the bell onto the bridge to switch from ringing to sweeping, which throws a group of pieces home.

On the next turn there might be no loose gold, a big heap, or an idle crew at the forge. A ringer keeps the bell moving. A sootling increases the number of round trips. A basket increases how much fits in one trip. Gold leaf raises the value paid by the forge. The heap can be useful. A charged peal sends it home and calls down extra drops. Each drop delivered outside a peal stores one ember, up to 24,000. At the instant of a peal, the forge heats one loose drop per ember, starting at its end of the bridge. The glowing edge of the pile marks that boundary. Hot drops pay twice the ordinary price or four times with Flare. Cool drops fly home silver and pay base value. Every pair of leftover embers casts one more hot bonus drop. The upper windows burn brighter as this surplus builds.

A clear bridge always earns a fresh shower worth at least three strikes. Each awakened peak adds another strike’s worth. All bonus drops earn the hot price. The displayed quote uses the current base value. If the rush may expire before the last arrival it shows the lower, guaranteed value. The actual price is settled when the drops reach the furnace.

## Machines

The first peak opens a second shop. Moonmoths fly above the bridge, the flywheel drives a larger shower, the lodestone intercepts a fraction of the shower and the blast pipe kicks waiting drops into the forge. The second peak opens a rail underneath the walking deck. The train sweeps the bridge grates on its return trip. Cargo pays double by default. Hold the bell when the engine passes below for four times its value. Tap the bell or the engine as its roof turns green to signal seven times the value. Clearing every drop immediately can leave the train empty.

Six summit choices change which part of this circuit has the most leverage. Spending never reduces a peak's progress. The third and fifth gifts also send the foundry into different terrain. Each gift lights its own lantern over the valley. The last peak brings daylight. Recasting starts the crew again with an extra gold per drop in each new foundry.

## Current controls

Press or hold on the bell, sweep the bridge, or drag from one to the other. Space rings, S sweeps, P peals, M swaps shops after the first peak, T switches the loading gate, and keys 1–4 buy from left to right. Esc opens the menu. The stones over the furnace light as the peal charges. Tap the lit arch to set off a peal. Your gold counter opens the ledger directly. The train's hopper reserves a third of new landings while there is space in the carriage. The gate can be closed without spilling the reserved drops. A fresh signal also doubles non-rail income for six seconds. A player can peal during this window to turn the sudden burst of light into a larger sale. Settings include tap-to-toggle, motion reduction, and separate music and effects controls.

Progress is saved locally. Both the device and tab copies are checked separately. The newest valid timestamp wins, even if it belongs to a new game. A hidden page keeps the timestamp of its last real change. A stale tab picks up newer device progress when it returns. The player can deliberately replace a run with a new game or restore a file from Settings.

Away earnings cover up to eight hours. The first minute runs the same fixed steps as visible play. Longer absences estimate whole train trips from a live sample of deliveries after the current rush, peak or echo has passed. An unpowered Hotfoot crew gets a longer trial. If it is exhausting a stockpile, another sample measures what the remaining sparks can sustain. Undelivered production stays on the deck. Freight and moving cargo continue in phase through the last trip. No one buys tools, chooses gifts, triggers a peal or launches a ship while away. An already committed Rime moth echo can land. The menu pauses simulation.

## Crew and traffic

At seven sootlings the forge opens a second receiving hatch. Returning crews climb to it on a raised deck. Outbound workers remain below, moths turn at a landing near the furnace roof and the lodestone attracts a separate turquoise stream. The busiest teams travel in close formation around a visible leader. Each individual still has to reach the pile, take an available load and get it home. At eight sootlings the hire button starts recruiting three at once. At six moonmoths, it hires two at once. The button displays the combined price, including the same increases as individual hires. A Hotfoot crew sends a visible spark to the shell after every fourth walking delivery. The four lights around the furnace count those deliveries. With enough small baskets, the sparks can keep the bell ringing on their own.

## Balance checks

The simulation in scripts/balance-chimefall.mjs buys the cheapest available tool every 0.8 seconds. With --all it follows all 64 gift combinations under four policies. Idle means releasing the bell after buying a ringer and making no manual peals. Hold uses a held strike and peals on charge. Freight adds the hopper. Signal adds perfect rail timing. These runs compare the same deterministic inputs across builds. They omit the time a player spends considering each gift.

A first sweep showed a 264-second gap between the quickest and slowest sustained-hold routes. Giving Hotfoot its return spark, strengthening specialised delivery gifts and increasing later targets brought that gap down to 151 seconds. Mean completion times on that pass were 565 seconds for idle, 431 for hold, 407 for freight and 285 for signal. Those figures predate ember storage and grouped hiring. The first seven milestones now ask for 180, 2,250, 28,000, 300,000, 3.5 million, 27 million and 185 million lifetime gold in a single foundry.

Later tests gave Gold leaf priority and made one purchase every 1.5 seconds. Before the ember change, a small crew relying on peals reached dawn in 137 seconds and the mixed crew in 232. After the change the same scripts took 176 and 172 seconds respectively. A ground and freight crew took 139 seconds. Leaving the baskets at their smallest size on the sparse route took 251 seconds. Switching from constant peals to well-timed train rushes cut that last run to 161 seconds.

## Coming back

A visited valley adds a visitor to the roost. On recasting, pick one companion for the next ascent. The fastest time to call the dawn and the list of visited valleys carry over. Spending more time with the crew after dawn does not change the recorded time. The two travel choices on each ascent let a player meet all four companions by taking the opposite routes next time.

| Companion | Route | Job |
| --- | --- | --- |
| Tide tern | Hushwater Bay | Reserves a basket on the bridge, swoops in and flies it home for sixfold value. A save keeps both the basket and the bird's progress. |
| Ember drake | Cinder Basin | Breathes on the shell every eighth blow. The tripled shower combines with Twin strike every 24 blows. |
| Rime moth | The Northworks | Repeats each peal two seconds later. The repeat also pays for any heap that formed since the first peal and preserves the new charge. |
| Brass owl | The Hanging City | Brings the railway to a fresh game and signals a fourfold fare on approach. A precise fresh press upgrades the fare and starts nine seconds of double gold. |

## The bellship

After Dawnspire, the crew can stay, recast immediately or open the shipyard. The camera pulls back to show a dry dock above the forge. Each delivery still pays the full price. The lift takes leftover material to the hull, canopy and boiler. Walking loads, tern baskets and railway cargo give four times the normal hull work. Moonmoths and sweeps give four times the canopy work and magnets give three times. Blast pipes and freight earn five times the boiler work and peals give nine times. Every other source still contributes.

Every 0.69 seconds, a loaded car can take 1,024 work units for each section up the mast. The trip takes 1.04 seconds. A new crew adds half the starting collection rate and half the original capacity to its section. New hires cost 8 million, 42 million then 155 million gold. If the last pieces are on a lift, the corresponding hire closes. The slowest section and its most useful deliveries appear in the dock. The player launches when all three parts are in place. Later climbs begin with one automatic ringer, and a pennant on the furnace marks the voyage. The player can immediately close the game after a recast and the new crew will still earn gold.

Each launch records a time for its companion. The clock begins on the first frame of the climb and stops when the last lift lands. Waiting to launch leaves the time untouched. Recasting preserves the fastest completed trip with each companion. The roost shows this time beside the chosen visitor.

Four pairs of contrasting gift routes in scripts/yard-chimefall.mjs serve as a pacing check. With no lift limit one route finished in 20 seconds. With the physical limit, an active shipyard took 60–92 seconds. An unattended one took 117–184 seconds. An away shift can finish the work but the ship waits for the player to launch it.

## Companion colors

The first launch opens four optional designs. Each follows one companion. Ordinary actions earn the marks, with no separate start switch. Recasting or changing companions retains the marks. Wearing a design never changes cash, cargo, goals or the active companion. Open Companions to fly an earned design or put the original canvas back.

| Design | How the crew earns it | What to watch |
| --- | --- | --- |
| High tide | The tern brings back eight baskets containing at least 24 drops apiece. | A loaded net shines during the dive. Larger baskets raise the tern’s capacity too. |
| Wildfire | Ten of the drake’s eighth blows come from the player. | The arc above the drake lights up on each blow. Holding the bell works. Automatic blows still feed the ordinary fire breath. |
| Frost flower | Six moth echoes find at least 64 loose drops each. | Fill the small bar over the moth by ringing through the two-second delay. |
| Night express | Five well-signalled trains deliver at least half a carriage. | Reserve freight and make a fresh strike when the owl signals. The lamp warms as the target load comes aboard. |

In a single five-climb test, the first skyship unlocked the tailor. The other four runs earned Wildfire at 35.6 seconds, High tide at 43.9, Frost flower at 45.1 and Night express at 62.8. Each run used the ordinary purchase and gift rules from a saved crew. The order and increasing value of each drop matter. A later browser pass flew Night express with the tern, cleared the design and verified the other designs were still available.


When all four designs have been earned, a launch brings a formation of companions’ ships with it. Three escort the chosen colors on the flagship. Four appear if the player prefers the original ship. After the launch animation, Replay flight in the flight log starts only the animation again. Launch count, rewards, times, gold and current production are untouched. The crew stays in formation when reduced motion is on.


## Three sky voyages

A launch opens the Lantern Run in the menu and at the dock. This is an independent workshop on the bellship. Each course keeps unfinished work, parts on cables and crew positions separately. Recasting leaves that work safe. While the deck is visible the foundry keeps producing. Away time applies to the foundry. Voyage time advances while steering or watching the deck.

Three sootlings always work one station each. Send two apprentices with the Glass, Rigging or Flame buttons or the keys 1, 2 and 3. One helper arriving doubles that station’s speed. Two triple it. At normal speed the glassblower needs 4.1 seconds to make a piece, the burner 3.8 and Rigging 6.8 for a lantern. Each new part takes 0.72 seconds to travel. The rack and its cable fit six items between them. A lantern draws from both racks when work begins. Each island changes the order. Press Ring, 4 or Space to double all work for 3.35 seconds. The bell recharges in 13.5 seconds.

| Course | Orders in glass and flame | Added rule | Time with no input | Time with active steering |
| --- | --- | --- | --- | --- |
| Pearl Shoals | Four each of 2+1, 1+2 and 1+1 | Watch both racks | 86.3 s | 43.3 s |
| Thunderhead | Five each of 1+2, 2+2 and 3+1 | A bolt hits every seven seconds. Both apprentices at the marked station catch a free burst. | 101.1 s | 58.2 s |
| Star Orchard | Six each of 2+2, 1+3 and 3+1 | Help finish a job at each station. A set of three flowers releases an extra light. | 162.4 s | 50.7 s |

These are sample results from scripts/sail-chimefall.mjs. Active steering checks for a bottleneck four times each second and favours lightning or blossoms when available. Each score stops at the final launch. An old best stays in the chart while a new trip is underway. The routes spend no valley currency.


### Two lights on one crossing

A blossom can grow at the instant the crew finishes an ordinary lantern. Both count toward the voyage. The flower lantern takes a deeper curve below the keel. When the ordinary light fills the old island, the next light waits until the first lands, then departs while the new island moves in. This delay changes no ingredients, recipes or final times. The outgoing parcels survive a save. During reduced motion, all sockets reflect the count immediately.

### Reading the next gift

The gift panels project basket sizes, moth loads, the chance of a midair catch, the size of a shower and the automatic ringer rate from your current purchases. The figures describe the moment of choice. Later purchases raise the affected values too.

## Bellwick

Launch the first ship to open Bellwick in the menu and the aloft dock. The town turns the slag left by ordinary deliveries into crates of building stone. The foundry keeps all its gold. The store can hold 512 full crates. Every 240 drops make one crate.

Choose the first street to start service. Subsequent choices take effect with the next load. A train already on the line keeps its destination and cargo. After a street finishes its bell, the builders take the next open site clockwise. Town orders, actual construction and an unfinished train trip survive a recast. The foundry continues to run during a visit to Bellwick. The train continues to work while the player is away, up to the same eight-hour limit as the foundry.

| Street | Route gift that opens it | Deliveries that send twice as much stone | Last tower |
| --- | --- | --- | --- |
| Tide Quay | Echo chamber at Spindle | Sootlings and the tern | Harbor bell |
| Kiln Row | Flare at Spindle | Peals and blast pipes | Ember bell |
| Rime Hill | Toll stamps at Hollow Crown | Moonmoths, magnets and sweeps | Glass bell |
| Clock End | Sky tax at Hollow Crown | Train cargo | Clock bell |

Click a street’s card or press 1–4 to choose the next destination. Each train holds three crates plus one per visit to that region, up to three visits, one per finished bell and one for a matching companion. A train leaves as soon as there is a full crate to carry. It takes 6.4 seconds to complete its journey. A tap on the engine or a fresh press of Space during the green signal roughly two-fifths of the way through the trip doubles the work. The first building needs 12 units of work. Each subsequent one opens at a cumulative total of 38, 92, 198 and 360 units. Switching streets keeps the work already done.

Tap a roof or press Z to look closer. The street is remembered without changing the current order. At four bells, call the festival. A passenger train carries the residents and the freight engine in every future valley gets a gold finish.

## Hand sweep

Holding S, dragging downward from the bell and pressing on a heap all use the same tool. The brass blade takes the closest occupied column and then tries six neighbours either side, alternating left and right. Each cast can send five drops plus one per purchased basket toward the furnace. An automatic blast pipe still chooses its own target and uses its own capacity. Only an arrival pays.

The bell and blade have separate timers so the first stroke can follow a blow in the same simulation step. The game records both timers in new saves. Older files resume with the scoop ready. The prompt under the bridge appears once a first delivery has reached the forge and at least 18 drops are waiting. The first hand delivery retires it. In tap-to-toggle mode a second tap stops the action.

In a repeatable active run, the hand moved from bell to bridge for just over a second every ten seconds. The older shared timer allowed 56 casts. The independent timers allowed 81, with 277,594 lifetime gold at 90 seconds against 274,904 before the change. Both reached three peaks with eight peals and three train signals. This measures one sequence of purchases. Changing the player's priorities changes the result.

## Releasing a peal

Every drop committed to a peal leaves the ordinary heap immediately. Neither a porter nor the next train can claim it a second time. The release sweeps from the furnace side of the bridge toward the tower. Each drop waits until this moving front reaches its layer and then follows a parabola fitted to its existing payment deadline. The downward force and launch velocity are chosen together. A short late throw cannot arrive after the long arc when the two have the same deadline. Older saves without a release delay retain their original trajectories.


## Night Post

Finish all four Bellwick bells and a Lantern Run. Bellwick's passenger line acquires a mail car. The Bellship starts a route of its own. The town uses one spare crate at each departure and trades it for one sealed letter after three minutes. The automatic circuit visits all lit islands in order. A direct route keeps returning to one island. A new order takes effect on the next departure. Launch, departure, arrival, the latest catch and opening the post are separate events.

Every player-flown Lantern Run brings an additional letter from its own destination, including repeat trips. Older saves receive a single letter for each completed course shown in the atlas. Stamps and letters belong to the town. They survive changing the crew, changing courses and recasting. Each island has a separate postmark.

| Stamp | Where the extra gold comes from |
| --- | --- |
| Pearl shell | Walking crews, the tern and rail freight |
| Storm bolt | Moonmoths, magnets and blast pipes |
| Orchard flower | Peals and hand sweeps |

Open the post with N, the envelope on the bridge or the Post button at Bellwick. A single confirmation opens every waiting letter, installs the selected lamps and places the next order. Leave the postbook before confirming to discard the proposed changes. After opening the letters, tap the lamps themselves to switch or change the next island.

Opening 1, 4, 12 and 36 letters from an island lights one, two, three and finally four lamps. Each lit lamp adds 25% to its own group. Only one group earns extra gold at a time. Quarter coins carry over from one parcel to the next on the same delivery route, so four little porter packets receive the same premium as a single bundle of four. The ledger includes the bonus in the original route and shows cumulative extra pay for the selected set. Unopened mail never silently changes a player's build.

### Catching a pouch

Clock End’s clerk can lower a mail pouch before the last carriage arrives. Select the glowing bag or press F during the 2.2 second approach. The arm makes contact about 11.4 seconds into the 15-second passenger service. Every third catch earns one extra sealed letter for the island in service. A hook already lowered completes its exchange after leaving the town, even across a recast. Later trains pass empty unless the player calls the clerk again. Space still calls the festival.

### A one-hour return

A three-course trip followed by a one-hour shift with a full Bellwick store gave 23 letters, eight each for Pearl and Storm and seven from the Orchard. After eight hours there were 163. The overnight limit remains eight hours. One unhurried lantern trip takes a different amount of time on each route. Personal best times still count only the time spent aboard that island voyage.

The hour test also found a specific error in the old projection. After a recast, a lone ringer could outproduce the two carriers. At first they had to walk most of the way across the bridge. Later the same carriers reached a growing heap much sooner. Sampling the short opening alone credited only 8,104 of the 10,032 deliveries on a test seed. The replacement measures several stages of the working slope, preserving its actual profile between samples, and credited 10,015. On six starting seeds per crew, the final one-hour results ranged from 98.0% to 101.9% of the corresponding uninterrupted earnings. Other purchases, route choices, shorter absences and overnight shifts can give different errors.
