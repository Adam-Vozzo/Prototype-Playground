import { ArrowLeft, ArrowRight, BookOpen, Check, Download, Heart, Image as Picture, Leaf, Map, Moon, Navigation, Pause, Pin, Play, RotateCcw, Shuffle, Snowflake, Sun, Wind } from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { icon } from '../../lib/icon';
import type { MountFn } from '../../types';
import { portrait } from './animal.ts';
import { exportPicture, Keepsake, print as preparePrint } from './keepsake.ts';
import { trailName } from './journey.ts';
import { canEnterWinter, canReroll, createGame, enterWinter, evolve, nextFeast, readyIn, reroll, species, tick, tuning } from './game.ts';
import type { Input } from './game.ts';
import { allParts, dawnTraits, familyRank, gifts, partner, traits } from './traits.ts';
import type { Build, Family, Part } from './traits.ts';
import { Sound } from './sound.ts';
import { coastNames, nextBed } from './tide.ts';
import { clamp, habitat, habitats, relics, sq } from './world.ts';
import type { Point } from './world.ts';
import { View } from './view.ts';
import { mapPicture } from './roosts.ts';
import { watchBadge } from './watch-art.ts';
import { remember, watchLabel } from './history.ts';
import { readJournal, saveJournal } from './journal.ts';
import { allSpecies } from './bestiary.ts';
import { tacticHint } from './tactics.ts';
import { weather } from './migration.ts';
import { guide } from './refuge.ts';
import { wildlifePage } from './wildlife-page.ts';
import { trailsPage } from './trails-page.ts';
import { dressRibbon, fieldbook } from './fieldbook.ts';
import { habits } from './afterimage.ts';
import { school } from './comet.ts';
import { forms, offered } from './wild.ts';
import { crest } from './wild-art.ts';
import { CROSSING, nextKit } from './lantern.ts';
import { lanternPortrait } from './lantern-art.ts';
import { cometwing } from './comet-art.ts';
import { confirmFocus, focusFirst, GamepadInput, moveFocus, padKeys } from './gamepad.ts';
import css from './style.css?inline';

const STEP = 1 / 60;
const seed = () => Math.floor(Math.random() * 2147483647);
function button(label: string, action: () => void, cls = '') {
  const b = h('button', { type: 'button', class: 'mw-btn ' + cls, onclick: action }, label);
  return b;
}
/** A tap after a two-thumb pounce can lack its compatibility click. Accept
 * a new tap that began on this card. Releasing the movement thumb or
 * scrolling through the options must never spend the choice. */
function touchChoice(card:HTMLButtonElement) {
  let touch: {id:number,x:number,y:number}|null=null;
  card.addEventListener('touchstart',e=>{
    const p=e.changedTouches[0];
    touch=touch||!p ? null : {id:p.identifier,x:p.clientX,y:p.clientY};
  },{passive:true});
  card.addEventListener('touchmove',e=>{
    if(!touch)return;
    for(const p of Array.from(e.changedTouches)){
      if(touch.id===p.identifier&&Math.hypot(p.clientX-touch.x,p.clientY-touch.y)>10){touch=null;return;}
    }
  },{passive:true});
  card.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
  card.addEventListener('touchend',e=>{
    const start=touch;
    touch=null;
    if(!start||!card.isConnected||!e.cancelable)return;
    const p=Array.from(e.changedTouches).find(q=>q.identifier===start.id);
    if(!p||Math.hypot(p.clientX-start.x,p.clientY-start.y)>10)return;
    const r=card.getBoundingClientRect();
    if(p.clientX<r.left||p.clientX>r.right||p.clientY<r.top||p.clientY>r.bottom)return;
    e.preventDefault();
    card.click();
  },{passive:false});
}
function update(target: Node, text: string) {
  if (target.textContent !== text) target.textContent = text;
}
function levelControl(name: string, value: number, change: (level: number) => void) {
  const input = h('input', { type: 'range', min: 0, max: 100, value: Math.round(value * 100), 'aria-label': name });
  const text = h('span', {}, input.value + '%');
  input.oninput = () => { change(Number(input.value) / 100); update(text, input.value + '%'); };
  return h('label', { class: 'mw-range' }, h('span', {}, name), input, text);
}

export const mount: MountFn = (root, { signal }) => {
  useStyles(css, signal);
  const query = new URLSearchParams(location.hash.split('?')[1] || location.search);
  const firstSeed = query.has('seed') ? (Number(query.get('seed')) | 0) : seed();
  const journal = readJournal();
  const save = () => saveJournal(journal);
  const sound = new Sound(signal, journal);
  let touch = matchMedia('(pointer: coarse)').matches;
  let game = createGame(firstSeed, journal.pinned,null,false,journal.wins>0);
  let lastForm:Family|null=null;
  let paused = false, started = false, book = false, mapping = false, wildlife = false;
  let printOpen=false,scene:Keepsake|null=null;
  let trails = false, recorded = false, mapSeen = false, sealed = false;
  let nextLook = 0;
  let previousPanel = '', lastHp = -1, lastLevel = -1;
  let clock = 0, previous = 0, frameId = 0, lag = 0;
  let pounce = false, usingPad = false, focused = true;
  let padX = 0, padY = 0;
  const previews: { ctx: CanvasRenderingContext2D; poses: HTMLCanvasElement[] }[] = [];
  let pointer: { id: number; start: Point; pos: Point; touch: boolean; buttons: number } | null = null;
  const keys = new Set<string>();
  const canvas = h('canvas', { class: 'mw-world', 'aria-label': 'Moltwood game. Move with WASD or arrows. Space to pounce. Escape to pause.' });
  const photo = h('div', { class: 'mw-face' });
  const life = h('div', { class: 'mw-life' });
  const fill = h('div', { class: 'mw-fill' });
  const xp = h('span', { class: 'mw-xp' });
  const level = h('b', { class: 'mw-level' });
  const pending = h('b', { class: 'mw-pending', title: 'Family promised for the next molt' });
  const ribbon = button('', openNotes, 'mw-ribbon');
  const meters = h('div', { class: 'mw-vitals' }, photo, h('div', { class: 'mw-lines' },
    life, h('div', { class: 'mw-gauge' }, h('div', { class: 'mw-track' }, fill), xp)), level, pending);
  const day = h('span', { class: 'mw-day' });
  const time = h('span', { class: 'mw-time' });
  const zone = h('span', { class: 'mw-zone' });
  const sun = h('span', { class: 'mw-sun' }, icon(Sun, 19));
  const moon = h('span', { class: 'mw-moon' }, icon(Moon, 19));
  const round = h('div', { class: 'mw-round' }, h('div', { class: 'mw-clock' }, sun, moon, day, time), zone);
  const pauseButton = button('', () => togglePause(), 'mw-pause');
  pauseButton.setAttribute('aria-label', 'Pause');
  pauseButton.title = 'Pause (Esc)';
  pauseButton.append(icon(Pause, 21));
  const bossBar = h('div', { class: 'mw-boss-hp' });
  const bossText = h('span', {});
  const boss = h('div', { class: 'mw-boss' }, bossText, h('div', { class: 'mw-track' }, bossBar));
  const notice = h('div', { class: 'mw-banner', role: 'status' });
  const prompt = h('div', { class: 'mw-tip' });
  const dash = button('Pounce', () => {}, 'mw-pounce');
  dash.prepend(icon(Wind, 22));
  const charge = h('span', { class: 'mw-charge' });
  dash.append(charge);
  const nub = h('div', { class: 'mw-knob' });
  const stick = h('div', { class: 'mw-stick' }, nub);
  const mapButton = button('Map', openMap, 'mw-map-button');
  mapButton.prepend(icon(Map, 17));
  mapButton.title = 'Grove map (M)';
  const trailsButton = button('', openTrails, 'mw-trails-button mw-violet');
  trailsButton.title = 'First molt, Echo, Lantern and Tide trails';
  const trailCaption = h('span', {});
  trailsButton.append(icon(Pin, 16), trailCaption);
  const invite = button('', openMap, 'mw-open-flight');
  const mapKey = h('span', {class:'mw-map-key'});
  invite.append(cometwing(0), h('span', {}, 'Flight map', h('small', {}, 'Shape your next molt')), mapKey);
  const flightLabel = h('span', {}), flightClock = h('b', {});
  const diamonds = Array.from({length:3}, () => h('i', {}));
  const flightProgress = h('div', {class:'mw-flight-progress', role:'status'},
    h('span', {class:'mw-diamonds','aria-hidden':true}, ...diamonds), flightLabel, flightClock);
  const sparks = Array.from({length:3}, () => h('i', {}));
  const kitText=h('span', {}), kitCount=h('b', {}), distanceFill=h('i', {});
  const lampProgress=button('',openMap,'mw-lamp-progress');
  lampProgress.append(h('span',{class:'mw-spark-strip','aria-hidden':true},...sparks),kitText,kitCount,
    h('span',{class:'mw-lamp-range','aria-hidden':true},distanceFill));
  const pearlMarks=Array.from({length:4},()=>h('i',{}));
  const shellHint=h('span',{}),tideClock=h('b',{});
  const tideProgress=button('',openMap,'mw-lamp-progress mw-tide-progress');
  tideProgress.append(h('span',{class:'mw-pearls','aria-hidden':true},...pearlMarks),shellHint,tideClock);
  const formInvite=button('',openMap,'mw-open-flight mw-call-home');
  const formName=h('span',{}),formKey=h('span',{class:'mw-map-key'});
  const formToken=h('span',{class:'mw-call-token'});
  formInvite.append(formToken,h('span',{},formName,h('small',{},'See the wild forms')),formKey);
  const quest = h('div', { class:'mw-quest' }, invite, formInvite, flightProgress, lampProgress,tideProgress);
  const hud = h('div', { class: 'mw-hud' }, meters, ribbon, round, pauseButton, mapButton, trailsButton, notice, prompt, quest, dash, boss, stick);
  const panel = h('section', { class: 'mw-overlay', 'aria-label': 'Moltwood menu' });
  panel.hidden = stick.hidden = true;
  const wrap = h('div', { class: 'mw' }, canvas, hud, panel);
  root.append(wrap);
  const view = new View(canvas, game);
  view.reduced = journal.quiet;
  const observer = new ResizeObserver(() => { view.resetSize(); view.frame(); });
  observer.observe(canvas);
  const controller = new GamepadInput(signal, () => {
    if (!usingPad) return;
    useController(false);
    if (started && !paused && game.phase === 'roam') togglePause(true);
  });
  const clearInput = () => {
    keys.clear(); pounce = false; pointer = null;
    padX = padY = 0;
    stick.hidden = true;
  };
  function begin() {
    sound.unlock();
    started = true;
  }
  function togglePause(force?: boolean) {
    if (game.phase !== 'roam') return;
    paused = force ?? !paused;
    book = mapping = wildlife = false;
    clearInput();
    sound.mix(paused);
    showPanel();
    hudFrame();
  }
  function openTrails() {
    if (game.phase === 'roam' && started) return;
    trails = true;
    clearInput();
    sound.mix(true);
    showPanel();
    hudFrame();
  }
  function closeTrails() {
    trails = false;
    if (!started) game.pinned = journal.pinned;
    sound.mix(paused, game.phase !== 'roam');
    showPanel();
    hudFrame();
  }
  function startAgain(next: number, champion: Build | null = null, lights=false,coast=false) {
    clearInput();
    game = createGame(next, journal.pinned, champion, lights,journal.wins>0,coast);
    printOpen=false;scene=null;
    lastForm=null;
    sealed = recorded = trails = mapSeen = false;
    lag = 0;
    paused = book = mapping = wildlife = started = false;
    nextLook = 0;
    lastHp = lastLevel = -1;
    previousPanel = '';
    view.game = game;
    // Changing the seed also changes the baked landscape and all pose caches.
    view.restart(game);
    sound.mix(false);
    showPanel();
    hudFrame();
  }
  function select(part: Part) {
    if (game.phase !== 'molt') return;
    begin();
    evolve(game, part);
    if (!journal.known.includes(part)) { journal.known.push(part); save(); }
    sound.mix(false);
    clearInput();
    showPanel();
  }
  function makeChoices() {
    const hero = game.hero;
    const gift = game.comet.reward === 'offered';
    const family = school(game.comet.to);
    const ally=game.refuge?.escort;
    const help=ally?.stage==='follow' ? ally.animal.kind==='hare'?'Windhare digs up fruit':
      ally.animal.kind==='ray'?'Lotus ray brings a shield':'Skypip turns darts':'';
    const top = h('div', { class: 'mw-title' }, h('span', {}, 'Molt ' + (hero.level + 1) + (gift ? ' · ' + family + ' choices first' : help?' · '+help:'')),
      h('h2', {}, gift ? 'Cometwing delivery' : 'What will you grow?'));
    const cards = h('div', { class: 'mw-options' });
    game.options.forEach((part, i) => {
      const trait = traits[part], rank = hero.parts[part];
      const delivered = gift && trait.family === family;
      const card = button('', () => select(part), delivered ? 'mw-card mw-delivered' : 'mw-card');
      touchChoice(card);
      card.style.setProperty('--tint', trait.tint);
      const preview = portrait(hero.parts, part, 0,game.wild?.form);
      if (!view.reduced) {
        previews.push({ ctx: preview.getContext('2d')!,
          poses: Array.from({ length: 8 }, (_, pose) => portrait(hero.parts, part, pose,game.wild?.form)) });
      }
      const n = familyRank(hero.parts, trait.family);
      const link = partner(hero.parts, part);
      const choice = h('div', { class: 'mw-description' },
        h('span', { class: 'mw-family' }, trait.family + (link && n === 2 ? ' · Pair + Gift' : link ? ' · Pair' : n === 2 ? ' · Gift ready' : dawnTraits.includes(part)&&!rank?' · Dawn':'')),
        h('strong', {}, trait.name + (rank ? ' II' : '')),
        h('p', {}, rank ? trait.again : trait.detail));
      card.append(h('span', { class: 'mw-num' }, String(i + 1)), h('div', { class: 'mw-preview' }, preview), choice);
      if (delivered) card.append(h('span', { class:'mw-postmark', 'aria-label':family+' delivery' }, cometwing(1)));
      if (link) choice.append(h('small', {}, link.name + ' · ' + link.detail));
      if (n === 2) choice.append(h('small', { class:'mw-gift' }, gifts[trait.family].split(' • ')[1]));
      cards.append(card);
    });
    const again = button((gift ? 'Redraw all · ' : 'Redraw · ') + game.rerolls, () => { reroll(game); previousPanel = ''; showPanel(); }, 'mw-redraw');
    again.prepend(icon(Shuffle));
    again.disabled = !canReroll(game);
    panel.append(h('div', { class: 'mw-choose' }, top, cards, again));
  }
  function openMap() {
    if (game.phase !== 'roam') return;
    paused = true;
    book = wildlife = false;
    mapping = mapSeen = true;
    clearInput(); sound.mix(true); showPanel(); hudFrame();
  }
  function mapPage() {
    const picture = mapPicture(game);
    picture.setAttribute('aria-label', 'Map of the four roosts. The red dot marks your position.');
    const places = h('div', { class: 'mw-sites' });
    const trip = game.flight, path = game.comet;
    const launch = path.stage === 'perched' && !game.boss && !game.day;
    const trace = path.stage === 'flying';
    const light=game.lantern;
    const lit=light?.lit??0;
    const wild=game.wild;
    const choose=wild && !wild.form && wild.formsReady>0;
    const formBrief=choose?'Wake a marked roost, then stand still in its ring. Choose one form per grove.':
      wild?.form ? forms[wild.form].name+' · '+forms[wild.form].lesson : '';
    if(wild)wild.hint=0;
    const tide=game.winter?null:game.tide;
    const routeText=tide ? game.day>0&&tide.pearls===4 ? 'A Glintsaw follows the tide. Pounce at its gold bill or roll a Thimble into the water. A turn refills the pearls.' : tide.pearls===4 ? 'All four pearls found. Land in water to fire them. High tide refills them. Survive for the seal.' :
      'Pounce through pink clams. Roll a Thimble or lure a Needlebill onto blue ones. High tide refills your pearls.' : light ? lit===6?'Every kit is safe. Survive the last guardian to earn the seal.'
      : lit===light.kits.length ? lit+'/6 awake. Two more kits arrive after this guardian.'
      : 'Eat three fruit, then stand still by a lamp. Amber marks a longer crossing worth a shield and a redraw.' : '';
    const brief = launch
      ? 'Pounce at ' + (path.from.region+1) + ' or ' + (path.to.region+1) + '. Cross three blue rings, then pounce at the other. Its family leads your next molt.'
      : trace ? (path.count < 3 ? 'Cross three blue rings. ' : '') + 'Pounce at ' + relics[path.to.region].title + ' for ' + school(path.to) + ' choices.'
      : '';
    const goFar=light && nextKit(light,game.hero,true);
    const goNear=light && nextKit(light,game.hero);
    const far=goFar && goNear!==goFar && goFar!==light?.goal;
    const track=tide&&tide.pearls<4 ? button('Follow pearls',()=>{
      game.marker=-1;
      togglePause(false);
    },'mw-escort'):null;
    if(track)track.prepend(icon(Navigation,17));
    const camper=light&&goNear ? button(far?'Find the far kit':'Find the near kit',()=>{
      light.goal=far?goFar:goNear;
      game.marker=-1;
      togglePause(false);
    },'mw-escort') : null;
    if(camper) camper.prepend(icon(Navigation,17));
    const escort = trip ? button(trip.joined ? 'Lead to ' + relics[trip.home.region].title : 'Find the hatchling', () => {
      trip.tracked = !trip.tracked;
      game.marker = -1;
      togglePause(false);
    }, 'mw-escort') : null;
    if (escort && trip) {
      escort.setAttribute('aria-pressed', String(trip.tracked));
      escort.prepend(icon(trip.tracked ? Check : Navigation, 17));
    }
    for (const site of game.land.sites) {
      const relic = relics[site.region];
      const focus = game.marker === site.region && !trip?.tracked;
      const route = button('', () => {
        game.marker = focus ? -1 : site.region;
        if (trip) trip.tracked = false;
        togglePause(false);
      }, 'mw-site');
      route.setAttribute('aria-pressed', String(focus));
      const form=offered(game,site)?forms[school(site)]:null;
      route.disabled = site.awake && !form;
      const linked = (launch || trace) && (site === path.from || site === path.to);
      route.classList.toggle('mw-linked',linked);
      if(form){
        route.classList.add('mw-wild-site');
        route.style.setProperty('--form',form.hue);
        route.append(h('b',{},String(site.region+1)),h('div',{},
          h('strong',{},relic.title+' · '+form.name),
          h('p',{},form.lesson)),crest(school(site)));
        places.append(route);
        continue;
      }
      route.append(h('b', {}, String(site.region + 1)),
        h('div', {}, h('strong', {}, relic.title + (linked ? ' · ' + school(site) : '')), h('p', {}, site.awake ? 'Awake · ' + relic.label :
          h('span', {}, h('span', {class:'mw-long'}, relic.gift), h('span', {class:'mw-short'}, relic.brief)))),
        icon(site.awake || focus ? Check : Navigation, 18));
      places.append(route);
    }
    const back = button('Resume', () => togglePause(false), 'mw-primary');
    back.prepend(icon(Play, 17));
    const menu = button('Pause', () => { mapping = false; showPanel(); });
    menu.prepend(icon(ArrowLeft));
    panel.append(h('div', { class: 'mw-paper mw-map' },
      h('div', { class: 'mw-atlas' }, h('h2', {}, tide ? 'Tide map' : trace ? 'Flight map' : choose?'Wild forms':launch?'Flight map':light ? 'Lantern map' : 'Old roosts'), picture,
        track, camper, escort, h('p', {}, routeText || (trace?brief:formBrief) || brief || (trip ? 'Bring the hatchling home before night. It will turn back the next spore.' :
          game.winter ? 'All four roosts are awake. Watch the ice.' :
          'Pounce through each gold ring. Wake all four to open a winter trail after victory.')),
        trace && formBrief ? h('small',{},formBrief) :
          launch ? h('small', {}, choose?brief:'Wake all four roosts to open winter after victory.') : null),
      places, h('div', { class: 'mw-toolbar' }, menu, back)));
  }
  function openNotes() {
    if (game.phase !== 'roam') return;
    paused = book = true;
    mapping = wildlife = false;
    clearInput(); sound.mix(true); showPanel(); hudFrame();
  }
  function pausePage() {
    const resume = button('Resume', () => togglePause(false), 'mw-primary');
    resume.prepend(icon(Play));
    const journalButton = button('Field notes', openNotes);
    journalButton.prepend(icon(BookOpen));
    const calm = button('Reduce motion', () => {
      journal.quiet = !journal.quiet;
      view.reduced = journal.quiet;
      calm.setAttribute('aria-pressed', String(journal.quiet));
      save();
    }, 'mw-quiet');
    calm.prepend(icon(Check));
    calm.setAttribute('aria-pressed', String(journal.quiet));
    const quit = h('a', { class: 'mw-btn', href: '#/' }, icon(ArrowLeft), 'Library');
    const map = button('Map', openMap);
    map.prepend(icon(Map));
    const info = h('p', { class:'mw-how' }, controls());
    panel.append(h('div', { class: 'mw-paper mw-pause-page' },
      h('span', { class: 'mw-eyebrow' }, (game.winter ? 'Winter' : 'Day ' + (game.day + 1)) + ' · ' + (game.tide?coastNames:habitats)[habitat(game.land, game.hero.x, game.hero.y)]),
      h('h2', {}, 'Moltwood'), info,
      h('p', {}, game.winter ? 'Stay within the gaps between falling antlers. Outlast or defeat Rimeheart. Your spring win is safe.' :
        game.tide ? 'Pounce through a pink clam. Roll a Thimble or lure a Needlebill onto a blue one. Land in water near a hunter to fire your pearls. High tide refills them.' :
        game.lantern ? 'Eat three fruit and stand still by a cold lamp. Lit shelters repel hunters. Wake all six kits and survive to earn a lantern seal.' :
        game.echo ? 'Pounce through your echo to borrow its next leap. ' + habits[game.echo.family] + ' Caught ' + game.echo.count + ' times.' :
        'Eat wildfruit to grow. Defeat or outlast three guardians. Pink fruit restores a heart.'),
      h('div', { class: 'mw-toolbar' }, resume, journalButton, map),
      levelControl('Music', journal.music, v => { journal.music = v; sound.mix(paused); save(); }),
      levelControl('Effects', journal.effects, v => { journal.effects = v; sound.mix(paused); save(); }),
      h('div', { class: 'mw-toolbar' }, calm, quit),
      h('small', {}, 'Grove ' + game.seed + ' · ' + journal.known.length + '/' + allParts.length + ' traits found')));
  }
  function endPage() {
    const won = game.phase === 'won';
    const play = button('New grove', () => startAgain(seed()), 'mw-primary');
    play.prepend(icon(Leaf));
    const retry = button('Same seed', () => startAgain(game.seed, game.echo?.parts, !!game.lantern,!!game.tide));
    const route = journal.champion || journal.known.length ? button(journal.champion ? 'Trails' : 'Pick first molt', openTrails, 'mw-violet') : null;
    route?.prepend(icon(Pin, 17));
    retry.prepend(icon(RotateCcw));
    const ice = canEnterWinter(game);
    const awake = game.land.sites.filter(p => p.awake).length;
    const trail = ice ? button('Follow the winter trail', () => {
      if (!enterWinter(game)) return;
      printOpen=false;scene=null;
      recorded = false;
      clearInput();
      begin();
      lastHp = -1;
      view.restart(game);
      sound.mix(false);
      showPanel();
      hudFrame();
    }, 'mw-ice') : null;
    trail?.prepend(icon(Snowflake));
    const title = game.winter ? won ? 'The long thaw' : 'Snowbound' : won ? game.echo ? 'Echo at rest'
      : game.tide?.pearls===4?'Pearl keeper':game.lantern?.gold===6 ? 'Six golden lights' : game.lantern?.lit===6 ? 'Six lights home' : 'Spring returns' : 'Back to seed';
    const wins = journal.wins + (journal.wins === 1 ? ' win' : ' wins');
    const thaws = journal.winterWins + (journal.winterWins === 1 ? ' thaw' : ' thaws');
    const detail = game.winter
      ? won ? 'You survived Rimeheart. The ice begins to melt.' : 'Caught by ' + game.hero.hurtBy + '. Your spring win is safe.'
      : won ? ice ? 'A hidden trail opens. Face a fourth guardian with full hearts.'
        : 'You made it to the fourth dawn. Wake all four roosts to reach winter (' + awake + '/4).'
        : 'Caught by ' + game.hero.hurtBy + '.';
    const seal=sealed ? game.lantern?.gold===6 ? ' · Golden seal' : ' · Lantern seal' : '';
    scene??=new Keepsake(game,title,view.reduced);
    const keepsake=(pose:number)=>{
      const rye=portrait(game.hero.parts,undefined,pose,game.wild?.form);
      return game.lantern ? lanternPortrait(game.lantern,rye,pose) : rye;
    };
    const picture=game.lantern?keepsake(1):scene.group;
    if(game.lantern && !view.reduced) previews.push({ctx:picture.getContext('2d')!,
      poses:Array.from({length:8},(_,i)=>keepsake(i))});
    const earnings=game.watches.length ? h('div',{class:'mw-badges'},...game.watches.map(watch=>{
      const summary=watchLabel(watch);
      return h('div',{class:'mw-badge'+(watch.record?' mw-record':''),role:'img','aria-label':summary,title:summary},
        watchBadge(watch),h('strong',{},watch.defeated?watch.seconds.toFixed(1)+'s':'Dawn'));
    })) : null;
    const image=h('div',{class:'mw-procession'+(game.lantern?' mw-lamplit':'')},picture,earnings);
    const result=h('div',{class:'mw-outcome'},image,h('h2',{},title),
      h('p',{class:'mw-recollection'},scene.memory),
      h('p', {}, detail), h('div', { class: 'mw-results' }, ...[
        [game.hero.level, 'Molts'], [game.score.fruit, 'Meals'], [game.score.parries, 'Counters'], [game.day, 'Guardians'],
      ].map(([amount, text]) => h('div', {}, h('strong', {}, String(amount)), h('span', {}, String(text))))),
      game.tide ? h('p',{class:'mw-care-result'},game.tide.pearls+'/4 pearls'+(game.tide.turns?' · '+game.tide.turns+(game.tide.turns===1?' turn':' turns'):'')+(sealed?' · Tide seal':'')) : null,
      game.lantern ? h('p', {class:'mw-care-result'}, game.lantern.lit + '/6 kits awake · '+game.lantern.gold+' gold'+seal) : null,
      game.wild?.form ? h('p', {class:'mw-care-result'},forms[game.wild.form].name+' · '+journal.wildWins.length+'/4 forms led to spring') : null,
      h('p', {class:'mw-lifetime'}, 'Best molt ' + journal.best + ' · ' + wins + ' · ' +
        (journal.winterWins ? thaws : journal.known.length + ' traits seen')));
    const pictureButton=button('Portrait',()=>{
      printOpen=true;
      showPanel();
    },'mw-open-print');
    pictureButton.prepend(icon(Picture,17));
    const caption=h('div',{class:'mw-caption'},
      h('small',{},trailName(game)+' · Grove '+game.seed),h('strong',{},scene.memory));
    const actions=h('div',{class:'mw-end-actions'},trail,
      h('div', { class: 'mw-toolbar' }, play, retry),
      h('div', { class: 'mw-toolbar mw-shelf' }, route, pictureButton, h('a', { class: 'mw-btn', href: '#/' }, icon(ArrowLeft), 'Library')));
    panel.append(scene.canvas,caption,h('div',{class:'mw-paper mw-end'},result,actions));
  }
  function closePicture(){
    printOpen=false;
    showPanel();
    if(!touch||usingPad)focusFirst(panel,'.mw-open-print');
  }
  function printPage(card:Keepsake) {
    const image=preparePrint(card,game);
    const close=button('Back',closePicture,'mw-back-print');
    close.prepend(icon(ArrowLeft,17));
    const saveButton=button('Save PNG',()=>exportPicture(image,game.seed),'mw-primary mw-download');
    saveButton.prepend(icon(Download,17));
    panel.append(h('div',{class:'mw-proof'},image,
      h('div',{class:'mw-proof-detail'},card.memory),
      h('div',{class:'mw-toolbar'},close,saveButton)));
  }
  function showPanel() {
    const active = printOpen && scene ? 'print' : trails ? 'trails' : paused ? (mapping ? 'map' : wildlife ? 'wildlife' : book ? 'book' : 'pause') : game.phase;
    if (active === previousPanel) return;
    previousPanel = active;
    panel.classList.toggle('mw-recap',active==='won'||active==='lost');
    panel.classList.toggle('mw-printing',active==='print');
    previews.length = 0;
    panel.replaceChildren();
    panel.scrollTop = 0;
    panel.hidden = active === 'roam';
    hud.inert = !panel.hidden;
    if (panel.hidden) return;
    clearInput();
    if(active==='print'&&scene)printPage(scene);
    else if (active === 'trails') {
      panel.append(trailsPage(journal, save, (build,lights,coast) => startAgain(game.phase === 'roam' ? game.seed : seed(), build, lights, coast), closeTrails));
    }
    else if (active === 'pause') pausePage();
    else if (active === 'map') mapPage();
    else if (active === 'book') panel.append(fieldbook(game.hero.parts, journal, save,
      () => { book = false; showPanel(); }, () => { wildlife = true; showPanel(); },game.wild?.form));
    else if (active === 'wildlife') panel.append(wildlifePage(journal, () => { wildlife = false; showPanel(); }));
    else if (active === 'molt') { makeChoices(); sound.mix(false, true); }
    else {
      if (!recorded) {
        recorded = true;
        if (!game.winter) journal.runs++;
        journal.best = Math.max(journal.best, game.hero.level);
        if (active === 'won') {
          if(game.tide&&!game.winter) {
            journal.bestPearls=Math.max(journal.bestPearls,game.tide.pearls);
            if(game.tide.pearls===4&&!sealed) {
              journal.tideWins++;
              sealed=true;
            }
          }
          if (game.lantern?.lit===6 && !sealed) {
            journal.lanternWins++;
            journal.bestGold=Math.max(journal.bestGold,game.lantern.gold);
            sealed=true;
          }
          if (game.winter) journal.winterWins++;
          else {
            journal.wins++;
            if(game.wild?.form && !journal.wildWins.includes(game.wild.form))journal.wildWins.push(game.wild.form);
            if (game.echo) journal.echoWins++;
            journal.champion = { ...game.hero.parts };
          }
        }
        save();
      }
      endPage(); sound.mix(false, true);
    }
    if (!touch || usingPad) focusFirst(panel,active === 'won' ? '.mw-primary' :
      active==='book' && game.wild?.form ? '.mw-current-form' : 'button:enabled');
  }
  function hudFrame() {
    const hero = game.hero;
    if (game.time >= nextLook && journal.seen.length < allSpecies.length) {
      nextLook = game.time + .26;
      const before = journal.seen.length;
      const saw=game.tide?.saw;
      if(saw&&!journal.seen.includes('saw')&&view.visible(saw))journal.seen.push('saw');
      for (const beast of game.beasts) {
        if (!journal.seen.includes(beast.kind) && view.visible(beast, -4)) journal.seen.push(beast.kind);
      }
      if (before !== journal.seen.length) save();
    }
    const wild=game.wild,form=wild?.form??null;
    if(form && !journal.wildForms.includes(form)){journal.wildForms.push(form);save();}
    if (lastHp !== hero.hp || lastLevel !== hero.level || lastForm!==form) {
      if (lastLevel !== hero.level || lastForm!==form) {
        lastForm=form;
        photo.replaceChildren(portrait(hero.parts,undefined,1,form));
        dressRibbon(ribbon, hero.parts);
      }
      life.replaceChildren(...Array.from({ length: hero.max }, (_, i) => {
        const heart = icon(Heart, 19);
        heart.setAttribute('class', 'icon mw-heart ' + (i < hero.hp ? 'mw-full' : ''));
        return heart;
      }));
      life.setAttribute('aria-label', hero.hp + ' of ' + hero.max + ' hearts');
      lastHp = hero.hp; lastLevel = hero.level;
      update(level, String(hero.level + 1));
    }
    pending.hidden = game.comet.reward !== 'pending';
    if (!pending.hidden) update(pending, '◆ ' + school(game.comet.to));
    ribbon.hidden = !panel.hidden || !hero.level || (touch && !usingPad);
    fill.style.transform = 'scaleX(' + clamp(hero.xp / nextFeast(hero)) + ')';
    update(xp, Math.floor(hero.xp) + ' / ' + nextFeast(hero));
    moon.hidden = !game.boss && !game.lantern;
    sun.hidden = !!game.boss || !!game.lantern;
    update(day, game.winter ? game.boss ? 'Night 4' : 'Winter' : (game.boss ? 'Night ' : game.lantern ? 'Watch ' : 'Day ') + Math.min(game.day + 1, 3));
    const seconds = Math.max(0, Math.ceil(game.timer));
    update(time, Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'));
    const season = weather(game);
    const label = (game.tide?coastNames:habitats)[habitat(game.land, hero.x, hero.y)];
    round.classList.toggle('mw-yield',view.time<view.clockClearUntil);
    update(zone, label + (season === 'fair' ? '' : season === 'rain' ? ' · Rain' : season === 'snow' ? ' · Snow' : ' · Wind'));
    boss.hidden = !game.boss;
    const arrival = !!game.boss && game.bannerTime > 0 && game.banner.startsWith('Strike or outlast ');
    if (game.boss) {
      const stance = game.encounter.tactic;
      update(bossText, stance ? tacticHint(stance) : arrival ? game.banner : species[game.boss.kind].name);
      boss.classList.toggle('mw-guard', !!stance);
      boss.classList.toggle('mw-frenzy', game.encounter.frenzied);
      bossBar.style.transform = 'scaleX(' + clamp(game.boss.hp / game.boss.max) + ')';
    }
    const current = game.near && !game.boss ? game.near : null;
    const path = game.comet, flying = path.stage === 'flying' && !game.boss;
    const busy = !!current && (current === path.from || current === path.to);
    const home=wild?.near && !game.boss?wild.near:null;
    const lesson=form && game.banner.startsWith(forms[form].name+' • ');
    const inSight=!game.refuge?.call||view.visible(game.refuge.call.animal,-14);
    const help=inSight&&game.bannerTime<=0&&!current&&!home ? guide(game) : '';
    const firstCall=!!help&&!!game.refuge?.call&&game.day===0&&game.time<=6;
    const care=firstCall?'':help;
    notice.hidden = (flying && !home && !lesson) || (game.bannerTime <= 0 && !current && !home && !care) || !panel.hidden || arrival;
    if (!notice.hidden) update(notice,home?'Stand still in the ring · '+forms[school(home)].name:current ?
      (busy && path.stage === 'perched' ? 'Pounce to start a flight · ' : 'Pounce through the ring · ') + relics[current.region].title : care||game.banner);
    dash.hidden = !touch || usingPad;
    dash.classList.toggle('mw-wait', hero.recharge > 0);
    charge.style.transform = 'scaleX(' + clamp(1 - hero.recharge / readyIn(hero)) + ')';
    const mapHint = !mapSeen && started && game.time > 16 && game.time <= 24 && hero.level > 0 && path.stage === 'perched';
    formInvite.hidden=!panel.hidden || !wild || wild.hint<=0 || !notice.hidden || !!game.boss || flying || !!game.flight?.joined;
    if(!formInvite.hidden) {
      const site=game.land.sites.find(p=>offered(game,p));
      if(site) {
        const family=school(site);
        if(formToken.dataset.family!==family){
          formToken.dataset.family=family;
          formToken.replaceChildren(crest(family));
        }
        update(formName,wild && wild.formsReady>1?'Choose a roost':relics[site.region].title+' calls');
        update(formKey,usingPad?'Y':touch?'›':'M');
      }
    }
    invite.hidden = !panel.hidden || !mapHint || !notice.hidden || !!game.boss || !formInvite.hidden;
    if (!invite.hidden) update(mapKey, usingPad ? 'Y' : touch ? '›' : 'M');
    const light=game.lantern;
    const tide=game.winter?null:game.tide;
    quest.classList.toggle('mw-night-quest',!!light||!!tide);
    tideProgress.hidden=!tide||!started||!!game.boss;
    if(tide&&!tideProgress.hidden) {
      const bed=nextBed(tide,hero);
      const now=bed&&sq(bed,hero)<99**2;
      const action=tide.saw&&!tide.saw.flipped&&tide.saw.mode!=='dive'?'Leap at gold bill':game.marker>=0?'Tracking roost':now ? (bed.submerged?'Lure a jab or roll':'Pounce at clam') :
        tide.charge?'Land in water':tide.pearls===4?'Pearls resting':bed?.submerged?'Find blue clam':'Find pink clam';
      update(shellHint,action);
      const flow=tide.stage==='rising'?'Rise':tide.stage==='high'?'High':tide.stage==='ebb'?'Ebb':'Low';
      update(tideClock,flow+' '+Math.ceil(tide.next)+'s');
      tideProgress.setAttribute('aria-label',action+'. '+tide.pearls+' of four pearls. '+tide.charge+' ready. Open tide map.');
      pearlMarks.forEach((e,i)=>{
        e.classList.toggle('mw-collected',i<tide.pearls);
        e.classList.toggle('mw-charged',i<tide.charge);
      });
    }
    lampProgress.hidden=!light || !started || !!game.boss || light.lit===light.kits.length;
    if(light && !lampProgress.hidden) {
      const lit=light.reach>=CROSSING;
      lampProgress.classList.toggle('mw-golden',lit);
      update(kitText,!light.origin?'Eat three fruit':light.near?'Stand still to tend':game.marker>=0?'Tracking roost':lit?'Golden flame · Find a kit':'Find a blue lamp');
      update(kitCount,light.lit+'/6');
      sparks.forEach((s,i)=>s.classList.toggle('mw-loaded',i<light.sparks));
      distanceFill.style.transform='scaleX('+clamp(light.reach/CROSSING)+')';
    }
    quest.hidden = !panel.hidden || (!flying && invite.hidden && lampProgress.hidden && formInvite.hidden && tideProgress.hidden);
    flightProgress.hidden = !flying;
    if (flying) {
      const ready = path.count >= 3;
      const next = (path.to.awake ? 'Reach ' : 'Pounce at ') + relics[path.to.region].title;
      const seconds = Math.ceil(Math.min(game.timer, path.remaining));
      update(flightLabel, ready ? next : 'Cross blue rings · ' + path.count + '/3');
      update(flightClock, seconds + 's');
      flightClock.classList.toggle('mw-urgent', seconds <= 4);
      diamonds.forEach((gem, i) => gem.classList.toggle('mw-lit', i < path.count));
    }
    prompt.hidden = !panel.hidden || !!game.boss || game.day > 0 || !notice.hidden || !quest.hidden || (started && game.time > 16);
    mapButton.hidden = !panel.hidden || game.boss !== null || hero.level === 0;
    trailsButton.hidden = !panel.hidden || started || !!game.boss || (!journal.champion && !journal.known.length);
    if (!trailsButton.hidden) update(trailCaption, journal.champion ? 'Trails' : 'First molt');
    if (!prompt.hidden) {
      const echo = !!game.echo;
      const key = !started ? (usingPad ? 'Stick to move' : touch ? 'Drag to move' : 'WASD or arrows to move')
        : game.time > 11 ? 'At dusk' : echo ? 'Pink trail' : game.time > 6 ? 'Gold warning' : (usingPad ? 'A to pounce' : touch ? 'Tap Pounce' : 'Space to pounce');
      const message = !started ? tide ? 'Tide trail' : light ? 'Lantern trail' : echo ? 'Echo trail' : 'Eat fruit to grow' : game.time > 11 ? 'Survive 3 guardians'
        : echo ? 'Pounce at your echo' : firstCall?'Save '+species[game.refuge!.call!.animal.kind].name : game.time > 6 ? 'Pounce to counter' : 'Strike or dodge';
      if (prompt.dataset.key !== key + message) {
        prompt.replaceChildren(h('strong', {}, key), icon(ArrowRight, 16), h('span', {}, message));
        prompt.dataset.key = key + message;
      }
    }
  }
  function controls() {
    return usingPad ? 'Stick to move. A pounces, X selects, B goes back. Use Y for the map and LB for field notes.'
      : touch ? 'Drag to move. Pounce through a warning when it turns gold to counter.'
      : 'WASD or arrows to move. Press Space to pounce. Counter when a coral warning turns gold.';
  }
  function useController(active:boolean) {
    if (usingPad === active) return;
    usingPad = active;
    wrap.classList.toggle('mw-pad', active);
    if (!active) padX = padY = 0;
    const help = panel.querySelector('.mw-how');
    if (help) update(help, controls());
    if (active && !panel.hidden && !panel.contains(document.activeElement)) {
      focusFirst(panel,'button:enabled');
    }
  }
  function back() {
    if(printOpen)closePicture();
    else if (trails) closeTrails();
    else if (wildlife) { wildlife = false; showPanel(); }
    else if (book) { book = false; showPanel(); }
    else togglePause();
  }
  function readController(now:number) {
    padX = padY = 0;
    if (!focused) return;
    const pad=controller.poll(now,panel.hidden ? '' : previousPanel);
    if (!pad) return;
    useController(true);
    const {press,dx,dy}=pad;
    const {south,east,west,north,rightBumper,rightTrigger,pause,map,leftBumper}=padKeys;
    if (!panel.hidden) {
      // X is the only confirm. Repeated pounces cannot spend a molt or end a run.
      if (press & (pause|east)) back();
      else if (mapping && press & (north|map)) togglePause(false);
      else if (game.phase==='molt' && press & north) panel.querySelector<HTMLButtonElement>('.mw-redraw:enabled')?.click();
      else if (press & west) confirmFocus(panel);
      else if (dx||dy) moveFocus(panel,dx,dy);
      return;
    }
    if (press & pause) { togglePause(true); return; }
    if (press & (north | map)) { openMap(); return; }
    if (press & leftBumper) { openNotes(); return; }
    if (press & west && !trailsButton.hidden) { openTrails(); return; }
    padX=pad.x; padY=pad.y;
    if (press & (south|rightBumper|rightTrigger)) pounce=true;
    if (!started && (padX||padY||pounce)) begin();
  }
  function direction(): Input {
    let x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    let y = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
    if (!x && !y && usingPad) { x=padX; y=padY; }
    if (pointer) {
      if (pointer.touch) {
        x = (pointer.pos.x - pointer.start.x) / 28;
        y = (pointer.pos.y - pointer.start.y) / 28;
        if (Math.hypot(x, y) < .14) x = y = 0;
      } else {
        const goal = view.toWorld(pointer.pos.x, pointer.pos.y);
        x = (goal.x - game.hero.x) / 15;
        y = (goal.y - game.hero.y) / 15;
        if (Math.hypot(x, y) < .24) x = y = 0;
      }
    }
    const length = Math.max(1, Math.hypot(x, y));
    return { x: x / length, y: y / length, pounce };
  }
  const directions = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
  wrap.addEventListener('pointerdown', () => useController(false), { signal, capture:true });
  window.addEventListener('keydown', e => {
    useController(false);
    if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
    if (e.composedPath()[0] instanceof HTMLInputElement && e.code !== 'Escape') return;
    if (trails) {
      if (e.code === 'Escape') { e.preventDefault(); closeTrails(); }
      if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault();
      return;
    }
    // Molts and endings appear during action. A fresh pounce must never activate a focused button.
    if (game.phase !== 'roam' && (e.code === 'Space' || (e.code === 'Enter' && e.repeat))) {
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyM' && !e.repeat) {
      if (mapping) togglePause(false);
      else openMap();
      e.preventDefault(); return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (e.repeat) return;
      back();
      e.preventDefault(); return;
    }
    if (paused) return;
    if (game.phase === 'molt') {
      const choice = Number(e.key) - 1;
      if (game.options[choice] && !e.repeat) select(game.options[choice]);
      else if (e.code === 'KeyR' && !e.repeat) { reroll(game); previousPanel = ''; showPanel(); }
      else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        const cards = Array.from(panel.querySelectorAll<HTMLButtonElement>('.mw-card'));
        const i = cards.findIndex(card => card.matches(':focus'));
        cards[(i + cards.length + (e.code === 'ArrowLeft' ? -1 : 1)) % cards.length]?.focus();
        e.preventDefault();
      }
      return;
    }
    if (game.phase !== 'roam') return;
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
    if (!directions.has(e.code) && e.code !== 'Space' && e.code !== 'ShiftLeft') return;
    e.preventDefault();
    if (e.repeat) return;
    begin();
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'ShiftLeft') pounce = true;
  }, { signal });
  window.addEventListener('keyup', e => keys.delete(e.code), { signal });
  canvas.addEventListener('pointerdown', e => {
    if (paused || game.phase !== 'roam') return;
    begin();
    touch = e.pointerType !== 'mouse';
    if (pointer || e.button === 2) { pounce = true; return; }
    const pos = { x: e.clientX, y: e.clientY };
    pointer = { id: e.pointerId, start: pos, pos, touch, buttons:e.buttons };
    canvas.setPointerCapture(e.pointerId);
    if (touch) {
      const r = wrap.getBoundingClientRect();
      stick.hidden = false;
      stick.style.left = (pos.x - r.left) + 'px'; stick.style.top = (pos.y - r.top) + 'px';
      nub.style.transform = 'translate(0,0)';
    }
  }, { signal });
  canvas.addEventListener('contextmenu', e => e.preventDefault(), { signal });
  canvas.addEventListener('pointermove', e => {
    if (!pointer || pointer.id !== e.pointerId) return;
    // A second mouse button while steering produces pointermove, not another pointerdown.
    if (!pointer.touch && (e.buttons & 2) && !(pointer.buttons & 2)) pounce = true;
    pointer.buttons = e.buttons;
    pointer.pos = { x: e.clientX, y: e.clientY };
    if (pointer.touch) {
      const dx = e.clientX - pointer.start.x, dy = e.clientY - pointer.start.y;
      const mult = Math.min(1, 28 / (Math.hypot(dx, dy) || 1));
      nub.style.transform = 'translate(' + (dx * mult) + 'px,' + (dy * mult) + 'px)';
    }
  }, { signal });
  const release = (e: PointerEvent) => { if (pointer?.id === e.pointerId) { pointer = null; stick.hidden = true; } };
  canvas.addEventListener('pointerup', release, { signal });
  canvas.addEventListener('pointercancel', release, { signal });
  canvas.addEventListener('lostpointercapture', release, { signal });
  dash.addEventListener('pointerdown', e => { e.preventDefault(); begin(); pounce = true; }, { signal });
  dash.addEventListener('click', e => { if (!e.detail) { begin(); pounce = true; } }, { signal });
  const background = () => {
    controller.suspend();
    clearInput();
    if (started && game.phase === 'roam') togglePause(true);
    sound.mix(true);
    previous = 0;
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) background();
    else sound.mix(paused, game.phase !== 'roam');
  }, { signal });
  window.addEventListener('blur', () => { focused = false; background(); }, { signal });
  window.addEventListener('focus', () => { focused = true; sound.mix(paused, game.phase !== 'roam'); }, { signal });

  function frame(now: number) {
    frameId = requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = previous ? clamp((now - previous) * .001, 0, .084) : STEP;
    previous = now;
    readController(now);
    if (paused || trails) return;
    clock += dt;
    if (started && game.phase === 'roam') {
      lag += dt;
      while (lag >= STEP) {
        tick(game, direction(), STEP);
        pounce = false;
        lag -= STEP;
      }
    }
    for(const watch of game.watches)if(!watch.saved && remember(journal.archive,watch)){
      if(!journal.seen.includes(watch.kind))journal.seen.push(watch.kind);
      save();
    }
    for (const e of game.effects) { sound.emit(e, game.hero); view.cue(e); }
    game.effects.length = 0;
    if (started) sound.ambience(game);
    const drawing = started && game.phase === 'roam';
    if (drawing || clock > (started ? .08 : .032)) {
      for (const { ctx, poses } of previews) {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.drawImage(poses[Math.floor(view.time * 6) % poses.length], 0, 0);
      }
      view.advance(drawing ? dt : clock);
      if(scene?.canvas.isConnected)scene.draw(view.time);
      else if(!printOpen)view.frame();
      clock = 0;
    }
    showPanel();
    hudFrame();
  }
  // Readable, seeded test surface for QA. Removed by the production transform.
  if (import.meta.env.MODE !== 'production') {
    const target = window as unknown as { moltwood?: unknown };
    target.moltwood = {
      get game() { return game; }, view, sound, tuning, startAgain, select, begin, togglePause,
      get started() { return started; }, get paused() { return paused; },
    };
    signal.addEventListener('abort', () => { delete target.moltwood; }, { once: true });
  }
  if (import.meta.env.MODE === 'test') {
    void import('./settings.ts').then(({ setup }) => {
      if (!signal.aborted) setup(wrap, () => game, signal);
    });
  }
  view.advance(STEP); view.frame(); hudFrame();
  frameId = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(frameId); observer.disconnect(); clearInput(); };
};
