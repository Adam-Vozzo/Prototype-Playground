import { Check, DoorOpen, Flag, Play, Settings2, Wrench } from 'lucide';
import { h } from '../../../../lib/dom';
import { icon } from '../../../../lib/icon';
import { effects } from '../../run/change';
import { HABITS, type Tag } from '../../run/parts';
import { yen } from '../../run/run';
import { carById, type Settings as Set_ } from '../../run/save';
import { button, el, nightDots, press, text } from '../bits';
import { card, heading, inked, item, menu, stat } from '../kit';
import { partSketch } from '../things';
import { type Desk, named, pips, sure } from './common';

export const settings = (d: Desk): HTMLButtonElement => { const b = button('Settings', () => { b.focus({ preventScroll: true }); d.click('page'); d.open(settingsPage(d)); }, { kind: 'bare' }); return b; };
function slider(name: string, value: number, lo: number, hi: number, show: (v: number) => string, on: (v: number) => void): HTMLElement {
  const out = h('output', {}, show(value)), i = h('input', { type: 'range', min: lo, max: hi, step: 0.05, value, 'aria-label': name });
  i.addEventListener('input', () => { const v = Number(i.value); out.textContent = show(v); on(v); });
  return h('label', { class: 'mw-slide' }, h('span', {}, name), i, out);
}
function toggle(name: string, on: boolean, set: (v: boolean) => void): HTMLElement {
  const b = h('button', { type: 'button', class: 'mw-switch', 'aria-pressed': String(on) }, h('span', {}, name), h('i', { 'aria-hidden': 'true' }, icon(Check, 16)));
  b.addEventListener('click', () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(v)); set(v); }); return b;
}
function controls(d: Desk): HTMLElement {
  let heard = 0; const s: Set_ = d.game.save.set, did = (): void => { d.apply(); d.game.keep(); }, pct = (v: number): string => `${Math.round(v * 100)}%`;
  const unit = (u: Set_['units'], word: string): HTMLElement => { const i = h('input', { type: 'radio', name: 'mw-units', value: u, checked: s.units === u }); i.addEventListener('change', () => { s.units = u; did(); }); return h('label', { class: 'mw-seg' }, i, h('span', {}, word)); };
  return el('mw-controls',
    slider('Music', s.music, 0, 1, pct, (v) => { s.music = v; did(); }), slider('Sound', s.sound, 0, 1, pct, (v) => { s.sound = v; did(); const now = performance.now(); if (now - heard > 140) { heard = now; d.click('move'); } }), slider('Steering', s.steer, 0.6, 1.6, (v) => (v < 0.85 ? 'Slow' : v > 1.2 ? 'Fast' : 'Normal'), (v) => { s.steer = v; did(); }),
    toggle('Camera shake', s.shake, (v) => { s.shake = v; did(); }), toggle('Automatic gas', s.auto, (v) => { s.auto = v; did(); }),
    h('fieldset', { class: 'mw-units' }, h('legend', {}, 'Speed in'), unit('kmh', 'km/h'), unit('mph', 'mph')));
}
/** The one settings page, from the title and from pause. */
export function settingsPage(d: Desk): HTMLElement {
  const done = button('Done', () => { d.click('back'); d.close(); }, { kind: 'go', auto: true });
  return inked('mw-settings', [heading('Settings'), controls(d), el('mw-foot', done)], [card('mw-howto', null, text('h3', '', 'Controls'), hands(d.mode))]);
}
/** What everything's on, for the hands in use. */
const hands = (m: Desk['mode']): HTMLElement => {
  const rows: [Parameters<typeof press>[1], string][] = m === 'touch' ? [['steer', 'Steer'], ['boost', 'Boost'], ['slide', 'Slide'], ['flash', 'Race a rival'], ['look', 'Look back']]
    : [['steer', 'Steer'], ['go', 'Gas'], ['brake', 'Brake'], ['boost', 'Boost'], ['slide', 'Slide'], ['flash', 'Race a rival'], ['look', 'Look back']];
  return h('dl', { class: 'mw-hands' }, ...rows.map(([k, what]) => h('div', {}, h('dt', {}, press(m, k)), h('dd', {}, what))));
};
const build = (d: Desk): HTMLElement => {
  const run = d.game.run; if (!run.parts.length) return el('mw-build is-none', icon(Wrench, 20), text('p', '', 'Win a race or stop at a rest area to fit your first part.'));
  const tags = [...run.tags()].sort((a, b) => b[1] - a[1]);
  return el('mw-build', h('ul', { class: 'mw-fitted' }, ...run.fitted().map((p) => h('li', {}, partSketch(p.id, 44), el('', text('b', '', p.name), text('span', '', effects(p)))))),
    tags.some(([, n]) => n > 1) && el('mw-habits', ...tags.filter(([, n]) => n > 1).slice(0, 4).map(([t, n]) => habitLine(t, n))));
};
/** How far along a set is. Done, it says what it does. */
function habitLine(t: Tag, n: number): HTMLElement {
  const H = HABITS[t], all = Math.min(3, n), line = el(`mw-habitline${all === 3 ? ' is-on' : ''}`, pips(all, 3), text('span', '', all === 3 ? effects(H) : `One more part: ${effects(H)}`)); line.setAttribute('aria-label', `${H.word} set, ${all} of 3: ${effects(H)}`); return line;
}
export function pausePage(d: Desk, resume: () => void): HTMLElement {
  const { game } = d, { run, sim } = game, tall = innerHeight > innerWidth, won = run.points().reduce((t, x) => t + x.n, 0), c = carById(run.car), max = sim.car.stats.bodyMax, whole = Math.round(Math.max(0, sim.car.body / max) * 100);
  const quit = item('Give up', Flag, () => { if (!sure(quit, won ? `End it with ${won} points?` : 'End this night?')) { d.click('deny'); return; } d.click('back'); game.quit(); d.home(); });
  const set = item('Settings', Settings2, () => { set.focus({ preventScroll: true }); d.click('page'); d.open(settingsPage(d)); });
  const mine = card('mw-mycar', named(el('mw-shot', d.shot(Math.min(440, innerWidth - 40), tall ? (innerHeight < 640 ? 84 : 150) : innerHeight < 481 ? 104 : 168)), `Your car, condition ${whole}%`),
    el('mw-mycar-top', text('h3', '', c.name), stat('Condition', `${whole}%`, whole < 35 ? 'is-low' : ''), stat('Money', `¥${yen(run.cash)}`), stat('Points', String(won))), build(d));
  return inked('mw-over-road mw-pausing', [heading('Paused'), el('mw-far', text('span', 'mw-label', 'Progress'), nightDots(run.leg.id)),
    menu(item('Drive on', Play, resume, { first: true }), set, game.kept && item('Save and quit', DoorOpen, () => { d.click('back'); d.home(); }), quit)], [mine]);
}
