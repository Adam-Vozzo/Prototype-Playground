/**
 * How it starts. Ten seconds of dark and a bell; then a needle to stand on, and under it, in the white, a town nobody has coloured in yet
 * (town.ts). A thread strung with bells goes down its street, under the washing, over the gate and through the eye it is moored by; round in the white,
 * where the great wheel comes out of the mist with the whole town inside it, and in between its spokes; round in the west and home over the toll arch,
 * along the alley, to the square where somebody is waiting: the way one walks in on a good while later, on one's own feet.
 * Half a minute for whoever flies well, and never much over one for anybody. One key does everything (player/flight.ts). The bells play the tune that is
 * everywhere in the valley short of one note, and here it has all of them, until the last one, which hangs at the top of the best jump there is.
 *
 * What holds it together is the thread, and that somebody has the other end of it. It wants one to come: the next bell calls whoever dawdles, whoever stands
 * about is plucked off their feet, and when it has gone on long enough the tune runs home by itself. Each time the tune comes round the big bell answers, and
 * the white gives up a little more of the town. And it is all there is: who sinks under it, or goes off into the white, is in white, and comes out of the
 * white again over the thread.
 */
import * as T from 'three';
import type { Area, Game, V3 } from '../../game/types';
import type { Mason } from '../mason';
import type { Loom } from '../../game/game';
import { h, useStyles } from '../../../../lib/dom';
import { TUNE } from '../../audio/score';
import { air } from '../../look/air';
import { worldMaterial } from '../../look/materials';
import { shines } from '../../people/snell-body';
import { chemistry } from '../../sim/elements';
import { fitNotions } from '../../sim/notions';
import { directorOf } from '../../story/scenes';
import type { Stage } from '../../story/director';
import { palettes } from '../palettes';
import { along, needle, onNeedle } from './needle';
import { deck, raise, townShape } from './town';

/**
 * Where the bells hang, from the middle of the town's deck. Six to the tune, and four tunes, so that the last is the last note of it. Down the street and
 * under the washing, between the eaves; out over the square and the gate, up and through the heddle's eye; round, and back between the spokes of the great
 * wheel; out in the west, in over the toll arch, and along the alley to the corner of the square. The last is over the square itself. A 1: it hangs between
 * walls, and one is led right up to it.
 */
const way: [x: number, y: number, z: number, close?: 1][] = [
  [1, 27, 112],
  [4, 18, 82],
  [9, 10, 56],
  [6.5, 4.6, 38, 1],
  [3.8, 3.2, 23, 1],
  [3.7, 3.3, 10, 1],
  [4.3, 6, -6],
  [3, 13, -24],
  [-6, 23, -34, 1],
  [-16.4, 33, -43.4, 1],
  [-25, 40, -59],
  [-32, 35, -72],
  [-25, 30, -86],
  [-13.5, 27, -89],
  [-12.4, 25, -78],
  [-12, 23.6, -67],
  [-10.7, 22.4, -49.7, 1],
  [-25, 20, -29],
  [-41, 16, -5],
  [-38, 13, 13],
  [-22.5, 9, 12.4, 1],
  [-11, 4, 13.4, 1],
  [3, 4, 11.5, 1],
  [4, 18, -4],
];
const BELLS = way.length;
/** Which of them hangs between the spokes of the great wheel. */
const WHEEL = 16;
/** How near one has to come: a bell between the houses wants to be flown at, not over. */
const wide = (i: number) => (way[i][3] ? 3.4 : 5.5);
/** Semitones under or over the bell as it was cast, tune by tune. */
const KEYS = [-12, -7, -5, 0];
/** Where the thread runs on to, past the last bell: up into the white, where something has the other end. */
const ON = new T.Vector3(70, 130, -40).add(deck);
/** Where somebody is waiting for it: at the far side of the square, small, for whoever comes round the corner. */
const HIM = new T.Vector3(3.6, 0.05, -19.5).add(deck);
/** Where the picture is taken from as the thread goes, and when he speaks. */
const CORNER = new T.Vector3(2.7, 5.8, 13).add(deck),
  /** Seen from him: the arch of the north gate stands round his head. */
  NEAR_HIM = new T.Vector3(0.45, 0.75, 4.6),
  /** Where he looks when he would rather not look. */
  ASIDE = new T.Vector3(-9, 2.4, 1.2),
  /** What it looks at, over his feet: the wheel stands above the gate. */
  AT_HIM = new T.Vector3(0, 2.3, 0);
/** Seconds without a bell after which the next one calls. */
const CALL = 4.5,
  /** Seconds of standing quite still, and of standing at all, after which the thread takes one along. */
  QUIET = 8,
  STOOD = 15,
  /** Seconds from the first throw to the last bell, flown well. */
  WELL = 25,
  /** Seconds of it altogether, standing about and all: then the bells that are left ring themselves, and there is only the last. */
  LONG = 48,
  /** How much harder than any other the last throw goes. */
  GIFT = 1.25;
/** Under the town, from its deck: this far down one is in the white in any case. */
const SUNK = -12;
/** Where there is still anything, from the deck: x, z, x, z. */
const ALL = [-85, -135, 65, 160] as const;
/** The white: how near it begins and where it is all there is, first and last. */
const MIST: [near: number, far: number][] = [[10, 135], [palettes.dream.fogNear + 4, palettes.dream.fogFar + 30]];
/** As far up as the picture looks past somebody standing, radians. */
const LOW = -0.42;
/** Over the end of the alley: where one comes in again when there is only the last bell. */
const HOME = new T.Vector3(3.5, 24, 24).add(deck),
  /** Metres from the last bell within which it may end. */
  HERE = 34;
/** Seconds the white takes to close, and to open again. */
const CLOSE = 0.75,
  OPEN = 1.1;
const UP = new T.Vector3(0, 1, 0);
const SAFFRON = new T.Color(0xd8922a),
  RUST = new T.Color(0xb1583a),
  TAIL = 44, // pieces of gathered thread, at most
  PIECE = 0.42;

interface Ringer {
  at: V3;
  mesh: T.Mesh;
  /** Seconds since it rang, 9 when it hasn't. */
  rung: number;
}

export async function opening(game: Game, m: Mason): Promise<Area> {
  needle(m);
  const shape = await townShape(game.signal),
    town = shape && raise(game, m, shape, HIM),
    // Somebody to say it. He comes while one is away behind the wheel: flying out over the square, one finds it empty.
    { person } = await import('../../people/people'),
    him = await person(game, 'snell', HIM, 0);
  him.interact = undefined;
  let there = false;
  // Nothing has ever lain about here, so what is kicked up is hardly there either.
  const { fx } = game,
    burst = fx.burst;
  fx.burst = (name, at, o) => burst.call(fx, name, at, name === 'dust' ? { ...o, color: 0xf0e9dc, size: (o?.size ?? 1) * 0.5 } : o);
  // What he wears is dove grey by daylight. Here it is the one deep colour there is; what cuts stays bright.
  const skin = him.skin!;
  shines(skin)(0.25, 0);
  // He says one thing here, and that at the end: not good evening to whoever flies by.
  const live = him.update.bind(him),
    hushed = Object.create(game, { ui: { value: Object.create(game.ui, { busy: { value: true } }) } }) as Game;
  him.update = (dt) => live(dt, hushed);

  /* ---------- the bells ---------- */

  const spots = way.map(([x, y, z]) => new T.Vector3(x, y, z).add(deck)),
    geo = bellShape(),
    mat = worldMaterial(null, {}),
    bells: Ringer[] = [];
  spots.forEach((at, i) => {
    const mesh = new T.Mesh(geo, mat);
    mesh.position.copy(at);
    mesh.scale.setScalar(i === BELLS - 1 ? 2.2 : 1);
    m.group.add(mesh);
    bells.push({ at, mesh, rung: 9 });
  });

  const start = onNeedle(86, 0.05);
  const root = start.clone().add(new T.Vector3(0, 0.05, 0));
  const spawn = { pos: start, yaw: Math.atan2(-along.x, -along.z) };

  // The mouse turns the picture from the first light on, caught or not.
  game.input.loose = true;
  let phase: 'wait' | 'dark' | 'fly' | 'snip' | 'over' = 'wait',
    at = 0,
    all = 0, // seconds since it got light
    flown = 0,
    still = 0, // seconds on some ledge
    quiet = 0, // and those of them without a finger on anything
    under = 0, // seconds down there, or out there
    lost = -1, // seconds since the white closed, -1 when it is open
    clear = 0, // how much of the town it has given up, 0..1
    final = 0, // seconds since there was only the last bell
    answer = 0, // seconds until the big bell answers
    stop = -9, // where the picture comes up against the ground
    tugged = 9, // seconds since the thread was pulled at the other end
    told = 0, // which keys: 1, 2
    thrown = 0,
    lately = 0, // seconds since the last bell
    called = 0,
    cut = false;
  // Nothing to count and one key to press, so no instruments, and one button for a thumb.
  const closed = new AbortController(),
    screen = game.renderer.domElement.parentElement!;
  useStyles('.ul.is-opening .ul-hud{opacity:0}.ul.is-opening .ul-thumb:not(.ul-thumb-jump,.ul-thumb-menu){display:none}', closed.signal);
  screen.classList.add('is-opening');
  const dark = h('div', { class: 'ul-fade is-in' });
  game.renderer.domElement.after(dark);
  dark.style.transitionDuration = '0ms';

  /* ---------- the thread: ahead, and what has been gathered of it behind ---------- */

  const tail: V3[] = [],
    a = new T.Vector3(),
    b = new T.Vector3(),
    q = new T.Vector3(),
    rest = new T.Vector3();
  function draw(dt: number) {
    const { strokes } = chemistry(game),
      p = game.player,
      hand = q.copy(p.pos).setY(p.pos.y + 0.7);
    // From the hand to the next bell, and from bell to bell, as far as the white lets it be seen.
    // Once it is cut, what is left of it is drawn away upwards.
    if (cut) rest.lerp(ON, Math.min(1, dt * 1.5));
    else rest.copy(bells[BELLS - 1].at);
    for (let i = cut ? BELLS : at; i < Math.min(BELLS + 1, at + 9); i++) {
      const from = i === BELLS ? rest : i ? bells[i - 1].at : root,
        to = bells[i]?.at ?? ON,
        n = 7,
        sag = i === BELLS - 1 ? 0 : 1.1,
        // Somebody at the other end: it runs down the thread to whoever has been standing about.
        pull = i <= at + 1 ? Math.exp(-tugged * 2.4) * 0.9 : 0;
      for (let k = 0; k < n; k++) {
        const u = k / n,
          v = (k + 1) / n;
        a.lerpVectors(from, to, u).y -= sag * 4 * u * (1 - u) + (Math.sin(game.time * 1.3 + i + u * 5) * 0.12 + Math.sin(tugged * 21 + u * 9) * pull) * u * (1 - u) * 4;
        b.lerpVectors(from, to, v).y -= sag * 4 * v * (1 - v) + (Math.sin(game.time * 1.3 + i + v * 5) * 0.12 + Math.sin(tugged * 21 + v * 9) * pull) * v * (1 - v) * 4;
        strokes.line(a, b, i <= at + 1 ? 0.2 : 0.12, 'thread', 0, SAFFRON, 0.95 * Math.min(1, (at + 9 - i) / 4), 0);
      }
    }
    const want = Math.min(TAIL, Math.round(at * 1.5));
    if (!cut) while (tail.length < want) tail.push((tail[tail.length - 1] ?? hand).clone());
    let last = cut ? null : hand;
    for (let i = 0; i < tail.length; i++) {
      const t = tail[i];
      // It sinks a little and swims a little, and comes along behind.
      t.y -= dt * (cut ? 0.9 : 1.4);
      t.x += Math.sin(i * 0.6 - game.time * 5) * dt * 0.7;
      t.z += Math.cos(i * 0.5 - game.time * 4.2) * dt * 0.7;
      if (last) {
        a.copy(t).sub(last);
        const d = a.length();
        if (d > PIECE) t.copy(last).addScaledVector(a, PIECE / d);
        strokes.line(last, t, 0.09, 'thread', 0, i % 7 < 1 ? RUST : SAFFRON, 0.95, 0.12);
      }
      last = t;
    }
  }
  function ring(i: number, full: boolean) {
    const r = bells[i];
    r.rung = lately = called = 0;
    // A tune is round.
    if (i % 6 === 5 && i < BELLS - 1) answer = 0.55;
    const note = KEYS[Math.floor(i / 6)] + TUNE[i % 6] - 12;
    game.sound.play('bell-high', r.at, { pitch: 2 ** ((note + 7) / 12), gain: full ? 1 : 0.35 });
    if (!full) return;
    game.sound.play('hero.gather', r.at, { gain: 0.6 });
    game.fx.burst('notion', r.at, { count: 7, color: 0xe9b44c, speed: 4 });
    game.fx.burst('ring', r.at, { count: 1, size: 1.4 });
  }

  /** How far the white lets one see: `veil` 1, and it is all there is. */
  function mist(veil: number) {
    const [a, b] = MIST,
      k = veil * veil * (3 - 2 * veil);
    air.uFogRange.value.set((a[0] + (b[0] - a[0]) * clear) * (1 - k), (a[1] + (b[1] - a[1]) * clear) * (1 - k) ** 2 + 2.5 * k);
  }
  /** Out at the bottom of it and in at the top: over the thread again, a little before what is next, going its way. In the white nobody sees it done. */
  function again() {
    const p = game.player,
      flight = p.flight!,
      { rigging } = game as Loom;
    let i = Math.min(at, BELLS - 2);
    while (way[i][3]) i--;
    const from = at === BELLS - 1 ? HOME.clone() : bells[i].at.clone(),
      to = at === BELLS - 1 ? bells[at].at : bells[i + 1].at,
      dir = to.clone().sub(from).setY(0).normalize();
    if (at < BELLS - 1) from.addScaledVector(dir, -12).y += 9;
    const heading = Math.atan2(dir.x, dir.z),
      turn = Math.atan2(Math.sin(heading - rigging.yaw), Math.cos(heading - rigging.yaw)),
      move = new T.Matrix4()
        .makeTranslation(from)
        .multiply(new T.Matrix4().makeRotationY(turn))
        .multiply(new T.Matrix4().makeTranslation(p.pos.clone().negate()));
    flight.carry(from, dir.multiplyScalar(8).setY(-5));
    p.yaw = heading;
    rigging.shift(move, turn);
    for (const t of tail) t.applyMatrix4(move);
    under = still = quiet = called = 0;
    stop = -9;
  }

  /** The next bell, by itself and not loud: come on. */
  function call() {
    const r = bells[at];
    r.rung = tugged = 0;
    game.sound.play('bell-high', r.at, { pitch: 2 ** ((KEYS[Math.floor(at / 6)] + TUNE[at % 6] - 5) / 12), gain: 0.8 });
    game.sound.play('line-latch', game.player.pos, { pitch: 0.7, gain: 0.4 });
    game.fx.burst('ring', r.at, { count: 1, size: 2.2 });
    game.fx.burst('notion', r.at, { count: 3, color: 0xe9b44c, speed: 2 });
  }

  /* ---------- what happens ---------- */

  async function begin(s: Stage) {
    s.finally(() => {
      dark.style.transitionDuration = '1400ms';
      dark.classList.remove('is-in');
      game.sound.layer('wind', 0.35);
    });
    await s.wait(1.6);
    s.sound('bell-low');
    // For whoever has the sound off: ten seconds of dark are ten seconds of a broken screen otherwise.
    void s.caption('A bell, a long way down.', 5.2);
    await s.wait(3.1);
    s.sound('bell-low');
    await s.wait(3.1);
    // And a small one, quite close. It is on her head.
    s.sound('bell-high', null, { gain: 0.5 });
    void s.caption('And a small one. That one is yours.', 1.8);
    await s.wait(1.9);
  }
  /** Nobody to be seen: she is somewhere up there, and stays there. */
  function away(s: Stage) {
    const p = game.player;
    p.node.visible = false;
    p.place(HIM.clone().setY(HIM.y + 60), 0);
    s.every(() => p.vel.set(0, 0, 0));
    s.finally(() => (p.node.visible = true));
  }
  /** The cut, and him. Not a word yet, so no bars either. */
  async function meet(s: Stage) {
    const p = game.player,
      scale = game.cheats.timescale;
    s.finally(() => (game.cheats.timescale = scale));
    game.cheats.timescale = 0.16;
    // From behind her, a little to one side, wherever there is room for it and he can be seen: her going on up without the thread, and stopping, as anything does;
    const top = p.pos.clone().setY(p.pos.y + 1.5),
      face = HIM.clone().setY(HIM.y + 2.4),
      from = CORNER.clone();
    // (and of those the one with the least before him: no bell, no rope, no edge of a roof)
    let least = Infinity;
    for (const turn of [0.3, -0.3, 0.5, -0.5, 0.1, 0.7, -0.7, 0.9, -0.9, 1.1, -1.1]) {
      const back = q.copy(top).sub(HIM).setY(0).normalize().applyAxisAngle(UP, turn),
        room = game.solids.sweep(top, back, 8, 0.4);
      if (room < 5 || !game.solids.sight(b.copy(top).addScaledVector(back, room - 0.4), face)) continue;
      const line = new T.Line3(b.clone(), face);
      let before = bells.some((r) => line.closestPointToPoint(r.at, true, a).distanceTo(r.at) < 1.6) ? 3 : 0;
      for (const [x, y] of [[0, 2.9], [0, 2.3], [0, 1.5], [0, 0.7], [0.5, 1.9], [-0.5, 1.9]]) if (town?.crossed(line.start, a.set(HIM.x + x, HIM.y + y, HIM.z).addScaledVector(back, 0.6))) before++;
      if (before < least) from.copy(line.start);
      least = Math.min(least, before);
      if (!before) break;
    }
    await s.shot(from, p, { fov: 54, over: 0.9 });
    await s.wait(0.7);
    game.cheats.timescale = 0.4;
    await s.wait(0.5);
    // and then what is under her: the square, and who stands at the end of it.
    await s.shot(from, face, { fov: T.MathUtils.radToDeg(2 * Math.atan(8 / from.distanceTo(face))), over: 1.3, drift: face.clone().sub(from).setLength(0.5) });
    await s.wait(0.5);
    dark.style.background = '#f8f4ec';
    dark.style.transitionDuration = '600ms';
    dark.classList.add('is-in');
    await s.wait(0.8);
    game.cheats.timescale = scale;
    away(s);
    him.play('fold');
    await s.shot(HIM.clone().add(NEAR_HIM), HIM.clone().add(AT_HIM), { fov: 48, drift: new T.Vector3(0, 0, -0.06) });
    dark.classList.remove('is-in');
    await s.wait(1.7);
  }
  async function ask(s: Stage) {
    away(s);
    await s.shot(game.camera.position.clone(), HIM.clone().add(AT_HIM), { fov: 48, drift: new T.Vector3(0, 0, -0.06) });
    await s.caption('‘I am so sorry.’', 2.3);
    await s.wait(0.5);
    await s.caption('‘I am going to cut your thread. Would you mind?’', 3.6);
    // He is too polite to watch himself do it, and looks away: and so one sees, from the side, what he has for a bill.
    him.gaze = HIM.clone().add(ASIDE);
    await s.wait(1.5);
    // The stitches go, and with them all that was only drawn.
    s.sound('snips-snip', HIM);
    await s.over(2.1, (k) => town?.undo(k));
    dark.style.background = '';
    dark.style.transitionDuration = '500ms';
    dark.classList.add('is-in');
    await s.wait(0.8);
  }
  async function finish() {
    phase = 'snip';
    const p = game.player;
    cut = true;
    p.flight?.end();
    game.sound.play('moment.snip', p.pos);
    game.sound.layer('wind', 0);
    game.hitstop(0.14);
    game.fx.burst('thread', p.pos.clone().setY(p.pos.y + 0.8), { count: 16, color: 0xe9b44c, speed: 3 });
    // One wakes with less than one will ever have again.
    game.save.flags.torn = 1;
    fitNotions(game);
    game.done('#opened');
    if (await directorOf(game).play(meet, { travels: true, bare: true })) await directorOf(game).play(ask, { travels: true });
    if (!game.signal.aborted) dark.classList.add('is-in');
    phase = 'over';
    if (!game.signal.aborted) await game.go('world', 'thrums.heap', { quiet: true, seconds: 0.6 });
  }

  const area: Area = {
    id: 'dream',
    title: 'Underloom',
    subtitle: '',
    palette: palettes.dream,
    spawns: { start: spawn, opening: spawn },
    stood: () => town?.stand(),
    floor: -500,
    bounds: new T.Box3(new T.Vector3(-1, -1, -1), new T.Vector3(1, 1, 1)),
    ambience: 'opening',
    update(dt, g) {
      const p = g.player;
      for (const [i, r] of bells.entries()) {
        r.rung += dt;
        // The one to fly at is the big one. They shrink again once they have been rung.
        const size = i === BELLS - 1 ? 2.4 : i === at ? (way[i][3] ? 1.2 : 1.9) : 1;
        // One that has rung is in nobody's way: it isn't there when the picture goes by it.
        const room = i < at ? T.MathUtils.smoothstep(g.camera.position.distanceTo(r.at), 1.2, 4.5) : 1;
        r.mesh.scale.setScalar(Math.max(0.01, r.mesh.scale.x + (size * room - r.mesh.scale.x) * Math.min(1, dt * (room < 1 ? 20 : 7))));
        const k = Math.exp(-r.rung * 1.5);
        r.mesh.rotation.set(Math.sin(g.time * 0.9 + r.at.x) * 0.06 + Math.sin(r.rung * 9) * 0.75 * k, 0, Math.cos(g.time * 0.7 + r.at.z) * 0.05 + Math.cos(r.rung * 8) * 0.4 * k);
      }
      draw(dt);
      if (phase === 'wait' || phase === 'dark' || phase === 'fly') mist(0);
      // He is there when one comes back from behind the wheel. Nobody sees him come.
      a.copy(HIM).sub(g.camera.position);
      if (phase === 'fly' && at > WHEEL && (a.length() > 75 || lost >= CLOSE || a.normalize().dot(g.camera.getWorldDirection(b)) < 0.35)) there = true;
      // In the dark he is drawn once or twice, so that it needn't be got ready when he is first seen.
      him.node.visible = there || phase !== 'fly';
      if (phase === 'wait') {
        p.thread = p.threadMax;
        if (g.ui.busy || directorOf(g).on) return;
        phase = 'dark';
        void directorOf(g).play(begin).then(() => {
          if (phase !== 'dark') return;
          phase = 'fly';
          p.flight?.begin(() => bells[at]?.at ?? null, deck.y - 7, () => !!way[at]?.[3]);
        });
      }
      if (phase !== 'fly') return;
      fly(dt, g);
    },
    dispose() {
      game.player.flight?.end();
      fx.burst = burst;
      game.input.loose = false;
      dark.remove();
      closed.abort();
      screen.classList.remove('is-opening');
      game.sound.layer('wind', 0);
      geo.dispose();
      mat.dispose();
      town?.dispose();
    },
  };

  function fly(dt: number, g: Game) {
    const p = g.player,
      flight = p.flight!;
    all += dt;
    tugged += dt;
    if (flight.throws && !p.grounded) flown += dt;
    p.hp = p.hpMax;
    // Under one's own boots there is only needle: standing, one can't look up from below it. It is where the picture stops; it never moves by itself.
    const { rigging } = g as Loom;
    stop = p.grounded ? Math.max(stop, Math.min(LOW, rigging.pitch)) : -9;
    rigging.pitch = Math.max(rigging.pitch, stop);
    g.sound.layer('wind', Math.min(1, 0.2 + p.vel.length() / 32));
    /* bells */
    const chest = a.copy(p.pos).setY(p.pos.y + 0.7),
      // Who has fallen behind the tune needn't come as close to any of them,
      behind = Math.min(9, Math.max(0, (flown / WELL) * (BELLS - 2) - at - 2) * 1.6),
      // and whoever goes round and round one gets it all the same, before it stops being fun.
      more = behind + 3 * Math.max(0, lately - 1.6);
    lately = flight.throws ? lately + dt : 0;
    for (let i = at; i < Math.min(BELLS - 1, at + 4); i++)
      if (chest.distanceTo(bells[i].at) < wide(i) + (i === at ? more : behind)) {
        // Any that were passed by go off quietly by themselves, to keep the tune.
        for (; at < i; at++) ring(at, false);
        ring(at++, true);
        break;
      }
    // Gone past: the next one is nearer than this one and the way on is that way.
    if (at < BELLS - 2 && chest.distanceTo(bells[at + 1].at) < chest.distanceTo(bells[at].at) - 4) ring(at++, false);
    // It has gone on long enough: they run home by themselves, one after the other, all along the thread.
    if (all > LONG && at < BELLS - 1 && lately > 0.13) ring(at++, true);
    if (answer > 0 && (answer -= dt) <= 0) g.sound.play('bell-low', null, { gain: 0.7 });
    clear += (Math.floor(at / 6) / 3 - clear) * Math.min(1, dt * 1.1);

    /* the thread, for whoever does nothing with it */
    still = p.grounded ? still + dt : 0;
    quiet = p.grounded && p.wish.lengthSq() < 0.04 ? quiet + dt : 0;
    called += dt;
    if (called > CALL) (called = 0), call();
    if (!(told & 1) && still > 5 && flight.own === 0) {
      told |= 1;
      g.ui.hint('opening-jump', 'Jump', 'jump');
    } else if (!(told & 2) && !flight.own && flight.throws > 3 && !p.grounded) {
      told |= 2;
      g.ui.hint('opening-hold', 'Hold, and let go', 'jump');
    }
    if (lost < 0 && (quiet > QUIET || still > STOOD)) {
      tugged = 0;
      // Under a roof there is no way up but the other one.
      if (g.solids.ray(b.copy(p.pos).setY(p.pos.y + 1.2), UP, 14)) lost = 0;
      else flight.pluck();
      still = quiet = 0;
    }

    /* the white, for whoever has gone where there is nothing else */
    const [x, y, z] = [p.pos.x - deck.x, p.pos.y - deck.y, p.pos.z - deck.z],
      far = Math.hypot(p.pos.x - bells[at].at.x, p.pos.z - bells[at].at.z),
      out = x < ALL[0] || z < ALL[1] || x > ALL[2] || z > ALL[3] || y > 75;
    under = y < -3 || out ? under + dt : 0;
    if (at === BELLS - 1) final += dt;
    if (lost < 0 && (y < SUNK || under > (p.grounded ? 1.2 : 2.6) || (lately > 12 && far > 45) || (final > 0.6 && far > HERE) || (final > 7 && final < 12 && (far > HERE / 2 || p.grounded)))) lost = 0;
    if (lost >= 0) {
      const was = lost;
      lost += dt;
      if (was < CLOSE && lost >= CLOSE) again();
      mist(lost < CLOSE ? lost / CLOSE : Math.max(0, 1 - (lost - CLOSE) / OPEN));
      if (lost > CLOSE + OPEN) lost = -1;
      else return;
    }

    /* the best one */
    const due = at >= BELLS - 1 && far < HERE && y > 0;
    if (due && thrown === 0 && flight.gift === 1) flight.gift = GIFT;
    if (due && flight.gift === GIFT) thrown = flight.throws + 1;
    if (due && thrown && flight.throws >= thrown && p.vel.y > 0 && p.vel.y < 17) void finish();
    // Somebody who would rather stand about than be thrown: it is taken off them all the same.
    else if (final > 18) void finish();
  }
  return area;
}

/** A handbell, mouth down, hung by its crown. */
function bellShape() {
  const profile: [number, number][] = [[0.05, 0.02], [0.16, -0.02], [0.24, -0.16], [0.28, -0.4], [0.36, -0.62], [0.5, -0.74], [0.46, -0.76], [0.3, -0.6], [0, -0.5]],
    g = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)).reverse(), 12),
    n = g.attributes.normal,
    col = new Float32Array(n.count * 3),
    c = new T.Color(),
    sun = new T.Vector3(0.5, 0.72, 0.38).normalize(),
    v = new T.Vector3();
  for (let i = 0; i < n.count; i++) {
    const k = v.fromBufferAttribute(n, i).dot(sun);
    c.setHex(0xe0a040).multiplyScalar(0.62 + 0.5 * Math.max(0, k)).toArray(col, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  return g;
}
