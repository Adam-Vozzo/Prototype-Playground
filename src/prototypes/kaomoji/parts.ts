// Building blocks for the kaomoji builder. A kaomoji is assembled as:
//
//   before · armL(out) · faceL · armL(in) · cheekL · eyeL · mouth · eyeR · cheekR · armR(in) · faceR · armR(out) · after
//
// "In" arms sit inside the face, like (ﾉ◕ヮ◕)ﾉ, where the left hand is in and
// the right is out.

export interface Pair {
  l: string;
  r: string;
}
export interface Arms extends Pair {
  inL?: boolean;
  inR?: boolean;
}
export interface Extra {
  before: string;
  after: string;
}

export type PartKey = 'face' | 'eyes' | 'cheeks' | 'mouth' | 'arms' | 'extra';

export interface Parts {
  face: number;
  eyes: number;
  cheeks: number;
  mouth: number;
  arms: number;
  extra: number;
  roomy: boolean;
}

const pairs = (list: string): Pair[] =>
  list.split('  ').map((p) => {
    const [l, r = l] = p.trim().split(' ');
    return { l, r };
  });

/** Brackets. Index 0 is "none" (just eyes and mouth). */
export const FACES: Pair[] = [
  { l: '', r: '' },
  ...pairs('( )  （ ）  ʕ ʔ  [ ]  { }  ༼ ༽  ꒰ ꒱  ૮ ა  〈 〉  | |  (( ))  ⸜( )⸝'),
];

export const EYES: Pair[] = pairs(
  '◕ ◕  ^ ^  ＾ ＾  • •  ´ `  ˘ ˘  ᵔ ᵔ  ≧ ≦  > <  ˃ ˂  ò ó  •̀ •́  ⇀ ↼  ¬ ¬  ￣ ￣  - -  T T  ╥ ╥  ಥ ಥ  ಠ ಠ  ◉ ◉  ⊙ ⊙  ° °  ・ ・  ✧ ✧  ☆ ☆  ♡ ♡  $ $  x x  × ×  o O  ꈍ ꈍ  ◔ ◔  ᗒ ᗕ  ≖ ≖  ⌒ ⌒  ⩾ ⩽  ` ´  ● ●  ◠ ◠  ᴗ ᴗ  u u  ˶ᵔ ᵔ˶',
);

export const MOUTHS: string[] = [
  '‿', '▽', 'ω', 'ᴥ', '◡', 'ᗜ', 'ᴗ', 'ヮ', '∀', 'д', 'Д', 'ε', 'з', '³', '‸', '_', '.', '﹏', '︿', '益', '皿', 'ロ', '□',
  'ㅅ', 'ㅂ', 'ᆺ', '꒳', '▿', '⌓', '△', 'o', '0', '3', 'ー', '~', '‿‿', '⤙', 'ᵕ', 'ﻌ', 'ڡ', 'ヘ', '︶', '∇', 'ᗣ', '⌣', 'ʖ', '',
];

export const CHEEKS: Pair[] = [
  { l: '', r: '' },
  ...pairs('* *  〃 〃  ˶ ˶  ๑ ๑  „ „  ｡ ｡  ⁄⁄ ⁄⁄  ꈍ ꈍ  # #'),
  { l: '', r: ';' },
  { l: '', r: '✿' },
  { l: '❀', r: '' },
];

export const ARMS: Arms[] = [
  { l: '', r: '' },
  { l: 'ヽ', r: 'ﾉ' },
  { l: '٩', r: '۶' },
  { l: '٩', r: 'و' },
  { l: 'ﾉ', r: 'ﾉ', inL: true },
  { l: '╯', r: '╯', inL: true },
  { l: 'っ', r: 'っ', inL: true },
  { l: 'づ', r: 'づ', inL: true },
  { l: 'つ', r: 'つ', inL: true },
  { l: '⊂', r: '⊃' },
  { l: 'ᕦ', r: 'ᕤ' },
  { l: 'ᕙ', r: 'ᕗ' },
  { l: 'ᕕ', r: 'ᕗ' },
  { l: 'ง', r: 'ง', inL: true },
  { l: '＼', r: '／' },
  { l: 'ლ', r: 'ლ' },
  { l: '┗', r: '┛' },
  { l: '┐', r: '┌' },
  { l: '╮', r: '╭' },
  { l: '¯\\_', r: '_/¯' },
  { l: '☞', r: '☞', inL: true },
  { l: 'd', r: 'b' },
  { l: '', r: 'v' },
  { l: '', r: 'ノ' },
  { l: '', r: 'ゞ' },
  { l: 'ฅ', r: 'ฅ' },
  { l: 'm', r: 'm' },
  { l: 'o', r: 'o' },
  { l: '~', r: '~' },
  { l: '凸', r: '凸' },
];

export const EXTRAS: Extra[] = [
  { before: '', after: '' },
  { before: '', after: ' ✧' },
  { before: '', after: '*:･ﾟ✧' },
  { before: '', after: ' ♡' },
  { before: '♡ ', after: ' ♡' },
  { before: '', after: '♪♬' },
  { before: '', after: '☆' },
  { before: '', after: '⌒☆' },
  { before: '', after: '︵ ┻━┻' },
  { before: '', after: ' zzZ' },
  { before: '', after: '!!' },
  { before: '', after: ' ?' },
  { before: '✿ ', after: ' ✿' },
  { before: '｡ﾟ･ ', after: ' ･ﾟ｡' },
  { before: '☆*:.｡.', after: '.｡.:*☆' },
  { before: '', after: '旦~~' },
  { before: '', after: '━☆ﾟ.*･｡ﾟ' },
  { before: '', after: '彡' },
  { before: '', after: '…' },
];

export const PART_LIST: Record<PartKey, { label: string; count: number }> = {
  face: { label: 'Face', count: FACES.length },
  eyes: { label: 'Eyes', count: EYES.length },
  mouth: { label: 'Mouth', count: MOUTHS.length },
  cheeks: { label: 'Cheeks', count: CHEEKS.length },
  arms: { label: 'Arms', count: ARMS.length },
  extra: { label: 'Extras', count: EXTRAS.length },
};

export const DEFAULT_PARTS: Parts = { face: 1, eyes: 0, cheeks: 0, mouth: 0, arms: 1, extra: 0, roomy: false };

const clampIdx = (n: unknown, len: number, fallback: number) =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < len ? n : fallback;

/** Repair parts loaded from storage (lists may have changed since they were saved). */
export function sanitizeParts(p: Partial<Parts> | null | undefined): Parts {
  const d = DEFAULT_PARTS;
  return {
    face: clampIdx(p?.face, FACES.length, d.face),
    eyes: clampIdx(p?.eyes, EYES.length, d.eyes),
    cheeks: clampIdx(p?.cheeks, CHEEKS.length, d.cheeks),
    mouth: clampIdx(p?.mouth, MOUTHS.length, d.mouth),
    arms: clampIdx(p?.arms, ARMS.length, d.arms),
    extra: clampIdx(p?.extra, EXTRAS.length, d.extra),
    roomy: !!p?.roomy,
  };
}

export function compose(p: Parts): string {
  const face = FACES[p.face];
  const eyes = EYES[p.eyes];
  const cheeks = CHEEKS[p.cheeks];
  const arms = ARMS[p.arms];
  const extra = EXTRAS[p.extra];
  const gap = p.roomy ? ' ' : '';
  const inner = [cheeks.l, eyes.l, MOUTHS[p.mouth], eyes.r, cheeks.r].filter(Boolean).join(gap);
  const left = arms.inL ? face.l + arms.l : arms.l + face.l;
  const right = arms.inR ? arms.r + face.r : face.r + arms.r;
  const pad = p.roomy && face.l ? ' ' : '';
  return extra.before + left + pad + inner + pad + right + extra.after;
}

/** What a chip shows for one option of a part, so it reads on its own. */
export function optionLabel(key: PartKey, i: number): string {
  switch (key) {
    case 'face': {
      const f = FACES[i];
      return f.l ? `${f.l} ${f.r}` : 'None';
    }
    case 'eyes':
      return `${EYES[i].l} ${EYES[i].r}`;
    case 'mouth':
      return MOUTHS[i] || 'None';
    case 'cheeks': {
      const c = CHEEKS[i];
      return c.l || c.r ? `${c.l || '·'} ${c.r || '·'}` : 'None';
    }
    case 'arms': {
      const a = ARMS[i];
      if (!a.l && !a.r) return 'None';
      const l = a.inL ? `(${a.l}` : `${a.l}(`;
      const r = a.inR ? `${a.r})` : `)${a.r}`;
      return `${l} ${r}`;
    }
    case 'extra': {
      const e = EXTRAS[i];
      return e.before || e.after ? `${e.before.trim()}…${e.after.trim()}` : 'None';
    }
  }
}

export function randomParts(rand: () => number = Math.random, roomy = false): Parts {
  const pick = (n: number) => Math.floor(rand() * n);
  const maybe = (chance: number, n: number) => (rand() < chance ? 1 + pick(n - 1) : 0);
  return {
    face: rand() < 0.9 ? 1 + pick(FACES.length - 1) : 0,
    eyes: pick(EYES.length),
    mouth: pick(MOUTHS.length - 1), // never "none" on a shuffle
    cheeks: maybe(0.35, CHEEKS.length),
    arms: maybe(0.65, ARMS.length),
    extra: maybe(0.35, EXTRAS.length),
    roomy,
  };
}
