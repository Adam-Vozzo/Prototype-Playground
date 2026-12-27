/**
 * How it starts. Ten seconds of dark and a bell; then a needle to stand on, and under it, in the white, a town nobody has coloured in yet
 * (town.ts). A thread strung with bells goes down its street, under the washing, over the gate and through the eye it is moored by; round in the white,
 * where the great wheel comes out of the mist with the whole town inside it, and in between its spokes; over the roofs, round by the towers and home
 * over the toll arch, along the alley, to the square where somebody is waiting: the way one walks in on a good while later, on one's own feet.
 * A little over half a minute for whoever flies well. One key does everything (player/flight.ts). The bells play the tune that is everywhere
 * in the valley short of one note, and here it has all of them, until the last one, which hangs at the top of the best jump there is.
 */
import * as T from 'three';
import type { Area, Game, V3 } from '../../game/types';
import type { Mason } from '../mason';
import type { Loom } from '../../game/game';
import { h, useStyles } from '../../../../lib/dom';
import { TUNE } from '../../audio/score';
import { worldMaterial } from '../../look/materials';
import { shines } from '../../people/snell-body';
import { chemistry } from '../../sim/elements';
import { directorOf } from '../../story/scenes';
import type { Stage } from '../../story/director';
import { palettes } from '../palettes';
import { along, needle, onNeedle } from './needle';
import { deck, raise, townShape } from './town';

/**
 * Where the bells hang, from the middle of the town's deck. Six to the tune, so that the last is the last note of it. Down the street and under the
 * washing, between the eaves, out over the square and the gate; up and through the heddle's eye; round, and back between the spokes of the great wheel;
 * over the roofs, down through the yard behind the west houses and out between the towers; round in the white once more; in over
 * the toll arch, and along the alley to the corner of the square. The last is over the square itself. A 1: it hangs between walls, and one is led
 * right up to it.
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
  [1, 19, -27],
  [9.5, 13, 5],
  [14, 18, 33],
  [16, 19, 53],
  [3, 18, 67],
  [-11, 13, 58],
  [-13, 8, 43],
  [-7.6, 3.2, 29, 1],
  [-7.5, 3, 17, 1],
  [-13, 5, 13.4, 1],
  [-22.5, 9.5, 12.5, 1],
  [-37, 14, 3],
  [-51, 16, 8],
  [-50, 15, 23],
  [-36, 12.5, 17],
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
const KEYS = [-12, -7, -7, -5, 0, 0];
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
/** Seconds of standing about after which one is called, and called again. */
const CALL = 15,
  /** Seconds from the first throw to the last bell, flown well. */
  WELL = 38,
  /** Seconds of it altogether, standing about and all: then somebody comes for the thread in any case. */
  ENOUGH = 85,
  /** Seconds in the air after which the next good throw is the last, wherever it is. */
  LONG = 50,
  /** How much harder than any other the last throw goes. */
  GIFT = 1.25;
/** As far up as the picture looks past somebody standing, radians. */
const LOW = -0.42;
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
    flown = 0,
    stood = 0, // seconds on some ledge since the first throw
    still = 0,
    tugged = 9, // seconds since the thread was pulled at the other end
    told = 0,
    thrown = 0,
    lately = 0, // seconds since the last bell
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
    q = new T.Vector3();
  function draw(dt: number) {
    const { strokes } = chemistry(game),
      p = game.player,
      hand = q.copy(p.pos).setY(p.pos.y + 0.7);
    // From the hand to the next bell, and from bell to bell, as far as the white lets it be seen.
    for (let i = at; i < Math.min(BELLS + 1, at + 9); i++) {
      const from = i ? bells[i - 1].at : root,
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
    r.rung = lately = 0;
    const note = KEYS[Math.floor(i / 6)] + TUNE[i % 6] - 12;
    game.sound.play('bell-high', r.at, { pitch: 2 ** ((note + 7) / 12), gain: full ? 1 : 0.35 });
    if (!full) return;
    game.sound.play('hero.gather', r.at, { gain: 0.6 });
    game.fx.burst('notion', r.at, { count: 7, color: 0xe9b44c, speed: 4 });
    game.fx.burst('ring', r.at, { count: 1, size: 1.4 });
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
    void s.caption('A bell, a long way down.', 2.4);
    await s.wait(3.1);
    s.sound('bell-low');
    void s.caption('It asks again.', 2.4);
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
    // From the corner: her going on up without the thread, and stopping, as anything does; and under her the square, and who stands at the end of it.
    const from = CORNER.clone();
    await s.shot(from, p.pos.clone().lerp(HIM, 0.5), { fov: 52, over: 0.9, drift: HIM.clone().sub(from).setY(0).setLength(0.7) });
    await s.wait(1.4);
    game.cheats.timescale = 0.45;
    await s.wait(1.1);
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
    await s.caption('‘Would you mind?’', 2.4);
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
      him.node.visible = at > WHEEL || phase === 'snip' || phase === 'over';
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
    tugged += dt;
    if (flight.throws && p.grounded) stood += dt;
    else if (flight.throws) flown += dt;
    p.hp = p.hpMax;
    // Standing, the picture goes wherever it is turned; but under one's own boots there is only needle, and it comes gently up from there again.
    const { rigging } = g as Loom;
    if (p.grounded && rigging.pitch < LOW) rigging.pitch += (LOW - rigging.pitch) * Math.min(1, dt * 9);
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
    /* a key, for somebody who has stood there a good while, or been carried by the thread and never asked it to */
    const was = still;
    still = p.grounded ? still + dt : 0;
    // Whoever stands and waits, wherever it is, is called: by the bell that is next, and along the thread.
    if (Math.floor(still / CALL) > Math.floor(was / CALL)) call();
    if (told === 0 && still > 7 && flight.own === 0) {
      told = 1;
      g.ui.hint('opening-jump', 'Jump', 'jump');
    }
    if (told < 2 && !flight.own && flight.throws > 3) {
      told = 2;
      g.ui.hint('opening-hold', 'Hold, and let go', 'jump');
    }
    /* the best one */
    const due = at >= BELLS - 1 || flown > LONG;
    if (due && thrown === 0 && flight.gift === 1) flight.gift = GIFT;
    if (due && flight.gift === GIFT) thrown = flight.throws + 1;
    if (thrown && flight.throws >= thrown && p.vel.y > 0 && p.vel.y < 17) void finish();
    // Somebody who would rather stand about than be thrown: it is taken off them all the same.
    else if (flown > LONG + 14 || flown + stood > ENOUGH || (due && p.grounded && still > 8)) void finish();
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
