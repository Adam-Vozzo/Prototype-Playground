# Round 3 updates

The references were repainted under RULINGS R15 first thing in round 3 (R16, "Look"); the
before-and-after sheets for ref-1, ref-2, ref-4, ref-6 and ref-7 are in this folder. The value table
(`eblib.VALUE_TABLE`, `../../ART_BIBLE.md` section 3) was derived again from the accepted frames:
'flood' is ref-2's row (dark floor 50, was 45), 'flood6' is new (a drowned room whose room file
names `light ref-6`, flooded with its line in the frame: ref-7 panels 3 and 4) and 'deep' follows the
repainted panel 5 (71-100 / 8-24 / 3, was 65-100 / 12-30 / 3). 'low', 'upper' and 'den' are as they
were. `measure.py` puts a flooded still of r02, r22 or r32 whose line is in the frame on 'flood6';
its other row rules are unchanged. ref-4's compare is r00, measured whole frame on the den row.

## Baseline for round 3

Round 2's capture set (`../../captures/round-2/`, 80 final stills) measured again on the new table,
without recapturing (`capture.mjs rubric`; round 2's own `rubric.txt` and `rubric.json` were left as
they were). Stills: 62 pass and 18 fail on the old table, 65 pass and 15 fail on the new.

| Check | Old table pass / fail | New table pass / fail |
| --- | --- | --- |
| palette only | 80 / 0 | 80 / 0 |
| 36 colours at most | 80 / 0 | 80 / 0 |
| value: below L* 12 | 78 / 2 | 78 / 2 |
| value: L* 18-50 | 71 / 9 | 74 / 6 |
| value: above L* 50 | 76 / 4 | 76 / 4 |
| value: above L* 70 | 80 / 0 | 80 / 0 |
| emitters (0.5-1.5 %, or at most 1.5 % on the den row) | 75 / 5 | 75 / 5 |
| organ 16 px at most | 80 / 0 | 80 / 0 |
| carmine budget | 80 / 0 | 80 / 0 |
| E runs 6 px at most | 80 / 0 | 80 / 0 |
| the six line checks (67 stills with a line in the frame) | 67 / 0 each | 67 / 0 each |
| pocket line (13 deep or tank stills) | 13 / 0 | 13 / 0 |
| failed checks in all | 20 | 17 |

The only stills that change verdict are r02's tide strip at t 59, 67 and 78: they were on ref-2's
flood row and failed its middle band, and are now on 'flood6' and pass (69.2 / 21.2 / 1.22,
75.6 / 18.5 / 1.02, 73.8 / 23.4 / 1.00). The deep stills of r02, r22 and r32 pass the new deep row
at 74.8-80.1 % dark and 18.2-23.1 % middle; r22-mid (23.1 %) and r22-high (22.9 %) stand within
1 point of its ceiling of 24.

**The art builders' work list.** Every still that fails on the new table (dark / middle / above
L* 50 are % of the frame):

Middle band too low (low and upper rows want 22-35 %):

- `r22-low` (low): L* 18-50 19.6 %
- `r22-t30` (low): L* 18-50 19.6 %
- `r22-t40` (low): L* 18-50 19.5 %
- `ember-r22-low` (low): L* 18-50 16.3 %
- `ember-r10-low` (upper): below L* 12 65.0 % (want 50-65), L* 18-50 20.5 %
- `ember-r10-high` (upper): below L* 12 65.3 % (want 50-65), L* 18-50 20.4 %

Too much above L* 50:

- `r00-low` (den, whole frame): above L* 50 1.15 % (max 1)
- `r00-mid` (den, whole frame): above L* 50 1.16 % (max 1)
- `r00-high` (den, whole frame): above L* 50 1.17 % (max 1)
- `r11-mid` (flood): above L* 50 3.44 % (max 3)

Emitters under the floor of 0.5 % (all at an ember: the room's own emitters must carry the floor):

- `ember-r02-low` (low): 0.50 % (rounds to the floor and fails it)
- `ember-r12-high` (flood): 0.48 %
- `ember-r20-low` (upper): 0.47 %
- `ember-r20-high` (upper): 0.47 %
- `ember-r31-low` (low): 0.49 %

To measure it again without touching round 2's record, copy `../../captures/round-2/` and run
`node tools/ecosystem-world/capture.mjs rubric COPY` (it writes `rubric.txt` and `rubric.json` there).
