import * as T from 'three';
import { bareBoughs } from './wild-boughs';

// The same world-anchored snow and rain weights feed the grasses, local
// bounce, ground and roofs. Weather advances even on reduced motion.
export const climateUniforms = 'uniform vec4 yearLight; uniform vec4 weather;\n';

// The palette index of a warm birch leaf is more stable than its luminance.
// Keeping it through the growing season preserves the artist's leaf clusters.
export function leaves(birch: boolean) {
  return `
    vec4 col = texture2D(map, vMapUv);
    vec3 leaf = col.rgb;
    float light = dot(leaf, vec3(.35,.58,.07));
    float snow = yearLight.x;
    ${
      birch
        ? `
      if (vMapUv.x < .75) {
        // Shed in groups of twigs. Both atlases share the same branch tips.
        vec4 limb = texture2D(bareMap, vMapUv);
        float band = texture2D(twigMask, vMapUv).r;
        float drop = smoothstep(.016,.63,snow);
        if (drop > band) {
          col = limb;
          col.a = min(1., col.a * (1.+smoothstep(16.,72.,lod.x)));
        } else {
          float bud = min(1.,yearLight.y*1.43+yearLight.z);
          float autumn = step(.001,band);
          vec3 spring = vec3(.037,.067,.027) + vec3(.72,.96,.19) * light;
          vec3 summer = vec3(.014,.048,.026) + vec3(.27,.53,.11) * light;
          vec3 canopy = mix(spring,summer,yearLight.z);
          float petal = smoothstep(.10,.54,light)*smoothstep(.69,.86,band)*yearLight.y;
          canopy = mix(canopy,vec3(1.,.49,.45)*(.58+light),petal);
          col.rgb = mix(leaf, canopy, autumn*bud);
          col.rgb = mix(col.rgb, vec3(.137,.115,.115) + light*vec3(.53,.55,.53), drop*.83);
        }
      } else
    `
        : ''
    }
    {
      // Frost collects along light-catching sprays of evergreen needles.
      float tuft=smoothstep(.03,.173,light);
      vec3 fir=mix(vec3(.024,.041,.067),vec3(.74,.824,.89),tuft);
      col.rgb=mix(leaf,fir,snow*.9);
    }
    diffuseColor *= col;
  `;
}

// Match the picking silhouette to missing clumps on the winter birch.
export function treeHit(map: T.DataTexture, uv: T.Vector2, snow: number) {
  const wood = bareBoughs.get(map);
  if (wood && uv.x < 0.75) {
    const { data, width, height } = wood.sprigs.image;
    const index = Math.floor(uv.x * width) + Math.floor(uv.y * height) * width;
    if (data && T.MathUtils.smoothstep(snow, 0.016, 0.63) * 255 > data[index]) return wood.limbs;
  }
  return map;
}

export const patina = `
    if (yearLight.x > 0. || weather.x > 0.) {
      float up = transformNormalByInverseViewMatrix(normal,viewMatrix).y;
      float face = smoothstep(.33,.83,up);
      // Only exposed upward planes catch snow. Wind leaves torn hems on
      // pitched roofs, while low vegetation and working surfaces stay legible.
      vec2 ridge = floor(basinWorld.xz*8.)*.25;
      float riffle=sin(ridge.x+ridge.y*.45)*cos(ridge.y+.74*ridge.x);
      float cap=smoothstep(.075,.84,yearLight.x+.22*riffle)*face;
      cap *= (.16 + .77*smoothstep(.48,1.68,clearance))*smoothstep(.0,.26,yearLight.x);
      vec3 snow=vec3(.617,.747,.824)*(.87+.09*riffle) + .21*diffuseColor.rgb;
      diffuseColor.rgb = mix(diffuseColor.rgb*(1.-.21*weather.x*face),snow,cap);
    }
`;
