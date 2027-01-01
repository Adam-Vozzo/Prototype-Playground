// All three layers use the same curved glazing, in the moving cockpit's frame.
// 'h' is height above the glass. The rubber, its bridge and the carrier occupy
// different depths, so their outlines move against each other on the stroke.
export const projection = /* glsl */`
  uniform mat4 paneToClip;
  uniform vec4 sill, section;
  uniform vec2 pixel;
  vec3 onPane(vec2 p, float h) {
    float k = (p.x - sill.x) / sill.y;
    vec2 yz = sill.zw + section.xy * (k*k) + section.zw * p.y;
    return vec3(p.x, yz + vec2(section.w, -section.z) * h);
  }
`

export const light = /* glsl */`
  uniform sampler2D source, depth, pool;
  uniform vec2 pixel;
  uniform vec4 posts;
  uniform float cut, motion;
  uniform bool filtered;
  bool outside(vec2 uv) {
    vec2 limits = posts.xy + posts.zw * uv.y;
    return uv.x < limits.x || uv.x > limits.y || texelFetch(depth, ivec2(gl_FragCoord.xy), 0).r < cut;
  }
  vec3 exposed(vec2 p, vec3 base) {
    return texture2D(depth, p).r < cut ? base : texture2D(source, p).rgb;
  }
  vec3 shoulder(vec3 c, float roll) {
    return c / (1. + max(c.r, max(c.g, c.b)) * roll);
  }
  vec3 illumination(vec2 p, float blur) {
    return filtered ? textureLod(pool, p, blur).rgb : shoulder(texture2D(source, p).rgb, 1.85);
  }
`

export const triangle = /* glsl */`
  varying vec2 uv0;
  void main() {
    gl_Position = vec4(position.xy, 0., 1.);
    uv0 = .5 + .5 * position.xy;
  }
`

export const copy = /* glsl */`
  uniform sampler2D source;
  void main() {
    gl_FragColor = texelFetch(source, ivec2(gl_FragCoord.xy), 0);
  }
`

// A quarter-size radiance pyramid keeps fine glints stable. Four bilinear
// taps integrate a 4 by 4 source footprint, before nonlinear film or bloom.
export const diffuse = /* glsl */`
  uniform sampler2D source, depth;
  uniform vec2 pixel;
  uniform float cut;
  varying vec2 uv0;
  void main() {
    vec2 d = vec2(pixel.x, -pixel.y);
    vec3 c = (texture2D(source, uv0 - pixel).rgb + texture2D(source, uv0 + pixel).rgb
            + texture2D(source, uv0 - d).rgb + texture2D(source, uv0 + d).rgb) * .25;
    float admit = step(cut, texture2D(depth, uv0).r);
    gl_FragColor = vec4(c * (admit / (1. + .29 * max(c.r, max(c.g, c.b)))), 1.);
  }
`

export const dropVertex = projection + /* glsl */`
  attribute vec4 contact, flow;
  uniform mat4 seat;
  varying vec2 q, axis;
  varying vec4 surface;
  varying vec3 incident, normal0, tangent;
  void main() {
    float seed = contact.w;
    float run = length(flow.xy);
    float a = seed * 6.2831853;
    axis = run > .002 ? flow.xy / run : vec2(sin(a), cos(a));
    float tail = min(5.6, run * (15. + seed * 12.));
    q = position.xy * vec2(1.52, 1.52 + tail * .5) - vec2(0., tail * .5);
    vec2 local = vec2(axis.y, -axis.x) * q.x + axis * q.y;
    vec2 point = contact.xy + local * contact.z * vec2(1., 1.21);
    gl_Position = paneToClip * vec4(onPane(point, 0.), 1.);
    vec3 center = onPane(contact.xy, 0.);
    vec2 bend = section.xy * (2. * (contact.x - sill.x) / (sill.y * sill.y));
    tangent = normalize(mat3(seat) * vec3(1., bend));
    normal0 = normalize(cross(mat3(seat) * vec3(0., section.zw), tangent));
    vec3 incoming = normalize((seat * vec4(center, 1.)).xyz);
    incident = refract(incoming, -normal0, .75019);
    surface = vec4(seed, tail, flow.z, flow.w);
  }
`

export const dropFragment = light + /* glsl */`
  varying vec2 q, axis;
  varying vec4 surface;
  varying vec3 incident, normal0, tangent;
  uniform vec2 focal;

  void main() {
    vec2 uv = gl_FragCoord.xy * pixel;
    float seed = surface.x, tail = surface.y;
    // A flattened spherical cap, wider at the advancing edge. Flow leaves a
    // narrowing ligament which pinches into a short train of smaller beads.
    float asym = fract(seed * 23.42) - .5;
    float back = clamp(-q.y / max(tail, .001), 0., 1.);
    vec2 p = q;
    p.x -= asym * (.21 * q.y * q.y / (1. + q.y*q.y) + .31 * back);
    p.x *= 1. + .14 * asym - .12 * clamp(q.y, -.9, .9);
    p.y *= .88 + .34 * seed;
    float head = length(p);
    float grooves = .5 + .5 * sin(9.1 * q.y + seed * 27.);
    float neck = (.46 - .34 * back) * smoothstep(.0, .8, tail) * (1. - .72 * back * grooves);
    vec2 stem = vec2(p.x, q.y - clamp(q.y, -tail, 0.));
    float stalk = length(stem) / max(.006, neck);
    float join = smoothstep(-.34, .34, head - stalk);
    float radius = mix(head, stalk, join) - .19 * join * (1. - join);
    float feather = clamp(.54 * fwidth(radius) + .08, .10, .91);
    float opacity = 1. - smoothstep(1. - feather, 1. + feather, radius);
    if (opacity < .002 || outside(uv)) discard;

    vec2 n = mix(p, stem / max(.006, neck), join);
    vec2 slope = vec2(axis.y, -axis.x) * n.x + axis * n.y;
    float r = min(1., radius);
    float edge = smoothstep(.63, 1., r);
    // Trace from the eye through the plane into water, then out through the
    // bent meniscus. Only a fraction of the exit angle is sharp with the
    // driver's focus on the road. TIR has no direct transmitted sample.
    vec3 uphill = cross(tangent, normal0);
    vec3 cap = normalize(normal0 + (tangent * slope.x + uphill * slope.y) *
                         (.39 + .21 * seed + .47 * edge));
    vec3 ray = refract(incident, -cap, 1.333);
    vec2 shift = ray.xy / max(.28, -ray.z) * focal + .5 - uv;
    float through = smoothstep(.01, .23, -ray.z);
    vec2 delta = mix(-slope * focal * .062, shift * .27, through);
    delta /= 1. + 9. * length(delta);
    vec3 base = texelFetch(source, ivec2(gl_FragCoord.xy), 0).rgb;
    vec3 bent = exposed(uv + delta, base);
    vec3 farLight = illumination(uv + delta * 1.65, 1.5);
    vec3 field = illumination(uv + vec2(.0, .044), 3.);
    float peak = smoothstep(.13, .50, -slope.y - .32 * slope.x + .20 * asym);
    float glint = (1. - smoothstep(.0, .32, abs(r - .71))) * peak;
    vec3 scatter = farLight * .65 + field * .35;
    vec3 lens = shoulder(bent, .72) * (.55 + .30 * through) + scatter * (.32 + .48 * glint);
    lens *= 1. - edge * .46 - .28 * (1. - through);
    lens += glint * (.085 + .915 * motion) * (.003 + .39 * sqrt(scatter + .00001));
    vec2 aim = (uv - .5) * vec2(pixel.y / pixel.x, 1.85);
    float periphery = smoothstep(.043, .31, length(aim));
    float blend = (.49 + .37 * periphery) * (.56 + .44 * motion);
    float sharpness = .82 + .18 * surface.w;
    gl_FragColor = vec4(lens, opacity * surface.z * blend * sharpness * (1. - .44 * join));
  }
`
