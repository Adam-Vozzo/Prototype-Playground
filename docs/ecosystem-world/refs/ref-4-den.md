# ref-4-den

![ref-4](ref-4-den@4x.png)

Painted by `tools/ecosystem-world/concept/ref4_den.py` (`--lights-off` renders rubric check 6).

**What this frame locks.** The den, and how safety reads at a glance: a small dry valve chamber
(nook 55 x 20 px under a 10 px soffit, chamber 100 x 75 px) cut into a mass of section masonry that
fills most of the frame (K0 with the K2 hatch every 8 px, S1 cut lines, dashed K3 hidden lines for
the main under the floor, the valve's riser and spindle extension, the bore's sealed twin and a
drain), so the pocket is enclosed on every side but one. Inside there is no food, no line, no grate
and no water: the player's organ on true brick is the whole picture. It is the same lamp as in every
other room (full glow, radius 56, four bands and the hot core), and the pool takes the room's shape:
cut flat by the floor, cut by the soffit's lip on the left with a band running back under it into
the nook, rising past the lip's end as a dome on the back wall (100 px wide in all), the lit leg of
the relieving arch standing in it as a pale pilaster. The snap is split by light owner: pixels the
amber owns (and the solids' rims beside them) use K0, K1 and B only, so nothing cool sits inside the
warm pool; unlit wall is K2/K3 courses with K1 joints. The den's machine is a gate valve in an
arched recess, 29 px wide and 61 px from the floor to the top of its hand-wheel, stacked the way
every gate valve is (riser flange, body, bonnet flange, bonnet, gland, yoke, wheel). It is black
iron: inside the pool a dark mass against lit brick, its bolts picked out, with a 3 px cast shadow
on the wall on its far side (one extra depth read toward the lamp); above the pool the yoke and
wheel are K3 on K2. The mouth is the one 10 px bore, copper drawn in section, 30 px long from a 10
px step: V2 flanges 6 x 24 px at both ends, V1 inside with K2 crown and invert. It is the only
surface that holds V with no light on it, so a den mouth can be found in the dark. The view out is
cold and wet: a tidal gallery at high tide, its line at y 128, 13 px under the bore's sill and 4 px
under the crust; one arch 60 px wide onto far halls that run away to the left (K steps above the
line); below the line the tank by ref-2's recipe (a W5 skin, W4 to the bed, far piers two and one
steps down, the back wall ink with faint courses), a tick-only gauge and two bead-strings floating up
off the drowned bed. Under the line no light lands (RULINGS R15): the strings make no pool, and each
bead is seen as itself with a halo of lit water 1 px wide (V3); the float's gut lights only the air
over the line. (Round 2's frame lit the water round the strings with a small V1-V3 pool; round 3
repainted only that: 181 pixels under the line, and 8 on the floor's cut line at y 171, which is
under the line too, outside the water mask.) The
Shutter lies in it with its head levelled 8 px under the line, 14 px from the mouth: flat K1 against
the lit water, plate gaps notching the outside of each bend, 21 C2 pixels in them and no two side by
side at the head; the line lifts 3 px over the head and the first bend (x 235 to 265) and breaks
into T2 dashes, and is W5 over the rest of the back. The animals: the player at rest (pose `rest` in
`eblib.py`: lying flat, 20 x 5, B1 with a 3 x 2 O1/O2 sac pressed between chin and floor, facing the
mouth), a stud asleep under the lip behind its tail in side view (dark dome, slit gut that lights
nothing), one shut on the valve's bonnet flange, and a float on the line over the Shutter's back.
Warm, small and still inside; cold, open and moving outside; the only link is the bore. Measured: 28
colours; 88.2% of pixels below L* 12, 7.7% in L* 18-50, 0.82% above 50, 0.11% above 70; emitters
0.11% (E 18 px, O 6, T 39); every measured check of `eblib.rubric(kind='den')` passes.
