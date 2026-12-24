import type { Cycle, Game } from '../game/types';

/** STAND-IN: the Toll never comes unless called. The systems agent owns sim/. */
export function makeCycle(game: Game): Cycle {
  const c: Cycle = {
    phase: 'calm',
    left: Infinity,
    force: 0,
    call() {
      c.phase = 'toll';
      c.left = game.tuning.toll.warn;
      game.bus.emit('cycle', { phase: 'toll' });
    },
    covered(at) {
      return !!game.area?.sheltered || !!game.solids.zone('shelter', at);
    },
    update(dt) {
      c.left -= dt;
      c.force += ((c.phase === 'beat' ? 1 : 0) - c.force) * dt;
      if (c.left > 0) return;
      const next = { calm: 'toll', toll: 'beat', beat: 'hush', hush: 'calm' } as const;
      c.phase = next[c.phase];
      c.left = c.phase === 'calm' ? game.area.calm || Infinity : c.phase === 'beat' ? game.tuning.toll.beat : game.tuning.toll.hush;
      game.bus.emit('cycle', { phase: c.phase });
    },
  };
  return c;
}
