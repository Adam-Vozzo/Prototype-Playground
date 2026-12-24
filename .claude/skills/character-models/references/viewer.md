# Export and viewer

The contract below was written for several agents each building one character while another integrates them. If you are working alone you do both jobs: ignore the hand-off steps, and follow the workflow in `CLAUDE.md` for commits and merging. The Blender path is the owner's Windows machine. Elsewhere, use Blender 5.3 from the `PATH`.

`characters.local/` is git-ignored, so a fresh clone has no reference images. Ask the owner for the one you need.

## Shared viewer contract

- Use Blender 5.3 at `C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe`. Run in background with `--factory-startup --python-exit-code 1`. Use your own subdirectory under tools/characters for all scripts, textures and your packed <Name>.blend. Export only your own <Name>.glb into src/prototypes/characters. Use unique temporary files. Leave shared scripts and viewer code to the integrating agent. Do not commit, publish, or start a server.
- The supplied image is in characters.local/inputs/<Name>/reference.png. Use the actual reference and artwork you author. Save review renders outside the source tree. Keep the Blender build reproducible.
- Author for a straight orthographic camera looking from Blender -Y toward +Y, Z up. In the glTF this is a camera at +Z looking toward -Z, Y up. Aim for roughly 6 units tall. If the matching camera is different, send the precise settings to the integrator. Send framing in glTF world units as target [x,y,z], vertical span for the exact image aspect ratio, preferred portrait center and span, orbit center, and optional camera yaw and elevation in radians. If the sheet has multiple views, give the source crop in pixels. Keep the full figure visible in a freely rotatable view.
- The Three.js viewer renders base color and maps in sRGB without extra shading by default, preserving alpha, painted gradients, vertex colors and side settings. Ask for soft directional light if relying on geometric shading. Use compatible glTF materials and packed images. Include one seamless looping Idle clip, preferably with transform controls that don't change the rest pose. Prioritize fidelity and stable attachments. Name any separate support objects clearly so they can be hidden for wireframe inspection.
- Ask the integrating agent for a paired render as soon as the first GLB is ready. You can also run the provided local capture script. Keep your own review loop running. Send status once a viewable version exists and again after refinement.

## Adding a character to the library

Every new model needs an entry in each of these:

- `src/prototypes/characters/index.ts`: its GLB in the `assets` list.
- `src/prototypes/characters/study.ts`: its name in `subjects` and its camera in `framing`. The Packet Landing residents get both from `landing.ts` instead.
- `tools/characters/capture.ts`: its upper-body centre and span in `shoulders`.

A model matched to a reference image also needs its close-up regions, in source image pixels, in `tools/characters/details.cjs`. The capture script needs those and the reference image:

```bash
node tools/characters/capture.cjs <Name>
```

Then build, and test the library in the browser:

```bash
npm run build
```

```bash
node tools/characters/library.cjs
```

Both scripts need Chrome and `playwright-core`, which is not in `package.json`.

For rebuild commands and what each existing character demonstrates, see [tools/characters/README.md](../../../../tools/characters/README.md).
