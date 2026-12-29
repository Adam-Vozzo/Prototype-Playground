# How to build a boss

The run of every fight is `src/prototypes/underloom/bosses/fight.ts`: waking, warnings, blows, openings, phases, dying, trying again, the end. Your boss is one file: numbers, and how its body takes them. `bosses/straw.ts` is a whole one made of boxes; copy it.

**Try it:** `#/underloom?area=sampler&boss=<id>` (a bare arena). **In a room:** in `live`, `await boss(r, '<id>', { item: 'running' })`. The item lies at the mark called after it, or `stitch`; anything else in that room whose `needs` is the boss's flag is laid out with it. If its flag is set there is no fight, and `after` puts up what is left.

## Before any code
1. One sentence: what does it want? That is `wants`. If the fight doesn't show it, change the fight.
2. Two or three phases, each another sentence (`says`), not more of the last one.
3. Three to five moves a phase, answered in at least three different ways. Use the region's rule, and the stitch learned there.
4. An outline you'd know at 20 m in fog. It stands on, or hangs from, something you can see (world.md §3): nothing floats, arenas included.

## The file: a `BossPlan`
`id, name, flag, wants, owns, phases, wakes (3 s at most), turns, ends, palette, make, yard, after`. Then add one line to `later` in `bosses/index.ts`: region rooms look there, so yours turns up in its room from then on.
- `owns`: stitches the hero is *sure* to have: the event's `needs` in the plan, and no more, because there is no fixed order. The judge allows no others. Anything else (a pin in a gear, a charged one) may help, never be needed.
- `keeps: 17`: it keeps to its own ground, this far from its mark. The check walks round that edge and not into the corners.
- `level: 1.6`: how far above or below its floor the hero still counts as in there with it (5 m if left out). The fight waits until they have come down, and lets go of one who has stood up on a ledge for ten seconds. `over: 4.6` lets them stand higher than that and still count, `patience: 20` waits longer than ten seconds.
- `loose: true`: nobody has to fight it (the Pike): the doors never shut, and whoever leaves has got away. With `sleeps()` it can also mind its own business until the hero is close.
- `among: ['eel']`: animals of the room that may stay. All others are sent out before it begins.
- `legs: under` (from `moves.ts`): a fight on the bottom of a pool, in lead soles. Slower feet, long jumps, no ducking: crouching there means letting go of the lead. The room needs `air` zones on the floor. No move begins while they are still coming down from a jump, and nobody runs out of breath while somebody talks. Leave no overhang over anything to be climbed.
- **It never drags.** No phase asks the same thing a third time while there is something left it has asked less (`choose()` sees to that), and what it does ask a third time leaves it open half as long again. Nothing makes it go straight on from one move to the next: that took openings away, and made fights longer rather than harder. A middling player should be through in 1 to 1.5 minutes for the first two, 1.5 to 2.5 for a Hand, 3 at most for the last; measure it: `tools/underloom/boss/pace.js`. Too long? Less health, a shorter `rest`, a longer `recover`, never more harm.
- **What costs something is worth something.** A blow beaten back (`beat`) counts as three and puts it down for 2.2 s; a plunge that is hard to land should give well over two (`soft`), and show it.
- `yard(m, mark)`: a plain floor with the marks you need, down to z = 28, where the hero starts. The mark named after your boss is the middle of the arena. Say at the top of the file what the real room must have: size, floor, cover, things to climb, marks. Its builder reads that.
- `make(f)` gives a `Body`. `update(dt)` runs every step at every stage: read `f.stage`, `f.id` (the move), `f.k` (0..1 through the stage), `f.t`, and pose the body. Ease towards poses so that stages blend.
- You move `f.at` (its ground point) and `f.yaw`. Blows are measured from `f.at`, along `f.way`; let it go wherever the hero can stand, or there is a safe spot; `f.aim` is where the hero was when it made up its mind.

| Stage | | You do |
| --- | --- | --- |
| `asleep` | Nobody near. Silence once the hero is inside | Lie there, looking like what it is |
| `wakes` | Doors shut. 0.8 s if they have met before | Show size and what it wants |
| `roam` | Between moves | `roam(dt)`: move `f.at` |
| `warn` | A move is announced | A shape nobody can mistake for another move's |
| `blow` | It can hurt | Match the danger exactly |
| `spent` | Stuck, and open | Look stuck. Show the soft place |
| `down` | Staggered: the big opening | Same, more so |
| `turns` `ends` `settles` | New phase, beaten, parted in peace | One clear picture each |

## Moves are data (`moves.ts`)
`{ does, tell, active, recover, harm, danger, answers }`, and if needed `sure, near, far, weight, beat, then, only, holds, knock`.
- `danger`: `disc`, `ring` (jump it), `lane`, `sweep`, `body` (it runs at you). Metres and degrees; the picture must agree with them.
- `answers`: `away jump duck dash behind close beat stitch`, the one it teaches first (those must differ within a phase). Every one listed is tried by the judge. `stitch` (stop it with the region's stitch) only asks for 0.8 s of warning, so put another answer beside it.
- `beat: 0.28`: struck in the last 0.28 s of its warning, and not before, it is thrown back and goes down.
- `sure`: it stops following this long before the blow. A disc on the hero needs `sure` × 6 m/s to be more than its radius.
- `pulls: 2`: while it warns, the hero is drawn in at this many m/s.
- `then`: a second blow, with a warning of its own. `holds`: it grabs; give the body a `grip`.
- `harm: 2` needs 0.8 s of warning and glowing red (`body.tell`). Nothing else on a boss glows red, and nothing before the Drifts takes two.

## Parts to hit: `f.part({ name, on, radius, height })`
`on` is a joint or a function. `soft(hit)` is the share of a blow that goes in: by default all of it when open, a third otherwise; 0 rings like armour. `live()`: is it there to be hit? `struck(hit)`: deal with a blow yourself (a pin in a gear). The body's own `struck(part, hit, soft)` is for showing it: called on the frame of the blow. `pale: 1.5` on a body: only that many metres round the blow go pale. `wall`: keeps the hero out; a number says how far. `shade`: metres of shadow under it, so that it doesn't look as if it floats. Make one `core` with `lock: true` and give it the rig's `skin`. A rig's skin has to be lit by you, every step: `rig.skin.light(game.light, at, dt)`; without it the body is the wrong colour and stays pale after a blow. A `piece` is lit already. Not everything is damage: `f.wound(n)` and `f.down(seconds)` are for lamps dropped and gears stopped.

Something coming down on a place gets `f.omen(at, r, k)` every step: a soft shadow that draws together. No flat black shapes on the floor.

**`bits.ts`** has what more than one boss is made of: `piece` (a part that moves), `Rope`, `Cord`, `Wave` (a ridge along the floor, for a `ring`), `limb`, `cog`, `pinsIn`, `put`, `point`, `bend`.

**For the ones that aren't simply hit**, on the body: `sleeps()` (true: it sleeps on, whoever comes in), `next(could)` (choose by where the hero is), and for the bots, who otherwise only run up and strike: `pin()` (what a pin would do good in), `stand()` (where to wait), `baits(id)` (a blow best waited for there), `climb()` (where the feet go next), `rings()` (would the Small Toll do something now?).

## Ending without a kill
Call `f.settle()` at the moment they come to terms. `f.hear()` is for one who is talked round and not beaten: it plays the story's half-way scene, if there is a voice, and then settles. `lets()` is asked once it is awake: true, and it lets you by. It sets the flag, and `<flag>-settled` as well, which `after` is told. As hard to find as winning, and as good to watch.
**The four Hands and anyone else who talks:** `boss(r, 'murrey', { voice: (body) => hand(r, 'murrey', body) })`, with `hand` from `story/index.ts`. The scenes before and after, and the flag, are then the story's. Call `f.voice?.says('red')` in the middle. Set `turnAt: 1` on the body to try `turn()` as that phase opens; if the scene ends the fight, it is settled. `after` should return the one there is to talk to.

## Asked for again: `again`
A second bout, for the Dowager and the Four (world.md §7). Give the plan `again: { flag, needs, asks, wants, owns, phases }`; the flag and what it needs are in the plan's `events`. It uses the same `make` (`f.again` is true) and starts when they are asked. Nobody dies of it: it ends in `ends`, then `after` puts them back, and they ask again whether you won or lost. Whoever was danced with ties the knot on, there, without a word. Do this only when the first fight is good.
- `after` must return who is left, named `<id>`. One without a `voice` gets a prompt. One with a voice asks in the story's words (`story/bouts.ts`), which calls `offerOf(game)?.begin()`.

## Done for you, so don't
Doors, the Toll held off, name and health readout (the `boss` event; `ui` draws it), music phases, getting up after dying with everything reset, slower warnings and extra stitches from the settings, a first showing of each move a quarter slower, pushing the hero out of walls, a pale flash when hit, two fifths of the way to white at most and about twice a second at most (`f.flash`; never call `skin.flash` yourself), and no shaking for those who asked for less motion (`f.shake`, `f.still`).

## Sounds
`f.say('name')` plays `boss.<id>.<name>`; names nobody has made yet are silent. You get `wake tell hurt armour down turn end settle squeeze` and one for each move's id without asking. Send `audio` the list with a line on each.

## Is it good?
What each fight should be as a dance is in [score/bosses.md](score/bosses.md): write yours there before any code. Where they all stand: [handover/bosses.md](handover/bosses.md).
`node tools/underloom/boss/judge.mjs` judges all the numbers in two seconds, without a browser; `film.js`, `tells.js` and `trace.js` beside it take pictures and count; `lens.js` says how often the camera was inside it during a fight, `round.js` looks at it from every place one can stand, and `falls.js` throws somebody off it in every direction and says whether they could be seen all the way down. Then:
`node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/bosses.js --query "who=<id>&runs=3&moves=1"`
- **The judge** plays every answer from every distance, with a hero who takes 0.3 s to notice. It must find nothing wrong.
- **careful** must win in under 180 s, and 90 to 180 s is the aim. **masher** (runs up and strikes) must lose. **idler** must die, slowly. Then the hero stands in every corner, and it has to come. Then the second bout, won and lost.
- **In its real room**, once a region has it: `node tools/underloom/shot.mjs --room thrums.knot --script tools/underloom/checks/arenas.js --query "who=<id>"`. In by the door with the least one can have; die, wake in the nearest bed, and find it all as it was; win; the flag, the prize and every way on; come back. `kit=late` does it with everything, the other Hands gone.
- Bots prove that it is possible and fair. They can't tell you whether it can be read, or is any fun. Take pictures of every warning at the game's camera, look at them hard, and play it.
