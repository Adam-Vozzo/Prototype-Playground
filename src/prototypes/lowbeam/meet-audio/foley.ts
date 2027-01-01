import { contacts, sequence } from '../bay-audio/foley.ts';
import type { MeetCue } from './index.ts';

type Personal = 'keys' | 'switch' | 'sole';
export type Contact = MeetCue | 'latch' | 'tray' | 'ready' | 'home' | 'sole' | 'splash';
const hz = 24000;
const tau = Math.PI * 2;

// Modal rings and short bands of friction. All times are relative to the
// contact, never to the start of a whole animation.
function make(ctx: BaseAudioContext, kind: Exclude<Contact, Personal>, take: number) {
  const random = sequence(973 + kind.charCodeAt(0) * 501 + kind.length + 1711 * take);
  const samples = new Float32Array(hz);
  let end = 0;
  function ring(at: number, frequency: number, length: number, gain: number) {
    const angle = tau * frequency / hz, decay = Math.exp(-7 / (length * hz));
    const a = 2 * decay * Math.cos(angle), b = decay * decay;
    let y = 0, old = -Math.sin(angle) * gain;
    const start = Math.round(at * hz), stop = start + Math.round(length * hz);
    for (let i = start; i < stop; i++) {
      samples[i] += y;
      const next = a * y - b * old;
      old = y;
      y = next;
    }
    end = Math.max(end, stop);
  }
  function brush(at: number, length: number, low: number, high: number, gain: number, rise = .001) {
    const a = 1 - Math.exp(-tau * low / hz), b = 1 - Math.exp(-tau * high / hz);
    const start = Math.round(at * hz), stop = start + Math.round(length * hz);
    let front = 0, back = 0;
    for (let i = start; i < stop; i++) {
      front += b * (random() * 2 - 1 - front);
      back += a * (front - back);
      const e = Math.min(1, (i - start) / (hz * rise)) * ((stop - i) / (stop - start)) ** 2;
      samples[i] += gain * (front - back) * e;
    }
    end = Math.max(end, stop);
  }
  function knock(at: number, f: number, gain: number, length: number) {
    brush(at, length * .57, 147, 3650, .87 * gain);
    ring(at, f, length, .68 * gain);
    ring(at, f * 2.78, length * .82, .19 * gain);
    ring(at + .002, f * 4.53, length * .51, .081 * gain);
  }
  switch (kind) {
    case 'splash': {
      // A thin film of water on coarse aggregate, squeezed out at the
      // edge of the shoe. The slower second spray follows the toe plant.
      const toe = [.069, .084, .101, .074, .099, .068][take];
      brush(.009, .099, 310, 2030, .59, .015);
      brush(toe, .162, 530, 2860, .31, .038);
      for (let i = 0; i < 21; i++) {
        const size = random(), at = (i % 2 ? .02 : toe) + random() ** 1.4 * .106;
        brush(at, .015 + .023 * size, 420, 3010 - 1240 * size, .12 + .19 * size, .0031);
        ring(at + .002, 1730 - 1192 * size, .014 + .022 * size, .027 + .092 * size);
      }
      break;
    }
    case 'order':
      // Brass surround, switch detent, then the return spring.
      knock(0, 835, .42, .039);
      knock(.019, 381, 1, .068);
      ring(.021, 1596, .155, .113);
      knock(.091, 661, .49, .05);
      break;
    case 'latch':
      knock(0, 405, .62, .053);
      knock(.033, 187, 1, .121);
      ring(.035, 676, .18, .211);
      brush(.052, .132, 370, 1830, .31, .011);
      break;
    case 'tray':
      knock(0, 265, .65, .105);
      brush(.012, .156, 216, 2270, .51, .042);
      for (let i = 0; i < 5; i++) knock(.015 + .032 * i - .002 * i * i, 524, .15, .041);
      break;
    case 'ready':
      // A single sprung bell with two close modes and a much shorter skirt.
      knock(0, 236, .59, .087);
      knock(.023, 945, .24, .032);
      ring(.024, 1124, .926, .285);
      ring(.024, 1128, .691, .116);
      ring(.024, 2839, .293, .088);
      ring(.024, 4581, .132, .041);
      break;
    case 'home':
      brush(0, .134, 62, 450, 1.61, .008);
      knock(.003, 159, .83, .123);
      knock(.031, 498, .43, .069);
      break;
    case 'pickup':
    case 'thank': {
      // Fingers flex the rolled paper rim. On delivery the sleeve follows
      // the reach and settles as the recipient raises a hand.
      const give = kind === 'thank', contact = give ? .124 : .019;
      brush(0, give ? .37 : .22, 215, 1430, .63, give ? .085 : .027);
      for (let i = 0; i < 22; i++) {
        const at = contact + random() ** 1.6 * .165;
        brush(at, .013 + .039 * random(), 793, 3480, .057 + .12 * random());
      }
      ring(contact, 273, .116, .229);
      brush(contact + .019, .166, 96, 540, 1.1, .031);
      if (give) {
        ring(.195, 386, .081, .161);
        brush(.258, .326, 370, 2080, .26, .091);
      } else knock(.045, 557, .19, .073);
      break;
    }
    case 'phone':
      knock(0, 431, .53, .059);
      knock(.043, 738, .29, .038);
      brush(.051, .22, 580, 2340, .21, .017);
      // Two briefly overlapping resonances from the keypad receiver.
      for (const f of [852, 1336]) ring(.056, f, .273, .135);
      knock(.167, 331, .28, .092);
      break;
    case 'agree':
      brush(0, .13, 271, 1732, .69, .016);
      brush(.027, .089, 96, 2376, 1.4, .002);
      ring(.029, 166, .109, .45);
      ring(.03, 383, .082, .197);
      brush(.043, .134, 330, 1750, .36, .031);
      break;
  }
  const buffer = ctx.createBuffer(1, end, hz), out = buffer.getChannelData(0);
  let energy = 0, peak = 0;
  for (let i = 0; i < end; i++) {
    energy += samples[i] ** 2;
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  const trim = Math.min(.9 / peak, .071 * Math.sqrt(hz / energy));
  for (let i = 0; i < end; i++) out[i] = samples[i] * trim;
  return buffer;
}

export function foley(ctx: BaseAudioContext) {
  // Keep the same shoes, key ring and switches the player uses in Bay 06.
  const personal = contacts(ctx), bank = new Map<string, AudioBuffer>();
  return (kind: Contact, take = 0) => {
    if (kind === 'sole' || kind === 'switch' || kind === 'keys') return personal(kind, take);
    const key = kind + take;
    let buffer = bank.get(key);
    if (!buffer) bank.set(key, buffer = make(ctx, kind, take));
    return buffer;
  };
}
