# Research: Metroid Prime, Dark Souls, Queen's Domain, arrivals and encounters

**What this is.** Studies of the games the owner measures us by, turned into rules. In `docs/underloom/research/`. Read in this order: [arrivals-and-encounters.md](../research/arrivals-and-encounters.md) and [cohesion.md](../research/cohesion.md) (rules for builders), [queens-domain.md](../research/queens-domain.md), [agency.md](../research/agency.md) (the lead's), [metroid-prime.md](../research/metroid-prime.md), [dark-souls.md](../research/dark-souls.md). Hollow Knight, Silksong, Rain World and `other-worlds.md` were somebody else's; how they were read is said in them.

## Where it stands

| Study | First hand | Second hand, or missing |
| --- | --- | --- |
| Queen's Domain | The makers' piece on the PlayStation Blog, seven reviews and first impressions read whole and four in part, Steam's complaints, 15 stills | Not played, not seen moving. Nintendo Life's search gave us nothing, Shacknews wasn't tried |
| Arrivals and encounters | Prime: ten stills, seven walkthrough chapters, one long essay | City of Tears partly from general knowledge, marked **[K]** |
| Cohesion | Position and size of all 275 Prime rooms (Randovania's data), makers' interviews | |
| Metroid Prime | The video's whole transcript, the makers' stories, the room data, maps | Playing time: Deku Deals quoting HowLongToBeat |
| Dark Souls | Transcripts, Design Works, Miyazaki's interviews | Steam NPC guides: extracts only |

**The drawn maps in the videos were never seen**: YouTube asks for a human check before it plays.

**What stayed shut, and stays shut.** hollowknight.wiki, rainworld.miraheze.org, metroid.fandom.com, strategywiki.org (they ask for a human); Reddit, HowLongToBeat (want no automated readers); Giant Bomb, ppc.land, GameSpot, TechRaptor, Grouvee, Goomba Stomp, medium.com (a check that doesn't clear). The network was open; these are the sites' own answers. We didn't go round them by archive, mirror or API. The owner was asked about the wikis and hasn't answered, so the rule is still no. They can of course open them in their own browser and tell you what they see.

## What I was in the middle of

A page of advice for the plan (`second-look.md`), never begun. What would have gone into it, from `node tools/underloom/plan.mjs` today:

1. **The last third is thin where both models are thin.** 152 minutes and seven of the best rooms come after the last stitch (12:32), and nothing you carry changes in them. Dark Souls' eight faults are listed at the top of its study; ours to watch are 4 (old animals again) and 8 (one idea a room). The Roll and the Reed need the most different rooms, not the fewest.
2. **First keys come too slowly.** The typical player gets the second stitch at 2:16. Prime gives five in the first 1:45, uses each in the room it is found in, again within two rooms, again in a hub they know (table in its study, "The first two hours"). Bring one more thing into the first ninety minutes, a pin or a head for the Crook if not a stitch, and use the Running Stitch three times on the way *back* to Selvage.
3. **Put the first region's map board behind the first key**, two rooms from it. In Prime the map is the first key's reward. Nobody has checked where ours is.
4. **Selvage and its undercroft show eight locks before 0:51.** On the typical route one gives way at 2:16 (the mooring rings, by the Ladder Stitch); the rest take four to fourteen hours, or open from the far side. Prime's first hub has four shapes of lock and starts opening them within minutes. Let one of ours open before the player leaves town for good the first time.
5. **The roads home are as good as Prime's by count:** 45 per cent of doors a typical player walks through lead into a room they know (Prime about half). But it is only 7 per cent of their time. So make those rooms *different* the second time; that is where the game is cheap to improve. Longest run of old rooms: twelve, `cards.stormdoor` to `roll.names`.

The plan's order isn't fixed any more (agency.md), so read these as what mostly happens; `tools/underloom/plan/wander.mjs` shows the spread.

## How to work on it

Web reading uses Patchright, never Playwright (CLAUDE.md). On an ordinary machine:
```
mkdir ~/reading && cd ~/reading && npm init -y && npm i patchright && npx patchright install chromium
node <repo>/tools/underloom/research/read.cjs https://a.page https://another.page        # ./pages/*.txt and .html, about 4 s each
node <repo>/tools/underloom/research/read.cjs --images https://a.picture/x.jpg           # ./pictures/
```
A window opens; leave it. In a cloud session put `CHROMIUM=/opt/pw-browsers/chromium xvfb-run -a` in front. Tried both ways there on 25 December; **not tried on a desktop**.
YouTube transcripts were got from the page's own "Show transcript" before the check began (08:42 that day). The Prime room data is public: Randovania on GitHub, `randovania/games/prime1/logic_database`.

**Reference pictures, as links** (other people's: look at them, don't put them in the repo or in the game):
- Prime Remastered, `images.nintendolife.com/` + `b2c01ae425bcb/3.large.jpg` (cave mouth) · `118db2e6ff5b7/4.large.jpg` (rain) · `54dae61abcd28/8.large.jpg` (dark ring, blue disc) · `208ddd61a06f3/9.large.jpg` (the hall) · `21257fad4d17d/15.large.jpg` and `3d73e53bc9358/16.large.jpg` (the great tree). The essay they belong to is linked in arrivals-and-encounters.md.
- Queen's Domain, on its [Steam page](https://store.steampowered.com/app/1799840/Queens_Domain/): the gully with the tower (file `ss_d5d3eed2…`), the statue garden (`ss_6b1ab335…`), the causeway (`ss_a864ff00…`), the butcher before the arch (`ss_b9b6f63d…`), the domed garden (`ss_d5a66c6f…`). The drowned gate is in [RPGFan's review](https://www.rpgfan.com/review/queens-domain/).

## Learnt the hard way

- Ask each site once. A check that doesn't clear by itself in seven seconds won't.
- Search engines' summaries were more than once wrong about the page behind them. Open the page, or mark it second hand.
- `plan.mjs` "walking known ground" counts time, not doors. Read alone, it makes our loops look unused.
- Measure pictures, don't describe them: Prime's stills are 52 to 94 per cent dark and about one per cent bright. Ours can be measured the same way in ten lines of Python.

## Against the bar

1. Nobody has held a picture of ours beside these. That is the test in bar.md §5, and it takes ten minutes.
2. The rules are drawn from reading and stills, not from playing. One evening with Prime Remastered and the first two hours of Queen's Domain would be worth more than all of it, and only a person can do that.
3. Two numbers in the rules are ours, not theirs (five rooms between ambushes, twenty metres for a silhouette). Try them before you trust them.
