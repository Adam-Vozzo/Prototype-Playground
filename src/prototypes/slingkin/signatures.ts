import { models } from './wardrobe.ts';
import type { Camera } from './stack';
import type { Shot } from './physics';
import type { Point } from './course';

// Each miniature particle has two inks and white highlights. Compile the
// horizontal runs once so these can flip and shrink on the pixel grid.
type Motion = 'float' | 'flutter' | 'tracks' | 'fire' | 'braid' | 'twins' | 'electric' | 'wake' | 'scatter' | 'orbit'
  | 'foxtail' | 'cells' | 'ice' | 'pulse' | 'signal' | 'circuit' | 'beam' | 'claws' | 'vortex' | 'frosting'
  | 'waddle' | 'spores' | 'skip' | 'feathers' | 'petals' | 'seeds' | 'refract' | 'steam' | 'snow'
  | 'ribbon' | 'swing' | 'crescent' | 'drip' | 'pincers' | 'lantern' | 'erupt' | 'harvest'
  | 'blossom' | 'arcade' | 'sunburst';
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
function motif(motion: Motion, second: string, pitch: number, pattern: string) {
  const rows = pattern.split('/');
  const runs: { x: number; y: number; width: number; ink: string }[] = [];
  rows.forEach((row, y) => {
    for (const match of row.matchAll(/a+|b+|w+/g)) {
      runs.push({ x: match.index, y, width: match[0].length, ink: match[0][0] });
    }
  });
  return { motion, second, pitch, width: rows[0].length, height: rows.length, runs };
}

const designs: Record<string, ReturnType<typeof motif>> = {
  Sprout: motif('flutter', '#78e641', 8, '...aaa/.aawaa/aawaa./awbb../bb..../b.....'),
  Mochi: motif('float', '#ff338f', 10, '.aa.aa./awaaaaa/aaaaaaa/.aaaaa./..aba../...b...'),
  Mittens: motif('tracks', '#ffffff', 10, '.a.a./a...a/..a../.aaa./.aba.'),
  Flick: motif('foxtail', '#ffdab5', 8, '...w./..ww./.bwwb/bbba./baa../aa...'),
  Bao: motif('braid', '#c2fb3a', 11, 'aa...b./.aa.bb./..ab..a/...baaa/bbbb...'),
  Honey: motif('cells', '#ff8a15', 8, '.wwaa./aa..aa/a....a/a....a/ba..ab/.bbbb.'),
  Waddle: motif('waddle', '#ffffff', 8, '..a../a.a.a/aabaa/.aba./..b..'),
  Lotl: motif('scatter', '#ffa9e7', 7, '..waa../.w...a./w.w...a/a.....a/a.....b/.a...b./..bbb..'),
  Morel: motif('spores', '#ffb04e', 10, '.aaa./awawa/aaaaa/..w../..b..'),
  Pond: motif('skip', '#32ffab', 10, '.aaab./aawaab/awaaa./aab.../.bbb..'),
  Peep: motif('feathers', '#ffde36', 8, '...bw/..bww/.bbw./.wwb./.wb../a....'),
  Rex: motif('claws', '#4bba85', 9, '..a.a.a/.wa.a.a/.a.aa.b/.a.b.b./b..b...'),
  Draco: motif('orbit', '#ffde35', 8, 'a....b/aa..ab/.awwa./.aaa../..a...'),
  Nimbus: motif('electric', '#ffffff', 9, '..aaa./.waa../.aa.../aaaaa./..wa../.wa.../.a....'),
  Orbit: motif('twins', '#3a89ff', 9, '..w../.www./aaaaa/.aaa./..b..'),
  Chip: motif('circuit', '#66bdff', 7, 'a.a.a/.bbb./abwba/.bbb./a.a.a'),
  Stereo: motif('pulse', '#50efff', 10, '..aaa/..a.b/..a../..a../aaa../awa..'),
  Saucer: motif('beam', '#ba91ff', 9, '..wwa../.a...a./b.....b/.a...a./..aaa..'),
  Hex: motif('vortex', '#ffd527', 10, '..bbb./.bw.../bw..a./bb.aaa/.bb.a./..bbbb'),
  Ember: motif('fire', '#ff2b14', 7, '..a../a.aa./baaab/baawb/bawwb/.bbb.'),
  Beacon: motif('signal', '#fff5a1', 8, '...b.../...a.../..awa../bawwwab/..awa../...a.../...b...'),
  Pickle: motif('petals', '#ffee34', 10, '.a.a./aaaaa/.aba./aaaaa/.a.a.'),
  Shortcake: motif('frosting', '#ff2146', 12, 'a.a.a/.aaa./bbbbb/bwbwb/.bbb./..b..'),
  Glacier: motif('ice', '#94baff', 9, '..w../.waa./.waa./.waa./.bab./..b..'),
  Skipper: motif('wake', '#ffffff', 7, '....b../...bwb./..bw..w/..aa.../aaa....'),
  Acorn: motif('seeds', '#ffffff', 10, '...b../..aaa./aaaaaa/.wbbb./.bbb../..b...'),
  Prism: motif('refract', '#80a3ff', 8, '...w.../..waa../.wa.ba./wa...ba/.a..bb./..abb../...b...'),
  Stoker: motif('steam', '#ffda33', 9, '.www./wwwww/.ww../..w../..b.a/a.b..'),
  Floe: motif('snow', '#399bff', 10, '...a.../.a.w.a./..awa../awwwwwa/..bwb../.b.w.b./...a...'),
  Gust: motif('ribbon', '#ffffff', 9, '..w../.wwa./wwaaa/.baa./..b../.a.../..a..'),
  Ding: motif('swing', '#ffdf31', 12, '...w.../..aba../.awaba./.aaaab./.aaaab./bbbbbbb/...a...'),
  Eclipse: motif('crescent', '#ffdf31', 11, '..aa..b/.wa..../wa...b./wa...../aa....a/.aaaaa./..aaa..'),
  Nectar: motif('drip', '#ff9900', 9, '..a../..a../.aaa./.waa./awaab/aaabb/.bbb.'),
  Pinch: motif('pincers', '#ffffff', 10, 'a.....a/aa...aa/ab.a.ba/aaa.aaa/.a...a.'),
  Glimmer: motif('lantern', '#ffdf31', 11, '.bbb./aaaaa/awawa/aaaaa/.bbb./..a../.a.a.'),
  Caldera: motif('erupt', '#ffb423', 8, 'a..b.a/..b.../.awa../.babb./baaaab/aa..aa'),
  Pippin: motif('harvest', '#ffdf31', 9, '...baa./...ba../.bb.bb./bwbbbbb/bbbbbbb/.bbbbb./..b.b..'),
  Bloom: motif('blossom', '#ff76b7', 11, '..bb.../.bwwb../bwawwb./.bwwb.a/..bb.aa/...aaa./.aa.a..'),
  Jackpot: motif('arcade', '#29e8ff', 9, '...b.../...b.../..aaa../bbawaab/..aaa../...b.../...b...'),
  Solstice: motif('sunburst', '#ff5936', 10, 'b..a..b/..aaa../.aawaa./aawwwaa/.aawaa./..aaa../b..a..b'),
};

export const signatures = models.map(model => ({
  ...(designs[model.name] ?? designs.Sprout), accent: hex(model.accent),
}));

type Mark = typeof signatures[number];
type Hidden = (x: number, y: number, h: number) => boolean;
type Ctx = CanvasRenderingContext2D;

export function stamp(ctx: Ctx, mark: Mark, x: number, y: number, scale: number, flip: boolean) {
  if (scale < .75) {
    spark(ctx, x, y, scale * 4, mark.accent);
    return;
  }
  const w = Math.max(mark.width, Math.round(scale * mark.width));
  const h = Math.max(mark.height, Math.round(scale * mark.height));
  const left = Math.round(x - w / 2), top = Math.round(y - h / 2);
  for (const run of mark.runs) {
    const u = flip ? mark.width - run.x - run.width : run.x;
    const x0 = Math.round(u * w / mark.width), y0 = Math.round(run.y * h / mark.height);
    ctx.fillStyle = run.ink === 'a' ? mark.accent : run.ink === 'b' ? mark.second : '#fff';
    ctx.fillRect(left + x0, top + y0, Math.round((u + run.width) * w / mark.width) - x0,
      Math.round((run.y + 1) * h / mark.height) - y0);
  }
}

function spark(ctx: Ctx, x: number, y: number, size: number, ink: string) {
  const r = Math.max(1, Math.round(size));
  ctx.fillStyle = ink;
  ctx.fillRect(Math.round(x - r * .5), Math.round(y - r * .5), r, r);
}

// Reduced motion keeps a stationary pair of marks at the point of contact.
export function imprint(ctx: Ctx, cam: Camera, hidden: Hidden, mark: Mark, p: Point) {
  const { x, y } = cam.point(p);
  const offset = Math.max(11, cam.scale);
  for (const side of [-1, 1]) {
    const dx = x + offset * side;
    if (!hidden(dx, y, p.y + .1)) stamp(ctx, mark, dx, y, Math.max(1, cam.scale / 20), side < 0);
  }
}

// Each point leaves a particle at a fixed simulation tick. Reading the
// recent arc keeps the effect anchored during camera movement, at any FPS.
export function trail(ctx: Ctx, cam: Camera, hidden: Hidden, mark: Mark, shot: Shot, frame: number) {
  const { motion, pitch, accent, second } = mark;
  const last = Math.ceil(frame) - 1;
  let first = Math.max(0, last - 45);
  // Cut at the far door. Once a pad changes direction, don't turn
  // particles from a previous slide back into an airborne trail.
  let skid = Infinity;
  for (const event of shot.events) {
    if (event.frame > last) break;
    if (event.kind === 'portal') first = Math.max(first, event.frame + 1);
    else if (event.kind === 'ice') skid = event.frame;
    else if (event.frame > skid) {
      first = Math.max(first, event.frame);
      skid = Infinity;
    }
  }
  for (const slide of shot.slides) {
    if (last > slide.end) first = Math.max(first, slide.end);
    else if (last >= slide.start) skid = slide.start;
  }
  const u = cam.scale;
  const twin = motion === 'twins' || motion === 'wake' || motion === 'braid' || motion === 'pincers'
    || motion === 'harvest' || motion === 'sunburst';
  const hot = motion === 'fire' || motion === 'twins' || motion === 'foxtail' || motion === 'erupt' || motion === 'sunburst';
  const solid = hot || motion === 'electric' || motion === 'frosting' || motion === 'orbit';
  for (let i = first; i <= last - 2; i++) {
    const age = last - i;
    const ground = i >= skid;
    const badge = i % pitch === 0;
    if (!badge && ((!solid && i % 2) || age > 30)) continue;
    if (ground && (i % 4 || age > 20)) continue;
    const p = shot.frames[i], next = shot.frames[i + 1];
    if (!p || !next) continue;
    const vx = next.x - p.x, vz = next.z - p.z, speed = Math.hypot(vx, vz);
    if (ground && speed < .024) continue;
    const side = Math.floor(i / pitch) % 2 ? 1 : -1;
    const t = age / (badge ? 46 : 32);
    const spread = Math.sin(i * .83) * .15;
    const fade = 1 - t;
    let lateral = spread * t, height = .52 - .16 * t;
    switch (motion) {
      case 'flutter': lateral += Math.sin(.29 * i + t * 3) * .39 * t; height += .32 * t * (1 - 2 * t); break;
      case 'float': lateral += Math.sin(.34 * i) * .29 * t; height += t * t * .9; break;
      case 'tracks': lateral = side * .31; height -= t * t * .45; break;
      case 'fire': lateral += Math.sin(.28 * i) * .13; height += .68 * t * t; break;
      case 'braid': lateral = Math.sin(.21 * i) * .36; height += .22 * Math.cos(.21 * i); break;
      case 'twins': lateral = .33; break;
      case 'electric': lateral = ((Math.floor(i / 4) % 2) - .5) * .47; height += spread; break;
      case 'wake': lateral = .13 + .56 * t; height += .25 * t - t * t * .75; break;
      case 'scatter': lateral += .45 * t * Math.cos(i * 1.65); height += Math.sin(i * 1.65) * .3 * t; break;
      case 'orbit': lateral = Math.sin(i * .17) * .48; height += .43 * Math.cos(i * .17); break;
      case 'foxtail': lateral = Math.sin(i * .17 + t * 2) * .29; height += .24 * Math.cos(i * .24); break;
      case 'cells': lateral = Math.sin(i * .3) * .3; height += Math.floor(i / pitch) % 3 * .14 - t * t; break;
      case 'pulse': lateral = side * (.28 + .4 * Math.sin(i * .21)); height += .32 * Math.sin(i * .52); break;
      case 'signal': lateral = .56 * Math.sin(i * .08 + t); height += spread + .16 * t; break;
      case 'circuit': lateral = Math.round(Math.cos(i * .24)) * .4; height += .15 * Math.round(Math.sin(i * .24)); break;
      case 'beam': lateral = 0; height -= .63 * t * t; break;
      case 'claws': lateral = .44 * side; height -= .34 * t; break;
      case 'vortex': lateral = Math.sin(i * .13) * (.33 + t * .49); height += .53 * Math.cos(i * .13); break;
      case 'ice': lateral = .52 * Math.sin(i * .34); height -= .79 * t * t; break;
      case 'frosting': lateral = Math.sin(i * .25) * .22; height -= .56 * t * t; break;
      case 'waddle': lateral = side * .39; height += .16 * Math.cos(i * .41) - .22 * t; break;
      case 'spores': lateral = side * .51 * t; height += .77 * t * (1 - t) + spread; break;
      case 'skip': lateral = Math.sin(i * .28) * .33; height += .65 * Math.abs(Math.sin(i * .31)) - .38; break;
      case 'feathers': lateral += .45 * t * Math.cos(i * .17 + t * 6); height -= .82 * t * t; break;
      case 'petals': lateral = Math.sin(i * .49) * t * .52; height += .68 * t * Math.cos(i * .49); break;
      case 'seeds': lateral += side * t * .41; height += .65 * t - 1.42 * t * t; break;
      case 'refract': lateral = side * Math.abs(i % pitch - pitch / 2) * .12; height += .32 * side; break;
      case 'steam': lateral += side * (.23 + t * .14); height += t * (.9 + spread); break;
      case 'snow': lateral += Math.cos(i * .31 + 5 * t) * .44; height -= t * (.55 + spread); break;
      case 'ribbon': lateral = Math.sin(i * .17 - t * 3) * (.13 + .46 * t); height += .2 * Math.cos(i * .24 - t * 5); break;
      case 'swing': lateral = Math.sin(i * .19 + t * 2) * .52; height += lateral * lateral * 1.5 - .25; break;
      case 'crescent': lateral = .49 * Math.cos(t * 5 + i * .08); height += .38 * Math.sin(t * 5 + i * .08); break;
      case 'drip': lateral = .3 * Math.sin(i * .11); height -= (badge ? 1.35 : .45) * t * t; break;
      case 'pincers': lateral = .45 + .24 * Math.sin(t * 8); height += .17 * Math.sin(i * .34); break;
      case 'lantern': lateral += .35 * Math.sin(i * .14 + t); height += t * t * (1 + side * .35); break;
      case 'erupt': lateral += t * side * .53; height += (2.6 + spread) * t - 2.1 * t * t; break;
      case 'harvest': lateral = .27 + .33 * Math.sin(i * .24); height += .4 * Math.abs(Math.cos(i * .24)); break;
      case 'blossom': lateral = side * (.24 + .36 * t) + .15 * Math.sin(t * 9); height += 1.6 * t * (.6 - t); break;
      case 'arcade': lateral = side * .42; height += .23 * (Math.floor(i / 3) % 3 - 1); break;
      case 'sunburst': lateral = .18 + .65 * t; height += .43 * Math.sin(t * Math.PI) - .35 * t; break;
    }
    if (ground) {
      height = .12 + .14 * t;
      lateral = .34 + t * .24;
    }
    for (let j = 0; j < (twin || ground ? 2 : 1); j++) {
      const width = (j ? -1 : 1) * lateral / (speed || 1);
      const h = p.y + (j && motion === 'braid' && !ground ? 1 - height : height);
      const { x, y } = cam.point({ x: p.x - vz * width, y: h, z: p.z + vx * width });
      if (hidden(x, y, h)) continue;
      if (badge && u > 8 && !ground && t < .84 && (!twin || j === (side > 0 ? 1 : 0))) {
        const size = Math.max(.77, (.46 + fade) * Math.max(1, u / 18));
        stamp(ctx, mark, x, y, size, side < 0 && motion !== 'electric');
      } else {
        const primary = hot ? t < .46 : j || i % 3;
        const ink = i % 7 === 0 ? '#fff' : primary ? accent : second;
        let radius = hot ? .28 : .15;
        if (ground) radius = .095;
        else if (motion === 'foxtail') radius = .21 + .25 * Math.sin(t * Math.PI);
        else if (motion === 'frosting') radius = .24;
        else if (motion === 'orbit') radius = .19;
        spark(ctx, x, y, radius * u * fade, ink);
        if (!ground && (motion === 'claws' || motion === 'pulse' || motion === 'circuit')) {
          const count = motion === 'claws' ? 3 : Math.ceil(3 * Math.abs(Math.sin(i * .6)));
          for (let k = 1; k < count; k++) spark(ctx, x + k, y - k * .15 * u, .12 * u * fade, k === 2 ? second : ink);
        }
      }
    }
  }
}

// Force ejects a short fan of motes at takeoff. The touchdown wave
// spreads across the ground while the airborne pieces peak and fall.
export function contact(ctx: Ctx, cam: Camera, hidden: Hidden, mark: Mark, p: Point,
  t: number, strength: number, phase: number, launch: boolean) {
  const { motion, accent, second } = mark;
  const u = cam.scale;
  const energy = .6 + strength * .6;
  const spin = motion === 'orbit' || motion === 'braid' || motion === 'vortex' || motion === 'cells'
    || motion === 'crescent' || motion === 'harvest' || motion === 'ribbon' || motion === 'blossom';
  const float = motion === 'float' || motion === 'fire' || motion === 'beam' || motion === 'scatter' || motion === 'spores'
    || motion === 'steam' || motion === 'lantern' || motion === 'erupt';
  const wave = motion === 'wake' || motion === 'tracks' || motion === 'waddle' || motion === 'skip'
    || motion === 'swing' || motion === 'pincers' || motion === 'drip';
  const sharp = motion === 'electric' || motion === 'ice' || motion === 'signal' || motion === 'claws'
    || motion === 'refract' || motion === 'snow' || motion === 'erupt' || motion === 'sunburst';
  const count = launch || motion === 'cells' ? 6 : 8;
  const ease = 1 - (1 - t) ** 3;
  for (let i = 0; i < count; i++) {
    const a = phase + i * Math.PI * 2 / count + (spin ? t * 1.45 : 0);
    const r = .41 + ease * (1 + .23 * Math.cos(i * 2.4)) * energy * (launch ? .9 : 1.1);
    const rise = float ? 1.8 * t : wave ? 1.04 * t * (1 - t) : (launch ? 4.9 : 3.2) * t * (1 - t);
    const h = p.y + .08 + energy * rise * (.72 + .3 * Math.sin(i * 3));
    const { x, y } = cam.point({ x: p.x + r * Math.cos(a), y: h, z: p.z + r * Math.sin(a) });
    if (hidden(x, y, h)) continue;
    if (i % 2 === 0 && t < .78 && u > 8) {
      stamp(ctx, mark, x, y, (1.39 - .76 * t) * Math.max(.96, u / 18), i % 4 === 0 && !sharp);
    } else {
      spark(ctx, x, y, u * (1 - t) * .17, i % 3 ? accent : second);
    }
  }
  const spokes = sharp ? 8 : 16;
  for (let i = 0; i < spokes; i++) {
    const a = i * Math.PI * 2 / spokes + (spin ? t * 1.65 : phase);
    const radius = .55 + (sharp ? 1.23 : .86) * ease * energy;
    const h = p.y + .07;
    const { x, y } = cam.point({ x: p.x + radius * Math.cos(a), y: h, z: p.z + radius * Math.sin(a) });
    if (hidden(x, y, h)) continue;
    spark(ctx, x, y, u * .15 * (1 - t), i % 2 || t < .16 ? '#fff' : accent);
    if (sharp || motion === 'circuit' || motion === 'pulse' || motion === 'beam' || motion === 'arcade') {
      const n = Math.ceil((1 - t) * (sharp ? 4 : 3));
      for (let k = 1; k < n; k++) {
        const reach = sharp ? radius + k * .11 : radius;
        const y0 = h + k * (sharp ? .07 : .18) * (1 + .45 * Math.sin(i * 1.4));
        const q = cam.point({ x: p.x + reach * Math.cos(a), y: y0, z: p.z + reach * Math.sin(a) });
        if (!hidden(q.x, q.y, y0)) spark(ctx, q.x, q.y, u * .13 * (1 - t), k === n - 1 ? second : accent);
      }
    }
  }
}
