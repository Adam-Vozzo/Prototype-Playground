/** Debug drawing for `cheats.showAi`: paths, targets and a line of text over every head. Costs nothing while off. */
import * as T from 'three';
import type { Game } from '../game/types';
import type { Creature } from './creature';
import type { Society } from './society';

const MAX = 700;
interface Label {
  sprite: T.Sprite;
  ink: CanvasRenderingContext2D;
  map: T.CanvasTexture;
  text: string;
}
const tint = { path: [0.5, 0.88, 0.81], prey: [0.95, 0.3, 0.2], ghost: [0.9, 0.86, 0.75] } as const;

export class Overlay {
  private lines: T.LineSegments | null = null;
  private pos = new Float32Array(MAX * 6);
  private col = new Float32Array(MAX * 6);
  private n = 0;
  private labels = new Map<number, Label>();
  private wait = 0;

  update(game: Game, society: Society) {
    if (!game.cheats.showAi) {
      if (this.lines || this.labels.size) this.clear();
      return;
    }
    if (!this.lines) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(this.pos, 3));
      g.setAttribute('color', new T.BufferAttribute(this.col, 3));
      this.lines = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true }));
      this.lines.frustumCulled = false;
      this.lines.renderOrder = 20;
      game.scene.add(this.lines);
    }
    this.n = 0;
    const live = new Set<number>(),
      write = --this.wait <= 0;
    if (write) this.wait = 12;
    for (const c of society.creatures) {
      live.add(c.id);
      const top = c.pos.y + c.height;
      let from = c.pos;
      for (const p of c.route()) {
        this.line(from.x, from.y + 0.15, from.z, p.x, p.y + 0.15, p.z, tint.path);
        from = p;
      }
      for (const g of c.senses.ghosts.values())
        if (c.target === g.who) this.line(c.pos.x, top, c.pos.z, g.pos.x, g.pos.y + g.who.height * 0.5, g.pos.z, g.visible ? tint.prey : tint.ghost);
      this.label(game, c, write);
    }
    for (const [id, l] of this.labels) if (!live.has(id)) this.drop(id, l);
    const g = this.lines.geometry;
    g.setDrawRange(0, this.n * 2);
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  }
  private line(ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: readonly number[]) {
    if (this.n >= MAX) return;
    const i = this.n++ * 6;
    this.pos.set([ax, ay, az, bx, by, bz], i);
    this.col.set([c[0], c[1], c[2], c[0], c[1], c[2]], i);
  }
  private label(game: Game, c: Creature, write: boolean) {
    let l = this.labels.get(c.id);
    if (!l) {
      const el = document.createElement('canvas');
      el.width = 384;
      el.height = 64;
      const map = new T.CanvasTexture(el);
      map.colorSpace = T.SRGBColorSpace;
      const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, transparent: true }));
      sprite.scale.set(3.6, 0.6, 1);
      sprite.renderOrder = 21;
      game.scene.add(sprite);
      this.labels.set(c.id, (l = { sprite, map, ink: el.getContext('2d')!, text: '' }));
    }
    l.sprite.position.set(c.pos.x, c.pos.y + c.height + 0.55, c.pos.z);
    if (!write) return;
    const { hunger, fear } = c.needs;
    const text = `${c.name}|${c.doing} · ${c.act}  h${(hunger * 10) | 0} f${(fear * 10) | 0} ${Math.ceil(c.hp)}/${c.hpMax}`;
    if (text === l.text) return;
    l.text = text;
    const { ink } = l,
      [name, rest] = text.split('|');
    ink.clearRect(0, 0, 384, 64);
    ink.fillStyle = 'rgba(20,16,22,.72)';
    ink.fillRect(0, 0, 384, 64);
    ink.textAlign = 'center';
    ink.fillStyle = '#e9b44c';
    ink.font = '600 24px sans-serif';
    ink.fillText(name, 192, 26, 376);
    ink.fillStyle = '#e6dcc0';
    ink.font = '20px sans-serif';
    ink.fillText(rest, 192, 53, 376);
    l.map.needsUpdate = true;
  }
  private drop(id: number, l: Label) {
    l.sprite.removeFromParent();
    l.sprite.material.dispose();
    l.map.dispose();
    this.labels.delete(id);
  }
  clear() {
    for (const [id, l] of this.labels) this.drop(id, l);
    if (!this.lines) return;
    this.lines.removeFromParent();
    this.lines.geometry.dispose();
    (this.lines.material as T.Material).dispose();
    this.lines = null;
  }
}
