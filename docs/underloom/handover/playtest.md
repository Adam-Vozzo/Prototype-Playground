# The first person to play it

The owner, on 26 December 2026, on the copy made from commit 4e0342a (so before the rag bag, and before most of the mending of the road to the town).
Mouse and keys, a very wide screen, 144 pictures a second throughout. From the title through the Heap, the town, the Undercroft, the Dry Gallery and the
Dyeworks, over 32 minutes in one sitting, without dying. These are the notebook's times and places; what they felt is only what they said.
They pressed none of the keys for bored, lost, lovely or broken, so ask.

**What they said:** the mouse gets stuck, turns by itself, or is trapped at the top left of the screen; "the world looks totally broken".

**What they said afterwards,** having seen the new Heap: it "looks good". The scale of the world "might be a bit too small overall, like the rooms themselves".
And: "I really like the depth, like i kept exploring and it kept going deeper and deeper [...] that was a cool vibe". So the depth is the thing to protect.

## The opening, by the clock

| Where | How long | What happened | What it suggests |
| --- | --- | --- | --- |
| The dream | 2:32 | 20 s before the first step, then two minutes of flying | Long for a prologue. Longest single wait of the game here, 3.8 s |
| Heap | 0:31 | A 12 s scene, then straight up and out, with one stop of 4 s near the top | Nobody was lost. Little held them either; the new one wants a reason to stop |
| Combings | 1:05 | One stop of 3 s up on the wads | The lint was found; the route was found |
| Stair and Knot Hall | 1:41 | In and out of the same door **six times** while the first Toll went on and on, starting again each time | A fault: the Toll began again at every visit. Mended in 94bb3e2 |
| Knot Hall, the Snarl | 1:45 awake | Two half minutes, at 7:06 and 8:07, of walking 70 to 96 m round the room | The likeliest boredom of the opening. It is not clear when it can be hurt, or it takes too long to be |
| Slipway | 0:20 | The view spun hard for about ten seconds | Very likely a test browser had hold of the mouse; see below |
| Toll Road | 0:34 | The page and the Cousin found. A hitch of half a second | Quick and clean |
| Town | 2:24 | Read the brazier, a Nib and the fingerpost. Oakum, then Quillon | **The shop was never entered.** Quillon was found after a minute and a half |

Title to town gate: 9 min 40 s, a third of it the dream and the Toll.

## After that

They went on for twenty minutes unasked. Longest looks: the Dry Gallery (34 s quite still at one spot), the 'prentice's room (19 s, reading Madder), Madder's
floor (12 s, a Scald), the mixing hall. Fastest leavings: the Lamp Room, the woad vat and the red room, each looked into for a few seconds and left.

## The mouse

Two causes, and a third that is a guess.

1. **Our own tools.** Chromium without a window still takes the real mouse when the game asks for it. Tests ran on the owner's computer while they played. A
   captured page there heard 556 movements in eight seconds that no script had made. `browser.mjs` now lets the page believe it has the mouse and never asks
   the system. Every script must open its browser with `launch()` or pass it through `handsOff()`.
2. **The game.** A pad with a stick resting a quarter off its middle turned the camera for ever and stopped the mouse being taken back (`game/pads.ts`). The mouse
   was snatched and returned at every page of a menu. Refused once, it was never asked for again, and the line saying to click went away after nine seconds.
   The picture turned by itself near walls, near anything hostile and in the dream, with a hand on the mouse.
3. Whether anything of it is left on their own machine, only they can say.

## "Broken"

It means faults of shape one can point at. Their example: from the stairs of the Dry Gallery the lake was a stack of torn grey slabs. Those were the lake's
mirror images of its buildings, painted however steeply one looked down; now only a flat look finds them (`world/vistas/paint.ts`). Look for the like in every
room before showing it. Before that example came, these were found and mended: open places shown before the land beyond them was there, so that the Toll Road hung
over bare sky; and on a screen wider than 16:9 the walls at both edges were pulled out into slabs (`ACROSS` in `player/camera.ts`).
