/** What thread is kept where in the Creel. Numbers only: the rooms, the kit and the far view (world/vistas/regions.ts) all ask here, so that a rack is the same colour from a hill as from its foot. */

/** The order they were put away in, from undyed to nearly night, and whoever did it had an eye. */
const RUN = [0xfff0cc, 0xffce74, 0xf5a060, 0xe88080, 0xbc6a98, 0x7e66b4, 0x4c84c4, 0x4cb0ac, 0x9cc88c];
/** The colour of what stands at this place of the WORLD. The run goes along the hall and up it, there and back: a rack is a cloud of one shade going over into the next. */
export function kept(x: number, y: number, z: number): number {
  const k = (Math.imul(Math.round(x * 3) + 911, 73856093) ^ Math.imul(Math.round(y * 3) + 911, 83492791) ^ Math.imul(Math.round(z * 3) + 911, 19349663)) >>> 4,
    one = RUN.length * 2 - 2,
    t = (((-1.2 - z * 0.19 + y * 0.13 + x * 0.05 + ((k % 97) / 97 - 0.5) * 1.1) % one) + one) % one,
    i = t < RUN.length - 1 ? t : one - t,
    [p, q] = [RUN[Math.floor(i)], RUN[Math.min(RUN.length - 1, Math.floor(i) + 1)]],
    f = i % 1,
    light = 0.86 + (((k >>> 7) % 53) / 53) * 0.2;
  return [16, 8, 0].reduce((s, b) => (s << 8) | Math.min(255, Math.round((((p >> b) & 255) * (1 - f) + ((q >> b) & 255) * f) * light)), 0);
}
