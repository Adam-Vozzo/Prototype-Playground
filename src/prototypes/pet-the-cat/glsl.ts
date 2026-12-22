/** Shader pieces shared by the fur, the eyes and the room, so they all sit in the same light. */

/** Sun through the window. Must match tools/cat/room.py, which bakes the same light into the room. */
export const WINDOW = { x: -230, z0: -125, z1: 45, y0: 78, y1: 214, cols: 3, rows: 2, bar: 4.5 };
export const SUN = (() => {
  const v = [-1, 0.66, -0.34];
  const l = Math.hypot(...v);
  return v.map((c) => c / l) as [number, number, number];
})();

const f = (n: number) => n.toFixed(4);

export const LIGHT = /* glsl */ `
  const vec3 SUN = vec3(${SUN.map(f).join(',')});
  const vec3 SUN_COL = vec3(2.45, 2.12, 1.70);
  const vec3 SKY_COL = vec3(0.92, 1.0, 1.12);
  const vec3 WIN = vec3(${f(WINDOW.x)}, ${f((WINDOW.y0 + WINDOW.y1) / 2)}, ${f((WINDOW.z0 + WINDOW.z1) / 2)});
  uniform highp sampler2DShadow uShadow;
  uniform mat4 uShadowMat;
  uniform float uSun;

  float band(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) - smoothstep(b - s, b + s, x); }

  /** Sunlight arriving through the panes, softening with distance from the frame. */
  float windowSun(vec3 p) {
    float t = (p.x - (${f(WINDOW.x)})) / -SUN.x;
    if (t < 0.0) return 0.0;
    vec3 q = p + SUN * t;
    float s = 0.35 + t * 0.0068;
    float z = band(q.z, ${f(WINDOW.z0)}, ${f(WINDOW.z1)}, s), y = band(q.y, ${f(WINDOW.y0)}, ${f(WINDOW.y1)}, s);
    float w = ${f((WINDOW.z1 - WINDOW.z0) / WINDOW.cols)}, h = ${f((WINDOW.y1 - WINDOW.y0) / WINDOW.rows)};
    float bz = abs(mod(q.z - (${f(WINDOW.z0)}) + w * 0.5, w) - w * 0.5), by = abs(mod(q.y - (${f(WINDOW.y0)}) + h * 0.5, h) - h * 0.5);
    z *= smoothstep(${f(WINDOW.bar / 2)} - s, ${f(WINDOW.bar / 2)} + s, bz);
    y *= smoothstep(${f(WINDOW.bar / 2)} - s, ${f(WINDOW.bar / 2)} + s, by);
    return z * y * uSun;
  }

  float noise1(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

  /** 1 = lit, 0 = in the cat's own shadow. */
  float catShadow(vec3 p, float bias) {
    vec4 s = uShadowMat * vec4(p, 1.0);
    vec3 c = s.xyz * 0.5 + 0.5;
    if (c.x < 0.01 || c.y < 0.01 || c.x > 0.99 || c.y > 0.99 || c.z > 1.0) return 1.0;
    float sum = 0.0;
    for (int i = 0; i < 6; i++) {
      float r = sqrt((float(i) + 0.5) / 6.0) * 0.0042;
      float b = 0.6 + float(i) * 2.39996;
      sum += texture(uShadow, vec3(c.xy + vec2(cos(b), sin(b)) * r, c.z - bias));
    }
    return sum / 6.0;
  }

  /** Soft light in the room: the window's sky glow, white ceiling, warm bounce off the floor. */
  vec3 roomLight(vec3 n, vec3 p) {
    vec3 w = normalize(WIN - p);
    vec3 up = vec3(0.56, 0.55, 0.53), down = vec3(0.42, 0.31, 0.21), back = vec3(0.40, 0.37, 0.34);
    vec3 a = mix(down, up, n.y * 0.5 + 0.5);
    a = mix(a, back, 0.35 * (1.0 - abs(n.y)));
    float k = clamp((dot(n, w) + 0.45) / 1.45, 0.0, 1.0);
    return a * 0.72 + SKY_COL * k * k * 0.95;
  }

  /** Filmic curve (ACES fit) and sRGB, applied in every final shader. */
  vec3 grade(vec3 c) {
    c *= 0.64;
    c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
    return pow(c, vec3(1.0 / 2.2));
  }
`;

/** Vertex side: fetch the skinned cat and bend a hair out of it. */
export const HAIR = /* glsl */ `
  uniform highp sampler2D uPos;
  uniform highp sampler2D uFrame;
  uniform sampler2D uGroom;
  uniform vec4 uLen;      // short scale, long scale, length multiplier, lean angle
  uniform vec4 uLag;      // hair trailing behind movement (cat space), w: droop
  uniform float uTime;

  vec3 oct(vec2 e) {
    vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y));
    if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
    return normalize(v);
  }
  ivec2 cell(int i) { return ivec2(i & 127, i >> 7); }

  float furLength(vec2 l) { return (l.x * 2.5 * uLen.x + l.y * 10.0 * uLen.y) * uLen.z; }

  /**
   * One hair: rooted at p, growing off the skin and lying along the coat. groom.xy pushes the
   * lie of the coat (1 along it, sideways), groom.z squashes it. Returns the point at h (0..1).
   */
  vec3 hair(vec3 p, vec3 n, vec3 t, vec3 groom, float len, float h, float stray, out vec3 dir) {
    vec3 b = cross(n, t);
    vec2 c = vec2(1.0, stray * 0.55) + groom.xy;
    float cl = length(c);
    vec3 along = (t * c.x + b * c.y) / max(cl, 0.25);
    float lean = uLen.w * clamp(cl, 0.0, 1.35);
    lean = clamp(lean + groom.z * 0.75, 0.12, 1.42);
    float a = lean * (0.72 + 0.28 * h), a2 = lean * (0.72 + 0.62 * h);
    vec3 q = p + len * h * (n * cos(a) + along * sin(a));
    vec3 fall = (vec3(0.0, -1.0, 0.0) * uLag.w + uLag.xyz) * len * h * h;
    fall -= n * min(dot(fall, n), 0.0) * 0.85;
    q += fall;
    q.y = max(q.y, 0.12 + 0.12 * h);
    dir = normalize(n * cos(a2) + along * sin(a2) + fall / max(len, 0.01) * 0.8);
    return q;
  }
`;

/** Fragment side: light a hair (or bare skin). Everything is in world space. */
export const FUR_LIGHT = /* glsl */ `
  uniform vec4 uSheen;    // sheen strength, sharpness, undercoat darkness, transmission

  vec3 hairLight(vec3 p, vec3 n, vec3 t, vec3 v, vec3 albedo, float h, float ao, float sun) {
    float tl = dot(t, SUN), tv = dot(t, v), nl = dot(n, SUN);
    float stl = sqrt(max(0.0, 1.0 - tl * tl)), stv = sqrt(max(0.0, 1.0 - tv * tv));
    // light sinks into the coat: roots sit in the shade of the hairs above them
    // (pale fur scatters light instead of swallowing it, so its roots stay bright)
    float under = mix(uSheen.z, 0.66, smoothstep(0.15, 0.80, dot(albedo, vec3(0.3, 0.5, 0.2))));
    float depth = mix(under, 1.0, smoothstep(0.0, 0.9, h));
    float dif = clamp((nl + 0.32) / 1.32, 0.0, 1.0) * mix(1.0, stl, 0.55);
    float c = max(0.0, stl * stv - tl * tv);
    float gate = smoothstep(-0.25, 0.35, nl);
    float s1 = pow(c, uSheen.y), s2 = pow(c, uSheen.y * 0.22);
    vec3 spec = (vec3(1.0, 0.97, 0.92) * s1 * 0.42 + albedo * s2 * 0.55) * uSheen.x * gate;
    // fur glows when the window is behind it
    float back = pow(clamp(dot(-v, SUN) * 0.5 + 0.5, 0.0, 1.0), 5.0) * pow(1.0 - abs(dot(n, v)), 1.5) * (0.35 + 0.65 * h);
    vec3 col = (albedo * dif * 0.62 + spec * 0.34) * depth * SUN_COL * sun;
    col += (albedo * 0.75 + 0.12) * back * uSheen.w * SUN_COL * (0.25 + 0.75 * sun);
    vec3 amb = roomLight(normalize(n + t * 0.35), p);
    // window glow has a sheen of its own, stretched along the coat
    vec3 w = normalize(WIN - p);
    float wl = dot(t, w), wc = max(0.0, sqrt(max(0.0, 1.0 - wl * wl)) * stv - wl * tv);
    col += albedo * amb * depth * ao;
    // like velvet: hair pointing at you shows its shadowy side, hair pointing away shines
    col *= 1.0 - 0.30 * tv;
    col += SKY_COL * (0.05 * pow(wc, uSheen.y * 0.35)) * uSheen.x * depth * ao * smoothstep(-0.3, 0.6, dot(n, w));
    return col;
  }

  vec3 skinLight(vec3 p, vec3 n, vec3 v, vec3 albedo, float wet, float ao, float sun) {
    float nl = dot(n, SUN);
    vec3 wrap = clamp((vec3(nl) + vec3(0.5, 0.25, 0.18)) / vec3(1.5, 1.25, 1.18), 0.0, 1.0);
    vec3 col = albedo * wrap * SUN_COL * sun * 0.62 + albedo * roomLight(n, p) * ao;
    vec3 hv = normalize(SUN + v), hw = normalize(normalize(WIN - p) + v);
    float e = mix(14.0, 90.0, wet), k = mix(0.06, 0.55, wet);
    float fr = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    col += SUN_COL * sun * pow(max(dot(n, hv), 0.0), e) * k * 0.5;
    col += SKY_COL * pow(max(dot(n, hw), 0.0), e * 0.5) * k * 0.55 * ao + SKY_COL * fr * 0.10 * ao;
    return col;
  }
`;
