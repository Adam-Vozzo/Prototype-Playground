import { alive, distance, maxHP, missing, nearest, stop, type Actor, type Game, type Point } from './game.ts';
import { blueprints, climate, nearbyClue, nextProject, record, type Activity, type Project } from './pinewatch.ts';

type Errand = 'build' | 'supper' | 'shelter' | 'sky' | 'foray' | 'pet' | 'fish' | 'clue' | 'morning' | 'wander';
export interface Visit extends Point {
  task: Errand;
  action: Activity;
  heading: string;
  doing: string;
  face: Point;
  duration: number;
  project?: Project;
}

export function routine(g: Game) {
  const { s } = g;
  const c = s.camp;
  const fire = () => nearest(g, 'fire')!;
  const dock = blueprints.dock;
  const seated = { x: -0.98, z: -0.18 };
  const watch = { x: 0.48, z: 0.26 };
  const make = (
    task: Errand,
    action: Activity,
    p: Point,
    face: Point,
    duration: number,
    heading: string,
    doing: string,
  ): Visit => ({ task, action, x: p.x, z: p.z, face, duration, heading, doing });
  const fish = () =>
    make('fish', 'fish', { x: dock.x, z: dock.z + 1.85 }, dock, 10, 'Walking to the pond', 'Ice fishing');
  const pet = () =>
    make(
      'pet',
      'pet',
      { x: -4.99, z: -0.48 },
      { x: -6.1, z: -0.12 },
      5.4,
      'Going to the den',
      'Scratching Moss’s ears',
    );
  const sky = () =>
    make('sky', 'watch', watch, { x: 0, z: -16 }, 9.5, 'Following the glow', 'Watching the northern lights');
  function investigate() {
    const clue = nearbyClue(s);
    if (!clue) return;
    return make(
      'clue',
      c.found === 0 ? 'pet' : c.found === 1 ? 'rest' : 'watch',
      { x: clue.x + 0.53, z: clue.z + 1.1 },
      clue,
      4.6,
      ['Following tiny tracks', 'Tracing the smoke', 'Looking for the fallen star'][c.found],
      ['Befriending a wolf pup', 'Checking an abandoned pack', 'Lifting a shard of starlight'][c.found],
    );
  }
  function construct(k: Project) {
    const b = blueprints[k];
    const site = make(
      'build',
      'build',
      { x: b.x, z: b.z + (k === 'dock' ? 1.85 : 1.36) },
      b,
      5.4,
      'Taking supplies to the site',
      'Building the ' + b.name.toLowerCase(),
    );
    site.project = k;
    return site;
  }
  function getSupplies(k: Project) {
    const need = missing(s, blueprints[k].cost);
    const choices: Actor[] = [];
    for (const good of need) {
      const a = nearest(g, good === 'wood' ? 'wood' : 'stone');
      if (a) choices.push(a);
    }
    return choices.sort((a, b) => distance(s, a) - distance(s, b))[0];
  }
  function nightTrip() {
    const p = { x: 0.22, z: -19.25 };
    return make('foray', 'watch', p, { x: 0, z: -28 }, 6.5, 'Following the lanterns', 'Collecting starlight');
  }
  function choose(): Visit | Actor | undefined {
    const { cycle, time, blizzard, aurora } = climate(s.elapsed);
    const done = c.visits;
    const current = nextProject(s);
    const clue = nearbyClue(s);
    if (blizzard > 0.38 && done.shelter !== cycle)
      return make('shelter', 'rest', seated, fire(), 11, 'Taking shelter', 'Waiting out the snow');
    if (c.sites.dock === 2 && !c.caught && time < 95) return fish();
    if (time >= 81 && time < 114 && done.supper !== cycle)
      return make(
        'supper',
        'rest',
        seated,
        fire(),
        8,
        'Heading back for supper',
        c.fish ? 'Cooking trout' : 'Sharing the hearth',
      );
    if (aurora > 0.1 && done.sky !== cycle) return sky();
    if (time >= 103 && time < 129 && c.sites.lanterns === 2 && done.foray !== cycle) return nightTrip();
    if (time >= 102 && time < 137 && done.wander !== cycle) {
      return make('wander', 'rest', seated, fire(), 10, 'Turning in for the night', 'Dozing by the embers');
    }
    const projectReady = current && c.builtOn < cycle;
    if (clue && (s.elapsed - clue.at >= 10 || c.sites.den === 1)) return investigate();
    if (cycle > 0 && time < 28 && done.morning !== cycle) {
      return make(
        'morning',
        'watch',
        { x: -1.4, z: 1.4 },
        { x: 1, z: -9 },
        4.5,
        'Walking out to the trail',
        'Listening for birds',
      );
    }
    if (c.sites.dock === 2 && done.fish !== cycle && (time >= 12 || !c.fish)) return fish();
    if (c.sites.den === 2 && done.pet !== cycle && c.found && time >= 15) return pet();
    if (projectReady && current) {
      if (c.sites[current] === 1 || !missing(s, blueprints[current].cost).length) return construct(current);
      if (s.load >= 6) return fire();
      const target = getSupplies(current);
      if (target) return target;
    }
    return;
  }
  function tell(
    text: string,
    entry: string,
    cue: 'build' | 'forge' | 'rest' | 'berry' | 'eat' | 'start' | 'travel' | 'catch' | 'pup',
  ) {
    if (entry) record(s, entry);
    g.emit({ text, cue });
  }
  function begin(v: Visit) {
    if (v.project && c.sites[v.project] === 0) {
      const b = blueprints[v.project];
      if (missing(s, b.cost).length) return false;
      for (const key of ['wood', 'stone'] as const) s.bag[key] -= b.cost[key] ?? 0;
      c.sites[v.project] = 1;
      s.load = 0;
      g.emit({ cue: 'wood' });
    }
    if (v.task === 'shelter' || v.task === 'supper' || v.task === 'wander') {
      s.load = 0;
      s.hp = maxHP(s);
      if (s.built.shield) s.shield = true;
      g.emit({ cue: 'rest' });
    }
    stop(g);
    g.stride = 0;
    g.angle = Math.atan2(s.x - v.face.x, s.z - v.face.z);
    g.progress = 0;
    g.activity = v.action;
    return true;
  }
  function starlight() {
    c.starlight++;
    if (c.starlight === 3) s.hp++;
    return c.starlight === 3 ? 'Starlight  •  One extra heart' : '+1 Starlight';
  }
  function complete(v: Visit) {
    const { cycle } = climate(s.elapsed);
    if (v.task !== 'build' && v.task !== 'clue') c.visits[v.task] = cycle;
    switch (v.task) {
      case 'build': {
        const key = v.project!;
        c.sites[key] = 2;
        if (c.priority === key) c.priority = null;
        c.builtOn = cycle;
        const result = {
          den: 'A bed for Moss. He now follows the ranger and fetches berries.',
          lanterns: 'The trail is lit. Night expeditions can bring home starlight.',
          dock: 'Finished the dock. There will be trout for supper.',
        }[key];
        tell(blueprints[key].name + ' built', result, 'build');
        break;
      }
      case 'supper':
        if (c.fish) {
          c.fish--;
          s.shield = true;
          tell('Trout supper  •  One hit blocked', 'A hot meal of trout will soften the next blow.', 'eat');
        } else {
          if (s.bag.berry > 1) s.bag.berry--;
          g.emit({ cue: 'eat' });
        }
        break;
      case 'shelter':
        if (cycle === 0) record(s, 'Waited out the first snow squall by the fire.');
        break;
      case 'fish':
        c.fish++;
        c.caught++;
        tell(
          '+1 Trout',
          c.caught === 1 ? 'Caught the first trout through the pond ice.' : 'Caught a trout for supper.',
          'catch',
        );
        break;
      case 'clue':
        c.found++;
        if (c.found === 1) {
          g.pup.x = v.face.x;
          g.pup.z = v.face.z;
          tell('A stray pup  •  Moss', 'A trail of tiny prints led to a stray pup. He answers to Moss.', 'pup');
        } else if (c.found === 2) {
          s.bag.wood += 4;
          s.bag.hide += 2;
          tell(
            'Forgotten pack  •  +4 Wood  +2 Hide',
            'Found a trapper’s forgotten pack under the smoking pines.',
            'berry',
          );
        } else {
          tell(starlight(), 'Found a fallen star. Its light now hangs by the hearth.', 'forge');
        }
        break;
      case 'foray':
        tell(starlight(), 'Followed the lanterns to gather starlight on the ridge.', 'forge');
        break;
      case 'sky':
        if (cycle === 0) record(s, 'Saw green curtains unfurl above the broken viaduct.');
        break;
      case 'pet':
        if (s.bag.berry > 1) s.bag.berry--;
        g.emit({ cue: 'pup' });
        break;
      case 'morning':
      case 'wander':
        break;
    }
  }

  function update(dt: number, visit?: Visit) {
    if (s.realm !== 0) return;
    const clue = nearbyClue(s);
    if (clue && c.spotted === c.found && !g.boss) {
      c.spotted++;
      g.emit({ cue: c.found === 0 ? 'pup' : 'start', text: clue.title });
    }
    if (!c.found) return;
    const pup = g.pup;
    const following = c.sites.den === 2;
    const snuggle = visit?.task === 'pet' && g.activity === 'pet';
    const together = following && !snuggle && !g.activity && !g.boss;
    if (together && s.bag.berry < 6 && !pup.berry && !pup.carrying && s.elapsed - c.lastFetch > 46) {
      const bush = nearest(g, 'berry');
      if (bush && distance(s, bush) < 6 && bush !== g.lock) pup.berry = bush;
    }
    if (pup.berry && (!alive(g, pup.berry) || g.lock === pup.berry || !together)) pup.berry = null;
    const home = { x: -5.97, z: 0.12 };
    const to = snuggle
      ? visit.face
      : (pup.berry ??
        (pup.carrying
          ? s
          : following
            ? {
                x: s.x - 1.1 * Math.cos(g.angle) + 0.7 * Math.sin(g.angle),
                z: s.z + 1.1 * Math.sin(g.angle) + 0.7 * Math.cos(g.angle),
              }
            : home));
    const d = distance(pup, to);
    if (d > 0.16) {
      const move = Math.min(d, dt * (d > 4 ? 5.6 : 3.1));
      pup.angle = Math.atan2(pup.x - to.x, pup.z - to.z);
      pup.x -= Math.sin(pup.angle) * move;
      pup.z -= Math.cos(pup.angle) * move;
      pup.stride += move * 7;
    } else {
      pup.stride = 0;
      pup.angle = Math.atan2(pup.x - s.x, pup.z - s.z);
    }
    if (pup.berry && d < 0.52) {
      s.harvest[pup.berry.id] = s.elapsed + 45;
      pup.berry = null;
      pup.carrying = true;
    } else if (pup.carrying && distance(pup, s) < 1.1) {
      pup.carrying = false;
      c.lastFetch = s.elapsed;
      c.fetches++;
      s.bag.berry += 2;
      tell('Moss found 2 berries', c.fetches === 1 ? 'Moss brought his first berries back to camp.' : '', 'pup');
    }
  }
  return { choose, begin, complete, update, investigate, fish, pet, nightTrip, sky };
}
