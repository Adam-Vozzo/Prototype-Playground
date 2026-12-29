import { ArrowRight, Sparkles, Star } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { arrows, levelMeter, pointerHand, portrait, tile } from './art';
import { handleSwipes } from './board';
import { bonusBadge } from './bonus';
import type { Direction } from './engine';

interface LessonActions {
  finish: () => void;
  leave: () => void;
  sound: () => void;
  sync: () => void;
  motion: () => boolean;
}

// Practice has its own board. Swiping in it never spends a move, gives points,
// or overwrites the child's saved adventure.
export function lesson(actions: LessonActions, firstGame: boolean) {
  const heading = h('h2', { 'aria-live': 'polite' });
  const tip = h('span', { class: 'cs-sr', role: 'status' });
  const meter = levelMeter();
  const area = h('div', { class: 'cs-practice-grid' });
  const example = h('div', { class: 'cs-practice-example', 'aria-hidden': 'true' });
  const buttons = h('div', { class: 'cs-practice-controls' });
  const skip = h('button', { class: 'cs-skip', onclick: actions.leave }, firstGame ? 'Skip' : 'Back');
  const steps = h('div', { class: 'cs-dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const element = h('section', { class: 'cs-lesson cs-frame' },
    h('div', { class: 'cs-statline' }, steps, skip), heading, tip, area, example, meter.element, buttons);
  const cells = Array.from({length: 9}, () => h('div', { class: 'cs-cell' }));
  // After a pause, trace the swipe across the pair with a pixel hand.
  const hand = pointerHand('cs-demo');
  area.append(...cells);
  let step = 0;
  const moveButton = h('button', { class: 'cs-btn cs-primary' });
  buttons.append(moveButton);
  const next = () => step === 0 ? 'left' : 'up';
  const score = (stars: number) => meter.set(stars, 4, 'Practice stars');
  const star = () => icon(Star, 24, 'cs-practice-star');

  function coach() {
    heading.textContent = step === 2 ? 'Bonus star!' : 'Slide ' + next();
    skip.hidden = step === 2;
    buttons.hidden = step < 2;
    tip.textContent = step === 0 ? 'Match the two green Spriggles for one star.'
      : step === 1 ? 'Match the two blue Gillips for two stars and a bonus star.'
      : 'Two stars for the pair and one more for the badge. You made Cindercub!';
    example.replaceChildren(...Array.from({length:step ? 3 : 1}, star));
    Array.from(steps.children).forEach((dot, i) => dot.classList.toggle('lit', step >= i));
    cells.forEach(cell => {
      cell.replaceChildren();
      cell.classList.remove('cs-highlight');
    });
    if (step < 2) {
      const dir = next();
      hand.dataset.slide = dir;
      area.append(hand);
      cells[0].append(tile(4));
      cells[6].append(step ? tile(4, false, 1, true) : tile(2));
      if (!step) cells[8].append(tile(2));
      cells[6].classList.add('cs-highlight');
      cells[step ? 0 : 8].classList.add('cs-highlight');
      cells[step === 0 ? 7 : 3].append(h('button', {
        class: 'cs-practice-arrow', 'data-direction': dir, 'aria-label': 'Slide ' + dir, onclick: () => advance(dir),
      }, icon(arrows[dir], 30)));
    } else {
      area.classList.add('cs-practice-done');
      area.replaceChildren(portrait(8), h('div', {}, icon(Sparkles, 22), 'Cindercub'),
        h('span', { class: 'cs-grow-demo', 'aria-label': 'Match critters to evolve them' },
          portrait(8), portrait(8,false,false,6), portrait(8,false,false,12)));
      moveButton.replaceChildren(firstGame ? 'See the map' : 'Got it!', icon(ArrowRight, 22));
    }
  }

  // Count each reward on landing. Skip stale arrivals if the child swipes
  // again immediately or leaves practice before the stars reach the meter.
  function collect(x: number, y: number, count: number, bonus = false) {
    const turn = step;
    const token = h('span', {class:'cs-practice-token', 'aria-hidden':'true'}, bonus ? bonusBadge() : star());
    element.append(token);
    const frame = element.getBoundingClientRect();
    const goal = meter.element.querySelector('svg')!.getBoundingClientRect();
    const dx = goal.left + goal.width / 2 - x, dy = goal.top + goal.height / 2 - y;
    token.style.left = x - frame.x - element.clientLeft + 'px';
    token.style.top = y - frame.y - element.clientTop + 'px';
    const flight = token.animate([
      { transform: 'scale(.5)', opacity: 0 },
      { transform: 'translate(0,-10px) scale(1.3)', opacity: 1, offset: .23 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.85)', opacity: 1 },
    ], { delay: bonus ? 510 : 150, duration: 460, easing:'ease-in-out', fill:'both' });
    flight.onfinish = () => {
      token.remove();
      if (step === turn && element.isConnected) score(count);
    };
  }

  function advance(direction: Direction) {
    if (step >= 2) return;
    if (direction !== next()) {
      tip.textContent = 'Try ' + next() + '. Follow the yellow arrow!';
      if (actions.motion()) area.querySelector('.cs-practice-arrow')?.animate({
        scale: [1, 1.23, 1, 1.23, 1],
      }, { duration: 460 });
      return;
    }
    const from = cells[step ? 6 : 8], to = cells[step ? 0 : 6];
    const pair = [from.firstElementChild, to.firstElementChild] as HTMLElement[];
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const before = area.getBoundingClientRect();
    for (const token of element.querySelectorAll('.cs-practice-token')) token.remove();
    step++;
    actions.sound();
    coach();
    actions.sync();
    if (!actions.motion()) { score(step === 1 ? 1 : 4); return; }
    score(step - 1);
    const after = area.getBoundingClientRect();
    // Both original critters stay visible until the marked tile meets its
    // partner. Keep their positions relative to the grid as the button appears.
    pair.forEach((ghost, i) => {
      const box = i ? b : a;
      area.append(ghost);
      Object.assign(ghost.style, {
        left: box.x - before.x + 'px', top: box.y - before.y + 'px',
        width: box.width + 'px', height: box.height + 'px', zIndex: i ? '1' : '2',
      });
      ghost.animate({
        transform: ['none', 'translate(' + (b.x - box.x) + 'px,' + (b.y - box.y) + 'px)'],
        opacity: [1,1,1,1,0],
      }, { duration: 230, easing: 'ease-out' }).onfinish = () => ghost.remove();
    });
    const made = step === 2 ? area.firstElementChild! : to;
    made.animate({ scale: [.8,1.13,1], opacity: [0,1,1] }, { duration: 290, delay: 165, fill:'backwards' });
    const x = b.x - before.x + after.x, y = b.y - before.y + after.y;
    collect(x + b.width * .5, y + b.height * .5, step === 2 ? 3 : 1);
    if (step === 2) collect(x + b.width * .82, y + b.height * .15, 4, true);
  }
  function proceed() {
    if (step < 2) advance(next());
    else actions.finish();
  }
  moveButton.addEventListener('click', proceed);
  handleSwipes(area, advance);
  score(0);
  coach();
  return { element, advance, proceed };
}
