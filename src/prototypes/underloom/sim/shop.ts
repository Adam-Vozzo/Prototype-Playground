import type { Game } from '../game/types';
import { root } from '../game/bus';
import { now } from '../story/now';
import { hear } from '../story/rumours';
import { wet } from '../story/voices/pim';
import { guiseIn } from '../story/voices/town';
import { giveNotion, lacks, notions } from './notions';
import { payLint } from './purse';

/**
 * What the Three have in the coat, by the room their stall is in. One of each, at the price on the label: you should be able to see
 * something you can't afford, go away, and find it still there and still costing that. Nothing here has to be bought to get on.
 */
const stock: Record<string, string[]> = {
  'selvage.town': ['pinch', 'button-eye', 'bobbin', 'wax'],
  'thrums.ropewalk': ['metronome'],
  'drifts.vent': ['felt', 'soap'],
  'creel.lowracks': ['tape', 'magpie'],
  'dye.mixing': ['eyelet'],
  'moth.market': ['tape', 'chalk'],
  'harness.narthex': ['muffle', 'kitetail'],
  'treadles.drygallery': ['sinker', 'salt'],
  'cards.index': ['metronome', 'weathervane'],
  'crown.arch': ['lightningrod', 'cushion'],
  'roll.before': ['patchwork'],
};
/** Kept in the lining until the customer could use it: it is learnt a few rooms further on, and one comes back this way. */
const later: Record<string, string[]> = { 'harness.narthex': ['kitetail'] };
/** Whatever is on the tray in this room that the hero hasn't got. */
export const tray = (game: Game, room = game.area.room ?? 'selvage.town') =>
  (stock[room] ?? stock['selvage.town']).filter((id) => notions[id] && !game.save.notions[id] && !(later[room]?.includes(id) && lacks(game, id)));

/** What the Three say for each, if asked what to buy: a question you might say yes to. */
const pitch: Record<string, string> = {
  'button-eye': 'Do you squint? Eye.',
  bobbin: 'Have you run out of thread half way over something? Bobbin.',
  wax: 'Did you nearly get to the other side? Wax.',
  candle: 'Is it dark? Candle.',
  button: 'Have you been dropped? Button.',
  bodkin: 'Have you been out of pins, looking at a wall? Bodkin.',
  soap: 'Have you been in somebody’s mouth? Soap.',
  whistle: 'Do you know a sheep, to speak to? Whistle.',
  magpie: 'Do you mind bending down? Magpie.',
  pinch: 'Would you like there to be more sparks? Snuff.',
  eyelet: 'Would you like there to be a bang? Eyelet.',
  spore: 'Would you like to be left alone? Puffball.',
  tape: 'Would you sooner not get close? Tape.',
  chalk: 'Have you run out of edge? Chalk.',
  muffle: 'Do they look round? Muffle.',
  kitetail: 'Do you fall a good deal? You may as well enjoy it. Kite Tail.',
  sinker: 'Do you float? Sinker.',
  salt: 'Are you covered in something? You could share it. Salt.',
  metronome: 'Can you count to one? Metronome.',
  weathervane: 'Has the wind been at you? Weathercock.',
  lightningrod: 'Is that thunder? Finial.',
  cushion: 'Do you leave your pins about? Pincushion.',
  patchwork: 'Would you like to be hit for nothing? Once? Quilt.',
};
/** The first two things on the tray here, as they'd put it. */
export const advice = (game: Game) => tray(game).slice(0, 2).map((id) => pitch[id]).join(' ') || 'You have one of everything on it. What you want is a bigger coat.';

/** Said over the tray, in whatever they are pretending to be. */
const notes: Record<string, string> = {
  'selvage.town': 'One merchant, one of each, and one price. No discussion among ourself.',
  'thrums.ropewalk': 'Passing trade. We are the ones who are passing.',
  'drifts.vent': 'Baa. Found in the fluff. Prices as in town.',
  'creel.lowracks': 'Please mind the merchant. It goes round.',
  'dye.mixing': 'Colours not guaranteed. Merchant not guaranteed.',
  'moth.market': 'Change is given in buttons. Please don’t eat the change.',
  'harness.narthex': 'Shh. Point.',
  'treadles.drygallery': 'Everything here has been wet before.',
  'cards.index': 'It is written that you will buy something. It isn’t written which.',
  'crown.arch': 'Smoke. Prices are as below. Smoke.',
  'roll.before': 'We are only a picture of a tray. Please take one.',
};
/** A tip costs more to somebody who has got further, and so earns more: 20, 35, 50. */
const tipPrice = (game: Game) => [20, 20, 35, 35, 50][now(game).hands];

/** Resolves true if anything was bought. */
export async function openShop(game: Game, talk?: () => void): Promise<boolean> {
  game = root(game);
  const room = game.area.room ?? 'selvage.town';
  let bought = false,
    note = room === 'moth.market' && !game.save.events['#farthing'] && game.save.events['#arrived']
      ? 'Our Farthing’s missing. Look past Linkman’s Gully.'
      : talk && room === 'selvage.town' && wet(now(game)) ? 'Pim Latchet could clear the drain. He is up in the Crown. We have notions, for lint.'
      : talk ? 'Good evening. We sell notions for lint.' : (notes[room] ?? notes['selvage.town']);
  for (;;) {
    const lint = game.player.lint,
      tip = tipPrice(game),
      tips = hear(game, { peek: true }),
      wares = tray(game, room);
    const id = await game.ui.choose(
      guiseIn(room),
      [
        ...wares.map((id) => ({ id, label: notions[id].name, detail: notions[id].effect + '.', cost: `${notions[id].price} lint`, disabled: notions[id].price > lint })),
        ...(tips ? [{ id: ':tip', label: 'Something we heard', detail: 'About a place. It’s true, or somebody said it.', cost: `${tip} lint`, disabled: tip > lint }] : []),
        ...(talk ? [{ id: ':talk', label: 'Talk' }] : []),
      ],
      `${note} You have ${lint} lint.`,
    );
    if (!id) return bought;
    if (id === ':talk') {
      talk?.();
      return bought;
    }
    const cost = id === ':tip' ? tip : notions[id].price;
    if (!payLint(game, -cost)) {
      game.sound.play('ui-no');
      game.ui.toast('Not enough lint.', 'bad');
      return bought;
    }
    game.sound.play('ui-ok');
    bought = true;
    if (id === ':tip') note = `“${hear(game)!.text}”`;
    else {
      giveNotion(game, id);
      note = 'Thank you. You have a good eye. We could sell you another.';
    }
  }
}
