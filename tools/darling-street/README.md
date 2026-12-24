# Surveying Darling Street

How `src/prototypes/darling-street` was measured, what it rests on, and what is a guess.

Coordinates are metres from 200 Darling Street, Balmain (33.85845° S, 151.18596° E, from the
national address file): x runs east, z runs south, heights are relative to the ground there.

## Sources

| What | From | Licence |
| --- | --- | --- |
| Roofs, awnings, roads, trees, parked cars | 6 cm aerial imagery, [NSW Spatial Services](https://www.spatial.nsw.gov.au/) | © State of New South Wales, CC BY 4.0 |
| Lot boundaries and street numbers (fences, gardens) | NSW property cadastre, same source | CC BY 4.0 |
| Ground height | 2025 LiDAR 5 m ground model, [Geoscience Australia](https://elevation.fsdf.org.au/) | CC BY 4.0 |
| Street names, shops | [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors | ODbL |
| Buildings beyond the detailed circle, the harbour's edge | [Overture Maps](https://overturemaps.org/) | ODbL |
| Watch House, 177 Darling Street, old post office | Walking-tour photographs and notes, [Balmain Association](https://balmainassociation.org.au/) | Looked at for reference; nothing copied |
| House fronts along the filmed streets (below) | The owner's screen recordings of walks through Apple Look Around | Looked at for reference; nothing copied |
| Age, materials and styles of the terraces | Inner West Council heritage conservation area studies | Looked at for reference |

No imagery ships with the prototype.

## Measured, and guessed

**Measured:** each building's position, width, depth and roof; roof colour and type; awnings and
verandahs that show from above; streets, crossing, trees and their spread, pools; the slope;
lot lines; the bearings and heights of the landmarks on the skyline.

**Checked against street-level imagery:** wall colours, openings, balconies, parapets, gables, front
fences and street furniture along
- Darling Street, both sides, from about number 224 (Queens Place) to the Watch House and 186, with the
  crossing, the bus stop and the open reserve beside the Watch House;
- Darling Street west of there: 201 to 215A, the London Hotel and 226 to 242 with their raised footpath, the
  roundabout, St Andrew's Church, Gladstone Park's wall, stairs and corner, the bus stops, and 225 to 241;
- Stephen Street from Darling to Gladstone, with the two corner houses south of it;
- Gladstone Street from Stephen to Ann, both sides;
- Ann Street from Darling to Gladstone, with the flats on the south-west corner;
- Colgate Avenue, both sides, from Darling Street down to the edge of the circle, with the Duncan Street corner;
- Waterview Street, both sides, from Queens Place to the edge of the circle;
- Queens Place, with the old post office and the side of 201 Darling Street;
- Darling Street from Booth Street to the Birchgrove Road roundabout, both sides: Loyalty Square, the Unity Hall
  Hotel, the shops, the Institute Arcade, the arcade across from the bank, The Cottage, the Post Office and Court
  House, the Town Hall and the Fire Station;
- Darling Street from St John Street down to the ferry wharf, both sides: number 145, the bowling club, St Mary's,
  the East Village Hotel, Oddfellows Hall, Thornton Park and the wharf;
- Colgate Avenue from the edge of the circle to the old Palmolive factory, and Cooper Street.

Sizes of openings and the pattern of the ironwork are still by eye. People, number plates, phone numbers and
temporary banners in the footage were left out on purpose.

**Thinned out:** about two in five of the cars in the aerial photograph are left in, where they stood.

**Guessed:** wall colours, doors, window patterns, fences and iron lace everywhere else. That is nearly every
side street, once you're past the houses on its corners, and all the backs. Storeys there were judged from shadows
and roof steps, then compared with Overture's machine-estimated heights, which are rough.

Guesses on the filmed streets themselves, where the footage was blurred, blocked or facing the other way:

| Stretch | Guessed |
| --- | --- |
| `west/` | The fronts of 229 to 237, the church tower's street-side details and hall, the height of the figs in Gladstone Park, its benches and lamps, and which flowers are out: the beds are replanted through the year. The tower is cut off flat, as in the latest aerial photograph; the recording, made from older pictures, shows a spire. |
| `townhall/` | The middle of the Town Hall's front, 385 to 387, 392 to 400, 427 to 429, the names on 379 and 382, and the houses in North, King and Jacques Streets and Birchgrove Road |
| `village/` | The Cottage's terrace behind its fence, and everything inside it; the yard of 344 behind its pickets; the pictures on the gallery's banners at 340 |
| `loyalty/` | The inside of the arcade and the shops along it, the Woolworths door beside the bank (behind scaffolding in the recording), and the names on 256 and 266. Westpac's lot, 274, and the arcade's, 269 to 271, come from their own listings and the aerial photograph. |
| `ewenton/` | Street numbers 138, 140 and 163, and those in Ewenton and Cooper Streets; the bowling club's deck, shelters, floodlights and signs; the fronts of 2 and 4 Hart Street |
| `church/` | Several fronts near St Mary's, the shape of 109, and what is painted on the East Village Hotel's side wall beyond a sea, sand and birds |
| `wharf/` | 43 to 47, mostly hidden by trees; window counts on 16, 18, 22, 24, 36 and 38; the ferry's name, the moored boats, and the park's sign and lamps |
| `colgate/` | The east end of Walumil Street, and parts of Cooper Street. The jetty at 7A Cooper Street is left out. The shipyard's walls and doors, and the ferry on its slip. |
| `hart/` | Every house front, colour and garden; the height of the wharf's deck and what stands on it; the propellers' exact shapes and the park's sign. Plans, roofs, the wharf's outline, the paths, the trees and where the propellers lie are from the aerial photograph. |

What each shop sells is a guess wherever its sign doesn't say. Building heights are good to about half a metre.

## Stretches

The first 100 metres around number 200 are `town.ts` and `survey.json`, and are always there first. The rest of the
street is cut into stretches, each a folder of its own:

| Folder | From | To |
| --- | --- | --- |
| `townhall/` | Birchgrove Road roundabout | Rowntree Street |
| `village/` | Rowntree Street | Mort Street |
| `loyalty/` | Mort Street | Booth Street, by Loyalty Square |
| `west/` | Booth Street | number 201, past Gladstone Park and the London Hotel |
| `colgate/` | Colgate Avenue | the old Palmolive factory, and back by Cooper Street |
| `ewenton/` | St John Street | past the bowling club and Ewenton Street |
| `hart/` | the top of Hart Street | Propeller Park, the little beach, and under the wharf to the Colgate promenade |
| `church/` | St Mary's | Union Street |
| `wharf/` | Union Street | the Balmain East ferry wharf |

- `reaches.ts` has every stretch's line, how far you can wander from it, how wide it's painted, and its claim: the ground
  it alone draws. Claims meet along kerbs and lot lines, so nothing is drawn twice.
- `section.ts` says what a stretch is made of: tables like those in `town.ts`, plus `build` functions for what the tables
  can't say. `build` runs between frames, so it `yield`s after every few milliseconds of work.
- `stretches.ts` fetches and builds a stretch as you come near, a little each frame, paints it in, and clears it away once
  it's far behind. The first part of town keeps plain shapes standing in for a neighbour until that neighbour comes.
- `parade.ts` builds ordinary shops from a short description, and `fit.ts` gives each one its own window, doorway, tiles and
  goods. Landmarks have files of their own.
- `harbour.ts` draws the water, from the shoreline in `harbour.json`. The surface is 20.9 metres below number 200.

## Keeping it solid and still

- Two surfaces in the same plane flicker. Keep anything laid on a wall or the ground at least 12 mm proud of it, and end a
  trim short of a corner it shares with another wall. `lay` in `land.ts` folds flat shapes over the ground exactly.
- Walls drawn at body height are made solid by `walls.ts` if nothing solid was given for them. Give whole buildings a `solid` of
  their own all the same, so that nobody can stand inside. A solid with `under` stands clear of the ground at that height: you walk beneath it, and the camera still stops at it.
- Posts and signs keep off the road: check with `roadAt`, or place them with `kerb`.

## Correcting a house

Edit its line in `town.ts`; every field is described at the top of the file. Three levels of detail:

1. Nothing but a roof, colours and `n` windows: the generic front, partly random. These are the guesses.
2. `dn` and `up`: the exact openings on each floor, one letter per bay (`w` window, `d` door, `f` French
   doors and so on; the full list is above `bays` in `kit.ts`), with `par`, `ped` and `ver` for the rest.
3. `special`: a front of its own in `fronts.ts`, built from the pieces in `kit.ts` (arches, Dutch gables,
   balconies that turn corners, crests, railings).

Front fences that have been seen go in `FENCES`, and replace the invented one on that lot line. Lots that
are open in life go in `OPEN`, which leaves the surveyed line unfenced.

## Trees

`TREES` holds the canopy as seen from above. A street tree leans over the road, so the middle of its
canopy is often not where it stands: give the trunk's own position as the last two numbers when it is
known. Whatever the numbers say, `verge` in `land.ts` moves any trunk to the nearest spot off the road
and out of the buildings.

Signs, bins, lamps and bollards go through `kerb` in `props.ts`, which does the same for them. Use it for
anything new that stands on the ground.

## Rebuilding `survey.json`

```bash
node tools/darling-street/dump.mjs > town.json
python3 tools/darling-street/bake.py town.json overture_buildings.json   # numpy, pillow, shapely
python3 tools/darling-street/bake.py west overture_buildings.json        # west/survey.json, after the first
# Every other stretch and harbour.json, after those two. Add names, such as `church wharf`, to do only those.
python3 tools/darling-street/bake.py rest town.json overture_buildings.json overture_water.json
```

Run it again after moving buildings or roads, since fences are clipped against them. The second
file is optional; without it there is no backdrop beyond the circle.
