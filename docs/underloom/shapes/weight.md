# The Loom Weight

**Start with the net, the pay slot and the last toll.** I want someone to leave Mother’s Larder thinking of a particular place where they’ve already stood. The most useful thing the Weight can answer is “Was that really underneath me?”

[![The valley in plan and the four proposed links in section](plan-weight.png)](plan-weight.svg)

[Vector drawing](plan-weight.svg) · Orange is the approach, blue the other side. Hatching shows overlap in plan. The gold mark is the cut. North is up, two pixels to the metre. Sections show the vertical distances at that scale, with fittings enlarged. All three falls stay at the same world x and z throughout. The only passage across a gap has four metres of timber to replace.

The photographs below are from the game at `6b8d093a`, before any of these changes. The names and times come from the [world plan](../../../src/prototypes/underloom/world/plan/places.ts) and its sample walk. Times tell us when the player might first see a place. They say nothing about how often a person comes back.

| Order | First sight | What to remember | What it buys |
|---|---|---|---|
| **1 · Build** | Ropewalk, 1:21 | Somebody has patched the net under forty tons of lead. | Plunge into the light at the bottom of the well. |
| **2 · Build** | Counting House, 1:05 | One bead is missing, and it’s nearly as big as you are. | Swing through to the foot of the moving stair and collect the last pay. |
| **3 · Build** | Toll Road, 0:31 | A piece of pink cloth tied to the outside of a lamp. | Plunge from the town gate into the cloth on the way to Mothwood. |
| 4 · Hold | White Den, 6:06 | The flag on Bin One, and the note about shouting a colour from a lid. | Fall into the clock’s shadow. |

Use the Larder’s single breakable material and its exact edge, thickness and wear on all four inserts. Everything that frames one survives. Give each floor a firm place beside it to jump from, and keep the ordinary path intact after the break. The opening must be usable on a later visit with a different head equipped. Save the break once for both views. No locks change.

## 1 · Under the bob

![The Ropewalk from the bucket side, with the net under the point](weight-net.jpg)

**The first time.** The bucket puts you on the east side of the Ropewalk. I could see the whole circle before stepping onto the coils. The pointed weight, the small brass ring and the light in the water line up. Leave that middle empty. Between the point and your feet put a single square repair where the mesh has worn through under the feet of people coming off the bucket. Lash four clipped cords to the frame. From the lake it should interrupt the net’s shadow on one tread.

**The second time.** Jump off the near coils, plunge through the repair and come up beside the stair. Look back up at the little patch of daylight you made. The [Ropewalk](../../../src/prototypes/underloom/world/regions/thrums/walk.ts) and [Drowned Landing](../../../src/prototypes/underloom/world/regions/thrums/landing.ts) already tell the same story from opposite ends. The first time through, the lamp is a few steps away in plan and two rooms away on foot.

- Centre a 3.2 m square on Ropewalk **(5, 0)** in local east, south metres. That is **world (13, −101.45, 28)** on the sagging mesh. Carry the slope across the insert. Leave over 2 m of sound net on the bucket side, space round the brass ring and the whole south approach to the Catch ring.
- The net already sags below the Ropewalk’s nominal floor at −100. Start the fall at the mesh itself, then cross the four-metre gap to the Landing ceiling at −104. The throat is already there. Its centre at Landing (4, −8) is directly under the bob. You come down at **(9, −8)**, well inside the lower throat, between the rails. Water is at world −124.7, some 23 m below. The sixth tread is at −133. Without the soles, surface and swim to the low south quay by the bed. With them, walk west up the lit treads. Leave the deep lint where it is.
- **Home.** From the bed take the lit ledges up to the west latch, open it from the Landing and go through the Weights to the bucket. The Landing is already reachable from the Dry Gallery. The long way by the Long Drop still owns its ring, niche and way to the Pipe. Leave both directions of that stitch test alone.
- **Work · a day if the crossing tool can use the existing throat.** Split just the intersecting collision strips, trim the cords, cut the matching overhead picture and the lines of shadow below. From the rim check the real water replaces the distant picture before the fall. Check that a missed plunge lands on the remaining net and a clean one clears the hemp tails. Test surfacing bareheaded before spending time on the shadow.

## 2 · The pay slot

![The south wall from Quillon’s rug, counting beads on the left and the open drawers on the right](weight-pay.jpg)

**The first time.** From the blue rug the purple board between the great abacus and the drawers is right at eye level. They used to pass the counted wage through here to the workers on the stair. Someone closed the pay hatch with the last payment still in the trough. Leave a pale gap on the bottom wire and the missing red bead jammed halfway out of the slot. Through the gap you see a bobbin go past, far too big to be another bead.

**The second time.** Swing beside the abacus. The clerk’s little slot turns out to be a walkable wooden trough. Round the lip lies forty lint in the hollow of that bead. Walk through to the bottom of the Turning Stair. From the other side the blue rug and the green drawer tell you exactly where you are. This gives the stair a direct way to bed and the Counting House a good reason to be here.

- **Counting House (1.5, 12)** on the south wall and **Turning Stair (5.5, −14)** on the north wall are **world (51.5, +6, −58)** and **(51.5, +6, −54)**. Take 3 m clear by 3 high. The four metres between the boxes are real. Give all four to Counting as an enclosed trough at floor height. Extend only its south bound to z −54 so the two rooms share a face there. This makes Counting 28 m deep, centred at z −68. Offset the existing interior 2 m north in local space to keep every prop and door in its old world position. Leave the board at z −58 so you can strike it from the office or the far end of the trough.
- Give the trough a blind return on its west side immediately behind the board. Open the return only towards the office, with a solid back towards the Stair. Set the bead in the return. Keep the wage more than a metre from either closed standing position and use the existing broken state to expose the pickup. Move **`cr-lint-1`**, the 40 on the little Low Racks shelf at (13.4, 27.5), into Counting with its existing ID. Leave the 15 in the Snips’ nest, the shelf as a foothold and the prize high in Spindle Wood. Check a save where the forty is already taken. The short way is still worth opening.
- **Home.** Walk straight back or use either existing east door to Low Racks. Leave the shuttle stop beside the beads, Quillon’s rug and the rope ladder at the far end of the desk. Nothing puts you above the foot of the helix. The wheel, chimney and climb to Spindle Wood keep their work.
- **Work · a day, including re-centring the office.** Move the lowest beads along their wire, part the decorative threads over the panel, shorten the ground-level stack at Stair z −11.8 around the exit and support the shelf above on two cheeks. Look through from both directions before cutting the tally paper. Keep the opening if the stair reads, even if the bead needs to sit lower.

## 3 · The last toll

![The Toll Road looking up the red carpet, two lamps on the right](weight-toll.jpg)

**The first time.** Going up to town, the carpet takes the eye all the way to the door. On the right, between the last lamp on the stair and the porch, let the parapet turn out round a little weighing platform. Goods used to be lowered here to the people mending the edge of the cloth. When the edge tore they capped the opening. A scrap of their pink awning is still caught on the lamp. Keep the blue repair in the carpet ordinary.

**The second time.** Two steps out of town, turn left. Plunge through the cap. Two immense pieces of washing go up past you. Land on the pink roof you once walked under, with the next blue strip towards Mothwood in sight. It saves going through the Undercroft and down the bucket, then climbing back up the Ropewalk. A good way to take the Weight back to where you found it.

- Open the south cheek of the stair at local x 34–36. Keep the pier at 33.3. Make a level walk from the tread at +9 onto a 5 m wide bracketed pan. A 3 m square cap at **Toll Road (34.5, 7.5)** is **world (−29.5, −15, 15.5)**. Its north edge is clear of the great beam, which ends at world z 9, and of the existing porch foot. Give the pan a standing rim and a raised outer rail. The climb still goes straight up the carpet.
- Bring the empty chute to the Road’s lower face at −24 and through the 2 m gap to the Fray’s upper face at −26. Inside **West Fray (8.5, −8.5)** the vertical line passes between cables at x 5 and 16. Leave the two long rags outside it. Run the old hoisting ropes down to a new northern leaf of the existing awning. Give it a solid catch from x 4 to 13, z −13 to −3 at about +4.5, world −61.5. Join it to the old roof at z −3.2. Put the weight of the fall onto two spars. Draw the cloth down to the road on its east edge. Keep a full camera’s clearance underneath.
- **Home.** Step east onto the broad strip, take the door into the Ropewalk and descend to the bucket. West still requires crossing the broken cloth. South still wants Toll. Keep the later ladder at (7, −2.45), and give no foothold high up the ropes from which to steal the Bias patch. Keep the original entrance to town as the only door on the carpet.
- **Work · the largest trial, roughly two days.** First hang a rough pan and catch. Look from the stairs, from the pink road below and sideways in the fall. The bank behind that road looked solid in my picture. Check its drawn hillside and actual collision separately. If the hill cuts the fall, the moving camera loses the catch or the player can sail to the patch, leave the parapet alone. Do not enlarge the whole Fray to make it fit.

## 4 · Bin One

![The green flag and basket on Bin One, just beyond the bank at the entrance to the White Den](weight-bin.jpg)

**The first time.** Crest the first bank in the White Den and the green flag is on your left. The note here already says you stood on a lid and shouted the colour so someone would throw you a rope. The capped hole in the lid is where the wool went down. A tuft of the same green caught in the mill ceiling would be enough to recognise it from below.

**The second time.** Plunge through the green lid and land inside the shadow of the fallen clock. In the game camera at the landing point the numerals filled the whole view. Whoever put the clock on the roof had been working over your head all this time.

- At **Den (−19.4, 11.6)**, world **(216.6, −45.3, 89.6)**, widen the 3.2 m bin towards the aisle a little and leave an intact border round a 2.6 m square insert. Keep the green marker at its south corner. Move the basket to the sound corner or the next lid. Cut through the solid bin, the lint in both states and the boards. Keep a solid back step for the leap when the snow drops.
- The chute leaves the Den floor at −48, reaches the Mill box at −52 and pierces the real ceiling at −54. Frame the hole between the big girders at z 6 and 14. Trim the intervening joist. Land at **Mill (4.6, 11.6)** on the existing +18 office boards, world −66. Keep the iron bar clear, the red thread on the clock and the Bodkin on the far bin. There is still a reason to cross the Den.
- **Home.** The attic window opens back to the Fleece Walk. Take the gallery to the Den again. Neither door asks for a stitch. Test while the animal is still under the lint and after the yard settles.
- **Work · a day.** Hold this one behind the other three. The Walk is already getting a way back under the engines. If people use that stair and naturally pass the window, let the Den keep its lids. The clock alone is a lovely arrival, and a weak reason to duplicate a good shortcut.

## What I left shut

- **The dry fountain in Selvage.** I wanted the buttons thrown in for luck to be lying beside the plumb-bob. The basin at town (0, 0) is world z −4, eight metres short of the Ropewalk. The grate south of it belongs to Pim and the flood. Cutting a second permanent drain would break the story of the first.
- **Knot Hall into the Warrens.** Six metres of common face, and a whole corner of the great coil in the way. In the entrance view I could barely pick out the end of the room. Losing that much of the Snarl’s rope buys a door behind the player.
- **Market into the Case-Makers.** From the turn by the mushrooms I saw the dark bank. From bed I saw the inside of the bed. Across the line there is an eight-metre difference between the path and the village, and an opening a little further north lands behind the very darn that teaches Ladder. Leave the walk through the Beds.
- **Long Drop into the stairs under town.** A true shared wall and a wonderful surprise. It would put you behind the sewn door to Names without Unpick. The same objection rules out punching down from the red vat into the Red Room ahead of the fire.
- **High Racks into the Dowager’s room, and the dry gallery into the Bell.** A direct fall would spend the approach to the bridge or the broken-window climb. The Weight should make you glad you remember those places.

## Checks and limits

The early walk comes from [the route tool](../../../tools/underloom/plan.mjs). I used the surveyed room faces, then checked the floors, net strips, stairs, props and overhead geometry in the room builders. I looked through the running game camera on both sides of all four cuts, including the view of the clock from the proposed landing point. In West Fray I looked up from the strip under the awning and across towards the bank from the east. One camera at the Landing bed caught on the wall. I checked the view from the south and west quays instead.

I checked the four openings against the [survey](../../../tools/underloom/plan/space.mjs) with Counting extended. All the sills fit and none of the 156 room boxes overlap in three dimensions. This checks room faces only. The extra timber and cloth still need building.

I tried the existing room graph and a temporary copy with **all four cuts free from the start**, including the three drops as one-way edges. In ordinary and skilled play the [plan solver](../../../tools/underloom/plan/solve.mjs) found a finish and no stranded route in either copy. Removing Running, Catch, Wick, Bell, Unpick or Plumb one by one still prevented the finish. The unchanged graph already finishes without the Weight. This says nothing about a particular leap, a fall across a loading boundary or a player arriving in the water. Play those before deciding to keep each cut. The four cuts use existing rooms and the Larder’s two moves.
