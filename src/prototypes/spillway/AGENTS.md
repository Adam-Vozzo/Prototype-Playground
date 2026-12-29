# Building Spillway

Read the [game plan](../../../docs/spillway/plan.md#before-changing-the-buildings)
and [builder steps](../../../GAMEPLAN.md#before-modelling-a-player-facing-object)
before changing scenery. Include these links in any modelling brief.

The builder owns how the part meets the building. Identify the real example,
shared kit, dimensions, clearance and points of attachment before modelling.
Trace the route both ways. Give each distinct assembly a camera and a fit
check, including the parts behind the runner.

Check the first installed example at full size before generating copies.
From the repo root, run `node scripts/qa-spillway.mjs --builder bridge 8`
for the two mirrored footbridges. Substitute the relevant view prefix and
City seed for other work. Inspect the side views and move past the joint
in play. Fix the weakest view and repeat it before handing off.

Keep the [independent survey](../../../docs/spillway/visual-review.md#repeat-the-review)
separate. Record what you saw and what remains unverified.
