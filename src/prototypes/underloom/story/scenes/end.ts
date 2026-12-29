/** The Last Row. Three things you could do, and one more if you brought everyone. */
import * as T from 'three';
import type { Loom } from '../../game/game';
import type { Entity, Game } from '../../game/types';
import { chemistry } from '../../sim/elements';
import { set } from '../../people/talk';
import { absent, canTie, now, type Corner, type Now } from '../now';
import type { SceneBook } from '../scenes';
import type { Stage } from '../director';
import { wet } from '../voices/pim';
import { S } from '../voices/snell';
import { helped } from '../where';
import { credits } from './credits';
import { face, guest, v } from './parts';

/** Who isn't holding a corner, said as you would see it. */
export function missing(n: Now): string[] {
  // Somebody the hero has walked straight past is a corner with nobody on it, and no name to call.
  const said: Record<Corner, string> = {
    farthing: 'Lift the cup off Farthing in Mothwood.',
    pim: n.met('pim') ? (wet(n) ? 'Talk Pim down from the Crown so he can drain the square.' : 'Talk Pim down from the Crown.') : wet(n) ? 'Help Pim, the climber in the Crown, down to clear the drain in Selvage.' : 'A climber in the Crown needs help getting down.',
    sixth: !n.is('toll') ? 'Fetch Small Toll from the Provost’s Court to call the stray.'
      : n.met('wray') ? 'Call Wray’s sixth Fleece home with Small Toll on the Fleece Walk.' : 'Ring Small Toll on the Fleece Walk to call the stray home.',
    murrey: n.page('tide') ? 'Show Murrey Annie’s note in the Red Room.' : 'Bring Murrey the note from Tidemark Street.',
    provost: n.page('stopped') ? 'Read Mrs Ott’s letter to the Provost in court.' : 'Ring a bell in the Gallery of Stopped Bells for the Provost’s letter.',
    treadler: n.page('lowroad') ? 'Tell the Treadler at the Last Pedal a flower survived.' : 'Show the Treadler the Low Road flower results.',
    reader: n.page('misfile') ? 'Ask the Reader about the boy on the ice.' : 'Show the Reader the list from Misfiled.',
  };
  return absent(n).map((c) => set(said[c]));
}
const mind = (end: string) => (g: Game) => {
  g.save.flags['end.' + end] = 1;
  g.sound.boss?.(null);
};
/** Everything goes quiet, and then the tune. */
async function hush(s: Stage, end: string) {
  s.game.sound.tension(0);
  s.game.sound.boss?.('ending-' + end);
  await s.wait(0.4);
}
/** The hero's own body, put out of sight while something else is them. */
function hide(s: Stage) {
  const hero = s.game.player.node;
  let off = true;
  s.every(() => (hero.visible = !off));
  const show = () => ((off = false), (hero.visible = true));
  hero.visible = false;
  s.finally(show);
  return show;
}

/** The last picture goes on moving behind whatever is said over it. */
const drift = (s: Stage, from: T.Vector3, to: T.Vector3, over: number) => void s.shot(from, to, { over, fov: 48 }).catch(() => {});
/** To where it could have gone another way: the world is left as it was. */
const back = (s: Stage, show = () => {}) => s.travel('reed.hook', 2, show);
/** Have the next place ready before it is wanted. */
function ahead(s: Stage, room: string) {
  const world = (s.game as Partial<Loom>).world;
  world?.expect(room);
  s.finally(() => world?.expect(null));
}

export const ends: SceneBook = {
  'end.choose': {
    needs: "reed.hook, when the hero reaches the shears. Marks: 'shears', 'edge' (where the last thread is), 'hook-cam'. Plays whichever is chosen. Resolves false if they'd rather think.",
    when: (n) => n.is('#finisher'),
    again: true,
    bare: true,
    async run(s, b) {
      const n = now(b.game),
        could = canTie(n);
      if (b.has('hook-cam')) await s.shot(b.at('hook-cam'), b.at('hook-view'), { over: 1.4, fov: 57 });
      const pick = await b.game.ui.choose(
        'The last row',
        [
          { id: 'hold', label: 'Hold it', detail: 'Keep this world as it is for ever. You stay here holding the thread.' },
          { id: 'finish', label: 'Finish it', detail: 'Let Mr Snell cut the cloth. Everyone falls asleep and a new world begins.' },
          could
            ? { id: 'tie', label: 'Tie it off', detail: 'Everyone holds an edge while you tie the knot. The world comes off whole and life goes on.' }
            : { id: 'none', label: 'Tie it off', detail: 'Save this world without cutting it. You still need help to hold every edge.', lines: missing(n), disabled: true },
          ...(could ? [] : [{ id: 'back', label: 'Go back for them', detail: 'Return to Selvage. Check your map for the next friend.' }]),
          { id: 'stay', label: 'Wait', detail: 'Stay here and decide later.' },
        ],
        'One thread holds your world to the loom. What will you do with it?',
      );
      if (pick === 'back') {
        // They have asked. From here on the Thread of Fate knows of somebody besides itself (fate/back.ts).
        b.game.save.flags['end.back'] = 1;
        s.finally(() => void s.game.go('world', 'selvage.town'));
      }
      else if (pick === 'hold' || pick === 'finish' || pick === 'tie') b.game.save.flags['end.pick'] = ['hold', 'finish', 'tie'].indexOf(pick) + 1;
    },
  },
  'end.hold': {
    needs: 'Played by `ending(room)`.',
    again: true,
    travels: true,
    async run(s) {
      const { game } = s,
        hero = game.player;
      ahead(s, 'selvage.town');
      await hush(s, 'hold');
      await s.frame(hero, 'whole', { over: 1.4 });
      await s.caption('You hold the last thread. This world stays as it is for ever.', 4.2);
      await s.caption('You stay at the hook. The thread fits the groove in your wrist.', 4);
      let show = () => {};
      // Over the fountain, on one thread: a bell.
      const at = v(0, 9.5, 0).add(new T.Vector3(...square));
      await s.travel('selvage.town', 1.6, () => {
        show = hide(s);
        const bell = hang(at);
        game.scene.add(bell.node);
        s.finally(() => bell.dispose());
        s.every((_dt, t) => bell.sway(t));
        void s.shot(at.clone().add(v(3.2, -0.6, 4.6)), at, { fov: 34 });
      });
      await s.wait(2.6);
      s.sound('bell-mid', at, { gain: 0.8 });
      await s.wait(1.4);
      await s.shot(at.clone().add(v(12, 1, 17)), at.clone().add(v(0, -5, 0)), { over: 9, fov: 50 });
      await s.caption('In Selvage the clock stops. Nobody has another birthday.', 4);
      await s.caption('Mother Oakum keeps a bowl of soup for you. It never gets cold.', 4.5);
      await s.wait(1);
      drift(s, at.clone().add(v(20, 9, 34)), at.clone().add(v(0, -3, 0)), 60);
      await credits(s, game, 'hold');
      await back(s, show);
    },
    after: mind('hold'),
  },
  'end.finish': {
    needs: 'Played by `ending(room)`.',
    again: true,
    travels: true,
    async run(s, b) {
      const { game } = s,
        hero = game.player;
      ahead(s, 'thrums.heap');
      await hush(s, 'finish');
      const near = hero.pos.clone().add(v(Math.sin(hero.yaw) * 2.2, 0, Math.cos(hero.yaw) * 2.2)),
        e = await guest(s, b, 'snell', near, 'bare');
      face(e, hero.pos);
      await s.frame([hero, e], 'whole', { over: 1.4 });
      await s.say(e, [
        S('I’ll cut your world free now. Everyone will fall asleep together.', 'nod'),
        S('It will be one stroke. I have never needed two.', 'fold'),
        S('Would you hold the end, please? I’d hate to drop anybody.', 'offer'),
      ]);
      await s.frame(hero, 'face', { over: 1 });
      await s.wait(1.4);
      // The dark is a good deal longer than it needs to be.
      s.sound('moment.snip', hero.pos);
      const at = v(0, 0, 0);
      await s.travel('thrums.heap', 2.6, () => {
        at.copy(game.player.pos);
        hero.lie?.(true);
        s.finally(() => hero.lie?.(false));
        // Straight down, as somebody with a broom would see it.
        void s.shot(at.clone().add(v(0.5, 5.4, 1.1)), at.clone().add(v(0, 0.2, 0)), { fov: 40, drift: v(0, 0, -0.05) });
      });
      s.sound('moment.sweep', at);
      await s.caption('Mr Snell rolls up your sleeping world. The loom starts another.', 4.6);
      await s.wait(1.2);
      // Something with a bell on its head sits up.
      hero.lie?.(false);
      s.sound('bell-high', at, { gain: 0.4 });
      await s.frame(hero, 'whole', { over: 1.6 });
      await s.wait(1.6);
      await s.caption('In the new world his broom stops beside a handful of loose ends.', 4.2);
      await s.caption(set("'That corner is clean enough.'"), 3.4);
      // Up, the way the ends come down.
      await s.shot(at.clone().add(v(0.5, 5.4, 1.1)), at.clone().add(v(0, 0.4, 0)), { fov: 44 });
      await s.wait(0.2);
      drift(s, at.clone().add(v(0.9, 19, 2.4)), at.clone().add(v(0, 0.4, 0)), 60);
      await s.caption('Someone sets down a basket. You know those very large feet.', 4.2);
      await credits(s, game, 'finish');
      await back(s);
    },
    after: mind('finish'),
  },
  'end.tie': {
    needs: "Played by `ending(room)`. Marks 'corner' (up to nine, round the edge of the room, for people to stand on) if there are any.",
    again: true,
    travels: true,
    when: canTie,
    async run(s, b) {
      const { game } = s,
        hero = game.player,
        spots = b.room.has('corner') ? b.room.marks('corner') : [];
      await hush(s, 'tie');
      await s.frame(hero, 'whole', { over: 1.2 });
      await s.caption('You ring. Your friends take the edges.', 4.4);
      s.sound('bell-high', hero.pos);
      let i = 0;
      // One thread each, out from the same hand, as they take hold of it.
      const held: Entity[] = [],
        { strokes } = chemistry(game),
        [a, z] = [new T.Vector3(), new T.Vector3()];
      s.every(() => {
        for (const [k, e] of held.entries()) {
          a.copy(hero.pos).y += 0.75;
          z.copy(e.pos).y += Math.min(1.5, e.height * 0.5);
          z.addScaledVector(v(Math.sin(e.yaw), 0, Math.cos(e.yaw)), e.radius * 0.8);
          // In two, so that it hangs a little.
          const mid = v((a.x + z.x) / 2, (a.y + z.y) / 2 - 0.16 - 0.05 * Math.sin(game.time * 1.3 + k), (a.z + z.z) / 2);
          // Thin from beside it, and still there from a long way off.
          const w = 0.022 + 0.0055 * game.camera.position.distanceTo(mid);
          strokes.line(a, mid, w, 'thread', k, saffron, 1, 0);
          strokes.line(mid, z, w, 'thread', k + 9, saffron, 1, 0);
        }
      });
      for (const { who } of helped) {
        const m = spots[i] ?? { at: hero.pos.clone().add(v(Math.sin((i / helped.length) * 6.28) * 6, 0, Math.cos((i / helped.length) * 6.28) * 6)), yaw: 0 };
        i++;
        const e = await guest(s, b, who, m.at, who === 'threes' ? '4' : who === 'madder' ? '3' : undefined);
        face(e, hero.pos);
        held.push(e);
        if (s.skipped) continue;
        await s.frame(e, 'whole');
        s.sound('talk-' + who, e.pos);
        await s.wait(0.9);
      }
      // The middle of them all, and a step or two along the edge from it.
      const mid = spots.length ? spots.reduce((q, p) => q.add(p.at), v(0, 0, 0)).divideScalar(spots.length).setY(hero.pos.y) : hero.pos.clone().add(v(0, 0, -5)),
        out = hero.pos.clone().sub(mid).setY(0);
      if (out.lengthSq() < 0.5) out.set(0, 0, 1);
      out.normalize();
      const tall = await guest(s, b, 'snell', hero.pos.clone().add(v(out.z * 1.9, 0, -out.x * 1.9)).addScaledVector(out, -0.3), 'bare');
      face(tall, hero.pos);
      held.push(tall);
      // From among them: nobody's back is in the way there.
      await s.shot(hero.pos.clone().addScaledVector(out, -5.4).add(v(0, 1.7, 0)), hero.pos.clone().lerp(tall.pos, 0.5).add(v(0, 1.35, 0)), { over: 1, fov: 44 });
      await s.say(tall, [S('The four giants have the far edge. I went round.', 'nod'), S('May I hold this corner? I’ve taken my gloves off.', 'offer')]);
      // And from outside, over your shoulder, with all of them looking at you.
      await s.shot(hero.pos.clone().addScaledVector(out, 4.6).add(v(0, 3, 0)), mid.clone().addScaledVector(out, 1.2).add(v(0, 0.9, 0)), { fov: 60, drift: out.clone().multiplyScalar(0.28).setY(0.1) });
      await s.caption('The Treadler drips. The Provost hums. Murrey pulls like a cart horse. The Reader keeps asking what happens next.', 6);
      const steps = ['Running, to bring the two sides together.', 'Tacking, so that they stay.', 'Catch, and don\'t let go.', 'A ladder, up the inside, where it won\'t show.', 'And a double knot, because it is a poor light.'];
      for (const [k, line] of steps.entries()) {
        await s.frame(hero, k % 2 ? 'face' : 'whole', { over: 0.6, side: k % 2 ? 0.7 : -0.7 });
        s.sound('moment.stay', hero.pos, { pitch: 0.8 + k * 0.12 });
        await s.caption(set(line), 2.2);
      }
      s.sound('moment.row', hero.pos);
      await s.caption('The cloth comes free in one piece. Nobody has to go to sleep.', 4.2);
      const { outside } = await import('./outside');
      const away = await outside(s);
      await credits(s, game, 'tie');
      await back(s, () => {
        away();
        // Everybody has gone home by then.
        for (const e of held.splice(0)) e.gone = true;
      });
    },
    after: mind('tie'),
  },
};
const saffron = new T.Color(0xf0a63a);
/** The middle of the square in Selvage, over the fountain. */
export const square: [number, number, number] = [0, 0, 0];

/** One cracked bell on a thread. */
function hang(at: T.Vector3) {
  const node = new T.Group(),
    brass = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    thread = new T.MeshBasicMaterial({ color: 0xf0a63a }),
    shape = new T.LatheGeometry([[0.46, 0], [0.42, 0.06], [0.33, 0.3], [0.27, 0.5], [0.12, 0.62], [0, 0.64]].map(([x, y]) => new T.Vector2(x, y)), 12),
    bell = new T.Mesh(shape, brass),
    line = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 60, 4).translate(0, 30.6, 0), thread);
  // The sun is low, and to the south-west, as it always is. The crack is on the other side.
  const n = shape.attributes.normal,
    tone = new Float32Array(n.count * 3),
    c = new T.Color();
  for (let i = 0; i < n.count; i++) c.setHex(0xd9a850).multiplyScalar(0.42 + 0.62 * Math.max(0, n.getX(i) * -0.55 + n.getY(i) * 0.4 + n.getZ(i) * 0.72)).toArray(tone, i * 3);
  shape.setAttribute('color', new T.BufferAttribute(tone, 3));
  node.add(bell, line);
  node.position.copy(at);
  return {
    node,
    sway: (t: number) => (node.rotation.z = Math.sin(t * 0.8) * 0.02),
    dispose() {
      node.removeFromParent();
      for (const m of [bell, line]) m.geometry.dispose();
      brass.dispose();
      thread.dispose();
    },
  };
}
