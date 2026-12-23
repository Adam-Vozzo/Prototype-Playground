/**
 * The Sleeper. The only face in the world, twenty-odd metres of it, asleep on
 * its side. The ball lies on the lower eyelid. A sheet runs up out of the land
 * towards the face; from its last crest, at dawn, your shadow is long enough
 * to stroke the eye.
 *
 * Once the hours move it keeps them: awake from sunrise, watching the sun go
 * over (or you, if you come close), and asleep again when it is dark.
 */
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { dress } from '../kit';
import { mat, plasterTwoSided } from '../materials';
import { clock, smooth } from '../time';
import type { PlaceSpec } from '../types';
import { ease, V, type P2 } from './shapes';

const X = 580, Z = -80;
/** Half the height of the head, crown to chin. */
const S = 11.6;
const SKIN = '#f6e3d0', LID = '#5fa9b8', LASH = '#1d1846', SHEET = '#f4efe2', STRIPE = '#22459a';
/** Which eye is nearer the ground when it sleeps. */
const LOWER = 1;
const EYE_X = 0.272, EYE_Y = 0.055, EYE_R = 0.15;

const g2 = (v: number) => Math.exp(-v * v);
const st = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const baseZ = (x: number, y: number) => 0.84 * Math.sqrt(Math.max(0, 1 - y * y - (x / 0.76) ** 2));

/** How far the face stands out from a plain egg, in head units. */
function relief(x: number, y: number): number {
  const a = Math.abs(x);
  const brow = 0.185 + 0.075 * Math.sin(Math.min(1, a / 0.52) * Math.PI * 0.86) - 0.1 * a * a;
  let d = 0;
  // Sockets, cut sharply under the brow and fading into the cheek.
  d -= 0.125 * st(brow + 0.012, brow - 0.055, y) * st(-0.26, 0.05, y) * Math.exp(-(((a - 0.275) / 0.205) ** 4));
  d += 0.022 * g2((y - brow - 0.03) / 0.06) * Math.exp(-(((a - 0.24) / 0.27) ** 4));
  // One long blade of a nose, running up into the brow.
  const t = Math.max(0, Math.min(1, (0.24 - y) / 0.46));
  d += (0.035 + 0.165 * t ** 1.25) * Math.exp(-((a / (0.04 + 0.05 * t)) ** 2) * 1.1) * st(-0.262, -0.2, y) * st(0.36, 0.2, y);
  // Mouth.
  const m = st(0.19, 0.05, a);
  d += 0.052 * g2((y + 0.375 - 0.02 * g2(a / 0.03)) / 0.032) * m + 0.056 * g2((y + 0.452) / 0.042) * st(0.16, 0.03, a);
  d -= 0.03 * g2((y + 0.409 + a * a * 0.6) / 0.011) * st(0.21, 0.15, a);
  d -= 0.035 * g2((y + 0.545) / 0.05) * g2(a / 0.16);
  d += 0.06 * g2((y + 0.7) / 0.13) * g2(a / 0.17);
  d += 0.035 * g2((a - 0.42) / 0.15) * g2((y + 0.1) / 0.16);
  return d;
}

/** The head as one smooth surface: face towards +z, crown up, unit half height. */
function headGeometry(): BufferGeometry {
  const NU = 124, NV = 92, pos = new Float32Array((NU + 1) * (NV + 1) * 3), idx: number[] = [];
  for (let j = 0; j <= NV; j++) {
    // Closer together across the brow, the nose and the mouth.
    const v = j / NV, th = Math.PI * (v + 0.05 * Math.sin(v * Math.PI * 2));
    for (let i = 0; i <= NU; i++) {
      // Finer towards the face.
      const s = (i / NU) * 2 - 1, ph = Math.PI * (0.4 * s + 0.6 * s * s * s);
      const r = Math.sin(th), y = Math.cos(th);
      const jaw = 1 - 0.2 * st(-0.1, -1, y);
      let x = 0.76 * r * Math.sin(ph) * jaw;
      const front = Math.cos(ph);
      let z = r * front * (front > 0 ? 0.84 : 0.98 + 0.08 * y);
      z += relief(x, y) * st(0, 0.34, r * front);
      x *= 1 - 0.05 * g2((y - 0.02) / 0.2);
      pos.set([x, y, z], (j * (NU + 1) + i) * 3);
      if (i < NU && j < NV) {
        const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Close the seam at the back of the head.
  const n = g.attributes.normal;
  for (let j = 0; j <= NV; j++) {
    const a = j * (NU + 1), b = a + NU, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return dress(g, SKIN);
}

/** The cap and the lips are drawn, not modelled. */
const skin = mat({
  fragment: `{vec3 q=vL;float e=q.y-(.50-.62*max(0.,-q.z+.12)-.9*max(0.,abs(q.x)-.40));
    float w=fwidth(e)+1e-4;float cap=smoothstep(-w,w,e);alb=mix(alb,vec3(.016,.060,.33),cap);
    float r=1.-smoothstep(.0,.0+w,abs(e+.012)-.012);alb=mix(alb,vec3(.93,.86,.74),r*(1.-cap));
    float a=abs(q.x);float lip=step(.4,q.z)*(1.-smoothstep(-.004,.004,max(abs(q.y+.415)-(.083-.35*a*a-.32*a),a-.19)));
    alb=mix(alb,vec3(.27,.085,.25),lip);}`,
});
const eyeball = mat({
  fragment: `{vec3 q=normalize(vL);float a=acos(clamp(q.z,-1.,1.));float w=fwidth(a);gloss=.55;
    alb=vec3(.95,.92,.84);
    float iris=1.-smoothstep(.62-w,.62+w,a);alb=mix(alb,vec3(.02,.09,.40),iris);
    float ringy=smoothstep(.40,.60,a)*iris;alb=mix(alb,vec3(.01,.03,.14),ringy);
    alb=mix(alb,vec3(.004,.004,.015),1.-smoothstep(.27-w,.27+w,a));}`,
});

let shared: BufferGeometry | null = null;
interface Head {
  group: Group;
  /** 0 asleep, 1 wide awake. */
  open(t: number): void;
  /** Point both eyes at a place in the world. */
  gaze(at: Vector3, quick: number): void;
}
function makeHead(): Head {
  const group = new Group();
  group.add(new Mesh((shared ??= headGeometry()), skin));
  const balls: Mesh[] = [], lids: Group[] = [];
  const slice = (from: number, len: number, r: number) =>
    // A slice of sphere with its corners at the corners of the eye.
    new SphereGeometry(r, 26, 14, Math.PI / 2 + from, len).rotateZ(Math.PI / 2);
  for (const s of [-1, 1]) {
    const eye = new Group();
    eye.position.set(s * EYE_X, EYE_Y, baseZ(EYE_X, EYE_Y) - 0.137);
    eye.rotation.set(-0.04, s * 0.24, 0);
    const ball = new Mesh(dress(new SphereGeometry(EYE_R, 30, 20), '#ffffff'), eyeball);
    const LOW = -0.36;
    const lower = new Mesh(dress(slice(-1.9, 1.9 + LOW, EYE_R * 1.045), LID), plasterTwoSided);
    const upper = new Group();
    upper.add(new Mesh(dress(slice(LOW, 2.4, EYE_R * 1.055), LID), plasterTwoSided));
    upper.add(new Mesh(dress(new TorusGeometry(EYE_R * 1.06, 0.0062, 4, 28, Math.PI).rotateX(Math.PI / 2 - LOW), LASH), plasterTwoSided));
    eye.add(ball, lower, upper);
    group.add(eye);
    balls.push(ball);
    lids.push(upper);
  }
  const look = new Vector3(), q = new Quaternion(), F = V(0, 0, 1);
  return {
    group,
    open: (t) => lids.forEach((l) => (l.rotation.x = -1.18 * t)),
    gaze(at, quick) {
      if (!Number.isFinite(at.y)) return;
      for (const b of balls) {
        b.parent!.updateWorldMatrix(true, false);
        look.copy(at);
        b.parent!.worldToLocal(look).normalize();
        // Never rolls back into the head.
        const lim = 0.62, r = Math.hypot(look.x, look.y);
        if (r > lim || look.z < 0) look.set((look.x / (r || 1)) * lim, (look.y / (r || 1)) * lim, Math.sqrt(1 - lim * lim));
        b.quaternion.slerp(q.setFromUnitVectors(F, look.normalize()), quick);
      }
    },
  };
}

/** Place the head: where its centre is, where the face looks, where the crown points. */
function pose(g: Group, at: Vector3, face: Vector3, crown: Vector3): void {
  const z = face.clone().normalize(), x = crown.clone().cross(z).normalize(), y = z.clone().cross(x);
  g.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
  g.position.copy(at);
  g.scale.setScalar(S);
}

// The sheet: height above the pad along x. It leaves the land in the east and climbs in waves.
const SHEET_Z = -70.5, SHEET_W = 8;
const WAVES: P2[] = [[598, 7.5], [602, 9.1], [607, 9.8], [613, 9.4], [620, 7.8], [626, 6.0], [631, 5.4], [637, 5.6], [643, 5.0], [650, 3.0], [657, 1.2], [664, 0.25], [672, 0.05]];
function sheetAt(x: number): number {
  let i = 0;
  while (i < WAVES.length - 2 && WAVES[i + 1][0] < x) i++;
  const p = WAVES[Math.max(0, i - 1)], a = WAVES[i], b = WAVES[i + 1], c = WAVES[Math.min(WAVES.length - 1, i + 2)];
  const h = b[0] - a[0], t = (x - a[0]) / h, m0 = ((b[1] - p[1]) / (b[0] - p[0] || 1)) * h, m1 = ((c[1] - a[1]) / (c[0] - a[0])) * h;
  const u = t * t, w = u * t;
  return (2 * w - 3 * u + 1) * a[1] + (w - 2 * u + t) * m0 + (3 * u - 2 * w) * b[1] + (w - u) * m1;
}

export const sleeper: PlaceSpec = {
  id: 'sleeper',
  name: 'The Sleeper',
  line: 'Shh.',
  x: X, z: Z, r: 62, flat: 58, level: -1,
  build(b) {
    const y = b.y, head = makeHead();
    const face = V(0.74, 0.34, 0.58), crown = V(0.62, -0.03, -0.77);
    const eyeAt = V(0, 0, 0), top = V(0, 0, 0);
    b.add(head.group);

    /** The striped sheet. `lift` 0 lies flat, 1 stands in its waves. */
    const sheet = (at: (x: number) => number, x0: number, x1: number, solid: boolean) => {
      const k = b.kit(), n = 64, bands = 5, w = SHEET_W / bands;
      for (let j = 0; j < bands; j++) {
        const z = SHEET_Z - SHEET_W / 2 + (j + 0.5) * w, up: P2[] = [], down: P2[] = [];
        for (let i = 0; i <= n; i++) {
          const x = x0 + ((x1 - x0) * i) / n;
          up.push([x, at(x)]);
          down.unshift([x, at(x) - 0.32]);
        }
        k.slab(j % 2 ? STRIPE : SHEET, 0, 0, z, [...down, ...up.reverse()].reverse() as P2[], w);
      }
      b.add(k);
      if (!solid) return;
      const N = 30, d = (x1 - x0) / N;
      for (let i = 0; i < N; i++) {
        const x = x0 + (i + 0.5) * d, a = at(x - d / 2), c = at(x + d / 2);
        b.solid({ kind: 'box', x, z: SHEET_Z, hw: SHEET_W / 2, hd: d / 2 + 0.02, rot: Math.PI / 2, y0: Math.min(a, c) - 0.35, y1: a, y2: c });
      }
    };

    if (b.day === 0) {
      // Afloat on its back, an island with its eyes shut.
      pose(head.group, V(X, 12.6, Z), V(0.62, 0.6, 0.5), V(0.55, 0.05, -0.83));
      const at = head.group.position.y;
      sheet((x) => 12.05 + 0.22 * Math.sin(x * 0.32) + 0.12 * Math.sin(x * 0.11), 596, 672, false);
      b.solid({ kind: 'cyl', x: X, z: Z, r: 8.6, y0: 6, y1: 22 });
      return {
        update(f) {
          head.group.position.y = at + Math.sin(f.time * 0.5) * 0.16;
        },
      };
    }

    if (b.day === 2) {
      // Up, and wide awake. It turns to keep you in view.
      const at = V(X, y + S * 0.86, Z), to = V(1, 0.02, 0.2);
      pose(head.group, at, to, V(0, 1, 0));
      head.open(1);
      b.solid({ kind: 'cyl', x: X, z: Z, r: 8.6, y0: y - 2, y1: y + 20 });
      const want = V(0, 0, 0);
      return {
        update(f) {
          want.set(f.x - X, 0, f.z - Z).normalize();
          want.y = 0.03;
          to.lerp(want, 1 - Math.exp(-f.dt * 0.55)).normalize();
          at.y = y + S * 0.86 + Math.sin(f.time * 0.4) * 0.25;
          pose(head.group, at, to, V(0, 1, 0));
          head.gaze(top.set(f.x, f.y + 1.7, f.z), 0.2);
        },
      };
    }

    pose(head.group, V(X - 5, y + 7.4, Z), face, crown);
    head.group.updateMatrixWorld(true);
    // Pillow: a soft square, dented where the head lies.
    const p = b.kit();
    p.ball(STRIPE, X - 6, y + 0.6, Z, 15, [1.05, 0.2, 1.15], 0.68, 44);
    b.add(p);
    sheet((x) => y + sheetAt(x), 598, 672, true);
    // Keep people out of the head: three upright drums along crown and chin.
    for (const s of [-0.62, 0, 0.62]) {
      const c = V(0, s, 0.05).multiplyScalar(1).applyMatrix4(head.group.matrixWorld);
      b.solid({ kind: 'cyl', x: c.x, z: c.z, r: s ? 6.2 : 8.6, y0: y - 1, y1: y + 15 });
    }

    let t = b.found('sleeper') ? 1 : 0, wake = t > 0, up = 1;
    head.open(t);
    if (!wake) {
      // Under the lower eye, where a tear would be.
      eyeAt.set(LOWER * (EYE_X + 0.125), EYE_Y - 0.075, baseZ(EYE_X + 0.1, EYE_Y) + 0.0).applyMatrix4(head.group.matrixWorld);
      const out = face.clone().normalize();
      b.orb({
        id: 'sleeper', x: eyeAt.x + out.x * 0.7, y: eyeAt.y + out.y * 0.7, z: eyeAt.z + out.z * 0.7, r: 0.95, byHand: false,
        onTouch() {
          wake = true;
          b.sound('breath', eyeAt.x, eyeAt.y, eyeAt.z, 1.4, 0.9);
        },
      });
    }
    return {
      update(f) {
        if (!wake) {
          // Asleep it breathes, slowly enough that you may not be sure.
          const c = f.time % 9.5;
          head.group.scale.setScalar(S * (1 + 0.006 * Math.sin((c / 9.5) * Math.PI * 2)));
          if (c < f.dt && f.near < 90) b.sound('breath', eyeAt.x, eyeAt.y, eyeAt.z, 0.5, 0.75);
          return;
        }
        if (t < 1) t = Math.min(1, t + f.dt / 5.5);
        up += ((clock.shift > 0 ? smooth(5.3, 6.5, f.hour) * (1 - smooth(18.9, 20.6, f.hour)) : 1) - up) * (1 - Math.exp(-f.dt * 1.5));
        if (up < 0.03) {
          const c = f.time % 9.5;
          head.group.scale.setScalar(S * (1 + 0.006 * Math.sin((c / 9.5) * Math.PI * 2)));
          if (c < f.dt && f.near < 90) b.sound('breath', X, y + 8, Z, 0.5, 0.75);
        }
        // It blinks now and then, both eyes, slowly.
        const c = f.time % 13, blink = t < 1 ? 0 : Math.max(0, 1 - Math.abs(c - 6) / 0.22);
        head.open(ease(t) * up * (1 - 0.95 * blink));
        const you = clock.shift > 0 ? smooth(75, 40, f.near) : 1;
        top.copy(f.sun).multiplyScalar(400).lerp(eyeAt.set(f.x - X, f.y + 1.7 - y - 7, f.z - Z), you);
        head.gaze(top.add(eyeAt.set(X, y + 7, Z)), t < 1 ? 0.03 : you > 0 && you < 1 ? 0.05 : 0.12);
      },
    };
  },
};

