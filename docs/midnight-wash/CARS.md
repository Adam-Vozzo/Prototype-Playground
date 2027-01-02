# The cars

Thirty: five you earn on the road (hachi, kitsune, suisei, raijin, hako), three rivals' own (shiro, kaku, oukan) and the 22 below, 25 at the shrine in all. Names, strengths, costs, stats and skins are in `run/cars.ts`.

Homages, never copies: no real badge, maker, logo, sponsor, team or character, and no rising sun. The graphics are the exception in one way: the owner asked for famous ones people recognise (Tokyo Drift, Need for Speed, race teams), so the design is repainted in watercolour and the names on it are ours. Each has to be told apart by its outline alone from behind, which is how it's seen all night, and belong beside the others: same kit, same line weight, same amount of detail, same scale.

| id | What it is | Think of |
| --- | --- | --- |
| tsubame 燕 | A slim late-90s drift coupé: sharp lamps, short tail, little lip wing | S15 |
| tatsu 竜 | A round, heavy 90s grand tourer: triple round tail lamps, tall hoop wing | A80 |
| arashi 嵐 | A wide-arched two-door rally coupé: bonnet scoop, tall boot wing, fog lamps, mud flaps | 22B |
| oni 鬼 | A square 1970 coupé: flat boot, upright grille, four round lamps, bolted arches | Hakosuka |
| mame 豆 | A tiny open two-seater: pop-up lamps, oval tail lamps, hoop behind the seats | NA roadster |
| tento 天道 | A kei mid-engined coupé, smaller than anything: bubble glass, round lamps, scoop, stub tail | AZ-1 |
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

## Adding one

1. A module of its own, `scripts/midnight-wash/cars/<id>.py`, and its id in `boxed.py`, which says what goes at the top of the module (STANCE, TAIL, OWN, OPEN, `dress`). Nothing about one car goes in shared scripts.
2. `python3 scripts/midnight-wash/cars/build.py <id>` writes `cars/box/<id>.bin`: about 95 KB, never over 110.
3. Its line in `cars/looks.ts`, `run/cars.ts` (stats, `good`, `bad`, skins). Add skins at the end only: saves remember them by number. A graphic is a `Design` in `dev/art/livery-art.ts` (ours) or `dev/art/livery-famous.ts` (everybody's favourites, with our own words and numbers): `round` is one picture right along the car and over its shoulders, the rest go on top. `dev/art/sheet.ts` lays it out and `dev/art/wet.ts` lets it run like watercolour, once, when you run `liveries.mjs`; the game only fetches the picture (`cars/liveries.ts`). After new Japanese words run `node scripts/midnight-wash/livery-fonts.mjs <@fontsource>`. Words on a bonnet go through `bonnet()`, and text in several parts must be one string, because the right side is a mirror of the left.
4. `test-cat.mjs <id>`, `test-lamps.mjs <id>`, `test-run.mjs --cars 20 decent hachi <id>` (10 to 14 is even), then `liveries.mjs <id>` for its graphics, `portraits.mjs` for its pictures and `fonts.mjs` if its name has a new character.

Traps: roof parts need a roof (OPEN cars: see mame.py and momo.py); no bonnet means the cat's spot needs saying (hako); `dev/art/measure.ts` reads the body itself, so mark tail lamps, paint and glass with the same slots as the others.
