import { grove, at } from './grove';
import { character, pinkFriend } from './block';
import { type Progress, storyFriends } from './progress';
import { Camera, hiddenAt, random, surface } from './stack';
import { building, tree } from './scenery';
import { landscape, type Prop } from './setting';
import { star, weather } from './sky';
import { oval } from './sprites';
import { Valley } from './valley';
import { zones } from './zones';

// Block lettering with a stepped bevel and a sprout growing out of the i.
export function wordmark() {
  const type = {
    S: [126,255,231,224,254,127,7,231,255,126],
    L: [224,224,224,224,224,224,224,224,255,255],
    I: [224,224,224,224,224,224,224,224,224,224],
    N: [231,231,247,247,255,255,239,239,231,231],
    G: [126,255,231,224,239,239,231,231,255,126],
    K: [231,231,238,252,248,252,238,231,231,231],
  };
  const ctx = surface(132, 36);
  const box = (x: number, y: number, w: number, h: number, ink: string) => {
    ctx.fillStyle = ink;
    ctx.fillRect(x, y, w, h);
  };
  const letters = ['S', 'L', 'I', 'N', 'G', 'K', 'I', 'N'] as const;
  let start = 4;
  for (const letter of letters) {
    const glyph = type[letter];
    for (let d = 4; d >= 0; d--) {
      for (const [y, row] of glyph.entries()) for (let x = 0; x < 8; x++) {
        if (row & 128 >> x) box(start + x * 2, 10 + y * 2 + d, 2, 2,
          d > 2 ? '#434343' : d ? '#888' : y > 7 ? '#e5e5e5' : '#fff');
      }
    }
    start += letter === 'I' ? 8 : 18;
  }
  box(42, 6, 2, 4, '#81c600');
  box(44, 4, 4, 4, '#baff29');
  box(46, 2, 6, 4, '#baff29');
  box(50, 2, 2, 2, '#fff');
  box(38, 6, 4, 2, '#81c600');
  box(34, 4, 6, 3, '#baff29');
  box(34, 4, 2, 1, '#fff');
  ctx.canvas.setAttribute('aria-hidden', 'true');
  return ctx.canvas;
}

// A close-up of the playable courtyard. Bring the chosen zone's planter
// and landmark to the two sides of the gate, leaving the path clear.
export function courtyard(state: Progress) {
  const garden = grove(state.book);
  const w = 352, h = 202;
  const ground = surface(w, h), ctx = surface(w, h);
  const cam = new Camera();
  cam.c = cam.s = Math.SQRT1_2;
  cam.tilt = .4;
  cam.lift = Math.sqrt(1 - cam.tilt ** 2);
  cam.scale = 20;
  cam.cx = w / 2;
  cam.cy = 120;
  const depth = new Float32Array(w * h), live = new Float32Array(w * h);
  const hidden = (x: number, y: number, height: number) => hiddenAt(depth, w, x, y, height);
  new Valley(garden.course, garden.land, true).draw(ground, cam, depth);
  // Let the outer paths and far shore fall away into the night sky.
  const shade = ground.createRadialGradient(176, 136, 36, 176, 136, 176);
  shade.addColorStop(0, '#0000');
  shade.addColorStop(.7, '#0006');
  shade.addColorStop(1, '#000');
  ground.fillStyle = shade;
  ground.fillRect(0, 0, w, h);
  const horizon = ground.createLinearGradient(0, 0, 0, h);
  for (const [y, ink] of [[0, '#000'], [.32, '#000'], [.59, '#0002'], [.8, '#0000'], [1, '#000']] as const)
    horizon.addColorStop(y, ink);
  ground.fillStyle = horizon;
  ground.fillRect(0, 0, w, h);
  const hero = character(), friend = pinkFriend();
  const rng = random(92), stars = Array.from({ length: 64 }, () => [rng() * w, rng() * 96, 6.28 * rng()]);
  const feet = garden.course.stops[0];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const plinths = garden.plots.map(({ tree }) => garden.props.find(prop => prop.p.x === tree.x && prop.p.z === tree.z)!);
  const center = garden.props.filter(({ p }) => Math.hypot(p.x, p.z) <= 5.2);
  let world: ReturnType<typeof landscape>, zone = -1, friends = 0;
  function select(index: number) {
    if (index === zone) return;
    zone = index;
    friends = storyFriends(state.book, zone);
    const props: Prop[] = [...center];
    const add = (u: number, v: number, model: Prop['model'], shadow: number, yaw = 0, mill = false) =>
      props.push({ model, p: at(u, v), shadow, yaw, solid: false, mill });
    add(-4.95, .5, building(zone), 1.5, 1.2, zone === 0);
    add(4.68, 2.05, plinths[zone].model, 1.1, .14);
    for (const [u, v, size] of [[-7.15, 2.8, 1], [-2.95, -2.2, 0], [3.2, -2.45, 2], [5.67, -1.6, 0], [7.1, 3.45, 1]])
      add(u, v, tree(zone, size), .78);
    world = landscape(garden.land, props);
    draw(motion.matches ? 0 : performance.now() / 1000);
  }
  function draw(t: number) {
    ctx.drawImage(ground.canvas, 0, 0);
    const tint = zones[zone].tint;
    for (const [i, [x, y, phase]] of stars.entries()) {
      const light = Math.sin(phase + t * 1.3);
      star(ctx, x, y, i % 13 || light < .2 ? 0 : 2, light < 0 ? '#555' : i % 5 ? '#bbb' : tint);
    }
    live.fill(-Infinity);
    world.draw(ctx, cam, feet, t, hidden, live, false, motion.matches);
    if (!motion.matches) weather(ctx, zone, t);
    for (let i = 0; i < friends; i++) {
      const x = w / 2 + (i % 2 ? 1 : -1) * (i < 2 ? 33 : 60), y = 170 - Math.floor(i / 2) * 8;
      oval(ctx, x, y, 8, 3, '#000');
      friend(ctx, cam, x, y, t + i * 1.28, 1.25, i % 2 ? .85 : 1.65, false, undefined, motion.matches ? 0 : .8);
    }
    const p = cam.point(feet);
    oval(ctx, p.x, p.y, 18, 6, '#000');
    hero(ctx, cam, p.x, p.y, t, .035 * Math.sin(t * 3.7), false, undefined, .36, state.model);
  }
  let last = 0, still = false;
  function frame(now: number) {
    if (!ctx.canvas.closest('dialog[open]')) return;
    if (motion.matches !== still || (!still && now - last >= 1000 / 30)) {
      last = now;
      still = motion.matches;
      draw(still ? 0 : now / 1000);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  ctx.canvas.setAttribute('aria-hidden', 'true');
  return { canvas: ctx.canvas, select };
}
