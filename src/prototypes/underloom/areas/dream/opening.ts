/**
 * How it starts. Ten seconds of dark and a bell; then a needle to stand on, and under it, in the white, a town nobody has coloured in yet
 * (town.ts). Then three things, one after the other, and at each of them there is one place to go and the thread leads to it:
 *
 *   1 Follow the bells: eighteen small ones, down the street, under the washing, over the gate and through the eye it is moored by, round, and back
 *     between the spokes of the great wheel, which comes out of the mist with the whole town inside it.
 *   2 The whole town, and the four who hold it (four.ts), who toll by turns. Whoever's bell is reached lets go of it, and there is a hole in the peal.
 *   3 Quiet. The thread goes down to the square, and there is somebody who has the other end of it. He says that he is sorry, and cuts it.
 *
 * About a minute for whoever flies well, and never two for anybody. One key does everything (player/flight.ts). The bells play the tune that is
 * everywhere in the valley short of one note: twice it is whole, and the third time each of the four has a note of it, and the grey one the fifth.
 *
 * The next bell calls whoever dawdles, whoever stands about is plucked off their feet, and when it has gone on long enough the tune runs on by itself. Each
 * time the tune comes round the big bell answers, and the white gives up a little more of the town. And the town is all there is: who sinks under its deck,
 * or goes off into the white, is in white at once, and comes out of the white again over the thread.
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
import { giant, type Giant, type Who } from './four';
import { along, needle, onNeedle } from './needle';
import { deck, raise, townShape } from './town';

/**
 * Where the bells hang, from the middle of the town's deck. Six to the tune, and three tunes. Down the street and under the washing, between the eaves; out
 * over the square and the gate, up and through the heddle's eye; round, and back between the spokes of the great wheel, and up to where all of it is to be
 * seen. Then the four's, at its four corners, and the one in the square. A 1: it hangs between walls, and one is led right up to it.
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
  [-13, 37, -30],
  [-38, 30, -4],
  [38, 30, -32],
  [40, 30, 22],
  [-34, 29, 44],
  [3.6, 1.75, -18.75, 1],
];
const BELLS = way.length,
  /** The small ones, and after them the four's: who has which, which way they look, and where on the gunwale their line is made fast. */
  SMALL = 18;
const four: [who: Who, yaw: number, line: [number, number, number]][] = [
  ['dyer', 1.5, [-22.6, 1, -6]],
  ['provost', -1.35, [18.4, 1, -30]],
  ['reader', -1.7, [21.6, 1, 20]],
  ['treadler', 2.1, [-13.2, 1, 37]],
];
/** What is said, once, at the start of each: what one is to do. */
const SAID = ['Follow the bells.', 'Four giants are holding up the town. Reach their bells.', 'They’ve let go. Somebody is waiting for you down in the square.'];
/** Which of them hangs between the spokes of the great wheel. */
const WHEEL = 16;
/** How near one has to come: a bell between the houses wants to be flown at, not over. */
const wide = (i: number) => (i >= SMALL ? 7.5 : way[i][3] ? 3.4 : 5.5);
/** Semitones under or over the bell as it was cast, tune by tune. */
const KEYS = [-12, -7, -5, 0];
/** Who has the other end of the thread: at the far side of the square, before the gate. */
const HIM = new T.Vector3(3.6, 0.05, -19.5).add(deck),
  /** Where one is set down before him, from his feet, and what one has in one's hand of it. */
  SPOT = new T.Vector3(0.2, 0, 3.5),
  HAND = new T.Vector3(-0.33, 0.52, -0.1),
  /** Where the picture is taken from, past one's shoulder: the arch of the north gate stands round his head. And, over his feet, what it looks at. */
  OVER = new T.Vector3(-1.75, 1.35, 6.6),
  AT_HIM = new T.Vector3(0.15, 1.75, 0),
  /** Where he looks when he would rather not look. */
  ASIDE = new T.Vector3(-9, 2.4, 1.2);
/** Seconds without a bell after which the next one calls. */
const CALL = 4.5,
  /** Seconds of standing quite still, and of standing at all, after which the thread takes one along. */
  QUIET = 8,
  STOOD = 15,
  /** Seconds from the first throw to the last bell, flown well. */
  WELL = 19,
  /** Seconds of it altogether, standing about and all: then the small bells that are left ring themselves. */
  LONG = 42,
  /** Seconds after which one of the four lets go though nobody has come, and once it has gone on that long. */
  TIRED = 13,
  SPENT = 5,
  /** From one of the four's bells to the next, as they toll. */
  PEAL = 1.25,
  /** How near one comes to him before it is the end, and seconds after which it is that wherever one is. */
  MET = 6.5,
  PATIENCE = 24;
/** Under the town, from its deck: there is nothing there, and so it is white. */
const UNDER = -2.5,
  SUNK = -7;
/** Where there is still anything, from the deck: x, z, x, z. */
const ALL = [-95, -135, 95, 160] as const;
/** The white: how near it begins and where it is all there is, first and last. */
const MIST: [near: number, far: number][] = [[10, 135], [palettes.dream.fogNear + 4, palettes.dream.fogFar + 30]];
/** As far up as the picture looks past somebody standing, radians. */
const LOW = -0.42;
/** How far down the first picture looks, radians: over that end of the needle that goes up behind whoever stands on it. From lower down it is a grey wedge across half of it. */
const OVER_IT = 0.55;
/** Over the street: where one comes in again when there is only the square to go to. */
const HOME = new T.Vector3(3.5, 24, 24).add(deck),
  /** Metres from him outside which one has lost one's way. */
  HERE = 40;
/** Seconds the white takes to close, and to open again. */
const CLOSE = 0.75,
  OPEN = 1.1;
const UP = new T.Vector3(0, 1, 0);
const SAFFRON = new T.Color(0xd8922a),
  RUST = new T.Color(0xb1583a),
  PENCIL = new T.Color(0x7e6f5c),
  TAIL = 44, // pieces of gathered thread, at most
  PIECE = 0.42;

interface Ringer {
  at: V3;
  mesh: T.Mesh;
  /** Seconds since it rang, 9 when it hasn't. */
  rung: number;
  /** Whose it is, and where on the gunwale their line is. */
  who?: Giant;
  tied?: V3;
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
  spots.forEach((at) => {
    const mesh = new T.Mesh(geo, mat);
    mesh.position.copy(at);
    m.group.add(mesh);
    bells.push({ at, mesh, rung: 9 });
  });
  let since = performance.now();
  const breath = async () => {
    if (performance.now() - since < 8) return;
    await new Promise((r) => setTimeout(r));
    since = performance.now();
  };
  for (const [i, [who, yaw, line]] of four.entries()) {
    const r = bells[SMALL + i];
    r.who = await giant(m, who, r.at, yaw, breath);
    r.tied = new T.Vector3(...line).add(deck);
    if (game.signal.aborted) break;
  }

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
    peal = 0, // seconds until the next of the four tolls
    turn = 0, // and which of them
    hush = 0, // how much of the town is in the white again after them, 0..1
    ended = -1, // seconds since the thread was cut
    answer = 0, // seconds until the big bell answers
    stop = -9, // where the picture comes up against the ground
    tugged = 9, // seconds since the thread was pulled at the other end
    told = 0, // which keys: 1, 2
    lately = 0, // seconds since the last bell
    called = 0,
    cut = false;
  // Nothing to count and one key to press, so no instruments, and one button for a thumb.
  const closed = new AbortController(),
    screen = game.renderer.domElement.parentElement!;
  useStyles('.ul.is-opening .ul-hud{opacity:0}.ul.is-opening .ul-thumb:not(.ul-thumb-jump,.ul-thumb-menu){display:none}', closed.signal);
  useStyles(
    `.ul-dreamt{position:absolute;left:24px;right:24px;bottom:13vh;margin:0;text-align:center;text-wrap:balance;pointer-events:none;color:#4b3b2b;font:400 calc(24px*var(--t))/1.3 var(--text);
    text-shadow:0 0 2px #fffaf0,0 0 7px #fffaf0,0 0 16px #fffaf0,0 0 28px #fffaf0;opacity:0;transition:opacity 500ms var(--ease-out)}.ul-dreamt.is-in{opacity:1}.ul.is-scene .ul-dreamt,.ul.is-busy .ul-dreamt{opacity:0}`,
    closed.signal,
  );
  screen.classList.add('is-opening');
  const words = h('p', { class: 'ul-dreamt', role: 'status' });
  game.renderer.domElement.after(words);
  let said = 0; // seconds it still stands there
  const say = (i: number) => {
    words.textContent = SAID[i];
    words.classList.add('is-in');
    said = 2.2 + SAID[i].length * 0.055;
  };
  const dark = h('div', { class: 'ul-fade is-in' });
  game.renderer.domElement.after(dark);
  dark.style.transitionDuration = '0ms';

  /* ---------- the thread: ahead, and what has been gathered of it behind ---------- */

  const tail: V3[] = [],
    a = new T.Vector3(),
    b = new T.Vector3(),
    q = new T.Vector3(),
    e = new T.Vector3(),
    span = new T.Line3();
  /** A thread is a thread from close by too: no wider than this many metres at a metre from the eye, or it is a plank across the picture. */
  const fine = (from: V3, to: V3, width: number, most: number) => {
    const eye = game.camera.position;
    return Math.min(width, most * span.set(from, to).closestPointToPoint(eye, true, e).distanceTo(eye));
  };
  /** A piece of line between two places, hanging a little. */
  function hung(from: V3, to: V3, sag: number, width: number, ink: T.Color, n = 8, alpha = 0.95) {
    const { strokes } = chemistry(game),
      at = (o: V3, u: number) => (o.lerpVectors(from, to, u), (o.y -= sag * 4 * u * (1 - u)), o);
    for (let k = 0; k < n; k++) strokes.line(at(a, k / n), at(b, (k + 1) / n), width, 'thread', 0, ink, alpha, 0);
  }
  /** What the four hold it by. Let go of, it falls from the hand down past the gunwale. */
  function lines() {
    for (const { who, tied } of bells) {
      if (!who || !tied || at < 12) continue;
      const k = who.gone < 0 ? 0 : Math.min(1, who.gone / 2.4);
      if (k === 1) continue;
      e.copy(who.line).lerp(q.copy(tied).setY(tied.y - 46), k * k);
      hung(tied, e, 1.4 + 9 * k * (1 - k), 0.34, PENCIL, 8, 1 - k * k * k);
    }
  }
  function draw(dt: number) {
    lines();
    const { strokes } = chemistry(game),
      p = game.player,
      hand = q.copy(p.pos).setY(p.pos.y + 0.7);
    const his = bells[BELLS - 1].at;
    if (phase === 'snip' || phase === 'over') {
      // From hand to hand, and then not.
      hand.copy(p.pos).add(HAND);
      if (!cut) return hung(hand, his, 0.16, 0.06, SAFFRON);
      ended += dt;
      const k = Math.min(1, ended / 0.9),
        mid = e.lerpVectors(hand, his, 0.62).setY(hand.y - 0.1);
      hung(his, b.copy(mid).lerp(q.copy(his).setY(his.y - 1.1), k).clone(), 0.15 * k, 0.06, SAFFRON, 6);
      hand.copy(p.pos).add(HAND);
      return hung(hand, mid.lerp(b.copy(hand).setY(hand.y - 0.75), k).clone(), 0.12 * k, 0.06, SAFFRON, 6);
    }
    // From bell to bell, as far as the white lets it be seen, and past the four's only as far as the next: the place to go to is one place.
    for (let i = at; i < (at >= SMALL ? at + 1 : Math.min(SMALL + 1, at + 9)); i++) {
      const from = i ? bells[i - 1].at : root,
        to = bells[i].at,
        n = i > SMALL ? 14 : 7,
        sag = i > SMALL ? 2.4 : 1.1,
        // Somebody at the other end: it runs down the thread to whoever has been standing about.
        pull = i <= at + 1 ? Math.exp(-tugged * 2.4) * 0.9 : 0;
      for (let k = 0; k < n; k++) {
        const u = k / n,
          v = (k + 1) / n;
        a.lerpVectors(from, to, u).y -= sag * 4 * u * (1 - u) + (Math.sin(game.time * 1.3 + i + u * 5) * 0.12 + Math.sin(tugged * 21 + u * 9) * pull) * u * (1 - u) * 4;
        b.lerpVectors(from, to, v).y -= sag * 4 * v * (1 - v) + (Math.sin(game.time * 1.3 + i + v * 5) * 0.12 + Math.sin(tugged * 21 + v * 9) * pull) * v * (1 - v) * 4;
        strokes.line(a, b, fine(a, b, i <= at + 1 ? 0.2 : 0.12, 0.012), 'thread', 0, SAFFRON, 0.95 * Math.min(1, (at + 9 - i) / 4), 0);
      }
    }
    const want = Math.min(TAIL, Math.round(at * 1.8));
    while (tail.length < want) tail.push((tail[tail.length - 1] ?? hand).clone());
    let last = hand;
    for (let i = 0; i < tail.length; i++) {
      const t = tail[i];
      // It sinks a little and swims a little, and comes along behind.
      t.y -= dt * 1.4;
      t.x += Math.sin(i * 0.6 - game.time * 5) * dt * 0.7;
      t.z += Math.cos(i * 0.5 - game.time * 4.2) * dt * 0.7;
      a.copy(t).sub(last);
      const d = a.length();
      if (d > PIECE) t.copy(last).addScaledVector(a, PIECE / d);
      strokes.line(last, t, fine(last, t, 0.09, 0.008), 'thread', 0, i % 7 < 1 ? RUST : SAFFRON, 0.95, 0.12);
      last = t;
    }
  }
  function ring(i: number, full: boolean) {
    const r = bells[i];
    r.rung = lately = called = 0;
    // A tune is round.
    if (i % 6 === 5) answer = 0.55;
    const note = KEYS[Math.floor(i / 6)] + TUNE[i % 6] - 12;
    game.sound.play('bell-high', r.at, { pitch: 2 ** ((note + 7) / 12), gain: full ? 1 : 0.35 });
    if (!full) return;
    game.sound.play('hero.gather', r.at, { gain: 0.6 });
    game.fx.burst('notion', r.at, { count: 7, color: 0xe9b44c, speed: 4 });
    game.fx.burst('ring', r.at, { count: 1, size: 1.4 });
  }

  /** One of the four has been reached: the bell goes down into the white, and what it rang is a hole in the peal. */
  function release(i: number) {
    const r = bells[i];
    r.who?.letGo();
    r.rung = lately = called = 0;
    game.sound.play('snap', near(r.at), { pitch: 0.42, gain: 0.7 });
    game.sound.play('hero.gather', null, { gain: 0.5, pitch: 0.8 });
    game.fx.burst('ring', r.at, { count: 1, size: 3 });
    game.fx.burst('thread', r.at, { count: 14, color: 0xe9b44c, speed: 4 });
  }
  /** Where a thing far off is heard from: its side, and not its distance. */
  const near = (o: V3) => q.copy(o).sub(game.camera.position).setLength(9).add(game.camera.position);
  /** They toll by turns, each its own note, and whoever has let go leaves the time there. */
  function toll(dt: number) {
    if (at < SMALL || at >= BELLS - 1 || (peal -= dt) > 0) return;
    peal += PEAL;
    const k = turn++ % 4,
      own = order[k];
    if (own.who!.gone >= 0) return;
    own.rung = 0;
    game.sound.play('bell-low', near(own.at), { pitch: 2 ** ((TUNE[k] - 5) / 12), gain: own === bells[at] ? 0.9 : 0.6 });
    game.fx.burst('ring', own.at, { count: 1, size: own === bells[at] ? 5 : 3.2 });
  }
  const order = bells.slice(SMALL, BELLS - 1);

  /** How far the white lets one see: `veil` 1, and it is all there is. */
  function mist(veil: number) {
    const [a, b] = MIST,
      k = veil * veil * (3 - 2 * veil);
    air.uFogRange.value.set((a[0] + (b[0] - a[0]) * clear) * (1 - k), (a[1] + (b[1] - a[1]) * clear) * (1 - 0.34 * hush) * (1 - k) ** 2 + 2.5 * k);
  }
  /** Out at the bottom of it and in at the top: over the thread again, a little before what is next, going its way. In the white nobody sees it done. */
  function again() {
    const p = game.player,
      flight = p.flight!,
      { rigging } = game as Loom;
    let i = Math.min(at, BELLS - 2);
    while (i < SMALL && way[i][3]) i--;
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
    const { rigging } = game as Loom;
    rigging.yaw = spawn.yaw;
    rigging.pitch = OVER_IT;
    await s.wait(1.9);
  }
  /** Set down before him, with the thread between them. He says what he has to, and does it; and then there is nothing left that held any of it up. */
  async function meet(s: Stage) {
    const p = game.player,
      from = p.pos.clone(),
      spot = HIM.clone().add(SPOT),
      yaw = Math.atan2(HIM.x - spot.x, HIM.z - spot.z),
      face = HIM.clone().add(AT_HIM),
      scale = game.cheats.timescale;
    s.finally(() => (game.cheats.timescale = scale));
    him.play('fold');
    const shot = { fov: 46, drift: new T.Vector3(0.02, 0, -0.05) };
    if (from.distanceTo(spot) > 16) {
      // Somebody who never came: the white brings them.
      dark.style.background = '#f8f4ec';
      dark.style.transitionDuration = '350ms';
      dark.classList.add('is-in');
      await s.wait(0.4);
      p.place(spot, yaw);
      await s.shot(HIM.clone().add(OVER), face, shot);
      dark.classList.remove('is-in');
    } else {
      void s.shot(HIM.clone().add(OVER), face, { ...shot, over: 1.1 });
      await s.over(0.75, (k) => {
        p.pos.lerpVectors(from, spot, k * (2 - k)).y += Math.sin(Math.PI * k) * 0.5;
        p.vel.set(0, 0, 0);
        p.yaw = yaw;
      });
      p.place(spot, yaw);
      s.sound('land', spot, { gain: 0.5 });
    }
    // His own bell, the fifth note. The sixth nobody hears.
    s.sound('bell-high', bells[BELLS - 1].at, { pitch: 2 ** ((TUNE[4] - 5) / 12), gain: 0.8 });
    bells[BELLS - 1].rung = 0;
    await s.wait(1.5);
    await s.caption('‘I am so sorry.’', 2.3);
    await s.wait(0.4);
    await s.caption('‘I am going to cut your thread. Would you mind?’', 3.6);
    // He is too polite to watch himself do it, and looks away: and so one sees, from the side, what he has for a bill.
    him.gaze = HIM.clone().add(ASIDE);
    await s.wait(1.3);
    cut = true;
    ended = 0;
    s.sound('moment.snip', HIM);
    game.fx.burst('thread', bells[BELLS - 1].at, { count: 16, color: 0xe9b44c, speed: 2 });
    game.hitstop(0.14);
    await s.wait(0.8);
    // The stitches go, and with them all that was only drawn; and at the end what one is standing on.
    let v = 0;
    const down = spot.clone();
    s.every((dt) => {
      if (!v) return;
      p.pos.copy(down.setY(down.y - (v += dt * 14) * dt));
      p.vel.set(0, 0, 0);
    });
    dark.style.background = '';
    dark.style.transitionDuration = '700ms';
    await s.over(2.3, (k) => {
      town?.undo(k);
      if (k > 0.62) v ||= 0.5;
      if (k > 0.74) dark.classList.add('is-in');
    });
    await s.wait(0.5);
  }
  async function finish() {
    phase = 'snip';
    const p = game.player;
    p.flight?.end();
    game.sound.layer('wind', 0);
    // One wakes with less than one will ever have again.
    game.save.flags.torn = 1;
    fitNotions(game);
    game.done('#opened');
    await directorOf(game).play(meet, { travels: true });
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
        r.who?.update(dt, g.time);
        const mine = i === BELLS - 1,
          fell = r.who && r.who.gone >= 0 ? r.who.gone : 0;
        // The one to fly at is the big one, and the four's are as big as they are. They shrink again once they have been rung. His hangs in his hand.
        const size = mine ? 0.34 : r.who ? (i === at ? 5 : 4) : i === at ? (way[i][3] ? 1.2 : 1.9) : 1;
        // One that has rung is in nobody's way: it isn't there when the picture goes by it.
        const room = i < at && !r.who ? T.MathUtils.smoothstep(g.camera.position.distanceTo(r.at), 1.2, 4.5) : 1;
        r.mesh.scale.setScalar(Math.max(0.01, r.mesh.scale.x + (size * room - r.mesh.scale.x) * Math.min(1, dt * (room < 1 ? 20 : 7))));
        r.mesh.position.y = r.at.y + (r.who ? 1.6 : 0) - 13 * fell * fell;
        r.mesh.visible = fell < 4 && !(mine && phase === 'fly' && !there);
        const k = Math.exp(-r.rung * (r.who ? 0.9 : 1.5));
        r.mesh.rotation.set(Math.sin(g.time * 0.9 + r.at.x) * 0.06 + Math.sin(r.rung * (r.who ? 4.5 : 9)) * (r.who ? 0.4 : 0.75) * k + fell * 0.5, 0, Math.cos(g.time * 0.7 + r.at.z) * 0.05 + Math.cos(r.rung * 8) * (r.who ? 0 : 0.4) * k);
      }
      if (said > 0 && (said -= dt) <= 0) words.classList.remove('is-in');
      draw(dt);
      if (phase === 'wait' || phase === 'dark' || phase === 'fly') mist(0);
      // He is there when one comes back from behind the wheel. Nobody sees him come.
      a.copy(HIM).sub(g.camera.position);
      if (phase === 'fly' && (at === BELLS - 1 || (at > WHEEL && a.length() > 75 || lost >= CLOSE || a.normalize().dot(g.camera.getWorldDirection(b)) < 0.35))) there = true;
      // In the dark he is drawn once or twice, so that it needn't be got ready when he is first seen.
      him.node.visible = there || phase !== 'fly';
      if (phase === 'wait') {
        p.thread = p.threadMax;
        if (g.ui.busy || directorOf(g).on) return;
        phase = 'dark';
        void directorOf(g).play(begin).then(() => {
          if (phase !== 'dark') return;
          phase = 'fly';
          p.flight?.begin(() => bells[at]?.at ?? null, deck.y + 2, () => !!way[at]?.[3]);
          say(0);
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
      words.remove();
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
      behind = at < SMALL ? Math.min(9, Math.max(0, (flown / WELL) * SMALL - at - 2) * 1.6) : 0,
      // and whoever goes round and round one gets it all the same, before it stops being fun.
      more = behind + 3 * Math.max(0, lately - (at < SMALL ? 1.6 : 6));
    lately = flight.throws ? lately + dt : 0;
    const was = at;
    if (at < SMALL) {
      for (let i = at; i < Math.min(SMALL, at + 4); i++)
        if (chest.distanceTo(bells[i].at) < wide(i) + (i === at ? more : behind)) {
          // Any that were passed by go off quietly by themselves, to keep the tune.
          for (; at < i; at++) ring(at, false);
          ring(at++, true);
          break;
        }
      // Gone past: the next one is nearer than this one and the way on is that way.
      if (at < SMALL - 1 && chest.distanceTo(bells[at + 1].at) < chest.distanceTo(bells[at].at) - 4) ring(at++, false);
      // It has gone on long enough: they run on by themselves, one after the other, all along the thread.
      if (all > LONG && at < SMALL && lately > 0.13) ring(at++, true);
    } else if (at < BELLS - 1) {
      // The four's in whatever order one comes to them.
      for (let i = at; i < BELLS - 1; i++)
        if (chest.distanceTo(bells[i].at) < wide(i) + (i === at ? more : 0) || (i === at && lately > (all > LONG + 30 ? SPENT : TIRED))) {
          [bells[at], bells[i]] = [bells[i], bells[at]];
          release(at++);
          break;
        }
    }
    if (was < SMALL && at === SMALL) say(1);
    if (was < BELLS - 1 && at === BELLS - 1) say(2);
    toll(dt);
    if (answer > 0 && (answer -= dt) <= 0) g.sound.play('bell-low', null, { gain: 0.7 });
    clear += ((at > WHEEL ? 1 : Math.floor(at / 6) / 3) - clear) * Math.min(1, dt * 1.1);
    hush += ((at === BELLS - 1 ? 1 : 0) - hush) * Math.min(1, dt * 0.7);

    /* the thread, for whoever does nothing with it */
    still = p.grounded ? still + dt : 0;
    quiet = p.grounded && p.wish.lengthSq() < 0.04 ? quiet + dt : 0;
    called += dt;
    if (called > CALL) {
      called = 0;
      // The four toll without being asked.
      if (at < SMALL || at === BELLS - 1) call();
    }
    if (!(told & 1) && still > 5 && flight.own === 0) {
      told |= 1;
      g.ui.hint('opening-jump', 'Jump', 'jump');
    } else if (!(told & 2) && !flight.own && flight.throws > 3 && !p.grounded) {
      told |= 2;
      g.ui.hint('opening-hold', 'Hold, and let go', 'jump');
    }
    // Down in the square one may as well walk the rest.
    const afoot = at === BELLS - 1 && p.grounded && p.pos.distanceTo(HIM) < 30;
    if (lost < 0 && (quiet > QUIET || (still > STOOD && !afoot))) {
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
    under = y < UNDER || out ? under + dt : 0;
    if (at === BELLS - 1) final += dt;
    if (lost < 0 && (y < SUNK || under > (out ? 2 : 0.35) || (at < SMALL && lately > 12 && far > 45) || (final > 9 && final < 15 && far > HERE))) lost = 0;
    if (lost >= 0) {
      const was = lost;
      lost += dt;
      if (was < CLOSE && lost >= CLOSE) again();
      mist(lost < CLOSE ? lost / CLOSE : Math.max(0, 1 - (lost - CLOSE) / OPEN));
      if (lost > CLOSE + OPEN) lost = -1;
      else return;
    }

    /* and him */
    if (at === BELLS - 1 && (chest.distanceTo(bells[at].at) < MET || final > PATIENCE)) void finish();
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
