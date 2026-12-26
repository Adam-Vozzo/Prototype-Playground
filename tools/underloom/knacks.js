/**
 * What the walker in drive.js tries when plain feet find no way: up between two walls that are near enough, up a wall by the hands, and from ring to
 * ring with the line. Looked for in the room as it stands, the way a person looks up when they are stuck, and done by real input.
 * `d` is the driver; `c` its chart of the room.
 */
const HZ = 30;
const AXES = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]];
/** Can this be held by hands that know how? */
const slick = (s) => s === 'glass',
  webbed = (s) => s === 'web' || s === 'grate';

export function knacks(d) {
  const { g, p, T } = d,
    V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    UP = V(0, 1, 0),
    DOWN = V(0, -1, 0),
    ray = (x, y, z, dir, far) => g.solids.ray(V(x, y, z), dir, far);

  /** Two walls that face each other, a jump apart, going up from somewhere one can stand. */
  function shafts(c) {
    const best = new Map(),
      { nodes } = c;
    c.nav.columns.forEach((col, k) => {
      // Every other place will do: a shaft is wider than that.
      if ((k % c.nav.nx) % 2 && c.nav.cell < 0.7) return;
      for (const i of col) {
        const n = nodes[i];
        if (!n || n.wet || n.deep || n.hurts || n.head < 4.2) continue;
        AXES.forEach(([x, z], a) => {
          const one = V(x, 0, z),
            two = V(-x, 0, -z);
          const gap = (y) => {
            const s = ray(n.x, y, n.z, one, 4.2);
            if (!s || Math.abs(s.normal.y) > 0.3 || slick(s.surface)) return null;
            const t = ray(n.x, y, n.z, two, 4.4 - s.distance);
            if (!t || Math.abs(t.normal.y) > 0.3 || slick(t.surface) || s.normal.dot(t.normal) > -0.7) return null;
            const wide = s.distance + t.distance;
            return wide > 1.2 && wide < 4.3 ? [s.distance, t.distance] : null;
          };
          const at = gap(n.y + 1.6);
          if (!at || Math.abs(at[0] - at[1]) > 1) return;
          let top = n.y + 1.6;
          while (top < n.y + n.head - 2 && gap(top + 1)) top++;
          if (top - n.y < 2.4) return;
          const mid = (at[0] - at[1]) / 2,
            key = `${Math.round(n.x / 1.5)},${Math.round(n.z / 1.5)},${Math.round(n.y / 3)},${a}`,
            was = best.get(key);
          if (!was || top > was.top.y + 0.5) best.set(key, { kind: 'shaft', at: V(n.x + x * mid, n.y, n.z + z * mid), top: V(n.x + x * mid, top, n.z + z * mid), axis: one });
        });
      }
    });
    return [...best.values()];
  }
  /** Everything the walls of a room offer to somebody with these stitches. True when that is something new. */
  function look(c) {
    if (c.wise) return false;
    c.wise = true;
    const { nav, nodes, hubs, first, board, site } = c,
      was = hubs.length,
      near = (x, z, r, y0, y1) => nodes.flatMap((n, i) => (n.y > y0 && n.y < y1 && Math.hypot(n.x - x, n.z - z) < r && n.head > 1.5 ? [i] : []));
    if (p.has('ladder'))
      for (const h of shafts(c)) hubs.push({ ...h, on: () => near(h.at.x, h.at.z, 1.3, h.at.y - 0.4, h.at.y + 0.4), off: () => near(h.at.x, h.at.z, 3.6, h.at.y + 2, h.top.y + 2.4), up: (y) => y + 1 });
    if (p.has('catch')) {
      const rings = g.things.all.filter((e) => e.tags.has('anchor') && !e.tags.has('creature') && !e.tags.has('pin') && !e.gone && site.contains(e.pos));
      const free = (a, b, less) => {
        const v = b.clone().sub(a),
          len = v.length();
        return !g.solids.ray(a, v.divideScalar(len || 1), Math.max(0.05, len - less));
      };
      for (const e of rings) {
        const at = e.pos.clone(),
          seen = new Map();
        hubs.push({
          kind: 'ring',
          e,
          at,
          top: at,
          on: () => near(at.x, at.z, 13, at.y - 15, at.y - 1.4).filter((i) => Math.hypot(nodes[i].x - at.x, nodes[i].y + 1.3 - at.y, nodes[i].z - at.z) < 15),
          /** From here? Asked only of the places the search comes past. */
          sees: (i) => seen.get(i) ?? (seen.set(i, free(V(nodes[i].x, nodes[i].y + 1.35, nodes[i].z), at, 0.7)), seen.get(i)),
          next: (o) => o !== e && at.distanceTo(o.at) < 14 && o.at.y > at.y - 6 && free(at.clone().addScaledVector(UP, 1), o.at, 0.7),
          off: () => nodes.flatMap((n, i) => {
            const drop = at.y - n.y;
            return drop > -1.1 && drop < 24 && n.head > 1.5 && Math.hypot(n.x - at.x, n.z - at.z) < 4.2 + Math.max(0, drop) * 0.25 ? [i] : [];
          }),
          up: () => at.y + 1.3,
        });
      }
    }
    for (let i = was; i < hubs.length; i++) {
      const h = hubs[i];
      h.id = first + i;
      for (const n of h.on()) board.set(n, [...(board.get(n) ?? []), h]);
    }
    c.scales = new Map();
    return true;
  }
  /** Up the wall right beside a place: two hops and a hand over the edge, or as far as a web goes. */
  function scales(c, i) {
    if (!c.scales) return [];
    const had = c.scales.get(i);
    if (had) return had;
    const { nav, nodes } = c,
      n = nodes[i],
      out = [];
    c.scales.set(i, out);
    if (n.wet || n.deep) return out;
    if (p.has('bell')) out.push(...glides(c, i));
    if (n.head < 4) return out;
    for (let k = 0; k < 8; k++) {
      for (let far = 1; far < 5; far++) {
        const to = nav.step(n.column, k, far);
        if (to < 0) break;
        for (const id of nav.columns[to]) {
          const m = nodes[id],
            rise = m.y - n.y;
          if (rise < 2.6 || rise > 30 || rise > n.head - 1 || m.wet || m.deep || m.head < 1.5 || m.hurts) continue;
          const dir = V(m.x - n.x, 0, m.z - n.z),
            len = dir.length();
          if (len > 2) continue;
          dir.divideScalar(len);
          const wall = ray(n.x, n.y + 1.3, n.z, dir, len + 0.3);
          if (!wall || Math.abs(wall.normal.y) > 0.35) continue;
          const web = webbed(wall.surface);
          if (!web && (slick(wall.surface) || !p.has('ladder') || rise > 4.6)) continue;
          let ok = true;
          for (let y = n.y + 2.3; ok && y < m.y - 0.3; y += 1) {
            const h = ray(n.x, y, n.z, dir, len + 0.3);
            ok = !!h && h.distance > 0.3 && Math.abs(h.normal.y) < 0.35 && (web ? webbed(h.surface) : !slick(h.surface));
          }
          if (!ok || g.solids.ray(V(n.x, m.y + 0.6, n.z), dir, len) || g.solids.ray(V(n.x, n.y + 0.5, n.z), UP, rise + 0.6)) continue;
          out.push({ to: id, kind: 'scale', cost: 4 + rise * 1.6, rise, across: len });
        }
      }
    }
    return out;
  }

  /** Off an edge with the hat open, to floors a good way below and further out than a jump goes. */
  function glides(c, i) {
    const { nav, nodes } = c,
      n = nodes[i],
      out = [];
    if (n.head < 3) return out;
    for (let k = 0; k < 8; k++) {
      const len = nav.cell * (k & 1 ? Math.SQRT2 : 1),
        next = nav.step(n.column, k, 1);
      // Only where the floor stops.
      if (next < 0 || nav.columns[next].some((id) => Math.abs(nodes[id].y - n.y) < 1.2)) continue;
      const taken = new Set();
      for (let s = Math.ceil(6 / len); s * len < 32; s++) {
        const col = nav.step(n.column, k, s);
        if (col < 0) break;
        for (const id of nav.columns[col]) {
          const m = nodes[id],
            drop = n.y - m.y;
          if (drop < 2 || s * len > 4 + drop * 2.4 || m.wet || m.deep || m.hurts || m.head < 1.5 || (m.room >= 0 && m.room < 0.3)) continue;
          const band = Math.round(m.y / 2) * 100 + Math.round((s * len) / 4);
          if (taken.has(band)) continue;
          const mid = V((n.x + m.x) / 2, Math.max(m.y + 1.4, n.y - drop * 0.35 + 1), (n.z + m.z) / 2);
          if (!nav.clear(n.x, n.y + 1.4, n.z, mid.x, mid.y, mid.z) || !nav.clear(mid.x, mid.y, mid.z, m.x, m.y + 0.8, m.z)) continue;
          taken.add(band);
          out.push({ to: id, kind: 'glide', cost: 6 + s * len * 1.2, rise: -drop, across: s * len });
        }
      }
    }
    return out;
  }
  async function glide(from, at) {
    if (!(await d.reach(from, '', null, { near: 0.35, quiet: true, auto: false, most: 3 }))) return false;
    return d.reach(at, 'glide', null, { quiet: true, near: 1, most: 6 + from.distanceTo(at) / 3 });
  }

  /** For whoever is finding out why it went wrong. */
  const tale = async (name, at, run) => {
    const trail = [],
      note = () => trail.push(`${d.own().toArray().map((n) => n.toFixed(1)).join(' ')} ${p.move}`),
      n = d.tell && d.each.push(note);
    const ok = await run();
    if (n) d.each.splice(d.each.indexOf(note), 1);
    if (n && !ok) d.log.push(`    ${name} to ${d.own(at).toArray().map((v) => v.toFixed(1)).join(' ')}: ${trail.filter((_, i) => !(i % 3)).join(' | ')}`);
    return ok;
  };
  const shaft = (h, at) => tale(`shaft at ${d.own(h.at).toArray().map((v) => v.toFixed(1)).join(' ')}, top ${d.own(h.top).y.toFixed(1)}, axis ${h.axis.x.toFixed(1)} ${h.axis.z.toFixed(1)},`, at, () => between(h, at)),
    scale = (from, at) => tale('scale', at, () => climb(from, at)),
    ring = (h) => tale('ring', h.at, () => pull(h));
  /** Go up between two walls until `at` is level, then off to it. */
  async function between(h, at) {
    if (!(await d.reach(h.at, '', null, { near: 0.4, quiet: true, most: 4 }))) return false;
    // First at the wall that isn't the one we are going over.
    let side = h.axis.dot(V(at.x - h.at.x, 0, at.z - h.at.z)) > 0 ? -1 : 1;
    const to = V(),
      aim = () => d.lean(to.copy(p.pos).addScaledVector(h.axis, side * 3), 1, false),
      again = async () => {
        d.press('jump', false);
        await d.frame();
        aim();
        d.press('jump');
      };
    aim();
    d.press('jump');
    let low = 0;
    for (let t = 0, n = 0; t < 5 + (at.y - h.at.y) * 1.2; t += 1 / HZ, n++) {
      if (p.pos.y > at.y + 0.25 && (p.move !== 'cling' || p.pos.y > at.y + 0.6)) break;
      aim();
      if (p.move === 'cling') {
        side = -side;
        await again();
      } else if (p.move === 'ledge') {
        if (Math.abs(p.ledge.lip.y - at.y) < 0.9) break;
        side = -side;
        await again();
      } else if (p.grounded) {
        if (++low > 40) break;
        if (!(n % 12)) await again();
      }
      await d.frame();
    }
    if (p.move === 'cling') {
      d.lean(at, 1, false);
      await again();
      d.lean(at, 1, false);
    }
    return over(at);
  }
  /** Nearly there: over the edge by whatever the hands find, and down on it. */
  async function over(at) {
    for (let t = 0; t < 3.4; t += 1 / HZ) {
      const far = Math.hypot(at.x - p.pos.x, at.z - p.pos.z);
      if (p.grounded && t > 0.1) break;
      d.lean(at, 1, p.move === 'air' && far < 1.2);
      if (p.move === 'ledge') d.press('jump', p.moveTime > 0.2 && Math.floor(t * HZ) % 4 < 2);
      else if (p.move === 'cling' || p.move === 'pole') d.press('jump', Math.floor(t * HZ) % 6 < 3);
      else if (p.vel.y < 0) d.press('jump', false);
      await d.frame();
    }
    d.still();
    return p.grounded && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < 1.8 && Math.abs(at.y - p.pos.y) < 1.1;
  }
  async function climb(from, at) {
    if (!(await d.reach(from, '', null, { near: 0.35, quiet: true, auto: false, most: 3 }))) return false;
    d.lean(at, 1, false);
    d.press('jump');
    for (let t = 0, n = 0; t < 4 + (at.y - from.y) / 2; t += 1 / HZ, n++) {
      d.lean(at, 1, p.pos.y > at.y - 0.2 && p.move === 'air');
      if (p.move === 'cling') d.press('jump', p.vel.y < 1 && n % 4 < 2);
      else if (p.move === 'ledge') d.press('jump', p.moveTime > 0.2 && n % 4 < 2);
      else if (p.grounded) {
        if (t > 0.3 && p.pos.y > at.y - 0.6) break;
        d.press('jump', n % 16 < 9);
      }
      await d.frame();
    }
    d.still();
    return p.grounded && Math.abs(at.y - p.pos.y) < 1 && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < 1.6;
  }
  /** Look for the ring and be pulled to it. */
  async function pull(h) {
    const was = d.tilt;
    d.tilt = -1;
    d.press('jump', false);
    if (p.grounded) d.still();
    for (let i = 0; i < (p.grounded ? 26 : 12) && !(i > 2 && p.reach?.target === h.e); i++) d.aim(h.e.pos), await d.frame();
    d.press('line');
    d.aim(h.e.pos);
    await d.frame();
    d.press('line', false);
    d.aim(h.e.pos);
    const held = await d.until(() => p.move === 'swing', 0.8);
    d.tilt = was;
    if (!held) return false;
    await d.until(() => p.move !== 'swing', 2.6);
    return p.pos.distanceTo(h.e.pos) < 4;
  }
  return { look, scales, shaft, scale, ring, glide: (from, at) => tale('glide', at, () => glide(from, at)) };
}
