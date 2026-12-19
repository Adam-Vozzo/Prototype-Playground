import * as T from 'three';
import lumiLids from './Lumi.blink.png?url';
import vesperLids from './Vesper.blink.png?url';

// Same orientation and color space as the packed glTF face maps.
export async function loadBlinkAtlas(night: boolean) {
  const atlas = await new T.TextureLoader().loadAsync(night ? vesperLids : lumiLids);
  atlas.flipY = false;
  atlas.colorSpace = T.SRGBColorSpace;
  return atlas;
}

// paint.cjs renders the eye region at twelve lid positions. Keep the original
// pixels everywhere else, including the fully open pose used for comparison.
export const blinkShader = `
  #ifdef PAINTED
    uniform sampler2D blinkAtlas;
    vec3 facePaint(sampler2D openEyes, vec2 uv, float blink) {
      vec3 base = texture2D(openEyes, uv).rgb;
      float frame = floor(clamp(blink, 0., 1.) * 12. + .5) - 1.;
      if (frame < 0.) return base;
      vec2 eye = uv * vec2(1024., 512.) - vec2(296., 168.);
      vec2 size = vec2(432., 176.);
      vec2 edge = min(eye, size - eye);
      float mask = smoothstep(3., 14., min(edge.x, edge.y));
      vec2 cell = vec2(mod(frame, 3.), floor(frame / 3.));
      vec2 atlasUV = (cell + eye / size) / vec2(3., 4.);
      return mix(base, texture2D(blinkAtlas, atlasUV).rgb, mask);
    }
  #endif
`;
