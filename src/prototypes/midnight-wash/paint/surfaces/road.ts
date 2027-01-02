import { JOINT } from '../../sim/car';

/**
 * Kinds 20–39: tarmac, markings, signs. See generic.ts for the rules.
 * ASPHALT draws its own lines, so nothing lies on top to flicker: uv = (metres from the strip's line, s), glow = which line (LINE in world/road/lines.ts),
 * seed = place / 10, cell = 128 x how the road's width compares with its usual one (roadAt). The rest use uv = (s, metres round the profile); SIGN and DECAL take uv from the atlas in world/signs.ts.
 */
export const SURF_ROAD = /* glsl */ `
uniform vec3 uRoute;
/** A point of the tarmac for the pattern in it: metres along the whole night and metres across, the same whichever road lays it. (vRoad is for the lamps: it begins again with every leg and is squeezed where the road is wide.) */
vec2 roadAt() { float k = vInfo.w < 0.1 ? 1.0 : vInfo.w * 1.9921875; return vec2(vUv2.y + uRoute.x, vRoad.y / k + uRoute.y); }
/** How much of a pixel a bar of half-width hw covers; never thinner than a brush hair, so far lines stay whole. */
float roadBar(float x, float hw) { float f = max(fwidth(x), 1e-4); hw = max(hw, f * 0.42); return clamp((min(x + f * 0.5, hw) - max(x - f * 0.5, -hw)) / f, 0.0, 1.0); }
/** The same for dashes: 'on' metres of paint every 'gap' metres. At speed their ends smear. */
float roadDash(float t, float gap, float on) { float f = max((fwidth(t) + 0.9 * uRush * smoothstep(50.0, 10.0, vDist)) / gap, 1e-5), u = on / gap, a = t / gap - f * 0.5, b = a + f; return clamp((floor(b) * u + min(fract(b), u) - floor(a) * u - min(fract(a), u)) / f, 0.0, 1.0); }
/** Your headlights thrown straight back at you. */
float roadRetro() { vec3 to = vWorld - uBeamAt; float r = length(to); return smoothstep(0.72, 0.96, dot(to / max(r, 0.01), uBeamDir)) * uBeam * exp(-r * 0.011); }

/** x: how far under the glaze, y: the dried line just inside its edge. Edges are mostly lost in the damp; crisp 0–1 finds one now and then. */
vec2 roadGlaze(float v, float e, float crisp) { float w = max(fwidth(v), mix(0.13, 0.006, crisp)), in_ = smoothstep(e - w, e + w, v); return vec2(in_, in_ * exp(-max(0.0, v - e) * 55.0) * crisp); }

void roadTarmac(inout Surf s) {
  vec2 at = roadAt(); float x = vUv2.x, S = at.x, d = at.y, ends = smoothstep(2.0, 26.0, vUv2.y) * smoothstep(2.0, 26.0, uRoute.z - vUv2.y); /* 0 where it meets another road: what only this place's road has isn't there yet */ int line = int(vInfo.x * 255.0 / 16.0 + 0.5), place = int(vInfo.y * 10.0 + 0.5);
  s.glow = vec3(0.0);
  float far = smoothstep(60.0, 260.0, vDist);
  // Two flat glazes laid the length of the road over the bare tone, each left to dry before the next: a dark line where the water stopped, nothing inside.
  // Then a few strokes of a dry brush. That's all: the road is the calm in the picture, and lights are painted on it.
  float streak = texture(tPaint, vec2(S * 0.009, d * 0.31 + 0.2), 1.0).r;
  float sway = (texture(tPaint, vec2(S * 0.00071, 0.3)).r - 0.5) * 9.0, tide = smoothstep(0.66, 0.74, texture(tPaint, vec2(S * 0.0019, 0.62 + d * 0.004), 2.0).g) * (0.35 + 0.65 * uWet); // lengths never come round together
  vec2 one = roadGlaze(texture(tPaint, vec2(S * 0.0023, (d + sway) * 0.031) + 0.13, 2.5).r * 0.7 + texture(tPaint, vec2(S * 0.00137, (d - sway) * 0.05), 2.5).a * 0.3, 0.5, tide), two = roadGlaze(texture(tPaint, vec2(S * 0.0031, (d - sway * 0.6) * 0.037) + vec2(0.4, 0.71), 2.5).g, 0.54, 0.0);
  { float rush = 0.92 * min(1.0, uRush) * smoothstep(60.0, 14.0, vDist); one = mix(one, vec2(0.5, 0.0), rush); two.x = mix(two.x, 0.5, rush); } // at speed the glazes under you run together, or the road would beat with them
  vec3 c = s.color * vec3(1.16, 1.13, 1.12);
  c *= mix(vec3(1.0), vec3(0.78, 0.83, 0.96), one.x) * mix(vec3(1.0), vec3(0.86, 0.83, 0.93), two.x); c *= 1.0 - 0.3 * one.y;
  { float dry = texture(tPaint, vec2(S * 0.0065, d * 0.21 + 0.37), 1.0).g, w = max(fwidth(dry), 0.006); c *= 1.0 + 0.2 * smoothstep(0.74 - w, 0.74 + w, dry) * (1.0 - far) * (0.3 + 0.7 * smoothstep(0.45, 0.6, one.x)); }
  // Two polished tracks a lane, and what engines drip between them.
  float ax = abs(x), track = exp(-sq((ax - 1.02) / 0.33)), oil = exp(-sq((ax - 1.78) / 0.3));
  if (line == 6 || line == 7) { track = 0.0; oil = 0.0; }
  track *= 0.65 + 0.5 * streak; c *= 1.0 - 0.1 * track - 0.08 * oil;
  // Patches: a darker new square, sealed at the edge, now and then.
  vec2 cell = vec2(floor(S / 19.0), floor(d / 3.5 + 0.5)); float h = hash(cell + 7.0), old = place == 2 ? mix(0.17, 0.3, ends) : 0.17;
  if (h < old) {
    float a = 19.0 * hash(cell + 3.1) * 0.5, l = 3.0 + 8.0 * hash(cell + 9.7), t = S - cell.x * 19.0 - a, e = d - cell.y * 3.5, w = 0.8 + 0.8 * hash(cell + 1.3); e += vnoise(vec2(S * 0.9, cell.y)) * 0.08;
    float in1 = step(0.0, t) * step(t, l) * step(abs(e), w), rim = in1 * (1.0 - step(0.12, t) * step(t, l - 0.12) * step(abs(e), w - 0.06));
    c = mix(c, c * (h < old * 0.6 ? vec3(0.8, 0.82, 0.9) : vec3(1.12, 1.1, 1.06)), in1 * (0.85 - 0.6 * far) * (1.0 - 0.6 * min(1.0, uRush))); c = mix(c, c * 0.72, rim * (1.0 - far) * (1.0 - min(1.0, uRush)));
  }
  // Cracks on the old mountain road, sealed with tar.
  if (place == 2) { float k = abs(vnoise(vec2(S * 0.35, d * 0.9)) - 0.5); c *= 1.0 - 0.3 * smoothstep(0.5, 0.66, vnoise(vec2(S * 0.03, d * 0.1 + 9.0))) * (1.0 - smoothstep(0.006, 0.02 + fwidth(k), k)) * (1.0 - far) * ends; }
  // Bridge joints: a comb of steel in a pale strip, where you feel and hear them. At speed they are too quick to see, and a dark bar flashing across the picture is only a blink.
  if (place < 2 && uTunnel < 0.5) { float gap = place == 0 ? ${JOINT.bayshore.toFixed(1)} : ${JOINT.inner.toFixed(1)}, t = mod(vUv2.y + 3.0, gap) - 3.0, f = step(1.0, ends * 1000.0) * (1.0 - smoothstep(80.0, 240.0, vDist)) * (1.0 - min(1.0, 0.9 * uRush));
    c = mix(c, c * 1.35 + 0.01, roadBar(t, 0.42) * f); c = mix(c, c * 0.25, roadBar(t, 0.07) * f); c = mix(c, c * 0.5, roadBar(t, 0.16) * step(0.5, fract(d * 5.0)) * f * (1.0 - far)); }
  float wetness = uWet * (1.0 - uTunnel * 0.75);
  // Puddles lie in the ruts and along the kerb.
  float low = fbm(vec2(S * 0.045, d * 0.42 + 11.0)) + track * 0.16 + smoothstep(1.2, 0.4, uHalf - abs(vRoad.y)) * 0.16;
  float pool = smoothstep(mix(0.86, 0.38, wetness), mix(0.92, 0.6, wetness), low) * step(0.01, wetness);
  c *= 1.0 - 0.38 * wetness * (0.55 + 0.45 * pool);
  s.gloss = clamp(wetness * (0.42 + 0.2 * streak) + pool * 0.6, 0.0, 1.0);
  // The paint, worn where wheels cross it.
  float white = 0.0, amber = 0.0, wear7 = 0.75 + 0.25 * vnoise(vec2(S * 0.4, d * 3.0)), wear = smoothstep(0.16, 0.42, vnoise(vec2(S * 0.7, x * 16.0)) * 0.6 + vnoise(vec2(S * 0.09, x * 3.0)) * 0.5); wear = mix(0.35 + 0.65 * wear, 1.0, far);
  if (line == 1) white = roadBar(x, 0.09);
  else if (line == 2) white = roadBar(x, 0.075) * roadDash(S, 20.0, 8.0);
  else if (line == 3) amber = roadBar(x, 0.085);
  else if (line == 4) white = roadBar(x, 0.16) * roadDash(S, 6.0, 3.0);
  else if (line == 5) white = roadBar(x, 0.075) * roadDash(S, 10.0, 5.0);
  else if (line == 6) white = roadDash(S - abs(x) * 1.1, 4.0, 1.5) * 0.92;
  else if (line == 8) white = roadBar(x, 0.13);
  else if (line == 7) { white = roadDash(S - abs(x) * 1.6, 7.0, 1.6) * 0.95; c = mix(c, vec3(0.42, 0.1, 0.075) * (0.75 + 0.5 * streak), 0.8 * wear7); } // a lane that has closed: red tarmac, hatched the way you should move over
  if (place > 1 && line == 1) { // a covered gutter against the wall
    float g = ax - 0.95; if (x * sign(vRoad.y) > 0.0 && g > 0.0) { c = mix(c, vec3(0.2, 0.2, 0.21), 0.55 * ends); c *= 1.0 - ends * (0.6 * roadBar(g, 0.04) + 0.55 * roadBar(mod(S, 2.0) - 0.05, 0.05) * (1.0 - far)); }
  }
  vec3 paint = mix(vec3(0.8, 0.8, 0.77), vec3(0.95, 0.46, 0.08), step(0.001, amber)); float on = max(white, amber) * wear;
  s.color = mix(c, paint, on); s.gloss *= 1.0 - 0.55 * on; s.glow = paint * on * roadRetro() * 0.16;
}

void surfRoad(int k, inout Surf s) {
  if (k == 20) roadTarmac(s);
  else if (k == 21) { s.glow = s.color * (vInfo.x * 1.7 + roadRetro() * 0.12); }
  else if (k == 22) { s.cel = 1.0; vec4 t = texture(tSigns, vUv2, -0.8); s.alpha = t.a; s.color = t.rgb * 0.9; s.glow = t.rgb * (vInfo.x + roadRetro() * 0.35); s.drift = 0.35; }
  else if (k == 23) { // cast concrete: joints, rain streaks, soot at the foot, scrapes at bumper height
    // One wash, laid top to bottom and left alone; the top edge kept light; then three things put there on purpose: a tide line, a drip here and there, a joint.
    float S = vUv2.x, low = vRoad.z, near = 1.0 - smoothstep(50.0, 200.0, vDist), top = smoothstep(0.45, 0.8, s.n.y), bay = floor((S + 5.0) / 10.0);
    s.color *= mix(vec3(0.5, 0.54, 0.72), vec3(1.06, 1.02, 0.98), smoothstep(-0.05, 0.95, low)) * (0.94 + 0.12 * hash(vec2(bay, 3.0)));
    float tide = low - 0.13 - 0.07 * vnoise(vec2(S * 0.5, 4.0)), w = max(fwidth(tide), 0.012); s.color *= mix(1.0, mix(0.66, 1.0, smoothstep(-w, w, tide)), 0.4 + 0.6 * near);
    float c = floor(S / 2.3), h = hash(vec2(c, 9.0)), end = mix(0.12, 0.5, hash(vec2(c, 5.0))), x = S - (c + 0.25 + 0.5 * hash(vec2(c, 7.0))) * 2.3 + 0.03 * sin(low * 9.0 + h * 40.0);
    if (h < 0.36) s.color *= 1.0 - 0.3 * near * (1.0 - top) * roadBar(x, mix(0.012, 0.075, smoothstep(0.0, 0.7, low - end))) * smoothstep(end - 0.02, end + 0.05, low);
    float j = mod(S + 5.0, 10.0) - 5.0; s.color *= 1.0 - 0.62 * roadBar(j, 0.028) * near; s.color *= 1.0 + 0.35 * roadBar(j - 0.07, 0.03) * near;
    s.color *= 1.0 + 1.5 * top; s.drift = 0.14;
  }
  else if (k == 24) { float S = vUv2.x; s.color *= 0.78 + 0.4 * fbm(vec2(S * 0.25, vUv2.y * 6.0)); s.color = mix(s.color, s.color * vec3(0.8, 0.55, 0.4), smoothstep(0.62, 0.85, vnoise(vec2(S * 0.6, vUv2.y * 5.0))) * 0.6);
    if (vInfo.y > 0.5) { // a round post: lit across the middle, a thin line of shine, turning cool and dark towards the edges, one more than the other
      vec3 eye = normalize(cameraPosition - vWorld); float x = dot(s.n, normalize(cross(vec3(0.0, 1.0, 0.0), eye) + 1e-4));
      s.color *= mix(vec3(0.24, 0.25, 0.42), vec3(0.66), smoothstep(-0.55, 0.1, x) * (1.0 - 0.8 * smoothstep(0.45, 0.85, x)));
      s.color *= 1.0 + 1.9 * (1.0 - smoothstep(0.05, 0.16, abs(x - 0.28))) * (1.0 - smoothstep(20.0, 60.0, vDist));
    }
  }
  else if (k == 25) { // sound wall: steel posts every 4 m, louvred panels; seed 0 has clear glass above the first metre with a few strokes of shine, 0.25 is a low screen, glass all the way
    float S = vUv2.x, t = vUv2.y, near = 1.0 - smoothstep(40.0, 170.0, vDist), p = roadBar(mod(S + 2.0, 4.0) - 2.0, 0.09), low = step(0.1, vInfo.y) * step(vInfo.y, 0.5), g0 = mix(0.87, 0.08, low), g1 = mix(2.9, 1.27, low), glass = step(g0 - 0.02, t) * step(t, g1 + 0.05) * step(vInfo.y, 0.5);
    s.color *= 0.8 + 0.4 * fbm(vec2(S * 0.12, t * 0.7)); s.color *= 1.0 - 0.3 * near * (1.0 - glass) * step(0.5, fract(t * 7.0));
    float edge = max(p, max(roadBar(t - g0, 0.05), roadBar(t - g1, 0.05))), lean = S * 0.8 - t, shine = step(0.86, fract(lean * 0.23)) * step(0.35, fract(lean * 1.7)) * (1.0 - smoothstep(60.0, 140.0, vDist));
    s.alpha = 1.0 - glass * (1.0 - step(0.3, edge)) * (1.0 - shine);
    float gleam = glass * shine * (1.0 - edge); s.color = mix(s.color, vec3(0.75, 0.82, 0.92), gleam); s.glow += (uHaze * 0.7 + vec3(0.10, 0.12, 0.16)) * gleam; s.color *= 1.0 - 0.45 * edge;
  }
  else if (k == 26) { // tunnel lining: small tiles below, soot above, a coloured band to steer by
    float S = vUv2.x, t = vUv2.y, h = vRoad.z, near = 1.0 - smoothstep(14.0, 60.0, vDist);
    s.color *= 0.82 + 0.34 * fbm(vec2(S * 0.06, h * 0.5)); vec2 tile = floor(vec2(S * 4.0, t * 4.0)); s.color *= mix(1.0, 0.9 + 0.2 * hash(tile), near);
    s.color *= 1.0 - 0.3 * near * max(roadBar(fract(S * 4.0) - 0.5, 0.05), roadBar(fract(t * 4.0) - 0.5, 0.05));
    s.color *= 1.0 - 0.45 * smoothstep(0.45, 0.8, vnoise(vec2(S * 0.8, h * 0.2))) * smoothstep(1.4, 3.6, h) - 0.4 * smoothstep(3.0, 5.0, h);
    s.color *= mix(0.62, 1.0, smoothstep(0.9, 1.5, h)); s.color = mix(s.color, vInfo.y < 0.5 ? vec3(0.12, 0.3, 0.5) : vec3(0.62, 0.3, 0.1), roadBar(h - 1.95, 0.16) * 0.8);
    s.color *= 1.0 - 0.5 * roadBar(mod(S, 12.0) - 6.0, 0.05); s.gloss = 0.0;
  }
  else if (k == 27) { vec4 t = texture(tSigns, vUv2); float w = 0.62 + 0.5 * vnoise(vRoad.xy * vec2(2.0, 9.0)); s.alpha = vDist > 230.0 ? 0.0 : step(0.5, t.a) * step(0.42, w + 0.3 * smoothstep(20.0, 60.0, vDist)); s.color *= 0.86 + 0.2 * w; s.glow = s.color * roadRetro() * 0.16; s.gloss = uWet * 0.35; }
  else if (k == 28) { s.glow = s.color * roadRetro() * 1.7 * smoothstep(3.0, 14.0, vDist) + s.color * 0.03; }
  else if (k == 29) { // retaining wall of stone blocks laid on the diamond, with moss
    vec2 p = vec2(vUv2.x, vRoad.z); float near = 1.0 - smoothstep(35.0, 130.0, vDist);
    vec2 q = vec2(p.x + p.y, p.x - p.y) * 1.55 + (vnoise(p * 1.3) - 0.5) * 0.35, cell = floor(q), f = fract(q); float e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    s.color *= mix(1.0, 0.72 + 0.56 * hash(cell), 0.25 + 0.75 * near); s.color *= mix(1.0, mix(0.42, 1.0, smoothstep(0.02, 0.13, e)), near);
    float moss = smoothstep(0.42, 0.68, fbm(p * vec2(0.22, 0.5) + 5.0) + 0.22 * smoothstep(0.8, 0.0, p.y));
    s.color = mix(s.color, vec3(0.13, 0.2, 0.09) * (0.7 + 0.7 * vnoise(p * 3.0)), moss * 0.8); s.color *= 1.0 - 0.4 * smoothstep(0.6, 0.85, vnoise(vec2(p.x * 1.1, p.y * 0.2)));
  }
  else if (k == 30) { // the green-white sodium murk under another road
    float S = vUv2.x, t = vUv2.y; s.color *= 0.75 + 0.5 * fbm(vec2(S * 0.1, t * 0.4)); s.color *= 1.0 - 0.45 * roadBar(mod(S, 5.0) - 2.5, 0.12);
    float r = length(vec2(mod(S + 4.0, 8.0) - 4.0, t - 0.0) * vec2(0.5, 0.42)); s.glow = vec3(0.5, 0.78, 0.36) * exp(-r * r * 0.55) * vInfo.x * 1.4 * (0.7 + 0.6 * fbm(vec2(S, t) * 0.6));
  }
  else if (k == 31) { s.color *= 0.7 + 0.6 * fbm(vRoad.xy * vec2(0.3, 0.9)); }
  else if (k == 34) { // a street lamp's glass: seed is its turn to go out at dawn, the same as its glow's
    float on = 1.0 - smoothstep(0.0, 0.03, uLampsOut - 0.03 - 0.94 * vInfo.y); s.glow *= on; s.color = mix(vec3(0.5, 0.54, 0.56), s.color, on); s.drift = 0.3;
  }
  else if (k == 32) { s.glow = vTint * vInfo.x; }
  else if (k == 35) { // ivy on a wall, or a clipped hedge (seed 1): three flat tones of leaf, the wall showing through where it hasn't reached
    float S = vUv2.x, h = vRoad.z, near = 1.0 - smoothstep(30.0, 120.0, vDist), hedge = step(0.5, vInfo.y);
    vec2 p = vec2(S * 5.5, h * 6.5), c = floor(p), f = fract(p) - 0.5; f += (vec2(hash(c), hash(c + 5.0)) - 0.5) * 0.5; float leaf = 1.0 - smoothstep(0.3, 0.62, length(f * vec2(1.0, 1.25)));
    float mass = texture(tPaint, vec2(S * 0.055, 0.37 + h * 0.11), -0.5).r + (texture(tPaint, vec2(S * 0.31, h * 0.4)).g - 0.5) * 0.7, reach = mass + h * 0.42 - 0.62;
    s.alpha = max(hedge, step(0.0, reach + (leaf - 0.5) * 0.16 * near));
    float lit = mass * 0.7 + h * 0.34 + (leaf - 0.5) * 0.34 * near + (hash(c + 2.0) - 0.5) * 0.2 * near; s.color *= mix(vec3(0.4, 0.46, 0.62), vec3(1.0), smoothstep(0.42, 0.47, lit)); s.color *= mix(vec3(1.0), vec3(1.75, 1.6, 1.15), smoothstep(0.78, 0.84, lit)); s.drift = 0.12;
  }
  else if (k == 33) { s.glow = s.color * vInfo.x * 2.4 * step(fract(uTime * 1.1 + vInfo.y), 0.55); }
}
`;
