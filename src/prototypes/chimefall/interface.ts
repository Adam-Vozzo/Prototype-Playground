import { CircleHelp, BookOpen, TrainFront, ArrowUp, ChevronRight, Diamond, Menu, Volume2, VolumeX, X, Check, Settings2, BellRing, WandSparkles, Sparkles, Sun, Mountain, RotateCcw, House, Mail } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { fmt, giftEffect, items, peaks, timeTxt, price, recruits, tools, type Item } from './catalogue.ts';
import type { Settings } from './sound.ts';
import type { Foundry } from './world.ts';
import { loadFile } from './storage.ts';
import { book, giftContext } from './book.ts';
import { plans, ShipShop } from './shipshop.ts';
import { roost } from './roost.ts';
import { chart } from './navigation.ts';
import {mailroom,mailCount} from './mailroom.ts';
import {postIcon} from './postage.ts';
import {addresses} from './nightpost.ts';
import { mark, setMark } from './emblems.ts';
import { miniature } from './gifts.ts';
import { destination, placeAt, placeNames, type Branch, type Place } from './places.ts';

export interface Actions {
  purchase: (item: Item) => void;
  choose: (side: 0 | 1) => void;
  beginYard: () => void;
  hire: (index:number) => void;
  launch: () => void;
  replay: () => void;
  board: (course:number) => void;
  town: () => void;
  spyglass: (lights?:boolean) => void;
  post: (lamp:number,order:number) => void;
  wear: (id?:Branch) => void;
  reset: (id?: Branch) => void;
  saveHint: () => string;
  backup: () => void;
  restore: (w: Foundry) => void;
  peal: () => void;
  gate: () => void;
  pause: (on: boolean) => void;
  settings: () => void;
  start: () => void;
  postcard: (place: Place) => HTMLCanvasElement;
}

type Sheet = 'post' | 'voyages' | 'yard' | 'companions' | 'menu' | 'restore' | 'help' | 'ledger' | 'peaks' | 'reset' | 'recast' | 'ending' | 'settings';
const button = (className: string, label: string, on: () => void) =>
  h('button', { type: 'button', class: className, onclick: on }, label);
const txt = (el: HTMLElement, value: string) => { if (el.textContent !== value) el.textContent = value; };
const label = (className = '') => h('span', { class: className });
const rates = (n: number) => n < 10 ? n.toFixed(1) : fmt(n);

export class Interface {
  readonly app = h('div', { class: 'cf-game' });
  readonly canvas = h('canvas', { class: 'cf-world', 'aria-hidden': true });
  readonly stage = h('div', { class: 'cf-stage' }, this.canvas);
  readonly strike = h('button', { class: 'cf-target cf-bell', type: 'button', 'aria-label': 'Ring the sky bell' });
  readonly sweep = h('button', { class: 'cf-target cf-sweep', type: 'button', 'aria-label': 'Sweep loose gold to the forge' });
  readonly bridge=h('button',{type:'button',class:'cf-target cf-bridge',hidden:true,'aria-label':'Change bridge lamps in Night Post',onclick:()=>this.open('post')});
  // Extra pointer targets. The two keyboard and assistive controls are
  // always in the same place, even while the train is in motion.
  readonly engine = h('span',{class:'cf-target cf-engine','aria-hidden':'true',hidden:true});
  readonly hearth = h('span',{class:'cf-target cf-hearth','aria-hidden':'true',hidden:true});
  private ringWords=label();
  private sweepWords=label();
  private hint = h('span', { class: 'cf-hint' }, icon(ArrowUp, 16),this.ringWords);
  private scoopHint = h('span',{class:'cf-scoop-hint',hidden:true},icon(ArrowUp,15),this.sweepWords);
  private gold = label('cf-total');
  private signalWords = label();
  private signalHint = h('span',{class:'cf-hint cf-signal',hidden:true}, icon(BellRing,15),this.signalWords);
  private rush = label('cf-rush');
  private reportFlag=h('span',{class:'cf-shift-flag',hidden:true,title:'Last shift ready to read'},
    h('span',{class:'cf-sr'},'Last shift ready to read'));
  private count=label();
  private letters=h('button',{type:'button',class:'cf-mail',hidden:true,title:'Night Post (N)',onclick:()=>this.open('post')},postIcon(),this.count);
  private rate = label('cf-rate');
  private objective = label('cf-obj');
  private target = label('cf-goal');
  private progress = h('i');
  private peak: HTMLButtonElement;
  private mute: HTMLButtonElement;
  private shop = h('div', { class: 'cf-shop' });
  private shipShop: ShipShop;
  private note = label('cf-note');
  private toast = h('div', { class: 'cf-toast', role: 'status', hidden: true });
  private toastTime = 0;
  private nameplate = label('cf-beacon');
  private litUntil = 0;
  private hopper: HTMLButtonElement;
  private held = label();
  private peal: HTMLButtonElement;
  private pealValue = label();
  private full = label('cf-full');
  private pealFill = h('i');
  private switcher: HTMLButtonElement;
  private dialog = h('dialog', { class: 'cf-modal', 'aria-labelledby': 'cf-sheet-title' });
  private purchases = new Map<Item, { el: HTMLButtonElement; count: HTMLElement; group:HTMLElement; cost: HTMLElement; effect: HTMLElement; badge:HTMLCanvasElement }>();
  private page = 0;
  private w: Foundry;
  private prefs: Settings;
  private act: Actions;
  private lastNote = '';
  private alertPeak = -1;
  private active?: Sheet;
  private fromHud = false;
  private copy?: Foundry;
  private pause = false;

  constructor(world: Foundry, prefs: Settings, act: Actions) {
    this.w = world;
    this.prefs = prefs;
    this.act = act;
    this.strike.append(this.hint, this.signalHint);
    this.sweep.append(this.scoopHint);
    this.app.append(this.stage);
    this.stage.append(this.bridge, this.sweep, this.strike, this.engine, this.hearth);
    const ledger = h('button', { type:'button', class:'cf-ledger', title:'Open the forge ledger', onclick:()=>this.open('ledger') },
      h('span', { class: 'cf-ingot', 'aria-hidden': true }), this.gold,
      h('span', { class: 'cf-unit' }, 'Gold'), this.rate, this.rush, this.reportFlag,
      h('span',{class:'cf-sr'},'Open the forge ledger'));
    const top = h('div', { class: 'cf-hud' }, ledger);
    this.peak = button('cf-peak', '', () => this.open('peaks'));
    this.peak.append(icon(Mountain,20), h('div', { class: 'cf-peak-body' },
      h('div', { class: 'cf-peak-line' }, this.objective, this.target),
      h('div', { class: 'cf-line' },this.progress)), icon(ChevronRight,16));
    this.mute = button('cf-mute', '', () => {
      this.prefs.mute = !this.prefs.mute;
      this.act.settings();
      this.audioLabel();
    });
    this.audioLabel();
    const menu = button('cf-menu', 'Menu', () => this.open('menu'));
    menu.prepend(icon(Menu,18));
    top.append(this.peak, this.mute, menu);
    this.nameplate.hidden = true;
    this.stage.append(top, this.toast, this.nameplate,this.letters);
    for (const item of items) {
      const count=label(),group=label('cf-group'),cost=label(),effect=label('cf-effect'),badge=mark(item);
      const el = button('cf-buy', '', () => {
        this.act.purchase(item);
        this.refresh();
      });
      el.dataset.item = item;
      el.append(
        h('span', { class: 'cf-name' }, badge, tools[item].name, h('span',{class:'cf-count'},count,group)),
        h('span', { class: 'cf-price' }, icon(Diamond, 14), cost), effect);
      this.purchases.set(item,{el,count,group,cost,effect,badge});
      this.shop.append(el);
    }
    this.shipShop = new ShipShop(this.shop,index=>this.shipAction(index));
    this.switcher = button('cf-switch', 'Machines', () => this.flip());
    this.switcher.prepend(icon(WandSparkles,16));
    this.peal = button('cf-peal', '', () => act.peal());
    this.full.textContent='Forge full';
    this.peal.append(icon(BellRing,17),h('span', {class:'cf-peal-label'}, 'Peal',this.full),this.pealValue,h('span',{class:'cf-line'},this.pealFill));
    this.hopper = button('cf-hopper','',() => act.gate());
    this.hopper.append(icon(TrainFront,16),this.held);
    this.hopper.setAttribute('aria-label','Reserve gold for the train');
    this.hopper.title = 'Save a third of landing drops for the next train (T)';
    const info = h('div', { class: 'cf-info' }, this.switcher, this.note, this.hopper, this.peal);
    const dock = h('div', { class: 'cf-dock' }, info, this.shop);
    this.app.append(dock, this.dialog);
    this.dialog.addEventListener('cancel', e => { e.preventDefault(); this.close(); });
    this.dialog.addEventListener('click', e => {
      if (e.target !== this.dialog) return;
      const b = this.dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) this.close();
    });
    if (world.yard.open) this.selectPage(2);
    this.refresh();
  }

  audioLabel() {
    const s = this.prefs.mute;
    this.mute.replaceChildren(icon(s ? VolumeX : Volume2, 17), s ? 'Unmute' : 'Mute');
  }

  private selectPage(index:number) {
    this.page=index;
    const next=(index+1)%(this.w.yard.open?3:2);
    this.switcher.replaceChildren(icon(next===0?Sparkles:WandSparkles,16),['Crew','Machines','Shipyard'][next]);
  }

  flip() {
    if (!this.w.choices.length) return;
    this.selectPage((this.page+1)%(this.w.yard.open?3:2));
    this.refresh();
  }

  private shipAction(index:number) {
    if (this.w.yard.aloft && index===2)this.act.town();
    else if (this.w.yard.aloft && index<2) this.open(index?'companions':'voyages');
    else if (index<3) this.act.hire(index);
    else if (this.w.yard.ready) this.act.launch();
    else this.open('yard');
  }

  showYard() {
    this.selectPage(2);
    this.refresh();
  }

  playPeal() { this.act.peal(); }
  clearNotice() { this.toastTime = 0; this.toast.hidden = true; }
  toggleGate() { this.act.gate(); }

  shortcut(i: number) {
    if (this.page===2) { this.shipAction(i); return; }
    const item = items[i + this.page * 4];
    this.act.purchase(item);
    this.refresh();
  }

  lightPeak(name: string, x: number, y: number) {
    this.litUntil = performance.now() + 2460;
    this.nameplate.textContent = name;
    this.nameplate.style.left = 'clamp(64px,' + x + 'px,calc(100% - 64px))';
    this.nameplate.style.top = y + 'px';
  }

  notify(message: string, seconds = 2.2) {
    this.toastTime = performance.now() + seconds * 1000;
    this.toast.textContent = message;
    this.toast.hidden = false;
  }

  context() {
    const w = this.w;
    if (w.canSignal) return w.trainBoost === 1
      ? (w.journey.active === 'city' ? 'Owl signals ' : 'Holding pays ') + w.railPay + '×. Tap now for ' + 7*w.railBonus + '×!'
      : 'Tap the train for ' + (7 * w.railBonus) + '× freight and ' + w.rushDuration + 's of double gold.';
    if (w.journey.echo > 0) return 'The rime moth will repeat your peal in ' + Math.ceil(w.journey.echo) + 's.';
    if (w.rush > 0) return 'Gold rush · ' + Math.ceil(w.rush) + 's of double gold';
    if (w.ready) return w.waitingPeaks>1 ? w.waitingPeaks+' peaks ready. Wake one to fill your peal.' : 'A peak is ready. Choose its gift.';
    if (w.yard.ready) return 'The bellship is ready to launch.';
    if (w.yard.aloft) return 'Dawn in ' + timeTxt(w.journey.finished) + ' · Bellship built in ' + timeTxt(w.yard.age);
    if (w.yard.working && this.page===2) {
      const part=w.yard.slowest;
      if (part<0) return 'The last parts are already on the lift.';
      if (w.yard.progress<.06) return 'Deliveries supply the ship. Hire crews to speed up each section.';
      return ['Hull behind · Sootlings and train loads help most.',
        'Canopy behind · Use magnets, moonmoths or sweeps.',
        'Boiler behind · Peal, load the train or add blast pipes.'][part];
    }
    if (w.gate && w.railTime < 5.4) return fmt(w.hopper) + ' / ' + fmt(w.carriage) + ' drops held for the train';
    if (w.railway && w.railTime > 10.8 && w.lastFare) return 'Freight delivered  ·  +' + fmt(w.lastFare) + ' gold';
    if (w.railway && w.railTime > 5.4 && w.railTime < 9.2) {
      if (w.trainBoost) return 'Loaded ' + fmt(w.freight) + ' drops  ·  ' + w.railPay + '× payout';
      return 'Ring when the engine passes under the bell.';
    }
    if (!w.strikes) return 'Ring the bell to rain gold.';
    if (!w.total) return 'Watch the sootlings carry it home.';
    if (!w.levels.ram && w.relayActive) return 'Hotfoot · ' + w.relay + ' of 4 loads · '
      + (w.pulses.length ? 'Spark flying to the bell' : 'The fourth sends a spark');
    if (!w.levels.ram && w.gold >= 8) return 'A ringer strikes for you.';
    if (w.charge >= 100) return w.waiting
      ? fmt(w.hotDrops)+' / '+fmt(w.waiting)+' hot · '+fmt(w.pealBonus)+' bonus drops at '+w.pealPay+'×'
      : 'Peal for ' + fmt(w.pealBonus) + ' bonus drops even on an empty bridge.';
    if (w.waiting >= 18 && w.choices.length === 0) return w.income.sweep
      ? fmt(w.waiting)+' drops waiting · Up to '+w.sweepCapacity+' per sweep'
      : this.prefs.toggle?'Sweep up to '+w.sweepCapacity+' drops at a time.':'Drag from the bell to the heap.';
    if (w.levels.ram === 0) return 'Buy a sootling or save for a ringer.';
    if (w.choices.length === 1 && !w.levels.moth) return 'Machines unlocked. Try a moonmoth.';
    if (w.waiting > w.reserve && w.waiting >= w.load * w.levels.porter * 2) {
      const focus = w.choices[4]===0 ? 'Sootlings and trains' : w.choices[5]===0 ? 'Blast pipes'
        : w.choices[3]===0 ? 'Magnets and sweeps' : w.choices[1]===0 ? 'Moonmoths' : 'Deliveries';
      return focus + ' stoke the forge · ' + fmt(w.hotDrops) + ' of ' + fmt(w.waiting) + ' hot';
    }
    if (w.pealExtra && !w.won) return fmt(w.reserve) + ' embers · ' + fmt(w.pealExtra) + ' extra drops next peal';
    if (w.won) return 'Dawn has come. Open the shipyard or recast.';
    return fmt(w.waiting) + ' on the bridge  ·  ' + fmt(w.value) + ' gold per drop';
  }

  refresh() {
    const w = this.w;
    this.hint.hidden = w.strikes > 0;
    if(!this.hint.hidden)txt(this.ringWords,this.prefs.toggle?'Tap to ring':'Hold to ring');
    this.scoopHint.hidden=!!(w.dawns||w.choices.length||!w.total||w.income.sweep||w.charge>=100||
      w.waiting<(this.scoopHint.hidden?18:7)||w.scoop||w.drops.some(d=>d.kind==='sweep'));
    if(!this.scoopHint.hidden)txt(this.sweepWords,this.prefs.toggle?'Tap to sweep':'Hold to sweep');
    this.signalHint.hidden = !w.canSignal;
    if (w.canSignal) txt(this.signalWords,w.trainBoost === 1 ? 'Tap for ' + 7*w.railBonus + '×' : 'Ring now');
    this.rush.hidden = w.rush <= 0;
    this.reportFlag.hidden=!w.receipt||w.receipt.read;
    if (w.rush > 0) txt(this.rush, '2× ' + Math.ceil(w.rush) + 's');
    this.app.classList.toggle('cf-reduced', this.prefs.reduced);
    this.app.classList.toggle('cf-yard',w.yard.open);
    this.app.classList.toggle('cf-aloft',w.yard.aloft);
    const t=w.journey.town;
    this.letters.hidden=!t.hasMail||!t.post.unread;
    if(!this.letters.hidden)txt(this.count,mailCount(t.post.unread));
    this.bridge.hidden=t.post.active<0;
    if(!this.bridge.hidden)this.bridge.title=addresses[t.post.active].lamp+' · +'+t.post.rank()*25+'% gold · Night Post (N)';
    this.switcher.hidden = w.choices.length < 1;
    this.hopper.hidden = !w.railway;
    if (w.railway) {
      this.hopper.setAttribute('aria-pressed',String(w.gate));
      const fill = Math.floor((w.hopper + w.freight) / w.carriage * 100);
      const paid = w.trainBoost && w.railTime<10.8;
      this.hopper.title = 'Reserve one in three drops for the train · Capacity ' + w.carriage + ' (T)';
      txt(this.held,paid ? 'Train ' + w.railPay + '×' : w.gate ? 'Train ' + fill + '%' : 'Load train');
    }
    this.peal.hidden = !w.strikes;
    this.full.hidden = !w.full;
    this.peal.toggleAttribute('disabled', !w.canPeal);
    this.hearth.hidden=!w.canPeal;
    txt(this.pealValue, w.journey.echo > 0 ? 'Echo' : w.charge >= 100 ? '+' + fmt(w.pealGold) : Math.floor(w.charge) + '%');
    this.peal.title = w.charge >= 100
      ? 'Bank ' + fmt(w.waiting + w.pealBonus) + ' drops for ' + fmt(w.pealGold) + ' gold'
      : 'Ringing and delivering gold charge a peal';
    if(w.canPeal)this.hearth.title='Peal · '+this.peal.title;
    if(w.canSignal)this.engine.title='Signal for ' + 7*w.railBonus + '× freight';
    this.pealFill.style.transform = 'scaleX(' + (w.charge / 100) + ')';
    txt(this.gold, fmt(w.gold));
    txt(this.rate, '+' + rates(w.perSec) + '/s');
    const goal = w.goal;
    const a=w.yard;
    txt(this.objective, a.aloft ? 'Aloft' : a.open ? 'Bellship' : w.won ? 'Dawn' : w.ready ? 'Wake ' + goal.name : goal.name);
    txt(this.target, a.working ? Math.floor(a.progress*100)+'%' : a.ready ? 'Launch' : w.won ? 'Recast' : w.ready ? w.waitingPeaks>1 ? w.waitingPeaks+' ready' : '' : fmt(w.total) + ' / ' + fmt(goal.goal));
    this.progress.style.transform = 'scaleX(' + (a.open?a.progress:w.won?1:Math.min(1,w.total/goal.goal)) + ')';
    this.peak.classList.toggle('cf-ready', w.ready || w.won&&!a.working);
    if (w.ready && this.alertPeak !== w.choices.length) {
      this.alertPeak = w.choices.length;
      this.notify(w.waitingPeaks>1 ? w.waitingPeaks+' peaks ready · Start at '+goal.name : goal.name + ' is ready to wake.');
    }
    for (let i = 0; i < items.length; i++) {
      const key = items[i];
      const entry = this.purchases.get(key)!;
      entry.el.hidden = Math.floor(i / 4) !== this.page;
      if (entry.el.hidden) continue;
      const amount = w.levels[key], cost = price(w.levels, key);
      entry.el.toggleAttribute('disabled', w.gold < cost);
      const size=recruits(key,amount);
      txt(entry.count,'×'+amount);
      txt(entry.group,size>1?' +'+size:'');
      if(key==='moth')setMark(entry.badge,w.choices[1]===0?'gilded':'moth');
      txt(entry.cost, fmt(cost));
      const benefit = tools[key].benefit(amount,w.choices);
      const train = w.railway && (key === 'basket' || key === 'ram') ? ' · Train holds ' + w.previewCarriage(key) + ' drops' : '';
      txt(entry.effect, cost === Infinity ? 'Fully upgraded' : benefit);
      entry.el.title = cost === Infinity ? tools[key].name + ' complete' : benefit + train + ' · ' + fmt(cost) + ' gold';
    }
    this.shipShop.refresh(w,this.page===2);
    const next = this.context();
    if (next !== this.lastNote) { txt(this.note, next); this.lastNote = next; }
    const now = performance.now();
    if (now > this.toastTime) this.toast.hidden = true;
    this.nameplate.hidden = now > this.litUntil || now < this.litUntil - (this.prefs.reduced ? 2460 : 1810);
  }

  resumeWorld(w: Foundry) {
    this.w = w;
    this.audioLabel();
    this.selectPage(w.yard.open?2:0);
    this.alertPeak = -1;
    this.litUntil = 0;
    this.toastTime = 0;
    this.close();
    this.refresh();
  }

  get isOpen() { return this.dialog.open; }
  close() {
    this.dialog.close();
    if (this.pause) this.act.pause(false);
    this.pause = false;
    this.active = undefined;
    this.copy = undefined;
  }

  back() {
    if (this.fromHud) this.close();
    else if (this.active === 'restore') this.open('settings');
    else if (this.active === 'settings' || this.active === 'reset' || this.active === 'ledger' || this.active === 'companions' || this.active === 'help') this.open('menu');
    else this.close();
  }

  private volume(field: 'music' | 'effects', title: string) {
    const input = h('input',{ type: 'range', min: 0, max:100, value:this.prefs[field], 'aria-label':title });
    const value = h('output',{}, this.prefs[field] + '%');
    input.addEventListener('input',() => {
      this.prefs[field] = Number(input.value);
      value.value = input.value + '%';
      this.act.settings();
    });
    return h('label',{class:'cf-volume'},title,input,value);
  }

  private check(field: 'reduced' | 'toggle' | 'mute', name: string) {
    const toggle = h('input', { type:'checkbox', checked:this.prefs[field] });
    toggle.addEventListener('change',() => {
      this.prefs[field] = toggle.checked;
      this.act.settings();
      this.audioLabel();
    });
    return h('label',{class:'cf-check'},toggle,name);
  }

  open(which: Sheet) {
    const w = this.w;
    if(which==='post'&&!w.journey.town.hasMail)return;
    if (which === 'peaks' && w.won) which = w.yard.open ? 'yard' : 'ending';
    this.fromHud=which==='ledger'&&!this.active;
    this.active = which;
    this.act.start();
    if (!this.pause) { this.pause = true; this.act.pause(true); }
    const close = button('cf-close', '', () => this.back());
    close.append(icon(X,20)); close.setAttribute('aria-label','Close');
    const title = h('h2',{id:'cf-sheet-title'});
    const content = h('div', { class:'cf-content' });
    const p = (str:string) => h('p', {}, str);
    const main = (str:string, on:()=>void) => button('cf-action cf-main',str,on);
    const secondary = (str:string, on:()=>void) => button('cf-action',str,on);
    const actions = h('div', {class:'cf-actions'});
    switch (which) {
      case 'menu': {
        title.textContent = 'Chimefall';
        const place = placeAt(w.choices);
        const row = (label: string, next: Sheet, symbol: typeof BookOpen, info = '') => {
          const el = button('cf-accounts','',()=>this.open(next));
          el.append(icon(symbol,18),h('span',{},label),h('span',{},info),icon(ChevronRight,16));
          return el;
        };
        content.append(
          h('button',{type:'button',class:'cf-location cf-lens',onclick:()=>{this.close();this.act.spyglass();}},
            h('span',{},this.act.postcard(place),h('span',{},'Spyglass · Z')),h('div',{},
            h('strong',{},placeNames[place]),
            h('span',{},w.choices.length + ' / 7 peaks · ' + timeTxt(w.age)),
            h('span',{},fmt(w.strikes) + ' strikes · ' + fmt(w.peals) + ' peals'))),
          row('Forge ledger','ledger',BookOpen,w.receipt&&!w.receipt.read?'Last shift':fmt(w.total)+' gold'),
          w.journey.launches ? row('Lantern Run','voyages',Sun,w.journey.atlas.count+' / 3') : '',
          w.journey.launches ? h('button',{type:'button',class:'cf-accounts',onclick:()=>this.act.town()},
            icon(House,18),h('span',{},'Bellwick'),h('span',{},w.journey.town.bells+' / 4 bells'),icon(ChevronRight,16)) : '',
          w.journey.town.hasMail ? row('Night Post','post',Mail,w.journey.town.post.unread
            ?mailCount(w.journey.town.post.unread):addresses[w.journey.town.post.active]?.lamp||'Lamps') : '',
          w.journey.seen.length ? row('Companions','companions',Sparkles,w.journey.commissions.newest?'New colors':w.journey.seen.length + ' / 4') : '',
          row('How to play','help',CircleHelp),
          row('Settings','settings',Settings2));
        const reset = secondary('New game', () => this.open('reset'));
        reset.prepend(icon(RotateCcw,16));
        actions.append(main('Resume', () => this.close()),reset);
        break;
      }
      case 'post': {
        title.textContent='Night Post';
        content.append(mailroom(w,actions,this.act.post,()=>this.open('voyages')));
        break;
      }
      case 'voyages': {
        title.textContent='Lantern Run';
        content.append(chart(w.journey.atlas,this.act.board));
        actions.append(secondary('Back to valley',()=>this.close()));
        break;
      }
      case 'companions': {
        title.textContent = 'Companions';
        content.append(p(w.journey.launches
          ? 'Each companion can earn a sail and pennant. Progress carries across climbs.'
          : 'Visit a valley to meet its companion. Take one with you when you recast the bell.'),
          roost(w,undefined,this.act.wear));
        if (w.journey.best) content.append(h('div',{class:'cf-stats'},'Fastest dawn · ' + timeTxt(w.journey.best)));
        actions.append(main('Done',()=>this.open('menu')));
        break;
      }
      case 'help': {
        title.textContent = 'How to play';
        const key = (keys: string, tip: string) => h('div',{class:'cf-key'},h('kbd',{},keys),h('span',{},tip));
        content.append(p('Earn gold to wake seven peaks. Spending never sets you back.'),
          key('Space','Hold the bell to make gold fall. Sootlings carry it to the forge.'),
          key('S','Hold the heap or drag down from the bell to sweep loose gold home.'),
          key('P','Tap the glowing forge or Peal to clear the heap. Each delivery stores one ember per drop. Each ember heats one drop for ' + w.pealPay + '× gold. Cool drops pay base value. A peal always adds gold, plus an extra drop per two unused embers.'),
          key('1–4','Buy from left to right. A ringer keeps the bell moving. Larger crews hire in teams at the price shown.'),
          w.choices.length ? key('M',w.yard.open?'Cycle through the crew, machines and shipyard.':'Switch between crew and machines.') : '',
          w.railway ? key('T','Load train reserves a third of new drops for freight. Trains pay ' + 2*w.railBonus + '×. Hold the bell for ' + 4*w.railBonus + '× or tap the bell or train as they line up for ' + 7*w.railBonus + '× and ' + w.rushDuration + ' seconds of double gold.') : '',
          w.journey.launches ? key('1–3','On a Lantern Run, choose a bench to send both helpers. Space or 4 doubles work briefly. Escape returns to the valley.') : '',
          w.journey.launches ? key('Z','In Bellwick, choose a street with 1–4 and press Z for a closer look. Signal the glowing train with Space for double supplies.') : '',
          w.journey.town.hasMail ? key('N','Night Post delivers letters from lit islands. Light a row of lamps on the bridge to earn extra gold, even away. Switch at any time.') : '',
          key('Z','Watch a worker through the spyglass. Drag to explore and use the arrows to change views. Each peak adds a light you can play by touch or number key.'),
          key('Esc','Open or close the menu. Tab moves focus between controls.'));
        actions.append(main('Done',()=>this.open('menu')));
        break;
      }
      case 'ledger':
        title.textContent = 'Forge ledger';
        content.tabIndex=0;
        content.append(book(w));
        actions.append(main('Done',()=>this.back()));
        break;
      case 'settings': {
        title.textContent = 'Settings';
        const input = h('input',{type:'file',accept:'.json,application/json',hidden:true});
        const message = h('p',{class:'cf-alert',role:'alert',hidden:true});
        input.addEventListener('change',async()=>{
          const file = input.files?.[0];
          if (!file) return;
          const result = await loadFile(file,this.prefs).catch((e: unknown) => {
            message.hidden = false;
            message.textContent = e instanceof Error ? e.message : 'Unable to open that file.';
          });
          input.value = '';
          if (!result || !input.isConnected || this.active !== 'settings') return;
          this.copy = result.world;
          this.open('restore');
        });
          content.append(this.volume('music','Music'), this.volume('effects','Effects'),
            h('small',{class:'cf-credits'},'Nightshift and Lantern · Original music with Sound'),
          this.check('mute','Mute all sound'),this.check('reduced','Reduce motion'),this.check('toggle','Tap once to keep ringing or sweeping'),
          p(this.act.saveHint()),p('The crew works up to eight hours while you are away.'),input,message);
        actions.append(main('Done',() => this.open('menu')),secondary('Save a copy',this.act.backup),
          secondary('Restore copy',()=>input.click()));
        break;
      }
      case 'restore': {
        const copy=this.copy;
        if (!copy) { this.open('settings'); return; }
        title.textContent='Restore this copy?';
        content.append(
          h('div',{class:'cf-location'},this.act.postcard(placeAt(copy.choices)),
            h('div',{},h('strong',{},placeNames[placeAt(copy.choices)]),
              h('span',{},fmt(copy.total) + ' earned · ' + copy.choices.length + ' / 7 peaks'),
              h('span',{},fmt(copy.dawns) + ' recasts · ' + timeTxt(copy.age)))),
          p('Restoring replaces your progress on this device. Your current sound and motion settings stay the same.'));
        actions.append(main('Cancel',()=>this.open('settings')),secondary('Save current',this.act.backup),
          secondary('Restore',()=>this.act.restore(copy)));
        break;
      }
      case 'reset': case 'recast': {
        const recast = which === 'recast';
        title.textContent = recast ? 'Recast the bell?' : 'Start over?';
        let selected: Branch | undefined;
        if (recast) {
          content.classList.toggle('cf-commission',!!w.journey.launches);
          content.append(p('Choose a companion. Start with ' + fmt(w.dawns + 2) + ' gold per drop.'
            + (w.journey.launches ? ' A free ringer works from the start, even while you’re away.' : '')),
            roost(w,id=>{selected=id}));
        } else {
          content.append(p('This will erase your crew, gifts, companions and all previous dawns on this device.'));
        }
        actions.append(main('Keep playing', () => this.close()),secondary(recast ? 'Recast' : 'Erase save', () => {
          if (!recast || selected) this.act.reset(selected);
        }));
        break;
      }
      case 'peaks': {
        title.textContent = w.ready ? 'Wake ' + w.goal.name : 'Seven peaks';
        if (w.ready) {
          const travel = destination(w.choices.length,0);
          content.append(p(w.choices.length === 6 ? 'The last peak is listening. Send your song across the valley.'
            : w.waitingPeaks>1 ? w.waitingPeaks+' peaks ready. This gift fills Peal. Use it or keep climbing.'+(travel?' Each route brings a companion.':'')
            : travel ? 'Choose a route. Keep its gift until dawn and meet a companion for your next climb.'
            : 'Choose a gift for the rest of this climb.'));
          const detail = giftContext(w);
          if (detail) content.append(p(detail));
          const choice = (s: 0 | 1) => {
            const option = s ? w.goal.right : w.goal.left;
            const el = button('cf-choice','',() => this.act.choose(s));
            const place = destination(w.choices.length,s);
            if (place) {
              el.classList.add('cf-route');
              el.append(this.act.postcard(place),
                h('span',{class:'cf-route-copy'},
                  h('span',{class:'cf-place'},placeNames[place]),
                  h('strong',{},option[0]),h('span',{},option[1])));
            } else {
              el.classList.add('cf-gift');
              el.append(miniature(w.choices.length,s),h('span',{class:'cf-route-copy'},
                h('strong',{},option[0]),h('span',{},giftEffect(w,s))));
            }
            return el;
          };
          if (w.choices.length < 6) content.append(h('div',{class:'cf-choices'},choice(0),choice(1)));
          else actions.append(main('Call the dawn',() => this.act.choose(0)));
        } else {
          content.append(p('Wake each peak to choose a gift. All earned gold counts, even after you spend it.'));
          const list=h('div',{class:'cf-summits'});
          for (let i = 0; i < peaks.length; i++) {
            const peak = peaks[i], gift = w.choices[i];
            list.append(h('div',{class:'cf-row'},icon(gift == null ? Mountain : Check,16),
              h('strong',{},peak.name),h('span',{},gift == null ? fmt(peak.goal) + ' gold' : (gift ? peak.right : peak.left)[0])));
          }
          content.append(list);
          actions.append(main('Continue',() => this.close()));
          if(w.choices.length)actions.append(secondary('Play the lights',()=>{this.close();this.act.spyglass(true);}));
        }
        break;
      }
      case 'yard': {
        title.textContent=w.yard.aloft ? w.journey.launches===1 ? 'First flight' : 'Flight '+fmt(w.journey.launches) : 'The bellship';
        content.append(plans(w));
        if (w.yard.ready) actions.append(main('Launch',this.act.launch));
        else actions.append(main(w.yard.working?'Shipyard':'Keep playing',()=>{
          this.close();
          if (w.yard.working) this.showYard();
        }));
        if(w.canReplay && !this.prefs.reduced)actions.append(secondary('Replay flight',this.act.replay));
        if(w.yard.aloft)actions.append(secondary('Lantern Run',()=>this.open('voyages')));
        actions.append(secondary('Recast the bell',()=>this.open('recast')));
        break;
      }
      case 'ending': {
        title.textContent = 'The valley sings';
        content.append(icon(Sun,42,'cf-sun'), p('Seven flames burn on the skyline. Even the smallest sootling has a place in the morning chorus.'),
          h('div',{class:'cf-stats'},fmt(w.total) + ' gold · ' + fmt(w.delivered) + ' drops · ' + fmt(w.peals) + ' peals · ' + timeTxt(w.journey.finished || w.age)),
          p('Build a bellship from your next deliveries, or recast now and take a companion with you. ' + w.journey.seen.length + ' of 4 found.'));
        actions.append(main('Open shipyard',this.act.beginYard),secondary('Stay a while',() => this.close()),secondary('Recast the bell',() => this.open('recast')));
        break;
      }
    }
    this.dialog.replaceChildren(h('div',{class:'cf-title'},title,close),content,actions);
    if (!this.dialog.open) this.dialog.showModal();
    this.dialog.scrollTop = 0;
    const next=content.querySelector<HTMLButtonElement>('button[data-next]');
    (next ?? content.querySelector<HTMLButtonElement>('button[aria-pressed=true]') ?? content.querySelector('button') ?? actions.querySelector('button') ?? close).focus({preventScroll:true});
    if(next && next.dataset.course!=='0')next.scrollIntoView({block:'nearest'});
  }
}
