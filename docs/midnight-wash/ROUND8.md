# Round 8: the brief

What the player asked for, in short: new cars out of a mystery box, skins, a second currency (shrine charms), street cred instead of points, dearer upgrades, a rest area you drive into and out of, fork signs much later, and mended roads, trees, roof edges and cat.

Shared code is already in place. Don't rename or restructure it without telling the lead:

- `run/cars.ts`: all fourteen cars, their traits, stats and skins. `wears(car, skin)` is what `makeCar()` gets.
- `run/charms.ts`: what charms buy. `openBox(save)`, `boxCost`, `canOpen`, `inBox`, `ownsSkin`, `buySkin`.
- `run/save.ts` v2: `cred`, `spent`, `charms`, `skins`.
- `cars/cars.ts`: `CarLook.livery` names graphics in `cars/liveries.ts`.
- `cars/looks.ts`: `STYLES` for the new cars, with borrowed bodies marked STAND-IN.
- `ui/pages/common.ts`: `cred(n)` and `charms(n)` write the two currencies, the same everywhere.

## The new cars

Homages, never copies: no badge, name or logo of a real maker. Each has to be told apart from the others by its outline alone, and belong beside the five that exist (same kit, same line weight, same amount of detail, same scale).

| id | What it is | Think of |
| --- | --- | --- |
| tsubame 燕 | A slim late-90s drift coupé: sharp lamps, short tail, little lip wing | S15 |
| tatsu 竜 | A round, heavy 90s grand tourer: triple round tail lamps, tall hoop wing | A80 |
| arashi 嵐 | A wide-arched two-door rally coupé: bonnet scoop, tall boot wing, fog lamps, mud flaps | 22B |
| oni 鬼 | A square 1970 coupé: flat boot, upright grille, four round lamps, bolted arches | Hakosuka |
| mame 豆 | A tiny open two-seater: pop-up lamps, oval tail lamps, hoop behind the seats | NA roadster |
| tento 天道 | A kei mid-engined coupé, smaller than anything: bubble glass, round lamps, scoop, stub tail | AZ-1 |
