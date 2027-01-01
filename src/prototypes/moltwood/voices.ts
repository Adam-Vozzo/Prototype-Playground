import type { Species } from './bestiary.ts';
import { COUNTER_TIME } from './guardians.ts';
import { SAW_GOLD } from './sawfish.ts';
import { clamp, sq } from './world.ts';
import type { Point } from './world.ts';
import type { Game } from './game.ts';

type Tone = (start: number, end: number, span: number, gain: number, at?: number, type?: OscillatorType) => void;
type Air = (start: number, end: number, span: number, gain: number, at?: number) => void;

/** The same rising attack cue starts every warning. A quick second gesture
 * gives away the animal winding up, even on the other side of a canopy. */
export function windup(kind:Species|undefined,tone:Tone,air:Air,at:number) {
  tone(337,503,.153,.253,at,'triangle');
  if(kind==='fox') {
    air(1180,2870,.148,.205,at);
    tone(833,1580,.112,.116,at+.012);
    tone(1510,651,.094,.093,at+.054);
  } else if(kind==='newt') {
    air(830,1780,.19,.214,at);
    tone(573,1290,.084,.152,at+.019);
    tone(404,821,.089,.115,at+.082);
  } else if(kind==='mole') {
    air(320,1510,.205,.325,at);
    tone(208,67,.17,.229,at+.009,'triangle');
    air(1920,429,.098,.196,at+.063);
  } else if(kind==='bat') {
    air(1910,3970,.14,.152,at);
    tone(1341,3030,.103,.089,at+.011);
    tone(2289,1675,.095,.086,at+.092);
  } else if(kind==='saw') {
    air(331,1560,.36,.24,at);
    tone(250,460,.24,.18,at+.013,'triangle');
    for(let i=0;i<4;i++){
      air(2450+i*270,1650,.068,.182,at+.031+i*.039);
      tone(920+i*110,595,.075,.084,at+.038+i*.039,'triangle');
    }
  } else if(kind==='heron') {
    air(3320,1182,.143,.17,at);
    tone(777,383,.178,.142,at+.016,'triangle');
    tone(1090,491,.131,.096,at+.058);
  } else if(kind==='spitter') {
    air(1010,2280,.17,.203,at);
    for(let i=0;i<3;i++)tone(1271+i*160,635,.06,.108,at+.019+i*.042);
  } else {
    tone(802,1180,.132,.072,at+.013);
    air(1040,2630,.17,.204,at);
  }
}

/** Calls are short anatomical gestures. Low voices have upper partials for phone speakers. */
export function call(kind: Species, tone: Tone, air: Air) {
  if (kind === 'boar') {
    // Breathing in, two uneven snorts and a full descending bellow.
    air(560, 1290, .27, .32);
    for (let i = 0; i < 12; i++) {
      const t = .14 + i * .049 + (i > 4 ? .075 : 0);
      const gain = i > 4 ? .35 : .25;
      air(217 + (i % 6) * 22, 640, .13, gain, t);
      tone(138 - i * 3, 82, .155, gain * .55, t, 'triangle');
    }
    tone(215, 72, .66, .24, .29, 'triangle');
    tone(108, 37, .58, .28, .32);
    air(1350, 213, .58, .31, .48);
  } else if (kind === 'owl') {
    for (const [t, len, bend] of [[0, .27, 315], [.24, .67, 270]]) {
      air(1910, 405, len * .9, .18, t);
      tone(bend, bend + 90, .125, .16, t);
      tone(bend + 84, bend - 24, len, .24, t + .044);
      tone(bend * 2 + 164, bend * 2 - 46, len, .078, t + .049);
    }
    air(490, 1970, .77, .26, .34);
  } else if (kind === 'toad') {
    // A swelling throat, broken into throaty pulses.
    for (let i = 0; i < 11; i++) {
      const f = 133 + Math.sin(i / 10 * Math.PI) * 92;
      const t = i * .065;
      tone(f, f * .64, .119, .19, t, 'triangle');
      tone(f * 2.48, f * 2.12, .14, .091, t, 'sine');
      air(f * 4, f * 2, .13, .27, t);
    }
    tone(144, 58, .72, .23, .11);
  } else if (kind === 'stag') {
    // A cold breath rises into a bugle. Brittle ticks mimic colliding antlers.
    air(240, 2540, .45, .24);
    for (let i = 0; i < 7; i++) {
      const f = 124 + 348 * Math.sin(.36 * i);
      const t = .16 + i * .076;
      tone(f * .88, f, .16, .14, t, 'triangle');
      tone(f * 1.86, f * 2, .15, .064, t);
    }
    tone(398, 116, .55, .20, .68, 'triangle');
    tone(802, 285, .49, .093, .67);
    air(1755, 438, .67, .18, .72);
    for (const t of [.07, .11, .85, .93, 1.04]) {
      tone(2420 - t * 260, 590, .05, .084, t);
      air(5260, 1800, .076, .18, t);
    }
  } else if (kind === 'peep') {
    tone(2050, 3450, .084, .062);
    tone(3280, 2010, .112, .05, .07);
    tone(2080, 2870, .11, .043, .22);
    air(3240, 1850, .33, .053);
  } else if (kind === 'hare') {
    air(1550, 2400, .07, .09);
    tone(850, 1060, .075, .06);
    tone(1210, 670, .144, .062, .047);
  } else if (kind === 'ray') {
    tone(1340, 610, .31, .064);
    tone(880, 1370, .23, .051, .04);
    air(2750, 415, .37, .074);
  } else if (kind === 'bat') {
    for (let i = 0; i < 3; i++) {
      tone(4260, 1850 + i * 270, .075, .043, i * .062);
      air(5410, 1510, .08, .06, i * .062);
    }
  } else if (kind==='heron') {
    air(871,415,.28,.18);
    tone(427,213,.29,.123,.01,'triangle');
    tone(769,410,.19,.061,.064,'triangle');
    for(let i=0;i<4;i++)air(1770,621,.088,.13,.043*i+.05);
  } else if (kind === 'fox') {
    air(1180, 680, .24, .11);
    tone(372, 755, .14, .086, 0, 'triangle');
    tone(750, 340, .19, .071, .071);
  } else if (kind === 'mole') {
    for (let i = 0; i < 3; i++) {
      air(1250, 435, .1, .137, i * .1);
      tone(262, 91, .105, .09, i * .1, 'triangle');
    }
  } else {
    air(1610, 461, .23, .088);
    tone(266, 475, .13, .05, .05);
  }
}

/** One spatial breath sits under the nearest locked attack. It fades the moment the
 * attacker is stunned or the forecast expires, rather than playing a detached sample. */
export class Breath {
  filter: BiquadFilterNode;
  gain: GainNode;
  pan: StereoPannerNode;
  next = 0;
  root: Point | null = null;
  gold = false;
  constructor(ctx: AudioContext, noise: AudioBuffer, out: AudioNode) {
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'bandpass'; this.filter.Q.value = 2.6;
    this.gain = ctx.createGain(); this.gain.gain.value = 0;
    this.pan = ctx.createStereoPanner();
    const source = ctx.createBufferSource();
    source.buffer = noise; source.loop = true; source.playbackRate.value = .89;
    source.connect(this.filter).connect(this.gain).connect(this.pan).connect(out);
    source.start();
  }
  quiet(t: number) {
    this.gain.gain.setTargetAtTime(0, t, .018);
    this.root = null;
    this.gold = false;
  }
  sample(game: Game, t: number): Point | null {
    if (t < this.next) return null;
    this.next = t + .024;
    const h = game.hero;
    let target: Point | null = null, left = 0, span = 0, d = 160 ** 2;
    for (const b of game.beasts) {
      if (b.mode !== 'warn') continue;
      const dist = sq(b, h);
      if (dist >= d) continue;
      target = b; d = dist; left = b.timer; span = b.windup;
    }
    const saw=game.tide?.saw;
    if(saw?.mode==='warn'&&sq(saw,h)<d){
      target=saw;d=sq(saw,h);left=saw.timer;span=saw.span;
    }
    for (const p of game.encounter.strikes) {
      const dist = sq(p, h);
      if (dist >= d || dist > (p.radius + 29) ** 2) continue;
      target = p; d = dist; left = p.timer; span = p.delay;
    }
    if (!target) {
      if (this.root) this.quiet(t);
      return null;
    }
    const fraction = clamp(1 - left / span);
    const gain = (.052 + fraction * .22) * (1 - Math.sqrt(d) / 196);
    this.gain.gain.setTargetAtTime(gain, t, .026);
    this.filter.frequency.setTargetAtTime(680 + 2410 * fraction * fraction, t, .017);
    this.pan.pan.setTargetAtTime(clamp((target.x - h.x) / 127, -.86, .86), t, .031);
    const wasGold = this.gold && this.root === target;
    this.root = target;
    this.gold = left <= (target===saw?SAW_GOLD:COUNTER_TIME);
    return !wasGold && this.gold ? target : null;
  }
}

/** Each coat keeps its register after the call becomes a waking chatter.
 * The questioning breath bends upward for a lamp to the north, down for south. */
export function kitVoice(coat:number, rise:number, awake:boolean, gold:boolean, tone:Tone, air:Air) {
  const pitch=[.81,1.17,1][coat] ?? 1;
  const gap=[.184,.132,.159][coat] ?? .159;
  if(!awake) {
    const reach=clamp(rise,-1,1);
    air(870,1600,.15,.08);
    tone((814-130*reach)*pitch,(856+308*reach)*pitch,.153,.127,.015);
    tone((1000+70*reach)*pitch,(715+190*reach)*pitch,.23,.119,gap+.02);
    tone(1990*pitch,(1430+320*reach)*pitch,.18,.035,gap+.035);
    return;
  }
  // Wood catches first. The answering voice waits for the kit to stand.
  air(340,1480,.53,.45);
  tone(158,336,.43,.17,0,'triangle');
  tone(1257,1220,.59,.15,.14);
  tone(2184,2129,.42,.06,.145);
  for(let i=0;i<4;i++) {
    const delay=.32+i*gap*.395;
    tone((974+i*34)*pitch,(710+i*55)*pitch,.124,.117,delay);
    air(1400,2020,.11,.13,delay);
  }
  if(gold) {
    air(520,2600,.44,.16,.46);
    tone(550,549,.91,.056,.55,'triangle');
    tone(1661,1654,.86,.044,.59);
    tone(2368,2360,.71,.021,.66);
  }
}


/** A breathy pair of falling cries turns upward when Rye catches the animal.
 * The lower rasp, glassy whistle and trilling peep identify each passenger. */
export function distress(kind:Species|undefined,safe:boolean,tone:Tone,air:Air) {
  const pitch=kind==='peep'?1660:kind==='ray'?957:727;
  const lead=safe?.092:0;
  air(pitch*.8,pitch*1.65,.173,.185,lead);
  for(const t of [0,.112]){
    const a=pitch*(t?(safe?1.27:.86):1);
    tone(a*.77,a*1.12,.076,.157,lead+t,kind==='hare'?'triangle':'sine');
    tone(a*1.08,a*(safe?1.35:.51),safe?.157:.18,.146,lead+t+.018);
    if(kind==='ray')tone(a*2.11,a*1.14,.17,.056,lead+t+.025);
    if(kind==='peep')tone(a*1.4,a*1.93,.088,.062,lead+t+.061);
    if(kind==='hare')air(915,2513,.098,.146,lead+t+.05);
  }
}

