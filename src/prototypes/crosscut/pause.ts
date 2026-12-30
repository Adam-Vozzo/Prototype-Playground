import { h, useStyles } from '../../lib/dom';
import type { createCues } from './sound';
import type { Tuning } from './tuning/tuning.js';
import css from './pause.css?inline';

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (seconds: number) => Math.floor(seconds / 60) + ':' + pad(Math.floor(seconds % 60));

export function createPause(stage: HTMLElement, field: HTMLElement, sound: ReturnType<typeof createCues>,
  tuning: Tuning, signal: AbortSignal, pauseChanged: (paused: boolean) => void, otherCourt?: HTMLAnchorElement) {
  useStyles(css, signal);
  const pause = h('button', {
    type: 'button', class: 'cc-pause', title: 'Pause (Esc)', 'aria-label': 'Pause', 'aria-keyshortcuts': 'Escape',
  }, h('i'));
  const number = h('span', { class: 'cc-number' });
  const title = h('strong', { 'aria-live': 'polite' });
  const skip = h('button', { type: 'button', class: 'cc-skip' }, 'Skip Track', h('i'));
  const resume = h('button', { type: 'button', class: 'cc-resume', autofocus: true }, 'Resume', h('kbd', {}, 'Esc'));
  const meter = h('i');
  const elapsed = h('span'), duration = h('span');
  const music = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': 'Music volume' });
  const value = h('span');
  const dialog = h('dialog', { class: 'cc-menu', 'aria-label': 'Duel paused' },
    h('div', { class: 'cc-pause-title' }, h('i'), 'Paused', h('i')),
    h('div', { class: 'cc-jukebox' },
      h('div', { class: 'cc-track' },
        h('div', { class: 'cc-song' }, number, title), skip),
      h('div', { class: 'cc-timeline' }, elapsed, h('div', {}, meter), duration),
      h('label', { class: 'cc-mix' }, 'Music', music, value)),
    resume, otherCourt);
  field.append(pause);
  stage.append(dialog);

  function refresh() {
    const song = sound.playlist.info;
    const silenced = !tuning.values['fx.enabled'] || !tuning.values['fx.volume'] || !tuning.values['music.volume'];
    const label = (silenced ? 'Muted' : 'Track') + '  ' + pad(song.position) + ' / ' + pad(song.count);
    if (number.textContent !== label) number.textContent = label;
    if (title.textContent !== song.title) title.textContent = song.title;
    elapsed.textContent = clock(song.elapsed);
    duration.textContent = song.duration ? clock(song.duration) : '–:––';
    meter.style.transform = 'scaleX(' + (song.duration ? song.elapsed / song.duration : 0) + ')';
    music.value = String(Math.round(tuning.values['music.volume'] * 100));
    value.textContent = music.value + '%';
  }

  let timer = 0;
  function open() {
    if (dialog.open) return;
    pauseChanged(true);
    sound.open();
    refresh();
    dialog.showModal();
    timer = window.setInterval(refresh, 200);
  }
  function close() {
    if (!dialog.open) return;
    window.clearInterval(timer);
    dialog.close();
    pause.blur();
    pauseChanged(false);
  }

  pause.addEventListener('click', open, { signal });
  resume.addEventListener('click', close, { signal });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); }, { signal });
  dialog.addEventListener('contextmenu', event => event.preventDefault(), { signal });
  skip.addEventListener('click', () => { sound.playlist.skip(); refresh(); }, { signal });
  music.addEventListener('input', () => {
    tuning.set('music.volume', Number(music.value) / 100);
    refresh();
  }, { signal });
  signal.addEventListener('abort', () => window.clearInterval(timer), { once: true });

  return { open, get paused() { return dialog.open; } };
}
