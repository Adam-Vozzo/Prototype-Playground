// STUB(foundation): replace this file
// Owner: player (assignment 9). The player's body, moves, glow, reserve, eating, dying.
// The stub is the walking skeleton's box: 12 x 6 px, walks at 40 px/s, jumps (apex about
// 14 px), falls, collides with solid tiles and lands on grates from above. Two half-steps of
// 1/120 s per tick. (wx, wy) is the box centre. Node-safe.
import { DT, P, WHO, type DrawEnv, type Input, type Player, type PlayerView, type SimEnv, type WorldGrid } from '../contracts';

const HW = 6, HH = 3;                 // half width, half height
const WALK = 40, GRAV = 420, JUMP = 108;

export function createPlayer(): Player {
  const view: PlayerView = {
    id: 0, wx: 0, wy: 0, glow: 0.5, reserve: 0.8,
    alive: true, inWater: false, sneaking: false, still: true, sheltered: false, curled: false,
  };
  let vx = 0, vy = 0, ground = false;

  const blocked = (w: WorldGrid, x0: number, y0: number, x1: number, y1: number) => {
    for (let y = Math.floor(y0); y <= Math.floor(y1); y++)
      for (let x = Math.floor(x0); x <= Math.floor(x1); x++)
        if (w.solidAt(x, y, WHO.PLAYER)) return true;
    return false;
  };
  const grateUnder = (w: WorldGrid, x0: number, x1: number, y: number) => {
    for (let x = Math.floor(x0); x <= Math.floor(x1); x++) if (w.tile(Math.floor(x / 5), Math.floor(y / 5)) === 5) return true;
    return false;
  };

  const half = (input: Input, w: WorldGrid, dt: number, jumpNow: boolean) => {
    vx = input.moveX * WALK * (input.sneak ? 0.5 : 1);
    if (jumpNow && ground) { vy = -JUMP; ground = false; }
    vy = Math.min(vy + GRAV * dt, 240);
    // x
    const nx = view.wx + vx * dt;
    if (!blocked(w, nx - HW, view.wy - HH, nx + HW - 0.001, view.wy + HH - 0.001)) view.wx = nx;
    else vx = 0;
    // y
    const ny = view.wy + vy * dt;
    const feetOld = view.wy + HH, feetNew = ny + HH;
    const dropping = input.moveY > 0.5 && input.jump;
    let land = blocked(w, view.wx - HW, ny - HH, view.wx + HW - 0.001, ny + HH - 0.001);
    if (!land && vy > 0 && !dropping && Math.floor(feetNew / 5) > Math.floor((feetOld - 0.001) / 5)
      && grateUnder(w, view.wx - HW, view.wx + HW - 0.001, feetNew)) land = true;
    if (land) {
      if (vy > 0) { ground = true; view.wy = Math.floor(feetNew / 5) * 5 - HH; }
      vy = 0;
    } else {
      view.wy = ny;
      ground = false;
    }
  };

  return {
    view,
    place(wx, wy) { view.wx = wx; view.wy = wy; vx = 0; vy = 0; ground = false; },
    wake(wx, wy, reserve) { view.wx = wx; view.wy = wy; vx = 0; vy = 0; ground = false; view.reserve = reserve; view.alive = true; view.curled = true; },
    update(input: Input, env: SimEnv) {
      half(input, env.world, DT / 2, input.jumpPressed);
      half(input, env.world, DT / 2, false);
      view.still = vx === 0 && ground;
      view.sneaking = input.sneak;
      if (input.glowUp) view.glow = Math.min(1, view.glow + DT * 0.5);
      if (input.glowDown) view.glow = Math.max(0, view.glow - DT * 0.5);
    },
    animate(env: DrawEnv) { void env; },
    draw(env: DrawEnv) {
      const x0 = Math.round(view.wx - HW), y0 = Math.round(view.wy - HH);
      for (let y = 0; y < HH * 2; y++) for (let x = 0; x < HW * 2; x++) {
        const edge = y === 0 || x === 0 || x === HW * 2 - 1 || y === HH * 2 - 1;
        env.layer.put(x0 + x, y0 + y, edge ? P.B1 : P.B3);
      }
      env.layer.glow(x0 + HW + 3, y0 + HH * 2 - 1, P.O1, 255);   // the sac, under the chin
      env.lamps.heroOn = true;
      env.lamps.heroX = view.wx; env.lamps.heroY = view.wy;
      env.lamps.heroRadius = 16 + 40 * view.glow;
      env.lamps.heroGain = 3;
    },
  };
}
