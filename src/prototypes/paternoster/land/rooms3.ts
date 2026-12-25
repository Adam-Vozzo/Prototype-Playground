/** The roofs: snow, aerials, other people's skylights and a great deal of wind. */
import type { Rng } from '../core/rng';
import { APRICOT, type LinkSpec, type Step, type Tpl } from './plan';

const UP: LinkSpec = { len: 6, rise: 3, kind: 'stairs' };
const SPAN: LinkSpec = { len: 6, rise: 1, kind: 'bridge' };

const hatchtop: Tpl = {
  id: 'hatchtop', w: 12, d: 10, in: 4, out: 6, link: UP, west: 'drop', east: 'drop', floor: 'snow',
  dress(c) {
    c.cover('roofdoor', 1, 7);
    c.put('duckboard', 6, 2.4, { solid: false });
    c.put('duckboard', 7, 5.2, { solid: false });
    c.put('deckchair', 9.6, 6.8, { yaw: -0.5 });
    c.put('snowman', 10.6, 8);
    c.put('beacon', 11.2, 1);
    c.put('aerial', 1.2, 2, { solid: false });
    c.breaks('snowcrate', 9.6, 3.4);
    c.breaks('snowcrate', 10.6, 4);
    c.breaks('birdcage', 4.4, 7);
  },
};
const lights: Tpl = {
  id: 'lights', name: 'The skylights', w: 14, d: 11, in: 2, out: 8, link: UP, west: 'drop', east: 'wall', floor: 'snow', side: 4,
  dress(c) {
    c.cover('skylight3', 7, 6);
    c.cover('skylight2', 1, 7);
    c.cover('skylight2', 10, 1);
    c.put('mast', 5.4, 9.6);
    c.put('drift', 12.6, 9.8, { solid: false });
    c.breaks('slates', 6, 1.2);
    c.breaks('snowcrate', 13, 5.8);
  },
};
const aerials: Tpl = {
  id: 'aerials', name: 'The aerials', w: 13, d: 12, in: 6, out: 2, link: UP, west: 'drop', east: 'drop', floor: 'gravel', side: 6,
  dress(c) {
    c.put('mast', 2, 4);
    c.put('mastred', 10.6, 9.6);
    c.put('mast', 7.4, 7.4);
    c.put('mast', 11.4, 3.6);
    c.cover('dishbig', 9, 5);
    c.cover('duct', 1, 7);
    c.put('drift', 11.4, 1.2, { solid: false });
    c.breaks('snowcrate', 0.9, 1.2);
    c.breaks('slates', 7.6, 10.8);
  },
};
const lofts: Tpl = {
  id: 'lofts', name: 'The pigeon lofts', w: 13, d: 11, in: 3, out: 7, link: UP, west: 'wall', east: 'drop', floor: 'deck', side: 3,
  dress(c) {
    c.cover('loft', 1, 8);
    c.put('stool', 5, 7.6);
    c.put('line5r', 9.4, 6.4);
    c.put('cowl', 12, 9.8);
    c.put('drift', 11.4, 2, { solid: false });
    c.lamp(8, 4, 2.8, 6.5, APRICOT, { halo: 0.8, cone: 0.3 });
    c.breaks('birdcage', 4.9, 9.8);
    c.breaks('birdcage', 5.7, 10.2);
    c.breaks('snowcrate', 1, 1.4);
  },
};
const chimneys: Tpl = {
  id: 'chimneys', name: 'The chimneys', w: 14, d: 10, in: 9, out: 1, link: UP, west: 'drop', east: 'wall', floor: 'snow', side: 3,
  bands: [{ v: 5, len: 2, h: 0.75 }],
  dress(c) {
    c.cover('chimneys', 5, 3);
    c.cover('chimneys', 9, 8);
    c.cover('chimney', 1, 3);
    c.live('puff', 6.5, 3.5, { y: 2.6, every: 1.6 });
    c.live('puff', 10.5, 8.5, { y: 2.6, every: 1.8 });
    c.put('cowl', 13, 3.6);
    c.lamp(7, 7.4, 2.6, 6.5, APRICOT, { halo: 0, cone: 0 });
    c.breaks('slates', 7.4, 9);
    c.breaks('slates', 1, 1.2);
  },
};
const tank: Tpl = {
  id: 'tank', name: 'The water tank', w: 12, d: 11, in: 2, out: 6, link: SPAN, west: 'drop', east: 'drop', north: 'rail', floor: 'snow', side: 4,
  dress(c) {
    c.cover('watertank', 8, 6);
    c.cover('skylight2', 2, 7);
    c.put('mastred', 11, 10);
    c.put('duckboard', 5, 4.4, { solid: false });
    c.put('drift', 10.8, 1.4, { solid: false });
    c.breaks('snowcrate', 1, 5);
    c.breaks('slates', 7, 1);
  },
};
const plant: Tpl = {
  id: 'plant', name: 'The plant roof', w: 13, d: 11, in: 7, out: 3, link: UP, west: 'wall', east: 'drop', floor: 'slab', side: 4,
  dress(c) {
    c.cover('duct', 1, 4);
    c.cover('duct', 8, 8);
    c.cover('duct', 9, 3, { turn: false });
    c.put('cowl', 5.2, 5.4);
    c.live('fan', 9.4, 11.02, { y: 1.5, v: 4 });
    c.p.mounts.get(c.q)!.push({ x0: Math.min(c.x(8), c.x(11)), x1: Math.max(c.x(8), c.x(11)) });
    c.lamp(5, 8, 2.8, 7, APRICOT, { halo: 0.8, cone: 0.3 });
    c.breaks('snowcrate', 12, 6);
    c.breaks('slates', 1.2, 9.6);
  },
};
const ledge: Tpl = {
  id: 'ledge', w: 10, d: 8, in: 3, out: 3, link: { len: 5, rise: -2, kind: 'stairs' }, west: 'drop', east: 'drop', north: 'rail', floor: 'snow',
  dress(c) {
    c.put('deckchair', 1.8, 6, { yaw: Math.PI });
    c.put('mastred', 8.8, 6.8);
    c.cover('skylight2', 7, 2);
    c.breaks('snowcrate', 1, 2);
    c.breaks('birdcage', 9, 5);
  },
};
/** A landing ring for something that never came, and staff who do. */
const ring: Tpl = {
  id: 'ring', w: 18, d: 16, in: 7, out: 7, link: UP, west: 'drop', east: 'drop', floor: 'snow',
  dress(c) {
    c.put('target', 9, 8, { solid: false });
    for (const [u, v] of [[1, 1], [17, 1], [1, 15], [17, 15]]) c.put('beacon', u, v);
    c.cover('duct', 2, 6);
    c.cover('duct', 13, 9);
    c.cover('skylight3', 1, 11);
    c.cover('skylight3', 14, 3);
    c.put('mast', 3, 3);
    c.put('drift', 15.6, 12.8, { solid: false });
    c.lamp(9, 8, 4, 9, 0xe0c0a0, { halo: 0, cone: 0 });
    c.breaks('snowcrate', 5, 14.6);
    c.breaks('slates', 12.6, 1.2);
  },
};
const machine: Tpl = {
  id: 'machine', w: 11, d: 8, in: 1, out: 6, link: UP, west: 'wall', east: 'wall', inside: true, floor: 'mess', side: 4,
  dress(c) {
    c.live('sheave', 3.2, 6.6);
    c.occupy(2, 6, 3, 1);
    c.p.mounts.get(c.q)!.push({ x0: Math.min(c.x(1), c.x(5.4)), x1: Math.max(c.x(1), c.x(5.4)) });
    c.put('stove', 9.8, 6.8);
    c.put('armchair', 9.6, 2, { yaw: -Math.PI / 2 });
    c.put('table', 8, 2.4);
    c.put('rug', 6, 3.2, { solid: false });
    c.use('soup', 5.6, 5.4, { label: 'Eat', r: 0.5, h: 1.2 });
    c.lamp(6, 3.4, 2.5, 8, APRICOT, { halo: 1, cone: 0.4 });
    c.breaks('birdcage', 0.9, 4.4);
    c.breaks('parcel', 10, 3.4);
  },
};
/** The bridge between the towers. Wait behind the hoardings while it blows; wind the winch at the far end. */
const windy: Tpl = {
  id: 'windy', w: 10, d: 20, in: 3, out: 3, link: SPAN, west: 'drop', east: 'drop', north: 'rail', floor: 'bridge',
  dress(c) {
    c.live('wind', 1, 9.5, { dir: c.q.flip ? -1 : 1 });
    c.cover('billboard', 0, 5, { turn: true });
    c.cover('billboard', 0, 13, { turn: true });
    c.put('beacon', 9.4, 2);
    c.put('beacon', 9.4, 10);
    c.put('beacon', 0.7, 11);
    c.put('mastred', 9.2, 18.8);
    c.pull('winch', 1.8, 18);
    c.live('winch', 1.8, 18);
    c.put('drift', 7.6, 7, { solid: false });
    c.put('drift', 6.8, 14.4, { solid: false });
    c.lamp(5, 5, 3, 7, APRICOT, { halo: 0, cone: 0 });
    c.lamp(5, 14, 3, 7, APRICOT, { halo: 0, cone: 0 });
    c.breaks('snowcrate', 8.6, 4.6);
    c.breaks('snowcrate', 8.8, 13);
  },
};
const parapet: Tpl = {
  id: 'parapet', w: 12, d: 9, in: 4, out: 4, link: UP, west: 'drop', east: 'drop', floor: 'snow',
  dress(c) {
    c.cover('roofdoor', 9, 6);
    c.use('soup', 2.4, 5.4, { label: 'Eat', r: 0.5, h: 1.2 });
    c.put('deckchair', 1.2, 3.8, { yaw: Math.PI / 2 });
    c.put('snowman', 3.4, 7.6);
    c.put('mastred', 1, 8);
    c.put('duckboard', 6, 3, { solid: false });
    c.breaks('birdcage', 10.8, 1.2);
    c.breaks('slates', 0.9, 1.2);
    c.breaks('snowcrate', 11, 4);
  },
};
/** The top of the shaft. Everything above this is weather. */
const boss3: Tpl = {
  id: 'top', w: 20, d: 18, in: 8, out: 8, link: UP, west: 'drop', east: 'drop', floor: 'slab',
  dress(c) {
    c.rug('snow', 0, 0, 20, 4);
    c.rug('snow', 0, 14, 20, 4);
    c.put('target', 10, 9, { solid: false });
    c.north('winchhouse', 3.6);
    c.north('winchhouse', 16.4);
    for (const [u, v] of [[1, 1], [19, 1], [1, 9], [19, 9]]) c.put('mastred', u, v);
    c.cover('duct', 2, 5);
    c.cover('duct', 15, 5);
    c.cover('chimneys', 2, 12);
    c.cover('chimneys', 15, 12);
    for (const [u, v] of [[5, 9], [15, 9], [10, 4], [10, 14]]) c.lamp(u, v, 3, 8, 0xe0c0a0, { halo: 0, cone: 0 });
    c.use('lift', 10, 16.9, { r: 0.9, h: 2.6 });
    c.breaks('snowcrate', 18.8, 6.8);
    c.breaks('snowcrate', 1.2, 7);
    c.breaks('slates', 1.2, 14.4);
  },
};
const shed: Tpl = {
  id: 'shed', w: 8, d: 7, in: 0, out: 0, link: { len: 4, rise: 0, kind: 'bridge' }, west: 'wall', east: 'drop', floor: 'deck',
  dress(c) {
    c.cover('skylight2', 5, 1);
    c.north('shelf', 3.2);
    c.lamp(4, 4, 2.5, 6.5, APRICOT, { halo: 1, cone: 0.35 });
    c.spot = [5.8, 5.4];
    c.breaks('birdcage', 7.2, 4);
    c.breaks('snowcrate', 2.8, 1);
  },
};
const roost: Tpl = {
  id: 'roost', w: 9, d: 8, in: 0, out: 0, link: { len: 5, rise: 0, kind: 'bridge' }, west: 'wall', east: 'drop', floor: 'deck',
  dress(c) {
    c.cover('loft', 2, 6);
    c.use('tenant', 6.6, 6.4, { label: 'Help', tag: 'pim', r: 0.7, h: 1.6 });
    c.lamp(6.4, 5.4, 2.4, 6.5, APRICOT, { halo: 0.6, cone: 0.4 });
    c.breaks('birdcage', 8, 3);
    c.breaks('birdcage', 7.6, 1.6);
    c.breaks('birdcage', 3.2, 1);
  },
};
const nook: Tpl = {
  id: 'nook', w: 5, d: 5, in: 0, out: 0, link: { len: 2, rise: 0, kind: 'door' }, west: 'wall', east: 'wall', inside: true, floor: 'deck',
  dress(c) {
    c.spot = [3.4, 3.4];
    c.lamp(2.6, 2.6, 2.2, 5, APRICOT, { halo: 0.8, cone: 0 });
    c.breaks('birdcage', 4.2, 1);
    c.breaks('parcel', 4.1, 2.2);
  },
};

export function floor3(r: Rng, tenants: readonly string[]): Step[] {
  const f = r.shuffle([lights, aerials, lofts, chimneys, plant]);
  const s: Step[] = [
    { tpl: hatchtop, beat: 'start', label: 'Out through the roof' },
    { tpl: f[0], beat: 'fight', enc: { kind: 'patrol', budget: 4 }, clutter: 1 },
    { tpl: f[1], beat: 'loot', enc: { kind: 'patrol', budget: 7 }, feature: 'chest', clutter: 1 },
    { tpl: f[2], beat: 'fight', enc: { kind: 'patrol', budget: 8 }, clutter: 1, side: { tpl: shed, beat: 'loot', label: 'The next roof along', feature: 'chest', enc: { kind: 'ambush', budget: 7 } } },
    { tpl: ledge, beat: 'walk', label: 'Every window there is' },
    { tpl: ring, beat: 'arena', label: 'The landing ring', enc: { kind: 'arena', budget: 28, waves: 3, r: 5.5 }, gates: true, clutter: 1 },
    { tpl: machine, beat: 'rest', label: 'The lift machine', side: { tpl: nook, beat: 'secret', feature: 'chest', hatch: true } },
    { tpl: f[3], beat: 'fight', enc: { kind: 'patrol', budget: 9 }, clutter: 1 },
    { tpl: windy, beat: 'setpiece', label: 'The bridge', enc: { kind: 'ambush', budget: 9, r: 6 }, lock: true },
    { tpl: tank, beat: 'fight', enc: { kind: 'guard', budget: 11, promoted: true }, feature: 'bigchest', clutter: 1, link: UP },
    { tpl: f[4], beat: 'fight', enc: { kind: 'horde', budget: 15, waves: 2, r: 6 }, clutter: 1 },
    { tpl: r.pick([lights, plant]), beat: 'fight', enc: { kind: 'horde', budget: 15, waves: 2, r: 6 }, clutter: 1 },
    { tpl: parapet, beat: 'walk', label: 'Nearly weather' },
    { tpl: boss3, beat: 'boss', label: 'The top of the shaft', enc: { kind: 'boss', budget: 0, boss: 'longlift' }, gates: true },
  ];
  s[7].side = tenants.includes('pim')
    ? { tpl: shed, beat: 'loot', label: 'Somebody’s shed', feature: 'chest', enc: { kind: 'ambush', budget: 7 } }
    : { tpl: roost, beat: 'secret', label: 'A lot of pigeons', enc: { kind: 'patrol', budget: 5 } };
  return s;
}
