# Handover: Selvage (`selvage`: town, undercroft, berth, mooring, cellar)

## What this is
The hub town on a stopped shuttle and the four rooms round it; all roads meet here, so every door must work at any time.
Files: `world/regions/selvage/` (`town.ts`, `town.live.ts`, `changes.ts`, `changes.live.ts`, `ways.ts`, `mooring.ts`, `rooms.live.ts`, `habits.ts`), older town art in `areas/selvage/`,
walker hints `tools/underloom/ways/selvage.js`, check `tools/underloom/checks/selvage.js`. (Paths under `src/prototypes/underloom/` unless they begin with `tools/`.)

## Where it stands
through.js `rooms=selvage&knows=running+catch&events=arrived` (last session):
- town (26 Dec): every door to every other, nothing failed, with `running+catch`. The way up to se-mooring is Quillon's stair, the balcony, the pale buttons, the thimble, the belt, the seat in the heddle, then
  three rings with a board to come down on after each of the first two; `ways/selvage.js` walks it in about 35 s. With `ladder` instead of `catch` not tried.
- The town's idea: leaning, mended cottages on a ship, and a red line of flags strung from the gate to Oakum's kettle (`LINE` in `areas/selvage/streets.ts`). Red is only for that. Every wire ends on something; keep it so.
- Things people handle there are 0.8 of what the calls say (`HAND` in `areas/selvage/kit.ts`). Houses and doors aren't.
- Oakum's red sail has to stay higher than 3.2 m over the street, or the walker takes it for a step.
- undercroft: all walk except th-hatch > se-hatch and dr-wool > se-hatch (walker fails on the pole at -6.4, 0, -6).
- berth and cellar: all walk. mooring: se-mooring > ha-moor walks (32 s); **ha-moor > se-mooring fails** (stops at 8.6, 35.9, 5.9 on the way down).
- Not run: `ladder` alone (the ladder climb in `ways/selvage.js` is untested this session), `running` alone, `checks/selvage.js`.
- Habits (seen working, hits applied by script): knocking the west stave at the foot of the mooring drops a button from the top; knocking the port in the undercroft gets food; the berth queue comes out when you stand still. The blind on the town wall was already in; not re-tested.
- Madder stands clear of the crate and talks (pictured and tried, with `#dyer`). The extra hat over Farthing is removed.
- `room.mjs selvage` "wrong: no texture called sv-*" is false: the textures are made in `areas/selvage/paint.ts`, which the tool does not load.
- `room.mjs` "look at": town takes about 1.75 s to make (aim 1.5), nearly all of it light; open ground gaps and see-through-ground notes in town, undercroft, berth, mooring, unexamined.

## What I was in the middle of
Next: (1) the town's back corners: behind the east row (20, -20) and under the west houses' jetties (-11, 10) are still dull; (2) ha-moor > se-mooring; (3) the undercroft pole; (4) repeat with `knows=running+ladder`.

## How to work on it
    node tools/underloom/room.mjs selvage --brief
    node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/through.js --query "rooms=selvage&knows=running+catch&events=arrived&budget=420"   # ~4 min
    node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/selvage.js --query "part=arrive,pump"

## Learnt the hard way
- Town room space = old area space; its world origin is 0, -14, -4.
- People load late and only when the story says (Madder needs `#dyer`): wait in real time for them in scripts.
- `shot.mjs --views` with several cameras crashes (`unlinkSync` not imported); the numbered PNGs are still written.

## Against the bar (docs/underloom/bar.md)
Worst first, from a few views only: nobody new has yet been watched finding the climb out of town; town is slow to make; in the Madder corner a crate, a signpost and an awning crowd the street view; the rest I did not look at.
