import {
  ArrowRight, Footprints, Map as MapIcon, Settings, Star,
} from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { icon } from '../../lib/icon';
import type { MountFn } from '../../types';
import { animatePortraits, arrows, critter, levelMeter, number } from './art';
import { progressStrip } from './progress';
import { audioFor } from './audio';
import { playfield } from './board';
import { crossing } from './crossing';
import { species } from './creatures';
import { move, rescue, rescueCost, type Direction, type MoveResult, type Run } from './engine';
import { farthest, openJournal, record, resumeZone, storageKey, travel } from './journal';
import { menus } from './menus';
import { zones } from './scoring';
import { price, showRescue } from './make-room';
import { zoneRule, zoneRuleText } from './bonus';
import bonusCss from './bonus.css?inline';
import { lesson } from './lesson';
import { titleScreen } from './journey';
import { themeFrame } from './frame';
import crittersCss from './critters.css?inline';
import frameCss from './frame.css?inline';
import { scenery } from './scenery';
import { world } from './world';
import atlasCss from './atlas.css?inline';
import playCss from './play.css?inline';
import motionCss from './board-motion.css?inline';
import crossingCss from './crossing.css?inline';
import routes from './routes.css?inline';
import extra from './adventure.css?inline';
import css from './style.css?inline';

const directions: Record<string, Direction> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  w: 'up', a: 'left', s: 'down', d: 'right',
};

export const mount: MountFn = (root, { signal }) => {
  useStyles(css + extra + atlasCss + routes + playCss + motionCss + crossingCss + bonusCss + crittersCss + frameCss, signal);
  const standalone = !root.closest('.host') || root.hasAttribute('data-standalone');
  const seed = () => Math.floor(Math.random() * 2 ** 32);
  const journal = openJournal(seed(), () => localStorage.getItem(storageKey));
  const sound = audioFor(journal, signal);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = () => journal.motion && !reduced.matches;
  const scene = scenery(signal);
  const field = playfield(slide, value => {
    if (swap || screen !== 'game' || ui.dialog.open) return;
    sound.click();
    ui.openCritters(value);
  });
  let screen: 'title' | 'lesson' | 'game' | 'map' = 'title';
  let practice: ReturnType<typeof lesson> | undefined;
  let chart: ReturnType<typeof world> | undefined;
  let leaveLesson = () => {};
  let current: HTMLElement;
  let lastScore: MoveResult | undefined;
  let swap: ReturnType<typeof crossing> | undefined;
  let buffered: Direction | undefined;
  let showArrows = false;
  const ui = menus(journal, { save, start, audio: sound.unlock, home, sync,
    arrows: () => showArrows,
    toggleArrows: () => { showArrows = !showArrows; controls.hidden = !showArrows; },
    map: () => openMap(), learn: () => learn() }, standalone);
  const progress = progressStrip(journal, value => ui.openCritters(value), motion);
  const settings = h('button', { class:'cs-tool cs-open-settings', 'aria-label':'Settings', title:'Settings (Esc)',
    onclick: () => ui.pause() }, icon(Settings,23));
  const place = h('span');
  const mapButton = h('button', { class:'cs-open-map', title:'World map', onclick: () => openMap() },
    icon(MapIcon,23), place);
  const deadline = h('span', { class:'cs-moves' });
  const header = h('header', { class:'cs-header' }, mapButton, deadline, settings);
  const meter = levelMeter();
  const onward = h('button', { class:'cs-onward', onclick: () => {
    if (journal.run.zone < zones.length) visit(journal.run.zone + 1);
    else openMap();
  } });
  const effects = h('button', { class:'cs-effect', onclick: () => ui.rules(lastScore), title:'Zone rule and last match' });
  const stats = h('section', { class:'cs-stats', 'aria-label':'Zone progress' }, meter.element, onward, effects);
  const next = h('div', { class:'cs-next', role:'img' });
  const buttons = (Object.keys(arrows) as Direction[]).map(dir =>
    h('button', { class: 'cs-key', title: 'Slide ' + dir, 'aria-label': 'Slide ' + dir, onclick: () => slide(dir) },
      icon(arrows[dir], 19)));
  const controls = h('div', { class: 'cs-controls' }, ...buttons);
  const footer = h('footer', { class:'cs-actions' }, progress.element, next);
  const resume = h('button', { class:'cs-btn cs-primary cs-resume', onclick: handleFullBoard });
  const storage = h('div', { class: 'cs-storage', hidden: true, role: 'status' }, 'Saving unavailable. Keep this tab open to continue.');
  const readout = h('span', { class: 'cs-sr', 'aria-live': 'polite' });
  const main = h('div', { class: 'cs-layout' }, header, stats,
    h('div', { class: 'cs-play' }, field.board, resume), footer, controls, readout);
  const game = h('div', { class: 'cs' }, scene.element, ui.dialog, storage);
  root.append(game);

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(journal));
      storage.hidden = true;
    } catch { storage.hidden = false; }
  }

  function sync() {
    if (signal.aborted) return;
    const live = motion() && !document.hidden;
    if (!live || ui.dialog.open) {
      finishSwap();
      field.settle();
      meter.settle();
    }
    game.classList.toggle('cs-still', !motion());
    game.classList.toggle('cs-rest', ui.dialog.open);
    progress.setPaused(document.hidden || ui.dialog.open);
    scene.setPaused(!live || ui.dialog.open);
    if (current) animatePortraits(current, live && !ui.dialog.open);
    animatePortraits(ui.dialog, live && ui.dialog.open);
  }
  function show(which: typeof screen, element: HTMLElement) {
    if (screen === 'map') { chart?.dispose(); chart = undefined; }
    if (screen === 'game') progress.reset();
    if (which !== 'lesson') practice = undefined;
    if (current) {
      animatePortraits(current, false);
      current.remove();
    }
    current = element;
    screen = which;
    game.dataset.screen = which;
    game.insertBefore(current, ui.dialog);
    game.scrollTop = 0;
    sync();
  }

  function home() {
    scene.setLevel(0);
    show('title', titleScreen(journal, {
      start: mode => {
        const zone = resumeZone(journal,mode);
        if (zone) visit(zone,mode);
        else if (!journal.learned) learn(() => openMap(farthest(journal),mode));
        else openMap(farthest(journal),mode);
      },
      learn: () => learn(), openCritters: () => ui.openCritters(), map: () => openMap(),
      settings: () => ui.pause(true), chirp: () => sound.slide(1, false),
    }));
  }

  function openMap(selected = farthest(journal), mode = journal.run.mode) {
    const backToGame = screen === 'game';
    chart = world(journal, selected, zone => {
      if (!journal.learned) learn(() => visit(zone,mode), false);
      else visit(zone,mode);
    }, backToGame ? play : home, zone => scene.setLevel(zone), mode);
    show('map', chart.element);
    sync();
  }

  function visit(zone: number, mode = journal.run.mode, restart = false) {
    if (restart || journal.run.zone !== zone || journal.run.mode !== mode) {
      lastScore = undefined;
      progress.reset();
    }
    travel(journal, zone, seed(), mode, restart);
    play();
  }

  function start(mode: Run['mode'], restart = false) {
    const go = () => visit(journal.run.zone, mode, restart);
    if (!journal.learned) learn(go,false);
    else go();
  }

  function play() {
    show('game', main);
    refresh();
  }

  function learn(after?: () => void, toMap = true) {
    const fallback = screen === 'game' ? play : home;
    const finish = () => {
      journal.learned = true;
      save();
      (after ?? fallback)();
    };
    leaveLesson = after ? finish : fallback;
    practice = lesson({ finish, leave: leaveLesson, sound: () => sound.slide(1, true), sync, motion },
      !!after && toMap);
    show('lesson', practice.element);
  }

  function refresh(result?: MoveResult, events?: ReturnType<typeof record>, rescued?: Run) {
    field.board.querySelector('.cs-spent')?.remove();
    stats.querySelector('.cs-award')?.remove();
    const run = journal.run;
    const zone = zones[run.zone - 1];
    const complete = run.score >= zone.goal;
    const departing = !!events?.crossed;
    const challenge = run.mode === 'challenge' && !complete;
    scene.setLevel(run.zone);
    themeFrame(main,run.zone,signal);
    place.textContent = zone.name;
    mapButton.setAttribute('aria-label','World map, ' + zone.name);
    deadline.hidden = !challenge;
    deadline.replaceChildren(icon(Footprints,16), String(run.moves));
    deadline.setAttribute('aria-label', run.moves + ' moves left');
    header.classList.toggle('cs-urgent', challenge && run.moves <= 5);
    meter.element.hidden = complete && !departing;
    meter.track.classList.toggle('cs-from-save', !result && !rescued);
    meter.track.classList.toggle('cs-paying', !!rescued);
    meter.set(run.score,zone.goal,'Zone stars', motion() && !meter.element.hidden ? result?.gain : 0);
    onward.hidden = !complete || departing;
    if (!onward.hidden) {
      onward.replaceChildren(icon(Star,18), number(run.score),
        h('span',{}, zones[run.zone]?.name ?? 'Map complete!'), icon(ArrowRight,18));
    }
    if (effects.dataset.zone !== String(run.zone)) {
      effects.dataset.zone = String(run.zone);
      effects.setAttribute('aria-label', 'Last match. ' + zoneRuleText(run.zone));
      effects.replaceChildren(zoneRule(run.zone));
    }
    progress.update(result,events);
    next.replaceChildren(h('span',{},'Joins next'), critter(journal,run.next));
    next.title = species[run.next].name + ' joins after your next slide.';
    next.setAttribute('aria-label',next.title);
    controls.hidden = !showArrows;
    resume.hidden = departing || run.phase === 'play';
    if (!resume.hidden) {
      const cost = rescueCost(run);
      const label = run.phase === 'stuck' ? 'Make room' : 'See results';
      resume.setAttribute('aria-label', cost ? label + ' for ' + cost + (cost === 1 ? ' star' : ' stars') : label);
      resume.replaceChildren(label);
      if (cost) resume.append(price(cost));
    }
    field.render(journal,result,events?.evolved);
    if (rescued) showRescue(main,rescued,motion());
    if (result?.sparks && motion()) {
      effects.firstElementChild?.animate({scale:['1','1.13','1']}, {duration:440,easing:'ease-out'});
    }
    sync();
    if (!departing) save();
  }

  // Commit travel before the first animation frame. Even if the tab closes
  // during the flip, the win and both boards are already in the same save.
  function advance(zone: number, winningCell: number) {
    const finale = zone > zones.length;
    if (!finale) {
      lastScore = undefined;
      travel(journal, zone, seed());
    }
    save();
    const arrive = () => {
      refresh();
      readout.textContent = finale ? 'Map complete!' :
        'Zone cleared. ' + zones[zone-1].name + '. ' + zoneRuleText(zone);
    };
    if (!motion() || document.hidden) { arrive(); return; }
    swap = crossing(field.board, zone, arrive, () => {
      swap = undefined;
      const direction = buffered;
      buffered = undefined;
      if (direction) slide(direction,!finale);
    }, winningCell);
  }

  function finishSwap() {
    const current = swap;
    swap = undefined;
    buffered = undefined;
    current?.finish();
  }

  function handleFullBoard() {
    const before = journal.run;
    const helped = rescue(before);
    if (helped === before) { ui.result(); return; }
    const cost = before.score - helped.score;
    journal.run = helped;
    refresh(undefined,undefined,before);
    sound.makeRoom();
    readout.textContent = 'Room made. ' + cost + ' stars spent, ' + number(helped.score) + ' left.';
  }

  function award(gain: number) {
    const label = h('span', { class:'cs-award', 'aria-hidden':'true' }, '+' + number(gain));
    stats.querySelector('.cs-award')?.remove();
    meter.element.append(label);
    if (gain >= 1_000) label.classList.add('cs-big-award');
    // Land once, in the star meter. Last match keeps the arithmetic.
    const animate = motion();
    label.animate(animate ? [
      { opacity:0, transform:'translateY(4px) scale(.72)' },
      { opacity:1, transform:'scale(1.15)', offset:.17 },
      { opacity:1, transform:'none', offset:.30 },
      { opacity:1, transform:'none', offset:.75 },
      { opacity:0, transform:'translateY(-5px)' },
    ] : [{opacity:1},{opacity:1}], { delay:animate ? 165 : 0, duration:735, fill:'both' })
      .onfinish = () => label.remove();
  }

  function slide(direction: Direction, onArrival = false) {
    if (swap) {
      // Retain one intended swipe, never a queue of blind moves.
      buffered = direction;
      return;
    }
    if (ui.dialog.open || screen !== 'game' || journal.run.phase !== 'play') return;
    const result = move(journal.run, direction, journal.xp);
    // A swipe queued on the old board must not immediately strand the
    // player on a nearly full save or spend the final Challenge move.
    if (onArrival && result?.run.phase !== 'play') return;
    if (!result) {
      field.bump(direction);
      return;
    }
    const events = record(journal,result);
    const {discoveries, evolved, crossed} = events;
    const {run, merges, gain} = result;
    const largest = merges.reduce((highest,m) => Math.max(highest,m.value),0);
    sound.slide(merges.length, !crossed && !!(discoveries.length || evolved.length), largest);
    if (crossed) sound.clearZone();
    if (largest >= 2048) scene.sunrise();
    refresh(result,events);
    if (gain) {
      lastScore = result;
      if (!meter.element.hidden) award(gain);
    }
    readout.textContent = (gain ? number(gain) + ' stars. ' : '') + number(run.score) + ' stars in ' +
      zones[run.zone - 1].name + (run.phase === 'stuck' ? '. Board full.' : run.phase === 'expired' ? '. Out of moves.' : '');
    if (crossed) {
      const winner = merges.find(m => m.value === largest)!;
      advance(events.destination ?? zones.length + 1, winner.at);
    }
  }

  game.addEventListener('pointerdown', sound.unlock, { signal });
  game.addEventListener('click', event => {
    if ((event.target as Element).closest('button:not(.cs-key)')) {
      finishSwap();
      sound.click();
    }
  }, { capture: true, signal });

  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    sound.unlock();
    if (ui.dialog.open || e.defaultPrevented) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (screen === 'title') {
      if (key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        const challenge = journal.playing && journal.run.mode === 'challenge';
        current.querySelector<HTMLButtonElement>(challenge ? '.cs-challenge-start' : '.cs-start')!.click();
      } else if (key === 'Escape') ui.pause(true);
      return;
    }
    if (screen === 'map') {
      if (key === 'Escape') chart?.back();
      else if (key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        chart?.enter();
      }
      return;
    }
    if (screen === 'lesson') {
      if (e.repeat) return;
      if (Object.hasOwn(directions, key)) {
        e.preventDefault();
        practice?.advance(directions[key]);
      } else if (key === 'Escape') leaveLesson();
      else if (key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        practice?.proceed();
      }
      return;
    }
    if (Object.hasOwn(directions, key)) {
      e.preventDefault();
      slide(directions[key]);
    } else if (!e.repeat && key === 'Escape') {
      e.preventDefault();
      finishSwap();
      ui.pause();
    }
  }, { signal });

  reduced.addEventListener('change', sync, { signal });
  document.addEventListener('visibilitychange', sync, { signal });
  home();
  return () => {
    swap?.cancel();
    progress.reset();
    meter.settle();
    chart?.dispose();
    ui.dialog.close();
    game.remove();
  };
};
