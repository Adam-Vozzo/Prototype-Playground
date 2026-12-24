/** The cards as they were printed in 1909: one scan each, named by card id and fetched only when its card is read. */
import { LinearMipmapLinearFilter, Texture } from 'three';

const URLS = import.meta.glob<string>('../cards/originals/*.webp', { eager: true, query: '?url', import: 'default' });

export async function loadOriginal(id: string, signal: AbortSignal): Promise<Texture> {
  const r = await fetch(URLS[`../cards/originals/${id}.webp`], { signal });
  if (!r.ok) throw new Error(`No scan of ${id} (${r.status})`);
  // Unpacked off the main thread, so that the card can go on moving. The shader reads it top down.
  const t = new Texture(await createImageBitmap(await r.blob()));
  t.flipY = false;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
