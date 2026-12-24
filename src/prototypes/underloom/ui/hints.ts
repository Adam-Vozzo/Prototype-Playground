/** Teaching prompts. Each one waits for the moment it's useful, shows once, and leaves as soon as you've done it. */
import { h } from '../../../lib/dom';
import type { Action } from '../game/input';
import type { Game, Player } from '../game/types';
import type { Loom } from '../game/game';
import { cap } from './parts';

interface Lesson {
  id: string;
  text: string;
  action?: Action;
  /** Words for the key when it isn't one action. */
  keys?: () => (Node | string)[];
  when(g: Game, p: Player): boolean;
  /** Learned: the prompt goes. */
  done(g: Game, p: Player): boolean;
  /** Show for at least the time it takes to read, at most this long. */
  stay?: number;
}

export function makeHints(host: HTMLElement, game: Game) {
  let last = { device: '', id: '' },
    walked = 0,
    jumps = 0,
    age = 0,
    look = 0,
    gap = 3,
    left = 0,
    shownFor = 0;
  let now: Lesson | null = null;
  const queue: Lesson[] = [];
  const offs: (() => void)[] = [];
  const did = new Set<string>();
  const close = { food: false, shelter: false, ring: false, soft: false, scan: false };

  const lessons: Lesson[] = [
    {
      id: 'move',
      text: 'to walk',
      keys: () => (game.input.device === 'keys' ? ['W', 'A', 'S', 'D'].map((k) => h('kbd', { class: 'ul-cap' }, k)) : [game.input.device === 'pad' ? h('kbd', { class: 'ul-cap' }, 'Left stick') : 'Left thumb, anywhere,']),
      when: () => age > 1.2,
      done: () => walked > 3,
    },
    {
      id: 'look',
      text: 'to look round',
      keys: () => [game.input.device === 'keys' ? h('kbd', { class: 'ul-cap' }, 'Mouse') : game.input.device === 'pad' ? h('kbd', { class: 'ul-cap' }, 'Right stick') : 'Right thumb'],
      when: () => walked > 2,
      done: () => look > 1.2,
    },
    { id: 'jump', text: 'Jump. Hold it to go higher, and again as you fall to glide', action: 'jump', when: () => walked > 7, done: () => jumps > 1, stay: 9 },
    { id: 'dash', text: 'Dash. Keep it held to run', action: 'dash', when: () => jumps > 2 && walked > 22, done: () => did.has('dash') },
    { id: 'wall', text: 'Jump again off the wall', action: 'jump', when: (_g, p) => p.move === 'cling' || (!p.grounded && !!p.wallNormal), done: () => did.has('wall') },
    { id: 'line', text: 'Throw your line at the ring. Tap to be pulled, hold to swing', action: 'line', when: (_g, p) => p.thread >= 1 && (close.ring || p.reach?.kind === 'anchor'), done: () => did.has('line') },
    { id: 'pin', text: 'Hold to aim a pin, let go to throw. In anything soft it becomes a step', action: 'aim', when: (_g, p) => p.pins > 0 && close.soft && walked > 30, done: () => did.has('pin'), stay: 10 },
    { id: 'plunge', text: 'Strike while looking down, or crouching, to plunge. It bounces', action: 'strike', when: (_g, p) => !p.grounded && did.has('strike') && jumps > 6, done: (_g, p) => p.move === 'plunge', stay: 8 },
    { id: 'lens', text: 'Hold up the Lens and keep one thing in the middle', action: 'lens', when: () => close.scan && walked > 14, done: () => did.has('scan'), stay: 9 },
    { id: 'mend', text: 'Hold still and mend: 6 thread sews up 3 stitches', action: 'mend', when: (g, p) => p.hp <= p.hpMax - 2 && p.thread >= (g.tuning.combat?.mendCost ?? 6), done: (_g, p) => p.hp >= p.hpMax, stay: 9 },
    { id: 'eat', text: 'Food goes in the tray. A night costs the notched part', action: 'use', when: (_g, p) => close.food && p.food < p.foodMax, done: () => did.has('eat'), stay: 8 },
    { id: 'sleep', text: 'Sleep under the bell to mend and to put your pins back', action: 'use', when: (_g, p) => close.shelter && (p.food >= p.foodSleep || p.hp < p.hpMax), done: () => did.has('sleep'), stay: 8 },
    { id: 'toll', text: 'The Toll. Get under something solid before the bell stops', when: (g) => g.cycle.phase === 'toll' && !g.area.sheltered, done: (g) => g.cycle.phase !== 'toll', stay: 12 },
  ];

  offs.push(
    game.bus.on('jump', (e) => {
      jumps++;
      if (e.kind === 'wall') did.add('wall');
    }),
    game.bus.on('dash', () => did.add('dash')),
    game.bus.on('line', (e) => e.kind === 'latch' && did.add('line')),
    game.bus.on('pin', (e) => e.kind === 'stick' && did.add('pin')),
    game.bus.on('hit', (e) => e.hit.from === game.player && did.add('strike')),
    game.bus.on('scan', () => did.add('scan')),
    game.bus.on('eat', (e) => e.who === game.player && did.add('eat')),
    game.bus.on('sleep', () => did.add('sleep')),
  );
  const seen = (id: string) => !!game.save.flags['hint:' + id];
  const el = h('p', { class: 'ul-hint', role: 'status' });
  host.append(el);

  function write() {
    const l = now!;
    last = { device: game.input.device, id: l.id };
    const keys = l.keys ? l.keys() : l.action ? [cap(l.action, game.input)] : [];
    el.replaceChildren(h('span', { class: 'ul-hint-keys' }, ...keys), h('span', {}, l.text));
    el.classList.toggle('is-hot', l.id === 'toll');
  }
  function start(l: Lesson) {
    now = l;
    left = l.stay ?? 7;
    shownFor = 0;
    game.save.flags['hint:' + l.id] = 1;
    (game as Loom).persist?.();
    write();
    el.classList.add('is-in');
  }
  let sweep = 0;
  return {
    show(id: string, text: string, action?: string) {
      if (seen(id) || now?.id === id || queue.some((q) => q.id === id)) return;
      const a = action as Action | undefined;
      queue.push({ id, text, action: a, when: () => true, done: () => !!a && game.input.pressed(a) });
    },
    update(dt: number, quiet: boolean) {
      el.classList.toggle('is-off', quiet);
      const p = game.player;
      if (quiet) return;
      age += dt;
      if (p.grounded) walked += Math.hypot(p.vel.x, p.vel.z) * dt;
      look += Math.abs(game.input.look.x) + Math.abs(game.input.look.y);
      if (now) {
        shownFor += dt;
        if ((left -= dt) <= 0 || (shownFor > 1.6 && now.done(game, p))) {
          now = null;
          gap = 2.2;
          el.classList.remove('is-in');
        } else if (last.device !== game.input.device) write();
        return;
      }
      if ((sweep -= dt) > 0) return;
      sweep = 0.25;
      // what's within reach that a lesson might be about
      close.food = close.shelter = close.ring = close.scan = false;
      for (const e of game.things.all) {
        if (e.gone || e === p) continue;
        const d = e.pos.distanceTo(p.pos);
        if (d < 2.5 && (e.tags.has('food') || e.nourish)) close.food = true;
        if (d < 5 && e.tags.has('shelter')) close.shelter = true;
        if (d < 13 && e.tags.has('anchor') && e.pos.y > p.pos.y + 1.5) close.ring = true;
        if (d < 9 && e.scan && e.tags.has('creature')) close.scan = true;
      }
      close.soft = !!p.sticks || p.groundSurface === 'cork' || p.groundSurface === 'cloth' || p.groundSurface === 'wood';
      if (p.wallNormal) close.soft ||= p.move === 'cling';
      const toll = lessons.find((l) => l.id === 'toll')!;
      if (!seen('toll') && toll.when(game, p)) return start(toll);
      if ((gap -= 0.25) > 0) return;
      if (queue.length) return start(queue.shift()!);
      const l = lessons.find((q) => !seen(q.id) && q.when(game, p));
      if (l) {
        if (l.done(game, p)) game.save.flags['hint:' + l.id] = 1;
        else start(l);
      }
    },
    dispose() {
      offs.forEach((f) => f());
      el.remove();
    },
  };
}
