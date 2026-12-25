/** Residential: stairwells, courtyards and drying decks of a block where somebody has put a lamp by every door. */
import type { Rng } from '../core/rng';
import { APRICOT, TUBE, type LinkSpec, type Step, type Tpl } from './plan';

const UP: LinkSpec = { len: 6, rise: 3, kind: 'stairs' };

const yard: Tpl = {
  id: 'yard', w: 12, d: 10, in: 4, out: 6, link: UP, west: 'wall', east: 'drop', floor: 'slab',
  dress(c) {
    c.put('mat', 6, 1.6, { solid: false });
    c.put('lamppost', 2.4, 4.2);
    c.put('bench', 2.2, 6.2, { yaw: Math.PI / 2 });
    c.cover('planter', 9, 1);
    c.north('letterboxes', 3);
    c.put('pram', 10.6, 8.6, { yaw: 0.5 });
    c.west('doorway', 2.6);
    c.put('chalk', 7.6, 5.4, { solid: false, yaw: 0.12 });
    c.breaks('crate', 9.4, 4.4);
    c.breaks('potplant', 10.6, 5.4);
    c.breaks('chair', 4.2, 7.4);
  },
};
const drying: Tpl = {
  id: 'drying', name: 'The drying yard', w: 13, d: 11, in: 4, out: 5, link: UP, west: 'drop', east: 'wall', floor: 'slab', side: 4,
  dress(c) {
    c.live('line', 3, 6.5, { y: 2.05, len: 5, pick: 1, yaw: 0 });
    c.put('line5', 3, 6.5);
    c.put('line4', 10.6, 8.6);
    c.put('rug', 3, 3, { solid: false });
    c.lamp(6.5, 5.5, 3.2, 8, APRICOT, { cone: 0, halo: 0 });
    c.put('lamppost', 11.6, 2);
    c.put('stool', 1.4, 4);
    c.breaks('milk', 1.2, 9.6);
    c.breaks('chair', 11.8, 10);
  },
};
const play: Tpl = {
  id: 'play', name: 'The playground', w: 14, d: 12, in: 5, out: 4, link: UP, west: 'drop', east: 'wall', floor: 'asphalt', side: 7,
  dress(c) {
    c.rug('play', 1, 3, 5, 6);
    c.rug('grass', 9, 1, 4, 5);
    c.cover('rocket', 2, 6);
    c.put('sandbox', 11, 3.4, { solid: false });
    c.put('swing', 11, 10, { yaw: 0 });
    c.put('bench', 2, 1.8, { yaw: 0 });
    c.put('lamppost', 8.6, 7.4);
    c.breaks('potplant', 12.8, 1.2);
    c.breaks('crate', 1, 10.8);
  },
};
const square: Tpl = {
  id: 'square', name: 'The square', w: 14, d: 12, in: 3, out: 7, link: UP, west: 'wall', east: 'wall', floor: 'slab', side: 3,
  dress(c) {
    c.cover('kiosk', 10, 8);
    c.put('mat', 11.5, 6.8, { solid: false });
    c.put('table', 8.2, 7.4);
    c.put('stool', 7.2, 7.1);
    c.put('stool', 8.6, 6.3);
    c.cover('planter3', 1, 7);
    c.put('lamppost', 5.4, 9.4);
    c.put('bench', 2.6, 5.4, { yaw: Math.PI });
    c.west('board', 3.4);
    c.breaks('postbox', 12.8, 6.8);
    c.breaks('milk', 9.4, 10.8);
  },
};
const hall: Tpl = {
  id: 'hall', name: 'The entrance hall', w: 11, d: 10, in: 1, out: 6, link: UP, west: 'wall', east: 'wall', inside: true, floor: 'lino', side: 3,
  dress(c) {
    c.put('runner', 3, 3, { solid: false });
    c.north('letterboxes', 3.4);
    c.north('badtube', 3.4, { y: 2.5 });
    c.west('radiator', 6);
    c.put('bike', 1.2, 7.6, { yaw: Math.PI / 2 });
    c.cover('pillar', 5, 5);
    c.lamp(8, 4, 2.7, 7, TUBE, { halo: 0.7, cone: 0.3 });
    c.breaks('easel', 9.8, 8.6);
    c.breaks('postbox', 9.9, 1);
  },
};
const passage: Tpl = {
  id: 'passage', name: 'The long passage', w: 8, d: 14, in: 2, out: 2, link: UP, west: 'wall', east: 'wall', inside: true, floor: 'lino', side: 6,
  dress(c) {
    c.put('runner', 4, 3.5, { solid: false });
    c.put('runner', 4, 10, { solid: false });
    c.lamp(4, 3.5, 2.7, 6, TUBE, { halo: 0.7, cone: 0.3 });
    c.lamp(4, 11, 2.7, 6, TUBE, { halo: 0.7, cone: 0.3, flicker: 0.7 });
    c.put('armchair', 1.1, 6.4, { yaw: Math.PI / 2 });
    c.put('pram', 7, 4.4, { yaw: -0.6 });
    c.west('chutehatch', 9);
    c.breaks('potplant', 0.9, 8);
    c.breaks('chair', 7, 11.6);
  },
};
const gallery: Tpl = {
  id: 'gallery', name: 'The gallery', w: 14, d: 9, in: 1, out: 9, link: UP, west: 'wall', east: 'drop', floor: 'floor', side: 3,
  dress(c) {
    c.cover('planter', 6, 4);
    c.put('stool', 12.6, 6.4);
    c.north('radiator', 7);
    c.put('lamppost', 7.6, 7.4);
    c.breaks('milk', 12.8, 1.2);
    c.breaks('telly', 11.6, 7.8);
  },
};
const gallery2: Tpl = {
  id: 'gallery2', name: 'The far gallery', w: 14, d: 10, in: 8, out: 2, link: UP, west: 'drop', east: 'wall', floor: 'slab', side: 3,
  bands: [{ v: 5, len: 2, h: 0.75 }],
  dress(c) {
    c.cover('planter', 3, 2);
    c.put('lamppost', 12.8, 4);
    c.cover('binstore', 11, 8);
    c.put('line4', 9, 8.4);
    c.breaks('crate', 1, 1.2);
    c.breaks('crate', 1.8, 0.9);
    c.breaks('easel', 1, 8.6);
  },
};
const overlook: Tpl = {
  id: 'overlook', w: 10, d: 8, in: 3, out: 3, link: { len: 5, rise: -2, kind: 'stairs' }, west: 'drop', east: 'drop', north: 'rail', floor: 'slab',
  dress(c) {
    c.put('bench', 1.6, 6.4, { yaw: Math.PI });
    c.put('lamppost', 8.8, 6.6);
    c.put('pots', 8.6, 2);
    c.breaks('potplant', 0.9, 2);
    c.breaks('milk', 9, 4);
  },
};
/** The courtyard you could see from above: a mosaic over the way out and planters to dodge round. */
const court: Tpl = {
  id: 'court', w: 18, d: 16, in: 7, out: 7, link: UP, west: 'wall', east: 'wall', floor: 'slab',
  dress(c) {
    c.rug('play', 5, 4, 8, 8);
    c.north('mosaic', 3.5);
    c.cover('planter3', 1, 4);
    c.cover('planter3', 14, 4);
    c.cover('column', 3, 11);
    c.cover('column', 14, 11);
    c.cover('carpetframe', 14, 8);
    c.put('lamppost', 1.2, 9);
    c.put('lamppost', 16.8, 2);
    c.put('lamppost', 16.6, 14.4);
    c.north('letterboxes', 14);
    c.lamp(9, 8, 4, 9, APRICOT, { halo: 0, cone: 0 });
    c.breaks('chair', 1.2, 1.2);
    c.breaks('crate', 16.8, 9.8);
  },
};
const kitchen: Tpl = {
  id: 'kitchen', w: 10, d: 8, in: 1, out: 5, link: UP, west: 'wall', east: 'wall', inside: true, floor: 'kitchen', side: 4,
  dress(c) {
    c.north('kitchen', 2.7);
    c.put('rug', 5, 3, { solid: false });
    c.put('table', 7.8, 3);
    c.put('stool', 6.8, 2.4);
    c.put('armchair', 8.8, 1.9, { yaw: -Math.PI / 2 });
    c.lamp(5, 3.4, 2.4, 8, APRICOT, { halo: 1, cone: 0.4 });
    c.use('soup', 4.8, 5.6, { label: 'Eat', r: 0.5, h: 1.2 });
    c.breaks('telly', 9.2, 3.2);
    c.breaks('potplant', 0.9, 5);
  },
};
/** Three lift doors, three levers. Each lever lets somebody else in as well. */
const lobby: Tpl = {
  id: 'lobby', w: 16, d: 13, in: 6, out: 6, link: UP, west: 'wall', east: 'wall', inside: true, floor: 'parquet',
  dress(c) {
    c.north('liftdoor', 2.6);
    c.north('liftdoor', 12.6);
    c.put('runner', 8, 5, { solid: false });
    c.cover('pillar', 4, 5);
    c.cover('pillar', 11, 5);
    c.pull('lever', 1.8, 9.4);
    c.pull('lever', 14.2, 9.4);
    c.pull('lever', 14, 2.4);
    c.live('levers', 8, 6);
    c.lamp(4, 9.5, 2.8, 6, TUBE, { halo: 0.8, cone: 0.3 });
    c.lamp(12, 9.5, 2.8, 6, TUBE, { halo: 0.8, cone: 0.3 });
    c.lamp(8, 5, 2.8, 7, APRICOT, { halo: 0.9, cone: 0.4 });
    c.put('armchair', 1.4, 5.4, { yaw: Math.PI / 2 });
    c.breaks('easel', 1.2, 1.2);
    c.breaks('postbox', 9.8, 11.8);
  },
};
const stair: Tpl = {
  id: 'stair', name: 'The back stairs', w: 12, d: 11, in: 7, out: 2, link: UP, west: 'wall', east: 'drop', floor: 'floor', side: 4,
  bands: [{ v: 5, len: 2, h: 0.75 }],
  dress(c) {
    c.cover('binstore', 1, 2);
    c.put('lamppost', 5.4, 3.4);
    c.put('bench', 9.6, 9.4, { yaw: 0 });
    c.put('bike', 1.4, 8.6, { yaw: Math.PI / 2 });
    c.breaks('milk', 10.8, 6);
    c.breaks('crate', 4, 1.2);
  },
};
const terrace: Tpl = {
  id: 'terrace', w: 12, d: 9, in: 2, out: 5, link: UP, west: 'drop', east: 'drop', floor: 'slab',
  dress(c) {
    c.rug('grass', 0, 6, 4, 3);
    c.cover('planter3', 1, 7);
    c.put('bench', 10.4, 4.4, { yaw: -Math.PI / 2 });
    c.put('table', 9.4, 2);
    c.put('lamppost', 10.8, 7.6);
    c.use('soup', 3, 5, { label: 'Eat', r: 0.5, h: 1.2 });
    c.put('stool', 1.6, 4.4);
    c.breaks('potplant', 11, 1);
    c.breaks('potplant', 0.9, 2.2);
    c.breaks('chair', 9, 7.8);
  },
};
/** Reception. The Concierge has been here since the building opened. */
const boss1: Tpl = {
  id: 'reception', w: 20, d: 18, in: 8, out: 8, link: UP, west: 'wall', east: 'wall', inside: true, floor: 'parquet',
  dress(c) {
    c.rug('rug', 6, 5, 8, 8);
    c.cover('desk', 1, 14);
    c.north('keyrack', 3.6, { y: 1.2 });
    c.north('letterboxes', 16);
    for (const [u, v] of [[3, 4], [16, 4], [3, 10], [16, 10]]) c.cover('column', u, v);
    c.put('armchair', 1.3, 7.6, { yaw: Math.PI / 2 });
    c.put('armchair', 18.7, 7.6, { yaw: -Math.PI / 2 });
    c.cover('planter', 17, 1);
    c.cover('planter', 1, 1);
    for (const [u, v] of [[5, 5], [15, 5], [5, 12], [15, 12]]) c.lamp(u, v, 3, 8, APRICOT, { halo: 1, cone: 0.35 });
    c.use('lift', 10, 16.9, { r: 0.9, h: 2.6 });
    c.breaks('easel', 18.6, 12);
    c.breaks('postbox', 1.2, 12.6);
    c.breaks('chair', 18.6, 14.6);
  },
};

/** Side rooms: you come in from the west. */
const flat: Tpl = {
  id: 'flat', w: 8, d: 7, in: 0, out: 0, link: { len: 4, rise: 0, kind: 'door' }, west: 'wall', east: 'wall', inside: true, floor: 'parquet',
  dress(c) {
    c.put('rug', 4.4, 3.4, { solid: false });
    c.put('armchair', 6.6, 2, { yaw: -0.8 });
    c.north('shelf', 3);
    c.lamp(4.4, 3.4, 2.5, 7, APRICOT, { halo: 1, cone: 0.35 });
    c.spot = [6, 5.4];
    c.breaks('telly', 7, 3.8);
    c.breaks('potplant', 2.6, 0.9);
  },
};
const stuck: Tpl = {
  id: 'stuck', w: 9, d: 8, in: 0, out: 0, link: { len: 5, rise: 0, kind: 'door' }, west: 'wall', east: 'wall', inside: true, floor: 'lino',
  dress(c) {
    c.north('liftdoor', 2.8);
    c.use('tenant', 6, 6.6, { label: 'Help', tag: 'zora', r: 0.6, h: 1.6 });
    c.lamp(6, 5.6, 2.2, 6.5, APRICOT, { halo: 0.6, cone: 0.4 });
    c.put('runner', 5, 3.4, { solid: false });
    c.breaks('parcel', 7.8, 3);
    c.breaks('parcel', 7.6, 1.4);
    c.breaks('parcel', 3.4, 1);
  },
};
const cupboard: Tpl = {
  id: 'cupboard', w: 5, d: 5, in: 0, out: 0, link: { len: 2, rise: 0, kind: 'door' }, west: 'wall', east: 'wall', inside: true, floor: 'kitchen',
  dress(c) {
    c.spot = [3.4, 3.4];
    c.lamp(2.6, 2.6, 2.2, 5, APRICOT, { halo: 0.8, cone: 0 });
    c.breaks('milk', 4.2, 1);
    c.breaks('telly', 4.2, 2.2);
  },
};

export function floor1(r: Rng, tenants: readonly string[]): Step[] {
  const fights = r.shuffle([drying, play, square, hall, passage]);
  const late = r.shuffle([gallery, gallery2, stair]);
  const s: Step[] = [
    { tpl: yard, beat: 'start', label: 'Out of the lift' },
    { tpl: fights[0], beat: 'fight', enc: { kind: 'patrol', budget: 3 }, clutter: 1 },
    { tpl: fights[1], beat: 'loot', enc: { kind: 'patrol', budget: 6 }, feature: 'chest', clutter: 1 },
    { tpl: fights[2], beat: 'fight', enc: { kind: 'patrol', budget: 8 }, clutter: 1 },
    { tpl: fights[3], beat: 'fight', enc: { kind: 'patrol', budget: 7 }, clutter: 1 },
    { tpl: overlook, beat: 'walk', label: 'The courtyard below' },
    { tpl: court, beat: 'arena', label: 'The courtyard', enc: { kind: 'arena', budget: 26, waves: 3, r: 5.5 }, gates: true, clutter: 1 },
    { tpl: kitchen, beat: 'rest', label: 'Somebody’s kitchen', side: { tpl: cupboard, beat: 'secret', feature: 'chest', hatch: true } },
    { tpl: lobby, beat: 'setpiece', label: 'The lift lobby', enc: { kind: 'ambush', budget: 7, r: 5 }, lock: true, clutter: 1 },
    { tpl: fights[4], beat: 'fight', enc: { kind: 'patrol', budget: 8 }, clutter: 1 },
    { tpl: late[0], beat: 'fight', enc: { kind: 'guard', budget: 11, promoted: true }, feature: 'bigchest', clutter: 1 },
    { tpl: late[1], beat: 'fight', enc: { kind: 'horde', budget: 12, waves: 2, r: 6 }, clutter: 1 },
    { tpl: late[2], beat: 'fight', enc: { kind: 'horde', budget: 12, waves: 2, r: 6 }, clutter: 1 },
    { tpl: terrace, beat: 'walk', label: 'A long look down' },
    { tpl: boss1, beat: 'boss', label: 'Reception', enc: { kind: 'boss', budget: 0, boss: 'concierge' }, gates: true },
  ];
  // the fork: a flat with the door open. Further on, a lift that never arrived.
  s[4].side = { tpl: flat, beat: 'loot', label: 'Door left open', feature: 'chest', enc: { kind: 'ambush', budget: 7 } };
  s[9].side = tenants.includes('zora')
    ? { tpl: flat, beat: 'loot', label: 'Nobody home', feature: 'chest', enc: { kind: 'ambush', budget: 7 } }
    : { tpl: stuck, beat: 'secret', label: 'Someone is knocking', enc: { kind: 'patrol', budget: 5 } };
  return s;
}
