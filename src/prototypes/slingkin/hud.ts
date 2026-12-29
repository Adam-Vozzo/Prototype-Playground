import { ArrowUpRight, Flag, LockKeyhole, Map, Pause, RotateCcw, Sprout } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { atlas, button, hubName, numberOf, type Actions, type Panel } from './atlas';
import { journey } from './course';
import type { firstContact, Shot } from './physics';
import { zoneSize, type Progress } from './progress';
import { hubInterface } from './hub';
import { paint } from './devices';
import { diamond } from './sprites';
import { friendIcon } from './models';
import { surface } from './stack';
import { zones } from './zones';

export type { Panel };

// A little hand demonstrates a press, drag and release in the playfield.
// It has no hit area and never writes to the real aim or flight state.
function idleGuide() {
  const ctx = surface(15, 17);
  const rows = [
    '....kkk........', '...kwwwk.......', '...kwwwk.......', '...kwwwk.......',
    '...kwwwkkk.....', '...kwwwkwwkkk..', '...kwwwkwwkwwk.', '.kkkwwwkwwkwwkk',
    'kwwkwwwwwwwwwwk', 'kwwwwwwwwwwwwwk', '.kwwwwwwwwwwwwk', '..kwwwwwwwwwwsk',
    '...kwwwwwwwwssk', '....kssssssssk.', '....kkkkkkkkkk.', '....kwwwwwwwwk.', '....kkkkkkkkkk.',
  ];
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    ctx.fillStyle = c === 'w' ? '#fff' : c === 'k' ? '#000' : '#acacac';
    ctx.fillRect(x, y, 1, 1);
  }));
  const el = h('div', { class: 'sk-idle', hidden: true, 'aria-hidden': 'true' },
    h('i'), h('b'), ctx.canvas, h('span', {}, 'Pull back to launch'));
  function position(x: number, y: number, w: number, h: number, dx: number, dy: number) {
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    el.style.setProperty('--travel', Math.hypot(dx, dy) + 'px');
    el.style.setProperty('--angle', Math.atan2(dy, dx) + 'rad');
    el.style.setProperty('--pull-x', Math.round(dx) + 'px');
    el.style.setProperty('--pull-y', Math.round(dy) + 'px');
    el.style.setProperty('--below', Math.max(54, dy + 36) + 'px');
    el.style.setProperty('--label-x', Math.max(96 - x, Math.min(0, w - 96 - x)) + 'px');
    el.classList.toggle('sk-label-above', y + Math.max(54, dy + 36) + 40 > h);
    el.hidden = false;
  }
  return { el, position };
}

export function hud(root: HTMLElement, actions: Actions) {
  const stage = h('canvas', { class: 'sk-view', tabindex: 0, 'aria-label':
    'Pull the sprout back and release to launch. Tap anywhere on the playfield to stop a slide. Drag the background or press Q and E to rotate. Scroll, pinch or use plus and minus to zoom. Press 0 to reset zoom. Aim with the arrow keys and launch or catch with Space.' });
  const courseLabel = h('div', { class: 'sk-course' });
  const shotCount = h('strong'), par = h('strong'), gems = h('strong');
  const task = h('div', { class: 'sk-goal' });
  const friend = h('span', { class: 'sk-friend' }, friendIcon(24));
  const score = h('div', { class: 'sk-score' },
    h('span', {}, 'Shots ', shotCount), h('span', { class: 'sk-par' }, h('span', {}, 'Par '), par), h('i'),
    h('span', { class: 'sk-count', 'aria-label': 'Gems collected' }, diamond(), gems, h('small', {}, '/ 3')), friend);
  const home = button('Orchard', Sprout, actions.visit, true);
  const menu = h('div', { class: 'sk-actions' }, home,
    button('Map', Map, () => actions.open('map'), true),
    button('Retry', RotateCcw, actions.retry, true),
    button('Pause', Pause, () => actions.open('pause'), true));
  const hub = hubInterface(actions);
  const powerLevel = h('div');
  const value = h('b');
  const prediction = h('span', {}, 'Power');
  const power = h('div', { class: 'sk-power', hidden: true }, prediction, h('div', {}, powerLevel), value);
  const notice = h('span', { class: 'sk-notice', hidden: true });
  const live = h('div', { role: 'status', class: 'sk-live' });
  const guide = idleGuide();
  const dialog = h('dialog', { class: 'sk-dialog', 'aria-labelledby': 'sk-title' });
  const center = h('div', { class: 'sk-center' }, score, task);
  const top = h('div', { class: 'sk-top' }, courseLabel, center, menu);
  const chain = h('div', { class: 'sk-chain', hidden: true, 'aria-hidden': 'true' });
  const bottom = h('div', { class: 'sk-bottom' }, power, notice, chain);
  const ui = h('div', { class: 'sk', 'data-bare': '' }, stage, hub.el, top, guide.el, bottom, dialog, live);
  root.append(ui);
  const panels = atlas(root, dialog, actions);
  let current = 0;
  let shots = 0, taken = 0, found = false;

  function updateCourse(index: number) {
    current = index;
    chain.hidden = true;
    courseLabel.classList.toggle('sk-challenge', !!journey[index].bonus);
    home.title = hubName(index);
    home.setAttribute('aria-label', home.title);
    const { name, par: target } = journey[index], zone = Math.floor(index / zoneSize);
    const { tint, name: region } = zones[zone];
    ui.style.setProperty('--tint', tint);
    hub.el.hidden = true;
    top.hidden = false;
    courseLabel.replaceChildren(h('div', {},
      h('div', { class: 'sk-world' }, region),
      h('h1', {}, h('span', {}, numberOf(index)), name)));
    par.textContent = String(target);
    live.textContent = name + '. Par ' + target;
  }

  function visit(island: boolean) {
    chain.hidden = true;
    top.hidden = true;
    hub.el.hidden = false;
    live.textContent = island ? 'Bonus island. Select a gate or land there. The middle portal returns to the Orchard.' :
      'Orchard. Land on a gate or select it to play. Page Up and Page Down change groves. M opens the map.';
  }

  function updateScore(strokes: number, count: number, rescued: boolean, goal: { locked: boolean; label: string }) {
    shotCount.textContent = String(shots = strokes);
    gems.textContent = String(taken = count);
    found = rescued;
    friend.classList.toggle('sk-empty', !rescued);
    friend.setAttribute('aria-label', rescued ? 'Friend rescued' : 'Friend still out there');
    if (task.textContent !== goal.label) {
      task.replaceChildren(icon(goal.locked ? LockKeyhole : Flag, 16), goal.label);
      live.textContent = journey[current].name + '. ' + goal.label;
    }
  }

  // Count actual contacts, never the predicted path. The dots use the
  // colours of the plates the player just linked together.
  function combo(shot: Shot, index: number) {
    if (!index || shot.events[index].kind === 'thorn') return;
    const hits = shot.events.slice(0, index + 1);
    chain.hidden = false;
    chain.replaceChildren(...hits.map(({ kind }) => h('i', { style: 'background:#' + paint[kind].toString(16) })),
      h('b', {}, '×' + hits.length));
    chain.getAnimations().forEach(a => a.cancel());
    const frames = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? [{ opacity: 1 }, { opacity: 1 }]
      : [{ transform: 'scale(1.2)' }, { transform: 'scale(1)', opacity: 1, offset: .12 },
        { opacity: 1, offset: .8 }, { opacity: 0 }];
    const pop = chain.animate(frames, 1050);
    pop.onfinish = () => { chain.hidden = true; };
  }

  function hint(amount?: number, message?: string, preview?: ReturnType<typeof firstContact>) {
    power.hidden = amount === undefined;
    notice.hidden = !message;
    if (amount !== undefined) {
      const percent = Math.round(amount * 100) + '%';
      const missed = !!preview?.miss;
      power.classList.toggle('sk-danger', missed);
      if (missed) prediction.replaceChildren(icon(ArrowUpRight, 17), 'Miss');
      else prediction.textContent = preview?.pad || 'Power';
      powerLevel.style.width = percent;
      value.textContent = percent;
    }
    if (message) notice.textContent = live.textContent = message;
  }

  function panel(which: Panel, state: Progress, milestone: string, finale: boolean, back = false) {
    panels.show(which, state, current, shots, taken, found, milestone, finale, back);
  }

  // Re-enter the world through a short staggered wipe, without delaying input.
  function reveal() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const curtain = h('div', { class: 'sk-curtain', 'aria-hidden': 'true' });
    for (let i = 0; i < 10; i++) curtain.append(h('i', { style: '--index:' + i }));
    ui.querySelector('.sk-curtain')?.remove();
    ui.append(curtain);
    curtain.lastElementChild?.addEventListener('animationend', () => curtain.remove(), { once: true });
  }
  return { stage, top, center, bottom, dialog, guide, combo, visit, hub, reveal, updateCourse, updateScore, hint, panel,
    announce(message: string) { live.textContent = message; } };
}
