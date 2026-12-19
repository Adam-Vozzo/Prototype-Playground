# Rin • measurements and review

## Source and camera

The 736 × 1286 image shows an elevated view of a seated rider. The tops of the boots and cuffs, the saddle and the angle of the ground suggest substantial foreshortening. The source gives no direct side or neutral view. All sides below are screen-relative at the reference angle.

- Crown (296,44), outer hair x134–458, upper spikes near y21. Chin (296,282). The projected crown-to-chin height is 238 px, roughly one fifth of the seated silhouette. Eye corners run (227,185) to (280,213) and (313,213) to (365,185). Irises center near (257,201) and (336,201). Mouth (296,259), ears (205,157) and (386,155).
- Waist (374,404), skirt x255–529. The thighs emerge from the hem and the separation between the legs widens at the ankles. The toes end around (163,1217) and (264,1264). The left glove descends beside the handlebar and the right one hangs near the seat edge. The motorcycle and setting are omitted. Exact seat and palm contacts cannot be established without them.

The earlier model fitted individual limbs to the projection and built the camera tilt into the body. That distorted the limb axes when viewed from either side. The rebuilt figure uses an upright coordinate system, a pelvis origin, a 26° chest lean, a 9° chest turn, and a separate head turn. The reference camera in glTF space has target [0.215, -0.625, 0.88], orthographic span 6.43, yaw −0.35 rad and elevation +0.558 rad. Use zero elevation for the proportion checks.

| Approximate joint | Source left / right (px) | Rebuilt projection left / right (px) |
| --- | --- | --- |
| Shoulder | (224,263) / (391,284) | (229,241) / (415,295) |
| Elbow | (225,337) / (467,381) | (185,355) / (493,397) |
| Wrist | (192,405) / (540,456) | (196,390) / (556,469) |
| Pelvis center | (388,444) | (388,442) |
| Knee | (257,745) / (381,793) | (247,750) / (376,773) |
| Ankle | (184,1037) / (341,1081) | (197,1030) / (336,1100) |

The left elbow remains farther out and more visible. Moving both elbows toward the silhouette independently made the two arm lengths disagree. Solving the elbow from each shoulder and wrist instead lets the left forearm recede farther than the right. The seated knees project forward about 370 design units from the hips. In profile this gives the foreshortened thighs room to extend while the shins drop toward a shared sole plane. The right ankle is 77 units farther forward than the left. The offset and toe yaw account for their different apparent heights.

## Same-mesh T-pose

One Blender or glTF unit equals 200 design units. The dimensions below come from the evaluated Blender surfaces and the center lines of the editable cross sections. The export uses a single set of meshes with matching shape keys on the body, clothing and fingers. The head, choker, wrist armor, hands and footwear rotate and translate on local controls. The two states are inspection endpoints. Interpolating between them is not a rigged stand-up motion.

| Measurement | Neutral in design units | Seated check |
| --- | --- | --- |
| Crown and face, height × width × depth | 228.87 × 184.42 × 199.27 | Rigid head including the attached face paint |
| Neck length | 142.15 including ends inside chest and head | Ring count fixed at 28 throughout |
| Shoulder / hip centers | 212 / 112 across | Same distances after posing |
| Torso depth | 124.95 under a shirt 154.40 deep | Full profile retained during forward lean |
| Fingertip span | 1201.03 | Hands separated around the seat |
| Shoulder to elbow / elbow to wrist | 180 / 167 both sides | 180 / 167 both sides |
| Wrist to relaxed gloved tip | 147.52 both sides | Same finger segments with more curl on the right |
| Hip to knee / knee to ankle | 404 / 360 both sides | 404 / 360 both sides |
| Boots, heel to toe × width | 274.26 × 121.09 each | Rigid with differing yaw, all 18 treads level |
| Height including hair spikes | 1488.38 | Pelvis to sole drops from 862.94 to 600.40 |

Neutral shoulders, elbows and wrists sit at height 310. Hip, knee and ankle offsets from center are 56, 59 and 65 respectively. The small outward slope of less than 1° leaves room for the boot rims. Neutral front, both profiles, rear and two three-quarter views were checked in shaded, clay and wire renders. Across the posed and neutral checks all 225 evaluated meshes had closed, consistently wound surfaces with no non-adjacent self-crossings. The shirt and pleats cleared the upper arms, legs and torso at rest, peak idle and neutral. Cuffs, gloves and boots stayed attached at the measured wrists and ankles. Returning from neutral restores the seated coordinates and zeroes the shape keys.

## Close-up review

| Region | Source cue | Correction and remaining difference |
| --- | --- | --- |
| Left shoulder | Short white sleeve behind the chest beneath the earring | Joined sleeve and lining to the shirt across an actual opening. The arm now clears the underside at peak idle. More of the elbow is visible. |
| Right shoulder | Continuous slope from collar to flared hem | Recut the underarm and flared the cuff. Removed a skin peek. The opening reads more clearly underneath than it does in the elevated view. |
| Left glove | Downturned wrist, four pale knuckle tabs, thumb to the right | Turned the hand edge-on and lengthened the relaxed fingers. The wrist shield is more foreshortened and the cuff is roomier. |
| Right glove | Fingers curling under a broad plate, thumb to the left | Mirrored the finger construction and reduced the thumb’s backward curl. The red mark and tabs are cleaner and less worn. |
| Hair and face | Broken warm shine, swept tips near the eyelid, gap above the opposite brow | Shaped 13 overlapping locks and painted the UV highlights. Evened the tightly spaced jaw rows to remove a horizontal crease seen in profile. Fringe is fuller, eyes sharper and rear layers inferred. |
| Waist | Printed hem over angled buckle and pleats | Fitted the belt to the waistband and lifted the seated hem to clear the thighs. The lettering, shorts and rear construction are inferred. |
| Left boot | Forward toe, pale angular guard, steel tip | Opened the shaft, aligned the calf and raised the slider over the toe cap. The straps are simpler. |
| Right boot | Toe rotated left, visible ankle hardware | Kept its sole level, moved the ankle farther forward and removed clipping through the slider. The shaft sits looser than in the source. |

## Rebuild and inspection

- Run Blender 5.3 with `--background --factory-startup --python-exit-code 1 --python tools/characters/Rin/build.py`. The textures are packed. Regenerate them if needed with `node tools/characters/Rin/paint.cjs`.
- Open `Rin.blend`, load `set_pose.py` in Blender’s Text Editor and run it to alternate between neutral and seated. The viewer uses the exported `TPose` and `Idle` clips. The four-second idle keeps the palms, pelvis and soles fixed.
- Replace the build script with `tools/characters/Rin/inspect_rin.py` to check proportions, surface intersections, cloth clearance, the idle loop, pose switching and sole contact. Appending `-- --check` to the build command runs the abbreviated seated sleeve check.
- Run `node tools/characters/capture.cjs Rin` for the paired detail crops, neutral sheets, turns, obliques, underside and idle in `characters.local/inputs/Rin`. Run `node tools/characters/Rin/angles.cjs` for the enlarged angle sheets in `characters.local/review/Rin`. Both use the shipped GLB and need playwright-core and Chrome.
