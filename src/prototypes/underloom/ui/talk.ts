/** Conversation: a woven label at the foot of the screen with the speaker's likeness in a locket. */
import * as T from 'three';
import { h } from '../../../lib/dom';
import type { Entity, Game, TalkLine } from '../game/types';
import { focusOf } from '../game/registry';
import { air } from '../look/materials';
import { ink, pen } from './pix';
import { button, curl, steer, type Desk, type Layer, type Nav } from './parts';
import { still } from './still';
import { bell } from './bells';

const FACE = 68; // locket opening, texels
const RIM = 7;

/** The locket's rim. The middle is left open: the likeness is drawn on the game canvas underneath. */
function locket(canvas: HTMLCanvasElement) {
  const n = FACE + RIM * 2,
    p = pen(n, n, canvas),
    c = n / 2;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = Math.abs(x + 0.5 - c),
        dy = Math.abs(y + 0.5 - c),
        // an octagon with its corners eased, like a case that's been in a pocket
        d = Math.max(dx, dy, (dx + dy) * 0.735),
        t = d - (FACE / 2 - 1);
      if (t < 0) continue;
      const lit = x + y < n - 4;
      if (t < 1) p.dot(x, y, ink.void);
      else if (t < 2) p.dot(x, y, lit ? ink.iron : ink.iron4);
      else if (t < 5) p.dot(x, y, lit ? ink.iron3 : ink.iron2);
      else if (t < 6) p.dot(x, y, lit ? ink.iron5 : ink.iron);
      else if (t < 7) p.dot(x, y, ink.void);
    }
  p.grain(21, 16);
  for (const [x, y] of [
    [c - 1, 2],
    [c - 1, n - 5],
    [2, c - 1],
    [n - 5, c - 1],
  ])
    p.screw(Math.floor(x), Math.floor(y), 1);
}

export function makeTalk(host: HTMLElement, game: Game, desk: Desk) {
  let speaker: Entity | null = null,
    act: { who: string; act: string; typing: boolean } | null = null;
  const rim = h('canvas', { class: 'ul-locket', 'aria-hidden': 'true' });
  locket(rim);
  const hole = h('div', { class: 'ul-face' }, rim);
  const who = h('p', { class: 'ul-talk-who' }),
    said = h('span'),
    coming = h('span', { class: 'ul-coming', 'aria-hidden': 'true' }),
    aloud = h('span', { class: 'ul-hear', role: 'status' }),
    words = h('p', { class: 'ul-talk-text' }, said, coming, aloud),
    choices = h('div', { class: 'ul-talk-choices', role: 'group', 'aria-label': 'Answers' });
  /** What the last thing said came to, in plain figures: people here do not always mention it. */
  const sum = h('p', { class: 'ul-talk-sum', role: 'status' });
  const purse = () => ({ lint: game.player.lint, pins: game.player.pinsMax });
  // counted when a talk opens: there is no hero yet while this is being made
  let had = { lint: 0, pins: 0 };
  function reckon() {
    const now = purse(),
      say = (n: number, what: string) => (n > 0 ? `You got ${n} ${what}.` : n < 0 ? `You gave ${-n} ${what}.` : ''),
      pins = now.pins - had.pins;
    sum.textContent = [say(now.lint - had.lint, 'lint'), say(pins, Math.abs(pins) === 1 ? 'pin' : 'pins')].filter(Boolean).join(' ');
    had = now;
  }
  const more = button('Go on', () => press(), { class: 'ul-talk-more' });
  const skip = button('Skip', () => layer.back(), { class: 'ul-talk-more ul-talk-skip' });
  const body = h('div', { class: 'ul-talk-body' }, who, words, choices, h('div', { class: 'ul-talk-foot' }, sum, skip, more));
  const el = h('section', { class: 'ul-talk', role: 'dialog', 'aria-modal': 'true' }, hole, h('div', { class: 'ul-talk-label' }, body));

  let line: TalkLine | null = null,
    queue: TalkLine[] = [],
    typed = 0,
    pause = 0,
    sung = 0,
    done: (() => void) | null = null,
    waiting = false;

  /* ---------- the likeness ---------- */
  const eye = new T.PerspectiveCamera(22, 1, 0.05, 60);
  eye.layers.set(3);
  const shot = new T.WebGLRenderTarget(96, 96, { type: T.HalfFloatType });
  shot.texture.magFilter = shot.texture.minFilter = T.NearestFilter;
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    sheet = new T.Scene(),
    paint = new T.ShaderMaterial({
      uniforms: { t: { value: shot.texture }, uFog: air.uFog, uHigh: air.uFogHigh },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: /* glsl */ `
        varying vec2 v; uniform sampler2D t; uniform vec3 uFog, uHigh;
        void main(){
          vec2 q = abs(v - .5); // the same eight sides as the rim
          if(max(max(q.x, q.y), (q.x + q.y) * .735) > .497) discard;
          vec4 c = texture2D(t, v);
          vec2 g = floor(v * 68.);
          float d = fract(dot(g, vec2(.5, .25)) + floor(g.y * .5) * .5) * .14;
          float k = floor((smoothstep(1.05, .15, distance(v, vec2(.4, .7))) + d) * 6.) / 6.;
          vec3 back = mix(uHigh * .07, uFog * .24, k);
          c.rgb = mix(back, c.rgb, c.a);
          c.rgb *= 1. - .45 * smoothstep(.36, .62, distance(v, vec2(.5)));
          gl_FragColor = vec4(c.rgb, 1.);
          #include <colorspace_fragment>
        }`,
    });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), paint);
  sheet.add(quad);
  const at = new T.Vector3(),
    old = new T.Color(),
    was = new T.Vector4(),
    wasCut = new T.Vector4();
  const layer3 = (e: Entity, on: boolean) => e.node.traverse((o) => (on ? o.layers.enable(3) : o.layers.disable(3)));

  const root = () => host.closest<HTMLElement>('.ul') ?? host;
  /** Where the bar is open now. */
  let open = '';
  function portrait(renderer: T.WebGLRenderer) {
    if (!speaker || !hole.isConnected) return;
    const box = hole.getBoundingClientRect(),
      base = renderer.domElement.getBoundingClientRect();
    if (box.width < 4) return;
    // In a scene the lower bar lies over the canvas: it has to be open where the likeness is (story/screen.css).
    const [left, up] = [Math.round(box.left - base.left), Math.round(base.bottom - box.bottom)],
      there = `${left} ${up} ${Math.round(box.width)} ${Math.round(box.height)}`;
    if (there !== open) {
      open = there;
      root().classList.add('has-likeness');
      ['left', 'up', 'wide', 'high'].forEach((n, i) => root().style.setProperty('--like-' + n, there.split(' ')[i] + 'px'));
    }
    const e = speaker;
    focusOf(e, at);
    if (!e.focus) at.y = e.pos.y + e.height * 0.8;
    at.y -= e.crown ?? 0;
    const half = e.face ?? Math.max(0.3, Math.min(0.85, e.radius * 0.95));
    const d = (half * 1.12) / Math.tan((eye.fov * Math.PI) / 360),
      yaw = (e.faces?.() ?? e.yaw) + 0.42;
    eye.position.set(at.x + Math.sin(yaw) * d, at.y + half * 0.25, at.z + Math.cos(yaw) * d);
    eye.lookAt(at);
    eye.updateMatrixWorld();
    renderer.getClearColor(old);
    const alpha = renderer.getClearAlpha();
    const bg = game.scene.background;
    game.scene.background = null;
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(shot);
    renderer.clear();
    renderer.render(game.scene, eye);
    renderer.setRenderTarget(null);
    renderer.setClearColor(old, alpha);
    game.scene.background = bg;
    renderer.getViewport(was);
    renderer.getScissor(wasCut);
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    // the canvas may be drawn at a different size from the page
    const k = renderer.domElement.width / base.width,
      x = (box.left - base.left) * k,
      y = (base.bottom - box.bottom) * k;
    renderer.setViewport(x, y, box.width * k, box.height * k);
    renderer.setScissor(x, y, box.width * k, box.height * k);
    renderer.setScissorTest(true);
    renderer.render(sheet, flat);
    renderer.setScissorTest(false);
    renderer.setViewport(was);
    renderer.setScissor(wasCut);
    renderer.autoClear = auto;
  }

  /* ---------- the words ---------- */
  function next() {
    const l = queue.shift();
    if (!l) return close();
    l.text = curl(l.text);
    line = l;
    typed = still.matches ? l.text.length : 0;
    pause = 0;
    sung = 0;
    who.textContent = l.who;
    aloud.textContent = `${l.who}: ${l.text}`;
    choices.replaceChildren();
    choices.hidden = true;
    act = { who: speaker?.kind ?? '', act: l.act ?? 'talk', typing: true };
    draw();
    // the last line may have hidden it behind its answers; finished() moves focus on if this one has some too
    more.hidden = false;
    skip.hidden = true;
    more.querySelector('.ul-btn-text')!.textContent = 'Go on';
    more.focus({ preventScroll: true });
    if (typed >= l.text.length) finished();
    l.run?.(game);
    reckon();
  }
  function draw() {
    const n = Math.floor(typed);
    said.textContent = line!.text.slice(0, n);
    coming.textContent = line!.text.slice(n);
  }
  function finished() {
    typed = line!.text.length;
    draw();
    if (act) act.typing = false;
    const list = line!.choices;
    more.hidden = !!list?.length;
    skip.hidden = list?.length ? list.some((c) => c.goodbye) : !queue.length;
    skip.querySelector('.ul-btn-text')!.textContent = list?.length ? 'Leave' : 'Skip';
    if (!queue.length && !game.director?.on) more.querySelector('.ul-btn-text')!.textContent = 'Leave';
    if (!list?.length) return;
    choices.hidden = false;
    choices.replaceChildren(
      ...list.map((c, i) =>
        h(
          'button',
          { type: 'button', class: 'ul-answer', style: `--i:${i}`, 'aria-label': c.news ? `New: ${c.label}` : undefined, onclick: () => answer(i) },
          h('span', { class: 'ul-answer-n', 'aria-hidden': 'true' }, String(i + 1)),
          h('span', {}, c.label),
          c.news && bell(),
        ),
      ),
    );
    (choices.firstElementChild as HTMLElement).focus({ preventScroll: true });
  }
  function answer(i: number) {
    const c = line?.choices?.[i];
    if (!c || typed < line!.text.length) return;
    game.sound.play('ui-ok');
    line = null;
    const then = c.then();
    if (then) queue.unshift(...then);
    next();
  }
  /** One press: finish the sentence, then go on. */
  function press() {
    if (!line || waiting) return;
    if (typed < line.text.length) finished();
    else if (!line.choices?.length) {
      game.sound.play('ui-move');
      next();
    }
  }
  function close() {
    if (!speaker) return;
    const s = speaker;
    layer3(s, false);
    speaker = null;
    line = null;
    act = null;
    queue = [];
    el.classList.remove('is-in');
    root().classList.remove('has-likeness');
    open = '';
    desk.close(layer);
    game.player.freeze(false);
    game.bus.emit('talk', { who: s, open: false });
    done?.();
    done = null;
  }
  const layer: Layer = {
    el,
    first: () => more,
    // Leaving early still runs what the rest would have done, up to the next question.
    back() {
      if (!line) return;
      if (typed < line.text.length) return finished();
      if (line.choices?.length) return close();
      while (queue.length && !queue[0].choices?.length) queue.shift()!.run?.(game);
      next();
    },
    key(e) {
      if (e.repeat) return ['Space', 'Enter', 'KeyF'].includes(e.code);
      const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (n) {
        answer(+n[1] - 1);
        return true;
      }
      if (e.code === 'KeyF' || e.code === 'Space' || e.code === 'Enter') {
        const on = document.activeElement as HTMLElement | null;
        if (on === skip || on?.classList.contains('ul-answer')) {
          if (e.code === 'KeyF') on.click();
          return e.code === 'KeyF';
        }
        press();
        return true;
      }
      return false;
    },
    nav(n: Nav) {
      // Let the desk route B to back(), even while the greeting is still typing.
      if (n === 'back') return false;
      if (n === 'ok' && document.activeElement === skip) return false;
      if (n === 'ok' && !(document.activeElement as HTMLElement | null)?.classList.contains('ul-answer')) {
        press();
        return true;
      }
      if (choices.hidden) return true;
      if (n === 'up' || n === 'down') {
        steer(choices, n);
        return true;
      }
      return false;
    },
  };
  // Anywhere on the label goes on, not only the button.
  el.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest('button')) press();
  });

  let device = game.input.device;
  function labelKeys() {
    device = game.input.device;
    for (const b of [more, skip]) b.querySelector('.ul-cap')?.remove();
    if (device === 'touch') return;
    // Menu buttons stay put even when jump or dash has been rebound.
    const key = (pad: string, keys: string) => h('kbd', { class: 'ul-cap' + (device === 'pad' ? ' is-round' : '') }, device === 'pad' ? pad : keys);
    more.prepend(key('A', 'F'));
    skip.prepend(key('B', 'Esc'));
  }

  return {
    get talking() {
      return speaker;
    },
    get act() {
      return act;
    },
    async talk(e: Entity, lines: TalkLine[]) {
      if (speaker) close();
      if (!lines.length) return;
      speaker = e;
      had = purse();
      queue = [...lines];
      layer3(e, true);
      const name = lines[0].who;
      el.setAttribute('aria-label', 'Talking to ' + name);
      labelKeys();
      host.append(el);
      desk.open(layer);
      game.player.freeze(true);
      game.bus.emit('talk', { who: e, open: true });
      requestAnimationFrame(() => el.classList.add('is-in'));
      if (document.hidden) el.classList.add('is-in');
      const p = new Promise<void>((r) => (done = r));
      next();
      return p;
    },
    /** `covered`: something else is on top, so hold still. */
    update(dt: number, covered: boolean) {
      waiting = covered;
      if (line && device !== game.input.device) labelKeys();
      if (!line || covered || typed >= line.text.length) return;
      if ((pause -= dt) > 0) return;
      const was = Math.floor(typed);
      typed = Math.min(line.text.length, typed + dt * 52);
      const n = Math.floor(typed);
      for (let i = was; i < n; i++) {
        const ch = line.text[i],
          end = line.text[i + 1] === ' ' || line.text[i + 1] === undefined;
        if (end && '.!?'.includes(ch)) pause = 0.22;
        else if (end && ',;:'.includes(ch)) pause = 0.09;
        if (/\w/.test(ch) && i - sung >= 3) {
          sung = i;
          game.sound.play('talk-' + (speaker?.kind ?? ''), speaker?.pos, { pitch: 0.94 + Math.random() * 0.12 });
        }
        if (pause > 0) {
          typed = i + 1;
          break;
        }
      }
      draw();
      if (typed >= line.text.length) finished();
    },
    portrait,
    /** The little picture's shader, which is drawn straight to the screen. */
    warm(renderer: T.WebGLRenderer) {
      renderer.setRenderTarget(null);
      renderer.compile(sheet, flat);
    },
    size(px: number) {
      rim.style.width = rim.style.height = (FACE + RIM * 2) * px + 'px';
      hole.style.width = hole.style.height = FACE * px + 'px';
      hole.style.setProperty('--rim', RIM * px + 'px');
    },
    close,
    dispose() {
      if (speaker) layer3(speaker, false);
      shot.dispose();
      paint.dispose();
      quad.geometry.dispose();
      el.remove();
    },
  };
}
export type Talk = ReturnType<typeof makeTalk>;
