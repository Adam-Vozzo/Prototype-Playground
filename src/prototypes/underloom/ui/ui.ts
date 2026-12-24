import { h } from '../../../lib/dom';
import type { Game, Ui } from '../game/types';

/** STAND-IN interface: a status line. The UI agent owns ui/ and style.css. */
export function makeUi(root: HTMLElement, _game: Game): Ui {
  const line = h('div', { class: 'ul-line', role: 'status' });
  root.append(line);
  let left = 0;
  return {
    busy: false,
    toast(text) {
      line.textContent = text;
      left = 3;
    },
    title(a, b) {
      line.textContent = `${a} · ${b}`;
      left = 4;
    },
    async talk(_who, lines) {
      for (const l of lines) {
        line.textContent = `${l.who}: ${l.text}`;
        left = 4;
        await new Promise((r) => setTimeout(r, 1500));
      }
    },
    async choose(_title, options) {
      return options[0]?.id ?? null;
    },
    async fade(mid) {
      await mid();
    },
    hint() {},
    update(dt) {
      if (left > 0 && (left -= dt) <= 0) line.textContent = '';
    },
    dispose() {
      line.remove();
    },
  };
}
