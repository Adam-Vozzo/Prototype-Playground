# Lowbeam mountain road studies

The 24 photographs in this set are for private comparison. Each JPEG is the original web rendition, including any publisher's annotations or watermark. Some road views are stills published by the drivers who filmed their journeys. The set contains no video or audio. Keep the media under `three-nights.local/reference/ridge/` and out of game assets and public builds.

The local `sources.json` is an ordered array. Each `file` is relative to the manifest. The other fields are `publisher`, `topic`, `label`, `seen`, `ask`, `source` and `page`. The last two point to the image and its original publication. The source catalogue here, `ridge.json`, also records each file's original dimensions and SHA-256 digest.

## Comparisons along the drive

Study numbers refer to the order in this set. The photographs come from different roads, times and weather conditions. The suggested sequence is for an original route.

| Studies | Camera position | What to check |
| --- | --- | --- |
| 01–02 | Beneath the cedars | Let the root banks rise above the gutter. A handful of lit trunks can carry the morning colour while most of the road stays in shade. |
| 03–06 | Approaching and leaving a hairpin | Compare the red car’s angle in 05 with the black car’s line. In 06, look up to see the previous leg above the retaining wall. The [ascent](https://drive-2020.com/Kanto/Tochigi/No212.html) and [descent](https://drive-2020.com/Kanto/Tochigi/No208.html) at Nikko run one way. Use 02, 10 and 20 for opposing traffic markings. |
| 07–09 | Near the sea | Watch the gaps in the parapet, then the grass hiding the edge. A single mirror and a pair of arrow boards pick out the blind turn. |
| 10–12 | Through the last shops | Follow the wires from a high crossarm down to one frontage. Look for the vertical signs and shadows reaching into the road. |
| 13–15 | First glimpse of the gorge | The [Wada River crossing](https://meralu.livedoor.blog/archives/34500854.html) shows the approach, an expansion joint and the view down to pale gravel. Its steelwork sits below the road. The [prefecture’s bridge inventory](https://www.pref.wakayama.lg.jp/prefg/080300/080300/roukyuuka_d/fil/200901teikitenken.pdf) lists 長瀞橋 as Nagadoro Bridge. |
| 16–18 | Entering the red bridge | Use the [Shimanto photographs](https://mind-gas.com/archives/79536) for the through truss. Check the thin roof braces against the heavy side members. In [silhouette](https://www.tosa-days.net/entry/2016/03/01/014722), each low point in the upper outline lands on a pier. |
| 19–20 | Breaking out above the trees | Compare the wide view with road level. Grasses run up to the verge. The low cable barrier leaves the bay in clear view. |
| 21–24 | Turning into sunrise and stopping | Compare the muted bay before sunrise with the narrow reflection in direct light. The shaded benches and path in 24 give the lookout a human scale. |

## Two colour checks

Each value is the median of each RGB channel in an 11 by 11 pixel patch of the published JPEG. Coordinates start at the upper left of the original. These values describe the photographer’s exposure and processing. Use the differences between patches to judge a capture.

| Photograph | Feature | Centre in pixels | RGB |
| --- | --- | --- | --- |
| [02 · Nikko](https://jafmate.jp/drive/driveroute_20240613.html) | Sun on bark | 414, 130 | `#f2984d` |
| 02 | Cool road surface | 619, 1038 | `#6783ab` |
| 02 | Centreline | 778, 1076 | `#e0ab89` |
| [21 · Sagami Bay](https://dg1217.seesaa.net/article/507691592.html) | Sky above the cloud | 240, 52 | `#f58943` |
| 21 | Cloud bank | 444, 136 | `#826c7d` |
| 21 | Distant ridge | 398, 241 | `#625a89` |
| 21 | Far shore | 889, 276 | `#4c4c82` |
| 21 | Open water | 797, 341 | `#756691` |
| 21 | Near hillside | 497, 444 | `#192861` |
| 21 | Foreground trees | 513, 816 | `#0c0e21` |

## Checking the local set

Run from the repository root. The first command checks the original bytes and the eight-field manifest offline. The second regenerates only that manifest after checking every file.

```powershell
./three-nights.local/gentle.exe 3 node tools/three-nights/library/ridge-studies/studies.mjs --check
./three-nights.local/gentle.exe 3 node tools/three-nights/library/ridge-studies/studies.mjs --write
```

To restore one missing photograph, pass its catalogue filename to `--fetch`. This is the only command that needs a connection. It verifies the digest before saving and leaves existing files in place. A changed or unavailable image needs review against the original publication.

```powershell
./three-nights.local/gentle.exe 3 node tools/three-nights/library/ridge-studies/studies.mjs --fetch ridge-cedar-light.jpg
```
