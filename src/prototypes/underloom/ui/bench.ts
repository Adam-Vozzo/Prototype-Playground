/** The workbench: change how everything feels while you play. Sits beside the game and never stops it. */
import { Bird, ClipboardCopy, Eraser, Heart, RotateCcw, X, Bell } from 'lucide';
import * as T from 'three';
import { h } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { spawn } from '../fauna/fauna';
import type { Game, Knob, Species } from '../game/types';
import type { Loom } from '../game/game';
import { makeTuning } from '../game/tuning';
import { giveNotion, notions } from '../sim/notions';
import { slider, toggle } from './fields';
import { button, clean } from './parts';

const names: Partial<Record<Species, string>> = { nib: 'Nib', shuttlejaw: 'Shuttlejaw', snips: 'Snips', heddle: 'Heddle', beadle: 'Beadle' };
const groups: Record<string, string> = {
  move: 'Running',
  jump: 'Jumping',
  dash: 'Dash and slide',
  line: 'The line',
  combat: 'Fighting',
  camera: 'Camera',
  life: 'Animals',
  toll: 'The Toll',
};

/** Open the panel from anywhere that has the game. */
export const openBench = (game: Game) => game.ui.bench?.();

export function makeBench(host: HTMLElement, game: Game, changed: (open: boolean) => void) {
  const loom = game as Loom;
  const start = makeTuning() as unknown as Record<string, Record<string, number>>;
  let open = false,
    built = false,
    tick = 0;
  const read = {
    speed: h('dd', {}, '0.0'),
    high: h('dd', {}, '0.0'),
    jump: h('dd', {}, 'none yet'),
    fps: h('dd', {}, '0'),
    draws: h('dd', {}, '0'),
    alive: h('dd', {}, '0'),
  };
  const el = h('aside', { class: 'ul-bench', 'aria-label': 'Workbench', hidden: true });
  host.append(el);
  const knobs: { knob: Knob; row: ReturnType<typeof slider>; reset: HTMLButtonElement }[] = [];

  /* ---------- measuring ---------- */
  const from = new T.Vector3(),
    down = new T.Vector3(0, -1, 0),
    p0 = new T.Vector3();
  let top = 0,
    air = false,
    frames = 0,
    since = 0,
    fps = 0,
    calls = 0;
  const offs = [
    game.bus.on('jump', () => {
      from.copy(game.player.pos);
      top = from.y;
      air = true;
    }),
    game.bus.on('land', () => {
      if (!air) return;
      air = false;
      const p = game.player.pos;
      read.jump.textContent = `${(top - from.y).toFixed(2)} m up, ${Math.hypot(p.x - from.x, p.z - from.z).toFixed(2)} m along`;
    }),
  ];

  /** A clear spot a few steps ahead of where you're looking. */
  function ahead(reach: number) {
    const yaw = loom.rigging.yaw,
      dir = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
      eye = game.player.pos.clone().setY(game.player.pos.y + 1.2);
    const wall = game.solids.ray(eye, dir, reach + 1);
    const at = eye.addScaledVector(dir, wall ? Math.max(1.2, wall.distance - 1) : reach);
    const floor = game.solids.ray(at, down, 12);
    return floor ? floor.point.clone() : game.player.pos.clone();
  }

  function section(title: string, id: string, ...body: Node[]) {
    const key = 'underloom:bench:' + id;
    let on = id === 'try';
    try {
      on = (localStorage.getItem(key) ?? (on ? '1' : '0')) === '1';
    } catch {
      /* private mode: start as designed */
    }
    const inner = h('div', { class: 'ul-fold-in', id: 'ul-fold-' + id }, h('div', { class: 'ul-fold-pad' }, ...body));
    const head = h(
      'button',
      {
        type: 'button',
        class: 'ul-fold-head',
        'aria-controls': 'ul-fold-' + id,
        onclick: () => set(head.getAttribute('aria-expanded') !== 'true'),
      },
      h('span', {}, title),
      h('span', { class: 'ul-fold-mark', 'aria-hidden': 'true' }),
    );
    const set = (v: boolean) => {
      head.setAttribute('aria-expanded', String(v));
      inner.inert = !v;
      box.classList.toggle('is-open', v);
      try {
        localStorage.setItem(key, v ? '1' : '0');
      } catch {
        /* fine */
      }
    };
    const box = h('div', { class: 'ul-fold' }, h('h3', {}, head), inner);
    head.addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
    set(on);
    return box;
  }

  function build() {
    built = true;
    const sections: Node[] = [];
    for (const group of new Set(game.knobs.map((k) => k.group))) {
      const rows = game.knobs
        .filter((k) => k.group === group && k.key in (game.tuning[k.group] ?? {}))
        .map((k) => {
          const first = start[k.group][k.key];
          const row = slider(k.label, game.tuning[k.group][k.key], k.min, k.max, k.step, (v) => clean(v, k.step), (v) => {
            game.tuning[k.group][k.key] = v;
            reset.disabled = Math.abs(v - first) < k.step / 2;
          });
          const reset = button('Reset', () => {
            game.tuning[k.group][k.key] = first;
            row.write(first);
            reset.disabled = true;
          }, { class: 'is-quiet is-small', icon: RotateCcw, name: `Reset ${k.label} to ${clean(first, k.step)}`, disabled: Math.abs(game.tuning[k.group][k.key] - first) < k.step / 2 });
          row.append(reset);
          knobs.push({ knob: k, row, reset });
          return row;
        });
      if (rows.length) sections.push(section(groups[group] ?? group, group, ...rows));
    }

    const say = h('p', { class: 'ul-note', role: 'status' });
    const animals = (Object.keys(names) as Species[]).map((s) => {
      const b = button(names[s]!, async () => {
        setBusy(b, true);
        try {
          await spawn(game, s, ahead(s === 'heddle' ? 9 : 5));
          say.textContent = `${names[s]} set down in front of you.`;
        } catch {
          say.textContent = `The ${names[s]} would not come.`;
        }
        setBusy(b, false);
      }, { icon: Bird });
      return b;
    });
    const c = game.cheats;
    el.append(
      h(
        'header',
        { class: 'ul-bench-head' },
        h('h2', { class: 'ul-h' }, 'Workbench'),
        button('Close', () => close(true), { icon: X, class: 'is-quiet' }),
      ),
      h(
        'dl',
        { class: 'ul-reads' },
        ...(
          [
            ['Speed, m/s', read.speed],
            ['Above ground, m', read.high],
            ['Pictures a second', read.fps],
            ['Draw calls', read.draws],
            ['Animals', read.alive],
            ['Last jump', read.jump],
          ] as const
        ).map(([k, v]) => h('div', {}, h('dt', {}, k), v)),
      ),
      h(
        'div',
        { class: 'ul-bench-scroll' },
        section(
          'Try things',
          'try',
          toggle('Nothing hurts', c.god, (on) => (c.god = on)),
          toggle('Show minds', c.showAi, (on) => (c.showAi = on)),
          toggle('Show solids', c.showSolids, (on) => (c.showSolids = on)),
          slider('Time', c.timescale, 0.1, 1, 0.05, (v) => (v >= 1 ? 'normal' : Math.round(v * 100) + '%'), (v) => (c.timescale = v)),
          h(
            'div',
            { class: 'ul-bench-row' },
            button('Refill', () => {
              const p = game.player;
              p.hp = p.hpMax;
              p.thread = p.threadMax;
              p.food = p.foodMax;
              p.pins = p.pinsMax;
              say.textContent = 'Sewn up, wound, fed and pinned.';
            }, { icon: Heart }),
            button('Call the Toll', () => {
              game.cycle.call();
              say.textContent = 'The Toll is on its way.';
            }, { icon: Bell }),
          ),
        ),
        section(
          'Set down an animal',
          'fauna',
          h('div', { class: 'ul-bench-row' }, ...animals),
          h(
            'div',
            { class: 'ul-bench-row' },
            button('Clear all animals', () => {
              const all = game.things.tagged('creature');
              for (const e of all) e.gone = true;
              say.textContent = all.length ? `${all.length} sent home.` : 'There were none.';
            }, { icon: Eraser }),
          ),
        ),
        section(
          'Notions',
          'notions',
          h('p', { class: 'ul-note' }, 'Each press pins on one more.'),
          h('div', { class: 'ul-bench-row' }, ...Object.entries(notions).map(([id, n]) => button(n.name, () => giveNotion(game, id)))),
        ),
        ...sections,
        h(
          'div',
          { class: 'ul-bench-row is-last' },
          button('Put every number back', () => {
            for (const { knob, row, reset } of knobs) {
              const v = start[knob.group][knob.key];
              game.tuning[knob.group][knob.key] = v;
              row.write(v);
              reset.disabled = true;
            }
            say.textContent = 'Every number is back where it began.';
          }, { icon: RotateCcw }),
          button('Copy numbers', async (e) => {
            const b = e.currentTarget as HTMLButtonElement;
            setBusy(b, true);
            const text = JSON.stringify(game.tuning, null, 2);
            try {
              await navigator.clipboard.writeText(text);
              say.textContent = 'Copied as JSON.';
            } catch {
              say.textContent = 'The browser would not let go of the clipboard. The numbers are in the console instead.';
              console.info(text);
            }
            setBusy(b, false);
          }, { icon: ClipboardCopy }),
        ),
      ),
      say,
    );
    // A slider that keeps focus would swallow the walking keys, so give the game its keys back after a drag.
    el.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'mouse' && document.activeElement instanceof HTMLElement && el.contains(document.activeElement)) document.activeElement.blur();
    });
  }
  function close(focus = false) {
    if (!open) return;
    open = false;
    el.classList.remove('is-in');
    el.inert = true;
    setTimeout(() => !open && (el.hidden = true), 260);
    game.sound.play('ui-close');
    changed(false);
    if (focus) loom.renderer.domElement.focus({ preventScroll: true });
  }
  return {
    get open() {
      return open;
    },
    show() {
      if (open) return close(true);
      if (!built) build();
      for (const { knob, row, reset } of knobs) {
        const v = game.tuning[knob.group][knob.key];
        row.write(v);
        reset.disabled = Math.abs(v - start[knob.group][knob.key]) < knob.step / 2;
      }
      open = true;
      el.hidden = false;
      el.inert = false;
      void el.offsetWidth;
      el.classList.add('is-in');
      game.sound.play('ui-open');
      changed(true);
    },
    close,
    update(dt: number) {
      if (air) top = Math.max(top, game.player.pos.y);
      if (!open || (tick -= dt) > 0) return;
      tick = 0.12;
      const p = game.player;
      read.speed.textContent = Math.hypot(p.vel.x, p.vel.z).toFixed(1);
      const g = game.solids.ray(p0.copy(p.pos).setY(p.pos.y + 0.3), down, 80);
      read.high.textContent = g ? Math.max(0, g.distance - 0.3).toFixed(1) : 'nothing below';
      read.fps.textContent = String(Math.round(fps));
      read.draws.textContent = String(calls);
      read.alive.textContent = String(game.things.tagged('creature').length);
    },
    /** Once per picture. */
    frame(renderer: T.WebGLRenderer) {
      calls = renderer.info.render.calls;
      renderer.info.autoReset = false; // count the whole picture, not the last pass of it
      renderer.info.reset();
      const now = performance.now();
      frames++;
      if (now - since > 500) {
        fps = (frames * 1000) / (now - since);
        since = now;
        frames = 0;
      }
    },
    dispose() {
      offs.forEach((f) => f());
      el.remove();
    },
  };
}
