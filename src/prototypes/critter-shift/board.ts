import { Star } from 'lucide';
import { icon } from '../../lib/icon';
import { h } from '../../lib/dom';
import { tile } from './art';
import { bonusBadge } from './bonus';
import { zoneGlows, zones } from './scoring';
import { species } from './creatures';
import type { Direction, MoveResult } from './engine';
import { form, stageOf, type Journal } from './journal';

const travel = 145;
const transient = 'cs-swipe';

// The tray moves exactly one cell pitch per square. The rider can lean,
// stretch and spring back independently of the number printed below it.
function glide(node: HTMLElement, from: number, to: number, pitch: number) {
  const dx = (to % 4 - from % 4) * pitch;
  const dy = ((to >> 2) - (from >> 2)) * pitch;
  if (!dx && !dy) return;
  node.animate({ transform: [`translate(${-dx}px,${-dy}px)`, 'none'] },
    { id:transient, duration:travel, easing:'cubic-bezier(.22,.63,.37,1)' });
  const side = Math.sign(dx);
  const poses = side ? [
    `translate(${-side * 7}%, -4%) rotate(${-side * 11}deg) scale(1.11,.90)`,
    `translate(${side * 5}%, 0) rotate(${side * 10}deg) scale(.92,1.08)`,
    `rotate(${-side * 3}deg)`,
  ] : dy < 0 ? [
    'translateY(5%) scale(.90,1.16)', 'translateY(-8%) scale(1.10,.90)', 'scale(.98,1.04)',
  ] : [
    'translateY(-10%) scale(.94,1.12)', 'scale(1.15,.78)', 'translateY(-5%) scale(.96,1.05)',
  ];
  node.querySelector('img')!.animate({
    transform: ['none',...poses,'none'], offset:[0,.19,.47,.75,1],
  }, { id:transient, duration:320, easing:'ease-in-out' });
}

// Spriggle kicks up leaves. Gillip splashes into its square, shedding
// little bubbles. The opposite twist on alternating arrivals adds variety.
function arrive(node: HTMLElement, value: number, sign: number, delay: number, opening: boolean) {
  node.animate([
    { transform:'scale(.38)', opacity:0 },
    { transform:'scale(1.045)', opacity:1, offset:.63 },
    { transform:'none', opacity:1 },
  ], { id:transient, duration:176, delay, easing:'ease-out', fill:'backwards' });
  node.querySelector('img')!.animate([
    { transform:`translateY(14%) rotate(${sign * -16}deg) scale(.52,.31)`, opacity:0 },
    { transform:`translateY(-12%) rotate(${sign * 10}deg) scale(.95,1.12)`, opacity:1, offset:.36 },
    { transform:'scale(1.13,.84)', opacity:1, offset:.62 },
    { transform:`translateY(-4%) rotate(${-sign * 4}deg) scale(.95,1.04)`, opacity:1, offset:.81 },
    { transform:'none', opacity:1 },
  ], { id:transient, duration:value === 4 ? 455 : 390, delay:delay + 30, fill:'backwards' });
  if (!opening) node.classList.add(value === 4 ? 'cs-splash' : 'cs-sprout');
}

function combine(node: HTMLElement, sideways: boolean) {
  node.classList.add('cs-combined');
  node.animate([
    { transform:sideways ? 'scale(.70,1)' : 'scale(1,.70)', opacity:0 },
    { transform:'scale(1.06)', opacity:1, offset:.34 },
    { transform:'scale(.98)', opacity:1, offset:.72 },
    { transform:'none', opacity:1 },
  ], { id:transient, duration:215, delay:travel - 22, fill:'backwards', easing:'ease-out' });
  node.querySelector('img')!.animate([
    { transform:'scale(1.08,.64)' },
    { transform:'translateY(-8%) scale(1.04,1.12)', offset:.32 },
    { transform:'scale(1.06,.92)', offset:.65 },
    { transform:'none' },
  ], { id:transient, duration:325, delay:travel, easing:'ease-out', fill:'backwards' });
}

// One sweep to the meter per turn. Keep a matched badge visible all the
// way to the goal. Higher payouts fan out into a handful of shooting stars.
function collect(board: HTMLElement, cells: HTMLElement[], result: MoveResult, previous: (HTMLElement | null)[]) {
  const layout = board.closest('.cs-layout');
  const target = layout?.querySelector('.cs-target:not([hidden]) > svg, .cs-onward:not([hidden]) > svg');
  if (!layout || !target || !result.rewards.length) return;
  const paid = new Set(result.slides.filter(s => previous[s.from]?.querySelector('.cs-charge')).map(s => s.to));
  const leader = result.rewards.reduce((best, m) => {
    if (paid.has(m.at) !== paid.has(best.at)) return paid.has(m.at) ? m : best;
    return m.stars > best.stars ? m : best;
  });
  const from = cells[leader.at].getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !to.width) return;
  const bounds = layout.getBoundingClientRect();
  const x = from.x + from.width / 2;
  const y = from.y + from.height * .36;
  const dx = to.x + to.width / 2 - x;
  const dy = to.y + to.height / 2 - y;
  const bend = Math.min(from.width * .7, Math.hypot(dx, dy) * .24);
  const towardCenter = x < bounds.x + bounds.width / 2 ? 1 : -1;
  const tier = result.gain >= 100_000 ? 3 : result.gain >= 2_500 ? 2 : result.gain >= 100 ? 1 : 0;
  const stream = h('span', {class:'cs-star-stream', 'aria-hidden':'true'},
    result.sparks ? bonusBadge(result.sparks) : icon(Star, 21 + tier * 2), h('i'), h('i'));
  stream.style.left = x - bounds.x + 'px';
  stream.style.top = y - bounds.y + 'px';
  layout.append(stream);
  const delay = travel + 50;
  const duration = Math.min(410, 235 + .32 * Math.hypot(dx, dy)) + (result.sparks ? 55 : 0);
  function path(fan: number) {
    return Array.from({length:13}, (_, i) => {
      const p = i / 12;
      const bow = 4 * p * (1 - p) * bend;
      const cx = p * dx + bow * (towardCenter * .55 + fan);
      const cy = p * dy - bow * (1 + fan * .4);
      return {
        transform:`translate(${cx}px,${cy}px) scale(${.6 + .4 * Math.sin(p * Math.PI)})`,
        opacity:Math.min(1, p * 8, (1 - p) * 9),
      };
    });
  }
  const arc = path(0);
  for (const [i, part] of Array.from(stream.children).entries()) {
    part.animate(arc, { delay:delay + i * 21, duration, easing:'ease-in-out', fill:'both' });
  }
  for (let i = 0; i < tier * 2; i++) {
    const star = icon(Star, i < 2 ? 14 : 10, 'cs-comet');
    stream.append(star);
    const fan = (i % 2 ? -1 : 1) * (.48 + Math.floor(i / 2) * .28);
    star.animate(path(fan), { delay:delay + 21 + 10 * i, duration, easing:'ease-in-out', fill:'both' });
  }
  const pulse = target.animate({ transform:['none',`scale(${1.22 + tier * .10})`,'none'] },
    { delay:delay + duration - 30, duration:205, easing:'ease-out' });
  pulse.onfinish = () => stream.remove();
  return () => { stream.remove(); pulse.cancel(); };
}

export function handleSwipes(board: HTMLElement, slide: (dir: Direction) => void, tap?: (target: Element) => void) {
  let pointer: PointerEvent | undefined;
  let dragged = false;
  let tapped: Element | undefined;
  board.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    const origin = (e.target as Element).closest('button') ?? board;
    origin.setPointerCapture(e.pointerId);
    pointer = e;
    dragged = false;
    tapped = undefined;
  });
  // A tap activates the arrow. Once it's a swipe, capture the release on
  // the tray instead so the browser won't also click the arrow.
  board.addEventListener('pointermove', e => {
    if (e.pointerId !== pointer?.pointerId) return;
    const distance = Math.max(Math.abs(e.clientX - pointer.clientX), Math.abs(e.clientY - pointer.clientY));
    if (distance > 7) dragged = true;
    if (distance >= 18 && !board.hasPointerCapture(e.pointerId))
      board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointercancel', e => {
    if (pointer?.pointerId === e.pointerId) pointer = undefined;
  });
  board.addEventListener('pointerup', e => {
    if (e.pointerId !== pointer?.pointerId) return;
    const dx = e.clientX - pointer.clientX, dy = e.clientY - pointer.clientY;
    const target = pointer.target as Element;
    pointer = undefined;
    const horiz = Math.abs(dx) > Math.abs(dy);
    const distance = Math.max(Math.abs(dx), Math.abs(dy));
    if (distance < 18) {
      if (!dragged && distance <= 7 && !target.closest('button')) tapped = target;
      return;
    }
    slide(horiz ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });
  // Use the original touch target, but wait for the matching click. Opening
  // Critters on pointerup lets that click select a second critter inside it.
  if (tap) board.addEventListener('click', () => {
    if (tapped) tap(tapped);
    tapped = undefined;
  });
}

export function playfield(slide: (dir: Direction) => void, inspect: (value: number) => void) {
  const cells = Array.from({ length: 16 }, () => h('div', { class: 'cs-cell', 'aria-hidden': 'true' }));
  const grid = h('div', { class: 'cs-grid' }, ...cells);
  const board = h('div', { class: 'cs-board cs-frame', role: 'group' }, grid);
  // Restore the creature's usual idle cycle once its evolution settles.
  grid.addEventListener('animationend', event => {
    if (event.animationName === 'cs-reveal' && event.target instanceof HTMLImageElement) {
      event.target.parentElement?.classList.remove('cs-awaken','cs-combined','cs-splash','cs-sprout');
    }
  });
  handleSwipes(board, slide, target => {
    const face = target.closest('.cs-cell')?.querySelector<HTMLImageElement>('.cs-tile img[data-form]');
    if (face?.dataset.form) inspect(Number(face.dataset.form));
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let stopCollection: (() => void) | undefined;
  let firstPaint = true;

  // Pause, reduced motion and tab switches all leave the true result on
  // screen immediately. No input lock or late timer can undo a new swipe.
  function settle() {
    stopCollection?.();
    stopCollection = undefined;
    for (const a of grid.getAnimations({subtree:true})) if (a.id === transient) a.cancel();
    for (const ghost of grid.querySelectorAll('.cs-ghost')) ghost.remove();
    for (const node of grid.querySelectorAll('.cs-tile')) {
      node.classList.remove('cs-combined','cs-awaken','cs-splash','cs-sprout');
    }
  }

  function render(journal: Journal, result?: MoveResult, evolved: number[] = []) {
    stopCollection?.();
    stopCollection = undefined;
    const { run } = journal;
    const stars = zones[run.zone - 1].stars;
    const bonus = ', plus ' + stars.toLocaleString('en-US') + (stars === 1 ? ' star' : ' stars') + ' if matched';
    const desc = run.board.map((n,i) => n ? n + ' ' + species[form(n)].name + ', level ' + stageOf(journal.xp,n)
      + (run.lights.includes(i) ? bonus : '') : 'empty');
    board.setAttribute('aria-label', Array.from({ length: 4 }, (_, row) =>
      'Row ' + (row + 1) + ', ' + desc.slice(row * 4, row * 4 + 4).join(', ')).join('. '));

    const old = cells.map(cell => cell.firstElementChild as HTMLElement | null);
    for (const cell of cells) cell.replaceChildren();
    const animate = journal.motion && !reduced.matches && !document.hidden;
    const pitch = animate && result ? cells[1].getBoundingClientRect().x - cells[0].getBoundingClientRect().x : 0;
    const time = Number(document.timeline.currentTime) || 0;
    run.board.forEach((value, i) => {
      cells[i].classList.toggle('cs-zone-slot', zoneGlows(run.zone, i));
      if (!value) return;
      const node = tile(value, false, stageOf(journal.xp,value), run.lights.includes(i), stars);
      const cell = cells[i];
      cell.append(node);
      // Negative offsets keep neighbors out of phase, even after a redraw.
      node.style.setProperty('--cs-beat', -(time + i * 671) + 'ms');
      if (!animate) return;
      const sign = (i + run.turns) % 2 ? 1 : -1;
      if (!result) {
        if (firstPaint && !run.turns) arrive(node,value,sign,28 * ((i >> 2) + i % 4),true);
      } else if (i === result.spawn) {
        arrive(node,value,sign,travel - 5,false);
      } else {
        const sources = result.slides.filter(s => s.to === i);
        if (sources.length === 1) {
          glide(node, sources[0].from, i, pitch);
          return;
        }
        // A clean copy prevents an interrupted landing, growth flash or
        // previous merge from becoming part of the next pair's movement.
        for (const {from} of sources) {
          const ghost = old[from]!.cloneNode(true) as HTMLElement;
          ghost.className = 'cs-tile cs-ghost';
          cell.append(ghost);
          glide(ghost, from, i, pitch);
          ghost.animate({opacity:[1,1,0], offset:[0,.83,1]},
            {id:transient, duration:travel, fill:'forwards'}).onfinish = () => ghost.remove();
        }
        combine(node, sources[0].from % 4 !== sources[1].from % 4);
      }
    });
    firstPaint = false;
    if (result && animate) {
      for (const value of evolved) {
        const at = result.merges.find(m => form(m.value) === value)?.at ??
          run.board.findIndex(n => form(n) === value);
        cells[at]?.firstElementChild?.classList.add('cs-awaken');
      }
      stopCollection = collect(board, cells, result, old);
    }
  }

  function bump(direction: Direction) {
    if (reduced.matches || board.closest('.cs-still')) return;
    const shift = { up: '0,-4px', down: '0,4px', left: '-4px,0', right: '4px,0' }[direction];
    grid.animate({ transform: ['none', 'translate(' + shift + ')', 'none'] }, { id:transient, duration:145 });
  }
  return { board, render, bump, settle };
}
