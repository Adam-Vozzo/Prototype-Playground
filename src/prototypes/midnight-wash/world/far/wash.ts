import { NOISE, OUT } from '../../paint/materials';
import { PANO } from './clouds';

/** GLSL shared by the dome, the far silhouettes and the dabs of light. Angles in degrees: x right of the sky's middle, y up. */
export const SKY = /* glsl */ `
uniform vec3 uZenith, uMid, uHorizon, uGlow, uHaze, uCloudLit, uCloudShade, uCloudRim, uUnder, uSunGlow, uFar, uWater, uMoonAt, uSunAt, uKey;
uniform float uTime, uStars, uSkyYaw, uDrift, uHazeDensity, uElectric, uWindows, uRain; uniform vec4 uClouds;
/** Shares of bayshore, inner, touge, coast here. */
uniform vec4 uPlaces;
uniform highp sampler2DArray tSky;
${NOISE}
vec2 toSky(vec3 d) { float a = atan(d.x, -d.z) - uSkyYaw; a -= 6.2831853 * floor(a / 6.2831853 + 0.5); return vec2(a, asin(clamp(d.y, -1.0, 1.0))) * 57.29578; }
vec3 fromSky(vec2 p) { float a = p.x * 0.0174533 + uSkyYaw, e = p.y * 0.0174533; return vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); }
vec4 sheet(float layer, vec2 p) { return texture(tSky, vec3((p.x + 90.0) / ${PANO.span.toFixed(1)}, (p.y - ${PANO.low.toFixed(1)}) / ${(PANO.high - PANO.low).toFixed(1)}, layer)); }
/** Mix two pigments the way the eye expects, so a bright one doesn't swamp a dark one. */
vec3 wet(vec3 a, vec3 b, float k) { vec3 c = mix(sqrt(a), sqrt(b), k); return c * c; }
/** The bare sky: washes laid wet into each other, before any cloud. */
vec3 skyWash(vec2 p, vec4 paint) {
  float e = max(0.0, p.y) + (paint.r - 0.5) * 9.0 * smoothstep(0.0, 10.0, p.y);
  vec3 c = wet(uHorizon, uMid, smoothstep(0.0, 14.0, e)); c = wet(c, uZenith, smoothstep(6.0, 36.0, e));
  c = wet(c, uGlow + c * 0.15, exp(-max(0.0, p.y) / 3.6) * (0.34 + 0.3 * sin(p.x * 0.043 + 1.3) * sin(p.x * 0.017)) * uElectric);
  vec2 s = vec2(p.x - uSunAt.x, p.y - uSunAt.y); s.x -= 360.0 * floor(s.x / 360.0 + 0.5);
  // A sun still well below the land shows only as a thin seam, wide and low; it opens upwards as it comes.
  float near = smoothstep(-6.0, -2.5, uSunAt.y), band = exp(-max(0.0, p.y) / mix(1.5, 7.0, near) - pow(abs(s.x) / mix(70.0, 46.0, near), 2.0));
  c = wet(c, uSunGlow, band * 0.95 * uSunAt.z);
  c += uSunGlow * exp(-length(s * vec2(0.8, 1.0)) / 6.0) * 0.5 * uSunAt.z * near;
  return c;
}
float fogAmount() { return clamp((uHazeDensity / 0.0013 - 1.15) / 2.0, 0.0, 1.0) * (1.0 - uRain); }
/** How much of a rising sun reaches land and water: none till it's nearly up. (A setting one has been shining all day.) */
float risen() { return mix(1.0, smoothstep(-6.0, -1.0, uSunAt.y), step(0.0, uSunAt.x)); }
/** Fog stands up off the land in banks and takes the bottom of the sky with it. */
vec3 fogged(vec3 c, vec2 p, vec4 paint) {
  float fog = fogAmount() * (1.0 - 0.45 * smoothstep(-6.0, 0.0, uSunAt.y) * uSunAt.z);
  return wet(c, uHaze * (0.92 + 0.3 * paint.a), fog * 0.9 * exp(-pow(max(0.0, p.y) / (9.0 + 9.0 * vnoise(vec2(p.x * 0.07 + uTime * 0.006, 2.0)) + 5.0 * paint.r), 2.0)));
}
`;
export { OUT };
