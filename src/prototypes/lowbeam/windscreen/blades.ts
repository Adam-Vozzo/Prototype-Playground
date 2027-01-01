import { BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry } from 'three'
import { Blade, travel, type Pane } from './linkage.ts'
import { light, projection } from './optics.ts'

// Each row is an actual contact line. Interpolating its passage time gives
// the two wetting fronts on a curved screen, including the Ibis's guided arm.
export function tracks(pane: Pane) {
  const points: number[] = [], passage: number[] = [], indices: number[] = []
  const sample = new Blade()
  const along = 24, around = 80
  for (const arm of pane.arms) {
    for (let j = 0; j <= around; j++) {
      const phase = .5 * j / around
      sample.at(arm, travel(phase))
      for (let i = 0; i <= along; i++) {
        const u = i / along, d = u * sample.length
        const n = passage.length
        points.push(sample.x + d * sample.dx, sample.y + d * sample.dy, u)
        passage.push(phase)
        if (i && j) indices.push(n - along - 2, n - 1, n, n, n - along - 1, n - along - 2)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.setAttribute('passage', new Float32BufferAttribute(passage, 1))
  g.setIndex(indices)
  return g
}

export const trackVertex = projection + /* glsl */`
  varying vec2 sweep;
  attribute float passage;
  void main() {
    sweep = vec2(position.z, passage);
    gl_Position = paneToClip * vec4(onPane(position.xy, 0.), 1.);
  }
`

export const trackFragment = light + /* glsl */`
  uniform vec4 motor;
  varying vec2 sweep;
  float grain(float x) {
    float a = fract(x * .1473);
    a *= a + 51.27;
    return fract(a * (a + 3.4));
  }
  float noise1(float x) {
    float i = floor(x), t = fract(x);
    return mix(grain(i), grain(i+1.), t*t*(3. - 2.*t));
  }
  void main() {
    vec2 uv = gl_FragCoord.xy * pixel;
    float up = motor.x - sweep.y;
    float down = motor.x - (1. - sweep.y);
    float age = (down < 0. ? up : down) * motor.y;
    vec2 grad = vec2(dFdx(sweep.y), dFdy(sweep.y));
    float stepSize = max(.00007, length(grad));
    float gap = (motor.x < .5 ? -up : -down) / stepSize * pixel.y * 810.;
    float pressure = smoothstep(0., .36, abs(sin(6.2831853 * motor.x)));
    float ridge = pressure * (1. - smoothstep(1.4, 6.1, abs(gap - 6.1)));
    float fresh = step(0., age) * (1. - smoothstep(.045, .34, age));
    if (max(fresh, ridge) < .002 || outside(uv)) discard;
    // A moving pressure ridge and broken, transient lines behind the rubber.
    float u = sweep.x;
    float wet = noise1(u * 29. + sweep.y * .4 + motor.w * 61.);
    float hair = noise1(u * 135. + wet * .54);
    float scratch = smoothstep(.39, .92, hair) * (.26 + .74 * wet);
    float edge = smoothstep(.982, .997, u);
    float front = ridge * (.26 + .45 * hair + .29 * wet);
    float trail = fresh * (.045 + .52 * scratch + .57 * edge);
    // Only the advancing lip reverses at the crest. Already wiped film
    // retains its refraction until the rubber actually crosses it again.
    vec2 normal = grad / stepSize;
    vec2 dir = (motor.x < .5 ? 1. : -1.) * normal;
    vec2 arc = vec2(-normal.y, normal.x);
    vec2 offset = pixel * (dir * (5.4 - gap) * ridge * 2.3 + arc * (hair - .48) * 8.7);
    vec3 base = texelFetch(source, ivec2(gl_FragCoord.xy), 0).rgb;
    vec3 streak = exposed(uv + offset, base);
    vec3 sheen = illumination(uv + normal * (down < 0. ? .012 : -.012), 1.8);
    vec3 c = mix(streak, sheen, .32 + .18 * front);
    c += (front * .285 + trail * .082) * sqrt(sheen + .0002);
    float opacity = (front * .86 + trail) * motor.z * motion * (1. - smoothstep(.92, 1., motor.x));
    vec2 aim = (uv - .5) * vec2(pixel.y / pixel.x, 1.85);
    opacity *= .61 + .39 * smoothstep(.043, .28, length(aim));
    gl_FragColor = vec4(c, clamp(opacity, 0., .87));
  }
`

// Per endpoint: position on the blade, lateral offset, stand-off above glass,
// and distance from the spindle to the moving carrier, in fractions.
type End = [number, number, number, number]

export function hardware(pane: Pane) {
  const p: number[] = [], q: number[] = [], style: number[] = []
  pane.arms.forEach((arm, index) => {
    const long = !arm.angle
    const rod = (a: End, b: End, r: number, finish: number, tip = r) => {
      p.push(...a)
      q.push(...b)
      style.push(index, .001*r, .001*tip, finish)
    }
    const point = (t: number, h: number, side = 0, reach = 1): End => [t, side * .001, h * .001, reach]
    const pin = (v: End, radius: number, finish: number) => rod(v, v, radius, finish)

    // Stamped arm, telescoping guide, lap joint and nut. The long carrier
    // has a second parallel stay holding the blade's pitch.
    const guide = long ? .235 : .5
    for (const offset of long ? [0, -17] : [0]) {
      const stay = offset !== 0
      const root = point(guide, long ? 42 : 14, offset, 0)
      const hinge = point(guide, long ? 36 : 23, offset - 13, .36)
      const mid = point(guide, long ? 30 : 25, offset - 8, .69)
      const hook = point(guide, 27, offset, 1)
      // The Ibis bonnet rises above the foot of the glass. A short plinth
      // brings the rotating pin and its stay clear of the painted deck.
      if (long) rod(point(guide, 0, offset, 0), root, stay ? 8 : 14, .19, stay ? 6 : 10)
      rod(root, hinge, stay ? 4.5 : 8.2, .32, stay ? 3.8 : 5.8)
      rod(hinge, mid, stay ? 3.5 : 5.9, .48, stay ? 3.1 : 4.7)
      rod(mid, hook, stay ? 3.2 : 3.7, .51, 3.2)
      pin(hinge, 6.8, .18)
      pin(hinge, 3.3, .66)
      pin(root, long && stay ? 6.2 : 10.3, .15)
      pin(root, 4, .51)
    }
    if (long) {
      rod(point(guide, 27, -17), point(guide, 27), 4.5, .31)
      rod(point(guide, 27), point(.388, 32), 5.9, .45, 4.6)
      rod(point(.388, 32), point(.5, 23), 4.6, .37, 4.1)
      pin(point(guide, 27), 7.3, .34)
      pin(point(guide, 27), 3.4, .73)
    }
    // The carrier sits on a pair of sprung bridges. Each bridge pushes on
    // two small claws. Subdividing the rail follows the transverse crown.
    const hub = point(.5, 23)
    for (const sign of [-1, 1]) {
      const at = (t: number, h: number) => point(.5 + sign * t, h)
      const elbow = at(.25, 15)
      rod(hub, at(.138, 21), 3.9, .37)
      rod(at(.138, 21), elbow, 3.6, .41, 2.4)
      for (const side of [-1, 1]) {
        const fork = at(.25 + side * .126, 12)
        rod(elbow, fork, 2.55, .41, 2.1)
        for (const s of [-1, 1]) {
          const foot = at(.25 + side * .126 + s * .095, 6.25)
          rod(fork, foot, 2.1, .32, 1.6)
          pin(foot, 2.9, .11)
        }
      }
      pin(elbow, 3.9, .62)
    }
    rod(point(.477, 18), point(.523, 18), 7.3, .21)
    pin(point(.5, 18), 3.3, .72)
    const n = long ? 24 : 16
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n
      rod(point(a, 7.2), point(b, 7.2), 2.5, .48)
      rod(point(a, 3.1), point(b, 3.1), 3.55, .07)
    }
  })
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3))
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('a', new InstancedBufferAttribute(new Float32Array(p), 4))
  g.setAttribute('b', new InstancedBufferAttribute(new Float32Array(q), 4))
  g.setAttribute('style', new InstancedBufferAttribute(new Float32Array(style), 4))
  g.instanceCount = style.length / 4
  return g
}

// Project both ends of each small part in 3D. The projected capsule's soft
// silhouette integrates the motion normal to the part over a short shutter.
export const armVertex = projection + /* glsl */`
  attribute vec4 a, b, style;
  uniform vec4 line[2], shutter[2];
  uniform vec2 spindle[2];
  uniform float scale;
  varying vec2 st, ends;
  varying vec4 detail;
  vec3 endPoint(vec4 line0, vec2 post, vec4 at) {
    vec2 p = mix(vec2(post.x, 0.), line0.xy + at.x * line0.zw, at.w);
    p += normalize(vec2(-line0.w, line0.z)) * (post.y * at.y);
    vec4 clip = paneToClip * vec4(onPane(p, at.z), 1.);
    return vec3((.5 + .5 * clip.xy / clip.w) / pixel, scale / max(clip.w, .18));
  }
  void main() {
    int i = int(style.x);
    vec3 start = endPoint(line[i], spindle[i], a);
    vec3 stop = endPoint(line[i], spindle[i], b);
    vec2 d = stop.xy - start.xy;
    float len = length(d);
    vec2 along = len > .001 ? d / len : vec2(1.,0.);
    vec2 across = vec2(-along.y, along.x);
    vec4 mid = mix(a, b, .5);
    vec2 shift = endPoint(shutter[i], spindle[i], mid).xy - endPoint(line[i], spindle[i], mid).xy;
    float blur = min(8., abs(dot(across, shift)));
    ends = vec2(style.y * start.z, style.z * stop.z);
    float pad = max(ends.x, ends.y) + blur + 1.6;
    st = vec2(position.x * (len * .5 + pad) + len * .5, position.y * pad);
    detail = vec4(len, blur, style.w, dot(across, vec2(-.39,.92)));
    vec2 screen = (start.xy + along * st.x + across * st.y) * pixel;
    gl_Position = vec4(screen * 2. - 1., 0., 1.);
  }
`

export const armFragment = light + /* glsl */`
  varying vec2 st, ends;
  varying vec4 detail;
  void main() {
    vec2 uv = gl_FragCoord.xy * pixel;
    float t = clamp(st.x / max(.001, detail.x), 0., 1.);
    vec2 local = st - vec2(t * detail.x, 0.);
    float radius = mix(ends.x, ends.y, t);
    float dist = length(local);
    float soft = 1.02 + detail.y;
    float alpha = smoothstep(-soft, soft, radius - dist) * min(1., 1.4 * radius / soft);
    if (alpha < .003 || outside(uv)) discard;
    float metal = detail.z;
    float face = clamp((local.y * detail.w - .29 * local.x) / max(.1, radius), -1., 1.);
    float crest = smoothstep(.35, .87, face) * (.25 + metal);
    vec3 lamp = illumination(uv + vec2(-.017, .064), 2.8);
    vec3 fill = vec3(.0026, .0032, .0042) + .13 * sqrt(lamp + .0001);
    vec3 colour = fill * (.073 + .41 * metal + .51 * crest) + lamp * metal * (.04 + .34 * crest);
    gl_FragColor = vec4(colour, alpha);
  }
`
