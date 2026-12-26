/**
 * What the game asks to hear, and whether anybody has made it. An unknown name is silence and not an error, so nobody notices: eleven fights had no warning at all.
 * Nothing is played: names are written down as they are asked for, on the way into the player.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/voices.js --query "who=snarl,snell,treadler"
 *   node tools/underloom/shot.mjs --area sampler --spawn opening --script tools/underloom/checks/voices.js --query part=opening
 *
 * who: which fights (default: every one). Each is gone through move by move on a bare floor, every phase, with everything that can be said in it: waking, warnings,
 * being caught, struck soft and hard, thrown down, turning, its end, and parting. fight=60 adds that many seconds of the careful hero, for what a body plays by itself.
 * slow=1.6 is the setting for longer warnings: the sound has to be as long as the warning then, and the blow to land after it.
 * Fails for a name nobody has made, for a second warning (an animal's own cry) over the first, for a warning that isn't there when the blow is announced, and for one that goes on when the move has been broken off.
 * part=opening flies the opening and walks from the Heap to the town: names only.
 * For every blow, too: does it make a sound, that somebody has made, when and where it lands? And does the warning come from where the body is, all the way through?
 * part=loud puts every warning through the game's own player into a file nobody hears, ten metres off, against that phase's music (stepped back, as it does) and
 *   room: 6 dB or more over them, in its first 0.3 s and at its loudest. Everything at once from close by must not clip. And no sound may outlast what it belongs to.
 * part=live: the player as it runs in this browser, at the pace of the clock, with a meter where the loudspeaker would be: does a warning get there, in time?
 *   For Firefox, which can't do part=loud: node tools/underloom/firefox.mjs --only firefox --area sampler --script tools/underloom/checks/voices.js --query part=live
 * part=ready: how long from walking in until a fight has its voice, and what that costs the frame.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  { bank } = await import('/src/prototypes/underloom/audio/bank/index.ts'),
  p = g.player,
  asked = new Map(),
  out = [];
let bad = 0,
  where = '',
  heard = [],
  trail = [];
const say = (ok, s) => {
  if (!ok) bad++;
  out.push(`${ok ? 'ok  ' : 'BAD '} ${s}`);
};
const real = { ...g.sound };
const note = (name, how) => {
  const e = asked.get(name) ?? asked.set(name, { n: 0, where: new Set(), how }).get(name);
  e.n++;
  e.where.add(where);
};
g.sound.play = (name, at, o) => (note(name, 'play'), heard.push({ name, t: g.time, o, at: typeof at === 'function' ? at : at?.clone?.() }), real.play(name, at, o));
g.sound.loop = (name, at, o) => (note(name, 'loop'), real.loop(name, at, o));
g.sound.layer = (name, v, at) => (v > 0 && note(name, 'layer'), real.layer(name, v, at));
const cut = [];
if (real.cut) g.sound.cut = (name) => (cut.push({ name, t: g.time }), real.cut(name));
/** Layers that go by another name in the player (sound.ts). */
const made = (n) => !!bank[{ beat: 'beat.drone' }[n] ?? n];
const list = (all) => all.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([n, e]) => `  ${made(n) ? '     ' : 'SILENT'} ${n.padEnd(24)} ${e.how.padEnd(5)} ${String(e.n).padStart(4)}x  ${[...e.where].slice(0, 5).join(', ')}`);

if (q.get('part') === 'opening') {
  const i = g.input;
  g.drawing = false;
  g.ui.fade = async (mid) => void (await mid());
  if (!visit) {
    where = 'the flight';
    const home = g.go.bind(g);
    let went = null;
    g.go = async (...a) => ((went = a), true);
    let finger = 0;
    for (let k = 0; k < 60 * 170 && !went; k++) {
      if (k % 40 === 0) await new Promise((r) => setTimeout(r, 1));
      const f = p.flight;
      if (f?.on) {
        i.virtual.y = 1;
        if (p.grounded && k % 40 === 0) i.press('jump'), (finger = 0.25);
        if (!p.grounded && !f.holds && finger <= 0 && p.vel.y < 2) i.press('jump'), (finger = 9);
        if (f.holds && finger > 1 && p.vel.y > 7) finger = 0;
        if (finger > 0) finger -= 1 / 60;
        else i.press('jump', false);
      }
      g.run(1 / 60);
    }
    i.press('jump', false);
    i.virtual.y = 0;
    g.go = home;
    if (went) await g.go(...went);
    say(!!went, 'the flight ends in the Heap');
  }
  const d = await drive({ stitches: '', budget: +(q.get('budget') ?? 240) });
  const rooms = ['thrums.heap', 'thrums.combings', 'thrums.stair', 'thrums.knot', '+running', 'thrums.slipway', 'drifts.tollroad', 'selvage.town'].filter((r) => r[0] === '+' || d.w.atlas.rooms.has(r));
  where = 'on foot';
  g.save.events['#snarl'] = 1;
  await d.start('thrums.heap');
  await d.through(rooms.slice(1));
  // What the hero does with their hands, once each.
  where = 'the hands';
  for (const k of ['strike', 'jump', 'dash', 'crouch', 'lens', 'mend', 'aim', 'line', 'wick', 'toll'])
    for (let n = 0; n < 2; n++) (i.press(k), await d.wait(0.35), i.press(k, false), await d.wait(0.5));
  out.push(...list([...asked]), d.report ? JSON.stringify(d.report()) : '');
  return out.join('\n');
}

const src = '/src/prototypes/underloom/bosses/',
  { bosses, planOf } = await import(src + 'index.ts');
if (q.get('part') === 'loud') {
  const { bakeSound } = await import('/src/prototypes/underloom/audio/bake.ts'),
    { landings } = await import('/src/prototypes/underloom/bosses/landing.ts'),
    { record: through } = await import('/tools/underloom/listen/player.js'),
    { overall, windows } = await import('/src/prototypes/underloom/audio/loud.ts'),
    // Where it is fought: for the echo, and the bed under it.
    AT = {
      snarl: ['thrums', [30, 20, 30]],
      tinea: ['moth', [40, 20, 40]],
      treadler: ['treadles', [30, 20, 40]],
      pike: ['treadles', [40, 16, 40]],
      carder: ['drifts', [40, 16, 40]],
      murrey: ['dye', [30, 14, 30]],
      dowager: ['creel', [36, 24, 36]],
      provost: ['harness', [36, 24, 36]],
      reader: ['cards', [30, 16, 30]],
      kite: ['crown', [80, 50, 80]],
      snell: ['reed', [60, 40, 60]],
    },
    OPEN = new Set(['kite', 'snell']),
    SR = 32000,
    /** `music`: where its slider is. `cues`: [when, name, metres, lasts]. */
    record = (who, phase, seconds, music, cues, wet) => {
      const [region, size] = AT[who] ?? ['thrums', [30, 20, 30]];
      return through(T, { seconds, music, wet, place: phase ? { region, room: region + '.x', size, open: OPEN.has(who) } : null, boss: phase ? [who, phase] : null, ready: cues.map(([, name, , lasts]) => ({ name, lasts })), cues: cues.map(([at, name, far, lasts]) => [at, (s) => s.play(name, new T.Vector3(0, 0, -far), { lasts })]) });
    };
  for (const who of (q.get('who') ?? bosses.join()).split(',')) {
    const plan = await planOf(who),
      wet = who === 'treadler' || who === 'pike',
      // Nobody has written anything for the Straw Man: he isn't in the game, and stands in a quiet yard.
      tune = who !== 'straw',
      close = [];
    /** Until it is 45 dB under its loudest. */
    const length = (name, lasts) => {
      const w = windows(bakeSound(name, 0, 32000, lasts).x, 32000, 0.03, 0.01),
        top = Math.max(...w);
      return w.findLastIndex((v) => v > top - 45) * 0.01 + 0.03;
    };
    const longest = { wake: plan.wakes, turn: plan.turns, end: plan.ends, settle: plan.ends, squeeze: Math.max(0, ...plan.phases.flatMap((f) => Object.values(f.moves).map((m) => m.holds?.every ?? 0))), hurt: 0.4, armour: 0.4, down: 1.2 },
      over = [];
    for (const [n, most] of Object.entries(longest)) {
      const name = `boss.${who}.${n}`;
      if (bank[name] && length(name, n === 'wake' ? most : undefined) > most + 0.5) over.push(`${n} ${length(name).toFixed(2)} s of ${most}`);
    }
    for (const [n, { moves }] of plan.phases.entries()) {
      const cues = [];
      let t = 4;
      for (const [id, m] of Object.entries(moves)) {
        const name = `boss.${who}.${id}`;
        if (!bank[name]) continue;
        cues.push([Math.ceil(t / 0.04) * 0.04, name, 10, m.tell]);
        t += m.tell + 1.2;
        const l = length(name, m.tell);
        if (l > m.tell) over.push(`${id} ${l.toFixed(2)} s of ${m.tell}`);
        for (const b of landings(who, id, m)) {
          const ends = m.active * b.when + length(b.name, b.lasts);
          if (ends > m.active + 0.5) over.push(`${b.name} goes on for ${(ends - m.active).toFixed(2)} s after ${id}`);
        }
      }
      if (!cues.length) {
        say(false, `${plan.name} ${n + 1}: no warnings to measure`);
        continue;
      }
      const under = await record(who, n + 1, t, tune ? 0.3 : 0, [], wet),
        full = await record(who, n + 1, t, tune ? 0.6 : 0, [], wet),
        alone = await record(who, 0, t, 0, cues, wet),
        // In their faces, with everything else that can happen in the same moment. Thrown down is after the blow: what is struck back in time doesn't land.
        blows = Object.entries(moves).map(([id, m]) => landings(who, id, m).map((b) => [m.tell + b.when * m.active, b.name, 2.5, b.lasts])),
        all = await record(who, n + 1, t, tune ? 0.6 : 0, cues.flatMap(([at, name, , lasts], i) => [...blows[i].map(([d, ...b]) => [at + d, ...b]), [at, name, 2.5, lasts], ...['hurt', 'armour'].map((k, i) => [at + 0.12 + i * 0.2, `boss.${who}.${k}`, 2.5]), [at + 0.4, 'hit', 1], [at + lasts + 0.6, `boss.${who}.down`, 2.5], [at + lasts, 'hurt', 1]]).sort((a, b) => a[0] - b[0]), wet),
        low = overall(under.x.slice(2 * SR), SR),
        rows = cues.map(([at, name, , lasts]) => {
          const cutout = alone.x.slice(at * SR, (at + lasts) * SR),
            w = windows(cutout, SR, 0.2, 0.05);
          return { id: name.split('.')[2], first: Math.max(...w.slice(0, 3)) - low, most: Math.max(...w) - low };
        });
      const weak = rows.filter((r) => r.first < 6 || r.most < 6);
      say(!weak.length, `${plan.name} ${n + 1}: music and room ${low.toFixed(1)} dB under a warning, ${overall(full.x.slice(2 * SR), SR).toFixed(1)} otherwise. Warnings over that, at 10 m, first 0.3 s / loudest: ${rows.map((r) => `${r.id} ${r.first.toFixed(1)}/${r.most.toFixed(1)}`).join(', ')}`);
      // Which move it was, for whoever has to turn something down.
      const top = all.x.reduce((m, v, i) => (Math.abs(v) > Math.abs(all.x[m]) ? i : m), 0) / SR,
        [from, during] = cues.findLast(([at]) => at <= top) ?? [0, ''];
      close.push(all.peak);
      if (all.peak >= 1) over.push(`${during.split('.')[2]} is at its loudest ${(top - from).toFixed(2)} s after it begins`);
    }
    say(close.every((v) => v < 1), `${plan.name}: everything at once from 2.5 m peaks at ${close.map((v) => v.toFixed(2)).join(', ')}`);
    say(!over.length, `${plan.name}: nothing outlasts what it belongs to${over.length ? ': ' + over.join('; ') : ''}`);
  }
  return out.join('\n') + `\n${bad ? bad + ' wrong' : 'all well'}`;
}

const { yard } = await import(src + 'yard.ts'),
  { play } = await import(src + 'bot.ts'),
  { random } = await import('/src/prototypes/underloom/look/noise.ts'),
  { landings } = await import(src + 'landing.ts');
g.drawing = false;
if (q.get('part') === 'ready') {
  const nap = () => new Promise((r) => setTimeout(r));
  for (const who of (q.get('who') ?? bosses.join()).split(',')) {
    const f = await yard(g, who, false),
      words = f.words();
    // Putting up the yard has nothing to do with it: let that die down.
    for (const t = performance.now(); performance.now() - t < 1500; ) await nap();
    // And the same without asking for anything: what this machine stops for by itself.
    let quiet = 0;
    for (let t = performance.now(), was = t; performance.now() - t < 1500; was = performance.now()) await nap(), (quiet = Math.max(quiet, performance.now() - was));
    const t0 = performance.now();
    let call = 0,
      gap = 0,
      n = 0,
      done = false;
    for (let was = t0; !done && performance.now() - t0 < 20000; n++) {
      const a = performance.now();
      done = g.sound.ready(words);
      const b = performance.now();
      call = Math.max(call, b - a);
      await nap();
      gap = Math.max(gap, performance.now() - was);
      was = performance.now();
    }
    const all = words.filter((v) => bank[v.name]).length;
    // The first time each is played its samples are handed to the sound card's side.
    const c = new OfflineAudioContext(1, 32000, 32000),
      long = Math.max(...words.map((v) => v.lasts ?? 0)),
      t1 = performance.now();
    c.createBuffer(1, Math.round(long * 32000), 32000).copyToChannel(new Float32Array(Math.round(long * 32000)), 0);
    say(done && call < 16 && gap < 16, `${who}: ${all} sounds ready ${((performance.now() - t0) / 1000).toFixed(2)} s after being asked for; asking costs ${call.toFixed(1)} ms at most, the longest stop was ${gap.toFixed(1)} ms (${quiet.toFixed(1)} before asking), handing over the longest warning ${(performance.now() - t1).toFixed(1)} ms; ${(g.sound.state().shelf.bytes / 1e6).toFixed(1)} MB on the shelf`);
  }
  return out.join('\n') + `\n${bad ? bad + ' wrong' : 'all well'}`;
}
if (q.get('part') === 'live') {
  const join = AudioNode.prototype.connect;
  let meter = null;
  AudioNode.prototype.connect = function (to, ...a) {
    if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) join.call(this, (meter = Object.assign(this.context.createAnalyser(), { fftSize: 2048 })));
    return join.call(this, to, ...a);
  };
  g.save.settings.music = 0;
  // Nor the bed under it, which the slider leaves alone: whatever goes round and round is let go of.
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) {
    if (this.loop) queueMicrotask(() => this.disconnect());
    return start.apply(this, a);
  };
  dispatchEvent(new Event('pointerdown'));
  const nap = () => new Promise((r) => setTimeout(r, 4)),
    buf = new Float32Array(2048),
    db = () => (meter.getFloatTimeDomainData(buf), 10 * Math.log10(buf.reduce((s, v) => s + v * v, 0) / buf.length + 1e-10));
  /** The game for so long, as fast as the clock goes. `each` gets the time. */
  const live = async (seconds, each) => {
    for (let t0 = performance.now(), done = 0; done < seconds; await nap()) {
      const now = (performance.now() - t0) / 1000;
      if (now > done) (g.run(Math.min(0.05, now - done)), (done = now), each?.(now));
    }
  };
  await live(1);
  if (meter?.context.state !== 'running') return `BAD  the sound isn't running in this browser: ${meter?.context.state}`;
  for (const who of (q.get('who') ?? bosses.join()).split(',')) {
    const f = await yard(g, who, false),
      plan = await planOf(who),
      late = [],
      times = [];
    p.lent = false;
    p.hp = p.hpMax = 99;
    // In the game its room has stood for a while by the time anybody is in it.
    while (!g.sound.ready(f.words())) await live(0.1);
    f.wake();
    for (let k = 0; k < 60 && f.stage !== 'roam' && f.stage !== 'warn'; k++) await live(0.1);
    for (const [ph, { moves }] of plan.phases.entries())
      for (const id of ph ? [] : Object.keys(moves)) {
        // The game stands still until what went before has died away. If something goes on and on, it gets half a second to finish it in.
        let before = 0;
        for (let k = 0; k < 6; k++) {
          for (let t0 = performance.now(), quiet = t0; performance.now() - quiet < 150 && performance.now() - t0 < 3000; await nap()) if ((before = db()) > -58) quiet = performance.now();
          if (before <= -58) break;
          await live(0.5);
        }
        let first = 0,
          silent = 0,
          most = -99;
        f.begin(id);
        await live(0.45, (t) => {
          const v = db();
          most = Math.max(most, v);
          if (!first) v > Math.max(-50, before + 6) ? (first = Math.max(t, 0.001)) : (silent = t);
        });
        // Nobody listened between the two if the whole page stood still.
        times.push(`${id} ${first - silent > 0.05 ? (silent * 1000).toFixed(0) + ' to ' : ''}${(first * 1000).toFixed(0)} ms, ${most.toFixed(0)} dB`);
        if (!first || silent > 0.12) late.push(id);
        f.down(0.2);
      }
    say(!late.length, `${plan.name}: heard at the loudspeaker after ${times.join('; ')}`);
  }
  return out.join('\n') + `\n${bad ? bad + ' wrong' : 'all well'}`;
}
for (const who of (q.get('who') ?? bosses.join()).split(',')) {
  asked.clear();
  (g.save.settings.assist ??= {}).slow = +(q.get('slow') ?? 1);
  const plan = await planOf(who),
    strike = (e, kind = 'strike') => e.hit?.({ kind, damage: 1, from: p, at: e.pos.clone(), dir: new T.Vector3(0, 0, 1), knock: 1 }),
    rows = [],
    fresh = async (seen) => {
      const f = await yard(g, who, seen);
      p.lent = false;
      p.stitches = new Set(plan.owns);
      p.hp = p.hpMax = 99;
      f.rand = random(7);
      const { at, yaw } = f.ring.mark(f.ring.has(who) ? who : who + '.floor');
      p.place(at.clone().add(new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(5)), yaw + Math.PI);
      where = 'waking';
      f.wake();
      for (let n = 0; n < 60 && f.stage !== 'roam' && f.stage !== 'warn'; n++) g.run(0.1);
      await new Promise((r) => setTimeout(r));
      return f;
    };
  let f = await fresh(false);
  const landed = [],
    over = new Map();
  let moved = [];
  for (let ph = 0; ph < plan.phases.length; ph++) {
    const moves = plan.phases[ph].moves;
    for (const id of Object.keys(moves)) {
      where = `${ph + 1}.${id}`;
      p.hp = 99;
      heard = [];
      const n = f.moves;
      f.begin(id);
      const dur = f.dur0,
        tells = heard.filter((h) => h.o?.lasts);
      rows.push({ ph: ph + 1, id, dur, tell: tells[0]?.name, lasts: tells[0]?.o.lasts, ok: tells.length === 1 && made(tells[0].name) && Math.abs(tells[0].o.lasts - dur) < 0.02 });
      // Where it comes from while it warns: `at` is a question, asked again every frame.
      const from = tells[0]?.at;
      trail = [];
      const look = () => typeof from === 'function' && f.stage === 'warn' && f.id === id && trail.push(from().clone());
      look();
      // Struck too soon, and shut.
      g.run(0.1);
      for (const { e } of f.parts) strike(e);
      const want = landings(who, id, moves[id]),
        due = [];
      let blow = 0;
      for (let k = 0; k < 400 && (f.stage === 'warn' || f.stage === 'blow' || f.stage === 'holds') && f.moves < n + 4; k++) {
        look();
        const before = f.stage;
        g.run(0.02);
        if (before === 'warn' && f.stage !== 'warn' && !blow) blow = g.time;
        if (blow && !due.length) for (const l of want) due.push([l.name, blow + l.when * moves[id].active]);
      }
      // Whatever else was heard meanwhile that this check hasn't made happen itself.
      for (const h of heard) if (h.t < (blow || Infinity) - 0.03 && h.name !== `boss.${who}.${id}` && !/\.(hurt|armour|squeeze|wake|turn)$|^(hit|hurt|step|hero|land|jump)/.test(h.name)) over.set(h.name, (over.get(h.name) ?? new Set()).add(id));
      const off = due.filter(([name, t]) => !made(name) || !heard.some((h) => h.name === name && Math.abs(h.t - t) < 0.05)),
        // Struck back before it came: then there is nothing to land.
        back = heard.some((h) => h.name === `boss.${who}.down` && h.t <= blow + 0.03),
        own = !want.length && heard.some((h) => h.t >= blow - 0.03 && /^(pluck|thunder)$/.test(h.name) && made(h.name));
      landed.push({ id: `${ph + 1}.${id}`, ok: back || (blow > 0 && !off.length && (want.length > 0 || own)), why: back ? 'struck back' : !blow ? 'never came' : off.length ? off.map((o) => `${o[0]} is due at ${(o[1] - blow).toFixed(2)}, came ${heard.filter((h) => h.name === o[0]).map((h) => (h.t - blow).toFixed(2))}`).join(' ') : want.length || own ? '' : 'nothing' });
      if (trail.length > 1) {
        const ys = trail.map((v) => v.y - f.hero.pos.y),
          side = Math.max(...trail.map((v) => Math.hypot(v.x - trail[0].x, v.z - trail[0].z)));
        moved.push(`${id} ${ys[0].toFixed(1)}>${Math.max(...ys).toFixed(1)}>${ys.at(-1).toFixed(1)}, ${side.toFixed(1)}`);
      } else moved.push(`${id} stands still`);
      for (const { e } of f.parts) strike(e);
    }
    where = `${ph + 1}`;
    // Broken off in the middle of a warning.
    const id = Object.keys(moves)[0];
    f.begin(id);
    g.run(0.25);
    heard = [];
    cut.length = 0;
    f.down(1);
    rows.push({ ph: ph + 1, id: id + ', broken off', dur: f.dur0, ok: cut.length === 1, tell: cut.length ? 'stops' : 'goes on' });
    g.run(0.3);
    for (const { e } of f.parts) strike(e), strike(e, 'plunge');
    f.wound(1e6);
    for (let k = 0; k < 90 && f.stage === 'turns'; k++) g.run(0.1);
    await new Promise((r) => setTimeout(r));
  }
  for (let k = 0; k < 60 && f.stage !== 'over'; k++) g.run(0.1);
  where = 'parting';
  f = await fresh(true);
  f.settle();
  g.run(4);
  if (q.get('fight')) {
    where = 'a fight';
    f = await yard(g, who, false);
    p.hp = p.hpMax = 9;
    p.thread = 6;
    f.rand = random(3);
    const r = await play(g, f, 'careful', +q.get('fight'));
    out.push(`     ${who}: ${r.how} after ${r.seconds} s`);
  }
  const mute = landed.filter((l) => !l.ok);
  say(!mute.length, `${plan.name}: ${landed.length - mute.length} of ${landed.length} blows are heard when they land${mute.length ? ': ' + mute.map((l) => l.id + ' ' + l.why).join('; ') : ''}`);
  say(!moved.some((m) => /still/.test(m)), `${plan.name}: while it warns, how high over the hero it comes from, first, most and last, and how far it goes sideways, m: ${moved.join('; ')}`);
  const two = [...over.keys()].filter((n) => /\.(tell|alert|warn|call|cry)$/.test(n));
  say(!two.length, `${plan.name}: ${two.length ? 'warns twice at once: ' + two.map((n) => `${n} in ${[...over.get(n)].join(', ')}`).join('; ') : 'one warning at a time'}${over.size ? `; besides, during warnings: ${[...over].map(([n, ids]) => `${n} (${[...ids].join(', ')})`).join('; ')}` : ''}`);
  const silent = [...asked].filter(([n]) => !made(n));
  say(!silent.length, `${plan.name}: ${asked.size} names, ${silent.length} with nothing behind them`);
  const off = rows.filter((r) => !r.ok);
  say(!off.length, `${plan.name}: ${rows.length - off.length} of ${rows.length} warnings are there, last as long as the warning and stop when it is broken off${off.length ? ': ' + off.map((r) => `${r.ph}.${r.id} ${r.tell ?? 'nothing'}`).join('; ') : ''}`);
  out.push(...list([...asked]));
}
return out.join('\n') + `\n${bad ? bad + ' wrong' : 'all well'}`;
