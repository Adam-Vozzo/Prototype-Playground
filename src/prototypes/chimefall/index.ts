import { useStyles } from '../../lib/dom';
import { hapticTick } from '../../lib/haptics';
import type { MountFn } from '../../types';
import css from './style.css?inline';
import { BELL, Foundry, STEP, START, FLOOR, HEARTH } from './world.ts';
import { carX, CAR_Y } from './rail.ts';
import { fmt, price, tools } from './catalogue.ts';
import { Scene } from './scene.ts';
import { Spyglass } from './spyglass.ts';
import { beacon } from './beacons.ts';
import { sections } from './yard.ts';
import { companions } from './companions.ts';
import { commissions } from './commissions.ts';
import { destination, placeAt, placeNames } from './places.ts';
import { tuning } from './settings.ts';
import { Interface } from './interface.ts';
import { Navigation } from './navigation.ts';
import { Civic } from './civic.ts';
import {addresses} from './nightpost.ts';
import {mailCount} from './mailroom.ts';
import { Sound, type Settings } from './sound.ts';
import { sleepShift } from './save.ts';
import { SaveStore, saveAdvice, saveFile } from './storage.ts';

export const mount: MountFn = (root, { signal }) => {
  useStyles(css, signal);
  const preferences: Settings = {
    effects: 73, music: 54, mute: false,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, toggle: false,
  };
  const storage = new SaveStore();
  const saved = storage.read(preferences);
  let world = saved?.world ?? new Foundry();
  const lastReport=world.receipt;
  const carried = saved ? sleepShift(world, (Date.now() - saved.time) / 1000) : 0;
  const store = (replace = false) => {
    const previous = storage.state;
    const incoming = storage.write(world,preferences,replace);
    if (incoming) {
      acceptNewer(incoming);
      return;
    }
    if (previous !== storage.state && storage.state !== 'local') ui.notify(saveAdvice[storage.state],6);
  };
  const sound = new Sound(signal, preferences);
  let pressed: 'bell' | 'sweep' | undefined;
  let pointer: number | undefined;
  let cursor = BELL;
  let active = true;
  let paused = false;
  let saveTime = 0;
  let hiddenAt = document.hidden ? Date.now() : 0;
  let ending = 0;
  const release = () => { pressed = undefined; pointer = undefined; };
  const ui = new Interface(world, preferences, {
    spyglass(lights){sound.start();glass.open(world,lights);},
    purchase(key) {
      sound.start();
      if (!world.buy(key)) {
        const cost = price(world.levels,key);
        ui.notify(cost === Infinity ? 'Already fully upgraded' : fmt(cost - world.gold) + ' more gold needed');
        return;
      }
      if (key === 'ram' && world.levels.ram === 3) resize();
      if (world.levels[key] === tools[key].initial + 1) ui.notify(tools[key].benefit(world.levels[key] - 1,world.choices), 1.5);
      store();
    },
    choose(side) {
      ui.close();
      const peak = world.goal;
      if (!world.choose(side)) return;
      sound.locate(placeAt(world.choices));
      const point=beacon(world.choices.length - 1,world.choices);
      ui.lightPeak(peak.name,scene.x(point.x),scene.y(point.y+11));
      const place = destination(world.choices.length - 1, side);
      const gift = (side ? peak.right : peak.left)[0];
      ui.refresh();
      ui.notify(world.won ? 'The valley wakes' : place ? placeNames[place] + ' · ' + gift
        : world.choices.length === 2 && world.journey.active !== 'city' ? 'Freight unlocked. Load the train for double pay.' : gift + ' · Peal ready');
      if (world.won) ending = 2.7;
      store();
    },
    beginYard() {
      ui.close();
      if (!world.openYard()) return;
      resize();
      ui.showYard();
      ui.notify('Deliveries build your bellship. Hire workers to speed up a section.',4.5);
      store();
    },
    hire(index) {
      sound.start();
      if (!world.hire(index)) return;
      ui.notify(sections[index].trade + ' · ' + world.yard.rate(index) + '× speed',1.5);
      ui.refresh();
      store();
    },
    launch() {
      if (ui.isOpen) ui.close();
      sound.start();
      if (!world.launch()) return;
      ui.notify(world.journey.launches===1 ? 'First flight! A free ringer works from the start of every future climb.'
        : world.journey.commissions.complete ? 'All four colors fly together! Choose Aloft to see your time.'
        : world.journey.flightRecord ? 'New flight record! Choose Aloft to see your time.'
        : 'Flight ' + fmt(world.journey.launches) + ' · The bellship sails at dawn.',5.8);
      ui.refresh();
      store();
    },
    replay() {
      ui.close();
      sound.start();
      if(world.replayFlight())store();
    },
    board(index) {
      ui.close();
      release();
      sound.start();
      nav.board(world,index);
      if(nav.active)sound.travel(index);
    },
    town(){
      ui.close();
      release();
      sound.start();
      city.open(world);
      if(city.active)sound.bellwick();
    },
    post(lamp,order){
      const t=world.journey.town,p=t.post;
      if(!t.hasMail)return;
      const waiting=p.unread;
      const route=p.send(order),light=p.light(lamp);
      ui.close();
      if(light){
        sound.start();
        scene.post.call(p,waiting,preferences.reduced);
        ui.notify(addresses[lamp].lamp+' · +'+25*p.rank()+'% gold from '+addresses[lamp].for.toLowerCase()+'.',waiting&&!preferences.reduced?1.88:2.4);
        if(!preferences.reduced)hapticTick();
      }else if(route){
        ui.notify(order<0?'The Bellship will visit every lit island in turn.':'Next flights · '+addresses[order].name);
      }
      ui.refresh();
      if(route||light)store();
    },
    reset(id) {
      if (!id) { resumeGame(new Foundry()); return; }
      const fresh = world.recast(id);
      if (!fresh) return;
      resumeGame(fresh);
      ui.notify(companions[id].name + ' joins the crew · ' + fresh.value + ' gold per drop',3.5);
    },
    wear(id) {
      if(!world.journey.commissions.wear(id))return;
      scene.draw(world,0,pressed==='sweep'?cursor:undefined,pressed==='bell');
      store();
    },
    saveHint: () => saveAdvice[storage.state],
    backup: () => saveFile(world,preferences),
    restore(w) { resumeGame(w); ui.notify('Your saved foundry is ready.'); },
    peal() {
      sound.start();
      if (world.peal()) {
        ui.clearNotice();
        if (!preferences.reduced) hapticTick();
        ui.refresh();
      } else ui.notify('Keep ringing and delivering gold to charge a peal.');
    },
    gate() {
      if (!world.railway) return;
      sound.start();
      if (world.toggleGate()) {
        ui.notify(world.gate ? 'Saving one in three drops for the train · Capacity ' + world.carriage : 'New drops go to the bridge.');
        ui.refresh();
        store();
      }
    },
    pause(on) { paused = on; release(); sound.pause(on || document.hidden); },
    settings() {
      scene.reduced = preferences.reduced;
      release();
      sound.start();
      sound.levels();
      store();
      ui.refresh();
    },
    start() { sound.start(); },
    postcard: place => scene.vista.postcard(place),
  });

  const scene = new Scene(ui.canvas, preferences.reduced);
  const glass=new Spyglass(ui.app,scene,{
    ring(id,single){press('bell',id);if(single&&!preferences.toggle)release();},
    signal:()=>signalEngine(),
    resize:()=>{if(active)resize();},
    click:photo=>sound.play('lens',glass.ear.center,photo?1:0),
    fire:()=>sound.play('stoke',139,1),
    chime:(i,x)=>sound.play('chime',x,i),
    release,
    peal:()=>{if(world.canPeal)ui.playPeal();},
  });
  sound.listen=()=>glass.active?glass.ear:undefined;
  const nav = new Navigation(ui.app,preferences,{
    save:()=>store(),
    audio:()=>{
      ui.audioLabel();
      sound.start(); sound.levels();
      store();
    },
    leave(chart){
      nav.close();
      sound.travel();
      release();
      ui.refresh();
      resize();
      store();
      if(chart)ui.open('voyages');
    },
    cue(key,side,delay){
      const x=207+(side-1)*86;
      sound.play(key,x,1,x,delay);
    },
  });
  const city = new Civic(ui.app,preferences,{
    save:()=>store(),
    post(){
      city.close();release();
      sound.locate(placeAt(world.choices));
      ui.refresh();resize();store();
      ui.open(world.journey.town.hasMail?'post':'voyages');
    },
    audio:()=>{
      ui.audioLabel();
      sound.start();sound.levels();
      store();
    },
    leave(){
      city.close();
      release();
      sound.locate(placeAt(world.choices));
      ui.refresh();
      resize();
      store();
    },
    cue:(key,x,power,end)=>sound.play(key,x,power,end),
  });
  scene.swift.onTakeoff = x => sound.play('bird',x,1);
  scene.striker.onPull=(x,power)=>sound.play('haul',x,power);
  scene.post.cue=(event,x,power)=>sound.play(event,x,power);
  function acceptNewer(save: { world: Foundry, time: number }) {
    release();
    if (!document.hidden) {
      sleepShift(save.world,(Date.now()-save.time)/1000);
      hiddenAt = 0;
    } else hiddenAt = save.time;
    scene.reduced = preferences.reduced;
    sound.levels();
    resumeGame(save.world,false);
    ui.notify('Picked up your latest foundry from another tab.',4.2);
  }
  function resumeGame(next: Foundry, replace = true) {
    glass.close();
    nav.close();
    city.close();
    sound.travel();
    world = next;
    connect();
    ending = 0;
    ui.resumeWorld(world);
    resize();
    if (replace) store(true);
  }
  function connect() {
    scene.reset();
    sound.locate(placeAt(world.choices));
    world.emit = (event,x,y,power) => {
      if(nav.active||city.active)return;
      scene.effect(event,x,y,power);
      if (event === 'section') ui.notify(power===4 ? 'Your bellship is ready to fly.' : sections[power-1].name + ' complete!',2.8);
      if (event==='stitch' && power===2 && world.journey.active) {
        ui.notify(commissions[world.journey.active].title+' earned! Fly your colors in Companions.',5.2);
      }
      const answer = event === 'wake' || event === 'finale' ? beacon(power-1,world.choices).x : x;
      sound.play(event,x,power,answer);
      if(event==='bank'&&world.raised&&world.lastTip===world.age&&x===HEARTH-5)
        sound.play('shutter',x,power);
    };
  }
  root.append(ui.app);
  connect();
  let removePanel: (() => void) | undefined;
  if (import.meta.env.MODE !== 'production' && tuning.test) {
    ui.app.classList.add('cf-studio');
    const stamp = document.createElement('span');
    stamp.className = 'cf-stamp';
    stamp.textContent = tuning.build;
    ui.stage.append(stamp);
    void import('./studio/tuning-panel.js').then(({ showTuningPanel }) => {
      if (!active || signal.aborted) return;
      const panel = showTuningPanel(tuning, { parent: ui.app, place: () => placeNames[placeAt(world.choices)] });
      removePanel = () => panel.remove();
    });
  }
  const trackTrain = () => {
    const enabled=world.canSignal;
    if(ui.engine.hidden===enabled)ui.engine.hidden=!enabled;
    if(enabled)ui.engine.style.left=scene.x(Math.round(carX(world.railTime))-18)+'px';
  };
  const resize = () => {
    city.resize();
    nav.resize();
    scene.resize(ui.canvas.clientWidth,ui.canvas.clientHeight,world.levels.ram > 2,world.yard.open,glass.active);
    glass.resize();
    const place = (el: HTMLElement, x: number, y: number, w: number, h: number) => {
      el.style.left = scene.x(x) + 'px';
      el.style.top = scene.y(y) + 'px';
      el.style.width = scene.x(x+w) - scene.x(x) + 'px';
      el.style.height = scene.y(y+h) - scene.y(y) + 'px';
    };
    place(ui.strike,BELL-45,28,90,92);
    place(ui.sweep,START - 13,120,175,FLOOR - 107);
    place(ui.hearth,HEARTH-30,122,44,45);
    place(ui.bridge,147,188,160,20);
    place(ui.engine,0,CAR_Y-20,68,31);
    trackTrain();
    scene.draw(world,0,pressed==='sweep'?cursor:undefined,pressed==='bell');
  };
  const observer = new ResizeObserver(resize);
  observer.observe(ui.canvas);
  resize();
  if (saved) store();
  if (storage.state !== 'local') ui.notify(saveAdvice[storage.state],6);
  else if (carried > 0||world.receipt!==lastReport) ui.notify(awayMessage(carried,world.receipt!==lastReport),5);
  function awayMessage(amount:number,hasReport:boolean){
    const town=world.journey.town;
    if(hasReport)return 'Away shift · +'+fmt(amount)+' gold. Tap your gold for the report.';
    return town.hasMail&&town.post.unread
      ?'Away shift · '+fmt(amount)+' gold · '+mailCount(town.post.unread)+' waiting'
      :'Your crew earned '+fmt(amount)+' gold while you were away.';
  }

  const carryOn = () => {
    if (pressed === 'bell') world.strike();
    if (pressed === 'sweep') world.sweep(cursor);
  };

  const press = (kind: 'bell'|'sweep', id?: number) => {
    if (paused) return;
    sound.start();
    // In tap-to-toggle mode the player still needs a fresh press to signal a
    // passing train. Keep the bell running when that tap upgrades the fare.
    if (preferences.toggle && pressed === kind && !(kind === 'bell' && world.canSignal)) {
      release();
      return;
    }
    pointer = id;
    pressed = kind;
    if (kind === 'bell') world.strike(true, true);
    else {
      scene.scoop.point(cursor);
      world.sweep(cursor);
    }
    ui.refresh();
  };

  const down = (el: HTMLButtonElement, what: 'bell'|'sweep') => {
    el.addEventListener('pointerdown',e => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      cursor = scene.world(e.clientX,e.clientY).x;
      press(what, e.pointerId);
    }, {signal});
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== pointer || !pressed || preferences.toggle) return;
      const pos = scene.world(e.clientX,e.clientY);
      cursor = pos.x;
      if (pos.y > 121&&pressed!=='sweep') {
        pressed='sweep';
        scene.scoop.point(cursor);
        world.sweep(cursor);
      }
      if (pos.y < 110 && Math.abs(pos.x - BELL) < 52) pressed = 'bell';
    }, {signal});
    el.addEventListener('click',e => {
      if (e.detail !== 0) return;
      cursor=BELL;
      press(what);
      if (!preferences.toggle) release();
    }, {signal});
  };
  down(ui.strike,'bell'); down(ui.sweep,'sweep');
  // A single tap should never interrupt a held key or leave a toggle running.
  function signalEngine(){
    if(paused||!world.canSignal)return;
    sound.start();
    world.strike(true,true);
    trackTrain();
    if(!preferences.reduced)hapticTick();
    ui.refresh();
  }
  ui.engine.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    e.preventDefault();
    signalEngine();
  },{signal});
  ui.hearth.addEventListener('pointerdown',e=>{
    if(paused||e.button!==0||!e.isPrimary||!world.canPeal)return;
    e.preventDefault();
    ui.playPeal();
  },{signal});
  // A mouse purchase must not turn the next Space into another purchase.
  // Leave keyboard and assistive activations focused for continued navigation.
  ui.app.addEventListener('click', e => {
    if (!e.detail || !(e.target instanceof Element)) return;
    const button = e.target.closest('button');
    if (button === document.activeElement) button?.blur();
  }, {capture:true,signal});
  window.addEventListener('pointerup',e => {
    if (e.pointerId === pointer && !preferences.toggle) release();
  },{signal});
  window.addEventListener('pointercancel',e => { if (e.pointerId === pointer) release(); },{signal});
  window.addEventListener('blur',release,{signal});
  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || ui.isOpen) return;
    if(glass.active){glass.key(e);return;}
    if(city.active){
      if(e.code==='Space'&&document.activeElement?.matches('button:focus-visible'))return;
      if(/^(?:Space|Escape|KeyZ|KeyN|KeyF|Digit[1-4])$/.test(e.code)){
        e.preventDefault();
        if(!e.repeat)city.key(e.code);
      }
      return;
    }
    if(nav.active) {
      if(e.code==='Space' && document.activeElement?.matches('button:focus-visible')) return;
      if(/^(?:Space|Escape|Digit[1-4])$/.test(e.code)) {
        e.preventDefault();
        if(!e.repeat)nav.key(e.code);
      }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); ui.open('menu'); return; }
    if(e.code==='KeyZ'){e.preventDefault();if(!e.repeat){sound.start();glass.open(world);}return;}
    if(e.code==='KeyN'&&world.journey.town.hasMail){e.preventDefault();if(!e.repeat)ui.open('post');return;}
    const focused = document.activeElement;
    if (e.code === 'Space' && focused instanceof HTMLButtonElement && focused.matches(':focus-visible')) return;
    if (!['Space','KeyS','KeyP','KeyT','KeyM','Digit1','Digit2','Digit3','Digit4'].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Space') press('bell');
    else if (e.code === 'KeyS') { cursor = BELL; press('sweep'); }
    else if (e.code === 'KeyP') ui.playPeal();
    else if (e.code === 'KeyM') ui.flip();
    else if (e.code === 'KeyT') ui.toggleGate();
    else ui.shortcut(Number(e.code.slice(-1)) - 1);
  }, {signal});
  window.addEventListener('keyup',e => {
    if (!preferences.toggle && ((e.code === 'Space' && pressed === 'bell') || (e.code === 'KeyS' && pressed === 'sweep'))) release();
  }, {signal});

  let prev = performance.now(), acc = 0, refresh = 0, id = 0;
  const loop = (now:number) => {
    if (!active) return;
    const dt = Math.max(0, Math.min(.2,(now - prev) / 1000));
    prev = now;
    if (!paused && !document.hidden) {
      acc += dt;
      while (acc >= STEP) {
        carryOn();
        world.step();
        nav.step(STEP);
        acc -= STEP;
      }
      if(city.active)city.draw(dt);
      else if(nav.active)nav.draw(dt);
      else {
        scene.draw(world,dt,pressed==='sweep'?cursor:undefined,pressed==='bell');
        if(glass.active)glass.draw(dt);
        trackTrain();
      }
      refresh += dt;
      saveTime += dt;
      if (refresh >= .075) { if(!nav.active&&!city.active)ui.refresh(); refresh = 0; }
      if (saveTime > 5) { store(); saveTime = 0; }
      if (!nav.active && !city.active && ending > 0) {
        ending -= dt;
        if (ending <= 0) {glass.close();ui.open('ending');}
      }
    }
    id = requestAnimationFrame(loop);
  };
  id = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange',() => {
    release();
    if (document.hidden) {
      hiddenAt = paused ? 0 : Date.now();
      store();
    } else if (hiddenAt) {
      const incoming = storage.newer(preferences);
      if (incoming) acceptNewer(incoming);
      else {
        const previous=world.receipt;
        const gain = sleepShift(world, (Date.now() - hiddenAt) / 1000);
        if (gain > 0||world.receipt!==previous) {
          glass.close();ui.notify(awayMessage(gain,world.receipt!==previous),4.5);
          store();
        }
      }
      hiddenAt = 0; prev = performance.now();
    }
    sound.pause(document.hidden || paused);
  },{signal});
  window.addEventListener('focus',()=>{
    if (document.hidden || paused || hiddenAt) return;
    const incoming = storage.newer(preferences);
    if (incoming) acceptNewer(incoming);
  },{signal});
  window.addEventListener('pagehide',()=>{ if (!document.hidden) store(); },{signal});
  return () => {
    active = false;
    glass.close();
    cancelAnimationFrame(id);
    observer.disconnect();
    removePanel?.();
    if (!document.hidden) store();
    ui.app.remove();
  };
};
