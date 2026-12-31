/**
 * Kinds 40–59: windows, shopfronts, neon, steel, the bay. See generic.ts for the rules.
 * Building fronts (40–43) take uv in CELLS: one bay by one storey, so a window is never cut in half (40 may also be used in metres / (2.4, 3.2)).
 * vInfo.x is a level (0–1) whose meaning each kind explains, vInfo.y the building's seed.
 * Everything fine fades to its own average as it gets smaller than a pixel or two, so nothing crawls at speed.
 */
export const SURF_CITY = /* glsl */ `
uniform sampler2D tCity;
/** The building's own number, whole, so a hash of it can't flicker from pixel to pixel. */
float cSeed() { return floor(vInfo.y * 255.0 + 0.5); }
/** A box with soft edges a pixel wide. */
float cBox(vec2 f, vec2 lo, vec2 hi, vec2 w) { vec2 a = smoothstep(lo - w, lo + w, f) * (1.0 - smoothstep(hi - w, hi + w, f)); return a.x * a.y; }
/** Repeating lines: x in line spacings, k = share that is line. Averages out when too fine. */
float cLines(float x, float k) { float w = fwidth(x), f = abs(fract(x) - 0.5) * 2.0; return mix(smoothstep(1.0 - k - w * 1.5, 1.0 - k + w * 1.5, f), k, smoothstep(0.3, 0.8, w)); }
/** Colour of a room's light: mostly lamp amber and paper-shade gold, some tube white, a rare odd one. lean 0 = homes, 1 = offices. */
vec3 cRoom(float h, float lean) {
  h = clamp(h * 0.8 + lean * 0.42 - 0.06, 0.0, 0.999);
  if (h < 0.42) return vec3(1.0, 0.58, 0.22);
  if (h < 0.66) return vec3(1.0, 0.76, 0.42);
  if (h < 0.86) return vec3(0.86, 0.95, 0.74);
  if (h < 0.95) return vec3(0.62, 0.86, 0.98);
  return vec3(1.0, 0.42, 0.4);
}
/** Street light rising up a wall from below the viaduct, and rain-stains coming down it. */
void cWall(inout Surf s, vec2 m) {
  float up = exp(-max(0.0, vRoad.z + 14.0) * 0.085), sd = cSeed() / 255.0;
  vec3 street = mix(vec3(1.0, 0.5, 0.2), sd > 0.72 ? vec3(0.95, 0.28, 0.42) : sd < 0.2 ? vec3(0.3, 0.75, 0.75) : vec3(1.0, 0.58, 0.26), 0.7);
  s.glow = s.color * street * up * 0.8;
  float streak = vnoise(vec2(m.x * 1.3 + sd * 90.0, m.y * 0.09)) * (1.0 - smoothstep(60.0, 220.0, vDist));
  s.color *= 1.0 - 0.32 * smoothstep(0.45, 0.85, streak);
  s.color = mix(s.color, s.color * vec3(0.72, 0.8, 1.12), smoothstep(0.3, 0.8, fbm(m * 0.06 + sd * 31.0)) * 0.7);
}
/** Dark glass still holds some sky. */
vec3 cGlass(float h) { return mix(vec3(0.08, 0.13, 0.24), vec3(0.2, 0.27, 0.42), h); }
/** The low sun in the panes, at dawn. */
float cGlint(vec3 n, float h) { vec3 v = normalize(vWorld - cameraPosition); return smoothstep(0.75, 0.97, dot(reflect(v, normalize(n + (h - 0.5) * 0.12)), uKeyDir)) * (1.0 - uElectric); }

/** Somebody at the window, waist up: x in people-widths, y 0–1 up the pane. */
float cPeople(vec2 q, float sd, float share) {
  float i = floor(q.x), h = hash(vec2(i, sd)); if (h > share) return 0.0; float k = h / share, top = 0.42 + 0.14 * k; vec2 p = vec2((fract(q.x) - 0.5 + (k - 0.5) * 0.36) * 1.5, q.y - top);
  float head = smoothstep(0.155, 0.13, length(p * vec2(1.0, 0.82))), body = smoothstep(0.37, 0.33, max(abs(p.x), length(vec2(max(0.0, abs(p.x) - 0.16), max(0.0, p.y + 0.36))) + 0.16));
  return max(head, body * step(p.y, 0.0));
}
/** Rows of windows. style: how much of the bay and storey is glass; ribbon joins them up sideways. */
void cFront(inout Surf s, vec2 g, vec4 pane, float lean, float ribbon) {
  vec2 w = fwidth(g), c = floor(g), f = fract(g); float sd = cSeed(), px = max(w.x, w.y), fine = 1.0 - smoothstep(0.22, 0.6, px);
  float h = hash(c + sd * 1.7), h2 = hash(c * 1.31 + sd + 40.0), row = hash(vec2(c.y * 3.1, sd * 0.77));
  // Offices go dark a floor at a time, homes a room at a time.
  float want = clamp(uWindows * 1.15 + (vInfo.x - 0.5) * 0.5, 0.03, 0.95), floorOn = step(row, want * 0.8 + 0.04);
  float block = hash(vec2(floor(c.x / 3.0), c.y) + sd * 2.3), stair = step(hash(vec2(c.x * 1.7, sd + 61.0)), 0.07) * (1.0 - ribbon);
  want *= mix(0.45 + 0.6 * hash(vec2(sd, 17.0)), 1.0, ribbon); // some blocks are up late, some are asleep
  float on = mix(step(h, want * 0.92), floorOn * step(block, 0.93) + (1.0 - floorOn) * step(block, 0.05 + want * 0.06), ribbon);
  float hue = hash(vec2(ribbon > 0.5 ? row * 90.0 : h * 77.0, sd)); vec3 room = cRoom(mix(hue, hash(vec2(sd, 3.0)), 0.35), lean);
  on = max(on, stair); room = mix(room, vec3(0.5, 0.66, 0.6), stair * 0.8); // a stairwell burns all night, top to bottom
  vec2 lo = pane.xy, hi = pane.zw; if (ribbon > 0.5) { lo.x = 0.0; hi.x = 1.0; }
  vec2 a = clamp(w * 0.75, 0.0, 0.3); float glass = cBox(f, lo, hi, a);
  if (ribbon > 0.5) glass *= 1.0 - (1.0 - smoothstep(0.035, 0.035 + a.x * 2.0, min(f.x, 1.0 - f.x))) * 0.75 * fine;
  else glass *= 1.0 - (1.0 - smoothstep(0.02, 0.02 + a.x, abs(f.x - 0.5))) * step(0.5, h2) * 0.8 * fine;
  vec2 q = (f - lo) / (hi - lo);
  // Inside: a bright ceiling, furniture and people against it, a curtain drawn across part of it.
  float inside = 0.62 + 0.38 * smoothstep(0.1, 0.95, q.y) - 0.3 * smoothstep(0.3, 0.05, q.y) * fine;
  if (ribbon > 0.5) { // rows of tubes going back into the room, cupboards along the sill, some blinds let down
    float tubes = 0.0; for (int i = 0; i < 3; i++) { float y = 0.93 - float(i) * 0.085; tubes += smoothstep(0.022, 0.008, abs(q.y - y)) * step(0.16 + float(i) * 0.05, abs(fract(g.x * (1.0 + float(i) * 0.5) + 0.5) - 0.5) * -1.0 + 0.5); }
    float shade2 = step(0.55, h2) * step(1.0 - (h2 - 0.55) * 1.6, q.y); inside = mix(inside * 0.86 + tubes * 0.6, 0.66 + 0.16 * cLines(q.y * 13.0, 0.4), shade2) * (0.84 + 0.3 * h);
    inside *= 1.0 - 0.5 * step(q.y, 0.1 + 0.2 * step(0.4, hash(vec2(floor(g.x * 2.0), c.y) + sd)) * h2);
    inside = mix(1.0, inside, fine);
  }
  inside *= 1.0 - 0.72 * cPeople(vec2(g.x * mix(1.0, 2.6, ribbon), q.y), c.y * 3.0 + sd, mix(0.14, 0.2, ribbon)) * fine;
  float drawn = step(q.x, h2 * 1.3 - 0.35) + step(1.0 - h2 * 0.9 + 0.3, q.x);
  inside = mix(inside, 0.55 + 0.12 * sin(q.x * 40.0), min(1.0, drawn) * (1.0 - ribbon) * fine);
  float level = (0.5 + 0.5 * h2) * mix(0.9, 0.78, ribbon);
  vec3 lit = room * level * mix(0.72, inside, fine);
  s.color = mix(s.color, cGlass(h) * (0.8 + 0.4 * q.y), glass);
  s.color = mix(s.color, vec3(1.3, 0.95, 0.6), glass * cGlint(s.n, h) * 0.8);
  s.glow = mix(s.glow, lit * on, glass);
  // A sill catches light from the window under it.
  s.glow += room * on * 0.08 * (1.0 - glass) * fine;
}

void surfCity(int k, inout Surf s) {
  vec2 m = abs(s.n.y) > 0.7 ? vLocal.xz : vec2(vRoad.x + vRoad.y, vRoad.z);
  if (k == 40) { cWall(s, m); cFront(s, vUv2, vec4(0.2, 0.26, 0.8, 0.8), 0.35, 0.0); }
  else if (k == 41) { cWall(s, m); cFront(s, vUv2, vec4(0.0, 0.3, 1.0, 0.86), 0.95, 1.0); }
  else if (k == 42) { // flats: a deep balcony per storey, a sliding door, washing, the outdoor half of an air-conditioner
    cWall(s, m); vec3 wall = s.color, rise = s.glow; vec2 g = vUv2, w = fwidth(g), c = floor(g), f = fract(g); float sd = cSeed(), fine = 1.0 - smoothstep(0.12, 0.4, max(w.x, w.y));
    float h = hash(c + sd * 1.7), h2 = hash(c * 1.7 + sd + 9.0); vec2 a = clamp(w * 0.75, 0.0, 0.3);
    float open = cBox(f, vec2(0.05, 0.4), vec2(0.95, 0.9), a), door = cBox(f, vec2(0.17, 0.3), vec2(0.7, 0.8), a), on = step(h, clamp(uWindows * 1.05 + (vInfo.x - 0.5) * 0.5, 0.05, 0.9));
    vec3 room = cRoom(h2, 0.02); if (hash(c + 3.3 + sd) > 0.8) room *= mix(vec3(1.0), h2 > 0.5 ? vec3(0.55, 0.95, 0.6) : vec3(1.0, 0.6, 0.55), 0.8); // coloured curtains
    float fold = 0.8 + 0.2 * sin(f.x * 95.0) * fine, slit = 1.0 - 0.6 * (1.0 - smoothstep(0.012, 0.03, abs(f.x - 0.435))) * fine;
    s.color = mix(wall, wall * 0.42, open); s.color = mix(s.color, cGlass(h), door * open);
    s.glow = mix(rise, rise * 0.5 + room * on * 0.14, open); s.glow = mix(s.glow, room * on * (0.6 + 0.4 * h2) * fold * slit * (0.7 + 0.5 * smoothstep(0.4, 0.8, f.y)), door * open);
    // washing left out
    float n = floor(f.x * 9.0), peg = hash(vec2(n, c.y * 7.0 + c.x) + sd), cloth = step(0.62, h2) * step(0.35, peg) * cBox(vec2(fract(f.x * 9.0), f.y), vec2(0.1, 0.5 + 0.12 * peg), vec2(0.9, 0.8), a * vec2(9.0, 1.0)) * step(0.1, f.x) * step(f.x, 0.8) * fine;
    vec3 dye = peg > 0.85 ? vec3(0.75, 0.25, 0.2) : peg > 0.7 ? vec3(0.25, 0.4, 0.7) : peg > 0.6 ? vec3(0.85, 0.65, 0.3) : vec3(0.85, 0.85, 0.82);
    s.color = mix(s.color, dye * 0.8, cloth); s.glow = mix(s.glow, dye * room * on * 0.28, cloth);
    // the railing: solid on some blocks, bars on others
    float bars = mod(sd, 3.0) < 1.0 ? mix(0.45, cLines(g.x * 14.0, 0.45), 1.0) * step(0.08, f.y) : 0.0, rail = cBox(f, vec2(-0.1, 0.0), vec2(1.1, 0.4), a);
    vec3 front = wall * 1.12; if (mod(sd, 3.0) < 1.0) { s.color = mix(s.color, wall * 0.7, rail * bars); s.color = mix(s.color, front, cBox(f, vec2(-0.1, -0.1), vec2(1.1, 0.1), a) + cBox(f, vec2(-0.1, 0.37), vec2(1.1, 0.41), a)); s.glow *= 1.0 - rail * bars * 0.6; }
    else { s.color = mix(s.color, front, rail); s.glow = mix(s.glow, rise + room * on * 0.04, rail); }
    s.color *= 1.0 - 0.35 * cBox(f, vec2(0.76, 0.4), vec2(0.92, 0.55), a) * step(0.4, h); 
  }
  else if (k == 43) { // a storey each for a bar, a cram school, a karaoke box, somebody's stockroom: panes, paper on the glass, a coloured band under it
    cWall(s, m); vec2 g = vUv2, w = fwidth(g), c = floor(g), f = fract(g), a = clamp(w * 0.75, 0.0, 0.3); float sd = cSeed(), r = hash(vec2(c.y, sd)), r2 = hash(vec2(c.y + 31.0, sd * 1.3)), fine = 1.0 - smoothstep(0.1, 0.35, max(w.x * 0.4, w.y));
    float on = step(r, clamp(uWindows * 0.7 + 0.24 + (vInfo.x - 0.5) * 0.4, 0.1, 0.9)), n = 2.0 + floor(r2 * 3.0); int trade = int(floor(r2 * 37.0)) % 6;
    vec2 q = vec2((f.x - 0.07) / 0.86, (f.y - 0.3) / 0.54); float px = q.x * n, pane = floor(px), ph = hash(vec2(pane + c.x * 9.0, c.y * 5.0 + sd));
    // 0 amber bar, 1 white schoolroom, 2 pink, 3 blue-green, 4 orange diner, 5 dim stockroom
    vec3 room = trade == 0 ? vec3(1.0, 0.52, 0.18) : trade == 1 ? vec3(0.9, 0.96, 0.8) : trade == 2 ? vec3(1.0, 0.26, 0.44) : trade == 3 ? vec3(0.24, 0.8, 0.78) : trade == 4 ? vec3(1.0, 0.68, 0.32) : vec3(0.7, 0.62, 0.4);
    float power = trade == 1 ? 0.92 : trade == 5 ? 0.34 : 0.72;
    float glass = cBox(f, vec2(0.07, 0.3), vec2(0.93, 0.84), a), frame = 1.0 - smoothstep(0.03, 0.03 + w.x * n * 1.5, min(fract(px), 1.0 - fract(px)));
    float deep = 0.55 + 0.45 * smoothstep(0.0, 0.9, q.y); // brightest under the ceiling
    if (trade == 0 || trade == 4) deep = 0.42 + 0.9 * smoothstep(0.5, 0.05, length((vec2(fract(px * 1.5), q.y) - vec2(0.5, 0.72)) * vec2(0.8, 1.0))); // shades over the tables
    if (trade == 1) deep += 0.4 * smoothstep(0.04, 0.0, abs(q.y - 0.86) - 0.02) * fine;
    // Drawn blinds, curtains half pulled, notices stuck to the glass.
    float blind = step(ph, 0.3) * step(0.15 + ph * 1.4, q.y); deep = mix(deep, 0.5 + 0.12 * cLines(q.y * 11.0, 0.4), blind * (trade == 2 || trade == 3 ? 0.0 : 1.0));
    if (trade == 2 || trade == 3) deep = 0.5 + 0.35 * smoothstep(0.8, 0.1, abs(fract(px) - 0.5) * 2.0) + 0.15 * sin(q.x * 60.0) * fine;
    float paper = step(0.72, ph) * cBox(vec2(fract(px), q.y), vec2(0.18, 0.12 + 0.2 * ph), vec2(0.62, 0.66), vec2(0.03)); vec3 sheet = ph > 0.9 ? vec3(0.9, 0.24, 0.14) : ph > 0.81 ? vec3(0.95, 0.75, 0.25) : vec3(0.92, 0.88, 0.76);
    deep *= 1.0 - 0.7 * cPeople(vec2(g.x * n * 1.7, q.y), c.y * 7.0 + sd, trade == 1 ? 0.4 : 0.24) * (1.0 - blind) * fine; deep *= 1.0 - 0.45 * smoothstep(0.2, 0.12, q.y) * fine;
    vec3 lit = room * mix(0.7, deep, fine) * power * (0.8 + 0.4 * ph); lit = mix(lit, sheet * mix(0.45, 0.8, room.g), paper * fine);
    s.color = mix(s.color, cGlass(r2), glass); s.color = mix(s.color, vec3(1.3, 0.95, 0.6), glass * cGlint(s.n, r) * 0.8); s.color = mix(s.color, sheet * 0.5, paper * glass * fine * (1.0 - on));
    s.glow = mix(s.glow, lit * on * (1.0 - 0.85 * frame * fine), glass); s.glow += room * on * 0.07 * (1.0 - glass) * fine;
    float band = cBox(f, vec2(0.04, 0.05), vec2(0.96, 0.2), a) * step(0.55, fract(r2 * 7.0));
    vec3 dye = r > 0.66 ? vec3(0.62, 0.14, 0.1) : r > 0.33 ? vec3(0.1, 0.34, 0.34) : vec3(0.78, 0.5, 0.18);
    s.color = mix(s.color, dye, band * 0.8); s.glow = mix(s.glow, dye * on * 0.3, band);
  }
  else if (k == 44) { // a sign off the sheet; vInfo.x = how lit
    vec4 t = texture(tCity, vUv2); float flick = vInfo.y > 0.985 ? 0.6 + 0.4 * step(0.3, hash(vec2(floor(uTime * 9.0), 1.0))) : 1.0;
    s.alpha = t.a; s.color = t.rgb / max(t.a, 0.3) * 0.55; s.glow = t.rgb * vInfo.x * 1.15 * flick * (0.94 + 0.12 * vnoise(vUv2 * vec2(90.0, 45.0))); s.drift = 0.35;
  }
  else if (k == 45) { // stairs up the outside: uv = (0–1 across, storeys)
    cWall(s, m); vec2 g = vUv2, w = fwidth(g), f = fract(g); vec2 a = clamp(w * 0.75, 0.0, 0.3); float up = mod(floor(g.y), 2.0) < 0.5 ? f.x : 1.0 - f.x, fine = 1.0 - smoothstep(0.1, 0.35, w.y);
    vec3 steel = s.color; float lamp = exp(-length((f - vec2(0.5, 0.82)) * vec2(1.4, 2.2)) * 3.2), on = step(hash(vec2(floor(g.y), cSeed())), 0.8);
    s.color = steel * 0.34; s.glow = vec3(0.75, 1.0, 0.72) * lamp * 0.75 * on;
    float line = smoothstep(0.09 + a.y, 0.09 - a.y, abs(f.y - 0.12 - up * 0.76)), rail = smoothstep(0.02 + a.y, 0.02 - a.y, abs(f.y - 0.36 - up * 0.76)), slab = 1.0 - smoothstep(0.07, 0.07 + a.y, f.y);
    float solid = max(max(line, rail * fine), max(slab, step(abs(f.x - 0.5), 0.5) * step(0.46, abs(f.x - 0.5)))); s.color = mix(s.color, steel, solid); s.glow *= 1.0 - solid * 0.75;
  }
  else if (k == 46) { // corrugated sheet, rust running from the fixings. uv metres
    cWall(s, m); float rib = cLines(vUv2.x * 1.6, 0.5); s.color *= 0.86 + 0.22 * rib;
    float rust = smoothstep(0.5, 0.85, vnoise(vec2(vUv2.x * 0.7 + vInfo.y * 50.0, vUv2.y * 0.12))) * smoothstep(0.35, 0.65, vnoise(vUv2 * 0.35 + vInfo.y * 9.0));
    s.color = mix(s.color, vec3(0.34, 0.15, 0.1), rust * 0.65); s.color *= 1.0 - 0.25 * cLines(vUv2.y / 3.6, 0.03);
  }
  else if (k == 47) { // stacked containers. uv = whole boxes: 1 along by 1 up
    vec2 g = vUv2, c = floor(g), f = fract(g), w = clamp(fwidth(g), 0.0, 0.4); float h = hash(c + cSeed() * 0.75), h2 = hash(c * 1.9 + cSeed() * 0.31 + 5.0), near = 1.0 - smoothstep(0.05, 0.25, w.y);
    vec3 p = h < 0.24 ? vec3(0.56, 0.16, 0.1) : h < 0.42 ? vec3(0.12, 0.3, 0.46) : h < 0.58 ? vec3(0.7, 0.38, 0.12) : h < 0.72 ? vec3(0.1, 0.38, 0.34) : h < 0.84 ? vec3(0.66, 0.62, 0.5) : h < 0.93 ? vec3(0.28, 0.2, 0.36) : vec3(0.72, 0.55, 0.16);
    p *= 0.8 + 0.35 * h2; s.color = mix(p, p * vTint * 1.8, 0.35);
    s.color *= 0.8 + 0.3 * cLines(g.x * 26.0 * max(1.0, vInfo.x * 1.0), 0.5);
    float edge = 1.0 - cBox(f, vec2(0.012, 0.045), vec2(0.988, 0.955), w * 0.6 + 0.004); s.color *= 1.0 - 0.55 * edge;
    // A stripe and a block where a line's name would be, never letters.
    if (h2 > 0.55) s.color = mix(s.color, vec3(0.8, 0.76, 0.66), 0.7 * near * cBox(f, vec2(0.08, 0.6), vec2(0.2 + 0.25 * h2, 0.78), w * 0.6));
    s.glow = s.color * vec3(1.0, 0.55, 0.24) * 0.32 * exp(-max(0.0, vRoad.z + 12.0) * 0.12); s.drift = 1.2;
  }
  else if (k == 48) { // steel lattice, cut out. uv = panels; vInfo.x = lit from below
    vec2 g = vUv2, f = fract(g), w = fwidth(g); float t = 0.085, d = min(abs(f.x - f.y), abs(1.0 - f.x - f.y)) * 0.707, e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)), px = max(w.x, w.y);
    float bar = max(step(d, t * 0.62 + px * 0.3), step(e, t * 0.5 + px * 0.35)); s.alpha = px > 0.5 ? 1.0 : bar; s.color *= px > 0.5 ? 0.75 : 1.0;
    s.glow = vTint * vInfo.x * vec3(1.0, 0.62, 0.36) * (0.55 + 0.45 * vnoise(vec2(vRoad.z * 0.13, vInfo.y * 9.0)));
  }
  else if (k == 49) { // a train: uv = (carriage length in doors, 0–1 up)
    vec2 g = vUv2, f = vec2(fract(g.x), g.y), w = clamp(fwidth(g), 0.0, 0.4); float win = cBox(f, vec2(0.3, 0.42), vec2(0.96, 0.8), w * 0.7), door = cBox(f, vec2(0.08, 0.42), vec2(0.22, 0.78), w * 0.7);
    vec3 body = mix(vec3(0.62, 0.63, 0.64), vTint, step(0.2, g.y) * step(g.y, 0.34) + step(0.86, g.y)); s.color = body;
    float heads = smoothstep(0.02, -0.02, g.y - 0.5 - 0.09 * sin(g.x * 23.0) * step(0.35, hash(vec2(floor(g.x * 4.0), cSeed()))));
    s.glow = body * 0.1 + vec3(1.0, 0.93, 0.68) * (win + door) * (0.95 - 0.5 * heads);
  }
  else if (k == 50 ) { // the bay at night. vInfo.x: 1 = lights along the far shore lie on it
    vec3 v = vWorld - cameraPosition; float dist = length(v); v /= dist; vec2 p = vWorld.xz; float t = uTime * 0.35, soft = 1.0 - smoothstep(80.0, 500.0, dist);
    vec2 e = normalize(vec2(v.x, v.z)), side = vec2(-e.y, e.x); vec2 q = vec2(dot(p, side), dot(p, e));
    float swell = fbm(p * 0.045 + vec2(t * 0.3, t * 0.2)), chop = vnoise(p * vec2(0.5, 0.62) + vec2(t, -t * 0.8)) * 0.6 + vnoise(p * 1.3 - t) * 0.4;
    float graze = pow(1.0 - clamp(-v.y, 0.0, 1.0), 5.0); vec3 deep = uAmbDown * vec3(0.18, 0.3, 0.42) + uAmbUp * 0.16;
    vec3 sky = mix(uMid, uHaze, 0.35 + 0.6 * graze); vec3 c = mix(deep, sky * 0.9, 0.18 + 0.72 * graze * (0.75 + 0.5 * swell));
    c *= 0.84 + 0.32 * smoothstep(0.35, 0.65, mix(0.5, chop, soft)); c = mix(c, c * vec3(0.72, 0.9, 1.12), smoothstep(0.4, 0.7, swell));
    // The moon's road, broken up by the chop.
    vec2 md = normalize(uKeyDir.xz + 1e-4); float az = dot(e, md), path = smoothstep(0.93, 1.0, az), spark = step(0.62 - path * 0.16, mix(0.5, chop, 0.25 + 0.75 * soft)) + 0.35;
    vec3 gl = uKey * path * path * spark * 0.42 * (0.4 + graze) / max(uElectric, 0.2);
    // Shore lights a mile off: columns that hang from the horizon, always at the same bearing.
    float a = atan(e.x, -e.y) * 60.0, col = floor(a), cf = fract(a) - 0.5, hh = hash(vec2(col, 7.0)), len = 0.02 + 0.09 * hash(vec2(col, 11.0));
    float down = -v.y, wig = (vnoise(vec2(down * 420.0, t * 2.0 + col)) - 0.5) * 0.9, broke = 0.35 + 0.65 * step(0.42, vnoise(vec2(down * 700.0 / (0.3 + down * 9.0), col * 3.0 + t * 1.5)));
    float line = smoothstep(0.34, 0.05, abs(cf + wig * smoothstep(0.0, 0.08, down))) * step(0.42, hh) * exp(-down / len) * broke;
    vec3 hue = hh < 0.72 ? vec3(1.0, 0.56, 0.24) : hh < 0.86 ? vec3(1.0, 0.8, 0.5) : hh < 0.94 ? vec3(0.4, 0.85, 0.75) : vec3(1.0, 0.25, 0.2);
    gl += hue * line * 0.62 * vInfo.x * uElectric;
    // It has done its own lighting: divide out what main() is about to put on.
    vec3 lamps = uAmbUp * 0.97 + uKey * smoothstep(0.0, 0.2, uKeyDir.y);
    s.color = c / max(lamps, vec3(0.03)); s.glow = gl; s.drift = 0.0; s.n = vec3(0.0, 1.0, 0.0);
  }
  else if (k == 51) { // the town under the viaduct: roofs, and streets with their lamps on
    vec2 p = vWorld.xz * mat2(0.94, 0.34, -0.34, 0.94), g = p / vec2(34.0, 21.0), f = abs(fract(g) - 0.5), c = floor(g); vec2 w = fwidth(g);
    float street = max(smoothstep(0.38 - w.x, 0.44 + w.x, f.x), smoothstep(0.36 - w.y, 0.43 + w.y, f.y)), h = hash(c);
    float pool = vnoise(p * 0.11) * 0.6 + vnoise(p * 0.33) * 0.4; vec3 roof = mix(vec3(0.16, 0.17, 0.27), vec3(0.3, 0.2, 0.24), h) * (0.7 + 0.5 * hash(floor(p / 7.0)));
    s.color = mix(roof, vec3(0.2, 0.19, 0.24), street); s.glow = vec3(1.0, 0.55, 0.24) * street * step(0.3, hash(c * 1.7 + (f.x > f.y ? 0.0 : 9.0))) * (0.1 + 0.5 * smoothstep(0.45, 0.75, pool)) * (hash(c + 4.0) > 0.8 ? vec3(0.7, 1.2, 1.6) : vec3(1.0));
    s.drift = 0.0;
  }
  else if (k == 58) { // painted steel, floodlit from the deck and from each cross-beam; plates and seams
    float h = vRoad.z, up = exp(-max(0.0, h) * 0.05) * 0.95 + 0.55 * exp(-max(0.0, h - 17.0) * 0.075) * step(17.0, h) + 0.5 * exp(-max(0.0, h - 44.0) * 0.09) * step(44.0, h); up = mix(0.25, up, step(0.0, h));
    float seam = max(1.0 - smoothstep(0.0, 0.05 + fwidth(h), abs(fract(h / 5.5) - 0.5) * 5.5), 0.0); s.color *= 1.0 - 0.3 * seam * exp(-vDist * 0.01);
    s.glow = vTint * mix(vec3(1.0, 0.78, 0.55), vec3(0.8, 0.95, 1.05), step(0.7, vTint.b)) * up * vInfo.x * (0.8 + 0.4 * vnoise(vec2(h * 0.2, cSeed()))); }
  else if (k == 57) { // a yard: old concrete, painted lanes, pools of flood light
    vec2 p = vWorld.xz; float pool = smoothstep(0.42, 0.75, vnoise(p * 0.028 + 3.0)); s.color *= 0.75 + 0.4 * vnoise(p * 0.19); s.glow = vec3(1.0, 0.56, 0.26) * (0.05 + 0.3 * pool) * s.color * 2.0;
    s.color = mix(s.color, vec3(0.7, 0.62, 0.4), 0.5 * cLines(vRoad.y / 9.0, 0.02));
  }
  else if (k == 52) { cWall(s, m); float row = cLines(vUv2.y * 3.0, 0.35); s.color *= (0.82 + 0.3 * cLines(vUv2.x * 3.2, 0.5)) * (1.0 - 0.3 * row); s.glow = s.glow * 0.4 + vTint * vInfo.x; }
  else if (k == 53) { float b = smoothstep(0.25, 0.85, 0.5 + 0.5 * sin(uTime * 2.4 + vInfo.y * 40.0)); s.glow = vTint * (0.25 + 1.6 * b); } // aircraft warning lamps
  else if (k == 54) { cWall(s, m); s.color *= 0.9 + 0.2 * vnoise(m * 0.8 + vInfo.y * 60.0); s.glow += vTint * vInfo.x; }
  else if (k == 55) { s.color = mix(s.color, vec3(0.42, 0.12, 0.1), 1.0 - smoothstep(-0.02, 0.02, vUv2.y - 0.24)); s.color *= 0.85 + 0.25 * vnoise(vUv2 * vec2(9.0, 3.0)); } // a ship's side: boot-topping under
  else if (k == 56) { // trees between buildings: clumps of brushmarks, lit from under
    float leaf = vnoise(m * 1.1 + vLocal.y * 0.7) * 0.6 + vnoise(m * 2.9 - vLocal.y) * 0.4; s.color *= 0.55 + 0.95 * smoothstep(0.3, 0.75, leaf);
    s.glow = vTint * vec3(1.0, 0.8, 0.35) * vInfo.x * smoothstep(0.35, 0.8, leaf) * exp(-max(0.0, vRoad.z + 10.0) * 0.1);
  }
}
`;
