# Zofia, switch operator

| Previous export | New export |
| --- | --- |
| ![Three-quarter portrait](../../../public/last-service-review/operator-before.webp) | ![Revised portrait with the same camera](../../../public/last-service-review/operator-after.webp) |
| ![Thigh cutting through the coat](../../../public/last-service-review/waist-before.webp) | ![Same frame of the gesture](../../../public/last-service-review/waist-after.webp) |

## The failed pose

At 0.25 s the viewer’s right thigh broke the embroidered edge, while a red shelf extended beyond the belt on the other side. The original coat rotated about the model origin after attachment to the hips. The leg advanced independently. Removing the rotation alone left the thigh outside the panel in every idle sample.

[Gloaming’s Sable checks](../../../tools/characters/Sable/verify.py) distinguish deliberate inner seam contacts from visible crossings. That distinction was missing from the previous Last Service review. Here the outer panel, lining, bound edges and chain all belong to Train. None may cross either leg, boot or shoe. The [test](../../../tools/characters/Zofia/verify.cjs) loads the exported GLB and refits a triangle hierarchy after each runtime pose.

| Poses with an intersection | Lineup | Neutral | Idle | Approach and release | Walk | Fallen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous export | 1/1 | 0/1 | 192/192 | 96/96 | 96/96 | 0/1 |
| First lined cut | 0/1 | 0/1 | 0/192 | 0/96 | 38/96 | 0/1 |
| Revised cut | 0/1 | 0/1 | 0/192 | 0/96 | 0/96 | 0/1 |

The revised cut stays fixed beneath the belt. The two front panels follow their respective knees in hip coordinates, with the influence tapering toward the hem. The first refit still pinched behind the thighs about 82–88 cm above the ground in pattern space. The back now has more room there. These checks only cover the listed mesh pairs and times.

[Waist turn](fit.jpg) · [Waist in clay](fitclay.jpg) · [Walking](walk.jpg) · [Full turn](idle.jpg) · [Clay](clay.jpg) · [Neutral](neutral.jpg) · [Neutral clay](neutralclay.jpg)

## Portrait and gesture

The first row above shows panel eight of the close turn at the same angle and time. The original fringe concealed the brows, the eyes sat on a strongly curved surface, and the thin mouth had little expression. The new face has a flatter orbital plane, separate nose and lip profiles, and brows visible beneath a shorter fringe. The tied silver hair, high collar and glass earring were design choices. The [resident lineup](../../../public/last-service-review/castg.webp) was a reference for staging and material separation. All geometry and paint were made for Last Service.

An independent reviewer found a flat patch behind the ear, an exposed root, dark glove and rigid coat in the first refit. The second portrait tucked the roots into the part and brought the lower hair into the tie. We also adjusted the raised glove target, softened the elbows, added a continuous lapel edge, and gave the boots separate soles, arches and heels.

[Head turn](close.jpg) · [Gaze and profile](gaze.jpg) · [Shoulders](joins.jpg) · [Gloves](gloves.jpg) · [Close approach](near.jpg) · [Radio gesture](motion.jpg) · [Design notes](../../../tools/characters/Zofia/design.md)

The skirt can still bend as a single mass at high knee lift. One rear oblique shows a dark line under the jaw. The ear has little internal detail. The open glove turn does not establish continuous fingertip pressure or rule out contact with every hair strand. The renderer uses procedural motion, so opening the GLB alone shows the neutral pattern.

## Reproduction

Use Blender 4.3, Python with Pillow and NumPy, and DejaVu Sans. Run from the repo root with Vite on port 5173, Playwright installed and Chromium at /usr/bin/chromium.

```sh
python3 tools/characters/Zofia/paint.py
blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/characters/Zofia/build.py
node tools/characters/Zofia/verify.cjs
node tools/characters/Zofia/review.cjs fit fitclay idle neutral neutralclay close gaze gloves clay joins near motion walk
OUT=/tmp node tools/characters/Zofia/lineup.cjs
```
