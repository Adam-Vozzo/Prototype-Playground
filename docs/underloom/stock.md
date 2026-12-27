# Stock-take, 28 December 2026

Asked for by the owner after they finished the game. What we have, what is missing, what is wrong, what comes next. Their verdict ([owner.md](owner.md)) sets the order.

## What we have

- **A whole game, playable from waking up to three endings.** 156 rooms; the owner followed the thread straight through in 1 h 54 min and saw 105 of them.
- **Live (pull request 146):** the new Treadler, the Reader straight after the Provost, animals back in 13 empty rooms, the shuttle rebuilt, plain opening talk, the thread back for whoever is missing at the last row.
- **Merged on `underloom-scale`, not live, whole check not run:** Mothwood first and Wray's wool hatch; the four who hold the loom say why in plain words; shorter fights (Dowager, Murrey, Carder; no move asked three times running; no growing health); crates and lint no longer vanish in low rooms. Far views (`far.mjs thrums drifts creel`) have to be rebuilt first.
- **Kept out:** the drop from the Last Card to the Dyeworks (branch `main-road-cards`, [review on that branch](shapes/card-road.md)); the drowning rule for the walk checks (171e97cb, half done).

## Measured

| | Then | Now |
|---|---|---|
| Rooms walked again on the main road | 45 (the owner's run) | 28 merged; about 15 with the drop (worked out, not walked) |
| Animals and people met on the road (simulated) | 165 | 269 |
| Running with nobody in sight | not counted | 19 of 29 minutes ([quiet.md](handover/quiet.md)) |
| Murrey, middling player | 208 s | 129 s |
| Dowager, middling player | 70 s | 61 s |
| Reader, middling player | 126 s | 129 s |
| Time the boss cannot be hurt: Provost, Reader, Murrey | 67, 62, 68 % | 66, 62, 63 % |

Fight times are by scripts that know the fight. A person takes longer.

## What is wrong

1. **The Treadler cannot be read.** A first-timer (playing by short strips and stills, so harsher than life) never found the second target. The lamp at her ear shines, so they strike it, and the game says "from there" without saying where. The camera goes inside her. The repeated caption covers the landing place. Even good play needs 80 s for the last third.
2. **Waiting in fights.** Provost, Reader and Murrey are shut for over 60 % of the time. Shorter waits, longer openings, the Reader first.
3. **The road is empty between the high points.** Worst: Crank Hall to the Presser (80 s of running), the Cards both ways (71 and 65 s), the Core to the town (61 s).
4. **The last act is not plain yet:** Snell, the Roll, the Core, the last row, the endings, and the hints on where to go next. Plan in [plain.md](plain.md), steps 4 to 6.
5. **The first minutes give too many tips at once** (pin, pick up, throw, dash, room name together in the Combings).
6. The thread only leans in some places, three of them on the main road (Crank Hall).

## What nobody knows

- Whether anyone but the owner can follow it. No new person has played from waking to the last row.
- What it sounds like to a person who is asked about it.
- How it runs on an ordinary computer. Here: 142 to 144 pictures a second in the eight rooms measured.
- How long the side paths are. The straight road is under two hours; eight to ten was the aim before the game was cut.

## What comes next

1. Check and release what is merged.
2. The Treadler readable; then waits and openings of the Reader, the Provost and Murrey.
3. Plain talk from the Roll to the endings, without spending Snell's presence.
4. The drop to the Dyeworks, and something happening in the Cards, the climb from the Crank Hall and the way up from the Core, with the animals and events there are.
5. Then somebody new plays from the start, watched and not helped.

Not now: side rooms, optional bosses (Pike, Tinea, Kite), more shapes.
