// Print the traced survey as JSON for bake.py.
import { REACHES } from '../../src/prototypes/darling-street/reaches.ts';
import * as town from '../../src/prototypes/darling-street/town.ts';
process.stdout.write(JSON.stringify({ ...town, REACHES }));
