import * as T from 'three';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide';
import { icon } from '../../lib/icon';
import { useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { buildCity } from './city';
import { makeBike } from './bike';
import { loadActor } from './actor';
import { hunter } from './hunter';
import { zofia } from './zofia';
import { makeGates } from './gates';
import { makeTrain } from './train';
import { weapon } from './weapon';
import { createSound } from './sound';
import css from './style.css?inline';
import portrait from './hunter.webp';

const V = T.Vector3,
  { clamp, damp } = T.MathUtils;
const broker = new V(-10, 0, 11.6),
  market = new V(0, 10, -221),
  relay = new V(144, 18, -141),
  hall = new V(0, 10, -245);
type Page = 'title' | 'help' | 'paused' | 'live' | 'talk' | 'lost' | 'end' | 'train';
type Step = 'office' | 'trace' | 'match' | 'drop' | 'carrier' | 'return';
const instructions = `WASD   Walk or ride      Mouse   Look
E   Interact / mount / dismount
Q   Scan Lis or jam inspectors
F   Holster or draw
Hold fire, then release to shoot
Shift   Sprint / boost     Ctrl   Crouch
Space   Jump / brake       R / C   Fly up / down
G   Chase view on foot   T   Change route
P or Esc   Pause      J   Read warrant
V   Toggle feedback for comparison`;
// Enamel badge above the timetable. The wings repeat the flying station clock.
const crest = `<svg class="ls-crest" viewBox="0 0 180 58" fill="currentColor" aria-hidden="true">
 <path d="M0 7H60L72 22H20L13 17H60L56 13H7Zm180 0h-60l-12 15h52l7-5h-47l4-4h49zM25 26h44l3 5H31zm130 0h-44l-3 5h41zM41 35h29l5 5H48zm98 0h-29l-5 5h27z"/>
 <g fill="none" stroke="currentColor"><circle cx="90" cy="27" r="25" stroke-width="2"/><circle cx="90" cy="27" r="20" stroke-width="3" stroke-dasharray="1.7 3.536"/>
 <path d="M90 10v17l7 12" stroke-width="3"/></g><circle cx="90" cy="27" r="3.5"/></svg>`;
const punchStrip = (n: number) =>
  `<span class="ls-punch" aria-label="${n} of 3 seals">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'cut' : ''}"></i>`).join('')}</span>`;
export const mount: MountFn = async (container, { signal }) => {
  useStyles(css, signal);
  const el = document.createElement('div');
  el.className = 'ls';
  el.dataset.bare = '';
  container.append(el);
  const touch = matchMedia('(pointer:coarse)').matches;
  el.innerHTML = `<div class="ls-film"></div><div hidden class="ls-hud">
 <div class="ls-vis"></div><div class="ls-hurt"></div>
 <div class="ls-top"><div class="ls-task"></div>
 <div class="ls-nav"><i class="ls-compass"></i><i class="ls-needle"></i><span></span></div>
 <button class="ls-pause" aria-label="Pause"></button></div>
 <div class="ls-messages"><div class="ls-warning"></div><div class="ls-radio" role="status"></div></div>
 <div class="ls-aim"></div>
 <div class="ls-bottom">
 <div class="ls-prompts"><div class="ls-read"></div><div class="ls-tip"></div></div>
 <div class="ls-strip">
 <div class="ls-left"><img class="ls-face" alt="" src="${portrait}"><div>IRENA <strong>100</strong><i></i><em></em></div></div>
 <div class="ls-right"><b></b><small></small><i class="ls-pointer"></i></div>
 <div class="ls-touch" hidden><button>Use</button><button>Scan</button><button>Draw</button><button>Fire</button></div>
 </div></div></div>
 <div hidden class="ls-card"></div>
 <div class="ls-layer"><small role="status">Opening night service…</small></div>
 <div class="ls-tools"><a href="#/">Library</a><button>Sound on</button></div>`;
  const $ = (s: string) => el.querySelector<HTMLElement>('.ls-' + s)!;
  const layer = $('layer'),
    tools = $('tools'),
    card = $('card'),
    hud = $('hud');
  $('pause').append(icon(Pause));
  $('tools a').prepend(icon(ArrowLeft));
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const canvas = renderer.domElement;
  el.prepend(canvas);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(70, 1, 0.03, 1400);
  scene.add(cam);
  const city = buildCity(scene),
    bike = makeBike(scene, city),
    gun = weapon(scene, cam);
  const [rider, clerk, mark, guard1, guard2, guard3, woman, man] = await Promise.all([
    hunter(),
    loadActor('broker'),
    zofia(),
    loadActor('guard'),
    loadActor('guard'),
    loadActor('guard'),
    loadActor('civilian'),
    loadActor('traveller'),
  ] as const);
  const gates = makeGates(scene);
  if (signal.aborted) {
    renderer.dispose();
    return;
  }
  const train = makeTrain(scene);
  train.update(-1);
  const bp = bike.root.position;
  bike.root.add(rider.root);
  clerk.root.position.copy(broker);
  const people = [mark, guard1, guard2, guard3, woman, man].map((a, i) => ({
    ...a,
    id: i,
    home: [
      new V(0, 10, -254),
      new V(8, 10, -238),
      new V(-7, 10, -249),
      new V(7, 10, -249),
      new V(3, 10, -226),
      new V(-5, 10, -228),
    ][i],
    p: a.root.position,
    hp: 3,
    clock: 1,
    hurt: 0,
    jam: 0,
    lock: 0,
  }));
  scene.add(clerk.root, ...people.map((a) => a.root));
  // A short, soft contact patch under each moving figure. Baked building shadows stay on the deck.
  const ink = document.createElement('canvas');
  ink.width = ink.height = 64;
  const pen = ink.getContext('2d')!,
    fall = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  fall.addColorStop(0, '#060307e8');
  fall.addColorStop(0.4, '#0501058c');
  fall.addColorStop(1, '#05020300');
  pen.fillStyle = fall;
  pen.fillRect(0, 0, 64, 64);
  const shade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(ink),
    transparent: true,
    depthWrite: false,
  });
  const patch = new T.PlaneGeometry(1.42, 0.94);
  const riderShade = new T.Mesh(patch, shade);
  riderShade.visible = false;
  for (const a of [rider, clerk, ...people]) {
    const shadow = a === rider ? riderShade : new T.Mesh(patch, shade);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.022;
    a.root.add(shadow);
  }
  const keyLight = new T.PointLight(0xffd99e, 8, 5),
    rim = new T.PointLight(0xa5fbd9, 12, 5);
  scene.add(keyLight, rim);
  const chip = new T.Group();
  const wafer = new T.Mesh(
    new T.BoxGeometry(0.23, 0.32, 0.035),
    new T.MeshBasicMaterial({ color: 0xffc25e }),
  );
  chip.add(wafer);
  for (let i = 0; i < 4; i++) {
    const c = new T.Mesh(
      new T.BoxGeometry(0.16, 0.022, 0.042),
      new T.MeshBasicMaterial({ color: 0x492914 }),
    );
    c.position.y = 0.025 + i * 0.043;
    chip.add(c);
  }
  scene.add(chip);
  chip.visible = false;
  const boxes = city.blocks.map(
    ({ x, z, w, d, h }) => new T.Box3(new V(x - w / 2, -100, z - d / 2), new V(x + w / 2, h, z + d / 2)),
  );
  const eye = new V(),
    p = new V(),
    vel = new V(),
    dir = new V(),
    intersect = new V(),
    ray = new T.Ray();
  const floor = (v: T.Vector3) => city.floor(v.x, v.z);
  const distance = (v: T.Vector3) => Math.hypot(p.x - v.x, p.z - v.z);
  function range(from: T.Vector3, to: T.Vector3) {
    let max = from.distanceTo(to);
    ray.origin.copy(from);
    ray.direction.subVectors(to, from).normalize();
    for (const b of boxes)
      if (ray.intersectBox(b, intersect)) max = Math.min(max, intersect.distanceTo(from));
    return max;
  }
  function free(v: T.Vector3) {
    return (
      floor(v) > -1 &&
      !city.blocks.some(
        (b) =>
          b.h > floor(v) + 0.28 &&
          Math.abs(v.x - b.x) < b.w / 2 + 0.34 &&
          Math.abs(v.z - b.z) < b.d / 2 + 0.34,
      )
    );
  }
  function move(v: T.Vector3, dx: number, dz: number) {
    for (const k of ['x', 'z'] as const) {
      const was = v[k];
      v[k] += k === 'x' ? dx : dz;
      if (!free(v)) v[k] = was;
    }
    v.y = floor(v);
  }
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let page: Page = 'title',
    step: Step = 'office',
    time = 0,
    night = 0,
    phase = 0,
    angle = 0,
    pitch = 0,
    look = 0,
    hop = 0,
    vertical = 0,
    height = 1.62;
  let behind = false,
    trainTime = 0,
    warning = false,
    routeCall = false,
    departed = false;
  let wantRadio = true;
  let firedAtDom = false;
  let riding = false,
    drawn = false,
    scan = false,
    alert = false,
    helped = false,
    air = false,
    muted = false,
    juice = 1,
    health = 100,
    scanTime = 0,
    elapsed = 0;
  let firing = false,
    charge = 0,
    cool = 0,
    stun = 0,
    damage = 0,
    hit = 0,
    radio = 0,
    sway = 0,
    kills = 0,
    hold = 0,
    checkpoint = false;
  let sound: ReturnType<typeof createSound> | undefined;
  const held = new Set<string>(),
    down = (s: string) => +held.has(s);
  let sx = 0,
    sy = 0,
    drag = false;
  function announce(msg: string, seconds = 4) {
    $('radio').textContent = msg;
    radio = seconds;
    sound?.cue('radio');
  }
  function clear() {
    held.clear();
    look = sx = sy = charge = 0;
    drag = firing = false;
  }
  function audio() {
    if (!sound && page === 'live' && window.AudioContext) sound = createSound(signal);
    const on = !muted && (page === 'live' || page === 'train' || page === 'talk') && juice > 0;
    sound?.enable(on);
    bike.audio(on && page === 'live');
  }
  function switchPage(next: Page) {
    page = next;
    el.dataset.page = next;
    clear();
    audio();
    hud.hidden = page !== 'live';
    layer.hidden = page === 'live' || page === 'talk' || page === 'train';
    card.hidden = page !== 'talk';
    tools.hidden = layer.hidden;
    if (page === 'live') {
      if (!touch && document.pointerLockElement !== canvas)
        canvas.requestPointerLock?.()?.catch(() => {});
    } else if (document.pointerLockElement === canvas) document.exitPointerLock();
  }
  function live() {
    switchPage('live');
  }
  function button(parent: Element, label: string, fn: () => void, play = false) {
    const b = document.createElement('button');
    b.append(icon(play ? Play : ArrowRight, 16), label);
    b.onclick = fn;
    parent.append(b);
  }
  let speaking: typeof clerk | undefined;
  function conversation(dt: number) {
    if (!speaking) return;
    const a = speaking;
    const seated = a === clerk;
    const v = a.root.position;
    if (a === mark) mark.pose(time, 0, 'idle', true);
    else a.pose(time, 0, 'idle');
    // Meet the off-axis conversation camera once the operator lowers her glove.
    a.root.rotation.y = seated ? 0 : Math.PI + (a === mark ? 0.17 : 0);
    const h = seated ? 1.54 : 1.59,
      side = seated ? -1 : 1;
    cam.position.set(v.x + side * 0.4, v.y + h + 0.05, v.z + side * (cam.aspect < 1 ? 1.81 : 1.75));
    const wide = cam.aspect >= 1.22;
    cam.lookAt(v.x - 0.07 * side, v.y + h - (wide ? 0.12 : 0.3), v.z);
    cam.fov = wide ? (seated ? 44 : 36) : 54;
    if (wide) cam.rotateY(-Math.atan((seated ? 0.103 : 0.132) * cam.aspect));
    cam.updateProjectionMatrix();
    keyLight.position.set(v.x - 0.72, v.y + 2.05, v.z + side * 1.1);
    keyLight.intensity = 1.3;
    keyLight.color.setHex(seated ? 0xffdfb6 : 0xd4d9ff);
    rim.position.set(v.x + 0.35, v.y + 2, v.z - side * 0.75);
    rim.intensity = 5;
    rim.color.setHex(seated ? 0x94a6ff : 0xffdfaf);
    gun.update(dt, time, 0, 0, 0, false);
    rider.root.visible = false;
    city.update(dt, time, phase);
    renderer.render(scene, cam);
  }
  function talk(who: string, line: string, choices: [string, () => void][], warrant = false) {
    switchPage('talk');
    speaking = who.startsWith('Night clerk')
      ? clerk
      : who.startsWith('Zofia')
        ? mark
        : who.startsWith('Commuter')
          ? woman
          : undefined;
    if (speaking) conversation(0.016);
    sound?.cue('radio');
    card.innerHTML = `<div class="ls-box"><div class="ls-feed">${warrant ? punchStrip(gates.count) : ''}<small>${who}</small><p>${line}</p></div><div class="ls-choices"></div></div>`;
    choices.forEach(([label, fn]) => button($('choices'), label, fn));
    card.querySelector('button')?.focus({ preventScroll: true });
  }
  function menu(which: 'title' | 'paused' | 'help' | 'lost' | 'end', title = '', copy = '') {
    switchPage(which);
    const first = which === 'title';
    layer.innerHTML = first
      ? `${crest}<h1>Last<span>Service</span></h1><div class="ls-kicker">Bytom &nbsp;·&nbsp; 04:12 &nbsp;/&nbsp; 2097</div>`
      : `<small>${which === 'end' ? 'Last service   /   05:00' : 'Bytom   /   Night shift'}</small><h2>${title}</h2>${copy ? `<p>${copy}</p>` : ''}`;
    const consolePanel = document.createElement('div');
    consolePanel.className = 'ls-console';
    consolePanel.append(...Array.from(layer.childNodes));
    layer.append(consolePanel);
    if (which === 'help' || which === 'paused') {
      const n = document.createElement('div');
      n.className = 'ls-note';
      n.textContent = touch
        ? 'Drag left to move and right to look. Use to talk, mount or dismount. Scan Lis to identify her or hold an inspector in view to jam it. Drag on Fire to aim while charging. Release to shoot. Drag farther to boost. Hold Rise or Lower for altitude. Brake over a deck to park.'
        : instructions;
      consolePanel.append(n);
    }
    const list = document.createElement('div');
    list.className = 'ls-list';
    consolePanel.append(list);
    if (first) {
      button(list, 'Begin shift', () => start(false), true);
      button(list, 'Controls', () => menu('help', 'Field manual'));
    } else if (which === 'help') button(list, 'Back', () => menu('title'));
    else if (which === 'paused') {
      button(list, 'Resume', live, true);
      button(list, 'Read warrant', journal);
      button(list, juice ? 'Feedback on' : 'Feedback off', () => {
        juice = 1 - juice;
        menu('paused', 'Paused');
      });
    } else if (which === 'lost') button(list, 'Retry at market', () => start(true));
    else
      button(list, 'Another night', () => {
        phase = night = 0;
        chip.visible = false;
        menu('title');
      });
  }
  function pause() {
    if (page === 'live') menu('paused', 'Paused');
  }
  $('pause').onclick = pause;
  $('tools button').onclick = () => {
    muted = !muted;
    audio();
    $('tools button').textContent = muted ? 'Sound off' : 'Sound on';
  };
  function aimAt(to: T.Vector3) {
    angle = Math.atan2(p.x - to.x, p.z - to.z);
    pitch = 0;
  }
  function start(retry: boolean) {
    behind = warning = routeCall = departed = false;
    wantRadio = true;
    step = retry ? 'trace' : 'office';
    health = 100;
    kills = elapsed = scanTime = damage = hit = cool = stun = hop = vertical = radio = hold = 0;
    night = retry ? 16 : 0;
    phase = retry ? 0.3 : 0;
    firedAtDom = false;
    checkpoint = retry;
    gates.reset(retry);
    city.broadcast(null);
    riderShade.visible = false;
    helped = alert = air = riding = drawn = scan = chip.visible = false;
    vel.setScalar(0);
    p.set(retry ? 0 : -10, retry ? 10 : 0, retry ? -218 : 7.1);
    aimAt(retry ? hall : broker);
    bp.set(0, retry ? 10 : 0, retry ? -214 : 0);
    bike.root.rotation.set(0, 0, 0);
    bike.stop();
    people.forEach((a) => {
      a.p.copy(a.home);
      a.jam = a.lock = 0;
      a.hp = a.id === 0 ? 3 : 2;
      a.hurt = 0;
      a.clock = 1.6 + 0.4 * a.id;
      a.root.rotation.set(0, Math.PI, 0);
    });
    live();
    announce(
      retry ? '04:28   /   Market checkpoint' : '“Irena. Last ticket on the board. Come to the window.”',
    );
  }
  function journal() {
    talk(
      'Silesian Transit   /   Recovery 06',
      step === 'office'
        ? 'Report to the clerk at the night window.'
        : step === 'return'
          ? 'All forty-six names are on the air. Present implant 719 at the Bytom night window to claim your ticket.'
          : step === 'carrier'
            ? 'Return implant 719 to the clerk for one seat. He will erase the other names. The transmitter east of Dom can put the roll on the air first.'
            : step === 'drop'
              ? 'Collect implant 719 from the waiting hall. Payment at the Bytom night window.'
              : 'Zofia Lis, switch operator. Look for the glass ship behind Dom market. Scan for implant 719. Payment on delivery of the chip — one seat on the last train.',
      step === 'carrier'
        ? [
            [
              wantRadio ? 'Route to clerk' : 'Route to transmitter',
              () => {
                wantRadio = !wantRadio;
                live();
              },
            ],
            ['Close', live],
          ]
        : [['Close', live]],
      true,
    );
  }
  function accept() {
    step = 'trace';
    night = 5;
    aimAt(bp);
    live();
    sound?.cue('chip');
    announce('“Ride through three signal arches. Their seals will fool the inspectors.”', 5);
  }
  function report() {
    trainTime = 0;
    switchPage('train');
    gun.update(0, time, 0, 0, 0, false);
    scene.add(rider.root);
    rider.root.visible = true;
    people.forEach((a) => (a.root.visible = false));
    sound?.departure();
  }
  function conclude() {
    const end = air
      ? helped
        ? 'A carriage full'
        : 'Roll call'
      : helped
        ? 'One seat empty'
        : 'Window seat';
    const line = air
      ? 'The clerk punches your ticket. At five, the station speakers begin to read the names. Forty-six people step out of the rain. The driver opens the freight doors. ' +
        (helped ? 'Zofia passes you a paper cup of coffee.' : 'They read Zofia’s name twice.')
      : 'You hear the chip crack inside the press. The platform clocks turn over together. ' +
        (helped
          ? 'From your seat you can see Zofia trying every door.'
          : 'The other passengers are all wearing the same blue uniform as the clerk.') +
        ' The train leaves on time.';
    menu('end', end, line);
    layer
      .querySelector('.ls-list')
      ?.insertAdjacentHTML(
        'beforebegin',
        `<small>Paid   /   1 ticket   ·   ${kills} down   ·   ${air ? 'Roll aired' : 'Roll erased'}</small>`,
      );
  }
  function carry(spared: boolean) {
    step = 'carrier';
    helped = spared;
    night = Math.max(29, night);
    chip.visible = scan = false;
    alert = !spared || gates.count < 3;
    aimAt(bp);
    live();
    sound?.cue('chip');
    announce(
      !alert
        ? '“Your three seals cleared us. Take the roll east, to the tower.”'
        : spared
          ? '“Run, Irena. Scan an inspector to jam its sights.”'
          : 'Chip 719   /   46 cancelled tickets. A transmitter east of here can restore the list.',
      6,
    );
  }
  function negotiate() {
    talk(
      'Zofia Lis   /   Switch operator',
      '“They sold the same seat forty-six times. I kept the roll in here.” She taps the port behind her ear. “You want your ticket? Take the chip. Just put those names on the air first.”',
      [
        ['Take the chip quietly', () => carry(true)],
        ['Back away', live],
      ],
    );
  }
  function onBike() {
    return distance(bp) < 4.2;
  }
  function prompt() {
    if (riding)
      return floor(bp) < 0
        ? 'Fly over a landing deck'
        : bike.speed > 7
          ? 'Brake to land'
          : bp.y - floor(bp) > 2
            ? 'Descend to park'
            : 'Dismount';
    if (step === 'office' && distance(broker) < 5) return 'Speak to the clerk';
    if ((step === 'carrier' || step === 'return') && distance(broker) < 5) return 'Claim your ticket';
    if (step === 'match' && distance(mark.root.position) < 4.5 && !alert && !drawn)
      return 'Hear Zofia out';
    if (step === 'drop' && distance(chip.position) < 3.3) return 'Recover implant 719';
    if (step === 'carrier' && distance(relay) < 5) return 'Transmit the roll';
    if (onBike()) return step === 'office' ? 'Collect your warrant first' : 'Mount bike';
    if (step === 'trace' && distance(woman.root.position) < 3.5) return 'Ask about Zofia';
    return '';
  }
  function use() {
    if (page !== 'live') return;
    if (riding) {
      if (prompt() !== 'Dismount') {
        announce(prompt(), 1.5);
        return;
      }
      for (let i = 0; i < 12; i++) {
        const a = bike.root.rotation.y + (i * Math.PI) / 6;
        const v = bp.clone().add(new V(1.6 * Math.cos(a), 0, -1.6 * Math.sin(a)));
        if (!free(v) || Math.abs(floor(v) - bp.y) > 2.1) continue;
        p.copy(v);
        p.y = floor(p);
        angle = bike.root.rotation.y;
        pitch = 0;
        riding = false;
        bike.stop();
        vel.setScalar(0);
        sound?.cue('door');
        return;
      }
      announce('Find more room to park');
      return;
    }
    switch (prompt()) {
      case 'Speak to the clerk':
        talk(
          'Night clerk   /   04:12',
          '“Train leaves at five. One seat left, Irena. Zofia Lis stole a passenger roll. Find her at Dom, across the viaduct. Verify implant 719 and bring it here. I don’t care how you get it.”',
          [
            ['Accept warrant', accept],
            [
              'Who is she?',
              () =>
                talk(
                  'Night clerk',
                  '“The woman who used to call out the stops. If you’ve ever slept on the train, you know her voice.”',
                  [['Accept warrant', accept]],
                ),
            ],
          ],
        );
        return;
      case 'Hear Zofia out':
        negotiate();
        return;
      case 'Ask about Zofia':
        talk(
          'Commuter   /   Dom',
          '“Red coat. Under the glass ship in the waiting hall. She told me to keep my ticket, even after they punched a hole through it.”',
          [['Leave', live]],
        );
        return;
      case 'Recover implant 719':
        carry(false);
        return;
      case 'Transmit the roll':
        talk(
          'Radiowęzeł   /   719 kHz',
          'Forty-six names. The first is yours. The clerk will receive the transmission too.',
          [
            [
              'Go on air',
              () => {
                air = true;
                city.broadcast(time);
                night = 41;
                step = 'return';
                live();
                sound?.cue('lock');
                announce('“Passenger one. Irena Borowska. Passenger two. Leon Las…”', 6);
              },
            ],
            ['Leave', live],
          ],
        );
        return;
      case 'Claim your ticket':
        talk(
          'Night clerk   /   04:59',
          air
            ? '“The line’s been ringing for ten minutes. Give me the chip before they close the gate.”'
            : '“Put it in the press. That will wipe the register. You’ll be through the gate in a minute.”',
          [
            ['Hand over chip', report],
            ['Wait', live],
          ],
        );
        return;
      case 'Mount bike':
        bike.root.add(rider.root);
        rider.root.position.setScalar(0);
        rider.root.rotation.set(0, 0, 0);
        riding = true;
        scan = drawn = firing = false;
        charge = hop = vertical = 0;
        look = 0;
        vel.setScalar(0);
        p.copy(bp);
        // Lift off aimed down the route when leaving a terminal.
        if (step === 'trace' && bp.z > -20) bike.root.rotation.y = 0;
        else if (
          (step === 'carrier' || step === 'return') &&
          (distance(market) < 48 || distance(relay) < 36)
        ) {
          const target = objective()[2];
          bike.root.rotation.y = Math.atan2(bp.x - target.x, bp.z - target.z);
        }
        sound?.cue('door');
        return;
      default:
        announce(prompt() || 'Move closer', 1.25);
    }
  }

  function toggleScan() {
    if (riding) return;
    scan = !scan;
    drawn = firing = false;
    charge = 0;
    sound?.cue('scan');
  }
  function draw() {
    if (riding) return;
    drawn = !drawn;
    scan = firing = false;
    charge = 0;
    sound?.cue('door');
  }
  function windup() {
    if (!drawn || cool > 0 || riding || page !== 'live') return;
    firing = true;
    sound?.cue('charge');
  }
  function shoot() {
    if (!firing) return;
    firing = false;
    const power = charge;
    charge = 0;
    if (cool > 0 || page !== 'live' || !drawn) return;
    cool = 0.31;
    cam.getWorldDirection(dir);
    const to = eye.clone().addScaledVector(dir, 70);
    let best = range(eye, to),
      target: (typeof people)[number] | undefined;
    if (dir.y < 0) best = Math.min(best, (p.y - eye.y) / dir.y);
    for (const a of people) {
      if (a.hp <= 0) continue;
      const v = a.p.clone().sub(eye),
        d = (v.x * dir.x + v.z * dir.z) / (1 - dir.y * dir.y);
      const y = eye.y + d * dir.y - a.p.y,
        margin = Math.min(0.65, d * (touch ? 0.04 : 0.014));
      if (a.id >= 1 && a.id <= 3 && y < 0.85 - margin) continue;
      if (
        d <= 0 ||
        d > best ||
        y < -0.1 ||
        y > 1.95 + margin ||
        Math.hypot(v.x - dir.x * d, v.z - dir.z * d) > 0.4 + margin
      )
        continue;
      target = a;
      best = d;
    }
    if (target && (target.id > 3 || (target === people[0] && step !== 'match'))) {
      announce(
        target.id > 3 ? 'Interlock  /  Commuter' : 'Interlock  /  Confirm implant with scanner',
        2,
      );
      return;
    }
    if (distance(hall) < 46) alert = firedAtDom = true;
    sound?.cue('weapon');
    gun.shot(eye, to.copy(eye).addScaledVector(dir, best), false, !!target, power, juice);
    if (!target) return;
    hit = 0.14;
    target.hurt = 0.32;
    target.hp -= power >= 0.82 ? 3 : power >= 0.32 ? 2 : 1;
    hold = reduced ? 0 : juice * (target.hp <= 0 ? 0.065 : 0.027);
    move(target.p, dir.x * 0.26, dir.z * 0.26);
    if (target.hp <= 0) {
      kills++;
      if (!target.id) {
        step = 'drop';
        chip.visible = true;
        chip.position.copy(target.p);
        chip.position.y += 0.65;
        announce('719 disconnected. Collect the implant.', 2);
      }
    }
  }
  function lookBy(x: number, y: number) {
    if (riding) look += x;
    else {
      angle -= x * (scan ? 0.0018 : 0.0028);
      pitch = clamp(pitch - y * 0.0026, -1.26, 1.24);
    }
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (page !== 'live' || e.metaKey || e.code === 'Tab') return;
      held.add(e.code);
      e.preventDefault();
      if (e.repeat) return;
      switch (e.code) {
        case 'KeyG':
          behind = !behind;
          break;
        case 'KeyP':
        case 'Escape':
          pause();
          break;
        case 'KeyE':
          use();
          break;
        case 'KeyQ':
          toggleScan();
          break;
        case 'KeyF':
          draw();
          break;
        case 'KeyJ':
          journal();
          break;
        case 'KeyT':
          if (step === 'carrier') {
            wantRadio = !wantRadio;
            announce(wantRadio ? 'Route set to Radio' : 'Route set to Bureau', 2);
          }
          break;
        case 'KeyV':
          juice = 1 - juice;
          audio();
          announce(juice ? 'Feedback on' : 'Feedback off', 1.3);
          break;
        case 'Space':
          if (!riding && hop === 0) vertical = 5.6;
          break;
        case 'KeyX':
          windup();
          break;
      }
    },
    { signal },
  );
  window.addEventListener(
    'keyup',
    (e) => {
      held.delete(e.code);
      if (e.code === 'KeyX') shoot();
    },
    { signal },
  );
  window.addEventListener('blur', pause, { signal });
  let locked = false;
  document.addEventListener(
    'pointerlockchange',
    () => {
      const before = locked;
      locked = document.pointerLockElement === canvas;
      if (before && !locked) pause();
    },
    { signal },
  );
  document.addEventListener(
    'mousemove',
    (e) => {
      if (page === 'live' && (drag || document.pointerLockElement === canvas))
        lookBy(e.movementX, e.movementY);
    },
    { signal },
  );
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (page !== 'live' || e.pointerType === 'touch') return;
    if (e.button === 2) toggleScan();
    if (e.button === 0) {
      drag = true;
      windup();
    }
  };
  window.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'mouse' && e.button === 0) {
        drag = false;
        shoot();
      }
    },
    { signal },
  );
  if (touch) {
    $('touch').hidden = false;
    const [act, lens, weap, fire] = $('touch').querySelectorAll('button');
    act.onclick = use;
    for (const [button, key, foot] of [
      [lens, 'KeyR', toggleScan],
      [weap, 'KeyC', draw],
    ] as const) {
      button.onpointerdown = (e: PointerEvent) => {
        if (riding) {
          button.setPointerCapture(e.pointerId);
          held.add(key);
        }
      };
      button.onlostpointercapture = () => held.delete(key);
      button.onclick = () => {
        if (!riding) foot();
      };
    }
    // Allow a single thumb to hold the trigger and fine-tune aim before release.
    let aimX = 0,
      aimY = 0;
    fire.onpointermove = (e) => {
      if (!fire.hasPointerCapture(e.pointerId) || !firing) return;
      lookBy((e.clientX - aimX) * 1.65, (e.clientY - aimY) * 1.65);
      aimX = e.clientX;
      aimY = e.clientY;
    };
    fire.onpointercancel = () => {
      firing = false;
      charge = 0;
    };
    fire.onpointerdown = (e) => {
      aimX = e.clientX;
      aimY = e.clientY;
      fire.setPointerCapture(e.pointerId);
      if (riding) held.add('Space');
      else windup();
    };
    fire.onlostpointercapture = () => {
      held.delete('Space');
      shoot();
    };
    const sticks = new Map<number, { x: number; y: number; left: boolean }>();
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      canvas.setPointerCapture(e.pointerId);
      sticks.set(e.pointerId, { x: e.clientX, y: e.clientY, left: e.clientX < el.clientWidth * 0.44 });
    });
    canvas.onpointermove = (e) => {
      const a = sticks.get(e.pointerId);
      if (!a) return;
      const x = e.clientX - a.x,
        y = e.clientY - a.y;
      if (a.left) {
        sx = clamp(x / 45, -1, 1);
        sy = clamp(-y / 45, -1, 1);
      } else {
        lookBy(x * 2.6, y * 2.6);
        a.x = e.clientX;
        a.y = e.clientY;
      }
    };
    canvas.onlostpointercapture = (e) => {
      if (sticks.get(e.pointerId)?.left) sx = sy = 0;
      sticks.delete(e.pointerId);
    };
  }
  const up = new V(0, 1, 0);
  function drive(dt: number) {
    const gas = clamp(sy + down('KeyW') - down('KeyS'), -1, 1),
      steer = clamp(sx + down('KeyD') - down('KeyA'), -1, 1),
      boost = !!(down('ShiftLeft') || down('ShiftRight') || (touch && sy > 0.96));
    const turn = down('ArrowRight') - down('ArrowLeft');
    const j = reduced ? 0 : juice;
    // Light lane assistance only when coasting straight on the curved deck.
    let assist = 0;
    if (
      riding &&
      gas > 0 &&
      !turn &&
      Math.abs(steer) < 0.1 &&
      Math.abs(look) < 0.5 &&
      bp.z < -12 &&
      bp.z > -211 &&
      floor(bp) >= 0
    ) {
      const dz = Math.cos(bike.root.rotation.y) > 0 ? -19 : 19;
      const u = clamp((-bp.z - dz - 25) / 180, 0, 1);
      const error = -Math.atan2(32 * Math.sin(u * Math.PI) - bp.x, -dz) - bike.root.rotation.y;
      const bend = Math.atan2(Math.sin(error), Math.cos(error));
      if (Math.abs(bend) < 0.75) assist = clamp(-bend * 1.38, -0.34, 0.34);
    }
    bike.update(
      dt,
      {
        gas,
        steer: clamp(steer + turn + assist, -1, 1),
        boost,
        brake: held.has('Space'),
        lift: down('KeyR') - down('KeyC'),
        look,
      },
      riding ? cam : null,
      j,
    );
    look = 0;
    rider.root.visible = riding;
    if (riding) {
      rider.pose(time, 0, 'ride', bike.root.rotation.z, bike.speed / 23);
      p.copy(bp);
      angle = bike.root.rotation.y;
      cam.fov = damp(cam.fov, 70 + j * bike.speed * 0.29, 6, dt);
      eye.copy(bp);
      eye.y += 1.45;
    } else {
      angle -= turn * dt * 2.1;
      pitch = clamp(pitch + (down('ArrowUp') - down('ArrowDown')) * dt * 1.7, -1.26, 1.24);
      const low = held.has('ControlLeft') || held.has('KeyC');
      const wish = new V(steer, 0, -gas)
        .clampLength(0, 1)
        .applyAxisAngle(up, angle)
        .multiplyScalar(low ? 2 : scan ? 3.3 : boost ? 7.5 : 4.85);
      vel.lerp(wish, 1 - Math.exp(-dt * (hop ? 6 : 16)));
      const before = p.clone();
      move(p, dt * vel.x, dt * vel.z);
      if (before.x === p.x) vel.x = 0;
      if (before.z === p.z) vel.z = 0;
      sway += dt * vel.length() * 2;
      vertical -= dt * 16;
      hop = Math.max(0, hop + vertical * dt);
      if (!hop) {
        if (vertical < -3) sound?.cue('door');
        vertical = 0;
      }
      height = damp(height, low ? 0.96 : 1.61, 16, dt);
      eye.copy(p);
      eye.y += height + hop;
      cam.position.copy(eye);
      cam.position.y += j * Math.sin(sway) * Math.min(0.024, vel.length() * 0.005);
      cam.rotation.set(pitch + j * cool * cool * 0.36, angle, j * 0.09 * Math.max(0, stun), 'YXZ');
      if (behind && !scan && !drawn) {
        const back = new V(0.6, 0.64, 3.75).applyEuler(cam.rotation);
        const gap = range(eye, eye.clone().add(back));
        if (gap > 1.2) {
          scene.add(rider.root);
          rider.root.visible = true;
          rider.root.position.copy(p);
          rider.root.position.y += hop;
          rider.root.rotation.set(0, angle, 0);
          rider.pose(time, Math.min(1, vel.length() / 3), 'idle');
          cam.position.copy(eye).add(back.setLength(gap - 0.25));
          cam.rotation.x -= 0.14;
        }
      }
      cam.fov = damp(cam.fov, scan ? 52 : 70 + (boost ? j * 3 : 0), 13, dt);
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.getWorldDirection(dir);
    if (step === 'trace' && gates.update(bp, riding, time)) {
      sound?.cue('chip');
      if (j)
        $('task').animate(
          [
            { transform: 'translateY(-3px)', filter: 'brightness(1.4)' },
            { transform: 'translateY(1px)', offset: 0.35 },
            { transform: 'none', filter: 'none' },
          ],
          { duration: 160, easing: 'ease-out' },
        );
      announce(
        gates.count === 3
          ? 'Transit clearance granted. Keep your pistol stowed.'
          : 'Seal ' + gates.count + ' of 3    /    ' + gates.last,
        2.1,
      );
    }
    if (!departed && step === 'trace' && riding && p.z < -66 && !checkpoint) {
      departed = true;
      announce('“Next stop, Dom. Passengers without a seat must remain aboard.”', 4);
    }
    if (!routeCall && step === 'carrier' && distance(market) > 45) {
      routeCall = true;
      announce('Clerk   /   “Come straight back. Stay clear of the radio mast.”', 4);
    }
    if (!warning && step === 'return' && p.x < 75) {
      warning = true;
      announce('“Passenger forty-six. Zofia Lis. End of list.”', 4);
    }
    if (!checkpoint && distance(market) < 28) {
      checkpoint = true;
      night = 16;
      announce('“Dom. Please mind the gap between the platform and the city.”', 4.8);
    }
  }
  const vis = $('read'),
    warn = $('warning');
  function simulate(dt: number) {
    if (alert && !drawn && !firedAtDom && (step === 'trace' || step === 'match')) {
      alert = false;
      announce('Inspection cancelled. Keep your pistol stowed to talk.', 2);
    }
    let incoming = false,
      read = '',
      finding = false;
    for (const a of people) {
      const guard = a.id >= 1 && a.id <= 3;
      const d = distance(a.p);
      a.root.visible = d < 95;
      if (!a.root.visible) continue;
      if (a.hp <= 0) {
        a.root.rotation.x = 0;
        a.pose(time, 0, 'dead');
        continue;
      }
      a.hurt = Math.max(0, a.hurt - dt);
      const chest = a.p.clone();
      chest.y += 1.32;
      const v = chest.clone().sub(eye);
      const clearShot = d < 36 && range(eye, chest) >= v.length() - 0.04;
      const dot = v.normalize().dot(dir);
      if (scan && clearShot && dot > (d < 5 ? 0.84 : 0.976)) {
        if (!a.id && step === 'trace') {
          finding = true;
          scanTime += dt;
          if (scanTime > 0.78) {
            scan = false;
            step = 'match';
            night = 23;
            sound?.cue('lock');
            announce('719  /  Zofia Lis. Approach unarmed to talk, or draw your pistol.', 5);
          }
        }
        if (!read)
          read = !a.id
            ? step === 'trace'
              ? 'READING  ' + Math.round((scanTime * 100) / 0.78) + '%'
              : '719   ZOFIA LIS'
            : guard
              ? 'INSPECTOR   /   ARMED'
              : 'PASSENGER   /   VOID';
      }
      if (guard) {
        a.jam = Math.max(0, a.jam - dt);
        const focus = scan && clearShot && dot > (touch ? 0.965 : 0.985) && !finding;
        if (focus && !a.jam) {
          a.lock += dt;
          if (a.lock >= 0.52) {
            a.jam = 12;
            a.lock = 0;
            sound?.cue('lock');
            hit = 0.14;
          }
        } else a.lock = 0;
        if (focus && read.startsWith('INSPECTOR'))
          read = a.jam
            ? 'OFFLINE  ' + Math.ceil(a.jam) + ' s'
            : 'JAMMING  ' + Math.floor((100 * a.lock) / 0.52) + '%';
        if (a.jam > 0) {
          a.clock = Math.max(a.clock, 1.4);
          a.pose(time, 0, 'dead');
          continue;
        }
      }
      if (guard && drawn && d < 17 && clearShot) alert = true;
      const threat = guard && alert && d < 33;
      const aim = threat && clearShot;
      const dest = threat ? p : a.home.clone();
      if (!threat) {
        if (a.id > 0) {
          dest.x += Math.sin(time * 0.43 + a.id) * 2;
          dest.z += Math.sin(time * 0.62 + a.id) * 1.5;
        }
        if ((alert && a.id > 3) || (!a.id && helped)) dest.z = a.id > 3 ? -208 : -263;
      }
      const delta = dest.clone().sub(a.p);
      delta.y = 0;
      const walking = delta.length() > (threat && aim ? 8 : 0.32) && a.hurt <= 0;
      if (walking) {
        delta.setLength((threat ? 2.3 : alert ? 2 : 1.1) * dt);
        move(a.p, delta.x, delta.z);
      }
      const face = walking && !aim ? dest : p;
      const yaw = d < 15 || walking || aim ? Math.atan2(a.p.x - face.x, a.p.z - face.z) : Math.PI;
      const turn = yaw - a.root.rotation.y;
      a.root.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * (guard ? 11 : 6)));
      a.root.rotation.x = reduced ? 0 : -a.hurt * 0.7 * juice;
      if (aim) {
        if (!a.hurt) a.clock -= dt;
        if (a.clock < 0.68) incoming = true;
        if (a.clock <= 0) {
          const miss =
            (riding && bike.speed > 6) || Math.abs(vel.x * v.z - vel.z * v.x) > 3.5 || hop > 0.5;
          const to = eye.clone();
          if (miss) to.y += 1.25;
          gun.shot(chest, to, true, !miss, 0.5, juice);
          sound?.cue('enemy');
          a.clock = 2.4 + 0.3 * a.id;
          if (!miss) {
            damage = 0.5;
            health = Math.max(0, health - 12);
            sound?.cue('hurt');
            stun = 0.16;
          }
        }
      } else a.clock = Math.max(a.clock, 1.1);
      if (!a.id) mark.pose(time, walking ? 1 : 0, 'idle', d < 5.5 || helped);
      else a.pose(time + a.id, walking ? 1 : 0, aim && a.clock < 0.8 ? 'aim' : 'idle');
    }
    if (!finding) scanTime = Math.max(0, scanTime - dt * 1.6);
    vis.hidden = !scan;
    vis.textContent =
      read ||
      '719 kHz  /  ' +
        (distance(mark.root.position) > 55
          ? 'OUT OF RANGE'
          : Math.round(distance(mark.root.position)) + ' m');
    warn.hidden = !incoming;
    warn.textContent =
      !firedAtDom && drawn && (step === 'match' || step === 'trace')
        ? 'STOW WEAPON OR STRAFE'
        : 'INCOMING    /    STRAFE';
    if (!health) {
      sound?.cue('death');
      menu(
        'lost',
        'Line cut',
        'The last thing you remember is the platform announcement. Try again from your arrival at Dom.',
      );
    }
  }

  // The compass follows the next bend, and yields to the scanner in the market.
  function objective(): [string, string, T.Vector3] {
    const tracing = step === 'trace';
    const home = step === 'return' || (step === 'carrier' && !wantRadio);
    const near = distance(market) < 62;
    if (step === 'office') return ['Collect the warrant', 'Bureau', broker];
    if (step === 'match')
      return [alert ? 'Recover implant 719' : 'Talk or take the chip', 'Lis', mark.root.position];
    if (step === 'drop') return ['Collect implant 719', 'Chip', chip.position];
    if (tracing && near && riding) return ['Land at the market', 'Dom', market];
    if (tracing && near)
      return [
        scan ? 'Hold Lis in view' : 'Scan by the glass ship',
        'Dom',
        distance(hall) < 10 ? mark.root.position : hall,
      ];
    if ((home || step === 'carrier') && distance(broker) < 31)
      return ['Return the chip', 'Bureau', broker];
    if (step === 'carrier' && wantRadio && distance(relay) < 32)
      return ['Broadcast the names', 'Radio', relay];
    if (!riding && distance(bp) > 4.2)
      return [step === 'trace' ? 'Find the motorcycle' : 'Return to your bike', 'Bike', bp];
    if (step === 'carrier' && wantRadio) {
      if (p.z < -175 && p.x < 60) return ['Fly to the transmitter', 'Crossing', new V(46, 12, -168)];
      return ['Fly east above the fog', 'Radio', new V(130, 18, -135)];
    }
    if (home && p.x > 47) return ['Ride home', 'Junction', new V(36, 6, -109)];
    if ((home && p.z < -31) || (tracing && p.z > -195)) {
      const s = clamp((-p.z - 25 + (home ? -39 : 39)) / 180, 0, 1);
      return [
        home ? 'Return to the clerk' : 'Follow the high road',
        home ? 'South' : 'North',
        new V(32 * Math.sin(s * Math.PI), 10 * s, -25 - 180 * s),
      ];
    }
    return home ? ['Return to the clerk', 'Bureau', broker] : ['Find the glass ship', 'Market', market];
  }
  let lastReceipt = '';
  function hudFrame() {
    const [task, name, dest] = objective();
    const rel = Math.atan2(p.x - dest.x, p.z - dest.z) - angle;
    const delta = Math.atan2(Math.sin(rel), Math.cos(rel));
    $('needle').style.left = clamp(50 - delta * 41, 3, 97) + '%';
    $('compass').style.backgroundPositionX = angle * 60 + 'px';
    $('nav span').textContent =
      (delta > 0.95 ? 'L   ' : '') +
      name +
      '  ' +
      Math.round(distance(dest)) +
      ' m' +
      (delta < -0.95 ? '   R' : '');
    const m = Math.floor(12 + night);
    const label = `${punchStrip(gates.count)}<small>04:${m} · ${step === 'trace' ? 'DOM' : step === 'office' ? 'BYTOM' : step === 'carrier' && !touch ? 'T / ROUTE' : '719'}</small>${task}`;
    $('left strong').textContent = String(health);
    hud.dataset.alert = String(health < 37);
    if (lastReceipt !== label) {
      $('task').innerHTML = label;
      lastReceipt = label;
    }
    $('left i').style.transform = 'scaleX(' + health / 100 + ')';
    // A live galvanometer. At rest the service battery shows the number of collected seals.
    const level = clamp(
      riding
        ? bike.speed / 23
        : drawn
          ? charge
          : scan
            ? scanTime / 0.78
            : step === 'carrier' || step === 'return'
              ? 1
              : gates.count / 3,
      0,
      1,
    );
    $('pointer').style.transform = `rotate(${240 * level - 120}deg)`;
    $('left em').style.transform = 'scaleX(' + level + ')';
    $('right b').textContent = riding
      ? Math.round(bike.speed * 3.6) + ' KM/H'
      : scan
        ? '719'
        : drawn
          ? Math.round(charge * 100) + '%'
          : step === 'return' || step === 'carrier'
            ? '719'
            : gates.count + '/3';
    $('right small').textContent = riding
      ? step === 'trace'
        ? gates.count + ' / 3 seals'
        : 'ALT ' + Math.round(bp.y) + ' m'
      : scan
        ? 'Carrier'
        : drawn
          ? 'K-9  /  coil'
          : step === 'carrier' || step === 'return'
            ? 'Chip'
            : 'Seals';
    $('radio').hidden = radio <= 0 || !warn.hidden;
    $('vis').hidden = !scan;
    $('aim').hidden = riding || (!drawn && !scan);
    $('aim').classList.toggle('ls-hit', hit > 0);
    $('hurt').style.boxShadow = damage > 0 ? `inset 0 0 18vh rgba(255,50,12,${damage * 1.4})` : 'none';
    const verb = prompt(),
      useKey = touch ? 'Use' : 'E';
    let hint = verb ? useKey + '   /   ' + verb : '';
    if (riding) {
      if (bike.speed > 7 || floor(bp) < 0)
        hint =
          step === 'trace' && p.z > -195
            ? gates.count === 3
              ? 'Clearance granted'
              : 'Ride through the signal arches'
            : touch
              ? 'Brake over a deck'
              : 'Shift boost · Space brake · R / C altitude';
      else if (verb === 'Descend to park') hint = touch ? 'Lower to park' : 'C   /   Descend';
      else if (bike.speed < 1 && distance(market) > 36 && step === 'trace')
        hint = touch ? 'Drag left to ride' : 'W / S  throttle     A / D  bank     Shift  boost';
    } else if (!verb) {
      if (step === 'trace' && distance(hall) < 35 && !scan && !drawn)
        hint = touch ? 'Scan the operator' : 'Q   /   Scan the operator';
      else if (!drawn && (alert || step === 'match') && distance(hall) < 42)
        hint = alert
          ? touch
            ? 'Scan to jam inspectors'
            : 'Q  /  Scan to jam inspectors'
          : touch
            ? 'Move closer to talk'
            : 'Approach to talk   ·   F to draw';
      else if (drawn) hint = 'Hold fire to charge   /   Release to shoot';
      else if (elapsed < 12)
        hint = touch ? 'Drag left to walk, right to look' : 'WASD   /   Move      Mouse   /   Look';
    }
    if (touch && verb && !riding) hint = verb;
    if (scan && (!verb || step === 'trace')) hint = '';
    $('tip').textContent = hint;
    $('tip').hidden = !hint;
    if (touch) {
      const [act, b, c, d] = $('touch').querySelectorAll('button');
      act.textContent = riding
        ? 'Park'
        : verb === 'Mount bike'
          ? 'Ride'
          : verb === 'Hear Zofia out' || verb === 'Speak to the clerk'
            ? 'Talk'
            : verb === 'Recover implant 719'
              ? 'Take'
              : 'Use';
      act.classList.toggle('ready', !!verb && (!riding || verb === 'Dismount'));
      b.textContent = riding ? 'Rise' : scan ? 'Exit' : 'Scan';
      c.textContent = riding ? 'Lower' : drawn ? 'Stow' : 'Draw';
      d.hidden = !riding && !drawn;
      d.textContent = riding ? 'Brake' : 'Fire';
    }
  }
  const resize = () => {
    const w = el.clientWidth || 1,
      h = el.clientHeight || 1,
      k = Math.min(1.2, 1160 / w, 820 / h);
    renderer.setSize(Math.round(w * k), Math.round(h * k), false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  };
  const obs = new ResizeObserver(resize);
  obs.observe(el);
  resize();
  function splash() {
    train.update(-1);
    riderShade.visible = false;
    city.broadcast(null);
    if (rider.root.parent !== bike.root) {
      bike.root.add(rider.root);
      rider.root.position.setScalar(0);
      rider.root.rotation.set(0, 0, 0);
    }
    people.forEach((a) => (a.root.visible = false));
    rider.root.visible = true;
    rider.pose(reduced ? 0 : time, 0, 'ride');
    gates.hide();
    // Attract shot above the gap between the viaduct and the broadcast mast.
    const drift = reduced ? 0 : Math.sin(time * 0.53);
    const small = cam.aspect < 1;
    bp.set(84, 34 + drift * 0.08, -94);
    bike.root.rotation.set(0, 1.46, -0.09);
    keyLight.position.copy(bp).add(new V(-2, 2.45, -0.64));
    rim.position.copy(bp).add(new V(1, 2.25, -0.6));
    keyLight.color.setHex(0x9ed2de);
    rim.color.setHex(0xffd898);
    keyLight.intensity = 3;
    rim.intensity = 7;
    const d = small ? 8 : Math.max(5.2, 8.7 / cam.aspect);
    cam.position.set(bp.x - d * 0.86, bp.y + 1.02 + d * 0.48, bp.z - d * 0.39);
    cam.fov = small ? 50 : 40;
    cam.lookAt(bp.x, bp.y + (small ? -0.58 : 1.24), bp.z);
    cam.rotateY(small ? 0 : Math.atan(0.156 * cam.aspect));
    cam.updateProjectionMatrix();
    bike.update(0.016, { gas: 0, steer: 0, lift: 0, boost: false, brake: false, look: 0 }, null, juice);
    gun.update(0.016, time, 0, 0, 0, false);
  }
  let last = performance.now(),
    frame = 0;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0.001, 0.066);
    last = now;
    if (page === 'talk' && speaking) {
      if (!reduced) time += dt;
      conversation(dt);
      return;
    }
    if (page === 'train') {
      time += dt;
      trainTime += dt;
      const t = trainTime;
      const x = 0.84 * Math.max(0, t - 3) ** 2;
      train.update(t, air);
      riderShade.visible = true;
      rider.root.position.set(1.8 + x, 0.46, 28.35);
      rider.root.rotation.y = 0.16;
      rider.pose(time, 0, 'idle');
      mark.root.visible = air && helped;
      mark.root.position.set(0.85 + x, 0.46, 28.5);
      mark.root.rotation.y = -0.38;
      mark.pose(time, 0, 'idle', true);
      keyLight.position.set(2 + x, 2.7, 26.8);
      keyLight.color.setHex(0xffdeb0);
      rim.color.setHex(0x93baff);
      keyLight.intensity = 5;
      rim.position.set(4, 3, 23);
      rim.intensity = 6;
      const d = reduced ? 1 : T.MathUtils.smoothstep(t, 0, 8);
      cam.position.set(2.8 + d * 5, 1.8 + 0.5 * d, 24.6 - 2.6 * d);
      cam.lookAt(1.7 + Math.min(5, x * 0.21), 1.65, 29);
      cam.fov = cam.aspect < 1 ? 68 : 50;
      cam.updateProjectionMatrix();
      city.update(dt, time, 1);
      renderer.render(scene, cam);
      if (t > 10) conclude();
      return;
    }
    if (page !== 'live' && page !== 'title' && page !== 'help') return;
    time += dt;
    if (page === 'live') {
      hold -= dt;
      if (hold > 0) return;
      elapsed += dt;
      cool = Math.max(0, cool - dt);
      radio -= dt;
      damage -= dt;
      hit -= dt;
      stun -= dt;
      night = Math.min(
        { office: 4, trace: 21, match: 28, drop: 28, carrier: 40, return: 47 }[step],
        night + dt * 0.12,
      );
      phase = damp(phase, night / 47, 0.74, dt);
      if (firing) charge = Math.min(1, charge + dt * 1.62);
      drive(dt);
      simulate(dt);
      clerk.pose(time, 0, 'idle');
      clerk.root.rotation.y = Math.atan2(broker.x - p.x, broker.z - p.z);
      keyLight.color.setHex(0xffe1ba);
      rim.color.setHex(0x8fcfe5);
      keyLight.position.copy(eye);
      keyLight.position.y += 0.52;
      keyLight.intensity = riding ? 1.8 : 0.62;
      rim.position.copy(bp).add(new V(0, 2, 1));
      rim.intensity = 2.1;
      if (chip.visible) chip.rotation.y = time * 2;
      const inside = (p.z < -242 && Math.abs(p.x) < 11) || (p.z > 5 && Math.abs(p.x + 10) < 5);
      sound?.update(
        dt,
        inside,
        riding ? 0 : vel.length(),
        scan ? clamp(1 - distance(mark.root.position) / 45, 0.08, 1) : 0,
      );
      gun.update(dt, time, vel.length(), charge, reduced ? 0 : juice, drawn && !riding);
      hudFrame();
    } else splash();
    city.update(dt, time, page === 'live' ? phase : 0.68);
    renderer.render(scene, cam);
  }
  menu('title');
  tick(last);
  return () => {
    cancelAnimationFrame(frame);
    obs.disconnect();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    rider.root.removeFromParent();
    scene.add(rider.root);
    bike.dispose();
    gun.dispose();
    const all = new Set<T.Material | T.BufferGeometry | T.Texture>();
    scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points || o instanceof T.Sprite) {
        all.add(o.geometry);
        for (const m of [o.material].flat()) {
          all.add(m);
          for (const v of Object.values(m)) if (v instanceof T.Texture) all.add(v);
          if (m instanceof T.ShaderMaterial)
            for (const v of Object.values(m.uniforms)) if (v.value instanceof T.Texture) all.add(v.value);
        }
      }
    });
    all.forEach((r) => r.dispose());
    renderer.dispose();
    el.remove();
  };
};
