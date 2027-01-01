# Rain and tyre spray on the motorway

The driver's reference points are the two rear lamps, the gap to the next car and the edge line. At the default wetness of 0.79, water should lift from the tyres in two low fans. Above 0.85, falling rain catches the lamps and beads collect on the windscreen. At zero wetness, the only particles left are sparks during real rail contact.

## At a portal

The [cover calculation](../../src/prototypes/lowbeam/weather/cover.ts) uses the route's lighting transition. That transition spans the five metres before the lip and the first fifteen metres inside. Water sources taper over the outside portion and stop at the lip. The camera can still see rain beyond an exit. A truck leaving a tunnel has to bring its rear wheels out before they can start a new wake.

The cabin receives rain already scaled by the lighting transition. It recovers the same outside fraction using wetness. [Water on the pane](../../src/prototypes/lowbeam/windscreen/water.ts) continues to move under cover. A running motor completes its return stroke, carried drops release from the rubber and the remaining beads drain. A dry sensor suppresses the next stroke. Changing wetness to 0.85 or lower still disables the cabin pass immediately.

## At speed

- [Wheel contact](../../src/prototypes/lowbeam/weather/index.ts) follows the visible traffic on each vehicle's own carriageway, including opposing traffic. The position uses the fleet's delay between physics samples. The player's signed speed selects the trailing axle and the direction of the first strip of spray after a cut.
- World positions keep a wake on its original deck through a junction. Emission spacing follows distance travelled. Two irregular patterns in world metres vary the water lifted by the tyres. Larger drops fly outwards and fall quickly. Fine mist slows down, curls and fades between the two trails.
- [Lighting](../../src/prototypes/lowbeam/weather/batch.ts) uses the road's headlight function and the three nearby street lights. A passing car's front lamps pick out rain ahead of it. Brake light spill follows its own rear panel. The same rain can pick up cold bridge light or amber city light without a repeating brightness animation.
- [Falling drops](../../src/prototypes/lowbeam/weather/rain.ts) use five cached slices of road. Position comes from the station and simulation clock. Drops recycle above the visible road. Reversing changes the apparent streak direction. A paused clock holds the water still.
- [Wiper traces](../../src/prototypes/lowbeam/windscreen/blades.ts) follow the last sweep over each strip of glass. At reversal the pressure ridge subsides and the direction changes only as the rubber passes. Large beads follow their own drainage paths. Reduced motion parks the arms, pins the beads and shortens exposure outside.

The weather mesh still uses one instanced draw on layer 3, with up to 1,536 contact samples and 960 rain samples. Each instance uses 48 bytes. An empty batch makes no draw. The weather system adds no new scene lights or render targets. Pavement reflection, camera movement, shutter and film remain with their respective renderers.

## Local review

The private [driver comparison](../../lowbeam.local/road-weather/proof/match-cabin.png) and [bumper comparison](../../lowbeam.local/road-weather/proof/match-bumper.png) follow the Glass Mile entrance at station 420 m. The car travels at 68 m/s, about 245 km/h. Each pair uses the same camera, exposure, drive clock and vehicles. The left column runs the previous weather and glass code. The right column runs the revised passes. Distances refer to the car's station. Counts refer to submitted instances, including those hidden by depth testing.

At 2.27 m inside, the original pass still submitted 132 mist and spray samples in the cabin and 141 at the bumper. The revised pass submitted zero in both views. The moving cabin retained 3,111 glass contacts at the lip. The blades parked 0.60 s later and the last contacts drained at 1.37 s. The divider hides the opposing car at this entrance. Use the [Lantern Bridge pass](../../lowbeam.local/road-weather/proof/opposing.png) to inspect the two approaching lamps.

[Close view and traffic](../../lowbeam.local/road-weather/proof/match-traffic.png) · [Motion](../../lowbeam.local/road-weather/proof/road-weather.mp4) · [Measurements](../../lowbeam.local/road-weather/proof/review.json) · [Checks](../../lowbeam.local/road-weather/checks/review.json)

The checks found wakes in both directions on 108 directed links and zero covered rain samples among 105,445 observations at both ends of Glass Mile. At 144 Hz the largest deviation from expected drop travel was 0.53 mm across 180,562 pairs. The three cars' blades cleared 91–100% of the summed opacity in test patches at 12–144 Hz. Paused rear look, replay seek, reverse, dry weather, parking, reduced motion and both ridge routes also passed.

The 182 captured motion frames had no repeated adjacent images, browser errors or WebGL errors. Weather used at most one draw per frame. In the separate two-traffic-car check at full wetness the median CPU update, including positioning, was 0.13 ms for chase and 0.10 ms for the cabin. These are local Chromium measurements under a CPU limiter.

The local fixtures and captures are ignored by Git. The motion clip uses normal drive inputs for the close chase and repeatable vehicle positions for the two mounted views. Film and exposure settings stay at the game defaults. Fixed simulation time in a capture does not measure real-time performance.
