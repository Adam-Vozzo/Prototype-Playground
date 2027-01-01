# Lowbeam interface

The player should recognise the same car and crew on the title screen, in the garage and out on the motorway. The visual references inside the game are the Aster’s radio, the number vinyl on the five Orcas, the plate in Bay 06 and the sodium lamps by the quay. The road and the car supply the large image on every screen.

## Behind the wheel

[The publisher’s driving screenshots](https://store.steampowered.com/app/2707900/NIGHTRUNNERS_PROLOGUE/) show how a race clock and low-mounted instruments can leave the sightline clear. The [release notes](https://steamcommunity.com/app/2707900/allnews/) and [a player’s report on cockpit legibility](https://steamcommunity.com/app/2707900/discussions/0/4293690852335544473/) make the case for checking each camera separately. Lowbeam’s [instruments](driving-hud.md) and [navigation chart](navigation-map.md) are documented separately. All interface art here is local and original.

The upper-right strip borrows its graphite moulding, amber tuner and green vacuum fluorescent display from the [cabin receiver](../../src/prototypes/lowbeam/cockpit/printing.ts). The wide version fits a tuning key and a row of switches into 62 pixels. The knob points to the current preset. Clipped seven-segment digits show 88.7 FM or 90.2 FM for Sunward, including the morning broadcast on Nami Pass. A five-by-seven dot matrix spells out the programme. Eight lamps show the music volume. When muted, the lamps go dark and the glass reads Muted in amber.

The compact strip keeps the frequency beside the radio binding and uses a small amber mark for the preset. The camera, rear view and pause keys are always available. Free roam adds Map. Hold the rear key to look back. Its amber lamp stays on until release.

- The game chooses the layout by active device. Desktop starts with keyboard prompts even when a touch screen is present. A controller switches the key legends to pad bindings. View or Select opens the map and RB accepts a stop.
- Only touch input creates the six steering and pedal buttons. On a narrow phone the handbrake and boost sit above the other controls. The central switch stays between the two banks, so an arriving stop never moves a pedal.
- A short instruction plate shows the driving keys at launch. An approach message replaces it near a stop. Amber hatching means the driver still needs to move over or slow down. A solid lamp and E, RB or the touch action identify an available stop, including Night Owl service and free towing.
- The top centre belongs to the route or event. A status message starts at least 108 pixels down in landscape and 152 pixels down in portrait, plus the device’s top inset.

[Driving controls](../../src/prototypes/lowbeam/identity/driving.ts) generate the markup for `renderMenu`. The [fascia styles](../../src/prototypes/lowbeam/identity/driving.css) keep the compact layout to a single row. `syncDrive` updates the radio and camera in place so tuning a preset leaves focus and held keys intact. Keep the measured `.lb-tools` and `.lb-hands` bounds stable for the instruments and leave space for `.lb-coach` and the duel’s `.lb-collect` switch.

## Printed identity

The windscreen decal in [wordmark.svg](../../src/prototypes/lowbeam/identity/wordmark.svg) has a rising baseline, a beam cut through the letters and two red pinstripes. The L lost its top stroke after the first small-size proof read as a numeral. The Free roam key uses a separate drawing of a rising slip road, a crane and the port skyline. Radio relay and Nami Pass borrow the colour of their own time of day. Fainter marks on the other keys include an alloy wheel and the actual shape of the port loop.

| Element | Treatment |
| --- | --- |
| Screen and panel | Night navy `#090e19` and `#101927` |
| Main text and supporting labels | Warm ivory `#fff8eb` and grey-blue `#bac6ce` |
| Start, resume and selection | Lamp amber `#ffd166`, with a rule or outline for selection |
| Frequency, reward and route | Phosphor mint `#92f8d4` |
| Tail lights | Hot red `#ff6354` and pinstripe vermilion `#ff5c3a` |
| Type | Bundled Oxanium 500 and 700 for controls, 800 for headings and large times. System monospace for frequencies, keys and amounts. |

The five portraits are stills of the game’s own Overlook 07 characters in their regular clothes. The crop and rim light were set for each character at 384 × 460. A crossed dot screen modulates the lightness before it is separated into dark ink, blue shadow, the driver’s colour and warm paper. Keeping some of the original shading restored the eyes and hair at the 34-pixel crop. The transparent WebP prints are 192 × 230 each. Their numbers follow the in-world crests.

## Using the menus

Free roam is the first action. The rival’s stake and prize are separate, including when the player cannot match the full stake. Port circuit and Time trial remain independent starts. The map appears only on a motorway drive and its pause menu. The map belongs to the running session and has no separate menu page.

The garage shows the body outlines, unlock conditions, paint sample names and the actual four-digit plate. Each part shows its fitted stages, next price and measured effect. If the balance falls short the part also shows the difference. In portrait the controls scroll below the orbit view.

Controls opens on keyboard steering and motorway exits. The driving card also covers the pump markers, approach speed, free service and towing. The four topics stay local to the handbook so changing a card preserves the paused drive. Settings exposes steering response from 50% through 160% in 5% steps. The game default is 100%. HTML range controls retain native keyboard stepping. Selection and focus use separate marks. A zero motion setting and the operating system’s reduced-motion preference both suppress menu movement.

## Review

On narrow portrait screens, a stop directly above the pedals would sit in the instrument glass. The revised thumb groups leave the middle free when a destination becomes available. The change is permanent so the driving targets stay put under a held finger. Race entries on a short landscape screen put the roster beside the ticket and keep the launch control visible. In the portrait pause view the controls move above the car.

The integrated motorway check launched Free roam through the studio action in a touch-capable Chromium session. At 1280 × 720 the keyboard legends appeared and the touch pedals were absent. Selecting Bay 06 replaced the starting hints with the garage action. A touch switched to pedals at 390 × 844 and they survived rotation to 740 × 350. The camera key restored the keyboard legends. The pause menu retained Map and Bank. The browser was muted and ran headless on D3D11.

A separate menu fixture checked 25 states at 22 sizes, including 320 × 568 and 568 × 320. It measured 5,668 button and input boxes for collisions, size, overflow and horizontal fit. The second touch layout fixed the first draft’s overlapping gas and boost pedals. Primary actions fit the tested phone and desktop sizes. At the extra 310 × 427 and 530 × 530 probes, some long event and result sheets use vertical scrolling. Keyboard focus, slider endpoints and steps, motion, the driving cards, controller labels and conditional Map actions were checked in the fixture. Controller labels were exercised with simulated input state. A physical gamepad and a real phone remain useful follow-up checks.
