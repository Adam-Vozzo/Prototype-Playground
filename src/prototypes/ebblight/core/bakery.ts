// The CPU bakes of one world (contracts `Bakery`; ENGINE.md 4.1; RULINGS R13: "animals sense the
// light the screen shows, in Node as well"). Round 2, the architect's pass.
// Node-safe: no DOM, no WebGL, no clock reads, erasable syntax only. With core/sim.ts and
// core/game.ts this is the third place factories are wired together: the terrain baker, the
// machine painters and the light baker.
//
// One job per room: terrain (bake/bake.ts), then the light solve (light/lightbake.ts), then every
// colony seeded in play that the room's bake does not hold yet (`Baker.sprout`, then
// `LightBaker.resolve` for its group). `step` advances a job by one generator step, so the
// browser can spread the work over frames; `ensure` runs it to the end (boot, a cut that must
// wait, the Node tools). The sim owns the bakery (`Sim.bakery`) and attaches the visible room's
// bake to the light field (`Sim.attachView`), so Node and the browser read the same bytes.
//
// The pinned room is the one attached to the light field. Its bake is never changed by a sprout
// while it is pinned: what the senses read may change only at a cut, which happens on the same
// tick in Node and in the browser. A bite is different: it changes `mark` only, which no sense reads.
import { GEOM, LAYER, ROOM_COUNT, SPROUT, type Bakery, type RoomBake, type SiteDef, type WorldGrid } from '../contracts';
import { createBaker, denRegion } from '../bake/bake';
import { MACHINES, PROP_PAINTERS } from '../bake/machines/index';
import { createLightBaker } from '../light/lightbake';

interface Job {
  stage: 0 | 1 | 2 | 3;                          // 0 not started, 1 terrain, 2 light solve, 3 baked
  gen: Generator<number, unknown, void> | null;
  bake: RoomBake | null;
  applied: number;                               // sites of the room's list already in the bake
}

/** `sites(room)` is the ecology's site list (`Ecology.sites`): the room file's growth marks first,
 *  in the bake's own order, then the colonies seeded in play. */
export function createBakery(world: WorldGrid, seed: number, sites: (room: number) => readonly SiteDef[]): Bakery {
  const baker = createBaker(world, seed);
  for (const m of MACHINES) baker.register(`machine:${m.kind}`, m.paint);
  for (const m of PROP_PAINTERS) baker.register(m.kind, m.paint);   // den valves: `prop valve ...`
  const lightBaker = createLightBaker(world);
  const jobs: Job[] = [];
  for (let r = 0; r < ROOM_COUNT; r++) jobs.push({ stage: 0, gen: null, bake: null, applied: 0 });
  let pinned = -1;

  /** Colonies seeded in play that the finished bake does not hold yet: one generator step.
   *  True when none are left, or when the room is pinned and none is half done. */
  const sprouts = (r: number, j: Job): boolean => {
    if (j.gen) {
      if (!j.gen.next().done) return false;
      j.gen = null;
      j.applied++;
    }
    if (r === pinned) return true;
    const list = sites(r), def = world.def.rooms[r], bake = j.bake!;
    while (j.applied < list.length) {
      const s = list[j.applied];
      if (s.group >= SPROUT.FIRST_GROUP && baker.sprout(def, bake, s)) {
        j.gen = lightBaker.resolve(def, bake, s.group);
        return false;
      }
      j.applied++;
    }
    return true;
  };

  const step = (r: number): boolean => {
    const j = jobs[r];
    if (j.stage === 3) return sprouts(r, j);
    const def = world.def.rooms[r];
    if (j.stage === 0) { j.gen = baker.bake(def); j.stage = 1; }
    const res = j.gen!.next();
    if (!res.done) return false;
    if (j.stage === 1) {
      j.bake = res.value as RoomBake;
      j.gen = lightBaker.solve(def, j.bake);
      j.stage = 2;
      return false;
    }
    j.stage = 3;
    j.gen = null;
    j.applied = j.bake!.sites.length;              // the room file's own sites are in the base bake
    return sprouts(r, j);
  };

  return {
    step,
    ensure(room) {
      while (!step(room)) { /* the caller waits for the bake */ }
      return jobs[room].bake!;
    },
    bakeOf: (room) => (room >= 0 && room < ROOM_COUNT && jobs[room].stage === 3 ? jobs[room].bake : null),
    stampBite(room, x, y, r) {
      const j = jobs[room];
      if (j && j.stage === 3 && j.bake) baker.stampBite(j.bake, x, y, r);
    },
    pin(room) { pinned = room; },
    denMask(room) {
      const j = jobs[room], def = world.def.rooms[room];
      if (!j || j.stage !== 3 || !j.bake || !def.marks.some((m) => m.kind === 'rest')) return null;
      const geom = j.bake.geom, n = geom.length >> 2, solid = new Uint8Array(n);
      for (let i = 0; i < n; i++) if ((geom[i * 4 + 3] & GEOM.LAYER_MASK) === LAYER.SOLID) solid[i] = 1;
      return denRegion(def, solid);
    },
  };
}
