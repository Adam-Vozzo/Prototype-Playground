/** A picture as plain numbers, its colours already thinned by how much paint there is. */
export interface Raw { width: number; height: number; data: Uint8Array }

/**
 * Plain numbers on purpose, and never a piece cut from an ImageBitmap: some graphics cards send the top of the whole picture for every piece, and the graphics land all over the car.
 * Slow for the size these are (about 50 ms), so it's done in unpack.worker.ts wherever there are workers.
 */
export async function unpack(url: string): Promise<Raw> {
  const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`graphics: ${r.status}`);
  const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), { width, height } = b, page = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width, height }) : new OffscreenCanvas(width, height);
  const c = page.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; c.drawImage(b, 0, 0); b.close(); const q = c.getImageData(0, 0, width, height).data;
  for (let i = 0; i < q.length; i += 4) { const a = q[i + 3]!; if (a < 255) { q[i] = (q[i]! * a + 127) / 255; q[i + 1] = (q[i + 1]! * a + 127) / 255; q[i + 2] = (q[i + 2]! * a + 127) / 255; } }
  return { width, height, data: new Uint8Array(q.buffer) };
}
