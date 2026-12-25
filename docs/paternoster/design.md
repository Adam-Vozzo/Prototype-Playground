# Paternoster: design

An original lo-fi loot brawler. Its systems learn from Minecraft Dungeons (pacing, readable crowds, gear as class), its
rendering from early-3D games like Easy Delivery Co., and its mood from brutalist night cities like Peripeteia. The name,
hero, staff, places, kit, words and music are all our own. Keep it that way: no character, prop, place, logo, line, melody or
drum recording from any existing work. The "stay clear" lists in `research-style.md` are rules.

## The place

The block is two kilometres tall and nobody remembers the top. Up its middle runs a **paternoster**: an open lift that never
stops. You step on and off. The block looks after itself through the **Housing Authority**, a set of machines built to sweep,
meter, file, heat and announce. They have decided the tenants are a maintenance problem.

You are **the Fitter**, a worn-out municipal lift mechanic, mostly replaced over the years by whatever was in the stores.
Your head is a caged inspection lamp on a gooseneck, and it is the only good light in the building. You can bolt anything on.

- **The landing (0)**: the hub, a mezzanine by the lift shaft. Bench, stall, mirror, lift, and the tenants you've found.
- **Residential (1)**: stairwell corridors, open courtyards on terraces, washing lines, letterboxes, kiosks. Rain.
  Chalk-blue and cream gloss paint, apricot windows, cold tube light. Boss: **The Concierge**.
- **Heating (2)**: pipes, valves, lagging, coal, steam. Rust, soot, orange from below. Boss: **Boiler No. 1**.
- **The roofs (3)**: wind, snow, aerials, pigeon lofts, tar paper, tower tops in fog. Blue dusk, red beacon lamps.
  Boss: **The Long Lift**, a chain of paternoster cabins that has come off its track.
- **Over the top**: ride past the last floor and you come round again. Turn II and III are harder, with better kit.

**Tone:** bleak place, warm heart, deadpan paperwork. The joke is always the Authority, never a tenant, a missing limb, a
nationality or drink. Short plain English with a dry voice; no fake accents or fake Cyrillic. No real-world flags, party or
military emblems, medals, leaders, wars or guns that exist. Kit is municipal first (lift, post, plumbing, heating), field-issue
second.

**Words:** health is health, healing is **soup** (on a cooldown), lives are **fuses**, item strength is **volts**, experience is
**overtime**, level is your **grade**, skill points are **solder**, money is **coupons**, enchantments are **implants**, elites are
**promoted**. Rarities: *Standard issue*, *Off the books*, *One of one*.

## Kit: every piece changes your outline and one verb

| Slot | Verb it changes | Direction it grows |
| --- | --- | --- |
| tool | the light hits | forwards |
| arm (left, bolt-on) | the combo finisher | sideways |
| gun (left shoulder) | shooting | up and to the side |
| head | a passive | up |
| back | what soup does | up and behind |
| legs | the dodge, and how you walk | stance |
| device ×3 | a gadget on a cooldown | belt charms |

An item must be nameable as a black shape 34 px tall from eight directions: two big shapes and one break in material, a bright
bracket where it joins. Exaggerate. Wrong object, correct bracket. Loose parts lag and settle (`update`).

## Look

- One material, one 64-tile atlas, vertex colours. 270 px on the short side. No outlines, no smooth gradients.
- The Fitter's lamp throws real shadows. Fog is plum-brown (`0x1c1418` family), never black, never teal or green.
- Lamps are apricot (`0xffb060`) or cold tube white (`0xc8dce0`); beacons red. Hazard yellow for machinery you should notice.
  CRT green only on the Authority's screens. The hero keeps **oxide orange** to himself: nobody else wears it.
- Danger on the floor is red-orange with a pale edge. Loot light: pale (issue), amber (off the books), pink (one of one).
- Actors sit at least 40/255 away from the floor in brightness. Floors stay quiet; detail lives on walls and props.
- Budgets: hero 500 triangles, kit 40–200, staff 150–400, bosses 1500, whole frame under 60k and 150 draw calls.
- Colours are display-space; there is no colour management. The camera looks north (−Z) from about 53° up at yaw 0 and never turns,
  so walls on the south side of a room must be low (≤ 0.8 m) or drawn with `matPeek`.

## Pace (from `research-pacing.md`)

A floor takes 6 to 9 minutes: hit something within 20 s, wear something new by 45 s, a new face every minute or so, a visible
arena about 40% of the way up with gates and three waves, a full rest after it, a set piece, a promoted foe with a guard,
a rolling fight, a quiet climb, then the boss. Rests are 20–30 s. At most 12 foes awake, 3 swinging and 1 shooting (`g.claim`).

## Who owns what

Everyone works in the same tree at once. Edit only your own files. If you need a change elsewhere, make it only when it is tiny
and additive, and say so in your report; otherwise ask for it in the report. Contracts are in `core/types.ts`, `core/bus.ts`,
`core/app.ts`, `hero/frame.ts`. Never import a prototype's `index.ts` from shared code. No new npm packages, no asset files:
everything is made in code.

| Area | Files |
| --- | --- |
| Look | `look/atlas.ts` `look/fx.ts` `look/weather.ts` `look/material.ts` `look/stage.ts` `sim/juice.ts` |
| Hero and tenants | `hero/*` `sim/friends.ts` |
| Worn kit | `kit/heads.ts` `kit/backs.ts` `kit/legs.ts` |
| Held kit | `kit/tools.ts` `kit/arms.ts` `kit/guns.ts` |
| Gadgets and implants | `kit/devices.ts` `kit/implants.ts` |
| Staff | `foes/staff.ts` `foes/quirks.ts` (+ new files in `foes/`) |
| Bosses | `foes/bosses.ts` (+ `foes/boss-*.ts`) |
| Places | `land/*` |
| Interface | `ui/*` `style.css` |
| Sound | `sound/*` |
| Simulation, app | `core/*` `sim/*` `app.ts` `index.ts` `gallery.ts` (the lead) |

Large areas may be split into more files in the same folder. Keep the exported names.

## Checking your work

A dev server runs at `http://127.0.0.1:5199/` (don't start another, don't stop it). Never commit or push; the lead does.

```bash
npx tsc --noEmit                       # whole tree; ignore errors in files that aren't yours
node tools/paternoster/shot.mjs --out /your/scratch/a.png --gallery head --yaws 0.4,2,3.6,5.2
node tools/paternoster/shot.mjs --out a.png --floor 1 --script play.js        # see the header of shot.mjs
```

The page starts halted; `p.run(seconds)` moves time. **Look at your pictures** with the Read tool and fix what's wrong: from the
play camera first (that's what people see), then from other sides. A model nobody can name is not finished.
