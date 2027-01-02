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

## Sixteen more

The player asked for "way more unlockable cars, iconic from JDM culture, and pop culture, like Tokyo Drift". Same rules: homages, never copies, no real badge, name, logo, sponsor or character, and each told apart by its outline alone from behind, which is how it's seen all night. Names, traits, skins and stats are in `run/cars.ts`. Bodies are STAND-INs in `cars/looks.ts` until built.

| id | What it is | Think of |
| --- | --- | --- |
| nagare 流 | A rotary coupé under a huge smooth wide body: swollen hips, one-piece ducktail, full-width dark tail | The orange and black star of Tokyo Drift (wide-body FD) |
| kage 影 | A short, heavy-hipped two-seater: arching roof, upright slanted tail lamps, low wing | The drift king's car (Z33) |
| akuma 悪魔 | A four-door rally saloon: three-box, huge grille mouth, vented bonnet, big carbon wing, round-ish double tail lamps | Evo IX |
| kujira 鯨 | An American fastback with a Japanese heart: long bonnet, endless sloping roof, three upright bars each side, no bumper to speak of | The green fastback that wins Tokyo Drift |
| kirin 麒麟 | A hatchback wearing a coupé's nose: fixed lamps in front, big glass hatch and wide smoked tail panel behind | Sileighty, queen of the mountain pass |
| hayate 疾風 | A tiny two-box hatch: flat roof, upright tail cut straight, small lip at the roof edge, bare steel bumpers | EG6, the loop runners |
| hien 飛燕 | A folded-paper wedge with its engine in the middle: flat nose, pop-ups, buttresses, square slatted deck | AW11 |
| yoake 夜明 | A long-distance racer from 1991: closed bubble in the middle, flat flanks over the wheels, low full-width wing | 787B |
| kurotori 黒鳥 | Engine behind the back wheels: round lamps on tall wings, sloping back, wide hips, tea-tray wing, one lamp band | The Blackbird of the bayshore legends (964 turbo) |
| tsuru 鶴 | A 1967 grand tourer: long low bonnet, small round cabin, side panels, round tail lamps in chrome | 2000GT, and the spy film it was in |
| hoshi 星 | A 1967 spaceship: thin flat body, long tail like a boat, greenhouse of glass, lamps split by the bumper | Cosmo Sport, every monster-fighting team's car |
| bakuon 爆音 | A gang car: saloon with a shark nose, shovel chin, bolted arches, six pipes up behind the boot like antlers, tall back wing | Kaido racers |
| kuma 熊 | A lifted pickup: round-shouldered cab, bed with a roll bar and four yellow lamps, high tyres, tailgate | The black truck he dreams of in the time-travel film (Hilux) |
| daikoku 大黒 | A kei truck: flat face, tiny cab, drop-side bed with a tarpaulin | Farm kei truck |
| nezumi 鼠 | The smallest: a round 1957 bubble with a folding roof and a rack, its engine lid propped open | The gentleman thief's yellow car |
| momo 桃 | A long-nosed open roadster with a big wing and wide kit: sharp lamps, flat boot, hoops behind two seats | The pink one in the second film (S2000) |

Each mystery car is its own module (`scripts/midnight-wash/cars/<id>.py`, ids already listed in `boxed.py`) and its own file in the game (`cars/box/<id>.bin`, about 90 KB, never over 110). `build.py <id>` builds only that one. Nothing car-specific goes in shared scripts if it can be said at the top of the car's module (STANCE, TAIL, OWN).

Traps already found: roof parts need a roof (open cars: see mame.py); no bonnet means the cat's spot needs saying (hako); `measure()` in cars/liveries.ts reads the body itself, so mark tail lamps, paint and glass with the same slots as the others.
