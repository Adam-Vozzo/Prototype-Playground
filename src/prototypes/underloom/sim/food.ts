import type { Entity, Game } from '../game/types';

/** Eat something: pips in the belly, crumbs on the floor. False when there's no room. */
export function eat(game: Game, e: Entity, what = e.kind): boolean {
  const p = game.player,
    pips = e.nourish ?? 0;
  if (!pips || e.gone) return false;
  if (p.food >= p.foodMax) {
    game.ui.toast('You are full.');
    return false;
  }
  if (p.carrying === e) p.carrying = null;
  e.gone = true;
  feed(game, pips, what);
  return true;
}
export function feed(game: Game, pips: number, what: string) {
  const p = game.player,
    was = p.food;
  p.feed(pips);
  game.sound.play('eat', p.pos);
  game.fx.burst('lint', p.pos.clone().setY(p.pos.y + 1), { count: 5, color: 0xe6dcc0 });
  game.bus.emit('eat', { who: p, what, pips });
  if (was < p.foodSleep && p.food >= p.foodSleep) game.ui.toast('Enough in you to sleep on.', 'good');
}
/** Food on offer from somebody's stove. */
export function offerFood(game: Game): 'fed' | 'full' {
  if (game.player.food >= game.player.foodMax) return 'full';
  feed(game, 2, 'supper');
  return 'fed';
}
/** Anything dead or dropped with food value in it can be eaten, whoever made it. */
export function startFood(game: Game): (dt: number) => void {
  let wait = 0;
  return (dt) => {
    if ((wait -= dt) > 0) return;
    wait = 0.3;
    for (const e of game.things.all) {
      if (!e.nourish || e.interact || e.gone || (e.hp !== undefined && e.hp > 0)) continue;
      e.interact = {
        label: `Eat (${e.nourish} food)`,
        radius: 1.5 + e.radius,
        ready: () => !e.gone && (!e.carriedBy || e.carriedBy === game.player),
        use: (g) => void eat(g, e),
      };
      e.tags.add('interact');
    }
  };
}
