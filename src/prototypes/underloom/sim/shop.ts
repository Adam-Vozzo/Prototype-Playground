import type { Game } from '../game/types';
import { giveNotion, notions } from './notions';
import { payLint } from './purse';

/** What the Three have in the coat this week, best sellers first. */
const stock = ['felt', 'button', 'thimble', 'bobbin', 'wax', 'bodkin', 'eyelet', 'pinch', 'chalk'];
/** Each one you already wear makes the next dearer. They call this "loyalty". */
const price = (game: Game, id: string) => Math.round(notions[id].price * (1 + 0.6 * (game.player.notions.get(id) ?? 0)));

/** Resolves true if anything was bought. */
export async function openShop(game: Game): Promise<boolean> {
  let bought = false;
  for (;;) {
    const lint = game.player.lint;
    const id = await game.ui.choose(
      "The Ha'penny Three",
      stock.map((id) => {
        const n = game.player.notions.get(id) ?? 0,
          cost = price(game, id);
        return { id, label: notions[id].name + (n ? ` (you wear ${n})` : ''), detail: notions[id].effect + '.', cost: `${cost} lint`, disabled: cost > lint };
      }),
      `You have ${lint} lint. One merchant, one price, no discussion among ourself.`,
    );
    if (!id || !notions[id]) return bought;
    if (!payLint(game, -price(game, id))) {
      game.sound.play('ui-no');
      game.ui.toast('Not enough lint.', 'bad');
      return bought;
    }
    game.sound.play('ui-ok');
    giveNotion(game, id);
    bought = true;
  }
}
