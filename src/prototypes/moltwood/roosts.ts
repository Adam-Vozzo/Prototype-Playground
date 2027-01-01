import { Atlas, Brush, ink, paint, sheet } from './ink.ts';
import type { Sheet } from './ink.ts';
import { cell, HEIGHT, relics, TAU, WIDTH, wet } from './world.ts';
import type { Habitat, Roost } from './world.ts';
import type { Game } from './game.ts';
import { drawCometMap } from './comet-art.ts';
import { tideMap } from './tide-art.ts';
import { lampMap } from './lantern-art.ts';
import { school } from './comet.ts';
import { offered, forms } from './wild.ts';

const dark = '#593341', bark = '#905041', wood = '#cc7853', gold = '#f6ac46', light = '#fff4b8';
const steel = '#454262', rock = '#727288', stone = '#aaa198', chalk = '#edcd9d';
const jade = '#236457', green = '#4cad68', lime = '#b6d852', blue = '#6de4df';
const cherry = '#e75445', rust = '#9a3747';
const round = Math.round;

function plinth(b: Brush, w: number, z: number) {
  const joints = [-w, -Math.floor(w * .52), 0, Math.floor(w * .52), w];
  for (let i = 0; i < 4; i++) {
    const x = joints[i], width = joints[i + 1] - x;
    const y = z + i % 2;
    b.box(steel, x, y - 8, width, 9);
    b.box(rock, x + 1, y - 7, width - 1, 7);
    b.box(stone, x + 1, y - 8, width - 1, 4);
    b.line(chalk, x + 1, y - 8, x + width - 3, y - 8);
    b.stroke(steel, 1, x + 4, y - 7, x + 7, y - 4, x + 6, y - 1);
    b.line('#63566b', x + 8, y - 2, x + 11, y - 2);
    b.dot(light, x + 2, y - 7);
    if (i % 2) {
      b.box(jade, x - 4, y - 7, 8, 3);
      b.box(green, x - 6, y - 8, 7, 3);
      b.box(lime, x - 4, y - 8, 4, 1);
      b.line(green, x, y - 5, x - 1, y - 2);
    }
  }
}
function post(b: Brush, x: number, y: number, h: number) {
  b.box(dark, x - 4, y - h, 9, h);
  b.box(bark, x - 3, y - h + 1, 6, h - 2);
  b.line(wood, x - 2, y - h + 2, x - 2, y - 2);
  b.line('#aa5a42', x + 1, y - 11, x + 1, y - 4);
  for (const base of [y - 5, y - h + 5]) {
    b.box(dark, x - 5, base, 11, 5);
    b.box(gold, x - 4, base, 9, 2);
    b.box('#9c5537', x - 3, base + 2, 7, 2);
    b.line(light, x - 3, base, x - 1, base);
    b.dot(ink, x + 2, base + 1);
  }
}
function leaves(b: Brush, x: number, y: number, direction: number) {
  b.stroke(jade, 2, x, y, x - direction, y + 4, x + direction * 3, y + 11);
  for (let i = 0; i < 4; i++) {
    const dx = x + i * direction - 1;
    const yy = y + i * 3;
    const side = i % 2 ? 1 : -1;
    b.poly(jade, dx, yy + 1, dx + side * 5, yy - 1, dx + side * 4, yy + 4, dx + side, yy + 3);
    b.stroke(green, 2, dx + side, yy + 1, dx + side * 4, yy);
    b.dot(lime, dx + side * 4, yy - 1);
  }
}
function bell(b: Brush, pose: number, awake: boolean) {
  plinth(b, 32, 0);
  for (const d of [-1, 1]) {
    post(b, d * 23, -7, 44);
    b.line(dark, d * 22, -30, d * 11, -45, 5);
    b.line(wood, d * 21, -31, d * 11, -46, 2);
    b.line('#d9b267', d * 30, -48, d * 30, -27, 1);
    b.oval('#b54742', d * 30, -36, 4, 6);
    b.oval(awake ? '#ff9a47' : '#e85d47', d * 30 - 1, -37, 3, 4);
    b.line('#ffd769', d * 32, -40, d * 28, -40);
    b.line('#ffd769', d * 32, -31, d * 28, -31);
    b.line('#ffd57b', d * 30, -30, d * 30 + pose, -25, 2);
    b.line(light, d * 31, -38, d * 31, -36);
  }
  b.box(dark, -33, -50, 67, 7);
  b.box(wood, -30, -48, 61, 2);
  b.poly(ink, -37, -49, -27, -55, -19, -65, 18, -65, 27, -55, 37, -49);
  b.poly(jade, -34, -50, -18, -64, 18, -64, 34, -50);
  for (let x = -17; x <= 17; x += 5) {
    const end = x * 1.68;
    b.line('#39816a', x, -62, end, -51, 3);
    b.line('#66bb7c', x - 1, -63, end - 1, -51);
    b.line('#173f48', x + 2, -60, end + 2, -49);
  }
  b.stroke('#8dd975', 2, -30, -52, -18, -64, 18, -64, 28, -56);
  b.box(dark, -23, -68, 47, 5);
  b.box(gold, -21, -68, 43, 2);
  b.line(light, -20, -68, 2, -68);
  leaves(b, -29, -56, 1);
  leaves(b, 26, -52, -1);
  b.oval(dark, 0, -44, 6, 4);
  b.oval(gold, 0, -44, 4, 3);
  b.line(ink, 0, -43, pose, -33, 4);
  b.line(gold, 0, -43, pose, -33, 2);
  b.line(dark, pose, -29, pose * 3, -14, 3);
  b.oval('#d97f3e', pose * 3, -13, 3);
  b.oval(awake ? light : gold, pose * 3 - 1, -14, 2);
  b.poly('#824038', -14 + pose, -19, -10 + pose, -27, -8 + pose, -36, pose, -41,
    8 + pose, -36, 10 + pose, -27, 14 + pose, -19);
  b.oval('#bd693f', pose, -34, 8, 6);
  b.poly('#d78735', -12 + pose, -21, -7 + pose, -37, 6 + pose, -37, 9 + pose, -21);
  b.poly(awake ? '#ffed68' : '#efb343', -10 + pose, -22, -6 + pose, -35, 2 + pose, -38, 3 + pose, -21);
  b.line(light, pose - 5, -34, pose - 7, -25, 2);
  b.box('#964431', -14 + pose, -23, 29, 4);
  b.line(awake ? WHITE : gold, -13 + pose, -22, 13 + pose, -22, 2);
  b.line(light, -12 + pose, -22, pose, -22);
  b.line('#a15c3e', pose - 7, -34, pose + 8, -34);
  b.dot(light, pose + 4, -31);
}
const WHITE = '#fff8de';

function weir(b: Brush, frame: number, awake: boolean) {
  b.box('#3c3853', -34, -6, 69, 8);
  b.box(bark, -33, -5, 67, 5);
  b.line(wood, -33, -5, 33, -5);
  for (const x of [-28, 25]) post(b, x, -3, x < 0 ? 44 : 28);
  b.box(dark, -37, -49, 42, 10);
  b.box('#a76946', -36, -47, 39, 5);
  b.box('#287c96', -36, -51, 36, 6);
  b.line('#76e8ea', -36, -51, 1, -51, 2);
  b.line('#fff8d9', -30 + frame, -50, -20 + frame, -50);
  b.box('#2ba5b7', -11, -45, 10, 41);
  b.box('#7df7e7', -9, -47, 4, 42);
  for (let i = 0; i < 8; i++) b.box(WHITE, -9 + i % 3 * 2, -46 + (i * 5 + frame) % 42, 2, 3);
  const x = 3, y = -24;
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 + frame * TAU / 64;
    const dx = Math.cos(a), dy = Math.sin(a);
    const n = a + TAU / 8;
    const x1 = x + dx * 20, y1 = y + dy * 20, x2 = x + Math.cos(n) * 20, y2 = y + Math.sin(n) * 20;
    b.line(ink, x, y, x1, y1, 5);
    b.line(wood, x - 1, y - 1, x1, y1, 2);
    b.line(dark, x1, y1, x2, y2, 6);
    b.line('#be7546', x1, y1 - 1, x2, y2 - 1, 3);
    b.line('#f8b967', x1 - 1, y1 - 2, x2, y2 - 2);
    b.line(dark, x1 + dy * 3, y1 - dx * 3, x1 - dy * 3, y1 + dx * 3, 4);
    b.line(bark, x1 + dy * 3, y1 - dx * 3 - 1, x1 - dy * 3, y1 + dx * 3 - 1, 2);
    b.dot(gold, x1 - 1, y1 - 1);
  }
  b.oval(ink, x, y, 7);
  b.oval('#c27040', x, y, 6);
  b.oval(gold, x - 1, y - 1, 5);
  b.oval(awake ? blue : '#744f53', x, y, 3);
  b.dot(WHITE, x - 1, y - 1);
  leaves(b, -28, -46, 1);
  leaves(b, 28, -22, -1);
  for (let i = 0; i < 11; i++) {
    b.box(i % 2 ? '#ebfff9' : blue, -30 + i * 6, (i + frame) % 4, 5, 1);
  }
}
function kiln(b: Brush, pose: number, awake: boolean) {
  plinth(b, 32, 1);
  b.box('#753746', 9, -54, 15, 28);
  b.box('#be6243', 11, -54, 10, 20);
  b.box('#7e3740', 7, -57, 19, 7);
  b.box('#ea9350', 8, -56, 16, 3);
  b.oval('#7f3d48', 0, -23, 27, 23);
  b.oval('#aa5042', -1, -24, 25, 21);
  b.oval('#cd663e', -4, -25, 21, 19);
  b.oval('#e68543', -6, -29, 17, 14);
  b.box('#934142', -26, -23, 53, 15);
  b.box('#c26242', -24, -23, 42, 14);
  for (let i = 0; i < 6; i++) {
    const y = -38 + i * 5;
    const w = Math.min(25, 18 + i * 3);
    b.line('#994740', -w, y, w, y);
    for (let x = -w + (i % 2 ? 8 : 3); x < w - 3; x += 10) {
      b.line('#994740', x, y, x, y + 4);
      b.line('#e98a48', x + 1, y + 1, x + 6, y + 1);
    }
  }
  b.oval('#743044', 0, -16, 15, 15);
  b.box('#743044', -15, -16, 31, 8);
  b.oval('#311d35', 0, -16, 11);
  b.box('#311d35', -11, -16, 23, 8);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + i * Math.PI / 6;
    b.oval('#ee9d54', Math.cos(a) * 14, -15 + Math.sin(a) * 14, 3, 3);
    b.oval('#ffc568', Math.cos(a) * 14 - 1, -16 + Math.sin(a) * 14, 2, 2);
  }
  for (const x of [-7, -2, 4]) {
    const high = (awake ? 7 : 3) + Math.abs((pose + x) % 4);
    b.poly(cherry, x - 3, -8, x - 2, -11 - high, x + 1, -12, x + 3, -16 - high, x + 4, -8);
    b.poly(gold, x, -7, x + 2, -12 - high, x + 3, -7);
    b.line(light, x - 1, -8, x + 2, -9);
  }
  for (let x = -16; x < 9; x += 6) {
    b.line('#a55234', x, -43, x - 1, -35 + x % 6, 4);
    b.line('#ffb82e', x, -44, x - 1, -36 + x % 6, 2);
    b.dot('#ffed8d', x, -42);
  }
  leaves(b, -21, -35, -1);
  for (const d of [-1, 1]) {
    const x = d * 25;
    b.oval(dark, x, -7, 6, 6);
    b.oval('#da7946', x, -8, 5, 5);
    b.oval('#ffc956', x, -12, 5, 2);
    b.oval('#b85334', x, -12, 3, 1);
    b.line('#ffdf80', x - 3, -11, x - 3, -7);
  }
}
function loom(b: Brush, pose: number, awake: boolean) {
  plinth(b, 29, 1);
  for (const d of [-1, 1]) {
    b.stroke('#452d5b', 8, d * 21, -7, d * 26, -29, d * 25, -55);
    b.stroke('#8962a6', 4, d * 21 - 1, -9, d * 25 - 1, -26, d * 24 - 1, -53);
    b.line('#cc92d3', d * 21 - 1, -10, d * 25 - 1, -25);
    b.oval('#713c80', d * 25, -56, 10, 6);
    b.oval('#b55bba', d * 25 - 1, -58, 9, 5);
    b.oval('#ee97d5', d * 25 - 3, -60, 5, 2);
    b.dot(WHITE, d * 25 - 4, -60);
    b.line('#e7afe8', d * 25, -49, 0, -35);
    b.line('#a9bef4', d * 25, -20, 0, -35);
    b.line('#ffd2f0', d * 25, -39, 0, -23);
    b.line('#ffc4ff', d * 25, -31, 0, -46);
    b.line('#ddd2ff', d * 14, -48, d * 14, -25);
    for (let i = 0; i < 4; i++) {
      b.oval('#deb7ff', d * 25, -48 + i * 8, 3, 1);
      b.dot(WHITE, d * 24, -49 + i * 8);
    }
  }
  b.stroke('#dfdfef', 2, -25, -55, -8, -48, 8, -48, 24, -55);
  const y = -29 + pose;
  b.poly('#493677', -10, y - 5, 0, y - 18, 10, y - 5, 10, y + 4, 0, y + 14, -10, y + 4);
  b.oval(awake ? '#46d3cb' : '#a37ad9', 0, y, 9, 12);
  b.oval(awake ? '#a1ffcf' : '#dfacfa', -1, y - 2, 7, 10);
  for (let i = 0; i < 4; i++) {
    b.line(awake ? '#65b1be' : '#a777d3', -8, y - 3 + i * 3, 7, y - 8 + i * 3);
    b.line(awake ? '#c6fff7' : '#f5d0ff', -7, y - 6 + i * 3, 7, y - 1 + i * 3);
  }
  b.oval(WHITE, -3, y - 6, 2, 3);
  b.dot(WHITE, -5, y - 1);
  b.line('#cca0f2', 0, y + 12, 2, -9);
}
export function roostSprite(region: Habitat, frame: number, awake: boolean) {
  const b = new Brush(94, 92, 47, 82);
  const pose = [0, 1, 2, 1, 0, -1, -2, -1][frame];
  if (region === 0) bell(b, pose, awake);
  if (region === 1) weir(b, frame, awake);
  if (region === 2) kiln(b, frame, awake);
  if (region === 3) loom(b, pose, awake);
  b.outline(ink);
  return b.finish();
}
export function paintRoost(c: CanvasRenderingContext2D, atlas: Atlas, p: Roost, clock: number) {
  const frame = Math.floor(clock * (p.awake ? 9 : p.region === 0 ? 0 : 5)) % 8;
  const art = atlas.get('site' + p.region + frame + Number(p.awake), () => roostSprite(p.region, frame, p.awake));
  const r = relics[p.region];
  c.fillStyle = '#1b294b45';
  c.beginPath(); c.ellipse(p.x + 4, p.y - 10, 38, 10, 0, 0, TAU); c.fill();
  paint(c, art, p.x, p.y - 11, 1, 10);
  if (!p.awake) {
    const pulse = Math.sin(clock * 4) * .5 + .5;
    c.beginPath();
    c.ellipse(p.x, p.y, 23 + pulse * 2, 9 + pulse, 0, 0, TAU);
    c.lineWidth = 4; c.strokeStyle = '#5a3244'; c.stroke();
    c.lineWidth = 2; c.strokeStyle = '#ffdf64'; c.stroke();
    c.fillStyle = '#ffcc4140'; c.fill();
    c.fillStyle = light;
    for (let i = 0; i < 6; i++) {
      const a = clock * .78 + i * TAU / 6;
      const x = round(p.x + Math.cos(a) * 24), y = round(p.y + Math.sin(a) * 9);
      c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3);
    }
  }
  if (p.region === 2 || p.awake) {
    const mid = p.y - (p.region === 2 ? 31 : 41);
    const glow = c.createRadialGradient(p.x, mid, 0, p.x, mid, 28);
    glow.addColorStop(0, r.tint + 'c0'); glow.addColorStop(1, r.tint + '00');
    c.fillStyle = glow;
    c.fillRect(p.x - 28, mid - 28, 56, 56);
    for (let i = 0; i < 7; i++) {
      const q = (clock * .37 + i * .145) % 1;
      c.fillStyle = i % 2 ? r.tint : WHITE;
      c.fillRect(round(p.x + Math.sin(i * 31 + clock) * 20), round(mid - q * 42), 1 + i % 2, 2);
    }
  }
}
export function mapPicture(g: Game): Sheet {
  const scale = 5;
  const map = sheet(WIDTH / scale, HEIGHT / scale);
  const colors = g.tide ? ['#deb178','#88c09a','#e69574','#be9cbc'] : ['#9cce75', '#5cbf8d', '#edaf65', '#9c8cc4'];
  const shade = ['#539759', '#29856a', '#c0714b', '#7462a9'];
  const c = map.getContext('2d')!;
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const i = cell(x * scale, y * scale);
    const v = g.land.terrain[i];
    c.fillStyle = v < -17 ? '#3292bb' : v < 0 ? '#60d4d0' : v < 5 ? '#efda8e' : colors[g.land.zones[i]];
    c.fillRect(x, y, 1, 1);
  }
  for (const p of g.land.props) {
    if (p.type !== 'tree' && p.type !== 'fungus' || wet(g.land, p.x, p.y)) continue;
    const x = round(p.x / scale), y = round(p.y / scale);
    c.fillStyle = shade[p.biome];
    c.fillRect(x - 2, y - 1, 5, 3); c.fillRect(x - 1, y - 2, 3, 5);
  }
  if (g.tide&&!g.winter)tideMap(c,g.tide,scale);
  else if (g.lantern) {
    c.fillStyle='#21174d6b';c.fillRect(0,0,map.width,map.height);
    lampMap(c,g.lantern,scale,g.hero);
  } else if (!g.day && !g.boss) drawCometMap(c,g.comet,scale);
  for (const p of g.land.sites) {
    const pos = [p.x / scale, p.y / scale].map(round);
    if(offered(g,p)){
      c.beginPath();c.arc(pos[0],pos[1],15,0,TAU);
      c.strokeStyle=ink;c.lineWidth=6;c.stroke();
      c.strokeStyle=forms[school(p)].hue;c.lineWidth=3;c.stroke();
    }
    c.fillStyle = ink; c.beginPath(); c.arc(pos[0], pos[1], 11, 0, TAU); c.fill();
    c.fillStyle = p.awake ? '#a2e680' : light; c.beginPath(); c.arc(pos[0], pos[1], 9, 0, TAU); c.fill();
    c.fillStyle = ink; c.font = 'bold 13px monospace'; c.textAlign = 'center';
    c.fillText(String(p.region + 1), pos[0], pos[1] + 4);
  }
  if (g.flight) {
    const goal = g.flight.joined ? g.flight.home : g.flight.bird;
    const x = round(goal.x / scale), y = round(goal.y / scale);
    const r = g.flight.joined ? 12 : 6;
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    c.lineWidth = 4; c.strokeStyle = ink; c.stroke();
    c.lineWidth = 2; c.strokeStyle = '#bdfff0'; c.stroke();
    if (!g.flight.joined) {
      c.fillStyle = '#fffbee'; c.fill();
      c.fillStyle = ink; c.fillRect(x - 1, y - 2, 2, 4);
    }
  }
  const x = round(g.hero.x / scale), y = round(g.hero.y / scale);
  for (const [r, tone] of [[6, ink], [5, WHITE], [3, rust]] as const) {
    c.fillStyle = tone; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  return map;
}
