---
name: character-models
description: How to build, pose, texture and review 3D character models in this repo (Blender to GLB, shown in three.js). Use when creating a character or creature model, matching one to a reference image, or changing an existing model's body, face, hair, hands, clothing, pose or shading, in the Characters library or any other prototype. Also use when asked to review or critique a character model.
---

# Character models

Take one supplied image through an iterative Blender build and critique cycle. Treat the original artist's choices as the target, even when unusual. Assess the match with the two pictures visible together at the same size. The deliverable is an editable, textured 3D character that holds up as the camera orbits.

## Which parts apply

- **Matching a reference image:** all of it.
- **An original design with no reference:** settle a front, side and back design first and treat that as the reference. The construction, symmetry, T-pose, hand and turnaround checks apply unchanged. Skip only the paired crops that need a source image.
- **Changing one part of an existing model:** read that character's notes in `tools/characters/<Name>/` first, then the reference file for the part. Recheck its neighbours and the full figure afterwards.

## The build and review loop

1. Read the reference before modeling. Record the image dimensions, silhouette extrema, head-to-body ratio, joint and facial landmarks, weight distribution, contact points and major negative spaces. Identify what belongs to lighting, painted shading, overlapping cloth or actual geometry. Use any wireframes to infer the real loops, cuts and proportions. Reconstruct unseen surfaces consistently, and flag guesses.
2. Resolve the camera and foreshortening before fitting the pose. Complete the depth study and neutral T-pose in [pose-and-symmetry.md](references/pose-and-symmetry.md) and the open-hand checks in [hands.md](references/hands.md). Establish hand proportions before fitting any grip. Match the projected crown, eye line, chin, shoulders, elbows, wrists, pelvis, knees, ankles and toes by posing that same character. Preserve bone lengths, body volume, implied symmetry and the intended gaps between parts. Keep the scene upright and put camera elevation, yaw, roll and perspective in the camera. Check the posed clay silhouette from the matched angle and around the model at eye level.
3. Build connected, intentional forms. Use continuous shaped surfaces, appropriate topology and real thickness at exposed edges. Let soft surfaces flow and preserve deliberate creases. Study the actual hair silhouette, fringe, overlapping locks and backside. Make clothing wrap the body, with hems and visible armholes. Keep seams, trims, straps, accessories and footwear integrated. Preserve deliberate floating elements. Avoid accidental gaps, invented connectors, stacked primitives, accidental spikes, interpenetrations and invented geometry for cast shadows.
4. Match the face and graphic surfaces at high zoom. Inspect eye spacing, iris placement, lids, mouth, jaw, hairline, ear placement and expression. If the face is in profile, check the neutral front and three-quarter views. Measure the gap between inner corners and the pupil spacing relative to the face width at eye level. Separate skull width from eye placement and the volume of hair or headphones. Mark unseen ratios as estimates. Wrap paint around the form. Respect the source's polygon density, palette, edge softness and pixel scale. Paint or UV-map details appropriate to the image. No pasted view of the character, projection trick, camera-facing cutout or hidden substitute for geometry. The supplied atlas may be used as a texture when applicable.
5. Render the actual export at frame zero. Compare the silhouette, posture and materials at identical framing. Run the [close-up review](references/review.md) **before ranking fixes**. Track each defect separately. Keep unresolved defects visible between rounds, including ones too small to affect a whole-image score. Fix the highest-impact causes, render again and keep only improvements. Repeat at least twice, continuing while the gains are clear. Recheck the full figure after each local change.
6. Verify front, side, back, crown from directly above, underarms and soles. Test the start and extremes of a subtle relaxed idle with stable contacts. The reference pose must be recoverable at frame zero. Ask an independent reviewer to inspect the paired crops without seeing your list of fixes, when available. Report what you checked, remaining differences and assumptions.

## Read before you start each stage

| Stage | File |
| --- | --- |
| Setting the camera, blocking the pose, building the T-pose, pairing left and right, placing wings and accessories | [pose-and-symmetry.md](references/pose-and-symmetry.md) |
| Modelling the body, clothing, neckline, armholes and hair, or fixing shading, normals and seams | [construction.md](references/construction.md) |
| Modelling a hand or glove, or fitting a grip | [hands.md](references/hands.md) |
| Reviewing any render, and briefing an independent reviewer | [review.md](references/review.md) |
| Exporting the GLB, adding it to the Characters library, capturing review sheets | [viewer.md](references/viewer.md) |

## Before you call it done

- [ ] The review used the exported GLB in the real viewer, not a Blender viewport.
- [ ] Posed and T-pose turnarounds were checked every 45°, plus the crown, underarms and soles, in colour and side-lit clay.
- [ ] Left and right parts match when mirrored in the T-pose, or the difference is in the design.
- [ ] Both hands were checked open, then in the final gesture with props hidden and shown.
- [ ] The idle loops without a seam, holds its contacts at both extremes and returns to the reference pose at frame zero.
- [ ] Someone who had not seen the build notes reviewed the paired crops, or the report says that nobody did.
- [ ] The report lists remaining differences, guesses about unseen surfaces and any check that was not run.

This skill is a copy of `tools/characters/REFERENCE.md`, split by stage. When a model teaches you something new, add it to both.
