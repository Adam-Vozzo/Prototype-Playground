import { createAudio, noiseBuffer } from '../../lib/audio';
import track from './underleaf.mp3?url';
import chaseTrack from './bracken.mp3?url';
import wildTrack from './wild-pursuit.mp3?url';
import { clamp, sq, wet } from './world.ts';
import { Breath, call, distress, kitVoice, windup } from './voices.ts';
import { BattleBalance, clusterGain, interval, layer, WarningQueue } from './mix.ts';
import { weather } from './migration.ts';
import type { Species } from './bestiary.ts';
import type { Point } from './world.ts';
import type { Cue, Effect, Game } from './game.ts';

export interface Levels { music: number; effects: number }
interface AudioGraph {
  ctx: AudioContext;
  main: GainNode;
  effects: GainNode;
  signals: GainNode;
  contacts: GainNode;
  details: GainNode;
  music: GainNode;
  noise: AudioBuffer;
  song: HTMLAudioElement;
  hunt: HTMLAudioElement;
  wild: HTMLAudioElement;
  dayGain: GainNode;
  huntGain: GainNode;
  wildGain: GainNode;
  air: GainNode;
  brook: GainNode;
  breeze: BiquadFilterNode;
  filter: BiquadFilterNode;
  breath: Breath;
  brookPan: StereoPannerNode;
}

/** Tiny procedural animal, impact and material sounds. The score has its own bus. */
export class Sound {
  graph?: AudioGraph;
  signal: AbortSignal;
  levels: Levels;
  limits = new Map<Cue, number>();
  private balance=new BattleBalance();
  private warnings=new WarningQueue();
  paused = false;
  lastBite = -1;
  bites = 0;
  nextAmbience = 0;
  nextCall = 0;
  private nextInsect = 0;
  private warmth = -1;
  lastCaller?: Species;
  pauseTimer = 0;
  private score: 'song' | 'hunt' | 'wild' = 'song';
  private wanted: 'song' | 'hunt' | 'wild' = 'song';
  private retireAt = 0;
  private retryAt = 0;
  constructor(signal: AbortSignal, levels: Levels) {
    this.signal = signal;
    this.levels = levels;
  }
  unlock() {
    if (this.signal.aborted) return;
    if (this.graph) {
      if (this.graph.ctx.state === 'suspended') void this.graph.ctx.resume().catch(() => {});
      this.play();
      return;
    }
    try {
      const ctx = createAudio(this.signal);
      const main = ctx.createGain(), effects = ctx.createGain(), music = ctx.createGain();
      main.gain.value = .85; music.gain.value = this.levels.music * .65; effects.gain.value = this.levels.effects * .79;
      const guard = ctx.createDynamicsCompressor();
      guard.threshold.value = -10; guard.knee.value = 8; guard.ratio.value = 5;
      guard.attack.value = .003; guard.release.value = .11;
      const signals=ctx.createGain(),contacts=ctx.createGain(),details=ctx.createGain();
      signals.connect(effects);contacts.connect(effects);details.connect(effects);
      effects.connect(main); music.connect(main); main.connect(guard); guard.connect(ctx.destination);
      const song = new Audio(track), hunt = new Audio(), wild = new Audio();
      hunt.preload = wild.preload = 'none';
      hunt.src = chaseTrack; wild.src = wildTrack;
      song.loop = hunt.loop = wild.loop = true;
      const dayGain = ctx.createGain(), huntGain = ctx.createGain(), wildGain = ctx.createGain();
      huntGain.gain.value = wildGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 18000;
      ctx.createMediaElementSource(song).connect(dayGain).connect(filter);
      ctx.createMediaElementSource(hunt).connect(huntGain).connect(filter);
      ctx.createMediaElementSource(wild).connect(wildGain).connect(filter);
      filter.connect(music);
      const noise = noiseBuffer(ctx, 3);
      const breeze = ctx.createBiquadFilter(), river = ctx.createBiquadFilter();
      breeze.type = 'lowpass'; breeze.frequency.value = 570; breeze.Q.value = .12;
      river.type = 'bandpass'; river.frequency.value = 1440; river.Q.value = 1.15;
      const brookPan = ctx.createStereoPanner();
      const air = ctx.createGain(), brook = ctx.createGain();
      air.gain.value = 0; brook.gain.value = 0;
      const wind = ctx.createBufferSource(), water = ctx.createBufferSource();
      wind.buffer = water.buffer = noise; wind.loop = water.loop = true;
      wind.playbackRate.value = .72; water.playbackRate.value = 1.02;
      wind.connect(breeze).connect(air).connect(effects);
      water.connect(river).connect(brook).connect(brookPan).connect(effects);
      wind.start(); water.start();
      const breath = new Breath(ctx, noise, signals);
      this.graph = { ctx, main, effects, signals, contacts, details, music, noise, song, hunt, wild, dayGain, huntGain, wildGain, air, brook, breeze, filter, breath, brookPan };
      this.signal.addEventListener('abort', () => {
        clearTimeout(this.pauseTimer);
        for (const reel of [song, hunt, wild]) {
          reel.pause(); reel.removeAttribute('src'); reel.load();
        }
      }, { once: true });
      this.mix();
      this.play();
    } catch {
      // The forest remains playable when audio output is unavailable.
    }
  }
  play() {
    const a = this.graph;
    if (!a || this.paused || this.levels.music === 0) return;
    if (a[this.score].paused) void a[this.score].play().catch(() => {});
    if (this.wanted !== this.score && a[this.wanted].paused) {
      // A fresh gesture may unblock playback on a mobile browser.
      this.retryAt = a.ctx.currentTime + 2;
      void a[this.wanted].play().catch(() => {});
    }
  }
  private scoreFor(g: Game, a: AudioGraph) {
    const t = a.ctx.currentTime;
    const target = g.phase === 'molt' ? this.wanted :
      g.phase !== 'roam' ? 'song' : g.boss || g.timer <= 7 ? 'hunt' : g.winter || g.day === 1 ? 'wild' : 'song';
    if (target !== this.wanted) {
      this.wanted = target; this.retryAt = 0;
      // The opening drum figure is a warning. A different daytime cue can
      // resume mid-phrase, but each night begins seven seconds before a fight.
      if (target === 'hunt' && a.hunt.paused) a.hunt.currentTime = 0;
      if (this.score === target) this.retireAt = t + 2;
    }
    if (this.score !== target && this.levels.music > 0) {
      const next = a[target];
      if (next.paused && t >= this.retryAt) this.play();
      // Never fade the current track into silence while a browser is still
      // decoding a new one or waiting for permission to play it.
      if (!next.paused && next.readyState >= 2) {
        const chase = target === 'hunt';
        const time = chase ? 1.15 : 2.1;
        for (const [reel, node] of [[a.song, a.dayGain], [a.hunt, a.huntGain], [a.wild, a.wildGain]] as const) {
          const gain = node.gain;
          const current = gain.value;
          gain.cancelScheduledValues(t);
          gain.setValueAtTime(current, t);
          // Leave a short dip between different tempos for the forest sounds.
          gain.linearRampToValueAtTime(next === reel ? .35 : current * .22, t + time * .46);
          gain.linearRampToValueAtTime(next === reel ? 1 : 0, t + time);
        }
        this.score = target;
        this.retireAt = t + time + .12;
      }
    }
    if (this.retireAt && t >= this.retireAt) {
      this.retireAt = 0;
      for (const reel of [a.song, a.hunt, a.wild]) {
        if (reel !== a[this.score] && reel !== a[this.wanted]) reel.pause();
      }
    }
  }
  private clarity() {
    return this.warmth<0 ? 18000 : [3200,4600,6800,13300,18000][this.warmth];
  }
  mix(paused = this.paused, soft = false) {
    this.paused = paused;
    const a = this.graph;
    if (!a) return;
    const t = a.ctx.currentTime;
    a.filter.frequency.setTargetAtTime(soft ? 1430 : this.clarity(), t, .11);
    a.music.gain.setTargetAtTime(this.levels.music * (soft ? .48 : .65), t, .11);
    a.effects.gain.setTargetAtTime(this.levels.effects * .79, t, .025);
    a.main.gain.setTargetAtTime(paused ? 0 : .85, t, .026);
    if (paused || soft || this.levels.effects === 0) a.breath.quiet(t);
    clearTimeout(this.pauseTimer);
    if (paused || this.levels.music === 0) this.pauseTimer = window.setTimeout(() => {
      a.song.pause(); a.wild.pause(); a.hunt.pause();
    }, 155);
    else this.play();
  }
  ambience(g: Game) {
    const a = this.graph;
    if (!a || this.paused) return;
    this.scoreFor(g, a);
    if (g.phase !== 'roam') return;
    const warmth=g.lantern && !g.boss && g.timer>7 ?
      g.lantern.kits.some(k=>k.lit && sq(k,g.hero)<110**2) ? 4 : g.lantern.sparks : -1;
    if (this.warmth!==warmth) {
      this.warmth=warmth;
      a.filter.frequency.setTargetAtTime(this.clarity(),a.ctx.currentTime,.26);
    }
    if (this.levels.effects === 0) return;
    const t = a.ctx.currentTime;
    this.balance.apply(t,a.details.gain);
    const ripe = a.breath.sample(g, t);
    if (ripe) this.emit({ x: ripe.x, y: ripe.y, cue: 'ready', value: 1, tint: '' }, g.hero);
    if (t < this.nextAmbience) return;
    this.nextAmbience = t + .16;
    const season = weather(g);
    const gust = season === 'snow' ? .54 + .38 * Math.sin(g.time * .81) : season === 'wind' ? .66 + .21 * Math.sin(g.time * 1.15) : 0;
    a.air.gain.setTargetAtTime(.085 + .022 * Math.sin(g.time * .74) + gust * .09, t, .25);
    a.breeze.frequency.setTargetAtTime(440 + 190 * Math.sin(g.time * .93) + 280 * gust, t, .21);
    const h = g.hero;
    const west = wet(g.land, h.x - 55, h.y), east = wet(g.land, h.x + 55, h.y);
    const bank = west || east || wet(g.land, h.x, h.y - 55) || wet(g.land, h.x, h.y + 55);
    const crest=g.tide?.direction&&!g.winter?g.tide.rows[h.y>>2]*4-h.x:Infinity;
    const surge=clamp(1-Math.abs(crest)/270);
    const surf=g.tide?.stage==='high' ? .009 : 0;
    a.brook.gain.setTargetAtTime(g.winter ? 0 : (h.swimming ? .029 : bank ? .012 : 0)
      + (season === 'rain' ? .015 : 0) + surf + surge*(g.boss?.025:.057), t, .24);
    a.brookPan.pan.setTargetAtTime(surge>0?clamp(crest/192,-.85,.85):(Number(east)-Number(west))*.59,t,.19);
    if(g.lantern && !g.boss && t>=this.nextInsect && !g.lantern.kits.some(k=>k.chirp>0||k.joy>0)) {
      this.nextInsect=t+1.1+Math.random()*3.1;
      const side=Math.random()>.5?1:-1;
      this.emit({x:h.x+side*(76+Math.random()*70),y:h.y-21,cue:'cricket',value:1,tint:''},h);
    }
    if (t >= this.nextCall && !g.boss) {
      this.nextCall = t + 1.9 + Math.random() * 3.9;
      const locals = g.beasts.filter(b => b.kind !== this.lastCaller && b.mode !== 'warn' && sq(h, b) < 166 ** 2);
      const animal = locals[Math.floor(Math.random() * locals.length)];
      if (g.flight && !g.flight.joined && sq(h, g.flight.bird) < 241 ** 2) {
        this.emit({ x: g.flight.bird.x, y: g.flight.bird.y, cue: 'call', actor: 'peep', value: 1, tint: '' }, h);
      } else if (animal) {
        this.lastCaller = animal.kind;
        this.emit({ x: animal.x, y: animal.y, cue: 'call', actor: animal.kind, value: 1, tint: '' }, h);
      }
    }
  }
  emit(e: Effect, listener: Point) {
    const a = this.graph;
    if (!a || this.paused || this.levels.effects === 0) return;
    const d = Math.hypot(e.x - listener.x, e.y - listener.y);
    const bus=layer(e.cue);
    const essential=bus==='signals';
    const volume = e.cue==='kit' ? .38+.59*clamp(1-d/630)
      : clamp(1 - d / (essential ? 565 : 265), e.cue === 'boss' ? .85 : 0, 1);
    if (volume < .05) return;
    const ctx = a.ctx, t = ctx.currentTime;
    const gap=interval(e.cue);
    const elapsed = t - (this.limits.get(e.cue) ?? -1);
    const accent=e.cue==='warning'?this.warnings.admit(t,e):0;
    if (accent<0 || (e.cue!=='warning' && elapsed<gap)) return;
    this.limits.set(e.cue, t);
    this.balance.hear(e.cue,t,volume);
    this.balance.apply(t,a.details.gain);
    const cluster=clusterGain(e.cue,elapsed,e.value)*(accent===1?.88:accent===2?.72:1);
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = clamp((e.x - listener.x) / 220, -.88, .88);
    stereo.connect(a[bus]);
    const jitter = accent===1 ? 1.19 : accent===2 ? .86 : essential ? 1 : .95 + Math.random() * .1;
    const envelope = (delay: number, duration: number, gain: number) => {
      const node = ctx.createGain();
      node.gain.setValueAtTime(.0001, t + delay);
      node.gain.linearRampToValueAtTime(volume * gain * cluster * (.92 + Math.random() * .08), t + delay + .004);
      node.gain.exponentialRampToValueAtTime(.0001, t + delay + duration);
      node.connect(stereo);
      return node;
    };
    const tone = (hz: number, end: number, length: number, vol: number, delay = 0, type: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(hz * jitter, t + delay);
      osc.frequency.exponentialRampToValueAtTime(end * jitter, t + delay + length);
      osc.connect(envelope(delay, length, vol));
      osc.start(t + delay);
      osc.stop(t + delay + length + .01);
    };
    const rustle = (hz: number, end: number, length: number, vol: number, delay = 0) => {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      src.buffer = a.noise;
      filter.type = 'bandpass'; filter.Q.value = 1.1;
      filter.frequency.setValueAtTime(hz * jitter, t + delay);
      filter.frequency.exponentialRampToValueAtTime(end * jitter, t + delay + length);
      src.connect(filter); filter.connect(envelope(delay, length, vol));
      src.start(t + delay, Math.random() * .5, length);
    };
    switch (e.cue) {
      case 'bite': {
        // Flesh breaks, a little air escapes, then the throat closes.
        this.bites = t - this.lastBite > .95 ? 1 : this.bites + 1;
        this.lastBite = t;
        const q = 1 + Math.min(7, this.bites - 1) * .045;
        const crack = 1480 + Math.random() * 1550;
        rustle(crack, 1120, .059, .22);
        rustle(4300, 2250, .038, .11, .03);
        tone((this.bites % 2 ? 363 : 463) * q, 740 * q, .079, .095, .014);
        tone(325 * q, 167 * q, .069, .086, .047);
        if (e.value > 1) tone(717 * q, 1190 * q, .13, .118, .068);
        break;
      }
      case 'heal': case 'shield':
        tone(720, 1380, .18, .12); tone(1430, 1660, .32, .095, .11);
        break;
      case 'hook':
        tone(1030,512,.089,.129,0,'triangle');
        tone(738,648,.167,.08,.032);
        rustle(2100,1340,.065,.12);
        break;
      case 'tear':
        rustle(3100,620,.115,.34);
        tone(860,278,.13,.173,0,'triangle');
        tone(445,188,.19,.106,.031);
        break;
      case 'catch': {
        const pitch=e.value>1?1.28:1;
        tone(857*pitch,992*pitch,.185,.134);
        tone(1731*pitch,1704*pitch,.227,.065,.017);
        rustle(2810,1770,.058,.13);
        break;
      }
      case 'sniff':
        for(const delay of [0,.147]) {
          rustle(640,2460,.113,.285,delay);
          tone(425,629,.097,.117,delay+.03);
        }
        break;
      case 'dig':
        tone(162,65,.157,.20,0,'triangle');
        rustle(1150,350,.188,.45);
        for(let i=0;i<3;i++) {
          rustle(616+i*435,287,.08,.19,.046+i*.04);
          tone(364+i*111,603+i*178,.122,.088,.084+i*.057);
        }
        break;
      case 'primed':
        tone(740,751,.12,.119,0,'triangle');
        tone(982,983,.141,.135,.066);
        break;
      case 'spring':
        tone(236,674,.129,.161,0,'triangle');
        tone(640,441,.106,.099,.092);
        rustle(570,2640,.215,.202);
        break;
      case 'shake':
        // A loose fork cracks, then the thinner twigs rattle in its wake.
        tone(242,107,.095,.135,0,'triangle');
        rustle(1810,720,.16,.3);
        rustle(2740,1190,.152,.23,.068);
        rustle(1920,670,.134,.17,.145);
        break;
      case 'drop':
        tone(456,279,.082,.105);
        tone(351,202,.065,.066,.064);
        rustle(930,340,.076,.11);
        break;
      case 'step':
        rustle(1100 + Math.random() * 650, 440, .09, .068 * e.value);
        if (e.value > 1) tone(145, 74, .105, .19);
        break;
      case 'swim':
        rustle(1120, 2930, .21, .18 * e.value);
        rustle(2580, 950, .12, .075 * e.value, .056);
        if (e.value > .6 || Math.random() < .2) {
          tone(420, 640, .07, .052 * e.value);
          tone(740 + Math.random() * 310, 1340, .08, .039 * e.value, .05);
        }
        break;
      case 'flood':
      case 'ebb': {
        const flood=e.cue==='flood',side=flood?-1:1;
        stereo.pan.setValueAtTime(side*.72,t);
        stereo.pan.linearRampToValueAtTime(side*.19,t+.75);
        rustle(flood?274:1530,flood?1610:265,.77,.26);
        rustle(flood?1221:3077,flood?3475:697,.6,.154,.15);
        rustle(244,116,.61,.195,.21);
        break;
      }
      case 'pearl': {
        // Brittle hinge, soft drop and a suspended ring. A returning tide
        // can refill the string without cracking a second shell.
        if(e.value) {
          rustle(2500,550,.074,.32);
          tone(1076,456,.08,.144,0,'triangle');
          tone(460,302,.115,.129,.035);
        }
        const hz=783+e.value*112;
        tone(364,hz,.18,.14,.086);
        tone(hz,hz-.9,.62,.166,.153);
        tone(hz*2.38,hz*2.29,.39,.071,.162);
        tone(1639,1635,.395,.068,.226);
        break;
      }
      case 'cry': case 'rescue':
        distress(e.actor,e.cue==='rescue',tone,rustle);
        break;
      case 'answer':
        if(e.actor==='peep'){
          rustle(620,3479,.21,.278);
          rustle(3321,1478,.211,.206,.101);
          tone(1060,2170,.184,.144,.132);
        }else if(e.actor==='hare'){
          for(let k=0;k<3;k++){
            rustle(350,1931,.132,.211,k*.063);
            tone(389+k*77,132,.081,.193,k*.063,'triangle');
          }
        }else{
          tone(285,544,.19,.19);
          tone(661,666,.42,.122,.091);
          tone(996,991,.39,.084,.142);
        }
        break;
      case 'sawcut': {
        const dir=e.x<listener.x?1:-1;
        stereo.pan.setValueAtTime(stereo.pan.value,t);
        stereo.pan.linearRampToValueAtTime(dir*.35,t+.34);
        rustle(460,1220,.45,.31);
        rustle(2050,3723,.244,.23,.057);
        for(let i=0;i<5;i++)tone(480-i*34,145,.07,.094,.032*i,'triangle');
        break;
      }
      case 'fountain': {
        // Most contacts have a short attack and an exponential decay. The
        // sheet of foam rises after the hit and folds back behind the bubbles.
        const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),foam=ctx.createGain();
        source.buffer=a.noise;
        filter.type='bandpass';filter.Q.value=.72;
        const pitch=filter.frequency,gain=foam.gain,level=volume*cluster;
        pitch.setValueAtTime(426,t+.042);
        pitch.exponentialRampToValueAtTime(2575,t+.18);
        pitch.exponentialRampToValueAtTime(715,t+.52);
        gain.setValueAtTime(0,t+.042);
        gain.linearRampToValueAtTime(.267*level,t+.106);
        gain.linearRampToValueAtTime(.196*level,t+.189);
        gain.exponentialRampToValueAtTime(.0001,t+.542);
        source.connect(filter).connect(foam).connect(stereo);
        source.start(t+.042,Math.random()*.39,.514);
        tone(110,420,.214,.241,.05);
        tone(623,1112,.29,.103,.072);
        rustle(391,3411,.39,.33,.071);
        rustle(3880,790,.46,.26,.221);
        for(let i=0;i<4;i++){
          const f=426+i*108;
          tone(f,f*1.92,.112,.16/(1+.13*i),.226+i*.056);
        }
        break;
      }
      case 'salvo':
        rustle(774,3350,.34,.31);
        tone(416,160,.15,.183);
        for(let i=0;i<e.value;i++)tone(794+i*78,1622+i*108,.123,.102/(1+i*.22),i*.039+.02);
        break;
      case 'clack':
        // The bill closes at the splash, away from the stationary bird.
        rustle(4850,1530,.088,.29);
        tone(1242,514,.068,.158,0,'triangle');
        tone(629,272,.084,.187,.026,'triangle');
        rustle(785,412,.17,.167,.041);
        break;
      case 'dash': case 'swish':
        if(e.actor==='heron'){
          rustle(553,3200,.183,.28);
          tone(1377,439,.15,.089,.005);
          break;
        }
        rustle(980, 3800, .19, .39); rustle(370, 110, .24, .31);
        tone(260, 84, .13, .13, .016, 'triangle');
        break;
      case 'smack':
        tone(206, 55, .128, .33); tone(405, 109, .061, .138, .002, 'triangle');
        tone(892,388,.045,.073,.005,'triangle');
        rustle(2340, 320, .124, .39); break;
      case 'snap':
        tone(167, 730, .072, .09); rustle(3560, 1200, .115, .28); break;
      case 'cricket': {
        const f=3260+Math.random()*480;
        for(let n=0;n<4;n++) {
          const offset=n*.038;
          tone(f,f+105,.039,.032,offset);
          rustle(4500,3230,.039,.078,offset+.004);
        }
        break;
      }
      case 'spark':
        tone(486+e.value*93,1230,.116,.073,.035);
        break;
      case 'charge':
        tone(378,1120,.24,.123,.03);rustle(1140,2620,.26,.12);
        tone(1680,1660,.38,.058,.106);
        break;
      case 'gild':
        tone(214,790,.30,.146,0,'triangle');
        rustle(490,2770,.27,.21);
        tone(1298,1273,.62,.1,.10);
        tone(1940,1987,.48,.057,.13);
        break;
      case 'share':
        tone(415,751,.16,.11);
        tone(996,1326,.23,.081,.093);
        rustle(1180,2620,.18,.098);
        break;
      case 'change':
        // An old husk splits open. Give the first new movement some room.
        rustle(360,2700,.49,.39);
        tone(173,496,.29,.15,.04,'triangle');
        tone(1873,1640,.65,.08,.23);
        tone(1256,1393,.57,.08,.27);
        break;
      case 'ignite':
        rustle(2090,380,.28,.54);
        tone(135,52,.25,.22,0,'triangle');
        for(let i=0;i<5;i++)rustle(1910+i*163,670,.095,.21,.07+i*.04);
        break;
      case 'wing':
        rustle(820,2350,.145,.20);
        rustle(1240,3550,.12,.146,.105);
        tone(1880,2920,.095,.107);
        tone(2720,1780,.159,.111,.104);
        tone(2160,1920,.077,.061,.246);
        break;
      case 'surf':
        rustle(422,2281,.49,.33);
        tone(729,1634,.23,.105,.02);
        tone(1715,1520,.31,.058,.12);
        break;
      case 'root':
        rustle(450,986,.12,.12);
        tone(172,234,.14,.1,.01,'triangle');
        break;
      case 'brace':
        tone(183,88,.24,.24,0,'triangle');
        rustle(220,1220,.16,.52);
        tone(388,375,.24,.116,.064);
        break;
      case 'scatter':
        rustle(1323,2874,.16,.26);
        for(let i=0;i<4;i++)tone(1166+i*43,843,.11,.085,.015*i);
        break;
      case 'kit':
      case 'tend':
        kitVoice(e.resident?.coat ?? 2,(listener.y-e.y)/Math.max(58,d),
          e.cue==='tend',!!e.resident?.gold,tone,rustle);
        break;
      case 'bloom':
        rustle(680,2180,.31,.18);
        tone(430,738,.20,.11,.046);
        tone(1490,1740,.32,.096,.12);
        tone(2090,2135,.25,.042,.13);
        break;
      case 'cache':
        // A soft clod of earth pops free ahead of the three pieces of fruit.
        tone(242,79,.15,.18,0,'triangle');
        rustle(1140,280,.12,.22);
        for (const i of [0,1,2]) {
          const delay=.045+i*.083;
          rustle(1390,390,.095,.25,delay);
          tone(690+i*170,960+i*185,.163,.145,delay+.018);
        }
        break;
      case 'sprout':
        rustle(430, 1920, .18, .14);
        tone(238, 388, .12, .108, .024, 'triangle');
        break;
      case 'bind':
        // Two wraps of a thorny vine and the tight wooden snap at full tension.
        rustle(830, 2980, .13, .26); rustle(3390, 890, .12, .2, .076);
        tone(228, 560, .146, .13, .036, 'triangle');
        tone(461, 121, .083, .205, .16);
        rustle(2880, 1180, .075, .25, .16);
        break;
      case 'briar':
        // Outward gust, shell pop and a scatter of little glassy spines.
        tone(287, 72, .21, .22, 0, 'triangle'); rustle(280, 1360, .31, .32);
        for (let i = 0; i < 5; i++) {
          const hz = 810 + i * 206;
          tone(hz * .76, hz, .29, .093, .036 + i * .037);
          rustle(870, 3810, .095, .135, .034 + i * .037);
        }
        break;
      case 'flare':
        tone(1490, 1720, .155, .12);
        tone(2473, 2930, .109, .054, .024);
        break;
      case 'poof':
        rustle(530, 1890, .226, .25); tone(505, 155, .19, .099, .005); break;
      case 'warning': {
        const delay=elapsed<.038?accent*.029:0;
        windup(e.actor,tone,rustle,delay);
        break;
      }
      case 'ready':
        tone(1471, 1330, .158, .161);
        tone(2416, 2190, .082, .085);
        rustle(2740, 1230, .05, .14);
        break;
      case 'spit':
        tone(720, 149, .17, .23); rustle(2170, 680, .11, .25); break;
      case 'hurt':
        tone(182, 45, .32, .48); tone(360, 83, .21, .22, 0, 'triangle');
        rustle(1980, 151, .27, .55); break;
      case 'counter':
        // A hard shell crack, a little silence, then a bright answering metallic peal.
        tone(264, 78, .14, .33); rustle(5000, 830, .117, .36);
        tone(1126, 1018, .13, .185, .01, 'triangle');
        tone(1383, 1371, .52, .245, .136);
        tone(2822, 2812, .39, .079, .138);
        tone(371, 347, .3, .115, .137);
        break;
      case 'spray':
        if(e.value>1) {
          rustle(3410,920,.36,.32);
          tone(1570,1317,.18,.106,0,'triangle');
          tone(2530,2320,.184,.073,.047);
          rustle(5090,1980,.22,.156,.094);
        }else{
          rustle(440,2140,.42,.33);
          rustle(2420,670,.32,.24,.053);
          tone(495,207,.187,.133,0);
          tone(610,917,.126,.094,.061);
          tone(1012,1304,.092,.055,.112);
        }
        break;
      case 'fizz':
        rustle(2880,698,.229,.315);
        tone(e.value>1?2431:1203,613,.119,.108,.009);
        tone(407,118,.141,.22,.02);
        break;
      case 'roll':
        for (let i = 0; i < 5; i++) {
          const delay = i * (.045 + i * .004);
          const level = .125 - i * .015;
          tone(365 + i * 90, 115, .094, level, delay, 'triangle');
          rustle(1640, 530, .081, level, delay);
        }
        break;
      case 'bonk':
        tone(674, 225, .162, .26, 0, 'triangle');
        tone(1234, 540, .126, .134, .03); rustle(2610, 570, .125, .23); break;
      case 'sting':
        tone(269, 444, .095, .077, 0, 'triangle');
        tone(548, 888, .07, .046, .022);
        rustle(2260, 3890, .119, .075);
        break;
      case 'burst':
        tone(138, 42, .35, .32); rustle(280, 940, .22, .39); tone(134, 172, .26, .10, .07, 'triangle'); break;
      case 'boss': case 'call':
        if (e.actor) call(e.actor, tone, rustle);
        break;
      case 'molt': case 'upgrade': case 'won': case 'triumph':
        for (let i = 0; i < 5; i++) {
          const freq = 342 * (1 + i * .51);
          tone(freq * .8, freq, .36, .116, i * .054);
        }
        rustle(910, 4810, .43, .21); break;
      case 'lost':
        tone(254, 52, .67, .33, 0, 'triangle'); rustle(1810, 112, .68, .25); break;
      case 'awaken': case 'revive': case 'bell': {
        const strength = e.cue === 'bell' ? .5 : 1;
        tone(653, 649, .89, .112 * strength);
        tone(1237, 1228, .54, .042 * strength);
        tone(1719, 1716, .55, .04 * strength);
        tone(2378, 2378, .36, .026 * strength);
        if (e.cue !== 'bell') {
          rustle(360, 2420, .66, .275);
          tone(131, 64, .5, .28);
        }
        break;
      }
      case 'flight':
        for (let i=0;i<4;i++) {
          rustle(1540, 3480, .105, .19-i*.018, i*.061);
          rustle(690, 288, .11, .16-i*.016, i*.061+.04);
        }
        tone(768, 1441, .34, .12, .12);
        tone(1870, 1790, .35, .082, .25);
        break;
      case 'ring': {
        const pitch = 820 + Math.min(3,e.value)*130;
        tone(pitch*1.3,pitch,.24,.154);
        tone(pitch*2.03,pitch*2,.33,.054,.043);
        rustle(2750, 690, .27, .22);
        break;
      }
      case 'echo':
        rustle(670, 2370, .34, .18);
        tone(842, 465, .66, .102);
        tone(886, 469, .59, .08, .071);
        tone(1621, 937, .38, .041, .183);
        break;
      case 'whisper':
        rustle(350, 1720, .29, .31);
        rustle(840, 3460, .18, .17, .115);
        tone(303, 774, .27, .094, .027);
        break;
      case 'steal':
        tone(935, 218, .14, .13, 0, 'triangle');
        tone(1610, 517, .09, .074, .043);
        rustle(2370, 527, .08, .2); break;
      case 'skip': case 'decoy':
        tone(593, 940, .094, .13); rustle(3300, 480, .12, .15); break;
    }
  }
}
