/**
 * The Voice. Two in the morning, and nothing to see. There is a hum. Walk until
 * it is all round you, then stand still: a lamp wakes, and nine very large
 * figures turn out to have been bending over you the whole time. Before that
 * there is one thing to notice: in nine places there are no stars.
 */
import { InstancedMesh, LatheGeometry, Matrix4, Mesh, Quaternion, SphereGeometry, Vector2, Vector3 } from 'three';
import { Kit } from '../kit';
import { mat } from '../materials';
import { clamp, clock, smooth } from '../time';
import type { PlaceSpec } from '../types';

const X = 220, Z = -150, RING = 13.5, N = 9;
const TALL = 17;

/** The same shape as you, seventeen metres high. */
function giant() {
  const k = new Kit(), s = TALL / 2.24;
  const robe = new LatheGeometry([[0.001, 0], [0.5, 0], [0.45, 0.12], [0.36, 0.4], [0.28, 0.75], [0.225, 1.05], [0.225, 1.25], [0.25, 1.45], [0.245, 1.55], [0.19, 1.65], [0.09, 1.72], [0.07, 1.78], [0.068, 1.86], [0.001, 1.87]].map(([r, h]) => new Vector2(r * s, h * s)), 48);
  k.geo(robe, { color: '#5f7ff0', pattern: 'flutes' }).geo(new SphereGeometry(0.205 * s, 36, 24), '#f0dfd0', 0, 2 * s, 0, 0, [0.9, 1.18, 0.95]);
  return k.build();
}

export const voice: PlaceSpec = {
  id: 'voice',
  name: 'The Voice',
  x: X, z: Z, r: 15, flat: 40,
  build(b) {
    const y = b.y, day = b.day, done = b.found('voice');
    const bow = { value: day === 2 ? -0.55 : done ? -0.4 : 1 }, show = { value: day === 1 && !done ? 0 : 1 };
    const m = mat({
      head: 'uniform float uBow,uShow;',
      uniforms: { uBow: bow, uShow: show },
      // Bend from the waist, towards the middle.
      vertex: `{float s=clamp(p.y/${TALL.toFixed(1)},0.,1.2);float a=uBow*.62*s*s;
        float yy=p.y-6.;if(yy>0.){float c=cos(a),q=sin(a);p.yz=vec2(6.+yy*c-p.z*q,p.z*c+yy*q);n.yz=vec2(n.y*c-n.z*q,n.z*c+n.y*q);}}`,
      // Unlit they are the colour of the sky behind them, and only hide the stars.
      fragment: 'float dark=step(uShow*1.02,h12(floor(gl_FragCoord.xy)));vec3 way=normalize(vB-uCam);if(dark>.5&&way.y<.015)discard;',
      after: 'if(dark>.5)c=skyCol(way,uHour);',
    });
    const im = new InstancedMesh(giant(), m, N), at = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
    /** By day, once there is a day here, they all face `sun`; 0 leaves them facing the lamp. */
    const face = (sun: number, by: number) => {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + 0.35, home = a + (day === 2 ? 0 : Math.PI), d = sun - home;
        at.compose(new Vector3(X + Math.sin(a) * RING, y - 0.05, Z + Math.cos(a) * RING), q.setFromAxisAngle(up, home + Math.atan2(Math.sin(d), Math.cos(d)) * by), new Vector3(1, 1 + 0.07 * Math.sin(i * 2.4), 1));
        im.setMatrixAt(i, at);
      }
      im.instanceMatrix.needsUpdate = true;
    };
    // Tomorrow they have turned round, and look out.
    face(0, 0);
    let facing = 0, lean = -0.4;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + 0.35, x = X + Math.sin(a) * RING, z = Z + Math.cos(a) * RING;
      if (day !== 1 || done) b.solid({ kind: 'cyl', x, z, r: 3.1, y0: y, y1: y + 12 });
    }
    b.add(im);

    // The lamp: one bulb on a thin stem, dark until you wait for it.
    const LX = X + 1.9, LZ = Z - 1.1, wake = { value: 0 };
    const k = b.kit();
    k.cyl('#2a2c50', LX, y, LZ, 0.32, 0.07, 0.3).cyl('#2a2c50', LX, y, LZ, 0.03, 2.5, 0.03, 10).ball('#ffe2b4', LX, y + 2.62, LZ, 0.2, 1, 0, 20);
    const stem = b.add(k, mat({ head: 'uniform float uWake;', uniforms: { uWake: wake }, fragment: `if(uWake<.004)discard;if(vC.r>.9)emi+=vec3(1.,.72,.42)*2.4*uWake;` }));
    const lamp = b.lamp({ x: LX, y: y + 2.62, z: LZ, r: 58, color: '#ffd9ae', power: 0 });

    const orb = b.orb({
      id: 'voice', x: X, y: y + 1.4, z: Z,
      enabled: () => lit > 0.55,
      onTouch() {
        t = 0;
        b.sound('whisper', X, y + 9, Z);
        b.sound('breath', X, y + 14, Z, 1, 0.8);
      },
    });
    // It can be heard but not seen: keep the ball out of the camera's layer, not out of the world.
    const ball = (orb as unknown as { mesh: Mesh }).mesh;
    if (day === 1 && !done) ball.layers.set(1);
    if (day !== 1) orb.visible = false;

    let lit = done || day !== 1 ? 1 : 0, awake = lit > 0, t = -1, solid = lit > 0;
    const set = (time: number) => {
      wake.value = lit;
      show.value = day === 1 && !done && t < 0 ? smooth(0.12, 0.9, lit) : 1;
      stem.visible = lit > 0.004;
      lamp.power = (day === 0 ? 1.1 : 2.5) * lit * (1 + 0.03 * Math.sin(time * 9) * Math.sin(time * 2.3));
    };
    set(0);
    if (day === 0) lamp.power = 0;
    return {
      update(f) {
        if (day === 0) return;
        if (day === 1 && !done && t < 0) {
          const close = f.near < 7.5;
          if (!awake && close && f.still > 1.8) {
            awake = true;
            b.sound('lamp', LX, y + 2.6, LZ, 0.8);
            b.sound('breath', X, y + 13, Z, 0.8);
          }
          if (awake && f.near > 11.5) awake = false;
          lit = clamp(lit + (awake ? f.dt / 3.4 : -f.dt / 1.1), 0, 1);
          ball.layers.set(lit > 0.02 ? 0 : 1);
          // Once seen, they are really there.
          if (!solid && lit > 0.3) {
            solid = true;
            for (let i = 0; i < N; i++) {
              const a = (i / N) * Math.PI * 2 + 0.35;
              b.solid({ kind: 'cyl', x: X + Math.sin(a) * RING, z: Z + Math.cos(a) * RING, r: 3.1, y0: y, y1: y + 12 });
            }
          }
          // Very slow breathing while they wait.
          bow.value = 1 + 0.03 * Math.sin(f.time * 0.8);
        } else {
          if (t >= 0) {
            t += f.dt;
            lit = Math.min(1, lit + f.dt);
            bow.value = 1 - 1.4 * smooth(0.6, 7, t);
          } else bow.value = (day === 2 ? -0.55 : -0.4) + 0.03 * Math.sin(f.time * 0.8);
          if (day === 1 && clock.shift > 0 && (t < 0 || t > 9)) {
            // Sunflowers: they lean after the sun all day, and bend over the lamp again at night.
            const light = smooth(5, 6.6, f.hour) * (1 - smooth(18.6, 20.4, f.hour));
            if (light > 0 || facing > 0) face(Math.atan2(f.sun.x, f.sun.z), (facing = light));
            lean += (1 - 0.35 * light - lean) * (1 - Math.exp(-f.dt * 0.7));
            bow.value = lean + 0.03 * Math.sin(f.time * 0.8);
          }
        }
        set(f.time);
      },
    };
  },
};
