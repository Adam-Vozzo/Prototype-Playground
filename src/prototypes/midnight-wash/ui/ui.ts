import { h } from '../../../lib/dom';
import type { Game } from '../game';

/** Everything flat over the picture: title, garage, HUD, choices, parking, endings, settings. */
export class Ui {
  readonly root = h('div', { class: 'mw-ui' });
  private hudBox = h('div', { class: 'mw-hud' });
  private title: HTMLElement;
  constructor(private game: Game) {
    this.title = h('div', { class: 'mw-title' }, h('h1', {}, 'Midnight Wash'), h('button', { class: 'mw-go', type: 'button', onclick: () => game.begin() }, 'Start the night'));
    this.root.append(this.title, this.hudBox);
  }
  /** Called whenever game.phase changes. */
  phase(): void { this.title.hidden = this.game.phase !== 'title'; this.hudBox.hidden = this.game.phase !== 'drive'; }
  /** Per frame while driving. */
  hud(_dt: number): void {
    const s = this.game.sim, c = s.car;
    this.hudBox.textContent = `${Math.round(c.speed * 3.6)} km/h · nerve ${Math.round(c.nerve)} · heat ${Math.round(c.heat)} · body ${Math.round(c.body)}${s.duel.on ? ` · you ${Math.round(s.duel.you)} / them ${Math.round(s.duel.them)}` : ''}`;
  }
}
