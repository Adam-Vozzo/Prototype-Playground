# Three Nights reference library

Open `three-nights.local/Reference.html` directly in a browser. Keep the HTML file beside the private `reference/` and `captures/` folders. The page reads local media without a server. Only the source links open online.

## Compare a shot

1. Choose a game and a reference. Each caption describes the original frame and suggests a check for the game.
2. Drop files on the page to compare immediately. These files stay in the current tab until cleared or reloaded. Shift-clicking a thumbnail also creates a pair.
3. Select **A** or **B** to change that side. Try **Wipe** to check the same camera position, or **Small** and greyscale to test silhouettes. **100%** maps each image pixel to one CSS pixel. Drag to pan.
4. For two clips, choose **Align** and scrub each side to its own start. **Link here** loops the shared remaining time. Playback stays muted.

Press `?` for shortcuts and `I` for attribution, local paths and trailer times. The shared **Afterlight** collection includes ready-made bounce-light and floor-repair comparisons.

## Keep captures across sessions

Save JPG, JPEG, PNG, WebP, MP4 or WebM files anywhere under the appropriate game folder. Example paths include

```text
three-nights.local/captures/chimefall/pass-01/first-strike.png
three-nights.local/captures/moltwood/pass-03/mixed-chase.webm
three-nights.local/captures/lowbeam/pass-02/tunnel-exit.mp4
```

Rebuild the index from the project root, then reload the HTML file.

```sh
node tools/three-nights/library/build.mjs
```

The generator uses Node built-ins and embeds the viewer, labels and metadata. It reads the local source manifests and leaves the media in place. Keep the whole local library out of game assets and public builds. If a sampled clip changes, check the footage and update its label, poster frame and reviewed start time in `build.mjs`.

## Local checks

The test uses the existing Playwright installation, Chrome and FFmpeg. It opens the real library and creates an isolated copy with synthetic captures under `three-nights.local/library-qa/`. On this Windows workstation, use the CPU-limited runner for both commands.

```powershell
./three-nights.local/limit.exe 4 node tools/three-nights/library/build.mjs
./three-nights.local/limit.exe 4 node tools/three-nights/library/test.mjs
```

## Field photographs and repeated shots

The reference rail also reads `reference/studies/<game>/sources.json`. These entries carry a credit and the original page with each image, independently of the game references. Use the information panel to see the source. Keep a copy of the original manifest when creating another study. The launcher has no dependency on these files.

`lowbeam-studies.mjs` collects reviewed architecture and bodywork photographs on a machine with the private collections available. `lowbeam-captures.mjs` copies the controlled shots and the workshop film into the second and third sets of engine captures. They are optional preparation steps. Run the index builder afterwards. In Lowbeam, press **F**, pick a camera angle and tap the object to pull focus. **P** saves a clean PNG. Drop the file into the viewer, or save it in another capture set before rebuilding. Compare **26 axle** and **27 rack focus** with a wipe to inspect the focus change independent of the camera.

## Vehicle comparisons

When the separate vehicle archive is present beside the three game folders,
the Lowbeam shelf includes **Open vehicle studies**. It opens the offline
viewer in a new tab. It is also available under source details while
comparing two frames. The builder adds this relative link only to the local
archive. It is omitted from the disposable test library and game exports.
