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
| Buildings beyond the detailed circle | [Overture Maps](https://overturemaps.org/) | ODbL |
| Watch House, 177 Darling Street, old post office | Walking-tour photographs and notes, [Balmain Association](https://balmainassociation.org.au/) | Looked at for reference; nothing copied |
| House fronts along the filmed streets (below) | The owner's screen recordings of walks through Apple Look Around | Looked at for reference; nothing copied |
| Age, materials and styles of the terraces | Inner West Council heritage conservation area studies | Looked at for reference |

No imagery ships with the prototype.

## Measured, and guessed

**Measured:** each building's position, width, depth and roof; roof colour and type; awnings and
verandahs that show from above; streets, crossing, trees and their spread, pools, cars; the slope;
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
- Queens Place, with the old post office and the side of 201 Darling Street.

Sizes of openings and the pattern of the ironwork are still by eye. People, number plates and
temporary banners in the footage were left out on purpose.

**Guessed:** wall colours, doors, window patterns, fences and iron lace everywhere else: Waite
Avenue, Duncan and Fawcett Streets, Curtis Road, Campbell, Jane, Eaton and McDonald Streets, Hoffmans Lane
(beyond what shows from Darling Street), Darling Street beyond the stretch above, Ann and
Stephen Streets south of Gladstone, and all the backs. Storeys there were judged from shadows and roof
steps, then compared with Overture's machine-estimated heights, which are rough.

In the west, these are guesses too: the fronts of 229 to 237, the church tower's street-side details and hall, the
height of the figs in Gladstone Park, its benches and lamps, and building heights to about half a metre. The church
tower is drawn as it stands in the latest aerial photograph, cut off flat; older pictures show a spire on it.

## The west

Everything past number 201 is a section of its own in `west/`, fetched when you come within about 110 metres, open the
map or go up for the bird's eye view. `section.ts` says what a section is made of: tables like those in `town.ts`, plus
`build` functions for what the tables can't say. `build` runs between frames, so it `yield`s after every few
milliseconds of work. `street.ts` has the roads, footpaths, signs and cars; `north.ts`, `south.ts`, `church.ts` and
`park.ts` have what stands beside them.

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
```

Run it again after moving buildings or roads, since fences are clipped against them. The second
file is optional; without it there is no backdrop beyond the circle.
