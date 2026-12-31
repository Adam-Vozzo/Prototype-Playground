import * as THREE from 'three';
import { Rng } from '../../core/rng';
import { shared } from '../../paint/materials';

/**
 * Shop signs, tenants' boards and hoardings, painted once into one sheet. Every name is made up.
 * v runs up, u runs left to right as you read it: put u0 on the viewer's left or it comes out mirrored.
 */
const W = 2048, H = 1024;
export type Uv = [number, number, number, number];
/** One sign: where it is on the sheet, its shape (w / h), the colour its light throws around, and which family it belongs to. */
export interface SignArt { uv: Uv; ratio: number; light: [number, number, number]; warm: boolean; neon: boolean }

const GOTHIC = '"Hiragino Kaku Gothic StdN","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo","Noto Sans CJK JP","Noto Sans JP","IPAGothic",sans-serif';
const MINCHO = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP","IPAMincho","IPAGothic",serif';
const LATIN = '"Avenir Next Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif';

/** Ground, ink, light thrown, warm. */
type Style = { bg: string; ink: string; light: [number, number, number]; warm: boolean; neon?: boolean; edge?: string };
const S: Record<string, Style> = {
  cream: { bg: '#fff0cf', ink: '#8e2418', light: [1, 0.8, 0.5], warm: true, edge: '#b5402a' },
  milk: { bg: '#f6f4e4', ink: '#23366e', light: [0.95, 0.92, 0.8], warm: true, edge: '#3a5fa8' },
  yellow: { bg: '#ffd257', ink: '#5a1f16', light: [1, 0.7, 0.2], warm: true, edge: '#d8432a' },
  red: { bg: '#d8371f', ink: '#fff3d8', light: [1, 0.22, 0.1], warm: true, edge: '#ffd98a' },
  orange: { bg: '#f27d2c', ink: '#fff6e2', light: [1, 0.45, 0.14], warm: true, edge: '#fff0c4' },
  green: { bg: '#1d9b71', ink: '#f3fbe4', light: [0.2, 0.85, 0.55], warm: false, edge: '#d9f5c8' },
  mint: { bg: '#d9f7e2', ink: '#0f6b54', light: [0.6, 1, 0.8], warm: false, edge: '#2aa883' },
  blue: { bg: '#2b62c4', ink: '#f4f6ff', light: [0.25, 0.5, 1], warm: false, edge: '#bfe1ff' },
  violet: { bg: '#6a3f9e', ink: '#ffe9f4', light: [0.6, 0.35, 1], warm: false, edge: '#f0b9e0' },
  nPink: { bg: '#24142f', ink: '#ff5f9d', light: [1, 0.25, 0.5], warm: true, neon: true },
  nRed: { bg: '#2a1220', ink: '#ff5138', light: [1, 0.22, 0.14], warm: true, neon: true },
  nAqua: { bg: '#101f36', ink: '#4fe6e0', light: [0.2, 0.85, 0.9], warm: false, neon: true },
  nBlue: { bg: '#12183a', ink: '#6da0ff', light: [0.3, 0.5, 1], warm: false, neon: true },
  nGreen: { bg: '#0f2430', ink: '#7dfbb0', light: [0.3, 1, 0.55], warm: false, neon: true },
  nAmber: { bg: '#2a1a1c', ink: '#ffb53d', light: [1, 0.6, 0.2], warm: true, neon: true },
};

const TALL: [string, string, string?][] = [
  ['喫茶みなと', 'cream'], ['カラオケ', 'nPink'], ['サウナ', 'nRed'], ['純喫茶ルナ', 'nAmber', 'm'], ['焼鳥', 'red'], ['質', 'yellow'], ['ホテル月', 'nAqua', 'm'], ['麻雀', 'green'],
  ['酒', 'cream', 'm'], ['くすり', 'mint'], ['歯科', 'milk'], ['英会話', 'blue'], ['美容室', 'nPink', 'm'], ['ビデオ', 'yellow'], ['古本', 'cream', 'm'], ['銭湯', 'nBlue', 'm'],
  ['寿司', 'milk', 'm'], ['中華', 'red', 'm'], ['うどん', 'cream', 'm'], ['囲碁', 'mint', 'm'], ['花屋', 'green'], ['時計', 'milk'], ['メガネ', 'blue'], ['旅館', 'nAmber', 'm'],
  ['占い', 'violet', 'm'], ['写真', 'yellow'], ['スナック星', 'violet'], ['パブ小舟', 'nGreen'], ['ダンス', 'nRed'], ['そろばん', 'orange'], ['レコード', 'nBlue'], ['おでん', 'orange', 'm'],
];
const WIDE: [string, string, string?][] = [
  ['喫茶 みなと', 'cream'], ['鳥清 やきとり', 'red', 'm'], ['酒のかわせ', 'milk'], ['くすり 青葉堂', 'green'], ['本 夜明堂', 'cream', 'm'], ['質 まるや', 'yellow'], ['カラオケ ほし', 'nPink'], ['ラーメン 一番星', 'red'],
  ['純喫茶 ルナ', 'nAmber', 'm'], ['中古カメラ', 'yellow'], ['海猫ビル', 'milk'], ['第三みなとビル', 'mint'], ['松の湯', 'nBlue', 'm'], ['レコード 青猫', 'blue'], ['月極駐車場', 'blue'], ['定食 あさひ', 'orange'],
  ['DISCO NOVA', 'nAqua'], ['HOTEL SEASIDE', 'nPink'], ['COFFEE & JAZZ', 'nGreen'], ['VIDEO 24', 'orange'], ['空室あり', 'milk'], ['クリーニング', 'mint'], ['たばこ', 'red'], ['お好み焼 ふじ', 'cream', 'm'],
];
const SQUARE: [string, string, string?][] = [
  ['薬', 'mint'], ['酒', 'cream', 'm'], ['本', 'milk'], ['質', 'yellow'], ['湯', 'nBlue', 'm'], ['P', 'blue'], ['寿', 'red', 'm'], ['茶', 'green', 'm'],
  ['moon', 'violet'], ['fish', 'blue'], ['cat', 'orange'], ['cup', 'cream'], ['clock', 'milk'], ['star', 'nAmber'], ['note', 'nPink'], ['wave', 'nAqua'],
];

type C = CanvasRenderingContext2D;
/** Neon is a coloured halo with a pale tube down the middle; a lit box is plain paint on a bright ground. */
function tube(c: C, st: Style, px: number, draw: (how: 'stroke' | 'fill') => void): void {
  c.lineJoin = c.lineCap = 'round';
  if (!st.neon) { c.fillStyle = c.strokeStyle = st.ink; c.lineWidth = px * 0.035; draw('fill'); draw('stroke'); return; }
  c.strokeStyle = st.ink; c.shadowColor = st.ink; c.shadowBlur = px * 0.32; c.lineWidth = px * 0.11; draw('stroke'); draw('stroke');
  c.shadowBlur = 0; c.fillStyle = st.ink; draw('fill'); c.strokeStyle = 'rgba(255,248,238,0.85)'; c.lineWidth = px * 0.028; draw('stroke');
}
function ground(c: C, st: Style, x: number, y: number, w: number, h: number): void {
  const g = c.createLinearGradient(x, y, x + (w > h ? 0 : w), y + (w > h ? h : 0));
  c.fillStyle = st.bg; c.fillRect(x, y, w, h);
  if (!st.neon) { g.addColorStop(0, 'rgba(40,20,60,.3)'); g.addColorStop(0.3, 'rgba(255,255,240,.18)'); g.addColorStop(0.7, 'rgba(255,255,240,.12)'); g.addColorStop(1, 'rgba(40,20,60,.34)'); c.fillStyle = g; c.fillRect(x, y, w, h); }
  if (st.edge) { c.strokeStyle = st.edge; c.lineWidth = Math.min(w, h) * 0.055; const i = Math.min(w, h) * 0.075; c.strokeRect(x + i, y + i, w - 2 * i, h - 2 * i); }
}
const face = (m: string | undefined, px: number, text = ''): string => (m ? `700 ${px}px ${MINCHO}` : /^[\w &]+$/.test(text) ? `900 ${px}px ${LATIN}` : `900 ${px}px ${GOTHIC}`);

function tall(c: C, text: string, st: Style, m: string | undefined, x: number, y: number, w: number, h: number): void {
  ground(c, st, x, y, w, h);
  const n = text.length, step = Math.min((h * 0.88) / n, w * 1.25), px = Math.min(w * 0.7, step * 0.96), top = y + h / 2 - (step * (n - 1)) / 2;
  c.font = face(m, px); c.textAlign = 'center'; c.textBaseline = 'middle';
  tube(c, st, px, (how) => {
    [...text].forEach((ch, i) => {
      c.save(); c.translate(x + w / 2, top + step * i);
      if (ch === 'ー') { c.rotate(Math.PI / 2); c.scale(1, -1); } // a long-vowel bar stands up in vertical writing
      else if ('ッャュョァィゥェォ'.includes(ch)) c.translate(px * 0.1, -px * 0.1);
      if (how === 'fill') c.fillText(ch, 0, px * 0.03); else c.strokeText(ch, 0, px * 0.03);
      c.restore();
    });
  });
}
function wide(c: C, text: string, st: Style, m: string | undefined, x: number, y: number, w: number, h: number): void {
  ground(c, st, x, y, w, h);
  let px = h * 0.64; c.font = face(m, px, text); const room = w * 0.86, tw = c.measureText(text).width;
  if (tw > room) { px *= room / tw; c.font = face(m, px, text); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  tube(c, st, px, (how) => { if (how === 'fill') c.fillText(text, x + w / 2, y + h / 2 + px * 0.03); else c.strokeText(text, x + w / 2, y + h / 2 + px * 0.03); });
}
/** Little drawn emblems in a 100 × 100 box. */
const MARKS: Record<string, string> = {
  moon: 'M62 14A38 38 0 1 0 86 66A32 32 0 0 1 62 14Z', fish: 'M10 50Q36 18 66 46L88 28L84 50L88 72L66 54Q36 82 10 50Z',
  cat: 'M22 84Q12 60 22 42L18 14L40 28Q50 25 60 28L82 14L78 42Q88 60 78 84Z', cup: 'M16 38H70V62Q70 82 50 82H36Q16 82 16 62ZM70 44Q90 42 86 58Q82 68 70 64M32 28Q28 20 34 12M50 28Q46 20 52 12',
  clock: 'M50 12A38 38 0 1 0 50.1 12ZM50 26V52L68 62', star: 'M50 10L61 38L91 40L68 59L76 88L50 71L24 88L32 59L9 40L39 38Z', note: 'M36 74A12 10 0 1 1 36 73.9V22L78 14V64A12 10 0 1 1 78 63.9M36 36L78 28', wave: 'M8 62Q24 20 46 40Q34 44 40 56Q58 70 72 46Q82 34 92 44M10 80Q30 66 50 80T90 80',
};
const LINES = new Set(['clock', 'wave', 'cup', 'note']);
function square(c: C, text: string, st: Style, m: string | undefined, x: number, y: number, w: number): void {
  const mark = MARKS[text]; if (!mark) return tall(c, text, st, m, x, y, w, w);
  ground(c, st, x, y, w, w); c.save(); c.translate(x + w * 0.16, y + w * 0.16); c.scale(w * 0.0068, w * 0.0068);
  const p = new Path2D(mark);
  tube(c, st, 90, (how) => { if (how === 'fill') { if (!LINES.has(text)) c.fill(p); } else { if (LINES.has(text) && !st.neon) c.lineWidth = 8; c.stroke(p); } }); c.restore();
}

// ── Hoardings: a poster painted with a big brush. Each draws in a 400 × 192 box. ──
const say = (c: C, t: string, x: number, y: number, px: number, ink: string, font = GOTHIC, align: CanvasTextAlign = 'left', weight = 900): void => { c.font = `${weight} ${px}px ${font}`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = ink; c.fillText(t, x, y); };
const blob = (c: C, x: number, y: number, rx: number, ry: number, fill: string, turn = 0): void => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill(); };
const shape = (c: C, d: string, fill: string): void => { c.fillStyle = fill; c.fill(new Path2D(d)); };
const wash = (c: C, ...stops: string[]): void => { const g = c.createLinearGradient(0, 0, 0, 192); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(0, 0, 400, 192); };
const POSTERS: { draw(c: C): void; light: [number, number, number]; warm: boolean }[] = [
  { light: [1, 0.55, 0.4], warm: true, draw(c) { // an island holiday
    wash(c, '#2f6fb0', '#f59a7a', '#ffd98c'); blob(c, 300, 112, 44, 44, '#fff3c8'); c.fillStyle = '#1f6f8e'; c.fillRect(0, 126, 400, 66); c.fillStyle = '#ffe9b0'; for (let i = 0; i < 6; i++) c.fillRect(272 - i * 3, 132 + i * 9, 56 + i * 6, 4);
    shape(c, 'M352 192Q340 120 356 60L364 62Q352 120 368 192Z', '#3b2b4e'); for (const a of [-2.7, -2.1, -1.2, -0.5, 0.1, 2.9]) { c.save(); c.translate(360, 60); c.rotate(a); blob(c, 32, 0, 36, 8, '#25543f'); c.restore(); }
    shape(c, 'M30 60L92 48L74 26L84 24L122 42L146 37Q158 38 154 45L118 57L92 90L82 92L88 63L52 70L42 80L36 80Z', '#fff8ea'); say(c, '南国へ、', 24, 142, 44, '#fff8ea', MINCHO); say(c, 'あおぞら航空', 26, 174, 22, '#fff8ea'); } },
  { light: [1, 0.72, 0.25], warm: true, draw(c) { // beer
    wash(c, '#c93a22', '#e2572a'); shape(c, 'M250 26H342V176H250Z', '#ffbf3e'); shape(c, 'M342 56Q384 56 384 100T342 146V128Q364 126 364 100T342 74Z', '#fff2cf'); for (const [x, y, r] of [[256, 30, 20], [284, 22, 24], [316, 26, 22], [340, 34, 16]] as const) blob(c, x, y, r, r * 0.85, '#fffaf0');
    c.fillStyle = 'rgba(255,250,220,.55)'; c.fillRect(266, 62, 9, 100); say(c, 'みなと', 26, 78, 58, '#fff3d6', MINCHO); say(c, 'ビール', 26, 138, 58, '#fff3d6', MINCHO); say(c, '波止場の一杯。', 28, 172, 20, '#ffd98a'); } },
  { light: [0.6, 0.75, 1], warm: false, draw(c) { // soap and the moon
    wash(c, '#263f86', '#5d79c4', '#a9b8e8'); blob(c, 300, 92, 66, 66, '#fff6d8'); blob(c, 326, 78, 56, 60, '#6d86cc'); for (const [x, y, r] of [[210, 60, 18], [236, 128, 26], [190, 116, 10], [262, 40, 9], [360, 150, 16]] as const) { blob(c, x, y, r, r, 'rgba(255,255,255,.35)'); blob(c, x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.25, '#fff'); }
    say(c, '月の石鹸', 22, 84, 40, '#fff9e6', MINCHO); say(c, '今夜も、いい夢を。', 24, 118, 18, '#eef2ff'); say(c, 'LUNA', 24, 170, 34, '#fff9e6', LATIN); } },
  { light: [1, 0.8, 0.3], warm: true, draw(c) { // cameras
    wash(c, '#ffd34d', '#ffbe3a'); shape(c, 'M212 62H258L270 42H330L342 62H384V158H212Z', '#2c3352'); blob(c, 300, 112, 42, 42, '#e9e4d2'); blob(c, 300, 112, 34, 34, '#1b2140'); blob(c, 300, 112, 20, 20, '#4b6fc0'); blob(c, 290, 100, 8, 8, '#eaf4ff'); c.fillStyle = '#d8432a'; c.fillRect(224, 50, 20, 12);
    say(c, '海猫', 20, 80, 62, '#c22f1c'); say(c, 'カメラ', 22, 132, 48, '#2c3352'); say(c, '駅前本店', 24, 168, 24, '#2c3352'); } },
  { light: [1, 0.6, 0.35], warm: true, draw(c) { // coffee at dawn
    wash(c, '#4a2f52', '#b25a4e', '#f6b56c'); blob(c, 296, 126, 70, 70, '#ffdf9a'); c.fillStyle = '#5a2c2c'; c.fillRect(0, 150, 400, 42); shape(c, 'M236 100H340V122Q338 156 306 160H270Q238 156 236 122Z', '#fff6e6'); shape(c, 'M340 108Q368 106 364 126T334 142V132Q352 128 350 118H340Z', '#fff6e6'); blob(c, 288, 101, 52, 7, '#4b2620');
    c.strokeStyle = 'rgba(255,250,235,.8)'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke(new Path2D('M270 84Q258 66 272 50T270 20M302 84Q290 66 304 50T302 26')); say(c, '夜明けの', 22, 74, 38, '#ffeecb', MINCHO); say(c, '珈琲', 22, 132, 56, '#ffeecb', MINCHO); say(c, 'とまり木焙煎所', 24, 180, 20, '#ffd9a0'); } },
  { light: [1, 0.35, 0.55], warm: true, draw(c) { // records
    wash(c, '#251c4e', '#8a2f78', '#ff7a6b'); blob(c, 292, 100, 78, 78, '#171331'); for (const r of [66, 54, 42]) { c.strokeStyle = 'rgba(255,170,190,.4)'; c.lineWidth = 3; c.beginPath(); c.arc(292, 100, r, -1.1, 0.4); c.stroke(); } blob(c, 292, 100, 26, 26, '#ffcf5c'); blob(c, 292, 100, 5, 5, '#171331');
    say(c, '夜を走る', 20, 84, 42, '#fff1e2', MINCHO); say(c, 'MIDNIGHT TAPES', 22, 116, 20, '#ffd2dc', LATIN); say(c, '青猫レコード', 22, 170, 26, '#ffcf5c'); } },
  { light: [0.4, 0.9, 1], warm: false, draw(c) { // lemonade
    wash(c, '#1c86b8', '#7fd6dc', '#eafbea'); shape(c, 'M284 22H316V48Q316 58 322 64Q340 78 340 100V176H260V100Q260 78 278 64Q284 58 284 48Z', '#bdf1f0'); shape(c, 'M266 104H334V170H266Z', '#5cc4dc'); blob(c, 300, 60, 11, 11, '#ffffff'); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(272, 96, 7, 66); for (const [x, y, r] of [[300, 150, 5], [318, 130, 6], [292, 124, 4], [312, 160, 4], [230, 60, 12], [366, 90, 14], [214, 130, 9]] as const) blob(c, x, y, r, r, 'rgba(255,255,255,.75)');
    say(c, 'ソーダ', 20, 92, 58, '#fdfff4'); say(c, 'しゅわっと、夏。', 22, 124, 20, '#0f4f78'); say(c, 'かもめ飲料', 22, 172, 26, '#0f4f78'); } },
  { light: [1, 0.5, 0.2], warm: true, draw(c) { // matches, with a cat
    wash(c, '#f08a2c', '#f6a53e'); blob(c, 296, 96, 80, 80, '#c4311e'); shape(c, 'M240 150Q226 104 246 84L240 40L274 62Q296 56 318 62L352 40L346 84Q366 104 352 150Q296 178 240 150Z', '#fff6e4'); shape(c, 'M246 52L250 76L268 66ZM346 52L342 76L324 66Z', '#f0897a'); blob(c, 272, 106, 8, 11, '#2b2140'); blob(c, 320, 106, 8, 11, '#2b2140'); blob(c, 296, 124, 7, 5, '#e0604a');
    c.strokeStyle = '#2b2140'; c.lineWidth = 3; c.stroke(new Path2D('M284 134Q290 142 296 132Q302 142 308 134M252 122L230 118M252 130L232 134M340 122L362 118M340 130L360 134')); say(c, 'ねこ印', 20, 88, 50, '#fff6e4'); say(c, 'マッチ', 20, 144, 50, '#7a1c14'); } },
  { light: [0.5, 1, 0.7], warm: false, draw(c) { // televisions
    wash(c, '#0f5a55', '#16877a'); shape(c, 'M226 44Q226 34 236 34H372Q382 34 382 44V146Q382 156 372 156H236Q226 156 226 146Z', '#f4ead2'); const bars = ['#f2efe2', '#f3cf4a', '#54c8c4', '#62b85a', '#d765a8', '#d9452f', '#3a56b8']; bars.forEach((b, i) => { c.fillStyle = b; c.fillRect(238 + i * 15, 46, 15.5, 98); }); for (const y of [62, 92]) blob(c, 362, y, 9, 9, '#4a4350'); c.strokeStyle = '#f4ead2'; c.lineWidth = 5; c.stroke(new Path2D('M304 34L276 6M304 34L336 8'));
    say(c, '夢の', 20, 70, 42, '#fbf6dc'); say(c, '二十九型', 20, 116, 42, '#ffd65c'); say(c, 'かもめ電器', 22, 168, 28, '#fbf6dc'); } },
  { light: [1, 0.85, 0.6], warm: true, draw(c) { // noodles
    wash(c, '#fff0d0', '#ffdca0'); shape(c, 'M212 92H384Q380 164 326 170H270Q216 164 212 92Z', '#b52a1c'); blob(c, 298, 92, 86, 17, '#f7e0b0'); blob(c, 298, 93, 76, 13, '#c97a34'); c.strokeStyle = '#ffe7a0'; c.lineWidth = 4; c.stroke(new Path2D('M250 92Q270 82 290 92T330 92M260 97Q280 88 300 97T344 95')); blob(c, 322, 88, 15, 8, '#fff8ec'); blob(c, 322, 88, 7, 4, '#ffab38'); c.strokeStyle = '#6d2a1c'; c.lineWidth = 6; c.stroke(new Path2D('M342 90L384 22M330 84L368 18'));
    c.strokeStyle = 'rgba(160,110,90,.5)'; c.lineWidth = 6; c.stroke(new Path2D('M262 72Q252 56 264 42T262 14M296 70Q286 54 298 40T296 16')); say(c, '一番星', 20, 84, 50, '#b52a1c', MINCHO); say(c, 'ラーメン', 20, 132, 40, '#3a2440'); say(c, '朝五時まで', 22, 170, 24, '#b52a1c'); } },
];

export interface CitySigns { tall: SignArt[]; wide: SignArt[]; square: SignArt[]; poster: SignArt[]; /** Stencilled numbers 1–12, then A–F: only the paint, the wall shows through. */ number: SignArt[] }
let made: CitySigns | null = null;

/** The sheet, painted on first use. Dropped with the materials when the game is left. */
export function citySigns(): CitySigns {
  if (made && shared.tCity.value) return made;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!, PAD = 3;
  c.fillStyle = '#33263a'; c.fillRect(0, 0, W, H);
  const art = (x: number, y: number, w: number, h: number, st: { light: [number, number, number]; warm: boolean; neon?: boolean }): SignArt => ({ uv: [(x + PAD) / W, 1 - (y + h - PAD) / H, (x + w - PAD) / W, 1 - (y + PAD) / H], ratio: (w - 2 * PAD) / (h - 2 * PAD), light: st.light, warm: st.warm, neon: !!st.neon });
  const cell = (x: number, y: number, w: number, h: number, draw: () => void): void => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); draw(); c.restore(); };
  const out: CitySigns = { tall: [], wide: [], square: [], poster: [], number: [] };
  POSTERS.forEach((p, i) => { const x = (i % 5) * 408, y = Math.floor(i / 5) * 196; cell(x, y, 408, 196, () => { c.translate(x, y); c.scale(408 / 400, 196 / 192); p.draw(c); }); out.poster.push(art(x, y, 408, 196, p)); });
  TALL.forEach(([t, k, m], i) => { const x = i * 64, y = 392; cell(x, y, 64, 256, () => tall(c, t, S[k]!, m, x, y, 64, 256)); out.tall.push(art(x, y, 64, 256, S[k]!)); });
  WIDE.forEach(([t, k, m], i) => { const x = (i % 8) * 256, y = 648 + Math.floor(i / 8) * 64; cell(x, y, 256, 64, () => wide(c, t, S[k]!, m, x, y, 256, 64)); out.wide.push(art(x, y, 256, 64, S[k]!)); });
  SQUARE.forEach(([t, k, m], i) => { const x = i * 128, y = 840; cell(x, y, 128, 128, () => square(c, t, S[k]!, m, x, y, 128)); out.square.push(art(x, y, 128, 128, S[k]!)); });
  // A little hand: thin washes and dry strokes over everything, so no panel is one flat colour.
  const r = new Rng(41);
  for (let i = 0; i < 900; i++) { c.fillStyle = r.chance(0.5) ? 'rgba(255,240,210,.035)' : 'rgba(60,30,90,.045)'; c.beginPath(); c.ellipse(r.next() * W, r.next() * 968, r.range(8, 60), r.range(4, 26), r.next() * 3, 0, 7); c.fill(); }
  c.clearRect(0, 968, W, 56);
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'A', 'B', 'C', 'D', 'E', 'F'].forEach((t, i) => { const x = i * 56; c.font = `900 ${t.length > 1 ? 44 : 54}px ${LATIN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#efe6d2'; c.fillText(t, x + 28, 998); out.number.push(art(x, 968, 56, 56, { light: [0.9, 0.85, 0.75], warm: true })); });
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  shared.tCity.value = tex; made = out;
  return out;
}
/** For looking at the sheet itself. */
export const signSheet = (): HTMLCanvasElement => { citySigns(); return (shared.tCity.value as THREE.CanvasTexture).image as HTMLCanvasElement; };
