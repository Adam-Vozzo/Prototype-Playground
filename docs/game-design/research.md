# Game design research notes

These are the sources behind [Planning and growing a game](../../GAMEPLAN.md).
The papers measure particular outcomes, the designers describe decisions on
specific games, and the exercises are suggestions for this repo. Where those
differ, use the player's experience in the current build to decide.

## Experience and choice

- **Work backwards from an experience.** Hunicke, LeBlanc and Zubek's
  [MDA framework, pp. 2–3](https://www.cs.northwestern.edu/~hunicke/pubs/MDA.pdf#page=2)
  separates rules, behaviour during play and the resulting emotional response.
  Their term *aesthetics* includes discovery, fellowship and expression. Track
  visual quality separately. For a game about trust, name what one player
  risks, what the other can see and the rule that lets them help.
- **Ask what the player learns.** Daniel Cook's [Loops and Arcs](https://lostgarden.com/2012/04/30/loops-and-arcs/)
  distinguishes repeated practice from an experience whose value can be
  delivered once. A mystery can repeat the act of investigating while each
  answer permanently changes the question. Emily Short describes a cheap way
  to show [narrative consequence](https://emshort.blog/2022/04/09/what-does-your-narrative-system-need-to-do/).
  An earlier action can unlock a later option within the same scene.
- **Look for two kinds of empty choice.** In [Sid Meier's GDC talk, reported by Game Developer](https://www.gamedeveloper.com/design/gdc-2012-sid-meier-on-how-to-see-games-as-sets-of-interesting-decisions),
  a choice can fall flat when the answer is automatic or when the player has
  no basis to choose. Compare the same options under different conditions.
  A performance game may instead reward executing a known move better.
- **Leave room for intent to emerge.** [Oskar Stålberg on Townscaper](https://www.gamedeveloper.com/game-platforms/how-townscaper-works-a-story-four-games-in-the-making)
  describes how neighbouring forms influence what gets built. A useful test
  for a toy is whether an unexpected result inspires a deliberate next edit.
  A player can be satisfied before any formal objective exists.

## What to prototype

- **Spend fidelity where the risk lives.** In [Nintendo's Splatoon interview](https://iwataasks.nintendo.com/interviews/wiiu/splatoon/0/1/),
  plain blocks made a territory game playable, yet needed little noses to
  communicate facing. In [Witch Beam's Unpacking interview](https://www.gamedeveloper.com/design/intimacy-from-the-inanimate-in-house-moving-puzzler-unpacking),
  Wren Brier worked out placement grids in the room art, then used labelled
  shapes to test how full each room should be. In both cases the team kept
  what made the action understandable and deferred less consequential detail.
- **Choose the scale of the unknown.** The [Outer Wilds team](https://www.gamedeveloper.com/design/road-to-the-igf-alex-beachum-s-i-outer-wilds-i-)
  used paper, roleplay and a text adventure to test narrative structure.
  [Subset Games](https://www.gamedeveloper.com/business/how-subset-games-made-the-jump-from-i-ftl-i-to-i-into-the-breach-i-)
  found that their habit of testing each small step immediately made a
  long-horizon strategy layer harder to evaluate. A great turn leaves the
  campaign question open. Simulate the gaps between key decisions.
- **Put a limit on exploration.** The [Experimental Gameplay Project](https://www.gamedeveloper.com/game-platforms/how-to-prototype-a-game-in-under-7-days)
  found shared themes helpful for rapid experiments and tolerated discarded
  attempts. Borrow the constraint, choose your own duration. A failed test
  earns its keep when it prevents a costly commitment.
- **Estimate the repeatable work.** Rami Ismail's [Prototypes & Vertical Slice](https://ltpf.ramiismail.com/prototypes-and-vertical-slice/)
  distinguishes a design experiment from proving the production process.
  Time a second unit after building the tools for the first. Check that the
  sample includes hard work like bespoke animation, integration and review.
  A second corridor says little about the cost of a boss encounter.

## Art direction and clarity

- **Compose in sequence.** [Jemma Salume on Beast Breaker](https://www.gamedeveloper.com/art/how-color-scripting-conveyed-the-emotional-arcs-of-beast-breaker)
  used a colour script to connect dramatic beats, distinguish locations and
  check whether characters stood out. Make tiny studies of an approach, a
  decision and its aftermath. Then check them in motion at gameplay scale.
- **Build a recognisable visual language.** Valve's
  [illustrative rendering paper, §§3–4](https://cdn.fastly.steamstatic.com/apps/valve/2007/NPAR07_IllustrativeRenderingInTeamFortress2.pdf#page=2)
  translates illustration references into repeatable shape and lighting
  decisions. Test the silhouettes of things players must distinguish before
  adding surface detail. [Riot's clarity review](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/)
  describes a ground effect that exaggerated the opportunity to dodge. Check
  the time and area an effect seems to promise against the real rule.
- **Frame the next decision.** [Itay Keren's camera analysis](https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers)
  shows how directional framing can reveal more of the route, and how waiting
  for a meaningful reversal avoids swinging the view on small corrections.
  For a puzzle, the same need for prediction might favour a fixed view of
  both ends of an interaction.

## Game feel and feedback

- **Diagnose before decorating.** Pichlmair and Johansen's
  [survey of over 200 sources](https://arxiv.org/abs/2011.09201) separates
  physicality, support for intention and amplification of events. It classifies
  techniques. It doesn't prescribe the right amount of assistance.
  [Maddy Thorson's examples from Celeste](https://www.maddymakesgames.com/articles/celeste_and_forgiveness/)
  include early jump buffering, late jumps and corner correction. Experiment
  with one tolerance at a time. Check what a skilled player can still do on
  purpose, particularly near two competing targets.
- **Test the extremes.** In [Dennis Kao's study of 3,018 players](https://www.sciencedirect.com/science/article/pii/S1875952118300879),
  the middle two of four feedback levels outperformed both extremes on
  experience and performance. This was one action RPG with bundled effects.
  It can't tell us how much shake, if any, belongs in a quiet game.
- **Know what the subtraction removes.** [Andersen and colleagues, CHI 2011](https://grail.cs.washington.edu/projects/game-abtesting/chi2011/chi2011.pdf)
  found longer play with animation in two casual games and shorter play with
  optional rewards. Some animation also conveyed game state. A comparison
  that removes that information confounds clarity with decoration. Play time
  alone cannot establish enjoyment.
- **Make sounds tell related truths.** In [Unpacking's audio production](https://www.gamedeveloper.com/design/intimacy-from-the-inanimate-in-house-moving-puzzler-unpacking),
  Jeff van Dyck grouped similar objects by material, gave distinctive objects
  their own sounds and used room ambience to establish place. Try a family of
  responses plus one memorable exception. Compare the repo's [Soft Cube feedback](../../src/prototypes/soft-cube/feedback.ts).
- **Separate simulation from presentation.** Glenn Fiedler explains
  [how variable steps change physics and unlimited catch-up can stall a game](https://gafferongames.com/post/fix_your_timestep/).
  Repeat the same input at different render rates, then measure on a device.
  Matching simulated contacts cannot reveal a delayed touch or a sound dropout.

## Teaching and pacing

- **Match help to the barrier.** [Andersen and colleagues, CHI 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/)
  compared eight tutorial designs across three games with over 45,000 players.
  The clearest engagement benefit occurred in the most complex game. They
  measured engagement and retention. Test comprehension separately by asking
  players to apply the rule somewhere new.
- **Teach the game you're making.** [Factorio's team](https://factorio.com/blog/post/fff-342)
  reconsidered a quest-led introduction that set expectations the sandbox
  would leave unmet. [Patrick Traynor](https://www.psu.com/news/interview-with-patricks-parabox-developer-patrick-traynor-ps5-ps4/)
  added practice puzzles where people struggled and looked for rules with
  enough possibilities to sustain many puzzles. Try an easier use of the same
  idea before adding a page of instructions.
- **Protect a real pause.** In [Michael Booth's Left 4 Dead slides, pp. 81–82 and 92](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf#page=81),
  the system lets an encounter resolve before counting the rest period.
  Change how often a demand occurs independently of how hard it is. The
  equivalent breather in a puzzle could be time to inspect what just changed.

## Access and comfort

Xbox's accessibility guidelines offer concrete review questions for
[additional sensory cues](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-103-additional-cues),
[input](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-107-input),
[motion](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-117-visual-distractions-motion)
and [photosensitivity](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-118-photosensitivity).

Try tap-to-select and tap-to-place alongside dragging, or a toggle alongside
a sustained hold. Preserve the decision when reducing the dexterity required.
Pair colour with shape or text and add a nonvisual channel for essential
signals. Check that muted audio, disabled shake and reduced motion each leave
the outcome clear. Review repeated and overlapping effects for flashes
separately. Simulations and checklists help find barriers. Include players who
use those alternatives to find out how well they work.

## Playtesting and balance

- **Choose the observer and the question.** Steve Bromley's
  [playtest guide](https://gamesuserresearch.com/how-to-run-a-games-user-research-playtest/)
  and [usability walkthrough](https://gamesuserresearch.com/find-usability-issues-in-games-with-playtests/)
  start with the intended behaviour and use neutral follow-ups to explore
  surprises. [Subset's designers](https://www.gamedeveloper.com/business/how-subset-games-made-the-jump-from-i-ftl-i-to-i-into-the-breach-i-)
  looked to fresh players for misunderstanding and relied on sustained play
  for balance. A first session can expose a problem without establishing
  how common it is. The same person cannot have two first impressions.
- **Trace a change through its neighbours.** [Mega Crit's balance process](https://www.gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder)
  tracked card choices when offered. Widening the targets for a rarely chosen
  duplication card made infinite combinations easy. Recheck interactions and
  strategies after a buff. Winning decks can also reflect who chose the card
  and the situation in which it appeared.
- **Hand over the consequences.** [Liz England's door exercise](https://lizengland.com/blog/the-door-problem/)
  exposes the questions that hide inside a seemingly small feature. Before
  splitting work, agree what happens when a door closes on a second player,
  what the art and sound announce, and what a reload restores. In this repo,
  [Ebblight's review](../ecosystem-world/rounds/round-3-critics.md) shows how
  to attach a judgement to a particular place, frame and failure.
