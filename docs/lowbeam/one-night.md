# One night in the port

The first thing the driver sees is their own car under the workshop fluorescents. There is a road moving outside. Footsteps take them past the tools to the right-hand door. They can get in, roll past the shutter and choose a direction. The strip of lights they leave behind is the way home. Returning to the same patch of floor completes the smallest possible story. The odometer, damage, spot and heading give the trip a memory.

## Reference reel

[Forza Horizon 6](https://store.steampowered.com/app/2483190/Forza_Horizon_6/) uses different elevations to frame different driving speeds. In the trailer, a close rail races past the bridge while the skyline moves slowly. The meet cars are grouped tightly under the ramps. [The designers describe their real-world meeting places](https://news.xbox.com/en-us/2026/01/22/forza-horizon-6-developer-direct-breakdown-interview/). [Tokyo drive](https://www.youtube.com/watch?v=VbjZzDvco9g) is the extended reference.

[Night-Runners](https://store.steampowered.com/app/2707900/) gives the driver time on foot between fast sections. Its prologue trailer separates the bright drinks machine, bench and shutter from a dark industrial background. The light falls off across the floor. [Gameplay footage](https://www.youtube.com/watch?v=zxQmvf08iPI) is the longer reference. Both games inform staging and contrast. All locations and models here belong to Lowbeam.

[Daikoku](https://www.shutoko.jp/ss/shutokodeikou/special/driving_tokyo/en.html) puts a public meeting place inside the interchange. [Umihotaru](https://www.umihotaru.com/en/traffic/) allows a driver from either direction to return the way they came. Bring those two ideas together. A rest area gives the driver a place to change their mind, somewhere to park, a small pool of warm light and a view of the next journey.

## Walkthrough before detailing

```
                  Bay 06     41 m between roller shutters
             new tyres    hand tools    paint chips    parts
outboard     ┌─────────────────────────────────────────────┐
             │ second car     inspection       third car   │
    door  ◀  │            through aisle                    │  ▶ door
             │                first car                    │
             └─────── windows onto the running lanes ──────┘
             >>>>>>>>>>>>>>> expressway >>>>>>>>>>>>>>>>>>>>

cross section, shared grade                       flying junction
  4.8     4.8    1.8    4.8    4.8 m                    <<  <<
   >>      >>   |   |    <<     <<              >>  >>    ║
 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━          ━━━━━━━━━  ║
       equal level at openings only                  ║     ║
```

Read these at three heights. At eye height, a bench should have one unmistakable tool and the driver's door should be within reach. From the seat, see the space above the roof as the shutter rises. From chase, see the opening, running lanes and the place to turn back. A level opening needs visible pavement, the end of the barrier and enough turning room for the largest wheelbase. A high connector needs underside structure and closed edges.

```
        roadside parking area, plan
      fence / drop beyond the deck
       ┌─────────────────────────┐
       │ stalls     night window │
       │  ↘    walking strip  ↗  │
  in  ╱       return aisle        ╲ out
 >>>>>>>>>>>>> running lanes >>>>>>>>>>>>

        pass, road section
   old road ✧   / forest                    lookout
  ──┬─────────╱  ┌───┐                     ╭────╮
    │       ╱    │   │   contour road  ╭────╯    │
 ━━━┷━━━━━━╱     └───┘               ╭─╯         │
             covered portal          ────────────┘
```

Aim for a recognisable driver's silhouette at the parked cars, an unbroken walk between the bumper, counter and rail, reflected rather than self-illuminated paint, and dark air between one working lamp and the next. Keep speed effects outside the driver's central sightline and avoid noise in fixed cameras. Check with and without motion, on dry concrete and wet asphalt, and on a tall display before deciding the amount of light.

## Regression routes

- Cold load, walk to the car, inspect and change it, enter, drive past the shutter. Look back and return through the same opening. Compare the wheel positions and odometer before and after getting out.
- Turn through 180 degrees, return against traffic, brake, reverse, turn across a gap and merge with the opposite stream. Check a head-on meeting and a slow nudge. Repeat on both sides.
- Approach a tunnel at speed. Look back past the retaining wall from inside, from an adjacent deck, and from a distance. Follow a car through the portal.
- Watch an opposing pair of lamps from a stopped car. A second deck above should never paint the floor below. Check the red return beside a dark bumper and repair a worn car under the same lights.
- Pan slowly at half a pixel per frame over the navigator, zoom, turn the dial and select a destination. Crop and reveal pins without their neighbours moving.

## Installed play checks

The garage test starts without a save, opens the locker, walks to the right-hand door and gets in. The studio run follows the painted merge with W, A, S and D. It takes the wrong fork on purpose. At 108 km/h it entered Foundry with no impacts, one pass and a fresh route to East Gate. The production run also selected a route, changed cameras, paused and banked. The workshop sits 120 metres along Quay Line. A launch from the main menu tests a different approach.

The stock-car tests in [the summit drive](../../scripts/test-lowbeam-summit-drive.mjs) use the digital controls to drive from Bay 06 to Nami and return via the opposite carriageway. None of the three models touched a rail or another car. The road is continuous from Tern Point to the tea house. Ambient traffic stays on the expressway.

The two Overlook stops each have walkable stairs. Each roof has its own visitors. [Mako](mako.md) is a trial for one character. The menu's Car meet remains a quick way to visit the crew. On Q1 the driver can ask a regular for a route and walk back to the parked car. The phone's paired runs and the rooftop navigator are separate actions.

The two Tern counters and Nami tea house each let the visitor order a drink and a cigarette in either order. Press F to drink and Q to smoke, use X and LB on a controller or click the two buttons. Check the can rim or cup as it tilts, the lit tip as the left hand lifts and the exhale on return. Check a single ¥30 debit for the cigarette, no charge on repeating the gesture, the unlit state after using the ashtray, both hands returning after the telescope and an empty pair of hands after getting in. The props last only for the current stop. The counter does not change the performance of the car.

The [two E9 terminals](island-tunnel.md) were reviewed from above, both carriageways and the mouths of the bores. The road test includes all four lanes. The new first-view camera for the library card is in Bay 06 with eye 2.75 metres right of the Aster, 4.3 metres behind it and 1.25 metres above the floor. The desktop still uses a 45° vertical field of view at 16:10.

On the shared Windows machine use the serial CPU limiter for each browser or build process. Cold starts include asset generation and first-use shader compilation. They took roughly 45 seconds in throttled, temporary D3D11 profiles. Those figures include a CPU budget as low as 0.1 percent for the entire browser process tree when the rest of the PC was busy. They do not predict startup on another computer.

Still worth checking with a player are the approach speed into the first merge, opportunities to turn around in a busy lane, braking feel on the descent, the brightness of the tunnel transition, and whether seeing a driver move at a distance justifies a full cast of new models.
