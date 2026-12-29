/** What has just been given, and what has just been learned: a picture, a name, one line, and how to use it. Low down, and it never stops you. */
import { h } from '../../../lib/dom';
import type { Game, PlanItemKind } from '../game/types';
import { notions } from '../sim/notions';
import { heads, stitches } from '../world/plan/stitches';
import { bit } from './bits';
import { mark } from './map/glyphs';
import { curl, say } from './parts';
import { requirement } from './requirements';
import { headPicture, hung, motif } from './smock';

interface Card {
  kind: string;
  name: string;
  line: string;
  how?: string;
  early?: boolean;
  /** Seconds it holds back, for whoever has something to look at first. */
  after?: number;
  picture?: HTMLElement;
  done?: () => void;
}
/** Which keys a stitch is worked with. The figure in the air shows the rest. */
const keysFor: Record<string, string> = {
  running: '{dash} to dash, then {crouch} to slide',
  tacking: 'Hold {aim}, and let go',
  catch: '{line}',
  ladder: '{jump} at a wall, and again off it',
  bell: 'Keep {jump} held as you fall',
  toll: '{toll}',
  wick: '{wick}',
  plumb: '{crouch} under water',
  bias: 'Fall, then {jump}',
  unpick: 'Hold {use} on red thread',
};
const idOf = (list: Record<string, { name: string }>, name: string) => Object.keys(list).find((k) => list[k].name === name);

export function makeCards(host: HTMLElement, game: Game) {
  const { input } = game;
  const box = h('div', { class: 'ul-got', role: 'status' });
  host.append(box);
  const waiting: Card[] = [];
  let now: Card | null = null,
    left = 0;
  function show(c: Card) {
    now = c;
    // long enough to read twice, unless there is another behind it
    left = (c.kind === 'stitch' ? 3 : 2.2) + Math.min(5, (c.name.length + c.line.length + (c.how?.length ?? 0)) * 0.035);
    box.dataset.kind = c.kind;
    box.classList.toggle('is-early', !!c.early);
    box.replaceChildren(
      ...(c.picture ? [c.picture] : []),
      h('div', { class: 'ul-got-words' }, h('p', { class: 'ul-got-name' }, c.name), h('p', { class: 'ul-got-line' }, curl(/[.!?]['’]?$/.test(c.line) ? c.line : c.line + '.')), c.how && h('p', { class: 'ul-got-how' }, ...say(c.how, input))),
    );
    void box.offsetWidth;
    box.classList.add('is-in');
  }
  const add = (c: Card) => {
    waiting.push(c);
    if (now) left = Math.min(left, 1.1);
  };
  return {
    get up() {
      return !!now;
    },
    got(item: { kind: PlanItemKind; name: string; line: string; how?: string; after?: number }) {
      const id = item.kind === 'notion' ? idOf(notions, item.name) : item.kind === 'head' ? idOf(heads, item.name) : undefined;
      const picture =
        item.kind === 'notion' && id ? hung(bit(id), 3) : item.kind === 'head' && id ? hung(headPicture(id), 2) : item.kind === 'pin' ? mark('ball', '#e2c9a0', 4, true) : mark('item', '#e6dcc0', 4);
      const need = item.kind === 'notion' && id ? requirement(game, id) : null;
      if (!need?.note) return add({ ...item, picture });
      add({ ...item, picture, early: need.early, line: need.effect, how: need.early ? item.how ?? need.note : `${need.note} ${item.how ?? ''}` });
    },
    /** Resolves when it has been up long enough to read. */
    stitch: (id: string) =>
      new Promise<void>((done) => {
        const s = stitches[id];
        if (!s) return done();
        add({ kind: 'stitch', name: s.name, line: `${s.gives} ${s.leads}`, how: keysFor[id], picture: hung(motif(id), 3), done });
      }),
    /** `hold`: something has the screen, so nothing begins and nothing runs out. */
    update(dt: number, hold: boolean) {
      box.classList.toggle('is-off', hold);
      if (hold) return;
      if (now) {
        if ((left -= dt) > 0) return;
        now.done?.();
        now = null;
        box.classList.remove('is-in');
        left = 0.26;
        return;
      }
      if ((left -= dt) > 0) return;
      if (waiting[0]?.after && (waiting[0].after = Math.max(0, waiting[0].after - dt))) return;
      const c = waiting.shift();
      if (c) show(c);
    },
  };
}
