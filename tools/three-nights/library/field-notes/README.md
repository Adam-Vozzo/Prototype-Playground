# Chimefall and Moltwood field notes

These photographs are for private visual comparison. Keep the photographs and generated manifests under `three-nights.local/reference/studies/`. Leave them out of the games, public builds and distribution. The two JSON files here contain attribution, observations and a SHA-256 checksum for each reviewed still. Each `page` points to the original publication, and `source` identifies the actual image rendition. The credit names the publisher or photographer. Watermarks and image borders are intact.

## Compare the motion

Study numbers follow the order of each game's own field notes. The shot names below refer to the local captures. Try the small view first and then magnify the point of contact.

| Game | Studies | Capture or moment | What to follow |
| --- | --- | --- | --- |
| Chimefall | 01, 03 | Piled high | The gap between ram and bell, the dark mouth and the bands around the waist |
| Chimefall | 02, 07–08 | Lighting the train | A loaded worker’s feet, the sag at the haulers’ hands and the cables leaving the pulleys |
| Chimefall | 04–06 | Bell wave, then Cinder peal | The lit side of a passing basket and the broken glow on the distant volcano |
| Chimefall | 09, 13 | Rigging | Both ends of the moving cradle and the open space behind its ropes |
| Chimefall | 10–12 | Night freight | Gold leaving the grate, a wheel pin and the lamp at the front of the engine |
| Chimefall | 14–15 | Bellship, then Updraft | The tapered seams and the first light between hull and dock |
| Moltwood | 01–02 | Bell meadow, then Ice at the weir | Rye’s eye and tail in profile, then the gap between a bee and its cargo |
| Moltwood | 03 | Startle a Windhare | The order in which the feet leave the ground and the particles left behind |
| Moltwood | 04–06 | Orchard fox | The chest rises while the hind legs are still folded, then the tail uncoils |
| Moltwood | 07–08, 12–13 | Moonfen | The newt’s chin above the water, the first spore, the mud between pools and the broken wake |
| Moltwood | 09 | Cometwing crossing | The angle between the front and rear wings at the narrowest point of the flap |
| Moltwood | 10–11 | Nightkite and the Gullet during their guards | Lift at the shoulder, then the space under a swelling throat |
| Moltwood | 14–15 | Ice at the weir, then Rimeheart | Gaps in the frost and between the antlers as the head drops |

The three fox images are Ron Dudley’s photographs 7225–7227 of one pounce. They show the order of the poses. No playback speed is implied.

The Kīlauea photograph shows cooling lava, and the cliff railway releases water ballast. Both serve as comparisons for flowing material. The San Diego Zoo leafcutter image uses the zoo’s own [smaller listing rendition](https://animals.sandiegozoo.org/animals) of the photograph on its species page. The USS Akron dawn photograph comes from the Hays R. Browning collection. The archive leaves the direction of travel open.

## Local checks and indexing

Run from the repository root with Node 24. The default check verifies the local bytes, required fields, HTTPS links, unique filenames and exact eight-field manifests. The write command verifies all photographs before regenerating the two private manifests. Both commands run offline and leave the shared viewer and game files alone.

```powershell
./three-nights.local/limit.exe 3 node tools/three-nights/library/field-notes/studies.mjs --check
./three-nights.local/limit.exe 3 node tools/three-nights/library/field-notes/studies.mjs --write
```

## Restore a missing photograph

The optional fetch command requests one listed still and checks its hash before saving. It verifies existing files without downloading them again. It will stop on a changed file, unavailable link or timeout. Review the original page before replacing any source or checksum.

```powershell
./three-nights.local/limit.exe 3 node tools/three-nights/library/field-notes/studies.mjs --fetch moltwood fox-rise.jpg
```

For a fresh local library, run this from PowerShell. Each missing file gets a separate turn with the shared CPU limiter. The loop stops at the first failure and can be resumed without fetching verified files again.

```powershell
$notes = 'tools/three-nights/library/field-notes'
foreach ($game in 'chimefall', 'moltwood') {
    $entries = Get-Content -LiteralPath "$notes/$game.json" -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($entry in $entries) {
        $file = $entry.file
        if (Test-Path -LiteralPath "three-nights.local/reference/studies/$game/$file") { continue }
        ./three-nights.local/limit.exe 3 node "$notes/studies.mjs" --fetch $game $file
        if ($LASTEXITCODE -ne 0) { throw "Check $game/$file before resuming" }
    }
}
./three-nights.local/limit.exe 3 node "$notes/studies.mjs" --write
```
