import * as T from 'three';
import { HALF, mod, randomStream, route, smooth } from '../route.ts';
import { RAIN, type Batch } from './batch.ts';

// The road builder supplies (offset, height, station) for its structural
// triangles. Cache full-width decks once, independently of chunk visibility.
// Tunnels use the route definition even if their roof is split at the median.
function shelter(scene: T.Scene) {
  const mask = new Uint8Array(route.length);
  for (let i = 0; i < mask.length; i++) {
    if (route.tunnel(i-1) || route.tunnel(i+1)) mask[i] = 1;
  }
  scene.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const street = node.geometry.getAttribute('street'), index = node.geometry.index;
    if (!street || !index) return;
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2);
      if (street.getY(a) < 4 || street.getY(b) < 4 || street.getY(c) < 4) continue;
      const xa = street.getX(a), xb = street.getX(b), xc = street.getX(c);
      if (Math.min(xa,xb,xc) > -4 || Math.max(xa,xb,xc) < 4) continue;
      const s = street.getZ(a), t = street.getZ(b), u = street.getZ(c);
      const end = Math.ceil(Math.max(s,t,u));
      for (let j = Math.floor(Math.min(s,t,u)); j < end; j++) mask[mod(j, route.length)] = 1;
    }
  });
  return mask;
}

export const maxRain = 960;

export function createRain(scene: T.Scene, batch: Batch, open = false, tunnel?: (s:number)=>boolean) {
  const random = randomStream(15291);
  const drops = Array.from({length: maxRain}, () => ({
    s: -Infinity, x: 0, h: 0, fall: 0, wind: 0, seed: 0, covered: false,
  }));
  let roofs: Uint8Array | undefined = open ? new Uint8Array(route.length) : undefined;
  const behind = 10, field = 39, height = 8.1;
  const amountAt=(s:number,wet:number)=>{
    if(wet<=.85)return 0;
    roofs??=shelter(scene);
    // Sample the same roof the renderer uses. Fade the sound over a car
    // length to avoid snapping at the two ends of a short cross street.
    const position=Math.floor(mod(s,route.length));
    let shelterWeight=0;
    for(let i=-2;i<=2;i++)shelterWeight+=roofs[mod(position+i,route.length)]*(3-Math.abs(i));
    return smooth((wet-.85)/.15)*(1-shelterWeight/9);
  };
  const draw=(s: number, x: number, cameraS: number, dt: number, wet: number, quality: number) => {
    if (wet <= .85 || (tunnel ? tunnel(s-behind) && tunnel(s+field-behind) : !open && route.tunnel(s - behind) && route.tunnel(s + field - behind))) return;
    roofs ??= shelter(scene);
    const amount = smooth((wet - .85) / .15);
    const count = Math.floor(maxRain * (.25 + .75 * amount) * (quality === 0 ? .54 : 1));
    for (let i = 0; i < count; i++) {
      const d = drops[i];
      d.h -= dt * d.fall;
      d.x += dt * d.wind;
      // Retire drops behind the camera, replacing them only at the far
      // edge. Falling out the bottom starts a new path at cloud height.
      if (d.s < s - behind || d.s >= s - behind + field || d.h < 0) {
        const near = s - behind;
        const entering = d.s < near && d.s > near - field;
        d.s = entering ? d.s + field : near + random() * field;
        d.h = d.h < 0 && !entering ? height : random() * height;
        d.x = (random() * 2 - 1) * (HALF + 1.5);
        d.fall = 4.2 + 3.3 * random();
        d.wind = .34 + .68 * random();
        d.seed = random();
        d.covered = tunnel ? tunnel(d.s) : !!roofs[Math.floor(mod(d.s, route.length))];
      }
      if (d.covered || d.s < cameraS + 1 || d.s > cameraS + 28) continue;
      if (d.h < 1.52 && Math.abs(d.s - s) < 2.4 && Math.abs(d.x - x) < 1.12) continue;
      const energy = (.069 + .358 * d.seed ** 3) * amount * smooth(d.h * 4) * smooth(height - d.h);
      batch.add(RAIN, d.s, d.x, d.h, 0, d.wind, -d.fall, .0024, energy, d.seed);
    }
  };
  return Object.assign(draw,{amountAt});
}
