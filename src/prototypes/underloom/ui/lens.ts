/**
 * The Lens. Raise it and the world goes quiet; whatever can be read is marked by its tone. Keep one thing in the
 * middle and a buttonhole is sewn round it, a stitch at a time; when it closes you get its slip of paper.
 */
import { curl } from './parts';
import * as T from 'three';
import { h } from '../../../lib/dom';
import type { Entity, Game, ScanCard } from '../game/types';
import type { Loom } from '../game/game';
import { focusOf } from '../game/registry';
import { tones, type Glass } from './glass';
import { ink } from './pix';

const RANGE = 26,
  /** For what is as big as a house, and had better be read from the other end of the room. */
  FAR = 60;
const reach = (e: Entity) => (e.kind === 'target' || e.radius > 2 ? FAR : RANGE);
interface Found {
  e: Entity;
  card: ScanCard;
  /** Not behind a wall, as of the last look. */
  clear: boolean;
  look: number;
  /** 0..1 how much of its buttonhole is sewn. */
  sewn: number;
  near: number;
}

export function makeLens(glass: Glass, layer: HTMLElement) {
  const frame = h('canvas', { class: 'ul-lens', 'aria-hidden': 'true' });
  const sort = h('p', { class: 'ul-slip-sort' }),
    title = h('h2', { class: 'ul-slip-title' }),
    text = h('p', { class: 'ul-slip-text' }),
    facts = h('ul', { class: 'ul-slip-facts' }),
    foot = h('p', { class: 'ul-slip-foot' });
  const slip = h(
    'section',
    { class: 'ul-slip', role: 'status', 'aria-live': 'polite' },
    h('span', { class: 'ul-slip-pin', 'aria-hidden': 'true' }),
    h('div', { class: 'ul-slip-scroll' }, sort, title, text, facts, foot),
  );
  const empty = h('p', { class: 'ul-lens-empty' });
  layer.append(frame, empty, slip);

  let found = new Map<Entity, Found>(),
    up = false,
    painted = '',
    centre: Found | null = null,
    shown: Found | null = null,
    linger = 0,
    refresh = 0,
    alone = 0,
    lift = 0,
    /** The card on the other side of the glass, and how long it has to stay where it is. */
    over = false,
    stay = 0;
  const marked = new Set<string>();
  const eye = new T.Vector3(),
    at = new T.Vector3(),
    short = new T.Vector3();
  // Lock-on aims below high fliers to keep the floor in view. The Lens wants the body itself.
  function aim(e: Entity) {
    focusOf(e, at);
    if (e.kind === 'target' && at.y < e.pos.y) at.copy(e.pos).y += e.height / 2;
    return at;
  }
  /** Nothing between the eye and `at`. A boss is solid itself, and doesn't stand in its own light. */
  function open(game: Game, { e, card }: Found, to = at): boolean {
    if (e.kind === 'target' || card.id.startsWith('boss.')) to.addScaledVector(short.copy(eye).sub(to).normalize(), Math.min(e.radius + 1.4, eye.distanceTo(to) * 0.6));
    return game.solids.sight(eye, to);
  }

  function read(game: Game, f: Found) {
    const card = f.e.scan?.() ?? f.card;
    f.card = card;
    f.sewn = 1;
    const first = !game.save.log[card.id];
    if (first || (card.id.startsWith('door.') && game.save.log[card.id].text !== card.text)) {
      game.save.log[card.id] = { title: card.title, sort: card.sort, text: card.text, tone: card.tone, facts: card.facts };
      (game as Loom).persist?.();
    }
    game.bus.emit('scan', { card, first, target: f.e });
    game.sound.play('scan');
    show(game, f, first);
  }
  function setFacts(list: string[] | undefined) {
    const want = (list ?? []).join('\n');
    if (facts.dataset.v === want) return;
    facts.dataset.v = want;
    facts.replaceChildren(
      ...(list ?? []).map((f) => {
        const i = f.indexOf(':');
        return i > 0 && i < 24 ? h('li', {}, h('b', {}, f.slice(0, i)), ' ' + f.slice(i + 1).trim()) : h('li', {}, f);
      }),
    );
  }
  /**
   * Not over the Thread of Fate, where that leaves the hero's hand: whoever wears it holds the Lens up to be shown the way. The card has two places,
   * across the glass from each other (above and below on a tall screen), and lies in the other one if more of the thread is under it in this.
   */
  function place(game: Game) {
    const near = (game as Loom).fate?.near() ?? [],
      b = slip.getBoundingClientRect(),
      all = layer.getBoundingClientRect();
    if (!near.length || !b.width || !all.width) return;
    const tall = all.width < 720 && all.height > all.width,
      { offsetWidth: w, offsetHeight: h } = slip,
      // Where it is going to be, not where it is on its way.
      x = b.left + (b.width - w) / 2 - all.left,
      y = b.top + (b.height - h) / 2 - all.top;
    let here = 0,
      there = 0;
    for (const at of near) {
      const s = glass.project(at, game.camera),
        px = s.x * glass.px,
        py = s.y * glass.px;
      if (s.depth < 0.1) continue;
      const within = (x: number, y: number) => px > x - 14 && px < x + w + 14 && py > y - 14 && py < y + h + 14;
      if (within(x, y)) here++;
      if (tall ? within(x, all.height - y - h) : within(all.width - x - w, y)) there++;
    }
    if (here <= there) return;
    over = !over;
    stay = 1;
    slip.classList.toggle('is-over', over);
    slip.classList.remove('is-in');
    void slip.offsetWidth;
    if (shown) slip.classList.add('is-in');
  }
  function show(game: Game, f: Found, first: boolean) {
    const c = f.card;
    shown = f;
    slip.dataset.tone = c.tone;
    sort.textContent = c.sort.toLowerCase();
    title.textContent = c.title;
    text.textContent = curl(c.text);
    delete facts.dataset.v;
    setFacts(c.facts);
    const n = Object.keys(game.save.log).length;
    foot.textContent = first ? `Copied into the Logbook. Entry ${n}.` : 'Already in the Logbook.';
    place(game);
    slip.classList.remove('is-in');
    void slip.offsetWidth; // restart the slide for a new slip
    slip.classList.add('is-in');
    slip.querySelector('.ul-slip-scroll')!.scrollTop = 0;
    // long enough to finish the sentence after the lens comes down
    linger = 2.5 + Math.min(9, c.text.length * 0.032);
    refresh = 0;
  }
  /** The brass and the handle, for the screen as it is now: 30 ms, so not while somebody is raising it. */
  function prepare() {
    const key = `${glass.w}x${glass.h}`;
    if (key === painted) return;
    painted = key;
    glass.drawFrame(frame, glass.w, glass.h);
    frame.style.width = glass.w * glass.px + 'px';
    frame.style.height = glass.h * glass.px + 'px';
  }
  function hide() {
    shown = null;
    slip.classList.remove('is-in');
  }

  return {
    prepare,
    get up() {
      return up;
    },
    /** Entity ids whose cards have been read since the lens was last raised. */
    update(dt: number, game: Game, canSee: boolean) {
      const p = game.player,
        want = p.lens && canSee;
      if (want !== up) {
        up = want;
        layer.classList.toggle('is-lens', up);
        game.sound.play(up ? 'lens-up' : 'lens-down');
        if (!up) {
          for (const f of found.values()) f.e.skin?.uniforms.uMark.value.set(0, 0, 0, 0);
          centre = null;
          empty.textContent = '';
        } else {
          found = new Map();
          alone = 0;
        }
      }
      lift = Math.max(0, Math.min(1, lift + (up ? dt : -dt) * 7));
      if (shown) {
        // keep the facts true while you read them
        if ((refresh -= dt) < 0) {
          refresh = 0.3;
          if (shown.e.gone) setFacts(shown.card.facts);
          else {
            const fresh = shown.e.scan?.();
            if (fresh && fresh.tone !== shown.card.tone && fresh.id.startsWith('boss.')) {
              shown.card = fresh;
              show(game, shown, false);
            } else setFacts(fresh?.facts);
          }
        }
        if (up && (stay -= dt) < 0) (stay = 0.2), place(game);
        if (!(up && centre === shown) && (linger -= dt) < 0) hide();
      }
      if (!up) return;

      const eyes = p.notions.get('button-eye') ?? 0,
        more = 1 + 0.35 * eyes,
        cam = game.camera;
      eye.copy(cam.position);
      // who's about
      for (const e of game.things.all) {
        if (!e.scan || e.gone || e === p || found.has(e)) continue;
        if (e.pos.distanceToSquared(p.pos) < (reach(e) * more) ** 2)
          found.set(e, { e, card: e.scan(), clear: false, look: Math.random() * 0.15, sewn: 0, near: 0 });
      }
      let best: Found | null = null,
        least = Infinity,
        any = false;
      for (const [e, f] of found) {
        const d = e.pos.distanceTo(p.pos);
        if (!e.scan || e.gone || d > reach(e) * more * 1.1) {
          e.skin?.uniforms.uMark.value.set(0, 0, 0, 0);
          found.delete(e);
          if (centre === f) centre = null;
          continue;
        }
        if ((f.look -= dt) < 0) {
          f.look = 0.2;
          aim(e);
          f.clear = open(game, f) || open(game, f, at.copy(e.pos).setY(e.pos.y + e.height * 0.95));
        }
        f.near += ((f.clear ? 1 : 0) - f.near) * Math.min(1, dt * 10);
        const read = !!game.save.log[f.card.id],
          tone = tones[f.card.tone];
        const mark = e.skin?.uniforms.uMark.value;
        if (mark) {
          const k = tone.hex,
            s = f.near * lift * (read ? 0.28 : 0.55 + 0.12 * Math.sin(game.time * 4 + e.id));
          // the shader works in linear light
          mark.set(((k >> 16) / 255) ** 2.2, (((k >> 8) & 255) / 255) ** 2.2, ((k & 255) / 255) ** 2.2, s);
        }
        const s = glass.project(aim(e), cam);
        if (!s.seen || !f.clear) continue;
        any = true;
        const off = Math.hypot(s.x - glass.w / 2, s.y - glass.h * middle(glass)) / Math.min(glass.w, glass.h),
          half = (Math.max(e.radius * 2, e.height) * s.size * 0.35) / Math.min(glass.w, glass.h);
        const boss = f.card.id.startsWith('boss.');
        const miss = Math.max(0, off - (boss ? Math.min(0.35, half + 0.08) : Math.min(0.12, half)));
        if (miss > 0.13) continue;
        const score = miss + d * 0.002 + (read ? 0.05 : 0) - (f === centre ? 0.035 : 0);
        if (score < least) {
          least = score;
          best = f;
        }
      }
      alone = any ? 0 : alone + dt;
      // Unless there is a thread to look at instead (fate/).
      const say = alone > 0.7 && !(game as Loom).fate?.laid ? 'Nothing here wants reading.' : '';
      if (empty.textContent !== say) empty.textContent = say;

      if (best !== centre) {
        // A moving limb must not start the same scan over or pop the page open again.
        if (best && centre && best.card.id.startsWith('boss.') && best.card.id === centre.card.id) {
          best.sewn = centre.sewn;
          if (shown === centre) shown = best;
        }
        centre = best;
        if (centre && centre !== shown && centre.sewn >= 1) show(game, centre, false);
      }
      if (centre && centre.sewn < 1) {
        const secs = (centre.card.id.startsWith('boss.') ? 0.45 : centre.e.tags.has('creature') || centre.e.tags.has('npc') ? 1.8 : 0.8) / (1 + 0.4 * eyes);
        const was = centre.sewn;
        centre.sewn = Math.min(1, was + dt / secs);
        if (Math.floor(was * 8) !== Math.floor(centre.sewn * 8)) game.sound.play('ui-move', null, { gain: 0.35, pitch: 1 + centre.sewn * 0.6 });
        if (centre.sewn >= 1) read(game, centre);
      }
    },
    draw(game: Game) {
      if (!up && lift <= 0) return;
      prepare();
      if (!up) return;
      const cam = game.camera;
      marked.clear();
      if (centre) marked.add(centre.card.id);
      for (const f of found.values()) {
        if (f.near < 0.05) continue;
        const s = glass.project(aim(f.e), cam);
        if (!s.seen) continue;
        if (f !== centre && f.card.id.startsWith('boss.')) {
          if (marked.has(f.card.id)) continue;
          marked.add(f.card.id);
        }
        const rh = Math.max(5, Math.min(glass.h * 0.3, f.e.height * 0.56 * s.size)),
          read = !!game.save.log[f.card.id],
          tone = tones[f.card.tone];
        const x = s.x,
          y = s.y;
        if (f === centre) {
          const rw = Math.max(6, Math.min(glass.w * 0.25, Math.max(f.e.radius, 0.2) * 1.25 * s.size));
          glass.corners(x, y, rw, rh, tone.color, 1);
          if (f.sewn < 1) glass.buttonhole(x, y, 10, f.sewn, ink.bone);
          else glass.mark(f.card.tone, x, y - rh - 9, true, 1);
        } else glass.mark(f.card.tone, x, y - rh - 7, read, f.near * (1 - Math.min(0.5, s.depth / 60)));
      }
    },
    /** The logbook changed under us (start over). */
    reset() {
      found.clear();
      hide();
    },
  };
}
/** Where the lens's middle sits, as a share of the height: a little high on a tall phone, clear of the thumbs. */
const middle = (g: Glass) => (g.w > g.h ? 0.5 : 0.44);
