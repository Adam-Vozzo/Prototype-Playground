/**
 * The pull, from the tray of packs to the world inside a card. One canvas, one camera, one state
 * machine. Everything held or thrown is a spring, so a new step only sets new targets.
 */
import { Color, PerspectiveCamera, Plane, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Group, type Object3D } from 'three';
import { hapticTick } from '../../../lib/haptics';
import { CARD_H, CARD_W, type DeckChoice, type Diorama, type PackSize, type PlayingWorld, type Pull, type Sound, WINDOW_VOXELS } from '../contracts';
import { PACK_H, PACK_W, TEAR_Y } from './art';
import { CardView, createCardKit, createShadow } from './card';
import { CONSTELLATIONS } from './constellations';
import { createSound, DECK, drawPull, loadDiorama, moodOf, primeWorlds, stopBuilder, WORLD_EYE } from './deps';
import { createMotes, DUST, FLECK, type Mote, SPARK } from './motes';
import { noteAt, spotOf } from './notes';
import { loadOriginal } from './originals';
import { bakeFoil, createHeroPack, makeArtArray, thicknessFor } from './pack';
import { createRack, lookOf } from './rack';
import { createSky } from './sky';
import { clamp, ease, H, hash, mix, Pose, type PoseValues, smooth, Spring } from './spring';
import { createMachine, type State } from './state';
import { type Kept, keepReading, type Trouble, whyNot } from './trouble';
import type { UI } from './ui';

const DIST = 7.5, UNITS = 4.4;
const TAN = UNITS / 2 / DIST;
const FOV = (2 * Math.atan(TAN) * 180) / Math.PI;
const MAX_TILT = (35 * Math.PI) / 180;
/** How far in a corner gives before the pack is torn, in pack units; and the room a card's name takes under it, px. */
const TEASE = 0.26, NAME = 54;
const FLECKS = [new Color(0.3, 0.42, 0.72), new Color(0.28, 0.6, 0.52), new Color(0.72, 0.2, 0.2), new Color(1, 0.72, 0.32), new Color(0.95, 0.88, 0.74)];

export interface Options { calm: boolean; coarse: boolean; debug: boolean; count: PackSize; deck: DeckChoice; soundOn: boolean; kept: Kept | null }
interface Finger { id: number; x: number; y: number; sx: number; sy: number; vx: number; vy: number; t: number; at: number; far: number }
type Grip = '' | 'press' | 'riffle' | 'pull' | 'tear' | 'tilt-pack' | 'card' | 'flip' | 'tilt' | 'swipe' | 'look' | 'away';

export function createExperience(ui: UI, signal: AbortSignal, opt: Options, onFail: (why: string) => void) {
  const { calm } = opt;
  const canvas = ui.canvas;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x070a14, 1);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 60);
  camera.position.set(0, 0, DIST);
  const time = { value: 0 }, sweep = { value: -9 };
  const foil = bakeFoil(renderer);
  const shared = { foil: foil.texture, sweep, time };
  const sky = createSky(renderer, time, calm);
  const artArray = makeArtArray(opt.coarse ? 320 : 384);
  const sound: Sound = createSound(signal);
  sound.setMuted(!opt.soundOn);
  const machine = createMachine();
  const motes = createMotes();
  const artWidth = (devicePixelRatio || 1) > 1.2 || !opt.coarse ? 1024 : 768;
  const hero = createHeroPack(shared, artWidth);
  const heroShadow = createShadow(PACK_W, PACK_H, 0.6);
  hero.group.add(heroShadow.mesh);
  let count = opt.count, deck = opt.deck;
  let lastBuzz = 0;
  const buzz = (gap = 28) => {
    const n = performance.now();
    if (!opt.coarse || n - lastBuzz < gap) return;
    lastBuzz = n;
    hapticTick();
  };
  const nameOf = (i: number) => CONSTELLATIONS[lookOf(i).layer];
  const tellPack = (i: number) => {
    const c = nameOf(i);
    ui.pack(c.name, c.epithet, (((i % 999) + 999) % 999) + 1);
  };
  const rack = createRack(artArray, shared, {
    count, major: deck === 'major', calm,
    onTick(i, speed) {
      if (machine.state !== 'rack') return;
      sound.sfx.riffle(i, speed);
      buzz();
      sky.figure(lookOf(i).layer);
      tellPack(i);
    },
  });
  const kit = createCardKit(sweep, time, artWidth);
  // One hidden card keeps the card shaders compiled between packs, so no pull waits for them.
  const spare = new CardView({ card: DECK[0], reversed: false }, kit, 16);
  spare.group.visible = false;
  scene.add(sky.group, rack.group, hero.group, motes.points, spare.group);

  // ------------------------------------------------------------ view
  const view = { w: 1, h: 1, W: 1, upp: 0.005, dpr: 1 };
  const size = new Vector2();
  const wx = (px: number) => (px - view.w / 2) * view.upp;
  const wy = (py: number) => (view.h / 2 - py) * view.upp;
  const kick = { y: new Spring(0, 5.5, 0.3), z: new Spring(0, 4, 0.42), r: new Spring(0, 4.5, 0.32) };
  const ray = new Raycaster(), ndc = new Vector2(), plane = new Plane(), pt = new Vector3(), nrm = new Vector3(), org = new Vector3();
  /** Where the finger touches an object's own z = `z` plane, in that object's units. */
  const local = (o: Group, px: number, py: number, z = 0) => {
    ndc.set((px / view.w) * 2 - 1, 1 - (py / view.h) * 2);
    ray.setFromCamera(ndc, camera);
    o.updateWorldMatrix(true, false);
    nrm.set(0, 0, 1).transformDirection(o.matrixWorld);
    plane.setFromNormalAndCoplanarPoint(nrm, org.set(0, 0, z).applyMatrix4(o.matrixWorld));
    return ray.ray.intersectPlane(plane, pt) ? o.worldToLocal(pt) : null;
  };
  /** World position → stage pixels, and how much bigger than at z = 0. */
  const toPx = (x: number, y: number, z: number) => {
    const k = DIST / (DIST - z);
    return { x: view.w / 2 + (x * k) / view.upp, y: view.h / 2 - (y * k) / view.upp, k };
  };

  // ------------------------------------------------------------ the pack in the hand
  const pack = new Pose();
  const thick = new Spring(thicknessFor(count), 3.2, 0.42);
  const glow = new Spring(0, 2, 1), open = new Spring(0, 2.4, 0.7), lift = new Spring(0.5, 1.8, 0.4), flash = new Spring(0, 3, 1);
  let prepared = '', heroIndex = 0;
  const prepare = (i: number) => {
    const key = `${i}/${count}/${deck}`;
    if (key === prepared) return;
    prepared = key;
    heroIndex = i;
    hero.print(lookOf(i), count, deck === 'major');
    renderer.initTexture(hero.u.uArt.value!);
  };
  const tear = { dir: 0, front: 0, goal: 0, progress: 0, auto: 0, done: false, speed: 0, ticks: 0, holding: false };
  const strip = { vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, t: -1 };
  const resetTear = () => {
    Object.assign(tear, { dir: 0, front: 0, goal: 0, progress: 0, auto: 0, done: false, speed: 0, ticks: 0, holding: false });
    strip.t = -1;
    hero.u.uDir.value = 0;
    hero.strip.visible = true;
    hero.strip.position.set(0, 0, 0);
    hero.strip.rotation.set(0, 0, 0);
    glow.snap(0);
    open.snap(0);
    flash.snap(0);
  };

  // ------------------------------------------------------------ cards
  let pulls: Pull[] = [];
  let cards: CardView[] = [];
  /** The scans of the printed cards, by place, and seconds until the one in the hand is sent for. */
  let fetching: (Promise<void> | undefined)[] = [], fetchAt = 0;
  let forced: Pull[] | null = null;
  const jobs: (() => void)[] = [];
  let run = 0; // bumps with every new pack, so late loads know they are stale
  let worlds: (Diorama | Trouble | null)[] = []; // ready, why it isn't, or on its way
  /** When someone last asked for a world again, by place, ms. */
  let asked: number[] = [];
  /** Hand a finished world to its card, whichever of the two is ready last. */
  const settleWorld = (i: number) => {
    const v = cards[i], w = worlds[i];
    if (!v || !w || (close && i === focusCard)) return; // nobody takes the picture away from someone looking at it
    if (typeof w === 'string') v.failed = w;
    else if (v.diorama !== w) v.attach(w);
    retell(i);
  };
  /** A card has news: say so, and make room for the words if it is the one in the hand. */
  const retell = (i: number) => {
    if (machine.state === 'spread' && allUp()) tellSpread();
    if (machine.state !== 'inspect' || i !== focusCard) return;
    tellWorld();
    relayout();
  };
  /** Seconds a card lies face up without its world before the printed card is shown meanwhile. */
  const SLOW = 5;
  /** Let the printed card stand in for a world that didn't come. */
  const standIn = (i: number) => {
    const c = cards[i];
    if (!c) return; // not printed yet; its turn comes when it is
    c.lost = true;
    fetchOriginal(c).then(() => retell(i), () => forgetFetch(c));
  };
  let stopLoads = new AbortController();
  /** Seconds before a world that got lost is quietly sent for again. */
  const AGAIN = [1.2, 4];
  const lost: boolean[] = [];
  const load = (i: number, tries = 0) => {
    const id = run, since = performance.now(), card = pulls[i].card.id, stale = () => signal.aborted || id !== run;
    worlds[i] = null;
    if (cards[i]) cards[i].failed = null;
    loadDiorama(card, stopLoads.signal).then(
      (d) => {
        if (stale()) return d.dispose();
        worlds[i] = d;
        lost[i] = false;
        delete asked[i];
        sound.prepare(d.audio);
        settleWorld(i);
      },
      async (e: unknown) => {
        if (stale()) return;
        lost[i] = true;
        standIn(i);
        if (opt.debug) console.error(`${card}: ${e instanceof Error ? e.message : String(e)}`);
        let why = await whyNot(e);
        const again = why === 'lost' && tries < AGAIN.length && performance.now() - since < 12000; // not if it took ages to fail
        if (again) await pause(AGAIN[tries]);
        else if (asked[i]) {
          await pause(0.8 - (performance.now() - asked[i]) / 1000); // long enough to see that it was tried
          if (why === 'lost' || why === 'broken') why = 'stuck';
        }
        if (stale() || worlds[i]) return;
        if (again) return load(i, tries + 1);
        worlds[i] = why;
        settleWorld(i);
      },
    );
  };
  const pause = (sec: number) => new Promise((r) => setTimeout(r, Math.max(0, sec) * 1000));
  /** Back on the network, or back from another app: send again for whatever got lost. */
  const loadLost = () => {
    if (!document.hidden && navigator.onLine) worlds.forEach((w, i) => { if (w === 'offline' || w === 'lost' || w === 'stuck') { load(i); retell(i); } });
  };
  addEventListener('online', loadLost, { signal });
  document.addEventListener('visibilitychange', loadLost, { signal });
  const clearCards = () => {
    run++;
    dealt = '';
    stopLoads.abort();
    stopLoads = new AbortController();
    jobs.length = 0;
    for (const w of worlds) if (w && typeof w !== 'string') w.dispose();
    for (const c of cards) c?.dispose();
    fetching = [];
    worlds = [];
    asked = [];
    lost.length = 0;
    cards = [];
    pulls = [];
  };
  let dealt = ''; // the pack whose cards these are
  /** What is in pack `i`. Printing cards and building worlds takes a while, so this runs as soon as a finger rests on a pack. */
  const deal = (i: number) => {
    const key = `${i}/${count}/${deck}`;
    if (key === dealt && !forced) return;
    clearCards();
    dealt = key;
    pulls = forced ?? drawPull(count, deck);
    forced = null;
    pulls.forEach((p, i) => {
      load(i);
      jobs.push(() => {
        const v = new CardView(p, kit);
        v.group.visible = machine.state === 'pull';
        cards[i] = v;
        scene.add(v.group);
        settleWorld(i);
        if (lost[i]) standIn(i);
      }, () => cards[i]?.upload(renderer));
    });
  };
  const flush = () => { while (jobs.length) jobs.shift()!(); };
  /** One rise and fall between `a` and `b`. */
  const pulse = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)) ** 2);

  // ------------------------------------------------------------ steps: shared bits
  const landing = { t: 0, rate: 1, from: null as PoseValues | null };
  let free: boolean[] = [];
  const out = new Spring(0, 7, 0.75);
  let drawing = 0, autoDraw = false, slideTick = 0, wrapFall = -1;
  /** The corner that starts to give, 0–1, and which one. */
  const tease = { x: 0, t: 0, dir: 1 };
  /** The next card trying to get out: how far up it is, how long it has waited, and since when it was tapped. */
  const peek = { x: 0, t: 0, tapped: 9 };
  /** Seconds into the spin when a card is read the other way up (`spin`) or turned to its original (`over`); −1 when still. */
  let spin = -1, over = -1, goIn = false;
  /** The original is held up close: the card fills the screen and everything else has stepped aside. */
  let close = false;
  let rock = 0, lastTurn = -9, glinted = false, rested = 0, againReady = false;
  let leanTo = 0, sideTo = 0, leanGoal = 0, sideGoal = 0;
  let flipDrag = -1, flipAt: number[] = [];
  let focusCard = 0;
  const tilt = { x: 0, y: 0, on: false };
  const dive = { t: 0, from: 0, x0: 0, y0: 0, enter: 0, mix: 0, open: 0, whispered: false, roll: 0 };
  const look = { x: new Spring(0, 1.1, 1), y: new Spring(0, 1.1, 1), rest: 0 };
  const lookV = new Vector2(), flightEye = new Vector3();
  let world: PlayingWorld | null = null;
  let pushed = false;
  let finger: Finger | null = null, grip: Grip = '';
  const hover = { on: false, x: 0 };
  let anchorX = 0, anchorY = 0;
  let lastKey = -1e9;
  // Things show by moving how they want to be handled. Words come only to someone who is still waiting.
  const tip = { text: '', wait: 0 };
  const hintLater = (text: string, seconds = 7) => {
    ui.hint('', false);
    ui.say(text);
    Object.assign(tip, { text, wait: calm ? 0.8 : seconds });
  };
  const noHint = () => {
    tip.text = '';
    ui.hint('', false);
  };
  const mote = (n: number, f: (i: number) => Mote) => { if (!calm) for (let i = 0; i < n; i++) motes.add(f(i)); };
  const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);

  // ------------------------------------------------------------ layouts
  let inset = { top: 56, bottom: 180, left: 0, right: 0 }, reading = inset;
  let slots: { x: number; y: number; s: number }[] = [], nameRoom = 200;
  /** Best grid for `n` cards in a box, in world units. */
  const grid = (n: number, x: number, y: number, w: number, hh: number, label: number, most: number) => {
    let best = { s: 0, cols: n };
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols), g = 0.12;
      const s = Math.min(w / (cols * CARD_W + (cols - 1) * g), (hh - rows * label) / (rows * CARD_H + (rows - 1) * 0.06), most);
      if (s > best.s + 1e-4) best = { s, cols };
    }
    const { s, cols } = best, rows = Math.ceil(n / cols);
    const gapX = cols > 1 ? Math.min(Math.max(0.3, (label && 156 * view.upp) / s - CARD_W), (w / s - cols * CARD_W) / (cols - 1)) : 0, dx = (CARD_W + gapX) * s, rowH = CARD_H * s + label, gapY = 0.06 * s;
    const total = rows * rowH + (rows - 1) * gapY;
    return Array.from({ length: n }, (_, i) => {
      const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols;
      return { x: x + ((i % cols) - (inRow - 1) / 2) * dx, y: y + total / 2 - (CARD_H * s) / 2 - r * (rowH + gapY), s };
    });
  };
  const wide = () => view.w > view.h;
  const packScale = () => Math.min(1.24, (view.W * 0.7) / PACK_W, ((view.h - inset.top - inset.bottom - 40) * view.upp) / PACK_H);
  const mouthY = () => wy(view.h - inset.bottom) + Math.min(0.62, (view.h - inset.bottom - inset.top) * view.upp * 0.2);
  const inspectPose = () => {
    const w = (view.w - inset.left - inset.right) * view.upp - (close ? 0.02 : 0.24), hh = (view.h - inset.top - inset.bottom) * view.upp - (close ? 0 : 0.16);
    return { x: wx((view.w + inset.left - inset.right) / 2), y: (wy(inset.top) + wy(view.h - inset.bottom)) / 2, s: Math.min(w / (CARD_W + 0.04), hh / CARD_H, close ? 9 : 2.5) };
  };
  const relayout = () => {
    const s = machine.state;
    // Coming back from a world, the card heads for its place beside the panel before that is shown.
    inset = s === 'surface' ? reading : ui.insets();
    if (s === 'inspect' && !close) reading = inset;
    if (s === 'rack' || s === 'loading') {
      // Tray on the floor, words and constellation in the sky above it.
      const floor = wy(view.h - inset.bottom), top = wy(0), headPx = ui.headHeight();
      const sc = clamp((top - floor) / (wide() ? 4.6 : 4.35), 0.5, wide() ? 0.84 : 0.76);
      const y = floor + 1.02 * sc + 0.12;
      rack.layout({ width: view.W, base: { x: 0, y, z: -0.5 }, scale: sc });
      const headY = Math.max(8, view.h / 2 - (y + 1.6 * sc) / view.upp - headPx - 10);
      ui.placeHead(headY);
      const skyTop = 14, room = Math.max(40, headY - skyTop - 10);
      sky.at.x.to = 0;
      sky.at.y.to = 1 - ((skyTop + headY) / 2 / view.h) * 2;
      sky.at.scale.to = Math.min(room / view.h, wide() ? 0.34 : 0.3);
      sky.at.alpha.to = headY - skyTop < 50 ? 0 : 1; // no room above the name: the pack wears it too
      sky.centre.y.to = sky.at.y.to;
      sky.rings.to = 1;
      ui.placeHint(view.h - inset.bottom - 34);
    } else if (s === 'landing' || s === 'tear') {
      const sc = packScale(), y = (wy(inset.top) + wy(view.h - inset.bottom - 34)) / 2;
      pack.to({ x: 0, y, s: sc });
      sky.at.x.to = 0;
      sky.at.y.to = y / (UNITS / 2);
      sky.at.scale.to = wide() ? 0.92 : 0.74;
      sky.at.alpha.to = 0.75;
      sky.centre.y.to = sky.at.y.to;
      sky.rings.to = 1.5;
      ui.placeHint(Math.min(view.h - inset.bottom - 30, view.h / 2 - (y - (PACK_H / 2) * sc) / view.upp + 8));
    } else if (s === 'pull') {
      const sc = Math.min(packScale(), (view.W * 0.62) / PACK_W), top = wy(inset.top), band = Math.min(1.25, (top - mouthY()) * 0.44);
      pack.to({ x: 0, y: mouthY() - TEAR_Y * sc, s: sc });
      sky.at.alpha.to = 0.35;
      sky.rings.to = 1.1;
      slots = grid(pulls.length, 0, top - band / 2, Math.min(view.W - 0.3, 4), band, 0, 0.6);
      ui.placeHint(inset.top + 4);
    } else if (s === 'spread') {
      // The cards and their names in the middle of the screen, a line of words halfway from them to its top, the way out in the corner below.
      const edge = Math.max(inset.top, inset.bottom) + clamp(view.h * 0.085, wide() ? 54 : 64, 92), a = wy(edge), b = wy(view.h - edge);
      let label = 58;
      const lay = () => {
        slots = grid(pulls.length, 0, 0, Math.min(view.W - 0.24, 7), a - b, label * view.upp, 1.75);
        nameRoom = (slots.length > 1 ? slots[1].x - slots[0].x : view.W * 0.9) / view.upp - 6;
      };
      lay();
      if (nameRoom < 172) { // long names take two lines
        label = 76;
        lay();
      }
      const half = slots.length ? (CARD_H / 2) * slots[0].s : 0, yOf = (y: number) => view.h / 2 - y / view.upp;
      ui.placeHint((inset.top + yOf(Math.max(...slots.map((t) => t.y)) + half)) / 2, true);
      sky.at.alpha.to = 0.16;
      sky.rings.to = 0.8;
    } else if (s === 'inspect' || s === 'surface') {
      if (s === 'inspect' && !close) {
        const t = inspectPose(), k = t.s / view.upp, p = toPx(t.x, t.y, 0);
        ui.placeCloser(p.x - (CARD_W * k) / 2, p.y - (CARD_H * k) / 2, CARD_W * k, CARD_H * k);
      }
      sky.at.alpha.to = 0.1;
      sky.rings.to = 0.55;
    }
    aim();
  };
  /** Send every card where the current step wants it. */
  const aim = () => {
    const s = machine.state;
    cards.forEach((c, i) => {
      if (!c || (s === 'pull' && !free[i])) return;
      if (s === 'pull' || s === 'spread') {
        const t = slots[i];
        if (t) c.pose.to({ x: t.x, y: t.y, z: 0, s: t.s, rx: 0, ry: 0, rz: calm || pulls.length === 1 ? 0 : (hash(i * 7 + 2) - 0.5) * 0.05 });
      } else if (s === 'inspect' || s === 'surface') {
        const t = inspectPose(), d = Math.sign(i - focusCard);
        if (!d) c.pose.to({ x: t.x, y: t.y, z: 0, s: t.s, rz: 0 });
        else c.pose.to({ x: d * (view.W / 2 + t.s * 0.95), y: t.y - 0.1, z: -0.4, s: t.s * 0.86, rx: 0, ry: -d * 0.5, rz: 0 });
      }
    });
  };

  // ------------------------------------------------------------ steps: actions
  const take = () => {
    if (machine.state !== 'rack') return;
    sound.unlock();
    const i = rack.selected;
    prepare(i);
    Object.assign(landing, { t: 0, rate: 1, from: rack.poseOf(i) });
    resetTear();
    pack.snap(landing.from!);
    thick.snap(thicknessFor(count));
    hero.group.visible = true;
    rack.hide(i);
    sound.sfx.packWhoosh();
    buzz(0);
    deal(i);
    machine.go('landing');
  };
  const impact = () => {
    sound.sfx.packLand();
    buzz(0);
    window.setTimeout(() => buzz(0), 60);
    const s = pack.s.x, w = (PACK_W / 2) * s, hh = (PACK_H / 2) * s;
    pack.tune(3.4, 0.42);
    pack.s.v = -1.6 * s;
    pack.rz.v = 0.5;
    pack.rx.v = -1.2;
    thick.v = -1.5;
    if (!calm) {
      kick.y.v = -1.9;
      kick.z.v = 3.2;
      kick.r.v = 0.16;
    }
    flash.x = 0.5;
    sky.pulse(0, pack.y.x / (UNITS / 2));
    mote(96, (i) => {
      const a = rnd(Math.PI * 2), c = Math.cos(a), d = Math.sin(a), k = 1 / Math.max(Math.abs(c) / w, Math.abs(d) / hh), v = 0.5 + rnd() ** 1.6 * 3.6;
      return { x: c * k, y: pack.y.x + d * k, z: 0.02, vx: c * v, vy: d * v, vz: rnd(0.8), size: 0.03 + rnd() ** 3 * 0.09, life: rnd(1.7, 0.6), kind: i % 7 ? DUST : SPARK, drag: 2.9 };
    });
    machine.go('tear');
  };
  const finishTear = () => {
    if (tear.done) return;
    tear.done = true;
    sound.sfx.tear(1, 0);
    sound.sfx.tearDone();
    buzz(0);
    Object.assign(strip, { t: 0, vx: tear.dir * 0.75, vy: 1.5, vz: 1.1, wx: -1.6, wy: tear.dir * 1.1, wz: -tear.dir * 1.9 });
    const s = pack.s.x;
    mote(40, () => ({ x: rnd(0.5, -0.5) * PACK_W * s, y: pack.y.x + TEAR_Y * s, z: 0.05, vx: rnd(0.4, -0.4), vy: rnd(2.2, 0.5), vz: rnd(0.4), size: 0.022 + rnd() ** 3 * 0.07, life: rnd(2.2, 0.9), kind: Math.random() < 0.2 ? SPARK : DUST, drag: 1.4 }));
    pack.y.v = -0.7;
    machine.go('pull');
  };
  const autoTear = () => {
    if (machine.state === 'landing') landing.rate = 3;
    if (machine.state === 'tear' || machine.state === 'landing') tear.auto = Math.max(tear.auto, 0.001);
  };
  const tellPull = () => {
    if (drawing < pulls.length) ui.stage(pulls.length === 1 ? 'Draw the card' : `Draw card ${drawing + 1} of ${pulls.length}`);
  };
  const pop = () => {
    const i = drawing, c = cards[i];
    if (!c || free[i]) return;
    free[i] = true;
    sound.sfx.slide(1, 0);
    sound.sfx.cardOut(c.pull.card.arcana);
    buzz(0);
    c.pose.tune(1.75, 0.74);
    c.pose.y.v = clamp(out.v * pack.s.x * 0.5, 0, 5);
    c.pose.rx.v = -2.4;
    aim();
    pack.y.v -= 0.9;
    const last = i === pulls.length - 1, s = pack.s.x, my = pack.y.x + TEAR_Y * s;
    thick.to = thicknessFor(pulls.length - i - 1) - (last ? 0.012 : 0);
    mote(18, () => ({ x: rnd(0.45, -0.45) * s, y: my, z: 0.02, vx: rnd(0.35, -0.35), vy: rnd(1.8, 0.5), vz: 0.1, size: 0.02 + rnd() ** 3 * 0.06, life: rnd(1.7, 0.7), kind: DUST, drag: 1.5 }));
    out.snap(0);
    slideTick = 0;
    autoDraw = false;
    leanGoal = sideGoal = leanTo = sideTo = 0;
    drawing++;
    machine.t = 0.2; // the next card rises into reach
    if (grip === 'card') grip = '';
    if (last) wrapFall = 0;
    tellPull();
  };
  const drawCard = () => {
    if (machine.state !== 'pull' || drawing >= pulls.length || autoDraw) return;
    autoDraw = true;
    noHint();
    out.tune(1.25, 0.9);
    out.to = 1.5;
  };
  const allUp = () => cards.length === pulls.length && cards.every((c) => c.faceUp);
  const tellSpread = () => {
    ui.spread(pulls, cards.map((c) => c.faceUp), cards.map((c) => c.named));
    const n = pulls.length, left = n - cards.filter((c) => c.faceUp).length;
    if (left) noHint();
    tip.text = '';
    // Cards with neither their world nor their original to show are blank: say why, rather than what to tap.
    const blank = cards.find((c) => c.failed && !c.standsIn);
    if (left === 0 && blank) ui.hint(blank.failed === 'offline' ? 'You’re offline. The cards will open when you’re back.' : n === 1 ? 'The card hasn’t loaded. Tap it to see why.' : 'Some cards haven’t loaded. Tap one to see why.');
    else if (left === 0) ui.hint(n === 1 ? 'Tap the card to look closer' : 'Tap a card to look closer', false);
    else if (left === n) hintLater(n === 1 ? 'Tap the card to turn it over' : 'Tap a card to turn it over');
  };
  const turnOver = (i: number, dir = 1) => {
    const c = cards[i];
    if (!c || c.faceUp || machine.state !== 'spread') return;
    c.faceUp = true;
    lastTurn = time.value;
    const { card, reversed } = c.pull, major = card.arcana === 'major';
    flipAt[i] = 0;
    c.flip.tune(major ? 1.25 : 1.7, major ? 0.78 : 0.72);
    c.flip.to = dir;
    if (calm) {
      c.flip.snap();
      c.named = true;
      flipAt[i] = 9;
      ui.blink();
    }
    sound.sfx.flip();
    buzz(0);
    window.setTimeout(() => { if (!signal.aborted) sound.sfx.reveal(major ? 'major' : 'minor', reversed, card.suit, moodOf(card.id)); }, calm ? 0 : major ? 260 : 190);
    tellSpread();
    ui.say(`${card.name}, ${reversed ? 'reversed' : 'upright'}`);
  };
  /** Back to the way up it came out of the pack. */
  const asDrawn = (c: CardView) => {
    c.way = c.pull.reversed;
    c.rollTo(c.way);
    if (c.turnedOver) c.turnOver(false);
    if (calm) {
      c.roll.snap();
      if (c.faceUp) c.flip.snap();
    }
  };
  /** Read the card the other way up. In the hand it spins round; inside its world only the words turn. */
  const setWay = (reversed: boolean) => {
    const s = machine.state, c = cards[focusCard];
    if (!c || c.way === reversed || (s !== 'inspect' && s !== 'world' && s !== 'dive')) return;
    c.way = reversed;
    ui.way(reversed);
    sound.sfx.turn(reversed);
    buzz(0);
    if (s === 'inspect') {
      ui.say(`${c.pull.card.name}, ${reversed ? 'reversed' : 'upright'}`);
      c.roll.tune(1.05, 0.68);
      c.rollTo(reversed);
      if (calm) {
        c.roll.snap();
        ui.blink();
      } else {
        spin = 0;
        sky.pulse(c.pose.x.x / (UNITS / 2), c.pose.y.x / (UNITS / 2));
      }
    } else if (s === 'world') {
      dive.whispered = true;
      if (ui.opened < 0) tellWay(true);
      else note(ui.opened);
    }
  };
  /** Bring the scan of the printed card, once, and hand it to the graphics card. */
  const fetchOriginal = (c: CardView) => (fetching[cards.indexOf(c)] ??= loadOriginal(c.pull.card.id, stopLoads.signal).then((t) => {
    if (!cards.includes(c)) return t.dispose(); // put away in the meantime
    renderer.initTexture(t);
    c.original = t;
  }));
  /** After a failure, so that it can be asked for again. */
  const forgetFetch = (c: CardView) => { delete fetching[cards.indexOf(c)]; };
  /** Turn the card in the hand over to the picture as it was printed, or back to the living one. */
  const showOriginal = (v: boolean) => {
    const c = cards[focusCard], here = () => machine.state === 'inspect' && cards[focusCard] === c;
    if (!c || !here() || c.turnedOver === v) return;
    if (v && !c.original) {
      ui.original('loading');
      relayout();
      fetchOriginal(c).then(() => { if (here()) showOriginal(true); }, () => {
        forgetFetch(c);
        if (!here()) return;
        ui.original('failed');
        relayout(); // the words need room
      });
      return;
    }
    c.update(0); // so that the scan is on it before it is seen
    c.flip.tune(1.05, 0.72);
    c.turnOver(v);
    ui.original(v ? 'shown' : 'away');
    ui.say(v ? `${c.pull.card.name}, the original card` : `${c.pull.card.name}, the living card`);
    sound.sfx.flip();
    buzz(0);
    if (calm) {
      c.flip.snap();
      ui.blink();
    } else {
      over = 0;
      sky.pulse(c.pose.x.x / (UNITS / 2), c.pose.y.x / (UNITS / 2));
    }
  };
  /** The card's line, for the way it is being read. */
  const tellWay = (name = false) => {
    const { pull, way, diorama } = cards[focusCard], text = (way && diorama?.notes.whisper) || pull.card.whisper;
    ui.whisper(text, way ? 'Reversed' : name ? 'Upright' : '');
    ui.say(`${way ? 'Reversed' : 'Upright'}. ${text}`);
  };
  /** Which place of the open note wears the ring. */
  let ringed = 0;
  /** Say what one thing in the world is, and what it stands for. */
  const note = (i: number, at?: { x: number; y: number }) => {
    const c = cards[focusCard], d = c?.diorama, n = d?.notes.notes[i];
    if (!d || !n || machine.state !== 'world') return;
    const text = c.way ? n.reversed : n.upright;
    dive.whispered = true;
    if (at || i !== ui.opened) ringed = spotOf(d, i, view.w, view.h, at);
    const p = d.locate(n.spots[ringed]);
    ui.whisper(text, n.name, 4.5 + text.length * 0.065, p.seen ? { x: p.x * view.w, y: p.y * view.h } : undefined);
    ui.openMark(i);
    ui.say(`${n.name}. ${text}`);
    sound.sfx.note(i);
    buzz(0);
  };
  const tapWorld = (x: number, y: number) => {
    const d = cards[focusCard]?.diorama;
    if (!d) return;
    const i = noteAt(d, x, y, view.w, view.h);
    if (i >= 0 && i !== ui.opened) note(i, { x, y });
    else if (ui.opened >= 0) ui.hush();
    else ui.glint();
  };
  /** Whether the card in the hand shows its original: turned over to it, or while it stands in for the world. */
  const showsOriginal = () => !!cards[focusCard] && (cards[focusCard].turnedOver || cards[focusCard].standsIn);
  /** Hold the original up close, or put it back beside its words. */
  const lookClose = (v: boolean) => {
    const c = cards[focusCard];
    if (machine.state !== 'inspect' || v === close || (v && !showsOriginal())) return;
    close = v;
    tilt.on = false;
    tilt.x = tilt.y = 0;
    ui.close(v);
    c.pose.tune(v ? 1.35 : 1.6, 0.92);
    relayout();
    if (calm) {
      c.pose.snap();
      ui.blink();
    }
    sound.sfx.ui();
    ui.say(v ? `${c.pull.card.name}, the original card, filling the screen` : 'Back at the card');
    if (v) stepIn();
    else {
      stepOut();
      settleWorld(focusCard);
    }
    if (performance.now() - lastKey < 6000) ui.focus(v ? 'unclose' : 'closer');
  };
  const tellWorld = () => {
    const c = cards[focusCard], w = worlds[focusCard];
    if (c) ui.world(c.diorama ? 'ready' : typeof w === 'string' ? w : asked[focusCard] ? 'again' : 'loading', c.standsIn);
  };
  const tellCard = () => {
    const c = cards[focusCard];
    for (const o of cards) if (o !== c) asDrawn(o);
    ui.read(c.pull, c.way, focusCard, cards.length);
    ui.original('away');
    fetchAt = 0.9;
    ui.say(`${c.pull.card.name}, ${c.pull.reversed ? 'reversed' : 'upright'}. ${focusCard + 1} of ${cards.length}`);
    for (const o of cards) o.pose.tune(2.1, 0.78);
    tilt.x = tilt.y = 0;
    tellWorld();
  };
  const inspect = (i: number) => {
    const c = cards[i];
    if (!c) return;
    if (!c.faceUp && machine.state === 'spread') return turnOver(i);
    if (!c.faceUp) { // reached with Next before it was turned
      c.faceUp = c.named = true;
      c.flip.to = 1;
    }
    focusCard = i;
    if (machine.state === 'inspect') {
      sound.sfx.ui();
      tellCard();
      relayout();
      if (calm) {
        for (const o of cards) o.pose.snap();
        ui.blink();
      }
    } else if (machine.go('inspect')) sound.sfx.ui();
  };
  const backToRack = () => {
    if (machine.go('rack')) sound.sfx.ui();
  };
  /** What a keyboard or a screen reader does with the pack in the hand. */
  const usePack = () => (machine.state === 'pull' ? drawCard() : autoTear());
  /** The phone's own way back leads out of a world, or away from the close look, and not out of Arcana. */
  const stepIn = () => {
    if (pushed) return;
    history.pushState({ arcana: 'in' }, '');
    pushed = true;
  };
  const stepOut = () => {
    if (!pushed) return;
    pushed = false;
    history.back();
  };
  const enterWorld = () => {
    const c = cards[focusCard];
    if (machine.state !== 'inspect' || !c?.diorama) return;
    if (c.turnedOver) {
      // Its world is on the other side: turn it first, and go in as it comes round.
      showOriginal(false);
      if (!calm) {
        goIn = true;
        return;
      }
    }
    while (!c.diorama.warm(renderer));
    sound.unlock();
    machine.go('dive');
  };
  const leaveWorld = () => {
    if (machine.state !== 'world' && machine.state !== 'dive') return;
    stepOut();
    machine.go('surface');
  };

  machine.on((s, prev) => {
    close = false;
    ui.show(s);
    if (s === 'rack') {
      clearCards();
      hero.group.visible = false;
      rack.show();
      rack.raise(calm);
      if (calm) ui.blink();
      sky.figure(lookOf(rack.selected).layer, prev === 'loading' && calm);
      tellPack(rack.selected);
      noHint();
      sound.cosmos(0.8);
    } else if (s === 'landing') {
      rack.lower(calm);
      noHint();
      ui.tearing(false);
      ui.stage('Tear the pack open');
      Object.assign(tease, { x: 0, t: 0 });
      ui.say(`${nameOf(heroIndex).name} pack taken, ${count} ${count === 1 ? 'card' : 'cards'} inside`);
      sound.cosmos(0.6);
      if (calm) {
        ui.blink();
        landing.t = 9;
      }
    } else if (s === 'tear') hintLater('Drag across the top to tear it open');
    else if (s === 'pull') {
      drawing = 0;
      autoDraw = false;
      wrapFall = -1;
      flipAt = pulls.map(() => -1);
      free = pulls.map(() => false);
      out.tune(7, 0.75);
      out.snap(0);
      leanTo = sideTo = leanGoal = sideGoal = 0;
      pack.tune(1.5, 0.8);
      for (const c of cards) if (c) c.group.visible = true;
      Object.assign(peek, { x: 0, t: 0, tapped: 9 });
      hintLater(pulls.length === 1 ? 'Slide the card out' : 'Slide each card out');
      tellPull();
      sound.cosmos(0.5);
    } else if (s === 'spread') {
      for (const c of cards) {
        c.pose.tune(1.8, 0.8);
        asDrawn(c);
      }
      rock = 0;
      ui.again((againReady = false));
      tellSpread();
      sound.cosmos(0.6);
    } else if (s === 'inspect') {
      if (prev === 'surface') tellWorld();
      else tellCard();
      noHint();
      spin = over = -1;
      goIn = false;
      sound.cosmos(0.45);
    } else if (s === 'dive') {
      const c = cards[focusCard];
      c.rollHome();
      glinted = false;
      ui.marks(c.diorama!.notes.notes);
      Object.assign(dive, { t: 0, mix: 0, enter: 0, open: 0, whispered: false, from: DIST - c.pose.z.x, x0: c.pose.x.x, y0: c.pose.y.x, roll: c.roll.x });
      look.x.snap(0);
      look.y.snap(0);
      sound.sfx.dive();
      sound.cosmos(0);
      buzz(0);
      stepIn();
      ui.say(`Stepping into ${c.pull.card.name}`);
    } else if (s === 'surface') {
      world?.stop();
      world = null;
      sound.sfx.surface();
      dive.t = prev === 'dive' && dive.mix <= 0 ? 1 - clamp(dive.t) : 0;
      ui.say('Back at the card');
    }
    // Panels have to be laid out before we can measure what is left for the scene.
    relayout();
    if (s === 'inspect' && prev === 'surface') cards.forEach((c, i) => { if (i !== focusCard) c.pose.snap(); });
    if (calm && (s === 'inspect' || s === 'spread') && prev !== 'surface') {
      for (const c of cards) c.pose.snap();
      ui.blink();
    }
    // Keyboard users are carried along: focus lands on the next thing to do.
    if (performance.now() - lastKey > 6000) return;
    if (s === 'spread') return ui.focusCard(prev === 'inspect' ? focusCard : 0);
    const f = ({ rack: 'rack', tear: 'stage', pull: 'stage', inspect: 'enter', world: 'leave' } as const)[s as 'rack'];
    if (f) ui.focus(f);
  });

  // ------------------------------------------------------------ fixed step
  /** Cards wait inside, tops just under the opening, and ride along with the pack. */
  const cardInPack = (i: number) => {
    const s = pack.s.x, order = i - drawing, mine = order === 0;
    const showing = smooth(0.15, 0.8, machine.t);
    const shows = (mine ? 0.15 + peek.x : Math.max(0.03, 0.1 - order * 0.035)) * showing;
    const up = TEAR_Y - 0.05 - CARD_H / 2 + shows + (mine ? out.x : 0);
    cards[i].pose.snap({
      x: pack.x.x + ((mine ? sideTo * smooth(0.05, 1, out.x) : 0) + (hash(i * 5) - 0.5) * 0.016) * s,
      y: pack.y.x + up * s,
      z: pack.z.x + ((pulls.length - 1) / 2 - i) * 0.021 * s + (mine ? smooth(0.7, 1.3, out.x) * 0.12 : 0),
      rx: pack.rx.x, ry: pack.ry.x, s,
      rz: pack.rz.x + (mine ? leanTo * smooth(0.1, 1.1, out.x) : (hash(i * 3 + 1) - 0.5) * 0.012),
    });
  };
  const land = (h: number) => {
    landing.t += h * landing.rate;
    const a = landing.from!, home = { y: pack.y.to, s: pack.s.to }, u = clamp(landing.t / 1.08);
    const up = smooth(0, 0.62, u), turn = 1 - (1 - clamp(u / 0.74)) ** 2.4, drop = clamp((u - 0.7) / 0.3), fall = drop * drop;
    pack.snap({
      x: mix(a.x, 0, up) + Math.sin(u * Math.PI) * 0.1,
      y: mix(mix(a.y, home.y + 0.22, 1 - (1 - up) ** 1.5), home.y, fall),
      z: mix(mix(a.z, 2.15, up), 0, fall),
      rx: mix(mix(a.rx, -0.2, up), 0, fall),
      ry: mix(a.ry, Math.PI * 2, turn) - Math.PI * 2,
      rz: mix(a.rz, 0.1, up) * (1 - fall),
      s: mix(a.s, home.s, up),
    });
    const end = u >= 1;
    if (end) pack.snap({ x: 0, y: home.y, z: 0, rx: 0, ry: 0, rz: 0, s: home.s });
    pack.y.to = home.y;
    pack.s.to = home.s;
    if (end) impact();
  };
  /** The pack sways under the hand, so find the finger on it afresh, before the step that uses it. */
  const aimTear = () => {
    if (grip !== 'tear' || !finger || !tear.dir) return;
    const p = local(hero.group, finger.x, finger.y, 0.05);
    if (p) tear.goal = clamp(p.x, -PACK_W / 2 - 0.05, PACK_W / 2 + 0.05);
  };
  const ripping = (h: number) => {
    const half = PACK_W / 2;
    if (tear.auto && !tear.holding) {
      if (!tear.dir) {
        tear.dir = 1;
        tear.front = -half - 0.02;
      }
      tear.auto += h;
      tear.goal = tear.front + tear.dir * (0.35 + 1.9 * smooth(0, 0.45, tear.auto)) * 0.2;
    }
    if (!tear.dir) return;
    const was = tear.front, goal = tear.dir > 0 ? Math.max(tear.goal, was) : Math.min(tear.goal, was);
    // Paper gives a little before it tears: the edge catches the finger within a frame or two.
    tear.front += (goal - was) * (1 - Math.exp(-h * (tear.auto && !tear.holding ? 5 : 150)));
    tear.speed = ease(tear.speed, Math.abs(tear.front - was) / h, 22, h);
    tear.progress = clamp((tear.dir * tear.front + half) / PACK_W);
    if (grip !== 'tilt-pack') {
      pack.rz.to = -tear.dir * clamp(tear.speed * 0.022, 0, 0.055);
      pack.x.to = tear.dir * clamp(tear.speed * 0.02, 0, 0.05);
    }
    if (tear.progress >= 0.92) finishTear();
  };
  /** After a card is turned: lift, rays, sparks, and down again. */
  const turning = (c: CardView, i: number, h: number) => {
    const major = c.pull.card.arcana === 'major', was = flipAt[i], T = major ? 0.95 : 0.52, half = major ? 0.42 : 0.3, t = slots[i];
    const now = (flipAt[i] += h), up = now < T ? 1 : 0;
    if (!t) return;
    c.pose.z.to = up * (major ? 1.15 : 0.6);
    c.pose.x.to = mix(t.x, 0, up * (major && pulls.length > 1 ? 0.22 : 0));
    c.rays = major ? ease(c.rays, now > 0.24 && now < 1.9 ? 1 : 0, now < 1.9 ? 3.4 : 1.7, h) : 0;
    if (was < T && now >= T) sound.sfx.cardDown();
    if (was < half && now >= half) {
      const n = major ? 60 : 16;
      c.shine = major ? 0.7 : 0.35;
      c.named = true;
      tellSpread();
      if (major && !calm) {
        kick.z.v += 1.5;
        sky.pulse(c.pose.x.x / (UNITS / 2), c.pose.y.x / (UNITS / 2));
      }
      mote(n, (j) => {
        const a = (j / n) * Math.PI * 2 + rnd(0.2), v = (major ? 1.6 : 0.8) * rnd(1.4, 0.4), s = c.pose.s.x;
        return { x: c.pose.x.x + Math.cos(a) * 0.5 * s, y: c.pose.y.x + Math.sin(a) * 0.8 * s, z: c.pose.z.x, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(0.4), size: 0.022 + rnd() ** 3 * (major ? 0.1 : 0.05), life: rnd(2, 0.8), kind: j % 5 ? DUST : SPARK, drag: 2 };
      });
    }
    if (now > 4) flipAt[i] = -1;
  };

  const fixed = (h: number) => {
    const s = machine.state;
    machine.t += h;
    rack.fixed(h);
    sky.step(h);
    for (const k of [kick.y, kick.z, kick.r, glow, open, lift, flash, thick, look.x, look.y]) k.step(h);

    if (s === 'landing' && landing.from) land(h);
    else pack.step(h);
    if (s === 'tear') ripping(h);
    if (tear.dir) {
      if (tear.done) tear.front += tear.dir * h * 5;
      glow.to = wrapFall > 0.45 ? 0 : tear.done ? 0.45 : 0.35 + 0.75 * tear.progress;
      open.to = tear.done ? 0.9 : 0.55 * smooth(0, 0.8, tear.progress);
      lift.to = 0.3 + 0.62 * tear.progress + clamp(tear.speed * 0.05, 0, 0.22);
    }
    if (strip.t >= 0) {
      const o = hero.strip;
      strip.t += h;
      strip.vy -= 5.2 * h;
      strip.vx *= 1 - 0.8 * h;
      strip.vz *= 1 - 0.6 * h;
      o.position.x += (strip.vx + Math.sin(strip.t * 7) * 0.5) * h;
      o.position.y += strip.vy * h;
      o.position.z += strip.vz * h;
      o.rotation.x += strip.wx * h;
      o.rotation.y += strip.wy * h;
      o.rotation.z += strip.wz * h;
      if (strip.t > 2.2) {
        o.visible = false;
        strip.t = -1;
      }
    }

    if (s === 'pull') {
      // The next card can't wait: it lifts itself a little, twice, and sinks back.
      const waiting = !finger && !autoDraw && machine.t > 1 && Math.abs(out.x) < 0.02, beat = peek.t % 2.7;
      peek.t = waiting ? peek.t + h : 0;
      peek.tapped += h;
      peek.x = ease(peek.x, (calm ? 0 : 0.085 * pulse(beat, 0, 0.5) + 0.05 * pulse(beat, 0.48, 0.86)) + 0.2 * pulse(peek.tapped, 0, 0.55), 26, h);
      leanTo = ease(leanTo, leanGoal, 14, h);
      sideTo = ease(sideTo, sideGoal, 14, h);
      out.step(h);
      if (out.x < 0) {
        out.x = 0;
        out.v = Math.max(0, out.v) * 0.2;
      }
      for (let i = drawing; i < cards.length; i++) if (cards[i]) cardInPack(i);
      if (out.x > 1.13 && drawing < cards.length) pop();
      if (wrapFall >= 0) {
        const was = wrapFall;
        wrapFall += h;
        if (was <= 0.45 && wrapFall > 0.45) {
          pack.tune(0.55, 1);
          pack.to({ y: -UNITS * 1.15, rz: 0.5, rx: -0.7, z: 0.4 });
        }
        if (wrapFall > 0.72) machine.go('spread');
      }
    }
    if (hero.group.visible && s === 'spread' && pack.y.x < -UNITS / 2 - PACK_H * 0.7) hero.group.visible = false;

    const flying = s === 'dive' || s === 'world' || (s === 'surface' && dive.t < 1);
    rock = s === 'spread' && !grip ? rock + h : 0;
    cards.forEach((c, i) => {
      if (!c || (s === 'pull' && !free[i])) return;
      if (s === 'spread' && !c.faceUp && !calm) {
        // Cards still face down rock a little, one after another, as if to turn.
        const k = grip === 'flip' && i === flipDrag ? 0 : pulse((rock - 1.3 - i * 0.16) % 4.2, 0, 1);
        c.pose.ry.to = -0.34 * k;
        if (!grip) c.pose.z.to = 0.16 * k;
      } else if (s === 'spread') c.pose.ry.to = 0;
      if (s === 'spread' && flipAt[i] >= 0) turning(c, i, h);
      else c.rays = ease(c.rays, 0, 5, h);
      if (s === 'inspect' && i === focusCard) {
        const t = time.value, sway = calm || tilt.on ? 0 : close ? 0.3 : 1;
        c.pose.ry.to = tilt.x * MAX_TILT + sway * Math.sin(t * 0.62) * 0.085;
        c.pose.rx.to = tilt.y * MAX_TILT + sway * Math.sin(t * 0.47 + 1.3) * 0.055;
        c.pose.z.to = sway * Math.sin(t * 0.8) * 0.03;
        c.pose.rx.tune(tilt.on ? 5.5 : 1.5, tilt.on ? 0.85 : 0.42);
        c.pose.ry.tune(tilt.on ? 5.5 : 1.5, tilt.on ? 0.85 : 0.42);
        if (spin >= 0) {
          const was = spin;
          spin += h;
          c.rays = ease(c.rays, spin < 0.55 ? 0.8 : 0, spin < 0.55 ? 7 : 3, h);
          if (was < 0.42 && spin >= 0.42) c.shine = 0.45;
          if (spin > 1.8) spin = -1;
        }
        if (over >= 0) {
          const was = over;
          over += h;
          if (spin < 0) c.rays = ease(c.rays, over < 0.5 ? 0.8 : 0, over < 0.5 ? 7 : 3, h);
          if (was < 0.34 && over >= 0.34) c.shine = 0.45;
          if (over > 1.8) over = -1;
        }
        if (fetchAt > 0 && (fetchAt -= h) <= 0) fetchOriginal(c).catch(() => forgetFetch(c));
        // Far enough back that a card on its side still fits the screen.
        const room = (view.w - inset.left - inset.right) * view.upp - 0.1;
        c.dip = ease(c.dip, clamp(DIST * ((CARD_H * c.pose.s.x) / room - 1), 0.7, 4), 9, h);
      } else c.dip = ease(c.dip, 0, 9, h);
      c.shine = ease(c.shine, 0, 3.2, h);
      if (c.faceUp && !c.diorama && !c.lost && (c.waited += h) > SLOW) standIn(i);
      if (!flying) c.step(h);
      if (goIn && i === focusCard && s === 'inspect' && Math.abs(c.flip.x) < 1.012) {
        goIn = false;
        c.flip.snap();
        enterWorld();
      }
    });
  };

  // ------------------------------------------------------------ into and out of the card
  /** Distance at which the window just covers the screen, as `renderWorld(…, 0)` frames it. */
  const coverDistance = (c: CardView) => (c.pose.s.x * Math.min(c.win.w / (view.w / view.h), c.win.h)) / (2 * TAN);
  /** Put the card between its reading place (k = 0) and filling the screen exactly (k = 1). */
  const diveTo = (c: CardView, k: number, roll: number) => {
    const d1 = coverDistance(c), e = 0.45 * k * k * (3 - 2 * k) + 0.55 * k * k;
    // Constant rush: the distance shrinks by equal factors, not equal steps.
    const d = dive.from * (d1 / dive.from) ** e, near = clamp((dive.from - d) / (dive.from - d1)), away = d / dive.from;
    const s = c.pose.s.x, r = Math.PI * roll, settle = 1 - smooth(0, 0.45, k);
    c.pose.z.snap(DIST - d);
    // Mirrors the card's own rotation: the window centre must end up on the lens axis.
    c.pose.x.snap(mix(dive.x0 * away, c.win.y * s * Math.sin(r), near));
    c.pose.y.snap(mix(dive.y0 * away, -c.win.y * s * Math.cos(r), near));
    c.pose.rx.snap(c.pose.rx.x * settle);
    c.pose.ry.snap(c.pose.ry.x * settle);
    c.pose.rz.snap(c.pose.rz.x * settle);
    c.roll.snap(roll);
    return e;
  };
  /** Moves the dive along; says whether the full-screen world is showing. */
  let eyeMix = 0;
  const travel = (dt: number): boolean => {
    const s = machine.state, c = cards[focusCard];
    eyeMix = 0;
    if (!c) return false;
    if (s === 'dive') {
      dive.t += calm ? 1 : dt / 1.15;
      const k = clamp(dive.t);
      eyeMix = smooth(0.3, 1, diveTo(c, k, dive.roll * (1 - smooth(0.05, 0.9, k))));
      c.update(dt);
      if (k < 1) return false;
      dive.mix = calm ? 1 : clamp(dive.mix + dt / 0.22);
      if (dive.mix >= 1) {
        machine.go('world');
        world = sound.enterWorld(c.diorama!.audio);
        if (calm) ui.blink();
      }
      return true;
    }
    if (s === 'world') {
      dive.enter = calm ? 1 : Math.min(1, dive.enter + dt / 1.9);
      // One thing at a time: the world opens and comes to rest, then its name settles, then its line, then what can be touched.
      if (dive.enter >= 1) dive.open += dt;
      if (dive.open > 0.1) ui.title(true);
      if (!dive.whispered && dive.open > 0.9) {
        dive.whispered = true;
        tellWay();
      }
      if (!glinted && dive.open > 2.1) {
        glinted = true;
        if (ui.opened < 0) ui.glint();
      }
      if (!finger) {
        look.rest += dt;
        if (look.rest > 1.4) {
          look.x.to = ease(look.x.to, 0, 0.55, dt);
          look.y.to = ease(look.y.to, 0, 0.55, dt);
        }
      }
      return true;
    }
    if (s === 'surface') {
      look.x.to = look.y.to = 0;
      if (dive.enter > 0) {
        dive.enter = calm ? 0 : Math.max(0, dive.enter - dt / 0.55);
        dive.mix = 1;
        eyeMix = 1;
        return true;
      }
      dive.t += calm ? 1 : dt / 0.62;
      // Fly back out along the same path.
      const k = 1 - clamp(dive.t), t = inspectPose(), home = c.way ? 1 : 0;
      c.pose.s.snap(t.s);
      Object.assign(dive, { x0: t.x, y0: t.y, from: DIST });
      eyeMix = smooth(0.3, 1, diveTo(c, k, home * (1 - smooth(0.05, 0.9, k))));
      dive.mix = Math.max(0, dive.mix - dt / 0.12);
      c.update(dt);
      if (dive.t >= 1) {
        c.roll.snap(home);
        machine.go('inspect');
      }
      return false;
    }
    return false;
  };

  // ------------------------------------------------------------ frame
  // Close to one art pixel per screen pixel. Fixed steps, judged by where the card is heading, so
  // its render targets are not rebuilt on every frame of a move.
  const STEPS = [0.6, 0.8, 1, 1.4, 2];
  const density = (c: CardView) => {
    const want = ((((c.win.w * c.pose.s.to * DIST) / (DIST - c.pose.z.to)) / view.upp) * view.dpr) / WINDOW_VOXELS;
    return STEPS.find((v) => v > want * 0.92) ?? 2;
  };
  /** Nobody is touching anything and nothing is flying: work that costs a few milliseconds won't be felt. */
  const quiet = () => {
    if (finger || autoDraw || jobs.length) return false;
    const s = machine.state;
    if (s === 'rack') return resting();
    if (s === 'tear') return machine.t > 0.45 && !tear.dir;
    return s !== 'spread' || flipAt.every((t) => t < 0 || t > 1.4);
  };
  const resting = () => machine.t > 1.2 && !finger && rack.present > 0.9 && rack.speed < 0.05;
  let turns = 0;
  const windows = () => {
    const s = machine.state;
    if (s === 'landing' || s === 'world') return;
    if (s === 'inspect' || s === 'dive' || s === 'surface') {
      const c = cards[focusCard];
      if (!c?.diorama || close) return; // its living side is out of sight
      if (!c.diorama.warm(renderer)) return;
      const eye = c.eyeFrom(camera);
      if (eyeMix > 0) eye.lerp(flightEye.set(c.win.x, c.win.y, WORLD_EYE), eyeMix);
      c.renderWindow(renderer, eye, time.value, s === 'inspect' ? density(c) : Math.min(2, Math.ceil(view.dpr)));
      return;
    }
    // A world that has just been built is handed to the graphics card a piece at a time, and drawn once, while nothing moves.
    const fresh = cards.find((c) => c?.diorama && !c.target);
    if (fresh) {
      if (quiet() && fresh.diorama!.warm(renderer)) fresh.renderWindow(renderer, flightEye.set(0, 0, 4.5), time.value, density(fresh));
      return;
    }
    if (s === 'rack' || s === 'tear') return;
    const seen = cards.filter((c) => c?.diorama && Math.abs(c.flip.x) > 0.4);
    if (!seen.length) return;
    // The card being turned is redrawn every frame; resting ones take turns.
    const moving = seen.find((c) => {
      const i = cards.indexOf(c);
      return (flipAt[i] >= 0 && flipAt[i] < 1.4) || (grip === 'flip' && i === flipDrag);
    });
    const c = moving ?? (turns++ % 2 ? null : seen[(turns >> 1) % seen.length]);
    c?.renderWindow(renderer, c.eyeFrom(camera), time.value, density(c));
  };

  let said = 0;
  const frame = (dt: number, draw = true) => {
    const s = machine.state;
    time.value += dt;
    // The pack under a resting finger is opened behind the scenes, so that its cards are ready long before they are drawn.
    rested = s === 'rack' && resting() ? rested + dt : 0;
    if (rested > 0.3) deal(rack.selected);
    // Printing a card costs a frame or two on a phone, so it waits until nothing is moving.
    if (jobs.length && (rested > 0.3 || (s === 'tear' && machine.t > 0.45 && !tear.dir) || s === 'pull' || s === 'spread')) jobs.shift()!();
    if (tip.text && !finger && (tip.wait -= dt) <= 0) {
      ui.hint(tip.text, false);
      tip.text = '';
    }

    if (s === 'rack') {
      if (dt > 0 && finger && grip === 'riffle') rack.touch(wx(finger.x), dt);
      else if (dt > 0 && hover.on && !finger) rack.touch(wx(hover.x), dt);
      if (rack.present > 0.92 && grip !== 'pull') prepare(rack.selected);
      ui.packReady(rack.present > 0.4);
      ui.headFade(1 - smooth(0.08, 0.3, rack.pull));
    }
    if (s === 'tear' && !tear.dir) {
      // One corner starts to give, twice, and closes again: this is where it tears. Then the other corner.
      const k = tease.t - 1, beat = k % 3.4;
      tease.t = grip || calm ? 0.4 : tease.t + dt;
      if (k > 0 && tease.x < 0.01) tease.dir = Math.floor(k / 3.4) % 2 ? -1 : 1;
      tease.x = ease(tease.x, k > 0 && !grip ? 0.6 * pulse(beat, 0, 0.6) + pulse(beat, 0.55, 1.45) : 0, 18, dt);
    }
    if (s === 'spread') {
      const ready = allUp() && time.value - lastTurn > 1.2;
      if (ready !== againReady) ui.again((againReady = ready));
    }
    if (spin >= 0 && spin < 0.75 && dt > 0 && s === 'inspect') {
      // Sparks come off the corners as it goes round.
      const c = cards[focusCard], q = c.pose.s.x, w = Math.PI * c.roll.v;
      mote(3, (i) => {
        const a = Math.PI * c.roll.x + (i % 2 ? 1.044 : -1.044) + (Math.random() < 0.5 ? Math.PI : 0), r = 0.99 * q;
        return { x: c.pose.x.x + Math.cos(a) * r, y: c.pose.y.x + Math.sin(a) * r, z: c.group.position.z, vx: -Math.sin(a) * w * r * 0.3 + rnd(0.2, -0.2), vy: Math.cos(a) * w * r * 0.3 + rnd(0.2, -0.2), vz: rnd(0.3), size: 0.02 + rnd() ** 3 * 0.075, life: rnd(1.5, 0.6), kind: i % 3 ? DUST : SPARK, drag: 2.2 };
      });
    }
    if (over >= 0 && over < 0.6 && dt > 0 && s === 'inspect') {
      // The same off its long edges as it is turned over.
      const c = cards[focusCard], q = c.pose.s.x, a = Math.PI * c.flip.x, w = Math.PI * c.flip.v;
      mote(3, (i) => {
        const side = i % 2 ? 1 : -1, r = (CARD_W / 2) * q * side;
        return { x: c.pose.x.x - Math.cos(a) * r, y: c.pose.y.x + rnd(0.86, -0.86) * q, z: c.group.position.z + Math.sin(a) * r, vx: Math.sin(a) * w * r * 0.3 + rnd(0.2, -0.2), vy: rnd(0.25, -0.15), vz: Math.cos(a) * w * r * 0.3 + rnd(0.3), size: 0.02 + rnd() ** 3 * 0.075, life: rnd(1.5, 0.6), kind: i % 3 ? DUST : SPARK, drag: 2.2 };
      });
    }
    if (tear.dir && s === 'tear') {
      const moving = tear.speed > 0.02;
      sound.sfx.tear(tear.progress, moving ? clamp(tear.speed / 5) : 0);
      if (moving && dt > 0) {
        const k = Math.floor(tear.progress / 0.055), sc = pack.s.x, x = pack.x.x + tear.front * sc, y = pack.y.x + TEAR_Y * sc;
        if (k > tear.ticks) {
          tear.ticks = k;
          buzz();
        }
        const tone = FLECKS[deck === 'major' ? 3 : lookOf(heroIndex).tone];
        mote(Math.min(4, Math.ceil(tear.speed * dt * 16)), () => ({ x: x + rnd(0.025, -0.025), y, z: 0.12, vx: -tear.dir * rnd(0.8) + rnd(0.25, -0.25), vy: rnd(1.2, 0.2), vz: rnd(0.8, 0.2), size: rnd(0.058, 0.02), life: rnd(1.6, 0.9), kind: FLECK, color: tone, gravity: 3.4, drag: 0.7 }));
        mote(Math.random() < 0.6 ? 1 : 0, () => ({ x, y, z: 0.12, vx: rnd(0.6, -0.6), vy: rnd(1.7, 0.4), vz: 0.3, size: rnd(0.08, 0.03), life: rnd(0.9, 0.4), kind: SPARK, drag: 1.5 }));
      }
    }
    if (s === 'pull' && drawing < pulls.length) {
      const v = Math.abs(out.v), k = Math.floor(out.x / 0.16);
      sound.sfx.slide(clamp(out.x / CARD_H), v > 0.05 ? clamp(v / 6) : 0);
      if (k > slideTick) buzz();
      slideTick = k;
    }

    // Travelling light: across the pack as it turns, across a card as it flips.
    const flipping = flipAt.findIndex((t) => t >= 0 && t < 1.15);
    let sw = -9;
    if (s === 'landing') sw = mix(-1.5, 1.7, smooth(0.08, 0.72, landing.t / 1.08));
    else if (s === 'tear' && machine.t < 0.9 && !calm) sw = mix(-1.6, 2, machine.t / 0.9);
    else if (flipping >= 0) sw = mix(-1.3, 1.8, smooth(0.12, 1.15, flipAt[flipping]));
    else if (spin >= 0 && spin < 1) sw = mix(-1.5, 1.9, smooth(0.05, 1, spin));
    else if (over >= 0 && over < 0.9) sw = mix(-1.5, 1.9, smooth(0.05, 0.9, over));
    else if (s === 'inspect' && !calm && (time.value % 9) / 1.7 < 1) sw = mix(-1.5, 1.8, (time.value % 9) / 1.7);
    sweep.value = sw;

    if (hero.group.visible) {
      const t = time.value, lifted = clamp(pack.z.x / 2), u = hero.u;
      pack.apply(hero.group);
      const hinting = !tear.dir && tease.x > 0.002 ? tease.x : 0;
      u.uDir.value = hinting ? tease.dir : tear.dir;
      u.uFront.value = hinting ? tease.dir * (-PACK_W / 2 - 0.02 + hinting * TEASE) : tear.front;
      u.uB.value.x = Math.max(0.004, thick.x);
      u.uGlow.value = Math.max(hinting * 0.4, glow.x) * (calm ? 1 : 0.93 + 0.07 * Math.sin(t * 5.3) * Math.sin(t * 3.1));
      u.uOpen.value = Math.max(0, open.x);
      u.uLift.value = hinting ? 0.3 + 0.5 * hinting : lift.x;
      u.uCurl.value = 2.7 + 0.12 * Math.sin(t * 1.3) + tear.speed * 0.05;
      u.uFlash.value = Math.max(0, flash.x);
      heroShadow.alpha = 0.62 - lifted * 0.4;
      heroShadow.mesh.position.set(0.04 + lifted * 0.2, -0.1 - lifted * 0.3, -0.16 - lifted * 0.4);
      hero.beam.visible = u.uGlow.value > 0.01;
    }

    const big = s === 'spread' && flipping >= 0 && cards[flipping]?.pull.card.arcana === 'major' ? flipping : -1;
    sky.dim = ease(sky.dim, big >= 0 ? 0.6 : 1, 4, dt);
    cards.forEach((c, i) => {
      if (!c?.group.visible) return;
      const aside = (s === 'inspect' || s === 'dive' || s === 'surface') && i !== focusCard;
      c.shade = ease(c.shade, aside ? 0.35 : big >= 0 && big !== i ? 0.5 : 1, 6, dt);
      c.update(dt, clamp(c.pose.z.x));
      if (s === 'spread') {
        const p = toPx(c.pose.x.x, c.pose.y.x, c.pose.z.x), k = (c.pose.s.x * p.k) / view.upp;
        ui.placeCard(i, p.x, p.y, CARD_W * k, CARD_H * k, nameRoom);
      }
    });

    const full = travel(dt), c = cards[focusCard];
    sky.update(dt);
    rack.update();
    motes.update(dt);
    camera.position.set(0, kick.y.x * 0.05, DIST + kick.z.x * 0.05);
    camera.rotation.z = kick.r.x * 0.05;
    camera.updateMatrixWorld();
    if (!draw) return;

    windows();
    renderer.setRenderTarget(null);
    if (!full || !c?.diorama) {
      renderer.render(scene, camera);
      return;
    }
    lookV.set(clamp(look.x.x, -1, 1), clamp(look.y.x, -1, 1));
    c.diorama.renderWorld(renderer, size, time.value, dive.enter, lookV);
    if (ui.marked) c.diorama.notes.notes.forEach((n, i) => {
      const p = c.diorama!.locate(n.spots[i === ui.opened ? ringed : spotOf(c.diorama!, i, view.w, view.h)]);
      ui.placeMark(i, p.x * view.w, p.y * view.h, p.seen && p.x > 0.01 && p.x < 0.99 && p.y > 0.01 && p.y < 0.99);
    });
    world?.cue((time.value / c.diorama.loop) % 1);
    if (dive.mix >= 1) return;
    // Hand over: the card's own picture dissolves over the same picture drawn full screen.
    const shown = [sky.group, rack.group, motes.points, hero.group, ...cards.filter((o) => o !== c).map((o) => o.group)].filter((o) => o.visible);
    for (const o of shown) o.visible = false;
    c.windowOnly(true, 1 - dive.mix);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = true;
    c.windowOnly(false, 1);
    for (const o of shown) o.visible = true;
  };

  // ------------------------------------------------------------ fingers
  const stage = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const hitCard = (x: number, y: number, below = 0) => {
    for (let i = cards.length - 1; i >= 0; i--) {
      if (!cards[i]?.group.visible) continue;
      const p = local(cards[i].group, x, y);
      if (p && Math.abs(p.x) < CARD_W / 2 + 0.03 && p.y < CARD_H / 2 + 0.03 && p.y > -CARD_H / 2 - 0.03 - (below * view.upp) / cards[i].pose.s.x) return i;
    }
    return -1;
  };
  const overRack = (y: number) => {
    const p = rack.poseOf(rack.selected), top = view.h / 2 - (p.y + rack.packHeight * 0.5 + 0.12) / view.upp;
    return y > top && y < view.h - inset.bottom + 6;
  };
  const skyTouch = (x: number, y: number, on = true) => sky.touch(wx(x) / (UNITS / 2), wy(y) / (UNITS / 2), on);
  const cursor = (x: number, y: number) => {
    const s = machine.state;
    const c = s === 'rack' ? (overRack(y) ? 'pointer' : '') : s === 'tear' || s === 'pull' || s === 'world' ? 'grab' : s === 'spread' ? (againReady || hitCard(x, y, NAME) >= 0 ? 'pointer' : '') : s === 'inspect' && (close || (hitCard(x, y) === focusCard && (cards[focusCard].diorama || showsOriginal()))) ? 'pointer' : '';
    if (canvas.style.cursor !== c) canvas.style.cursor = c;
  };

  const down = (e: PointerEvent) => {
    if (finger || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const { x, y } = stage(e), now = performance.now(), s = machine.state;
    finger = { id: e.pointerId, x, y, sx: x, sy: y, vx: 0, vy: 0, t: now, at: now, far: 0 };
    canvas.setPointerCapture(e.pointerId);
    sound.unlock();
    anchorX = x;
    anchorY = y;
    hover.on = false;
    grip = '';
    if (s === 'rack') grip = overRack(y) ? 'press' : '';
    else if (s === 'landing') landing.rate = 2.6;
    else if (s === 'tear') {
      const p = local(hero.group, x, y, 0.05), near = p && Math.abs(p.y - TEAR_Y) < 0.4 && Math.abs(p.x) < PACK_W / 2 + 0.5;
      grip = near ? 'tear' : 'tilt-pack';
      if (near) {
        tear.holding = true;
        tear.auto = 0;
      }
    } else if (s === 'pull') grip = drawing < pulls.length && !autoDraw ? 'card' : '';
    else if (s === 'spread') {
      flipDrag = hitCard(x, y, NAME);
      grip = flipDrag >= 0 ? 'press' : 'away';
      ui.againPressed(flipDrag < 0 && againReady);
    } else if (s === 'inspect') grip = hitCard(x, y) === focusCard ? 'tilt' : 'swipe';
    else if (s === 'world') grip = 'look';
  };
  const move = (e: PointerEvent) => {
    const { x, y } = stage(e);
    if (!finger) {
      if (e.pointerType !== 'mouse') return;
      const was = hover.on;
      hover.x = x;
      hover.on = machine.state === 'rack' && machine.t > 0.8 && overRack(y);
      if (was && !hover.on) rack.leave();
      skyTouch(x, y);
      cursor(x, y);
      return;
    }
    if (e.pointerId !== finger.id) return;
    const f = finger, now = performance.now(), dt = Math.max(4, now - f.at) / 1000, dx = x - f.x, dy = y - f.y, s = machine.state;
    f.vx = mix(f.vx, dx / dt, 0.45);
    f.vy = mix(f.vy, dy / dt, 0.45);
    f.x = x;
    f.y = y;
    f.at = now;
    f.far = Math.max(f.far, Math.hypot(x - f.sx, y - f.sy));
    skyTouch(x, y);
    if (s === 'rack') {
      if (grip === 'press' && f.far > 6) grip = 'riffle';
      if (grip === 'riffle') {
        // The anchor trails sideways movement, so only a real upward pull lifts a pack.
        const k = Math.min(1, Math.abs(dx) / 14);
        anchorX += (x - anchorX) * Math.max(k, 0.02);
        anchorY += (y - anchorY) * k;
        if (y > anchorY) anchorY = y;
        if (anchorY - y > 16 && anchorY - y > Math.abs(x - anchorX) * 1.1) {
          grip = 'pull';
          rack.goTo(rack.selected);
          noHint();
          anchorX = x;
          anchorY = y;
          sound.sfx.packLift();
          buzz(0);
        }
      }
      if (grip === 'pull') {
        // It sticks in the tray for a moment, then comes up with the finger.
        const up = (anchorY - y) * view.upp, k = up < 0 ? up * 0.15 : up < 0.18 ? up * 0.55 : 0.1 + (up - 0.18) * 0.97;
        rack.drag(k, (x - anchorX) * view.upp * 0.85);
      }
    } else if (s === 'tear' && grip === 'tear') {
      if (!tear.dir && Math.abs(x - f.sx) > 5 && Math.abs(x - f.sx) > Math.abs(y - f.sy) * 0.6) {
        tear.dir = Math.sign(x - f.sx);
        tear.front = tear.goal = tear.dir * (-PACK_W / 2 - 0.02 + (tear.dir === tease.dir ? tease.x * TEASE : 0));
        ui.tearing(true);
        ui.stage('Finish the tear');
        noHint();
      }
    } else if (s === 'tear' && grip === 'tilt-pack') {
      pack.ry.tune(4.5, 0.8);
      pack.rx.tune(4.5, 0.8);
      pack.ry.to = Math.tanh(((x - f.sx) / Math.min(view.w, 700)) * 2.6) * 0.62;
      pack.rx.to = Math.tanh(((y - f.sy) / view.h) * 3) * 0.42;
    } else if (s === 'pull' && grip === 'card') {
      const s2 = pack.s.x, up = ((f.sy - y) * view.upp) / s2, sideways = ((x - f.sx) * view.upp) / s2;
      out.tune(8, 0.8);
      // Foil grips the card for the first few millimetres, then it slides.
      out.to = up < 0 ? up * 0.05 : up < 0.09 ? up * 0.3 : 0.027 + (up - 0.09) * 0.95;
      leanGoal = clamp(-sideways / 2.2, -0.2, 0.2);
      sideGoal = clamp(sideways, -0.5, 0.5) * 0.45;
      if (up > 0.05) noHint();
    } else if (s === 'spread' && flipDrag >= 0) {
      const c = cards[flipDrag];
      if (!c.faceUp && grip === 'press' && f.far > 8 && Math.abs(x - f.sx) > Math.abs(y - f.sy)) grip = 'flip';
      if (grip === 'flip' && !c.faceUp) {
        c.flip.tune(6, 0.85);
        c.flip.to = clamp((x - f.sx) / Math.max(90, (CARD_W * c.pose.s.x) / view.upp), -0.98, 0.98);
        c.pose.z.to = 0.45 * Math.min(1, Math.abs(c.flip.to) * 2.5);
      }
    } else if (s === 'inspect' && grip === 'tilt') {
      const r = Math.min(view.w, 620) * 0.42;
      if (f.far > 5) tilt.on = true;
      tilt.x = Math.tanh((x - f.sx) / r);
      tilt.y = Math.tanh((y - f.sy) / r);
    } else if (s === 'world' && grip === 'look') {
      look.rest = 0;
      look.x.to = clamp(look.x.to - dx / (view.w * 0.55), -1, 1);
      look.y.to = clamp(look.y.to + dy / (view.h * 0.5), -1, 1);
    }
  };
  const up = (e: PointerEvent) => {
    if (!finger || e.pointerId !== finger.id) return;
    const f = finger, g = grip, s = machine.state, now = performance.now(), cancelled = e.type === 'pointercancel';
    const tap = !cancelled && f.far < 9 && now - f.t < 600, thrown = !cancelled && now - f.at < 90;
    const i = flipDrag;
    finger = null;
    grip = '';
    flipDrag = -1;
    ui.againPressed(false);
    tilt.on = false;
    tilt.x = tilt.y = 0;
    skyTouch(0, 0, false);
    if (s === 'rack') {
      if (g === 'riffle') rack.release(thrown && Math.abs(f.vx) > 260);
      else if (g === 'pull') {
        if (!cancelled && (rack.pull > 0.42 || (thrown && f.vy < -700 && rack.pull > 0.12))) take();
        else {
          rack.dropBack();
          ui.hint('Pull it all the way up');
        }
      } else if (g === 'press' && tap) {
        const p = rack.poseOf(rack.selected), px = toPx(p.x, p.y, p.z);
        const mine = rack.present > 0.5 && Math.abs(f.x - px.x) < ((PACK_W / 2) * p.s) / view.upp && Math.abs(f.y - px.y) < ((PACK_H / 2) * p.s) / view.upp;
        if (mine) take();
        else rack.goTo(Math.round(rack.indexAt(wx(f.x))));
      }
    } else if (s === 'tear') {
      tear.holding = false;
      pack.tune(2.2, 0.45);
      pack.to({ rx: 0, ry: 0, rz: 0, x: 0 });
      if (tear.dir) {
        sound.sfx.tear(tear.progress, 0);
        hintLater('Keep going, all the way across', 2.5);
      }
    } else if (s === 'pull' && g === 'card') {
      leanGoal = sideGoal = 0;
      if (tap) {
        // Only a tap: it jumps, to say which way it wants to go.
        peek.tapped = 0;
        sound.sfx.riffle(drawing, 0);
        buzz(0);
      }
      if (thrown && f.vy < -900 && out.x > 0.25) {
        out.tune(2.2, 0.9);
        out.to = 1.5;
        autoDraw = true;
      } else {
        out.tune(2.4, 0.8);
        out.to = 0;
      }
    } else if (s === 'spread' && i < 0) {
      if (tap && againReady) backToRack();
    } else if (s === 'world' && tap) tapWorld(f.x, f.y);
    else if (s === 'spread') {
      const c = cards[i];
      if (g === 'flip' && !c.faceUp) {
        if (Math.abs(c.flip.x) > 0.3 || (thrown && Math.abs(f.vx) > 500)) turnOver(i, Math.sign(c.flip.to) || 1);
        else {
          c.flip.tune(2, 0.6);
          c.flip.to = 0;
          c.pose.z.to = 0;
        }
      } else if (tap) inspect(i);
    } else if (s === 'inspect') {
      const dx = f.x - f.sx;
      if (close) {
        if (tap) lookClose(false);
      } else if (g === 'tilt' && tap) showsOriginal() ? lookClose(true) : enterWorld();
      else if (g === 'swipe' && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(f.y - f.sy) * 1.5) inspect(focusCard + (dx < 0 ? 1 : -1));
    }
  };
  canvas.addEventListener('pointerdown', down, { signal });
  canvas.addEventListener('pointermove', move, { signal });
  canvas.addEventListener('pointerup', up, { signal });
  canvas.addEventListener('pointercancel', up, { signal });
  canvas.addEventListener('pointerleave', () => {
    if (finger) return;
    if (hover.on) {
      hover.on = false;
      rack.leave();
    }
    skyTouch(0, 0, false);
  }, { signal });
  canvas.addEventListener('wheel', (e) => {
    if (machine.state !== 'rack') return;
    e.preventDefault();
    hover.on = false;
    rack.scrollBy((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.05);
  }, { signal, passive: false });
  addEventListener('keydown', (e) => {
    const s = machine.state;
    lastKey = performance.now();
    if (e.key === 'Escape' && (s === 'world' || s === 'dive')) {
      e.preventDefault();
      leaveWorld();
    } else if (e.key === 'Escape' && s === 'inspect') {
      e.preventDefault();
      if (close) lookClose(false);
      else if (cards[focusCard]?.turnedOver) showOriginal(false);
      else machine.go('spread');
    } else if (s === 'world' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const d = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.25], ArrowDown: [0, -0.25] }[e.key];
      if (!d) return;
      e.preventDefault();
      look.rest = 0;
      look.x.to = clamp(look.x.to + d[0], -1, 1);
      look.y.to = clamp(look.y.to + d[1], -1, 1);
    }
  }, { signal });
  addEventListener('popstate', () => {
    if (!pushed) return;
    pushed = false;
    if (close) lookClose(false);
    else if (machine.state === 'world' || machine.state === 'dive') machine.go('surface');
  }, { signal });

  // ------------------------------------------------------------ size, quality, loop
  const LEVELS = [2, 1.6, 1.3, 1, 0.8];
  let level = opt.coarse ? 1 : 0, slow = 16, judged = 0;
  const fit = () => {
    const w = ui.el.clientWidth, hh = ui.el.clientHeight;
    if (!w || !hh) return;
    Object.assign(view, { w, h: hh, upp: UNITS / hh, W: (w * UNITS) / hh, dpr: Math.min(devicePixelRatio || 1, LEVELS[level]) });
    renderer.setPixelRatio(view.dpr);
    renderer.setSize(w, hh, false);
    renderer.getDrawingBufferSize(size);
    camera.aspect = w / hh;
    camera.updateProjectionMatrix();
    sky.resize(w, hh, view.dpr);
    motes.scale = size.y / (2 * TAN);
    relayout();
  };
  const judge = (ms: number) => {
    if (ms > 250 || opt.debug) return;
    slow += (ms - slow) * 0.06;
    judged += ms;
    if (judged < 1600 || slow < 21.5 || level === LEVELS.length - 1) return;
    level++;
    judged = 0;
    slow = 16;
    fit();
  };
  let acc = 0, raf = 0, last = 0, frozen = false;
  /** Advance by `dt` seconds: springs in fixed sub-steps, then one frame. */
  const advance = (dt: number, draw = true) => {
    acc += dt;
    aimTear();
    while (acc >= H) {
      fixed(H);
      acc -= H;
    }
    frame(dt, draw);
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const gap = last ? now - last : 16;
    last = now;
    if (document.hidden || frozen) return;
    advance(Math.min(gap / 1000, 0.05));
    judge(gap);
  };
  const sizer = new ResizeObserver(() => {
    fit();
    if (frozen) frame(0);
  });
  /**
   * Draw everything once, out of sight behind the opening screen. Compiling a shader is only half the work: graphics
   * drivers finish the job at its first real draw, which would otherwise be the moment a pack lands or tears.
   */
  const rehearse = () => {
    const u = hero.u, one = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0.02, life: 0.02 };
    for (const kind of [DUST, FLECK, SPARK]) motes.add({ ...one, kind });
    motes.update(0);
    hero.group.visible = hero.beam.visible = hero.strip.visible = spare.group.visible = true;
    u.uDir.value = 1;
    u.uGlow.value = 0.5;
    spare.show();
    rack.fixed(H);
    rack.update();
    scene.traverse((o) => { if (!o.frustumCulled) return; o.frustumCulled = false; rehearsed.push(o); });
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    for (const o of rehearsed) o.frustumCulled = true;
    hero.group.visible = spare.group.visible = false;
    u.uDir.value = u.uGlow.value = 0;
    motes.update(0.1);
    worldsReady = primeWorlds(renderer);
  };
  /** Lay out a reading that was put by. */
  const resume = (k: Kept) => {
    const was = k.cards.flatMap(([id, reversed]) => { const card = DECK.find((c) => c.id === id); return card ? [{ card, reversed }] : []; });
    if (was.length !== k.cards.length) return;
    forced = was;
    deal(rack.selected);
    flush();
    rack.lower(true);
    drawing = pulls.length;
    free = pulls.map(() => true);
    flipAt = pulls.map(() => -1);
    cards.forEach((c, i) => {
      c.group.visible = true;
      c.faceUp = c.named = k.cards[i][2];
      c.flip.to = c.faceUp ? 1 : 0;
      c.flip.snap();
    });
    machine.force('spread');
    if (cards[k.at]?.faceUp) inspect(k.at);
    for (const c of cards) c.pose.snap();
  };
  const rehearsed: Object3D[] = [];
  let worldsReady: { dispose(): void } | null = null;
  const start = () => {
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      if (!signal.aborted) onFail('The graphics on this device reset. Reload to carry on.');
    }, { signal });
    fit();
    prepare(rack.selected);
    for (const t of [kit.back, kit.gold, artArray]) renderer.initTexture(t);
    const open = () => {
      if (signal.aborted || machine.state !== 'loading') return;
      rehearse();
      machine.go('rack');
      if (opt.kept) resume(opt.kept);
      sizer.observe(ui.el);
      raf = requestAnimationFrame(loop);
      ui.ready();
    };
    // Compile everything up front; a slow driver still gets to start.
    if (renderer.extensions.has('KHR_parallel_shader_compile')) {
      renderer.compileAsync(scene, camera).then(open, open);
      window.setTimeout(open, 5000);
    } else {
      renderer.compile(scene, camera);
      open();
    }
  };

  // ------------------------------------------------------------ debug (?debug)
  const settle = (sec: number, draw = false) => {
    for (let t = 0; t < sec - 1e-6; t += 1 / 60) advance(1 / 60, false);
    if (draw) frame(0);
  };
  const turnNext = () => {
    const i = cards.findIndex((c) => !c.faceUp);
    if (i >= 0) turnOver(i);
  };

  const debug = {
    /** The same calls the controls make. */
    act: { take, autoTear, drawCard, turnNext, inspect, enterWorld, leaveWorld, setWay, showOriginal, lookClose, note, backToRack },
    get state() { return machine.state; },
    get cards() { return cards; },
    get pulls() { return pulls.map((p) => [p.card.id, p.reversed]); },
    machine, rack, sky, hero, pack, tear, tease, peek, out, dive, look, renderer, view, time, glow, open, lift, motes,
    freeze(v = true) { frozen = v; last = 0; },
    /** Run `sec` seconds at 60 Hz, then draw once. */
    step(sec = 1 / 60) { settle(sec, true); },
    draw() { frame(0); },
    /** What the next pack holds. */
    setPull(ids: string[], reversed: boolean[] = []) {
      forced = ids.map((id, i) => {
        const card = DECK.find((c) => c.id === id);
        if (!card) throw new Error(`No card ${id}`);
        return { card, reversed: !!reversed[i] };
      });
      count = forced.length as PackSize;
      rack.setPack(count, deck === 'major');
    },
    async loaded() {
      for (let i = 0; i < 600 && !(cards.length === pulls.length && cards.every((c) => c.diorama || c.failed)); i++) await new Promise((r) => setTimeout(r, 50));
    },
    /** Walk to a step with everything at rest. Freezes time. */
    async goto(to: State, o: { card?: number; tear?: number; out?: number; dive?: number } = {}) {
      frozen = true;
      if (machine.state !== 'rack') machine.force('rack');
      settle(2);
      if (to === 'rack') return frame(0);
      take();
      if (to === 'landing') return settle(o.dive ?? 0.5, true);
      flush();
      settle(2.4);
      if (to === 'tear') {
        if (o.tear) {
          Object.assign(tear, { dir: 1, front: -PACK_W / 2, goal: (o.tear - 0.5) * PACK_W, holding: true });
          settle(0.7);
        }
        return settle(0.2, true);
      }
      Object.assign(tear, { dir: 1, front: PACK_W / 2, progress: 1 });
      finishTear();
      settle(2.4);
      if (to === 'pull') {
        out.to = o.out ?? 0;
        return settle(0.7, true);
      }
      while (drawing < pulls.length) {
        drawCard();
        settle(1.2);
      }
      settle(2);
      await debug.loaded();
      for (let i = 0; i < 400 && cards.some((c) => c.diorama && !c.target); i++) frame(0);
      if (to === 'spread') return settle(0.2, true);
      cards.forEach((_, i) => {
        turnOver(i);
        settle(0.3);
      });
      settle(4.2);
      inspect(o.card ?? 0);
      settle(1.6);
      if (to === 'inspect') return settle(0.1, true);
      enterWorld();
      settle(to === 'dive' ? o.dive ?? 0.6 : 4, true);
    },
  };

  return {
    start, debug, sound, take, autoTear, drawCard, usePack, inspect, enterWorld, leaveWorld, setWay, showOriginal, lookClose, note, backToRack, relayout,
    toSpread() { machine.go('spread'); },
    putBack() { if (!tear.dir) machine.go('rack'); },
    step(n: number) { inspect(focusCard + n); },
    retry() {
      if (!cards[focusCard]) return;
      asked[focusCard] = performance.now();
      load(focusCard, 1);
      tellWorld();
    },
    /** Put the reading by, so that it is still here after a reload. */
    keep() {
      if (['spread', 'inspect', 'dive', 'world', 'surface'].includes(machine.state)) keepReading({ cards: cards.map((c) => [c.pull.card.id, c.pull.reversed, c.faceUp]), at: machine.state === 'spread' ? -1 : focusCard });
    },
    setCount(n: PackSize) {
      count = n;
      rack.setPack(count, deck === 'major');
      sound.unlock();
      sound.sfx.ui();
    },
    setDeck(d: DeckChoice) {
      deck = d;
      rack.setPack(count, deck === 'major');
      sound.unlock();
      sound.sfx.ui();
      // The two buttons have no words on them, so what they mean is said here.
      ui.hint(d === 'major' ? 'Major arcana only: 22 cards' : 'The full deck: 78 cards');
      clearTimeout(said);
      said = window.setTimeout(() => { if (!signal.aborted && machine.state === 'rack') noHint(); }, 2600);
    },
    rackMove(n: number) {
      sound.unlock();
      rack.nudge(n);
    },
    dispose() {
      cancelAnimationFrame(raf);
      sizer.disconnect();
      world?.stop();
      clearCards();
      stopBuilder();
      worldsReady?.dispose();
      clearTimeout(said);
      spare.dispose();
      kit.dispose();
      rack.dispose();
      hero.dispose();
      heroShadow.dispose();
      sky.dispose();
      motes.dispose();
      foil.dispose();
      artArray.dispose();
      sound.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
export type Experience = ReturnType<typeof createExperience>;
