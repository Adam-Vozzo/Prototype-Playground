// Local synthesis. Short cannon reports use a sample bank to keep the audio
// graph small during sustained fire. The storm and the echoes stay live.
const sfx = (() => {
  let ctx, master, fx, echo, weather, front, noise, rain;
  let carrier, turbine, mount, gunBus, proximity = 0, applied = -1;
  let reports, wake, lastReport = -1, lastFire = -1, heat = 0;
  let muted = false, battling = false, resuming = false;
  const next = Object.create(null);
  const interval = {
    gun: .036, hit: .078, boom: .15, main: .09,
    blast: .12, breach: .24, hover: .066, click: .04, drop: .48, thunder: 1.3,
    volley: .032, spool: .45, vent: .35, land: .35
  };
  const rand = (a, b) => a + Math.random() * (b - a);

  function gain(value, out) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(out);
    return g;
  }

  function filter(type, freq, q, out) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = freq;
    node.Q.value = q;
    if (out) node.connect(out);
    return node;
  }

  function position(pan, out) {
    if (!ctx.createStereoPanner) return gain(1, out);
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan)) * .82;
    p.connect(out);
    return p;
  }

  function drift(node, depth, speed) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = speed;
    lfo.connect(gain(depth, node.gain));
    lfo.start();
  }

  function loop(buffer, out, rate = 1) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = rate;
    src.connect(out);
    src.start();
  }

  // Each mount draws from the same bank of electrical snaps, pressure
  // waves and the delayed clack of the breech hitting its stops.
  function report(create, white) {
    const buffer = create(1, 8400);
    const data = buffer.getChannelData(0);
    const index = Math.floor(rand(0, white.length - data.length));
    const recoil = Math.floor(rand(520, 760));
    const latch = recoil + Math.floor(rand(580, 760));
    const ring = rand(680, 880) * 2 * Math.PI / 24000;
    const base = rand(42, 46) * 2 * Math.PI / 24000;
    const zap = rand(1950, 2390) * 2 * Math.PI / 24000;
    let arc = 0, charge = 1, whine = 1;
    let top = 0, mid = 0, bass = 0, low = 0, phase = 0;
    let pressure = 1, gas = 1, body = 1, edge = 1, bolt = 0, bend = 1, clamp = 0;
    for (let i = 0; i < data.length; i++) {
      top += .74 * (white[index + i] - top);
      mid += .21 * (top - mid);
      bass += .055 * (mid - bass);
      low += .013 * (bass - low);
      // The first cycle dives from a hard knock to the resonance of
      // the mount. Small speakers pick up the third and fourth harmonics.
      phase += base * (1 + bend * 3.5 + bass * .47);
      const piston = Math.sin(phase) + .30 * Math.sin(phase * 2.01);
      const rasp = Math.sin(phase * 3.03 + 1.2 * bass) + .72 * Math.sin(phase * 4.08 + mid);
      let v = 1.94 * pressure * piston + .84 * body * rasp + 2.38 * body * (bass - low);
      v += 1.68 * gas * (mid - bass) + 1.41 * edge * (top - mid);
      // A bright ionizing crack dives into the thump in about 35 ms.
      // Bake the sweep with the sample so each shot needs only one voice.
      arc += zap * (.061 + charge * (1 + mid * .09));
      v += whine * (.51 * Math.sin(arc) + .24 * Math.sin(arc * 1.79 + bass * 3));
      charge *= .99645;
      whine *= .99841;
      if (i >= recoil) {
        if (i === recoil) bolt = 1;
        const a = (i - recoil) * ring;
        v += bolt * (.83 * (top - mid) + .22 * Math.sin(a) + .15 * Math.sin(a * 2.36));
        bolt *= .9961;
      }
      // Return stroke of the feed ratchet. Both ticks live in the
      // report sample, so a whole spray still needs a single voice.
      if (i >= latch) {
        if (i === latch) clamp = 1;
        const a = (i - latch) * ring;
        v += clamp * (.55 * (top - bass) + .24 * Math.sin(a * .61) + .13 * Math.sin(a * 2.77));
        clamp *= .9942;
      }
      data[i] = Math.tanh(v) * Math.min(1, i / 21, (data.length - i) / 480);
      // At full speed the next strike lands in about 80 ms. Shorten
      // the release at that point to preserve a pulse between reports.
      pressure *= i < 1680 ? .99943 : .99836;
      body *= i < 1680 ? .99936 : .99875;
      bend *= .994;
      edge *= .996;
      gas *= .9984;
    }
    return buffer;
  }

  // Twisting metal as the shield powers up. A loaded motor pulls against
  // its bearings, speeds up and coasts down through several hull resonances.
  function hullGroan(create, white) {
    const buffer = create(1, 43200), data = buffer.getChannelData(0);
    let phase = 0, grind = 0, chatter = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / 24000;
      grind += .007 * (white[i] - grind);
      chatter += .087 * (white[i] - chatter);
      const strain = Math.exp(-((t - .58) ** 2) * 4.7);
      const hz = 36 + 26 * strain + 2.1 * Math.sin(14 * t) + 31 * grind;
      phase += 2 * Math.PI * hz / 24000;
      const rumble = Math.sin(phase) + .46 * Math.sin(2.04 * phase);
      const rasp = Math.sin(3.16 * phase + chatter) + .49 * Math.sin(5.23 * phase + 4 * grind);
      const buckling = Math.sin(8.34 * phase + 2.2 * rasp + 2 * chatter);
      const amplitude = Math.min(1, t * 4.1, (1.8 - t) * 1.24);
      data[i] = amplitude * Math.tanh(.72 * rumble + .36 * rasp + strain * (.19 * buckling + .52 * chatter));
    }
    return buffer;
  }

  function prepareBuffers() {
    const create = (channels, length) => ctx
      ? ctx.createBuffer(channels, length, 24000)
      : new AudioBuffer({numberOfChannels: channels, length, sampleRate: 24000});
    noise = create(1, 96000);
    const white = noise.getChannelData(0);
    for (let i = 0; i < white.length; i++) white[i] = rand(-1, 1);
    reports = Array.from({length: 6}, () => report(create, white));
    wake = hullGroan(create, white);
    // A wide bed of surface hiss and individual rain strikes. Overlap the
    // ends of each drop across the buffer boundary so the storm can loop.
    const n = 24000 * 7;
    rain = create(2, n);
    for (let ch = 0; ch < 2; ch++) {
      const samples = rain.getChannelData(ch);
      for (let i = 0; i < n; i++) samples[i] = rand(-.28, .28);
      for (let j = 0; j < 2200; j++) {
        const start = Math.floor(rand(0, n)), fall = rand(.971, .997);
        let v = rand(.09, .61);
        for (let i = start; v > .005; i++, v *= fall) {
          samples[i % n] += v * white[(i + j) % white.length];
        }
      }
    }
  }

  // Generate sample data in idle time. Audio itself waits for a user gesture.
  if (window.requestIdleCallback && window.AudioBuffer) {
    window.requestIdleCallback(() => { if (!ctx) prepareBuffers(); });
  }

  function buildWeather(out) {
    weather = gain(0, out);
    const hiss = gain(.127, weather);
    drift(hiss, .012, .147);
    loop(rain, filter('bandpass', 2180, .83, hiss));
    // Separate sheets of rain sweep across the exposed gun deck.
    for (const side of [-1, 1]) {
      const gust = gain(.084, position(side, weather));
      drift(gust, .046, side > 0 ? .093 : .071);
      loop(rain, filter('bandpass', 1050 + side * 145, .9, gust), .72 + side * .13);
    }

    const wind = gain(.23, weather);
    drift(wind, .069, .074);
    loop(rain, filter('bandpass', 310, 1.12, wind), .46);

    // This low rumble rises as the front approaches.
    front = gain(0, weather);
    const rolls = gain(1.1, front);
    drift(rolls, .52, .23);
    loop(rain, filter('lowpass', 102, -2, rolls), .32);
    // Two independent speeds of turbulent air through the distant
    // carrier's intakes. Broad resonances avoid a steady pitched drone.
    carrier = position(.44, front);
    turbine = gain(.57, carrier);
    drift(turbine, .095, .061);
    loop(noise, filter('bandpass', 73, 1.95, turbine), .41);
    loop(noise, filter('bandpass', 286, 2.3, gain(.31, turbine)), .68);

    // Near the mounting, vibration comes through the deck plates.
    // Keep this stationary layer below the per-round pressure pulses.
    mount = gain(0, front);
    loop(noise, filter('bandpass', 54, 4.6, mount), .238);
    loop(noise, filter('bandpass', 164, 5.2, gain(.45, mount)), .349);
    weather.gain.setTargetAtTime(1, ctx.currentTime, .4);
    battle(battling);
    perspective(proximity);
  }

  // The side view looks across the battery, the deck looks straight
  // out past the barrels. Only automate when this angle changes.
  function perspective(t) {
    if (!Number.isFinite(t)) return;
    proximity = Math.max(0, Math.min(1, t));
    if (!mount || applied === proximity) return;
    applied = proximity;
    const now = ctx.currentTime;
    if (carrier.pan) carrier.pan.setTargetAtTime(.44 - .37 * proximity, now, .09);
    mount.gain.setTargetAtTime(.69 * proximity ** 2, now, .12);
    gunBus.gain.setTargetAtTime(3.2 * proximity, now, .07);
  }

  function setup() {
    master = gain(0, ctx.destination);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 8;
    limiter.ratio.value = 6;
    limiter.attack.value = .003;
    limiter.release.value = .138;
    limiter.connect(master);
    const out = filter('highpass', 29, -1, limiter);
    fx = gain(1, out);
    // Restore the close mechanical edge while retaining the same
    // bass response and master compressor for every camera angle.
    gunBus = filter('highshelf', 1760, 1, fx);
    // Stagger the deck slap, the wall reflections and a distant rumble.
    // The high-pass keeps delayed bass from swallowing the next shot.
    echo = filter('highpass', 132, -2);
    for (const [time, amp, pan, hz] of [
      [.047, .17, .67, 3150], [.136, .21, -.79, 1550],
      [.241, .19, .88, 980], [.415, .15, -.38, 610]
    ]) {
      const tap = ctx.createDelay();
      tap.delayTime.value = time;
      echo.connect(tap);
      tap.connect(filter('lowpass', hz, -3, gain(amp, position(pan, out))));
    }
    if (!noise) prepareBuffers();
    buildWeather(out);
    document.addEventListener('visibilitychange', syncVolume);
    syncVolume();
  }

  function syncVolume() {
    if (master) master.gain.setTargetAtTime(muted || document.hidden ? 0 : .61, ctx.currentTime, .013);
  }

  function init() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try { ctx = new Audio({ latencyHint: 'interactive' }); }
      catch { return; }
      setup();
    }
    if (!muted && !resuming && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
      resuming = true;
      ctx.resume().catch(() => {}).finally(() => { resuming = false; });
    }
  }

  function mute(value) {
    muted = !!value;
    if (!muted && ctx) init();
    syncVolume();
  }

  function battle(value) {
    battling = !!value;
    if (front) front.gain.setTargetAtTime(battling ? .68 : .09, ctx.currentTime, .65);
  }

  function play(name, pan = 0, level = 1) {
    if (!ctx || muted || document.hidden) return;
    const now = ctx.currentTime;
    if (now < next[name]) return;
    next[name] = now + (interval[name] || 0);
    const power = Math.max(0, Math.min(2, level - 1));
    const pitch = rand(.94, 1.06) / (1 + power * .105);
    const barrel = name === 'main' || name === 'volley';
    if (barrel) {
      heat = now - lastFire > .42 ? 0 : Math.min(1, heat + .025);
      lastFire = now;
      pan = pan * .45 + rand(-.08, .08);
    }
    // Keep target impacts audible between close reports without covering
    // the firing rhythm when dozens of shells arrive at the same time.
    const onDeck = barrel || name === 'gun' || name === 'spool' || name === 'vent' || name === 'coast';
    const distant = name === 'hit' || name === 'drop' || name === 'land';
    if (onDeck || distant) pan *= 1 - .76 * proximity;
    const density = name === 'boom' && now - lastFire < .35 ? .71 : 1;
    const distance = onDeck ? 1 + .115 * proximity : distant ? 1 - .32 * proximity : 1;
    const bus = gain(distance * density * (1 + power * .075) * rand(.95, 1.05), position(pan, onDeck ? gunBus : fx));
    if (barrel) bus.connect(gain(rand(.64, .94) * (1 - .55 * proximity), echo));
    else if (name === 'gun') bus.connect(gain(.52 * (1 - .55 * proximity), echo));
    else if (!['hover', 'click', 'hit'].includes(name)) bus.connect(echo);

    function envelope(t, length, amplitude, attack) {
      const g = gain(0, bus);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amplitude, t + attack);
      const decay = Math.max(length * .42, attack + (length - attack) * .25);
      g.gain.exponentialRampToValueAtTime(amplitude * .23, t + decay);
      g.gain.exponentialRampToValueAtTime(.00005, t + length);
      return g;
    }

    function tone(offset, hz, end, length, amp, wave = 'sine', attack = .002) {
      const t = now + offset, osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(hz * pitch, t);
      osc.frequency.exponentialRampToValueAtTime(end * pitch, t + Math.max(attack, length * .62));
      osc.connect(envelope(t, length, amp, attack));
      osc.start(t);
      osc.stop(t + length);
    }

    function air(offset, hz, end, length, amp, attack = .002, q = .75) {
      const t = now + offset, src = ctx.createBufferSource();
      src.buffer = noise;
      const band = filter('bandpass', hz * pitch, q, envelope(t, length, amp, attack));
      band.frequency.setValueAtTime(hz * pitch, t);
      band.frequency.exponentialRampToValueAtTime(end * pitch, t + Math.max(attack, length * .68));
      src.connect(band);
      src.start(t, rand(0, noise.duration - length), length);
    }

    function cannon(amp) {
      const shot = ctx.createBufferSource();
      lastReport = (lastReport + 1 + Math.floor(Math.random() * (reports.length - 1))) % reports.length;
      shot.buffer = reports[lastReport];
      shot.playbackRate.value = rand(.93, 1.055) + heat * .045;
      shot.connect(gain(amp, bus));
      shot.start(now);
    }

    function clack(t, amp) {
      air(t, 3050, 930, .066, amp);
      tone(t, 610, 308, .045, amp * .36, 'triangle');
      tone(t + .008, 142, 85, .098, amp * .58);
    }

    function debris(t, count, weight = 1) {
      for (let i = 0; i < count; i++) {
        const time = t + Math.random() ** 2 * .58;
        air(time, rand(900, 4100), 520, rand(.034, .16), rand(.052, .18) * weight);
      }
    }

    function spray(t, weight) {
      // Water displaced by the impact, then a scattering of spray on metal.
      air(t, 360, 1980, .29, .39 * weight, .048, 1.37);
      air(t + .089, 2120, 570, .63, .23 * weight, .065);
      for (let i = 0; i < 4; i++) {
        const f = rand(460, 1400);
        air(t + rand(.13, .45), f, f * 1.84, rand(.045, .116), .28 * weight, .003, 4.5);
      }
    }

    function concussion(t, amp) {
      tone(t, 117, 42, .292, .58 * amp);
      tone(t, 234, 84, .229, .34 * amp, 'triangle');
      tone(t + .022, 64, 35, .583, .29 * amp);
    }

    function duck() {
      const g = weather.gain;
      g.cancelScheduledValues(now);
      g.setTargetAtTime(.49, now, .011);
      g.setTargetAtTime(1, now + .09, .24);
    }

    switch (name) {
      case 'hover':
        tone(0, 930, 1180, .047, .048);
        air(0, 3450, 1100, .034, .046);
        break;
      case 'click':
        clack(0, .19);
        tone(.013, 821, 740, .076, .057);
        break;
      case 'build':
        air(0, 460, 1870, .19, .25, .055);
        clack(.03, .36);
        tone(.1, 202, 61, .25, .38, 'triangle');
        clack(.155, .53);
        air(.17, 2610, 490, .39, .19);
        break;
      case 'upgrade':
        clack(0, .24);
        air(0, 470, 2860, .44, .22, .11);
        tone(.024, 185, 914, .41, .126, 'triangle', .078);
        tone(.081, 381, 1801, .31, .041, 'sine', .06);
        clack(.279, .37);
        break;
      case 'start': {
        const hull = ctx.createBufferSource();
        hull.buffer = wake;
        hull.connect(gain(.86, bus));
        hull.start(now);
        air(0, 165, 1150, .79, .46, .19);
        tone(.02, 59, 196, .61, .24, 'triangle', .14);
        tone(.34, 168, 48, .71, .43);
        air(.34, 1240, 87, .62, .45);
        break;
      }
      case 'clear':
      case 'win': {
        const won = name === 'win';
        air(0, 340, 2180, .66, .24, .104);
        tone(.035, 394, 708, .31, .106, 'triangle', .025);
        tone(.17, 1176, 1148, won ? 1.48 : .75, .092, 'sine', .005);
        tone(.171, 1804, 1783, .49, .044);
        if (won) {
          tone(0, 164, 52, 1.29, .32);
          air(.19, 920, 125, 1.85, .42, .054);
          debris(.34, 12, .54);
        }
        break;
      }
      case 'lose':
        tone(0, 190, 34, 1.62, .34, 'triangle', .045);
        tone(.035, 188, 30, 1.67, .22, 'sine', .045);
        air(0, 1400, 61, 2.08, .5);
        debris(.27, 9);
        break;
      case 'hit':
        air(0, rand(1350, 2800), 350, .085, .21);
        tone(0, 338, 139, .068, .084, 'triangle');
        break;
      case 'breach':
        clack(0, .47);
        tone(0, 143, 44, .44, .45);
        tone(.04, 590, 470, .22, .096, 'triangle');
        air(.02, 980, 240, .52, .48);
        debris(.06, 6);
        break;
      case 'gun':
        // Coalesce simultaneous mounts at the interval gate above. Lower
        // the secondary reports just while the leading gun is firing.
        cannon(now - lastFire < .2 ? .42 : .75);
        break;
      case 'spool':
        heat = 0;
        clack(0, .56);
        tone(.018, 43, 129, .826, .33, 'triangle', .704);
        tone(.047, 65, 262, .756, .142, 'triangle', .665);
        air(.018, 147, 1390, .834, .68, .67, 2.7);
        for (let i = 0; i < 8; i++) {
          const t = .061 + i * .151 - i * i * .0076;
          air(t, 1920, 440, .055, .19 + i * .023);
          tone(t, 174, 82, .076, .196, 'triangle');
        }
        clack(.745, .44);
        break;
      case 'coast': {
        // Last belt links feed out slowly under the tail of the reports.
        // Steam escapes as the motor winds down, then the locks engage.
        const load = .42 + level * .58;
        tone(.044, 141, 33, 1.04, .27 * load, 'triangle', .13);
        air(.075, 2380, 342, 1.32, .44 * load, .18, 1.23);
        air(.14, 531, 98, 1.14, .38 * load, .1, 2.2);
        for(let i=0;i<7;i++)clack(.05+.048*i+.013*i*i, (.29-.025*i)*load);
        clack(.98,.31 * load);
        break;
      }
      case 'vent':
        clack(0, .68);
        tone(0, 217, 38, .9, .303, 'triangle');
        air(.018, 3240, 875, 1.55, .46, .051, 1.07);
        air(.083, 1170, 186, 1.91, .52, .115);
        clack(.315, .43);
        clack(.489, .28);
        debris(.13, 6, .73);
        break;
      case 'volley':
        cannon(1.02);
        break;
      case 'main':
        duck();
        cannon(1.23);
        tone(.002, 148, 43, .19, .72);
        air(.002, 3180, 520, .084, .61);
        clack(.039, .44);
        break;
      case 'boom':
      case 'blast': {
        const heavy = name === 'blast';
        if (heavy) duck();
        air(0, 1870, 290, .228, heavy ? .72 : .5);
        air(.01, 710, 85, heavy ? 1.21 : .612, heavy ? 1.15 : .81, .012);
        if (heavy) {
          concussion(.006, 1.37);
          air(.098, 296, 61, 1.48, 1.09, .038);
          tone(.129, 86, 35, .92, .42, 'triangle');
          spray(.045, 1.44);
        } else {
          tone(.006, 141, 42, .352, .48);
          tone(.012, 228, 105, .171, .19, 'triangle');
          air(.066, 990, 2250, .27, .25, .043);
        }
        debris(.087, heavy ? 7 : 3, heavy ? 1.18 : .78);
        break;
      }
      case 'drop':
        air(0, 160, 840, 1.85, .82, .77, 1.53);
        tone(0, 137, 59, 1.87, .33, 'triangle', 1.03);
        tone(.11, 269, 114, 1.69, .13, 'triangle', .88);
        tone(.084, 143, 52, 1.91, .214, 'sine', .81);
        air(.41, 850, 115, 1.49, .62, .56);
        air(.71, 319, 76, 1.46, .99, .67);
        break;
      case 'land':
        // Landing gear and water displaced under the skids.
        clack(.018, .63);
        clack(.12, .49);
        air(.016, 579, 135, .72, .56, .024);
        tone(.018, 119, 59, .29, .43, 'triangle');
        spray(.032, 1.72);
        debris(.19, 4, .8);
        break;
      case 'boss':
        tone(.04, 82, 54, 2.49, .36, 'triangle', .45);
        tone(0, 166, 105, 2.32, .143, 'triangle', .48);
        tone(.1, 157, 98, 2.21, .158, 'sine', .41);
        air(0, 412, 132, 2.65, .69, .49, 2.2);
        air(.51, 842, 152, 1.55, .39, .036);
        break;
      case 'thunder':
        air(0, 1094, 159, .357, .28);
        air(.037, 357, 61, 2.47, 1.13, .09);
        air(.317, 172, 55, 3.11, 1.27, .19);
        air(.81, 228, 81, 2.76, .84, .23);
        air(rand(1.1, 1.6), 138, 49, 3.41, 1.08, .32);
        tone(.08, 68, 32, 1.61, .31, 'sine', .084);
        tone(.12, 123, 62, 1.85, .19, 'triangle', .091);
        break;
    }
  }

  return { init, mute, battle, play, perspective };
})();
