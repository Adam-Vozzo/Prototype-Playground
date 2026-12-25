# Tools for Paternoster

How to look at, play and listen to `src/prototypes/paternoster/` without a GPU or speakers. The design brief and the research
behind it are in [`docs/paternoster/`](../../docs/paternoster/design.md).

Start a dev server on the port the tools expect, or set `PN_URL` to another one:

```bash
npx vite --port 5199
```

| Tool | What it does |
| --- | --- |
| `shot.mjs` | Screenshots of any floor, panel, item or foe, and scripted runs. Its header lists every option. |
| `bot.js` | A so-so player that finishes a floor in a few seconds of real time. Run it through `shot.mjs`; it prints time, kills, damage taken by foe, loot and a log. |
| `land-check.mjs` | Lays out every floor with many seeds and walks them: is everything reachable? No browser needed. |
| `walls.js` | Shoves the hero and a crowd into every wall of a boss room. Run it through `shot.mjs`; nobody may end up outside. |
| `ui-check.mjs` | Drives the interface with keys, mouse, touch and a made-up gamepad, and checks button sizes and names. |
| `render-music.mjs` | Writes the soundtrack to a WAV or MP3 and measures loudness and timing. |
| `render-game.mjs` | The same for a stretch of real play, with every sound effect. |
| `sound-live.mjs` | Checks that sound starts on a tap, sleeps when the page is hidden and stops on leaving. |

```bash
node tools/paternoster/shot.mjs --out floor.png --floor 1 --hud --run "p.run(2)"
node tools/paternoster/shot.mjs --out heads.png --gallery head --yaws 0.4,3.5 --names
node tools/paternoster/shot.mjs --floor 2 --seed 7 --script tools/paternoster/bot.js
```

## In the page

`#/paternoster?debug=1` puts `window.__pn` on the page: `app`, `sim`, and `run(seconds)`. Add `&halt=1` so time only moves
when you call `run`, and `&seed=5` for the same floor every time. `#/paternoster?gallery=head` (or `back`, `arm`, `legs`,
`tool`, `gun`, `device`, `foes`, `bosses`, `props`, `hero`) shows the models on their own.
