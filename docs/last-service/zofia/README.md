# Zofia, switch operator

[Design study](../../../tools/characters/Zofia/design.md) · [Clay](clay.jpg) · [Neutral](neutral.jpg) · [Listening](idle.jpg) · [Close range](near.jpg) · [Portrait](close.jpg) · [Gloves](gloves.jpg) · [Shoulders](joins.jpg)

![Listening, releasing the receiver and dropping the hand in front and profile](motion.jpg)

The first silhouette had two wide triangles around a vertical torso. Her right elbow stuck out to the side, the left hand stayed on her hip and her feet carried equal weight. At game scale, a fixed hand beside an upright head read as a salute. I used the weight shift in the Gloaming lineup and the overlapping hair and eye shadows in the Peripeteia community portraits as references. The model, patterns and textures were built here.

The new stance moves the hips about 5 cm towards her right foot and places the other foot 17 cm forward. Each 42 cm thigh and shin pair bends towards a planted ankle. The boot is split at the ankle to keep the sole on the floor. Her chest turns 12 degrees while the pelvis turns the other way. The head turns back towards the player and inclines to the receiver. Its scale is 91.8% of the first pass. The dark fringe, redrawn eyes, boom microphone, shoulder harness and numbered plate make the frequency operator legible in a close shot.

The raised elbow now comes towards the viewer. A two-link solve targets the tuning stud through the head turn. The 29 cm upper arm and 26 cm forearm use the same lengths in the neutral pose and the gesture. The glove curls separately beyond the knuckles. The target is a cue for a light touch rather than a locked grip. During the eight-second idle she listens, releases the stud, rests and raises her hand again. Getting close interrupts that cycle. She lowers the hand across her belt and looks up. The first close pose ran the sleeve through her belt in profile. A forward bend direction and higher glove target brought the sleeve clear.

![Walking study from the front and side](walk.jpg)

The review renders use the exported model with the game's procedural animation. The standing and neutral turns use 45 degree steps. The near sheet samples different moments of the breathing cycle. The walking study samples four phases, then repeats them from the side. The lower jacket follows the belt below the waist and blends back into the yoke under the ribs. A narrow strip of fabric still peeks through the back trim in one rear view. The hair still shows small ridges between locks at the crown. The fingernails are hidden by gloves. Individual fingertip pressure and every intermediate coat and boot intersection are unverified. The idle and walk run in Three.js, so loading the GLB alone shows the unposed pattern.

From tools/characters/Zofia, run `python paint.py` with Pillow, NumPy and DejaVu Sans installed, then `blender -b -t 2 --factory-startup --python-exit-code 1 -P build.py`. With Vite running on port 5173, run `node tools/characters/Zofia/review.cjs idle neutral close gloves clay joins near motion walk` from the repository root.
