import { ArrowLeft, Leaf, MoonStar, Pin, Waves } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { dominant, habits } from './afterimage.ts';
import { portrait } from './animal.ts';
import { pearlPortrait } from './tide-art.ts';
import { kitSprite } from './lantern-art.ts';
import { memorySprite } from './echo-art.ts';
import type { Journal } from './journal.ts';
import { allParts, blankBuild, pairs, traits } from './traits.ts';
import type { Build, Part } from './traits.ts';

export function trailsPage(journal: Journal, save: () => void, start: (champion: Build | null, lights?:boolean, coast?:boolean) => void, back: () => void) {
  const champion = journal.champion;
  const empty = blankBuild();
  const gallery = h('div', { class:'mw-gallery mw-pins' });
  const note = h('div', { class:'mw-pin-detail', role:'status' });
  const buttons = new Map<Part,HTMLButtonElement>();
  function refresh() {
    const selected = journal.pinned;
    for (const [key,button] of buttons) button.setAttribute('aria-pressed', String(key === selected));
    if (!selected) {
      note.replaceChildren(h('strong', {}, 'No pin'), h('p', {}, 'Pin a discovery for the first molt on any trail.'));
      return;
    }
    const trait = traits[selected];
    const pair = pairs.find(p => p.parts.includes(selected))!;
    const mate = pair.parts.find(p => p !== selected)!;
    note.replaceChildren(h('strong', {}, trait.name), h('p', {}, trait.detail),
      h('p', { class:'mw-pair-tip' }, pair.name + ' with ' + traits[mate].name + '. ' + pair.detail));
  }
  for (const key of allParts) {
    const known = journal.known.includes(key);
    const label = known ? traits[key].name : 'Undiscovered trait';
    const item = h('button', { type:'button', class:'mw-btn mw-species', title:label, 'aria-label':label });
    if (known) {
      item.append(portrait(empty, key), icon(Pin, 14));
      item.onclick = () => {
        journal.pinned = journal.pinned === key ? null : key;
        save();
        refresh();
      };
    } else {
      item.textContent = '?';
      item.disabled = true;
    }
    gallery.append(item);
    buttons.set(key,item);
  }
  refresh();
  const normal = h('button', { type:'button', class:'mw-btn mw-primary', onclick:()=>start(null) }, icon(Leaf), 'New grove');
  const left = h('div', { class:'mw-route' }, h('h2', {}, 'First molt'), gallery, note,
    champion?h('small',{},'In a new grove, take three molts in a family to find its wild form.'):null,normal);
  const close = h('button', { type:'button', class:'mw-btn mw-back-trails', onclick:back }, icon(ArrowLeft), 'Back');
  if (!champion) return h('div', { class:'mw-paper mw-trails' }, left,
    h('p', {}, 'Survive three nights to open the Echo, Lantern and Tide trails.'), close);

  const family = dominant(champion);
  const play = h('button', { type:'button', class:'mw-btn mw-violet mw-follow', onclick:()=>start(champion) },
    icon(MoonStar), 'Follow echo');
  const echo = h('div', { class:'mw-route mw-shadow-route' }, h('h2', {}, 'Echo trail'),
    h('div', { class:'mw-memory' }, memorySprite(champion), h('strong', {}, family + ' echo')),
    h('p', {}, 'Begin with five hearts. Your last winning shape retraces your steps. ' + habits[family]),
    h('p', {}, 'Sidestep its pink charge or pounce through it. Your echo joins your next leap. Every third catch earns a redraw.'),
    journal.echoWins ? h('small', {}, String(journal.echoWins) + (journal.echoWins === 1 ? ' escape' : ' escapes')) : null,
    play);
  const light = h('button', { type:'button', class:'mw-btn mw-light-trail', onclick:()=>start(null,true) }, icon(MoonStar,18), 'Carry light');
  const nights = h('div', { class:'mw-route mw-night-route' }, h('h2', {}, 'Lantern trail'),
    h('div', { class:'mw-memory mw-night-portrait' }, kitSprite(1,true,1), h('strong', {}, 'Six sleepy kits')),
    h('p', {}, 'Begin with five hearts. Two kits call each watch. Eat three fruit, then stand still by a kit to light its shelter.'),
    h('p', {}, 'Carry light farther to turn it gold. A golden flame gives you a shield and a redraw.'),
    journal.lanternWins ? h('small', {class:'mw-seal-record'},
      journal.lanternWins + (journal.lanternWins===1?' seal':' seals') +
      (journal.bestGold===6?' · Golden seal earned':' · Best '+journal.bestGold+'/6 gold')) : null,
    light);
  const coast=h('button',{type:'button',class:'mw-btn mw-tide-trail',onclick:()=>start(null,false,true)},icon(Waves,19),'Follow tide');
  const tidal=h('div',{class:'mw-route mw-sea-route'},h('h2',{},'Tide trail'),
    h('div',{class:'mw-memory mw-shell-portrait'},pearlPortrait(),h('strong',{},'Four pearls')),
    h('p',{},'Begin with five hearts. Pounce at a pink clam. Underwater, roll a Thimble into it or lure a Needlebill to strike.'),
    h('p',{},'Land in water near a hunter to fire your pearls. High tide refills them. Reach spring with all four for a seal.'),
    journal.bestPearls?h('small',{class:'mw-seal-record'},journal.tideWins+(journal.tideWins===1?' seal':' seals')+' · Best '+journal.bestPearls+'/4 pearls'):null,
    coast);
  const pages=[left,echo,nights,tidal];
  const tabs=h('div',{class:'mw-route-tabs',role:'group','aria-label':'Choose a trail'});
  const choices=['Pin','Echo','Lantern','Tide'].map((title,i)=>h('button',{
    type:'button',class:'mw-btn',onclick:()=>choose(i),
  },title));
  function choose(index:number) {
    pages.forEach((page,i)=>{
      page.classList.toggle('mw-selected',i===index);
      choices[i].setAttribute('aria-pressed',String(i===index));
    });
  }
  tabs.append(...choices);
  choose(0);
  return h('div', { class:'mw-paper mw-trails mw-both' }, tabs, left, echo, nights, tidal, close);
}
