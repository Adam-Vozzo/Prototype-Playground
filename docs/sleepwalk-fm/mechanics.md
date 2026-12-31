# Sleepwalk FM

Open `#/sleepwalk-fm` in Prototype Playground. The portable edition is a single file. Build it from the project root with `node scripts/build-sleepwalk-fm.mjs`, then open `sleepwalk-fm.local/Sleepwalk-FM.html`. It needs a browser with WebGL 2.

## Hands

Walk with WASD or the arrow keys. Hold Space to call. The whistle starts with a chirp and keeps trilling until you let go. Velvet spreads her wings and the markings open into eyes, so the call is visible with sound off. Hold F to throw. Turn with Q and E or drag the view. On touchscreens, use the left stick and the two right buttons. Escape or pause gives you a restart and a reduced motion setting.

## What the TV wants

Each dream starts with 300 creatures and twelve followers. A gold diamond means a creature heard you. They orbit, get distracted and run off. A synchronous jump warns of a mass escape. Release and whistle again after it passes.

In the first garden the whistle reaches seven units, or just three while you throw. A throw beyond the TV's reach sends a creature ahead to call on your behalf. Inside thirteen units the TV counter turns lime and each fling tunes another creature into the broadcast.

1. In the garden the TV stays put. Tune 32.
2. In the aquarium it walks. Chase it with 95.
3. In the city, three aliens in a coat steal followers. Look for purple halos. Restart the whistle to steal them back. Tune 155.
4. Carbon Copy curls up both edges of a sheet of stationery. Your first sideways movement determines which side gets the second counter. Tune 28 at each of three counters.
5. High Tide turns a swimming pool up the wall. Shots hang longer in the air. Chase the receiver to three stations of 35 each.
6. Fast Forward puts the cassette on a full twist. Yellow lanes increase your speed. Tune 36 at each of three stops.
7. Catnap Canyon turns inwards when you whistle. Some creatures are asleep. The long whistle reaches ten units here. Wake and send three groups of 32.
8. Peach Orbit puts the herd on a spherical orchard. Run in any direction to get back to your starting patch. Follow the broadcast around a great circle in three groups of 36.
9. Dead Air curls into a tube as you transmit. Trio returns. Four groups of 36 end the broadcast.

From dream four, tune within nine walking units, or seven on the planet. The yellow lights show the path along the surface when you are out of range. A group finishes before the TV moves again. Misses during a move still call strays.

Pause and select **Choose dream** to jump to any dream. A direct link like `#/sleepwalk-fm?dream=8` also works. For the offline file, use `?dream=8` after the filename.

## Checks

Run `node --test scripts/test-sleepwalk-fm.mjs` for the wing and theft animations, flock, boundaries, throwing, theft and all nine wins, terrain normals, full planetary laps and the filing room choice. Run `npm run build` for the site. With the dev server, `?dream=3&tune=1#/sleepwalk-fm` jumps to the city and enables the tuning panel. Use the key above Tab to show it.

The simulation takes fixed 60 Hz steps. It uses one-unit bins to separate neighbours. Rendering batches repeated bodies and scenery with Three.js. The asset folder contains an original Sound instrumental, Lilita One from Fontsource with its licence, and the Studio development tuning panel. Visuals and responsive radio effects are generated in code.

## Velvet and Trio

Velvet leads the flock in all nine dreams. She rolls from heel to toe, flicks the free boot forward and leans into turns. The hood, lantern and antennae follow the beat at different times. Hold Space to see her take a breath, rise onto her toes and conduct the rings. Release to let her settle.

Hold F to alternate wings. Each actual launch scoops a follower up along the hem for 110 ms before it leaves the wing, even when throwing the last follower. While standing, Velvet balances on the opposite boot. During a volley she steadies her torso and lets the wings do the work. Reduced motion softens the weight shifts and removes the gold sparks.

Trio plays the shade in Other You and Dead Air. The pink lookout rises and the sleeves spread when the number of stolen followers increases. Their different silhouettes leave the original movement, whistle reach, theft and scoring rules intact.

Velvet takes a narrow step under a layered cloak. Each wing wraps from the clasp around the shoulder to the back. The side view was inferred from the two drawings. A plum fold falls between the eyespots, with the pink stripe turning down both sides. Keep the pale hem, tilted pupils and hooked stripe visible when checking new angles. The lantern brightens and the wings lift below the ruff when calling.

As Velvet gains speed she pitches forward. The lining and wings stream behind the collar, rise on each footfall and swing forward when she brakes. Releasing movement from a full run on level ground carries her about 0.86 units. Steering and reversing still use full grip. In the tuning panel, use the Velvet tab to adjust the sweep and lean together or change the coast time separately.

Trio rolls from heel to toe under a vented coat. The satchel stays on the same hip as Trio turns, following the front illustration. The boot test samples both meshes against the ground while walking, running and stopping. The profile test checks the patterned wings themselves for gaps on both sides at three heights through a stride.

Checked the silhouettes against the front and rear illustrations, then inspected the profiles, overhead view, walking, calling, throwing and theft poses. Both characters appear together in dreams 3 and 9. For a human playtest, try calling and throwing together during a raid on a phone. Can you spot which followers changed sides when the wings are open?
