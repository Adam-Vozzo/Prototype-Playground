import { type casting, pale, steel } from './casting';
import type { Solid } from './collision';
import { districts, height, randomSource, seed, track } from './course';
import type { createFlora } from './flora';

type Stencil = (label: string, x: number, y: number, d: number, size: number, ink: string) => void;

export function civic(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
  x: number,
  y: number,
  d: number,
  w: number,
  len: number,
  label: string,
  stencil: Stencil,
) {
  const index = Number(label) - 1;
  const district = districts[index];
  const side = district.kind === 'intake' ? -1 : district.kind === 'wall' ? -district.side : district.side;
  const random = randomSource(seed ^ Math.imul(index + 1, 17011));
  const { rock, trim, panes } = forms.at(d);
  const X = (u: number) => x + u * side;
  const Z = (v: number) => -d - v;
  // The controller returns a falling runner 7 m below the street. Keep
  // a further 6 m below the downhill end of the tower for clearance and
  // omit unreachable storeys from the broad phase.
  const far = d + len + 2;
  const floorLimit = height(track(far), far) - 13;
  const contact = (a: number, b: number, c: number, e: number, top: number, h: number) => {
    if (y + top < floorLimit) return;
    solids.push({ x: X((a + b) * 0.5), y: y + top, d: d + c, width: b - a, depth: e - c, height: h });
  };
  const slab = (a: number, b: number, c: number, e: number, top: number, h: number, color = pale) => {
    rock.box(X((a + b) * 0.5), y + top, Z((c + e) * 0.5), b - a, h, e - c, color, 0, 0, h > 10 ? 0.39 : 0.77);
    contact(a, b, c, e, top, h);
  };
  // u runs away from the course and v down-valley. Even when the street
  // bends across world X, the balconies face the street and the lift core
  // shelters the exposed seaward edge.
  const kind = district.kind;
  const A = -w / 2 + (kind === 'roofs' ? 1.46 : 0),
    B = w / 2,
    core = B - 2.58;
  const inner = A + 1.42,
    front = 1.29,
    rear = len - 0.58;
  const wall = kind === 'wall',
    ferry = kind === 'outfall';
  const phase = (index + Math.floor(random() * 3)) % 3;
  const weathered = 0xb8b7aa,
    shade = 0x526568,
    zinc = 0x91a29f,
    black = 0x1d3234;
  const sandstone = [0xdcd2bd, 0xcdd3cc, 0xd9d8cc][phase];
  const cedar = [0x946447, 0xb28662, 0xaa7b55][phase];
  const band = [0x9c6945, 0x57786f, 0x41636d][phase];

  function bar(a: number, b: number, c: number, e: number, top: number, h: number, color = steel) {
    trim.box(X((a + b) / 2), y + top, Z((c + e) / 2), b - a, h, e - c, color);
  }

  // A bay can turn the corner without rotating the tower's foundations.
  // Make the glass, reveals, grille and rail share one local coordinate system.
  type Point = [number, number, number];
  let distant = false;
  function face(axis: 'front' | 'inner' | 'back' | 'outer', plane: number) {
    const frontBack = axis === 'front' || axis === 'back';
    const sign = axis === 'front' || axis === 'inner' ? -1 : 1;
    const flip = side * sign * (frontBack ? -1 : 1);
    const p = (u: number, h: number, r: number): Point =>
      frontBack ? [X(u), y + h, Z(plane + sign * r)] : [X(plane + sign * r), y + h, Z(u)];
    function strip(
      a: number,
      b: number,
      t: number,
      h: number,
      r: number,
      s: number,
      color = steel,
      solid = false,
    ) {
      const c = plane + Math.min(sign * r, sign * s),
        e = plane + Math.max(sign * r, sign * s);
      const rect = solid ? slab : bar;
      if (frontBack) rect(a, b, c, e, t, h, color);
      else rect(c, e, a, b, t, h, color);
    }
    function sash(a: number, b: number, t: number, h: number, transom = false, blades = 0) {
      const first = flip > 0 ? a : b,
        last = flip > 0 ? b : a;
      const tint = random();
      const colour = tint < 0.18 ? 0x8b8a77 : tint < 0.56 ? 0x65808a : 0x466872;
      const pane = (u: number, v: number) => p(u, v, 0.018);
      panes.face(
        pane(first, t - h),
        pane(last, t - h),
        pane(last, t),
        pane(first, t),
        colour,
        0.78,
        1,
        undefined,
        [0, 0, 1, 0, 1, 1, 0, 1],
      );
      const n = Math.max(1, Math.round((b - a) / 1.33));
      // Below the deepest recoverable fall the reveals are sub-pixel.
      // Keep the reflected room and facing strips but omit hidden returns.
      if (distant) {
        const line = (u: number, v: number, z: number, r: number, color: number) => {
          const l = flip > 0 ? u : v,
            f = flip > 0 ? v : u;
          trim.face(p(l, z - r, 0.046), p(f, z - r, 0.046), p(f, z, 0.046), p(l, z, 0.046), color);
        };
        line(a - 0.045, b + 0.045, t + 0.074, 0.094, black);
        line(a - 0.045, b + 0.045, t - h + 0.018, 0.111, zinc);
        for (let i = 0; i <= n; i++) {
          const u = a + ((b - a) * i) / n;
          line(u - 0.043, u + 0.043, t - 0.02, h - 0.04, black);
        }
        return;
      }
      strip(a - 0.055, b + 0.055, t + 0.078, 0.091, 0, 0.12, black);
      strip(a - 0.055, b + 0.055, t - h + 0.012, 0.1, 0, 0.155, zinc);
      for (let i = 0; i <= n; i++) {
        const u = a + ((b - a) * i) / n;
        strip(u - 0.035, u + 0.035, t, h, 0, 0.083, black);
      }
      if (transom) strip(a, b, t - 0.51, 0.042, 0.067, 0.103, zinc);
      // Sliding timber sun screens on individual flats. Some are stowed
      // against the jamb and some are drawn across one of the lights.
      if (blades) {
        const length = Math.min(1.31, b - a) * blades;
        const u = random() > 0.5 ? a : b - length;
        strip(u, u + length, t - 0.08, 0.047, 0.076, 0.181, black);
        strip(u, u + length, t - h + 0.14, 0.047, 0.076, 0.181, black);
        const n = Math.round(length / 0.116);
        for (let i = 0; i < n; i++) {
          const x = u + (i * length) / n;
          strip(x, x + 0.061, t - 0.027, h - 0.06, 0.158, 0.246, cedar);
        }
      }
    }
    function guard(a: number, b: number, t: number, back = 0.12) {
      const n = Math.ceil((b - a) / 1.45);
      for (let i = 0; i <= n; i++) {
        const u = a + ((b - a) * i) / n;
        strip(u - 0.028, u + 0.028, t + 1.025, 1.037, -back - 0.026, -back + 0.026, steel);
      }
      strip(a - 0.028, b + 0.028, t + 1.086, 0.062, -back - 0.04, -back + 0.04, black);
      for (const h of [0.39, 0.72]) strip(a, b, t + h, 0.028, -back - 0.018, -back + 0.018, zinc);
      const c = plane - sign * back;
      if (frontBack) contact(a - 0.03, b + 0.03, c - 0.04, c + 0.04, t + 1.086, 1.086);
      else contact(c - 0.04, c + 0.04, a - 0.03, b + 0.03, t + 1.086, 1.086);
    }
    return { strip, sash, guard };
  }

  const facade = face('front', front),
    flank = face('inner', inner),
    spine = face('front', -0.43);
  const back = face('back', rear),
    seaward = face('outer', B);
  const parapet = face('inner', A);
  const cap = wall ? 3.16 : ferry ? 5.26 : 3.6 + phase * 0.76;
  // Set the height of the tide galleries from the ocean. The inhabited
  // storeys stop above them, with a deeper transfer beam at the joint.
  const storeys = Math.max(2, Math.floor((y + 121.35) / 4.12));
  const base = -4.12 * storeys;
  const bottom = -143 - y;
  slab(inner, core, front, rear, -0.32, -0.32 - base, sandstone);
  slab(core, B, -0.43, len, cap, cap - bottom, weathered);
  slab(core - 0.065, B + 0.07, -0.53, len + 0.09, cap + 0.18, 0.18, pale);
  // Pair of narrow concrete elevator returns and a perforated service
  // hatch. Place the floor identifier inside its own cast frame.
  for (const u of [core, B - 0.18]) slab(u, u + 0.18, -0.64, -0.43, cap, cap - bottom, pale);
  const mid = core + 1.29;
  const plate = -0.73;
  spine.strip(core + 0.18, B - 0.18, plate + 1.15, 2.41, 0, 0.046, band);
  stencil(label, X(mid), y + plate, d - 0.476, 1.48, '#f6f1d8');
  spine.strip(core + 0.18, B - 0.18, plate + 1.24, 0.1, 0, 0.31, pale, true);
  spine.strip(core + 0.18, B - 0.18, plate - 1.26, 0.09, 0, 0.27, zinc);
  spine.strip(core + 0.27, B - 0.27, cap - 0.27, 1.12, 0, 0.035, black);
  for (let i = 0; i < 8; i++)
    spine.strip(core + 0.29, B - 0.29, cap - 0.3 - i * 0.138, 0.047, 0.024, 0.184, zinc);

  // Cast sea wall, fender piers and the open screen of a tidal intake.
  slab(inner - 0.32, core, 0.92, rear + 0.19, base, base - bottom, shade);
  slab(A + 0.08, core, -0.12, len - 0.05, base, 0.79, weathered);
  slab(A + 0.23, core - 0.12, 0.02, len - 0.11, base - 0.79, 0.19, steel);
  for (let i = 0; i < 4; i++) {
    const u = A + 0.13 + ((core - A - 0.79) * i) / 3;
    slab(u, u + 0.6, 0.07, 1.15, base - 0.98, base - 0.98 - bottom, weathered);
    if (i > 0)
      for (let j = 1; j < 5; j++) {
        const g = u - (j * ((core - A - 0.79) / 3 - 0.6)) / 5;
        bar(g - 0.042, g + 0.042, 0.57, 0.96, base - 0.98, base - 0.98 - bottom, steel);
      }
  }
  for (let i = 0; i < 4; i++) {
    const v = 1.15 + (i * (rear - 1.85)) / 3;
    slab(A + 0.17, inner - 0.29, v, v + 0.53, base - 0.98, base - 0.98 - bottom, sandstone);
  }

  function planter(a: number, b: number, c: number, e: number, t: number, tree = 0) {
    slab(a, b, c, e, t + 0.58, 0.58, weathered);
    const cx = X((a + b) * 0.5),
      z = Z((c + e) * 0.5);
    plants.meadow(cx, y + t + 0.58, z, b - a - 0.11, e - c - 0.11, 0.16);
    const count = Math.ceil(Math.max(b - a, e - c) / 1.23);
    for (let i = 0; i < count; i++) {
      const f = (i + 0.47) / count;
      plants.shrub(
        X(a + (b - a) * (b - a > e - c ? f : 0.5)),
        y + t + 0.61,
        Z(c + (e - c) * (e - c > b - a ? f : 0.5)),
        0.46 + random() * 0.48,
      );
    }
    if (b - a > e - c) {
      const start = a + 0.43 + random() * (b - a - 1.55);
      for (let i = 0; i < 4; i++) plants.vine(X(start + 0.19 * i), y + t + 0.58, Z(c), 0.84 + random() * 2.57);
    }
    if (tree) {
      plants.pine(cx, y + t + 0.58, z, tree);
      contact(
        (a + b) / 2 - 0.09,
        (a + b) / 2 + 0.2,
        (c + e) / 2 - 0.14,
        (c + e) / 2 + 0.14,
        t + 0.58 + tree * 0.57,
        tree * 0.57,
      );
    }
  }
  const near = face('front', -0.27);
  const span = core - inner;
  // Deep loggias are grouped around shared garden floors. The shallower
  // intervening windows leave a continuous line through the structure.
  for (let i = 0; i < storeys; i++) {
    const t = -i * 4.12;
    const close = i < 5;
    distant = !close;
    const porch = i === 1 || i === 3 || (i + phase) % 4 === 1;
    const terrace = i === 1 || (i > 2 && (i + index) % 5 === 2);
    const bayTop = t - 0.83;
    const landing = close && porch;
    if (i === 0) {
      slab(A, core, -0.27, len, 0.03, 0.35, pale);
      bar(A + 0.06, core - 0.05, -0.19, len - 0.06, -0.32, 0.114, black);
    } else {
      const balcony = i === 2 || i === 4 || (i + phase) % 4 === 2 || (i > 3 && (i + index) % 5 === 3);
      const c = balcony ? -0.27 : 0.85,
        a = balcony ? A : inner - 0.4;
      slab(a, core, c, len - 0.18, t, balcony ? 0.49 : 0.24, balcony ? pale : sandstone);
      if (balcony) {
        bar(a + 0.14, core - 0.12, c + 0.13, len - 0.34, t - 0.49, 0.091, black);
        // Solid buttress at the blind corner. On the high decks add
        // a seat and a more closely spaced safety rail.
        slab(a + 0.09, a + 0.53, c + 0.09, c + 0.54, t + 1.07, 1.07, pale);
        if (i === 2 || i === 4 || (i > 3 && (i + index) % 5 === 3)) {
          const edge = core - 1.56;
          planter(a + 0.53, edge, c + 0.09, c + 0.92, t);
          near.guard(edge + 0.027, core - 0.028, t, 0.22);
          near.strip(a + 0.53, edge, t + 0.96, 0.06, -0.248, -0.186, steel);
          for (const r of [a + 0.58, (a + edge) / 2, edge - 0.056])
            near.strip(r - 0.026, r + 0.026, t + 0.9, 0.32, -0.242, -0.19, steel);
        } else {
          near.guard(a + 0.556, core - 0.028, t, 0.22);
        }
        if (close) {
          parapet.guard(c + 0.566, len - 0.31, t, 0.22);
          if (i === 2 || i === 4) {
            planter(a + 0.32, a + 1.05, rear - 2.66, rear - 0.5, t);
            bar(a + 0.42, a + 0.95, 1, 3.1, t + 0.39, 0.147, cedar);
            for (const v of [1.25, 2.7]) bar(a + 0.47, a + 0.88, v, v + 0.12, t + 0.25, 0.25, steel);
            contact(a + 0.42, a + 0.95, 1, 3.1, t + 0.39, 0.39);
          }
        } else slab(a + 0.12, a + 0.29, c + 0.54, len - 0.3, t + 0.89, 0.89, weathered);
        face('back', len - 0.18).guard(a + 0.276, core - 0.028, t);
      }
    }
    const glassH = landing || terrace ? 3.18 : phase === 2 ? 1.76 : 2.15;
    const stop = inner + 0.25 + span * 0.66;
    facade.sash(inner + 0.21, stop - 0.24, bayTop, glassH, close, close && random() > 0.5 ? 0.9 : 0);
    facade.sash(stop + 0.165, core - 0.24, bayTop, glassH, close);
    if (close) {
      facade.strip(stop - 0.128, stop + 0.057, t - 0.23, 3.89, 0, 0.32, sandstone, true);
      if (!porch && !terrace && i !== 0) {
        for (let k = 0; k < 3; k++)
          facade.strip(inner + 0.19, stop - 0.145, bayTop + 0.13 + k * 0.106, 0.043, 0, 0.63, zinc);
      }
    }
    const seam = front + (rear - front) * 0.57;
    flank.sash(
      front + 0.21,
      seam - 0.19,
      bayTop,
      glassH,
      close,
      close && (porch || terrace) && random() > 0.55 ? 0.88 : 0,
    );
    flank.sash(seam + 0.19, rear - 0.59, bayTop, glassH, close);
    flank.strip(seam - 0.105, seam + 0.105, t - 0.23, 3.89, 0, 0.47, sandstone, true);
    if (close && !porch && !terrace) {
      for (const level of [bayTop + 0.06, bayTop - glassH - 0.04]) {
        flank.strip(front + 0.205, seam - 0.19, level + 0.055, 0.112, 0, 0.72, zinc, true);
      }
      for (let j = 0; j < 4; j++) {
        const v = front + 0.27 + ((seam - front - 0.56) * j) / 3;
        flank.strip(v, v + 0.076, bayTop + 0.07, glassH + 0.16, 0.106, 0.71, band, true);
      }
    }
    back.sash(inner + 0.44, core - 0.38, bayTop - 0.33, 1.81);
    seaward.sash(1.75, 3.15, t - 0.65, 1.34);
    seaward.sash(4.37, 5.76, t - 2.4, 1.34);
    if (i > 0) spine.sash(core + 0.72, B - 0.72, t - 0.72, 2.68);
    if (i < 3 || i === 4) {
      // Warm pin lights tucked up against the return at apartments.
      flank.strip(rear - 0.8, rear - 0.48, t - 0.51, 0.21, 0, 0.24, black);
      flank.strip(rear - 0.765, rear - 0.52, t - 0.566, 0.119, 0.239, 0.25, 0xe4c48f);
    }
  }

  distant = false;
  // A heavy vertical return shields the corner of the stair stack from
  // salt wind. Its toe lands on the intake pier, aligned with the last
  // jamb instead of running through the balcony doors.
  slab(inner - 0.39, inner + 0.03, rear - 0.28, len - 0.175, -0.32, -0.32 - base, weathered);
  if (phase !== 1) {
    slab(A + 0.33, inner - 0.27, rear - 0.46, len - 0.21, -0.32, -0.32 - base, pale);
  }
  const open = (phase === 1 || ferry) && kind !== 'intake';
  const over = !open && (phase === 0 || kind === 'intake');
  const penthouse = !open && !over;
  // Roof stair, shared drying terrace and the upper garden. Crosswalls
  // tie the cantilever to the lift tower instead of balancing on glass.
  slab(core - 0.89, core, open ? 2.75 : 3.68, penthouse ? 5.41 : len - 0.18, 2.84, 2.81, sandstone);
  const entry = face('inner', core - 0.89);
  entry.strip(4, 5.21, 2.35, 2.32, 0, 0.067, steel);
  entry.strip(4.09, 5.12, 2.24, 2.21, 0.066, 0.117, band);
  entry.strip(4.93, 4.99, 1.34, 0.48, 0.11, 0.191, zinc);
  if (!penthouse) entry.sash(5.52, len - 0.54, 2.41, 1.85);
  const terraceWidth = core - A;
  const treeHeight = kind === 'intake' ? 5.72 : 4.81 + random() * 1.22;
  const gardenEnd = A + Math.min(4.55, terraceWidth - 0.45);
  planter(A + 0.11, gardenEnd, -0.15, 1.72, 0.03, open ? 0 : treeHeight);
  near.guard(gardenEnd + 0.028, core - 0.028, 0.03);
  parapet.guard(1.748, len - 0.14, 0.03);
  if (!penthouse) face('back', len).guard(A + 0.194, core - 0.92, 0.03);
  if (over) {
    const edge = A + 1.78;
    slab(edge, core, 3.43, len + 0.21, 3.19, 0.35, pale);
    for (const v of [3.94, len - 0.63]) slab(edge + 0.25, edge + 0.63, v, v + 0.46, 2.84, 2.81, weathered);
    for (let i = 0; i < 5; i++) {
      const u = edge + 0.92 + i * 0.41;
      bar(u, u + 0.122, 3.48, len + 0.14, 2.84, 0.21, cedar);
    }
    planter(edge + 0.11, core - 0.04, 3.52, 4.56, 3.19);
  } else if (open) {
    planter(A + 0.33, A + 2.7, len - 3.43, len - 0.22, 0.03, treeHeight);
    for (let i = 0; i < 2; i++)
      slab(A + 0.46 + i * 1.36, A + 0.69 + i * 1.36, 2.76, 3.22, 2.86, 2.83, sandstone);
    slab(A + 0.17, core, 2.49, 3.58, 3.21, 0.37, pale);
  } else {
    slab(A + 0.43, core, 5.41, len - 0.15, 2.96, 2.93, sandstone);
    face('front', 5.41).sash(A + 0.68, core - 1.06, 2.61, 2.29, true, 0.92);
    slab(A + 0.07, core, 4.75, len + 0.11, 3.21, 0.25, pale);
    planter(A + 0.14, A + 1.13, 5.04, len - 0.07, 3.21);
  }
  // Recessed service channels flank the rooftop lift head.
  for (let j = 0; j < 3; j++) {
    bar(core + 0.43, core + 1.84, 1.92 + j * 1.84, 3.29 + j * 1.84, cap + 0.61, 0.43, shade);
    for (let i = 0; i < 6; i++)
      bar(
        core + 0.47,
        core + 1.79,
        2.05 + j * 1.84 + 0.19 * i,
        2.11 + j * 1.84 + 0.19 * i,
        cap + 0.72,
        0.11,
        zinc,
      );
    contact(core + 0.43, core + 1.84, 1.92 + j * 1.84, 3.29 + j * 1.84, cap + 0.72, 0.54);
  }
}
