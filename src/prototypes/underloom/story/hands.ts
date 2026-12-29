/** For whoever builds a boss that talks: the scenes round the fight, what is said in it, and somebody to talk to afterwards. */
import type { Entity, Game } from '../game/types';
import { focusOf } from '../game/registry';
import { bark, card, converse } from '../people/lines';
import { set, type Speaker } from '../people/talk';
import type { Room } from '../world/types';
import type { Hand } from './now';
import { directorOf, scene, scenes, seen, type Props } from './scenes';

const names: Record<Hand | 'snell', string> = { murrey: 'Master Murrey', provost: 'The Provost', treadler: 'The Treadler', reader: 'The Reader', snell: 'Mr Snell' };
const turns = new WeakMap<Game, Map<string, number>>();
/** One line in the middle of things, that stops nobody. In turn, and not on top of the last one. */
export async function says(game: Game, who: Hand | 'snell', moment: string, e?: Entity | null) {
  const { during } = await import('./scenes/index');
  const list = during[who][moment];
  if (!list) return console.error(`underloom: ${who} has nothing to say for '${moment}'. There is: ${Object.keys(during[who]).join(', ')}`);
  const root = (game as { root?: Game }).root ?? game,
    t = turns.get(root) ?? turns.set(root, new Map()).get(root)!,
    key = who + '.' + moment,
    n = t.get(key) ?? 0,
    last = t.get(who) ?? -9;
  if (game.time - last < 3.5 || game.director?.on) return;
  t.set(key, n + 1);
  t.set(who, game.time);
  const text = set(list[n % list.length]);
  game.ui.toast(text.startsWith('(') ? text.slice(1, -1) : `${names[who]}: ${text}`);
  if (!text.startsWith('(')) game.sound.play('talk-' + who, e?.pos);
}
/** Make a body somebody can talk to, with the Lens's word on them. For the Hands, once their fight is over. */
export function talks(game: Game, e: Entity, who: Speaker, label = `Talk to ${names[who as Hand] ?? who}`, radius = e.radius + 2) {
  e.tags.add('npc').add('interact');
  // The panel and the sound of the voice go by the kind.
  e.kind = who;
  e.scan = () => card(game, who);
  e.interact = {
    label,
    radius,
    ready: () => !game.ui.busy,
    use(g) {
      const { lines, after } = converse(g, who);
      // Her marker is down at the waterline, her face twelve metres above it.
      const spoken = who === 'treadler'
        ? directorOf(g).play(async (s) => {
            const face = focusOf(e, e.pos.clone());
            await s.shot(face.clone().add({ x: 4.5, y: -3.2, z: 9.3 }), face.add({ x: 0, y: -1.04, z: 0 }), { fov: 40 });
            await s.say(e, lines);
          }, { bare: true })
        : g.ui.talk(e, lines);
      void spoken.then(() => !g.signal.aborted && after());
    },
  };
  return e;
}

/**
 * Everything around one Hand's fight:
 *
 *   const h = hand(room, 'murrey', () => murrey);   // the entity, or how to get it
 *   await h.before();        // the first time a scene, on later tries one line. Then begin
 *   h.says('red');           // in the middle, as often as you like
 *   await h.after();         // when beaten or talked round: gives up the stay and sets the flag, and can be talked to from then on
 */
export function hand(room: Room, who: Hand, body: () => Entity | null, props: Props = {}) {
  const of = (id: string) => scene(room, `${who}.${id}`, { ...props, who: body() });
  const settle = () => {
    const e = body();
    if (!e) return;
    // Her head sways beyond her seated body. Keep the step beside her hand
    // within talking range as the marker follows her face.
    if (who === 'treadler') e.radius = Math.max(e.radius, 8.4);
    const { interact } = talks(room.game, e, who),
      heard = 'heard.' + who,
      use = interact!.use;
    if (room.get(heard)) return;
    // Worth a stop, once: the Thread of Fate goes by them on its way out until somebody has had a word with them, or has gone without.
    interact!.use = (g) => (room.set(heard), use(g));
    room.onLeave(() => room.set(heard));
    room.todo(() => (e.gone || room.get(heard) ? [] : [{ id: who, at: e.pos, wide: e.radius, high: e.height, aside: true }]));
  };
  void scenes();
  return {
    async before() {
      if (seen(room.game, who + '.before')) return void says(room.game, who, 'again', body());
      await of('before').play();
    },
    says: (moment: string) => void says(room.game, who, moment, body()),
    /** The Provost: Hob, if he was fetched. The Treadler: her ear. True if it played, and the fight is over. */
    turn: () => of(who === 'provost' ? 'hob' : 'ear').play(),
    async after() {
      await of('after').play();
      settle();
    },
    /** On coming back, when it is over already: there they are, and they'd like a word. */
    settle,
    bark: () => bark(room.game, who, 'pass'),
  };
}
