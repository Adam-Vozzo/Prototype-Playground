import sans400 from '@fontsource/alegreya-sans/files/alegreya-sans-latin-400-normal.woff2?url';
import sans700 from '@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal.woff2?url';
import small from '@fontsource/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff2?url';
import fell from '@fontsource/im-fell-english/files/im-fell-english-latin-400-normal.woff2?url';
import fellItalic from '@fontsource/im-fell-english/files/im-fell-english-latin-400-italic.woff2?url';

const face = (family: string, url: string, weight = 400, style = 'normal') =>
  `@font-face{font-family:'${family}';src:url(${JSON.stringify(url)}) format('woff2');font-weight:${weight};font-style:${style};font-display:swap}`;

/** The game's own names for the faces, so nothing here collides with another prototype's. */
export const fontCss = [
  face('Loom Text', fell),
  face('Loom Text', fellItalic, 400, 'italic'),
  face('Loom Caps', small),
  face('Loom Plain', sans400),
  face('Loom Plain', sans700, 700),
].join('\n');
