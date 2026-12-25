# The living world: rest, saves, who is about

**What this is.** What happens to animals and rooms when nobody looks, sleeping, dying, saving. `game/save.ts`, `sim/rest.ts`, `world/{life,follow,fall}.ts`, `fauna/{society,warden,web}.ts`. How it's used by a room: engine.md, "Life when you're not there". Its builder stopped on 25 December at 12:15 and wrote no page; this is from their report.

**Where it stands** (measured in the proof region only, `--room proof.porch`):
- From death to control 2.2 s. After a Beat, a knot lies at the foot of the bed.
- Over 200 Beats no species dies out for good (the Pike is missing 1.3% of the time) and none overruns. An emptied room is three quarters back after 5.5 Beats on average, 14 at worst. Nothing was seen to appear or vanish.
- `kept`: an animal that is always there and safe from others until two of its room's doors have been used.
- Too early or too late: a table in `world/life.ts`. Kind places are gentler with no Hands done; strangers move in from two on. `game.world.life.hardness('region.room')`: 0 kind, 1 as planned, 2 and up for later.

**Not done:** animals following through doors; staged first visits (see [animals.md](animals.md)). **Not tried:** any of it in the real regions, with the real bosses. Do that first: leave a finished region alone for twenty Beats and count.
**Known then:** `checks/systems.js` stopped at an errand about five bells. Rerun it, with `ecology`, `people`, `saves` and `audio`: none has been run on the whole game since the species were split into their own files.
**Against the bar:** the numbers are sound, but nobody has judged whether it makes *scenes*. Watch a room for five minutes and write down what a player would tell a friend.
