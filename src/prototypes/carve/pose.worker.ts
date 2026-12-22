import { PoseLandmarker } from '@mediapipe/tasks-vision';

/** Pose tracking off the main thread. Frames arrive as bitmaps and never leave this worker. */
export type PoseIn = { type: 'init'; loader: string; wasm: string; model: string } | { type: 'frame'; bitmap: ImageBitmap; t: number };
export interface Point { x: number; y: number; z: number; v: number }
export type PoseOut =
  | { type: 'progress'; loaded: number }
  | { type: 'ready' }
  | { type: 'error'; message: string }
  | { type: 'pose'; t: number; w: number; h: number; image: Point[] | null; world: Point[] | null };

const scope = self as unknown as { postMessage(m: PoseOut): void; onmessage: ((e: MessageEvent<PoseIn>) => void) | null };
let landmarker: PoseLandmarker | null = null;

async function init(m: Extract<PoseIn, { type: 'init' }>) {
  let loaded = 0;
  const get = async (url: string) => {
    const r = await fetch(url);
    if (!r.ok || !r.body) throw new Error(`${r.status}`);
    const parts: Uint8Array<ArrayBuffer>[] = [];
    const reader = r.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      loaded += value.length;
      scope.postMessage({ type: 'progress', loaded });
    }
    return new Blob(parts, { type: url.includes('.wasm') ? 'application/wasm' : 'application/octet-stream' });
  };
  const [wasm, model] = await Promise.all([get(m.wasm), get(m.model)]);
  const wasmUrl = URL.createObjectURL(wasm);
  landmarker = await PoseLandmarker.createFromOptions(
    { wasmLoaderPath: m.loader, wasmBinaryPath: wasmUrl },
    {
      baseOptions: { modelAssetBuffer: new Uint8Array(await model.arrayBuffer()), delegate: 'CPU' },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    },
  );
  URL.revokeObjectURL(wasmUrl);
  scope.postMessage({ type: 'ready' });
}

const pack = (a: { x: number; y: number; z: number; visibility?: number }[] | undefined): Point[] | null =>
  a?.length ? a.map((p) => ({ x: p.x, y: p.y, z: p.z, v: p.visibility ?? 1 })) : null;

scope.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'init') {
    init(m).catch((err: unknown) => scope.postMessage({ type: 'error', message: err instanceof Error ? err.message : String(err) }));
    return;
  }
  const { width: w, height: h } = m.bitmap;
  let image: Point[] | null = null;
  let world: Point[] | null = null;
  try {
    landmarker?.detectForVideo(m.bitmap, m.t, (r) => {
      image = pack(r.landmarks[0]);
      world = pack(r.worldLandmarks[0]);
    });
  } catch (err) {
    console.warn('Pose frame skipped', err);
  }
  m.bitmap.close();
  scope.postMessage({ type: 'pose', t: m.t, w, h, image, world });
};
