import { abs, felt, gloss, hide, rubber, satin, shadow, vinyl } from './finishes'
import { lerp, Parts, signedPow, tau, type Finish, type Pair, type Point } from './geometry'
import { centreMirror } from './mirror-fit'

const enamel: Finish = [0x747e8c, .26, 1.41, .07]
const seal: Finish = [0x25282d, .62, .19, .22]

// Across the car the centre line is 337 mm to the driver's left.
function pad(body: Parts) {
  const sections: Pair[] = [
    [-1082,-321],[-1022,-281],[-936,-263],[-804,-243],[-752,-242],
    [-708,-245],[-675,-252],[-659,-264],[-648,-285],[-641,-314],
    [-638,-336],[-641,-344],[-649,-348],[-660,-353],[-646,-364],[-639,-389],[-612,-620],
  ]
  const station = (x: number, i: number): Point => {
    const k = (x + 337) / 786
    const [z, y] = sections[i]
    const recess = Math.min(1, Math.max(0, (213 - Math.abs(x)) / 49))
    return [x, y - 24 * k ** 4, z + 71 * k * k + 28 * Math.abs(k) ** 5 - 155 * recess * Math.min(1, i / 5)]
  }
  const end = sections.length - 1
  body.skin(36, end, vinyl, (u, v) => station(lerp(-1140, 463, u), Math.round(v * end)),
    undefined, (u, v) => {
      const i = Math.round(v * end)
      const x = lerp(-1140, 463, u)
      const cluster = Math.exp(-((x / 198) ** 6))
      return (1 - .7 * cluster) * (i === 13 ? .13 : (i === 0 || i === end) ? .26 : .94)
    })
  body.rail(shadow, u => station(lerp(-1140, 451, u), 13), 4.3, 36)
  body.rail(rubber, u => station(lerp(-1140, 451, u), 11), 1.7, 36)
  body.rail(hide, u => station(lerp(-1140, 451, u), 7), 1.4, 36)
  // Recessed demister slots lie along the rake of the glass.
  for (const [lo,hi] of [[-945,-542],[-494,-283],[209,352]]) {
    for (let i = 0; i < 4; i++) {
      body.rail(i === 3 ? abs : shadow, u => {
        const x = lerp(lo,hi,u)
        return mixDash(x,.23 + .104 * i)
      }, 2.8, 16, 5)
    }
  }
  function mixDash(x: number, t: number): Point {
    const a = station(x,2), b = station(x,3)
    return [x,lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
  }
  // Windscreen return and the two blades parked against the lower seal.
  const cowl = (x: number, v: number): Point => {
    const q = (x + 337) / 828
    return [x, -287 - 18 * q ** 2 - 77 * v, -1050 - 422 * v + 112 * q ** 2]
  }
  body.skin(34, 5, enamel, (u, v) => cowl(lerp(-1172, 498, u), v))
  body.rail(shadow, u => cowl(lerp(-1166, 481, u), .06), 14, 32)
  body.last(() => {
    for (const [base, tip] of [[-1014,-364],[-420,301]]) {
      const blade = (u: number, height = 0): Point => {
        const [x, y, z] = cowl(lerp(base, tip, u), .12)
        return [x, y + 24 - 13 * u + (u - .5) ** 2 * 39 + height, z + 6 * u]
      }
      body.rail(shadow, u => blade(u), 5.2, 18)
      body.rail(abs, u => blade(u, 4.5), 2.5, 18)
      const pivot = cowl(base + 58, 0)
      body.rod(rubber, pivot, blade(.54, 6), 9.2, 5.9)
      body.rod(abs, blade(.26, 3), blade(.54, 9), 4.4)
      body.rod(abs, blade(.54, 9), blade(.82, 3), 4.4)
      body.block(gloss, blade(.54, 6), [36, 14, 18], 3, 1.3)
    }
  })
}

function surround(body: Parts) {
  // Footwell return also closes the bottom of the view at tall phone fields of view.
  body.quad(shadow, [-1132,-697,-935],[449,-697,-935],[449,-697,85],[-1132,-697,85])
  body.quad(rubber, [-1132,-697,-817],[449,-697,-817],[449,-447,-817],[-1132,-447,-817])
  for (const side of [-1, 1]) {
    const post = (v: number, x: number, y: number): Point => {
      const w = 1.27 - Math.sin(Math.PI * v) * .46
      return [-337 + side * (793 - 228 * v + 18 * Math.sin(Math.PI * v) + x * w),
        -345 + 526 * v + 8 * Math.sin(Math.PI * v) + y * w, -1088 + 853 * v - y * .37]
    }
    // Foam trim and distinct windscreen and door gaskets captured under its edges.
    const profile: Pair[] = [
      [-49, 12],[-52,-1],[-48,-15],[-34,-23],[1,-30],[22,-28],
      [32,-22],[39,-7],[40,16],[27,27],[-48,24],[-49,12],
    ]
    body.skin(profile.length-1, 14, felt, (u, v) => post(v, ...profile[Math.round(u * (profile.length-1))]),
      undefined, u => .42 + .56 * Math.sin(Math.PI * u))
    for (const [x, y, r, f] of [
      [-52, 14, 9, shadow],[-48, 2, 3.3, seal],[44, 9, 10, enamel],[40,-4, 9, rubber],[33,-17, 3, abs],
    ] as const) body.rail(f, t => post(t, x, y), r, 16)
    body.rail(seal, t => post(t, -34, -23), 1.72, 16, 5)
    // Deep belt rail beneath the side window. The sweep continues past the eye.
    const belt = (t: number, a: number, h: number): Point => [
      -337 + side * (785 + a - 12 * t - 32 * t ** 2), -291 + h + 30 * t, -1024 + 1100 * t,
    ]
    const section: Pair[] = [[20,-71],[15,7],[2,18],[-14,22],[-42,21],[-69,13],
      [-80,1],[-81,-21],[-78,-31],[-70,-35],[-68,-61],[-84,-72],[-96,-148],[-86,-368]]
    body.skin(section.length - 1, 10, hide, (u, v) => belt(v, ...section[Math.round(u * (section.length - 1))]),
      undefined, u => u > .58 && u < .82 ? .24 : .91)
    body.rail(rubber, t => belt(t, 1, 19), 7, 12)
    body.rail(shadow, t => belt(t, -73, -34), 2.4, 12)
    body.rail(satin, t => belt(t, -74, -40), 1.3, 12)
    body.rail(hide, t => belt(t, -71, 12), 1.5, 12)
  }
  const roof = (x: number, y: number, z: number): Point => {
    const t = (x + 337) / 618
    return [x, y - 27 * t * t, z + 43 * t * t]
  }
  const header: Pair[] = [[-322,284],[-325,158],[-319,150],[-302,147],[-277,147],[-248,151],[-181,166],[111,169]]
  body.skin(30, header.length - 1, felt,
    (u, v) => {
      const [z,y] = header[Math.round(v * (header.length - 1))]
      return roof(lerp(-961, 288, u), y, z)
    }, undefined, (_, v) => .2 + .4 * (1 - v))
  body.rail(shadow, u => roof(lerp(-958, 281, u), 150, -323), 9.5, 24)
  body.rail(seal, u => roof(lerp(-958, 281, u), 145.5, -291), 1.85, 30, 8)
  for (const side of [-1, 1]) {
    body.rail(felt, v => roof(-337 + side * 567, 151, -295 + 438 * v), 33, 10, 12)
  }
}

function mirrors(body: Parts, lenses: Parts) {
  const lens = (side: boolean, w: number, h: number, z: number, curve: number) => {
    function shape(u: number, v: number): Pair {
      const a = tau * u
      const x = signedPow(Math.cos(a), curve) * v, y = signedPow(Math.sin(a), curve) * v
      return [x * (side ? 1 + y * .051 : 1), y * (side ? 1 + x * .12 : 1)]
    }
    lenses.skin(48, 1, gloss, (u, v) => {
      const [x, y] = shape(u, v)
      return [w * x, h * y, z + 1.4 * (1 - v)]
    }, (u, v) => {
      const [x, y] = shape(u, v)
      return [(side ? 2.5 : .5) + x * .5, .5 + y * .5]
    })
  }
  const rear: Point = [-321, 124, -401], angle: Point = [.075, .325, -.038]
  const fit = centreMirror(body, lenses, rear, angle[1], () => {
    body.rod(abs, [-337, 178, -339], [-350, 165, -440], 11, 8, 12)
    body.rod(abs, [-350, 165, -440], [-341, 129, -423], 8, 12, 12)
    body.block(rubber, [-337, 171, -341], [47, 33, 38], 11, 5)
    body.at(rear, angle, () => {
      body.block(rubber, [0, 0, -8], [244, 68, 30], 11, 6)
      body.block(gloss, [0, 0, 7], [234, 60, 3], 8, 1)
      body.block(abs, [11, -34, -3], [33, 10, 18], 3, 2)
    })
    lenses.at(rear, angle, () => lens(false, 114, 27, 8.7, .18))
  })
  // Mount terminates *behind* the glass. The arm is narrower than its triangular sail.
  body.rod(rubber, [438, -246, -813], [487, -239, -815], 32, 22, 14)
  body.rod(enamel, [479, -236, -819], [552, -222, -804], 22, 15, 16)
  body.rod(seal, [475, -237, -817], [487, -234, -815], 23, 22, 16)
  body.quad(rubber, [428,-284,-932],[426,-284,-749],[422,-225,-752],[405,-154,-795])
  const wing: Point = [603,-192,-753], tilt: Point = [-.054,-.275,.04]
  body.at(wing, tilt, () => {
    const shell = (f: Finish, profile: Point[]) => {
      const n = profile.length - 1
      body.skin(48, n, f, (u, v) => {
        const [w, h, d] = profile[Math.round(v * n)]
        const a = signedPow(Math.cos(u * tau), .46), b = signedPow(Math.sin(u * tau), .46)
        return [w * a * (1 + b * .051), h * b * (1 + a * .12), d]
      }, undefined, undefined, true)
    }
    shell(enamel, [[0,0,-87],[62,35,-71],[105,57,-38],[113,62,-11],[113,62,-1],[111,60,4],[105,54,5]])
    shell(seal, [[106,55,4],[102,51,6],[99,49,4],[98,48,-3],[94,44,-6],[0,0,-6]])
  })
  lenses.at(wing, tilt, () => lens(true, 98, 48, -3, .46))
  return fit
}

export function cabin(body: Parts, lenses: Parts) {
  pad(body)
  surround(body)
  return mirrors(body, lenses)
}

