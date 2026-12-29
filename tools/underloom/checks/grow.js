// What the hero learns, finds and wears: every stitch with it and without it, how far the turn and the Ladder carry, and what each find adds up to.
// Run by scripts/test-underloom-grow.mjs. Everything goes through g.input, on a bare course.
const src = '/src/prototypes/underloom/';
const { Mason } = await import(src + 'areas/mason.ts');
const { thing } = await import(src + 'game/registry.ts');
const items = await import(src + 'sim/items.ts');
const sim = await import(src + 'sim/notions.ts');
const tuning = (await import(src + 'game/tuning.ts')).makeTuning();
const { stitches, heads } = await import(src + 'world/plan/stitches.ts');
const plans = (await import(src + 'world/plan/index.ts')).regions;
const p = g.player,
  i = g.input,
  V = p.pos.constructor,
  Node = g.scene.constructor,
  out = [];
const check = (name, value, lo = 1, hi = 1) => {
  const v = typeof value === 'number' ? +value.toFixed(3) : +!!value;
  out.push({ name, value: v, lo, hi, ok: v >= lo && v <= hi });
};
const rest = (ms = 15) => new Promise((r) => setTimeout(r, ms));

/** One thing that breaks shouldn't hide the rest. `--query part=far` for one of them. */
const only = new URLSearchParams(location.hash.split('?')[1]).get('part');
async function part(name, test) {
  if (only && only !== name) return;
  try {
    await test();
  } catch (e) {
    out.push({ name: `${name} stopped: ${e.stack?.split('\n').slice(0, 4).join(' ')}`, value: 0, lo: 1, hi: 1, ok: false });
  }
  stop();
}

/* ---- a course with nothing alive in it ---- */
g.things.clear(p);
g.area.update = undefined;
g.area.floor = -60;
g.ui.fade = async (mid) => void mid();
g.solids.clear();
const m = new Mason(g.solids, g.light),
  st = (solid = 'stone') => ({ tex: 'stone', solid, cell: 50 });
m.box(0, -1, 0, 160, 1, 160, st());
m.box(20, 0, 0, 1, 12, 10, st('cork')); // face at x = 19.5
for (const [k, tall] of [4.6, 5.6].entries()) m.box(-20 - k * 12, 0, 0, 4, tall, 4, st()); // one wall by itself, two heights
m.box(-20, 0, 20, 1, 20, 6, st()); // chimneys: 2.4 m, and 5 m
m.box(-23.4, 0, 20, 1, 20, 6, st());
m.box(-40, 0, 20, 1, 20, 6, st());
m.box(-46, 0, 20, 1, 20, 6, st());
m.box(-48, 0, 20, 1, 20, 6, st()); // and 7 m
m.box(-56, 0, 20, 1, 20, 6, st());
m.zone('water', 40, 0, -50, 12, 6, 12);
m.zone('wind', -60, 0, -60, 10, 30, 10, { way: [9, 0, 0], force: 9 });
await m.finish();
g.solids.tick(1 / 60);

const own = (...ids) => {
  p.lent = false;
  p.stitches = new Set(ids);
  sim.fitNotions(g);
  p.pins = p.pinsMax;
};
const stop = () => {
  i.virtual.x = i.virtual.y = 0;
  i.virtual.down.clear();
};
const tap = (a, s = 1 / 30) => {
  i.press(a);
  g.run(s);
  i.press(a, false);
};
const until = (s, test, each) => {
  for (let t = 0; t < s; t += 1 / 60) {
    each?.();
    g.run(1 / 60);
    if (test()) return t;
  }
  return Infinity;
};
/** Stand somewhere, facing a way, with nothing left over from the last test. */
const at = (x, y, z, yaw = 0, wait = 0.7) => {
  stop();
  p.place(new V(x, y, z), yaw);
  p.hp = p.hpMax;
  p.thread = p.threadMax;
  p.fumble = null;
  g.rigging.reset(g);
  g.rigging.yaw = yaw;
  g.run(wait);
};
const flat = (a) => Math.hypot(p.pos.x - a.x, p.pos.z - a.z);
const all = Object.keys(stitches);
const but = (id) => all.filter((s) => s !== id);
/** The same try, without the stitch and with it. Without: it must answer with the hand, and do nothing. */
const pair = (id, name, attempt, without = []) => {
  own(...but(id).filter((s) => !without.includes(s)));
  const no = attempt();
  check(`${name}: not learned, nothing happens`, no.did, 0, 0);
  check(`${name}: not learned, the hand still goes there`, no.fumbled);
  // Without the turn, where one press would do either.
  own(...all.filter((s) => !without.includes(s)));
  const yes = attempt();
  check(`${name}: learned, it does`, yes.did);
  check(`${name}: learned, no fumbling`, yes.fumbled, 0, 0);
};
const watch = (s, did, id, each) => {
  let seen = false,
    fumbled = false;
  until(s, () => false, () => {
    each?.();
    seen ||= did();
    fumbled ||= p.fumble?.id === id;
  });
  seen ||= did();
  return { did: seen, fumbled };
};

await part('stitches', async () => {
/* ---- each stitch, owned and not ---- */
pair('running', 'Running', () => {
  // On the ground a hand on the key is a sprint, and that is free: it is in the air that the line is missed.
  at(0, 0, 0);
  i.virtual.y = 1;
  tap('jump', 0.1);
  g.run(0.1);
  i.press('dash');
  const r = watch(0.3, () => p.move === 'dash', 'running');
  stop();
  return r;
});
pair('tacking', 'Tacking', () => {
  at(15, 0, 0, Math.PI / 2);
  i.press('aim');
  const r = watch(0.3, () => p.aiming, 'tacking');
  i.press('aim', false);
  g.run(0.5);
  for (const e of g.things.all) if (e.tags.has('pin')) e.gone = true;
  g.run(0.05);
  p.pins = p.pinsMax;
  return r;
});
await rest();
{
  const ring = thing('ring', new Node(), ['anchor'], new V(0, 7, 38));
  ring.radius = 0.3;
  ring.height = 0.3;
  ring.update = () => {};
  g.things.add(ring);
  pair('catch', 'Catch', () => {
    at(0, 0, 30);
    g.rigging.pitch = -0.5;
    g.run(0.1);
    i.press('line');
    const r = watch(0.6, () => p.move === 'swing', 'catch');
    stop();
    g.run(0.3);
    return r;
  });
  ring.gone = true;
}
pair('ladder', 'Ladder', () => {
  at(18.2, 0, 0, Math.PI / 2);
  i.virtual.y = 1;
  i.press('jump');
  let k = 0;
  const r = watch(0.9, () => p.move === 'cling', 'ladder', () => (k++ === 20 ? i.press('jump', false) : k === 24 && !p.stitches.has('ladder') && i.press('jump')));
  stop();
  return r;
});
pair('bell', 'Bell', () => {
  // On the ground first: what they had there is counted anew.
  at(0, 0, 0);
  at(0, 24, 0, 0, 0);
  g.run(0.3);
  i.press('jump');
  const r = watch(0.6, () => p.move === 'glide', 'bell');
  stop();
  return r;
}, ['bias']);
{
  let rung = 0;
  g.bus.on('toll', () => rung++);
  pair('toll', 'Toll', () => {
    at(0, 0, 0);
    rung = 0;
    tap('toll');
    return watch(0.8, () => rung > 0, 'toll');
  });
}
pair('wick', 'Wick', () => {
  at(0, 0, 0);
  if (p.flame) tap('wick'), g.run(0.5);
  p.fumble = null;
  tap('wick');
  const r = watch(0.6, () => !!p.flame, 'wick');
  if (p.flame) tap('wick'), g.run(0.3);
  return r;
});
await rest();
pair('plumb', 'Plumb', () => {
  at(40, 5.2, -50, 0, 0.6);
  i.press('crouch');
  const r = watch(1, () => !!p.deep, 'plumb');
  i.press('crouch', false);
  return r;
});
pair('bias', 'Bias', () => {
  at(0, 0, 0);
  i.press('jump');
  g.run(0.18);
  i.press('jump', false);
  g.run(0.03);
  i.press('jump');
  const r = watch(0.25, () => !!p.turn, 'bias');
  stop();
  g.run(1);
  return r;
});
{
  const post = thing('door', new Node(), [], new V(0, 0, 1.1));
  post.radius = 0.3;
  post.height = 1.6;
  post.update = () => {};
  let gone = 0;
  post.seam = { line: () => [new V(0, 0.3, 0.9), new V(0, 1.5, 0.9)], pulls: 5, open: () => !gone, undone: () => gone++ };
  g.things.add(post);
  pair('unpick', 'Unpick', () => {
    gone = 0;
    at(0, 0, 0);
    i.press('use');
    const r = watch(4, () => gone > 0, 'unpick');
    stop();
    return r;
  });
  post.gone = true;
  g.run(0.1);
}
await rest();
});

await part('far', async () => {
/* ---- one pin is a ladder ---- */
await part('pin', async () => {
  own('running', 'tacking');
  p.pins = p.pinsMax = 1;
  /** Look at the wall `up` metres from the soles, and let go. */
  const throwAt = (up) => {
    const to = new V(19.5, p.pos.y + up, p.pos.z),
      e = g.camera.position;
    g.rigging.yaw = Math.atan2(to.x - e.x, to.z - e.z);
    g.rigging.pitch = -Math.atan2(to.y - e.y, Math.hypot(to.x - e.x, to.z - e.z));
  };
  at(17, 0, 0, Math.PI / 2);
  i.press('aim');
  until(0.3, () => false, () => throwAt(1.9));
  i.press('aim', false);
  g.run(0.4);
  i.virtual.y = 1;
  g.rigging.yaw = Math.PI / 2;
  i.press('jump');
  until(1.2, () => p.move === 'pole');
  stop();
  g.run(0.2);
  const y0 = p.pos.y;
  const steps = [];
  let t = 0,
    laps = 0;
  for (; laps < 4 && p.move === 'pole'; laps++) {
    i.press('jump');
    g.run(0.06);
    i.press('aim');
    // At the height of one's own belt. At the feet it goes in where one looks, now that the picture keeps still by a wall, and one only hangs from it.
    t += 0.06 + until(0.8, () => p.vel.y < -0.5, () => throwAt(0.5));
    i.press('jump', false);
    i.press('aim', false);
    i.virtual.y = 0.4;
    t += until(1.2, () => p.move === 'pole' || p.grounded, () => (g.rigging.yaw = Math.PI / 2));
    stop();
    g.run(0.1);
    t += 0.1;
    steps.push(`${p.move}@${p.pos.y.toFixed(1)}`);
  }
  check(`one pin: four times up it (${steps.join(' ')})`, p.pos.y - y0, 6, 13);
  check('one pin: seconds for each', t / Math.max(1, laps), 0.4, 1.2);
  for (const e of g.things.all) if (e.tags.has('pin')) e.gone = true;
  g.run(0.05);
});

/* ---- what only a stitch opens ---- */
await part('seals', async () => {
  const { seal } = await import(src + 'sim/goods/seals.ts');
  const act = {
    thread: () => (i.press('use'), until(6, () => false)),
    bell: () => (tap('toll'), until(1.5, () => false)),
    glass: () => (tap('toll'), until(1.5, () => false)),
    wax: () => (p.flame || tap('wick'), until(5, () => false), p.flame && tap('wick')),
  };
  for (const [kind, id, solid] of [['thread', 'unpick', 0], ['bell', 'toll', 0], ['wax', 'wick', 1], ['glass', 'toll', 1]]) {
    let open = 0;
    const e = seal(g, kind, new V(0, 0, -30), { wide: 2.6, high: 2.6, yaw: Math.PI, open: () => open++ });
    g.things.add(e);
    const over = () => {
      at(0, 0, -32);
      i.virtual.y = 1;
      until(1.2, () => p.pos.z > -29);
      stop();
      return p.pos.z > -29;
    };
    own(...but(id));
    if (solid) check(`${kind}: stops you`, over(), 0, 0);
    at(0, 0, -31.2);
    act[kind]();
    stop();
    check(`${kind}: stays shut without '${id}'`, open, 0, 0);
    own(...all);
    at(0, 0, -31.2);
    act[kind]();
    stop();
    check(`${kind}: opens, once, with it`, open, 1, 1);
    if (solid) check(`${kind}: and you can walk through`, over());
    e.gone = true;
    g.run(0.1);
    await rest();
  }
});

/* ---- how far ---- */
own(...but('bell'));
/** Run off nothing, fall `drop`, and turn: `stick` 1 for across, 0 for up. */
const turn = (drop, stick) => {
  // The turn comes back on the ground.
  at(0, 0, -70);
  at(0, 60, -70, 0, 0);
  p.vel.set(0, 0, tuning.move.run);
  i.virtual.y = 1;
  until(4, () => 60 - p.pos.y >= drop);
  const y0 = p.pos.y,
    from = p.pos.clone();
  i.virtual.y = stick;
  i.press('jump');
  let top = y0,
    along = 0;
  until(6, () => p.vel.y < 0 && (stick ? p.pos.y <= y0 : true) && !!(top > y0 + 0.2), () => {
    top = Math.max(top, p.pos.y);
    along = flat(from);
  });
  stop();
  return stick ? along : top - y0;
};
for (const [drop, up, over] of [[5, 3.6, 6.9], [10, 6.7, 13.1], [20, 12.5, 24.3], [40, 21.2, 41.3]]) {
  check(`turn after ${drop} m: up, m`, turn(drop, 0), up * 0.93, up * 1.07);
  check(`turn after ${drop} m: across, m`, turn(drop, 1), over * 0.93, over * 1.14);
  await rest();
}
/** Up against one wall, a jump whenever the hero has hold of it. */
const alone = (x, tall) => {
  at(x + 2.7, 0, 0, -Math.PI / 2);
  i.virtual.y = 1;
  let k = 0;
  i.press('jump');
  until(6, () => p.grounded && p.pos.y > tall - 0.2, () => {
    k++;
    if (p.move === 'cling') i.press('jump', k % 16 < 8);
    else if (p.move !== 'ledge' && !p.grounded) i.press('jump');
    if (p.move === 'ledge') i.press('jump', k % 16 < 8);
    if (p.grounded && p.pos.y < 0.1) i.press('jump', k % 40 < 20);
  });
  const y = p.pos.y;
  stop();
  return y;
};
own('ladder');
check('Ladder: one wall alone goes up a 4.6 m edge, m', alone(-20, 4.6), 4.5, 4.7);
check('Ladder: and not a 5.6 m one, m', alone(-32, 5.6), 0, 5.2);
own();
check('without it, a 4.6 m edge is only a wall, m', alone(-20, 4.6), 0, 3.6);
await rest();
/** From wall to wall of a chimney, for five seconds. */
const chimney = (x, wide) => {
  own('ladder');
  at(x - wide / 2, 0, 20, Math.PI / 2, 0.8);
  g.rigging.yaw = 0;
  let side = -1,
    top = 0,
    since = 0;
  i.virtual.x = -side;
  i.press('jump');
  until(5, () => false, () => {
    g.rigging.yaw = 0;
    since++;
    top = Math.max(top, p.pos.y);
    if (p.move === 'cling' && since > 9) {
      i.press('jump', false);
      g.run(1 / 60);
      i.press('jump');
      side = -side;
      i.virtual.x = -side;
      since = 0;
    }
  });
  stop();
  return top;
};
check('Ladder: five seconds of a chimney 2.4 m wide, m up', Math.max(chimney(-20.5, 2.4), 0), 6, 20.5);
check('Ladder: and of one 5 m wide, still up, m', chimney(-40.5, 5), 3, 15);
check('Ladder: 7 m is too wide for one, m up', chimney(-48.5, 7), 0, 5.2);
/** The same with nothing but Jump, by somebody who began it facing the wall: what they see of it, and what their stick goes on meaning. */
{
  own('ladder');
  at(-20.5, 0, 20, Math.PI / 2, 0.8);
  i.device = 'pad';
  i.virtual.y = 1;
  i.press('jump');
  let top = 0,
    near = 0,
    all = 0,
    on = 0,
    bent = 0;
  // Still leaning on it while the picture comes round.
  until(0.7, () => false, () => {
    if (p.move !== 'cling') return;
    i.press('jump', false);
    bent = Math.max(bent, Math.abs(p.wish.z));
  });
  const round = Math.abs(g.rigging.yaw - Math.PI / 2);
  i.virtual.y = 0;
  until(4, () => false, () => {
    all++;
    top = Math.max(top, p.pos.y);
    if (g.camera.position.distanceTo(new V(p.pos.x, p.pos.y + 1, p.pos.z)) < 1.5) near++;
    i.press('jump', p.move !== 'cling' || ++on % 10 < 5);
  });
  stop();
  i.device = 'keys';
  check('Ladder: on Jump alone, four seconds of a chimney, m up', top, 10, 20.5);
  check('Ladder: the picture comes round to look along the walls, radians', round, 1, 2);
  check('Ladder: and that does not steer them: the stick bends by', bent, 0, 0.12);
  check('Ladder: time the camera spends in their back', near / all, 0, 0.1);
}
await rest();
});

await part('finds', async () => {
/* ---- finds ---- */
const { save } = g,
  kept = JSON.stringify(save);
const persist = g.persist;
g.persist = () => {};
save.kit = undefined;
save.notions = {};
save.stitches = [];
own();
{
  const seen = {};
  const everything = Object.values(plans).flatMap((r) => Object.values(r.rooms).flatMap((x) => x.items ?? []));
  for (const it of everything) seen[it.kind] = (seen[it.kind] ?? 0) + 1;
  for (const [kind, key] of [['patch', 'patches'], ['spool', 'spools'], ['temper', 'tempers'], ['pocket', 'pockets'], ['pin', 'pins']])
    check(`the plan has as many of '${kind}' as the hero can use`, seen[kind] ?? 0, items.totals[key], items.totals[key]);
  const named = [...new Set(everything.filter((x) => x.kind === 'notion').map((x) => x.what))];
  check(`every notion of the plan is made (${named.filter((id) => !sim.notions[id]).join(', ') || 'none missing'})`, named.filter((id) => !sim.notions[id]).length, 0, 0);
  const taught = new Set(everything.filter((x) => x.kind === 'stitch').map((x) => x.what));
  check(`every stitch is found somewhere (${all.filter((s) => !taught.has(s)).join(', ') || 'none missing'})`, all.filter((s) => !taught.has(s)).length, 0, 1);
}
const fuss = [];
const get = (kind, what, n = 1) => {
  for (let k = 0; k < n; k++) fuss.push(items.give(g, { kind, what }));
};
/** The sewing and the lessons, run through at a press a second. */
const through = async () => {
  let over = false;
  void Promise.all(fuss.splice(0)).then(() => (over = true));
  for (let k = 0; k < 4000 && !over; k++) {
    i.press('jump', k % 30 < 4);
    g.run(1 / 60);
    if (k % 3 === 0) await rest(0);
  }
  stop();
  g.run(0.2);
  return over;
};
check('health to begin with', p.hpMax, 5, 5);
check('thread to begin with', p.threadMax, 9, 9);
get('patch', '', 2);
check('two patches: the sewing ends', await through());
check('two patches are not a stitch', p.hpMax, 5, 5);
get('patch');
await through();
check('three are', p.hpMax, 6, 6);
check('and it fills them up', p.hp, 6, 6);
get('patch', '', items.totals.patches - 3);
get('spool', '', items.totals.spools);
get('temper', '', items.totals.tempers);
check('all the rest gets sewn', await through());
check('all sixteen patches', p.hpMax, 10, 10);
check('all six spools', p.threadMax, 15, 15);
check('the Crook, tempered five times', sim.TEMPER[items.growth(g).temper], 13, 13);
await rest();
check('no pins without Tacking', p.pinsMax, 0, 0);
get('pin');
check('a pin found before it goes up the sleeve', p.pinsMax, 0, 0);
get('stitch', 'tacking');
check('the lesson ends', await through());
check('Tacking comes with one, and there was one', p.pinsMax, 2, 2);
get('pin', '', items.totals.pins - 1);
check('seven at most', p.pinsMax, 7, 7);
await through();

/* ---- notions are chosen ---- */
const ids = Object.keys(sim.notions);
check('how many there are', ids.length, 24, 30);
for (const id of ids) sim.giveNotion(g, id, 1, true);
check('three pockets to begin with', p.notions.size, 3, 3);
check('a fourth is refused', sim.wear(g, ids[5], true) === 'full');
get('pocket', '', 5);
await through();
check('eight with every pocket', items.growth(g).room, 8, 8);
for (const id of ids) sim.wear(g, id, true);
check('and no more than eight', p.notions.size, 8, 8);
sim.wear(g, [...p.notions.keys()][0], false);
check('one off', p.notions.size, 7, 7);
for (const id of [...p.notions.keys()]) sim.wear(g, id, false);
check('all of them say what they do', ids.every((id) => sim.notions[id].name && sim.notions[id].effect && sim.notions[id].text && sim.notions[id].worn));

/* ---- heads ---- */
check('a head not found stays off', items.setHead(g, 'gaff'), 0, 0);
for (const id of Object.keys(heads)) if (id !== 'plain') get('head', id);
await through();
check('every head goes on', Object.keys(heads).every((id) => items.setHead(g, id) && p.crook === id));
{
  const times = {};
  for (const id of Object.keys(heads)) {
    items.setHead(g, id);
    at(0, 0, 0);
    tap('strike');
    times[id] = p.attack?.dur ?? 0;
    g.run(1);
  }
  check('and each has its own time', new Set(Object.values(times).map((t) => t.toFixed(2))).size, Object.keys(heads).length, Object.keys(heads).length);
}
g.persist = persist;
Object.assign(save, JSON.parse(kept));
});

return out;
