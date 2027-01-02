import { lettering, paintSheet, WIDE, type Fit, type Layout } from './sheet';

/** Paints one sheet of graphics away from the game, for a rival who turns up while you're driving (cars/liveries.ts). Answers with its dots, thinned by how much paint is on them, or null if this browser can't. */
self.onmessage = async (e: MessageEvent<{ id: string; f: Fit; plan: Layout }>) => {
  let out: Uint8Array<ArrayBuffer> | null = null;
  try {
    await lettering(); const { id, f, plan } = e.data, C = new OffscreenCanvas(WIDE, plan.high); paintSheet(C, id, f, plan);
    const d = C.getContext('2d')!.getImageData(0, 0, WIDE, plan.high).data, p = out = new Uint8Array(d.buffer as ArrayBuffer); for (let i = 0; i < p.length; i += 4) { const a = p[i + 3]!; if (a === 255) continue; p[i] = (p[i]! * a) / 255; p[i + 1] = (p[i + 1]! * a) / 255; p[i + 2] = (p[i + 2]! * a) / 255; }
  } catch { out = null; }
  (self as unknown as Worker).postMessage(out, out ? [out.buffer] : []);
};
