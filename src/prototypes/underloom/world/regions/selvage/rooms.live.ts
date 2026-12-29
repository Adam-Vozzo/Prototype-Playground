/** What lives, reads and gives in the four rooms round the town. */
import { stitched } from '../../kits/red';
import type { Live } from '../../types';
import { thing } from '../../../game/registry';
import type { Entity } from '../../../game/types';
import * as T from 'three';
import { deco } from './kit';
import { pickup } from '../../../sim/props';
import { iron, washing } from './bits';
import { DECKS, WINDOW } from './mooring';
import { washingLift } from './laundry';
import { rib, steel } from './landing';
import { knocked, port, queue } from './habits';
import { shuttle } from './shuttle';
import { timetable } from './timetable';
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

/** Clear the top of the doorway and look up the first run.
 * Any turn of the head leaves the camera in the player's hands. */
function firstLook(r: Parameters<Live>[0], sill: T.Vector3, yaw: number, pitch: number) {
  let looking = false;
  r.onEnter(() => { looking = true; });
  r.onLeave(() => { looking = false; });
  r.every((dt) => {
    if (!looking) return;
    const { player, input, rigging, director } = r.game;
    if (player.pos.distanceTo(sill) > 3.6 || input.look.x || input.look.y || player.aiming || director?.on) {
      looking = false;
      return;
    }
    const k = 1 - Math.exp(-5 * dt), a = yaw - rigging.yaw;
    rigging.yaw += k * Math.atan2(Math.sin(a), Math.cos(a));
    rigging.pitch += k * (pitch - rigging.pitch);
  });
}

export const berth: Live = async (r) => {
  firstLook(r, r.p(-12.7, 0, -14.4), 0.49, -0.066);
  firstLook(r, r.p(0.3, 16, 14.4), -2.29, 0.57);
  stitched(r, 'se-lint-fare', 'fare', 1.04, 0x3f504d);
  const stops = timetable(r.flag);
  r.read('se-timetable', r.mark('timetable').at, {
    title: 'Timetable',
    sort: stops.length ? 'RUNNING' : 'WAITING',
    text: 'The first stay starts the shuttle and each of the other three opens another stop. ' +
      (stops.length ? 'Turn the dial on board, then pull the handle.' : 'It has been eight minutes past for eleven generations.'),
    facts: stops.length ? stops.map((s) => s.name) : ['The four Hands hold the stays'],
  }, 1.2);
  r.read('se-bench', r.mark('bench').at, { title: 'Bench', sort: 'WAITING', text: 'Worn in five places. Whoever sat in the middle one was a good deal smaller than the rest, and swung their feet.' }, 1);
  r.prop('bell', [-4, 0, -14.4], { pitch: 0.7, yaw: 0 });
  r.prop('crate', [-14.2, 0, -5.6], { yaw: 0.4 });
  r.prop('brazier', [-13.8, 0, -9.4]);
  await r.breath();
  queue(r, [-11.4, 0, -2.4]);
  await r.breath();
  await shuttle(r);
};

export const mooring: Live = (r) => {
  const { game } = r;
  firstLook(r, r.p(14.3, 0, 16.1), -2.54, -0.28);
  firstLook(r, r.p(13.3, 88, 16.1), -2.4, 0.06);
  washingLift(r, DECKS[DECKS.length - 1]);
  // Someone has tied their washing across the second landing. A gust off the boards lifts it clear.
  const shirts = r.m.part(() => washing(r.m, [-1.2, 0, 0], [1.2, 0, 0], [0xe84f34, 0xffedd4, 0x3aada6], 1.85)),
    yard = r.p(3, DECKS[2], 1);
  r.m.place(shirts, 3, DECKS[2] + 2.35, 4.38);
  let gust = 0;
  r.every((dt) => {
    if (game.area.room !== r.id) return;
    const near = yard.distanceTo(game.player.pos) < 3.6;
    if (near && !gust) {
      game.sound.play('beat', shirts.node.position, { pitch: 1.65, gain: 0.45 });
      game.fx.burst('lint', shirts.node.position, { count: 10, color: 0xfff4d8, speed: 2.5 });
    }
    gust = Math.min(1, Math.max(0, gust + (near ? 2.4 : -0.65) * dt));
    shirts.node.rotation.x = -gust * (1.64 + Math.sin(game.time * 8) * 0.2) - 0.11 * Math.sin(game.time * 2);
  });
  // West round the stave there is a page.
  for (const x of [2.4, 0.7, -0.8]) r.add(pickup(game, 'lint', r.p(x, DECKS[2] + 0.2, 4.9), 1, r.id));
  r.item('se-page-mooring', r.mark('page').at);
  stitched(r, 'se-notion-weather', 'post', 0.99, 0xbf7a37, 'point');
  // Knock on the west stave. The button lands clear of every deck, or it could not have fallen all that way.
  knocked(r, [0.7, 0, 1], DECKS.slice(1), [-1.7, 0, -1.6]);
  for (const q of r.marks('ring')) r.prop('ring', q.at);
  r.read('se-lintel', [3, 4, 4.7], { title: 'The Still Heddle', sort: 'ONE OF 1,296', text: 'The rest go up and down. This one was let go of, the day it all stopped, by a hand that didn’t want to. So it is the one they tied a town to.' }, 1.4);
  r.read('se-view', r.mark('bench').at, { title: 'A Bench', sort: `${DECKS[4] + 270} M UP`, text: 'Somebody carried it here a plank at a time. From it one can see that the weather is quite small, and only over us.' }, 1.1);

  // The window opens from up here, and only by hand: it is forty metres down. Once it is open it stays so.
  const { x: wx, z: wz, rim, y: sill } = WINDOW,
    [sx, sz] = [wx - rim + 0.06, wz - rim + 0.06],
    at = r.mark('hole').at.clone().sub(r.p(0, 0, 0)),
    sash = r.m.part(() => {
      const wood = { ...rib, cell: 9 };
      for (const s of [-1, 1]) r.m.box(sx, -0.05, s * (sz - 0.07), sx * 2, 0.13, 0.14, wood);
      for (const x of [0.07, sx * 2 - 0.07]) r.m.box(x, -0.05, 0, 0.14, 0.13, sz * 2 - 0.28, wood, 'ns');
      for (const k of [1, 2]) {
        r.m.box((sx * 2 * k) / 3, -0.03, 0, 0.07, 0.09, sz * 2 - 0.28, wood, 'ns');
        r.m.box(sx, -0.028, sz * ((k * 2) / 3 - 1), sx * 2 - 0.28, 0.086, 0.07, wood, 'ew');
      }
      // Nine panes. One has been mended with what there was, and is the only one that hides anything.
      for (let i = 0; i < 9; i++) r.m.box(sx * 2 * (((i % 3) + 0.5) / 3), 0, sz * ((Math.floor(i / 3) * 2 + 1) / 3 - 1), (sx * 2) / 3 - 0.06, 0.03, (sz * 2) / 3 - 0.06, i === 6 ? { tint: 0xc08c48, glow: 0.12, solid: 'glass', cell: 99 } : { tex: 'clearglass', uv: 1.1, tint: 0xfff0d8, solid: 'glass', cell: 99, double: true });
      r.m.bar([sx * 2 - 0.09, 0.2, -0.24], [sx * 2 - 0.09, 0.2, 0.24], 0.035, deco({ ...steel, tint: 0xd8b060 }), 6);
      for (const s of [-1, 1]) r.m.bar([sx * 2 - 0.09, 0.06, s * 0.2], [sx * 2 - 0.09, 0.2, s * 0.2], 0.03, deco({ ...steel, tint: 0xd8b060 }), 5);
    }, true);
  let wide = r.get('window') ? 1 : 0;
  const turn = () => {
    const e = wide * wide * (3 - 2 * wide);
    r.m.place(sash, at.x - sx, sill, at.z);
    sash.node.rotation.z = e * 2.0;
  };
  turn();
  r.add<Entity>({
    ...thing('window', new T.Object3D(), ['interact'], r.p(at.x + sx, sill, at.z)),
    radius: 0.3,
    height: 1,
    interact: {
      label: 'Open the window',
      radius: 2.6,
      // Not while somebody stands on it, nor from under it.
      ready: () => !wide && game.player.pos.y > r.p(0, -0.5, 0).y && !(Math.abs(game.player.pos.x - r.p(at.x, 0, 0).x) < wx && Math.abs(game.player.pos.z - r.p(0, 0, at.z).z) < wz),
      use() {
        wide = 0.001;
        r.set('window');
        game.sound.play('door.latch', r.p(at.x, sill, at.z));
        game.shake(0.08);
        game.fx.burst('lint', r.p(at.x, -0.6, at.z), { count: 16, color: 0xffe8c0, speed: 3 });
      },
    },
    update() {},
  } as unknown as Entity);
  r.every((dt) => {
    if (wide <= 0 || wide >= 1) return;
    wide = Math.min(1, wide + dt / 1.5);
    turn();
  });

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
