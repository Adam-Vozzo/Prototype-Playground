/** Bells, for whoever can't hear them or has turned them down: a small bell at the edge of the screen on the side it is ringing. */
import { Bell } from 'lucide';
import * as T from 'three';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import type { Entity, Game } from '../game/types';
import { nameOf } from './parts';
import { ringsShown } from './prefs';

/** Further off than this it is only part of the air, m. */
const REACH = 42;
const STAY = 2.4;

export function makeRinging(host: HTMLElement, game: Game) {
  const el = h('div', { class: 'ul-rings', 'aria-hidden': 'true' });
  host.append(el);
  interface Ring {
    at: T.Vector3;
    from: Entity | null;
    left: number;
    el: HTMLElement;
  }
  const rings: Ring[] = [],
    side = new T.Vector3(),
    ahead = new T.Vector3();
  const off = game.bus.on('bell', ({ at, source }) => {
    // your own is in your hand
    if (source === game.player || !ringsShown(game.save.settings) || at.distanceTo(game.player.pos) > REACH) return;
    let r = rings.find((q) => (source ? q.from === source : q.at.distanceToSquared(at) < 4));
    if (!r) {
      if (rings.length > 3) rings.shift()!.el.remove();
      const card = source?.scan?.();
      const who = card && game.save.log[card.id] ? card.title : source && source.tags.has('creature') ? 'Something' : source ? nameOf(source.kind) : 'Bell';
      r = { at: at.clone(), from: source, left: 0, el: h('div', { class: 'ul-ring' }, icon(Bell, 20) as unknown as Node, h('span', {}, who)) };
      rings.push(r);
      el.append(r.el);
    }
    r.at.copy(at);
    r.left = STAY;
    // struck again: the swing starts over
    r.el.classList.remove('is-struck');
    void r.el.offsetWidth;
    r.el.classList.add('is-struck');
  });
  return {
    update(dt: number) {
      if (!rings.length) return;
      const cam = game.camera,
        w = el.clientWidth,
        t = el.clientHeight;
      cam.getWorldDirection(ahead).setY(0).normalize();
      for (let i = rings.length; i--; ) {
        const r = rings[i];
        r.left -= dt;
        r.el.classList.toggle('is-out', r.left < 0.3);
        if (r.left <= 0) {
          r.el.remove();
          rings.splice(i, 1);
          continue;
        }
        side.copy(r.at).sub(cam.position).setY(0).normalize();
        const front = side.dot(ahead),
          // right of straight ahead is positive
          right = side.x * -ahead.z + side.z * ahead.x,
          a = Math.atan2(right, front);
        // round an oval just inside the edge: ahead is the top, behind you the bottom
        const x = w / 2 + Math.sin(a) * (w / 2 - 74),
          y = t / 2 - Math.cos(a) * (t / 2 - 64);
        r.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)`;
      }
    },
    dispose() {
      off();
      el.remove();
    },
  };
}
