/** What moves, lives and can be used in the Drifts, by room. See "How to build a room" in docs/underloom/engine.md. */
import type { BossId } from '../../../bosses/index';
import { bosses, boss } from '../../../bosses/index';
import type { Entity } from '../../../game/types';
import { person, scene } from '../../../story/index';
import type { Lives, Room } from '../../types';
import { lintWall } from '../thrums/lintwall';
import { weather } from './air';
import { handle, herding, lid, sixth, spots, turning } from './moving';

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
    if (r.flag('#carder')) lay(r, { 'dr-patch-blow': 'patch' });
    if ((bosses as string[]).includes('carder')) return void (await boss(r, 'carder' as BossId, { item: 'dr-patch-blow' }));
    // Until the Carder itself stands here: its stop, which wants a pin through it.
    if (r.flag('#carder')) return;
    handle(r, 'carder-stop', r.mark('carder').at, 'Put a pin through the stop', () => {
      r.game.shake(0.6);
      r.done('#carder');
      lay(r, { 'dr-patch-blow': 'patch' });
    }, () => r.is('tacking') && !r.flag('#carder'), 3);
  },
  belt() {},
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
/** Every room's air first: it costs nothing, and the door may already be open. */
export default Object.fromEntries(Object.entries(lives).map(([id, live]) => [id, (r: Room) => (weather(r), live(r))])) as Lives;
