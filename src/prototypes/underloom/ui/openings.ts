/** When a way opens, show what moved. The hero keeps their feet and the ordinary camera keeps running. */
import * as T from 'three';
import { h } from '../../../lib/dom';
import type { Game } from '../game/types';
import { actions } from '../game/input';
import { knownOf, type Opening } from './known';
import { ink, pen } from './pix';
import { still } from './still';

/** The little woven pictures on a notice. */
function picture(which: Opening['picture']) {
  const p = pen(52, 32), { box, line, disc } = p, { brass, brass3, bone, cloth, iron, iron3, rust2, thread } = ink;
  const blue = '#609aa4', light = '#a5d2c8';
  box(0, 0, 52, 32, cloth);
  for (let x = 0; x < 52; x += 2) for (let y = 0; y < 32; y += 2) p.dot(x + (y / 2) % 2, y, ink.cloth3);
  if (which === 'shuttle') {
    line(0, 4, 51, 4, brass3);
    for (const x of [15, 36]) {
      disc(x, 5, 3, brass);
      disc(x, 5, 2, thread);
      line(x, 6, 26, 29, brass3);
    }
    box(13, 12, 26, 12, rust2);
    box(12, 11, 28, 2, brass3);
    for (let x = 15; x < 38; x += 6) box(x, 14, 4, 5, bone);
    for (let i = 0; i < 9; i++) box(3 + i * 2, 18 + i, 46 - i * 4, 1, i < 2 ? brass3 : brass);
    box(15, 22, 22, 1, thread);
  } else if (which === 'gate') {
    for (const x of [10, 37]) box(x, 4, 5, 26, brass);
    for (let y = 2; y < 13; y += 4) box(9, y, 34, 3, brass3);
    box(7, 29, 38, 2, brass3);
    line(17, 27, 35, 16, thread, 2);
    line(35, 16, 35, 22, thread, 2);
    line(35, 16, 29, 16, thread, 2);
  } else if (which === 'ladder') {
    for (const x of [17, 34]) line(x, 31, x + 3, 0, brass, 2);
    for (let i = 0; i < 6; i++) box(18 + Math.round(i / 2), 27 - 5 * i, 17, 2, brass3);
  } else if (which === 'basket') {
    for (const x of [10, 41]) line(x, 14, 26, 0, brass3, 2);
    box(16, 10, 13, 4, bone);
    box(27, 8, 6, 6, thread);
    for (let y = 0; y < 6; y++) box(8 + y, 14 + y * 2, 36 - y * 2, 2, y % 2 ? brass : brass3);
    box(12, 26, 28, 2, brass3);
  } else if (which === 'hoist') {
    for (const x of [11, 39]) box(x, 0, 2, 32, brass);
    for (const x of [15, 35]) line(x, 12, 25, 5, brass3, 2);
    box(25, 0, 2, 7, brass3);
    for (let x = 15; x <= 35; x += 4) box(x, 13, 2, 14, brass);
    for (const y of [12, 25]) box(13, y, 26, 2, brass3);
    line(15, 23, 35, 15, thread);
    line(15, 15, 35, 23, thread);
  } else if (which === 'pumps') {
    for (const x of [6, 39]) {
      box(x, 8, 7, 24, iron3);
      box(x + 1, 8, 2, 24, brass3);
      for (const y of [9, 23]) box(x - 2, y, 11, 3, brass);
    }
    box(10, 11, 31, 5, iron3);
    disc(26, 14, 11, brass);
    disc(26, 14, 9, brass3);
    disc(26, 14, 7, iron);
    disc(26, 14, 5, blue);
    line(26, 14, 29, 10, bone, 2);
  } else {
    for (let y = 4; y < 31; y += 6) for (let x = (y % 4) * 4; x < 52; x += 17) box(x, y, 15, 5, iron3);
    for (let y = 12; y < 32; y++) {
      const w = Math.round(13 + 3 * Math.sin(y * 0.8));
      box(0, y, w, 1, blue);
      box(52 - w, y, w, 1, blue);
    }
    disc(26, 19, 10, brass);
    disc(26, 19, 9, iron);
    for (let x = 20; x <= 32; x += 4) box(x, 13, 2, 12, brass3);
    for (const x of [4, 40]) box(x, 20, 8, 1, light);
    box(18, 8, 16, 2, thread);
    box(21, 3, 10, 5, brass3);
    box(21, 6, 10, 2, rust2);
  }
  return p.canvas;
}

export function makeOpenings(host: HTMLElement, game: Game) {
  const box = h('div', { class: 'ul-got ul-opening', role: 'status' });
  host.append(box);
  const point = new T.Vector3(), turn = new T.Quaternion(), matrix = new T.Matrix4();
  let now: Opening | undefined, age = 0, looking = false, began = 0;
  function close() {
    box.classList.remove('is-in');
    now = undefined;
    looking = false;
  }
  function skip() {
    if (now) now.shown = true;
    close();
  }
  // Observe the press, including unbound keys. The player's action still gets it.
  for (const event of ['keydown', 'pointerdown']) addEventListener(event, () => {
    if (now) skip();
  }, { capture: true, signal: game.signal });
  return {
    get up() { return !!now; },
    update(dt: number, hold: boolean) {
      const changes = knownOf(game).changes;
      if (now && changes?.[now.id] !== now) close();
      const next = now ?? (changes && Object.values(changes).find((c) => !c.shown));
      if (!next) return;
      const { player: p, input, camera } = game;
      if (now && (input.look.x || input.look.y || actions.some((a) => input.pressed(a)))) return skip();
      if (hold || p.attack || p.aiming || p.lock || p.seizedBy || p.learning || p.lens ||
          game.things.all.some((e) => !e.gone && !e.asleep && e.target === p && (e.menace ?? 0) > 0.25)) {
        return now ? skip() : close();
      }
      if (now) {
        age += dt;
        if (age >= 3.6) skip();
        return;
      }
      if (!p.grounded || input.look.x || input.look.y) return;
      now = next;
      age = 0;
      began = performance.now();
      const target = next.focus ?? next.at;
      looking = !!target && !still.matches && point.set(...target).distanceTo(camera.position) < 32 && game.solids.sight(camera.position, point);
      box.replaceChildren(...(looking ? [] : [picture(next.picture)]), h('p', { class: 'ul-got-line' }, next.line));
      box.classList.add('is-in');
    },
    view(camera: T.PerspectiveCamera) {
      if (!looking) return;
      // Wall time as well as game time: even in slow motion the mouse gets the view back.
      if (age >= 1.65 || performance.now() - began >= 1800) {
        looking = false;
        return;
      }
      const weight = T.MathUtils.smoothstep(age, 0, 0.42) * (1 - T.MathUtils.smoothstep(age, 1.1, 1.65));
      turn.setFromRotationMatrix(matrix.lookAt(camera.position, point, camera.up));
      camera.quaternion.slerp(turn, weight);
      camera.updateMatrixWorld();
    },
  };
}
