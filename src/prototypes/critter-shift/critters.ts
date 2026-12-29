import { ChevronLeft, ChevronRight, Star } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { critter, number, portrait } from './art';
import { species } from './creatures';
import { ranks, type Journal } from './journal';
import { maxLevel, pairStars, trainingProgress } from './scoring';

// Scroll an actual list so touch and trackpad gestures work natively. The
// current and next forms start in view, including when returning at level 12.
function historyStrip(value: number, level: number) {
  const count = Math.min(maxLevel,level + 1);
  const forms = Array.from({length:count},(_,i) => {
    const stage = i + 1;
    const stars = pairStars(value,stage);
    const current = level === stage;
    const label = 'Lv. ' + stage;
    return h('div',{class:'cs-form',role:'img','aria-current':current ? 'step' : undefined,
      'aria-label':(current ? 'Current form, ' : '') + 'level ' + stage + ', ' +
        number(stars) + (stars === 1 ? ' star' : ' stars') + ' per pair'},
      h('b',{},current ? 'Now' : label),
      portrait(value,false,false,stage),
      h('strong',{class:stars >= 1_000_000 ? 'cs-many-stars' : ''},number(stars),icon(Star,16)));
  });
  const row = h('div',{class:'cs-forms',role:'group',
    'aria-label':species[value].name + ' evolutions and stars per pair'},...forms);
  const strip = h('div',{class:'cs-history'},row);
  if (count <= 3) return strip;

  const back = h('button',{type:'button','aria-label':'Earlier evolutions',class:'cs-browse'},icon(ChevronLeft,23));
  const forward = h('button',{type:'button','aria-label':'Later evolutions',class:'cs-browse'},icon(ChevronRight,23));
  strip.prepend(back);
  strip.append(forward);
  row.tabIndex = 0;
  const limit = () => row.scrollWidth - row.clientWidth;
  const pitch = () => row.scrollWidth / count;
  let first = count - 3;
  let width = 0;
  function update() {
    if (width === row.clientWidth && width > 0) first = Math.round(row.scrollLeft / pitch());
    back.disabled = row.scrollLeft <= 1;
    forward.disabled = row.scrollLeft >= limit() - 1;
  }
  function step(by: number) {
    row.scrollTo({left:(first + by) * pitch(),behavior:row.closest('.cs-still') ? 'instant' : 'smooth'});
  }
  back.onclick = () => step(-1);
  forward.onclick = () => step(1);
  row.onscroll = update;
  strip.onkeydown = event => {
    const keys: Record<string, number> = {ArrowLeft:-1,ArrowRight:1,Home:-count,End:count};
    if (!Object.hasOwn(keys,event.key)) return;
    event.preventDefault();
    step(keys[event.key]);
  };
  // A vertical mouse wheel has no horizontal component. Leave diagonal
  // trackpad gestures and scrolling beyond either end to the browser.
  row.addEventListener('wheel',event => {
    if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return;
    const direction = Math.sign(event.deltaY);
    if (direction < 0 ? back.disabled : forward.disabled) return;
    event.preventDefault();
    step(direction);
  },{passive:false});

  let start = 0;
  row.onpointerdown = event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    start = event.clientX + row.scrollLeft;
    row.setPointerCapture(event.pointerId);
    row.classList.add('cs-dragging');
  };
  row.onpointermove = event => {
    if (row.classList.contains('cs-dragging')) row.scrollLeft = start-event.clientX;
  };
  row.onlostpointercapture = () => row.classList.remove('cs-dragging');
  // Preserve the visible levels when the screen turns or the dialog resizes.
  const layout = new ResizeObserver(() => {
    if (!row.clientWidth) return layout.disconnect();
    width = row.clientWidth;
    row.scrollTo({left:first * pitch(),behavior:'instant'});
    update();
  });
  layout.observe(row);
  return strip;
}

function evolution(j: Journal, value: number) {
  const {level,xp,target} = trainingProgress(j.xp,value);
  const name = h('div',{class:'cs-species'},
    h('h3',{},species[value].name), h('b',{},'Lv. ' + level),
    h('span',{},level === maxLevel ? 'Fully grown!' : (target - xp) + ' XP to grow'));
  return [name,historyStrip(value,level)];
}

export function collection(journal: Journal, selected: number, sync: () => void) {
  const grid = h('div', { class:'cs-roster' });
  const details = h('div', { class:'cs-growth' });
  const cards = new Map<number,HTMLButtonElement>();
  for (const value of ranks) {
    const style = '--tone:' + species[value].color;
    if (!journal.sightings[value]) {
      grid.append(h('div',{class:'cs-card',style,role:'img','aria-label':'Mystery critter, ' + value},
        h('b',{},String(value)),critter(journal,value,true),h('small',{class:'cs-card-xp'},'?')));
      continue;
    }
    const {level,xp,target,fraction,total} = trainingProgress(journal.xp,value);
    const label = level === maxLevel ? number(total) + ' XP' : xp + '/' + target + ' XP';
    const bar = h('span',{class:'cs-card-track','aria-hidden':'true'},
      h('i',{style:'width:' + fraction * 100 + '%'}));
    const card = h('button', {
      type:'button',class:'cs-card',style,
      'aria-label':species[value].name + ', ' + value + ', level ' + level + ', ' + label,
      onclick:() => choose(value),
    }, h('b',{},String(value)), critter(journal,value),bar,h('small',{class:'cs-card-xp'},label));
    grid.append(card);
    cards.set(value,card);
  }

  function choose(value: number) {
    cards.forEach((card,rank) => card.setAttribute('aria-pressed',String(rank === value)));
    details.replaceChildren(...evolution(journal,value));
    sync();
  }
  const initial = cards.has(selected) ? selected : cards.keys().next().value;
  if (initial) choose(initial);
  return {grid,details};
}
