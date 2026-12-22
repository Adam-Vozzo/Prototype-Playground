// Print the hand-traced survey as JSON for bake.py.
import * as town from '../../src/prototypes/darling-street/town.ts';
process.stdout.write(JSON.stringify(town));
