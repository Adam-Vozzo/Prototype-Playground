/** What lives, reads and gives in the four rooms round the town. */
import type { Live } from '../../types';
import { thing } from '../../../game/registry';
import type { Entity } from '../../../game/types';
import * as T from 'three';
import { deco } from './kit';
import { iron } from './bits';
import { DECKS } from './mooring';
import { knocked, port, queue } from './habits';
import { shuttle } from './shuttle';
import { furled, shutForWind } from './woollift';

export const undercroft: Live = (r) => {
  r.item('se-lint-moor', r.mark('se-lint-moor').at);
  r.prop('ring', [2, 20.4, -5], {});
  r.prop('ring', [14, 20, -2], {});
  for (const at of [[-8.8, 0, 20.4], [-16, 0, 21.4], [12.4, 0, -11.8]] as const) r.prop('crate', [...at], { yaw: at[0] });
  r.prop('lint', [17.4, 0, -4]);
  r.prop('lint', [11.8, 0, 0.6]);
  r.read('se-down', r.mark('down').at.clone().add(new T.Vector3(0.6, 1, 0)), {
    title: 'Down',
    sort: '236 M',
    text: 'Decks, then ropes, then green, then something round and very big, then water. A button dropped from here takes seven seconds. The boards round this spot are worn by people finding that out.',
  }, 1.1);
  r.read('se-hawser', [-3, 18.4, -5], {
    title: 'Mooring Rope',
    sort: 'NUMBER ONE',
    text: 'Holds Selvage to the loom. Nine strands, and a splice every hand who worked here was asked to put a turn in. It has been cut once, by someone who then stood and tied it again.',
    facts: ['It bears a walker. It bears a house.'],
  }, 1.4);
  port(r, [-23.42, 22.66, 4.3]);
  // The wool lift's canvas: laced while it blows, rolled up after.
  for (const [make, still] of [[shutForWind, false], [furled, true]] as const) {
    if (!still && r.flag('#carder')) continue;
    const { node } = r.m.part(() => make(r.m));
    node.position.copy(r.p(0, 0, 0));
    r.m.group.add(node);
    r.every(() => void (node.visible = r.flag('#carder') === still));
  }
  r.read('se-net', [5.2, 2.2, -6], { title: 'Net', sort: 'KEPT UP', text: 'Mended every spring by whoever fell in it that year. The knots are all different and one is a bow.' }, 1.2);
};

export const berth: Live = (r) => {
  r.read('se-timetable', r.mark('timetable').at, {
    title: 'Timetable',
    sort: 'IN FORCE',
    text: r.flag('#treadler')
      ? 'Fringe, Counting House, Mixing Floor, Moon Room, Mooring Head. Under it, in fresh chalk: “On time.” Somebody has underlined it twice and then sat down.'
      : 'Fringe, Counting House, Mixing Floor, Moon Room, Mooring Head. The next one is due at ten past. It has been eight minutes past for eleven generations.',
    facts: ['Please have your button ready'],
  }, 1.2);
  r.read('se-bench', r.mark('bench').at, { title: 'Bench', sort: 'WAITING', text: 'Worn in five places. Whoever sat in the middle one was a good deal smaller than the rest, and swung their feet.' }, 1);
  r.prop('bell', [-4, 0, -14.4], { pitch: 0.7, yaw: 0 });
  r.prop('crate', [-14.2, 0, -5.6], { yaw: 0.4 });
  r.prop('brazier', [-10.4, 0, -7]);
  queue(r, [-11.4, 0, -2.4]);
  if (r.flag('#treadler')) shuttle(r);
};

export const mooring: Live = (r) => {
  const { game } = r;
  r.item('se-page-mooring', r.mark('page').at);
  // Knock on the west stave. The button lands clear of every deck, or it could not have fallen all that way.
  knocked(r, [0.7, 0, 1], DECKS.slice(1), [-1.7, 0, -1.6]);
  for (const q of r.marks('ring')) r.prop('ring', q.at);
  r.read('se-lintel', [3, 4, 4.7], { title: 'The Still Heddle', sort: 'ONE OF 1,296', text: 'The rest go up and down. This one was let go of, the day it all stopped, by a hand that didn’t want to. So it is the one they tied a town to.' }, 1.4);
  r.read('se-view', r.mark('bench').at, { title: 'A Bench', sort: `${DECKS[4] + 270} M UP`, text: 'Somebody carried it here a plank at a time. From it one can see that the weather is quite small, and only over us.' }, 1.1);

  // Something saffron comes climbing up under the window, the first time anybody looks into it, finds it shut, and goes off along the roof. It was not going to wait.
  const hole = r.mark('hole').at,
    rag = r.m.part(() => {
      r.m.quad([-0.16, -0.5, 0], [0.16, -0.5, 0], [0.12, 0.3, 0], [-0.12, 0.3, 0], deco({ tex: 'cloth', tint: 0xe9b44c, glow: 0.5, double: true }));
      r.m.bar([0, 0.3, 0], [0, 0.55, 0], 0.09, deco({ tex: 'cloth', tint: 0xe9b44c, glow: 0.5 }), 6);
    }).node;
  rag.visible = false;
  r.m.group.add(rag);
  let t = r.get('went') ? -2 : -1;
  r.every((dt) => {
    if (Math.random() < dt * 3) game.fx.burst('dust', hole.clone().setY(hole.y - 1.2), { count: 1 });
    if (t === -1 && game.player.pos.distanceTo(hole) < 4.5) {
      t = 0;
      r.set('went');
      game.sound.play('cloth', hole);
    }
    if (t < 0) return;
    t += dt;
    rag.visible = t < 5.5;
    const up = Math.min(4.1, t * t * 0.9 + t * 1.4);
    rag.position.set(hole.x + Math.sin(t * 2.1) * 0.7 - Math.max(0, t - 2.2) * 1.1, hole.y - 5 + up, hole.z + Math.cos(t * 2.1) * 0.7 + Math.max(0, t - 2.2) * 0.4);
    rag.rotation.set(0, t * 3, Math.sin(t * 5) * 0.4);
    if (t > 7) t = -2;
  });
};

export const cellar: Live = (r) => {
  const { game, m } = r;
  r.read('se-baskets', [2.4, 1.7, 11.6], { title: 'Forty Baskets', sort: 'SORTED', text: 'Ends, picked out of the sweepings and wound by colour. None is longer than a hand. Each has a paper tag with a date on it, and a word or two: “warm”, “asked questions”, “didn’t wake”.' }, 1.8);
  r.read('se-basket', r.mark('basket').at, { title: 'The Basket on the Table', sort: 'NOT SORTED', text: 'Saffron, teal, cream, rust. Your colours, wound in small balls and set next to each other to see if they would get on. The tag says: “Woke. Went out.”', tone: 'lore' }, 0.7);
  r.read('se-chair', r.mark('chair').at, { title: 'Her Chair', sort: 'TURNED ROUND', text: 'It faces the plain door, not the stove. The cushion is on its fourth cover.' }, 0.8);
  r.read('se-excluder', [-6.7, 0.2, 12.8], { title: 'Draught Excluder', sort: 'STUFFED WITH LINT', text: 'A sausage with two button eyes. One red thread goes under it and off down the stair. It has been stepped over so often that there is a dip beside it.' }, 0.8);

  // The press opens for a bell, and for nothing else. The hinges have been oiled.
  const leaves = [-1, 1].map((s) => {
    const part = m.part(() => {
      m.box(-s * 0.735, 0, 0, 1.46, 2.48, 0.04, { tex: 'clearglass', tint: 0xdfe8e0, solid: 'glass', cell: 99, double: true });
      for (const x of [0.03, 1.44]) m.box(-s * x, 0, 0, 0.07, 2.48, 0.07, deco({ ...iron, tint: 0x6a5a48 }));
      for (const y of [0, 1.2, 2.42]) m.box(-s * 0.735, y, 0, 1.4, 0.05, 0.06, deco({ ...iron, tint: 0x6a5a48 }));
    }, true);
    const q = r.mark('press'),
      at = q.at.clone().sub(r.p(0, 0, 0));
    m.place(part, at.x, at.y, at.z - s * 1.47, Math.PI / 2);
    return { node: part.node, s, yaw: part.node.rotation.y };
  });
  let open = r.get('press') ? 1 : 0,
    put = false;
  const press = r.mark('press').at,
    give = () => {
      if (put) return;
      put = true;
      r.item('se-pocket-cellar', r.mark('pocket').at);
    };
  if (open) give();
  const glass = r.add<Entity>({
    ...thing('press', new T.Object3D(), [], press.clone().setY(press.y + 1.2)),
    radius: 1.2,
    height: 1.6,
    scan: () => ({ id: 'se-press', kind: 'press', title: 'A Very Small Press', sort: 'NO HANDLE', tone: 'lore' as const, text: open ? 'Six smocks on six pegs, all one size. It is your size.' : 'Six smocks on six pegs behind glass, all one size. It is your size. There is no handle, only a small brass cup by the hinge, the kind one speaks into.', facts: open ? [] : ['It is listening for something'] }),
    update() {},
  });
  void glass;
  r.off(
    game.bus.on('toll', ({ at, call }) => {
      if (call || open || at.distanceTo(press) > 8) return;
      open = 0.001;
      r.set('press');
      game.sound.play('clink', press);
    }),
  );
  r.every((dt) => {
    if (open > 0 && open < 1) {
      open = Math.min(1, open + dt / 1.6);
      if (open > 0.6) give();
    }
    const e = open * open * (3 - 2 * open);
    for (const l of leaves) l.node.rotation.y = l.yaw + l.s * e * 1.9;
  });
};
