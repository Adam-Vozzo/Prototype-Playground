// Runs every course in the Sampler with the real controller, driven through g.input the way a player drives it.
//   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/sampler.js
// Prints one row per course. A row that fails means a course in areas/sampler/* no longer matches how the hero moves.
const at = '/src/prototypes/underloom/areas/sampler/';
const plan = await import(at + 'plan.ts');
const parts = { chain: await import(at + 'chain.ts'), ladder: await import(at + 'ladder.ts'), frame: await import(at + 'frame.ts'), terrarium: await import(at + 'terrarium.ts') };
const p = g.player,
  i = g.input,
  V = p.pos.constructor,
  N = Math.PI,
  E = Math.PI / 2,
  rows = [];
// Set globalThis.ONLY to part of a name to run just those courses.
const only = globalThis.ONLY;
const check = (name, ok, note) => rows.push(`${ok ? ' ok ' : 'FAIL'}  ${name}: ${note}`);
const f1 = (v) => (Number.isFinite(v) ? v.toFixed(1) : 'never');
const where = () => p.pos.toArray().map(f1).join(', ') + ' ' + p.move;
const stop = () => {
  i.virtual.x = i.virtual.y = 0;
  i.virtual.down.clear();
};
const put = (x, y, z, yaw, wait = 0.3) => {
  stop();
  p.hp = p.hpMax = 5;
  p.thread = 9;
  p.vel.set(0, 0, 0);
  p.place(new V(x, y, z), yaw);
  g.rigging.reset(g);
  g.run(wait);
};
const tap = (a, s = 1 / 60) => {
  i.press(a);
  g.run(s);
  i.press(a, false);
};
let fell = false;
const until = (s, test, each) => {
  let t = 0;
  while (t < s) {
    if (each?.(t) === false) break;
    g.run(1 / 60);
    t += 1 / 60;
    fell ||= p.pos.y < g.area.floor;
    if (test()) return t;
  }
  return Infinity;
};
const face = (x, z) => (g.rigging.yaw = Math.atan2(x - p.pos.x, z - p.pos.z));
const course = async (name, run) => {
  if (only && !name.includes(only)) return;
  try {
    await run(name);
  } catch (e) {
    check(name, false, String(e));
  }
  stop();
  // Falling out of the world fades the screen in real time; let it finish, or the next course starts with the hands tied.
  if (fell) await new Promise((r) => setTimeout(r, 1100));
  fell = false;
};

/* ---- Running Stitch ---- */
{
  const d = plan.dashes;
  let edge = d.from;
  for (const gap of d.gaps) {
    const from = edge,
      how = gap <= 4 ? 'run' : gap <= 6 ? 'sprint' : 'sprint and air dash';
    edge -= gap + d.long;
    await course(`${gap} m gap, ${how}`, (name) => {
      put(d.x, 0, from + (gap === d.gaps[0] ? 6 : d.long - 0.4), N, 0.1);
      i.virtual.y = 1;
      if (gap > 4) i.press('dash');
      until(2, () => p.pos.z < from + 0.3);
      i.press('jump');
      if (gap > 6) {
        until(1, () => p.vel.y < 0.5);
        i.press('dash', false);
        g.run(1 / 60);
        i.press('dash');
      }
      const t = until(2.5, () => p.grounded && p.pos.z < from - 1, () => p.pos.y > -4);
      check(name, t < 9 && p.pos.y > -0.1, `landed at ${where()}, far edge is ${f1(from - gap)}`);
    });
  }
}
await course('heights: a jump makes 2 m, two hands make 3.5', (name) => {
  const a = plan.apron,
    west = a.x - a.w / 2;
  const up = (n) => {
    put(west + 5, 0, a.z + a.d / 2 - 1.5 - n * 2.9, -E);
    i.virtual.y = 1;
    g.run(0.12);
    i.press('jump');
    until(2, () => p.grounded && p.pos.y > 0.4);
    return p.pos.y;
  };
  const [two, more] = [up(3), up(6)];
  check(name, two > 1.9 && more > 3.4, `${f1(two)} and ${f1(more)}`);
});
await course('slopes: 45 is a floor, 60 is a wall', (name) => {
  const s = plan.slopes,
    crest = s.crest;
  const best = [15, 30, 45, 52, 60].map((deg, k) => {
    put(s.x - 5.2 + k * 2.6, 0, crest + 3 / Math.tan((deg * N) / 180) + 0.8, N, 0.1);
    i.virtual.y = 1;
    let top = 0;
    until(2.4, () => p.pos.y > 2.95, () => void (top = Math.max(top, p.pos.y)));
    return Math.max(top, p.pos.y);
  });
  check(name, best[2] > 2.9 && best[4] < 1.5, best.map(f1).join(' / '));
});
await course('stairs, both flights', (name) => {
  const s = plan.slopes,
    up = [3.4, -3.4].map((dx) => {
      put(s.x + dx, 0, s.crest - 7.8, 0, 0.1);
      i.virtual.y = 1;
      return until(3, () => p.pos.y > 2.95);
    });
  check(name, up.every((t) => t < 3), up.map(f1).join(' and ') + ' s');
});
await course('sprint 40 m, slide the tunnel, run out', (name) => {
  const l = plan.lane;
  put(l.x + 0.3, 0, l.from - 0.4, N, 0.1);
  i.virtual.y = 1;
  i.press('dash');
  const t = until(9, () => p.pos.z < -18.6);
  i.press('crouch');
  const u = until(4, () => p.pos.z < -28.8);
  check(name, t < 9 && u < 4, `${f1(t)} s to the tunnel, ${f1(u)} s through it`);
});
await course('the lift to the shelf at 8 m', (name) => {
  until(13, () => g.time % 12 < 0.3);
  put(-34.5, 0.45, -5.6, N, 0.2);
  const t = until(9, () => p.pos.y > 7.95);
  i.virtual.y = 1;
  until(2, () => p.pos.z < -11);
  stop();
  g.run(0.3);
  check(name, t < 9 && p.grounded && p.pos.y > 7.9, `${f1(t)} s, then ${where()}`);
});
await course('turning arm, pendulum, far shelf', (name) => {
  put(-34.5, 8, -15.2, N, 0.1);
  const arm = [...g.solids.movers].map((m) => m.node ?? m).find((n) => Math.abs(n.position.z + 23.5) < 0.1 && Math.abs(n.position.y - 8) < 0.1);
  const on = until(9, () => Math.abs(Math.sin(arm.rotation.y)) < 0.1);
  i.virtual.y = 1;
  i.press('jump');
  until(1.5, () => p.pos.z < -18);
  stop();
  g.run(0.3);
  const rode = p.grounded;
  // Half a turn later the same pad is on the far side, and the slab is on its way through the middle.
  until(9, () => p.pos.z < -27.4 && Math.cos(g.time * 0.55) ** 2 > 0.995);
  g.rigging.yaw = N;
  i.virtual.y = 1;
  until(0.5, () => p.pos.z < -29.9);
  i.press('jump');
  until(1.6, () => p.grounded && p.pos.z < -33, () => void face(-34.5, -36));
  stop();
  g.run(0.1);
  const swung = p.grounded && p.pos.z < -33 && p.pos.y > 7;
  until(8, () => Math.abs(p.pos.x + 34.5) < 1.5);
  i.virtual.y = 1;
  g.rigging.yaw = N;
  i.press('dash');
  until(1, () => p.pos.z < -36.2);
  i.press('jump');
  until(2, () => p.grounded && p.pos.z < -39, () => void face(-34.5, -42));
  check(name, on < 9 && rode && swung && p.pos.y > 7.9, `${rode ? 'rode' : 'missed'} the arm, ${swung ? 'rode' : 'missed'} the pendulum, ${where()}`);
});

/* ---- Ladder Stitch ---- */
await course('chimney to 14 m', (name) => {
  const x0 = -46.5,
    x1 = -43.5;
  put((x0 + x1) / 2, 0, -54.9, E);
  let right = 1;
  i.virtual.y = 1;
  tap('jump', 0.3);
  const t = until(14, () => p.pos.y > 14 && p.grounded, () => {
    g.rigging.yaw = right > 0 ? E : -E;
    if (p.move === 'cling') {
      right = -right;
      g.rigging.yaw = right > 0 ? E : -E;
      tap('jump', 0.16);
    } else if (p.pos.y > 13.4 && right < 0) right = 1;
  });
  check(name, t < 14, `${f1(t)} s, ${where()}`);
});
await course('four ledges to the tower top', (name) => {
  let ok = true,
    note = '';
  const z = -51.45,
    walk = (x, zz) => {
      until(2, () => Math.hypot(x - p.pos.x, zz - p.pos.z) < 0.15, () => {
        face(x, zz);
        i.virtual.y = 0.45;
      });
      i.virtual.y = 0;
      g.run(0.15);
    };
  put(-41.9, 0, -50, N);
  // From the middle of one, up and across to the next; the last leads on to the roof.
  const spots = [-1.9, 0.6, -1.4, 1.5].map((dx, k) => [-40 + dx, 2.8 + k * 2.8, z]).concat([[-38.5, 14, -53.4]]);
  for (const [x, h, zz] of spots) {
    face(x, zz);
    i.virtual.y = 1;
    i.press('jump');
    const t = until(3, () => p.grounded && p.pos.y > h - 0.1, () => void face(x, zz));
    i.press('jump', false);
    i.virtual.y = 0;
    g.run(0.1);
    note += ` ${f1(p.pos.y)}`;
    ok &&= t < 3;
    if (!ok) break;
    if (h < 14) walk(x, z);
  }
  check(name, ok, 'stood at' + note);
});
await course('web to the tower top', (name) => {
  put(-35.6, 0, -53.9, -E);
  i.virtual.y = 1;
  tap('jump', 0.3);
  const t = until(9, () => p.grounded && p.pos.y > 13.9);
  check(name, t < 9, `${f1(t)} s, ${where()}`);
});
await course('the giant ladder, rung by rung, to the nest', (name) => {
  put(-29.6, 0, -50.4, N);
  i.virtual.y = 0.4;
  i.press('jump');
  let best = 0;
  const t = until(45, () => p.pos.y > 25.9 && p.grounded, (s) => {
    best = Math.max(best, p.pos.y);
    // Up on every rung, then up again.
    i.virtual.y = p.move === 'pole' ? 1 : 0.35;
    i.press('jump', (s * 60) % 24 < 20);
    face(p.pos.y > 17 && p.pos.y < 22 ? -31.3 : -29.6, p.pos.y > 24.5 ? -54 : -51.7);
  });
  check(name, t < 45, `${f1(t)} s, best ${f1(best)}, ${where()}`);
});
await course('cork tower, climbing on thrown pins', (name) => {
  // Face of the cork at z -53.1. Three pins, thrown from whatever is underfoot, each two metres and a bit above the last.
  const throwAt = (h) => {
    g.rigging.yaw = N;
    g.rigging.pitch = -Math.atan2(h - (p.pos.y + 1.5), Math.abs(p.pos.z + 53.1));
    i.press('aim');
    g.run(0.35);
    g.rigging.yaw = N;
    i.press('aim', false);
    g.run(0.45);
  };
  put(-20.6, 0, -50.4, N);
  let stood = 0;
  for (let n = 0; n < 8 && p.pos.y < 16; n++) {
    throwAt(p.pos.y + 2.5);
    const pin = g.things.tagged('pin').filter((e) => e.bar).sort((a, b) => b.bar.a.y - a.bar.a.y)[0];
    if (!pin || pin.bar.a.y < p.pos.y + 1) break;
    const { a, b } = pin.bar;
    i.press('jump');
    const t = until(2, () => p.move === 'pole' && p.pole?.stance === 'stand' && p.pos.y > a.y - 0.5, () => {
      if (p.pole?.stance === 'hang') i.press('jump', (g.time * 60) % 20 < 10);
      g.rigging.yaw = Math.atan2(b.x - p.pos.x, b.z + 0.05 - p.pos.z);
      i.virtual.y = Math.min(1, Math.hypot(b.x - p.pos.x, b.z - p.pos.z));
    });
    stop();
    g.run(0.3);
    if (t > 2) break;
    stood = p.pos.y;
    // The one two below comes back to the hand.
    const old = g.things.tagged('pin').filter((e) => e.bar).sort((q, r) => q.bar.a.y - r.bar.a.y);
    if (old.length > 1) old[0].recall();
    g.run(0.6);
  }
  check(name, stood > 4, `stood on a pin at ${f1(stood)} m, ${p.pins} in hand, ${where()}`);
  for (const e of g.things.tagged('pin')) e.recall?.();
  g.run(1);
});
await course('updraft to 20 m', (name) => {
  const x = -31 - 17 + 34 + 4.4;
  put(x, 0, -51, 0, 0.1);
  i.press('jump');
  const t = until(14, () => p.pos.y > 21);
  i.virtual.y = 1;
  const u = until(5, () => p.grounded && p.pos.y > 19.8, () => void face(x + 5.4, -52));
  check(name, t < 14 && u < 5, `${f1(t)} s up, ${where()}`);
});

/* ---- Chain Stitch ---- */
await course('two swings to the landing', (name) => {
  const c = plan.chain,
    { rings } = parts.chain;
  put(c.x - 1, c.y, c.z, 0, 0.2);
  const aim = (r) => {
    g.rigging.yaw = Math.atan2(r.x - p.pos.x, r.z - p.pos.z);
    g.rigging.pitch = -Math.atan2(r.y - p.pos.y - 1.5, Math.hypot(r.x - p.pos.x, r.z - p.pos.z)) * 0.8;
  };
  aim(rings[0]);
  i.virtual.y = 1;
  i.press('dash');
  until(2, () => p.pos.x > c.x + c.w / 2 - 0.3);
  i.press('jump');
  g.run(0.12);
  const log = [];
  for (const [k, r] of rings.entries()) {
    const next = rings[k + 1] ?? { x: plan.landing.x, y: plan.landing.y, z: plan.landing.z };
    aim(r);
    g.run(1 / 60);
    aim(r);
    i.press('line');
    g.run(0.25);
    log.push(p.line ? p.move : 'missed');
    // Let go past the ring, on the way up.
    const out = (next.x - r.x) / Math.hypot(next.x - r.x, next.z - r.z);
    until(4, () => (p.pos.x - r.x) * out > 2 && p.vel.y > 5.5, () => void (g.rigging.yaw = Math.atan2(next.x - p.pos.x, next.z - p.pos.z)));
    i.press('line', false);
    g.run(1 / 60);
    i.press('jump', false);
    g.run(0.12);
  }
  g.rigging.yaw = Math.atan2(plan.landing.x - p.pos.x, plan.landing.z - p.pos.z);
  const t = until(4, () => p.grounded && p.pos.y > 7.9);
  check(name, t < 4, `${log.join(', ')}, ${where()}`);
});
await course('the long cable, nest to Hoop', (name) => {
  const { nest } = parts.ladder;
  put(nest.x - 1.2, nest.y, nest.z + 0.2, 0, 0.2);
  i.press('jump');
  until(1, () => p.move === 'pole');
  i.press('jump', false);
  const on = p.move;
  const t = until(30, () => p.pos.z > 38, () => void face(-5.4, 45.6));
  check(name, on === 'pole' && t < 30, `took hold as ${on}, ${f1(t)} s, ${where()}`);
});

await course('the short cable, landing to Terrarium', (name) => {
  const e = plan.landing;
  put(e.x + 1.6, e.y, e.z + 3.4, -0.47, 0.2);
  i.press('jump');
  until(1, () => p.move === 'pole');
  i.press('jump', false);
  const on = p.move;
  const t = until(20, () => p.pos.z > -21.4, () => void face(52, -20.6));
  stop();
  tap('crouch', 0.05);
  until(3, () => p.grounded);
  check(name, on === 'pole' && t < 20 && p.grounded && p.pos.y > -1, `took hold as ${on}, ${f1(t)} s, ${where()}`);
});

/* ---- Terrarium, pit ---- */
await course('Terrarium: down the ramp', (name) => {
  put(21.7, 0, 20, N, 0.1);
  i.virtual.y = 1;
  const t = until(12, () => p.pos.y < -10 && p.pos.z < -8.5, () => void (g.rigging.yaw = N));
  const low = where();
  check(name, t < 12, `${f1(t)} s, ${low}`);
});
await course('Terrarium: down the brass pole', (name) => {
  const { x, z } = plan.terrarium;
  put(x - 2, 0.05, z + 14, -E, 0.1);
  i.virtual.y = 0.6;
  tap('jump', 0.2);
  const on = until(2, () => p.move === 'pole');
  i.virtual.y = -1;
  const t = until(9, () => p.grounded);
  check(name, on < 2 && t < 9 && p.pos.y < -8, `${f1(t)} s, ${where()}`);
});
await course('the pit: stairs up', (name) => {
  put(10.1, -5.5, 7.6, N, 0.1);
  const at0 = where();
  i.virtual.y = 1;
  const t = until(6, () => p.pos.y > -0.1);
  check(name, t < 6, `${f1(t)} s from ${at0} to ${where()}`);
});
/* ---- French knots: every one can be walked, climbed or swung to, and rings when struck ---- */
const heard = new Set();
g.bus.on('bell', (b) => heard.add(b.source?.name));
const named = (id) => [...g.things.all].find((t) => t.name === id && !t.gone);
const ring = (id) => {
  const e = named(id);
  heard.delete(e.name);
  for (let k = 0; k < 4 && !heard.has(e.name); k++) {
    face(e.pos.x, e.pos.z);
    p.yaw = g.rigging.yaw;
    if (e.pos.y > p.pos.y + 1.5) tap('jump', 0.2);
    tap('strike');
    g.run(0.45);
  }
  return heard.has(e.name);
};
const walk = (x, z, s = 6, speed = 1) =>
  until(s, () => Math.hypot(x - p.pos.x, z - p.pos.z) < 0.5, () => {
    face(x, z);
    i.virtual.y = speed;
  });
await course('knot 1, up the blocks', (name) => {
  const a = plan.apron,
    [x, z] = [a.x - a.w / 2 + 1.8, a.z + a.d / 2 - 1.5];
  put(x, 0.5, z, N);
  i.virtual.y = 1;
  const t = until(9, () => p.pos.y > 3.9 && p.grounded, () => {
    g.rigging.yaw = N;
    i.press('jump', p.grounded || p.vel.y > 0);
  });
  walk(x - 0.4, z - 6.9 * 2.9, 1, 0.5);
  stop();
  check(name, ring('knot-1'), `${f1(t)} s up, ${where()}`);
});
await course('knot 2, at the back of the thimble', (name) => {
  const { thimble, ground } = parts.terrarium,
    out = (d) => [thimble.x + Math.sin(thimble.yaw) * d, thimble.z + Math.cos(thimble.yaw) * d];
  const [x, z] = out(5);
  put(x, ground(x, z) + 0.1, z, thimble.yaw + N);
  walk(...out(-0.7), 3);
  stop();
  check(name, ring('knot-2'), where());
});
await course('knot 4, up the climbing rings', (name) => {
  const e = plan.landing;
  put(e.x - 1, e.y, e.z, N);
  const got = [];
  const hops = [...g.things.tagged('anchor')].filter((a) => a.pos.z < -52).sort((a, b) => a.pos.y - b.pos.y);
  i.press('jump');
  g.run(0.15);
  i.press('jump', false);
  for (const h of hops) {
    // Tap: it pulls you in and throws you over the top.
    const aim = () => {
      g.rigging.yaw = Math.atan2(h.pos.x - p.pos.x, h.pos.z - p.pos.z);
      g.rigging.pitch = -Math.atan2(h.pos.y - p.pos.y - 1.5, Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z)) * 0.8;
    };
    aim();
    g.run(1 / 60);
    aim();
    tap('line', 0.05);
    until(1.6, () => !p.line && p.pos.distanceTo(h.pos) < 4);
    got.push(f1(p.pos.distanceTo(h.pos)));
    i.virtual.y = 1;
  }
  const b = named('knot-4').pos;
  until(3, () => p.grounded, () => {
    face(b.x + 0.8, b.z);
    i.press('jump', true);
  });
  stop();
  check(name, ring('knot-4'), `came within ${got.join(', ')} m of the rings, ${where()}`);
});
await course('knot 3, by gangway, rungs, ledge and drainpipe', (name) => {
  const w = [...g.things.all].find((t) => t.name === 'knot-3').pos;
  put(-54, 0, 31, -E, 0.1);
  i.virtual.y = 1;
  until(3, () => p.pos.x < -59.8);
  i.press('jump');
  until(2, () => p.grounded && p.pos.x < -63);
  i.press('jump', false);
  const start = parts.frame.bays[2],
    seg = parts.frame.bays[parts.frame.windowAt.seg],
    local = (s, x, z) => [s.x + Math.cos(s.yaw) * x + Math.sin(s.yaw) * z, s.z - Math.sin(s.yaw) * x + Math.cos(s.yaw) * z];
  walk(...local(start, -8.9, 2.9), 3);
  stop();
  g.run(0.2);
  const [x, z] = local(start, -8.9, 2.1),
    [inX, inZ] = local(start, -8.9, 0.3);
  const up = until(12, () => p.grounded && p.pos.y > 7.7, (s) => {
    // Straight up the rungs, and in over the edge from the last.
    if (p.pos.y > 6.4) face(inX, inZ);
    else face(x, z);
    i.virtual.y = p.move === 'pole' || p.pos.y > 6.4 ? 1 : Math.min(1, Math.hypot(x - p.pos.x, z - p.pos.z) * 2);
    i.press('jump', (s * 60) % 24 < 20);
  });
  i.press('jump', false);
  // North along the ledge, over the piece that has gone, round the buttress to the pipe.
  const north = () => (p.pos.x - start.x) * Math.cos(start.yaw) - (p.pos.z - start.z) * Math.sin(start.yaw);
  i.virtual.y = 1;
  until(4, () => north() > 1.6, () => void face(...local(start, 9, 0.35)));
  i.press('jump');
  g.run(0.1);
  until(2, () => p.grounded || p.pos.y < 6);
  i.press('jump', false);
  const over = p.pos.y > 7.5;
  walk(...local(start, 9, 0.6), 4);
  walk(...local(start, 11.6, 2.4), 3);
  walk(...local(seg, -11.6, 2.4), 3);
  walk(...local(seg, -8, 0.7), 3);
  walk(...local(seg, 0, 0.7), 5);
  until(5, () => p.move === 'pole', (s) => {
    face(...local(seg, 2.5, 0.55));
    i.virtual.y = 0.4;
    i.press('jump', s > 1 && (s * 60) % 50 < 6);
  });
  i.press('jump', false);
  i.virtual.y = 1;
  const climbed = until(14, () => p.pos.y > 17.9);
  // Off the pipe to the front of the sill, then in.
  face(...local(seg, 0, 0.75));
  i.press('jump');
  until(1.5, () => p.grounded, () => void face(...local(seg, 0, 0.75)));
  i.press('jump', false);
  walk(...local(seg, 0, 0.7), 1, 0.5);
  walk(w.x, w.z, 1.5, 0.5);
  stop();
  const rang = ring('knot-3');
  check(name, rang, `ledge ${f1(up)} s, gap ${over ? 'jumped' : 'missed'}, pipe ${f1(climbed)} s, ${where()}`);
});
await course('knot 5, up the needle', (name) => {
  const { along } = parts.frame.needleFrame(),
    foot = parts.frame.onNeedle((plan.linen.y + 30) / along.y + 1.5, 0.1);
  put(foot.x, foot.y, foot.z, Math.atan2(along.x, along.z), 0.1);
  i.virtual.y = 1;
  i.press('dash');
  const bell = [...g.things.all].find((e) => e.name === 'knot-5').pos;
  const t = until(30, () => Math.hypot(bell.x - p.pos.x, bell.z - p.pos.z) < 0.9, () => {
    // Aim at the bell; it hangs on the needle's own line.
    face(bell.x, bell.z);
  });
  stop();
  check(name, ring('knot-5') && t < 30, `${f1(t)} s, ${where()}`);
});

/* ---- getting about ---- */
await course('every station from the start, on foot, inside 20 s', (name) => {
  const pit = [[0, 20], [11, 12], [13.3, 3], [9, -8], [0.5, -12]],
    ways = {
      bench: [],
      beat: [],
      running: [[0, 44], [-12, 33], [-23, 32]],
      cross: [[0, 20]],
      terrarium: [[0, 44], [12.7, 32], [21, 32]],
      knot: pit,
      chain: [...pit, [0, -24], [0, -33], [17.8, -33.4], [22, -35]],
      ladder: [[0, 20], [-11, 12], [-13.3, 3], [-9, -8], [-0.5, -12], [0, -24], [0, -33], [-13, -33.4], [-13.2, -36.8], [-17, -45]],
    },
    s = g.area.spawns.start.pos,
    times = [];
  let good = true;
  for (const [id, way] of Object.entries(ways)) {
    const end = g.area.spawns[id].pos;
    put(s.x, s.y, s.z, N, 0.1);
    i.press('dash');
    i.virtual.y = 1;
    let t = 0;
    // Never a jump: this is the way for someone who has not learnt one yet.
    for (const [x, z] of [...way, [end.x, end.z]]) t += until(8, () => Math.hypot(p.pos.x - x, p.pos.z - z) < 1.2, () => void face(x, z));
    const ok = t < 20 && Math.abs(p.pos.y - end.y) < 1;
    good &&= ok;
    times.push(`${id} ${ok ? f1(t) : `LOST at ${where()}`}`);
  }
  check(name, good, times.join(', '));
});

/* ---- things that answer ---- */
const beside = (id, d = 1.1) => {
  const b = named(id).pos,
    f = g.solids.ray(b.clone(), new V(0, -1, 0), 9),
    floor = f ? f.point.y : b.y - 2;
  for (const a of [0, 1.57, 3.14, 4.71, 0.8, 2.4, 3.9, 5.5]) {
    const x = b.x + Math.sin(a) * d,
      z = b.z + Math.cos(a) * d,
      h = g.solids.ray(new V(x, b.y, z), new V(0, -1, 0), 9);
    if (h && Math.abs(h.point.y - floor) < 0.5 && g.solids.sight(new V(x, floor + 1, z), b.clone())) {
      put(x, floor + 0.02, z, a + N, 0.2);
      return;
    }
  }
};
/* ---- the Knot Garden's pairings ---- */
const G = plan.knot,
  beds = { fire: [G.x - 10.3, G.z + 5.6], spark: [G.x + 10.3, G.z + 5.6], oil: [G.x - 10.3, G.z - 5.6], metal: [G.x, G.z - 5.6], lamps: [G.x + 10.3, G.z - 5.6] };
/** What stands in a bed, by kind. */
const inBed = (id, kind) => [...g.things.all].filter((e) => !e.gone && e.kind === kind && !e.carriedBy && Math.abs(e.pos.x - beds[id][0]) < 5 && Math.abs(e.pos.z - beds[id][1]) < 4.6);
const lit = (e) => !e.gone && e.matter.heat >= 1;
const tidy = () => {
  beside('garden-reset');
  ring('garden-reset');
  Object.assign(p.matter, { wet: 0, heat: 0, charge: 0, snared: 0 });
  g.run(0.3);
};
/** Dummies don't bleed, so nothing announces it: listen at each one. */
const shocked = (e) => {
  const hit = e.hit;
  let n = 0;
  e.hit = (h, game) => ((n += h.kind === 'shock' ? 1 : 0), hit(h, game));
  return () => n;
};
const spot = (id, dx, dz, tx, tz, wait = 0.2) => put(beds[id][0] + dx, G.y, beds[id][1] + dz, Math.atan2(tx - dx, tz - dz), wait);
/** Turn until the middle of the view is on a point, the way a mouse does it. */
const aimAt = (v) => {
  const d = new V(),
    w = new V();
  for (let k = 0; k < 30; k++) {
    g.camera.getWorldDirection(d);
    w.copy(v).sub(g.camera.position);
    g.rigging.yaw += Math.atan2(Math.sin(Math.atan2(w.x, w.z) - Math.atan2(d.x, d.z)), Math.cos(Math.atan2(w.x, w.z) - Math.atan2(d.x, d.z)));
    g.rigging.pitch += Math.atan2(d.y, Math.hypot(d.x, d.z)) - Math.atan2(w.y, Math.hypot(w.x, w.z));
    g.run(1 / 60);
  }
};
/** Walk up to a thing, pick it up, come back to a spot and throw it at a point. */
const lob = (e, id, dx, dz, at, up = 0.02) => {
  put(e.pos.x + (dx > e.pos.x - beds[id][0] ? 0.55 : -0.55), e.pos.y > G.y + 1 ? G.y : e.pos.y, e.pos.z, 0, 0.05);
  face(e.pos.x, e.pos.z);
  p.yaw = g.rigging.yaw;
  g.run(0.1);
  if (e.pos.y > G.y + 1) {
    // On a shelf: jump for it.
    tap('jump', 0.22);
  }
  tap('use', 0.05);
  if (p.carrying !== e) return false;
  // Being put somewhere empties the hands, so step across instead.
  p.pos.set(beds[id][0] + dx, G.y + up, beds[id][1] + dz);
  p.vel.set(0, 0, 0);
  g.rigging.yaw = p.yaw = Math.atan2(at.x - p.pos.x, at.z - p.pos.z);
  g.run(0.2);
  aimAt(at);
  tap('strike', 0.05);
  return true;
};
/** Run on, writing down who catches light and when. */
const burnt = (s, each) => {
  const log = [],
    t0 = g.time,
    off = g.bus.on('ignite', ({ what }) => log.push({ what, t: g.time - t0 }));
  for (let t = 0; t < s; t += 0.1) {
    if (each?.(t) === false) break;
    g.run(0.1);
  }
  off();
  return log;
};
const inTurn = (log, all) => {
  const t = all.map((e) => log.find((l) => l.what === e)?.t ?? Infinity);
  return { ok: t.every((v, k) => Number.isFinite(v) && (!k || v > t[k - 1])), text: t.map(f1).join(', ') + ' s' };
};
await course('garden, fire: knocked coals light four curtains in turn, and the lint', (name) => {
  tidy();
  const rows = inBed('fire', 'gauze').sort((a, b) => b.pos.z - a.pos.z),
    lint = inBed('fire', 'lint');
  spot('fire', 3.25, 1.9, 0, 1.9);
  tap('strike');
  const log = burnt(14),
    r = inTurn(log, rows);
  check(name, rows.length === 4 && r.ok && lint.every((l) => log.some((x) => x.what === l)), `${r.text}; ${lint.filter((l) => log.some((x) => x.what === l)).length} of ${lint.length} lint`);
});
await course('garden, fire: a jar of water stops it half way', (name) => {
  tidy();
  const rows = inBed('fire', 'gauze').sort((a, b) => b.pos.z - a.pos.z),
    jar = inBed('fire', 'water')[0];
  spot('fire', 3.25, 1.9, 0, 1.9);
  tap('strike');
  g.run(0.6);
  // The jar goes in beside the third while the first is burning.
  const threw = lob(jar, 'fire', 3.1, -1.5, rows[2].pos.clone().setY(G.y + 0.9));
  const log = burnt(12);
  check(name, threw && !rows[3].gone && !lit(rows[3]) && rows[0].gone, `threw ${threw}; still hanging: ${rows.map((e, k) => (e.gone ? '' : k + 1)).filter(Boolean).join(' and ')}; ${log.length} more caught`);
});
await course('garden, oil: a thrown jar lights the gutter, the chests and both jars', (name) => {
  tidy();
  const [near, far] = inBed('oil', 'oil').filter((e) => e.pos.x < beds.oil[0]).sort((a, b) => a.pos.z - b.pos.z),
    spare = inBed('oil', 'oil').find((e) => e.pos.x > beds.oil[0]),
    pools = inBed('oil', 'slick').sort((a, b) => b.pos.x - a.pos.x),
    chests = inBed('oil', 'crate'),
    fire = inBed('oil', 'brazier')[0];
  const threw = lob(spare, 'oil', 2.6, 1.6, fire.pos.clone().setY(G.y + 0.6));
  const log = burnt(9),
    r = inTurn(log, pools),
    went = (e) => e.gone || log.some((l) => l.what === e);
  check(name, threw && r.ok && [near, far, ...chests].every(went), `gutter ${r.text}; jars ${went(near)} ${went(far)}; chests ${chests.filter(went).length} of 2`);
});
await course('garden, spark: one bulb shocks both dummies in the pool, and the other bulb is still there to do it again', (name) => {
  tidy();
  const felt = inBed('spark', 'target').map(shocked),
    pool = inBed('spark', 'puddle')[0];
  const says = [];
  for (let n = 0; n < 2; n++) {
    const bulb = inBed('spark', 'spark')[0];
    const threw = bulb && lob(bulb, 'spark', 2, -0.4, pool.pos.clone());
    g.run(1.6);
    says.push(!!threw && felt.length === 2 && felt.every((f) => f() === n + 1));
    if (!n) says.push(inBed('spark', 'spark').length === 1);
  }
  check(name, says.every(Boolean), `first ${says[0]}, spare left ${says[1]}, second ${says[2]}`);
});
await course('garden, metal: a bulb in the pool reaches the dummy at the far end, and you', (name) => {
  tidy();
  const dummy = inBed('metal', 'target')[0],
    felt = shocked(dummy),
    pool = inBed('metal', 'puddle')[0];
  // From the far end of the walk itself, so it comes back to whoever threw it.
  const threw = lob(inBed('metal', 'spark')[0], 'metal', 1.2, 0, pool.pos.clone(), 0.64);
  g.run(0.4);
  const [d, me] = [felt() > 0, p.hp < 5];
  // Off the iron, on dry slab, it passes you by.
  tidy();
  const again = inBed('metal', 'spark')[0];
  const still = shocked(inBed('metal', 'target')[0]);
  let where = null;
  const off = g.bus.on('break', ({ what, at }) => what === again && (where = at.clone()));
  const wet = inBed('metal', 'puddle')[0].pos.clone();
  wet.z += 0.9;
  lob(again, 'metal', -1.4, 3.4, wet);
  g.run(1.5);
  off();
  const inPool = where && Math.hypot(where.x - wet.x, where.z - wet.z + 0.9) < 1.7;
  check(name, threw && d && me && inPool && still() > 0 && p.hp === 5, `thrown along the walk: dummy ${d}, you on it ${me}; into the pool ${!!inPool}: dummy ${still() > 0}, you beside it ${p.hp < 5}`);
});
await course('garden, lamps: a pin cuts one down, and it lands alight', (name) => {
  tidy();
  const lamps = inBed('lamps', 'lamp').sort((a, b) => a.pos.x - b.pos.x),
    lint = inBed('lamps', 'lint')[0],
    oil = inBed('lamps', 'slick')[0],
    chests = inBed('lamps', 'crate');
  const log = [];
  for (const [k, l] of lamps.entries()) {
    spot('lamps', l.pos.x - beds.lamps[0], 3, l.pos.x - beds.lamps[0], -1.2);
    i.press('aim');
    aimAt(l.pos.clone().setY(l.pos.y + 0.26));
    i.press('aim', false);
    log.push(...burnt(k === 1 ? 2 : 3.5));
  }
  const went = (e) => e.gone || log.some((x) => x.what === e);
  check(name, lamps.every((l) => l.gone) && [lint, oil, ...chests].every(went), `lamps down ${lamps.filter((l) => l.gone).length}; lint ${went(lint)}, oil ${went(oil)}, chests ${chests.filter(went).length} of 2`);
});
await course('garden: a drum throws you up, and a bobbin too', (name) => {
  tidy();
  const drum = inBed('lamps', 'drum').sort((a, b) => b.radius - a.radius)[0];
  put(drum.pos.x, G.y + 2, drum.pos.z, N, 0);
  let top = 0;
  until(0.6, () => p.vel.y > 5);
  until(1, () => p.vel.y < 0, () => void (top = Math.max(top, p.pos.y - G.y - drum.height)));
  const bob = inBed('metal', 'bobbin')[0],
    small = inBed('lamps', 'drum').find((d) => d !== drum);
  put(small.pos.x - 6, G.y, small.pos.z + 3, 0, 0);
  bob.pos.set(small.pos.x, G.y + 2.2, small.pos.z);
  bob.vel.set(0, 0, 0);
  bob.body.wake();
  let high = 0,
    down = false;
  for (let t = 0; t < 1.6; t += 1 / 60) {
    g.run(1 / 60);
    down ||= bob.vel.y > 3;
    if (down) high = Math.max(high, bob.pos.y - G.y - small.height);
  }
  check(name, top > 2.4 && high > 1, `you ${f1(top)} m, the bobbin ${f1(high)} m`);
});

const rules = await import('/src/prototypes/underloom/sim/elements.ts');
await course('garden: a taut line is a wire', (name) => {
  const hurt = (tied) => {
    tidy();
    const bulb = inBed('spark', 'spark').sort((a, b) => b.pos.z - a.pos.z)[0];
    spot('spark', -1.6, 2.9, bulb.pos.x - beds.spark[0], bulb.pos.z - beds.spark[1]);
    aimAt(bulb.pos.clone().setY(bulb.pos.y + 0.2));
    if (tied) {
      i.press('line');
      const t = until(0.6, () => p.line?.target === bulb && p.line.mode !== 'fire');
      i.press('line', false);
      if (t > 0.6) return 'missed';
    }
    // The far end takes the shock; does the near one feel it?
    rules.applyElement(bulb, 'charge', 1, g);
    g.run(0.25);
    return 5 - p.hp;
  };
  const [loose, tied] = [hurt(false), hurt(true)];
  check(name, loose === 0 && tied === 1, `lost ${loose} without the line, ${tied} with it`);
});
await course('garden: thread tangles a Nib', async (name) => {
  tidy();
  const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
  const nib = await spawn(g, 'nib', new V(beds.metal[0], G.y + 0.05, G.z), {});
  put(beds.metal[0] - 5, G.y, G.z, E, 0.2);
  aimAt(nib.pos.clone().setY(nib.pos.y + 0.25));
  tap('line', 0.05);
  const caught = until(0.8, () => nib.matter.snared > 0.2) < 0.8;
  nib.gone = true;
  check(name, caught, `tangled ${caught}`);
});
await course('garden: pins stick in wood and not in iron, and fire frees what is tangled', (name) => {
  tidy();
  const stuck = (id, dx, dz, at) => {
    spot(id, dx, dz, at.x - beds[id][0], at.z - beds[id][1]);
    p.pins = Math.max(1, p.pins);
    const old = new Set(g.things.tagged('pin'));
    i.press('aim');
    aimAt(at);
    i.press('aim', false);
    g.run(0.5);
    return g.things.tagged('pin').some((e) => !old.has(e) && e.bar);
  };
  const wood = stuck('fire', 1.7, 3.4, new V(beds.fire[0] + 1.7, G.y + 1.6, beds.fire[1] + 2));
  const iron = stuck('metal', 0, 3.4, new V(beds.metal[0], G.y + 0.56, beds.metal[1] + 0.85));
  const cloth = inBed('fire', 'gauze').sort((a, b) => b.pos.z - a.pos.z)[0];
  rules.applyElement(cloth, 'snared', 1, g);
  g.run(0.1);
  const tangled = cloth.matter.snared;
  spot('fire', 3.25, 1.9, 0, 1.9);
  tap('strike');
  const log = burnt(1.5);
  const freed = tangled > 0.8 && cloth.matter.snared === 0 && log.some((l) => l.what === cloth);
  check(name, wood && !iron && freed, `pin holds in the frame ${wood}, in the iron ${iron}; tangled cloth burnt free ${freed}`);
});
await course('garden: a waxed dash puts you out', async (name) => {
  tidy();
  const { giveNotion } = await import('/src/prototypes/underloom/sim/notions.ts');
  const after = () => {
    put(G.x - 6, G.y, G.z, E, 0.1);
    p.matter.wet = 0;
    rules.applyElement(p, 'heat', 1, g);
    g.run(0.2);
    const before = p.matter.heat >= 1;
    i.virtual.y = 1;
    tap('dash', 0.05);
    stop();
    g.run(0.2);
    return before && p.matter.heat < 1;
  };
  const plain = after();
  p.matter.heat = 0;
  g.run(0.3);
  giveNotion(g, 'wax', 1, true);
  const waxed = after();
  giveNotion(g, 'wax', -1, true);
  Object.assign(p.matter, { wet: 0, heat: 0 });
  g.run(0.3);
  check(name, !plain && waxed, `out after a plain dash ${plain}, after a waxed one ${waxed}`);
});
await course('pit bells: five arrive, one bell sends them home', async (name) => {
  const all = ['nib', 'snips', 'shuttlejaw', 'beadle', 'heddle'],
    inPit = () => [...g.things.tagged('creature')].filter((c) => !c.gone && Math.hypot(c.pos.x - plan.cross.x, c.pos.z - plan.cross.z) < plan.cross.inner + 1);
  const before = inPit().length;
  for (const who of all) {
    beside('pit-' + who);
    ring('pit-' + who);
    await new Promise((r) => setTimeout(r, 150));
    g.run(0.1);
  }
  const came = inPit().map((c) => c.species ?? c.kind);
  g.run(3);
  beside('pit-home');
  ring('pit-home');
  g.run(0.3);
  check(name, came.length === 5 && inPit().length === before, `came: ${came.join(', ')}; left: ${inPit().length}`);
});
await course('the garden goes back', (name) => {
  const things = () => [...g.things.all].filter((e) => !e.gone && ['crate', 'gauze', 'lamp', 'brazier', 'drum', 'spark'].includes(e.kind) && Math.abs(e.pos.x - plan.knot.x) < 17 && Math.abs(e.pos.z - plan.knot.z) < 12);
  const n = things().length;
  for (const e of things().slice(0, 6)) e.gone = true;
  g.run(0.1);
  const fewer = things().length;
  beside('garden-reset');
  ring('garden-reset');
  g.run(0.2);
  check(name, fewer < n && things().length === n, `${n}, then ${fewer}, then ${things().length}`);
});
await course('the wall lends, and takes back', (name) => {
  const had = [...p.notions.values()].reduce((a, b) => a + b, 0);
  let x = -12;
  for (const n of [0, 1, 2]) {
    put(x - n * 2.6, 0, 55.9, 0, 0.3);
    tap('use', 0.05);
    g.run(0.5);
  }
  const worn = [...p.notions.values()].reduce((a, b) => a + b, 0);
  beside('sampler-giveback');
  ring('sampler-giveback');
  const after = [...p.notions.values()].reduce((a, b) => a + b, 0);
  check(name, worn > had && after === had, `${had}, then ${worn}, then ${after}`);
});
await course('the Beat: called by its bell, survived under cover', (name) => {
  beside('beat-bell', 1.9);
  ring('beat-bell');
  const called = g.cycle.phase;
  put(11.6, 0, 55.6, 0, 0.1);
  i.press('crouch');
  p.hp = p.hpMax;
  let worst = p.hpMax;
  until(90, () => g.cycle.phase === 'beat');
  const t = until(60, () => g.cycle.phase !== 'beat', () => void (worst = Math.min(worst, p.hp)));
  check(name, called === 'toll' && t < 60 && worst === p.hpMax, `${called}, ${f1(t)} s of Beat, lost ${p.hpMax - worst} stitches lying under the table`);
});
await course('the workbench opens', (name) => {
  const bench = [...g.things.all].find((e) => e.interact && /bench|wheel|tun/i.test(String(typeof e.interact.label === 'function' ? e.interact.label(g) : e.interact.label)) && Math.hypot(e.pos.x + 16.6, e.pos.z - 51.6) < 3);
  const el = document.querySelector('.ul-bench');
  bench?.interact.use(g);
  const open = !!el && !el.hidden;
  g.ui.bench?.();
  check(name, open, `${bench ? 'found it' : 'no bench to use'}, panel ${open ? 'open' : 'shut'}`);
});
await course('the gate leads home', (name) => {
  // Only ask where it goes: leaving would end the run.
  const go = g.go;
  let to = '';
  g.go = async (...a) => void (to = a.join(' '));
  put(0.7, 0, 53.4, 0, 0.2);
  tap('use', 0.05);
  g.run(0.5);
  g.go = go;
  check(name, to === 'selvage gate', to || 'nowhere');
});
stop();
return rows.join('\n') + `\n${rows.filter((r) => r.startsWith(' ok')).length} of ${rows.length} courses`;
