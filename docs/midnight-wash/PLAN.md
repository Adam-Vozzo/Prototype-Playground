# Midnight Wash: plan

**Stage** first build · **Slug** `midnight-wash` · **Started** 2026-12-31

The owner asked for "a watercolour Ghibli style JDM racing roguelite with the vibe of Night-Runners Prologue", made beautiful,
built by a swarm of agents and improved in a loop. Quality rules are in [BAR.md](BAR.md); what changed and why is in [ROUNDS.md](ROUNDS.md).

## The promise

> It's 1996, late, and raining a little. I can flash my headlights at a stranger's tail lights and race them until one of us
> loses their nerve, take a part off their car, choose an exit, and try to still be driving when the sun comes up.

- **Moment to tell a friend about:** "I won with two per cent spirit left, engine boiling, tucked behind a night bus, and then the
  road came out of the tunnel and the sun was rising over the bay."
- **Two rules that win every argument.** (1) *The road reads first*: you can always see the next corner, the traffic and the rival.
  (2) *It's a painting you drive through*: no frame should look like a filter over grey 3D.
- **Verb:** threading traffic at speed. Polish goes there before anywhere else.

## One night (about 12–15 minutes)

21:00 to 05:00. Three acts of four legs (60–80 s each), then sunrise.

| Act | Hours | Light | Ends with |
| --- | --- | --- | --- |
| 1 Blue hour | 21:00–23:30 | Last violet in the west, windows full, wet tarmac | first boss |
| 2 Dead of night | 23:30–03:00 | Deep indigo, neon, rain, fog, empty roads | second boss |
| 3 Before dawn | 03:00–05:00 | Cobalt lifting to rose, mist, birds, then sun | last boss, sunrise ending |

- **Forks are driven, not clicked.** An overhead gantry shows two ways, what's down each and the place. Steer left or right.
- **Legs:** cruise (earn), duel (rival waiting), courier (something fragile on the seat), patrol (police about), parking area (rest,
  shop, repair, talk), boss. Four places: *Bayshore* (wide, fast, sea and cranes), *Inner loop* (tight, neon, tunnels),
  *Kirimi pass* (mountain hairpins, cedars, mist, a hill climb or a descent), *Shiokaze coast* (sea road, a night train alongside).
- **Spirit duel** (as in the arcade racers Night-Runners comes from): flash your lights behind a rival to start. Whoever is behind bleeds spirit, faster with distance.
  Hitting things costs you too. Before it starts both sides stake something; the winner picks a part.
- **Nerve** fills from near misses, slipstream and slides, and is spent on boost. **Heat** rises with boost and in someone's slipstream
  (no air), and falls in clean air. **Body** is your life for the night. So every good thing has a price: tucked in behind you're fast and earning, and cooking.
- **Parts** (about 40, three tiers) change how you drive, not only numbers: they reward drafting, sliding, near misses, running hot, running damaged, rain, tunnels.
- **Between nights:** the garage. Points from every night buy lasting upgrades, chosen by you, refundable at any time. Five cars that drive differently, unlocked by who you've beaten. Rivals beaten become pages in a sketchbook, and get stronger as you do.
- **Failure:** body gone, or a lost boss. A lost duel costs a part. The night summary is a painted page with your route on it, and one tap starts another.

## Look

**Ghibli's own split: painted backgrounds, cel-animated subjects.** The world is watercolour and gouache. Cars are animation cels laid over it: flat
two- or three-tone colour, a warm rim, coloured ink lines, steady on the paper while the world's washes breathe. That is also why you can always find them.

- Night is dark, and it changes colour by the hour: see [NIGHT.md](NIGHT.md), which wins where the two differ. Darks have pigment in them (warm black, bottle green, indigo), and the road is always readable.
- Light is warm against that: sodium orange, window yellow, vending-machine white-green, tail-light red. Lights bleed outward *wet in wet*, with a soft uneven edge, and
  smear down the wet road.
- Big simple shapes with detail collected in a few places. Clouds are huge, piled up and lit from one side. Trees are masses with a few leaves at the edge.
- Watercolour behaviours: darker edges where a wash dries, granulation in the mids, blooms, hues that drift inside one wash, paper left showing in the brightest lights,
  a hand-cut wobble to edges. No uniform noise overlay, no black outlines on scenery.
- Everything is original. No real makers, badges, model names, places' logos or existing characters. Cars *suggest* an era (a boxy coupé, a long-nosed Z-shaped thing, a wedge, a four-round-lamps bruiser, a kei van).

## Feel and sound

Engine note, turbo flutter, tyres, wind and music are synthesised. 1996 on a car stereo: deep house, jungle, city pop chords, with the filter opening as you go faster.
Follow [GAMEFEEL.md](../../GAMEFEEL.md): kick before shake, hits stacked on one frame, reduced motion respected.

## Code

`src/prototypes/midnight-wash/`. `core/types.ts` holds the contracts. The sim (`sim/`) and run (`run/`) know nothing of three.js or the DOM and run headless.
`view.ts` draws them. `game.ts` is the state machine. Road space is (s along, d right, h up); `core/leg.ts` turns it into the world.
Everything on a leg is generated from its seed in 160 m chunks (`world/chunk.ts`), one draw call for painted scenery and one for lights.
Street lamps repeat along the road, so their light is worked out in the shader from road space: nothing to bake, nothing to go stale.

- `npx vite --config scripts/midnight-wash/vite.config.mjs` then `node scripts/midnight-wash/shots.mjs <folder> [shot…]` photographs fixed situations.
- `#/midnight-wash?qa` stops the clock and exposes `window.__mw` (see `dev/stage.ts`).
