import sans400 from '@fontsource/alegreya-sans/files/alegreya-sans-latin-400-normal.woff2?url';
import sans500 from '@fontsource/alegreya-sans/files/alegreya-sans-latin-500-normal.woff2?url';
import sans700 from '@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal.woff2?url';
import sc from '@fontsource/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff2?url';
import fellItalic from '@fontsource/im-fell-english/files/im-fell-english-latin-400-italic.woff2?url';
import fell from '@fontsource/im-fell-english/files/im-fell-english-latin-400-normal.woff2?url';

export const SC = "'Arcana SC'";
export const FELL = "'Arcana Fell'";

/** Register the letterpress faces for the life of the prototype and wait until canvases can use them. */
export async function loadFonts(signal: AbortSignal): Promise<void> {
  const faces = [
    new FontFace('Arcana SC', `url(${sc})`),
    new FontFace('Arcana Fell', `url(${fell})`),
    new FontFace('Arcana Fell', `url(${fellItalic})`, { style: 'italic' }),
    new FontFace('Arcana Sans', `url(${sans400})`, { weight: '400' }),
    new FontFace('Arcana Sans', `url(${sans500})`, { weight: '500' }),
    new FontFace('Arcana Sans', `url(${sans700})`, { weight: '700' }),
  ];
  for (const f of faces) document.fonts.add(f);
  signal.addEventListener('abort', () => faces.forEach((f) => document.fonts.delete(f)), { once: true });
  // A missing face falls back to Georgia; never hold the experience up for it.
  await Promise.race([
    Promise.allSettled(faces.map((f) => f.load())).then(() => Promise.allSettled(["20px 'Arcana SC'", "20px 'Arcana Fell'", "italic 20px 'Arcana Fell'"].map((f) => document.fonts.load(f)))),
    new Promise((r) => setTimeout(r, 4000)),
  ]);
}
