import { Vector3 } from 'three';
import type { PerspectiveCamera, Vector2 } from 'three';
import type { Game, Particle } from './game';

/** Show the unobstructed flight arc. Only an actual throw makes contact. */
export class Guide {
  private c: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private v = new Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d')!;
  }

  resize(w: number, h: number, ratio: number) {
    this.width = w;
    this.height = h;
    this.c.canvas.width = w * ratio;
    this.c.canvas.height = h * ratio;
    this.c.scale(ratio, ratio);
  }

  private project(p: Vector3, camera: PerspectiveCamera) {
    const n = this.v.copy(p).project(camera);
    return [(1 + n.x) * this.width / 2, (1 - n.y) * this.height / 2];
  }

  private marker(x: number, y: number, size: number, grab: boolean) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.lineWidth = 1.3;
    c.strokeStyle = '#fff3dd';
    c.shadowBlur = 3;
    c.shadowColor = '#0c0503';
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.moveTo(size + 4, 0);
      c.lineTo(size - 1, 0);
      c.moveTo(size * 0.98, size * 0.2);
      c.arc(0, 0, size, 0.2, Math.PI / 2 - 0.2);
    }
    c.stroke();
    c.fillStyle = grab ? '#fff7ea' : '#ff994b';
    c.beginPath();
    c.arc(0, 0, 2.4, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  draw(camera: PerspectiveCamera, game: Game, aim: Vector3, yaw: number,
       grip: Particle | undefined, time: number, still: boolean, held: boolean, hide: boolean,
       touched: boolean, pointer?: Vector2) {
    const c = this.c;
    c.clearRect(0, 0, this.width, this.height);
    if (grip) {
      const [x, y] = this.project(grip.pos, camera);
      this.marker(x, y, 7, true);
      if (game.tearProgress > 0) {
        c.save();
        c.beginPath();
        c.arc(x, y, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.tearProgress);
        c.strokeStyle = game.tearProgress > 0.76 ? '#fff9cd' : '#ff9661';
        c.lineWidth = 2.5;
        c.shadowBlur = 4;
        c.shadowColor = '#180b05';
        c.lineCap = 'round';
        c.stroke();
        c.restore();
      }
      return;
    }
    if (hide || !game.ready) return;
    const scale = Math.min(1.3, Math.max(0.75, this.width / 1380));
    let [x, y] = this.project(game.trajectory(aim.x, aim.z, yaw, 0), camera);
    const interval = 13 * scale;
    let dot = still ? 0 : (time * 1.4 % 1) * interval;
    let path = 0;
    c.save();
    c.fillStyle = '#fff3da';
    c.shadowBlur = 3;
    c.shadowColor = '#240a05';
    for (let i = 1; i <= 54; ++i) {
      const p = game.trajectory(aim.x, aim.z, yaw, i / 54);
      const [nx, ny] = this.project(p, camera);
      const dx = nx - x, dy = ny - y, d = Math.hypot(dx, dy);
      for (; dot < d; dot += interval) {
        const opacity = Math.min(1, Math.max(0, (path + dot - 76 * scale) / (71 * scale)));
        c.globalAlpha = opacity * (held ? 1 : touched ? 0.79 : 0.54);
        c.beginPath();
        c.arc(x + dx * dot / d, y + dy * dot / d, (held ? 2.1 : 1.55) * scale, 0, Math.PI * 2);
        c.fill();
      }
      dot -= d;
      path += d;
      x = nx; y = ny;
    }
    c.restore();
    // Beyond the rim the arc stops at the last reachable point, while
    // the pointer remains free to move across the entire canvas.
    if (pointer) {
      x = (pointer.x + 1) * this.width / 2;
      y = (1 - pointer.y) * this.height / 2;
    }
    this.marker(x, y, (held ? 8 : 11) * scale, false);
  }
}
