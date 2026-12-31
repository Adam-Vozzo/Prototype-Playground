import { GOTHIC, LATIN, MINCHO, type C, type Picture } from './inner-pictures';

/** Neon that stands on roofs: bent glass on a dark board, drawn as light. Each is 340 × 200 and comes once a leg at most. All made-up names. */
const INK = { pink: '#ff5a9c', red: '#ff4a30', aqua: '#46e8e4', blue: '#6a9cff', green: '#6dfba4', amber: '#ffb03a', cream: '#ffeec4', violet: '#b98bff' };
type Ink = keyof typeof INK;
const glass = (c: C, ink: Ink, w: number, draw: () => void): void => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK[ink]; c.shadowColor = INK[ink]; c.shadowBlur = w * 2.6; c.lineWidth = w; draw(); draw(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,250,240,.88)'; c.lineWidth = w * 0.3; draw(); };
const bend = (c: C, ink: Ink, d: string, w = 7): void => { const p = new Path2D(d); glass(c, ink, w, () => c.stroke(p)); };
const word = (c: C, t: string, x: number, y: number, px: number, ink: Ink, font = GOTHIC, w = px * 0.13, align: CanvasTextAlign = 'center'): void => { c.font = `900 ${px}px ${font}`; c.textAlign = align; c.textBaseline = 'middle'; glass(c, ink, w, () => c.strokeText(t, x, y)); c.fillStyle = INK[ink]; c.fillText(t, x, y); c.strokeStyle = 'rgba(255,250,240,.8)'; c.lineWidth = w * 0.28; c.strokeText(t, x, y); };
/** The board: its outline, painted a dark of its own, and a tube round the edge. */
const board = (c: C, d: string, paint: string, rim: Ink | null): void => { const p = new Path2D(d); c.fillStyle = paint; c.fill(p); c.clip(p); if (rim) glass(c, rim, 9, () => c.stroke(p)); }; // everything after stays on the board
const RECT = 'M8 8H332V192H8Z', ROUND = 'M44 8H296Q332 8 332 44V156Q332 192 296 192H44Q8 192 8 156V44Q8 8 44 8Z', ARCH = 'M8 192V96Q8 8 96 8H244Q332 8 332 96V192Z', SHIP = 'M8 60L60 8H280L332 60V140L280 192H60L8 140Z';
const L = { pink: [1, 0.24, 0.5], red: [1, 0.2, 0.1], aqua: [0.2, 0.9, 0.9], blue: [0.32, 0.52, 1], green: [0.3, 1, 0.55], amber: [1, 0.6, 0.18], violet: [0.62, 0.4, 1] } satisfies Record<string, [number, number, number]>;
const sign = (light: [number, number, number], draw: (c: C) => void): Picture => ({ w: 340, h: 200, light, draw });
export const NEON: Picture[] = [
  sign(L.amber, (c) => { board(c, ROUND, '#2a1626', 'red'); bend(c, 'amber', 'M36 66H92V160H36ZM92 84H108Q122 84 122 100V122Q122 138 108 138H92'); bend(c, 'cream', 'M30 62Q30 42 48 46Q54 30 70 40Q84 32 90 46Q104 50 96 66'); word(c, '生ビール', 224, 74, 43, 'amber'); word(c, 'ほろよい酒場', 224, 136, 28, 'red'); }),
  sign(L.pink, (c) => { board(c, RECT, '#1d1534', 'aqua'); bend(c, 'pink', 'M28 100Q72 48 122 92L154 64L146 100L154 136L122 108Q72 152 28 100ZM52 92V93M78 80Q90 100 78 120'); bend(c, 'aqua', 'M26 164Q46 150 66 164T106 164T146 164'); word(c, '魚竹', 242, 78, 70, 'aqua', MINCHO); word(c, '朝まで営業', 242, 144, 30, 'pink'); }),
  sign(L.violet, (c) => { board(c, ARCH, '#191838', 'violet'); bend(c, 'amber', 'M78 36A48 48 0 1 0 118 118A40 40 0 0 1 78 36Z'); bend(c, 'cream', 'M112 78L128 68L136 34L144 34L148 62L172 54L178 42L184 44L182 60L188 74L182 76L172 66L150 78L154 106L146 108L132 82L116 88Z', 4); word(c, '純喫茶', 254, 70, 32, 'cream', MINCHO); word(c, '夜間飛行', 216, 142, 54, 'pink', MINCHO); }),
  sign(L.aqua, (c) => { board(c, SHIP, '#132a3e', 'aqua'); bend(c, 'cream', 'M70 30Q86 30 84 50Q80 68 92 94Q108 132 90 164H50Q32 132 48 94Q60 68 56 50Q54 30 70 30Z'); bend(c, 'red', 'M56 58H84M54 68H86', 5); bend(c, 'aqua', 'M126 142A24 24 0 1 0 126.1 142M118 158V159M130 154V155M124 168V169', 6); word(c, 'BOWL', 214, 72, 54, 'red', LATIN); word(c, '星ヶ丘ボウル', 234, 132, 25, 'aqua'); }),
  sign(L.blue, (c) => { board(c, RECT, '#14173a', 'pink'); bend(c, 'blue', 'M24 50H148V146H24ZM56 90A14 14 0 1 0 56.1 90M116 90A14 14 0 1 0 116.1 90M44 146L52 124H120L128 146M40 66H132'); word(c, 'レコード', 240, 72, 40, 'pink'); word(c, '青猫堂', 240, 134, 46, 'blue', MINCHO); }),
  sign(L.red, (c) => { board(c, ROUND, '#30141e', 'amber'); bend(c, 'red', 'M76 40Q126 40 130 94Q132 116 118 128H34Q20 116 22 94Q26 40 76 40ZM76 40V24M40 128V148M76 128V152M112 128V148'); bend(c, 'amber', 'M76 56V112M50 64Q44 90 52 114M102 64Q108 90 100 114', 5); word(c, 'おでん', 234, 74, 52, 'amber'); word(c, 'ちょうちん横丁', 232, 140, 24, 'red'); }),
  sign(L.green, (c) => { board(c, ARCH, '#0f2a2c', 'green'); bend(c, 'green', 'M34 112L30 62Q44 60 54 74Q78 64 102 74Q112 60 126 62L122 112Q118 148 78 150Q38 148 34 112Z'); bend(c, 'cream', 'M60 100V108M96 100V108M72 122H84L78 128ZM44 90Q60 82 72 104M112 90Q96 82 84 104', 5); word(c, 'たぬき', 232, 74, 52, 'green'); word(c, '玉突き・卓球', 228, 142, 27, 'amber'); }),
  sign(L.pink, (c) => { board(c, SHIP, '#2a1236', 'pink'); bend(c, 'pink', 'M40 56L92 140Q100 150 120 146L128 134Q104 128 96 112L64 52Q52 44 40 56ZM40 56V150'); bend(c, 'amber', 'M130 44L136 60L152 62L140 72L144 88L130 80L116 88L120 72L108 62L124 60Z', 5); word(c, 'ダンスホール', 238, 72, 27, 'cream'); word(c, '月光', 238, 132, 66, 'pink', MINCHO); }),
  sign(L.aqua, (c) => { board(c, ROUND, '#112640', 'blue'); bend(c, 'red', 'M36 104Q52 70 96 84Q108 90 114 104Q108 120 96 126Q52 138 36 104ZM112 104L142 78Q138 104 142 132ZM58 98V99'); bend(c, 'aqua', 'M30 62Q36 52 30 42M50 56Q56 46 50 36M28 160Q48 148 68 160T108 160T148 160', 5); word(c, 'サウナ', 238, 72, 50, 'red'); word(c, '金魚湯', 238, 138, 50, 'aqua', MINCHO); }),
  sign(L.amber, (c) => { board(c, RECT, '#2c1c18', 'green'); bend(c, 'amber', 'M30 146H142M40 146L52 76H120L132 146M70 76V58H102V76M86 58V38'); bend(c, 'red', 'M66 100Q74 88 66 78M86 104Q94 90 86 80M106 100Q114 88 106 78', 5); word(c, '焼肉', 240, 74, 66, 'red'); word(c, '炭火の大吉', 236, 144, 28, 'amber'); }),
  sign(L.blue, (c) => { board(c, SHIP, '#121b40', 'aqua'); bend(c, 'aqua', 'M28 118Q60 84 104 92Q90 60 106 40Q124 70 126 94Q146 94 156 82Q152 118 120 124Q84 150 28 118Z'); bend(c, 'cream', 'M44 46A8 8 0 1 0 44.1 46M34 78Q24 58 34 40M58 78Q68 58 58 40', 5); word(c, 'ラジオ', 238, 72, 50, 'cream'); word(c, 'つばめ放送', 234, 138, 29, 'aqua'); }),
  sign(L.violet, (c) => { board(c, ARCH, '#231640', 'amber'); for (let i = 0; i < 5; i++) { c.save(); c.translate(82, 104); c.rotate(i * 1.2566); bend(c, 'violet', 'M0 -14Q-24 -30 0 -56Q24 -30 0 -14Z', 6); c.restore(); } bend(c, 'amber', 'M82 96A8 8 0 1 0 82.1 96', 6); word(c, '漢方くすり', 232, 72, 32, 'cream', MINCHO); word(c, '桔梗堂', 232, 136, 56, 'violet', MINCHO); }),
];

/** Boards for the electronics street, 256 × 64: ground, ink, light. */
export const PARTS: [string, string, string, [number, number, number]][] = [
  ['みなと無線', '#ffd23e', '#c2261c', [1, 0.72, 0.2]], ['ひばり電機', '#d8281c', '#fff3d0', [1, 0.2, 0.1]], ['真空管 こだま堂', '#1c58c8', '#fff7d8', [0.25, 0.5, 1]], ['ラジオの つくし', '#148a5c', '#fff3c0', [0.2, 0.9, 0.55]],
  ['電子部品', '#f26a1e', '#fff8e0', [1, 0.45, 0.12]], ['オーディオ 音の森', '#10b4bc', '#14234c', [0.2, 0.9, 0.95]], ['テレビ・電卓', '#ffd23e', '#1a3f9e', [1, 0.75, 0.2]], ['電線 百色屋', '#c62a72', '#fff0dc', [1, 0.25, 0.5]],
];
export function part(c: C, [t, bg, ink]: (typeof PARTS)[number]): void {
  c.fillStyle = bg; c.fillRect(0, 0, 256, 64); const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(30,10,60,.26)'); g.addColorStop(0.35, 'rgba(255,255,240,.16)'); g.addColorStop(1, 'rgba(30,10,60,.28)'); c.fillStyle = g; c.fillRect(0, 0, 256, 64);
  c.strokeStyle = ink; c.lineWidth = 4; c.strokeRect(7, 7, 242, 50); let px = 42; c.font = `900 ${px}px ${GOTHIC}`; const w = c.measureText(t).width; if (w > 216) { px *= 216 / w; c.font = `900 ${px}px ${GOTHIC}`; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = c.strokeStyle = ink; c.lineWidth = 1.5; c.fillText(t, 128, 34); c.strokeText(t, 128, 34);
}

/** 赤提灯: a tall red paper lantern with the shop's one word on it. 96 × 160, cut out. */
const lantern = (a: string, b: string): Picture => ({ w: 96, h: 160, light: [1, 0.24, 0.1], draw(c) {
  c.fillStyle = '#231a30'; c.fillRect(30, 4, 36, 12); c.fillRect(30, 144, 36, 12); const g = c.createRadialGradient(48, 84, 6, 48, 80, 74); g.addColorStop(0, '#ff8a4a'); g.addColorStop(0.5, '#f0431f'); g.addColorStop(1, '#b81d18'); c.fillStyle = g; c.fill(new Path2D('M34 14H62Q90 30 90 80Q90 130 62 146H34Q6 130 6 80Q6 30 34 14Z'));
  c.strokeStyle = 'rgba(120,14,20,.55)'; c.lineWidth = 1.6; for (let y = 26; y < 142; y += 11) { const k = Math.sqrt(Math.max(0, 1 - ((y - 80) / 78) ** 2)) * 42; c.beginPath(); c.moveTo(48 - k, y); c.quadraticCurveTo(48, y + 6, 48 + k, y); c.stroke(); }
  c.fillStyle = '#2a1420'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 50px ${MINCHO}`; if (b) { c.fillText(a, 48, 56); c.fillText(b, 48, 108); } else { c.font = `700 64px ${MINCHO}`; c.fillText(a, 48, 82); } } });
export const LANTERNS: Picture[] = [lantern('酒', ''), lantern('焼', '鳥')];
