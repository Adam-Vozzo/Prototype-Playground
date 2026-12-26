/**
 * The outside of the whole world, at its true place: the land (world/land.ts), the loom, the town on its shuttle, and every region's rooms from without. Built between frames once the
 * first room stands, drawn in eleven calls at most, shown to rooms that can see out. docs/underloom/anatomy.md says what is where; look/sky.ts draws the sky over it.
 */
import * as T from 'three';
import type { Game, Palette } from '../game/types';
import { hazeOf } from '../look/air';
import type { Atlas } from './atlas';
import type { Outside } from './types';
import { crossings, DEEP, inks, SHUT, meshes, roomList, sheetsOf } from './vistas/paint';
import { WIDE } from './vistas/mound';
import { AWAY } from './vistas/regions';
import { draw, type Drawn } from './vistas/sketch';
import type { Sketched } from './vistas/sketcher';

export { sketch } from './vistas/sketch';

/** Even after asynchronous linking, the first draw reads the shader logs back from the card.
 * Do that under the loading screen, without waiting for the landscape or its painted sheets. */
export function samples() {
  const ink = inks(new T.DataArrayTexture(new Uint8Array(4), 1, 1, 1), roomList()),
    // One triangle of nothing each, but with the very lists the landscape has: the card makes its shaders again, 25 ms apiece, for every other kind of list.
    floats = (size: number) => new Float32Array(3 * size),
    bytes = (size = 4) => new Uint8Array(3 * size),
    index = () => new Uint32Array(3),
    loose = () => ({ pos: floats(3), way: floats(4), tone: bytes(), misc: bytes(), index: index() }),
    making = meshes({ pieces: [{ pos: floats(3), uvs: floats(2), nrm: new Int8Array(12), tone: bytes(), misc: bytes(), index: index(), low: [0, 0, 0], high: [0, 0, 0] }], halo: loose(), veil: loose(), ids: [] }, ink);
  let step = making.next();
  while (!step.done) step = making.next();
  const { group, parts } = step.value;
  return { group, parts, ink };
}

/** Have it drawn in a worker. Null: there is none here, or it broke. `signal`: when nobody wants it any more. */
export function sent(proof: boolean, signal: AbortSignal): Promise<Drawn | null> {
  return new Promise((done) => {
    let worker: Worker;
    const end = (d: Drawn | null, why?: unknown) => {
      worker?.terminate();
      if (why) console.warn('underloom: the far view is made between pictures, not in a worker.', why);
      done(d);
    };
    try {
      worker = new Worker(new URL('./vistas/sketcher.ts', import.meta.url), { type: 'module' });
    } catch (e) {
      return end(null, e);
    }
    worker.onmessage = ({ data }: MessageEvent<Sketched>) => ('drawn' in data ? end(data.drawn) : end(null, data.error));
    worker.onerror = (e) => (e.preventDefault(), end(null, e.message));
    signal.addEventListener('abort', () => end(null), { once: true });
    worker.postMessage({ proof });
  });
}

/** `away`: somebody else is drawing it. */
export function* makeOutside(_game: Pick<Game, 'camera'> | null, atlas: Atlas, ready?: ReturnType<typeof inks>, away?: Promise<Drawn | null>): Generator<void, Outside> {
  let got: Drawn | null | undefined = away ? undefined : null;
  void away?.then((d) => (got = d));
  while (got === undefined) yield;
  const drawn = got ?? (yield* draw(atlas)),
    ids = new Map(drawn.ids),
    { map, loads: sheets } = yield* sheetsOf(),
    list = ready?.uniforms.uReal.value ?? roomList(),
    ink = ready ?? inks(map, list);
  ink.uniforms.uSheets.value = map;
  yield;
  const { group, parts, loads } = yield* meshes(drawn, ink),
    seen = list.image.data as Uint8Array;
  return {
    group,
    loads: [...sheets, ...loads],
    real(rooms, here, glimpsed) {
      seen.fill(0);
      const { uRooms, uCount, uShutLow, uShutHigh, uShut } = ink.uniforms;
      uCount.value = 0;
      uShut.value = 0;
      for (const id of rooms) {
        const n = ids.get(id),
          room = atlas.rooms.get(id);
        // Others that are closed keep their outside on: one looks at it, or through its door.
        if (n && (id === here || room?.plan.open || glimpsed?.has(id))) seen[n] = 255;
        if (id === here) seen[ids.get(id + '+') ?? 0] = 255;
        seen[ids.get(id + '!') ?? 0] = 255;
        seen[ids.get(id + '?!') ?? 0] = 255;
        // Through an open arch the next room has its own water too, even when the pumps have drained it.
        if (room && !room.plan.open && uShut.value < SHUT) {
          const { at, size } = room.plan,
            i = uShut.value++;
          uShutLow.value[i].set(at![0] - size![0] / 2 + 0.04, at![1] + 0.04, at![2] - size![2] / 2 + 0.04);
          uShutHigh.value[i].set(at![0] + size![0] / 2 - 0.04, at![1] + size![1] - 0.04, at![2] + size![2] / 2 - 0.04);
        }
        const box = crossings.get(id);
        if (box) uRooms.value[uCount.value++] = box;
      }
      seen[ids.get(here.split('.')[0] + '!') ?? 0] = 255;
      // Out of the great window: no hill, nor the rooms that are inside it.
      if (rooms.has(WIDE)) {
        for (const [name, n] of ids) if (name === WIDE + '?' || name.endsWith('?!')) seen[n] = 255;
        for (const [id, room] of atlas.rooms) if (id.startsWith('thrums.') && !room.plan.open) seen[ids.get(id) ?? 0] = 255;
      }
      // From the missing plank one looks over the Turning Stair and past the Spindle Wood at the town. They would hide all of it: from up there only their posts are left.
      if (here === 'creel.windgap') for (const id of AWAY) seen[ids.get(id) ?? 0] = 255;
      seen[0] = 0;
      list.needsUpdate = true;
    },
    update(_dt, _camera, mood: Palette) {
      const { uSun, uAmbient, uGround, uHaze, uLow, uClearFrom } = ink.uniforms,
        h = hazeOf(mood),
        clear = mood.clear ?? 0,
        low = mood.low ?? { y: DEEP[0], thickness: DEEP[1], soften: DEEP[2] };
      // Out there it is out of doors, whatever one looks out of.
      uHaze.value.set(h.r, h.g, h.b, 1 - clear);
      uClearFrom.value = mood.clearFrom ?? 0;
      // And where it is clear, the dusk down there is the room's own.
      uLow.value.fromArray([low.y, low.thickness, low.soften].map((v, i) => DEEP[i] + (v - DEEP[i]) * clear));
      uSun.value.setHex(mood.sun).multiplyScalar(mood.sunPower);
      uAmbient.value.setHex(mood.ambient);
      uGround.value.setHex(mood.ground);
    },
    dispose() {
      for (const g of parts) g.dispose();
      map.dispose();
      list.dispose();
      for (const m of [ink.solid, ink.halo, ink.veil, ink.lake]) m.dispose();
    },
  };
}
