import { LockKeyhole } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { zones } from './scoring';

const width = 216, height = 148;
const stops: Point[] = [[26,115], [88,94], [163,115], [179,51], [111,34], [45,49]];

// Art and hit targets share one coordinate system. Only the illustration is
// rasterized. The six destinations remain ordinary keyboard/touch buttons.
export function atlas(unlocked: number, selected: number, onPick: (zone: number) => void) {
  const canvas = h('canvas', { width, height, 'aria-hidden': 'true' });
  const element = h('div', { class: 'cs-atlas', role: 'group', 'aria-label': 'Zone map' }, canvas);
  const pins = stops.map(([x, y], i) => {
    const { name } = zones[i];
    const zone = i + 1, locked = zone > unlocked;
    const pin = h('button', {
      type: 'button', class: 'cs-stop', 'data-zone': zone, disabled: locked,
      'aria-label': zone + '. ' + name + (locked ? ', locked' : ''), title: name,
      style: 'left:' + x / width * 100 + '%;top:' + y / height * 100 + '%',
      onclick: () => { select(zone); onPick(zone); },
    }, h('span', {}, String(zone), locked && icon(LockKeyhole, 12)));
    element.append(pin);
    return pin;
  });
  function select(zone: number) {
    pins.forEach((pin, i) => pin.setAttribute('aria-pressed', String(zone === i + 1)));
  }
  select(selected);

  const ctx = canvas.getContext('2d')!;
  const paper = h('canvas', { width, height });
  const fixed = brush(paper.getContext('2d')!);
  landscape(fixed, unlocked);
  const moving = brush(ctx);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let last = -1;
  function update() {
    const still = reduced.matches || element.closest('.cs-still');
    const frame = still ? 0 : Math.floor(performance.now() / 120);
    if (last === frame || document.hidden || element.closest('.cs-rest')) return;
    if (last !== -1 && !element.offsetWidth) return;
    ctx.drawImage(paper, 0, 0);
    animate(moving, frame);
    last = frame;
  }
  update();
  const ticker = window.setInterval(update, 120);
  return { element, select, dispose: () => clearInterval(ticker) };
}

const ink = '#252049', snow = '#fff9df';
type Point = [number, number];
type Brush = ReturnType<typeof brush>;

function brush(ctx: CanvasRenderingContext2D) {
  function box(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function oval(x: number, y: number, w: number, h: number, color: string) {
    for (let row = -h; row <= h; row++) {
      const half = Math.round(w * Math.sqrt(1 - (row / (h + .25)) ** 2));
      box(x - half, y + row, half * 2 + 1, 1, color);
    }
  }
  function line(x: number, y: number, endX: number, endY: number, color: string, size = 1) {
    const dx = endX - x, dy = endY - y;
    const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    for (let i = 0; i <= count; i++) box(x + dx * i / count, y + dy * i / count, size, size, color);
  }
  return { box, oval, line };
}

// Overlapping hill footprints share beaches and form little coves. Each row
// of the palette is a rim highlight, meadow, grass shadow and flower.
const land = [
  ['#dcf78c', '#79d46f', '#52b86a', '#fff8b4'],
  ['#ffe8aa', '#bacf7e', '#91ba73', '#ffe2ec'],
  ['#c9f3b1', '#74c1a5', '#62aa9b', '#ffeda1'],
  ['#fff3a2', '#f9cb5f', '#eba84e', '#fff9c4'],
  ['#f2ffff', '#bfebfc', '#a2c7eb', '#faffff'],
  ['#effdff', '#7ce0d5', '#5ab5cd', '#e4fcff'],
];
const hills = [
  [0, 33, 104, 31, 30], [0, 51, 120, 25, 15], [0, 47, 88, 19, 18],
  [1, 83, 88, 35, 25], [1, 70, 99, 25, 22], [1, 103, 81, 16, 14],
  [2, 173, 111, 37, 23], [2, 162, 100, 24, 17], [2, 192, 106, 17, 19],
  [3, 175, 38, 35, 27], [3, 193, 28, 16, 16], [3, 156, 35, 19, 22],
  [4, 108, 32, 32, 24], [4, 126, 29, 22, 17], [4, 94, 40, 16, 13],
  [5, 43, 39, 31, 19], [5, 29, 42, 23, 15], [5, 48, 51, 18, 10],
];

function landscape(paint: Brush, unlocked: number) {
  const { box, oval } = paint;
  let seed = 4721;
  const random = (size: number) => (seed = seed * 16807 % 2147483647) % size;
  const ground = new Int8Array(width * height).fill(-1);
  // Contour bands descend from the grassy summits to the deep water.
  box(0, 0, width, height, '#2965a8');
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let d = Infinity, zone = 0;
      for (const [i, cx, cy, rx, ry] of hills) {
        const distance = (Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) - 1) * ry;
        if (distance < d) { zone = i; d = distance; }
      }
      d += Math.sin(.38 * x + .15 * y) * 1.35 + Math.sin(.29 * y - .21 * x) * 1.6 +
        Math.sin(.94 * y + .42 * x) * .65;
      if (d < 0) ground[y * width + x] = zone;
      else if (d < 13) box(x, y, 1, 1, d < 4 ? '#9cf1df' : d < 7 ? '#4dd3d1' : d < 10 ? '#36aac9' : '#318ac0');
    }
  }
  for (let i = 0; i < 550; i++) {
    const x = random(width), y = random(height);
    box(x, y, 1 + random(5), 1, i % 4 ? '#bafffe41' : '#14266730');
  }
  const coast = (x: number, y: number) => (ground[y * width + x] ?? -1) < 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (coast(x, y)) continue;
      const [edge, turf, shade, flower] = land[ground[y * width + x]];
      box(x, y, 1, 6, ink);
      box(x, y, 1, 5, x % 4 < 2 ? '#905477' : '#c17b66');
      box(x, y, 1, 3, '#285467');
      const rim = coast(x - 1, y) || coast(x + 1, y) || coast(x, y + 1) || coast(x, y - 1);
      box(x, y, 1, 1, rim ? edge : turf);
      if (!rim && random(24) === 0) box(x, y, 2, 1, random(5) ? shade : flower);
    }
  }

  const routes: Point[][] = [
    [stops[0],[40,115],[49,123],[60,123],[69,114],[69,103],[78,94],stops[1]],
    [stops[1],[104,94],[119,107],[119,117],[126,124],[143,124],[153,115],stops[2]],
    [stops[2],[163,105],[156,98],[156,84],[177,64],stops[3]],
    [stops[3],[159,51],[148,43],[134,43],[123,34],stops[4]],
    [stops[4],[95,34],[81,46],[66,46],[59,49],stops[5]],
  ];
  routes.forEach((route, i) => {
    let distance = 0;
    for (let j = 1; j < route.length; j++) {
      const [x, y] = route[j - 1], [u, v] = route[j];
      const len = Math.hypot(u - x, v - y);
      for (; distance < len; distance += 6) {
        const a = x + distance * (u - x) / len, b = y + distance * (v - y) / len;
        box(a - 1, b - 2, 3, 5, '#40304c');
        box(a - 2, b - 1, 5, 3, '#40304c');
        box(a - 1, b - 1, 3, 3, i + 1 < unlocked ? '#ffd852' : '#fff6d5');
      }
      distance -= len;
    }
  });

  function pine(x: number, y: number, icy = false) {
    oval(x, y, 4, 1, '#19426360');
    box(x - 1, y - 5, 3, 6, ink);
    for (let h = 0; h < 3; h++) {
      const w = 4 - h, top = y - 3 * h - 2;
      for (let i = 0; i <= w; i++) {
        box(x - i, top - w + i, 2 * i + 1, 2, '#183c58');
        box(x - i, top - w + i, 2 * i + 1, 1, icy ? '#5998bd' : '#177268');
        box(x - i, top - w + i, i + 1, 1, icy ? '#e1fcfc' : '#42b574');
      }
    }
  }

  function tree(x: number, y: number, pink = false) {
    oval(x, y, 6, 2, '#51314f5c');
    box(x - 1, y - 7, 3, 8, '#552f4d');
    box(x - 1, y - 5, 1, 5, '#b46656');
    for (const [dx, dy] of [[-3,-6],[3,-6],[0,-10]]) {
      oval(x + dx, y + dy, 4, 4, pink ? '#8d436a' : '#aa4f3c');
      oval(x + dx, y + dy - 1, 4, 3, pink ? '#eb6caa' : '#ef782f');
      oval(x + dx - 1, y + dy - 2, 3, 2, pink ? '#ffa9c9' : '#ffb43d');
      box(x + dx - 2, y + dy - 4, 3, 1, pink ? '#ffeaeb' : '#fff785');
    }
  }

  function cottage(x: number, y: number, roof = '#ec6154', icy = false) {
    oval(x, y, 9, 2, '#3b265456');
    box(x - 7, y - 8, 15, 9, ink);
    box(x - 6, y - 6, 13, 6, '#fed09a');
    box(x - 6, y - 6, 13, 2, '#ae6562');
    box(x - 2, y - 5, 4, 6, '#573a57');
    for (const dx of [-5,3]) {
      box(x + dx, y - 5, 3, 4, '#934957');
      box(x + dx, y - 5, 2, 3, '#fff594');
    }
    box(x + 3, y - 15, 4, 8, ink);
    box(x + 4, y - 14, 2, 6, '#cd765a');
    for (let i = 0; i < 7; i++) {
      const half = 5 + Math.floor(i * .65);
      box(x - half, y - 14 + i, 1 + 2 * half, 1, ink);
      if (i) {
        box(x - half + 1, y - 14 + i, 2 * half - 1, 1, i === 1 ? (icy ? snow : '#ffbc75') : roof);
        box(x + half - 3, y - 14 + i, 3, 1, '#412b6866');
      }
    }
    if (icy) box(x - 8, y - 9, 17, 2, snow);
    else box(x - 3, y - 11, 4, 1, '#fff2c980');
    box(x + 1, y - 2, 1, 1, '#ffca79');
  }

  // Dewdrop Dock and Petal Path
  for (const [x, y] of [[8,96],[13,92],[26,84],[32,82],[47,78],[52,85],[10,120],[16,128],[44,107],[52,104],[51,112]]) pine(x, y);
  cottage(19, 99);
  cottage(36, 95, '#a06cc5');
  box(34, 129, 9, 15, '#553f60');
  for (let y = 129; y < 144; y += 3) box(35, y, 7, 2, '#db996b');
  for (const x of [33,42]) {
    box(x, 139, 2, 4, ink);
    box(x, 139, 2, 1, snow);
  }
  for (const [x, y] of [[23,126],[42,108],[38,123],[9,103],[77,108],[98,86],[154,59],[189,42],[147,25],[177,98],[190,119]]) {
    box(x - 2, y, 4, 1, '#537751');
    box(x, y - 2, 1, 3, '#fffbde');
    box(x - 1, y - 1, 3, 1, '#fffbde');
    box(x, y - 1, 1, 1, '#ff9a39');
  }
  for (const [x, y] of [[64,82],[78,75],[97,77],[109,86],[59,92],[56,100],[91,109]]) tree(x, y, true);
  for (const x of [73,84]) {
    box(x, 77, 3, 10, '#852e5b');
    box(x, 77, 1, 9, '#ff6c54');
  }
  box(70, 79, 20, 2, '#c53c4f');
  box(68, 73, 24, 3, ink);
  box(69, 75, 22, 2, '#fb544f');
  box(78, 76, 3, 4, '#ffdc70');

  // Raindrop Port, with a candy-striped lighthouse
  for (const [x, y] of [[142,107],[148,99],[172,93],[195,123],[203,113]]) pine(x, y);
  cottage(145, 114, '#5681d3');
  cottage(181, 122, '#5681d3');
  for (let i = 0; i < 24; i++) {
    const w = 4 + Math.floor(i / 8);
    box(189 - w, 85 + i, 2 * w + 1, 1, ink);
    box(190 - w, 85 + i, 2 * w - 1, 1, i % 10 < 5 ? snow : '#ed535b');
    box(187 + w, 85 + i, 2, 1, '#572f5b66');
  }
  box(182, 108, 15, 3, ink);
  box(187, 103, 4, 6, ink);
  box(188, 92, 2, 3, '#46345b');
  box(183, 82, 13, 5, ink);
  box(186, 80, 7, 5, '#ffdd5c');
  box(187, 80, 3, 4, snow);
  for (let i = 0; i < 5; i++) box(188 - i, 75 + i, 3 + i * 2, 1, i < 2 ? ink : '#e4475c');

  // Honeyhill Town, with terraced fields and a turning mill
  for (let i = 0; i < 5; i++) {
    box(171, 12 + i * 4, 21, 3, '#be6243');
    box(171, 12 + i * 4, 21, 2, '#ffef80');
  }
  for (const [x, y] of [[144,34],[193,25],[200,35],[193,49],[146,24]]) tree(x, y);
  cottage(183, 36, '#ad4743');
  for (let i = 0; i < 17; i++) {
    const w = 5 + Math.floor(i / 6);
    box(160 - w, 23 + i, w * 2 + 1, 1, ink);
    box(161 - w, 23 + i, w * 2 - 1, 1, '#ffdf9f');
    box(158 + w, 23 + i, 2, 1, '#ba7960');
  }
  for (let i = 0; i < 8; i++) box(159 - i, 16 + i, 3 + 2 * i, 1, i < 2 || i === 7 ? ink : '#cb4e56');
  box(157, 34, 6, 6, '#5e3952');
  box(157, 29, 2, 3, '#ab4b45');

  // Snowbell Pass and the mountains of Aurora Peak
  for (const [x, y] of [[85,26],[91,22],[102,18],[120,15],[132,22],[127,25],[90,50],[98,46],[104,51],[126,49],[115,54]]) pine(x, y, true);
  cottage(111, 19, '#758eca', true);
  // The aurora curls into the sea at the northern tip of the archipelago.
  for (let i = 0; i < 84; i++) {
    const end = 10 + Math.round(Math.sin((i - 7) * .11) * 5);
    const base = Math.min(33, 9 + i, 84 - i);
    box(i, 0, 1, base, '#353992');
    box(i, base, 1, 2, '#2851a5');
    if (base <= end) continue;
    box(i, end - 6, 1, 7, '#3559b9');
    box(i, end - 4, 1, 5, '#239fc0');
    box(i, end - 2, 1, 3, '#35dacc');
    box(i, end, 1, 1, '#9bffcd');
  }
  function mountain(x: number, y: number, height: number) {
    for (let i = 0; i < height; i++) {
      const w = Math.floor(i * .75);
      box(x - w, y + i, w * 2 + 1, 1, '#474e96');
      box(x - w, y + i, w, 1, '#689cce');
      if (i > 4) {
        box(x + Math.floor(w * .53), y + i, Math.ceil(w / 4), 1, '#313774');
        box(x - Math.ceil(w * .72), y + i, Math.ceil(w / 3), 1, '#4f7fbc');
      }
      for (let j = -w; j <= w; j++) {
        const limit = height * .39 + Math.sin(j * .85 + .85) * 2 + (j < -1 ? 3 : 0);
        if (i < limit) box(x + j, y + i, 1, 1, j < 0 ? snow : '#a9dafa');
      }
    }
  }
  mountain(21, 15, 23);
  mountain(52, 10, 25);
  mountain(37, 4, 33);
  for (const [x, y] of [[12,47],[17,50],[24,45],[30,54],[33,42],[55,37],[64,42]]) pine(x, y, true);
}

function animate({ box, line, oval }: Brush, frame: number) {
  for (let i = 0; i < 4; i++) {
    const a = frame * .044 + Math.PI / 2 * i;
    const x = Math.cos(a), y = Math.sin(a);
    line(159, 21, 159 + x * 14, 21 + y * 14, ink, 4);
    line(159 + x * 5, 21 + y * 5, 159 + x * 13, 21 + y * 13, snow, 3);
  }
  box(158, 20, 5, 5, ink);
  box(159, 21, 3, 3, '#ffb945');
  for (const [i, [x, y]] of [[15,7],[56,4],[66,14],[64,67],[17,139],[90,132],[133,72],[203,84],[200,141],[117,64],[109,100]].entries()) {
    if ((frame + i * 7) % 25 < 7) {
      box(x, y - 2, 1, 5, snow);
      box(x - 2, y, 5, 1, snow);
    } else box(x, y, 1, 1, snow);
  }
  for (let i = 0; i < 6; i++) {
    const y = (frame + i * 5) % 28;
    box(54 + ((i * 11 + y) % 43), 70 + y, 2, 1, '#ffcbdf');
    box(82 + i * 9, 6 + y, 1, 1, snow);
    box(140 + i * 10 - Math.floor(y / 4), 82 + y, 1, 2, '#b8f6ff');
  }
  for (const [i, [x, y]] of [[3,67],[102,116],[207,61],[82,142],[130,133],[162,140],[8,132]].entries()) {
    const crest = Math.round(Math.cos(frame / 5 + i * 2));
    box(x + crest, y, 6, 1, '#75c7ee');
    box(x + crest + 2, y - 1, 3, 1, '#75c7ee');
    box(x + 5, y + 2, 4, 1, '#86daef');
  }
  // A tiny visitor peeks above the waves and blinks before diving again.
  const tide = (frame + 8) % 80;
  if (tide < 36) {
    const lift = Math.min(tide, 8, 36 - tide);
    const ox = 105, oy = 138 - lift;
    box(ox - 9, 139, 18, 1, '#71ddfa');
    for (const side of [-1, 1]) {
      box(ox + side * 5 - 1, oy - 2, 3, 3, ink);
      box(ox + side * 5, oy - 1, 1, 1, '#ffadb9');
    }
    oval(ox, oy + 4, 6, 5, ink);
    oval(ox, oy + 4, 5, 4, '#b593ef');
    for (const side of [-1, 1]) {
      box(ox + side * 2, oy + 2, 1, tide === 16 || tide === 28 ? 1 : 2, ink);
      box(ox + side * 4, oy + 4, 1, 1, '#ff95bd');
    }
    box(ox - 7, 138, 15, 1, '#acebe8');
    box(ox - 7, 139, 15, 9, '#2965a8');
    box(ox + 4, 141, 6, 1, '#4e96c5');
  }
  // The little sailboat follows the tide between the two shores.
  const x = 134 + Math.round(6 * Math.cos(frame / 36)), y = 80 + Math.round(Math.cos(frame / 3));
  box(x - 7, y + 1, 17, 1, '#95fbed');
  box(x - 6, y - 1, 13, 2, ink);
  box(x - 7, y - 2, 15, 1, '#f88d55');
  box(x, y - 14, 1, 12, ink);
  box(x, y - 14, 5, 2, '#ff7182');
  for (let i = 0; i < 7; i++) box(x - i - 1, y - 10 + i, i + 1, 1, snow);
}
