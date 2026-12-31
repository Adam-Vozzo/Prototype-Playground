import * as THREE from 'three';
import { Rng } from '../../core/rng';
import { shared } from '../../paint/materials';
import { LANTERNS, NEON, PARTS, part } from './inner-neon';
import { STORIES } from './inner-stories';
import { FIGURES, GOTHIC, LATIN, MINCHO, MURALS, POSTERS, ROOMS, type C, type Picture } from './inner-pictures';

/**
 * Shop signs, tenants' boards and hoardings, painted once into one sheet. Every name is made up.
 * v runs up, u runs left to right as you read it: put u0 on the viewer's left or it comes out mirrored.
 */
const W = 2048, H = 2736;
export type Uv = [number, number, number, number];
/** One sign: where it is on the sheet, its shape (w / h), the colour its light throws around, and which family it belongs to; vivid: a colour that carries down a street. */
export interface SignArt { uv: Uv; ratio: number; light: [number, number, number]; warm: boolean; neon: boolean; vivid: boolean }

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
  ['喫茶みなと', 'cream'], ['カラオケ', 'nPink'], ['サウナ', 'nRed'], ['純喫茶ルナ', 'nAmber', 'm'], ['焼鳥', 'red'], ['質屋', 'yellow'], ['ホテル月', 'nAqua', 'm'], ['麻雀', 'green'],
  ['酒場', 'cream', 'm'], ['くすり', 'mint'], ['歯科', 'milk'], ['英会話', 'blue'], ['美容室', 'nPink', 'm'], ['ビデオ', 'yellow'], ['古本', 'cream', 'm'], ['銭湯', 'nBlue', 'm'],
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

export interface CitySigns { tall: SignArt[]; wide: SignArt[]; square: SignArt[]; poster: SignArt[]; /** Stencilled numbers 1–12, then A–F: only the paint, the wall shows through. */ number: SignArt[];
  /** Neon for roofs, 340 × 200, and boards for the electronics street. */ roof: SignArt[]; part: SignArt[]; lantern: SignArt[]; /** One window left on, and who is in it. */ story: SignArt[];
  /** Painted on walls, the wall showing through: eight 128 × 200 (0 and 3 are ivy), then a whale and 安全第一, 400 × 192. */ mural: SignArt[]; /** Lit rooms behind one big window. */ room: SignArt[]; /** Small figures, cut out. */ figure: Record<keyof typeof FIGURES, SignArt> }
let made: CitySigns | null = null;

/** The sheet, painted on first use. Dropped with the materials when the game is left. */
export function citySigns(): CitySigns {
  if (made && shared.tCity.value) return made;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!, PAD = 3;
  c.fillStyle = '#33263a'; c.fillRect(0, 0, W, H);
  const art = (x: number, y: number, w: number, h: number, st: { light: [number, number, number]; warm: boolean; neon?: boolean }): SignArt => ({ uv: [(x + PAD) / W, 1 - (y + h - PAD) / H, (x + w - PAD) / W, 1 - (y + PAD) / H], ratio: (w - 2 * PAD) / (h - 2 * PAD), light: st.light, warm: st.warm, neon: !!st.neon, vivid: Math.min(...st.light) < 0.32 });
  const cell = (x: number, y: number, w: number, h: number, draw: () => void): void => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); draw(); c.restore(); };
  const out: CitySigns = { tall: [], wide: [], square: [], poster: [], number: [], roof: [], part: [], lantern: [], story: [], mural: [], room: [], figure: {} as CitySigns['figure'] };
  const picture = (p: Picture, x: number, y: number): SignArt => { cell(x, y, p.w, p.h, () => { c.translate(x, y); p.draw(c); }); return art(x, y, p.w, p.h, { light: p.light, warm: true }); };
  POSTERS.forEach((p, i) => { // ten large at the top of the sheet, the rest under the shop signs
    const big = i < 10, w = big ? 408 : 340, h = big ? 196 : 163, x = big ? (i % 5) * 408 : ((i - 10) % 6) * 340, y = big ? Math.floor(i / 5) * 196 : 1024 + Math.floor((i - 10) / 6) * 163;
    cell(x, y, w, h, () => { c.translate(x, y); c.scale(w / 400, h / 192); p.draw(c); }); out.poster.push(art(x, y, w, h, p)); });
  ROOMS.forEach((p, i) => out.room.push(picture(p, i * 256, 1513)));
  TALL.forEach(([t, k, m], i) => { const x = i * 64, y = 392; cell(x, y, 64, 256, () => tall(c, t, S[k]!, m, x, y, 64, 256)); out.tall.push(art(x, y, 64, 256, S[k]!)); });
  WIDE.forEach(([t, k, m], i) => { const x = (i % 8) * 256, y = 648 + Math.floor(i / 8) * 64; cell(x, y, 256, 64, () => wide(c, t, S[k]!, m, x, y, 256, 64)); out.wide.push(art(x, y, 256, 64, S[k]!)); });
  SQUARE.forEach(([t, k, m], i) => { const x = i * 128, y = 840; cell(x, y, 128, 128, () => square(c, t, S[k]!, m, x, y, 128)); out.square.push(art(x, y, 128, 128, S[k]!)); });
  NEON.forEach((p, i) => { const x = (i % 6) * 340, y = 2048 + Math.floor(i / 6) * 200; c.clearRect(x, y, 340, 200); out.roof.push(picture(p, x, y)); });
  STORIES.forEach((p, i) => out.story.push(picture(p, i * 256, 2560)));
  PARTS.forEach((p, i) => { const x = i * 256, y = 2448; cell(x, y, 256, 64, () => { c.translate(x, y); part(c, p); }); out.part.push(art(x, y, 256, 64, { light: p[3], warm: p[3][0] > 0.6 })); });
  // A little hand: thin washes and dry strokes over everything, so no panel is one flat colour.
  const r = new Rng(41);
  for (let i = 0; i < 1500; i++) { c.fillStyle = r.chance(0.5) ? 'rgba(255,240,210,.035)' : 'rgba(60,30,90,.045)'; c.beginPath(); c.ellipse(r.next() * W, (i % 2 ? 1024 : 0) + r.next() * (i % 2 ? 650 : 960), r.range(8, 60), r.range(4, 26), r.next() * 3, 0, 7); c.fill(); }
  c.clearRect(0, 968, W, 56); c.clearRect(0, 1683, W, 365);
  MURALS.forEach((p, i) => out.mural.push(picture(p, i < 8 ? i * 128 : 1030 + (i - 8) * 406, 1683)));
  LANTERNS.forEach((p, i) => out.lantern.push(picture(p, 1848 + i * 98, 1683)));
  let x0 = 0; for (const [k, p] of Object.entries(FIGURES) as [keyof typeof FIGURES, Picture][]) { out.figure[k] = picture(p, x0, 1884); x0 += p.w + 6; }
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'A', 'B', 'C', 'D', 'E', 'F'].forEach((t, i) => { const x = i * 56; c.font = `900 ${t.length > 1 ? 44 : 54}px ${LATIN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#efe6d2'; c.fillText(t, x + 28, 998); out.number.push(art(x, 968, 56, 56, { light: [0.9, 0.85, 0.75], warm: true })); });
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  shared.tCity.value = tex; made = out;
  return out;
}
/** For looking at the sheet itself. */
export const signSheet = (): HTMLCanvasElement => { citySigns(); return (shared.tCity.value as THREE.CanvasTexture).image as HTMLCanvasElement; };
