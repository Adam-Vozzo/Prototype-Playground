# Driving HUD

The driver should recognize their car by the glow at the bottom of the screen. Aster gets an amber dial, Ibis gets ice blue and Tobi gets pale green. The red sector and its painted witness mark move with the engine limit. A small three-bar stamp ties the glass, stopwatch and callouts together.

## Behind the wheel

* **Read speed and gear together.** The amber gear has its own window. The ivory speed digits share one baseline and a fixed advance. Seven lamps fill as revs rise toward an upshift. The gear window lights for the actual shift and the lamps stay dark in top gear.
* **Read the three auxiliary needles independently.** BOOST shows available reserve. Its rim lights when boost is delivering power. HEAT shows engine heat and displays HOT on cutout. DISC follows the hotter of the two simulated brake assemblies. The temperature scales are relative, with no invented degrees or pressure units.
* **Look left for the result.** The LT-02 timer keeps the rank, distance and finish tape on one piece of smoked glass. The large phosphor digits count minutes and seconds. Smaller digits give hundredths. The running lamp is amber while waiting and mint on the clock. A red lamp indicates a dirty sprint or a relay with seven seconds or less remaining. In a wager the rival is the subject of “leads by” or “trails by”. The small coral triangle on the tape marks the rival. The white slash marks the player. A pass streak drains below its count.
* **Look ahead for the next decision.** The short display above the mirror counts the start lights down and reports the launch window. In portrait it sits under the radio so that a view change leaves the next turn legible. Nami shows the corner shape, side, suggested speed and an early warning when the following bend matters. Relay shows the lane and speed floor. Pair runs show the two halves of the exchange. The start prompt follows the active input device.
* **Keep the windscreen clear.** In the forward cockpit view a slim speed, gear, boost and heat display leaves the physical instruments visible. Looking back restores the external cluster where there is room. Narrow or short touch views keep the controls clear by moving the instruments above the pedals or using the slim display.

## Free roam

The LT-02 displays local game time in 24-hour format. The Q6 opens on the same minute. Both read the [night clock](../../src/prototypes/lowbeam/night-time.ts), which starts at 02:17, advances by a minute every 60 seconds in the world and stops while paused. The trip distance, pass count, yen and streak remain visible.

Under Picture, UI size sets the preferred scale for desktop instruments, the phone and walking controls. Small uses the original scale, Normal starts at 121% and Large at 136%. Each instrument still respects the available space. If the tachometer and accessory cluster would reach the rear lamps, fuel and condition move next to the map.

The two extra instruments show the car's remaining fuel and condition. Full is 100% on both. The petrol-blue pump turns amber and reads LOW at 20% fuel or less, then EMPTY at zero. The wrench reads REPAIR when damage reaches 50%. Its percentage still shows the condition left. Both work in cockpit view. Where the round pods would cover the car, a pair of small illuminated windows carries the same symbols and readings.

The sat-nav points up the road. The amber dart shows the car's heading relative to that road. The white end of the compass needle points north as the grid and road network turn. The small lamp on the lower bezel turns mint when a destination is set. Higher roads have a dark edge at a crossing. The white line is the current road and the mint line traces the GPS itinerary. A mint bullseye marks the destination. Night Owl stations use a blue pump, which turns mint when selected. A short leader keeps the pump clear of the car arrow on approach. The lower edge of the LCD gives the current road code and district, then the GPS destination and remaining road distance.

At 450 m to a split, both road codes, arrows and names come up together. The mint lens and LEFT or RIGHT tell you which way the GPS recommends. An amber index under the sign shows the lane you occupy on the split road. With no destination, both branches remain neutral. A result or temperature warning sits below the board. When a camera notice or a short display competes for that space, the message temporarily takes the place of the earnings row.

Crossing a sprint mark switches the main clock to the flying kilometre and counts down to its finish. The finish tape fills over those 1,000 metres. Contact turns the tape coral and changes the heading to SPRINT / HIT. After the run, the time of night and trip distance return while the result appears in the upper callout. Distances and speeds use the player's selected units.

## The equipment

The timer has a slightly raked case with a red lap switch, a memory key and a small running lamp. At narrow widths the switches move to the shoulder to keep the full time visible. The sat-nav has a knurled encoder, two small keys and speaker slots along the lower lip. These are details on the instrument faces. The actual controls are in the receiver at upper right and the touch pedals.

## References and decisions

* In the [publisher's chase still](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2707900/ss_882dbb5baeb6429bd4a45a38b21f6f9d0a2d87af.1920x1080.jpg) from [Night-Runners Prologue](https://store.steampowered.com/app/2707900/NIGHTRUNNERS_PROLOGUE/), different dial diameters and an italic timer give a busy interface a strong hierarchy. The [cockpit still](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2707900/ss_8c72f1c4ad77777c92e4252011a3358f03bc4a44.1920x1080.jpg) makes room for the car interior. A [player's report about cockpit readability](https://steamcommunity.com/app/2707900/discussions/0/4293690852335544473/) informed the choice to retain a small numerical speed and gear display.
* The [Defi 80 mm tachometer manual](https://www.defi-shop.com/wp-content/uploads/2025/05/adbf80ta.pdf#page=1) shows the physical depth, mounting angles and separately fitted indicator of an aftermarket gauge. [Defi's tachometer guide](https://defi.nippon-seiki.co.jp/knowledge/tacho/) discusses warning before the limiter. Those observations informed the stepped collars, individual pivots and staged shift lamps.
* [H. Kashima's 2003 lap timer project](https://kaele.com/~kashima/car/lap3/index.html) describes a separate vacuum fluorescent display and a timing sensor. That suggested a dedicated clock with its own light and a coarse digit grid. [Pioneer's May 2002 navigation range](https://global.pioneer/en/corp/news/press/index/1429) used compact in-car LCDs with anti-glare glass. Lowbeam's navigation receiver uses a dark recessed screen and a separate strip of controls below it.
* [Shutoko's guide signs](https://www.shutoko.jp/driving/convenience/guidance/) associate route marks and place names with the direction of travel. Lowbeam pairs its fictional road codes with large directional arrows and repeats the current code on the navigation glass.

All instrument faces, pointers, digits, symbols and road traces are drawn from local code. The labels use the game's bundled Oxanium and system monospace. There are no reference images or external downloads in the HUD.

## Runtime

`createGauges` owns its canvases. Dial faces, the timer body, the sat-nav housing and the two message windows use separate cached canvases. They redraw when their size, scale or font readiness changes. The stopwatch uses a small two-colour bitmap alphabet. Path geometry for the motorway is built on the first free roam draw from the supplied links. A spatial index selects nearby road paths. The HUD has no runtime import of the freeway layout.

The game owns camera changes, control selection, saving, replay and the full-screen navigator. Instrument movement uses the drive state and the simulation clock. Reduced motion removes the added movement on shifts and start lights, and keeps brief text alerts at full brightness. The readings themselves continue to update.

## Checks for future changes

1. At 450 m from the first fork, select Foundry Mile and drive on the right. W2 should be mint while the amber marker stays under E3. Change destination to East Gate and confirm that the recommendation changes independently.
2. Start a flying kilometre. The remaining distance should fall from 1,000 m and the clock should start at the crossing. Check the contact state, then cross the finish while another fork is visible. The result and guidance should be readable together.
3. Check the 320 × 560 touch view, the 390 × 844 gamepad view with an arrival button, and a 640 × 360 camera change while a route message is active. Keep the speed window and the map caption clear in each.
4. In a wager, pass the rival, change to cockpit and hold rear view. Confirm the rival moves from leading to trailing, the shift lamp agrees with the gear and the cockpit strip returns on release. Recheck with reduced motion and imperial units.
5. Approach a Night Owl station with exactly 20% fuel and 50% damage. Check both warnings, refill and repair, then confirm the two gauges return to 100%. Return to a wager to confirm that the pair is exclusive to Free roam.
6. Start a relay, a pair run and a time trial with keyboard, touch and gamepad. The start display should name the active input. A wager countdown should show the launch window and leave the centre of the road visible.
