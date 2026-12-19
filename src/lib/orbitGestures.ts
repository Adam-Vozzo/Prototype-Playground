type OrbitActions = {
  start?(): void;
  rotate(dx: number, dy: number): void;
  pan(dx: number, dy: number): void;
  zoom(scale: number, clientX: number, clientY: number): void;
  tap?(clientX: number, clientY: number): void;
};

// Rotate and pan follow the drag in CSS pixels, regardless of render resolution.
// The canvas must have touch-action: none so the browser doesn't take over a pinch.
export function orbitGestures(canvas: HTMLCanvasElement | SVGSVGElement, signal: AbortSignal, actions: OrbitActions) {
  const pointers = new Map<number, { x: number; y: number; pan: boolean; touch: boolean }>();
  let tap: PointerEvent | undefined;
  let pinchFrame = 0;
  function measure() {
    const [a, b] = pointers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  let pinch: ReturnType<typeof measure> | undefined;
  // A browser dispatches one move per contact. Measure them together so a
  // parallel swipe at the zoom limit doesn't get clamped halfway through.
  function flushPinch() {
    pinchFrame = 0;
    if (!pinch) return;
    const next = measure();
    if (pinch.distance > 4 && next.distance > 4 && next.distance !== pinch.distance) {
      actions.zoom(next.distance / pinch.distance, pinch.x, pinch.y);
    }
    actions.pan(next.x - pinch.x, next.y - pinch.y);
    pinch = next;
  }
  function reset() {
    cancelAnimationFrame(pinchFrame);
    pinchFrame = 0;
    pinch = undefined;
    tap = undefined;
    for (const id of pointers.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    pointers.clear();
  }
  function down(e: PointerEvent) {
    const touch = e.pointerType === 'touch';
    if (e.button !== 0 && e.button !== 2) return;
    const [first] = pointers.values();
    if (first && (!first.touch || !touch || pointers.size >= 2)) return;
    tap = !first && e.button === 0 && actions.tap ? e : undefined;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2, touch });
    if (first) pinch = measure();
    if (!first) actions.start?.();
  }
  function move(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 4) tap = undefined;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pinch) {
      if (!pinchFrame) pinchFrame = requestAnimationFrame(flushPinch);
    } else if (p.pan) actions.pan(dx, dy);
    else actions.rotate(dx, dy);
  }
  function release(e: PointerEvent) {
    if (!pointers.has(e.pointerId)) return;
    if (pinchFrame) {
      cancelAnimationFrame(pinchFrame);
      flushPinch();
    }
    pinch = undefined;
    pointers.delete(e.pointerId);
    if (tap?.pointerId !== e.pointerId) return;
    tap = undefined;
    if (e.type === 'pointerup') actions.tap?.(e.clientX, e.clientY);
  }
  let lastScroll = -Infinity;
  function wheel(e: WheelEvent) {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? canvas.clientHeight : 1;
    const dx = e.deltaX * unit, dy = e.deltaY * unit;
    // Trackpads report pinch as Ctrl+wheel. There's no device flag for scrolling,
    // so follow fine pixel deltas and horizontal gestures through their inertia.
    const tick = dy % 100 === 0 || dy % 120 === 0;
    const fine = dx !== 0 || (!tick && (Math.abs(dy) < 40 || e.timeStamp - lastScroll < 150));
    if (!e.ctrlKey && e.deltaMode === 0 && fine) {
      lastScroll = e.timeStamp;
      actions.pan(-dx, -dy);
    } else {
      actions.zoom(Math.exp(-dy * (e.ctrlKey && unit === 1 ? 0.01 : 0.001)), e.clientX, e.clientY);
    }
  }
  // HTML and SVG expose the same pointer events through different overloads.
  function on<K extends keyof GlobalEventHandlersEventMap>(type: K, handler: (e: GlobalEventHandlersEventMap[K]) => void) {
    canvas.addEventListener(type, handler as EventListener, { signal, passive: false });
  }
  on('pointerdown', down);
  on('pointermove', move);
  on('pointerup', release);
  on('pointercancel', release);
  on('lostpointercapture', release);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  on('wheel', wheel);
  window.addEventListener('blur', reset, { signal });
  signal.addEventListener('abort', reset, { once: true });
  return reset;
}
