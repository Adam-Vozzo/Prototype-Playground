# ref-7-tide-strip

![ref-7](ref-7-tide-strip@4x.png)

Locks how the one wet rule (`eblib.wet_water`, R3) moves as the line moves: r02 at five heights, low to full flood. Five 320 x 180 panels stand side by side with 4 px ink gutters, all painted by ref-6's `render()`; panel 1 is ref-6 pixel for pixel. The rule is driven by depth below the line and by the water column's height h. Through tau = smoothstep(h, 25 px, 40 px) it fades in the tank: the far halls' held light, the line's +0.30, the layers behind the water stepping down by floor(tau x steps + ripple), murk sliding from sheet to tank values, and food light that stops dying with depth. So nothing flips at once.

- Panel 1, line y 155 (h 15, tau 0): the sheet.
- Panel 2, y 138 (h 32, tau 0.45): halfway. The east bay's water lights up while the beds are still awash.
- Panel 3, y 113 (h 57, tau 1): a tank to the ledge.
- Panel 4, y 68 (h 102): the ledge under water.
- Panel 5, full flood: the room is water to the soffit and the shaft to the brim. Depth is measured from r01's line far overhead, so the deep bottom row goes dark and is lit only by its food from below. Only the crown pocket keeps air and a line.

Read right to left, the strip is the ebb. The wet band is 16 px above the falling line in panels 2 to 4, half dried to 10 px at low slack, and absent at flood, where the line has stopped. Along the way the line goes from W5/T1 over food and guts to T1 over the lit tank. Bead-strings lie along the beds in air, trail flat under a shallow surface and stand up off the beds in deep water. Studs clamp shut where the water reaches them, and floats ride the line. The player's lamp is cut at the line (a lit room over dark water), and under water the player is a flat K1 silhouette with the sac lit. Every panel passes the measured rubric (panels 1-2 on the low-tide row, 3-4 on the flood row) except panel 5's L* 18-50 share, 20.2% against the flood row's 25. That is intended: the flood row describes ref-2's lit tank, not a room 300 px under its line. The script is `ref7_tidestrip.py`. Round captures should show the engine at the same five lines.
