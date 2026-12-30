import { centre, elevation } from './court.ts';
import type { Effect, Point } from './fight';

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

// Keep a small still area at the centre for aiming. Outside it the camera
// moves with the player, including at the outer edge of the terrace.
function track(delta: number, room: number) {
  return Math.sign(delta) * Math.max(0, Math.abs(delta) - room);
}

// Interpolate the two camera framings, including height, rather than tracing
// the intervening stairs. The Blink cue ages on simulation time, so a pause
// freezes the pan and a retry cannot inherit it. Walking has no follow lag.
export function frameCourt(player: Point, w: number, h: number, focus: number, blink?: Effect) {
  const x = track(player.x - centre.x, .035 * w);
  const y = track(player.y - centre.y, .04 * h);
  const rise = elevation(player);
  if (blink?.from && blink.age < .14) {
    // Hold for 20 ms, then ease to the moving player over 120 ms. Finish
    // before the existing 160 ms right-click grace period expires.
    const u = Math.max(0, (blink.age - .02) / .12);
    const lag = 1 - u * u * (3 - 2 * u);
    const dx = track(blink.from.x - centre.x, .035 * w) - x;
    const dy = track(blink.from.y - centre.y, .04 * h) - y;
    return {
      x: centre.x + (x + dx * lag) * focus,
      y: centre.y + (y + dy * lag) * focus,
      rise: (rise + (elevation(blink.from) - rise) * lag) * focus,
    };
  }
  return { x: centre.x + x * focus, y: centre.y + y * focus, rise: rise * focus };
}

export class Camera {
  width = 1;
  height = 1;
  scale = 1;
  left = 0;
  top = 0;
  private zoom = 1;
  private previousSetting = 1;

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  scroll(delta: number) {
    this.zoom = clamp(this.zoom * Math.exp(-delta * 0.0018), 0.32, 1.25);
  }

  follow(player: Point, setting: number, blink?: Effect) {
    if (setting !== this.previousSetting) this.zoom = this.previousSetting = setting;
    const { width: w, height: h } = this;
    const wide = Math.min(w / 3260, h / 3680);
    // Leave enough vertical room to see a rival raise a weapon on approach.
    const normal = Math.min(w / 1792, h / 1640);
    this.scale = Math.max(wide, normal * this.zoom);
    const width = w / this.scale, height = h / this.scale;
    // At normal zoom frame the fighter just above centre to leave room for
    // the controls. Zooming out gradually returns to the whole island.
    const follow = clamp((this.scale - wide) / (normal - wide), 0, 1);
    const { x, y } = frameCourt(player, width, height, follow, blink);
    this.left = x - width / 2;
    this.top = y - (0.45 + 0.03 * follow) * height;
  }

  screen(p: Point) {
    return { x: (p.x - this.left) * this.scale, y: (p.y - this.top) * this.scale };
  }

  world(px: number, py: number) {
    return { x: this.left + px / this.scale, y: this.top + py / this.scale };
  }
}
