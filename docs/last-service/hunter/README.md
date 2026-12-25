# Night hunter • build and inspection

[First unpainted pass](bare.jpg) · [Finished shoulders](joins.jpg) · [Portrait](head.jpg) · [Design notes](../../../tools/characters/NightHunter/plan.md)

The new character starts with a single connected flight suit from the neck to both wrists and both soles. The build does not load a prior figure or character texture. The jacket, back and sleeves share vertices. The two gloves, head, folded collar, scarf ends, swept locks and receiver are separately shaped surfaces in the same exported mesh.

## How the shoulder turns

A 48-point ring forms the chest. Eight segments on either side are left open through four rows. This makes each sleeve opening a 24-edge loop. The first sleeve patch indexes the opening itself. Seven cubic sections turn the top of the shoulder into the arm, with a shorter curve underneath. An elbow frame carries the section around the forearm. Three local relaxation passes use the surface’s edge neighbours, including across UV seams.

The saddle uses 24 edges from each half of the pelvis and a shared eight-edge inseam. The leg contour narrows above the kneecap, opens toward the calf and tapers again through the ankle. The skeleton measurements are in the design notes. The solver rejects a grip or foot position beyond the reach of either link. The handlebar centres are at ±34, 120, −59 cm and the revised boot heel contacts at ±26, 44.25, 5 cm.

The Blender script builds the level T-pose first. It generates the same face indices again for two footfalls, two passing steps, four seated shapes, relaxed stance and inhale. It asserts identical topology at each step and checks every edge has two incident faces before exporting. The runtime blends the resulting position and normal morphs in seconds.

## Posture and motion revision

The first release put both feet almost level and kept a hand raised to the chest during the whole shift. Feedback on those poses prompted three new silhouette checks. The first staggered the contact points and widened the forearms and calves, but the raised wrist hung in space. The second gave the wrist a clasp to reach for, built up the instep and added a leather kit on the belt. The final pass brought the glove near the clasp and raised both palms to clear the rubber on the bars.

- [Walking cycle](gait.jpg) shows eight samples from three angles. In the crossing frames, the free heel lifts and the sole tilts. Hip and shoulder rotations oppose each other. The gait is a time-based blend, so some sliding can occur at high speed and in a strafe.
- [Bank and wind](turn.jpg) compares coasting, left, full throttle and right. Speed folds the spine forward, lifts the lower locks of hair and carries both scarf tails back. The lateral response eases through turns. This is a keyed cloth approximation.
- [Controls](controls.jpg) checks the riding pose on the actual rendered bike from both sides. Initial close-ups showed the knuckles entering the top of each grip. The new finger arcs reach beyond the leading edge before curling. Glove and shoe contacts are approximations, without soft-body compression.
- [Top, soles and underarms](poles.jpg) checks the T-pose, standing pose and seated pose. The boot upper, cuff and belt are separate costume surfaces. All pose morphs share the connected torso and sleeves.

## Reference review and corrections

I compared the distinct fringe tips in Peripeteia’s pale portrait with the dark silhouette and narrow gold details of the Gloaming cast. Irena’s original cheek locks formed a single straight curtain. The [portrait sheet](head.jpg) now starts with a neutral front view before the tilted idle and two obliques. Short curls break away from a longer wind-driven layer at the nape. The roots use a separate dark patch of the atlas.

An independent review caught the fringe crowding the amber eye, a bright fleck at the part, an inward gaze and a hot band on the scarf. I split the fringe by the receiver, narrowed the flyaway, moved the irises apart, padded the hair texture and lowered the scarf contrast. The seam now falls behind the neck. The runtime uses a diffuse Lambert material with a little of the colour map visible in shadow. The highlights on the brass and stitching are painted.

The new sleeve centres sit 30.46 cm apart at 137.7 cm in neutral. A dark fold above the belt separates the narrow waist and the wider hip line. The resting hand sits lower and the elbows stay closer on the passing step. I checked the revised arms at the [grips](controls.jpg) and on [foot](gait.jpg). The same grip, footrest and scarf wind targets still drive the rider.

## What I checked in Chromium

- [Neutral](neutral.jpg), [idle](idle.jpg) and [seated](ride.jpg) show the GLB every 45° in colour, side-lit clay and wire. The first seated silhouette had pointed knees and a scarf that rose behind the head. I relaxed the contours and changed the scarf’s trailing frame to stay below the rider's line of sight.
- [Shoulder crops](joins.jpg) cover the front, underside, rear and obliques of all three poses. The sleeve surface remains connected as the armpit folds. The gold bands are painted directly on it.
- [Gloves](palms.jpg) compare the open pair with the bent grip. The seated controls themselves are absent in this check. Each glove is one surface from the wrist to all five tips. The sleeve returns inside the glove cuff.
- [Breathing cycle](extremes.jpg) shows both extremes and the return in four directions. The feet do not move between idle shapes.
- [Face](head.jpg) shows the original enamel portrait wrapped around the sculpted cheek, jaw and nose. The amber and sea-green eyes use separate painted irises. Temple locks overlap, and their highlights can still show sharp changes across the crown.

The manifold check does not prove no surfaces intersect. Individual finger pressure, every hair overlap and the intermediate gait have not been exhaustively tested. The game uses idle, walk and ride for the hunter. The aiming and downed actions belong to other roles.

## Glove and scarf correction

[Previous hands](previous-palms.jpg) · [Same camera after the rebuild](palms.jpg) · [Registered neutral pair](webs.jpg) · [Grip with and without the bike](grips.jpg)

In the previous neutral upper view the sleeve ran into a narrow rectangular block, and the outside digits only touched the corners. The first new export connected each web but still showed a rectangular step at the wrist. The rolled cuff now covers that step and returns inward. The reflected neutral pair has matching wrist, thumb and finger positions to within 0.001 mm before export. Both forearms maintain their original lengths. The grip sheet uses the same camera down each column. Its first row shows clay and the last two show the painted hands with the bike hidden and visible.

For each palm, thumb and finger the build checks vertex clearance to the rectangular rubber grip. The nearest samples lie 0.6–3.4 mm from the box measured along the limiting axis. The previous test fit put the small finger nearly 4 mm inside. These are sampled distances. The crossbar, shield and interpolated triangles have no pressure or collision solver.

The tail roots now enter a shared knot at the right rear of the scarf. Changing the tail UVs removed two ochre blocks at the anchor that were actually enlarged stitches. [Oblique close-ups](joins.jpg) show the attachment under the tips of her hair. I checked the quarter-second idle from the lineup. Her low glove clears the leg edge and the other hand rests in front of the high hip. Dark glove fingers still blend with the suit at lineup scale.

## Rebuild

The export used Blender 4.3.2. From the root of the repository, with Pillow installed, run the following.

```sh
python tools/characters/NightHunter/pigment.py
blender -b -t 2 --factory-startup --python-exit-code 1 --python tools/characters/NightHunter/forge.py
npm run dev -- --host 127.0.0.1 --port 5173
```

With Playwright available and CHROME set to the Chromium executable if needed, run the capture from another terminal.

```sh
node tools/characters/NightHunter/prove.cjs webs grips neutral idle ride joins palms extremes head hud gait turn controls poles
```

The earlier bare sheet predates the proportion change. It records the construction stage before the facial sculpt, suit relaxation and painted features. The packed Blender file and generator contain the finished version.
