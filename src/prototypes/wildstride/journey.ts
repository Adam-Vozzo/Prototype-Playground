import {
  advance,
  alive,
  build,
  canBuild,
  distance,
  dodge,
  eat,
  label,
  maxHP,
  missing,
  names,
  nearest,
  ore,
  plans,
  realms,
  requirement,
  rest,
  stop,
  travel,
  unlocked,
  type Actor,
  type Craft,
  type Game,
  type Kind,
  type Point,
} from './game.ts';

import { routine, type Visit } from './routine.ts';
import { blueprints, climate, nearbyClue, nextProject, record, type Project } from './pinewatch.ts';

export type Direction = 'left' | 'up' | 'right' | 'down';
export type Destination = Actor | Point | Visit;
const isVisit = (p: Destination | undefined): p is Visit => !!p && 'task' in p;

export function prepare(g: Game): Craft | undefined {
  const { built, won, realm } = g.s;
  if (!built.bench) return 'bench';
  if (!built[requirement[realm]]) return requirement[realm];
  if (won[realm] && realm === 0 && !built.pick) return 'pick';
  if (won[realm] && realm === 1 && !built.cloak) return 'cloak';
}

export function canHunt(g: Game) {
  const s = g.s;
  return !s.won[s.realm] && s.built[requirement[s.realm]] && (s.summoned[s.realm] || s.bag.hide > 0);
}

const isActor = (p: Destination): p is Actor => 'kind' in p;
export function journey(g: Game) {
  const s = g.s;
  const life = routine(g);
  let actors = g.actors;
  let intent: Destination | undefined;
  let requested: Craft | undefined;
  let working: Craft | undefined;
  let directed = false;
  let pause = s.elapsed === 0 ? 1.65 : 0.45;
  let status = 'Looking for timber';
  let timed = 0;
  let patrol = 0;
  let lastMeal = -4;
  let remainder = 0;
  const interval = 1 / 60;

  function supplies(plan: Craft) {
    const needs = missing(s, plans[plan].cost);
    if (!needs.length) return nearest(g, 'bench');
    // Take whichever ingredient lies closest instead of marching past it.
    const choices = needs.flatMap((k) => {
      const kind: Kind = k === 'wood' ? 'wood' : k === 'hide' ? 'wolf' : 'stone';
      return g.actors.filter((a) => a.kind === kind && alive(g, a));
    });
    return choices.sort((a, b) => distance(a, s) - distance(b, s))[0];
  }

  function next(): Destination | undefined {
    if (s.hp < 3 && !s.bag.berry) return nearest(g, 'fire');
    const plan = requested ?? prepare(g);
    if (plan && canBuild(s, plan)) {
      working = plan;
      return nearest(g, 'bench');
    }
    if (!plan && !s.realm) {
      const task = life.choose();
      if (task) return task;
    }
    if (s.load >= 6) return nearest(g, 'fire');
    if (plan) return supplies(plan) ?? nearest(g, 'fire');
    if (!s.bag.berry) return nearest(g, 'berry') ?? nearest(g, 'fire');
    if (!canHunt(g) && !s.won[s.realm]) return nearest(g, 'wolf') ?? nearest(g, 'stag') ?? nearest(g, 'fire');
    // Keep the last offering for the player. Build up a home before roaming.
    const optional: Craft | undefined =
      !s.built.hall && s.realm === 0 ? 'hall' : !s.built.shield && s.bag.hide >= 3 ? 'shield' : undefined;
    if (optional) {
      if (canBuild(s, optional)) working = optional;
      return supplies(optional);
    }
    const visit: Kind[] = ['rune', 'berry', 'ruin', 'wood', 'wolf', 'stone'];
    for (let i = 0; i < visit.length; i++) {
      const type = visit[patrol++ % visit.length];
      if (!s.realm && ((type === 'berry' && s.camp.sites.dock === 2) || (type === 'wolf' && s.bag.hide >= 4)))
        continue;
      const target = nearest(g, type);
      if (target) return target;
    }
    return nearest(g, 'fire');
  }

  function describe(a: Actor) {
    switch (a.kind) {
      case 'wood':
        return 'Cutting timber';
      case 'stone':
        return 'Mining ' + names[ore(s)].toLowerCase();
      case 'berry':
        return 'Picking berries';
      case 'wolf':
        return 'Hunting a wolf';
      case 'boss':
        return 'Fighting ' + realms[s.realm].boss.replace('The ', 'the ');
      case 'stag':
        return 'Tracking the stag';
      case 'ruin':
        return 'Searching the ruins';
      case 'altar':
        return 'Approaching the altar';
      case 'rune':
        return 'Reading a runestone';
      case 'fire':
      case 'hall':
        return 'Heading home';
      case 'bench':
        return working
          ? (plans[working].building ? 'Building ' : 'Crafting ') + plans[working].name.toLowerCase()
          : 'Checking supplies';
    }
  }
  function start(to: Destination, manual: boolean) {
    g.activity = null;
    g.progress = 0;
    directed = manual;
    pause = timed = 0;
    stop(g);
    if (manual) {
      // A redirect cancels the wind-up. Harvest already earned is permanent.
      g.swing = 0;
      g.attack = null;
      g.cooldown = 0;
    }
    intent = to;
    if (isActor(to)) {
      g.lock = to;
      status = describe(to);
    } else {
      g.destination = { ...to };
      status = isVisit(to) ? to.heading : 'Exploring the trail';
    }
  }
  function send(to: Destination) {
    if (actors !== g.actors) reset();
    if (to === intent) {
      directed = true;
      return;
    }
    requested = working = undefined;
    if (isActor(to) && to.kind === 'bench') working = prepare(g);
    start(to, true);
  }
  function order(plan: Craft) {
    if (actors !== g.actors) reset();
    working = undefined;
    requested = plan;
    const target = next();
    if (target) start(target, true);
    g.emit({ text: 'Making ' + plans[plan].name.toLowerCase() });
  }
  function prioritize(k: Project) {
    if (s.realm !== 0 || s.camp.sites[k] === 2) return;
    s.camp.priority = k;
    const later = s.camp.builtOn === climate(s.elapsed).cycle;
    const switching = isVisit(intent) && intent.task === 'build' && intent.project !== k;
    if (!later && !g.boss && (switching || (!directed && !g.activity && !g.swing)))
      finish('Checking camp plans', 0.3);
    g.emit({ cue: 'wood', text: blueprints[k].name + (later ? ' at dawn' : ' planned') });
  }
  function visitSite(k: Project) {
    if (s.camp.sites[k] < 2) return prioritize(k);
    const { cycle, aurora } = climate(s.elapsed);
    if (k === 'dock') send(life.fish());
    else if (k === 'den') {
      if (s.camp.found) send(life.pet());
      else if (nearbyClue(s)) followClue();
      else g.emit({ text: 'The den is ready for a stray' });
    } else if (aurora > 0 && s.camp.visits.foray !== cycle) send(life.nightTrip());
    else {
      send({ x: blueprints.lanterns.x - 0.7, z: blueprints.lanterns.z + 0.8 });
      g.emit({ text: 'Starlight gathers here after dusk' });
    }
  }
  function followClue() {
    const trip = life.investigate();
    if (trip) send(trip);
  }
  function finish(message: string, delay = 0.85) {
    g.activity = null;
    g.progress = 0;
    intent = working = undefined;
    directed = false;
    status = message;
    pause = delay;
    stop(g);
  }
  function arrive(a: Actor) {
    if (a.kind === 'bench' || a.kind === 'fire' || a.kind === 'hall') {
      const plan = working;
      s.load = 0;
      s.hp = maxHP(s);
      if (s.built.shield) s.shield = true;
      if (plan && build(s, plan)) {
        if (requested === plan) requested = undefined;
        const text = plans[plan].name + (plans[plan].building ? ' built' : ' equipped');
        if (!s.realm) record(s, text + '.');
        g.emit({ text, cue: plans[plan].building ? 'build' : 'forge', target: a });
        finish('Packing for the trail', 1.7);
      } else {
        g.emit({ text: a.kind === 'bench' ? 'Supplies stored' : 'Rested at camp', cue: 'rest' });
        finish('Warming up at camp', 2.6);
        if (!s.realm && a.kind === 'fire') g.activity = 'rest';
      }
    } else if (a.kind === 'altar' && g.boss) {
      start(nearest(g, 'boss')!, true);
    } else finish('Checking the trail');
  }
  function reset() {
    actors = g.actors;
    requested = undefined;
    finish('Leaving camp', 1.25);
  }

  function step(dt: number) {
    if (actors !== g.actors) reset();
    if (!s.hp) {
      rest(g);
      reset();
      return;
    }
    life.update(dt, isVisit(intent) ? intent : undefined);
    const retreat = intent && isActor(intent) && ['hall', 'fire'].includes(intent.kind);
    const foe =
      !retreat &&
      (g.boss
        ? nearest(g, 'boss')
        : s.z < -8
          ? g.actors.find((a) => a.kind === 'wolf' && alive(g, a) && distance(s, a) < 2.7)
          : undefined);
    if (s.hp <= maxHP(s) - 2 && s.bag.berry && s.elapsed - lastMeal > 2.4) {
      eat(g);
      lastMeal = s.elapsed;
    }
    if (foe) {
      g.activity = null;
      g.progress = 0;
      status = describe(foe);
      if (g.lock !== foe) {
        g.lock = foe;
        g.destination = null;
      }
      // Let a telegraph commit before rolling. While the player is calling
      // him back the ranger runs through the fight instead of re-engaging.
      if (foe.kind === 'boss' && foe.windup > 0 && foe.windup < 0.33 && !g.dodgeWait) dodge(g);
    } else if (isVisit(intent) && g.activity) {
      const prev = g.progress;
      g.progress = Math.min(1, prev + dt / intent.duration);
      if (intent.task === 'build' && [0.2, 0.53, 0.86].some((t) => prev < t && g.progress >= t))
        g.emit({ cue: 'wood' });
      if (g.progress >= 1) {
        life.complete(intent);
        finish('Taking in the view', 1.3);
      }
    } else if (intent) {
      timed += dt;
      if (timed > 23) finish('Looking for another route', 0.35);
      else if (isActor(intent)) {
        if (!alive(g, intent)) finish('Checking the trail');
        else {
          status = describe(intent);
          g.lock = intent;
        }
      } else if (!g.destination) {
        g.destination = { ...intent };
        status = isVisit(intent) ? intent.heading : 'Exploring the trail';
      }
    } else if ((pause -= dt) <= 0) {
      const target = next();
      if (target) start(target, !!requested);
    }
    if (!intent && g.activity === 'rest') g.progress = 1 - pause / 2.6;
    g.speed = retreat
      ? directed
        ? 5.3
        : 3.2
      : g.boss
        ? 5.25
        : directed
          ? 3.85
          : !s.realm && s.built.axe
            ? 2.08
            : 2.55;
    const target = g.lock;
    advance(g, dt);
    if (!s.hp) {
      rest(g);
      reset();
      return;
    }
    if (target?.kind === 'boss' && s.won[s.realm]) {
      if (!s.realm) record(s, 'Brought the Heartwood antler home.');
      g.emit({ text: realms[s.realm].drop + ' recovered' });
      finish('Returning with the trophy', 1.5);
      s.load = 6;
    } else if (target && target === intent && !g.lock && !g.roll) {
      if (alive(g, target) || target.kind === 'altar') arrive(target);
      else finish('Checking the trail', target.kind === 'wood' ? 1.3 : 0.86);
    } else if (intent && !isActor(intent) && !foe && !g.destination && !g.roll && !g.activity) {
      if (isVisit(intent) && life.begin(intent)) status = intent.doing;
      else finish('Surveying the trail');
    }
  }

  function options() {
    const home = nearest(g, 'fire')!;
    const get = (...kinds: Kind[]) => {
      for (const k of kinds) {
        const a = nearest(g, k);
        if (a) return a;
      }
      return home;
    };
    const option = (target: Actor, text = label(g, target)) => ({
      text,
      run: () => send(target),
      kind: target.kind,
    });
    const onward = unlocked(s) > s.realm;
    const plan = requested ?? prepare(g);
    const work =
      plan && canBuild(s, plan)
        ? option(
            get('bench'),
            (plans[plan].building ? 'Build ' : 'Make ') +
              (plan === 'bench' ? 'bench' : plans[plan].name.toLowerCase()),
          )
        : option(
            get(
              !directed && intent && isActor(intent) && intent.kind === 'stone' ? 'wood' : 'stone',
              'wood',
              'berry',
            ),
          );
    if (plan && canBuild(s, plan)) work.run = () => order(plan);
    const clue = nearbyClue(s);
    const left = clue
      ? { text: clue.verb, run: followClue, kind: 'clue' }
      : !s.realm && s.camp.sites.dock === 2 && s.camp.fish === 0
        ? { text: 'Go fishing', run: () => send(life.fish()), kind: 'fish' }
        : option(get('stag', 'wolf', 'berry', 'wood'));
    const up = onward
      ? { text: realms[s.realm + 1].name, run: () => travel(g, s.realm + 1), kind: 'travel' }
      : canHunt(g)
        ? option(get('altar'), 'Challenge')
        : option(get('ruin', 'rune', 'berry', 'stone', 'wood'));
    if (g.boss)
      return {
        left: { text: 'Dodge', run: () => dodge(g), kind: 'roll' },
        up: option(get('boss'), 'Attack'),
        right: { text: 'Eat berries', run: () => eat(g), kind: 'berry' },
        down: option(home, 'Retreat'),
      };
    return { left, up, right: work, down: option(home, 'Home') };
  }
  return {
    send,
    order,
    options,
    prioritize,
    visitSite,
    followClue,
    get project() {
      return !s.realm ? nextProject(s) : undefined;
    },
    get status() {
      return g.roll ? 'Dodging' : status;
    },
    get intent() {
      return intent;
    },
    get plan() {
      return requested ?? prepare(g);
    },
    get directed() {
      return directed || !!requested;
    },
    tick(dt: number) {
      // Use the same contact and obstacle tests at every display refresh rate.
      remainder += dt;
      while (remainder + 1e-9 >= interval) {
        step(interval);
        remainder -= interval;
      }
    },
  };
}
