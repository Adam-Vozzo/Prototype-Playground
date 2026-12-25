/** The landing: one room, always the same, warm. The lift that never stops goes past on the left. */
import type { Step, Tpl } from './plan';
import { APRICOT } from './plan';

/** Where each tenant settles, once found: u, v, facing. */
const HOMES: Record<string, [number, number, number]> = { zora: [15.4, 9.2, -0.5], anton: [3.4, 4.4, 0.6], pim: [16.6, 4.6, -1] };

export const landing = (tenants: readonly string[]): Step[] => {
  const tpl: Tpl = {
    id: 'landing', w: 20, d: 13, in: 6, out: 6, link: { len: 6, rise: 3, kind: 'stairs' }, west: 'wall', east: 'wall', inside: true, floor: 'floor',
    dress(c) {
      const { q, p } = c;
      const n = q.z0 - q.d;
      // the shaft and its housing
      p.holes.push({ x0: q.x0 - 1, x1: q.x0 + 7, z0: n - 4, z1: n, y: 5.5 }, { x0: q.x0 + 1, x1: q.x0 + 6, z0: n - 2, z1: n, y: -9, open: true });
      c.north('shaftfront', 3.5);
      c.live('cabins', 3.5, 14.05);
      c.lamp(3.5, 11, 2.4, 7, APRICOT, { halo: 0, cone: 0 });
      // the view
      p.holes.push({ x0: q.x0 + 10, x1: q.x0 + 16, z0: n - 7, z1: n, y: -8.4, open: true });
      c.north('windowwall', 13);
      c.north('garland', 13, { y: 0.2, solid: false });
      c.use('lift', 8.3, 12, { label: 'Choose a floor', r: 0.9, h: 2.6 });
      p.mounts.get(q)!.push({ x0: c.x(6), x1: c.x(20) });

      c.rug('parquet', 6, 3, 9, 7);
      c.put('bigrug', 10.4, 6.2, { solid: false });
      c.use('stall', 17.9, 11.5, { label: tenants.includes('zora') ? 'See the stall' : undefined, r: 1.1, h: 2.2 });
      c.use('bench', 1.1, 7, { label: 'Use the bench', r: 0.9, h: 1.5, yaw: Math.PI / 2 });
      c.use('mirror', 19, 6.6, { r: 0.5, h: 2, yaw: -Math.PI / 2 });
      c.put('mat', 8.3, 10.4, { solid: false });

      // somewhere to sit
      c.put('armchair', 15.4, 2.6, { yaw: -0.8 });
      c.put('table', 13.6, 1.8);
      c.put('armchair', 11.8, 2.4, { yaw: 0.8 });
      c.cover('planter', 17, 1);
      c.cover('planter3', 1, 0);
      c.put('bench', 12.8, 10.6, { yaw: Math.PI });
      c.put('bike', 5.6, 1.1);
      c.west('letterboxes', 10.6);
      c.west('shelf', 4);
      c.put('pots', 6.4, 12.2);
      c.put('pots', 10.2, 12.3);
      c.put('pram', 18.8, 9);
      c.lamp(10.4, 6.2, 3, 9, APRICOT, { halo: 1, cone: 0.3 });
      c.lamp(2.2, 7, 2.4, 6.5, APRICOT, { halo: 0.7, cone: 0.3 });
      c.lamp(14, 2.6, 2.4, 6.5, APRICOT, { halo: 0.8, cone: 0.35 });
      c.lamp(8.3, 10.4, 2.6, 6, APRICOT, { halo: 0, cone: 0 });
      c.breaks('potplant', 19.2, 3.6);
      if (tenants.includes('pim')) c.put('loft', 18.4, 5, { yaw: -Math.PI / 2, solid: false, scale: 0.6 });
      for (const [id, [u, v, yaw]] of Object.entries(HOMES)) if (tenants.includes(id)) p.homes.push({ id, x: c.x(u), z: c.z(v), yaw });
    },
  };
  return [{ tpl, beat: 'start' }];
};
