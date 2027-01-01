# Lowbeam asset library

Open `lowbeam.local/asset-library/index.html` in a browser or a script-enabled HTML preview. It carries its own images, fonts, viewer, model code and textures. There is no server or network dependency. For close inspection in a desktop browser, `index-high.html` contains the original captures and full texture atlases. It is several hundred megabytes. Both files are generated locally and excluded from source control.

## Reviewing a model

1. Search for an ID such as `RD-28`, a name, a group or a source path. Choose a collection to narrow the results. **3D only** keeps the entries with interactive geometry.
2. Open a card. The strip beneath the image switches between angles and archived views. **In** and **Out** zoom a photo. Drag to pan. **Fit** resets the frame.
3. On a 3D card, choose **Explore 3D** to load the actual model factories. Drag to orbit, right-drag to pan and scroll to zoom. On a touch screen, use two fingers to pan or pinch to zoom. Use **Brighter** to examine dark surfaces and **Solo layer** to hide neighbouring freeway layers. This keeps every object in the selected layer visible, including repeated instances.
4. **Pin view** stores the current camera, layer visibility and light setting. **Saved view** returns to that angle. **Flag** or **F** marks an asset. Typing a note or pinning a view also adds it to the review. **Copy ID** gives the shortest reference. Left and right arrows switch assets. Escape closes the detail viewer.
5. **Review** shows every marked item. **Copy review** copies the complete text, including IDs, paths and pinned cameras. If clipboard access is blocked, the text is selected for manual copying. **Export notes** downloads `lowbeam-review.txt`.

Browser storage is local to the page and its browser profile. A different filename, an isolated preview or a cleared profile can have a separate review. In a sandbox the review may last only until closing or refreshing the page. Copy or export it before leaving. Nothing is sent to another person or the game.

## What the catalogue represents

A row represents a distinct subject that can be discussed and revised. Repeated procedural instances share a row unless a distinct model, landmark, view or purpose warrants another. Camera coordinates and captions identify examples along each road. Source paths are relative to `src/prototypes/lowbeam/`.

| IDs | Collection |
| --- | --- |
| CT, FW | Freeway city landmarks, building families, coast, port, transit and archived road views |
| RD, RW | Freeway bridges, twin carriageways, junctions, surface, tunnel details and archived driver views |
| SG | Sign graphics, gantry structure and lighting |
| GT, GE | All toll and sprint gates and their equipment |
| ST | Service station, shop, dispenser and maintenance equipment |
| PA | Five rest stops, four lookouts and their observation equipment |
| FG, FO | Bay 06 drive-through workshop and Overlook 07 meet deck |
| MT | Nami Pass villages, road, bridges and landscape |
| HB | Original harbour loop, industrial sites and transport |
| CR, RV, TR | Player cars, engine bays, door openings, aero, liveries, rivals and traffic models |
| CP, UI | Cockpits, displays, menus and the Q6 flip phone |
| RG | The five regulars and their clothing, gear and gestures |
| WS, OV, WX | Workshop, overlook and weather archives |
| FILE | Every physical image or audio file under the prototype, including emissive maps and atlases |

The **Waysides** collection covers both directions. For example, `PA-03` shows Furnace Works from the aisle, then the counter in detail, then the return carriageway. `PA-21` through `PA-25` isolate recurring equipment. The `FG` workshop views preserve the position of the two shutters. `FO` includes the upper parking terrace and radio studio. The gate cards `GT-01`, `GT-02` and `GT-16` also include a return approach. `ST-06` and `ST-19` show the three shop stock and supplier variants. The return road has its own distance, measured from that end of the link.

The original bridge references `BR-01` through `BR-10` resolve to the corresponding `RD` entries. Preserve IDs when changing models or camera framing to keep reviews attached.

The **3D** label marks live models with stills from the same scene and camera presets. Archive views are earlier in-engine captures or art review stills. Their model revision or interface can differ from the running game. The inspection viewer pauses movement and omits the player's car from the road. Cars use neutral studio lighting. The handset uses a standby screen in place of the game's live display. A few coastal views raise exposure to reveal the terrain. The compact edition uses compressed previews and reduced textures for the HTML preview size budget. Audio is catalogued by path and file size only. No audio plays.

## Rebuilding

Use the release worktree and the project's workload guard. These examples run from the repository root and assume the existing Vite and Playwright installation with a hardware D3D11 Chromium browser.

```powershell
$library = 'tools/three-nights/lowbeam/asset-library'
& $guard 2 node "$library/build.mjs" --render
& $guard 2 node "$library/sandbox-test.mjs"
& $guard 2 node "$library/sandbox-test.mjs" --high
& $guard 2 node "$library/qa.mjs"
```

Set `$guard` to the local path to `gentle.exe`. Each command finishes before the next starts. No game build output is changed.

- Use `--render` to regenerate the viewer and all cameras after changes to geometry, survey data or source inventories. To recapture a subset, append one or more ID prefixes such as `--render CT RD SG-10 UI-14`. New views and edited camera positions are captured automatically. Prefixes with no matching 3D entry stop the run. Other stills stay cached, so use a full render before a final handover.
- For fast model iteration use `--stills ST-06 SG-10`. To refresh all the physical roadside destinations together use `--stills PA FG FO`. This updates just the capture files and viewer cache, leaving the two HTML files alone until the next packaging run.
- With no flags, the builder repackages the last survey and viewer or creates them if missing. This is useful for interface edits. Add `--compact` to skip the large edition.
- `city.json` and `roads.json` contain world-space camera anchors. `survey.js` derives other angles from current route stations and vehicle dimensions. `pass.js` and `harbour.js` define regional cameras. `inventory.mjs` and `places.mjs` refer to original captures under `lowbeam.local/`. On a fresh checkout restore those local archives to include the historical views. The builder reports missing views and omits an archive-only card if none of its captures exist.
- The builder validates unique IDs and source paths. It writes a searchable `inventory.json`, proof images under `renders/`, an isolated viewer and a thumbnail cache alongside the HTML. Keep generated files local.
- `sandbox-test.mjs` loads the compact file in an opaque-origin iframe, denies every other URL, checks all embedded image decodes and exercises the 3D viewer and pinned notes. It checks all nine return cameras and recalls a saved return view at Furnace Works, the workshop and the meet deck. `--high` opens the large edition from disk. `qa.mjs` checks search, navigation, persistence, text export, alternate bridge IDs, mobile target sizes, reduced motion and enlarged text. Screenshots are saved beside the HTML.

The tests cover functionality. A human review of composition, lighting, model details and in-game readability is still useful. Send an ID and a note, with a pinned camera when a defect depends on the angle.
