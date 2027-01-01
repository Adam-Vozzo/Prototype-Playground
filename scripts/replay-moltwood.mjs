// Record a deterministic input pass under a small shared CPU quota. No changes to game state.
// Use the capture edition. Keep the ordinary renderer and Web Audio graph. A stepped RAF
// supplies 60 game frames per second and an offline Web Audio buffer supplies stereo samples.
// The native-size movie omits HTML overlays. The separate 1280x720 stills include them.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { route } from './route-moltwood.mjs';
import { wildRoute } from './wild-route-moltwood.mjs';
import { wireMeter,listenToFight,packWav,reportMix,listeningCopy } from './listen-moltwood.mjs';
import { layer } from '../src/prototypes/moltwood/mix.ts';
import { CROSSING } from '../src/prototypes/moltwood/lantern.ts';
const seed = Number(process.argv[2]) || 25;
const take = process.argv[3] || 'winter';
if(!/^[.\w-]+$/.test(take))throw Error('Invalid take label');
const portrait=take.startsWith('portrait-');
const from = portrait?take.slice('portrait-'.length):take==='tide-break'?'tide-turn':take==='lantern-pair'?'lantern':take.startsWith('rescue-')?'rescue':take;
const duration = Math.min(14, Math.max(2, Number(process.argv[4]) || 10));
const quiet = portrait || process.argv.includes('--stills');
const listen=process.argv.find(v=>v.startsWith('--listen='))?.slice(9);
if(listen && !/^[\w-]+$/.test(listen))throw Error('Invalid meter label');
if(quiet&&listen)throw Error('Choose --stills or --listen separately.');
const isolates=process.argv.find(t=>t.startsWith('--isolate='))?.slice(10).split(',')??[];
if(isolates.length>4||isolates.some(t=>!listen||!/^\w+$/.test(t)))throw Error('Choose 1–4 event or actor names with --listen.');
const dir = 'moltwood.local/'+(listen?'mix-'+listen+'-':'record-')+seed+'-'+take;
const fps = 20;
const path = pathToFileURL('moltwood.local/capture.html').href + '?seed=' + seed;
const browser = await chromium.launch({args:['--mute-audio']});
await mkdir(dir + '/frames', {recursive:true});
try {
  const page = await browser.newPage({ viewport:{width:1280,height:720} });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const next = new Map();
    let id = 0, frame = 0;
    window.requestAnimationFrame = callback => {
      next.set(++id,callback);
      return id;
    };
    window.cancelAnimationFrame = key => next.delete(key);
    window.advanceFrame = () => {
      const current = [...next.values()];
      next.clear();
      const now = 1000 + ++frame * (1000 / 60);
      for (const callback of current) callback(now);
    };
  });
  await page.goto(path);
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(n=>{window.gildDistance=n;},CROSSING);
  await page.evaluate('window.playRoute = (' + route.toString() + ')');
  await page.evaluate('window.wildRoute = (' + wildRoute.toString() + ')');
  if(listen)await page.evaluate('window.wireMeter = ('+wireMeter.toString()+'); window.audioLayer = ('+layer.toString()+')');
  const pre = await page.evaluate(({from,duration,quiet,take,listen,isolates}) => {
    const form=from.startsWith('wild-')?from.slice(5):null;
    const {view,sound} = window.moltwood;
    const held = new Set(), log = [];
    const key = (code,down) => {
      if (code==='Space') log.push([frame,'pounce']);
      const key = code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : code.slice(5);
      const e = new KeyboardEvent(down ? 'keydown' : 'keyup',{ code, key, cancelable:true, bubbles:true });
      document.dispatchEvent(e);
    };
    const tap = code => { key(code,true); key(code,false); };
    const steer = direction => {
      for (const code of held) if (!direction.includes(code)) {
        key(code,false); held.delete(code); log.push([frame,code,'up']);
      }
      for (const code of direction) if (!held.has(code)) {
        key(code,true); held.add(code); log.push([frame,code,'down']);
      }
    };
    const unlock = sound.unlock.bind(sound), draw = view.frame.bind(view);
    // Advance off-screen frames without painting. All timers and encounters still run.
    sound.unlock = () => {};
    view.frame = () => {};
    let frame = 0, score = 'song';
    const offsets = {song:0,hunt:0,wild:0};
    const step = () => {
      const g = window.moltwood.game;
      if (frame % 5 === 0 || g.phase !== 'roam') {
        let out = form && g.wild ? window.wildRoute(g,form,window.playRoute) : window.playRoute(g,from);
        if(form && !g.wild && g.phase==='won')out={again:true};
        if (from.startsWith('echo') && !g.echo && g.phase==='won') out = { challenge:true };
        if (from==='lantern' && !g.lantern && g.phase==='won') out={challenge:true,lights:true};
        if(from.startsWith('tide')&&!g.tide&&g.phase==='won')out={challenge:true,coast:true};
        if (from === 'orchard' && !window.replay) {
          if (g.phase==='roam') {
            const h = g.hero, east = h.x < 1242, north = !east && h.y > 525;
            out = { dx:Number(east), dy:-Number(north),
              leap:h.level > 0 && h.recharge <= .05 && ((east && h.x < 1180) || (north && h.y > 575)) };
          } else if (g.phase==='molt') {
            out = {choice:Math.max(0,g.options.indexOf('tongue'))+1};
          }
        }
        if (out.choice) {
          steer([]); tap('Digit'+out.choice);
          log.push([frame,'molt',out.choice]);
        } else if(out.redraw) {
          steer([]);tap('KeyR');
          log.push([frame,'redraw']);
        } else if(out.again) {
          steer([]);
          const pin={Hunter:'Briar horns',Skipper:'Silk wings',Gatherer:'Silk whiskers',Keeper:'Lotus shell'}[form];
          document.querySelector('.mw-end .mw-violet').click();
          document.querySelector('.mw-pins button[title="'+pin+'"]')?.click();
          document.querySelector('.mw-back-trails').click();
          Array.from(document.querySelectorAll('.mw-end button')).find(b=>b.textContent==='Same seed').click();
          log.push([frame,'second spring',form]);
        } else if (out.challenge) {
          steer([]);
          document.querySelector('.mw-end .mw-violet').click();
          // Choose the same seed for a repeatable second run. Victory and parts
          // were all earned using the keyboard policy in the previous grove.
          const random=Math.random;
          try {
            Math.random=()=>g.seed/2147483647;
            document.querySelector(out.coast?'.mw-tide-trail':out.lights?'.mw-light-trail':'.mw-follow').click();
          } finally { Math.random=random; }
          log.push([frame,'challenge']);
        } else if (out.winter) {
          steer([]);
          document.querySelector('.mw-ice').click();
          log.push([frame,'winter']);
        } else if (out.stop) {
          steer([]);
        } else if (!out.wait) {
          const keys = [];
          if (Math.abs(out.dx)>.37) keys.push(out.dx > 0 ? 'KeyD':'KeyA');
          if (Math.abs(out.dy)>.37) keys.push(out.dy > 0 ? 'KeyS':'KeyW');
          steer(keys);
          if (out.leap) tap('Space');
        }
      }
      window.advanceFrame();
      if (window.replay) window.replay.seconds += 1/60;
      else {
        const next = g.phase === 'molt' ? score : g.phase !== 'roam' ? 'song' :
          g.boss || g.timer <= 7 ? 'hunt' : g.winter || g.day === 1 ? 'wild' : 'song';
        if (next === 'hunt' && next !== score) offsets.hunt = 0;
        score=next;
        offsets[score]+=1/60;
      }
      frame++;
    };
    const atStart = () => {
      const g = window.moltwood.game;
      if(take.startsWith('portrait-')){
        if(g.phase!=='won')return false;
        if(form)return !!g.wild;
        if(from==='echo')return !!g.echo;
        if(from==='lantern')return !!g.lantern;
        if(from==='tide')return !!g.tide;
        if(from==='winter'||from==='frost')return !!g.winter;
        return !g.winter;
      }
      if (form) return g.wild && g.wild.near && g.wild.rest>0;
      if(take==='rescue-start')return true;
      if(from==='rescue')return !!g.refuge?.call&&(take==='rescue'||g.refuge.call.animal.kind===take.slice(7));
      if (from==='orchard') {
        return g.hero.x>1190 && g.beasts.some(b=>b.kind==='fox' && b.mode==='warn' && b.timer>.23 &&
          view.visible(b,-24) && b.x>1140 && Math.hypot(b.x-g.hero.x,b.y-g.hero.y)<118);
      }
      if (from==='fox' || from==='fox-run') {
        const h = g.hero;
        const orchard = g.land.zones[Math.floor(h.y / 4) * 420 + Math.floor(h.x / 4)] === 2;
        return orchard && (from==='fox-run'||!h.leap) && g.beasts.some(b => b.kind === 'fox' && b.mode === 'warn' && b.timer > .15 &&
          Math.hypot(h.x-b.x,h.y-b.y) < 122 && Math.hypot(h.x-b.x,h.y-b.y) > 28 && view.visible(b,-14));
      }
      if(take==='tide-break')return !!g.tide && g.day===1 && g.time>=60.25;
      if(from==='tide-turn'||from==='tide-saw')return !!g.tide?.saw&&g.tide.saw.mode==='warn';
      if(from.startsWith('tide'))return !!g.tide&&g.time>Number(from.split('-')[1]||1.2);
      if(from.startsWith('heron'))return !g.boss && g.beasts.some(b=>b.kind==='heron'&&view.visible(b,-39));
      if(from==='crossing'||from==='crossing-ice')return !!(g.crossings.length && (from==='crossing'||g.winter));
      if(from==='spinner')return !!(g.hero.parts.thread&&g.hero.parts.scale&&!g.boss);
      if(from==='leapfrog')return !!(g.hero.parts.heel&&g.hero.parts.snout&&g.dawn.scent&&!g.boss);
      if(from==='first-weir'||from==='first-bell'){
        const site=g.land.sites[from==='first-weir'?1:0];
        return !g.day&&!site.awake&&Math.hypot(site.x-g.hero.x,site.y-g.hero.y)<130;
      }
      if(from==='windfall')return g.orchard.size>0 && !g.boss &&
        [...g.orchard.values()].some(b=>b.elapsed<0&&Math.hypot(b.tree.x-g.hero.x,b.tree.y-g.hero.y)<116);
      if (from==='flowers') return g.brambles.some(b=>view.visible(b,-36)) && !g.boss;
      if (from==='couriers') return g.bees.some(b=>b.carrying&&view.visible(b,-32));
      if (from==='comet') return g.comet.stage==='flying';
      if (from==='lantern') return g.lantern && g.time>(take==='lantern-pair'?2.6:1.2);
      if (from==='echo') return g.echo && g.time>3.2;
      if (from==='echo-dusk') return g.echo && !g.day && (g.timer<4 || g.boss);
      if (from==='roots'||from==='gust'||from==='gulp'||from==='ice') return g.encounter.tactic?.kind===from;
      if (from==='spin') return g.beasts.some(b => b.roll?.player && view.visible(b,-15));
      if (from==='winter'||from==='frost') return g.winter && (g.timer<=3 || g.boss);
      if (from==='snow') return g.winter;
      if (from==='dusk') return !g.day && (g.timer<4 || g.boss);
      if (from==='owl') return g.day===1 && (g.timer<3 || g.boss);
      if (from==='toad') return g.day===2 && (g.timer<3 || g.boss);
      return g.time>=Number(from);
    };
    const cap = form || from==='lantern' || from.startsWith('echo') || from.startsWith('tide') ? 460 : ['fox-run','flowers','couriers'].includes(from) ? 55 : 330;
    while (frame < 60*cap && !atStart()) {
      step();
      const g = window.moltwood.game;
      if (g.phase === 'lost' || g.phase === 'won' && !form && !from.startsWith('echo') && !from.startsWith('tide') && from!=='lantern' && (g.winter || !g.land.sites.every(p=>p.awake))) break;
    }
    const g = window.moltwood.game;
    if (!atStart()) throw Error('Input route ended before '+from+' at '+g.time+' / '+g.phase);
    const sampleRate = 48000;
    const mixer = new OfflineAudioContext(listen?12+isolates.length*2:2, Math.ceil((duration+.25)*sampleRate), sampleRate);
    const replay = window.replay = {seconds:0, log, unlock, step, draw, mixer, sampleRate, isolates};
    if (!quiet) {
      const songs = [];
      // OfflineAudioContext cannot stream an HTMLAudioElement. Replace only the three
      // source nodes, preserving the score transitions, compressor, pan and effect chain.
      mixer.createMediaElementSource = element => {
        const name = ['song','hunt','wild'][songs.length];
        const bus = mixer.createGain();
        const reel = { element, name, position:offsets[name], ready:false, paused:true };
        const start = () => {
          const node = mixer.createBufferSource();
          node.buffer = reel.clip; node.loop=true;
          node.connect(bus);
          node.start(replay.seconds,reel.position % reel.clip.duration);
          reel.player=node;
          reel.start=replay.seconds;
        };
        Object.defineProperties(element, {
          readyState:{get:()=>reel.ready ? 4 : 0},
          paused:{get:()=>reel.paused},
          currentTime:{get:()=>reel.position + (reel.paused ? 0 : replay.seconds - reel.start),
            set:v=>{reel.position=v;}},
        });
        element.pause=()=>{
          if (reel.player) {
            reel.position=element.currentTime;
            reel.player.stop(replay.seconds);
            reel.player=null;
          }
          reel.paused=true;
        };
        element.play=()=>{
          if (reel.paused && reel.ready) start();
          reel.paused=false;
          return Promise.resolve();
        };
        reel.open=clip=>{reel.clip=clip;reel.ready=true;if(!reel.paused)start();};
        songs.push(reel);
        return bus;
      };
      Object.defineProperty(mixer, 'currentTime', {get:()=>replay.seconds});
      mixer.resume = () => Promise.resolve();
      window.AudioContext = function() { return mixer; };
      let guard;
      if(listen){
        const create=mixer.createDynamicsCompressor.bind(mixer);
        mixer.createDynamicsCompressor=()=>guard=create();
      }
      sound.unlock = unlock;
      sound.score = sound.wanted = score;
      unlock();
      const graph = sound.graph;
      if(listen)window.wireMeter(sound,guard,mixer,window.audioLayer);
      if (songs.length === 3) {
        graph.dayGain.gain.value=Number(score==='song');
        graph.huntGain.gain.value=Number(score==='hunt');
        graph.wildGain.gain.value=Number(score==='wild');
      }
      replay.songs = songs;
    }
    return {start:g.time,music:score,parts:g.hero.parts,day:g.day,score:g.score,phase:g.phase,
      winter:g.winter,roosts:g.land.sites.map(p=>p.awake),companions:g.flock.length};
  },{from,duration,quiet,take,listen,isolates});
  if (!quiet) await page.evaluate(async () => {
    const {mixer,songs}=window.replay;
    for (const {open,element} of songs) {
      if (!element.src.startsWith('data:audio/')) throw Error('A song is missing from the offline edition.');
      const source=await (await fetch(element.src)).arrayBuffer();
      open(await mixer.decodeAudioData(source));
    }
  });
  if(portrait){
    const {memory,inputs}=await page.evaluate(()=>{
      window.replay.draw();
      const caption=document.querySelector('.mw-caption');
      if(!caption)throw Error('Missing portrait');
      return {memory:caption.innerText,inputs:window.replay.log};
    });
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:dir+'/earned.jpg',type:'jpeg',quality:97,animations:'disabled'});
    await page.locator('.mw-open-print').click({timeout:4000});
    await page.screenshot({path:dir+'/proof.jpg',type:'jpeg',quality:97});
    const downloaded=page.waitForEvent('download',{timeout:4000});
    await page.locator('.mw-download').click({timeout:4000});
    await (await downloaded).saveAs(dir+'/print.png');
    await writeFile(dir+'/record.json',JSON.stringify({seed,take,from,pre,memory,inputs,errors}));
    if(errors.length)throw Error(errors.join('\n'));
    console.log('Portrait from',inputs.length,'inputs',memory,pre);
  }else if(listen){
    const {data,stems,...study}=await page.evaluate(listenToFight,duration);
    for(const [name,pcm] of Object.entries(stems)){
      await writeFile(dir+'/'+name+'-stereo.wav',packWav(pcm));
      await writeFile(dir+'/'+name+'-mono.wav',listeningCopy(pcm));
    }
    await writeFile(dir+'/mix.wav',packWav(data));
    await writeFile(dir+'/mono.wav',listeningCopy(data));
    await writeFile(dir+'/levels.json',JSON.stringify({seed,from,pre,...study,errors}));
    reportMix(study);
    if(errors.length)throw Error(errors.join('\n'));
  } else {
    console.log('Input route reached', pre);
    await page.evaluate(()=>window.replay.draw());
    await page.screenshot({path:dir+'/000-opening.jpg', type:'jpeg', quality:97});
    const marks=[];
    let count=0,lastLabel='',lastShot=-200;
    for (let start=0; start<fps*duration; start+=4) {
      const batch = await page.evaluate(({quiet,frames}) => {
        const {view,game:g} = window.moltwood;
        const {step,draw} = window.replay;
        const snapshots=[];
        for (let j=0; j<frames; j++) {
          for (let k=0; k<3; k++) step();
          draw();
          if (!quiet) snapshots.push(view.scene.toDataURL('image/png').split(',')[1]);
        }
        const near = g.beasts.find(b=>(b.mode==='warn'||b.mode==='rush') && view.visible(b,-8));
        const special = g.comet?.stage==='flying' ? 'comet' + g.comet.count : g.echo?.chase ? 'intercept' : g.echo?.partner ? 'partner' : null;
        const patch = g.blooms.some(b=>view.visible(b,-16)) ? 'flower' : g.brambles.some(b=>view.visible(b,-16)) ? 'snare' : null;
        const lamp = g.lantern ? g.lantern.near?'tend':g.lantern.kits.some(k=>k.joy>0)?'awake':
          g.lantern.reach>=window.gildDistance?'gold':'carry' : null;
        const wild=g.wild?.near?'return':g.wild?.form?
          g.wild.form+(g.wild.count?'_'+g.wild.count:'')+(g.wild.feather?'_feather':g.wild.root?'_bark':g.blooms.some(b=>b.sun)?'_sun':''):null;
        const dawn=g.dawn.thread?'tether':g.dawn.knot?'knot':g.dawn.darts?'prism':g.dawn.scent?'roots':g.dawn.coil===1?'spring':null;
        const visitor=g.kite?.ride?'riding':g.kite?.feather?'catch':g.kite?.aim?'swoop':null;
        const crop=[...g.orchard.values()].find(b=>b.elapsed>=0 && view.visible(b.tree,0));
        const fall=crop?(crop.elapsed<.21?'falling':'bounce')+'-'+crop.kind:null;
        const crossing=g.crossings.find(t=>t.line.some(p=>view.visible(p,0)));
        const foam=crossing?(g.winter?'scuff':'foam')+'-'+(crossing.gilded?'lotus':crossing.storm?'storm':'thimble')+Math.ceil(crossing.line.length/8):null;
        const visitorBird=g.beasts.find(b=>b.kind==='heron'&&view.visible(b,-10));
        const spearing=visitorBird?'needlebill-'+visitorBird.mode:null;
        const tide=g.tide?.saw?'glintsaw-'+g.tide.saw.mode:g.tide?'tide-'+g.tide.stage+'-'+g.tide.pearls+(g.shots.some(s=>s.pearl)?'-volley':g.tide.clams.some(q=>q.glow>0)?'-gather':spearing?'-'+spearing:''):null;
        const guest=g.refuge?.escort,call=g.refuge?.call;
        const assist=guest?guest.animal.kind+'-'+guest.stage:call?call.animal.kind+'-cry':null;
        const stage = g.boss?.kind || tide || assist || spearing || foam || dawn || visitor || fall || wild || special || patch || lamp || (g.winter?'snow':window.playRoute(g).label || g.phase);
        return {snapshots,stage,time:g.time,hp:g.hero.hp,phase:g.phase,
          label:stage+(g.encounter.tactic?'-'+g.encounter.tactic.kind:g.encounter.strikes.length?'-omen':near?'-'+near.kind+(near.mode==='rush'?'-rush':''):''),
          over:g.phase==='lost'||g.phase==='won'};
      },{quiet,frames:Math.min(4,duration*fps-start)});
      for (const frame of batch.snapshots) {
        const name=String(count++).padStart(4,'0');
        await writeFile(dir+'/frames/'+name+'.png',Buffer.from(frame,'base64'));
      }
      if (batch.label!==lastLabel || start-lastShot >= (batch.label.includes('-') ? 12 : 20)) {
        lastShot=start; lastLabel=batch.label;
        const title = String(start+4).padStart(3,'0')+'-'+batch.label;
        await page.screenshot({path:dir+'/'+title+'.jpg', type:'jpeg', quality:97});
        marks.push([title,batch.time,batch.hp,batch.phase]);
      }
      if (batch.over) break;
    }
    if (!quiet) {
      const sound = await page.evaluate(async () => {
        const buf = await window.replay.mixer.startRendering();
        const left = buf.getChannelData(0), right = buf.getChannelData(1);
        const pcm = new Int16Array(left.length * 2);
        for (let i=0; i<left.length; i++) {
          pcm[i*2]=Math.round(Math.max(-1,Math.min(1,left[i]))*32767);
          pcm[i*2+1]=Math.round(Math.max(-1,Math.min(1,right[i]))*32767);
        }
        return new Promise(resolve=>{
          const r=new FileReader();
          r.onload=()=>resolve(r.result.split(',')[1]);
          r.readAsDataURL(new Blob([pcm.buffer]));
        });
      });
      await writeFile(dir+'/mix.s16le',Buffer.from(sound,'base64'));
    }
    const inputs=await page.evaluate(()=>window.replay.log);
    await writeFile(dir+'/record.json',JSON.stringify({seed,take,from,pre,marks,count,fps,inputs,errors}));
    if (errors.length) throw Error(errors.join('\n'));
    console.log('Recorded', count, 'frames and', marks.length, 'stills from',inputs.length,'key events');
  }
} finally { await browser.close(); }
