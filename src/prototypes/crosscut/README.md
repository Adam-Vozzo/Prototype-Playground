# Crosscut

Win a duel with one clean hit. You start out of sight of your rival on the south terrace.
Descend the stairs for a direct approach, or run along the high ground and use the trees to break sight.

The [library card](https://adam-vozzo.github.io/Prototype-Playground/#/crosscut) opens the 3D court.
Open Pause to start a new duel in the [pixel court](https://adam-vozzo.github.io/Prototype-Playground/#/crosscut?look=pixel).
The pixel court also runs when WebGL 2 is unavailable. Both courts use the same combat rules.

## Mouse and keyboard

| Input | Action |
| --- | --- |
| Right-click | Run to a point or strike a rival. Hold to steer. A ground order cancels a sword swing before contact. |
| Hold S | Stop moving and cancel the current action. |
| Q | Guard against an attack or reflect a dagger. |
| W | Blink to the pointer. Right-click a rival during the cast to attack on landing. |
| E | Send a wave toward the pointer. Use it just after Blink for extra reach. |
| D | Turn to stone. Right-click the ground to leave early. |
| F | Aim at a visible rival and throw a dagger. |
| Mouse wheel | Zoom. |
| Esc | Pause or resume. The pause menu also controls the music. |
| Space | Retry after the round ends. |

## Builds and checks

Run these commands at the repository root after installing dependencies.

```sh
npm run build
node --experimental-transform-types --test scripts/test-crosscut.mjs
node scripts/build-crosscut.mjs
node scripts/build-crosscut.mjs --looks
```

The standalone builds go to `crosscut.local/`. The original flat court is in `public/index.html` and the tuning version is in `test/index.html`. Open `test/compare/index.html` to choose either of the two library courts with tuning enabled.

The browser checks use Playwright with Chromium. As with the thumbnail script, Playwright can be on `NODE_PATH`. Run `node scripts/qa-crosscut.mjs` and `node scripts/qa-crosscut-music.mjs` after building the standalone files. With `npm run preview -- --port 4173` serving the production site, run `node scripts/qa-crosscut-library.mjs` to check the card, both courts, the pause menu, navigation and the WebGL fallback.
