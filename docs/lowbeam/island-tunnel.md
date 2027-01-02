# E9 under the channel

The exit stays visible for long enough to read the change from bridge to tunnel. First the pale fins separate against the city. Then the ship fenders, ladders and rails pass at window height. The navigation lights stop at the entrance and a line of white lamps leads down the bore. On the way back the inside of the sea wall catches the first light.

[The Tokyo Bay Aqua-Line](https://www.umihotaru.com/ait_tanken/en/about_aqua.html) and its photographs of the ventilation structure and service island informed the transition. Lowbeam uses its own paired terminal layout. The fins, cranes on the horizon and road markings help express the scale of the inlet.

## Survey

The road centre line, both directions of traffic and the route distance are unchanged. [The tunnel interval](../../src/prototypes/lowbeam/freeway/layout/survey.ts) now runs from 690 to 1,484 metres on link 50, reversed on 104. The new entry heights are 3.25 and 3.10 metres above the sea. The old first mouth stood more than 13 metres above it.

The [survey](../../src/prototypes/lowbeam/freeway/cuts/survey.ts) and [mesh](../../src/prototypes/lowbeam/freeway/cuts/landfall.ts) share the same ramps, flat working deck and open approach. The concrete extends 256 and 280 metres beyond the portals. The crown has more than 1.8 metres of cover at both ends, leaving 258 metres of open water between the service decks. Only lamps with a clear path to the water contribute to the seaward reflections. The two sets of tower lights stay visible when the close hardware drops away.

## Checks

Run `node --test scripts/test-lowbeam-landfall.mjs` to test the exposed approaches, dry deck, submerged tube, levels of detail and beacons. The desktop survey found no missing cover or blocked carriageways in 3,330 samples. The largest height difference against the curved survey was 57 mm. The cheaper tower assemblies submitted 10,704 and 11,424 triangles, compared with 37,228 and 39,412 for nearby hardware.

For a driving comparison use Chase at 104 km/h, beginning 330 metres before each entry. Keep the weather and exposure fixed. Watch the width of the water between the approaches from the side, the changing height of the sea wall and the first interior light. The two 720p passes captured 611 frames with no impacts or WebGL errors. Four longer passes covered both lanes in both directions. The relative brightness of the tower tops and the first few seconds of dark adaptation at a real monitor still merit a player's judgment.
