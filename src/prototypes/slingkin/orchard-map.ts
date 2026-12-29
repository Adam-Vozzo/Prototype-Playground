import { Flag, X } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { campaign, type Point } from './course';
import type { grove } from './grove';
import { friendIcon, modelIcon } from './models';
import { buildingSprite } from './orchard';
import { storyFriends, tally, zoneSize, type Progress } from './progress';
import { goldenFruit } from './sprites';
import { Camera, surface } from './stack';
import { Valley } from './valley';
import { projectVolume } from './volume';
import { zones } from './zones';

type Garden = ReturnType<typeof grove>;
const charts = new WeakMap<Garden, ReturnType<typeof survey>>();

// Draw the actual paths and shoreline from directly above. The whole map
// uses the orientation of the central plaza, even when visiting a far grove.
function survey(garden: Garden) {
  const size = 384, cam = new Camera(), paper = surface(size, size);
  const radius = garden.course.world;
  cam.c = cam.s = Math.SQRT1_2;
  cam.tilt = 1;
  cam.lift = 0;
  cam.cx = cam.cy = size / 2;
  cam.scale = (size / 2 - 10) / radius;
  const terrain = new Valley(garden.course, garden.land, true);
  terrain.draw(paper, cam, new Float32Array(size * size));
  const position = (p: Point) => {
    const { x, y } = cam.point(p);
    return { x: x / size, y: y / size };
  };
  const heart = garden.props.find(({ p }) => !p.x && !p.z)!;
  const tree = surface(56, 56);
  const view = new Camera();
  view.angle = heart.yaw + .25;
  view.tilt = .32;
  view.lift = Math.sqrt(1 - view.tilt ** 2);
  const { ink, width, height, ox, oy } = projectVolume(heart.model.bake(), view, heart.yaw, 1.24);
  const image = tree.createImageData(width, height);
  new Uint32Array(image.data.buffer).set(ink);
  tree.putImageData(image, 28 - ox, 48 - oy);
  return { position, paper: paper.canvas, mother: tree.canvas };
}

function place(node: HTMLElement, x: number, y: number) {
  node.style.left = x * 100 + '%';
  node.style.top = y * 100 + '%';
}

export function orchardMap(garden: Garden, feet: Point, state: Progress, travel: (zone: number) => void, close: () => void) {
  if (!charts.has(garden)) charts.set(garden, survey(garden));
  const { position, paper, mother } = charts.get(garden)!;
  const map = surface(paper.width, paper.height);
  map.drawImage(paper, 0, 0);
  const board = h('div', { class: 'sk-travel-chart', role: 'group', 'aria-label': 'Fast travel' }, map.canvas);
  const info = h('div', { class: 'sk-travel-info', 'aria-live': 'polite' });
  const panel = h('div', { class: 'sk-panel sk-travel' },
    h('h2', { id: 'sk-title' }, 'Orchard map', h('small', {}, 'Fast travel')),
    h('button', { class: 'sk-btn sk-close', type: 'button', 'aria-label': 'Close', onclick: close }, icon(X, 22)),
    board, info);

  const you = position(feet);
  // Pin the exact position and float the portrait on the adjoining path.
  // Keep it between the plaza and the grove labels, including on phones.
  const dx = you.x - .5, dy = you.y - .5, r = Math.hypot(dx, dy);
  const reach = Math.min(.21, Math.max(.16, r));
  const px = .5 + (r ? dx * reach / r : 0), py = .5 + (r ? dy * reach / r : reach);
  const player = h('span', { class: 'sk-travel-player', role: 'img', 'aria-label': 'You' }, modelIcon(state.model, 38));
  place(player, px, py);
  const w = paper.width;
  map.strokeStyle = '#fff';
  map.setLineDash([2, 3]);
  map.beginPath();
  map.moveTo(px * w, py * w);
  map.lineTo(you.x * w, you.y * w);
  map.stroke();
  const pin = h('span', { class: 'sk-travel-pin' });
  place(pin, you.x, you.y);
  board.append(pin, player);

  const center = garden.plots.length;
  const points = [...garden.plots.map(p => position(p.arrival)), { x: .5, y: .5 }];
  const distance = (i: number) => Math.hypot(points[i].x - you.x, points[i].y - you.y);
  const current = points.reduce((best, _, i) => distance(i) < distance(best) ? i : best, center);
  const cards = points.map(({ x, y }, i) => {
    const home = i === center;
    const name = home ? 'Mother tree' : zones[i].name;
    const tint = home ? '#baff29' : zones[i].tint;
    const story = home ? campaign : campaign.filter(n => Math.floor(n / zoneSize) === i);
    const stats = home ? tally(state.book) : tally(state.book, i * zoneSize, zoneSize);
    const cleared = story.filter(n => state.book[n]).length;
    const friends = home ? story.filter(n => state.book[n]?.rescued).length : storyFriends(state.book, i);
    const count = cleared + '/' + story.length;
    const rescued = friends + '/' + story.length;
    const miniature = surface(56, 56);
    miniature.drawImage(home ? mother : buildingSprite(i), 0, 0);
    const button = h('button', {
      class: 'sk-travel-stop', type: 'button', 'data-zone': home ? undefined : i,
      'aria-label': name, 'aria-current': current === i ? 'location' : undefined,
      'aria-description': count + ' story levels, ' + rescued + ' story friends, ' + stats.fruit + ' golden fruit',
      onclick: () => travel(home ? -1 : i),
    }, miniature.canvas, h('span', {}, home ? null : h('b', {}, String(i + 1).padStart(2, '0')), name));
    // Put the landmark farther out than its landing. The ring of real
    // arrival points remains visible underneath the destination labels.
    const scale = home ? 0 : .4 / Math.hypot(x - .5, y - .5);
    place(button, .5 + (x - .5) * scale, .5 + (y - .5) * scale);
    button.style.setProperty('--zone', tint);
    button.style.setProperty('--order', String(i));
    button.style.setProperty('--cleared', cleared / story.length * 100 + '%');
    board.append(button);
    const preview = () => {
      info.style.setProperty('--zone', tint);
      info.replaceChildren(h('strong', {}, name), h('span', {}, icon(Flag, 16), count),
        h('span', {}, friendIcon(24), rescued), h('span', {}, goldenFruit(), String(stats.fruit)));
    };
    button.addEventListener('focus', preview);
    button.addEventListener('pointerenter', preview);
    button.addEventListener('pointerleave', () => {
      (cards.find(c => c.button === document.activeElement) ?? cards[current]).preview();
    });
    return { button, preview };
  });
  cards[current].preview();
  // Choose the closest landmark in the pressed direction. Home jumps
  // straight to the mother tree, and Tab always follows the chapter order.
  board.addEventListener('keydown', e => {
    const from = cards.findIndex(c => c.button === e.target);
    if (from < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Home') { e.preventDefault(); cards[center].button.focus(); return; }
    const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!dir) return;
    e.preventDefault();
    let best = from, score = Infinity;
    points.forEach(({ x, y }, i) => {
      const dx = x - points[from].x, dy = y - points[from].y;
      const along = dx * dir[0] + dy * dir[1];
      if (along < .01) return;
      const cost = (dx * dx + dy * dy) / along;
      if (cost < score) { best = i; score = cost; }
    });
    cards[best].button.focus();
  });
  return panel;
}
