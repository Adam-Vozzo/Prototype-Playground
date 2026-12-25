# Night hunter • build and inspection

[First unpainted pass](bare.jpg) · [Finished shoulders](joins.jpg) · [Portrait](head.jpg) · [Design notes](../../../tools/characters/NightHunter/plan.md)

The new character starts with a single connected flight suit from the neck to both wrists and both soles. The build does not load a prior figure or character texture. The jacket, back and sleeves share vertices. The glove fingers, head, folded collar, scarf ends, swept locks and receiver are separately shaped surfaces in the same exported mesh.

## How the shoulder turns

A 48-point ring forms the chest. Eight segments on either side are left open through four rows. This makes each sleeve opening a 24-edge loop. The first sleeve patch indexes the opening itself. Seven cubic sections turn the top of the shoulder into the arm, with a shorter curve underneath. An elbow frame carries the section around the forearm. Three local relaxation passes use the surface’s edge neighbours, including across UV seams.

The saddle uses 24 edges from each half of the pelvis and a shared eight-edge inseam. The leg contour narrows above the kneecap, opens toward the calf and tapers again through the ankle. The skeleton measurements are in the design notes. The solver rejects a grip or foot position beyond the reach of either link. It places the seated glove centres at ±34, 120, −59 cm and the boot bottoms at ±26, 46, 5 cm.

The Blender script builds the level T-pose first. It generates the same face indices again for the two walking extremes, seated pose, relaxed stance and inhale. It asserts identical topology at each step and checks every edge has two incident faces before exporting. The runtime blends the resulting position and normal morphs in seconds.

## What I checked in Chromium

- [Neutral](neutral.jpg), [idle](idle.jpg) and [seated](ride.jpg) show the GLB every 45° in colour, side-lit clay and wire. The first seated silhouette had pointed knees and a scarf that rose behind the head. I relaxed the contours and changed the scarf’s trailing frame to stay below the rider's line of sight.
- [Shoulder crops](joins.jpg) cover the front, underside, rear and obliques of all three poses. The sleeve surface remains connected as the armpit folds. The gold bands are painted directly on it.
- [Gloves](palms.jpg) compare the open pair with the bent grip. The seated controls themselves are absent in this check. The thumbs, palms and bent fingers overlap at the webs. Small ridges at the glove cuffs remain visible in close-up.
- [Breathing cycle](extremes.jpg) shows both extremes and the return in four directions. The feet do not move between idle shapes.
- [Face](head.jpg) shows the original enamel portrait wrapped around the sculpted cheek, jaw and nose. The amber and sea-green eyes use separate painted irises. Temple locks overlap, and their highlights can still show sharp changes across the crown.

The manifold check does not prove no surfaces intersect. Individual finger pressure, every hair overlap and the intermediate gait have not been exhaustively tested. The game uses idle, walk and ride for the hunter. The aiming and downed actions belong to other roles.

## Rebuild

The export used Blender 4.3.2. From the root of the repository, with Pillow installed, run the following.

```sh
python tools/characters/NightHunter/pigment.py
blender -b -t 2 --factory-startup --python-exit-code 1 --python tools/characters/NightHunter/forge.py
npm run dev -- --host 127.0.0.1 --port 5173
```

With Playwright available and CHROME set to the Chromium executable if needed, run the capture from another terminal.

```sh
node tools/characters/NightHunter/prove.cjs neutral idle ride joins palms extremes head hud
```

The earlier bare sheet records the construction stage before the facial sculpt, suit relaxation and painted features. The packed Blender file and generator contain the finished version.
