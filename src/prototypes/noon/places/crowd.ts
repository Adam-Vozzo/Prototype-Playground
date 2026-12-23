/**
 * The Crowd. Three hundred tall blades standing about in the dusk with scraps
 * of light on them. They are all carrying the same picture, and there is one
 * place to see it from: the sun that went down an hour ago, whole again.
 *
 * Once the hours move, that is where it sleeps: all day the ring is empty, and
 * when the real one goes down theirs comes up.
 */
import { BoxGeometry, InstancedMesh, Matrix4, Quaternion, Vector3, Color } from 'three';
import { dress } from '../kit';
import { mat } from '../materials';
import { clamp, clock, smooth } from '../time';
import type { PlaceSpec } from '../types';

/** The place to stand, and the middle of the picture, sixty metres west and high up. */
const SX = 2074, SZ = 120, DEEP = 62;
const RISE = 0.37, DISC = 0.19, RING = 0.3;
const EYE = 1.72;

interface Blade { x: number; z: number; w: number; h: number; turn: number; lift: number }

export const crowd: PlaceSpec = {
  id: 'crowd',
  name: 'The Crowd',
  line: 'Not one of them is looking at you.',
  x: 2040, z: 120, r: 48, flat: 60,
  build(b) {
    const y = b.y, day = b.day, done = b.found('crowd');
    const blades: Blade[] = [];
    /** One blade along a direction (tangent t off due west) at distance d, tall enough to reach tangent `top`. */
    const put = (t: number, d: number, wide: number, top: number) => {
      const x = SX - d, z = SZ + t * d;
      if (blades.some((q) => Math.hypot(q.x - x, q.z - z) < 0.5 + (q.w + wide * d) * 0.32)) return false;
      blades.push({ x, z, w: wide * d, h: EYE + top * d, turn: (b.rand() < 0.5 ? -1 : 1) * (0.25 + 0.75 * b.rand()) * 0.8, lift: b.rand() });
      return true;
    };
    // First enough of them to hold the whole picture, wherever each one happens to stand.
    const EDGE = RING + 0.042, STEP = 0.0112;
    for (let t = -EDGE; t <= EDGE; t += STEP) {
      const top = RISE + Math.sqrt(Math.max(0, EDGE * EDGE - t * t)) + 0.1 + 0.07 * b.rand();
      for (let n = 0; n < 60; n++) if (put(t, 15 + 50 * Math.sqrt(b.rand()), STEP * 1.5, top)) break;
    }
    // Then everybody else.
    for (let n = 0; blades.length < 300 && n < 4000; n++) {
      const t = (b.rand() * 2 - 1) * 0.95, d = 17 + 66 * Math.sqrt(b.rand());
      if (Math.abs(t * d) < 58) put(t, d, 0.006 + 0.012 * b.rand(), 0.1 + 0.34 * b.rand() ** 1.5);
    }

    const open = { value: done || day === 2 ? 1 : 0 }, eye = new Vector3(SX, y + EYE, SZ), mid = new Vector3(SX - DEEP, y + EYE + RISE * DEEP, SZ), near = { value: 0 }, rise = { value: 0 };
    const m = mat({
      head: 'uniform vec3 uEye,uMid;uniform float uWhole,uNear,uRise;',
      uniforms: { uEye: { value: eye }, uMid: { value: mid }, uWhole: open, uNear: near, uRise: rise },
      // Paint thrown from one eye: it lands wherever a blade is in the way.
      fragment: `alb*=1.-.35*smoothstep(0.,7.,P.y-uMid.y+22.);
        {vec3 f=uMid-uEye;float L=length(f);f/=L;vec3 r=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,r);
        /* the world bends, so the paint has to go the way the light does */
        vec3 d=P-uEye;if(abs(uCurl)>1e-7){float RR=1./uCurl,a=d.x*uCurl;d=vec3((RR+P.y)*sin(a),(RR+P.y)*cos(a)-RR-uEye.y-(uCurl>0.?d.z*d.z*uCurl*.5:0.),d.z);}
        float dd=dot(d,f);if(dd>1.){vec2 q=vec2(dot(d,r),dot(d,u))/dd*L/${(Math.hypot(DEEP, RISE * DEEP)).toFixed(2)};float R=length(q),a=fwidth(R)*.8+1e-5;
        float disc=1.-smoothstep(${DISC.toFixed(3)}-a,${DISC.toFixed(3)}+a,length(q-vec2(0.,uRise))),ring=1.-smoothstep(.0075-a*.5,.0075+a,abs(R-${RING.toFixed(3)}));
        float on=max(disc,ring*.8)*step(-.3,dot(N,normalize(uEye-P)));
        ${day === 0 ? 'on*=0.;' : ''}
        vec3 light=mix(vec3(1.,.55,.34),vec3(1.,.86,.62),smoothstep(-.2,.2,q.y));light=mix(light,vec3(1.,.60,.30),smoothstep(0.,-.45,uRise)*disc);
        alb=mix(alb,light,on);emi+=light*on*(.50+.32*uNear+.2*uWhole);}}`,
    });
    const im = new InstancedMesh(dress(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), '#ffffff'), m, blades.length);
    const at = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), p = new Vector3(), s = new Vector3(), c = new Color();
    const tones = day === 0 ? ['#e9efe4', '#cfe0d6', '#b9d2cc'] : ['#2b2a63', '#3a2f74', '#1f2350', '#55377d', '#6d3f7f'];
    blades.forEach((bl, i) => {
      im.setColorAt(i, c.set(tones[Math.floor(b.rand() * tones.length)]));
      b.solid({ kind: 'cyl', x: bl.x, z: bl.z, r: Math.max(0.14, bl.w * 0.42), y0: y, y1: y + bl.h });
    });
    /** settle 0: facing anywhere. 1: every one of them facing (fx, fz). */
    const pose = (settle: number, fx: number, fz: number, time: number) => {
      blades.forEach((bl, i) => {
        const face = Math.atan2(fx - bl.x, fz - bl.z), k = clamp(settle * 1.5 - bl.lift * 0.5, 0, 1), e = k * k * (3 - 2 * k);
        const lift = day === 2 ? 1 + bl.lift * 9 + 0.5 * Math.sin(time * 0.5 + bl.lift * 40) : 0;
        at.compose(p.set(bl.x, y - 0.1 + lift, bl.z), q.setFromAxisAngle(up, face + bl.turn * (1 - e)), s.set(bl.w, bl.h, Math.min(0.2, bl.w * 0.3)));
        im.setMatrixAt(i, at);
      });
      im.instanceMatrix.needsUpdate = true;
    };
    pose(open.value, SX, SZ, 0);
    im.computeBoundingSphere();
    b.add(im);

    if (day === 1) {
      const k = b.kit();
      k.cyl('#e9dcc8', SX, y - 0.05, SZ, 0.95, 0.09, 0.95, 48);
      k.cyl('#5a4a86', SX, y - 0.05, SZ, 0.7, 0.1, 0.7, 48);
      k.cyl('#e9dcc8', SX, y - 0.05, SZ, 0.34, 0.115, 0.34, 48);
      b.add(k);
    }

    const orb = b.orb({
      id: 'crowd', x: mid.x, y: mid.y, z: mid.z, r: 1.5, byHand: true,
      enabled: () => t > 3.1,
      onTouch() {
        b.sound('whisper', mid.x + 20, y + 6, SZ);
        b.sound('chord', mid.x + 20, y + 6, SZ);
      },
    });
    if (day !== 1) orb.visible = false;
    let t = done ? 99 : -1, was = -1, lastX = NaN, lastZ = NaN, humAt = 0, met = false;
    return {
      reach: 420,
      update(f) {
        if (day === 0) return;
        const off = Math.hypot(f.x - SX, f.z - SZ);
        near.value = 1 - smooth(0.5, 16, off);
        const free = done || orb.found || day === 2;
        if (free) {
          // Up at dusk, down again at dawn; behind the horizon all day.
          if (clock.shift > 0) rise.value = -0.78 * (f.hour > 12 ? 1 - smooth(18.4, 20.7, f.hour) : smooth(4.1, 6.4, f.hour));
          // From now on they keep it whole for you, wherever you are.
          eye.lerp(p.set(f.x, (Number.isFinite(f.y) ? f.y : y) + EYE, f.z), 1 - Math.exp(-f.dt * 4));
          open.value = smooth(8, 20, Math.hypot(f.x - mid.x, f.z - mid.z));
          if (Math.hypot(eye.x - lastX, eye.z - lastZ) > 0.03 || day === 2) {
            lastX = eye.x;
            lastZ = eye.z;
            pose(1, eye.x, eye.z, f.time);
          }
          return;
        }
        if (t < 0) {
          // The nearer you are to the place, the more of them have turned.
          const settle = 0.62 * (1 - smooth(1, 26, off));
          if (Math.abs(settle - was) > 0.002) pose((was = settle), SX, SZ, 0);
          if (off < 9 && f.time > humAt) {
            humAt = f.time + 3.4;
            b.sound('chord', SX - 20, y + 6, SZ, 0.25 + 0.5 * near.value);
          }
          if (off < 0.95 && f.still > 0.7) {
            t = 0;
            b.sound('creak', SX - 25, y + 5, SZ, 1, 0.7);
            b.sound('rise', SX - 30, y + 14, SZ);
          }
          return;
        }
        t += f.dt;
        const k = smooth(0, 1.5, t);
        pose(0.62 + 0.38 * k, SX, SZ, 0);
        open.value = k;
        // Out of the middle of the picture, straight at your hand.
        const go = smooth(1.3, 3.4, t);
        orb.pos.set(mid.x + (SX - 1.15 - mid.x) * go, mid.y + (y + 1.45 - mid.y) * go, SZ);
        if (!met && go > 0.98) {
          met = true;
          b.sound('chime', SX - 1, y + 1.4, SZ);
        }
      },
    };
  },
};
