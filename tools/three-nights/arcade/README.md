# THREE NIGHTS

Open `three-nights.local/Arcade/index.html` in a browser. Keep the four HTML files together when moving the collection. No installation, connection or server is needed to play.

## Rebuild

Once all three production builds have finished, run this single command from the repository root.

```powershell
./three-nights.local/gentle.exe 3 node tools/three-nights/arcade/build.mjs
```

The Windows wrapper limits CPU use on the shared PC. The assembler itself uses only Node's built-in modules. It reads the following files each time.

| Production source | Portable copy | Quick launch |
| --- | --- | --- |
| `chimefall.local/Chimefall.html` | `Chimefall.html` | 1 |
| `moltwood.local/Moltwood.html` | `Moltwood.html` | 2 |
| `lowbeam.local/Lowbeam.html` | `Lowbeam.html` | 3 |

The script checks for missing or truncated pages, stages all four files, then replaces each file in `three-nights.local/Arcade/`. It preserves the exact bytes and names of the three games. The boot page embeds the selector's code, artwork, silent previews, type and licence. Rebuilds need only the curated assets in `art/`, the font files and the three production exports.

For a private build, set `$env:THREE_NIGHTS_ARCADE_OUT = 'three-nights.local/arcade-motion/Test Build'` in PowerShell before using the same commands. The build and tests use that folder, with screenshots in a sibling folder ending in `-tests`. Clear the override with `Remove-Item Env:THREE_NIGHTS_ARCADE_OUT` to restore the standard locations.

## Selection and return

- Click or tap anywhere on a scene. On a keyboard, use arrows, WASD or Tab, then Enter or Space. Home and End jump to the outer scenes. The numbered shortcuts launch directly.
- A standard gamepad uses the D-pad or left stick and A or Start. The selection launches on release to avoid pressing a button in the new game. Hold View/Select for 1.35 seconds to leave. Release early to cancel. Lowbeam supports a standard pad during play. Use a keyboard, mouse or touch to play Chimefall and Moltwood.
- The slim strip above the game keeps **All games** and the primary controls outside the playfield. Reach it with the pointer or reverse-tab through the game's controls. Browser Back also asks before closing a run. **Keep playing** has initial focus. A game that pauses on focus loss may still need its own Resume action. Escape stays with the game during play.
- The selector loads one relative `file:` document on demand. It removes that frame on exit and restores focus to the last selection. This lets the game use its normal URL, storage and page lifecycle. Chromium needs explicit gamepad delegation for an opaque local-file frame. The only destinations are the three packaged pages.
- Hover with the mouse or select with the keyboard or a pad for 320 ms to see one silent preview. It dissolves back to the still at the end. Moving within the same scene does not restart it. A tap or click still launches immediately.
- The selector has one reusable video element. It receives a source only after deliberate selection. Initial load, a remembered choice and restored focus stay still. Moving away pauses the film immediately. Launch, blur, page exit, hiding the page or switching on reduced motion clears the source. Reduced motion also disables the brief zoom and title lift. Controller polling stops when the page is hidden or no controller is connected.

## Saves

Only the last choice is stored by the selector, under `three-nights.last-played`. The games own their saves. Chimefall stores the foundry. Moltwood keeps the field book but leaving ends the current run. In Lowbeam, bank Free Drive earnings before leaving. A live race can forfeit its stake.

Keep the same browser profile and folder path for continuity. Local-file storage depends on the browser, can be blocked or cleared, and does not travel inside these four files. The in-app confirmation protects the active frame until the player chooses to leave. The browser may also warn on reload or close while a game is open. These warnings cannot recover a run after a forced close.

## Artwork and licences

The collection mark, favicon and game wordmarks are original SVG lettering and shapes in `art/`. No external game imagery, video, sound or music was added. The two desktop pixel worlds use their native game canvases with the HTML controls outside the capture. The launcher uses CSS crops and gradients.

| Still | Origin |
| --- | --- |
| `peal.webp` | Chimefall's gold wave, recorded by holding Space until charged and pressing P. The selected frame was `peal-02.png`. |
| `meadow.webp` | Moltwood seed 55, after the first molt. The selected frame was `antlers-55.png`. |
| `deck.webp` | Lowbeam's own bridge view in `lowbeam.local/structure1/deck.jpg`. |
| `quay.webp` | Lowbeam's own harbour view in `lowbeam.local/structure1/park.jpg`, used for stacked scenes. |

The pixel-art WebPs are lossless. Lowbeam stills use WebP quality 93. The included WebPs are ready for assembly. If refreshing the pixel art, `capture.mjs` records fresh candidates in the test folder. Review the framing and select the moment manually because timings and game builds vary.

### Silent previews

All three films are 30 fps H.264 MP4s with a single video track. Each is one continuous take from our own local Studio game canvas, without HTML overlays. A stepped animation clock kept the real simulation and renderer at consistent intervals on a throttled machine. The two pixel canvases were encoded with each pixel represented by a 2 × 2 block to retain crisp colour boundaries. Browsers that block playback or lack a decoder keep the original stills.

| Film | Seconds | Capture |
| --- | ---: | --- |
| `peal.mp4` | 4.4 | Chimefall, build `2027-01-01-am`. Ring and fire a peal, buy six ringers and a sootling, then sweep, ring and peal again. The crop aligns the expanded foundry with the poster. |
| `meadow.mp4` | 5.4 | Moltwood, build `2027-01-01-u`. Seed 55, first horn molt, pounce past a fox, eat fruit in the pond and molt again. The film trims the edges of the 502 × 283 canvas. |
| `deck.mp4` | 4.9 | Lowbeam, build `2027-01-01-m`. First duel in the Aster. The existing test driver planned keyboard inputs for a double pass, boost and lane change on Lantern Bridge. |

**Nunito** is copyright 2014 The Nunito Project Authors and is distributed under the SIL Open Font License 1.1. The original variable font and licence come from `src/prototypes/moltwood/nunito.woff2` and `nunito-LICENSE.txt`. The full text is in the generated boot page under `nunito-licence`. The production games keep their own embedded notices, including the OFL notices for Jersey, Nunito and Oxanium where used.

## Verify

Run the following separately after assembling. Each uses the repository's installed Playwright and Chromium, starts one muted headless browser, opens local files and writes screenshots to `three-nights.local/arcade-tests/` by default.

```powershell
./three-nights.local/gentle.exe 3 node tools/three-nights/arcade/verify.mjs
./three-nights.local/gentle.exe 3 node tools/three-nights/arcade/review.mjs release
./three-nights.local/gentle.exe 3 node tools/three-nights/arcade/motion.mjs
```

The first checks the copies byte for byte, loads an isolated copy under a path containing spaces and a literal `#`, and exercises actual game controls, saves and exit paths with disposable profiles. It checks for external requests, media starts before input, page errors and concurrent game frames. It also tests touch emulation and simulated standard gamepad samples in the selector. It removes its four temporary copies on exit. For a shorter run, append one or more of `chimefall`, `moltwood`, `lowbeam`, `controller` or `touch`.

The second checks 16 viewports, focus, reduced motion and enlarged text at three sizes. Inspect the resulting `release-*.png` files at playable size. Optional widths after `release` select a subset, for example `1440 390 844 320`.

The third checks preview timing, hover, keyboard and simulated gamepad selection, one-player reuse, reduced motion, blur, page exit, simulated page visibility, portrait playback and the return to a still.
