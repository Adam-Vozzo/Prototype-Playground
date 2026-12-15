import type { MaterialCue } from './skins/types';
import type { Hit } from './physics';

// Render one short mono clip per collision. Even a cascade of 25 fragments
// costs one source and one panner, with no timers or per-grain audio nodes.
const RATE = 24000;
const TAU = Math.PI * 2;
const random = Math.random;
const pulse: Record<string, number[]> = {
  soft: [7], water: [5], slime: [12, 42, 5], lava: [19, 28, 7],
  rock: [26, 19, 9], timber: [17, 23, 6, 18, 5], mercury: [11, 30, 4],
  prism: [8, 14, 3], opal: [8], honey: [14], snow: [6, 15, 3], moss: [5],
  plasma: [8, 14, 7, 16, 4], galaxy: [21], aurora: [4], kintsugi: [12, 28, 5],
  ratking: [18, 24, 9, 30, 6], octopus: [22, 40, 8], beehive: [13, 26, 4, 18, 4, 18, 4, 18, 4],
  dustbunny: [4],
  marbles: [16, 14, 6, 12, 5, 16, 4, 22, 3],
  crt: [30, 16, 10, 34, 6],
  meat: [30, 26, 11],
};

function synth(out: Float32Array, skin: string, force: number, slide: number) {
  const pitch = .94 + random() * .12;
  // Damped resonances, with optional pitch bend for bubbles and elastic recoil.
  // Times are seconds. The last few samples are below -60 dB.
  function ring(at: number, hz: number, duration: number, level: number, end = hz, attack = .001) {
    const n = Math.floor(duration * RATE);
    const decay = Math.exp(-7 / n);
    const step = TAU * pitch / RATE;
    let omega = hz * step, phase = 0;
    const bend = (end - hz) * step / n;
    for (let i = 0, j = Math.floor(at * RATE); i < n && j < out.length; i++, j++) {
      out[j] += Math.sin(phase) * level * Math.min(1, i / (attack * RATE));
      phase += omega;
      omega += bend;
      level *= decay;
    }
  }
  // Bandpass-filtered noise. Normalize the filter energy so that a muffled
  // low-frequency thud carries as much weight as a bright fracture.
  function grit(at: number, hz: number, duration: number, level: number, attack = .001, q = .72) {
    const w = TAU * hz / RATE, alpha = Math.sin(w) / (2 * q);
    const b = alpha / (1 + alpha), a1 = 2 * Math.cos(w) / (1 + alpha), a2 = 2 * b - 1;
    const n = Math.floor(duration * RATE);
    const decay = Math.exp(-6 / n);
    level *= Math.sqrt(3 / b);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0, j = Math.floor(at * RATE); i < n && j < out.length; i++, j++) {
      const x = random() * 2 - 1;
      const y = b * (x - x2) + a1 * y1 + a2 * y2;
      out[j] += y * level * Math.min(1, i / (attack * RATE));
      level *= decay;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
    }
  }
  // One rat's voice: a thin whistle that jumps up and falls away, with a rasp of overtone.
  function squeal(at: number, level: number) {
    const hz = 2500 + random() * 2100, long = .05 + random() * .07;
    ring(at, hz, long, level, hz * (1.25 + random() * .3), .006);
    ring(at + long * .55, hz * 1.3, long, level * .8, hz * .72, .004);
    ring(at, hz * 2.02, long * 1.3, level * .3, hz * 2.4, .006);
  }
  // Wings: a reedy tone with a slow waver, swelling in and out so overlapping clips make a drone.
  // `edge` 0..1 is how hard they are driving: it brings up the high harmonics (the whine) and a
  // fast flutter in the loudness, which is what makes an angry swarm sound rough rather than only
  // louder. The tone is one sine bent by another (cheap: this runs many times a second).
  function buzz(at: number, hz: number, duration: number, level: number, edge = 0) {
    const n = Math.floor(duration * RATE), step = TAU / RATE;
    const waver = TAU * (5 + random() * 6) / RATE, depth = .02 + random() * .03 + .03 * edge;
    const rough = TAU * (24 + random() * 22) / RATE, bite = .5 * edge, index = .75 + 1.5 * edge;
    let phase = random() * TAU, slow = random() * TAU, fast = random() * TAU;
    for (let i = 0, j = Math.floor(at * RATE); i < n && j < out.length; i++, j++) {
      const swell = Math.sin(Math.PI * i / n);
      phase += hz * (1 + depth * Math.sin(slow += waver)) * step;
      out[j] += level * swell * swell * Math.sin(phase + index * Math.sin(phase)) * (1 - bite * (.5 + .5 * Math.sin(fast += rough)));
    }
  }
  switch (skin) {
    case 'beehive':
      // A hollow basket of straw and wax, and then the whole colony taking it personally.
      grit(0, 210, .17, .2, .004);
      ring(0, 124, .15, .34, 84, .004);
      // Dry straw giving way: a spray of thin snaps, more of them the harder it lands.
      for (let i = 0; i < 5 + 12 * force; i++) grit(.004 + random() ** 1.5 * (.06 + .1 * force), 1100 + random() * 2600, .012 + random() * .03, (.04 + .06 * random()) * force, .0004);
      // The roar that goes up inside it, starting low and climbing as they come out.
      for (let i = 0; i < 4 + 8 * force; i++) {
        const t = .02 + random() * .3;
        buzz(t, (200 + 190 * force * (.4 + t * 2)) * (.86 + random() * .3), .32 + random() * .28, .05 + .05 * random(), force * (.4 + t * 2));
      }
      break;
    case 'buzz': {
      // force says how worked up the colony is. Each clip swells in and out and the next starts
      // half way through it, so this is a drone, voiced afresh for the mood every time. Calm:
      // three voices near 150 Hz, soft and round. Furious: seven spread wide round 430 Hz and
      // beating against each other, bright and fluttering, with a couple an octave up. The clip is
      // scaled by force again on the way out, so it is also some 25 dB louder at the top.
      const mood = force * force * (3 - 2 * force);
      const voices = Math.round(3 + 4 * mood), wide = .08 + .3 * mood;
      const level = (.3 + .3 * mood) / Math.sqrt(voices);
      for (let i = 0; i < voices; i++) buzz(0, (150 + 280 * mood) * (1 - wide / 2 + random() * wide), .31, level, mood);
      // A few that have lost their temper entirely, an octave over the rest.
      if (mood > .45) for (let i = 0; i < 2; i++) buzz(random() * .08, (300 + 560 * mood) * (.92 + random() * .2), .22, level * (mood - .45) * 1.3, 1);
      break;
    }
    case 'waxCrack':
      // The shell splitting: a dry snap, brittle wax going after it, and the hollow of the basket answering.
      grit(0, 2300, .035, .17, .0004);
      grit(.012, 820, .09, .11, .002);
      ring(0, 410, .05, .14, 290);
      for (let i = 0; i < 3 + 7 * force; i++) grit(.01 + random() ** 1.4 * .2, 1500 + random() * 3200, .01 + random() * .02, .1 * (.4 + random() * .6), .0003);
      ring(.004, 168, .12, .16 * force, 120, .003);
      break;
    case 'rock': {
      // Body blow, brittle edge failure, then grit dragging across masonry.
      grit(0, 145, .24, .21);
      ring(0, 98, .27, .46, 69);
      ring(0, 237, .099, .27);
      grit(.003, 1700, .048, .19 * force, .0003);
      grit(.012, 780, .17 + .24 * slide, .044 + .08 * slide, .012);
      break;
    }
    case 'ratking': {
      // A sack of wet bodies against plaster, then every one of them objecting at once.
      grit(0, 120, .22, .2, .004);
      ring(0, 82, .21, .44, 48, .004);
      grit(.006, 520, .07, .09 * force, .002);
      for (let i = 0; i < 3 + 5 * force; i++) squeal(.02 + random() * .3, .1 + random() * .12);
      break;
    }
    case 'ratThump':
      grit(0, 260, .07, .12, .002);
      ring(0, 142, .1, .34, 78, .003);
      break;
    case 'squeak':
      squeal(0, .22);
      if (random() < .6) squeal(.085 + random() * .05, .17);
      break;
    case 'octopus':
      // A bag of wet muscle: a flat slap with no ring to it, then water settling.
      grit(0, 190, .16, .2, .003);
      ring(0, 96, .17, .36, 58, .004);
      grit(.01, 1400, .09, .05 * force, .004);
      for (let i = 0; i < 5; i++) { const hz = 240 + random() * 420; ring(.05 + random() * .2, hz, .05, .07, hz * 1.7); }
      break;
    case 'wetSlap':
      grit(0, 420, .06, .13, .002);
      ring(0, 170, .07, .22, 110, .003);
      break;
    case 'sucker': {
      // A cup letting go: the pitch jumps as the seal breaks.
      const hz = 260 + random() * 240;
      ring(0, hz, .045, .34, hz * 3.4, .002);
      grit(.002, 2100, .02, .06, .0005);
      break;
    }
    case 'ink':
      grit(0, 320, .5, .12, .05);
      for (let i = 0; i < 9; i++) { const hz = 180 + random() * 500; ring(random() * .3, hz, .06, .09, hz * 2.1); }
      break;
    case 'dustbunny':
      // Nothing lands: a soft breath of displaced air with no note in it, and dry lint settling.
      grit(0, 430, .3, .085, .04, .45);
      grit(.01, 1150, .2, .034, .035, .4);
      grit(.03, 5600, .14, .007 + .01 * slide, .03);
      break;
    case 'puff':
      grit(0, 520, .15, .05, .028, .45);
      grit(.006, 1700, .1, .016, .02, .4);
      break;
    case 'rustle':
      // Dry fibres dragged over paint: a few faint, bright scuffs.
      for (let i = 0; i < 5; i++) grit(random() * .17, 3800 + random() * 4200, .04 + random() * .06, .011 + random() * .009, .012, .9);
      break;
    case 'marbles': {
      // A beanbag of glass: one dull, heavy thud, and every marble in it knocking on its neighbours.
      grit(0, 105, .2, .2, .004);
      ring(0, 70, .2, .42, 44, .004);
      grit(.004, 420, .06, .08, .002);
      const spread = .06 + .3 * force;
      for (let i = 0; i < 9 + 30 * force; i++) {
        const t = .004 + random() ** 1.7 * spread;
        const hz = 2500 + random() * 3000, level = (.05 + random() * .1) * (1 - .6 * t / spread);
        ring(t, hz, .016, level, hz, .0003);
        ring(t, hz * 1.21, .012, level * .7, hz * 1.21, .0003);
        grit(t, 6400, .004, level * .5, .0002);
      }
      break;
    }
    case 'clack': {
      // Glass on glass: two close, high partials and no body at all.
      const hz = 3000 + random() * 1900;
      ring(0, hz, .024, .34, hz, .0003);
      ring(0, hz * 1.19, .018, .24, hz * 1.19, .0003);
      ring(0, hz * 2.6, .008, .08, hz * 2.6, .0002);
      grit(0, 7000, .004, .11, .0002);
      break;
    }
    case 'marbleBounce': {
      // The click of the glass, then the floor answering under it. A big marble (a harder hit) sits lower.
      const hz = 3900 - 1500 * force + random() * 600;
      ring(0, hz, .02, .3, hz, .0003);
      ring(0, hz * 1.23, .014, .18, hz * 1.23, .0003);
      grit(0, 5200, .005, .09, .0002);
      ring(.001, 330 - 110 * force, .05, .3, 190 - 60 * force, .001);
      grit(.001, 520, .035, .07, .001);
      break;
    }
    case 'marbleRoll': {
      // Glass rolling on a hard floor: a soft rumble with the grain of the surface ticking through it.
      grit(0, 240, .3, .1, .09, 1.1);
      grit(.02, 760, .28, .05, .08, 1.4);
      for (let i = 0; i < 7; i++) grit(.03 + random() * .22, 2600 + random() * 2200, .006, .035, .0006);
      break;
    }
    case 'crt': {
      // A hollow cabinet full of glass and springs: wood-and-plastic knock, the chassis rattles,
      // and the tube and its shadow mask sing for a moment after.
      grit(0, 170, .2, .2, .002);
      ring(0, 88, .26, .44, 61, .002);
      ring(0, 233, .12, .26, 205);
      ring(.002, 398, .07, .16);
      grit(.004, 950, .05, .1 * force, .0006);
      for (let i = 0; i < 3; i++) grit(.035 + i * .037 * (.8 + random() * .5), 520 + random() * 500, .03, .07 * .6 ** i, .0006);
      const hz = 1180 + random() * 260;
      ring(.006, hz, .55, .05 + .05 * force, hz * .994, .004);
      ring(.006, hz * 2.71, .3, .028 * force, hz * 2.7, .003);
      ring(.02, 312, .5, .05, 296, .02);
      break;
    }
    case 'crtClunk': {
      // One set against another, or against the wall: a box knock with a thin plastic slap on top.
      const hz = 150 + random() * 70;
      grit(0, 330, .07, .15, .001);
      ring(0, hz, .13, .36, hz * .8, .002);
      ring(.001, hz * 2.9, .05, .12);
      grit(.002, 1900, .022, .06, .0004);
      ring(.01, 1420 + random() * 500, .2, .03, 1400, .004);
      break;
    }
    case 'crtZap': {
      if (force < .5) {
        // Between stations: a burst of hiss. Stronger, and it is something arcing inside a dead set.
        grit(0, 6200, .16, .05 + .1 * force, .004, .45);
        grit(0, 2900, .2, .03 + .06 * force, .008, .4);
        ring(0, 15600, .06, .012);
        if (force > .22) {
          for (let i = 0; i < 12; i++) grit(random() ** 2 * .22, 2500 + random() * 6000, .004 + random() * .006, .2 * random(), .0002);
          ring(0, 120, .1, .12, 100, .001);
        }
        break;
      }
      // The degauss coil: a mains thump that sags as the thermistor heats, under a burst of static.
      ring(0, 100, .28, .4, 92, .004);
      ring(0, 200, .22, .14, 186, .004);
      ring(0, 50, .26, .3, 48, .006);
      grit(0, 5200, .1, .09, .001, .5);
      grit(.01, 2600, .22, .05, .01, .4);
      for (let i = 0; i < 9; i++) grit(random() * .2, 3000 + random() * 5000, .006, .12 * random(), .0002);
      break;
    }
    case 'glassCrack': {
      if (force < .5) {
        // Glass coming down: each piece a tick and a thin ring as it lands and settles. Louder = more of it.
        const pieces = 2 + Math.floor(force * 14);
        for (let i = 0; i < pieces; i++) {
          const t = random() ** 1.5 * .2, hz = 3400 + random() * 6200;
          grit(t, hz, .007, (.05 + .2 * force) * (1 - t * 2.5), .0002);
          ring(t, hz * (.5 + random() * .2), .05 + random() * .09, .02 + .07 * force, hz * .5);
        }
        ring(.01, 2300 + random() * 900, .24, .012 + .03 * force, 2250, .003);
        break;
      }
      // A picture tube going: the crack of the vacuum letting go, the whoomp of the air coming
      // in after it and the cabinet answering, then the faceplate arriving everywhere at once.
      const big = (force - .5) * 2;
      grit(0, 1700, .012, .6, .0002, .5);
      ring(0, 2100, .008, .5);
      ring(0, 230, .06, .5, 70, .0005);
      ring(.004, 64, .3, .75 + .2 * big, 38, .006);
      ring(.004, 97, .22, .3, 55, .008);
      grit(.004, 140, .24, .36 + .2 * big, .012, .6);
      grit(.008, 520, .12, .22, .006);
      grit(.012, 4200, .2, .3 + .14 * big, .004, .35);
      grit(.012, 8600, .26, .22 + .1 * big, .006, .4);
      for (let i = 0; i < 26 + 14 * big; i++) {
        const t = .012 + random() ** 1.4 * .28, hz = 2600 + random() * 7000;
        grit(t, hz, .006, .26 * (1 - t * 2.4), .0002);
        ring(t, hz * .58, .03 + random() * .05, .07 * (1 - t * 2));
      }
      ring(.02, 1870, .28, .05, 1840, .004);
      ring(.02, 3120, .26, .035, 3090, .004);
      break;
    }
    case 'meat':
      // A dead weight of wet flesh: a fat low slap with no ring in it, then a little squish.
      grit(0, 105, .2, .27, .004);
      ring(0, 68, .15, .44, 38, .005);
      grit(.003, 640, .055, .05 + .11 * force, .002, .6);
      grit(.05, 310, .2, .06, .035);
      for (let i = 0; i < 3; i++) { const hz = 170 + random() * 240; ring(.07 + random() * .15, hz, .035, .05, hz * 1.5); }
      break;
    case 'meatSlap':
      // A flap of it landing: lighter and flatter, all surface.
      grit(0, 540, .05, .15, .0015, .6);
      grit(0, 1700, .022, .05 * force, .0008);
      ring(0, 128, .06, .2, 84, .003);
      break;
    case 'squelch': {
      // Peeling away: a wet suck that opens up, bubbles letting go, the last of it popping free.
      grit(0, 360, .16, .1, .05, 1.4);
      grit(.05, 680, .14, .085, .04, 1.4);
      grit(.11, 1250, .1, .06, .03, 1.2);
      for (let i = 0; i < 3; i++) { const hz = 260 + random() * 320; ring(.1 + random() * .09, hz, .03, .1, hz * 2.2, .002); }
      ring(.205, 210, .05, .2, 540, .002);
      break;
    }
    case 'boneKnock':
      // Bare bone on plaster: a hard dull knock with a short hollow note under it.
      grit(0, 2300, .012, .13, .0003);
      ring(0, 930, .04, .2);
      ring(0, 395 + random() * 40, .1, .34, 372);
      ring(.001, 1180, .045, .1);
      grit(0, 240, .06, .1, .002);
      break;
    case 'stoneFall':
      grit(0, 430, .115, .18);
      ring(0, 262, .152, .21);
      ring(.007, 617, .085, .12);
      break;
    case 'gravel': {
      for (let i = 0; i < 2; i++) {
        const hz = 680 + random() ** 2 * 2950;
        const at = random() ** 2 * .043;
        const amp = .065 + random() * .092;
        for (let k = 0; k < 3; k++) {
          const t = at + k * (.082 - .013 * k) * (1800 / (hz + 850));
          grit(t, hz, .041, amp * .48 ** k, .0003);
          ring(t, hz * .63, .055, amp * .5 ** k);
        }
      }
      break;
    }
    case 'timber':
      // Muffled plank modes underneath a staggered train of ripping fibres.
      ring(0, 161, .143, .42);
      ring(0, 417, .092, .25);
      grit(0, 372, .139, .159);
      grit(.019, 245, .39, .09, .034);
      break;
    case 'tear':
      grit(0, 950, .186, .093);
      for (let i = 0; i < 14 * force; i++) {
        const t = .009 + random() ** 2 * (.09 + .13 * slide);
        const hz = 440 + random() * 810;
        grit(t, hz * 3, .039, .106, .0002);
        ring(t, hz, .066, .14, hz * .58);
      }
      break;
    case 'woodFall':
      grit(0, 690, .102, .106);
      ring(.005, 485, .068, .143, 720);
      break;
    case 'peel':
      grit(0, 1030, .122, .116);
      ring(.012, 110, .081, .27, 485);
      ring(.074, 263, .132, .21, 92);
      break;
    case 'drip':
      ring(0, 282, .074, .23, 813);
      grit(.003, 510, .085, .08);
      break;
    case 'water':
      grit(0, 265, .32, .19);
      grit(.007, 3400, .57, .082, .048);
      for (let i = 0; i < 26 * force; i++) {
        const hz = 432 + random() ** 2 * 2860;
        ring(.016 + random() ** 2 * .42, hz, .052, .04 + random() * .09, hz * 1.64);
      }
      break;
    case 'slime':
      grit(0, 460, .15, .167);
      ring(0, 154, .235, .42, 42);
      for (let i = 0; i < 6; i++) {
        const hz = 115 + random() * 160;
        ring(.04 + random() * .21, hz, .098, .19, hz * 3.8);
      }
      break;
    case 'honey':
      grit(.003, 267, .262, .11, .014);
      ring(.004, 117, .35, .39, 50, .012);
      ring(.157, 185, .254, .24, 68, .018);
      ring(.325, 246, .121, .149, 497);
      break;
    case 'lava':
      grit(0, 101, .68, .207);
      grit(.021, 3260, .65, .053, .075);
      for (let i = 0; i < 17 * force; i++) grit(random() * .5, 1300 + random() * 4000, .024, .135);
      break;
    case 'snow':
      grit(0, 180, .232, .119, .009);
      grit(.02, 4000, .37, .036, .042);
      for (let i = 0; i < 23; i++) grit(.004 + random() * .117, 890 + random() * 1750, .027, .04);
      break;
    case 'moss':
      grit(0, 145, .22, .123, .009);
      for (let i = 0; i < 9; i++) grit(random() * .206, 1800 + random() * 3900, .135, .041, .008);
      break;
    case 'mercury':
      ring(0, 221, .137, .41, 109);
      for (let i = 0; i < 7; i++) {
        const hz = 394 + i * i * 48;
        ring(.016 + i * .03, hz, .137, .2 / (1 + i * .42), hz * 1.6);
      }
      break;
    case 'prism':
      grit(0, 5420, .062, .088);
      for (const hz of [1218, 2227, 3640, 5223]) ring(0, hz, .72, 238 / hz);
      for (let i = 0; i < 8 * force; i++) ring(random() * .29, 3000 + random() * 3100, .114, .058);
      break;
    case 'opal':
      ring(0, 389, .32, .26);
      for (const hz of [776, 781, 1171]) ring(.012, hz, .61, .154, hz, .032);
      break;
    case 'kintsugi':
      grit(0, 1810, .059, .117);
      for (const hz of [571, 931, 1490, 2763]) ring(0, hz, .27, 154 / hz);
      ring(.072, 1877, .41, .082);
      break;
    case 'plasma':
      grit(0, 815, .154, .139);
      for (let i = 0; i < 12; i++) grit(random() ** 2 * .185, 4670, .013, .142, .00015);
      ring(.003, 673, .199, .241, 42);
      break;
    case 'galaxy':
      ring(0, 104, .86, .46, 33);
      grit(.017, 212, .75, .104, .068);
      for (let i = 0; i < 9; i++) ring(random() * .31, 1350 + random() * 1600, .26, .039, 430, .026);
      break;
    case 'aurora':
      grit(0, 1670, .69, .074, .081);
      for (const hz of [293, 440, 587, 887]) ring(.009, hz, .88, .168, hz * 1.18, .092);
      break;
    case 'soft':
      // Dense foam: a round, padded thump, the air squeezed out of it, and a rubbery spring back.
      grit(0, 190, .16, .15, .008);
      ring(.002, 118, .19, .34, 62, .01);
      grit(.012, 900, .11, .035 * force, .02);
      ring(.07, 150, .16, .13 * force, 235, .03);
      break;
    default:
      grit(0, 218, .138, .136, .007);
      ring(.003, 129, .159, .296, 66, .009);
  }
  for (let i = 0; i < out.length; i++) {
    const x = out[i];
    out[i] = .67 * force * x / (1 + Math.abs(x));
  }
}

export function impactFeedback(options: { sound: boolean; haptics: boolean }, root: HTMLElement, signal: AbortSignal) {
  let audio: AudioContext | undefined;
  let last = -Infinity;
  const playing = new Set<AudioBufferSourceNode>();
  const stop = () => {
    for (const voice of playing) voice.stop();
    playing.clear();
  };
  if (window.AudioContext) {
    const unlock = () => {
      if (!options.sound) return stop();
      try {
        audio ??= new AudioContext();
        if (audio.state !== 'running') void audio.resume().catch(() => {});
      } catch { /* Audio unavailable, keep the gesture usable. */ }
    };
    // iOS only unlocks audio on the end of a touch, so a drag on the room has to count too.
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'change']) root.addEventListener(type, unlock, { signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, { signal });
    signal.addEventListener('abort', () => { stop(); void audio?.close(); }, { once: true });
  }
  function impact(skin: string, hits: Hit[], time: number, calm: boolean, halfWidth: number) {
    if (!hits.length || time - last < .089 || (!audio && !options.haptics)) return;
    const hit = hits.reduce((a, b) => a.speed > b.speed ? a : b);
    if (hit.speed < .68) return;
    last = time;
    const force = Math.min(1, hit.speed / 5.4);
    if (options.haptics && !calm && navigator.userActivation?.hasBeenActive && force > .23) {
      const pattern = pulse[skin] ?? pulse.soft;
      navigator.vibrate?.(pattern.map((v, i) => i % 2 ? v : Math.max(7, Math.round(v * force))));
    }
    play(skin,hit.point.x / halfWidth,force,Math.min(1,hit.tangent.length()/4),.9);
  }
  const recent = new Map<MaterialCue,number>();
  function cue(event: MaterialCue, pan: number, force: number, calm: boolean) {
    const now = performance.now();
    if (now - (recent.get(event) ?? -Infinity) < (event==='gravel' || event==='ratThump' || event==='clack' || event==='marbleBounce' || event==='crtClunk' ? 58 : event==='squeak' || event==='sucker' ? 70 : 100) && event!=='buzz') return;
    recent.set(event,now);
    if (!calm && options.haptics && (event==='tear' || event==='peel') && navigator.userActivation?.hasBeenActive) {
      navigator.vibrate?.(event==='tear' ? [11,18,9] : 10);
    }
    play(event,pan,force,0,.31);
  }
  function play(skin:string,x:number,force:number,slide:number,duration:number) {
    if (!options.sound || audio?.state !== 'running' || document.hidden || playing.size>=18) return;
    const buffer = audio.createBuffer(1, Math.ceil(duration * RATE), RATE);
    synth(buffer.getChannelData(0), skin, force, slide);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    if (audio.createStereoPanner) {
      const pan = audio.createStereoPanner();
      pan.pan.value = .62 * Math.min(1,Math.max(-1,x));
      source.connect(pan).connect(audio.destination);
    } else source.connect(audio.destination);
    source.onended = () => playing.delete(source);
    playing.add(source);
    source.start();
  }
  return { impact, cue, stop };
}
