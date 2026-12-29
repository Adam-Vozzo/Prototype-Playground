/**
 * Growing. Everything the plan can hand over (world/plan, `items`) is given here, and what has been found is read here:
 *   give(game, item)            it is yours, saved, with whatever fuss it deserves
 *   itemEntity(game, item, at)  the thing itself, standing in a room
 *   growth(game)                all of it at a glance, for the sewing basket and the cards
 *   wear, setHead, knows        what is worn, what is on the Crook, what has been learned
 */
import type { Entity, Game, V3 } from '../game/types';
import type { Loom } from '../game/game';
import { root } from '../game/bus';
import { heads, stitches } from '../world/plan/stitches';
import type { ItemPlan } from '../world/types';
import { fitNotions, giveNotion, kitOf, notions, room, TEMPER, torn, wakeNotions, wear } from './notions';
import { payLint } from './purse';
import { standing } from './goods/standing';

export { notions, wear, TEMPER };
/** Anything that can be handed over: one of the plan's items, or one made up on the spot. */
export type Gift = Pick<ItemPlan, 'kind' | 'what'> & { id?: string };

export const totals = { patches: 16, spools: 6, tempers: 5, pockets: 5, pins: 6 };
/** Patches in a stitch of health. */
export const PATCHES = 3;
/** Keys by id. The plan has none yet; whoever adds one names it here. */
export const keys: Record<string, { name: string; text: string }> = {
  'proof-key': { name: 'Vault Key', text: 'Opens the vault once the bell has rung.' },
};

export const knows = (game: Game, id: string) => !!game.player.lent || game.player.stitches.has(id);
export function growth(game: Game) {
  const { save, player: p } = game,
    kit = kitOf(game);
  return {
    patches: kit.patches,
    /** Patches towards the next stitch of health. */
    towards: kit.patches % PATCHES,
    spools: kit.spools,
    temper: kit.tempers,
    pockets: kit.pockets,
    pins: p.pins,
    pinsMax: p.pinsMax,
    stitches: p.lent ? Object.keys(stitches) : [...save.stitches],
    crook: kit.crook,
    crooks: p.lent ? Object.keys(heads) : [...kit.crooks],
    owned: { ...save.notions },
    worn: [...p.notions.keys()],
    /** How many can be worn. */
    room: Math.min(8, room(game)),
    keys: save.keys.map((id) => ({ id, ...(keys[id] ?? { name: 'A key', text: 'It fits something.' }) })),
    pages: [...kit.pages],
  };
}

/** Put another head on the Crook. False if it hasn't been found. */
export function setHead(game: Game, id: string): boolean {
  game = root(game);
  const kit = kitOf(game);
  if (!heads[id] || !(game.player.lent || kit.crooks.includes(id))) return false;
  if (game.player.crook === id) return true;
  kit.crook = game.player.crook = id;
  (game as Loom).persist();
  game.sound.play('hero.head', game.player.pos);
  game.bus.emit('head', { id });
  return true;
}
/** Learn a stitch; or, with `on` false, forget it again, for trying things out. */
export function learn(game: Game, id: string, on = true) {
  game = root(game);
  const { player: p, save } = game;
  if (on) p.stitches.add(id);
  else p.stitches.delete(id);
  save.stitches = [...p.stitches];
  const pins = p.pinsMax;
  fitNotions(game);
  if (on) wakeNotions(game, id);
  // They come with the pocket they were in.
  if (p.pinsMax > pins) p.pins = p.pinsMax;
}

/** One of Mother Oakum's two stitches: a place more, and it fills. After the second the hero is whole. story/scenes/sewn.ts is the moment. */
export function sewUp(game: Game) {
  game = root(game);
  const { player: p, save } = game;
  if (!torn(save)) return;
  save.flags['oakum.sewn'] = (save.flags['oakum.sewn'] ?? 0) + 1;
  fitNotions(game);
  p.heal(torn(save) ? 1 : p.hpMax);
  (game as Loom).persist();
  const at = p.pos.clone().setY(p.pos.y + 0.7);
  game.sound.play('get.sewn', at, { pitch: torn(save) ? 0.9 : 1.12 });
  game.fx.burst('thread', at, { count: 16, color: 0xe9b44c, speed: 2.4 });
}
const queue = new WeakMap<Game, Promise<void>>();
/**
 * It is yours, and saved, at once. Resolves when the fuss is over: straight away for small things, after the sewing for a patch, a
 * spool or a temper, after the lesson for a stitch. Two in a row take turns.
 */
export function give(game: Game, item: Gift): Promise<void> {
  game = root(game);
  const { save } = game;
  if (item.id) save.taken[item.id] = 1;
  const fuss = take(game, item);
  (game as Loom).persist();
  game.bus.emit('item', { id: item.id ?? '', kind: item.kind, what: item.what ?? '' });
  if (!fuss) return Promise.resolve();
  const now = (queue.get(game) ?? Promise.resolve()).then(fuss);
  queue.set(game, now);
  return now;
}
/** Puts it in the save and in the hero's hands. Gives back what is still to be sat through, if anything. */
function take(game: Game, item: Gift): (() => Promise<void>) | void {
  const p = game.player,
    kit = kitOf(game),
    { kind } = item,
    what = item.what ?? '',
    at = p.pos.clone().setY(p.pos.y + 0.9);
  const got = (name: string, line: string, how?: string) => {
    if (game.ui.got) return game.ui.got({ kind, name, line, how });
    game.ui.title(name, line);
    if (how) game.ui.toast(how, 'good');
  };
  const shine = (color: number) => {
    game.sound.play('get.' + kind, at);
    game.fx.burst('notion', at, { count: 16, color });
    game.hitstop(0.1);
  };
  switch (kind) {
    case 'lint': {
      const n = Number(what) || 1;
      payLint(game, n);
      game.sound.play('get.lint', at);
      game.fx.burst('lint', at, { count: 18 });
      return game.fx.word('+' + n, at, 0xe6dcc0);
    }
    case 'page':
      if (!kit.pages.includes(String(what))) kit.pages.push(String(what));
      return void game.sound.play('get.page', at);
    case 'key':
      if (!game.save.keys.includes(String(what))) game.save.keys.push(String(what));
      shine(0xc99a52);
      return got(keys[what]?.name ?? 'A key', keys[what]?.text ?? 'It fits something.');
    case 'pin':
      kit.pins++;
      fitNotions(game);
      shine(0xc99a52);
      return got('A Long Pin', p.has('tacking') ? `You can throw ${p.pinsMax} pins now.` : 'One more pin to throw once you learn Tacking. Until then it goes up your sleeve.');
    case 'pocket':
      kit.pockets++;
      fitNotions(game);
      shine(0x7c8f6a);
      return got('A Pocket', `One more space for notions. You have ${Math.min(8, room(game))} now.`);
    case 'notion': {
      const it = notions[what];
      if (!it || !game.save.notions[what]) return giveNotion(game, String(what));
      // Bought before it was found, or the other way about. One is all anybody can wear.
      const n = Math.round(it.price / 2);
      payLint(game, n);
      shine(it.tint);
      return got(it.name, 'You have one already, and a second does nothing more.', `Swapped for ${n} lint.`);
    }
    case 'head': {
      const id = String(what);
      if (!kit.crooks.includes(id)) kit.crooks.push(id);
      shine(0xb9b4a2);
      setHead(game, id);
      return got(heads[id]?.name ?? id, heads[id]?.does ?? '', 'It is on the Crook now. Change heads in the sewing basket, or at a bed.');
    }
    case 'patch':
    case 'spool':
    case 'temper': {
      if (kind === 'patch') kit.patches++;
      else if (kind === 'spool') kit.spools++;
      else kit.tempers = Math.min(TEMPER.length - 1, kit.tempers + 1);
      const n = kit.patches,
        whole = kind === 'patch' && n % PATCHES === 0;
      return () =>
        sew(game, kind, () => {
          fitNotions(game);
          if (whole) p.heal(p.hpMax);
          if (kind === 'spool') p.thread = p.threadMax;
          at.copy(p.pos).y += 0.7;
          game.sound.play('get.sewn', at);
          game.fx.burst('thread', at, { count: 24, color: kind === 'temper' ? 0xff8a3a : 0xe9b44c, speed: 3 });
          if (whole) got('A Stitch of Health', `Three patches give you one more stitch of health. You have ${p.hpMax} now.`);
          else if (kind === 'patch') got('A Patch', `${n % PATCHES} of ${PATCHES} patches for another stitch of health. Good cloth, cut square.`);
          else if (kind === 'spool') got('A Spool', `You can carry one more thread. That makes ${p.threadMax}.`, what ? String(what) : undefined);
          else got('A Temper', 'The Crook hits harder. Hot oil and a cold stone.');
        });
    }
    case 'stitch': {
      const id = String(what);
      learn(game, id);
      return () =>
        new Promise((done) => {
          game.sound.play('get.stitch', p.pos);
          p.learning = { id, t: 0, done };
        });
    }
  }
}
/** Sit down and sew it in: three seconds, or until a button says enough. player/lesson.ts runs it. */
const sew = (game: Game, kind: 'patch' | 'spool' | 'temper', then: () => void) =>
  new Promise<void>((done) => {
    const p = game.player;
    game.sound.play('get.' + kind, p.pos);
    p.sewing = {
      kind,
      t: 0,
      done() {
        then();
        done();
      },
    };
  });

/** The thing itself, for a room to add. Walking into it takes it. */
export function itemEntity(game: Game, item: ItemPlan, at: V3): Entity {
  const e = standing(game, item, at, () => void give(game, item));
  e.planned = item.id;
  return e;
}
