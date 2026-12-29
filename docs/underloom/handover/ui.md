# Handover: ui (everything on the glass)

## When a way opens
Import `changed` from `ui/known` and call it beside the event, before saving. The same id only speaks once.
`changed(game, { id: 'shuttle', room: 'selvage.berth', picture: 'shuttle', line: 'The shuttle is running. Catch it at the Berth in Selvage.' })`
`picture` takes `shuttle`, `hoist`, `pumps` or `water`. Optional `at` marks a point to visit and `focus` a separate thing to look at, both world [x, y, z].
The notice waits for peace and the end of a scene. Look round, jump, use or tap to skip. The mark stays until the point or room is reached.

## What this is
Map, menus, title, talk, cards, hints, settings, touch buttons, the two instruments. DOM plus small pixel canvases. It stays quiet: empty centre, bone words, saffron = thread you can use, red = about to hurt.
- `src/prototypes/underloom/ui/ui.ts` puts it together (`makeUi`; `update` each step, `draw` may take the whole picture for the map, `overlay` after each frame). `style.css` has all looks, `--px` = one texel, `--t` = type scale, `parts.ts` the layer stack (`Desk`) and `cap()` key pictures, `pix.ts` the pens.
- `start.ts` + `saves.ts` title and three saves · `menu.ts` pause menu · `logbook.ts`, `web.ts`, `plate.ts` · `basket.ts`, `smock.ts`, `bits.ts` · `settings.ts`, `fields.ts`, `prefs.ts`, `still.ts` · `map/` (`lay` where rooms are, `chart` the drawing, `map` the behaviour, `glyphs`), `known.ts` what has been seen · `talk.ts`, `choose.ts` · `hud.ts`, `glass.ts`, `lens.ts` · `hints.ts` · `touch.ts` · `cards.ts` things got and stitches learnt · `seam.ts` big fights · `frost.ts` cold · `ringing.ts` bells drawn · `bench.ts` the makers' workbench (B).
- Also mine: `game/input.ts` (binding, hold or toggle), slot functions in `game/save.ts`. Not mine: `story/screen.ts` (scenes, captions, credits; root gets `is-scene`).

## Where it stands
Checked with `node tools/underloom/ui-check.mjs <part>` on 25 December, against a town and a first room, not in a long real game.
- Passing after the last change to them: `menu`, `talk`, `hints`, `words`, `trips`, `cards`, `logbook`, `slots`, `prefs`, `touch` at 390x844, `basket`, `bench`, and `sizes` at 320x568 and at 360x640 with the largest type. `sizes` at the other four passed just before the last change to `style.css` (tabs that wrap), bar what that change mended; run it once more.
- `pad`, and `touch` at 844x390: passed half an hour before the end; Bell and Lamp buttons only tried at 390x844.
- **Every part passed on 26 December, after all changes** (342 of 342, `sizes` at all four too). `lens` (1.65 s to read instead of 0.8) and `map` (257 ms to open) had failed once on a very busy machine; if they do again, look at the machine first.
- Looked at by eye, every page: 1280x720, 390x844, 844x390, 320x568, 360x640 with the largest type, 2560x1440. Not looked at: the map at 320 and 2560; pages with a pad's button names.
- The save cards show an engraving of where you slept, or of the region after 2.5 s in it (`plate.ts`). Seen with a town and a stair; the checks' own saves have none, so there the cards are blank.
- Never seen in play: the seam with a real boss (driven by made-up `boss` events; `{id, name, state, phase, hp, notches}`, sent by `bosses/fight.ts`), the stitch card in front of the hero's own lesson (`player/lesson.ts`), frost in the Drifts.
- `ui.board(region)` (read a map board: its rooms appear in outline) works in the test, and no room calls it. `atlas`, `world` agents: put boards up.
- Settings all reach the game: `assist.hurt` (combat.ts), `assist.breath` (deep.ts), `assist.slow` and `hearts` (bosses/fight.ts), `shakeBy` (game.ts). None tried in a fight.
- Missing from the first brief: longer Beats as a help; a rumour line of its own (what people say is in Logbook, People); choices marked with what they cost before you choose (after, a talk says "You gave 4 lint").

## What I was in the middle of
1. The last things done: tabs wrap to a second row instead of running off a 320 px screen, and the pause menu drops the place's name on phones under 700 px high.
2. Next, the title, because it is the first thing anybody sees: behind the cards is whatever the camera happens to look at. It wants one composed picture per region, slowly moving.
3. Then a whole hour played with only a pad, only a finger, and only keys, writing down each time the glass spoke when it should not have. The checks prove that things work, not that they are quiet.
4. Then the map at full size late in a game: 60 rooms of one colour are hard to tell apart (Thrums, Mothwood). Try drawing shape from the rooms' real floors, not their boxes.

## How to work on it
- `npm run dev`, then `node tools/underloom/ui-check.mjs hints,talk` (1 to 3 min a part; `sizes` 6 min, or `--size 390x844`). `--shots dir` keeps pictures. A part that trips does not stop the rest.
- Pictures of any page in any state: `node tools/underloom/ui-look.mjs out/a 1280x720,390x844t -1 "log::@book"` (read its head; about 45 s). It opens one page per run: a second `@` step does not turn a menu that is already open.
- After any change to `ui/`, start the game once, not only the type check: `makeUi` runs before `game.player` exists, and reading it there stops the game for everybody. I did that once.
- DESIGN.md §11 is mostly in `sizes` (targets, clipping, covering, sideways scrolling), `trips` (reduced motion) and `menu` (focus). By hand only: hover and pressed looks, pinch zoom, order of Tab on each page.

## Learnt the hard way
- A thing's own collider hides it from `solids.sight`; `plain()` in hints.ts and `clear()` in known.ts allow for that. Without it no player was told to strike a bell.
- Hint flags: 1 learnt, 2 shown once, 3 shown twice. No hint says where to go, and the map has no such marker: that is on purpose (the owner: the route is the player's curiosity). The one exception is asked for by the owner and has to be earned, worn and held up: the Thread of Fate ([fate.md](fate.md)).
- The map is texels: thread length doubles with distance (`chart.ts`), or it flickers. `open: true` in the plan draws a field with a hem.
- A new game begins in area `dream` with `save.station === 'opening'`. The testing floor is area `sampler`, by its address only; the menu tells it by that (`practice`: Travel, and Leave). A save that stands there wakes in the town.
- `im-fell` draws straight quotes as closing ones: pass text through `curl()`.
- Bells turned down must never hide a warning: quiet bells force "Show bells as well".
- The checks begin in Selvage with a pretend bell and `lines()`; when the town's start moves, look there first.

## Against the bar (worst first)
1. The title's background is an accident of the camera, and nothing on it moves but the letters' threads.
2. The map is clear but plain: boxes and fields. It does not make you want to go anywhere.
3. The empty logbook on a wide screen is a title and a dark field.
4. Settings over a scene show the scene's black bars through the page; it reads as a mistake.
5. The seam at the foot of the screen is thin at 1280 and easy to miss in a fight.
6. The menu's rows on a phone are all one weight; Resume should be first in the eye.
