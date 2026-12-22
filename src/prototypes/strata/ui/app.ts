// The interface: five tools, one finger, and everything else one tap away.
import { Check, CloudSun, Dices, Eye, Hammer, History, Lamp, Minus, MousePointer2, Pause, Pickaxe, Pin, Play, Plus, Redo2, Share2, Shuffle, Sprout, Trash2, Undo2, Volume2, VolumeX, X, ChevronDown, Layers2, Sprout as Leaf, Eraser } from 'lucide';
import { h } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { icon, setIcon } from '../../../lib/icon';
import { BIOME } from '../engine/biomes';
import { opening } from '../engine/compose';
import { pack, unpack } from '../engine/pack';
import { PIECE, PIECES } from '../engine/pieces';
import type { Item } from '../engine/plan';
import { PLANT, PLANTS } from '../engine/plants';
import { hash } from '../engine/rng';
import { BIOMES, CELL as C, GH, GROW, GW, MATERIALS, type BiomeId, type Grow, type Material, type Recipe, type Strung, type Weather } from '../engine/world';
import { Stage } from '../view/stage';
import { Editor, brush, chunk } from './editor';
import { gestures, type Point } from './gestures';
import { clean, family, newName } from './names';
import { art, btn, radio, reveal, sheet, slider, stack } from './parts';
import { sharing } from './share';
import { Thumbs } from './thumbs';

type Tool = 'build' | 'carve' | 'grow' | 'place' | 'mood';
const SAVE = 'strata:world';
const PREV = 'strata:before';
const STRINGS = [
  { id: 'wire', label: 'Wire' }, { id: 'bundle', label: 'Cables' }, { id: 'chain', label: 'Chain' }, { id: 'hose', label: 'Hose' },
  { id: 'vine', label: 'Vine' }, { id: 'cloth', label: 'Banner' }, { id: 'cord', label: 'Hanging lamp' },
] as const;
const isString = (k: string) => STRINGS.some((s) => s.id === k);
const label = (s: string) => s[0].toUpperCase() + s.slice(1);
const thingName = (k: string) => PIECE.get(k)?.name ?? PLANT.get(k)?.name ?? STRINGS.find((s) => s.id === k)?.label ?? 'Thing';
const TIMES = ['Dawn', 'Day', 'Dusk', 'Night'];

export interface Opening {
  recipe: Recipe | null; // null: nothing saved, start with a surprise
  shared: boolean; // came from a link, so look first and remix on request
}

export function app(root: HTMLElement, signal: AbortSignal, slug: string): { open: (o: Opening) => Promise<void>; stage: Stage; editor: Editor } {
  const canvas = h('canvas', { class: 's-canvas', 'aria-label': 'Your world. Drag to use the selected tool. Use two fingers to move and zoom.', role: 'img' });
  const ring = h('div', { class: 's-ring', 'aria-hidden': 'true' });
  const mark = h('div', { class: 's-mark', 'aria-hidden': 'true' });
  const say = h('p', { class: 's-say', role: 'status' });
  const pop = h('div', { class: 's-pop', role: 'group', 'aria-label': 'Selected thing' });
  pop.hidden = true;
  const box = h('div', { class: 's is-loading' }, canvas, ring, mark);
  root.append(box);
  const stage = new Stage(canvas, signal);
  const ed = new Editor();
  const thumbs = new Thumbs(signal);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  stage.calm = calm.matches;
  calm.addEventListener('change', () => (stage.calm = calm.matches), { signal });

  let tool: Tool = 'build';
  let band = 1;
  let material: Material = 'stone';
  let size = 1; // index into SIZES
  let edge: 'clean' | 'broken' = 'broken';
  let kind: Grow = 'moss';
  let less = false;
  let thing = 'select';
  let looking = false;
  let spot = false; // waiting for a tap to reroll one place
  let picked: number | null = null;
  let taught = localStorage.getItem('strata:taught') === '1';
  const SIZES = [2, 4, 7];

  // ---- Saying things

  let sayTimer = 0;
  const tell = (text: string, ms = 2600) => {
    clearTimeout(sayTimer);
    say.textContent = text;
    say.classList.toggle('is-on', !!text);
    if (ms) sayTimer = window.setTimeout(() => say.classList.remove('is-on'), ms);
  };

  // ---- Top bar

  const nameText = h('span', { class: 's-name' });
  const world = h('button', { class: 's-btn s-world', type: 'button', 'aria-haspopup': 'dialog' }, icon(Leaf, 18), nameText, icon(ChevronDown, 16));
  const pause = stack('Pause', Pause, '', () => setPause(!stage.paused));
  const look = stack('Look', Eye, '', () => setLook(true, true));
  const share = stack('Share', Share2, '', () => openShare());
  share.setAttribute('aria-haspopup', 'dialog');
  const top = h('header', { class: 's-top' }, world, h('div', { class: 's-group' }, pause, look, share));
  // Sound starts off every time: nobody likes a page that makes noise uninvited.
  let soundSync: (on: boolean) => void = () => {};
  const setSound = (on: boolean) => {
    lookSound.setAttribute('aria-pressed', String(on));
    setIcon(lookSound, on ? Volume2 : VolumeX, 20);
    soundSync(on);
    stage.sound.turn(on).then(
      () => tell(on ? (stage.paused ? 'Sound is on. Press Play to hear it.' : 'Sound on') : 'Sound off', 1500),
      () => {
        stage.sound.on = false;
        lookSound.setAttribute('aria-pressed', 'false');
        setIcon(lookSound, VolumeX, 20);
        soundSync(false);
        tell('This browser didn’t allow sound.', 3000);
      },
    );
  };
  const hush = () => stage.sound.hush(stage.paused || document.hidden);
  document.addEventListener('visibilitychange', hush, { signal });
  const setPause = (on: boolean) => {
    stage.paused = on;
    hush();
    for (const b of [pause, lookPause]) {
      setIcon(b, on ? Play : Pause, 20);
      b.querySelector('span')!.textContent = on ? 'Play' : 'Pause';
    }
  };

  // ---- Dock

  const undo = stack('Undo', Undo2, '', () => doUndo());
  const redo = stack('Redo', Redo2, '', () => ed.redo() && drop());
  const again = stack('Again', Dices, '', () => setMenu(!!menu.hidden));
  again.setAttribute('aria-expanded', 'false');
  const depth = radio<string>('Depth', [{ id: '0', label: 'Front' }, { id: '1', label: 'Middle' }, { id: '2', label: 'Back' }], '1', (id) => {
    band = Number(id);
    peek(1400);
    tell(['Front: closest and darkest', 'Middle: where most things are', 'Back: far and pale'][band], 1500);
  });
  const panel = h('div', { class: 's-panel' });
  const TOOLS = [
    { id: 'build', label: 'Build', node: Hammer }, { id: 'carve', label: 'Carve', node: Pickaxe }, { id: 'grow', label: 'Grow', node: Sprout },
    { id: 'place', label: 'Place', node: Lamp }, { id: 'mood', label: 'Mood', node: CloudSun },
  ] as const;
  const tools = radio<Tool>('Tool', TOOLS, 'build', (t) => setTool(t), 's-tools');
  const menu = h('div', { class: 's-menu', role: 'group', 'aria-label': 'Grow the details again' });
  menu.hidden = true;
  const row = h('div', { class: 's-row' }, h('div', { class: 's-group' }, undo, redo), depth.el, again);
  const dock = h('footer', { class: 's-dock' }, menu, row, panel, tools.el);
  const lookPause = stack('Pause', Pause, '', () => setPause(!stage.paused));
  const lookDone = btn('Done', Check, 's-main', () => setLook(false, true));
  const lookSound = stack('Sound', VolumeX, '', () => setSound(!stage.sound.on));
  lookSound.setAttribute('aria-pressed', 'false');
  const lookBar = h('div', { class: 's-look' }, lookPause, lookSound, lookDone);
  box.append(top, say, pop, dock, lookBar);

  const doUndo = () => {
    if (ed.undo()) drop();
  };
  ed.onHistory = () => {
    undo.disabled = !ed.canUndo;
    redo.disabled = !ed.canRedo;
  };
  ed.onHistory();

  // ---- Saving

  let saveTimer = 0;
  let mine = true; // false while looking at somebody else's world
  const save = () => {
    clearTimeout(saveTimer);
    if (!mine) return;
    const r = ed.r;
    saveTimer = window.setTimeout(async () => {
      const s = await pack(r);
      try {
        localStorage.setItem(SAVE, s);
      } catch {
        tell('This device is out of space, so changes aren’t being saved.', 5000);
      }
    }, 250);
  };

  ed.onChange = () => {
    stage.show(ed.r);
    nameText.textContent = ed.r.seed;
    panelSync();
    save();
  };

  // ---- Focus on one depth while working

  let peekTimer = 0;
  const focus = (on: boolean) => {
    const f = on && band > 0 && tool !== 'mood' && !looking ? band : -1;
    if (stage.view.focus === f) return;
    stage.view.focus = f;
    stage.view.stale = true;
  };
  const peek = (ms: number) => {
    clearTimeout(peekTimer);
    focus(true);
    peekTimer = window.setTimeout(() => focus(false), ms);
  };

  // ---- Tool panels

  let panelSync: () => void = () => {};
  const sizes = () => radio('Size', [{ id: '0', label: 'S' }, { id: '1', label: 'M' }, { id: '2', label: 'L' }], String(size), (id) => (size = Number(id)), 's-seg s-sizes');
  let artBiome = '';
  const swatchCache = new Map<string, HTMLCanvasElement>();
  const picture = (id: string, w: number, hh: number, go: (c: HTMLCanvasElement) => void) => {
    const key = `${id}/${ed.r.biome}`;
    let c = swatchCache.get(key);
    if (!c) {
      c = art(w, hh);
      swatchCache.set(key, c);
      go(c);
    }
    return c;
  };

  const panels: Record<Tool, () => (Node | string)[]> = {
    build: () => {
      const list = MATERIALS.map((m) => ({ id: m, label: label(m), art: picture('m-' + m, 52, 40, (c) => void thumbs.draw(c, { material: m, biome: ed.r.biome })) }));
      return [radio<Material>('Material', list, material, (m) => (material = m), 's-strip').el, sizes().el];
    },
    carve: () => [
      radio('Edge', [{ id: 'clean', label: 'Clean edge' }, { id: 'broken', label: 'Broken edge' }], edge, (e) => (edge = e)).el,
      sizes().el,
    ],
    grow: () => [
      radio<Grow>('What to grow', GROW.map((g) => ({ id: g, label: label(g) })), kind, (g) => (kind = g), 's-seg s-wide').el,
      radio('Add or clear', [{ id: 'more', label: 'Add', node: Plus }, { id: 'less', label: 'Clear', node: Eraser }], less ? 'less' : 'more', (v) => (less = v === 'less')).el,
      sizes().el,
    ],
    place: () => {
      const small = (id: string) => picture('t-' + id, 48, 48, (c) => (isString(id) ? thumbs.strung(c, id, ed.r.biome) : void thumbs.draw(c, { thing: id, biome: ed.r.biome })));
      const list = [
        { id: 'select', label: 'Select', node: MousePointer2 },
        ...STRINGS.map((s) => ({ id: s.id as string, label: s.label, art: small(s.id) })),
        ...PIECES.filter((p) => p.id !== 'post').map((p) => ({ id: p.id, label: p.name, art: small(p.id) })),
        ...PLANTS.map((p) => ({ id: p.id, label: p.name, art: small(p.id) })),
      ];
      return [radio('Piece', list, thing, (t) => {
        thing = t;
        drop();
        tell(t === 'select' ? 'Tap something to keep, swap or remove it' : isString(t) ? 'Drag between two points to hang it' : 'Tap to place it', 2200);
      }, 's-strip').el];
    },
    mood: () => moodPanel(),
  };

  function moodPanel(): Node[] {
    const m = ed.r.mood;
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    const live = (k: 'overgrown' | 'ruined' | 'wet' | 'foggy' | 'time' | 'water', heavy: boolean) => ({
      input: (v: number) => {
        ed.begin();
        ed.mood({ [k]: v });
        stage.mood(ed.r.mood, ed.r.biome, true);
        if (heavy) stage.later(ed.r);
        else stage.recipe = ed.r;
      },
      done: () => ed.commit(),
    });
    const s = {
      time: slider('Time of day', m.time, { max: 3.99, show: (v) => TIMES[Math.round(v) % 4], ...live('time', false) }),
      water: slider('Water', m.water, { max: 260, show: (v) => (v < 4 ? 'None' : `${Math.round(v / 2.6)}%`), ...live('water', false) }),
      overgrown: slider('Overgrown', m.overgrown, { show: pct, ...live('overgrown', true) }),
      ruined: slider('Ruined', m.ruined, { show: pct, ...live('ruined', true) }),
      wet: slider('Wet', m.wet, { show: pct, ...live('wet', true) }),
      foggy: slider('Foggy', m.foggy, { show: pct, ...live('foggy', false) }),
    };
    const weather = radio<Weather>('Weather', [{ id: 'clear', label: 'Clear' }, { id: 'drift', label: 'Cloudy' }, { id: 'rain', label: 'Rain' }, { id: 'storm', label: 'Storm' }], m.weather, (w) => {
      ed.begin();
      ed.mood({ weather: w });
      ed.commit();
    }, 's-seg s-wide');
    const dressed = radio<BiomeId>('Dressed as', BIOMES.map((b) => ({ id: b, label: BIOME[b].name })), ed.r.biome, (b) => ed.biome(b), 's-seg s-wide');
    const sound = radio('Sound', [{ id: 'off', label: 'Off', node: VolumeX }, { id: 'on', label: 'On', node: Volume2 }], stage.sound.on ? 'on' : 'off', (v) => setSound(v === 'on'), 's-seg s-wide');
    soundSync = (on) => sound.set(on ? 'on' : 'off');
    panelSync = () => {
      const n = ed.r.mood;
      for (const k of Object.keys(s) as (keyof typeof s)[]) s[k].set(n[k]);
      weather.set(n.weather);
      dressed.set(ed.r.biome);
    };
    return [
      h('div', { class: 's-grid' }, s.time.el, s.water.el, s.overgrown.el, s.ruined.el, s.wet.el, s.foggy.el),
      h('div', { class: 's-field' }, h('span', {}, 'Weather'), weather.el),
      h('div', { class: 's-field' }, h('span', {}, 'Dressed as'), dressed.el),
      h('div', { class: 's-field' }, h('span', {}, 'Sound'), sound.el),
    ];
  }

  const setTool = (t: Tool) => {
    tool = t;
    spot = false;
    drop();
    setMenu(false);
    tools.set(t);
    panelSync = () => {};
    panel.replaceChildren(...panels[t]());
    panel.className = `s-panel s-panel-${t}`;
    reveal(panel.querySelector('.s-strip [aria-checked=true]'));
    depth.el.classList.toggle('is-off', t === 'mood');
    if (t === 'mood') tell('Drag the picture to move the sun', 2600);
    else if (t === 'place') tell(thing === 'select' ? 'Tap something to keep, swap or remove it' : 'Tap to place it', 2600);
    else if (t === 'grow') tell('Paint where it should grow', 1800);
    else tell('');
    fit();
  };

  // ---- Again

  const setMenu = (on: boolean) => {
    menu.hidden = !on;
    again.setAttribute('aria-expanded', String(on));
    if (on) drop();
  };
  const reroll = (b: HTMLElement, where: 'all' | number) => {
    setBusy(b, true);
    ed.again(where);
    const off = watch(() => {
      setBusy(b, false);
      off();
    });
  };
  const everywhere = btn('Everywhere', Dices, '', () => reroll(everywhere, 'all'));
  const thisDepth = btn('This depth', Layers2, '', () => {
    reroll(thisDepth, band);
    peek(1200);
  });
  const oneSpot = btn('One spot', MousePointer2, '', () => {
    setMenu(false);
    spot = true;
    tell('Tap a spot to grow it again', 0);
  });
  const four = btn('Show 4', Shuffle, '', () => showFour());
  menu.append(h('p', {}, 'Grow the details again. Your shapes stay put.'), h('div', { class: 's-menu-row' }, everywhere, thisDepth, oneSpot, four));

  /** Call back when the scene has finished rebuilding. */
  const watchers = new Set<() => void>();
  const watch = (fn: () => void) => {
    watchers.add(fn);
    return () => watchers.delete(fn);
  };
  stage.onChunk = (left) => {
    if (!left) for (const w of [...watchers]) w();
  };

  function dialog(title: string, body: Node[], closed: () => void = () => {}) {
    setMenu(false);
    drop();
    const s = sheet(title, X, body, closed);
    box.append(s.el);
    s.el.showModal();
    return s;
  }

  /** Resolves when nothing is left to rebuild. */
  const settled = () => new Promise<void>((ok) => {
    if (!stage.pending) return ok();
    const off = watch(() => {
      off();
      ok();
    });
  });
  function openShare(): void {
    focus(false);
    const s = sharing({ stage, recipe: ed.r, slug, calm: () => stage.calm, settled });
    dialog('Share this world', s.body, s.stop);
    void s.show();
    signal.addEventListener('abort', s.stop, { once: true });
  }

  function showFour(): void {
    const { view } = stage;
    const w = 92;
    const hh = Math.min(200, Math.round((w * view.vh) / view.vw));
    const grid = h('div', { class: 's-thumbs' });
    const s = dialog('Four ways to grow it', [h('p', { class: 's-note' }, 'Same shapes, different details.'), grid]);
    for (let i = 1; i <= 4; i++) {
      const c = art(w * 2, hh * 2);
      const r = { ...ed.r, dress: ed.r.dress + i };
      void thumbs.draw(c, { recipe: r, rect: { x: Math.max(0, stage.x), y: Math.max(0, stage.y), w: view.vw, h: view.vh } });
      const b = h('button', { class: 's-card', type: 'button' }, c, h('span', {}, String(i)));
      b.addEventListener('click', () => {
        ed.begin();
        ed.r.dress += i;
        ed.commit();
        s.shut();
      });
      grid.append(b);
    }
  }

  // ---- New world

  world.addEventListener('click', () => newWorld());
  function newWorld(): void {
    let biome = ed.r.biome;
    let names = family(ed.r.seed);
    const input = h('input', { type: 'text', class: 's-input', value: ed.r.seed, maxlength: 40, autocomplete: 'off', spellcheck: 'false', id: 's-seed', enterkeyhint: 'done' });
    const grid = h('div', { class: 's-thumbs', role: 'group', 'aria-label': 'Worlds to choose from' });
    const line = h('p', { class: 's-note' });
    const paintCards = () => {
      line.textContent = BIOME[biome].line + '.';
      grid.replaceChildren(...names.map((n) => {
        const c = art(150, 260);
        void thumbs.draw(c, { world: n, biome });
        const b = h('button', { class: 's-card', type: 'button', 'aria-pressed': String(n === ed.r.seed && biome === ed.r.biome) }, c, h('span', {}, n));
        b.addEventListener('click', () => void pickWorld(b, n));
        return b;
      }));
    };
    const pickWorld = async (b: HTMLElement, n: string, empty = false) => {
      setBusy(b, true);
      await grow(biome, n, empty);
      setBusy(b, false);
      for (const o of grid.children) o.setAttribute('aria-pressed', String(o === b));
      input.value = n;
    };
    const kinds = radio<BiomeId>('Kind of place', BIOMES.map((b) => ({ id: b, label: BIOME[b].name })), biome, (b) => {
      biome = b;
      paintCards();
    }, 's-seg s-wide');
    const dice = btn('Surprise me', Dices, '', () => {
      names = [newName(), newName(), newName(), newName()];
      input.value = names[0];
      paintCards();
    });
    let typing = 0;
    input.addEventListener('input', () => {
      clearTimeout(typing);
      typing = window.setTimeout(() => {
        const n = clean(input.value);
        if (!n) return;
        names = family(n);
        paintCards();
      }, 350);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      done.click();
    });
    const empty = btn('Start with bare ground', Minus, 's-quiet', () => void pickWorld(empty, clean(input.value) || newName(), true));
    const before = localStorage.getItem(PREV);
    const back = before
      ? btn('Bring back your last world', History, 's-quiet', async () => {
          const r = await unpack(before);
          if (!r) return tell('That world couldn’t be opened.');
          ed.replace(r);
          s.shut();
          home();
        })
      : null;
    // Builds whatever is on show, whether it was tapped, typed or thrown by the dice.
    const done = btn('Build here', Check, 's-main', async () => {
      clearTimeout(typing);
      const n = clean(input.value);
      if (n && (n !== ed.r.seed || biome !== ed.r.biome)) await pickWorld(done, n);
      s.shut();
    });
    const s = dialog('Pick a world', [
      kinds.el, line,
      h('div', { class: 's-ask' }, h('label', { for: 's-seed' }, 'Any words make a world'), h('div', { class: 's-ask-row' }, input, dice)),
      grid,
      h('div', { class: 's-foot' }, h('div', { class: 's-foot-side' }, empty, back ?? ''), done),
    ]);
    paintCards();
  }

  /** Go to another world. Undo brings the old one back. */
  async function grow(biome: BiomeId, seed: string, empty = false): Promise<void> {
    const r = await stage.compose(biome, seed, empty);
    if (signal.aborted) return;
    ed.replace(r);
    home();
    await new Promise<void>((ok) => {
      const off = watch(() => {
        off();
        ok();
      });
    });
  }
  /** Point the camera at the best view of the scene. */
  const home = () => {
    const { top: t, bottom: b, right } = stage.insetTo;
    const at = opening(ed.r, stage.view.vw - right, stage.view.vh - t - b);
    stage.x = at.x;
    stage.y = at.y - t;
    stage.clamp();
    material = (BIOME[ed.r.biome].main[0] as Material) ?? 'stone';
    if (artBiome !== ed.r.biome) {
      artBiome = ed.r.biome;
      swatchCache.clear();
    }
    setTool(tool);
  };

  // ---- Selecting things

  const spanOf = (it: Item): { x: number; y: number; w: number; h: number } => {
    const z = it.strung ? it.strung.z0 : (it.piece ?? it.plant)!.band * 10 + 3;
    const b = it.hit;
    const s = it.strung;
    const r = s ? { x: Math.min(s.x0, s.x1) - 5, y: Math.min(s.y0, s.y1) - 2, w: Math.abs(s.x1 - s.x0) + 10, h: Math.abs(s.y1 - s.y0) + Math.max(8, s.sag) } : b;
    const [x0, y0] = stage.view.project(r.x, r.y, z);
    const [x1, y1] = stage.view.project(r.x + r.w, r.y + r.h, z);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  const itemAt = (px: number, py: number): Item | null => {
    const seen = stage.view.probe(px, py).z;
    let best: Item | null = null;
    let score = Infinity;
    for (const it of stage.items) {
      let d = Infinity;
      if (it.strung) {
        const s = it.strung;
        if (Math.min(s.z0, s.z1) > seen + 3) continue;
        for (let k = 0; k <= 24; k++) {
          const u = k / 24;
          const [x, y] = stage.view.project(s.x0 + (s.x1 - s.x0) * u, s.y0 + (s.y1 - s.y0) * u + (s.sag > 0 ? s.sag * 4 * u * (1 - u) : 0), s.z0 + (s.z1 - s.z0) * u);
          d = Math.min(d, Math.hypot(x - px, y - py));
        }
        if (d > 7) continue;
        d = d * 30;
      } else {
        const p = (it.piece ?? it.plant)!;
        if (p.kind === 'post' || (seen !== 255 && p.band * 10 > seen + 1)) continue;
        const b = spanOf(it);
        if (px < b.x - 3 || py < b.y - 3 || px > b.x + b.w + 3 || py > b.y + b.h + 3) continue;
        d = b.w * b.h + 60 + p.band * 200;
      }
      if (d < score) {
        score = d;
        best = it;
      }
    }
    return best;
  };
  const drop = () => {
    picked = null;
    pop.hidden = true;
    mark.classList.remove('is-on');
  };
  const pick = (it: Item) => {
    picked = it.id;
    const kindOf = it.strung?.kind ?? (it.piece ?? it.plant)!.kind;
    const act = (name: string, node: Parameters<typeof icon>[0], fn: () => void, cls = '') => stack(name, node, cls, fn);
    const follow = (id: number) => {
      picked = id;
      const off = watchItems(() => {
        off();
        const n = stage.items.find((q) => q.id === id);
        if (n) pick(n);
      });
    };
    const kids = [
      !it.mine && act('Keep', Pin, () => {
        ed.begin();
        const id = ed.keep(it);
        ed.commit();
        tell(`${thingName(kindOf)} kept. It won’t change now.`);
        follow(id);
      }),
      act('Swap', Shuffle, () => follow(ed.swap(it))),
      it.mine && !it.strung && act('Smaller', Minus, () => {
        ed.scale(it.id, 0.82);
        follow(it.id);
      }),
      it.mine && !it.strung && act('Bigger', Plus, () => {
        ed.scale(it.id, 1.22);
        follow(it.id);
      }),
      act('Remove', Trash2, () => {
        ed.remove(it);
        drop();
        tell(`${thingName(kindOf)} removed. It won’t grow back.`);
      }),
    ];
    pop.replaceChildren(h('p', {}, thingName(kindOf)), h('div', { class: 's-group' }, ...kids));
    pop.hidden = false;
    place();
  };
  const itemWatch = new Set<() => void>();
  const watchItems = (fn: () => void) => {
    itemWatch.add(fn);
    return () => itemWatch.delete(fn);
  };
  stage.onItems = () => {
    for (const f of [...itemWatch]) f();
    if (picked !== null) place();
  };
  /** Keep the outline and its buttons over the selected thing. */
  const place = () => {
    if (picked === null) return;
    const it = stage.items.find((q) => q.id === picked);
    if (!it) return;
    const b = spanOf(it);
    const k = 1 / stage.k;
    mark.classList.add('is-on');
    mark.style.transform = `translate(${b.x * k - 4}px,${b.y * k - 4}px)`;
    mark.style.width = `${b.w * k + 8}px`;
    mark.style.height = `${b.h * k + 8}px`;
    const W = box.clientWidth;
    const pw = pop.offsetWidth;
    const ph = pop.offsetHeight;
    const lowest = dock.offsetTop - ph - 8;
    const above = b.y * k - ph - 12;
    const y = above > top.offsetTop + top.offsetHeight + 8 ? above : (b.y + b.h) * k + 12;
    pop.style.transform = `translate(${Math.max(8, Math.min(W - pw - 8, (b.x + b.w / 2) * k - pw / 2))}px,${Math.max(top.offsetTop + top.offsetHeight + 8, Math.min(lowest, y))}px)`;
  };

  // ---- Hands

  const artPoint = (p: Point) => stage.toArt(p.x, p.y);
  const worldAt = (p: Point, z = band * 10 + 3) => {
    const [x, y] = artPoint(p);
    return stage.view.unproject(x, y, z);
  };
  const cellAt = (p: Point) => {
    const [x, y] = worldAt(p);
    return { x: Math.floor(x / C), y: Math.floor(y / C) };
  };
  let last = { x: 0, y: 0 };
  let from: Point = { x: 0, y: 0 };
  let moving: { id: number; dx: number; dy: number; it: Item | null } | null = null;
  let line: Strung | null = null;
  let pans = false;

  const dab = (cx: number, cy: number) => {
    const n = SIZES[size];
    if (tool === 'grow') {
      ed.grow(band, GROW.indexOf(kind), brush(cx, cy, n + 1).map((c) => ({ ...c, band })), (less ? -1 : 1) * 4);
      return;
    }
    const cells = brush(cx, cy, n, tool === 'carve' && edge === 'broken').map((c) => ({ ...c, band }));
    if (!cells.length) return;
    const done = tool === 'build' ? ed.build(band, cells, material) : ed.carve(band, cells, stage.items);
    stage.stamp(ed.r, band, done);
  };
  const run = (to: { x: number; y: number }) => {
    const n = Math.max(1, Math.abs(to.x - last.x), Math.abs(to.y - last.y));
    for (let i = 1; i <= n; i++) dab(Math.round(last.x + ((to.x - last.x) * i) / n), Math.round(last.y + ((to.y - last.y) * i) / n));
    last = to;
    stage.later(ed.r);
  };
  const showRing = (p: Point | null) => {
    const on = p && !looking && (tool === 'build' || tool === 'carve' || tool === 'grow');
    ring.classList.toggle('is-on', !!on);
    if (!on) return;
    const n = SIZES[size] + (tool === 'grow' ? 1 : 0);
    const c = cellAt(p);
    const o = Math.floor(n / 2);
    const z = band * 10 + 2;
    const [x0, y0] = stage.view.project((c.x - o) * C, (c.y - o) * C, z);
    const [x1] = stage.view.project((c.x - o + n) * C, 0, z);
    const k = 1 / stage.k;
    ring.style.transform = `translate(${x0 * k}px,${y0 * k}px)`;
    ring.style.width = ring.style.height = `${(x1 - x0) * k}px`;
  };
  const sunTo = (p: Point) => {
    const [x, y] = artPoint(p);
    const { vw, vh } = stage.view;
    ed.mood({ sunX: Math.max(-1, Math.min(1, (x / vw - 0.5) / 0.36)), sunY: Math.max(0, Math.min(1, 1 - (y / vh - 0.1) / 0.3)) });
    stage.recipe = ed.r;
  };
  const learned = () => {
    if (taught) return;
    taught = true;
    localStorage.setItem('strata:taught', '1');
    tell('Wear, moss and roots grow by themselves. Pinch to move around.', 5200);
  };

  /** Whatever lives nearby notices. */
  const wake = (p: Point) => stage.startle(p.x, p.y);

  gestures(canvas, {
    touch(p) {
      from = p;
      setMenu(false);
      if (looking) return;
      showRing(p);
      if (tool !== 'mood' && !(tool === 'place' && thing === 'select')) {
        clearTimeout(peekTimer);
        focus(true);
      }
    },
    start(p) {
      pans = false;
      if (looking || spot) return (pans = true);
      if (tool !== 'mood') wake(p);
      if (tool === 'mood') {
        ed.begin();
        return true;
      }
      if (tool === 'place') {
        const [ax, ay] = artPoint(p);
        const [wx, wy] = worldAt(p);
        if (thing === 'select') {
          const it = itemAt(ax, ay);
          if (!it || it.strung) {
            drop();
            return (pans = true);
          }
          ed.begin();
          const id = ed.keep(it);
          const q = ed.r.pieces.find((o) => o.id === id)!;
          const [ox, oy] = worldAt(p, q.band * 10 + 3);
          moving = { id, dx: q.x - ox, dy: q.y - oy, it };
          drop();
          return true;
        }
        drop();
        ed.begin();
        if (isString(thing)) {
          line = { id: -1, kind: thing, x0: wx, y0: wy, z0: band * 10 + 4, x1: wx, y1: wy + 1, z1: band * 10 + 4, sag: 1, v: hash(ed.r.next, Math.round(wx), Math.round(wy), 33) };
          return true;
        }
        const q = ed.place(thing, band, wx, wy);
        moving = { id: q.id, dx: q.x - wx, dy: q.y - wy, it: null };
        return true;
      }
      drop();
      ed.begin();
      last = cellAt(p);
      dab(last.x, last.y);
      return true;
    },
    move(p) {
      if (pans) {
        const k = stage.k;
        stage.x -= (p.x - from.x) * k;
        stage.y -= (p.y - from.y) * k;
        if (looking) lean((p.x - from.x) * k, (p.y - from.y) * k);
        from = p;
        stage.clamp();
        place();
        return;
      }
      if (tool === 'mood') return sunTo(p);
      if (line) {
        const [x, y] = worldAt(p);
        Object.assign(line, { x1: x, y1: y, sag: Math.min(90, Math.abs(x - line.x0) * 0.24 + 4) });
        stage.life.extra = line;
        return;
      }
      if (moving) {
        const q = ed.r.pieces.find((o) => o.id === moving!.id);
        if (!q) return;
        const [x, y] = worldAt(p, q.band * 10 + 3);
        q.x = Math.max(-q.w * C * 0.5, Math.min(GW * C - 20, x + moving.dx));
        q.y = Math.max(-q.h * C * 0.7, Math.min(GH * C - 10, y + moving.dy));
        if (PIECE.has(q.kind)) {
          q.x = Math.round(q.x / 5) * 5;
          q.y = Math.round(q.y / 5) * 5;
        }
        stage.later(ed.r);
        return;
      }
      showRing(p);
      const c = cellAt(p);
      if (c.x !== last.x || c.y !== last.y) run(c);
    },
    end() {
      if (pans) return;
      if (line) {
        const s = ed.string(line.kind, band, line.x0, line.y0, line.x1, line.y1);
        stage.life.extra = null;
        stage.life.born.set(s.id, stage.time);
        line = null;
      }
      if (moving) {
        const q = ed.r.pieces.find((o) => o.id === moving!.id);
        if (q) ed.settle(q);
        moving = null;
      }
      ed.commit();
      if (tool === 'build') learned();
    },
    cancel() {
      stage.life.extra = null;
      line = null;
      moving = null;
      if (!pans) ed.cancel();
    },
    tap(p) {
      if (tool !== 'mood' || looking) wake(p);
      if (looking) return;
      const [ax, ay] = artPoint(p);
      const [wx, wy] = worldAt(p);
      const c = cellAt(p);
      if (spot) {
        ed.again({ ...c, r: 4 });
        return;
      }
      if (tool === 'mood') {
        ed.begin();
        sunTo(p);
        ed.commit();
        return;
      }
      if (tool === 'place') {
        if (thing === 'select') {
          const it = itemAt(ax, ay);
          it ? pick(it) : drop();
          return;
        }
        ed.begin();
        if (isString(thing)) stage.life.born.set(ed.string(thing, band, wx, wy, wx, wy).id, stage.time);
        else ed.place(thing, band, wx, wy);
        ed.commit();
        return;
      }
      ed.begin();
      if (tool === 'build') {
        const cells = chunk(c.x, c.y, SIZES[size], hash(ed.r.next, c.x, c.y)).map((q) => ({ ...q, band }));
        ed.r.next = Math.min(60000, ed.r.next + 1);
        stage.stamp(ed.r, band, ed.build(band, cells, material));
      } else dab(c.x, c.y);
      ed.commit();
      if (tool === 'build') learned();
    },
    hold(p) {
      if (looking) return;
      const [ax, ay] = artPoint(p);
      navigator.vibrate?.(8);
      const it = itemAt(ax, ay);
      if (it) {
        tools.set('place');
        thing = 'select';
        if (tool !== 'place') setTool('place');
        else setTool('place');
        pick(it);
        return;
      }
      // Nothing there but wall: pick up its material and its depth.
      const z = stage.view.probe(ax, ay).z;
      if (z === 255) return;
      const b = Math.floor(z / 10);
      const [wx, wy] = stage.view.unproject(ax, ay, z);
      const m = ed.r.mass[b][Math.max(0, Math.min(GH - 1, Math.floor(wy / C))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(wx / C)))];
      if (!m) return;
      band = b;
      depth.set(String(b));
      material = MATERIALS[m - 1];
      setTool('build');
      tell(`${label(material)}, ${['front', 'middle', 'back'][b]}`);
      peek(900);
    },
    idle() {
      showRing(null);
      if (!spot) clearTimeout(peekTimer);
      peekTimer = window.setTimeout(() => focus(false), 260);
    },
    pan(dx, dy) {
      const k = stage.k;
      stage.x -= dx * k;
      stage.y -= dy * k;
      if (looking) lean(dx * k, dy * k);
      stage.clamp();
      place();
    },
    zoom(k, at, begin) {
      if (begin) {
        zoom0 = stage.scale;
        showRing(null);
        focus(false);
        return;
      }
      const r = canvas.getBoundingClientRect();
      stage.zoom(zoom0 * k, at.x - r.left, at.y - r.top);
      inset();
      place();
    },
    twoTap() {
      if (looking) return;
      if (ed.undo()) {
        drop();
        tell('Undone', 900);
      }
    },
    hover(p) {
      showRing(p);
    },
  }, signal);
  let zoom0 = 1;

  // ---- Looking around

  const lean = (dx: number, dy: number) => stage.lean(dx, dy);
  const setLook = (on: boolean, byHand = false) => {
    looking = on;
    stage.looking = on;
    drop();
    setMenu(false);
    focus(false);
    spot = false;
    box.classList.toggle('is-looking', on);
    dock.inert = on;
    top.inert = on;
    lookBar.inert = !on;
    inset();
    if (byHand) (on ? lookDone : look).focus({ preventScroll: true });
    if (on) tell('Drag to look around. Tap to startle things.', 1800);
    else if (!mine) {
      // Remixing somebody's world: put yours aside first.
      const old = localStorage.getItem(SAVE);
      if (old) localStorage.setItem(PREV, old);
      mine = true;
      save();
      lookDone.querySelector('span')!.textContent = 'Done';
      tell(old ? 'It’s yours to change. Your last world is under Pick a world.' : 'It’s yours to change.', 4500);
    }
  };
  lookBar.inert = true;

  // ---- Fitting the screen

  let wasW = 0;
  let wasH = 0;
  const inset = () => {
    const k = stage.k;
    const t = (top.offsetTop + top.offsetHeight) * k;
    if (looking) stage.insetTo = { top: 0, bottom: 0, right: 0 };
    else if (dock.offsetLeft > 0) stage.insetTo = { top: t, bottom: 0, right: dock.offsetWidth * k };
    else stage.insetTo = { top: t, bottom: Math.max(0, box.clientHeight - row.offsetTop - dock.offsetTop - 4) * k, right: 0 };
  };
  const fit = () => {
    const w = box.clientWidth;
    const hh = box.clientHeight;
    if (!w || !hh) return;
    const d = devicePixelRatio || 1;
    const [lo, mid, hi] = stage.range(w, hh, d);
    if (w !== wasW || hh !== wasH) {
      const s = wasW ? Math.max(lo, Math.min(hi, stage.scale)) : mid;
      const cx = stage.x + stage.view.vw / 2;
      wasW = w;
      wasH = hh;
      stage.size(w, hh, d, s);
      stage.x = cx - stage.view.vw / 2;
      stage.clamp();
    }
    box.style.setProperty('--dock', `${dock.offsetHeight}px`);
    inset();
    place();
  };
  const watchSize = new ResizeObserver(fit);
  watchSize.observe(box);
  watchSize.observe(dock);
  signal.addEventListener('abort', () => watchSize.disconnect());

  // ---- Keys

  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.type === 'text') return;
    if (box.querySelector('dialog[open]')) return;
    const z = e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey);
    if (z) {
      e.preventDefault();
      e.shiftKey ? ed.redo() : doUndo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (looking && mine) setLook(false, true);
      else if (!menu.hidden) {
        setMenu(false);
        again.focus();
      } else if (spot) {
        spot = false;
        tell('');
      } else drop();
    } else if (/^[1-5]$/.test(e.key) && !looking) setTool(TOOLS[Number(e.key) - 1].id);
    else if (e.key === '[' || e.key === ']') {
      size = Math.max(0, Math.min(2, size + (e.key === ']' ? 1 : -1)));
      setTool(tool);
    } else if (e.key.startsWith('Arrow') && !(e.target instanceof HTMLElement && e.target.closest('[role=radiogroup],input'))) {
      e.preventDefault();
      stage.x += e.key === 'ArrowLeft' ? -20 : e.key === 'ArrowRight' ? 20 : 0;
      stage.y += e.key === 'ArrowUp' ? -20 : e.key === 'ArrowDown' ? 20 : 0;
      stage.clamp();
      place();
    }
  }, { signal });

  async function open(o: Opening): Promise<void> {
    fit();
    const start = o.recipe ?? (await stage.compose(BIOMES[crypto.getRandomValues(new Uint8Array(1))[0] % 3], newName()));
    if (signal.aborted) return;
    ed.load(start);
    nameText.textContent = start.seed;
    mine = !o.shared;
    stage.x = 1;
    setTool('build');
    fit();
    home();
    // Start already framed, not easing in from somewhere.
    stage.inset = { ...stage.insetTo };
    home();
    stage.show(start, true);
    stage.start();
    await new Promise<void>((ok) => {
      const off = watch(() => {
        off();
        ok();
      });
    });
    box.classList.remove('is-loading');
    if (o.shared) {
      lookDone.querySelector('span')!.textContent = 'Remix this';
      setLook(true);
      home();
    } else {
      if (!taught) tell('Drag to build', 0);
      save();
    }
  }

  return { open, stage, editor: ed };
}
