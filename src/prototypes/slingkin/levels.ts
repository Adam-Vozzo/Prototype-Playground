import { ArrowLeft, Play, Volume2, VolumeX } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import type { Actions } from './atlas';
import { courtyard, wordmark } from './title';
import { zoneSize, type Progress } from './progress';

export function intro(state: Progress, actions: Actions, library: boolean) {
  const yard = courtyard(state);
  yard.select(Math.floor(state.level / zoneSize));
  const sound = h('button', { type: 'button', class: 'sk-btn sk-intro-audio', onclick: () => { actions.toggle(); update(); } });
  function update() {
    sound.title = state.audio ? 'Sound on' : 'Sound off';
    sound.setAttribute('aria-label', sound.title);
    sound.replaceChildren(icon(state.audio ? Volume2 : VolumeX, 22));
  }
  update();
  return h('div', { class: 'sk-intro' },
    library ? h('a', { href: '#/', class: 'sk-library', 'aria-label': 'Back to library' }, icon(ArrowLeft, 22)) : null,
    sound, h('h1', { id: 'sk-title', 'aria-label': 'Slingkin' }, wordmark()),
    yard.canvas,
    h('button', { class: 'sk-btn sk-primary', type: 'button', onclick: () => actions.visit() },
      icon(Play, 23), 'Play'));
}
