import { useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { hud, type Panel } from './hud';
import { canCollect, equipModel, objective, readProgress, recordClear, saveKey, zoneSize } from './progress';
import { zoneOf } from './zones';
import { isReward, paths } from './atlas';
import { journey, type Point } from './course';
import { routeMap } from './map';
import { catchSlide, firstContact, isSliding, landingYaw, safeLanding, simulate, STEP, touchesGem } from './physics';
import { createSound } from './sound';
import { clamp } from './stack';
import { Stage, type Scene } from './stage';
import { grove } from './grove';
import { bonusIsland } from './island';
import { destination, nearestGrove, placeGates, placeIslandGates } from './hub';
import { orchardMap } from './orchard-map';
import mapCss from './orchard-map.css?inline';
import css from './style.css?inline';
import hubCss from './levels.css?inline';
import reunionCss from './reunion.css?inline';
import rewardCss from './chest.css?inline';

export const mount: MountFn = (root, { signal }) => {
  useStyles(css + '\n' + mapCss + '\n' + hubCss + '\n' + rewardCss + '\n' + reunionCss, signal);
  const sound = createSound(signal);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const params = new URLSearchParams(location.search);
  const testing = params.has('test');
  const state = readProgress(journey, testing ? undefined : { getItem: k => localStorage.getItem(k) });
  const { book, runs } = state;
  if (!state.audio) sound.enable(false);
  const requested = Number(params.get('level'));
  let level = testing && journey[requested] ? requested : state.level;
  let started = testing && params.has('level');
  let canSave = true;
  function save() {
    if (testing) return;
    state.zoom = (away?.stage ?? stage).zoom;
    try {
      localStorage.setItem(saveKey, JSON.stringify(state));
      canSave = true;
    } catch { canSave = false; }
  }

  let course = journey[0];
  let game: Scene, shots = 0;
  // Suspend the exact course frame, even mid-flight, while visiting home.
  let away: {
    stage: Stage; game: Scene; garden: ReturnType<typeof grove>; light: (zone: number) => void;
    island?: ReturnType<typeof bonusIsland>; zone: number;
  } | undefined;
  let idle = 0;
  let panel: Panel | undefined;
  const history: Panel[] = [];
  let milestone = '', finale = false;
  let timer = 0, note = 0;
  let drag: { id: number; x: number; y: number; angle: number; mode: 'pull' | 'orbit' | 'miss'; plot?: number | 'bonus' } | undefined;
  let bufferedPull: { x: number; y: number } | undefined;
  let tappedPlot: number | 'bonus' | undefined;
  const contacts = new Map<number, PointerEvent>();
  let pinch = 0;
  let keys: { angle: number; power: number } | undefined;
  const ui = hud(root, {
    load: startCourse, retry, open, resume, visit, travel, visiting: () => !!away,
    chart: () => {
      const { island, garden, zone } = away!;
      return orchardMap(garden, island ? garden.plots[zone].arrival : game.feet, state, travel, () => resume());
    },
    onIsland: () => !!away?.island,
    zone: () => away?.zone ?? Math.floor(level / zoneSize),
    started: () => started,
    tick: () => { sound.unlock(); sound.tap(); },
    fanfare: friend => sound.reunion(state.reunions[0], friend),
    completionCue: cue => sound.completion(state.completions[0], cue),
    chestCue: (cue, progress) => sound.chest(cue, state.gift!, progress),
    preview: id => sound.preview(id),
    accept: (wear, keepAll) => {
      if (!isReward(panel)) return;
      const id = panel === 'chest' ? state.gift :
        panel === 'reunion' ? state.reunions.shift() : state.completions.shift();
      if (id === undefined) return;
      if (panel === 'chest') delete state.gift;
      else if (panel === 'reunion' && keepAll) state.reunions.length = 0;
      sound.unlock();
      sound.collect(id);
      if (wear) wearModel(id);
      else save();
      panel = reward() ?? (game.won ? 'result' : 'intro');
      ui.panel(panel, state, milestone, finale);
    },
    equip: id => { wearModel(id); sound.collect(id); resume(false, 'prize'); },
    map: () => routeMap(course, game, stage.land, stage.camera.angle),
    canSave: () => canSave,
    toggleMusic: () => { state.music = !state.music; sound.tap(); save(); },
    toggle: () => { state.audio = !state.audio; sound.enable(state.audio); sound.tap(); save(); },
  });
  const canvas = ui.stage;
  let stage = new Stage(canvas);
  let cam = stage.camera;
  stage.zoom = state.zoom;
  const reward = () => state.gift !== undefined ? 'chest' : state.reunions.length ? 'reunion' :
    state.completions.length ? 'completion' : undefined;
  function wearModel(id: number) {
    equipModel(state, id);
    game.model = state.model;
    if (away) ui.hub.outfit(state.model);
    stage.draw(game);
    save();
  }

  function active() {
    idle = 0;
    ui.guide.el.hidden = true;
  }
  function idlePrompt(dt: number) {
    if (game.flight || game.won || game.held || contacts.size || note || document.hidden) {
      active();
      return;
    }
    idle += dt;
    if (idle >= 18) active();
    if (idle < 12 || !ui.guide.el.hidden) return;
    const p = cam.point(game.feet);
    // Use the same camera transform as the pull input. At the tee a player
    // can copy the direction on screen in either portrait or landscape.
    const [tee, first] = course.stops;
    const opening = !away && game.feet === tee;
    const plot = away && away.garden.plots[away.zone];
    const gate = away?.island?.gates[6] ?? plot?.gates[0];
    const angle = gate ? cam.angle + Math.atan2(gate.z - game.feet.z, gate.x - game.feet.x) :
      opening ? cam.angle + Math.atan2(first.z - tee.z, first.x - tee.x) : stage.portrait ? -1.42 : -.78;
    const dx = -Math.cos(angle), dy = -Math.sin(angle) * cam.tilt;
    const pull = pullLimit() * (gate ? .88 : opening && level === 0 ? .91 : .72) / Math.hypot(dx, dy);
    ui.guide.position(p.x * stage.ratio, (p.y - cam.scale * .5) * stage.ratio,
      canvas.clientWidth, canvas.clientHeight, dx * pull, dy * pull);
  }

  function refresh() {
    const goal = objective(course, game.collected, game.saved, game.feet);
    game.next = goal.next;
    game.locked = goal.locked;
    ui.updateScore(shots, game.collected.size, game.saved, goal);
    return goal;
  }

  // Never save an airborne position. A tab closed during a shot will
  // resume at the previous landing, with the same count and pickups.
  function checkpoint() {
    if (!away && shots && !game.flight && !game.won) {
      const { x, y, z } = game.feet;
      runs[level] = { shots, gems: [...game.collected], rescued: game.saved, feet: { x, y, z }, angle: stage.target, facing: game.facing };
    }
    save();
  }

  function retry() {
    if (game.won && !panel) return;
    if (away) return away.island ? travel(away.zone, true) : travel(-1);
    sound.unlock(); sound.tap();
    delete runs[level];
    load(level);
  }

  function travel(zone: number, bonus = false) {
    if (!away) return;
    cancel();
    active();
    sound.unlock(); sound.tap();
    panel = undefined;
    history.length = 0;
    ui.dialog.close();
    const { garden } = away;
    away.zone = zone;
    if (bonus && zone >= 0) {
      if (away.island?.zone !== zone) {
        away.island = bonusIsland(zone, book);
        placeIslandGates(away.island, book);
      }
    } else {
      away.island = undefined;
      away.light(zone);
    }
    const { island } = away;
    const room = island ?? garden;
    if (course !== room.course) {
      course = room.course;
      stage.load(course, room);
    }
    const plot = garden.plots[zone];
    const feet = island?.arrival ?? plot?.arrival ?? course.stops[0];
    game = { feet, won: false, held: false, saved: false, collected: new Set(), model: state.model };
    stage.faceGrove(feet, island ? Math.PI / 4 : plot?.angle ?? Math.PI / 4);
    if (!island && plot && paths.chapter(zone).some(id => book[id]?.fruit) && !stage.reduced)
      stage.effect({ ...plot.tree, y: 2 }, 'fruit');
    ui.visit(!!island);
    ui.hub.show(zone, state, state.level, room);
    note = 0;
    ui.hint();
    measure();
    stage.draw(game);
    ui.hub.frame(stage, game, room, zone);
    ui.reveal();
    canvas.focus({ preventScroll: true });
  }

  function visit() {
    if (away || (game.won && !panel)) return;
    cancel();
    checkpoint();
    const fromBonus = started && paths.optional(level);
    started = true;
    const garden = grove(book);
    const light = placeGates(garden, book);
    away = { stage, game, garden, light, zone: -1 };
    stage = new Stage(canvas);
    stage.reduced = motion.matches;
    cam = stage.camera;
    travel(Math.floor(level / zoneSize), fromBonus);
  }

  function startCourse(n: number) {
    sound.unlock();
    if (away) {
      cancel();
      active();
      stage = away.stage;
      game = away.game;
      away = undefined;
      cam = stage.camera;
      course = journey[level];
      game.model = state.model;
      if (n === level && !game.won) {
        note = 0;
        ui.hint();
        ui.updateCourse(level);
        refresh();
        measure();
        stage.reduced = motion.matches;
        stage.resize();
        stage.draw(game);
        ui.reveal();
        resume(true);
        return;
      }
    }
    sound.tap();
    load(n);
    canvas.focus({ preventScroll: true });
  }

  function load(n: number) {
    active();
    if (game) { started = true; ui.reveal(); }
    if (!journey[n]) n = 0;
    if (contacts.size || keys) cancel();
    panel = undefined;
    history.length = 0;
    ui.dialog.close();
    level = state.level = n;
    course = journey[level];
    stage.reduced = motion.matches;
    stage.load(course);
    const run = runs[level];
    const feet = run && safeLanding(stage.land, run.feet);
    const restore = !!feet;
    if (restore) run.feet = feet;
    else delete runs[level];
    game = {
      feet: restore ? run.feet : course.stops[0], won: false, held: false, saved: restore && run.rescued,
      collected: new Set(restore ? run.gems : []), model: state.model,
    };
    shots = restore ? run.shots : 0;
    timer = note = 0;
    ui.updateCourse(n);
    ui.hint();
    refresh();
    if (restore) {
      game.facing = run.facing;
      stage.target = run.angle;
      stage.animate(1, game);
      notify('Resumed from your last landing', 1.9);
    }
    milestone = '';
    finale = false;
    canvas.style.cursor = 'grab';
    stage.draw(game);
    save();
  }

  function notify(message: string, seconds = 1.5) {
    note = seconds; ui.hint(undefined, message);
  }

  function stopAim() {
    if (game.held) sound.cancel();
    drag = keys = game.aim = bufferedPull = undefined;
    game.held = false;
    if (!note) ui.hint();
  }

  function cancel() {
    for (const id of contacts.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    contacts.clear();
    pinch = 0;
    stopAim();
    canvas.style.cursor = 'grab';
  }

  function open(which: Panel) {
    active();
    if (game.won && !panel && which !== 'result' && which !== reward()) return;
    cancel();
    // A saved chest can reopen before any input has unlocked audio.
    if ((started || panel) && !document.hidden && !isReward(which)) {
      sound.unlock();
      if (which !== 'result') sound.tap();
    }
    if (!panel) {
      checkpoint();
      stage.draw(game);
    }
    const back = history.indexOf(which);
    if (back !== -1) history.length = back;
    else if (panel && panel !== which) history.push(panel);
    panel = which;
    ui.panel(which, state, milestone, finale);
    if (testing) canvas.dataset.state = 'pause';
  }

  function resume(toGame = false, feedback: 'tap' | 'prize' = 'tap') {
    if (!toGame && !started && panel === 'intro') return;
    if (!toGame && history.length) {
      panel = history.pop()!;
      if (feedback === 'tap') sound.tap();
      ui.panel(panel, state, milestone, finale, true);
      return;
    }
    if (game.won) return;
    history.length = 0;
    panel = undefined;
    if (feedback === 'tap') sound.tap();
    ui.dialog.close();
    canvas.focus({ preventScroll: true });
  }

  function orbit(steps: number) {
    active();
    if (panel || contacts.size || game.won) return;
    cancel();
    sound.unlock(); sound.tap();
    stage.target += steps * Math.PI / 4;
  }

  function setZoom(value: number) {
    const previous = stage.zoom;
    stage.zoom = value;
    if (stage.zoom === previous) return;
    active();
    save();
  }

  function zoomStep(direction: number) {
    if (!panel) setZoom(direction ? Math.round((stage.zoom + direction * .2) * 100) / 100 : 1);
  }

  canvas.addEventListener('wheel', e => {
    if (panel) return;
    e.preventDefault();
    const unit = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 :
      e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? canvas.clientHeight : 1;
    // Trackpad pinches are delivered as small Ctrl-wheel deltas.
    const delta = clamp(e.deltaY * unit * (e.ctrlKey ? .01 : .0018), -.4, .4);
    setZoom(stage.zoom * Math.exp(-delta));
  }, { signal, passive: false });

  function player() {
    const pos = cam.point(game.feet);
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + pos.x * stage.ratio, y: rect.top + (pos.y - cam.scale * .54) * rect.height / canvas.height };
  }
  function pullLimit() {
    return clamp(Math.min(canvas.clientWidth, canvas.clientHeight) * .21, 62, 174);
  }
  function aim(x: number, y: number) {
    const distance = Math.hypot(x, y);
    const power = Math.min(1, distance / pullLimit());
    note = 0;
    if (distance < 5) {
      game.aim = undefined; ui.hint(0); return;
    }
    const { dx, dz } = cam.direction(-x, -y);
    const scale = power * pullLimit() / distance / stage.ratio;
    const shot = simulate(course, stage.land, game.feet, dx, dz, power);
    game.aim = { x: x * scale, y: y * scale, power, shot, preview: firstContact(shot) };
    sound.pull(power, state.model);
    ui.hint(power, undefined, game.aim.preview);
  }

  function launch() {
    const guide = game.aim;
    if (!guide || game.flight || game.won || panel) { cancel(); return; }
    game.flight = { shot: guide.shot, frame: 0 };
    game.held = false;
    cancel();
    sound.launch(guide.power, state.model);
    stage.effect(game.feet, 'launch', guide.power);
    if (!away) { shots++; refresh(); }
  }

  function finish() {
    const zone = Math.floor(level / zoneSize);
    const prior = book[level];
    recordClear(state, level, shots, game.collected.size, game.saved, course.par);
    finale = paths.finale(book, level, prior);
    if (prior && shots < prior.shots) milestone = `Personal best   ·   ${shots} shots   ·   ${prior.shots - shots} saved`;
    else if (shots < course.par) milestone = `${course.par - shots} under par   ·   ${game.collected.size}/3 gems`;
    state.level = paths.next(book, level);
    save();
    game.won = true;
    timer = 0;
    stage.effect(game.feet, 'win', 1);
    sound.win(!paths.optional(level) && paths.chapter(zone).at(-1) === level || finale, zone, finale && !state.completions.length);
    if (level === journey.length - 1) notify('The mother tree   ·   ' + shots + ' shots', 2.1);
    ui.announce(course.name + ' clear! ' + shots + ' shots.');
  }

  function touchdown(frames: Point[], i: number, playSound = true) {
    const strength = clamp((frames[i - 1].y - frames[i].y) / (STEP * 22), .2, 1);
    if (playSound) sound.land(strength, state.model);
    stage.effect(frames[i], 'dust', strength);
  }

  function grab() {
    const flight = game.flight;
    if (!flight || flight.caught) return false;
    const caught = catchSlide(course, flight.shot, flight.frame);
    if (!caught) return false;
    flight.shot = caught;
    flight.caught = true;
    // For a grab on the ground, finish the shot now so this same drag
    // can aim again. A slightly early press still has to reach contact.
    if (flight.frame > caught.frames.length - 1) {
      flight.frame = caught.frames.length;
      fly(0);
    }
    return true;
  }

  // Handle the first touchdown before a long skid can carry the player
  // past the doorway. A shorter shot can also settle on the threshold.
  function enterGate(feet: Point) {
    if (!away) return false;
    const gate = destination(away.island ?? away.garden, away.zone, feet);
    if (!gate) return false;
    sound.pad('portal', 0);
    if (gate.kind === 'course') startCourse(gate.id);
    else if (gate.kind === 'travel') travel(gate.zone);
    else travel(away.zone, true);
    return true;
  }

  function fly(dt: number) {
    const flight = game.flight!;
    const { frames, landed, events, slides } = flight.shot;
    const now = flight.frame + dt / STEP;
    // Test every crossed sample, even on a slow frame or a pad chain.
    for (let i = Math.ceil(flight.frame); i < Math.min(now, frames.length); i++) {
      const p = frames[i];
      if (slides.some(slide => slide.start === i)) {
        if (away && enterGate(p)) return;
        game.facing = landingYaw(flight.shot, i) ?? game.facing;
        touchdown(frames, i);
      }
      for (let chain = 0; chain < events.length; chain++) {
        const { frame, kind } = events[chain];
        if (frame !== i) continue;
        game.facing = landingYaw(flight.shot, i) ?? game.facing;
        sound.pad(kind, chain);
        if (course.bonus) ui.combo(flight.shot, chain);
        if (kind === 'portal') {
          stage.effect(p, 'warp');
          if (frames[i + 1]) stage.effect(frames[i + 1], 'warp');
        } else if (kind !== 'thorn') stage.effect(p, kind === 'spring' ? 'spring' : 'pad');
      }
      game.feet = p;
      if (away) continue;
      const locked = game.locked;
      course.gems.forEach((gem, j) => {
        if (game.collected.has(j) || !touchesGem(p, gem)) return;
        if (!canCollect(course.goal, game.collected.size, j)) {
          if (!i || !touchesGem(frames[i - 1], gem)) notify('Gem ' + (game.collected.size + 1) + ' next', 1.4);
        } else {
          game.collected.add(j);
          sound.gem(game.collected.size);
          stage.effect(gem, 'gem');
          refresh();
        }
      });
      if (!game.saved && touchesGem(p, course.cache)) {
        game.saved = true;
        stage.effect(course.cache, 'spring');
        sound.rescue();
        notify('Friend rescued!');
        refresh();
      }
      if (locked && !game.locked) notify('Flag open!', 1.4);
    }
    flight.frame = now;
    if (now < frames.length) return;
    game.flight = undefined;
    if (landed >= 0) game.facing = landingYaw(flight.shot, frames.length - 1) ?? game.facing;
    if (flight.caught) {
      stage.effect(game.feet, 'catch');
      sound.catch();
    }
    if (away) {
      if (landed < 0) {
        stage.effect(game.feet, 'miss');
        sound.miss();
        game.feet = frames[0];
        stage.effect(game.feet, 'dust', .4);
      } else {
        if (!slides.length) touchdown(frames, frames.length - 1);
        if (enterGate(game.feet) || away.island) return;
        const zone = nearestGrove(away.garden, game.feet);
        if (zone !== away.zone) {
          away.zone = zone;
          away.light(zone);
          ui.hub.show(zone, state, state.level, away.garden);
          if (zone >= 0) {
            const turn = away.garden.plots[zone].angle - cam.angle;
            stage.target = cam.angle + Math.atan2(Math.sin(turn), Math.cos(turn));
          }
        }
      }
      return;
    }
    if (landed < 0) {
      const thorn = events.at(-1)?.kind === 'thorn';
      const hazard = zoneOf(course.world).hazard;
      const warning = thorn ? 'Thorns!' : { water: 'Splash!', tar: 'Stuck in tar!', lava: 'Hot lava!', mist: 'Into the mist!' }[hazard];
      stage.effect(game.feet, 'miss');
      sound.miss();
      game.feet = frames[0];
      stage.effect(game.feet, 'dust', .4);
      notify(warning, 1.1);
    } else if (landed === course.stops.length - 1 && !game.locked) {
      finish();
      return;
    } else {
      if (landed === course.stops.length - 1) notify('Flag closed   ·   ' + refresh().label, 2.6);
      const end = frames.length - 1;
      if (slides.at(-1)?.end !== end) touchdown(frames, end, events.at(-1)?.frame !== end);
    }
    refresh();
    checkpoint();
  }

  function score() {
    const zone = away?.zone ?? Math.floor(level / zoneSize);
    const track = zone < 0 ? Math.floor(level / zoneSize) : zone;
    const quiet = document.hidden || isReward(panel);
    const mix = quiet ? 0 : game.won ? .14 : panel ? .35 : away ? .74 : 1;
    sound.music(started && state.music ? track : -1, mix);
  }

  function tick(dt: number) {
    score();
    if (panel) return;
    if (note > 0 && (note -= dt) <= 0) { note = 0; ui.hint(); }
    idlePrompt(dt);
    if (game.flight) {
      fly(dt);
      // The finger may already have started pulling during a buffered grab.
      if (!game.flight && bufferedPull) {
        const { x, y } = bufferedPull;
        bufferedPull = undefined;
        if (!game.won) {
          aim(x, y);
          launch();
        }
      } else if (!game.flight && !game.won && drag?.mode === 'pull') {
        const pointer = contacts.get(drag.id);
        if (pointer) {
          game.held = true;
          aim(pointer.clientX - drag.x, pointer.clientY - drag.y);
        }
      }
    }
    if (game.won) {
      const time = timer += dt;
      const linger = level === journey.length - 1 && !stage.reduced;
      if (time > (linger ? 2.1 : .65)) {
        open(reward() ?? 'result');
      } else {
        const target = course.stops.at(-1)!;
        const a = 1 - Math.exp(-dt * 10);
        game.feet = { x: game.feet.x + (target.x - game.feet.x) * a, y: target.y,
          z: game.feet.z + (target.z - game.feet.z) * a };
      }
    }
    stage.animate(dt, game);
    stage.draw(game);
    if (away) ui.hub.frame(stage, game, away.island ?? away.garden, away.zone);
    if (testing) {
      const p = player(), { x, y, z } = game.feet;
      const spot = game.aim?.preview.frames.at(-1);
      Object.assign(canvas.dataset, {
        state: panel ? 'pause' : game.won ? 'won' : game.flight ? 'flight' : game.held ? 'aim' : 'ready',
        orchard: String(!!away), island: String(!!away?.island), player: [p.x, p.y].join(','), feet: [x, y, z].join(','), shots, level, gems: game.collected.size,
        facing: game.facing ?? '', preview: spot ? [spot.x, spot.y, spot.z].join(',') : '',
        sliding: String(isSliding(game.flight)),
        code: paths.number(level), goal: course.goal, locked: game.locked, model: state.model, pull: pullLimit(), angle: cam.angle, tilt: cam.tilt, rescued: game.saved, hiddenBeads: stage.hiddenBeads, scale: cam.scale, zoom: stage.zoom,
      });
    }
  }

  function overHero(e: PointerEvent) {
    const here = player();
    const reach = Math.max(e.pointerType === 'touch' ? 44 : 31, cam.scale * stage.ratio * .95);
    return Math.hypot(e.clientX - here.x, e.clientY - here.y) <= reach;
  }
  function treeAt(e: PointerEvent) {
    if (!away || away.island || game.flight) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / stage.ratio, y = (e.clientY - rect.top) / stage.ratio;
    const reach = Math.max(20 / stage.ratio, cam.scale * 1.15);
    let best = Infinity, hit: number | 'bonus' | undefined;
    function consider(p: Point, height: number, i: number | 'bonus') {
      const base = cam.point(p);
      const dy = y - clamp(y, base.y - height * cam.lift * cam.scale, base.y);
      const d = Math.hypot(base.x - x, dy);
      if (d < reach && d < best) { best = d; hit = i; }
    }
    consider({ x: 0, y: .25, z: 0 }, 5, -1);
    for (const [i, { tree, height, landmark, gates, bonus }] of away.garden.plots.entries()) {
      consider(tree, height, i);
      consider(landmark, 3.7, i === away.zone ? 'bonus' : i);
      consider(bonus, 2.4, i === away.zone ? 'bonus' : i);
      if (i !== away.zone) for (const gate of gates) consider(gate, 1.8, i);
    }
    return hit;
  }
  function pinchDistance() {
    const [a, b] = contacts.values();
    return Math.max(8, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
  }
  for (const event of ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const) {
    root.addEventListener(event, active, { signal, capture: true, passive: true });
  }
  canvas.addEventListener('pointerdown', e => {
    tappedPlot = undefined;
    if (panel || game.won || (e.button !== 0 && e.button !== 2)) return;
    if (contacts.size) {
      if (!drag || e.pointerType !== 'touch' || contacts.get(drag.id)?.pointerType !== 'touch') return;
      // A second finger takes ownership of both contacts. Never release a
      // shot or resume a one-finger drag when the pinch ends.
      stopAim();
      stage.target = cam.angle;
      contacts.set(e.pointerId, e);
      canvas.setPointerCapture(e.pointerId);
      pinch = stage.zoom / pinchDistance();
      return;
    }
    if (!e.isPrimary) return;
    sound.unlock();
    cancel();
    // Brake on press anywhere so the slide can't carry past the tap.
    // Only a grab on the sprout can turn into a follow-up shot.
    const onHero = e.button === 0 && overHero(e);
    const plot = e.button === 0 && !onHero ? treeAt(e) : undefined;
    const before = game;
    const caught = e.button === 0 && grab();
    if (game !== before || game.won || panel) return;
    const mode = !onHero ? 'orbit' : !game.flight || caught ? 'pull' : 'miss';
    contacts.set(e.pointerId, e);
    stage.target = cam.angle;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: cam.angle, mode, plot };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    game.held = mode === 'pull' && !game.flight;
    if (game.held) aim(0, 0);
  }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (contacts.has(e.pointerId)) contacts.set(e.pointerId, e);
    if (pinch) {
      setZoom(pinch * pinchDistance());
      return;
    }
    if (!drag) {
      const canGrab = isSliding(game.flight) || (!game.flight && overHero(e));
      canvas.style.cursor = canGrab ? 'grab' : treeAt(e) !== undefined ? 'pointer' : 'ew-resize'; return;
    }
    if (e.pointerId !== drag.id || game.won) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (drag.plot !== undefined && Math.hypot(x, y) > 9) drag.plot = undefined;
    if (drag.mode === 'pull' && !game.flight) aim(x, y);
    if (drag.mode === 'orbit') stage.target = drag.angle + x * Math.PI * 1.6 / canvas.clientWidth;
  }, { signal });
  canvas.addEventListener('pointerup', e => {
    if (pinch && contacts.has(e.pointerId)) { cancel(); return; }
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.plot !== undefined && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= 9) {
      tappedPlot = drag.plot;
      cancel();
      return;
    }
    if (drag.mode !== 'pull' || game.won) { cancel(); return; }
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (game.flight) {
      // A quick flick can finish inside the same early-grab window.
      cancel();
      if (Math.hypot(x, y) >= 5) bufferedPull = { x, y };
      return;
    }
    aim(x, y);
    launch();
  }, { signal });
  // Touch browsers hit-test the synthetic click again after pointerup.
  // Wait for it before placing level buttons under the player's finger.
  canvas.addEventListener('click', () => {
    if (tappedPlot !== undefined && away && !panel) {
      if (tappedPlot === 'bonus') travel(away.zone, true);
      else if (tappedPlot === -1) open('travel');
      else travel(tappedPlot);
    }
    tappedPlot = undefined;
  }, { signal });
  for (const name of ['pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(name, e => { if (contacts.has(e.pointerId)) cancel(); }, { signal });
  }
  canvas.addEventListener('contextmenu', e => e.preventDefault(), { signal });

  function back() {
    if (isReward(panel)) ui.dialog.querySelector<HTMLButtonElement>('.sk-gift-choice button:last-child')?.click();
    else resume();
  }
  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    // Dismissing consecutive prizes must not close the shared dialog.
    // Browsers can send a non-cancelable close request on a second Esc.
    if (panel && key === 'escape') {
      e.preventDefault();
      if (!e.repeat) back();
      return;
    }
    if (key === 'm' && !e.repeat) {
      const chart = away ? 'travel' : 'map';
      if (panel === chart) resume();
      else if (!panel) open(chart);
      return;
    }
    if (panel) return;
    if (key === 'escape' || key === 'p') {
      e.preventDefault();
      if (game.held || contacts.size) cancel();
      else if (away?.island && key === 'escape') travel(away.zone);
      else open('pause');
      return;
    }
    if (key === '+' || key === '=' || key === '-' || key === '0') {
      e.preventDefault();
      zoomStep(key === '0' ? 0 : key === '-' ? -1 : 1);
      return;
    }
    if (key === 'r' && !e.repeat) { retry(); return; }
    if (key === 'q' || key === 'e') {
      if (!e.repeat) orbit(key === 'q' ? -1 : 1);
      return;
    }
    if (game.won || contacts.size) return;
    if ((key === ' ' || key === 'enter') && e.target instanceof HTMLButtonElement) return;
    if (game.flight) {
      if (key === ' ' || key === 'enter') {
        e.preventDefault();
        if (!e.repeat) grab();
      }
      return;
    }
    if (away && !keys && !e.repeat) {
      if (key === 'pageup' || key === 'pagedown') {
        e.preventDefault();
        ui.hub.move(key === 'pageup' ? -1 : 1);
        return;
      }
      const number = '123456789'.indexOf(key);
      if (away.zone >= 0 && number >= 0 && number < (away.island ? 9 : 4)) {
        startCourse(paths.chapter(away.zone, !!away.island)[number]);
        return;
      }
      if (key === 'enter') { e.preventDefault(); ui.hub.play(); return; }
    }
    if (key.startsWith('arrow')) {
      e.preventDefault();
      sound.unlock();
      canvas.focus({ preventScroll: true });
      stage.target = cam.angle;
      keys ??= { angle: -.5, power: .72 };
      const step = e.shiftKey ? .25 : 1;
      keys.angle += (key === 'arrowleft' ? -1 : key === 'arrowright' ? 1 : 0) * .038 * step;
      keys.power = clamp(keys.power + (key === 'arrowup' ? .025 : key === 'arrowdown' ? -.025 : 0) * step, .09, 1);
      const d = -keys.power * pullLimit();
      game.held = true;
      aim(Math.cos(keys.angle) * d, Math.sin(keys.angle) * d);
    } else if (keys && (key === ' ' || key === 'enter')) { e.preventDefault(); launch(); }
  }, { signal });
  ui.dialog.addEventListener('cancel', e => {
    e.preventDefault();
    back();
  }, { signal });
  ui.dialog.addEventListener('close', () => {
    if (panel && !ui.dialog.open && ui.dialog.isConnected) ui.dialog.showModal();
  }, { signal });
  window.addEventListener('blur', cancel, { signal });
  window.addEventListener('pagehide', checkpoint, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !panel && !game.won) open('pause');
    score();
  }, { signal });
  motion.addEventListener('change', () => { stage.reduced = motion.matches; }, { signal });

  load(level);
  if (!started || reward()) open(reward() ?? 'intro');
  function measure() {
    const topHeight = Math.max(ui.top.offsetHeight, ui.center.offsetTop + ui.center.offsetHeight);
    stage.insets(ui.top.offsetTop + topHeight, canvas.clientHeight - ui.bottom.offsetTop);
  }
  const bars = new ResizeObserver(measure);
  bars.observe(ui.top);
  bars.observe(ui.center);
  bars.observe(ui.bottom);
  const observer = new ResizeObserver(() => {
    cancel();
    active();
    measure();
    stage.resize();
    stage.draw(game);
    if (panel === 'map') ui.panel(panel, state, milestone, finale);
  });
  observer.observe(canvas);
  let handle = 0, last = performance.now();
  function frame(time: number) {
    const dt = clamp((time - last) / 1000, 0, .067);
    last = time;
    tick(dt);
    handle = requestAnimationFrame(frame);
  }
  handle = requestAnimationFrame(frame);
  return () => { checkpoint(); cancelAnimationFrame(handle); observer.disconnect(); bars.disconnect(); ui.dialog.close(); };
};
