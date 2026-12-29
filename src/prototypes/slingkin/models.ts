import { Camera, surface } from './stack';
import { portrait } from './block';
import { models, friend, type Model } from './wardrobe';

export { models };

let paint: ReturnType<typeof portrait> | undefined;
function icon(model: Model, size: number, angle: number) {
  const cam = new Camera();
  cam.angle = angle + (model === friend ? .23 : .39);
  cam.c = Math.cos(cam.angle);
  cam.s = Math.sin(cam.angle);
  cam.tilt = model === friend ? .21 : .36;
  cam.lift = Math.sqrt(1 - cam.tilt ** 2);
  const ctx = surface(size, size);
  // Leave a pixel for the outline even when a tall ear or tail turns end-on.
  const unit = size * (model === friend ? .53 : size <= 46 ? .435 : .46);
  const feet = size * (model === friend ? .865 : .82);
  paint ??= portrait();
  paint(ctx, model, cam, size / 2, feet, unit, 0);
  return ctx.canvas;
}

export function modelIcon(id: number, size = 64, angle = 0) {
  return icon(models[id] ?? models[0], size, angle);
}

export function friendIcon(size = 24) {
  return icon(friend, size, 0);
}
