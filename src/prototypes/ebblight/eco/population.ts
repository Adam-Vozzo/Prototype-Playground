// STUB(foundation): replace this file
// Owner: ecosystem (assignment 10). `CreatureStore`, real or abstract, caps, bites, strikes,
// deaths. The stub allocates the store with the player record at index 0 and runs no
// creatures. Node-safe.
import { MAX_CREATURES, SPECIES, type CreatureStore, type DrawEnv, type Population, type SimEnv, type SpeciesRegistry } from '../contracts';

export function createPopulation(reg: SpeciesRegistry): Population {
  void reg;
  const N = MAX_CREATURES;
  const store: CreatureStore = {
    high: 1,
    alive: new Uint8Array(N), real: new Uint8Array(N), species: new Uint8Array(N),
    seed: new Uint32Array(N), rng: new Uint32Array(N),
    x: new Float32Array(N), y: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N),
    facing: new Int8Array(N).fill(1), behaviour: new Uint8Array(N), hold: new Uint16Array(N),
    hunger: new Float32Array(N), fear: new Float32Array(N), rest: new Float32Array(N), reserve: new Float32Array(N),
    glow: new Float32Array(N), target: new Int16Array(N).fill(-1), home: new Int16Array(N).fill(-1),
    node: new Int16Array(N).fill(-1), timer: new Float32Array(N),
    sim: new Array(N).fill(null), rig: new Array(N).fill(null),
    spawn() { return -1; },
    kill(i) { store.alive[i] = 0; },
  };
  store.alive[0] = 1;
  store.real[0] = 1;
  store.species[0] = SPECIES.PLAYER;
  return {
    store,
    stepReal(env: SimEnv) { void env; },
    stepAbstract(room: number, env: SimEnv) { void room; void env; },
    retarget(env: SimEnv) { void env; },
    animate(env: DrawEnv) { void env; },
    draw(env: DrawEnv) { void env; },
  };
}
