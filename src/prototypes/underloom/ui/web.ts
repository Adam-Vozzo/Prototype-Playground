/** Who eats whom, sewn across a hoop: a knot on the rim for every animal, and a thread to it from whatever would like it for dinner. */
import { h } from '../../../lib/dom';
import type { Game, Species } from '../game/types';
import { breeds } from '../fauna/breeds';
import { web } from '../fauna/web';
import { knownOf } from './known';
import { ink, pen } from './pix';

/** Round the rim by where they mostly live, so that neighbours are neighbours. */
const rim: Species[] = [
  'nib', 'snips', 'shuttlejaw', 'tangle', 'fleece', 'teasel', 'ermine', 'quill', 'spinner', 'shears',
  'kermes', 'mordant', 'scald', 'glim', 'eel', 'pike', 'deckle', 'punch', 'bristletail', 'rubbing',
  'filament', 'kite', 'chorister', 'verger', 'beadle', 'heddle', 'linkman', 'tatter', 'grub', 'moth',
];
const TEXEL = 2,
  LINE = 21;

export function makeWeb(game: Game, onpick: (s: Species) => void) {
  const canvas = document.createElement('canvas'),
    names = h('div', { class: 'ul-web-names' }),
    said = h('p', { class: 'ul-note' });
  canvas.className = 'ul-hung';
  canvas.setAttribute('aria-hidden', 'true');
  const el = h('section', { class: 'ul-web', 'aria-label': 'Who eats whom' }, h('div', { class: 'ul-web-hoop' }, canvas, names), said);
  let lit: string | null = null,
    w = 0,
    hh = 0;
  const met = (s: Species) => !!game.save.log[s];
  const seen = (s: Species) => !!knownOf(game).animals?.[s];
  const label = (s: Species) => breeds[s].one.replace(/^an? /, '').replace(/^./, (c) => c.toUpperCase());

  const size = () => parseFloat(getComputedStyle(el).getPropertyValue('--t') || '1');

  function draw() {
    if (!w) return;
    const p = pen(w, hh, canvas),
      cx = w / 2,
      cy = hh / 2,
      wide = w * TEXEL > 430,
      // room at the sides for the longest name there is, at about half its size a letter
      long = Math.max(0, ...rim.filter((s) => met(s) || seen(s)).map((s) => label(s).length)),
      R = Math.min(hh / 2 - 6, w / 2 - (wide ? 17 + (long * 7.6 * size()) / TEXEL : 8));
    const at = (i: number, r = R) => {
      const a = -Math.PI / 2 + ((i + 0.5) / rim.length) * Math.PI * 2;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
    };
    // cloth and hoop
    for (let y = Math.floor(cy - R); y <= cy + R; y++)
      for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d < R - 3) p.dot(x, y, (x + y) % 2 ? '#221b15' : '#1d1712');
        else if (d < R) p.dot(x, y, d < R - 2 ? '#5b4026' : (x * 3 + y) % 11 ? '#8a6238' : '#a57a48');
        else if (d < R + 1) p.dot(x, y, ink.void);
      }
    let threads = 0;
    const line = (a: Species, b: Species, color: string, thick: number) => {
      // from the one that eats to the one that is eaten, pulled in towards the middle
      const [x0, y0] = at(rim.indexOf(a), R - 4),
        [x1, y1] = at(rim.indexOf(b), R - 4),
        k = 0.42,
        mx = (x0 + x1) / 2 + (cx - (x0 + x1) / 2) * k,
        my = (y0 + y1) / 2 + (cy - (y0 + y1) / 2) * k;
      const n = Math.max(8, Math.round(Math.hypot(x1 - x0, y1 - y0) * 1.15));
      for (let i = 0; i <= n; i++) {
        // stitches that shorten towards the one being eaten
        const t = i / n,
          gap = t > 0.72 ? 3 : 6;
        if (i % gap >= gap - (gap > 4 ? 2 : 1)) continue;
        const x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1,
          y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * y1;
        p.box(Math.round(x), Math.round(y), thick, thick, color);
      }
    };
    const drawn: [Species, Species, boolean][] = [];
    for (const a of rim) {
      if (!met(a)) continue;
      for (const b of Object.keys(web[a].eats ?? {}) as Species[]) if (rim.includes(b)) drawn.push([a, b, lit === a || lit === b]);
    }
    threads = drawn.length;
    const any = !!lit && drawn.some((d) => d[2]);
    for (const [a, b, on] of drawn) if (!on) line(a, b, any ? '#3a3128' : '#8d7f64', 1);
    for (const [a, b, on] of drawn) if (on) line(a, b, lit === a ? '#a9c98f' : '#e2684a', 2);
    const near = new Set(drawn.filter((d) => d[2]).flatMap((d) => [d[0], d[1]]));
    rim.forEach((s, i) => {
      const [x, y] = at(i, R - 1);
      if (!met(s) && !seen(s)) return p.box(Math.round(x), Math.round(y), 1, 1, '#c9bc97');
      const on = s === lit || near.has(s);
      p.disc(Math.round(x), Math.round(y), on ? 4 : 3, ink.void);
      p.disc(Math.round(x), Math.round(y), on ? 3 : 2, s === lit ? ink.thread : met(s) ? ink.bone : '#6b5a43');
    });
    // names down both sides, moved apart until each has a line to itself
    names.replaceChildren();
    if (wide) {
      const sides: { s: Species; x: number; y: number; to: number }[][] = [[], []];
      rim.forEach((s, i) => {
        if (!met(s) && !seen(s)) return;
        const [x, y] = at(i, R);
        sides[x > cx ? 1 : 0].push({ s, x, y, to: y });
      });
      const line = (LINE * size()) / TEXEL;
      sides.forEach((list, right) => {
        list.sort((a, b) => a.y - b.y);
        for (let i = 1; i < list.length; i++) list[i].to = Math.max(list[i].to, list[i - 1].to + line);
        const over = (list.at(-1)?.to ?? 0) - (hh - line / 2);
        if (over > 0) list.at(-1)!.to -= over;
        for (let i = list.length - 2; i >= 0; i--) list[i].to = Math.min(list[i].to, list[i + 1].to - line);
        for (const n of list) {
          const x = cx + (right ? 1 : -1) * (R + 13);
          p.line(Math.round(n.x + (right ? 3 : -3)), Math.round(n.y), Math.round(x - (right ? 2 : -2)), Math.round(n.to), n.s === lit ? ink.thread2 : '#4d4335');
          names.append(
            h('span', {
              class: 'ul-web-name' + (right ? '' : ' is-left') + (n.s === lit ? ' is-lit' : near.has(n.s) ? ' is-near' : any ? ' is-off' : ''),
              style: right ? `left:${x * TEXEL}px;top:${n.to * TEXEL}px` : `right:${(w - x) * TEXEL}px;top:${n.to * TEXEL}px`,
              onpointerenter: () => show(n.s),
              onclick: () => onpick(n.s),
            }, label(n.s)),
          );
        }
      });
    }
    const n = rim.filter(met).length;
    said.replaceChildren(
      ...(any
        ? [`${label(lit as Species)}: `, h('span', { class: 'is-prey' }, 'eats'), ' green, ', h('span', { class: 'is-hunter' }, 'is eaten by'), ' red.']
        : [`${n} of ${rim.length} read, ${threads} ${threads === 1 ? 'thread' : 'threads'}. Read more of them and it fills in.`]),
    );
  }
  function show(id: string) {
    const to = id in web ? id : null;
    if (to === lit || !el.isConnected) return;
    lit = to;
    draw();
  }
  return {
    el,
    show,
    fit() {
      if (!el.isConnected) return;
      const box = el.firstElementChild as HTMLElement,
        W = Math.floor(box.clientWidth / TEXEL),
        H = Math.floor(box.clientHeight / TEXEL);
      if (!W || H < 40) return;
      w = W;
      hh = H;
      canvas.style.width = W * TEXEL + 'px';
      canvas.style.height = H * TEXEL + 'px';
      lit = null;
      draw();
    },
  };
}
