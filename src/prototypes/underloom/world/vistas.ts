/**
 * The outside of the whole world, at its true place: the land (world/land.ts), the loom, the town on its shuttle, and every region's rooms from without. Built between frames once the
 * first room stands, drawn in eleven calls at most, shown to rooms that can see out. docs/underloom/anatomy.md says what is where; look/sky.ts draws the sky over it.
 */
import * as T from 'three';
import type { Game, Palette } from '../game/types';
import { hazeOf } from '../look/air';
import type { Atlas } from './atlas';
import type { Outside } from './types';
import { Brush } from './vistas/brush';
import { land } from './vistas/ground';
import { loom } from './vistas/loom';
import { crossings, DEEP, inks, SHUT, meshes, roomList, sheetsOf } from './vistas/paint';
import { WIDE } from './vistas/mound';
import { AWAY, regions, tidy } from './vistas/regions';
import { town } from './vistas/town';

/** Every triangle of it, in Node or here. */
export function* sketch(atlas: Atlas): Generator<void, { brush: Brush; ids: Map<string, number> }> {
  const brush = new Brush(),
    // `id`: what stands in for a room. `id+`: the outside of an open room's walls. `id!`: land and works that are in the way when one is in it. `id?`: the hill, which is in the way of that room's window. `id?!`: the piece of the hill that cuts a corner of that room. At most 255.
    ids = new Map<string, number>(),
    of = (id: string, make = true) => {
      if (make && !ids.has(id)) {
        if (ids.size < 255) ids.set(id, ids.size + 1);
        else console.error(`underloom: no number left for '${id}' in the far view, so it can't be put away`);
      }
      return ids.get(id) ?? 0;
    };
  yield* land(brush);
  const from = brush.index.n;
  yield* loom(brush, of);
  const to = brush.index.n;
  yield* town(brush, of);
  yield* regions(brush, atlas, of);
  yield* tidy(brush, atlas, of, [[0, from], [to, brush.index.n]]);
  // The loom stands in many rooms and is meant to, but not across the way in.
  yield* tidy(brush, atlas, of, [[from, to]], true);
  return { brush, ids };
}

/** Even after asynchronous linking, the first draw reads the shader logs back from the card.
 * Do that under the loading screen, without waiting for the landscape or its painted sheets. */
export function samples() {
  const group = new T.Group(),
    geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([], 3)),
    ink = inks(new T.DataArrayTexture(), roomList());
  for (const m of [ink.solid, ink.halo, ink.veil, ink.lake]) group.add(new T.Mesh(geo, m));
  return { group, geo, ink };
}

export function* makeOutside(_game: Pick<Game, 'camera'> | null, atlas: Atlas, ready?: ReturnType<typeof inks>): Generator<void, Outside> {
  const { brush, ids } = yield* sketch(atlas),
    map = yield* sheetsOf(),
    list = ready?.uniforms.uReal.value ?? roomList(),
    ink = ready ?? inks(map, list);
  ink.uniforms.uSheets.value = map;
  yield;
  const { group, parts } = yield* meshes(brush, ink),
    seen = list.image.data as Uint8Array;
  return {
    group,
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
