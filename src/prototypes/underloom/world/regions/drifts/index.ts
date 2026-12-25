/** What moves, lives and can be used in the Drifts, by room. See "How to build a room" in docs/underloom/engine.md. */
import type { BossId } from '../../../bosses/index';
import { bosses, boss } from '../../../bosses/index';
import type { Entity } from '../../../game/types';
import { person, scene } from '../../../story/index';
import type { Lives, Room } from '../../types';
import { lintWall } from '../thrums/lintwall';
import { weather } from './air';
import { handle, herding, lid, roving, sixth, spots, turning } from './moving';

/** The planned things that need nothing but to stand where their mark is. */
const lay = (r: Room, items: Record<string, string>) => {
  for (const [id, mark] of Object.entries(items)) r.item(id, r.mark(mark).at);
};
const fires = (r: Room) => {
  for (const at of spots(r, 'brazier')) r.prop('brazier', at);
};
const bed = (r: Room) => {
  const b = r.mark('bed');
  r.bed(b.at, { yaw: b.yaw });
};
/** Last in every room, as it is the slowest: each kind to its own marks. */
const animals = (r: Room, small: string[] = ['nib']) => {
  const dens: Record<string, ReturnType<typeof spots>> = {},
    den = spots(r, 'den');
  for (const s of small) if (den.length) dens[s] = den;
  for (const s of ['fleece', 'teasel']) if (r.has(s)) dens[s] = spots(r, s);
  return r.life({ dens, haunts: spots(r, 'haunt') });
};

type Card = [id: string, at: [number, number, number], title: string, sort: string, text: string, radius?: number];
/** What there is to look at twice. */
const cards: Record<string, Card[]> = {
  lintgate: [
    ['dr-chalk', [-16.3, 3.2, 5.8], 'Chalk', 'WOOL IN, WOOL OUT', 'A stroke for every bale, in rows of nine. The last row stops short, and nobody has rubbed it out.', 1],
    ['dr-coats', [-16.8, 1.8, 11], 'Coats', 'PUT ON AT THE LINE', 'A hook each, for everybody who worked on the far side. You put it on here, and took it off here again when you came out.', 1.4],
  ],
  field: [
    ['dr-hill', [10, 5, -14.6], 'A Hill', 'IT IS NOT', 'It has rollers on its back and a brass plate under its chin. For forty years the lint came out of the far end and had nowhere else to be.', 3],
    ['dr-cabin', [33, 5.2, 9.6], "The Overseer's Cabin", 'LIGHT ON', 'He could see everybody from up there. The window is clean on the inside, as far as an arm goes.', 1.6],
  ],
  walk: [
    ['dr-column', [-12, 8, -8], 'A Column', 'POLISHED', 'Smooth as a banister, up to the height of a very large shoulder. Something goes by here every day, always on the same side.', 1],
    ['dr-horn', [-11, 10, 30], 'The Horn', 'WHERE IT COMES FROM', 'The end of a pipe as wide as a room. It was meant to blow the dust off the machines before breakfast. Nobody has told it that breakfast is over.', 2.4],
  ],
  thicket: [['dr-combs', [-14, 3.4, 7.4], 'Combs', 'FOR RAISING A NAP', 'They were meant for blankets. They have stopped everything else that came through as well: a mitten, a scarf, most of a hat.', 1.5]],
  ermineden: [['dr-rag', [-18.2, 4.6, 14.4], 'A Green Rag', 'BIN ONE', 'The bins were known by colour. You stood on a lid and shouted which, and somebody threw you a rope. You did not stand in between.', 1]],
  mill: [['dr-clock', [6, 14, -21], 'A Clock', 'TEN TO FOUR', 'Every clock in the mill says so. The same man wound all of them, on his way round, and he was late that day as it was.', 1]],
  drums: [['dr-bench', [-11.4, 0.5, 3], 'A Bench', 'FACING A WALL', 'The wall is warm. There are two hollows in the seat, and a ring between them where a pot went.', 1]],
  needleroom: [['dr-forty', [-1, 2, -5], 'Forty Coats', 'STILL OUT', 'They all came to work on a cold morning. They all went home without.', 2]],
  pickerhall: [['dr-lagging', [-6, 2.4, -0.2], 'Cork', 'TO THE ROOF', 'Nailed on all round so that nothing should ever strike a spark off the iron. There are small holes in it, in pairs, going up.', 1.4]],
  belt: [['dr-hub', [-3, 9.8, 4.9], 'The Drive Wheel', 'LOOSE', 'The shaft goes round and the wheel does not. There was something through the hub once, about as thick as a finger.', 1.6]],
  sortingloft: [['dr-shoes', [11, 0.6, 0], 'Shoes', 'ONE OF EACH', 'By size, and dusted. Somebody is quite sure that the others are on their way.', 1.6]],
  vent: [['dr-washing', [-8.4, 23.6, 8], 'Washing', "NOBODY'S", 'Small gloves, large gloves, and something for one ear. Whoever sits here has the manners not to notice which is whose.', 1.6]],
};
const lives: Lives = {
  async lintgate(r) {
    fires(r);
    await animals(r);
  },
  async field(r) {
    fires(r);
    lay(r, { 'dr-lint-1': 'lint' });
    await animals(r);
  },
  async fold(r) {
    bed(r);
    lay(r, { 'dr-page-wray': 'page' });
    const wray = await person(r, 'wray', r.mark('wray'));
    scene(r, 'wray.hatch', { on: 'enter', who: wray });
    await animals(r);
  },
  async thicket(r) {
    fires(r);
    lay(r, { 'dr-patch-thicket': 'patch' });
    lintWall(r, 'store', r.mark('lintwall'), 2.6, 2.5);
    await animals(r);
  },
  async walk(r) {
    fires(r);
    await animals(r, ['ermine']);
    herding(r);
    await sixth(r);
  },
  async ermineden(r) {
    fires(r);
    lay(r, { 'dr-notion-bodkin': 'bodkin' });
    await animals(r, ['ermine']);
  },
  async mill(r) {
    bed(r);
    lay(r, { 'dr-page-mill': 'page' });
    await animals(r);
  },
  drums(r) {
    turning(r);
    lay(r, { 'dr-lint-2': 'lint' });
  },
  needleroom(r) {
    lay(r, { 'dr-pin-coat': 'pin' });
  },
  async pickerhall(r) {
    lay(r, { 'dr-notion-quilt': 'quilt' });
    await animals(r);
  },
  async blowroom(r) {
    if ((bosses as string[]).includes('carder')) return void (await boss(r, 'carder' as BossId, { item: 'dr-patch-blow' }));
    if (r.flag('#carder')) lay(r, { 'dr-patch-blow': 'patch' });
    // Until the Carder itself stands here: its stop, which wants a pin through it.
    if (r.flag('#carder')) return;
    handle(r, 'carder-stop', r.mark('carder').at, 'Put a pin through the stop', () => {
      r.game.shake(0.6);
      r.done('#carder');
      lay(r, { 'dr-patch-blow': 'patch' });
    }, () => r.is('tacking') && !r.flag('#carder'), 3);
  },
  belt(r) {
    roving(r);
  },
  sortingloft(r) {
    lay(r, { 'head-teasel': 'head', 'dr-page-loft': 'page' });
  },
  async vent(r) {
    const flap = lid(r, 4.6),
      { game } = r,
      at = r.mark('lid').at,
      ring = r.prop('ring', at.clone().setY(at.y + 4.6), { drop: 0.6 });
    r.every(() => {
      if (game.player.line?.target === ring && game.player.line.taut > 0.3) flap.drop();
    });
    const shut = () => !r.get('lid');
    // Its other end, for whoever comes up from the boilers; and the weight, for whoever got up to it by the wall.
    handle(r, 'vent-chain', [0, 0.1, 0], 'Pull the chain', flap.drop, shut);
    handle(r, 'vent-weight', r.mark('weight').at, 'Kick the weight off', flap.drop, shut);
    await person(r, 'threes', r.mark('stall'));
    await animals(r, ['nib', 'ermine']);
  },
  async whiteout(r) {
    fires(r);
    const posts = r.marks('post');
    r.item('dr-page-white', posts[37].at);
    const lamp = r.mark('lamp').at;
    if (r.get('lamp')) r.prop('brazier', lamp);
    else {
      const wick: Entity = handle(r, 'white-lamp', lamp, 'Light it', () => {
        r.set('lamp');
        wick.gone = true;
        r.prop('brazier', lamp);
        r.item('dr-temper-white', lamp.clone().setX(lamp.x + 1.4));
      }, () => !!r.game.player.flame, 2.4);
    }
    if (r.get('lamp')) r.item('dr-temper-white', lamp.clone().setX(lamp.x + 1.4));
    await animals(r, ['ermine']);
  },
};
const notes = (r: Room) => {
  for (const [id, at, title, sort, text, radius] of cards[r.id.split('.')[1]] ?? []) r.read(id, r.p(...at), { title, sort, text }, radius);
};
/** Every room's air first: it costs nothing, and the door may already be open. */
export default Object.fromEntries(Object.entries(lives).map(([id, live]) => [id, (r: Room) => (weather(r), notes(r), live(r))])) as Lives;
