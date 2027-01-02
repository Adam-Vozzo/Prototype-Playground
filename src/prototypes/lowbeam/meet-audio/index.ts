import { inPerson } from '../regulars/presence.ts';
import { sequence } from '../bay-audio/foley.ts';
import { callbox, hosts, kiosk, local, type XY } from '../meet/layout.ts';
import { clamp, smooth } from '../route.ts';
import { waterfront } from './air.ts';
import { foley, type Contact } from './foley.ts';
import { stage } from './stage.ts';

export interface MeetSoundState {
  /** Terrace metres, yaw clockwise from -Z, local eye height in metres. */
  x: number;
  z: number;
  yaw: number;
  height: number;
  step: number;
  speed: number;
  wet: number;
  seconds: number;
  serve: number;
  focus: number;
  car: number;
}

export type MeetCue = 'order' | 'pickup' | 'thank' | 'phone' | 'switch' | 'keys' | 'agree';
const button = local(kiosk, .39, 1.597), hatch = local(kiosk, 0, 1.51), phone = local(callbox, 0, .51);
const level: Record<MeetCue, number> = {
  order: .119, pickup: .094, thank: .091, phone: .079, switch: .072, keys: .063, agree: .112,
};

/** The caller owns the effects fader, master limiter and AudioContext. */
export function createMeetAudio(ctx: AudioContext, out: AudioNode) {
  const random = sequence(73009), openAir = waterfront(ctx);
  let active: ReturnType<typeof enter> | undefined;
  let retiring: (() => void) | undefined;
  let disposed = false;

  function enter(first: MeetSoundState) {
    const field = stage(ctx, out), sound = foley(ctx), ambience = openAir(field);
    const last = new Map<MeetCue, number>();
    let x = first.x, z = first.z, focus = first.focus, car = first.car;
    let step = first.step, serve = first.serve, take = 0, hold = 0;

    function contact(kind: Contact, point: XY, gain: number, pitch = 1) {
      const d2 = (point.x - x) ** 2 + (point.z - z) ** 2;
      if (d2 < 256) field.hit(sound(kind), gain / (1 + d2 / 22), .72 * field.side(point.x, point.z), pitch);
    }
    function cue(kind: MeetCue) {
      const t = ctx.currentTime;
      if (t - (last.get(kind) ?? -1) < .094) return;
      last.set(kind, t);
      // Visit.order can enter a run synchronously, before the next draw.
      if (kind === 'keys' || kind === 'agree') hold = t + (kind === 'keys' ? .137 : .098);
      const pitch = .963 + .074 * random(), gain = level[kind] * (.95 + .1 * random());
      const point = kind === 'order' ? button : kind === 'pickup' ? hatch : kind === 'phone' ? phone :
        kind === 'thank' || kind === 'agree' ? hosts[focus]?.[inPerson(focus)?'person':'car'] : undefined;
      if (point) contact(kind, point, gain, kind === 'phone' ? 1 : pitch);
      else field.hit(sound(kind), gain, .09, pitch * (kind === 'keys' ? 1 + .023 * car : 1));
    }
    function update(dt: number, s: MeetSoundState) {
      field.listen(s);
      x = s.x;
      z = s.z;
      focus = s.focus;
      car = s.car;
      const wet = clamp(s.wet);
      const cover = ambience(dt, s, serve);
      // The walker counts distance actually travelled after resolving cars
      // and walls. A reset or a dropped frame must never pile up contacts.
      if (s.step > step) {
        take = (take + 1 + Math.floor(5 * random())) % 6;
        const side = s.step % 2 ? .12 : -.12, pace = clamp(s.speed / 4.53);
        const pitch = .901 + .139 * pace + .109 * random();
        const strength = (.06 + .045 * pace) * (.904 + .192 * random());
        const film = smooth((wet - .18) / .8) * (.77 + .23 * Math.sin(x * 1.37 + z * 1.1)) * (1 - .71 * cover);
        field.hit(sound('sole', take), strength * (1 - .12 * film), side, pitch);
        if (film > .01) field.hit(sound('splash', take), strength * .34 * film, side * 1.3, pitch);
      }
      step = s.step;
      const u = clamp(s.serve);
      // Resume at the latest visible movement after a missed frame.
      if (serve < .92 && u >= .92) contact('ready', hatch, .082);
      else if (serve < .51 && u >= .51) contact('tray', hatch, .09);
      else if (serve < .24 && u >= .24) contact('latch', hatch, .124);
      else if (serve > .24 && u <= .24) contact('home', hatch, .098);
      serve = u;
    }
    return { update, cue, leave() { field.leave(hold); return field.release; } };
  }
  function update(dt: number, state: MeetSoundState | null) {
    if (disposed) return;
    if (state) (active ??= enter(state)).update(dt, state);
    else if (active) {
      retiring?.();
      retiring = active.leave();
      active = undefined;
    }
  }
  function dispose() {
    if (disposed) return;
    update(0, null);
    retiring?.();
    retiring = undefined;
    disposed = true;
  }
  return { update, cue: (kind: MeetCue) => active?.cue(kind), dispose };
}
