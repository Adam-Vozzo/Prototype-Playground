/**
 * How it starts. Ten seconds of dark and a bell; then a needle to stand on, and under it, in the white, a town nobody has coloured in yet
 * (town.ts). A thread strung with bells goes down its street, under the washing, over the square, past the tower and through the eye it is moored by,
 * round by the chimneys and home by the toll arch, to where somebody is waiting. Whoever walks in under that arch a good while later has been there.
 * Three quarters of a minute for whoever flies well. One key does everything (player/flight.ts). The bells play the tune that is everywhere
 * in the valley short of one note, and here it has all of them, until the last one, which hangs at the top of the best jump there is.
 */
import * as T from 'three';
import type { Area, Game, V3 } from '../../game/types';
import type { Mason, P } from '../mason';
import type { Loom } from '../../game/game';
import { h, useStyles } from '../../../../lib/dom';
import { TUNE } from '../../audio/score';
import { worldMaterial } from '../../look/materials';
import { chemistry } from '../../sim/elements';
import { directorOf } from '../../story/scenes';
import type { Stage } from '../../story/director';
import { palettes } from '../palettes';
import { along, needle, onNeedle } from './needle';
import { deck, raise, townShape } from './town';

/** The way the thread goes, from the middle of the town's deck: see above. */
const way: P[] = [
  [1, 29, 124], [3, 24, 104], [4, 18, 84], [3.5, 13.5, 64], [3.5, 11.5, 49], [4, 5, 34], [4, 3.4, 20], [4, 3.8, 8], [5, 6.5, -4],
  [1, 9, -13], [-5, 14, -19], [-8, 22, -30], [-16.4, 33, -43.4], [-25, 38, -57], [-37, 34, -52], [-39, 27, -33], [-33, 22, -14],
  [-25, 17, 1], [-13, 12, 1.5], [-1, 12.5, -3], [8, 14, -7], [14, 18, -19], [18, 22, -33], [29, 20, -27], [32, 18, -8], [25, 15, 5],
  [13, 13, 9], [11, 15, 21], [13, 22, 36], [20, 28, 52], [10, 24, 63], [-1, 17, 51], [-10, 16, 44], [-22, 17, 37], [-30, 14.5, 25],
  [-29, 12.5, 14], [-20, 10.5, 12.6], [-11, 5.2, 13.6], [-4, 4.4, 13.2],
];
/** Six to the tune, so that the last is the last note of it. */
const BELLS = 30;
/** Where that one hangs: from the bell before, this far on and up. */
const LAST = [28, 38, -14] as const;
/** Semitones under or over the bell as it was cast, tune by tune. */
const KEYS = [-12, -7, -7, 0, 0];
/** Where the thread runs on to, past the last bell: up into the white, where something has the other end. */
const ON = new T.Vector3(70, 130, -40).add(deck);
/** Where somebody is waiting for it: at the end of the alley, where the square begins. */
const HIM = new T.Vector3(5.4, 0.05, 11.8).add(deck);
const NEAR = 5.5,
  /** Seconds of standing about after which one is called, and called again. */
  CALL = 15,
  /** Seconds from the first throw to the last bell, flown well. */
  WELL = 38,
  /** Seconds of it altogether, standing about and all: then somebody comes for the thread in any case. */
  ENOUGH = 100,
  /** Seconds in the air after which the next good throw is the last, wherever it is. */
  LONG = 62;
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
    town = shape && raise(game, m, shape),
    // Somebody to say it. He stands there all the while, for whoever looks down into the square.
    { person } = await import('../../people/people'),
    him = await person(game, 'snell', HIM, -Math.PI / 2);
  him.interact = undefined;
  // He says one thing here, and that at the end: not good evening to whoever flies by.
  const live = him.update.bind(him),
    hushed = Object.create(game, { ui: { value: Object.create(game.ui, { busy: { value: true } }) } }) as Game;
  him.update = (dt) => live(dt, hushed);

  /* ---------- the bells ---------- */

  const path = new T.CatmullRomCurve3(way.map((p) => new T.Vector3(...p).add(deck)), false, 'centripetal'),
    spots = path.getSpacedPoints(BELLS - 2),
    geo = bellShape(),
    mat = worldMaterial(null, {}),
    bells: Ringer[] = [];
  spots.push(spots[BELLS - 2].clone().add(new T.Vector3(...LAST)));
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
  async function end(s: Stage) {
    const p = game.player,
      { camera } = game,
      scale = game.cheats.timescale;
    s.finally(() => (game.cheats.timescale = scale));
    // From a little over her, so that there are roofs under her boots.
    const from = camera.position.clone().setY(camera.position.y + 9),
      side = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    game.cheats.timescale = 0.16;
    // The picture stays where it is. She goes on up a little way without it, and stops, as anything does.
    await s.shot(from, p, { fov: camera.fov, drift: side.multiplyScalar(0.25) });
    await s.wait(1.9);
    game.cheats.timescale = 0.45;
    await s.wait(1.5);
    dark.style.background = '#f4f2ee';
    dark.style.transitionDuration = '700ms';
    dark.classList.add('is-in');
    await s.wait(0.9);
    p.node.visible = false;
    s.finally(() => (p.node.visible = true));
    him.play('fold');
    p.place(HIM.clone().setY(HIM.y + 60), 0);
    s.every(() => p.vel.set(0, 0, 0));
    // From the mouth of the alley, where one comes in later on one's own feet.
    await s.shot(HIM.clone().add(new T.Vector3(-4.6, 0.95, 1.5)), HIM.clone().add(new T.Vector3(0, 1.7, 0)), { fov: 42, drift: new T.Vector3(0.06, 0, 0) });
    dark.classList.remove('is-in');
    await s.wait(1.8);
    await s.caption('‘I am so sorry.’', 2.3);
    await s.wait(0.5);
    await s.caption('‘Would you mind?’', 2.4);
    await s.wait(0.4);
    dark.style.background = '';
    dark.style.transitionDuration = '500ms';
    dark.classList.add('is-in');
    await s.wait(0.9);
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
    await directorOf(game).play(end, { travels: true });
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
        const size = i === BELLS - 1 ? 2.4 : i === at ? 1.9 : 1;
        r.mesh.scale.setScalar(r.mesh.scale.x + (size - r.mesh.scale.x) * Math.min(1, dt * 7));
        const k = Math.exp(-r.rung * 1.5);
        r.mesh.rotation.set(Math.sin(g.time * 0.9 + r.at.x) * 0.06 + Math.sin(r.rung * 9) * 0.75 * k, 0, Math.cos(g.time * 0.7 + r.at.z) * 0.05 + Math.cos(r.rung * 8) * 0.4 * k);
      }
      draw(dt);
      if (phase === 'wait') {
        p.thread = p.threadMax;
        if (g.ui.busy || directorOf(g).on) return;
        phase = 'dark';
        void directorOf(g).play(begin).then(() => {
          if (phase !== 'dark') return;
          phase = 'fly';
          p.flight?.begin(() => bells[at]?.at ?? null, deck.y - 7);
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
      near = NEAR + behind + 3 * Math.max(0, lately - 1.6);
    lately = flight.throws ? lately + dt : 0;
    for (let i = at; i < Math.min(BELLS - 1, at + 4); i++)
      if (chest.distanceTo(bells[i].at) < (i === at ? near : NEAR + behind)) {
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
    if (due && thrown === 0 && flight.gift === 1) flight.gift = 1.5;
    if (due && flight.gift === 1.5) thrown = flight.throws + 1;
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
