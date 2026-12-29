/** The last pick. Look south, so the east end of the loom is on the
 * left. Height and northing both go up the cloth. The warp shows
 * through where the player never went. */
import * as T from 'three';
import { blind } from '../../../game/blind';
import { worldMaterial } from '../../../look/materials';
import { now } from '../../../story/now';
import { haunts, stays, whereIs } from '../../../story/where';
import type { Who } from '../../../people/talk';
import type { Room } from '../../types';

const width = 1536, height = 1024;
const flax = '#fff0c3', sun = '#ffbf28', ink = '#302f46';
const wool: Record<string, string> = {
  selvage: '#e66442', thrums: '#cf8848', drifts: '#f1e6d0', creel: '#bc7142',
  dye: '#b63748', moth: '#ee9474', harness: '#a07ab8', treadles: '#398e99',
  cards: '#53bdbe', crown: '#ffe278', roll: '#c69678', reed: '#9cbcd7',
};

function weave(r: Room) {
  const cloth = document.createElement('canvas');
  cloth.width = width;
  cloth.height = height;
  const c = cloth.getContext('2d')!;
  const band = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  function stitch(color: string, size: number, ...xy: number[]) {
    c.beginPath();
    for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    if (size) {
      c.lineWidth = size;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function disc(color: string, x: number, y: number, radius: number) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.fill();
  }
  const sky = c.createLinearGradient(0, 0, 0, height);
  ['#281938', '#e05833', '#ffce61', '#598894', '#253960', '#352745'].forEach((tone, i) => sky.addColorStop(i / 5, tone));
  c.fillStyle = sky;
  c.fillRect(0, 0, width, height);
  const mid = width / 2;
  for (let j = 0; j < 68; j++) {
    const x = 38 + (j * 529) % 1450, y = 10 + (j * 97) % 224;
    const h = 3 + j % 6;
    stitch(flax, 2, x - h, y, x + h, y);
    stitch(flax, 2, x, y - h * 1.55, x, y + h * 1.55);
  }
  for (let i = 0; i < 42; i++) {
    const a = Math.PI * 2 * i / 42, x = Math.sin(a), y = Math.cos(a);
    stitch('#ffdf9b', 5, mid + x * 126, 240 + y * 126, mid + x * (i % 2 ? 167 : 209), 240 + y * (i % 2 ? 167 : 209));
  }
  disc(flax, mid, 240, 114);
  disc(sun, mid, 240, 98);
  for (let i = 0; i < 5; i++) {
    const y = 286 + 105 * i;
    const edge = [];
    for (let x = 0; x <= width; x += 12) {
      const h = y + 63 * Math.sin(x * 0.012 + i * 4.73) + 37 * Math.cos(x * 0.031 + i) - Math.abs(x - mid) * 0.19;
      edge.push(x, h, x + 12, h);
    }
    stitch(['#a7646d', '#6d5979', '#486883', '#33818b', '#34435c'][i], 0, ...edge, width, height, 0, height);
    stitch('#f8d399', 4, ...edge);
  }
  // The lake, and the one bright thread which comes back out to her hand.
  for (let i = 0; i < 44; i++) {
    const half = Math.sqrt((44 - i) * i) * 12 + Math.sin(i * 3) * 9;
    band(i % 7 === 2 ? '#87bbb6' : '#296c82', mid - half, 565 + i * 7, 2 * half, 7);
  }
  const river: number[] = [];
  for (let y = 472; y < 1036; y += 8) river.push(mid + 146 * Math.sin((y - 475) / 83) * Math.sin((y - 470) / 554 * Math.PI), y);
  for (const [i, color] of [ink, '#bd7139', sun, flax].entries()) stitch(color, [52, 38, 24, 5][i], ...river);

  // One cross for every room on the loom, joined to its actual neighbours.
  const atlas = r.game.world!.atlas, seen = r.game.save.seen;
  const knots = new Map<string, { x: number; y: number; color: string; on: boolean }>();
  for (const [id, room] of atlas.rooms) {
    const [x, y, z] = room.plan.at!;
    knots.set(id, { x: mid - x * 2.29, y: 503 - y * 1.29 + z * 0.85, color: wool[room.region.id], on: !!seen[id] || id === r.id });
  }
  c.lineJoin = 'round';
  for (const { a, b } of atlas.doors.values()) {
    const p = knots.get(a), q = knots.get(b);
    if (!p || !q) continue;
    const on = p.on && q.on;
    const route = [p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2 + 13, q.x, q.y];
    if (on) stitch('rgba(32,14,43,.71)', 5, ...route);
    stitch(on ? '#f7cf80' : '#ccb6a6', on ? 2.6 : 1.4, ...route);
  }
  for (const { x, y, on, color } of knots.values()) {
    const k = on ? 12 : 7;
    const loop = [x - k, y, x, y - k, x + k, y, x, y + k, x - k, y];
    if (on) {
      stitch(color, 0, ...loop);
      stitch(ink, 2.6, ...loop);
      stitch(flax, 2, x - 6, y, x + 6, y);
      stitch(flax, 2, x, y - 6, x, y + 6);
    } else stitch('#ead2ac', 2, ...loop);
  }

  // Motifs large enough to read over the edge. Every colour comes
  // from a place they saw. Unvisited stretches keep the fine outlines.
  const roofs = (x: number, y: number, n: number, scale: number, color: string) => {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    for (let j = -n; j <= n; j++) {
      const u = j * 34, h = j ? 47 + 23 * Math.cos(j * 4.86) : 109;
      band(ink, u - 19, -h - 4, 38, h + 11);
      band(j % 3 ? '#efd39e' : color, u - 15, -h, 30, h);
      for (let v = -h + 6; v < -4; v += 15) for (const a of [-10, 3]) band(ink, u + a, v, 7, 10);
      const peak = j ? 24 : 44;
      stitch(ink, 0, u - 25, -h, u, -h - peak, u + 25, -h);
      stitch(color, 0, u - 17, -h, u, -h - peak + 7, u + 17, -h);
      if (!j) band(sun, u - 2, -h - peak - 17, 4, 23);
    }
    c.restore();
  };
  for (const [id, a] of knots) {
    if (!a.on) continue;
    const { x, y, color } = a;
    if (id === 'roll.outer' || id === 'reed.armfoot' || id === 'treadles.lamproom') {
      for (const [i, tone] of [ink, color, ink, color, ink, sun].entries()) disc(tone, x, y, [37, 34, 28, 19, 16, 9][i]);
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3;
        stitch(color, 4, x, y, x + 34 * Math.cos(a), y + 34 * Math.sin(a));
      }
    }
    if (id === 'moth.market') roofs(x, y, 2, 0.85, color);
    if (id === 'harness.nave') for (let i = -3; i <= 3; i++) {
      const u = x + i * 13;
      stitch(color, 6, u, y - 94, u, y + 28);
      disc(flax, u, y + 28, 5);
    }
    if (id === 'cards.index') for (let i = -2; i <= 2; i++) {
      c.save();
      c.translate(x, y);
      c.rotate(i * 0.35);
      band(ink, -17, -70, 34, 73);
      band(flax, -14, -67, 28, 65);
      for (let j = 0; j < 4; j++) band(color, -11, -62 + j * 13, 19, 7);
      c.restore();
    }
    if (id === 'drifts.field' || id === 'dye.madder' || id === 'creel.lowracks') {
      for (let j = -2; j <= 2; j++) {
        const u = x + 27 * j, h = 76 - 14 * Math.abs(j);
        band(ink, u - 14, y - h, 28, h);
        band(color, u - 11, y - h + 7, 22, h - 14);
        for (let a = 11; a < h - 10; a += 9) stitch(flax, 3, u - 10, y - a, u + 10, y - a + 6);
      }
    }
  }

  if (seen['selvage.town']) roofs(mid, 518, 4, 1.1, wool.selvage);

  // Small enough to hide behind a stitch. The people the player knows
  // stand at home or in one of their haunts the player has seen.
  const state = now(r.game), count = new Map<string, number>();
  for (const who of Object.keys(stays) as Who[]) {
    if (!state.met(who)) continue;
    const home = whereIs(state, who);
    const room = home && seen[home] ? home : haunts(who).find(id => seen[id]);
    if (!room) continue;
    const knot = knots.get(room);
    if (!knot) continue;
    const i = count.get(room) ?? 0;
    count.set(room, i + 1);
    const x = knot.x + (i % 2 ? -1 : 1) * (24 + Math.floor(i / 2) * 25);
    const y = knot.y + (room === 'selvage.town' ? 38 : 18);
    band(ink, x - 7, y - 29, 14, 29);
    band(i % 2 ? sun : '#e86a40', x - 6, y - 24, 12, 15);
    disc(ink, x, y - 31, 8);
    disc(flax, x, y - 30, 5);
    stitch(ink, 4, x - 6, y - 20, x - 12, y - 26);
  }

  // Two embroidered guards and the gilt teeth of the border.
  for (const s of [-1, 1]) {
    const at = (u: number) => mid + s * u;
    band(ink, at(704), 0, s * 64, height);
    for (const u of [705, 758]) band(sun, at(u), 0, s * 6, height);
    for (let y = 0; y < height; y += 48) {
      stitch(flax, 5, at(713), y, at(733), y + 23, at(755), y, at(733), y - 23, at(713), y);
      disc(sun, at(733), y, 6);
    }
    for (let j = 0; j < 32; j++) {
      const x = at(49 + j * 21);
      stitch('#b9654a', 0, x, 1024, x + s * 10, 988, x + s * 20, 1024);
      stitch(flax, 3, x, 1024, x + s * 10, 988, x + s * 20, 1024);
    }
  }
  // Cross grain, staggered by half a pick. Mipmaps take it away in the distance.
  for (let i = 0; i < height; i += 2) band('rgba(30,11,38,.22)', 0, i, width, 1);
  for (let i = 0; i < width; i += 4) {
    band('rgba(253,233,176,.22)', i, 0, 1, height);
    band('rgba(25,10,24,.12)', i + 1, 0, 1, height);
  }
  return cloth;
}

export function valley(r: Room) {
  if (blind) return;
  const rows = 36, columns = 58;
  const pos: number[] = [], uv: number[] = [], col: number[] = [], indices: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const f = T.MathUtils.clamp((j - 1) / (rows - 2), 0, 1), t = f ** 1.65;
    const fold = Math.sin(Math.PI * t);
    // At the lip the whole depth is in the foreground. The sheet
    // opens into the full width of the loom as it reaches the beam.
    const z = j === rows ? 62 : j ? 12 + t * 42 : 7.83, half = 14.4 + 56.6 * t * t;
    for (let i = 0; i <= columns; i++) {
      const u = i / columns, dx = 1 - 2 * u;
      const x = 1 - 14 * t * t + dx * half;
      const ridge = Math.sin(25 * dx + 1.6 * t);
      const y = 0.035 - 26.9 * t + fold * (-3.6 + dx * dx * 8.8 + 0.32 * ridge) - (j === rows ? 1.1 : 0);
      // The hem lies flat on the beam at the bottom. Keep the long folds
      // uphill of that seat so no timber comes up through the valley.
      const curl = fold * t * (1.77 * Math.cos(dx * 17) + 0.8 * Math.sin(dx * 28));
      pos.push(...r.p(x, y + curl, z).toArray());
      uv.push(u, j === rows ? 1 : j ? 0.278 + 0.677 * t ** 0.6 : 0);
      const v = 1.06 + 0.24 * Math.cos(dx * 25 + 1.6 * t) + dx * dx * 0.12;
      col.push(v, v * 0.95, v * 0.89);
      if (i && j) {
        const a = j * (columns + 1) + i;
        indices.push(a, a - columns - 1, a - 1, a - columns - 1, a - columns - 2, a - 1);
      }
    }
  }
  const geo = new T.BufferGeometry(), texture = new T.CanvasTexture(weave(r));
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = worldMaterial(texture, { double: true }), cloth = new T.Mesh(geo, mat);
  r.m.group.add(cloth);
  // The last tension comes up the hanging valley to the hand. Let it
  // die there, so the cloth is quite still while the choice is open.
  const colour = geo.getAttribute('color');
  let pull = -1;
  r.every((dt) => {
    if (r.game.world?.here?.id !== r.id) return;
    if (!r.game.director?.on && pull < 0) return;
    if (pull > 2.1) {
      if (!r.game.director?.on) pull = -1;
      return;
    }
    pull = Math.max(0, pull) + dt;
    for (let j = 0; j <= rows; j++) {
      const f = j / rows, wave = pull > 2.1 ? 0 : Math.exp(-(((1 - f) * 1.56 - pull) ** 2) * 38);
      for (let i = 0; i <= columns; i++) {
        const p = j * (columns + 1) + i, k = wave * (0.21 + 0.65 * Math.exp(-((i / columns - 0.5) ** 2) * 66));
        colour.setXYZ(p, col[3 * p] * (1 + k), col[3 * p + 1] * (1 + 0.56 * k), col[3 * p + 2] * (1 + 0.2 * k));
      }
    }
    colour.needsUpdate = true;
  });
  r.off(() => {
    cloth.removeFromParent();
    geo.dispose();
    mat.dispose();
    texture.dispose();
  });

  // A hand on the camera always wins, even when they are standing still.
  const lip = r.p(0, 0, 12);
  let away = true, hand = false;
  r.onEnter(() => { away = false; });
  r.onLeave(() => { away = true; });
  r.every((dt) => {
    if (away) return;
    const { player, rigging, input, director, ui } = r.game;
    const d = lip.z - player.pos.z;
    if (d > 5 || d < -0.4 || Math.cos(rigging.yaw) < 0.52) {
      hand = false;
      return;
    }
    if (input.look.x || input.look.y) hand = true;
    if (!hand && !director?.on && !ui.talking && player.grounded) {
      const blend = T.MathUtils.smoothstep(5 - d, 0, 3.3);
      rigging.pitch += (1.03 - rigging.pitch) * (1 - Math.exp(-dt * 4.8 * blend));
    }
  });
}
