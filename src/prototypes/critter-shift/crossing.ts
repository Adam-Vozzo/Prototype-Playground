import { h } from '../../lib/dom';
import { badge, badges } from './journey';
import { zones } from './scoring';

// The same stepped feather is mirrored around the smiling star. The two
// inner groups pivot at their roots, so the tips flap independently of its hop.
function medal() {
  const art = h('div', {class:'cs-winged-star'});
  const wing = `<g class="cs-wing">
    <path fill="#21183b" d="M0 4h5v2h5v2h6v2h5v2h7v2h5v20H21v-2h-5v-2h-4v-3H9v-3H6v-3H4v-4H2v-5H0z"/>
    <path fill="#a6dcfb" d="M2 7h3v1h5v2h6v2h5v2h7v2h3v16h-9v-2h-5v-2h-3v-3h-3v-2H8v-3H6v-4H4v-5H2z"/>
    <path fill="#fffdf1" d="M2 7h3v1h5v2h6v2h5v2h6v5h-8v-1h-5v-2H9v-2H6v-2H4v-2H2zM7 17h4v2h6v2h8v3h-7v-1h-5v-2h-3v-2H7zM15 25h5v1h6v3h-5v-1h-4v-1h-2z"/>
  </g>`;
  art.innerHTML = `<svg viewBox="0 0 84 42" shape-rendering="crispEdges">
    ${wing}<g transform="translate(84 0) scale(-1 1)">${wing}</g>
    <g transform="translate(22 2)">
      <path fill="#21183b" d="M18 0h4v2h2v4h2v4h2v1h7v1h5v6h-2v2h-2v2h-2v2h-2v4h1v5h1v5h-6v-2h-4v-2h-3v-1h-2v1h-3v2h-4v2H6v-5h1v-5h1v-4H6v-2H4v-2H2v-2H0v-6h5v-1h7v-1h2V6h2V2h2z"/>
      <path fill="#ff933f" d="M19 2h2v2h2v4h1v3h2v2h8v1h4v3h-2v2h-2v2h-2v2h-2v5h1v5h1v3h-3v-2h-4v-2h-3v-1h-4v1h-3v2h-4v2H8v-3h1v-5h1v-5H8v-2H6v-2H4v-2H2v-3h4v-1h8v-2h2V8h1V4h2z"/>
      <path fill="#ffdb49" d="M19 2h2v2h2v4h1v3h2v2h8v1h3v2h-2v2h-2v2h-2v2h-2v6h1v4h-3v-2h-4v-1h-6v1h-4v2h-3v-4h1v-6H9v-2H7v-2H5v-2H3v-2h3v-1h8v-2h2V8h1V4h2z"/>
      <path fill="#fffbc4" d="M19 3h2v4h-2v4h-2v3h-3v-2h2V8h1V5h2zM5 14h8v2H5zM27 14h7v2h-7z"/>
      <path fill="#ff927c" d="M9 22h5v3H9zM26 22h5v3h-5z"/>
      <path fill="#311837" d="M13 17h3v5h-3zM24 17h3v5h-3zM17 22h2v2h2v-2h2v3h-2v1h-2v-1h-2z"/>
    </g>
  </svg>`;
  return art;
}

// Bursts use board coordinates and deterministic launch angles. All debris
// shares one pixel canvas and a single clock, independent of the spawn RNG.
function fireworks(canvas: HTMLCanvasElement, x: number, y: number, finale: boolean) {
  const ctx = canvas.getContext('2d')!;
  const palette = ['#fff5b6','#ffd144','#fe9fb1','#89f7cd','#b6a3ff','#84dfff'];
  const start = performance.now();
  let frame = 0;
  function burst(age: number, originX: number, originY: number, count: number, force: number) {
    if (age < 0 || age > 1) return;
    for (let i = 0; i < count; i++) {
      const angle = 2 * Math.PI * i / count;
      const radius = force * (1 + .44 * Math.sin(i * 4)) * age;
      const px = Math.round(originX + Math.cos(angle) * radius);
      const py = Math.round(originY + Math.sin(angle) * radius + force * age * (age - .48));
      ctx.globalAlpha = Math.min(1, 4 * (1 - age));
      ctx.fillStyle = palette[i % palette.length];
      if (i % 3 === 0) {
        ctx.fillRect(px-1,py-5,2,10);
        ctx.fillRect(px-4,py-1,8,2);
      } else {
        const size = Math.round(2 * Math.cos(i + 13 * age));
        ctx.fillRect(px,py,size * 2,6);
      }
    }
  }
  function draw(now: number) {
    const age = (now-start)/1000;
    ctx.clearRect(0,0,256,256);
    burst((age-.17)*1.8,x,y,16,80);
    burst(age-.45,128,106,46,173);
    if (finale) {
      burst(age-1,42,121,21,109);
      burst(age-1.22,214,114,21,113);
    }
    if (age < (finale ? 2.25 : 1.45)) frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}

// The journal already contains the destination. Let the winning match land,
// then turn the cells over in a diagonal wave to reveal the real next board.
export function crossing(board: HTMLElement, zone: number, reveal: () => void, done: () => void, winningCell: number) {
  const grid = board.querySelector<HTMLElement>('.cs-grid')!;
  const cells = [...grid.querySelectorAll<HTMLElement>('.cs-cell')];
  const winner = cells[winningCell] ?? cells[5];
  const x = (winner.offsetLeft + winner.offsetWidth/2) / grid.clientWidth;
  const y = (winner.offsetTop + winner.offsetHeight/2) / grid.clientHeight;
  const finale = zone > zones.length;
  const hold = finale ? 2450 : 1350;
  const canvas = h('canvas', {width:256, height:256});
  const win = h('div', { class:'cs-victory', 'aria-hidden':'true',
    style:'--x:' + 100*x + 'cqw;--y:' + 100*y + 'cqw;--hold:' + hold + 'ms'},
    h('i', {class:'cs-win-ring'}), canvas, medal(),
    h('b', {}, finale ? 'Map complete!' : 'Zone clear!'));
  board.append(win);
  const stop = fireworks(canvas,256*x,256*y,finale);
  const sign = h('div', {class:'cs-road-sign', 'aria-hidden':'true'});
  const old = h('div', {class:'cs-outgoing', 'aria-hidden':'true'});
  let showing = false;
  let timer = window.setTimeout(turnOver, hold);

  function turnOver() {
    showing = true;
    win.remove();
    stop();
    if (finale) {
      reveal();
      done();
      return;
    }
    sign.append(badge(zone), h('span', {}, zones[zone-1].name));
    cells.forEach((cell,i) => {
      const lag = ((i % 4) + Math.floor(i/4)) * 75 + 'ms';
      const face = h('div', {class:'cs-old-square'});
      // Only transfer the settled face, never a moving merge ghost.
      const tile = cell.querySelector('.cs-tile');
      if (tile) {
        tile.classList.remove('cs-awaken');
        face.append(tile);
      }
      cell.style.setProperty('--turn',lag);
      face.style.setProperty('--turn',lag);
      old.append(face);
    });
    reveal();
    board.style.setProperty('--destination', badges[zone-1][1]);
    board.append(old, sign);
    board.classList.add('cs-crossing');
    timer = window.setTimeout(() => {
      clean();
      done();
    }, 1160);
  }

  function clean() {
    clearTimeout(timer);
    stop();
    win.remove();
    board.classList.remove('cs-crossing');
    board.style.removeProperty('--destination');
    for (const cell of cells) cell.style.removeProperty('--turn');
    old.remove();
    sign.remove();
  }

  return {
    cancel: clean,
    finish() {
      clean();
      if (!showing) reveal();
    },
  };
}
