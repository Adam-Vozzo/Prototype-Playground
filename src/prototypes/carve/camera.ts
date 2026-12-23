import loaderUrl from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url';
import wasmUrl from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url';
import modelUrl from './assets/pose.task?url';
import type { Point, PoseIn, PoseOut } from './pose.worker';

/** Download size of the tracker, so progress can be shown even when the server compresses it. */
const TOTAL = 11_153_641 + 5_777_746;

export class CameraError extends Error {
  constructor(readonly reason: 'denied' | 'missing' | 'busy' | 'unsupported' | 'tracker') {
    super(reason);
  }
}
export interface PoseFrame { image: Point[] | null; world: Point[] | null; w: number; h: number; t: number }
export interface Tracker { video: HTMLVideoElement; readonly fps: number; stop(): void }

/** Turn on the front camera. Frames go to a worker on this device and nowhere else. */
export async function openCamera(video: HTMLVideoElement): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError('unsupported');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
    });
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();
    return stream;
  } catch (e) {
    const name = (e as DOMException).name;
    throw new CameraError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'missing' : 'busy');
  }
}

export async function startTracker(video: HTMLVideoElement, signal: AbortSignal, onProgress: (p: number) => void, onPose: (f: PoseFrame) => void): Promise<Tracker> {
  const worker = new Worker(new URL('./pose.worker.ts', import.meta.url), { type: 'module' });
  const send = (m: PoseIn, t: Transferable[] = []) => worker.postMessage(m, t);
  const abs = (u: string) => new URL(u, location.href).href;
  let live = true;
  let busy = false;
  let fps = 0;
  let lastT = 0;
  const stop = () => {
    live = false;
    worker.terminate();
  };
  signal.addEventListener('abort', stop, { once: true });
  await new Promise<void>((resolve, reject) => {
    // Leaving while it downloads has to end the wait too, or the button that started it spins for ever.
    signal.addEventListener('abort', () => reject(new CameraError('tracker')), { once: true });
    worker.onerror = (e) => {
      e.preventDefault();
      stop();
      reject(new CameraError('tracker'));
    };
    worker.onmessage = (e: MessageEvent<PoseOut>) => {
      const m = e.data;
      if (m.type === 'progress') onProgress(Math.min(1, m.loaded / TOTAL));
      else if (m.type === 'ready') resolve();
      else if (m.type === 'error') {
        console.warn('Pose tracker failed to start:', m.message);
        stop();
        reject(new CameraError('tracker'));
      } else {
        busy = false;
        const now = performance.now();
        if (lastT) fps += (1000 / Math.max(1, now - lastT) - fps) * 0.1;
        lastT = now;
        if (live) onPose(m);
      }
    };
    send({ type: 'init', loader: abs(loaderUrl), wasm: abs(wasmUrl), model: abs(modelUrl) });
  });

  let stamp = 0;
  const grab = async () => {
    if (!live || busy || document.hidden || video.readyState < 2 || !video.videoWidth) return;
    busy = true;
    try {
      const w = Math.min(384, video.videoWidth);
      const bitmap = await createImageBitmap(video, { resizeWidth: w, resizeHeight: Math.round((w * video.videoHeight) / video.videoWidth) });
      stamp = Math.max(stamp + 1, Math.round(performance.now()));
      if (live) send({ type: 'frame', bitmap, t: stamp }, [bitmap]);
    } catch {
      busy = false;
    }
  };
  type V = HTMLVideoElement & { requestVideoFrameCallback?: (f: () => void) => number };
  const v = video as V;
  const tick = () => {
    if (!live) return;
    void grab();
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick);
    else setTimeout(tick, 33);
  };
  tick();
  return {
    video,
    get fps() {
      return fps;
    },
    stop,
  };
}
