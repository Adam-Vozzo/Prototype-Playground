/** Heating: boiler rows, coal, pipe runs and ash, lit by whatever is burning. */
import type { Rng } from '../core/rng';
import { APRICOT, type LinkSpec, type Step, type Tpl } from './plan';

const UP: LinkSpec = { len: 6, rise: 3, kind: 'stairs' };
const FIRE = 0xff8a40;

const dock: Tpl = {
  id: 'dock', w: 12, d: 10, in: 4, out: 5, link: UP, west: 'drop', east: 'wall', floor: 'concrete',
  dress(c) {
    c.cover('skip', 1, 1);
    c.put('sacks', 10.6, 2);
    c.north('gauges', 2.4);
    c.north('pressuredoor', 10.4);
    c.put('coalheap', 2.2, 6.4);
    c.lamp(6, 5, 3, 8, APRICOT, { halo: 0.9, cone: 0.35 });
    c.live('puff', 10.8, 8.8, { y: 1.6, every: 1.8 });
    c.breaks('drum', 9.6, 4.6);
    c.breaks('sack', 10.9, 5.2);
    c.breaks('lagroll', 4, 7.6);
  },
};
const row: Tpl = {
  id: 'row', name: 'Boiler row', w: 14, d: 11, in: 1, out: 8, link: UP, west: 'wall', east: 'wall', floor: 'brick', side: 4,
  dress(c) {
    c.cover('boiler', 1, 8);
    c.cover('boiler', 5, 8);
    c.put('coalheap', 6.4, 5.6);
    c.lamp(10, 5, 3, 8, APRICOT, { halo: 0.9, cone: 0.35 });
    c.live('puff', 4.6, 9.6, { y: 2, every: 1.4 });
    c.live('fan', 12.4, 11.02, { y: 1.6, v: 5 });
    c.breaks('toolbox', 12.8, 2.2);
    c.breaks('lagroll', 6.4, 1);
  },
};
const pipebridge: Tpl = {
  id: 'pipebridge', name: 'The pipe bridge', w: 9, d: 14, in: 2, out: 3, link: UP, west: 'drop', east: 'drop', floor: 'floor', side: 6,
  dress(c) {
    c.cover('manifold', 0, 6);
    c.put('firegrate', 6.6, 4, { solid: false });
    c.put('firegrate', 2.4, 10.6, { solid: false });
    c.live('puff', 1.5, 6.5, { y: 1.4, every: 1.1 });
    c.lamp(4.5, 7, 3, 8, APRICOT, { halo: 0.9, cone: 0.35 });
    c.breaks('drum', 7.8, 11.8);
    c.breaks('gaugebox', 1, 3.2);
  },
};
const valves: Tpl = {
  id: 'valves', name: 'The valve room', w: 13, d: 11, in: 7, out: 2, link: UP, west: 'wall', east: 'drop', floor: 'floor', side: 3,
  dress(c) {
    c.cover('manifold', 5, 5);
    c.north('gauges', 8.6);
    c.cover('tank', 10, 8);
    c.put('ladder', 0.5, 5, { yaw: Math.PI / 2 });
    c.lamp(6, 3, 3, 7, APRICOT, { halo: 0.9, cone: 0.35 });
    c.live('puff', 6.5, 5.5, { y: 1.5, every: 1.2 });
    c.breaks('gaugebox', 1, 1.4);
    c.breaks('toolbox', 3, 6.4);
  },
};
const coalstore: Tpl = {
  id: 'coalstore', name: 'The coal store', w: 13, d: 12, in: 3, out: 5, link: UP, west: 'drop', east: 'wall', floor: 'ash', side: 5,
  dress(c) {
    c.cover('coalbig', 9, 9);
    c.put('coalheap', 1.6, 9.6);
    c.put('coalheap', 9.4, 4);
    c.cover('skip', 1, 5);
    c.north('conveyor', 2.7, { y: 0 });
    c.put('sacks', 11.8, 2);
    c.lamp(6, 6, 3, 8, APRICOT, { halo: 0.9, cone: 0.35 });
    c.breaks('sack', 11.6, 6.8);
    c.breaks('sack', 12, 7.9);
  },
};
const fans: Tpl = {
  id: 'fans', name: 'The fans', w: 14, d: 10, in: 9, out: 2, link: UP, west: 'wall', east: 'wall', floor: 'floor', side: 4,
  bands: [{ v: 5, len: 2, h: 0.75 }],
  dress(c) {
    c.live('fan', 8, 10.02, { y: 1.5, v: 6 });
    c.live('fan', 10.8, 10.02, { y: 1.5, v: -5 });
    c.p.mounts.get(c.q)!.push({ x0: Math.min(c.x(6.6), c.x(12.2)), x1: Math.max(c.x(6.6), c.x(12.2)) });
    c.lamp(8, 8.6, 1.4, 6, FIRE, { halo: 0, cone: 0 });
    c.cover('brickpier', 5, 3);
    c.cover('brickpier', 11, 3);
    c.put('firegrate', 3, 2.6, { solid: false });
    c.breaks('drum', 13, 8.8);
    c.breaks('toolbox', 1, 1);
  },
};
const tanks: Tpl = {
  id: 'tanks', name: 'The tanks', w: 13, d: 11, in: 2, out: 7, link: UP, west: 'drop', east: 'wall', floor: 'concrete', side: 3,
  dress(c) {
    c.cover('tank', 2, 7);
    c.cover('tank', 7, 4);
    c.cover('boilerling', 11, 9);
    c.put('ladder', 12.5, 6, { yaw: -Math.PI / 2 });
    c.lamp(5, 5, 3, 7, APRICOT, { halo: 0.9, cone: 0.35 });
    c.live('puff', 8, 5, { y: 1.8, every: 2 });
    c.breaks('drum', 5, 9.8);
    c.breaks('drum', 5.9, 10);
  },
};
const lockers: Tpl = {
  id: 'lockers', name: 'The lockers', w: 11, d: 10, in: 5, out: 1, link: UP, west: 'wall', east: 'wall', floor: 'mess', side: 4,
  dress(c) {
    c.north('lockers', 7);
    c.north('lockers', 9.4);
    c.put('bench', 7.4, 6.6);
    c.west('buckets', 6.4);
    c.lamp(6, 4, 2.7, 7, APRICOT, { halo: 0.9, cone: 0.35 });
    c.lamp(8, 8.6, 2.2, 5, APRICOT, { halo: 0.5, cone: 0 });
    c.breaks('toolbox', 10, 5.2);
    c.breaks('lagroll', 1.2, 1.4);
  },
};
const gantry: Tpl = {
  id: 'gantry', w: 10, d: 8, in: 3, out: 3, link: { len: 5, rise: -2, kind: 'stairs' }, west: 'drop', east: 'drop', north: 'rail', floor: 'floor',
  dress(c) {
    c.cover('manifold', 0, 5);
    c.put('firegrate', 8, 4.6, { solid: false });
    c.lamp(5, 4, 3, 7, APRICOT, { halo: 0.9, cone: 0.35 });
    c.breaks('gaugebox', 9, 6.6);
    c.breaks('sack', 0.9, 2);
  },
};
/** The ash floor: four grates glowing under your feet and two boilers watching. */
const ashfloor: Tpl = {
  id: 'ashfloor', w: 18, d: 16, in: 7, out: 7, link: UP, west: 'wall', east: 'wall', floor: 'ash',
  dress(c) {
    for (const [u, v] of [[5, 5], [13, 5], [5, 11], [13, 11]]) c.put('firegrate', u, v, { solid: false });
    c.cover('boiler', 1, 13);
    c.cover('boiler', 14, 13);
    c.cover('brickpier', 3, 7);
    c.cover('brickpier', 14, 7);
    c.put('coalheap', 1.4, 3);
    c.cover('skip', 15, 2);
    c.lamp(9, 8, 4, 9, 0xffa050, { halo: 0, cone: 0 });
    c.live('puff', 2.5, 14.4, { y: 2, every: 1.4 });
    c.live('puff', 15.5, 14.4, { y: 2, every: 1.6 });
    c.breaks('sack', 1.2, 10.4);
    c.breaks('drum', 16.9, 10);
  },
};
const tearoom: Tpl = {
  id: 'tearoom', w: 10, d: 8, in: 5, out: 1, link: UP, west: 'wall', east: 'wall', floor: 'mess', side: 4,
  dress(c) {
    c.north('teacorner', 6.6);
    c.put('table', 2.4, 3.2);
    c.put('stool', 1.4, 2.6);
    c.put('stool', 3.2, 2.5);
    c.put('armchair', 8.8, 1.8, { yaw: -Math.PI / 2 });
    c.west('lockers', 5.4);
    c.use('soup', 4.4, 5.4, { label: 'Eat', r: 0.5, h: 1.2 });
    c.lamp(4, 3.4, 2.4, 8, APRICOT, { halo: 1, cone: 0.4 });
    c.breaks('toolbox', 9.1, 3.2);
    c.breaks('lagroll', 0.9, 1);
  },
};
/** Three valves, three lanes of steam. The way up opens when the last one shuts. */
const steamhall: Tpl = {
  id: 'steamhall', w: 16, d: 15, in: 6, out: 6, link: UP, west: 'wall', east: 'wall', floor: 'floor',
  dress(c) {
    const right = Math.PI / 2;
    c.live('steam', 0.5, 4.5, { yaw: right, len: 15, width: 1.8, every: 4.4, phase: 0, valve: 0 });
    c.live('steam', 15.5, 8, { yaw: -right, len: 15, width: 1.8, every: 4.4, phase: 0.33, valve: 1 });
    c.live('steam', 0.5, 11.5, { yaw: right, len: 15, width: 1.8, every: 4.4, phase: 0.66, valve: 2 });
    for (const v of [4.5, 8, 11.5]) for (const u of [3, 8, 13]) c.put('drainstrip', u, v, { solid: false });
    c.pull('valve', 14, 6.2, 0, 'Close');
    c.pull('valve', 2, 9.8, 1, 'Close');
    c.pull('valve', 13.8, 13.2, 2, 'Close');
    c.live('valves', 8, 7);
    c.north('gauges', 2.6);
    c.cover('manifold', 1, 1);
    c.cover('tank', 13, 1);
    c.lamp(8, 6.2, 3, 8, APRICOT, { halo: 0.9, cone: 0.35 });
    c.lamp(4, 13, 3, 6, APRICOT, { halo: 0.9, cone: 0.35 });
    c.breaks('drum', 12, 1.4);
    c.breaks('toolbox', 1.2, 13.6);
  },
};
const catwalk: Tpl = {
  id: 'catwalk', w: 12, d: 9, in: 3, out: 4, link: UP, west: 'drop', east: 'drop', floor: 'floor',
  dress(c) {
    c.cover('boilerling', 9, 6);
    c.cover('manifold', 0, 2);
    c.put('firegrate', 9.6, 3, { solid: false });
    c.use('soup', 2.4, 6, { label: 'Eat', r: 0.5, h: 1.2 });
    c.put('stool', 1.2, 5.4);
    c.lamp(6, 4.4, 3, 7, APRICOT, { halo: 0.9, cone: 0.35 });
    c.breaks('sack', 11, 1.2);
    c.breaks('gaugebox', 0.9, 7.8);
    c.breaks('lagroll', 8.2, 7.8);
  },
};
/** The boiler house. Mind the big one. */
const boss2: Tpl = {
  id: 'boilerhouse', w: 20, d: 18, in: 8, out: 8, link: UP, west: 'wall', east: 'wall', floor: 'ash',
  dress(c) {
    c.rug('floor', 5, 4, 10, 10);
    for (const [u, v] of [[6, 5], [14, 5], [6, 13], [14, 13]]) c.put('firegrate', u, v, { solid: false });
    c.cover('boiler', 1, 15);
    c.cover('boiler', 5, 15);
    c.cover('boiler', 16, 15);
    for (const [u, v] of [[2, 5], [17, 5], [2, 11], [17, 11]]) c.cover('brickpier', u, v);
    c.cover('coalbig', 1, 1);
    c.cover('tank', 17, 1);
    c.lamp(10, 9, 4, 9, 0xffa050, { halo: 0, cone: 0 });
    c.live('puff', 2.5, 16.4, { y: 2, every: 1.3 });
    c.live('puff', 17.5, 16.4, { y: 2, every: 1.5 });
    c.use('lift', 10, 16.9, { r: 0.9, h: 2.6 });
    c.breaks('drum', 18.8, 8.6);
    c.breaks('sack', 1.2, 8.4);
    c.breaks('sack', 1.3, 9.5);
  },
};
const store: Tpl = {
  id: 'store', w: 8, d: 7, in: 0, out: 0, link: { len: 4, rise: 0, kind: 'door' }, west: 'wall', east: 'wall', floor: 'concrete',
  dress(c) {
    c.north('ladder', 2.6);
    c.put('sacks', 6.8, 1.4);
    c.lamp(4.4, 3.4, 2.5, 7, APRICOT, { halo: 1, cone: 0.35 });
    c.spot = [5.4, 5.4];
    c.breaks('drum', 7, 3.6);
    c.breaks('toolbox', 2.8, 1);
  },
};
const control: Tpl = {
  id: 'control', w: 9, d: 8, in: 0, out: 0, link: { len: 5, rise: 0, kind: 'door' }, west: 'wall', east: 'wall', floor: 'mess',
  dress(c) {
    c.north('gauges', 3);
    c.use('tenant', 6, 6.5, { label: 'Help', tag: 'anton', r: 0.7, h: 1.6 });
    c.lamp(6, 5.4, 2.4, 6.5, APRICOT, { halo: 0.6, cone: 0.4 });
    c.live('puff', 5, 6.6, { y: 1.6, every: 0.7, power: 0.3 });
    c.breaks('gaugebox', 7.8, 2.6);
    c.breaks('toolbox', 7.6, 1.2);
    c.breaks('lagroll', 3.2, 1);
  },
};
const niche: Tpl = {
  id: 'niche', w: 5, d: 5, in: 0, out: 0, link: { len: 2, rise: 0, kind: 'door' }, west: 'wall', east: 'wall', floor: 'brick',
  dress(c) {
    c.spot = [3.4, 3.4];
    c.lamp(2.6, 2.6, 2.2, 5, APRICOT, { halo: 0.8, cone: 0 });
    c.breaks('sack', 4.2, 1);
    c.breaks('gaugebox', 4.2, 2.2);
  },
};

export function floor2(r: Rng, tenants: readonly string[]): Step[] {
  const f = r.shuffle([row, pipebridge, valves, coalstore, lockers]);
  const late = r.shuffle([fans, tanks]);
  const s: Step[] = [
    { tpl: dock, beat: 'start', label: 'The coal dock' },
    { tpl: f[0], beat: 'fight', enc: { kind: 'patrol', budget: 4 }, clutter: 1 },
    { tpl: f[1], beat: 'loot', enc: { kind: 'patrol', budget: 7 }, feature: 'chest', clutter: 1 },
    { tpl: f[2], beat: 'fight', enc: { kind: 'patrol', budget: 8 }, clutter: 1, side: { tpl: store, beat: 'loot', label: 'The stores', feature: 'chest', enc: { kind: 'ambush', budget: 7 } } },
    { tpl: gantry, beat: 'walk', label: 'Above the ash floor' },
    { tpl: ashfloor, beat: 'arena', label: 'The ash floor', enc: { kind: 'arena', budget: 26, waves: 3, r: 5.5 }, gates: true, clutter: 1 },
    { tpl: tearoom, beat: 'rest', label: 'The tea room', side: { tpl: niche, beat: 'secret', feature: 'chest', hatch: true } },
    { tpl: f[3], beat: 'fight', enc: { kind: 'patrol', budget: 8 }, clutter: 1 },
    { tpl: steamhall, beat: 'setpiece', label: 'Three valves', enc: { kind: 'ambush', budget: 8, r: 5 }, lock: true, clutter: 1 },
    { tpl: f[4], beat: 'fight', enc: { kind: 'guard', budget: 11, promoted: true }, feature: 'bigchest', clutter: 1 },
    { tpl: late[0], beat: 'fight', enc: { kind: 'horde', budget: 13, waves: 2, r: 6 }, clutter: 1 },
    { tpl: late[1], beat: 'fight', enc: { kind: 'horde', budget: 13, waves: 2, r: 6 }, clutter: 1 },
    { tpl: catwalk, beat: 'walk', label: 'Warm air, long drop' },
    { tpl: boss2, beat: 'boss', label: 'The boiler house', enc: { kind: 'boss', budget: 0, boss: 'boiler' }, gates: true },
  ];
  s[7].side = tenants.includes('anton')
    ? { tpl: store, beat: 'loot', label: 'More stores', feature: 'chest', enc: { kind: 'ambush', budget: 7 } }
    : { tpl: control, beat: 'secret', label: 'Tapping on the pipes', enc: { kind: 'patrol', budget: 5 } };
  return s;
}
