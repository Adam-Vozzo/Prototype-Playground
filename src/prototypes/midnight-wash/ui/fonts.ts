/** Four open typefaces cut down to the glyphs used here (scripts/midnight-wash/fonts.mjs; licences in fonts/OFL.txt). */
const FACES: [string, URL][] = [
  ['MW Brush', new URL('./fonts/reggae.woff2', import.meta.url)],
  ['MW Pencil', new URL('./fonts/klee.woff2', import.meta.url)],
  ['MW Ink', new URL('./fonts/boku.woff2', import.meta.url)],
  ['MW Dot', new URL('./fonts/dot.woff2', import.meta.url)],
];
/** Resolves when they're usable, or after three seconds without them: the game is still playable in the system font. */
export async function loadFonts(signal: AbortSignal): Promise<void> {
  const faces = FACES.map(([name, url]) => new FontFace(name, `url("${url.href}")`));
  for (const f of faces) document.fonts.add(f);
  signal.addEventListener('abort', () => { for (const f of faces) document.fonts.delete(f); });
  await Promise.race([Promise.allSettled(faces.map((f) => f.load())), new Promise((r) => setTimeout(r, 3000))]);
}
