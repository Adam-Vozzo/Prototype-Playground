// One finger makes, two fingers move. A stroke only starts after 8 px, so a pinch never leaves a mark.
export interface Point {
  x: number; // CSS px, page coordinates
  y: number;
}
export interface Handlers {
  /** A finger is down but hasn't committed to anything. */
  touch(p: Point): void;
  /** The touch became a stroke. `p` is where the finger first landed. Return false to ignore it. */
  start(p: Point): boolean;
  move(p: Point): void;
  end(p: Point): void;
  /** A second finger arrived just after a stroke began: take it back. */
  cancel(): void;
  tap(p: Point): void;
  hold(p: Point): void;
  /** The finger left without doing anything, or everything finished. */
  idle(): void;
  pan(dx: number, dy: number): void;
  /** Scale since the pinch began, about a point. */
  zoom(k: number, at: Point, begin: boolean): void;
  twoTap(): void;
  hover(p: Point | null): void;
}

const SLOP = 8;
const HOLD = 480;
const REGRET = 260; // a second finger this soon after a stroke started means it was a pinch all along

export function gestures(el: HTMLElement, h: Handlers, signal: AbortSignal): void {
  const down = new Map<number, Point>();
  let first: Point = { x: 0, y: 0 };
  let mode: 'none' | 'wait' | 'stroke' | 'held' | 'two' | 'dead' = 'none';
  let timer = 0;
  let began = 0;
  let two = { d: 1, x: 0, y: 0, at: 0, moved: 0 };
  const opt = { signal } as const;
  const pt = (e: PointerEvent): Point => ({ x: e.clientX, y: e.clientY });
  const pair = () => {
    const [a, b] = [...down.values()];
    return { d: Math.max(12, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button > 1) return;
    el.setPointerCapture(e.pointerId);
    down.set(e.pointerId, pt(e));
    clearTimeout(timer);
    if (down.size === 1) {
      first = pt(e);
      if (e.button === 1) {
        mode = 'two'; // middle mouse button pans
        two = { d: 1, x: first.x, y: first.y, at: e.timeStamp, moved: 99 };
        return;
      }
      mode = 'wait';
      h.touch(first);
      timer = window.setTimeout(() => {
        if (mode !== 'wait') return;
        mode = 'held';
        h.hold(first);
      }, HOLD);
    } else if (down.size === 2) {
      if (mode === 'stroke') {
        if (e.timeStamp - began < REGRET) h.cancel();
        else h.end(pt(e));
      }
      mode = 'two';
      two = { ...pair(), at: e.timeStamp, moved: 0 };
      h.zoom(1, two, true);
    } else mode = 'dead';
  }, opt);

  el.addEventListener('pointermove', (e) => {
    if (!down.has(e.pointerId)) {
      if (e.pointerType === 'mouse') h.hover(pt(e));
      return;
    }
    down.set(e.pointerId, pt(e));
    if (mode === 'wait' && Math.hypot(e.clientX - first.x, e.clientY - first.y) >= SLOP) {
      clearTimeout(timer);
      began = e.timeStamp;
      mode = h.start(first) ? 'stroke' : 'dead';
    }
    if (mode === 'stroke') {
      const all = e.getCoalescedEvents?.() ?? [];
      for (const c of all.length ? all : [e]) h.move(pt(c));
    } else if (mode === 'two') {
      const p = down.size === 2 ? pair() : { d: two.d, ...pt(e) };
      two.moved += Math.hypot(p.x - two.x, p.y - two.y) + Math.abs(p.d - two.d) * (down.size === 2 ? 0.02 : 0);
      h.pan(p.x - two.x, p.y - two.y);
      if (down.size === 2) {
        if (Math.abs(p.d - two.d) > 14) two.moved = 99;
        h.zoom(p.d / two.d, p, false);
      }
      two.x = p.x;
      two.y = p.y;
    }
  }, opt);

  const up = (e: PointerEvent) => {
    if (!down.delete(e.pointerId)) return;
    clearTimeout(timer);
    const lost = e.type === 'pointercancel';
    if (mode === 'wait') lost ? h.idle() : h.tap(first);
    else if (mode === 'stroke') lost ? h.cancel() : h.end(pt(e));
    else if (mode === 'two' && down.size === 1) {
      if (!lost && two.moved < 12 && e.timeStamp - two.at < 320) h.twoTap();
      mode = 'dead'; // the finger that's left does nothing until it lifts
    }
    if (!down.size) {
      mode = 'none';
      h.idle();
    }
  };
  el.addEventListener('pointerup', up, opt);
  el.addEventListener('pointercancel', up, opt);
  el.addEventListener('pointerleave', () => h.hover(null), opt);
  el.addEventListener('contextmenu', (e) => e.preventDefault(), opt);
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      h.zoom(1, { x: e.clientX, y: e.clientY }, true);
      h.zoom(Math.exp(-e.deltaY * 0.01), { x: e.clientX, y: e.clientY }, false);
    } else h.pan(-(e.shiftKey ? e.deltaY : e.deltaX), -(e.shiftKey ? 0 : e.deltaY));
  }, { ...opt, passive: false });
}
