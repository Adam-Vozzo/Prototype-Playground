
import { ArrowLeft, Check, PawPrint, Pin } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { badge } from './badges.ts';
import type { Journal } from './journal.ts';
import { allParts, dawnTraits, families, familyRank, gifts, pairs, traits } from './traits.ts';
import type { Build, Family, Part } from './traits.ts';
import { crest } from './wild-art.ts';
import { forms } from './wild.ts';

function links(build: Build) {
  return pairs.filter(pair => pair.parts.every(part => build[part]));
}

function stamp(part: Part, build: Build) {
  const owned = build[part], mark = h('span', { class:'mw-mark' }, badge(part));
  if (owned) mark.append(h('b', {}, owned === 2 ? 'II' : 'I'));
  return mark;
}

export function dressRibbon(button: HTMLButtonElement, build: Build) {
  const pieces = allParts.filter(part => build[part]);
  const active = links(build).flatMap(pair => pair.parts);
  button.replaceChildren(...pieces.map(part => {
    const stampEl = stamp(part, build);
    stampEl.title = traits[part].name + (build[part] === 2 ? ' II' : '');
    if (active.includes(part)) stampEl.classList.add('mw-paired');
    return stampEl;
  }));
  button.setAttribute('aria-label', 'Review traits · ' + pieces.map(part => traits[part].name).join(', '));
}

export function fieldbook(build: Build, journal: Journal, save: () => void, close: () => void, visit: () => void, current?:Family|null) {
  const choices = h('div', { class:'mw-checklist' });
  const status = h('p', { role:'status', class:'mw-draw' });
  const story = h('div', { class:'mw-specimen' });
  const active = links(build);
  const owned = allParts.filter(part => build[part]);
  const first = journal.pinned && owned.includes(journal.pinned) ? journal.pinned : owned[0] ?? journal.pinned ?? journal.known[0];
  function note() {
    status.textContent = journal.pinned ? traits[journal.pinned].name + ' is pinned for your next grove.'
      : journal.known.length ? 'Pin one discovery for the first choice of your next grove.'
        : 'Your first molt will add a discovery to these pages.';
  }
  function study(part: Part) {
    const trait = traits[part];
    const pair = pairs.find(link => link.parts.includes(part))!;
    const friend = pair.parts.find(k => k !== part)!;
    const recipe = active.includes(pair) ? pair.name + ' active' : 'With ' + traits[friend].name + ' · ' + pair.name;
    const art = h('div', { class:'mw-tile' }, badge(part));
    art.style.setProperty('--tint', trait.tint);
    story.replaceChildren(art, h('div', {},
      h('h3', {}, trait.name + (build[part] === 2 ? ' II' : '')),
      h('p', {}, trait.detail + ' ', h('b', {}, 'II '), trait.again),
      h('p', {class:'mw-pair'}, h('b', {}, recipe + ' · '), pair.detail)));
  }
  const homes={Hunter:'Honey kiln',Keeper:'Moon loom',Skipper:'Reed weir',Gatherer:'Orchard bell'};
  const ledger=h('div',{class:'mw-wild-ledger'},h('span',{},'Wild forms',h('small',{},journal.wildWins.length+'/4 wins')));
  function studyForm(family:Family) {
    const form=forms[family];
    const art=h('div',{class:'mw-tile'},crest(family));
    art.style.setProperty('--tint',form.hue);
    const title=current===family?' · Yours':journal.wildWins.includes(family)?' · Spring won':'';
    story.replaceChildren(art,h('div',{},h('h3',{},form.name+title),
      h('p',{},'Take three '+family+' molts in a new grove. Wake the '+homes[family]+', then rest in the ring.'),
      h('p',{class:'mw-pair'},form.lesson)));
  }
  if(journal.wins)for(const family of families) {
    const known=journal.wildForms.includes(family);
    const label=forms[family].name+' · '+family;
    const chip=h('button',{type:'button',class:'mw-btn mw-crest'+(known?' mw-earned':''),
      'aria-label':label,title:label},crest(family),journal.wildWins.includes(family)?icon(Check,13):null);
    if(current===family){chip.classList.add('mw-current-form');chip.setAttribute('aria-current','true');}
    chip.onpointerenter=chip.onfocus=chip.onclick=()=>studyForm(family);
    ledger.append(chip);
  }
  note();
  if(current)studyForm(current);
  else if (first) study(first);
  else story.append(h('p', {}, 'Three molts in one family unlock its gift. Four more traits appear after the first night.'));
  const shortGift={Hunter:'Hunts reset pounce.',Keeper:'Heart fruit shields.',Skipper:'Safer, faster landings.',Gatherer:'Meals fire 3 seeds.'};
  for (const family of families) {
    const rank = Math.min(familyRank(build, family), 3);
    const items = h('div', { class:'mw-collection' });
    const row = h('div', { class:'mw-chapter' + (rank === 3 ? ' mw-unlocked' : '') },
      h('h3', {}, family, h('span', {}, rank === 3 ? icon(Check, 17) : null, rank + '/3')),
      h('p', {}, h('span',{class:'mw-gift-long'},gifts[family].split(' • ')[1]),
        h('span',{class:'mw-gift-short'},shortGift[family])), items);
    for (const part of allParts.filter(p => traits[p].family === family)) {
      if (!journal.known.includes(part)) {
        const hint=dawnTraits.includes(part)?'Appears after the first night':'Undiscovered';
        items.append(h('div', { class:'mw-unknown', title:hint,'aria-label':hint }, badge(part, true)));
        continue;
      }
      const name = traits[part].name;
      const pin = h('button', { type:'button', class:'mw-btn mw-known' + (build[part] ? ' mw-equipped' : ''),
        'aria-label':'Pin ' + name + ' for the next grove', 'aria-pressed':String(journal.pinned === part), title:name },
        stamp(part, build), icon(Pin, 15));
      pin.onpointerenter = pin.onfocus = () => study(part);
      pin.onclick = () => {
        journal.pinned = journal.pinned === part ? null : part;
        for (const other of choices.querySelectorAll('.mw-known')) other.setAttribute('aria-pressed', 'false');
        pin.setAttribute('aria-pressed', String(journal.pinned === part));
        study(part); note(); save();
      };
      items.append(pin);
    }
    choices.append(row);
  }
  const back = h('button', { type:'button', class:'mw-btn mw-primary', onclick:close }, icon(ArrowLeft), 'Back');
  const animals = h('button', { type:'button', class:'mw-btn', onclick:visit }, icon(PawPrint,18), 'Wildlife');
  return h('div', { class:'mw-paper mw-book' },
    h('div', { class:'mw-page-top' }, h('h2', {}, 'Field notes'),
      h('small', {}, journal.known.length + '/' + allParts.length + ' traits found')),
    choices, journal.wins?ledger:null, story, status, h('div', { class:'mw-toolbar' }, back, animals),
    h('small', {class:'mw-credits'}, 'Underleaf, Bracken and Wild Pursuit · Original score by Sound. Jersey 10, Nunito and Lucide.'));
}
