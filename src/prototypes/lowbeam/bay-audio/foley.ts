// All impacts are made here, in mono. Space and distance belong to the room.
import type { BayCue } from './index.ts';

export function sequence(seed: number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const hz = 24000;
const tau = 2 * Math.PI;
export type Contact = BayCue | 'grate' | 'sole' | 'splash' | 'bleed' | 'relay' | 'tick' | 'mooring';

// A damped mode starts at zero, so even the hardest contact has no DC step.
// Scale takes by energy, with a separate ceiling for the short metal ticks.
function make(ctx: BaseAudioContext, kind: Contact, take: number) {
  const random = sequence(60049 + take * 997 + kind.charCodeAt(0) * 29 + kind.length);
  const samples = new Float32Array(hz);
  let end = 0;
  function ring(at: number, pitch: number, decay: number, gain: number) {
    const start = Math.round(at * hz);
    const stop = Math.min(samples.length, start + Math.ceil(decay * hz));
    const loss = Math.exp(-7 / (hz * decay));
    const angle = tau * pitch / hz;
    const a = 2 * loss * Math.cos(angle), b = loss * loss;
    let last = 0, prev = -gain * Math.sin(angle);
    for (let i = start; i < stop; i++) {
      samples[i] += last;
      const next = a * last - b * prev;
      prev = last;
      last = next;
    }
    end = Math.max(end, stop);
  }

  function rub(at: number, length: number, low: number, high: number, gain: number, attack = .001) {
    const start = Math.round(at * hz);
    const stop = Math.min(samples.length, start + Math.ceil(length * hz));
    const a = 1 - Math.exp(-tau * low / hz), b = 1 - Math.exp(-tau * high / hz);
    let dull = 0, bright = 0;
    for (let i = start; i < stop; i++) {
      bright += b * (random() * 2 - 1 - bright);
      dull += a * (bright - dull);
      const left = (stop - i) / (stop - start);
      samples[i] += (bright - dull) * gain * Math.min(1, (i - start) / (attack * hz)) * left * left;
    }
    end = Math.max(end, stop);
  }

  function strike(at: number, pitch: number, gain: number, decay: number) {
    rub(at, decay * .42, 180, 4720, gain, .0006);
    ring(at, pitch, decay, gain * .56);
    ring(at, pitch * 2.31, decay * .72, gain * .25);
    ring(at, pitch * 3.76, decay * .48, gain * .14);
  }

  switch (kind) {
    case 'sole': {
      // A rubber edge lands first. The shoe flexes into the slab and a
      // slightly later toe plant shifts a few grains of grit under it.
      const toe = [.069, .084, .101, .074, .099, .068][take];
      const edge = [.41, .58, .74, .62, .54, .72][take];
      const mass = .87 + random() * .2;
      rub(0, .051, 700, 2050, .21 * edge, .0038);
      rub(.002, .078, 251, 831, .28, .0046);
      rub(.005, .108, 54, 293, 1.2, .008);
      ring(.009, 91 * mass, .149, .43);
      ring(.01, 154 * mass, .081, .15);
      rub(.032, .115, 188, 1148, .13, .032);
      rub(toe, .072, 261, 1608, .184 * edge, .002);
      rub(toe + .002, .095, 61, 444, .82, .009);
      ring(toe + .008, 126 * mass, .083, .177);
      rub(toe + .016, .133, 421, 2310, .103 * edge, .033);
      for (let i = 0; i < 16; i++) {
        rub(toe + random() * .082, .008 + random() * .01, 650, 2240, .087 * edge);
      }
      break;
    }
    case 'grate': {
      // A bolted tread gives a little under the heel. The stringer rings
      // lower and longer than the folded lip at the top of the tread.
      const flex=1+.032*(random()-.5);
      rub(0,.084,161,973,.6,.005);
      ring(.006,127*flex,.275,.42);
      ring(.008,223*flex,.256,.31);
      ring(.014,581*flex,.198,.16);
      ring(.009,1073*flex,.102,.041);
      rub(.061+take*.005,.116,260,1892,.24,.013);
      break;
    }
    case 'draw':
      rub(0, .61, 904, 4052, .46, .164);
      rub(.137, .412, 1447, 5375, .29, .096);
      for (let i=0;i<8;i++) rub(.125+random()*.29,.009,1890,6682,.076*random());
      break;
    case 'exhale':
      rub(.004, .956, 143, 984, .53, .18);
      rub(.086, .89, 320, 1568, .37, .253);
      rub(.194, .65, 1316, 3400, .063, .152);
      break;
    case 'sip':
      rub(.008,.28,340,1600,.49,.085);
      rub(.042,.27,770,4500,.135,.061);
      for (let i=0;i<17;i++) {
        const t=.027+random()*.173;
        ring(t,473+random()*502,.024,.043+random()*.044);
      }
      rub(.31,.126,124,644,.64,.034);
      ring(.337,201,.046,.092);
      rub(.377,.094,220,870,.34,.015);
      break;
    case 'lighter':
      // A thumb rolls the ratchet. Each tooth strikes a little faster,
      // then the metal lever bottoms out and cuts off the gas.
      strike(.005, 1240, .32, .044);
      for (let i = 0; i < 9; i++) {
        const t = .076 + .0081 * i - .00038 * i * i;
        rub(t, .012, 1730, 8710, .69);
        ring(t, 2060 + i * 87, .009, .22);
      }
      strike(.125, 1085, .87, .061);
      rub(.136, .357, 192, 1123, .42, .023);
      rub(.127, .512, 2746, 7600, .183, .019);
      strike(.562, 1450, .42, .055);
      break;
    case 'stub':
      // Light tap on the thin steel rim, then two short turns in the grit.
      ring(.002, 1840, .185, .21);
      ring(.003, 3737, .111, .09);
      rub(0, .051, 374, 3372, .55);
      rub(.062, .183, 866, 4720, .59, .046);
      rub(.216, .144, 431, 3040, .47, .025);
      for (let i = 0; i < 13; i++) rub(.056 + random() * .219, .012, 1200, 6100, .094);
      break;
    case 'tea':
      // A short pour, a final pair of drops, then ceramic on cedar.
      for(let i=0;i<83;i++){
        const t=.06+random()*.42;
        const depth=(t-.06)/.42;
        const gain=.052+.121*Math.sin(depth*3.14159)*random();
        const f=(349+302*depth)*(.67+.78*random());
        rub(t,.046,341,2304,gain,.009);
        ring(t,f,.035,gain*.67);
        ring(t+.007,f*1.12,.041,gain*.42);
        ring(t+.016,f*1.31,.027,gain*.27);
      }
      ring(.548,1267,.046,.083);
      ring(.621,1105,.037,.047);
      rub(.686,.063,122,812,.74,.006);
      ring(.69,314,.121,.46);
      ring(.69,1821,.283,.153);
      ring(.692,2869,.139,.048);
      break;
    case 'splash':
      // The tread expels water in a sheet, then a few larger beads break away.
      rub(.003, .081, 352, 3110, .58, .006);
      rub(.071, .16, 800, 5310, .29, .031);
      for (let i = 0; i < 29; i++) {
        const at = .014 + random() ** 1.7 * .221;
        const size = random();
        rub(at, .009 + .017 * size, 680, 5160 - size * 2800, .12 + size * .44);
        ring(at, 2630 - 2110 * size, .012 + .019 * size, .36 * size);
      }
      break;
    case 'switch':
      strike(0, 721, .69, .028);
      strike(.031, 397, 1, .051);
      strike(.041, 1312, .29, .031);
      break;
    case 'fit':
      strike(0, 247, .69, .092);
      rub(.033, .146, 560, 3660, .36, .037);
      for (let i = 0; i < 6; i++) strike(.052 + .013 * i + .0018 * i * i, 977, .32, .025);
      strike(.211, 368, .95, .126);
      ring(.212, 1301, .193, .25);
      break;
    case 'can':
      if (take) {
        // The rim rocks once on the sill, with the liquid damping the shell.
        strike(0, 292, .68, .086);
        ring(.001, 843, .074, .23);
        ring(.003, 1814, .123, .109);
        strike(.028, 237, .27, .061);
        rub(.036, .085, 327, 1270, .22, .01);
        break;
      }
      // Solenoid, roll down a short chute, then two contacts with the flap.
      strike(0, 409, .42, .062);
      rub(.047, .244, 150, 1950, .82, .109);
      for (const [at, gain] of [[.163, .45], [.243, 1], [.307, .55], [.345, .27]]) {
        strike(at, 291, gain, .124);
        ring(at, 843, .089, .34 * gain);
        ring(at, 1814, .176, .234 * gain);
      }
      break;
    case 'catch':
      // Cable, keeper and an initial lift against the rubber stops.
      rub(0, .071, 440, 2770, .34, .009);
      strike(.017, 614, .58, .048);
      strike(.061, 349, .97, .105);
      ring(.062, 126, .263, .49);
      ring(.083, 782, .09, .22);
      strike(.103, 217, .44, .074);
      rub(.196, .622, 330, 2250, .24, .168);
      rub(.24, .51, 840, 5160, .088, .221);
      break;
    case 'brace':
      // Paired struts reach their limits a fraction apart.
      rub(0, .119, 218, 1780, .44, .013);
      strike(.013, 272, .86, .13);
      strike(.045, 368, .39, .102);
      ring(.015, 136, .256, .43);
      break;
    case 'latch':
      // The sheet rings much higher than the driver's padded door.
      strike(0, 367, .81, .06);
      strike(.024, 212, 1.05, .128);
      ring(.026, 96, .307, 1.03);
      ring(.031, 183, .24, .81);
      rub(.022, .158, 76, 713, 1.18, .008);
      strike(.067, 697, .33, .053);
      ring(.083, 1044, .158, .16);
      break;
    case 'handle': {
      // Paddle, spring-loaded pawl, then the rubber seal peeling off the jamb.
      strike(0, 714, .38, .042);
      strike(.047, 431, .81, .078);
      ring(.049, 164, .122, .32);
      strike(.084, 862, .28, .048);
      rub(.073, .196, 91, 610, .63, .031);
      rub(.095, .134, 610, 2310, .17, .031);
      // The check strap drags over two lobes. A little irregular friction
      // under the load gives way to a low stop at full extension.
      rub(.139, .412, 162, 781, .32, .097);
      for (let i = 0; i < 24; i++) {
        const u = i / 24;
        const at = .149 + .325 * u + .05 * u * u + random() * .003;
        const load = Math.sin(Math.PI * u) * (.44 + .56 * random());
        ring(at, 185 + 112 * Math.sin(Math.PI * u) - 56 * u + random() * 19, .079, .16 * load);
        ring(at, 774 - 240 * u, .026, .029 * load);
        rub(at, .03, 370, 1660, .158 * load);
      }
      strike(.321, 318, .16, .057);
      strike(.379, 223, .14, .064);
      rub(.482, .164, 58, 423, .76, .059);
      strike(.558, 235, .47, .091);
      ring(.566, 97, .141, .29);
      break;
    }
    case 'door':
      // Door catch, flex in the skin, then the muted air pulse at the seal.
      strike(0, 488, .66, .036);
      strike(.044, 251, .85, .101);
      ring(.046, 78, .297, .97);
      ring(.047, 126, .181, .49);
      rub(.04, .246, 36, 443, 1.89, .009);
      strike(.102, 532, .42, .037);
      ring(.106, 967, .069, .09);
      break;
    case 'keys':
      rub(0, .282, 370, 2190, .21, .021);
      for (let i = 0; i < 14; i++) {
        const at = .006 + (i % 3 === 0 ? .148 : 0) + random() * .118;
        const metal = [1638, 2087, 2520, 1389][i % 4];
        ring(at, metal, .109 + .097 * random(), .16 + .2 * random());
        ring(at + .002, metal * 1.87, .089, .12);
        rub(at, .031, 1000, 5500, .41);
      }
      break;
    case 'jack':
      strike(0, 202, .76, .131);
      rub(.048, .439, 431, 2370, .45, .118);
      rub(.189, .272, 160, 661, .68, .067);
      strike(.291, 1147, .27, .056);
      strike(.366, 402, .74, .085);
      strike(.401, 151, .94, .161);
      ring(.403, 313, .215, .18);
      break;
    case 'bleed':
      rub(0, .35, 1660, 5610, .78, .014);
      rub(.083, .395, 870, 2190, .71, .036);
      strike(.261, 590, .27, .072);
      break;
    case 'relay':
      strike(0, 375, .76, .083);
      strike(.047, 704, .37, .051);
      break;
    case 'tick':
      strike(0, 700 + random() * 430, .53, .061);
      ring(.001, 1682, .143, .24);
      break;
    case 'mooring':
      strike(0, 151, .81, .46);
      strike(.097, 211, .48, .278);
      ring(.006, 604, .677, .19);
      break;
  }

  const audio = ctx.createBuffer(1, end, hz);
  const data = audio.getChannelData(0);
  let power = 0, peak = 0;
  for (let i = 0; i < end; i++) {
    power += samples[i] * samples[i];
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  const trim = Math.min(.9 / peak, .073 * Math.sqrt(hz / power));
  for (let i = 0; i < end; i++) data[i] = samples[i] * trim;
  return audio;
}

export function contacts(ctx: BaseAudioContext) {
  const cache = new Map<string, AudioBuffer>();
  return (kind: Contact, take: number) => {
    const key = kind + take;
    let audio = cache.get(key);
    if (!audio) {
      audio = make(ctx, kind, take);
      cache.set(key, audio);
    }
    return audio;
  };
}
