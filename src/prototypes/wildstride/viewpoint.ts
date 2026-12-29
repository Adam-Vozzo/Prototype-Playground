export type Focus = 'ranger' | 'camp' | 'lake';
type Angles = { yaw: number; tilt: number };
type Shot = Angles & { zoom: number; manual: boolean };

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const initial = (camp: boolean): Shot => ({
  yaw: camp ? 0.15 : 0,
  tilt: camp ? 0.58 : 0.34,
  zoom: 1,
  manual: false,
});
const angleTo = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

// Store each point of view independently. Automatic framing hands off at
// the current angle on the first drag and only resumes on an explicit reset.
export function viewpoint(reduced: boolean) {
  const shots = { ranger: initial(false), camp: initial(true), lake: initial(true) };
  let focus: Focus = 'ranger',
    blend = 0;
  let yaw = 0,
    tilt = shots.ranger.tilt,
    scale = 1;
  const limits = () => (focus === 'ranger' ? [0.57, 1.78] : [0.68, 2.25]);
  return {
    setReduced(value: boolean) {
      reduced = value;
    },
    get focus() {
      return focus;
    },
    get manual() {
      return shots[focus].manual;
    },
    get zoomLevel() {
      return shots[focus].zoom;
    },
    get canZoomIn() {
      return shots[focus].zoom < limits()[1];
    },
    get canZoomOut() {
      return shots[focus].zoom > limits()[0];
    },
    select(next: Focus) {
      focus = next;
    },
    reset() {
      shots[focus] = initial(focus !== 'ranger');
    },
    orbit(horizontal: number, vertical: number) {
      const shot = shots[focus];
      if (!shot.manual) {
        shot.yaw = yaw;
        shot.tilt = tilt;
        shot.manual = true;
      }
      shot.yaw = angleTo(shot.yaw + horizontal);
      shot.tilt = clamp(shot.tilt + vertical, 0.11, 1.29);
    },
    zoom(factor: number) {
      const shot = shots[focus];
      const [min, max] = limits();
      shot.zoom = clamp(shot.zoom * factor, min, max);
    },
    frame(auto: Angles, dt: number) {
      const shot = shots[focus];
      const target = focus === 'ranger' && !shot.manual ? auto : shot;
      const response = (speed: number) => (reduced || !dt ? 1 : 1 - Math.exp(-dt * speed));
      blend += ((focus === 'camp' ? 1 : 0) - blend) * response(6.5);
      if (Math.abs(blend - Math.round(blend)) < 0.0001) blend = Math.round(blend);
      const turn = response(shot.manual ? 25 : 8);
      yaw = angleTo(yaw + angleTo(target.yaw - yaw) * turn);
      tilt += (target.tilt - tilt) * turn;
      scale += (1 / shot.zoom - scale) * response(15);
      return { yaw, tilt, scale, blend, manual: shot.manual };
    },
  };
}

// One finger orbits. A second finger disarms picking until *both* lift.
// Rebase after a pinch so the remaining finger can carry on orbiting.
export function cameraGestures(camera: ReturnType<typeof viewpoint>) {
  type Contact = { x: number; y: number };
  const contacts = new Map<number, Contact>();
  let origin: Contact | undefined;
  const gap = () => {
    const [a, b] = contacts.values();
    return Math.max(6, Math.hypot(a.x - b.x, a.y - b.y));
  };
  function move(id: number, x: number, y: number, span: number) {
    const previous = contacts.get(id);
    if (!previous || (x === previous.x && y === previous.y)) return;
    if (contacts.size === 2) {
      const before = gap();
      contacts.set(id, { x, y });
      camera.zoom(gap() / before);
    } else {
      if (origin && Math.hypot(origin.x - x, origin.y - y) < 6) return;
      origin = undefined;
      contacts.set(id, { x, y });
      camera.orbit(((previous.x - x) * Math.PI * 1.35) / span, ((y - previous.y) * 2.2) / span);
    }
  }
  return {
    begin(id: number, x: number, y: number) {
      if (contacts.size >= 2) return false;
      origin = contacts.size ? undefined : { x, y };
      contacts.set(id, { x, y });
      return true;
    },
    move,
    end(id: number, x: number, y: number, span: number) {
      if (!contacts.has(id)) return false;
      move(id, x, y, span);
      const tap = !!origin;
      origin = undefined;
      contacts.delete(id);
      return tap;
    },
    cancel(id?: number) {
      if (id !== undefined && !contacts.delete(id)) return;
      origin = undefined;
      if (id === undefined) contacts.clear();
    },
  };
}
