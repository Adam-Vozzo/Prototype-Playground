import { createAudio, noiseBuffer } from '../../lib/audio';
import { COLUMNS, PEAL_LEAD, PEAL_SPAN, START, slotX, type Effect } from './world.ts';
import type { VoyageCue } from './voyage.ts';
import type { TownCue } from './civic.ts';
import type { MailCue } from './mailflight.ts';
import { knobs } from './settings.ts';
import { Score } from './score.ts';
import { items } from './catalogue.ts';
import { Weather } from './weather.ts';
import type { Place } from './places.ts';
import { REPLY_AT, castings } from './beacons.ts';
import { cabX } from './rail.ts';
import {serviceSpan} from './nightpost.ts';
import foundry from './forge.mp3?url';
import railway from './train.mp3?url';
import yard from './yard.mp3?url';
import sky from './sky.mp3?url';
import soundtrack from './nightshift.mp3?url';
import lantern from './lantern.mp3?url';
import field from './weather.mp3?url';
import streets from './street.mp3?url';

export interface Settings {
  effects: number;
  music: number;
  reduced: boolean;
  toggle: boolean;
  mute: boolean;
}

type Cue = Effect | VoyageCue | TownCue | MailCue | 'bird'| 'haul' | 'shutter' | 'lens' | 'stoke' | 'chime';
const intervals: Record<Cue, number> = {
  sendmail:.65,opening:.89,postlamp:.19,castoff:1.1,stamp:.3,letter:4,dispatch:4,mailready:4,arm:2,pouch:2,
  consign:.18,trolley:1.8,semaphore:1.8,confirm:.25,unload:1.8,belfry:1,gala:.32,
  plash:2,knead:2,mill:2,escapement:2,pulley:2,rocket:.29,service:.57,
  glass:.18, flame:.18, fitted:.33, light:.29, bloom:.25, gale:.35, port:.41, harbor:.5, crew:.11, bolt:1.4,
  ring: .09, knock: .49, land: .31, bank: .32, sweep: .18, peal: .1, buy: .1,
  wheels: 3, approach: 5, bird: 18, haul:.74,shutter:.78,lens:.105,stoke:1.6,chime:0,
  tern: 8, drake: 2.5, echo: .3, owl: 4,
  yard: 1, section: .24, launch: 1, stitch:.48, gild:.22, hire:.14,
  wake: .25, finale: .2, pipe: .7, take: .76, whistle: .25, freight: .45, tip:.26, gate: .2,
};

// The original reel is a bell, two differently damped gold beads, a drawer of
// coins and a wood catch. The little negative space before each attack is intentional.
const forgeCuts = {
  bronze: [0,4.98], bead: [6.058,.34], chip: [6.662,.32], drawer: [9.305,.97], wood: [11.988,.41],
} as const;
const railCuts = {
  roll: [0,4.49], toot: [4.975,1.18], valve: [7.48,1.25],
  bird: [10.3,1.04], fire: [13.65,2.83],
} as const;
const yardCuts = {
  winch: [.315,2.04], rivet: [2.89,.25], latch: [3.80,.36], canvas: [5.25,2.74],
  propeller: [9.119,4.6], burner: [14.24,3.46],
} as const;
const skyCuts = {
  globe: [0,1.44], bellows: [1.44,1.12], lever:[2.56,.46], knot:[3.02,.91],
  paper:[3.93,1.37], thunder:[5.3,3.95], leaves:[9.25,2.5],
} as const;
const streetCuts = {
  catch:[0,.48],loaf:[.48,1.55],peg:[2.03,1.23],escapement:[3.26,1.08],
  block:[4.34,1.95],plash:[6.29,2.97],whizz:[9.26,.79],shell:[10.05,1.42],cinders:[11.47,2.91],
} as const;
const cuts = { ...forgeCuts, ...railCuts, ...yardCuts, ...skyCuts, ...streetCuts };
type Cut = keyof typeof cuts;

export class Sound {
  private ctx?: AudioContext;
  private music?: Score;
  private weather?:Weather;
  private course=-1;
  private place:Place='pine';
  private fx?: GainNode;
  private score?: GainNode;
  private noise?: AudioBuffer;
  private reel?: AudioBuffer;
  private rail?: AudioBuffer;
  private yard?: AudioBuffer;
  private sky?: AudioBuffer;
  private street?: AudioBuffer;
  private loadingStreet=false;
  private inTown=false;
  private streetMix?:GainNode;
  listen?:()=>{center:number;width:number;train:boolean}|undefined;
  private clock = new Map<Cue, number>();
  private castingTime=new Float64Array(7).fill(-10);
  private voice:GainNode[]=[];
  private paused = false;
  private unlocked = false;
  private n = 0;
  private repeated = 0;
  private lastBell = -5;
  private hushedUntil = 0;
  private signal: AbortSignal;
  readonly settings: Settings;
  constructor(signal: AbortSignal, settings: Settings) {
    this.signal = signal;
    this.settings = settings;
    // Pre-decode while the player looks at the valley. No output device opens here.
    void this.decode(foundry,'reel');
    void this.decode(railway,'rail');
    void this.decode(yard,'yard');
    void this.decode(sky,'sky');
  }

  private async decode(file:string,field:'rail'|'reel'|'yard'|'sky'|'street'){
    if(typeof OfflineAudioContext==='undefined'||this.signal.aborted)return;
    try {
      const raw=await (await fetch(file,{signal:this.signal})).arrayBuffer();
      const buf=await new OfflineAudioContext(2,1,48000).decodeAudioData(raw);
      if(!this.signal.aborted)this[field]=buf;
    }catch{/* The resonator still works on a browser without this codec. */}
  }

  bellwick(){
    this.locate('city');
    this.inTown=true;
    if(!this.loadingStreet&&!this.street){
      this.loadingStreet=true;
      void this.decode(streets,'street').finally(()=>{this.loadingStreet=false;});
    }
  }

  start() {
    if (this.settings.mute || this.signal.aborted) return;
    if (!this.ctx) {
      try {
        const c = this.ctx = createAudio(this.signal);
        const master = c.createDynamicsCompressor();
        master.threshold.value = -12;
        master.knee.value = 9;
        master.ratio.value = 5;
        master.attack.value = .004;
        master.release.value = .19;
        master.connect(c.destination);
        this.fx = c.createGain();
        this.fx.connect(master);
        this.noise = noiseBuffer(c, .42);
        this.score = c.createGain();
        this.score.connect(master);
        this.music = new Score(this.signal,c,this.score,soundtrack,lantern);
        this.weather = new Weather(this.signal,c,this.fx,field,this.place,this.course);
        this.levels(true);
      } catch { return; }
    }
    this.unlocked = true;
    if (this.paused) return;
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    if (this.settings.music > 0)this.music?.play(this.course>=0);
  }

  locate(place:Place) {
    if(this.streetMix&&this.ctx){
      this.streetMix.gain.setTargetAtTime(0,this.ctx.currentTime,.024);
      this.streetMix=undefined;
      this.clock.delete('service');
    }
    this.inTown=false;
    this.place=place;
    this.weather?.change(place,this.course);
  }

  travel(course=-1) {
    if(this.course===course)return;
    this.course=course;
    this.weather?.change(this.place,course);
    if(!this.paused&&!this.settings.mute&&this.settings.music>0&&this.unlocked)this.music?.play(course>=0);
  }

  levels(immediate = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.settings;
    const v = this.paused || s.mute ? 0 : 1;
    const fx = .88 * v * s.effects / 100, bg = .83 * v * s.music / 100;
    if (this.fx) {
      this.fx.gain.cancelScheduledValues(t);
      if (immediate) this.fx.gain.value = fx;
      else this.fx.gain.setTargetAtTime(fx, t, .025);
    }
    if (this.score) {
      this.score.gain.cancelScheduledValues(t);
      if (immediate) this.score.gain.value = bg;
      else this.score.gain.setTargetAtTime(bg, t, .04);
    }
    if (bg === 0 && (immediate || s.mute || s.music === 0)) this.music?.pause();
  }

  pause(on: boolean) {
    this.paused = on;
    if (!this.ctx || this.signal.aborted) return;
    this.levels();
    if (on) {
      this.music?.pause();
      void this.ctx.suspend().catch(() => {});
    } else if (this.unlocked) this.start();
  }

  play(event: Cue, x: number, power: number, answerX = x, lead=0) {
    if (!this.ctx || !this.fx || this.settings.mute || this.settings.effects <= 0 || this.paused) return;
    const c = this.ctx, t = c.currentTime+lead;
    if (t < this.hushedUntil && ['bank','take','land','pipe','sweep','knock','wheels','bird','tern','drake','owl','haul','shutter','tip'].includes(event)) return;
    if (event === 'approach' && t-(this.clock.get('launch')??-10)<3.45) return;
    if (event === 'launch') this.hushedUntil = t + 3.45;
    if (event === 'sendmail')this.hushedUntil=Math.max(this.hushedUntil,t+3.62);
    if (event === 'wake' || event === 'finale') this.hushedUntil = t + 2.12;
    if(event==='chime'){
      if(t-this.castingTime[power]<.062)return;
      this.castingTime[power]=t;
      this.hushedUntil=Math.max(this.hushedUntil,t+.92);
    }
    if (event === 'peal' || event === 'echo') this.hushedUntil = Math.max(this.hushedUntil,t + .66);
    const previous = this.clock.get(event) ?? -10;
    if (t - previous < intervals[event]) return;
    if (event === 'knock' && t - (this.clock.get('ring') ?? -1) < .38) return;
    this.clock.set(event, t);

    const pan = c.createStereoPanner();
    const ear=this.listen?.();
    const center=ear?.center??207,spread=ear?Math.max(56,.67*ear.width):152;
    const aboard=ear?.train&&event==='wheels';
    const stereo = (position: number) => aboard?0:Math.min(.72, Math.max(-.72, (position-center)/spread));
    pan.pan.value = stereo(x);
    // A scheduled carriage, winch or rocket belongs to this visit only.
    // Leaving town fades that group without cutting the valley's own cues.
    if(this.inTown&&!this.streetMix){
      this.streetMix=c.createGain();
      this.streetMix.connect(this.fx);
    }
    let output=this.streetMix??this.fx;
    if(event==='chime'){
      // Re-striking one casting dampens its tail. No chord steals a
      // different lamp's voice, even with several fingers on one frame.
      this.voice[power]?.gain.setTargetAtTime(.0001,t,.035);
      const voice=this.voice[power]=c.createGain();
      voice.connect(output);
      output=voice;
    }
    // A close-up brings the listener along. Offscreen machinery loses its
    // high edge, but a deliberate strike or a peal still comes through.
    const distant=ear&&!aboard?Math.min(1,Math.max(0,Math.abs(x-center)-.44*ear.width)/98):0;
    if(distant>.06){
      const filter=c.createBiquadFilter(),level=c.createGain();
      const command=event==='ring'||event==='peal'||event==='whistle';
      filter.type='lowpass';
      filter.frequency.value=16700/(1+distant*(command?1.18:4.5));
      filter.Q.value=.61;
      level.gain.value=1-distant*(command?.18:.62);
      pan.connect(filter).connect(level).connect(output);
    }else pan.connect(output);
    const variation = (this.n++ % 2 === 0 ? 1 : -1) * (.022 + Math.random() * .024);
    const sample = (name: Cut, gain: number, speed: number, maxTime = Infinity, delay = 0, at?: number, end?:number) => {
      const buffer = name in streetCuts ? this.street : name in skyCuts ? this.sky : name in yardCuts ? this.yard : name in railCuts ? this.rail : this.reel;
      if (!buffer || gain <= 0) return;
      const start = t + delay, [offset, seconds] = cuts[name], length = Math.min(seconds / speed, maxTime);
      const src = c.createBufferSource(), volume = c.createGain();
      src.buffer = buffer;
      src.playbackRate.value = speed;
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(gain, start + .004);
      volume.gain.setValueAtTime(gain, start + length * (name==='whizz'?.89:.51));
      volume.gain.exponentialRampToValueAtTime(.0001, start + length);
      if (at === undefined) src.connect(volume).connect(pan);
      else {
        const position = c.createStereoPanner();
        position.pan.setValueAtTime(stereo(at),start);
        if(end!==undefined)position.pan.linearRampToValueAtTime(stereo(end),start+PEAL_SPAN);
        src.connect(volume).connect(position).connect(output);
      }
      src.start(start,offset);
      src.stop(start + length + .01);
    };
    const sine = (frequency: number, amp: number, length: number, delay = 0, end = frequency) => {
      const oscillator = c.createOscillator(), g = c.createGain(), start = t + delay;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (frequency !== end) oscillator.frequency.exponentialRampToValueAtTime(end, start + length * .62);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(amp, start + Math.min(.004, length * .05));
      g.gain.exponentialRampToValueAtTime(.00004, start + length);
      oscillator.connect(g).connect(pan);
      oscillator.start(start);
      oscillator.stop(start + length + .02);
    };
    const tick = (f: number, amp: number, length: number, resonance = 1.5) => {
      if (!this.noise) return;
      const noise = c.createBufferSource(), g = c.createGain(), filter = c.createBiquadFilter();
      noise.buffer = this.noise;
      filter.type = 'bandpass';
      filter.frequency.value = f * (1 + variation);
      filter.Q.value = resonance;
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(.00006, t + length);
      noise.connect(filter).connect(g).connect(pan);
      noise.start(t, Math.random() * .08);
      noise.stop(t + length);
    };
    switch (event) {
      case 'chime':{
        const rate=castings[power];
        let weight=0;
        for(const at of this.castingTime)weight+=Math.max(0,1-(t-at)/.7);
        const damp=1/Math.sqrt(1+Math.max(0,weight-1)*.47);
        // The same casting as the mountain's answer. Bring up a short
        // upper partial so the strike carries through little speakers.
        sample('bronze',.64*damp,rate,2.42);
        sample('bronze',.34*damp,rate*2.005,1.07,.004);
        sample('chip',.33*damp,rate,.19);
        tick(630*rate,.082*damp,.106);
        if(!this.reel){
          const f=146.832*rate;
          sine(f,.15*damp,1.75);
          sine(f*2.003,.114*damp,1.48);
          sine(f*3.009,.053*damp,.9);
        }
        break;
      }
      case 'stoke':
        sample('chip',.315,.88+variation,.23);
        sample('burner',.56,1.24,.77,.065);
        sample('latch',.19,.97,.2,.4);
        break;
      case 'lens':
        if(power){
          sample('lever',.42,1.62,.19);
          sample('catch',.21,1.48,.14,.095);
          tick(850,.066,.095);
        }else{
          sample('catch',.17,1.24,.15);
          sample('globe',.056,1.6,.35,.013);
        }
        break;
      case 'mailready':
        sample('globe',.22,1.3,.83);
        sample('catch',.18,1.19,.34);
        sample('roll',.092,1.17,2.13,.13,x-94);
        break;
      case 'arm':
        sample('lever',.3,1.33);
        sample('catch',.26,1,.3,.11);
        break;
      case 'pouch':
        sample('paper',.29,1.27,.86,.06);
        sample('latch',.45,.94,.31);
        if(power>1){
          sample('bronze',.46,2.004,1.75,.18);
          sample('globe',.21,1.25,.94,.23);
        }
        break;
      case 'letter':
        sample('paper',.31,1.07,1);
        sample('catch',.21,1.2,.32,.035);
        sample('winch',.24,.99,2,.27);
        break;
      case 'dispatch':
        pan.pan.setValueAtTime(stereo(x),t);
        pan.pan.linearRampToValueAtTime(stereo(answerX),t+2.5);
        sample('latch',.32,1.06);
        sample('propeller',.34,1.42,3,.14);
        sample('canvas',.46,1.33,1.73,.51);
        break;
      case 'sendmail':
        pan.pan.setValueAtTime(-.7,t);
        pan.pan.linearRampToValueAtTime(-.18,t+1.28);
        sample('latch',.46,1.07,.28,0,135);
        sample('winch',.16,1.23,1.05,.09,129);
        sample('propeller',.57,1.22,2.82,.03);
        sample('canvas',.84,1.35,1.57,.35);
        break;
      case 'opening':
        sample('lever',.26,1.14);
        sample('paper',.29,1.13,1.1,.03);
        sample('paper',.13,.83,1.54,.34,x+39);
        sample('wood',.26,.88,.23,.05);
        if(power===2)sample('leaves',.21,1.13,1.47,.4,x+44);
        break;
      case 'postlamp':
        sample('rivet',.29,1.1+variation,.15);
        sample('globe',.26,[.91,1.22,1.04][power]+variation,.91,.035);
        sample('chip',.29,1.44+variation,.14);
        break;
      case 'castoff':
        pan.pan.setValueAtTime(stereo(x),t);
        pan.pan.linearRampToValueAtTime(.72,t+1.97);
        sample('propeller',.48,1.46,2.31);
        sample('valve',.12,1.24,.75);
        sample('bronze',.41,[1.004,1.49,2.003][power],2.11,.26,244);
        break;
      case 'stamp':
        sample('paper',.19,1.2,.8);
        sample('wood',.23,.85,.27,.12);
        sample('globe',.25,1.1,.82,.2);
        break;
      case 'plash':
        sample('plash',.19,1+variation);
        sample('catch',.084,1.22,.32);
        break;
      case 'knead':
        sample('loaf',.21,.97+variation);
        sample('fire',.058,1,2);
        break;
      case 'mill':
        sample('canvas',.52,.84,2.4);
        sample('peg',.094,.73,1.1,.12);
        break;
      case 'escapement':
        sample('escapement',.18,1+variation);
        sample('bronze',.12,2.003,1.6,.024);
        break;
      case 'pulley':
        sample('catch',.15,1.07,.27);
        sample('block',.089+Math.min(10,power)*.009,1.18+variation,1.63,.03);
        break;
      case 'service':{
        const span=serviceSpan(power);
        pan.pan.setValueAtTime(stereo(x),t);
        pan.pan.linearRampToValueAtTime(stereo(answerX),t+span);
        const speed=1.032-power*.014+variation*.4;
        sample('roll',power<9?.245:.19,speed,span);
        if(power<=5.44&&power+2.52>5.44)sample('valve',.103,1.31,.84,5.44-power);
        break;
      }
      case 'rocket': {
        // A few prominent launches among the smaller shells. The extra
        // transients start on the first expanding ring, .75s into flight.
        const big=power===0||power===6||power===11;
        const pitch=.83+(power*7%13)*.037+variation;
        if(big)sample('whizz',power===0?.053:.078,1.04+variation);
        sample('shell',big?.29:.12,pitch,1.25,.72);
        if(big){
          sample('cinders',.107,pitch,2.6,.96);
          sine(116,.088,.27,.75,53);
        }
        break;
      }
      case 'consign':
        sample('lever',.27,1.12+variation,.26);
        sample('wood',.25,.84+power*.08,.19,.1);
        break;
      case 'trolley':
        pan.pan.setValueAtTime(stereo(x),t);
        pan.pan.linearRampToValueAtTime(stereo(x*.32+answerX*.68),t+2.54);
        pan.pan.linearRampToValueAtTime(stereo(answerX),t+4.61);
        sample('roll',.21,.94+variation*.25,4.62);
        sample('valve',.12,1.45,.8);
        break;
      case 'semaphore':
        sample('globe',.16,1.18,.68);
        sample('wood',.12,1.11,.26);
        break;
      case 'confirm':
        sample('valve',.33,1.1,.73);
        sample('toot',.39,1.24,.96,.08);
        break;
      case 'unload':
        sample('rivet',.53,.86,.35);
        sample('chip',.26,1.22,.29,.095);
        sample('wood',.27,.68,.38,.19);
        tick(220,.19,.16,.69);
        break;
      case 'belfry': case 'gala': {
        const pitch=[1.5,1,2,1.333][power]??1;
        const wait=event==='gala'?0:.25;
        if(event==='gala'&&power===0&&this.score){
          this.score.gain.cancelScheduledValues(t);
          this.score.gain.setTargetAtTime(this.settings.music*.0045,t,.048);
          this.score.gain.setTargetAtTime(this.settings.music*.0083,t+2.06,.42);
        }
        sample('bronze',(event==='gala'?.81:.48)*knobs['fx.bell'],pitch,2.77,wait);
        sample('canvas',.19,.83+power*.1,1.37,wait);
        sine(293.66*pitch,event==='gala'?.062:.043,1.82,wait);
        sine(588.9*pitch,.012,.75,wait+.02);
        break;
      }
      case 'haul':
        pan.pan.setValueAtTime(stereo(x),t);
        pan.pan.linearRampToValueAtTime(stereo(268),t+.17);
        sample('knot',.2*power,1.28+variation,.155);
        sample('winch',.14*power,.91+variation,.166);
        tick(355,.036*power,.109,.61);
        break;
      case 'ring': case 'knock': case 'peal': case 'wake': case 'finale': {
        const auto = event === 'knock', big = event !== 'knock' && event !== 'ring';
        const wait = t - this.lastBell;
        this.lastBell = t;
        this.repeated = wait < .83 ? this.repeated + 1 : 0;
        const force = auto ? .1 : big ? 1.06 : (t < this.hushedUntil ? .37 : 1) * Math.min(1, power) / (1 + Math.min(4,this.repeated) * .42);
        sample('bronze', 1.08 * force * knobs['fx.bell'], 1.004 + variation * .15, big ? 4.8 : auto ? .48 : wait > .85 ? 3.6 : .94);
        if (!auto && this.repeated < 3) sample('wood', .18 * force, .58 + variation);
        tick(1100, .18 * force, .11);
        sine(125, .089 * force, .24, 0, 71);
        const f = 146.832 * (1 + variation * .09);
        if (!this.reel) {
          for (const [r,gain,decay] of [[1,.118,2.3],[1.006,.04,1.7],[2.003,.088,1.68],[2.418,.019,1.04],[3.013,.026,.93],[4.085,.046,.79],[5.394,.037,.39]]) {
            sine(f * r, gain * force, decay * (auto ? .5 : 1));
          }
        }
        sine(f * 3.003, .025 * force, 1.3);
        sine(f * 5.01, .014 * force, .8);
        if (big) {
          tick(380, .29, .31);
          sample('fire',event === 'peal' ? .13 : .19,1.05 + variation,1.52,.07);
          sine(f * .5, .094, 3.5, .02);
          sine(f * 4, .029, 2.1, .15);
          sample('chip', .68, 1.32, .2, .14);
          if (event === 'peal') {
            if(power>0){
              const size=Math.min(1,Math.log2(1+power)/12);
              sample('wood',.11+.09*size,.77,.19,.015,START);
              sample('drawer',.14+.18*size,1.52-size*.41,.63,PEAL_LEAD,START,slotX(COLUMNS-1));
              sample('rivet',.19*size,.68,.24,PEAL_LEAD+PEAL_SPAN,slotX(COLUMNS-1));
            }else sample('drawer',.14,.85,.75,.27);
          }else {
            // A different bronze casting answers from each hanging lantern.
            // The second attack coincides with the travelling ember's arrival.
            const rate = castings[power-1] ?? 1;
            sample('bronze',.87,rate,3.65,REPLY_AT,answerX);
            sample('chip',.49,rate,.29,REPLY_AT,answerX);
            if (event === 'finale') {
              sample('bronze',.44,.505,4.6,REPLY_AT+.064,55);
              sample('bronze',.31,2.004,2.12,REPLY_AT+.078,348);
            }
          }
          if (this.score) {
            this.score.gain.cancelScheduledValues(t);
            this.score.gain.setTargetAtTime(this.settings.music * .0042, t, .03);
            this.score.gain.setTargetAtTime(this.settings.music * .0083, t + (event === 'peal' ? .51 : 1.03), .3);
          }
        }
        break;
      }
      case 'crew':
        sample('lever',t-previous<.63?.13:.218,.91+(x-207)*.00145+variation,.23);
        sample('wood',.086,1.1+variation,.2,.059);
        break;
      case 'glass':
        sample('globe',t-previous<1.4?.13:.19,.91+variation,.75);
        sample('bead',.18,1.03,.17,.68,160);
        break;
      case 'flame':
        sample('bellows',.17,1.08+variation,.76);
        sample('fire',.13,1.44+variation,.68,.08);
        sample('chip',.14,.92,.18,.67,253);
        break;
      case 'fitted':
        sample('knot',.22,.96+variation,.72);
        break;
      case 'gale':
        sample('bronze',.6,1.49,2.28);
        sample('canvas',.75,1.15,1.84,.09,135);
        sample('propeller',.21,1.18,2.25,.15,66);
        tick(543,.14,.21);
        break;
      case 'bolt':
        sample('thunder',.49,.97+variation,3.36,.12);
        tick(280,.13,.17,.51);
        break;
      case 'light': case 'bloom': case 'port': case 'harbor': {
        const landing=event==='port'||event==='harbor';
        pan.pan.setValueAtTime(0,t);
        pan.pan.linearRampToValueAtTime(.69,t+1.14);
        sample('paper',.16,.98+variation,1.07);
        sample('canvas',.31,1.48,1.09,.03);
        if(event==='bloom')sample('leaves',.24,1.1,1.25,0,110);
        sample('globe',landing?.42:.32,landing?.75:1.13,1.05,1.12);
        if(landing)sample('bronze',.56,event==='harbor'?1:2,3.1,1.16,322);
        if(event==='harbor')sample('bronze',.34,1.497,2.7,1.44,73);
        break;
      }
      case 'hire':
        sample('drawer',.28,1.11+variation,.36);
        if(power===0) {
          sample('rivet',.62,1,.24,.09);
          sample('rivet',.44,1.09,.21,.32);
        } else if(power===1) {
          sample('canvas',1.28,1.52,.8,.02);
          sample('latch',.26,1.33,.2,.24);
        } else {
          sample('latch',.42,.91,.32);
          sample('burner',1.09,1.33,1.19,.13);
        }
        break;
      case 'gild':
        sample('drawer',.33,1.2+variation,.48);
        sample('chip',.49,1.21,.28,.025);
        sample('bronze',.47,power===10?1.5:2,.98,.12);
        tick(3100,.046,.18,1.1);
        break;
      case 'stitch':
        sample('rivet',power>1?.48:.23,1.35,.14);
        if(power>1) {
          sample('canvas',.85,1.24,1.33,.075);
          sample('chip',.4,1.23,.3,.21);
          sample('bronze',.48,2.003,1.8,.32);
        } else sample('wood',.11,1.3,.16,.08);
        break;
      case 'yard':
        sample('winch',.6,1.17);
        sample('latch',.42,.8,.27,1.33);
        sample('rivet',.37,1,.22,1.61);
        break;
      case 'section':
        if(power===1)sample('latch',.67,1);
        if(power===2)sample('canvas',1.2,.95,1.6);
        if(power===3)sample('burner',1.07,1.4,1.12);
        if(power===4){
          sample('bronze',.62,1.497,2.74);
          sample('rivet',.57,.82,.26,.11);
        }
        break;
      case 'launch':
        sample('latch',.66,.84);
        sample('canvas',1.1,.95,2.6,.12);
        sample('burner',1.22,.81,2.5,.37);
        sample('fire',.15,.9,2.68,.44);
        sample('propeller',.76,1,4.5,1.05);
        sample('toot',.41,.74,1.36,1.86,205);
        sample('bronze',.67,1,4.9,2.18,243);
        if(power===2){
          sample('propeller',.31,1.25,1.98,2.7,60);
          sample('canvas',.51,1.4,1.31,3.57,115);
          sample('propeller',.25,1.42,1.71,4.13,333);
          sample('valve',.16,1.17,.72,5.2,354);
        }
        if (this.score) {
          this.score.gain.cancelScheduledValues(t);
          this.score.gain.setTargetAtTime(this.settings.music*.0048,t,.07);
          this.score.gain.setTargetAtTime(this.settings.music*.0083,t+2.21,.38);
        }
        break;
      case 'tern':
        sample('bird',.29,1.22+variation,.71);
        sample('wood',.09,.84,.18);
        break;
      case 'drake':
        sample('fire',.28,.94+variation,.69);
        tick(370,.23,.31,.71);
        break;
      case 'echo':
        sample('bronze',.68,2.007,2.1);
        sample('chip',.48,1.34,.19,.06);
        if(power)sample('drawer',.15,1.6,.52,PEAL_LEAD,START,slotX(COLUMNS-1));
        tick(3850,.041,.31,.72);
        sine(880,.014,.92);
        break;
      case 'owl':
        sample('wood',.4,.8,.18);
        sample('wood',.21,1.04,.11,.13);
        sample('bead',.27,.7,.28,.23);
        break;
      case 'bird':
        sample('bird',.24,1 + variation,1,.17);
        break;
      case 'wheels': {
        const outbound = power < 2;
        const speed = outbound ? 1.26 : .93;
        const length = outbound ? 2.9 : 4.1;
        // Sample the wheel position on the same eased track as the renderer.
        pan.pan.setValueAtTime(stereo(x),t);
        for(let i=1;i<=9;i++) {
          const offset=i*length/9;
          pan.pan.linearRampToValueAtTime(stereo(cabX(power+offset)),t+offset);
        }
        sample('roll',outbound ? .46 : .66,speed+variation,length);
        break;
      }
      case 'approach':
        sample('toot',power < 3 ? .36 : .24,.91 + variation*.3,.87);
        break;
      case 'whistle': {
        const exact=power===2;
        sample('valve',exact ? .5 : .28,exact ? 1.12 : .89,.67);
        if (exact) sample('toot',.43,1.15,.78,.035);
        if (!this.rail) {
          const f = exact ? 584 : 438;
          tick(1100, .17, .26, .66);
          sine(f * .92,.079,.63,0,f);
          sine(f * 1.002,.046,.52,.065);
        }
        sample('wood',.2,.6);
        break;
      }
      case 'gate':
        sample('wood', .42, power ? .76 : .48, .3);
        sample('chip', .37, power ? 1.18 : .72, .19, .085);
        tick(720, .16, .16);
        break;
      case 'tip':{
        const weight=.42+.58*Math.sqrt(power);
        pan.pan.setValueAtTime(stereo(x),t);
        pan.pan.linearRampToValueAtTime(stereo(x-35),t+.67);
        sample('rivet',.26*weight,1.03+variation,.17);
        sample('drawer',.28*weight,1.42+variation,.46,.117);
        sample('bead',.21*weight,1.11+variation,.18,.215);
        sample('chip',.15*weight,.82,.16,.33);
        break;
      }
      case 'freight':
        sample('drawer',.31,.76,.68);
        sample('wood',.24,.52,.32,.08);
        tick(170,.26,.21,.58);
        break;
      case 'land':
        sample(this.n % 2 ? 'chip' : 'bead', .36, .83 + variation, .15);
        tick(2480, .026, .044);
        break;
      case 'shutter':
        sample('wood',.137,.87+variation,.164);
        sample('rivet',.142,1.33,.123,.141,x+14);
        sample('catch',.15,1.45,.18,.174,x+14);
        break;
      case 'bank':
        sample(this.n % 2 ? 'bead' : 'chip', (t - previous > .75 ? 1.14 : .39) * knobs['fx.bank'], .91 + variation);
        if (t - previous > .65) sample('wood',.062,.74 + variation,.14);
        tick(320, .071, .098); break;
      case 'sweep': {
        const first=t-previous>.46;
        const force=(first?1:.46)*Math.min(1,.68+power*.064);
        const speed=.89+variation-.012*Math.min(power,12);
        pan.pan.setValueAtTime(stereo(x),t);
        pan.pan.linearRampToValueAtTime(stereo(x-31),t+.17);
        // Wood meets the bridge, brass scrapes over the surface, then
        // a tiny metal rim rings off. Delivery remains a separate sound.
        sample('wood',.16*force,speed,.21);
        sample('chip',.46*force,1.17+variation,.17,.037);
        if(first){
          sample('rivet',.21*force,1.42+variation,.14);
          sample('bead',.33*force,1.38+variation,.17,.088);
        }
        tick(1700,.102*force,.14,.63);
        sine(223,.047*force,.11,0,106);
        sine(1460*(1+variation),.018*force,.19,.038,1654);
        if(this.noise){
          const s=c.createBufferSource(),v=c.createGain(),f=c.createBiquadFilter();
          s.buffer=this.noise;
          f.type='bandpass';f.Q.value=1.26;
          f.frequency.setValueAtTime(670,t);f.frequency.exponentialRampToValueAtTime(3400,t+.091);
          v.gain.setValueAtTime(.0001,t);
          v.gain.linearRampToValueAtTime(.087*force,t+.035);
          v.gain.exponentialRampToValueAtTime(.0001,t+.15);
          s.connect(f).connect(v).connect(pan);
          s.start(t,Math.random()*.12);s.stop(t+.16);
        }
        break;
      }
      case 'pipe':
        tick(465, .116, .213, .58);
        sample('wood', .031, .62 + variation);
        break;
      case 'buy': {
        const item=items[power-1];
        const accent=t-previous<.35?.54:1;
        sample('drawer',.41*accent,1+variation,.56);
        if(item==='ram'||item==='wheel'){
          sample('rivet',.41*accent,item==='ram'?.87:1.23,.22,.085);
          sample('latch',.16*accent,1.08,.29,.16);
        }else if(item==='moth'){
          sample('canvas',.59*accent,1.61,.45,.04);
          sample('chip',.36*accent,1.37,.14,.14);
        }else if(item==='magnet')sample('globe',.21*accent,1.16,.58,.092);
        else if(item==='flue')sample('valve',.32*accent,1.24,.51,.064);
        else sample('wood',.28*accent,(item==='basket'?.71:1)+variation);
        sine(437*(1+variation*.35),.023*accent,.18,.02);
        sine(878,.019*accent,.23,.06);
        break;
      }
      case 'take':
        tick(570, .055, .09);
        if (t - previous > 1.5) sample('wood', .017, 1.43 + variation, .085);
        break;
    }
  }
}
