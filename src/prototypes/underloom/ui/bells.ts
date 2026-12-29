import { BellRing } from 'lucide';
import * as T from 'three';
import { icon } from '../../../lib/icon';
import { focusOf } from '../game/registry';
import type { Entity, Game } from '../game/types';
import { hasNews } from '../story/news';
import type { Glass } from './glass';
import { hereOf } from './known';
import { ink } from './pix';

export const bell = () => icon(BellRing, 18, 'ul-news');

/** Draw the very same bell on the two pixel canvases. Dark piping keeps it legible against the sky. */
let outline: Path2D | undefined;
export function drawBell(c: CanvasRenderingContext2D, x: number, foot: number, size: number) {
  outline ??= new Path2D([...bell().querySelectorAll('path')].map((p) => p.getAttribute('d')).join(' '));
  c.save();
  c.translate(Math.round(x - size / 2), Math.round(foot - size));
  c.scale(size / 24, size / 24);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = ink.void;
  c.lineWidth = 6;
  c.stroke(outline);
  c.strokeStyle = '#ffdc87';
  c.lineWidth = 3;
  c.stroke(outline);
  c.restore();
}

export function makeBells(game: Game, glass: Glass) {
  const waiting = new Set<Entity>(), head = new T.Vector3();
  let left = 0;
  return {
    waiting,
    update(dt: number, busy: boolean) {
      if (busy) {
        left = 0;
        return;
      }
      if ((left -= dt) > 0) return;
      left = 0.25;
      waiting.clear();
      const room = hereOf(game);
      if (!room) return;
      for (const e of game.things.tagged('npc')) {
        if (!e.asleep && e.interact && e.pos.distanceToSquared(game.player.pos) < 45 ** 2 && hasNews(game, e.kind, room)) waiting.add(e);
      }
    },
    draw(using: Entity | null) {
      const cam = game.camera;
      for (const e of waiting) {
        if (e === using || e.gone || e.asleep || !e.interact) continue;
        focusOf(e, head);
        head.y = Math.max(head.y + (e.face ?? 0.3), e.pos.y + e.height);
        const s = glass.project(head, cam);
        if (!s.seen || !game.solids.sight(cam.position, head)) continue;
        drawBell(glass.pen().c, s.x, s.y - 4, Math.max(14, Math.round(glass.h / 26)));
      }
    },
  };
}
