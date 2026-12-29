import { bonusBadge } from './bonus';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Star } from 'lucide';
import { h } from '../../lib/dom';
import { icon, type IconNode } from '../../lib/icon';
import { species, sprite } from './creatures';
import { form, stageOf, type Journal } from './journal';
import type { Direction } from './engine';

export const arrows: Record<Direction, IconNode> = {
  left: ArrowLeft, up: ArrowUp, down: ArrowDown, right: ArrowRight,
};

export const number = (v: number) => v.toLocaleString('en-US');

export function portrait(value: number, star = false, hidden = false, stage = 1) {
  const id = form(value);
  const img = h('img', { src: sprite(id, star, false, stage), alt: '', class: 'cs-sprite', draggable: 'false' });
  if (hidden) img.classList.add('cs-hidden');
  else {
    img.dataset.form = String(id);
    img.dataset.stage = String(stage);
    if (star) img.dataset.star = 'true';
  }
  return img;
}

// Keep hidden screens and paused games still. Keep silhouettes still, too, so
// their idle poses remain a surprise until the player discovers the creature.
export function animatePortraits(root: HTMLElement, active: boolean) {
  for (const img of root.querySelectorAll<HTMLImageElement>('img[data-form]')) {
    if (active === !!img.dataset.moving) continue;
    img.dataset.moving = active ? '1' : '';
    img.src = sprite(Number(img.dataset.form), !!img.dataset.star, active, Number(img.dataset.stage));
  }
}

export function critter(j: Journal, value: number, hidden = false) {
  return portrait(value, false, hidden, stageOf(j.xp, value));
}

export function tile(value: number, star = false, stage = 1, charged = false, bonus = 1) {
  const color = species[form(value)].color;
  const digits = String(value);
  const badge = charged ? bonusBadge(bonus) : null;
  badge?.classList.add('cs-charge');
  return h('div', { class: 'cs-tile' + (charged ? ' cs-charged' : ''), style: '--tone:' + color },
    portrait(value, star, false, stage), badge, h('b', { class: digits.length > 4 ? 'cs-long' : '' }, digits));
}

export function pointerHand(className: string) {
  const hand = h('span', { class: className, 'aria-hidden': 'true' });
  hand.innerHTML = `<svg viewBox="0 0 22 24" shape-rendering="crispEdges">
    <path fill="#211537" d="M6 0h4v2h2v5h3v1h3v2h3v2h1v8h-2v4H7v-3H5v-2H3v-3H1v-5h3V2h2z"/>
    <path fill="#fff8e3" d="M6 2h4v11h2V9h2v5h1v-4h2v5h1v-3h2v7h-2v3H9v-2H7v-2H5v-3H3v-2h2v1h1z"/>
    <path fill="#eda66a" d="M9 20h9v2H9zM18 16h2v3h-2z"/>
  </svg>`;
  return hand;
}

export function levelMeter() {
  const fill = h('div');
  const digits = document.createTextNode('0');
  const limit = h('span');
  const amount = h('b',{},digits,limit);
  let tick = 0;
  let total = 0;
  function settle() {
    cancelAnimationFrame(tick);
    digits.data = number(total);
  }
  const track = h('div', { class: 'cs-meter' }, fill);
  const element = h('div', { class: 'cs-target', role: 'progressbar' },
    amount, track, icon(Star, 23));
  function set(current: number, goal: number, label = 'Zone stars', gain = 0) {
    total = current;
    settle();
    if (gain > 0) {
      const start = performance.now() + 175;
      const duration = 320 + Math.min(230, 34 * Math.log10(gain));
      function count(time: number) {
        const p = Math.max(0,Math.min(1,(time-start)/duration));
        digits.data = number(total - Math.round(gain * (1-p)**2));
        if (p < 1 && element.isConnected) tick = requestAnimationFrame(count);
        else settle();
      }
      count(start);
    }
    limit.textContent = ' / ' + number(goal);
    element.classList.toggle('cs-long-goal',goal >= 100_000 || current >= 100_000);
    fill.style.width = Math.min(100, current / goal * 100) + '%';
    element.setAttribute('aria-label', label);
    element.setAttribute('aria-valuenow', String(Math.min(current, goal)));
    element.setAttribute('aria-valuemax', String(goal));
    element.classList.toggle('cs-full', current >= goal);
  }
  return { element, set, track, settle };
}

export function wordmark() {
  const title = h('h1', { class: 'cs-logo', 'aria-label': 'Critter Shift' });
  // Layered type and stepped highlights sit on the same grid as the little sprout.
  title.innerHTML = `
    <svg viewBox="0 0 400 88" aria-hidden="true">
      <defs>
        <linearGradient id="cs-cream" x2="0" y2="1">
          <stop offset=".65" stop-color="#fffcea"/><stop offset=".66" stop-color="#ffe0ba"/>
        </linearGradient>
        <linearGradient id="cs-gold" x2="0" y2="1">
          <stop offset=".13" stop-color="#fff8a7"/><stop offset=".14" stop-color="#ffda57"/>
          <stop offset=".65" stop-color="#ffda57"/><stop offset=".66" stop-color="#ff9f46"/>
        </linearGradient>
        <g id="cs-type">
          <text x="5" y="70" textLength="209" lengthAdjust="spacingAndGlyphs">CRITTER</text>
          <text x="225" y="70" textLength="164" lengthAdjust="spacingAndGlyphs">SHIFT</text>
        </g>
      </defs>
      <g font-size="80" letter-spacing="3" font-family="CSJersey, sans-serif" stroke-linejoin="round">
        <use href="#cs-type" stroke="#171434" stroke-width="10" transform="translate(0 6)"/>
        <use href="#cs-type" stroke="#171434" stroke-width="10"/>
        <use href="#cs-type" fill="#925076" transform="translate(0 4)"/>
        <text x="5" y="70" textLength="209" lengthAdjust="spacingAndGlyphs" fill="url(#cs-cream)">CRITTER</text>
        <text x="225" y="70" textLength="164" lengthAdjust="spacingAndGlyphs" fill="url(#cs-gold)">SHIFT</text>
      </g>
      <g shape-rendering="crispEdges" transform="translate(56 0)">
        <path fill="#171434" d="M0 4h16v4h5V4h6V0h18v12h-5v5h-6v4H24v5h-8v-4h-6v-3H4v-5H0z"/>
        <path fill="#53d991" d="M4 8h10v4h4v6h-7v-4H4zM22 11h5V7h5V4h9v6h-5v4h-6v3h-8z"/>
        <path fill="#bafa7d" d="M4 8h10v4H4zM27 7h5V4h9v4h-6v3h-8z"/>
      </g>
      <path fill="#fff8b0" d="M388 4h4v6h6v4h-6v6h-4v-6h-6v-4h6zM218 65h4v4h4v4h-4v4h-4v-4h-4v-4h4z"/>
    </svg>`;
  return title;
}
