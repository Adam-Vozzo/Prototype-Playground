import type { Navigation, Place } from '../navigation.ts';
import { signPlan } from './pins.ts';
import { annotate, type Box, type Marker } from './lettering.ts';
import { coastline, print } from './print.ts';
import { approach, clamp, destination, distance, project, survey, type Point, type Route, type Trip, type View } from './survey.ts';

type Finger = { x: number; y: number };
const gap = (a: Finger, b: Finger) => Math.hypot(a.x - b.x, a.y - b.y);

export function chart(canvas: HTMLCanvasElement, ruler: HTMLElement, nav: Navigation, markers: Marker[],
                      car: { x: number; angle: number; units: number }, signal: AbortSignal, labels: Element[],
                      viewChanged: (mode: 'car' | 'route' | 'fit' | null) => void) {
  const stage = canvas.parentElement!;
  const c = canvas.getContext('2d', { alpha: false })!;
  const map = survey(nav), land = coastline();
  const { west, north, east, south } = map.bounds;
  const centre = { x: (west + east) / 2, z: (north + south) / 2 };
  const driver = { ...nav.link.at(nav.s, car.x), angle: car.angle };
  const view: View = { ...centre, width: 0, height: 0, scale: 1 };
  const fingers = new Map<number, Finger>();
  const reserved: Box[] = [];
  let signs: ReturnType<typeof signPlan<Marker>> | undefined;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = !!canvas.closest('.lb-map[data-quiet]');
  let dirty = true, fit = 1, route: Route | undefined, hover: Place | undefined;
  let first: Finger | undefined, dragged = false;
  let glide: (Point & { scale: number }) | undefined;
  let mode: 'car' | 'route' | 'fit' | null = 'fit';
  function switchView(next: typeof mode) {
    if (mode === next) return;
    mode = next;
    viewChanged(next);
  }

  function constrain() {
    view.x = clamp(view.x, west, east);
    view.z = clamp(view.z, north, south);
    dirty = true;
  }
  function frame(target: Point, scale: number) {
    glide = { x: target.x, z: target.z, scale };
    if (quiet || reduced.matches) {
      Object.assign(view, glide);
      glide = undefined;
    }
    dirty = true;
  }
  function followRoute() {
    if (!route?.trip.path.length) return;
    switchView('route');
    const { west, north, east, south } = route.bounds;
    const width = Math.max(160, east - west), height = Math.max(160, south - north);
    const scale = Math.min((view.width - 96) / width, (view.height - 104) / height);
    frame({ x: (west + east) / 2, z: (north + south) / 2 }, clamp(scale, fit, 1.75));
  }
  function exclusions() {
    signs = undefined;
    reserved.length = 0;
    const origin = stage.getBoundingClientRect();
    for (const el of labels) {
      const r = el.getBoundingClientRect();
      if (r.height && r.bottom > origin.top) reserved.push({
        x: r.left + r.width / 2 - origin.left, y: r.top + r.height / 2 - origin.top,
        w: r.width + 22, h: r.height + 16,
      });
    }
    dirty = true;
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    exclusions();
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(5e6 / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    const zoom = view.scale / fit;
    view.width = w;
    view.height = h;
    const inset = Math.min(w, h) < 420 ? 38 : 72;
    fit = Math.max(.005, Math.min((w - inset) / (east - west), (h - inset) / (south - north)));
    view.scale = clamp(fit * zoom, fit, 2);
    glide = undefined;
    if (mode === 'fit') Object.assign(view, centre, { scale: fit });
    if (mode === 'car') Object.assign(view, { x: driver.x, z: driver.z, scale: Math.max(.24, view.scale) });
    if (mode === 'route') followRoute();
    dirty = true;
  }

  function pan(dx: number, dy: number) {
    switchView(null);
    glide = undefined;
    view.x += dx / view.scale;
    view.z += dy / view.scale;
    constrain();
  }
  function zoom(amount: number, u = view.width / 2, v = view.height / 2) {
    glide = undefined;
    switchView(null);
    const scale = clamp(view.scale * amount, fit, 2);
    const delta = 1 / view.scale - 1 / scale;
    view.x += (u - view.width / 2) * delta;
    view.z += (v - view.height / 2) * delta;
    view.scale = scale;
    constrain();
  }

  function finger(e: MouseEvent) {
    const b = stage.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (!fingers.size) {
      first = finger(e);
      dragged = false;
    }
    fingers.set(e.pointerId, finger(e));
    if (fingers.size >= 2) dragged = true;
    // Keep the initial click on a sign. Once moving, capture on the stage
    // so a pan can pass over other buttons without selecting them.
    if (!(e.target as Element).closest('button')) stage.setPointerCapture(e.pointerId);
    glide = undefined;
  }, { signal });
  stage.addEventListener('pointermove', e => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const now = finger(e);
    if (first && gap(first, now) > 5) dragged = true;
    if (!dragged) return;
    stage.setPointerCapture(e.pointerId);
    stage.setAttribute('data-drag', '');
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const before = gap(old, other);
      if (before > 6) zoom(gap(now, other) / before, (old.x + other.x) / 2, (old.y + other.y) / 2);
    }
    const n = other ? 2 : 1;
    pan((old.x - now.x) / n, (old.y - now.y) / n);
    fingers.set(e.pointerId, now);
  }, { signal });
  function release(e: PointerEvent) {
    fingers.delete(e.pointerId);
    if (!fingers.size) stage.removeAttribute('data-drag');
  }
  stage.addEventListener('pointerup', release, { signal });
  stage.addEventListener('pointercancel', release, { signal });
  window.addEventListener('blur', () => {
    fingers.clear();
    stage.removeAttribute('data-drag');
  }, { signal });
  stage.addEventListener('click', e => {
    if (dragged && e.detail > 0) { e.stopPropagation(); e.preventDefault(); }
  }, { capture: true, signal });
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const p = finger(e);
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.height : 1);
    zoom(Math.exp(clamp(-delta * .0025, -.65, .65)), p.x, p.y);
  }, { passive: false, signal });

  const observer = new ResizeObserver(entries => {
    if (entries.some(e => e.target === stage)) resize();
    else exclusions();
  });
  observer.observe(stage);
  labels.forEach(el => observer.observe(el));
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  void document.fonts.ready.then(() => { dirty = true; });

  return {
    pan, zoom, followRoute,
    home() { switchView('fit'); frame(centre, fit); },
    locate() { switchView('car'); frame(driver, Math.max(.24, view.scale)); },
    highlight(place?: Place) { hover = place; dirty = true; },
    select(trip?: Trip) {
      signs = undefined;
      route = trip && map.route(trip);
      if (!view.width) return;
      if (trip && mode === 'route') followRoute();
      else if (trip) {
        const end = approach(trip), p = destination(nav.links[end.link], end);
        const at = project(p, view);
        if (at.x < 16 || at.x > view.width - 16 || at.y < 16 || at.y > view.height - 16) {
          switchView(null);
          frame(p, view.scale);
        }
      }
      dirty = true;
    },
    draw(dt: number) {
      // Measure after the first destination and its activity have taken
      // their space, so even the first frame fits a short phone screen.
      if (!view.width) resize();
      if (!view.width) return;
      if (glide) {
        const k = reduced.matches ? 1 : 1 - Math.exp(-dt / .055);
        view.x += (glide.x - view.x) * k;
        view.z += (glide.z - view.z) * k;
        view.scale += (glide.scale - view.scale) * k;
        if (Math.hypot(view.x - glide.x, view.z - glide.z) * view.scale < .5 && Math.abs(view.scale - glide.scale) < .0001) {
          Object.assign(view, glide);
          glide = undefined;
        }
        dirty = true;
      }
      if (!dirty) return;
      dirty = false;
      print(c, view, land, map, nav.visited, route);
      if (!signs) {
        const visible = markers.filter(m => !m.button.hasAttribute('data-filtered'));
        const pump = visible.find(p => p.place.kind === 'fuel');
        const rank = (p: Marker) => p.place.id === route?.trip.place.id ? 0 :
          p.place.id === nav.target?.id ? 1 : p === pump ? 2 : 3;
        visible.sort((a,b) => rank(a) - rank(b));
        signs = signPlan(visible, nav.links, driver, { ...view, ...centre, scale: fit }, reserved);
      }
      annotate(c, view, map, nav, route, signs(view), driver, reserved, hover);
      const steps = car.units
        ? [50, 100, 200, 500, 528, 1056, 2640, 5280, 10560, 26400].map(ft => ft * .3048)
        : [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
      const metres = steps.find(m => m * view.scale >= 40) ?? steps[steps.length - 1];
      ruler.style.width = Math.round(metres * view.scale) + 'px';
      ruler.textContent = distance(metres, car.units).replace('.0 ', ' ');
    },
  };
}
