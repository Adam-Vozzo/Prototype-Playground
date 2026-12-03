import { ArrowUp, ChevronLeft, ChevronRight, ChevronUp, MonitorX, Palette, Repeat, Sparkles } from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { icon } from '../../lib/icon';
import type { MountFn } from '../../types';
import { DynLayer, World, type Input } from './actors';
import { createPipeline, VIEWS, type Pipeline, type View } from './gfx';
import { bakeRoom, buildPaletteLUT, PALETTE, paletteTexels, W, H } from './room';
import css from './style.css?inline';

const LABELS: Record<View, string> = {
  final: 'Final',
  albedo: 'Albedo',
  normals: 'Normals',
  emitters: 'Emitters',
  distance: 'Distance',
  radiance: 'Light',
};

const CAPTIONS: Record<View, string> = {
  final: `Painted in code at ${W}×${H}, lit by 2D global illumination, then every pixel snapped to a ${PALETTE.length}-colour palette with ordered dithering.`,
  albedo: 'Base colour only. The room is baked once from a 48×27 tile grid with noise. The player, vines, lamp, fire and sparks are redrawn pixel by pixel every frame.',
  normals: 'Each rock pixel stores which way the open air is, and how deep it sits in the wall. Light is read just outside the surface and fades a few pixels in.',
  emitters: 'What the light solver sees: static glowing pixels (sky, moon, mushrooms, crystals, coals) emit, solid pixels block. Moving lights are left out on purpose, because small moving emitters make this kind of solver crawl.',
  distance: 'A jump-flood pass finds the nearest wall or glowing pixel for every pixel, so rays can leap across open air instead of stepping one pixel at a time.',
  radiance: 'All the light. Radiance cascades (five probe grids, 4× the rays over 4× the reach, merged far to near) carry the glow from the sky, mushrooms and crystals. The lantern, lamp and brazier are lit per pixel, with marched shadows.',
};

export const mount: MountFn = (root, { slug, signal }) => {
  useStyles(css, signal);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = (k: string, v?: string) => {
    try {
      if (v === undefined) return localStorage.getItem(`${slug}:${k}`);
      localStorage.setItem(`${slug}:${k}`, v);
    } catch { /* private mode */ }
    return null;
  };

  // ---------- state ----------
  const opts = { view: 'final' as View, snap: true, bounce: true, bloom: true };
  const input: Input = { left: false, right: false, down: false, jump: false, jumpPressed: false };

  // ---------- DOM ----------
  const canvas = h('canvas', { class: 'pr-canvas', width: W, height: H, 'aria-label': 'Game view: a lantern-lit pixel room' });
  const status = h('p', { class: 'pr-msg', role: 'status', hidden: true });

  const padBtn = (label: string, ico: Parameters<typeof icon>[0], key: 'left' | 'right' | 'jump', text?: string) => {
    const b = h('button', { class: `pr-pad-btn pr-pad-${key}`, type: 'button', 'aria-label': label }, icon(ico, 22));
    if (text) b.append(h('span', {}, text));
    const set = (on: boolean) => {
      if (key === 'jump') { if (on && !input.jump) input.jumpPressed = true; input.jump = on; }
      else input[key] = on;
      b.classList.toggle('is-down', on);
    };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); }, { signal });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => set(false), { signal });
    b.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    return b;
  };
  // Directional arrows on a game pad are the one place icon-only buttons read universally.
  const pad = h('div', { class: 'pr-pad', role: 'group', 'aria-label': 'Touch controls' },
    h('div', { class: 'pr-pad-move' }, padBtn('Move left', ChevronLeft, 'left'), padBtn('Move right', ChevronRight, 'right')),
    padBtn('Jump', ArrowUp, 'jump', 'Jump'),
  );
  const stage = h('div', { class: 'pr-stage' }, canvas, status, pad);

  const summary = h('span', { class: 'pr-disc-sum' });
  const disc = h('button', { class: 'pr-disc', type: 'button', 'aria-expanded': 'true', 'aria-controls': 'pr-drawer' },
    icon(ChevronUp, 18, 'pr-chev'), h('span', {}, 'How it’s drawn'), summary);
  const fps = h('span', { class: 'pr-fps', 'aria-hidden': 'true' }, '– fps');

  const radios = VIEWS.map((v, i) => {
    const input = h('input', { type: 'radio', name: 'pr-view', value: v, checked: v === opts.view });
    input.addEventListener('change', () => { if (input.checked) setView(v); }, { signal });
    return h('label', { class: 'pr-seg', title: `Shortcut: ${i + 1}` }, input, h('span', {}, LABELS[v]));
  });
  const views = h('fieldset', { class: 'pr-views' }, h('legend', {}, 'Show'), ...radios);
  const caption = h('p', { class: 'pr-caption', 'aria-live': 'polite' });

  const toggle = (label: string, ico: Parameters<typeof icon>[0], key: 'snap' | 'bounce' | 'bloom', hint: string) => {
    const b = h('button', { class: 'pr-tog', type: 'button', 'aria-pressed': String(opts[key]), title: hint }, icon(ico, 16), h('span', {}, label));
    b.addEventListener('click', () => {
      opts[key] = !opts[key];
      b.setAttribute('aria-pressed', String(opts[key]));
      if (key === 'snap' && opts.view !== 'final') setView('final');
      updateSummary();
    }, { signal });
    return b;
  };
  const toggles = h('div', { class: 'pr-toggles', role: 'group', 'aria-label': 'Pipeline stages' },
    toggle('Palette', Palette, 'snap', `Snap to the ${PALETTE.length}-colour palette (P)`),
    toggle('Bounce light', Repeat, 'bounce', 'Lit rock re-emits light (B)'),
    toggle('Bloom', Sparkles, 'bloom', 'Glow around bright pixels'),
  );
  const keys = h('p', { class: 'pr-keys' }, 'Move: A/D or arrow keys · Jump: Space or W · Drop through planks: S + Space · Views: 1–6');
  const drawer = h('div', { class: 'pr-drawer', id: 'pr-drawer' },
    h('div', { class: 'pr-drawer-in' }, views, caption, toggles, keys));
  const panel = h('div', { class: 'pr-panel' }, h('div', { class: 'pr-bar' }, disc, fps), drawer);
  const wrap = h('div', { class: 'pr' }, stage, panel);
  root.append(wrap);

  const setOpen = (open: boolean) => {
    disc.setAttribute('aria-expanded', String(open));
    wrap.classList.toggle('is-closed', !open);
    drawer.inert = !open;
    store('open', open ? '1' : '0');
  };
  disc.addEventListener('click', () => setOpen(disc.getAttribute('aria-expanded') !== 'true'), { signal });
  drawer.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setOpen(false); disc.focus(); } }, { signal });
  // Short landscape phones need the height for the room, so start collapsed there.
  const saved = store('open');
  setOpen(saved === null ? !matchMedia('(max-height: 480px)').matches : saved === '1');

  const updateSummary = () => {
    const off = [!opts.snap && 'no palette', !opts.bounce && 'no bounce', !opts.bloom && 'no bloom'].filter(Boolean);
    summary.textContent = ` · ${LABELS[opts.view]}${off.length ? ' · ' + off.join(', ') : ''}`;
  };
  function setView(v: View) {
    opts.view = v;
    for (const r of radios) { const inp = r.querySelector('input')!; inp.checked = inp.value === v; }
    caption.textContent = CAPTIONS[v];
    updateSummary();
  }
  setView('final');

  // Mouse clicks on the panel shouldn't keep focus there, or the arrow keys would
  // drive the radio group instead of the player. Keyboard focus is left alone.
  panel.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur());
  }, { signal });

  // ---------- keyboard ----------
  const formTarget = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input, select, textarea, button');
  const onKey = (down: boolean) => (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const arrows = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '];
    if (arrows.includes(k) && formTarget(e.target)) return; // let focused controls keep their keys
    let used = true;
    if (k === 'a' || k === 'arrowleft') input.left = down;
    else if (k === 'd' || k === 'arrowright') input.right = down;
    else if (k === 's' || k === 'arrowdown') input.down = down;
    else if (k === ' ' || k === 'w' || k === 'arrowup' || k === 'z' || k === 'k') {
      if (down && !input.jump) input.jumpPressed = true;
      input.jump = down;
    } else if (down && /^[1-6]$/.test(k)) setView(VIEWS[Number(k) - 1]);
    else if (down && k === 'p') (toggles.children[0] as HTMLButtonElement).click();
    else if (down && k === 'b') (toggles.children[1] as HTMLButtonElement).click();
    else used = false;
    if (used) e.preventDefault();
  };
  window.addEventListener('keydown', onKey(true), { signal });
  window.addEventListener('keyup', onKey(false), { signal });
  window.addEventListener('blur', () => { input.left = input.right = input.down = input.jump = false; }, { signal });

  // ---------- sizing: whole-number pixel scale when it fits ----------
  const fit = () => {
    const r = stage.getBoundingClientRect();
    const dpr = devicePixelRatio || 1;
    const k = Math.floor(Math.min((r.width * dpr) / W, (r.height * dpr) / H));
    const s = k >= 2 ? k / dpr : Math.min(r.width / W, r.height / H);
    canvas.style.width = `${W * s}px`;
    canvas.style.height = `${H * s}px`;
  };
  const ro = new ResizeObserver(fit);
  ro.observe(stage);

  // ---------- engine ----------
  const baked = bakeRoom();
  const lut = buildPaletteLUT();
  const palette = paletteTexels();
  const world = new World();
  const layer = new DynLayer();
  let pipe: Pipeline | null = null;
  let dead = false;

  const fail = (msg: string) => {
    status.replaceChildren(icon(MonitorX, 24), h('span', {}, msg));
    status.hidden = false;
    pad.hidden = true;
  };
  const start = () => {
    try {
      pipe = createPipeline(canvas, { ...baked, lut, palette });
      status.hidden = true;
      pad.hidden = false;
    } catch (err) {
      pipe = null;
      fail(err instanceof Error ? err.message : String(err));
    }
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    pipe = null;
    if (!dead) fail('The graphics card reset. Restoring the room…');
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => { if (!dead) start(); }, { signal });
  start();

  const STEP = 1 / 120;
  let raf = 0, last = performance.now(), acc = 0, frames = 0, fpsT = last, clock = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt;
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP, input);
      input.jumpPressed = false;
      acc -= STEP;
    }
    if (!pipe) return;
    world.draw(layer, reduced ? 0.4 : 1);
    pipe.upload(layer.alb, layer.emis);
    pipe.render({ time: clock * (reduced ? 0.4 : 1), flicker: reduced ? 0.3 : 1, lamps: world.lamps(reduced ? 0.4 : 1), ...opts });
    frames++;
    if (now - fpsT > 500) {
      fps.textContent = `${Math.round((frames * 1000) / (now - fpsT))} fps · bake ${Math.round(baked.ms)} ms`;
      frames = 0;
      fpsT = now;
    }
  };
  raf = requestAnimationFrame(loop);

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    pipe?.dispose();
  };
};
