# Last Service · architectural study

![Two night streets above the fog, the office, the atrium, the lower city and the radio mast](positions.webp)

These six Chromium captures isolate the city without actors, camera effects or interface. They were rendered at 1000 × 600, 62° vertical field of view, simulation time 20 seconds. The camera positions are given as x, y and z in metres.

| Study | Camera | Looks toward | Phase |
| --- | --- | --- | --- |
| Garage roof | 4, 1.45, 6 | 0, 1.1, 0 | 0 |
| Viaduct | 0, 2.8, −25 | 8, 4, −40 | 0 |
| Night office | −10, 1.6, 5 | −10, 1.2, 11 | 0 |
| Tenement | 0, 11.6, −244 | 0, 11.4, −254 | 0 |
| Undercity | 78, 36, −86 | 98, 24, −78 | 0.7 |
| Relay | 88, 37, −134 | 130, 18, −135 | 1 |

I used the [Peripeteia press kit](https://90s.graphics/presskit/) as a visual reference for relative scale, staining, window brightness and the way distant buildings disappear into light below the player. All textures and signs here are drawn at runtime. The first renders had an evenly lit roof, blank side walls and a lobby that was bright all the way to the corners. A second pass exposed the windows behind the corner piers, darkened the room edges, added contact shadows, and broke the light across the wet roof. The last pass added the red woven runner, loose papers and ministry posters, plus a warm break in the clouds after the green morning mist.

The wet highlights use a distorted window texture along the reflected view direction. They suggest a reflected skyline without a second scene render, so individual lights will not align exactly. The lower city consists of 3,100 instanced silhouettes fading into height fog.
