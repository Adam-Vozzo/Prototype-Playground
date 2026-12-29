/**
 * The rooms at the end of the way, in which nearly everything is the story's: the live halves of roll.names, roll.office, roll.core,
 * reed.rowend, reed.fell and reed.hook. Whoever builds one leaves the marks named beside it, and calls it from the region's index:
 *
 *   names: (r) => last.names(r),
 */
import * as T from 'three';
import { boss } from '../bosses';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import type { Fight, Voice } from '../bosses/fight';
import { person as body, type Person } from '../people/people';
import type { Room } from '../world/types';
import { ending } from './ending';
import { says, talks } from './hands';
import { now } from './now';
import { person } from './people';
import { directorOf, scene, seen } from './scenes';
import { helped } from './where';

/** Somewhere to put a hand. */
function hold(r: Room, name: string, at: V3, label: string, use: () => unknown, ready: () => boolean) {
  let busy = false;
  return r.add({
    ...thing(name, new T.Object3D(), ['interact'], at.clone()),
    name,
    radius: 0.6,
    height: 0.4,
    interact: {
      label,
      radius: 2.6,
      ready: () => !busy && !r.game.ui.busy && !directorOf(r.game).on && ready(),
      async use() {
        busy = true;
        try {
          await use();
        } finally {
          busy = false;
        }
      },
    },
    update() {},
  });
}
const flat = { tex: 'plain', solid: false } as const;

/** crown.roost: the Old Kite has no words, but it stops and looks when it hears its chick. Give it what `boss(r, 'kite')` gave back. */
export function kite(r: Room, fight: Fight | null) {
  if (!fight) return;
  const found = scene(r, 'kite.found', { who: fight.body.core });
  fight.voice = { before: async () => {}, says() {}, turn: () => ((fight.body.core.yaw = fight.yaw), found.play()), after: async () => {}, settle() {} };
}

export const last = {
  /** Marks 'list-top', 'list', 'list-cam'. The page is the room's, `ro-page-names`. */
  names(r: Room) {
    if (r.flag('#truth')) return;
    const at = r.mark('list').at,
      truth = scene(r, 'truth');
    let left = 0.5;
    // The page first: that lies there for all to see. Then the list it is about.
    r.todo(() => (!r.flag('#truth') && now(r.game).page('names') ? [{ id: 'list', at, wide: 1.2 }] : []));
    // It is the page that says it, so not before that has been read, and put away.
    r.every((dt) => {
      if (r.flag('#truth') || (left -= dt) > 0 || r.game.ui.busy || !now(r.game).page('names') || r.game.player.pos.distanceTo(at) > 7) return;
      left = 1;
      void truth.play();
    });
  },
  /** Mark 'snell', on his chair. */
  async office(r: Room) {
    scene(r, 'snell.office', { on: 'enter', who: await person(r, 'snell', r.mark('snell')) });
  },
  /** Marks 'core' (the first cloth) and 'loom' (up, where the thread goes). */
  core(r: Room) {
    const at = r.mark('core').at,
      let_go = scene(r, 'core'),
      n = () => now(r.game),
      ready = () => r.is('#caught+#truth+#dyer+#provost+#treadler+#reader');
    const piece = r.read('ro-core-thread', at, { title: 'The First Cloth', sort: 'PRACTICE PIECE', tone: 'use', text: '' }, 0.7),
      plain = piece.scan!;
    piece.scan = () => ({
      ...plain(),
      text: r.flag('#row')
        ? 'You let go and the loom wove the last row. A pinhole marks the place where your thread went through the cloth.'
        : r.flag('#caught')
          ? 'The thread round your wrist starts here. A child stitched it into the corner of this cloth, no bigger than a handkerchief.'
          : 'A child stitched one thread into the corner of this cloth. It runs up through the roof, pulled tight.',
      facts: r.flag('#row') ? ['The loom has woven the last row.'] : [`People still holding the loom: ${4 - n().hands + (r.flag('#caught') ? 1 : 0)}`, r.flag('#caught') ? 'You are holding the stitch.' : 'The loose stitch is still in the Creel.'],
    });
    if (r.flag('#row')) return;
    const e = hold(r, 'thread', at, 'Let go of the stitch', async () => (await let_go.play()) && (e.gone = true), ready);
  },
  /** Seven marks 'help', beside the steps they hold out: Hob, Wray, the Three, Pim, Madder, Quillon, Oakum. Whoever wasn't helped isn't there. */
  async rowend(r: Room) {
    const at = r.marks('help');
    for (const [i, h] of helped.entries()) {
      if (!at[i]) break;
      const p = await person(r, h.who, at[i], { when: () => h.when(now(r.game)) });
      if (p.entity) p.entity.interact = undefined;
      await r.breath();
    }
  },
  /** Marks 'snell' (see bosses/snell.ts for the ground it wants) and 'folded'. */
  async fell(r: Room) {
    const { game } = r,
      home = r.mark('snell');
    let him: Person | null = null;
    const clothes = r.has('folded') ? folded(r) : null;
    if (!r.flag('#finisher') && !seen(game, 'snell.fell')) {
      // Until he has been asked, he is as he always is.
      him = r.add(await body(game, 'snell', home.at, home.yaw));
      him.interact = undefined;
    }
    clothes?.(!him);
    /** He is folded into the one who fights when the last glove is off. */
    const swap = (core: Entity | null) => {
      // The camera veil only cuts away nearby surfaces. Hide the whole
      // fighting figure until the speaking one has taken off both gloves.
      if (core?.skin) core.skin.uniforms.uFade.value = him ? -1 : 1;
    };
    const voice = (core: () => Entity | null): Voice => ({
      async before() {
        if (!him) return void says(game, 'snell', 'again', core());
        await scene(r, 'snell.fell', { who: him }).play();
        him.gone = true;
        him = null;
        swap(core());
        clothes?.(true);
      },
      says: (moment) => void says(game, 'snell', moment, core()),
      turn: async () => false,
      async after() {
        await scene(r, 'snell.stopped', { who: core() }).play();
        game.done('#finisher');
      },
      settle() {
        const e = core();
        if (e) talks(game, e, 'snell');
      },
    });
    const f = await boss(r, 'snell', { voice });
    if (f && him) swap(f.body.core);
  },
  /** Marks 'edge', 'shears', 'hook-cam', and nine 'corner'. */
  hook(r: Room) {
    // The friends bring the shuttle to the gold stripe just shy of the loose end.
    r.game.area.spawns.shuttle = { pos: r.p(1, 0.06, 7.75), yaw: 0 };
    hold(r, 'edge', r.mark('edge').at, 'Choose what happens to the cloth', () => ending(r), () => r.flag('#finisher'));
  },
};

/** His coat, his hat on it and his gloves on that, put down square. Returns what shows them. */
function folded(r: Room) {
  const { m } = r,
    { at, yaw } = r.mark('folded'),
    o = r.p(0, 0, 0),
    part = m.part(() => {
      m.box(0, 0, 0, 0.78, 0.07, 0.56, { ...flat, tint: 0x77787e, cell: 99 });
      m.box(0, 0.07, 0.01, 0.74, 0.06, 0.52, { ...flat, tint: 0x82838a, cell: 99 });
      m.box(0, 0.13, 0.02, 0.7, 0.04, 0.47, { ...flat, tint: 0x8f9097, cell: 99 });
      m.lathe(-0.05, 0.17, 0, [[0, 0.27], [0.03, 0.27], [0.035, 0.16], [0.2, 0.145], [0.21, 0]], 10, { ...flat, tint: 0x6d6e75, cell: 99 });
      for (const x of [0.2, 0.27]) m.box(x, 0.17, 0.12, 0.06, 0.02, 0.2, { ...flat, tint: 0xe6dfcd, cell: 99 });
    });
  m.place(part, at.x - o.x, at.y - o.y, at.z - o.z, yaw);
  return (on: boolean) => (part.node.visible = on);
}
