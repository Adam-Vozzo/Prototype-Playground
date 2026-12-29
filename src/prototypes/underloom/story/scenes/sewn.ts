/**
 * Mother Oakum sews up whoever comes to her undone: a hand, a needle, two stitches, and the two empty places on the cloth in the corner fill
 * one after the other. The first thing anybody does for the hero, and so it is done before a word is said about why they were sent for.
 * She made them, and doesn't say (docs/underloom/world.md §6). She bites the thread off. The other one cuts.
 */
import * as T from 'three';
import { useStyles } from '../../../../lib/dom';
import { root } from '../../game/bus';
import type { Game } from '../../game/types';
import { PULL } from '../../people/oakum';
import type { Person } from '../../people/people';
import { chemistry } from '../../sim/elements';
import { sewUp } from '../../sim/items';
import { torn } from '../../sim/notions';
import { directorOf } from '../scenes';
import { face } from './parts';

const GOLD = new T.Color(0xe9b44c),
  DARK = new T.Color(0x3a2418);
/** From her: where one is stood, before the hand with the ladle and with one's back to her, and where the picture is taken from: both their faces. */
const HERE = new T.Vector3(-0.88, 0, 1.0),
  TWO = new T.Vector3(-1.5, 1.35, 4.1),
  NEAR = new T.Vector3(-0.75, 1.15, 3.15),
  /** The side she sews at: by the pot, and to the front. */
  SIDE = new T.Vector3(0.8, 0, 0.6);
/** Pulls of the thread to a stitch. */
const PULLS = 3;

export async function sewn(game: Game, her: Person): Promise<boolean> {
  game = root(game);
  if (!torn(game.save)) return true;
  const hero = game.player,
    line = (text: string, act: string) => ({ who: 'Mother Oakum', text, act }),
    talk = her.interact,
    off = new AbortController(),
    screen = game.renderer.domElement.parentElement!;
  const whole = await directorOf(game).play(async (s) => {
    const at = (p: T.Vector3) => p.clone().applyAxisAngle(new T.Vector3(0, 1, 0), her.yaw).add(her.pos);
    her.interact = undefined;
    s.finally(() => {
      her.interact = talk;
      her.play('');
      off.abort();
      screen.classList.remove('is-sewn');
    });
    // Her two stitches are to be seen going in on the cloth in the corner as well, in the middle of the lower bar.
    useStyles(
      `.ul.is-sewn > .ul-hud{opacity:1;z-index:2}.ul.is-sewn .ul-inst-r{opacity:0}
      .ul.is-sewn .ul-inst-l{left:50%;top:auto;bottom:env(safe-area-inset-bottom);transform:translateX(-50%)}`,
      off.signal,
    );
    hero.place(at(HERE), 0);
    face(hero, at(NEAR));
    const feet = hero.pos.clone(),
      flank = SIDE.clone().applyAxisAngle(new T.Vector3(0, 1, 0), her.yaw).normalize(),
      a = new T.Vector3(),
      b = new T.Vector3(),
      up = new T.Vector3(),
      /** A place on their side, metres up and along. */
      side = (o: T.Vector3, high: number, on = 0) => o.copy(hero.pos).addScaledVector(flank, 0.15).add(up.set(-flank.z * on, high, flank.x * on));
    let done = 0,
      tug = 0;
    s.every((dt, t) => {
      const { strokes } = chemistry(game);
      tug *= Math.exp(-dt * 7);
      hero.pos.copy(feet).addScaledVector(a.subVectors(her.pos, feet).setY(0).normalize(), 0.07 * tug);
      // What hangs out of them, until it has been taken up.
      if (done < 2)
        for (let i = 0; i < 5; i++) {
          side(a, 0.56 - i * 0.11, 0.05 * Math.sin(t * 1.7 + i));
          side(b, 0.56 - (i + 1) * 0.11, 0.05 * Math.sin(t * 1.7 + i + 1));
          strokes.line(a, b, 0.045, 'thread', 0, GOLD, done ? 0.6 : 0.95, 0.15);
        }
      for (let i = 0; i < done; i++)
        for (const k of [-1, 1]) {
          side(a, 0.4 + i * 0.15, -0.06 * k);
          side(b, 0.51 + i * 0.15, 0.06 * k);
          strokes.line(a, b, 0.07, 'thread', 0, DARK, 0.6, 0);
          strokes.line(a, b, 0.04, 'thread', 0, GOLD, 1, 0.35);
        }
    });
    await s.shot(at(TWO), at(new T.Vector3(-0.35, 0.95, 0.7)), { fov: 40, drift: at(NEAR).sub(at(TWO)).multiplyScalar(0.02) });
    await s.say(her, [line('You’re coming undone down one side. Hold still. This won’t take a minute.', 'think')]);
    her.play('sew');
    screen.classList.add('is-sewn');
    void s.shot(at(NEAR), at(new T.Vector3(-0.5, 0.88, 0.8)), { fov: 40, over: 0.9, drift: new T.Vector3(0, 0.02, 0) });
    await s.wait(PULL);
    for (let n = 0; n < 2; n++) {
      for (let i = 0; i < PULLS; i++) {
        s.sound('mend-start', hero.pos, { gain: 0.55, pitch: 0.95 + 0.07 * i + 0.12 * n });
        tug = 1;
        await s.wait(PULL);
      }
      done = n + 1;
      tug = 1.6;
      sewUp(game);
      await s.wait(n ? 0.5 : PULL - 0.1);
    }
    s.sound('snap', hero.pos, { gain: 0.35, pitch: 1.7 });
    her.play('nod');
    await s.wait(0.5);
    screen.classList.remove('is-sewn');
    await s.shot(at(TWO), at(new T.Vector3(-0.35, 0.95, 0.7)), { fov: 40, over: 0.8 });
    await s.say(her, [line('There. Two good stitches. You’ll take more of a knock now. I could do you with my eyes shut.', 'nod')]);
  });
  if (whole && !game.signal.aborted) game.ui.got?.({ kind: 'patch', name: 'Two Stitches of Health', line: `Mother Oakum has sewn you up. You are ${hero.hpMax} stitches strong, for good.` });
  return whole;
}
