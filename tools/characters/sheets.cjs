// Embedded in the standalone HTML. All crop rectangles are measured on the
// original sheets. Both panes share the same viewBox even at different resolutions.
module.exports = function compareSheets(details) {
  const crops = [
    {
      full: [0, 0, 1074, 1074],
      portrait: [67, 104, 529, 893],
      face: [101, 119, 383, 426],
      outfit: [67, 452, 518, 458],
      figure: [846, 101, 211, 408],
      figureFace: [897, 99, 122, 105],
      mesh: [846, 590, 211, 409],
    },
    {
      full: [0, 0, 900, 673],
      portrait: [48, 9, 496, 664],
      face: [102, 11, 332, 302],
      outfit: [48, 225, 491, 417],
      figure: [621, 6, 260, 667],
      figureFace: [608, 9, 220, 196],
      mesh: [380, 6, 256, 665],
    },
    {
      full: [0, 0, 736, 736],
      portrait: [180, 0, 444, 413],
      face: [252, 11, 241, 261],
      outfit: [197, 170, 421, 327],
      figure: [166, 0, 463, 736],
      ...details[0],
    },
    {
      full: [0, 0, 1200, 844],
      portrait: [125, 0, 335, 340],
      face: [221, 0, 166, 191],
      outfit: [27, 125, 478, 329],
      figure: [0, 0, 550, 844],
      mesh: [550, 0, 650, 844],
      ...details[1],
    },
    {
      full: [0, 0, 736, 1286],
      portrait: [94, 0, 452, 450],
      face: [120, 0, 346, 310],
      outfit: [115, 205, 527, 355],
      ...details[2],
    },
    {
      full: [0, 0, 1080, 1346],
      portrait: [457, 6, 405, 468],
      face: [620, 46, 192, 204],
      outfit: [554, 181, 315, 525],
      figure: [468, 0, 600, 1346],
      ...details[3],
    },
    ...[
      [[70, 0, 672, 535], [282, 107, 266, 289], [80, 271, 642, 565]],
      [[174, 0, 674, 544], [328, 90, 341, 289], [205, 304, 635, 552]],
      [[192, 0, 540, 520], [333, 41, 267, 287], [150, 228, 756, 751]],
      [[195, 0, 445, 497], [245, 14, 319, 281], [74, 214, 810, 875]],
    ].map(([portrait, face, outfit], i) => ({
      full: [0, 0, 1024, 1536], angles: [0, 0, 1536, 1024], portrait, face, outfit, ...details[i + 4],
    })),
  ];
  const panel = document.getElementById('hands');
  const open = document.createElement('button');
  open.textContent = 'Compare';
  open.setAttribute('aria-haspopup', 'dialog');
  document.querySelector('.ch-controls').prepend(open);
  const picks = document.querySelectorAll('.ch-pick button');
  const sheet = document.querySelector('.ch-sheet');
  const sources = panel.querySelectorAll('.hand-rows image, .new-references image');
  const panes = panel.querySelectorAll('.paired svg');
  const reference = panes[0].querySelector('image');
  const renders = panes[1].querySelectorAll('image');
  const revision = panel.querySelector('#revision');
  const paired = new Map();
  for (const still of panel.querySelectorAll('[data-revision]')) {
    const {revision: id, kind} = still.dataset;
    // Grip sheets use an 18px margin and an 8px gutter (Kagari/inspect.cjs).
    const [margin, top, gap] = kind === 'pair' ? [18, 68, 8] : [0, kind === 'changes' ? 58 : 0, 0];
    const width = (Number(still.getAttribute('width')) - margin * 2 - gap) / 2;
    crops[id][kind] = [margin, top, width, Number(still.getAttribute('height')) - top - margin];
    paired.set(id + '-' + kind, {still, offset: width + gap});
  }
  const zoomIn = panel.querySelector('[aria-label="Zoom in"]');
  const zoomOut = panel.querySelector('[aria-label="Zoom out"]');
  const reset = panel.querySelector('[aria-label="Reset zoom"]');
  const overlay = panel.querySelector('#overlay');
  overlay.onclick = () => {
    const on = overlay.getAttribute('aria-pressed') !== 'true';
    overlay.setAttribute('aria-pressed', String(on));
    panel.querySelector('#blend').setAttribute('visibility', on ? 'visible' : 'hidden');
  };
  let character = 0;
  let area = 'full';
  let bounds;
  let scale, x, y;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const maxZoom = 8;
  function redraw() {
    const [left, top, width, height] = bounds;
    const w = width / scale,
      h = height / scale;
    x = clamp(x, left, left + width - w);
    y = clamp(y, top, top + height - h);
    for (const pane of panes) {
      pane.setAttribute('viewBox', [x, y, w, h].join(' '));
      pane.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
    }
    reset.textContent = Math.round(scale * 100) + '%';
    zoomIn.disabled = scale >= maxZoom;
    zoomOut.disabled = scale <= 1;
  }

  function zoom(next, u = 0.5, v = 0.5) {
    const level = clamp(next, 1, maxZoom);
    x += u * bounds[2] * (1 / scale - 1 / level);
    y += v * bounds[3] * (1 / scale - 1 / level);
    scale = level;
    redraw();
  }
  zoomIn.onclick = () => zoom(scale * 1.5);
  zoomOut.onclick = () => zoom(scale / 1.5);
  reset.onclick = () => zoom(1);
  const gestures = new AbortController();
  for (const pane of panes) {
    function anchor(clientX, clientY, level) {
      const rect = pane.getBoundingClientRect();
      zoom(level, (clientX - rect.left) / rect.width, (clientY - rect.top) / rect.height);
    }
    function move(dx, dy) {
      x -= (dx * bounds[2]) / (scale * pane.clientWidth);
      y -= (dy * bounds[3]) / (scale * pane.clientHeight);
      redraw();
    }
    const release = Prototype.orbitGestures(pane, gestures.signal, {
      rotate: move,
      pan: move,
      zoom: (factor, u, v) => anchor(u, v, scale * factor),
      tap: (u, v) => anchor(u, v, scale === 1 ? 2 : 1),
    });
    panel.addEventListener('close', release);
    pane.onkeydown = (e) => {
      const steps = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
      if (Object.hasOwn(steps, e.key)) {
        const [dx, dy] = steps[e.key];
        x += (dx * bounds[2] * 0.15) / scale;
        y += (dy * bounds[3] * 0.15) / scale;
        redraw();
      } else if (e.key === '+' || e.key === '=') zoom(scale * 1.5);
      else if (e.key === '-') zoom(scale / 1.5);
      else if (e.key === 'Home') zoom(1);
      else return;
      e.preventDefault();
    };
  }

  function bind(key, select) {
    const buttons = panel.querySelectorAll('[data-' + key + ']');
    const set = (value) => {
      for (const button of buttons)
        button.setAttribute('aria-pressed', String(button.dataset[key] === value));
      select(value);
    };
    for (const button of buttons) button.onclick = () => set(button.dataset[key]);
    return set;
  }
  function refresh() {
    panel.scrollTop = 0;
    const sheet = crops[character];
    const hands = character < 2;
    const available = (key) => sheet[key] || (hands && key === 'hands');
    if (!available(area)) area = 'full';
    for (const button of panel.querySelectorAll('[data-detail]')) {
      button.hidden = !available(button.dataset.detail);
      button.setAttribute('aria-pressed', String(button.dataset.detail === area));
    }
    panel.classList.toggle('extra-row', panel.querySelectorAll('[data-detail]:not([hidden])').length > 12);
    panel.classList.toggle('study', hands && area === 'hands');
    if (hands && area === 'hands') return;
    const proof = paired.get(character + '-' + area);
    const angles = area === 'angles';
    const triptych = panel.querySelector('#triptych');
    triptych.setAttribute('href', angles ? '#poses-' + character : '');
    triptych.setAttribute('visibility', angles ? 'visible' : 'hidden');
    if (angles) panel.querySelector('[data-poses="' + character + '"]').id = 'poses-' + character;
    const source = angles ? panel.querySelector('[data-views="' + character + '"]') : proof?.still || sources[character];
    const key = character + (angles || proof ? '-' + area : '');
    if (reference.dataset.index !== key) {
      reference.setAttribute('href', source.getAttribute('href'));
      reference.dataset.index = key;
    }
    const [left, right, leftAlt, rightAlt] = {
      seams: ['Posed · colour and clay', 'T-pose · colour and clay', 'Shoulder seams in the posed orbit', 'Shoulder seams in the T-pose orbit'],
      hairOrbit: ['Crown · colour', 'Crown · side-lit clay', 'Nine T-pose hair views from overhead to below', 'Matching T-pose hair views under grazing light'],
      handStudy: ['Hand references', 'Glove · wire and pose', 'Open hand topology and relaxed hand photograph', 'Blender glove topology and relaxed pose'],
      pair: ['Lowered hand', 'Raised · mirrored', 'Lowered hand in T-pose', 'Raised hand mirrored in T-pose'],
      changes: ['Before', 'Rebuilt', 'Previous model', 'Rebuilt character sheet'],
      angles: ['Generated views', 'Model · posed', 'Generated turnaround', 'Rebuilt character sheet'],
    }[area] || ['Reference', 'Rebuilt', 'Original character sheet', 'Rebuilt character sheet'];
    panel.querySelector('.paired figcaption span').textContent = left;
    panel.querySelector('.paired figure:last-child figcaption').textContent = right;
    panes[0].setAttribute('aria-label', leftAlt);
    panes[1].setAttribute('aria-label', rightAlt);
    reference.setAttribute('width', proof ? source.getAttribute('width') : (angles ? sheet.angles : sheet.full)[2]);
    reference.setAttribute('height', proof ? source.getAttribute('height') : (angles ? sheet.angles : sheet.full)[3]);
    revision.setAttribute('visibility', proof ? 'visible' : 'hidden');
    if (proof) revision.setAttribute('x', -proof.offset);
    renders.forEach((render, i) => (render.style.display = !angles && !proof && character === i ? '' : 'none'));
    bounds = sheet[area];
    panel.style.setProperty('--ratio', String(bounds[2] / bounds[3]));
    [x, y] = bounds;
    scale = 1;
    redraw();
  }
  const choose = bind('character', (id) => {
    character = Number(id);
    refresh();
  });
  const detail = bind('detail', (view) => {
    area = view;
    refresh();
  });
  const viewCount = panel.querySelectorAll('[data-view]').length;
  bind('view', (index) => panel.style.setProperty('--x', (-100 * Number(index)) / viewCount + '%'));
  bind('mode', (mode) => {
    panel.dataset.display = mode;
    for (const svg of panel.querySelectorAll('.hand-rows svg')) {
      svg.setAttribute('viewBox', mode === 'wire' ? svg.dataset.wire : svg.dataset.shaded);
    }
  });
  // Original designs such as Vey have no external reference sheet.
  const selected = () => Array.from(picks).findIndex((pick) => pick.getAttribute('aria-pressed') === 'true');
  function syncCompare() {
    open.hidden = !crops[selected()];
  }
  new MutationObserver(syncCompare).observe(sheet, { attributeFilter: ['data-subject'] });
  syncCompare();
  function show(view) {
    const current = selected();
    if (!crops[current]) return;
    choose(String(current));
    detail(view);
    panel.showModal();
    sheet.dispatchEvent(new CustomEvent('ch-compare', { detail: true }));
    panel.querySelector('[data-detail][aria-pressed="true"]').focus({ preventScroll: true });
  }
  open.onclick = () => show('full');
  panel.querySelector('#closeHands').onclick = () => panel.close();
  panel.addEventListener('close', () => {
    if (picks[character].getAttribute('aria-pressed') !== 'true') picks[character].click();
    sheet.dispatchEvent(new CustomEvent('ch-compare', { detail: false }));
  });
  if (location.hash === '#hands' || location.hash === '#compare')
    show(location.hash.slice(1) === 'hands' ? 'hands' : 'full');
};
