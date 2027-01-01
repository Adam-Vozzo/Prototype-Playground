import { ArrowLeft, Check, HelpCircle } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { creature } from './animal.ts';
import { allSpecies, species } from './bestiary.ts';
import type { Species } from './bestiary.ts';
import { paint, sheet } from './ink.ts';
import { archiveLabel } from './history.ts';
import type { Journal } from './journal.ts';

function picture(key: Species, frames = 1) {
  const big = species[key].role === 'guardian';
  const w = key==='saw'?96:key === 'stag' ? 128 : key==='heron'?74:big ? 88 : 48;
  const h = key==='saw'?52:key === 'stag' ? 116 : key==='heron'?65:big ? 72 : 37;
  const out = sheet(w * frames, h);
  const c = out.getContext('2d')!;
  for (let i = 0; i < frames; i++) {
    const image = creature(key, i, false, false);
    paint(c, image, i * w + w / 2, h - (big ? 13 : 8), 1, 6);
  }
  return out;
}

export function wildlifePage(journal: Journal, exit: () => void) {
  const details = h('div', { class: 'mw-entry', 'aria-live': 'polite' });
  const grid = h('div', { class: 'mw-gallery' });
  let selected: Species | undefined;
  const items = new Map<Species, HTMLButtonElement>();
  const select = (kind: Species) => {
    if (selected === kind) return;
    if (selected) items.get(selected)?.setAttribute('aria-pressed', 'false');
    selected = kind;
    items.get(kind)?.setAttribute('aria-pressed', 'true');
    const entry = species[kind];
    const record=archiveLabel(journal.archive,kind);
    const art = picture(kind, journal.quiet ? 1 : 8);
    details.style.setProperty('--tint', entry.hue);
    details.replaceChildren(h('div', { class: 'mw-plinth' + (journal.quiet ? ' mw-still' : '') }, art),
      h('span', { class: 'mw-family' }, entry.role), h('h3', {}, entry.name), h('p', {}, entry.note),
      ...(record?[h('p',{class:'mw-history'},record)]:[]));
  };
  for (const kind of allSpecies) {
    const known = journal.seen.includes(kind);
    const guest=kind==='stag'||kind==='heron'||kind==='saw';
    if (guest && !known) continue;
    const b = h('button', { class: 'mw-btn mw-species', type: 'button', 'aria-pressed': 'false',
      'aria-label': known ? species[kind].name : 'Unseen wildlife', onclick: () => select(kind) });
    b.disabled = !known;
    if (known) {
      b.append(picture(kind));
      if (guest) {
        b.classList.add('mw-guest','mw-'+kind);
        b.append(h('span',{},species[kind].name));
      }
      b.title = species[kind].name;
      b.onfocus = () => select(kind);
      items.set(kind, b);
    } else b.append(icon(HelpCircle, 25));
    grid.append(b);
  }
  grid.classList.toggle('mw-guest-row',grid.querySelectorAll('.mw-guest').length===3);
  const first = allSpecies.find(k => journal.seen.includes(k));
  if (first) select(first);
  else details.append(h('p', {}, 'Meet an animal to sketch it here.'));
  const back = h('button', { type:'button', class:'mw-btn mw-primary', onclick:exit }, icon(ArrowLeft), 'Field notes');
  return h('div', { class:'mw-paper mw-wildlife' },
    h('h2', {}, 'Wildlife'), h('div', { class:'mw-registry' }, grid, details),
    h('div', { class:'mw-toolbar' }, h('span', { class:'mw-eyebrow' }, icon(Check, 18), journal.seen.length + ' of ' + grid.childElementCount + ' seen'), back));
}
