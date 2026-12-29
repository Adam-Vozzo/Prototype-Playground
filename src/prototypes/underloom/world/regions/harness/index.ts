/** What moves, lives and can be used in the Harness, by room. See "How to build a room" in docs/underloom/engine.md. */
import { letter } from '../../kits/letter';
import * as T from 'three';
import { thing } from '../../../game/registry';
import { falling } from '../../../look/weather';
import type { Creature } from '../../../fauna/creature';
import { noteOf } from '../../../fauna/chorister';
import type { Entity } from '../../../game/types';
import { hand, person } from '../../../story';
import { boss, bosses, type BossId } from '../../../bosses';
import type { Lives, Room } from '../../types';
import { hushing } from './hushing';
import { breathing, furnish as lay, handle, harp, hungFloor, marks, once, own, plates, SCALE, slippered, slippers, spots, swing, tollGlass, trips, TUNE, type Lift, rule } from './moving';
import { HARP } from './nave';
import { NOTE, boards, k } from './office';
import { skylight, sunlight } from './sunlight';
import { bellAt } from './organ';
import { TREADS } from './upper';
import { shuttleStop } from '../selvage/stop';

/** Every room begins with this. */
const furnish = (r: Room, sun = 0.2) => {
  lay(r);
  const light = sunlight(r, sun);
  // Wherever somebody could be standing and be cross about it.
  if (ruled.includes(r.id)) rule(r, light, [...spots(r, 'walk'), ...spots(r, 'low'), ...spots(r, 'perch'), ...spots(r, 'pane').map((q) => q.clone().setY(r.box.min.y))]);
};
const ruled = ['harness.narthex', 'harness.nave', 'harness.vergers', 'harness.choir', 'harness.refectory', 'harness.tuning', 'harness.stopped'];

function lint(r: Room, lo: [number, number, number], hi: [number, number, number], n: number) {
  const dust = falling('dust', r.p(...lo), r.p(...hi), { color: 0xffdfa1, glow: 0.67, n, size: 1.14, wind: [0.16, -0.12] });
  r.m.group.add(dust.mesh);
  r.off(() => dust.dispose());
}

const lives: Lives = {
  async moorhead(r) {
    shuttleStop(r, [-1.85, 1, -8.94], [-3.57, 1, -8.03], Math.PI / 2, [-3.7, 2.23, -11.54, Math.PI / 2]);
    furnish(r);
    // Down the Crown's stair and in at the hatch.
    r.show('harness.crownstair', true);
    skylight(r, r.mark('hatch').at, 2.52, 26, 0.58);
    lint(r, [5, 3, -10], [10, 27.6, -6], 161);
    // The end of the storm tie blows down through the open hawse.
    const tail = r.m.part(() => {
      const silk = { tex: 'greyfelt', tint: 0xff9707, glow: 0.92, double: true, solid: false } as const;
      const edge = (i: number, s: number): [number, number, number] =>
        [0.09 * Math.sin(i * 0.68) + i * 0.022, -i * 0.146 - (i === 16 && s < 0 ? 0.32 : 0), s * 0.218 + 0.18 * Math.sin(i * 0.47)];
      for (let i = 0; i < 16; i++) r.m.quad(edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1), silk);
    }, false);
    r.m.place(tail, ...own(r, r.mark('tie').at));
    r.every(() => {
      const t = r.game.time;
      tail.node.rotation.x = 0.32 * Math.sin(2.21 * t) + 0.08 * Math.sin(4.8 * t);
      tail.node.rotation.z = 0.28 + 0.21 * Math.sin(t * 2.2);
    });
    await r.life({ perches: spots(r, 'perch') });
  },

  async narthex(r) {
    furnish(r, 0.31);
    lint(r, [-15, 2, -11], [8, 25, 10], 308);
    marks(r, 'slippers').forEach((q, i) =>
      handle(r, 'slippers-' + i, q.at, () => (slippered(r) ? 'Put your boots back on' : 'Put on a pair of slippers'), () => slippers(r, !slippered(r)), undefined, 3),
    );
    // The floor is one low bell in slabs, lower to the east.
    plates(r, (at) => 0.62 - 0.012 * own(r, at)[0]);
    await r.breath();
    await person(r, 'threes', r.mark('stall'));
    await r.life({ walk: spots(r, 'walk'), haunts: [...spots(r, 'walk'), ...spots(r, 'low')] });
  },

  async nave(r) {
    furnish(r, 0.31);
    lint(r, [-20, 0, -46], [-5, 9, 31], 640);
    const { x, z0, z1, each, gaps, to } = HARP;
    harp(
      r,
      x.flatMap((X) => [
        { x: X, z0: z0 + 0.4, z1: gaps[0][0] - 0.4, each },
        { x: X, z0: gaps[0][1] + 0.4, z1: z1 - 0.4, each },
      ]),
      { top: to },
    );
    // The office's own chair, from the floor to the refectory to the court.
    const chair = r.ride({
      id: 'chair',
      at: own(r, r.mark('chair').at),
      size: [3.2, 3.2],
      // One shallow step above the paving, so the passenger stands on the moving boards.
      stops: [0.18, 6, 34],
      speed: 8, pull: 4,
      // Call from the blue edge facing the aisle, without walking under a descending chair.
      calls: [[0.64, 0, -37.35], [-0.35, 6, -42.55], [-2.6, 34, -42.6]],
      names: ['Down to the floor', 'To the refectory', 'Up to the court'],
      build: () => {
        r.m.box(0, -0.3, 0, 3.2, 0.3, 3.2, boards, '', { ...k.felt, tint: 0x325aca, glow: 0.54 });
        for (const a of [-1, 1]) for (const b of [-1, 1]) r.m.bar([a * 1.5, -0.2, b * 1.5], [0, 5, 0], 0.03, { tint: k.hue.string, solid: false }, 4);
        r.m.box(0, 4.9, 0, 0.4, 0.4, 0.4, { tex: 'bellmetal', tint: k.hue.bell, solid: false });
        // Leave the west end of the forward rail open to the draught.
        for (const s of [-1, 1]) r.m.box(s > 0 ? 0.66 : 0, 0.9, s * 1.55, s > 0 ? 1.88 : 3.2, 0.1, 0.1, { ...k.wood, solid: false });
      },
    });
    // The approach tread calls an empty chair on the way in. The pulls still work from every stop.
    r.every(() => {
      const p = r.game.player;
      if (r.game.area.room !== r.id || !p.grounded || chair.moving || chair.aboard(p.pos)) return;
      for (const [i, at] of chair.spots.entries()) {
        if (i !== chair.stop && Math.abs(p.pos.y - at.y) < 0.3 && at.distanceToSquared(p.pos) < 7 * 7) chair.go(i);
      }
    });
    await r.breath();
    // Since: the gap in the harp goes up and down like a tide, and one can walk up it to the gallery.
    once(r, '#provost', () => {
      for (const [i, X] of [-2, 3.4, 8.8, 13.8].entries()) hungFloor(r, X, 5 + i * 3.4, 12.75, { w: 3.8, d: 4.4, drop: 4.4, top: 47, path: swing(24, i % 2 ? 0.5 : 0), tint: [0x8a5a78, 0x6f7f9a][i % 2] });
      hungFloor(r, -2, 34, -20, { w: 5, d: 5, drop: 20, top: 47, path: swing(48) });
    });
    // The first of the two Heddles starts its round between the bass pipes and the Post.
    const round = spots(r, 'walk');
    await r.life({ walk: round.slice(-1).concat(round.slice(0, -1)), perches: spots(r, 'perch'), haunts: round });
    onTheOldest(r);
  },

  async vergers(r) {
    furnish(r);
    trips(r);
    // Since: a way up out of the green on either side.
    once(r, '#provost', () => {
      for (const s of [-1, 1]) hungFloor(r, s * 9.4 - 0.2, 6.6, -9, { w: 3.4, d: 3.6, drop: 6, top: 19.2, path: swing(24, s > 0 ? 0.5 : 0), tint: NOTE[s > 0 ? 2 : 4] });
    });
    // Begin on the walk, a quarter circuit apart. A random floor
    // point can be on the roof, stranded above the cloister.
    const walk = spots(r, 'walk');
    const posts = [[-16.7, -10.7], [-4, -18.4], [16.6, 5.7], [4, 13.4]];
    await r.life({ haunts: walk, dens: { verger: posts.map(([x, z]) => r.p(x, 0, z)) } });
  },

  async choir(r) {
    furnish(r, 0.39);
    lint(r, [-14, 3, -12], [14, 24, 15], 225);
    const at = spots(r, 'floor').map((p) => own(r, p)),
      floors: Lift[] = at.map(([x, y, z], i) => hungFloor(r, x, y, z, { drop: 6.5, top: 26.8, tint: NOTE[i] }));
    // A note is a string and a string is a floor. The smallest bird has the note they all have in common.
    r.off(
      r.game.bus.on('bell', ({ at, source }) => {
        if (source?.kind !== 'chorister' || !r.box.containsPoint(at)) return;
        const n = noteOf(source as Creature),
          hold = r.flag('#provost') ? 2.6 : 8;
        for (const i of n < floors.length ? [n] : floors.keys()) {
          floors[i].up(n < floors.length ? hold : hold * 0.6);
          r.game.fx.burst('ring', r.p(at.x * 0 + spotsOf[i][0], floors[i].y + 0.1, spotsOf[i][2]), { size: 2.2, color: 0xe9d9a8 });
        }
      }),
    );
    const spotsOf = at;
    await r.breath();
    await r.life({ perches: spots(r, 'perch'), haunts: spots(r, 'perch') });
  },

  async refectory(r) {
    furnish(r, 0.25);
    lint(r, [-8, 0.4, -5], [9, 6, 9], 174);
    const soup = r.p(4.19, 1.18, 2);
    const { m, game } = r;
    const spoon = m.part(() => {
      const silver = { tex: 'iron', tint: 0xffe8b4, glow: 0.68, solid: false } as const;
      m.bar([0, 0, 0], [0.24, 0.016, 0], 0.021, silver, 6);
      m.bar([0.32, 0, 0], [0.32, 0.031, 0], 0.093, silver, 12);
    }, false);
    m.place(spoon, 4.29, 0.91, 1.77);
    const page = 'ha-page-refectory', fold = r.mark('napkin').at;
    if (!game.save.taken[page]) {
      const open = () => r.item(page, fold);
      if (r.get('unsewn')) open();
      else {
        // Leave the loose end outside the table so a hand on the floor can reach it.
        const line = [r.p(-10.52, 0.74, 2.79), r.p(-10.52, 1.04, 2.68),
          ...Array.from({ length: 6 }, (_, i) => fold.clone().add(new T.Vector3(0.09 * Math.sin(i * 2.9), 0, 0.22 - i * 0.123)))];
        const chain = m.part(() => {
          const paper = { tint: 0xffefc8, glow: 0.89, solid: false } as const;
          m.box(0, -0.105, 0.14, 0.44, 0.023, 0.45, paper);
          m.bar([-0.25, -0.062, 0.35], [0.25, -0.062, 0.35], 0.059, paper, 10);
          m.bar([0, -0.32, 0.61], [0, -0.02, 0.5], 0.033, { tint: 0xff2412, glow: 1, solid: false }, 6);
          for (const [i, pt] of line.entries()) {
            const v = pt.clone().sub(fold), h = i === line.length - 1 ? 0.021 : 0.062;
            m.bar([v.x - 0.08, v.y, v.z - h], [v.x + 0.08, v.y, v.z + h], 0.035, { tint: 0xff1d18, glow: 1, solid: false }, 6);
          }
        }, false);
        const hem: Entity = {
          ...thing('napkin', chain.node, [], fold.clone()),
          seam: { line: () => line, pulls: 4, undone: () => {
            r.set('unsewn');
            hem.gone = true;
            open();
          } },
          update() {},
        };
        hem.node.position.copy(fold);
        r.add(hem);
      }
    }
    let next = 0;
    r.every(dt => {
      spoon.node.rotation.z = game.save.doors['ha-13'] ? 0 : 0.12 * Math.abs(Math.sin(21 * game.time));
      if ((next -= dt) > 0 || r.game.area.room !== r.id) return;
      next = 0.36 + 0.11 * r.rand();
      r.game.fx.burst('steam', soup, { count: 1, size: 0.48, speed: 0.31, color: 0x8a786b });
    });
    await person(r, 'hob', r.mark('hob'));
    r.read('ha-tables', [-4.2, 1.2, 2], { title: 'A Table, Laid', sort: 'FOR FORTY', text: 'Spoons straight, cups upside down against the dust. Nobody has sat. They were waiting for somebody to say the thing one says first, out loud, and then nobody was allowed to.' }, 2.5);
    // Somebody can say it now.
    once(r, '#provost', () =>
      void handle(r, 'grace', [5.4, 0.1, -5.4], 'Say it', () => {
        r.set('grace');
        grace(r);
      }, () => !r.get('grace')),
    );
  },

  async bellmaker(r) {
    furnish(r);
    // The ticket is nailed down at one end. The free end shows the draught.
    const { m, game } = r;
    const paper = m.part(() => {
      m.box(0, 0, 0.28, 0.39, 0.022, 0.56, { tint: 0xffecc5, glow: 0.82, solid: false });
      for (let j = 0; j < 3; j++) m.box(0, 0.023, 0.28 + 0.068 * j, 0.26 - j * 0.045, 0.008, 0.023, { tint: 0x633c31, solid: false });
    }, false);
    m.place(paper, 0.6, 1.03, 1.19);
    const dry = r.mark('dry').at;
    let laid = !!game.save.taken['th-notion-button'] || !!game.save.notions.button, gust = 0;
    r.every(dt => {
      if (!laid && game.player.has('bell')) {
        r.item('th-notion-button', dry);
        laid = true;
      }
      if (game.area.room !== r.id) return;
      paper.node.rotation.x = -0.34 - 0.24 * Math.sin(game.time * 5) - 0.064 * Math.sin(game.time * 11);
      if ((gust -= dt) <= 0) {
        gust = 0.19;
        game.fx.streaks(r.p(-4.74 + 2.12 * r.rand(), 0.16 + 3.4 * r.rand(), 4 + r.rand()), new T.Vector3(0, 1, 0), 2, 0xffdf96);
      }
    });
    r.read('ha-ticket', r.mark('ticket').at.clone().setY(r.mark('ticket').at.y + 0.2), { title: 'A Ticket', sort: 'TO BE CALLED FOR', text: '“One hat, bell, small. Cracked by its owner, who says it was like that. Drilled at both ends and stopped. To be called for.” There is a drawing. It is your hat, with somebody much younger under it.' }, 0.6);
    // The five it was going to deliver. No rule in here: they may be rung, and it may be heard.
    spots(r, 'five').forEach((at, i) => r.prop('bell', at, { drop: 0.8, pitch: 0.12 + i * 0.2, size: 1.15, color: NOTE[i] }));
    await r.life({});
  },

  async updraft(r) {
    furnish(r, 0.47);
    lint(r, [-9, 16, -7], [7, 40, 7], 270);
    breathing(r);
    r.read('ha-pea', r.mark('pea').at.clone().setY(r.mark('pea').at.y + 0.6), { title: 'The Pea', sort: 'AS IN A WHISTLE', tone: 'use', text: 'Felt, the size of a cartwheel, worn flat on top by people who had nowhere else to sit. It goes up when the building breathes out, as far as the ledge, and waits for you to notice the ledge.' }, 1.2);
    await r.life({ perches: spots(r, 'perch') });
  },

  async tuning(r) {
    furnish(r);
    lint(r, [-13, 0.2, -10], [10, 11, 10], 143);
    await hushing(r);
    // The last vibration shakes Mrs Ott’s letter loose from the wool.
    if (!r.flag('#provost')) once(r, '#tuned', () => letter(r, 'ha-11', 'ha-page-stopped', 'stopped', 1.55));
    await r.life({ counts: { chorister: 2 }, perches: spots(r, 'perch') });
  },

  async penitents(r) {
    furnish(r, 0.62);
    lint(r, [-10, 0.34, -12], [9, 27, 11], 282);
    stair(r);
    await r.life({ walk: spots(r, 'walk'), haunts: spots(r, 'walk') });
  },

  async court(r) {
    furnish(r, 0.091);
    skylight(r, r.p(-0.96, 15.2, 1.88), 6.84, 15.1, 0.58);
    lint(r, [-16, 0, -15], [9, 12, 7], 225);
    const cup = r.mark('answer').at;
    let echo = 0, heard = false;
    r.off(r.game.bus.on('toll', ({ at, call }) => {
      if (call || !r.flag('#provost') || r.game.area.room !== r.id) return;
      if (at.distanceTo(cup) < 8) echo = 0.37;
      // The Court carries warnings all the way to the Drifts. The sixth can hear this one too.
      if (!r.game.save.flags['sixth.home'] && r.game.player.has('toll')) {
        echo = 0.37;
        r.game.save.flags['sixth.home'] = 1;
        r.game.sound.play('fleece.rise', cup);
        r.game.persist();
      }
    }));
    r.every(dt => {
      if (!heard && r.flag('#provost') && r.game.area.room === r.id && !r.game.save.flags['sixth.home'] && r.game.player.has('toll') && !r.game.player.learning && !r.game.director?.on) {
        heard = true;
        r.game.sound.play('fleece.idle', cup);
        r.game.fx.burst('ring', cup, { size: 2.4, color: 0xffc47a });
      }
      if (echo <= 0 || (echo -= dt) > 0 || r.game.area.room !== r.id) return;
      r.game.sound.play('bell-high', cup, { pitch: 1.22 });
      r.game.fx.burst('ring', cup, { size: 2.4, color: 0xffc47a });
    });
    await person(r, 'hob', r.mark('hob'));
    await r.breath();
    if ((bosses as string[]).includes('provost')) await boss(r, 'provost' as BossId, { item: 'toll', voice: (body) => hand(r, 'provost', body) });
    else await standIn(r);
    // As soon as the rule breaks, the eight little bells drop out
    // of the lip and swing free. Leave the whole fighting floor clear.
    once(r, '#provost', () => {
      const { m } = r;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, drop = i % 2 ? 5.6 : 3.5;
        const bell = m.part(() => {
          m.bar([0, 0, 0], [0, -drop, 0], 0.082, { tint: 0xffc354, glow: 1, solid: false }, 6);
          k.bell(m, 0, -drop, 0, 1.82, { tint: 0xffbd50, solid: false });
        }, false);
        m.place(bell, 8.32 * Math.sin(a), 15.7, 1 + 8.32 * Math.cos(a), a);
        const age = r.game.time;
        r.every(() => {
          const t = r.game.time - age;
          bell.node.position.y = r.box.min.y + 15.7 + drop * (1 - Math.min(1, t / 1.6)) ** 2;
          bell.node.rotation.z = Math.sin(t * (i % 2 ? 1.34 : 1.63) + a) * 0.31;
        });
      }
    });
    await r.life({ haunts: spots(r, 'beadle') });
  },

  async confessional(r) {
    furnish(r);
    lint(r, [-4.1, 0.14, -5.3], [-0.24, 3.5, 2], 46);
    const snell = await person(r, 'snell', r.mark('snell'));
    void snell;
    tollGlass(r, 'box-glass', 'ha-patch-box', 2.1, 1.7, 'A Small Glass Case', 'A patch, folded once, on a cushion that has been folded a great many times. There is no handle, only a small brass cup by the hinge.');
  },

  async stopped(r) {
    furnish(r);
    lint(r, [-10, 0.27, -21], [11, 14, 18], 240);
    wool(r);
    await r.life({ perches: spots(r, 'perch'), haunts: spots(r, 'bell') });
  },

  gallery(r) {
    furnish(r, 0.19);
    lint(r, [-12, 4.4, -9], [10, 22, 9], 225);
    tollGlass(r, 'window-glass', 'ha-temper-window', 2.3, 3, 'The One Pane Left', 'Everybody else’s went. This one has a hum in it, very faint, as if it were trying to remember what it was asked.');
  },

  cardlock(r) {
    furnish(r, 0.14);
  },

  async crownstair(r) {
    furnish(r);
    await person(r, 'pim', r.mark('pim'));
    const { m } = r, flax = { tex: 'twist', tint: 0xffbc58, glow: 0.56, solid: false } as const;
    const rope = m.part(() => {
      for (const x of [-0.39, 0.39]) {
        m.bar([x, 0, -0.51], [x, 0, 0], 0.054, flax, 6);
        m.bar([x, 0, 0], [x, -16.32, 0], 0.054, flax, 6);
      }
      for (let i = 0; i < 39; i++) m.bar([-0.44, -0.24 - i * 0.42, 0], [0.44, -0.24 - i * 0.42, 0], 0.058, flax, 6);
    });
    m.place(rope, 3.6, 40.52, -9.36);
    const open = () => m.hold([3.6, 24.12, -9.36], [3.6, 41, -9.36], 'pole', { face: [0, 0, 1], wide: 0.78, every: 0.42, first: 0.2 });
    if (r.get('pim-line')) open();
    else {
      const roll = m.part(() => {
        for (let i = 0; i < 7; i++) m.bar([i * 0.14, 0, 0], [i * 0.14 + 0.13, 0, 0], i % 2 ? 0.28 : 0.32, flax, 9);
      });
      m.place(roll, 3.11, 40.72, -9.88);
      rope.node.visible = false;
      handle(r, 'pim-line', [3.6, 40.4, -9.98], 'Let down the line', () => {
        r.set('pim-line');
        r.game.sound.play('line-latch', roll.node.position);
        roll.node.visible = false;
        rope.node.visible = true;
        open();
      }, () => !r.get('pim-line'), 1.55);
    }
    await r.life({ perches: spots(r, 'perch') });
  },
};

/** The patch goes where the oldest of them goes, which is round and round. */
function onTheOldest(r: Room) {
  const patch = r.game.things.all.concat(r.game.things.waiting).find((e) => e.planned === 'ha-patch-nave') ?? (r.game.save.taken['ha-patch-nave'] ? null : r.item('ha-patch-nave', r.p(11, 5.2, 0)));
  if (!patch) return;
  // Red binding on the deck picks out the patch against the backlit wires.
  // The Heddle keeps its own moving floor. Only the binding comes off with the patch.
  const binding = r.m.part(() => {
    const red = { tex: 'greyfelt', tint: 0xd83812, glow: 0.77, double: true, solid: false } as const;
    r.m.box(0, 0.003, 0, 1.45, 0.022, 1.87, red, 'b');
    for (const s of [-1, 1]) {
      r.m.box(s * 0.719, -0.43, 0, 0.048, 0.45, 1.86, red);
      r.m.box(0, -0.42, s * 0.933, 1.43, 0.44, 0.04, red);
      for (let i = -2; i <= 2; i++) {
        const z = i * 0.36;
        r.m.tri([s * 0.72, -0.42, z - 0.174], [s * 0.72, -0.42, z + 0.174], [s * 0.72, -0.74, z], red);
      }
    }
  }, false);
  r.m.place(binding, 0, 0, 0);
  binding.node.visible = false;
  const p = new T.Vector3();
  let old: Creature | null = null;
  r.every(() => {
    if (patch.gone) { binding.node.visible = false; return; }
    old = old && !old.dead && !old.gone ? old : ((r.game.things.all.find((e) => e.kind === 'heddle' && !(e as Creature).dead && r.box.containsPoint(e.pos)) as Creature) ?? null);
    if (!old) return;
    (old.rig.rider ?? old.rig.node).getWorldPosition(p);
    binding.node.visible = true;
    binding.node.position.copy(p);
    binding.node.rotation.y = old.yaw;
    patch.pos.copy(p).y += 0.15;
    patch.vel.set(0, 0, 0);
  });
}

/** A slice of silence, then the thing itself, then every bird there is. */
function grace(r: Room) {
  const { sound, fx, ui, bus } = r.game,
    at = r.p(0, 3, -2);
  ui.toast('“For what there is, and who there is.”');
  let t = 0,
    n = 0;
  sound.play('bell-mid', at, { gain: 0.6 });
  r.every((dt) => {
    if (n < 0) return;
    t += dt;
    if (t < 2.4 + n * 0.42) return;
    if (n >= TUNE.length) return void (n = -1);
    const s = r.p(-14 + n * 1.6, 1.3, n % 2 ? 2 : -5.4);
    sound.play('chorister.sing', s, { pitch: SCALE[TUNE[n]], gain: 0.8 });
    fx.burst('lint', s, { count: 5, color: 0xf2e2b8, speed: 1.4 });
    if (!n) bus.emit('noise', { at, radius: 20, source: null, kind: 'song' });
    n++;
  });
}

/** One note a step. In order, and not too slowly, they turn out to be a tune. */
function stair(r: Room) {
  const tread = (at: T.Vector3) => {
      const [x, y, z] = own(r, at);
      return y < 0.3 || y > 16.2 ? -1 : TREADS.findIndex((q) => Math.abs(q.at[1] - y) < 0.25 && Math.abs(q.at[0] - x) < 2.1 && Math.abs(q.at[2] - z) < 2.1);
    },
    { sound, fx, game } = { sound: r.game.sound, fx: r.game.fx, game: r.game };
  let last = -1,
    reply = -1,
    when = 0,
    run = 0,
    wave = -1;
  plates(r, (at) => {
    const i = tread(at);
    return i < 0 ? 0.6 : 2 * SCALE[TUNE[i % TUNE.length]] * 0.75;
  }, {
    far: 16,
    ring: (at) => {
      const i = tread(at);
      if (i < 0 || i === last) return;
      if (last < 0 && !r.flag('#provost')) reply = i;
      run = Math.abs(i - last) <= 2 && game.time - when < 1.5 ? run + 1 : 1;
      last = i;
      when = game.time;
      // The last bend brings the hammers into earshot, one above each footfall.
      if (i >= 17 && i % 3 === 2) {
        const where = r.p(...bellAt(Math.floor((i - 17) / 3)));
        sound.play(i < 28 ? 'bell-low' : 'bell-high', where, { gain: 0.38 });
        fx.burst('ring', where, { size: 1.48, color: 0xffbc4c });
      }
      // Something up there joins in, a third above, and then more of them.
      if (run > 7 || r.flag('#provost')) sound.play('chorister.sing', r.p(0, at.y - r.box.min.y + 8, 0), { pitch: SCALE[(TUNE[i % TUNE.length] + 2) % 5], gain: Math.min(0.9, 0.25 + run * 0.03) });
      if (run === 18) {
        wave = 0;
        if (!r.get('tune')) for (let n = 0; n < 6; n++) r.prop('lint', [Math.sin(n) * 2, 30 + n * 1.5, -1 + Math.cos(n) * 2]);
        r.set('tune');
      }
    },
  });
  // Then the stair plays it back.
  r.every((dt) => {
    if (reply >= 0 && (last !== reply || game.time - when > 0.65)) {
      const at = r.p(...TREADS[reply].at);
      reply = -1;
      sound.play('bell-low', at);
      fx.burst('ring', at, { size: 2.4, color: 0xffdf8b });
      game.ui?.toast('The Provost answers your footstep. Right where you made it.');
    }
    if (wave < 0) return;
    const was = Math.floor(wave);
    wave += dt / 0.21;
    const i = Math.floor(wave);
    if (i === was) return;
    if (i >= TREADS.length) return void (wave = -1);
    const q = TREADS[i].at;
    sound.play('bell-mid', r.p(...q), { pitch: 1.5 * SCALE[TUNE[i % TUNE.length]], gain: 0.5 });
    fx.burst('ring', r.p(q[0], q[1] + 0.1, q[2]), { size: 1.6, color: 0xf2dca4 });
  });
}

/** Each of them moved a floor once. With the wool out one hears which. */
function wool(r: Room) {
  const sung = () => r.flag('#provost');
  // Since: somebody has been round. They ring by themselves, very low, one after another, like people nodding.
  let next = r.game.time + 3,
    turn = 0;
  r.every(() => {
    if (!sung() || r.game.time < next) return;
    const all = spots(r, 'bell'),
      i = (turn = (turn + 3) % all.length);
    next = r.game.time + 3.2;
    r.game.sound.play('bell-low', all[i], { gain: 0.22, pitch: 0.8 + 0.09 * i });
    r.game.fx.burst('ring', all[i], { size: 1.6, color: 0xe9d9a8 });
  });
  const { sound, fx, bus } = r.game,
    says = ['bell.selvage', 'bell-low', 'lift.ride', 'water.pump', 'heddle-string', 'loom.start', 'moment.kettle', 'bell-mid'],
    where = ['Selvage, at the hour when it still had one.', 'The Thrums, a long way under it.', 'The Creel, going up.', 'The Dye Works, filling.', 'The nave next door, before the rule.', 'The Treadle. You can hear feet.', 'Somebody’s kitchen.', 'You don’t know this one. It is above you.'];
  spots(r, 'bell').forEach((mouth, i) => {
    const down = mouth.clone().setY(r.box.min.y + 0.1),
      key = 'wool' + i;
    const e = handle(r, key, down, () => (sung() ? 'Ring it' : 'Pull out the wool'), () => {
      r.set(key);
      e.gone = !sung();
      if (!sung()) for (let n = 0; n < 3; n++) fx.burst('lint', mouth.clone().setY(mouth.y - n * 0.8), { count: 14, color: 0xe6dcc8, speed: 1.6 });
      sound.play('bell-low', mouth, { pitch: 0.8 + 0.09 * i });
      sound.play(says[i], mouth, { gain: 0.9 });
      r.game.ui?.toast(where[i]);
      bus.emit('bell', { at: mouth.clone(), pitch: 0.15 + 0.1 * i, source: null });
      bus.emit('noise', { at: mouth.clone(), radius: 18, source: null, kind: 'bell' });
      if (!r.get('letter')) {
        r.set('letter', i + 1);
        letter(i);
      }
    });
    if (r.get(key) && !sung()) e.gone = true;
  });
  // The first one had a letter in it. Whichever is the first.
  const letter = (i: number) => {
    const at = spots(r, 'bell')[i].clone().setY(r.box.min.y + 0.1);
    at.x += 1.1;
    r.item('ha-page-stopped', at);
  };
  if (r.get('letter')) letter(r.get('letter') - 1);
}

/** Until the Provost is there in person: a bell of the right size, that can be spoken to. */
async function standIn(r: Room) {
  const q = r.mark('provost'),
    body = r.m.part(() => {
      k.bell(r.m, 0, 4.9, 0, 4, { solid: true, tint: 0xc9b27c });
      r.m.box(0, 0, 0, 1.6, 0.9, 1.6, { ...k.felt, solid: 'cloth' });
    }, true),
    e = r.add<Entity>({ ...thingAt(q.at), node: body.node });
  r.m.place(body, ...own(r, q.at), q.yaw);
  if (r.flag('#provost')) return void r.item('toll', r.p(0, 0.1, 5));
  const h = hand(r, 'provost', () => e);
  handle(r, 'provost', r.p(0, 0, 4.2), 'Speak to the Provost', async () => {
    await h.before();
    if (r.flag('#provost')) return;
    await h.after();
    if (!r.flag('#provost')) r.done('#provost');
  }, () => !r.flag('#provost'), 3);
  once(r, '#provost', () => void r.item('toll', r.p(0, 0.1, 5)));
}
const thingAt = (at: T.Vector3) => ({ id: -1, kind: 'provost', tags: new Set() as Entity['tags'], pos: at.clone(), vel: new T.Vector3(), yaw: 0, radius: 2, height: 4.9, node: new T.Object3D(), gone: false, update() {} }) as unknown as Entity;

export default lives;
