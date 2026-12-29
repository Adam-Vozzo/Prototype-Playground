import { h } from '../../lib/dom';
import { animatePortraits, critter, portrait } from './art';
import { species } from './creatures';
import type { MoveResult } from './engine';
import { form, type Journal, type record, stageOf } from './journal';
import { maxLevel, trainingProgress } from './scoring';

export function progressStrip(j: Journal, openCritters: (value: number) => void, motion: () => boolean) {
  let value = 0;
  let finishLevel: (() => void) | undefined;
  const avatar = h('span', {class:'cs-avatar'});
  const name = h('b'), rank = h('span');
  const fill = h('i');
  const track = h('span', {class:'cs-track'}, fill);
  const amount = h('small');
  const line = h('span', {class:'cs-xp'}, track, amount);
  const element = h('button', {class:'cs-learner', onclick:() => openCritters(value)}, avatar,
    h('span', {class:'cs-training'}, h('span',{class:'cs-name'}, name, rank), line));

  function settle() {
    finishLevel?.();
    for (const a of element.getAnimations({subtree:true})) a.cancel();
    element.querySelectorAll('.cs-before,.cs-bloom,.cs-xp-pop,.cs-level-spark').forEach(node => node.remove());
    element.classList.remove('cs-evolving');
  }

  function reset() {
    settle();
    value = 0;
  }

  function update(result?: MoveResult, events?: ReturnType<typeof record>) {
    // Prefer the actual matched pair. If both critters grow, show the pair's
    // new form here while its newly created neighbor celebrates on the board.
    const pairs = result?.rewards.map(r => r.value) ?? [];
    const trained = [...pairs,...(result?.merges.map(m => form(m.value)) ?? [])];
    const growing = trained.find(n => stageOf(j.xp,n) < maxLevel);
    const next = events?.evolved[0] ?? growing ?? pairs[0] ?? (value || 2);
    if (!trained.length && value === next) return;
    settle();
    const current = trainingProgress(j.xp,next);
    const before = trainingProgress(events?.previousXp ?? j.xp,next);
    const earned = current.total - before.total;
    const evolved = current.level !== before.level;
    const animate = earned && motion() && !document.hidden && !element.closest('.cs-rest');
    const label = current.level === maxLevel ? 'Max' : current.xp + '/' + current.target + ' XP';
    const title = species[next].name;
    if (next !== value || evolved) {
      avatar.replaceChildren(critter(j,next));
      element.style.setProperty('--tone',species[next].color);
      name.textContent = title;
      rank.textContent = 'Lv. ' + current.level;
      value = next;
    }
    element.setAttribute('aria-label',title + ', level ' + current.level + ', ' + label + '. Open Critters.');
    element.title = title + ' · ' + label;
    amount.textContent = label;
    fill.style.width = 100 * current.fraction + '%';
    if (!animate || before.level === maxLevel) return;

    // Even when the focus switches species, animate from that critter's own
    // pre-swipe XP. A completed bar lights up before the next one begins.
    const frames: Keyframe[] = [{width:100 * before.fraction + '%'}];
    if (evolved) {
      frames.push({width:'100%',filter:'brightness(1.8)',offset:.32},{width:'100%',offset:.58});
      if (current.level < maxLevel) frames.push({width:'0%',offset:.59});
      amount.textContent = before.target + '/' + before.target + ' XP';
      rank.textContent = 'Lv. ' + before.level;
      const revealLevel = () => {
        amount.textContent = label;
        rank.textContent = 'Lv. ' + current.level;
        finishLevel = undefined;
      };
      finishLevel = revealLevel;
      const old = portrait(value,false,false,before.level);
      old.classList.add('cs-before');
      avatar.append(old,h('i',{class:'cs-bloom'}));
      element.classList.add('cs-evolving');
      animatePortraits(avatar,true);
      rank.animate([{color:'#ffe681',scale:1.32},{color:'#fff9ef',scale:1}],{duration:460,delay:435});
      const reveal = amount.animate({color:['#fff','#fff2a8']},{duration:435});
      reveal.onfinish = () => {
        if (finishLevel === revealLevel) revealLevel();
      };
      for (let i=0; i<7; i++) {
        const spark = h('i',{class:'cs-level-spark'});
        avatar.append(spark);
        const a = 2 * Math.PI * i / 7;
        const fly = 'translate(' + Math.round(Math.cos(a)*545) + '%,' + Math.round(Math.sin(a)*495) + '%)';
        spark.animate([
          {opacity:0,scale:.25},
          {opacity:1,scale:1.2,offset:.22},
          {opacity:0,scale:1,transform:fly + ' rotate(90deg)'},
        ],{duration:510,delay:390+i*12,fill:'both',easing:'ease-out'}).onfinish = () => spark.remove();
      }
    } else {
      avatar.animate({translate:['0 0','0 -4px','0 0'],scale:[1,1.08,1]},
        {duration:365,delay:105,easing:'ease-out'});
    }
    frames.push({width:fill.style.width});
    fill.animate(frames,{delay:100,duration:evolved ? 980 : 470,easing:'ease-out',fill:'backwards'});
    if (!evolved) {
      fill.animate({filter:['brightness(1)','brightness(1.55)','brightness(1)']},
        {delay:105,duration:470});
    }
    track.animate({boxShadow:['0 0 0 transparent','0 0 7px var(--tone)','0 0 0 transparent']},
      {delay:130,duration:590});
    const pop = h('span',{class:'cs-xp-pop','aria-hidden':'true'},'+' + earned + ' XP');
    element.append(pop);
    pop.animate([
      {opacity:0,translate:'0 5px',scale:.6},
      {opacity:1,translate:'0 0',scale:1.18,offset:.23},
      {opacity:1,translate:'0 -1px',scale:1,offset:.74},
      {opacity:0,translate:'0 -8px',scale:.98},
    ],{duration:780,delay:105,fill:'both'}).onfinish = () => pop.remove();
  }

  return {element, update, reset, setPaused: (paused: boolean) => { if (paused || !motion()) settle(); }};
}
