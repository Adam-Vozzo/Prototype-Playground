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
| Age, materials and styles of the terraces | Inner West Council heritage conservation area studies | Looked at for reference |

No imagery ships with the prototype.

## Measured, and guessed

**Measured:** each building's position, width, depth and roof; roof colour and type; awnings and
verandahs that show from above; streets, crossing, trees and their spread, pools, cars; the slope;
lot lines; the bearings and heights of the landmarks on the skyline.

**Guessed:** wall colours, doors, window patterns and iron lace, except on the three buildings with
photographs. Storeys were judged from shadows and roof steps, then compared with Overture's
machine-estimated heights, which are rough. Fence styles are invented. Street-level imagery
(Google Street View, Apple Look Around) was not used, so expect fronts to differ from life.

To correct a house, edit its line in `town.ts`; every field is described at the top of the file.

## Rebuilding `survey.json`

```bash
node tools/darling-street/dump.mjs > town.json
python3 tools/darling-street/bake.py town.json overture_buildings.json   # numpy, pillow, shapely
```

Run it again after moving buildings or roads, since fences are clipped against them. The second
file is optional; without it there is no backdrop beyond the circle.
