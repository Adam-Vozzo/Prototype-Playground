# Wiktor, night superintendent

[Original design and contact plan](../../../tools/characters/Stationmaster/DESIGN.md) · [Clay blockout](block.jpg) · [Open arms](neutral.jpg) · [Final figure](cast.jpg)

The coat begins as one continuous bell. Each armhole removes eight longitudinal panels over four intervals. The next sleeve section joins all 24 existing boundary vertices. There is no separate shoulder cap. The outer sleeve curves forward to the offered palm. The other glove hangs back, away from the counter. Both shoulder and glove patterns use mirrored coordinates at rest. The final gesture uses reshaped sleeve rings and the same palm and finger dimensions.

The clay export revealed hard corners at the elbow and jacket hem. A subdivision pass rounds the fabric. The first painted export exposed a bare scalp in back and a bright triangular sleeve border which squared off the shoulder. Thirteen swept tufts now bridge the nape. Two thin bands replace the sleeve border. The triangular embroidery remains at the hem. The face and eyes wrap around the skull. The nose, two swept brows, moustache, eyepiece and collar clasp stand proud of the surface.

The full turn uses a 2.3 m orthographic span, then 95 cm portraits and a tighter final row. The first two rows check both gloves and legs at 45 degree intervals. The last views look down on the crown and up from the boots. Two portrait views sample opposing points in the nod. The clerk leans forward with the punched ticket. A weighted bend above the belt follows the nod while his boots stay planted. The lifted wrist carries the ticket forward and upward, clear of the side dialogue panel. The in-game conversation adds perspective and coloured lighting.

The generated pattern in centimetres has a 64 cm shoulder span at the first free rings, 34 cm skull height, 28 cm width at the eyes, about 26 cm skull depth, and 28 cm between boot centres. The T-pose uses a 58 cm sleeve reach from first free ring to wrist, then 17.7 cm to the middle fingertip. This is a static costume study. The neutral pattern does not verify exact skeletal lengths through the gesture. The sleeve UV seam is visible from the side. Blender reported zero open edges in both source meshes. The second review confirmed that the boots appear grounded. The grip study below measures the revised hand and ticket contact.

## Rebuild

Run in tools/characters/Stationmaster. The review script uses Playwright and the repository's Vite server on port 5173.

```sh
python3 paint.py
blender -b --python build.py
node check.cjs ../../../docs/last-service/clerk/cast.jpg
NEUTRAL=1 blender -b --python build.py
node check.cjs ../../../docs/last-service/clerk/neutral.jpg /tmp/clerk.glb
```

## Costume and expression review

The first turn in this pass read as cross-eyed. The reviewer also found the back of the coat too plain. The correction moves each iris three atlas pixels towards the temple, adds a piped yoke above the centre pleat and breaks the nape into two overlapping rows of tapered locks. The moustache turns up beyond the cheeks. The torso shifts towards the offered ticket, with the chin counter-tilted. The game uses diffuse cloth with a low painted fill so the station lamps cannot produce moving white reflections across the sleeves. The updated neutral turn removes the ticket and disables the bend for inspection.

## Ticket and footwear checks

[Grip, with and without the card](grip.jpg) · [Open gloves and neutral stance](gloves.jpg)

The frontal figure and hand studies use the lineup pose at 0.25 seconds. Originally the card appeared to float above four straight fingers. The first pinching gesture still let the leather cross the paper along its lower edge. The revised build fits the subdivided finger pads and thumb to opposite faces of the card in its own coordinate system. The coat leans while the hand and card share a single translation. The first two rows of the grip study show identical views with and without the ticket. The resting hand turns outward so the fingers separate in front view.

The first boot study showed the vamp cutting through the toe cap. The second replaced the cap with a dyed panel but left a stepped edge and two disconnected-looking sole bars. In the final export the sole, heel and vamp share one mesh with a raised arch beneath. An oxblood dye follows the curve of the toe and a narrow welt picks up the light. At lineup scale, nearest sampling on the atlas preserves the facial lines and hem embroidery. The trousers taper around the knees and gather above the gaiters.

Run the following commands from the same directory after rebuilding both exports. The grip check measures the card against the exported coat mesh, including both gloves, at 48 points in an offer cycle. It rejects any triangle crossing or a closest distance greater than 1 mm. That check passed on the revised export. It does not establish individual fingertip pressure, paired finger lengths in the curled grip or all intermediate contacts.

```sh
DETAILS=1 node check.cjs ../../../docs/last-service/clerk/grip.jpg
DETAILS=1 node check.cjs ../../../docs/last-service/clerk/gloves.jpg /tmp/clerk.glb
```
