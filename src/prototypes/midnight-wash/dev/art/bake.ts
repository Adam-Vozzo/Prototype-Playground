import type * as THREE from 'three';
import type { CarLook } from '../../cars/cars';
import { assemble, info } from '../../cars/load';
import { styleOf } from '../../cars/looks';
import { geometry } from '../../cars/load';
import type { Sheet } from '../../cars/liveries';
import { ART } from './livery-art';
import { layOut, lettering, paintSheet, type Fit } from './sheet';
import { measure } from './measure';

/** Paints the graphics somebody's car wears, for scripts/midnight-wash/liveries.mjs to keep. The car itself has to be loaded. */
export async function bake(look: CarLook): Promise<{ name: string; picture: ImageData; sheet: Sheet; fit: Fit }> {
  await lettering(); const id = styleOf(look.who, look.id).body, i = info(id)!, solid = assemble([{ id, names: ['body', 'one'] }, { id, names: ['bumper', 'bumper1'] }], {}), glass = geometry(id, ['glass'], {});
  const fit = measure(i, solid, glass, look.paint ?? [0.8, 0.8, 0.8]), plan = layOut(fit), art = ART[look.livery!]!, r = (v: number): number => Math.round(v * 1e5) / 1e5; [solid, glass].forEach((g: THREE.BufferGeometry) => g.dispose());
  return { name: `${look.id}-${look.livery}`, picture: paintSheet(look.livery!, fit, plan), fit, sheet: { at: plan.axes.map((a) => a.map(r)), back: r(fit.end - 0.42), ...(art.glow && { glow: art.glow }), ...(art.lamps && { lamps: true }) } };
}
