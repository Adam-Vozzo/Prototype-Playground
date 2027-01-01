import { coastNames } from './tide.ts';
import { habitat, habitats } from './world.ts';
import { tuning } from './game.ts';
import type { Game } from './game.ts';
import { createTuning } from './tuning/tuning.js';
import { showTuningPanel } from './tuning/tuning-panel.js';
import { h } from '../../lib/dom';

export const build = '2027-01-01-w';
const defaults = { ...tuning };
type Range = [keyof typeof defaults, string, string, string, number, number, number];
const rows: Range[] = [
  ['speed', 'Movement', 'Run speed', 'px/s', 36, 220, 1],
  ['leap', 'Movement', 'Pounce speed', 'px/s', 120, 640, 5],
  ['flight', 'Movement', 'Air time', 's', .08, .4, .005],
  ['recharge', 'Movement', 'Recovery', 's', .34, 2, .01],
  ['ready', 'Encounters', 'Warning time', 's', .23, 1.2, .01],
  ['invulnerable', 'Encounters', 'Hurt protection', 's', .35, 3, .02],
  ['daylight', 'Growth', 'Forage time', 's', 8, 120, 1],
  ['endurance', 'Growth', 'Guardian patience', 's', 8, 90, 1],
  ['nourishment', 'Growth', 'Food value', '×', .25, 4, .05],
  ['darkness', 'Light', 'Night shade', '%', 0, 1, .01],
  ['dapple', 'Light', 'Dappled sun', '%', 0, 2, .01],
];

export function setup(wrap: HTMLElement, get: () => Game, signal: AbortSignal) {
  const controls = createTuning({ game: 'Moltwood', build, test: true,
    settings: rows.map(([id, tab, label, unit, min, max, step]) => ({ id, tab, label, unit, min, max, step, default: defaults[id] })),
  });
  const apply = (key: string, newValue: unknown) => {
    const k = key as keyof typeof defaults;
    if (!(k in tuning) || typeof newValue !== 'number') return;
    const g = get();
    if ((k === 'daylight' && !g.boss) || (k === 'endurance' && g.boss)) {
      g.timer = Math.max(.05, g.timer + newValue - tuning[k]);
    }
    tuning[k] = newValue;
  };
  for (const row of rows) apply(row[0], controls.values[row[0]]);
  const stop = controls.on(apply);
  wrap.classList.add('mw-studio');
  wrap.append(h('small', { class: 'mw-stamp' }, 'Moltwood · ' + build));
  const panel = showTuningPanel(controls, {
    parent: wrap, arrows: 'game',
    place() {
      const { hero, land, day } = get();
      return (land.coast?coastNames:habitats)[habitat(land, hero.x, hero.y)] + ', day ' + (day + 1);
    },
  });
  signal.addEventListener('abort', () => { panel.remove(); stop(); Object.assign(tuning, defaults); }, { once: true });
}
