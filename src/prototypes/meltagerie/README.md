# Viscera

Viscera is a material playground. Throw a misshapen piece into a shallow metal dish, follow the contact, then pull on the result. The experiment is whether the surface, colour and sound let you feel where a join happened and recognise what went into it.

## Run

From the repository root, install the project dependencies if needed and run `npm run dev`. Choose **Viscera** in the library or open [the prototype route](http://localhost:5173/#/meltagerie). It keeps the original prototype directory and URL so previous links still work. A browser with WebGL 2 is required.

For an offline copy, run `node scripts/build-meltagerie.mjs` and open `meltagerie.local/Viscera.html`. The file includes its dependencies. The models, shader textures, environment and audio are procedural.

## Try the three interactions

1. Choose **Start empty**. Throw wax into the centre. Choose foam and throw it onto the warm wax. Follow the long shape twisting beneath the swollen fold as it sinks and resurfaces.
2. Restart and pull the broad red fold up and out to the left. Keep the gap wide until the ring fills. Watch the threads part, then carry the loose piece to another fold and hold the two together to reattach it.
3. Choose **Random** for a fresh material roll with every shape. The underline marks the material in your hand. Pick a specific material to keep throwing it.

| Material | Response |
| --- | --- |
| Hot wax | Smears on impact, sets as it cools and softens again when heated by contact or pulling. |
| Cartilage | Resists bending, stretches and springs towards its previous shape if released before a tear. |
| Foam | Expands for about 1.6 seconds after impact. The swollen cells push neighbouring material aside. |
| Mercury | Heavy, slippery beads contract and attract nearby metal. |

## Controls

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Choose a material | Choose a sample above the dish | 1 to 4 |
| Randomize each throw | Choose Random | 5 |
| Aim and throw | Click or tap a target, or drag the foreground blob and release | Arrow keys aim, Space or Enter throws |
| Look around | Drag empty space or bare metal, or right-drag anywhere. Scroll to zoom | Q and E rotate |
| Stretch or tear | Drag the material in the dish, then hold it extended to tear | Shift and arrow keys pull near the aim point |
| Restore the starting sculpture | Restart | R |
| Pause for controls | Select the strip at the bottom | H |
| Cancel a gesture or close controls | Release a pull or use the close button | Escape |

## Rules being tested

- Each cast grows a new shape with two pigments. Changing the material preserves the queued shape. The selection stays active across throws, Restart and Start empty. Random draws independently, so the same material can come up twice in a row.
- The mouse reticle follows the pointer. The dotted line shows where the centre of the throw would travel across an empty bowl. Tumbling edges and raised folds can make contact sooner.
- Any fresh deposit can bind to another one. The first join grows new material. Wide impacts unfurl a thin film and smaller contacts send out curling ridges. Further contacts can draw together and exchange dye. The stain sets as the seam cools.
- Each part keeps its own response and finish after fusion. New growth inherits material from both parents. Something inside can cross the fresh join. It comes close to the surface for several seconds at a time.
- A footprint holds the material to the bowl until you peel it away. A sustained pull across an open gap tears off one lobe. Branches that lose their last connection to the dish or your hand fall. After about a second the torn piece can bind to the mass again.
- There is no score, matching condition, timer or failure state. After seven throws the oldest thrown deposit starts to dissolve as each new one arrives. The starting sculpture persists unless you choose **Start empty**. The browser remembers sound and material preferences when local storage is available.

## Implementation and checks

`shape.ts` grows a winding stroke with random forks, bulges and changes of direction. Each step draws a neck back to its parent. Overlaps can close loops or form broad sheets. `game.ts` steps a deformable particle network at 120 Hz. It models impact, adhesion, plastic deformation, growth and dye transport. The material grows and dissolves, so the simulation does not conserve fluid volume.

`silk.ts` traces each strand through the density field to find where it emerges from the skin. `surface.ts` builds flared roots into that field and extracts the body using surface nets. The thread between the roots can be thinner than a grid cell, so it uses swept rings in the same render buffer. The rings overlap the roots just beneath the skin. Both sample the same dye, heat and flow in `material.ts`. Picking and collision still use the underlying particles, so an isolated fine thread cannot be grabbed.

`swimmers.ts` follows paths through connected folds. One body at a time rises towards the skin. A rolling contraction runs along its length as it moves. Each pass lasts about six to eight seconds, including a dive that travels from head to tail. A tear interrupts the path. Reduced motion pauses swimming.

`material.ts` estimates subsurface scattering from the depth and normal of the first back surface along each viewing ray. Thin folds transmit more light. Each bend casts a soft shadow beneath the wet highlights. Less material between the bend and the skin makes the shadow darker and sharper. The head retreats into the centre of the fold first, so the tail can still be visible near the edge.

`fray.ts` renders 224 fibres for each torn connection. Bundles grow from flared roots sculpted into the surface field and inherit the surrounding skin's colour, flow and finish. Each fibre has its own break time and retracts towards its live attachment. The simulation severs the physical links at the start of a tear. Individual recoiling threads and swimmers are visual effects.

Run `node --test scripts/test-meltagerie*.mjs` with Node 22.18 or newer for the simulation and geometry checks. Run `npm run build` to type-check and package the playground.
