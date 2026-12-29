import { BellRing } from 'lucide';
import * as T from 'three';
import { icon } from '../../../lib/icon';
import type { Loom } from '../game/game';
import { focusOf } from '../game/registry';
import type { Entity } from '../game/types';
import { Skin } from '../look/materials';
import { dress } from '../sim/goods/base';
import { shape, type Finish } from '../sim/goods/carve';
import { hasNews } from '../story/news';
import { hereOf } from './known';
import { ink } from './pix';
import { still } from './still';

export const bell = () => icon(BellRing, 18, 'ul-news');

/** The map uses the same sign as the Logbook. */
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

/** A little version of the cast bells in the world. The pivot is the top of the thread. */
function handbell() {
  const skin = new Skin();
  skin.uniforms.uLift.value = 1.85;
  const node = dress(shape('news-bell', (c) => {
    const brass: Finish = { tile: 'brass', tint: 0xffbd4b },
      edge: Finish = { tile: 'brass', tint: 0xffedaa },
      thread: Finish = { tile: 'iron', tint: 0xed7440 };
    c.bar([0, 0, 0], [0, -0.52, 0], 0.031, thread, 5);
    c.wire([[-0.1, -0.64, 0], [-0.08, -0.46, 0], [0.08, -0.46, 0], [0.1, -0.64, 0]], 0.045, edge, 6);
    c.lathe(0, -1.48, 0, [
      [0, 0.47, brass, 0.55], [0.07, 0.51, edge], [0.15, 0.4, brass],
      [0.25, 0.35], [0.59, 0.3], [0.74, 0.25, edge], [0.84, 0.12],
    ], 12, brass, { caps: false });
    c.disc(0, -0.64, 0, 0.12, 12, edge);
    c.disc(0, -1.39, 0, 0.43, 12, { tile: 'iron', tint: 0x532710 }, true);
    c.lathe(0, -1.66, 0, [[0, 0.04], [0.08, 0.13], [0.17, 0.11], [0.32, 0.045]], 8, edge);
  }), skin);
  return { node, skin };
}

export function makeBells(game: Loom) {
  const waiting = new Set<Entity>(), head = new T.Vector3();
  const made = new Map<Entity, ReturnType<typeof handbell>>();
  function remove(e: Entity) {
    const b = made.get(e)!;
    b.node.removeFromParent();
    b.skin.dispose();
    made.delete(e);
  }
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
      if (room) for (const e of game.things.tagged('npc')) {
        if (!e.asleep && e.interact && e.pos.distanceToSquared(game.player.pos) < 45 ** 2 && hasNews(game, e.kind, room)) waiting.add(e);
      }
      for (const e of made.keys()) if (!waiting.has(e)) remove(e);
    },
    view(dt: number, using: Entity | null, hidden: boolean) {
      for (const e of waiting) {
        let b = made.get(e);
        if (hidden || e === using || e.gone || e.asleep || !e.interact) {
          if (b) b.node.visible = false;
          continue;
        }
        if (!b) {
          b = handbell();
          made.set(e, b);
          game.scene.add(b.node);
        }
        focusOf(e, head);
        head.y = Math.max(head.y + (e.face ?? 0.3), e.pos.y + e.height);
        // The Three stand deep under canvas. Tie theirs to the front of the awning.
        if (e.kind === 'threes' && hereOf(game) === 'selvage.town' && (!game.save.events['#treadler'] || game.save.events['#drained'])) {
          head.x -= 2.4;
        }
        const size = T.MathUtils.clamp(head.distanceTo(game.camera.position) * 0.04, 0.22, 0.82);
        b.node.visible = true;
        b.node.position.copy(head).y += 1.97 * size;
        b.node.scale.setScalar(size);
        b.node.rotation.set(0, e.yaw, still.matches ? 0 : 0.14 * Math.sin(game.time * 2.8 + e.id));
        b.skin.light(game.light, head, dt);
      }
    },
    dispose() {
      for (const e of made.keys()) remove(e);
    },
  };
}
