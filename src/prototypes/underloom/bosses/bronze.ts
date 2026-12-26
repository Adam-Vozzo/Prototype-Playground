/**
 * Cast metal: what is bare of it gives back the light of the room in tall streaks, as a bell does, and what has gone green doesn't. A Skin like
 * any other, so everything that can happen to a body can happen to it; a program of its own, of which there is a sample in world/warm.ts.
 */
import type * as T from 'three';
import type { Skin } from '../look/materials';

export function bronzeMaterial(skin: Skin, map: T.Texture | null) {
  const m = skin.material(map);
  m.fragmentShader = m.fragmentShader.replace(
    'c *= lit;',
    /* glsl */ `
          vec3 back = reflect(-v, n);
          // Redder than it is green: bare. The lighter, the more hands have been over it.
          float bare = smoothstep(.04, .3, (raw.r - raw.g) / max(raw.r, .01)), worn = smoothstep(.12, .6, raw.r);
          vec2 to = normalize(back.xz + vec2(1e-4)), key = normalize(uKeyDir.xz + vec2(1e-4));
          float side = dot(to, key), low = 1. - smoothstep(.55, .98, abs(back.y));
          float streak = smoothstep(.72, .96, side) + .4 * smoothstep(.6, .9, -side) + .28 * smoothstep(.93, 1., abs(dot(to, vec2(-key.y, key.x))));
          float sheen = streak * low + 1.2 * smoothstep(.35, .95, back.y);
          // Between the streaks metal is darker than its colour.
          c *= lit * mix(1., .5 + .5 * worn + .55 * sheen, bare);
          c += raw / max(max(raw.r, raw.g), .15) * (uKey * .5 + uAmbient * .3) * sheen * bare * (.1 + .5 * worn);`,
  );
  return m;
}
