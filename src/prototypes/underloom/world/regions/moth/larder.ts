/**
 * What lies about in Mother's Larder and can be opened, each its own way (sim/goods/china.ts): the pig that rattles, the egg with somebody in it,
 * the big dish with everything behind it that was ever broken, and three parcels that are not for you yet. By the Weight a bowl it has been through
 * already. One comes in by falling on the plate in the hall's gallery, and goes out through it.
 */
import { Group, Vector3 } from 'three';
import type { Creature } from '../../../fauna/creature';
import { ready } from '../../../fauna/fauna';
import { thing } from '../../../game/registry';
import type { Entity } from '../../../game/types';
import { recipe, sheet, texture } from '../../../look/paint';
import { china, egg, turned } from '../../../sim/goods/china';
import { pickup } from '../../../sim/goods/pickup';
import type { P3, Room } from '../../types';

// The same chip in the transfer on every one of Mother's twelve.
export const SERVICE = 'mo:service';
recipe(SERVICE, () => sheet(384, 384, (c) => {
  c.drawImage(texture('china:face').image as HTMLCanvasElement, 0, 0);
  c.translate(192 - 112 / Math.SQRT2, 192 - 112 / Math.SQRT2);
  c.fillStyle = '#e6dfd0';
  c.strokeStyle = '#274a9c';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(13, -8);
  c.lineTo(17, -0.5);
  c.lineTo(12, 3);
  c.lineTo(17, 8);
  c.stroke();
  c.lineTo(31, 9);
  c.lineTo(31, -9);
  c.fill();
}));

const LABELS = ['NOT YET', 'NOT YET EITHER', 'OH, VERY WELL'];
for (const [i, s] of LABELS.entries())
  recipe('mo:label' + i, () =>
    sheet(192, 96, (c) => {
      c.fillStyle = '#f6ecd4';
      c.fillRect(0, 0, 192, 96);
      c.strokeStyle = '#a8483c';
      c.lineWidth = 5;
      c.strokeRect(8, 8, 176, 80);
      c.fillStyle = '#3a2a30';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'italic bold 40px Georgia, serif';
      const words = s.length > 9 ? [s.slice(0, s.lastIndexOf(' ')), s.slice(s.lastIndexOf(' ') + 1)] : [s];
      words.forEach((w, k) => c.fillText(w, 96, 50 + (k - (words.length - 1) / 2) * 36, 164));
    }, 5 + i),
  );

/** Money, coming out of something: it hops about first. */
function spill(r: Room, at: Vector3, coins: number, each: number, wide = 0.3) {
  for (let i = 0; i < coins; i++) r.add(pickup(r.game, 'lint', at.clone().add(new Vector3((r.rand() - 0.5) * wide, r.rand() * 0.4, (r.rand() - 0.5) * wide)), each));
}

function pig(r: Room, at: P3, yaw: number) {
  const g = r.game,
    R = 0.92,
    dark = 0x34508f,
    form = turned(egg(R, 2.3, 0.2), {
      lay: R + 0.42,
      reps: 3,
      thick: 0.06,
      sectors: 14,
      mend: 0.3,
      // The first blow has an ear off.
      sheds: [[0.7, 0.3]],
      lumps: [
        { a: 0, q: 0.02, rods: [{ from: [0, 1.42, -2.2], to: [0, 1.42, -2.62], r: 0.36, r2: 0.33, tint: 0xf6b8b4 }], balls: [{ at: [-0.13, 1.44, -2.62], r: [0.06, 0.1, 0.04], tint: dark }, { at: [0.13, 1.44, -2.62], r: [0.06, 0.1, 0.04], tint: dark }] },
        ...[-1, 1].map((s) => ({ a: s * 0.7, q: 0.3, rods: [{ from: [s * 0.42, 2.0, -1.72] as P3, to: [s * 0.66, 2.5, -1.95] as P3, r: 0.24, r2: 0.03, tint: 0x6d8fd0 }], balls: [{ at: [s * 0.44, 1.76, -2.0] as P3, r: [0.09, 0.11, 0.07] as P3, tint: 0x1c2440 }] })),
        ...[[-1, 0.34], [1, 0.34], [-1, 0.74], [1, 0.74]].map(([s, q]) => ({ a: Math.PI - s * 0.6, q, rods: [{ from: [s * 0.46, 0.75, q < 0.5 ? -1.6 : -0.62] as P3, to: [s * 0.5, 0, q < 0.5 ? -1.62 : -0.58] as P3, r: 0.27, r2: 0.21, tint: 0xd8cfbe }, { from: [s * 0.5, 0.2, q < 0.5 ? -1.62 : -0.58] as P3, to: [s * 0.5, 0, q < 0.5 ? -1.62 : -0.58] as P3, r: 0.235, r2: 0.235, tint: dark }] })),
      ],
    }),
    p = r.p(...at);
  china(r, {
    id: 'pig',
    form,
    at,
    yaw,
    title: 'A Pig for a Rainy Day',
    text: 'There is no hole in the bottom, only one in the top. It has been shaken by experts. Something in there keeps saying how much it is.',
    tap(hit) {
      g.sound.play('china.jingle', hit.at);
      g.fx.burst('lint', hit.at.clone().setY(p.y + 2.2), { count: 2, speed: 1.6 });
      return true;
    },
    knock() {
      g.sound.play('china.jingle', p, { pitch: 0.9 });
      spill(r, p.clone().add(new Vector3(-Math.sin(yaw) * 2, 2.1, -Math.cos(yaw) * 2)), 1, 10);
    },
    open(fresh) {
      if (!fresh) return;
      g.sound.play('china.jingle', p, { pitch: 0.8 });
      spill(r, p.clone().setY(p.y + 1.1).add(new Vector3(-Math.sin(yaw) * 1.1, 0, -Math.cos(yaw) * 1.1)), 6, 10, 2.2);
    },
  });
}

/** It was shut from the inside. */
function darning(r: Room, at: P3) {
  const g = r.game,
    p = r.p(...at);
  let who: Creature | null = null;
  void ready('tatter');
  const sorry = async (fresh: boolean) => {
    who = (await r.spawn('tatter', p, { name: 'Mister Addle', den: p.clone() })) as Creature;
    if (fresh) g.sound.play('tatter.offend', p);
    const says = ['“I had nearly gone off.”', '“That was the lid. There was only the one lid.”', '“Do you break into everybody’s egg?”', '“It says on it: do not disturb. On the inside. Where I could read it.”'];
    let n = 0;
    who.interact = {
      label: 'Say sorry',
      radius: 1.9,
      ready: () => !who!.dead,
      use() {
        g.sound.play('tatter.talk', who!.pos);
        g.ui.toast(says[n++ % says.length]);
      },
    };
    if (fresh) g.ui.toast('“I had nearly gone off.”');
  };
  china(r, {
    id: 'egg',
    form: turned(egg(0.84, 2.25, 0.5), { reps: 2, thick: 0.05, sectors: 14, cap: 2, rings: [0.24, 0.5, 0.74, 1], keep: 0.8, mend: 0.26 }),
    at,
    light: 0xffd890,
    title: 'A Darning Egg',
    text: 'For putting in the heel of a sock. This one is put in an egg cup, and somebody is breathing in it.',
    tap(hit) {
      g.sound.play('tatter.talk', hit.at, { pitch: 0.8, gain: 0.5 });
      g.ui.toast('“Occupied.”');
      return true;
    },
    knock(hit) {
      g.sound.play('tatter.offend', hit.at, { pitch: 0.9, gain: 0.6 });
      g.ui.toast('“I said: occupied!”');
    },
    open: (fresh) => void sorry(fresh),
  });
}

/** One parcel in another. Any head will do for paper. */
function parcels(r: Room, at: P3, yaw: number) {
  const g = r.game,
    m = r.m,
    p = r.p(...at),
    sizes: P3[] = [[1.9, 1.35, 1.6], [1.25, 0.9, 1.05], [0.72, 0.52, 0.6]],
    papers = [0xd8a878, 0x7c98d8, 0xf0a0a8];
  const made = sizes.map(([w, h, d], i) => {
    const part = m.part(() => {
        m.box(0, 0, 0, w, h, d, { tex: 'paper', tint: papers[i], solid: 'cloth', glow: 0.1 });
        for (const s of [-1, 1]) {
          // Folded in at the ends, and string round it both ways.
          m.quad([s * (w / 2 + 0.012), 0.02, s * d * 0.5], [s * (w / 2 + 0.012), 0.02, -s * d * 0.5], [s * (w / 2 + 0.012), h * 0.62, 0], [s * (w / 2 + 0.012), h * 0.62, 0], { tex: 'paper', tint: 0xb08860, solid: false, cell: 9 });
          m.box(s * 0.0, 0, s * (d / 2 + 0.02), 0.06, h, 0.04, { tint: 0xc0483c, solid: false });
          m.box(s * (w / 2 + 0.02), 0, 0, 0.04, h, 0.06, { tint: 0xc0483c, solid: false });
        }
        m.box(0, h, 0, 0.06, 0.035, d + 0.08, { tint: 0xc0483c, solid: false });
        m.box(0, h, 0, w + 0.08, 0.035, 0.06, { tint: 0xc0483c, solid: false });
        for (const s of [-1, 1]) m.bar([0, h + 0.03, 0], [s * 0.24, h + 0.2, 0.06], 0.035, { tint: 0xd85a4a, solid: false }, 5), m.bar([s * 0.24, h + 0.2, 0.06], [s * 0.2, h + 0.03, 0.14], 0.03, { tint: 0xd85a4a, solid: false }, 5);
        const [a, b] = [Math.min(0.62, w * 0.34), Math.min(0.31, h * 0.3)];
        m.quad([-w * 0.02 - a * 1.2, h * 0.34 - b * 0.4, d / 2 + 0.045], [w * 0.02 + a * 0.8, h * 0.34 - b * 0.4, d / 2 + 0.045], [w * 0.02 + a * 0.8, h * 0.34 + b * 1.4, d / 2 + 0.045], [-w * 0.02 - a * 1.2, h * 0.34 + b * 1.4, d / 2 + 0.045], { tex: 'mo:label' + i, solid: false, cell: 9, glow: 0.3 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }, true);
    m.place(part, ...at, yaw);
    return part;
  });
  let n = Math.min(3, r.get('parcels'));
  const show = () => {
    for (const [i, b] of made.entries()) {
      b.node.visible = i === n;
      if (b.mover) b.mover.solid = i === n;
    }
  };
  show();
  if (n > 2) return;
  const node = new Group();
  let pop = 0;
  const parcel = r.add<Entity>({
    ...thing('parcel', node, ['prop'], p),
    radius: 0.8,
    height: 1.2,
    pogo: false,
    scan: () => ({ id: 'mo-parcel', title: 'A Parcel', sort: 'LABELLED', tone: 'lore', text: `It says “${LABELS[Math.min(2, n)]}”, in the hand of somebody who has wrapped a great many things and given away none.` }),
    hit(hit) {
      if (n > 2) return 'none';
      const at = p.clone().setY(p.y + sizes[n][1] * 0.6);
      g.sound.play('hit-soft', at, { pitch: 1.5 });
      g.fx.burst('lint', at, { count: 12, color: papers[n], dir: hit.dir, speed: 3 });
      g.fx.burst('feather', at, { count: 7, color: papers[n], speed: 2.4 });
      g.hitstop(0.05);
      r.set('parcels', ++n);
      show();
      pop = 1;
      parcel.radius = 0.5;
      if (n > 2) {
        parcel.gone = true;
        r.add(pickup(g, 'bun', at));
        spill(r, at, 3, 5);
      }
      return 'hurt';
    },
    update(dt) {
      pop *= Math.exp(-dt * 7);
      if (n < 3) made[n].node.position.y = p.y + Math.abs(Math.sin(pop * 6)) * 0.22 * pop;
    },
  });
  for (const b of made) if (b.mover) b.mover.owner = parcel;
}

export function things(r: Room) {
  for (const it of r.plan.items ?? []) if (r.has(it.id)) r.item(it.id, r.mark(it.id).at);
  const dish = r.mark('dish').at,
    [x, y, z] = [dish.x - r.p(0, 0, 0).x, dish.y - r.p(0, 0, 0).y, dish.z - r.p(0, 0, 0).z];
  china(r, {
    id: 'dish',
    form: 'dish',
    both: true,
    face: SERVICE,
    at: [x, y, z],
    wide: 3.2,
    high: 3.35,
    title: 'The Big Dish',
    text: 'For a goose, or a christening. Broken once across and once more in the mending. It has been stood on its edge in front of something, with its good side out.',
  });
  r.read('mo-sweepings', r.mark('sweepings').at, { title: 'Sweepings', sort: 'SWEPT UP, AND SHUT UP', text: 'The other eleven. Every one went by accident, and was carried in here in an apron, and the big dish was put back in front. She never said a word, so nobody else had to.' }, 1.2);
  pig(r, [3.5, 0.02, -0.6], 2.75);
  darning(r, [-2.9, 0.5, -1.6]);
  parcels(r, [-3.4, 0.02, 6.2], 0.5);
  // The Weight has been through this one. It didn't notice.
  china(r, { id: 'bowl', form: turned([[0.9, 0.02], [0.92, 0.5], [0.7, 0.86], [0.3, 0.95], [0, 0.6]], { reps: 3, keep: 0.6, thick: 0.05, mend: 0 }), at: [2.5, 0.02, -4.6], broken: true, title: 'What Is Left of a Bowl', text: 'It was turned over something to keep the dust off. Then somebody put the loom weight down on it, only for a moment.' });
}
