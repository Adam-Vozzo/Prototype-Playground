# Iron Rain — The Siege of Vesper

[Play in the library](https://adam-vozzo.github.io/Prototype-Playground/#/iron-rain) · [Open the standalone game](https://adam-vozzo.github.io/Prototype-Playground/iron-rain/?view=45)

Defend the evacuation fleet for five waves. The library opens at 45°, with the guns on the left and the landing ramps on the right.

- **Prepare.** Select a Gatling with 01–03 or the number keys. In the side view, tap a gun directly. Spend alloy on upgrades or refund a gun to redistribute its cost.
- **Set priority.** Tap a spot inside the highlighted field to give that gun a preferred target area. When the area empties, it tracks other enemies automatically.
- **Start wave.** Tap Start wave or press Space. The HUD and Library bar disappear. All three guns fire automatically. Red lines warn of charging gunners. Stop the siege walker in wave five before it reaches the hull.
- **Move the camera.** Drag left toward the gun deck, right toward the side view. Release to hold any angle across waves. Press H for 45°, V to switch ends, or the arrow keys for one-degree steps. Shift changes the step to five degrees.
- **Pause.** Tap the field or press P or Escape to pause, change views or return to the library. F changes speed and M toggles sound. Flashes Low suppresses lightning and shake, reduces weapon light and makes preset camera moves instant. The game starts with this setting when reduced motion is enabled.
- **On iPhone.** For a full-screen shortcut, open the standalone game in Safari, choose Share → Add to Home Screen and launch the icon in landscape.

## How it runs

The library mounts [a local frame](../../src/prototypes/iron-rain) only when the prototype opens. Removing it tears down the animation, audio and input handlers. The [game source](../../public/iron-rain) uses plain JavaScript, Canvas 2D and Web Audio. All assets ship with the game. The bundled Jersey 10 font is distributed under the [SIL Open Font License](../../public/iron-rain/assets/OFL.txt).

The guns, soldiers, walker and landers are built from stacks of pixel art slices. A single camera projects the same units, bolts and terrain from an orthographic side view through to a perspective view beside the central Gatling. When a wave ends, the feed stops, rounds already in flight hit the flats and the guns vent and retract. Those last impacts cannot change the outcome.
