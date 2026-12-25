# Tollgate

[Play the prototype](https://adam-vozzo.github.io/Prototype-Playground/#/tollgate)

Kasa sells one permit for 1,000 zł. The three people who can pay for yours are accused of diverting water, forging permits and reading out names on the radio. Their warrants pay 250, 350 and 400 zł. The booth calls all three offences crimes.

## Field manual

- **WASD** moves on foot. Look with the mouse or arrow keys. **E** mounts the bike. W and S throttle forward and reverse, A and D turn. Hold **Shift** for boost or sprint.
- Follow the amber marker. Dismount with **E** and switch on the scanner with **Q** or right click. Face the red helmet within 35 metres with clear sight to authorize the shot. A wall breaks the scan. Residents have a safety interlock.
- Hold the left button or **Space** to charge and release to shoot. A full charge deals three damage. A quick shot deals one. An exclamation mark warns of incoming fire. Duck behind concrete, strafe or leave on the bike. You only need the warrant holder.
- Use **E** beside the gold chip. Ride back to Kasa, dismount and use **E** again. Death restarts the current warrant. Previous deposits survive until you leave or reload the page.
- **P** or **Esc** pauses. On touch, drag on the left to move and right to look. Use the buttons for interaction, scanning and firing. Fire becomes Boost when mounted.

## Reference study

### What makes the city feel occupied?

[9th Exodus's press kit](https://90s.graphics/presskit/) identifies the setting of *Peripeteia* as a disputed zone in an alternate Poland. The [Steam gallery and description](https://store.steampowered.com/app/1437760/) pair cybernetic mercenary work with a city of enormous, aging structures. In a [PolskiGamedev interview](https://polskigamedev.pl/czy-cyberpunkowa-dystopijna-polska-to-dobry-temat/), Shodanon talks about growing up with Deus Ex, Thief and System Shock 2. A useful question for this small game is what the environment can tell a player before the interface does.

Tollgate treats the city as a working municipal system. Overhead pipes cross the road at regular intervals, direction signs face both ways, and a ladder climbs well beyond the playable street. At ground level a pharmacy, grilles, permit window and battered equipment give the towers human scale. The route ends in a different silhouette each time, from pump risers to stacked balconies and striped chimneys. The player can read warm tungsten as a place to return to against the wet blue-grey streets. The brightest moving colour belongs to the rider's scarf and twin exhausts. The retro rendering uses a limited internal resolution, procedural surface wear, fog, rain and painted pools of light.

The other part of the reference is who pays a mercenary. The victims' alleged crimes describe services the city withholds. The player is buying the same freedom someone else was arrested for providing. This is a small street-level shooter with one ending. There are no dialogue trees or simulated factions.

### What makes a hunt more than a shootout?

[Sokpop's game page](https://sokpop.itch.io/blue-drifter) and [Steam listing](https://store.steampowered.com/app/1232140/Blue_Drifter/) describe a brief, free-roaming pursuit on a rainy planet with a scanner, a weapon and a flying car. [PC Gamer's account](https://www.pcgamer.com/hop-in-your-flying-car-and-hunt-down-bounties-in-blue-drifter/) fills in the critical handoff. The hunter must take an ID chip back for payment. [Players' comments](https://sokpop.itch.io/blue-drifter/comments) also describe confusion over charging the gun and using two mouse buttons together.

The prototype keeps physical proof separate from payment. A good shot from behind cover still leaves the player with a trip across exposed ground. Parking close means a shorter escape and earlier contact with the guards. The hover bike, permit economy, three fixed routes and one-button charge are specific to Tollgate. All models, world geometry, textures and synthesized effects are original.

## Build and review

The [character notes](../../src/prototypes/tollgate/models.md) record the proportions, turnarounds and remaining grip limitations. The repo's [game feel guide](../../GAMEFEEL.md) informed separate acceleration and steering, shot anticipation, contact sparks, recoil, varied audio, haptics and persistent fallen enemies. The system reduced-motion preference cuts camera effects, recoil and rain. Sound can be muted.

Run `npm run build`, then `npm run preview` and open `#/tollgate`. Check both side roads as well as the straight run. Approach the booth from the north to test payment behind it. Let a guard fire until the backup screen appears and verify a retry preserves earlier deposits. Return to the library during a ride and check that motor sound and mouse capture stop.
