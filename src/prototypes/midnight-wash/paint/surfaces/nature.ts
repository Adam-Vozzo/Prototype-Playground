/**
 * Kinds 60–79: leaves, earth, rock, water. See generic.ts for the rules.
 *
 * CARD is a flat picture from the leaf atlas (nature-atlas.ts) that turns to face you about its upright axis: `position` is its middle (the same at
 * all six vertices), `uv` the corner in metres from there, `cell` the picture, `normal` the way the mass it belongs to faces, `color` the leaves'
 * middle tone. `glow` isn't light but the second pigment: 0 bark, 0.25 plumes, 0.5 hydrangea (hue from the seed), 0.75 sunflower, 1 foam.
 * WIRE: `position` on the line, `normal` along it, `uv.x` = ± half its thickness.
 */
export const NATURE_VERT = /* glsl */ `
void natureVert(inout vec4 w) {
  if (vKind > 64.5 && vKind < 65.5) {
    vec2 c = sign(uv); vec3 to = cameraPosition - w.xyz; to.y = 0.0; to = normalize(to + vec3(1e-4, 0.0, 0.0));
    // Drawn a little nearer than its middle, so a mass of leaves closes over the bough inside it.
    w.xyz += vec3(to.z, 0.0, -to.x) * uv.x + vec3(0.0, uv.y, 0.0) + to * min(1.6, max(0.0, abs(uv.x) - 1.3) * 0.7);
    float gust = aInfo.z * (0.5 + 0.5 * c.y); w.xz += gust * 0.35 * vec2(sin(uTime * 2.3 + w.x * 0.4), cos(uTime * 1.9 + w.z * 0.4));
    float cell = floor(aInfo.w * 255.0 + 0.5), tall = step(127.5, cell); cell -= 128.0 * tall;
    vec2 at = tall > 0.5 ? vec2(cell, 6.0) : vec2(mod(cell, 8.0), floor(cell / 8.0)), size = vec2(1.0, 1.0 + tall);
    float flip = step(0.5, fract(aInfo.y * 7.31)) * 2.0 - 1.0;
    vUv2 = (at + (vec2(c.x * flip, -c.y) * 0.492 + 0.5) * size) / 8.0; vLocal = vec3(c, position.x * 0.37 + position.y * 0.61 + position.z * 0.53); vWorld = w.xyz; vRoad.z += uv.y;
  } else if (vKind > 72.5 && vKind < 73.5) {
    vec3 to = cameraPosition - w.xyz; float r = length(to); vec3 side = normalize(cross(vN, to) + vec3(0.0, 1e-4, 0.0));
    w.xyz += side * sign(uv.x) * max(abs(uv.x), r * 0.0007); vN = normalize(to); vWorld = w.xyz;
  }
}
`;
export const SURF_NATURE = /* glsl */ `
uniform sampler2D tLeaves;
/** Three flat pigments for one leaf or earth colour: violet-blue shade, the colour itself, and where light falls. */
vec3 natTones(vec3 tint, float v, float soft) {
  vec3 dark = tint * vec3(0.4, 0.46, 0.78) + vec3(0.004, 0.006, 0.022), high = tint * vec3(1.85, 1.75, 1.2) + vec3(0.02, 0.022, 0.0);
  return mix(mix(dark, tint, smoothstep(0.3 - soft, 0.3 + soft, v)), high, smoothstep(0.52 - soft, 0.52 + soft, v));
}
/** Paint a colour as it is, whatever the light. */
void natFlat(inout Surf s, vec3 c) { s.color = vec3(0.0); s.glow = c / max(uElectric, 0.05); s.drift = 0.0; }
/** Mist lies in the hollows: below the road, and in drifts between the trunks beside it. */
void natMist(inout Surf s) {
  float patch_ = texture(tPaint, vWorld.xz * 0.0045 + vec2(uTime * 0.0012, 0.0)).g, roll = texture(tPaint, vWorld.xz * 0.018 + vec2(uTime * 0.004, vWorld.y * 0.02)).r;
  float deep = smoothstep(-3.0, -34.0, vRoad.z + (roll - 0.5) * 14.0) * 0.8 * step(80.0, uLamps.x); // mountains only (told by their lamps): below a coast road is the sea
  float pool = smoothstep(0.5, 0.66, patch_) * smoothstep(4.5, -0.5, vRoad.z + (roll - 0.5) * 5.0) * smoothstep(3.0, 14.0, abs(vRoad.y) - uHalf) * 0.6 * step(80.0, uLamps.x); // not by the sea: it ate the pines' trunks
  float m = clamp(max(deep, pool), 0.0, 0.9);
  s.color *= 1.0 - m; s.glow = s.glow * (1.0 - m) + uHaze * 0.95 * m / max(uElectric, 0.05);
}
/** By night a wood away from any lamp is two or three dark shapes: 0 in the light or at dawn, a little over half close by, 1 where only the shape is left. */
float natDark(float from) {
  float night = 1.0 - smoothstep(0.13, 0.21, dot(uAmbUp, vec3(0.3, 0.5, 0.2))), lit = vRoad.y > 90.0 || uTunnel > 0.5 ? 0.0 : smoothstep(0.03, 0.4, lampLight(vRoad, vec3(0.0, 1.0, 0.0)).r);
  vec3 to = vWorld - uBeamAt; float far = length(to); // and what your headlights touch keeps its leaves
  lit = max(lit, step(0.01, uBeam) * smoothstep(0.86, 0.96, dot(to, uBeamDir) / max(far, 0.1)) * smoothstep(75.0, 40.0, far) * smoothstep(5.0, 2.0, to.y));
  return night * (1.0 - lit) * mix(0.62, 1.0, smoothstep(from, from + 26.0, vDist));
}
/** Sinks a surface into the shape it belongs to: its marks go, a trace of its own colour stays. */
void natHush(inout Surf s, float k) { s.color = mix(s.color, mix(vec3(dot(vTint, vec3(0.3, 0.5, 0.2))), vTint, 0.6) * vec3(0.5, 0.52, 0.56), k * 0.85); s.drift *= 1.0 - 0.7 * k; }
void natCard(inout Surf s) {
  vec4 t = texture(tLeaves, vUv2);
  float r = (t.r - (1.0 - t.g) * 0.33) / max(t.g, 0.05), second = smoothstep(0.35, 0.65, t.b / max(t.g, 0.05));
  float cut = mix(0.5, mix(0.3, 0.45, second), smoothstep(15.0, 110.0, vDist)); if (vInfo.x > 0.62 && vInfo.x < 0.87) cut *= mix(1.0, 0.5, smoothstep(18.0, 70.0, vDist) * (1.0 - second)); // sunflowers: a stem never thins to a row of dots
  // In the dark the gaps between leaves close, and the edge is a brush's, not a leaf's.
  float dark = natDark(10.0) * (vInfo.x > 0.9 ? 0.0 : vTint.r > vTint.g * 1.2 ? 0.45 : 1.0); s.alpha = step(cut * (1.0 - 0.45 * dark), t.g);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), back = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  s.n = normalize(vN * 0.95 + right * vLocal.x * 0.6 + vec3(0.0, vLocal.y * 0.6, 0.0) + back * 0.3);
  float v = r * 0.94 + 0.03 + dot(s.n, normalize(uKeyDir + vec3(0.0, 0.5, 0.0))) * 0.13;
  float kind = vInfo.x;
  vec3 b = kind < 0.12 ? vec3(0.17, 0.12, 0.14) * (0.35 + v * 1.9)
    : kind < 0.37 ? mix(vTint * 1.5, vec3(0.42, 0.35, 0.26), 0.25 + 0.6 * exp(-vDist * 0.03)) * (0.3 + v)
    : kind < 0.62 ? mix(mix(vec3(0.14, 0.2, 0.62), vec3(0.42, 0.2, 0.6), smoothstep(0.2, 0.5, vInfo.y)), vec3(0.62, 0.24, 0.4), smoothstep(0.6, 0.9, vInfo.y)) * (0.35 + step(0.42, v) * 0.55 + step(0.58, v) * 0.7)
    : kind < 0.87 ? mix(vec3(0.1, 0.05, 0.04), vec3(0.9, 0.52, 0.06) * (0.4 + v), step(0.35, v))
    : vec3(0.7, 0.78, 0.86) * (0.4 + v * 0.8);
  s.color = mix(natTones(vTint, v, 0.02 + 0.05 * smoothstep(20.0, 90.0, vDist)), b, second); s.glow = vec3(0.0); s.drift = 0.45;
  if (dark > 0.0) { natHush(s, dark); s.color *= 1.0 + dark * 0.3 * smoothstep(-0.2, 0.7, vLocal.y); s.n = normalize(mix(s.n, back + vec3(0.0, 0.4, 0.0), 0.75 * dark)); }
  natMist(s);
}
void natGround(int k, inout Surf s) {
  vec4 a = washes(vWorld.xz * 0.9, vDist), b = texture(tPaint, vWorld.xz * 0.013);
  float v = a.r * 0.62 + a.g * 0.3 + (b.g - 0.5) * 0.3 + s.n.y * 0.1 - 0.06;
  if (k == 70) { // forest floor: moss over leaf litter, bare earth where it's steep
    vec3 moss = s.color, litter = vec3(0.17, 0.115, 0.09), earth = vec3(0.13, 0.095, 0.1);
    s.color = natTones(mix(mix(litter, moss, smoothstep(0.4, 0.56, b.r + (a.g - 0.5) * 0.3)), earth, smoothstep(0.72, 0.5, s.n.y + (a.r - 0.5) * 0.2)), v, 0.04);
  } else {
    float wall = smoothstep(0.75, 0.6, abs(normalize(cross(dFdx(vWorld), dFdy(vWorld)) + vec3(0.0, 1e-9, 0.0)).y)) * step(4.0, abs(vRoad.y) - uHalf) * step(abs(vRoad.y) - uHalf, 36.0); // terrace walls: stones laid dry, grass hanging over the lip
    s.color = natTones(s.color, v, 0.05);
    if (wall > 0.01) {
      vec2 g = vec2(vRoad.x * 1.9, vWorld.y * 3.3 + texture(tPaint, vRoad.xz * 0.05).r * 1.6); g.x += floor(g.y) * 0.5 + (hash(floor(g.yy)) - 0.5) * 0.4; vec2 c = floor(g), f = fract(g) + (texture(tPaint, vec2(vRoad.x, vWorld.y) * 0.2).rg - 0.5) * 0.4;
      vec2 foot = fwidth(vec2(vRoad.x * 1.9, vWorld.y * 3.3)); float seen = 1.0 - smoothstep(0.22, 0.5, max(foot.x, foot.y)); // stones too small to draw become one wash, not a mesh
      float joint = mix(0.3, smoothstep(0.15, 0.05, min(min(f.x, 1.0 - f.x) * 1.3, min(f.y, 1.0 - f.y))), seen) * exp(-vDist * 0.012);
      vec3 rock = mix(natTones(vec3(0.21, 0.2, 0.21) * (0.75 + 0.5 * mix(0.5, hash(c + 3.0), seen)), v + mix(0.5, hash(c), seen) * 0.2 - 0.05, 0.04), vec3(0.035, 0.06, 0.05), joint);
      s.color = mix(s.color, mix(rock, natTones(vec3(0.08, 0.16, 0.08), v, 0.05), smoothstep(0.58, 0.72, b.r + (a.g - 0.5) * 0.7) * 0.7), wall);
    }
  }
  s.drift = 0.6; if (abs(vRoad.y) > uHalf + 1.0) natHush(s, natDark(14.0)); natMist(s);
}
void natBrine(inout Surf s) {
  vec3 eye = normalize(cameraPosition - vWorld); float far = smoothstep(30.0, 500.0, vDist), shore = vUv2.y;
  vec2 drift = vec2(uTime * 0.35, uTime * 0.2);
  vec4 a = washes((vWorld.xz + drift) * 0.22, vDist * 0.35), b = washes((vWorld.zx - drift) * 0.5 + 9.0, vDist * 0.5);
  float tilt = (a.r - 0.5) + (b.g - 0.5) * 0.6, graze = pw(1.0 - max(0.0, eye.y), 5.0);
  // Two flat washes: deep water, and the sky lying on the backs of the swells.
  // The same water the sky paints beyond the last of ours (world/sky.ts).
  vec3 open = mix(mix(uHaze, uHorizon, 0.6), uWater, 0.35 + 0.65 * (1.0 - exp(-degrees(asin(max(0.0, eye.y))) / 3.4)));
  vec3 deep = open * 0.84, sky = mix(open * 1.12, mix(uMid, uHorizon, 0.5) * 0.8, 0.45 * (1.0 - far));
  float back = smoothstep(0.0, 0.07, tilt + 0.02 + 0.22 * graze - 0.1);
  vec3 c = mix(deep, mix(deep, sky, 0.62 + 0.3 * graze), back);
  c = mix(c, deep * vec3(0.55, 0.62, 0.75), smoothstep(0.1, 0.16, -tilt) * (1.0 - far));
  // The moon's road: dabs of light, thick under the moon and scattered at the sides.
  vec3 h = normalize(eye + uKeyDir); float path = pow(max(0.0, 1.0 - length(h.xz) * 0.9), 5.0);
  // Never more than half covered, or the dabs run together into a white pool; and no brighter than the light that makes them.
  float lit = smoothstep(0.03, 0.16, dot(uKey, vec3(0.3, 0.5, 0.2)));
  c += (uKey * 1.4 + 0.1 * lit) * smoothstep(0.62, 0.7, b.r * 0.5 + a.g * 0.5 + min(path * 0.42, 0.15)) * smoothstep(0.02, 0.4, path);
  // Swell coming in and breaking, line after line.
  float wander = texture(tPaint, vec2(vUv2.x * 0.012, shore * 0.01)).g, phase = shore / 15.0 + uTime * 0.09 + wander * 2.6, crest = fract(phase), near = smoothstep(46.0, 6.0, shore);
  float lace = texture(tPaint, vec2(vUv2.x * 0.11, shore * 0.07 + uTime * 0.012)).r;
  float foam = smoothstep(0.3, 0.02, crest) * smoothstep(0.42, 0.56, lace + near * 0.24 - crest * 0.5) * near;
  foam = max(foam, smoothstep(5.0, 0.5, shore + (lace - 0.5) * 9.0));
  c = mix(c, (uAmbUp + uKey * 0.6 + 0.05) * vec3(1.15, 1.2, 1.2), foam * 0.85);
  // The haze is in the colour already: take off what the light will lay over it.
  float thin = exp(-vDist * uHazeDensity); natFlat(s, max(vec3(0.0), c - uHaze * (1.0 - thin)) / pow(thin, 0.6)); s.n = vec3(0.0, 1.0, 0.0);
}
void natThing(int k, inout Surf s) {
  float hills = step(80.0, uLamps.x); // moss belongs to the mountains, told by their lamps
  if (k == 65) { natCard(s); return; }
  if (k == 70 || k == 79) { natGround(k, s); return; }
  if (k == 71) { natBrine(s); return; }
  if (k == 60) { vec4 a = washes(vWorld.xz + vWorld.y, vDist); s.color = natTones(s.color, a.r * 0.7 + s.n.y * 0.2 + 0.05, 0.03); natMist(s); }
  else if (k == 61) { vec4 a = washes(vec2(vUv2.x * 1.4, vUv2.y * 0.35), vDist); s.color = natTones(s.color, a.r * 0.7 + 0.1 + s.n.y * 0.1, 0.05); natMist(s); }
  else if (k == 62) { // rock: big planes, cracks where they meet, moss on what faces up
    vec4 a = washes(vec2(vWorld.x + vWorld.z, vWorld.y * 1.7) * 0.35, vDist), b = washes(vWorld.xz * 0.6 + vWorld.y * 0.2, vDist);
    float v = a.r * 0.75 + s.n.y * 0.16 + dot(s.n, uKeyDir) * 0.1;
    s.color = natTones(s.color, v, 0.03) * (1.0 - 0.55 * smoothstep(0.06, 0.0, abs(a.g - 0.5)) * step(vDist, 90.0));
    s.color = mix(s.color, natTones(vec3(0.07, 0.15, 0.09), b.r * 0.9, 0.04), smoothstep(0.5, 0.75, s.n.y + (b.g - 0.5) * 0.7) * hills); natMist(s);
    if (hills < 0.5 && s.n.y < 0.95) { s.color *= 1.0 - 0.22 * smoothstep(0.55, 0.62, fract(vWorld.y * 0.55 + a.g * 0.9 + (vWorld.x + vWorld.z) * 0.03)) * step(vDist, 260.0); }
  } else if (k == 63) { // running water in a stream bed, uv.y downhill
    float v = texture(tPaint, vec2(vUv2.x * 0.35, vUv2.y * 0.07 - uTime * 0.05)).r;
    natFlat(s, mix(uWater * 1.1, uHorizon * 0.55, smoothstep(0.48, 0.55, v)) + (uAmbUp + uKey * 0.4) * smoothstep(0.62, 0.68, v)); natMist(s);
  } else if (k == 72) { // falling water: threads that waver, break and join, thinning to nothing at the sides
    float w = max(vInfo.x * 10.0, 0.1), run = vUv2.y - uTime * 4.6, bend = (texture(tPaint, vec2(vUv2.x * 0.05, run * 0.05)).b - 0.5) * 1.5 + (texture(tPaint, vec2(vUv2.x * 0.11, run * 0.16)).r - 0.5) * 0.5, x = vUv2.x + bend;
    float thread = texture(tPaint, vec2(x * 0.62, run * 0.055)).r * 0.55 + texture(tPaint, vec2(x * 1.9 + 0.3, run * 0.12)).g * 0.45, side = abs(vUv2.x / w - 0.5) * 2.0;
    float night = smoothstep(0.08, 0.2, dot(uAmbUp, vec3(0.3, 0.5, 0.2))), foam = smoothstep(0.47, 0.58, thread) * smoothstep(1.0, 0.35, side);
    natFlat(s, mix(uAmbUp * 0.55 + uWater * 0.7, (uAmbUp + uKey * 0.5) * 0.95 + 0.02, foam) * mix(0.4, 1.0, night));
    s.alpha = step(side * 0.55 + (texture(tPaint, vec2(x * 0.4, run * 0.09)).g - 0.5) * 0.9, 0.42);
  } else if (k == 64) { // bark in long strokes, moss climbing from the foot
    // Round: what faces the light is lit, and it turns away into shade at both sides, more on the one the light doesn't reach. The strokes only ruffle the edges between.
    vec3 eye = normalize(cameraPosition - vWorld), across = normalize(cross(vec3(0.0, 1.0, 0.0), eye) + 1e-4); float x = dot(s.n, across), to = dot(across, uKeyDir) < 0.0 ? -1.0 : 1.0;
    float v = washes(vec2(vUv2.x * 2.6, vUv2.y * 0.22), vDist).r * 0.5 + dot(s.n, uKeyDir) * 0.1 + 0.3 - 0.34 * smoothstep(0.1, 0.95, -x * to) - 0.16 * smoothstep(0.6, 1.0, x * to);
    s.color = natTones(mix(s.color, vec3(0.06, 0.13, 0.08), smoothstep(2.6, 0.4, vUv2.y * 0.9 + (texture(tPaint, vec2(vUv2.x * 0.9, vUv2.y * 0.12)).g - 0.5) * 6.0 + 0.6) * 0.8 * (0.3 + 0.7 * hills)), v, 0.05); s.glow = vec3(0.0); if (vInfo.x > 0.01) s.color *= mix(vec3(0.34, 0.42, 0.44), vec3(1.0), smoothstep(0.7, 2.6, vUv2.y + v * 0.9)); /* the ground's own shade at its foot */ s.color = mix(s.color, vec3(0.018, 0.034, 0.042), 0.94 * (vInfo.x < 0.01 ? 1.0 : smoothstep(0.3, 1.0, vUv2.y / (vInfo.x * 20.0) + (v - 0.5) * 0.35))); /* into the shade of its own crown, so nobody sees where the trunk stops */ natMist(s);
  } else if (k == 74) { // stones fitted together, moss in the joints
    vec2 g = vUv2 * vec2(1.5, 2.0); g.x += floor(g.y) * 0.5 + (hash(floor(g.yy)) - 0.5) * 0.4; vec2 c = floor(g), f = fract(g); f += (texture(tPaint, vUv2 * 0.23).rg - 0.5) * 0.35;
    float e = min(min(f.x, 1.0 - f.x) * 1.3, min(f.y, 1.0 - f.y)), joint = smoothstep(0.13, 0.05, e) * exp(-vDist * 0.012), v = washes(vUv2 * 0.8, vDist).r * 0.6 + hash(c) * 0.26 + s.n.y * 0.1;
    s.color = mix(natTones(s.color * (0.85 + 0.3 * hash(c + 3.0)), v, 0.03), vec3(0.035, 0.07, 0.055), joint);
    s.color = mix(s.color, natTones(vec3(0.07, 0.15, 0.08), v, 0.04), smoothstep(0.52, 0.68, texture(tPaint, vUv2 * 0.09).g + s.n.y * 0.25) * hills); natMist(s);
  } else if (k == 75) { // paper window: a grid of thin wood, lit from inside
    vec2 g = abs(fract(vUv2 * vec2(2.6, 2.9)) - 0.5); float bar = step(0.455, max(g.x, g.y)) * exp(-vDist * 0.01), warm = 0.75 + 0.35 * texture(tPaint, vUv2 * 0.21).r;
    vec3 c = vec3(1.0, 0.66, 0.3) * warm * (1.0 - 0.35 * smoothstep(0.4, 1.0, abs(vUv2.y - 0.8))); s.glow = mix(c, vec3(0.16, 0.07, 0.03), bar) * vInfo.x * 1.6; s.color = vec3(0.3, 0.22, 0.16);
  } else if (k == 76) { // tiled roof: rows of half-round tiles, uv.y down the slope
    float row = fract(vUv2.y * 2.4), col = abs(fract(vUv2.x * 2.8) - 0.5), f = exp(-vDist * 0.014), v = washes(vUv2 * 0.5, vDist).r * 0.7 + 0.12 + s.n.y * 0.1 + (0.25 - col) * 0.5 * f - smoothstep(0.8, 0.95, row) * 0.28 * f;
    s.color = natTones(s.color, v, 0.04); natMist(s);
  } else if (k == 77) { // ballast, with sleepers across it
    vec4 a = washes(vUv2 * 2.2, vDist); s.color = natTones(s.color, a.r * 0.85 + 0.05, 0.05);
    s.color = mix(s.color, vec3(0.075, 0.055, 0.06), step(abs(vUv2.x), 1.05) * step(0.6, fract(vUv2.y * 1.6)) * exp(-vDist * 0.02));
  } else if (k == 78) { // railcar side: vermilion under cream, a row of lit windows with heads in some of them; uv.x > 19 is an end
    if (vUv2.x > 40.0) { s.color = vec3(0.12, 0.01, 0.01); s.glow = vec3(1.0, 0.05, 0.03) * 1.9 * step(0.5, fract(uTime * 0.8 + vUv2.y)); return; } // crossing lamps, turn about
    vec2 u = vUv2; bool end = u.x > 19.0; float y = u.y, x = end ? abs(u.x - 21.4) : u.x;
    vec3 red = vec3(0.5, 0.075, 0.04), pane = vec3(0.0); s.color = mix(red, s.color, step(0.78, y) * step(y, 2.38)); s.color = mix(s.color, vec3(0.75, 0.7, 0.58), step(abs(y - 0.78), 0.05));
    float door = end ? 0.0 : max(step(abs(x - 3.0), 0.55), step(abs(x - 14.8), 0.55)), cell = floor(x / 1.48), f = fract(x / 1.48), in_ = end ? step(0.42, x) * step(x, 1.2) + step(x, 0.3) : step(0.1, f) * step(f, 0.9);
    float w = in_ * step(1.05, y) * step(y, 1.95) * (1.0 - door) + door * step(abs(abs(x - 8.9) - 5.9), 0.36) * step(0.95, y) * step(y, 1.95);
    float who = hash(vec2(cell, 3.0)), head = end ? 0.0 : step(0.5, who) * step(length(vec2((f - 0.3 - who * 0.3) * 1.48, y - 1.3)), 0.15) + step(0.5, who) * step(abs(f - 0.3 - who * 0.3) * 1.48, 0.23) * step(y, 1.17);
    pane = vec3(1.0, 0.68, 0.32) * (0.85 + 0.3 * smoothstep(1.2, 1.9, y)) * (1.0 - 0.8 * min(1.0, head)); if (end) pane *= 0.55;
    s.color *= 1.0 - w; s.glow = pane * w * vInfo.x * 1.35; s.color *= 1.0 - 0.35 * door * step(0.52, abs(abs(x - 8.9) - 5.9)); s.drift = 0.5;
  }
}
void surfNature(int k, inout Surf s) {
  natThing(k, s);
  if (k == 60 || k == 61 || k == 62 || k == 64 || k == 74 || k == 76) natHush(s, natDark(16.0) * 0.8);
}
`;
