# Last Service

[Play the night shift](https://adam-vozzo.github.io/Prototype-Playground/#/last-service) · [Visual comparisons and handling clips](https://adam-vozzo.github.io/Prototype-Playground/last-service-review/) · [Source](../../src/prototypes/last-service)

![Irena on the motorcycle over Bytom](../../public/last-service-review/title.webp)

The last ticket out of Bytom costs one implant. Its owner used to be the voice on the train.

### Controls

Use **WASD** to walk or ride, the mouse to look and **E** to talk, board, park or collect something. If pointer lock is unavailable, drag to look. Arrow keys also turn. Hold **Shift** to sprint or boost. At lift-off the bike faces the departure route. Light steering assistance follows bends when you release the steering controls and keep accelerating. The bike follows the road height. **R** and **C** adjust altitude, **Space** brakes. Come to rest above a deck to dismount.

On foot, **Space** jumps, **Ctrl** crouches and **G** switches to a chase view. **Q** toggles the scanner. Hold the carrier in view for about 0.8 seconds. **F** draws or stows the pistol. Hold left mouse or **X** to charge and release to fire. Get close with the weapon stowed to hear Zofia out. Move across the inspectors’ line of fire when their lenses open.

**J** reads the warrant. **T** changes the return destination once you have the chip. **P** pauses. **V** toggles extra feedback, including audio. The pause menu also offers a sound toggle. Reduced motion suppresses camera kick, shake and impact holds.

On touch, drag on the left to move, farther to boost and on the right to look. Use the lower buttons for actions and the pause menu to read the warrant or switch routes.

### A railway built like a night ferry

[Compare the playable builds](https://adam-vozzo.github.io/Prototype-Playground/last-service-review/) · [Instruments](https://adam-vozzo.github.io/Prototype-Playground/last-service-review/#instruments) · [Ending spoilers](https://adam-vozzo.github.io/Prototype-Playground/last-service-review/#broadcast)

The previous city borrowed its green lighting, orange signage, repeated window grids and institutional posters too heavily from Peripeteia. The new route keeps the fall into bright fog. Its upper districts borrow the shapes of ocean liners, with curved bows, porthole decks and tall stacks. The old ferry posters lead into the glass liner at Dom. Each of its two decks has 23 windows. The three station clocks are stopped at five.

The [Ringwyrm screenshots](https://store.steampowered.com/app/4982940/Ringwyrm/) group the portrait and ammunition in worn corner pieces. Peripeteia's equipment screens recess their controls. The railway instruments use [original generated textures](../../tools/last-service/instruments.py) for enamel, paper stock, inset glass and brass. Run the generator with Python, Pillow and NumPy. Passing an arch drops a semaphore, changes the lights, punches the paper and sounds the confirmation. Reduced motion skips the paper kick and arm travel. The dial tracks velocity, scan progress and coil charge, with a numerical readout alongside.

An independent reviewer called out the radio caption covering the clock, the mirrored baggage counters and a downward camera angle that hid the radio landing deck. The latest pass moved wide-screen announcements below the objective, replaced the west counter with a coffee stall and changed the climb and chase camera over the gap. The two views below use the same assisted route.

| Before the camera change | Earlier climb and level approach |
| --- | --- |
| ![Radio deck obscured](../../public/last-service-review/early-flight.webp) | ![Radio mast in sight](../../public/last-service-review/flight.webp) |

### One commission, four outcomes

The clock advances with the investigation and waits at story beats. There is no real-time failure at five. The clerk gives you a destination and a description. The silent stretch of wet road lets the station announcement take on a second meaning. At Dom, asking a commuter about the operator and scanning a signal have separate purposes. One tells you where to look. The other releases the weapon interlock.

| Night window | Crossing |
| --- | --- |
| ![Clerk](../../public/last-service-review/clerk.webp) | ![Road](../../public/last-service-review/road.webp) |
| **A conversation** | **An active inspector** |
| ![Switch operator](../../public/last-service-review/talk.webp) | ![Inspector preparing to shoot](../../public/last-service-review/sentry.webp) |

### A second job on the way to Dom

Each signal arch stamps your warrant once. Fly through all three below the light and negotiate with Zofia for a quiet exit. You can miss an arch, turn around and try again. The clearance carries over to a market retry. A direct flight across the gap skips the arches.

![The first gate at daybreak](../../public/last-service-review/road.webp)

Without clearance, taking the chip wakes the inspectors. In scanner mode, track one for 0.52 seconds to jam it for 12 seconds. Watch its amber lens go dark and its body drop. Drawing a pistol gets their attention, but stowing it before firing restores the option to talk. On a phone, drag the Fire button while charging to adjust your aim.

After the encounter the bike becomes an escape route. The detour to the transmitter leaves the road, over the bright void. Giving the chip directly to the clerk saves the trip. Broadcasting lights the windows outward from the relay. The carriage board cycles from the destination to the number of names on file. Who stands beside you in the closing shot and what the station announces depend on your choices. One warrant is the whole playable story.

### Reference study

- [Peripeteia press images](https://90s.graphics/presskit/), [Steam gallery and Early Access trailer](https://store.steampowered.com/app/1437760/Peripeteia/) and [community captures](https://steamcommunity.com/app/1437760/screenshots/?browsefilter=toprated). The trailer samples move from monitor close-ups in the first seconds to a small human figure beside immense rails around 40 seconds and a shift to rusty orange around 50 seconds. The [earlier city study](city/) compares six camera positions from development. The gradient view in the comparison uses a free camera. The road, bureau and encounters use gameplay cameras.
- [Blue Drifter by Sokpop](https://sokpop.itch.io/blue-drifter) and [PC Gamer’s description of recovering the chip](https://www.pcgamer.com/hop-in-your-flying-car-and-hunt-down-bounties-in-blue-drifter/). In the short gameplay loop, the approach takes roughly four seconds, the player is out of the vehicle by seven and looking through a scope by the end. Here the crucial change of pace is dismounting to search on foot. The warrant can be fulfilled without a shot, and getting paid involves deciding what gets erased. These observations come from short clips and sampled trailer frames, not a complete recorded playthrough.
- The Gloaming cast was rendered separately for comparison. No Gloaming model or texture is loaded into Last Service. External images in the comparison page remain hosted by their respective sources.

### Character review

| Discarded approach | Runtime cast |
| --- | --- |
| ![Earlier broad shoulders](../../public/last-service-review/rejected.webp) | ![New cast](../../public/last-service-review/finalcast.webp) |

The [visual review](../../public/last-service-review/index.html) compares the previous eclipse route with the new railway skyline. The [operator notes](zofia/) record the follow-up reviews of the face and sleeves. [Check the gaze from both sides](zofia/gaze.jpg). The review uses the live game models and a separate orthographic rig for the comparison sheets.

The [character guide](../../.claude/skills/character-models/SKILL.md) informed the design notes, neutral patterns, connected armholes, paint and exported-pose reviews. Start with [the unpainted suit](hunter/bare.jpg), then [inspect the shoulders](hunter/joins.jpg), [open and closed gloves](hunter/palms.jpg) and [seated pose](hunter/ride.jpg). A separate agent reviewed the first release against Gloaming, the Peripeteia gallery, the Marie illustration and the reported phone image. The key faults were equal weight on both legs, Zofia’s permanently raised elbow, Irena’s narrow lower legs and an offered hand hidden by dialogue. In the follow-up review the agent found that Zofia now reads as listening, Irena has clearer boot and belt silhouettes and Wiktor’s gesture has a purpose. The fingertips can hover next to the earpiece and the elbows still flare in one stride.

| First release | Revised encounter |
| --- | --- |
| ![Former pose](../../public/last-service-review/first-talk.webp) | ![New close stance](../../public/last-service-review/talk.webp) |

[Zofia’s proximity response](zofia/motion.jpg) · [Irena’s gait](hunter/gait.jpg) · [Turn response](hunter/turn.jpg) · [Glove contact](hunter/controls.jpg)

[Hunter](hunter/) · [Operator](zofia/) · [Clerk](clerk/) · [Commuter shape](../../tools/characters/Passenger/shape.md) · [Clay cape](passenger/clay.png) · [Painted cape](passenger/colour.png)

The four editable Blender sources, atlas generators and build scripts live under [tools/characters](../../tools/characters). Each uses its own pattern. The commuter's hands are under the rain cape. The airborne inspector is a procedural machine. Remaining limitations include overlapping hair and glove surfaces, stiff drape at maximum knee lift, and foot sliding when strafing quickly. The open-hand and motion studies are most extensive for the rider.

### Game feel and verification

The [game feel guide](../../GAMEFEEL.md) informed the [plain steering test, final pass and handling measurements](bike/). A half-second brake from 22.153 m/s covers 3.278 m at all three tested simulation rates. The follow camera lags into the bend, the trail stores the last bank and the engine follows load. Disabling feedback keeps the steering and collisions. The [weapon sequence](weapon/) shows the winding, release and recovery. A hit gets a short hold of 27 ms, a takedown gets 65 ms. Sound is reinforced by the hit mark, warning text and opening lens.

With Playwright available, run the following in separate terminals.

```sh
npm run dev -- --host 127.0.0.1 --port 5173
node scripts/test-last-service.cjs
```

Set CHROME to a local Chromium executable if needed. The test injects a temporary driver into Vite responses, steers through waypoints, advances time in 40 ms steps and suppresses rendering. It checks all four ending titles, death and checkpoint recovery with reduced motion in a 320 px viewport. It checks the stamps on the HUD and warrant, the transmitter approach height, the post-broadcast instructions, inspector alert state, a successful scanner jam and control bounds. The touch HUD reserves a shared strip for the controls and status, with the prompt above it. Its bounding boxes are checked at ten viewport sizes from 320 × 568 to 1280 × 722.

![Touch controls with four active buttons in a 700 by 302 viewport](../../public/last-service-review/touchShort.webp)

The comparison stills and riding videos use actual WebGL rendering. These checks do not measure physical phone performance, manual aiming difficulty or first-time player comprehension.
