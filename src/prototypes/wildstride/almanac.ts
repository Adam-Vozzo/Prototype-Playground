import { Leaf, Snowflake, Sprout, Sun, CloudRain, Wind, CloudFog, MoonStar } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { rng, type Biome } from './geography';
import { seasonName, seasons, type Season, type Weather } from './seasons';
import { actionArt } from './action-art';
import { reserves } from './winter';
import type { State } from './roam';

const symbols = { autumn: Leaf, winter: Snowflake, spring: Sprout, summer: Sun };
const paint = {
  autumn: [
    '#665274',
    '#efa867',
    '#ffdc90',
    '#9e6861',
    '#714855',
    '#583938',
    '#9d482e',
    '#cb592c',
    '#eca551',
    '#3b282f',
  ],
  winter: [
    '#39466f',
    '#d5a7ac',
    '#fff3ce',
    '#8482a5',
    '#535b80',
    '#b7cde1',
    '#314163',
    '#8396b6',
    '#fff9e7',
    '#242c47',
  ],
  spring: [
    '#50839b',
    '#ffc29e',
    '#ffedbc',
    '#897192',
    '#486072',
    '#93ab65',
    '#21514b',
    '#769749',
    '#fdb9aa',
    '#253e40',
  ],
  summer: [
    '#346692',
    '#ffc26b',
    '#ffdd77',
    '#86727c',
    '#576778',
    '#b5b552',
    '#305441',
    '#53743c',
    '#93ab49',
    '#293d3b',
  ],
};
const panes = new Map<Season, HTMLCanvasElement>();
// A miniature of the ridge on the brass calendar. Keep its silhouette across seasons.
function panorama(season: Season) {
  let source = panes.get(season);
  if (!source) {
    const rand = rng(716),
      p = paint[season];
    source = h('canvas', { width: 196, height: 41 });
    const ctx = source.getContext('2d')!;
    const fill = (x: number, y: number, w: number, n: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x), Math.round(y), w, n);
    };
    const sky = ctx.createLinearGradient(0, 0, 0, 29);
    sky.addColorStop(0, p[0]);
    sky.addColorStop(1, p[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 196, 41);
    for (let y = -8; y <= 8; y++) {
      const half = Math.round(Math.sqrt(64 - y * y));
      fill(132 - half, 15 + y, half * 2 + 1, 1, p[2]);
    }
    for (let i = 0; i < 26; i++) fill(rand() * 196, rand() * 16 + 3, Math.ceil(rand() * 19), 1, '#fffbd52b');
    for (let x = 0; x < 196; x++) {
      const slope = Math.min(
        17 + Math.abs(x - 12) * 0.36,
        4 + Math.abs(x - 54) * 0.63,
        10 + Math.abs(x - 72) * 0.58,
        12 + Math.abs(x - 98) * 0.82,
        7 + Math.abs(x - 172) * 0.54,
      );
      const peak = Math.min(25, slope) + rand() * 1.4;
      fill(x, peak, 1, 35, p[3]);
      if (peak < 13)
        fill(
          x,
          peak,
          1,
          1 + Math.round(rand() * (14 - peak) * 0.6),
          season === 'winter' ? '#f6eced' : '#ffdec597',
        );
      fill(x, 24 + 4 * Math.sin(0.05 * x - 4) + Math.sin(0.18 * x), 1, 23, p[4]);
      fill(x, 33 + 2 * Math.sin(0.05 * x) + rand(), 1, 15, p[5]);
    }
    function pine(x: number, y: number, size: number, c: string) {
      fill(x, y - size, 1, size, p[9]);
      for (let tier = 0; tier < 3; tier++) {
        const tip = y - size + Math.floor(tier * size * 0.2);
        for (let j = 0; j < size * (0.24 + 0.08 * tier); j++) {
          const b = Math.floor(j * 0.48);
          fill(x - b, j + tip, 2 * b + 1, 1, c);
          if (season === 'winter' && j < size * 0.15) fill(x - b, tip + j, b + 1, 1, p[8]);
        }
      }
    }
    for (let i = 0; i < 38; i++) {
      const x = Math.floor(rand() * 196);
      pine(x, 32 + Math.round(2 * Math.sin(0.05 * x)), 6 + Math.floor(rand() * 9), p[6]);
    }
    fill(86, 16, 7, 19, p[9]);
    fill(89, 8, 1, 10, p[9]);
    for (let j = 0; j < 10; j++) {
      const b = Math.floor(j * 0.56);
      fill(89 - b, 10 + j, b * 2 + 1, 1, p[9]);
    }
    fill(88, 21, 1, 3, p[2]);
    fill(91, 21, 1, 3, p[2]);
    fill(143, 27, 15, 8, p[9]);
    fill(155, 21, 2, 6, p[9]);
    for (let j = 0; j < 7; j++) fill(147 - j, 22 + j, 8 + 2 * j, 1, season === 'winter' ? p[8] : '#9d4734');
    fill(145, 30, 3, 3, '#ffbb59');
    fill(151, 30, 3, 3, '#ffe7a3');
    for (let j = 0; j < 6; j++) fill(155 + j, 19 - j, 3, 2, '#fff5e275');
    for (let i = 0; i < 15; i++) {
      const x = Math.floor(i % 2 ? rand() * 36 : 195 - rand() * 33);
      pine(x, 44, 10 + Math.floor(rand() * 28), i % 3 === 0 ? p[9] : p[7]);
    }
    for (let i = 0; i < (season === 'winter' ? 100 : 38); i++) fill(rand() * 196, rand() * 41, 1, 1, p[8]);
    panes.set(season, source);
  }
  const canvas = h('canvas', { width: 196, height: 41, class: 'panorama', 'aria-hidden': true });
  canvas.getContext('2d')!.drawImage(source, 0, 0);
  return canvas;
}
const span = (seconds: number) =>
  Math.ceil(seconds) >= 60 ? Math.ceil(seconds / 60) + ' min' : Math.ceil(seconds) + 's';
export function forecast(c: Weather, compact = false) {
  if (c.season === 'autumn') return 'Winter in ' + span(c.remaining);
  if (c.season === 'winter') {
    if (c.storm >= 0) return (compact ? 'Clears in ' : 'Storm clears in ') + span(c.untilCalm);
    if (c.nextStorm >= 0) return 'Storm in ' + span(c.untilStorm);
    return 'Thaw in ' + span(c.remaining);
  }
  return (c.season === 'spring' ? 'Summer' : 'Autumn') + ' in ' + span(c.remaining);
}
export function conditions(c: Weather, sky: Biome, dark: boolean) {
  if (c.storm >= 0) return [Snowflake, 'Blizzard', 'frost'] as const;
  if (c.flurry > 0.11 || sky === 'frost') return [Snowflake, 'Snow', 'frost'] as const;
  if (c.rain > 0.08) return [CloudRain, 'Rain', 'rain'] as const;
  if (sky === 'fen') return [CloudFog, 'Mist', 'fen'] as const;
  if (sky === 'crag') return [Wind, 'Gusts', 'crag'] as const;
  if (c.season === 'autumn') return [Leaf, 'Leaf fall', 'vale'] as const;
  return dark ? ([MoonStar, 'Clear', 'frost'] as const) : ([Sun, 'Clear', 'vale'] as const);
}
export function storeSummary(s: State, c: Weather) {
  const req = reserves(s, c);
  if (s.farm!.fire > 0) return 'Warm until the storm clears';
  if (!req.count) return 'Last storm passed';
  return 'Ready for ' + req.ready + ' of ' + req.count + (req.count === 1 ? ' storm' : ' storms');
}
export function calendarCard(s: State, c: Weather) {
  const f = s.farm!,
    req = reserves(s, c);
  const wheel = h('div', { class: 'seasons' });
  for (const key of seasons) {
    const part = h(
      'span',
      { 'data-season': key, class: key === c.season ? 'now' : '' },
      icon(symbols[key], 15),
      seasonName[key],
    );
    if (key === c.season) part.append(h('i', { style: 'width:' + Math.round(c.progress * 100) + '%' }));
    wheel.append(part);
  }
  const tile = h(
    'section',
    { class: 'yearbook', 'data-season': c.season },
    panorama(c.season),
    wheel,
    h(
      'div',
      { class: 'calendar-row' },
      h('strong', {}, 'Year ' + c.year),
      h('span', { class: 'outlook' }, forecast(c)),
    ),
  );
  const goods = (art: string, name: string, cnt: number, goal: number) => {
    const bar = h('div', { class: 'stack' });
    for (let i = 0; i < goal; i++) bar.append(h('i', { class: i < cnt ? 'filled' : '' }));
    return h(
      'div',
      { class: 'bin' },
      actionArt(art),
      h('div', {}, name, h('strong', {}, String(cnt) + (goal ? ' / ' + goal : '')), bar),
    );
  };
  return [
    tile,
    h(
      'div',
      { class: 'winter-bins' },
      goods('stew', 'Meals', f.food, req.food),
      goods('logs', 'Logs', f.wood, req.wood),
    ),
  ];
}
