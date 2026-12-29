/**
 * The outside of the whole world, at its true place: the land (world/land.ts), the loom, the town on its shuttle, and every region's rooms from without. Built between frames once the
 * first room stands, shown to rooms that can see out. docs/underloom/anatomy.md says what is where; look/sky.ts draws the sky over it.
 */
import * as T from 'three';
import type { Game, Palette } from '../game/types';
import { hazeOf } from '../look/air';
import type { Atlas } from './atlas';
import { wellOf } from './doors';
import type { Outside } from './types';
import { crossings, DEEP, inks, SHUT, meshes, roomList, sheetsOf } from './vistas/paint';
import { AWAY, WIDE } from './vistas/aside';
import type { Drawn } from './vistas/sketch';
import type { Sketched } from './vistas/sketcher';

/** Even after asynchronous linking, the first draw reads the shader logs back from the card.
 * Do that under the loading screen, without waiting for the landscape or its painted sheets. */
export function samples() {
  const ink = inks(new T.DataArrayTexture(new Uint8Array(4), 1, 1, 1), roomList()),
    // One triangle of nothing each, but with the very lists the landscape has: the card makes its shaders again, 25 ms apiece, for every other kind of list.
    floats = (size: number) => new Float32Array(3 * size),
    bytes = (size = 4) => new Uint8Array(3 * size),
    index = () => new Uint32Array(3),
    loose = () => ({ pos: floats(3), way: floats(4), tone: bytes(), misc: bytes(), index: index() }),
    making = meshes({ pieces: [{ pos: floats(3), uvs: floats(2), nrm: new Int8Array(12), tone: bytes(), misc: bytes(), index: index(), low: [0, 0, 0], high: [0, 0, 0], bounds: floats(0) }], halo: loose(), veil: loose(), ids: [] }, ink);
  let step = making.next();
  while (!step.done) step = making.next();
  const { group, parts } = step.value;
  return { group, parts, ink };
}

type Drawing = (atlas: Atlas) => Generator<void, Drawn>;
/** Have it drawn in a worker. Where there is none, or it broke, what comes back is how to do it oneself. `signal`: when nobody wants it any more. */
export function sent(proof: boolean, alone: boolean, signal: AbortSignal): Promise<Drawn | Drawing> {
  // Not at the top of the file: it is a megabyte, and the worker has its own.
  const here = () => import('./vistas/sketch').then((m) => m.draw);
  if (alone) return here();
  return new Promise((done, lost) => {
    let worker: Worker | undefined;
    const end = () => {
      worker?.terminate();
      signal.removeEventListener('abort', end);
    };
    const broke = (why: unknown) => {
      end();
      console.warn('underloom: the far view is made between pictures, not in a worker.', why);
      here().then(done, lost);
    };
    try {
      worker = new Worker(new URL('./vistas/sketcher.ts', import.meta.url), { type: 'module' });
    } catch (e) {
      return broke(e);
    }
    worker.onmessage = ({ data }: MessageEvent<Sketched>) => {
      if ('error' in data) return broke(data.error);
      end();
      done(data.drawn);
    };
    worker.onerror = (e) => (e.preventDefault(), broke(e.message));
    signal.addEventListener('abort', end, { once: true });
    worker.postMessage({ proof });
  });
}

/** `by`: how to draw it, or somebody who is at it. */
export function* makeOutside(_game: Pick<Game, 'camera'> | null, atlas: Atlas, by: Drawing | Promise<Drawn | Drawing>, ready?: ReturnType<typeof inks>): Generator<void, Outside> {
  let got: Drawn | Drawing | undefined, lost: unknown;
  if (typeof by === 'function') got = by;
  else void by.then((d) => (got = d), (e) => (lost = e ?? 'no reason given'));
  while (!got) {
    if (lost) throw lost;
    yield;
  }
  const drawn = typeof got === 'function' ? yield* got(atlas) : got,
    ids = new Map(drawn.ids),
    { map, loads: sheets } = yield* sheetsOf(),
    list = ready?.uniforms.uReal.value ?? roomList(),
    ink = ready ?? inks(map, list);
  ink.uniforms.uSheets.value = map;
  yield;
  const { group, parts, loads, frame } = yield* meshes(drawn, ink),
    seen = list.image.data as Uint8Array;
  return {
    group,
    frame,
    loads: [...sheets, ...loads],
    real(rooms, here, glimpsed) {
      seen.fill(0);
      ink.uniforms.uReed.value = here.startsWith('reed.');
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
          uShutLow.value[i].set(at![0] - size![0] / 2 + 0.04, at![1], at![2] - size![2] / 2 + 0.04);
          uShutHigh.value[i].set(at![0] + size![0] / 2 - 0.04, at![1] + size![1] - 0.04, at![2] + size![2] / 2 - 0.04);
        }
        // Nor does the hill go through the shaft of a lift that has its door here.
        if (room && id === here)
          for (const d of room.doors) {
            const [at, face] = d.a === id ? [d.at, d.face] : [d.atB, d.faceB];
            if (d.kind !== 'lift' || !at || !face || uShut.value >= SHUT) continue;
            const { min, max } = wellOf(at, face),
              i = uShut.value++;
            uShutLow.value[i].copy(min);
            uShutHigh.value[i].copy(max);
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
      // From the missing plank one looks over the Turning Stair and past the Spindle Wood at the town. They would hide all of it, so from up there they are not drawn.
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
