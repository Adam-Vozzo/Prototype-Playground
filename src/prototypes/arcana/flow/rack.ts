/**
 * The tray of packs. Positions are simple functions of how far each pack is from the fingertip;
 * springs turn those into a ripple. The rack is endless: slots are re-used as it travels.
 */
import { BufferAttribute, BufferGeometry, Euler, Group, Matrix4, Mesh, Quaternion, ShaderMaterial, Vector3, type DataArrayTexture, type IUniform } from 'three';
import { PACK_H } from './art';
import { CONSTELLATIONS } from './constellations';
import { NOISE, OUT, ROOM } from './glsl';
import { createRackMesh, type FoilShared, type PackLook, thicknessFor } from './pack';
import { clamp, ease, hash, type PoseValues, Spring } from './spring';

const SLOTS = 84;
const TILT = 0.36; // looking down into the tray
const REST = -1.06; // how far each pack is turned away
const RADIUS = 6.4;
const TONE_ORDER = [0, 1, 0, 2, 4, 0, 3, 1, 2, 0, 4, 1, 0, 2, 3, 1];

const mod = (a: number, n: number) => ((a % n) + n) % n;
export const lookOf = (i: number): PackLook => ({ layer: mod(i * 5 + 3, CONSTELLATIONS.length), tone: TONE_ORDER[mod(i, TONE_ORDER.length)] });

class Slot {
  index = NaN;
  lift = new Spring(0, 3.1, 0.5);
  yaw = new Spring(REST, 4.0, 0.66);
  push = new Spring(0, 3.6, 0.72);
  lean = new Spring(0, 3.0, 0.5);
  pitch = new Spring(0, 3.0, 0.8);
  fwd = new Spring(0, 4.4, 0.85);
  major = new Spring(0, 1.5, 1);
  thick = new Spring(0.05, 2.6, 0.55);
  all = [this.lift, this.yaw, this.push, this.lean, this.pitch, this.fwd, this.major, this.thick];
}

export function createRack(art: DataArrayTexture, shared: FoilShared, opts: { count: number; major: boolean; calm: boolean; onTick(index: number, speed: number): void }) {
  const group = new Group();
  const mesh = createRackMesh(SLOTS, art, shared);
  const slots = Array.from({ length: SLOTS }, () => new Slot());

  // Tray: a lacquered lip with a brass graduated scale that travels with the packs.
  const SEG = 96, prof: [number, number, number, number][] = [ // radius offset, y, normal y, v
    [0.66, -1.7, 0, 0], [0.66, -0.335, 0, 1], [0.655, -0.325, 0.7, 1.05], [0.60, -0.325, 1, 1.4], [0.595, -0.335, 0.7, 1.45], [0.595, -0.9, 0, 2.4],
  ];
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const HALF = 0.95;
  for (let j = 0; j < prof.length; j++) for (let i = 0; i <= SEG; i++) {
    const a = (i / SEG - 0.5) * 2 * HALF, [dr, y, ny, v] = prof[j], r = RADIUS + dr, k = j >= 4 ? -1 : 1, h = Math.sqrt(Math.max(0, 1 - ny * ny));
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r - RADIUS);
    nor.push(Math.sin(a) * h * k, ny, Math.cos(a) * h * k);
    uv.push(a * RADIUS, v);
    if (j < prof.length - 1 && i < SEG) {
      const p = j * (SEG + 1) + i, q = p + SEG + 1;
      idx.push(p, p + 1, q, q, p + 1, q + 1);
    }
  }
  const trayGeo = new BufferGeometry();
  trayGeo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  trayGeo.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  trayGeo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  trayGeo.setIndex(idx);
  const scrollU: IUniform<number> = { value: 0 }, focusU: IUniform<number> = { value: 0 }, ampU: IUniform<number> = { value: 0 }, stepU: IUniform<number> = { value: 0.12 };
  const trayMat = new ShaderMaterial({
    uniforms: { uSweep: shared.sweep, uScroll: scrollU, uFocus: focusU, uAmp: ampU, uStep: stepU },
    vertexShader: 'varying vec3 vN, vW, vP; varying vec2 vUv; void main(){ vUv = uv; vP = position; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */ `
      ${NOISE}${ROOM}${OUT}
      uniform float uScroll, uFocus, uAmp, uStep; varying vec3 vN, vW, vP; varying vec2 vUv;
      float ln(float d, float w){ float a = fwidth(d); return smoothstep(w+a, w-a*.2, abs(d)); }
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition-vW);
        float s = vUv.x/uStep+uScroll, down = -.335-vP.y, front = step(vUv.y,1.02);
        // Brass scale: a tick per pack, longer every fifth, a star every tenth.
        float t = abs(fract(s+.5)-.5)*uStep, t5 = abs(fract(s/5.+.5)-.5)*5.*uStep, h2 = abs(fract(s*2.+.5)-.5)*.5*uStep;
        float g = ln(down-.050,.0022) + ln(down-.062,.0010) + ln(down-.215,.0022);
        g += ln(t,.0020)*step(.062,down)*step(down,.105);
        g += ln(h2,.0012)*step(.062,down)*step(down,.084);
        g += ln(t5,.0030)*step(.062,down)*step(down,.138);
        vec2 st = vec2((fract(s/5.+.5)-.5)*5.*uStep, down-.172); float sa = atan(st.x,st.y), sr = length(st);
        float e = mix(.007,.024,pow(abs(cos(sa*2.)),5.)); g += smoothstep(e+fwidth(sr),e-fwidth(sr),sr);
        g = clamp(g,0.,1.)*front;
        vec3 n = normalize(N+vec3(0.,g*.25,0.)+.03*(vec3(vn(vP.xy*60.),vn(vP.yx*60.),0.)-.5));
        vec3 R = reflect(-V,n);
        vec3 lac = vec3(.0075,.0105,.021)*(1.2+.6*vn(vec2(vP.x*3.,vP.y*40.))) + room(R,.30)*.050*(1.+3.*pow(1.-clamp(dot(N,V),0.,1.),4.));
        vec3 brass = vec3(.88,.62,.29)*(room(R,.28)*.9+.13);
        vec3 c = mix(lac, brass, g);
        float lip = smoothstep(1.0,1.05,vUv.y)*step(vUv.y,1.5);
        c = mix(c, vec3(.95,.68,.33)*(room(reflect(-V,normalize(N+.05*(vn(vec2(vP.x*300.,vP.z*20.))-.5))),.2)*1.1+.10), lip);
        c *= mix(1., .10, smoothstep(1.5,1.9,vUv.y));
        // Lamplight follows the finger along the scale.
        float f = (s-uFocus)*uStep; c += vec3(1.,.70,.34)*(.05+.55*g+.35*lip)*uAmp*.55*exp(-f*f*9.);
        c *= smoothstep(1.25,.2,down)*(1.-.75*smoothstep(2.0,5.2,abs(vP.x)));
        gl_FragColor = vec4(finish(c)+dither(gl_FragCoord.xy),1.);
      }`,
  });
  const tray = new Mesh(trayGeo, trayMat);
  tray.frustumCulled = false;
  tray.rotation.x = TILT;
  group.add(mesh.mesh, tray);

  let scale = 0.7, step = 0.118, half = 12, count = opts.count, major = opts.major;
  let base = { x: 0, y: -0.4, z: -0.6 };
  let width = 2;
  const scroll = new Spring(0, 1.15, 1);
  let focus = 0, vel = 0, present = 0, amp = 0, ampTo = 0, held = false, pulling = 0, swing = 0, sideways = 0;
  const sink = new Spring(1, 1.35, 0.95); // 0 up, 1 below the screen
  const pullY = new Spring(0, 5.5, 0.62), pullX = new Spring(0, 5, 0.7), pullR = new Spring(0, 2.6, 0.32);
  let touched = false, ticked = 0, hidden = NaN, clock = 0, idle = 0, still = 0;
  const m4 = new Matrix4(), q = new Quaternion(), e = new Euler(), p3 = new Vector3(), s3 = new Vector3();

  const arc = (d: number) => (d * step) / RADIUS;
  /** Rack space → world, for a pack `d` steps from the middle. */
  const place = (sl: Slot, d: number, out: PoseValues) => {
    const a = arc(d) + sl.push.x / RADIUS;
    const X = Math.sin(a) * RADIUS, Y = sl.lift.x, Z = Math.cos(a) * RADIUS - RADIUS + sl.fwd.x;
    out.x = X; out.y = Y * Math.cos(TILT) - Z * Math.sin(TILT); out.z = Y * Math.sin(TILT) + Z * Math.cos(TILT);
    out.rx = TILT + sl.pitch.x; out.ry = sl.yaw.x + a * 0.8; out.rz = sl.lean.x;
    out.s = scale;
    return out;
  };
  const tmp: PoseValues = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 };
  const sel = () => Math.round(focus);

  const targets = (sl: Slot, i: number, snap: boolean) => {
    const d = i - focus, w = Math.exp(-(d * d) / 3.4) * amp, on = i === sel() ? present : 0;
    const near = Math.exp(-(d * d) / 0.55) * amp;
    sl.lift.to = 0.30 * w * (1 - 0.35 * present * (1 - on)) + 0.20 * on + 0.05 * Math.sin(Math.min(1, near) * 1.57) + (opts.calm ? 0 : idleWave(i));
    // Packs on the left lead with their near edge, so they turn flat to let the chosen one past.
    const yield_ = d < 0 && !on ? present * Math.exp(-((d + 1) * (d + 1)) / 5) : 0;
    sl.yaw.to = REST * (1 - 0.42 * w) * (1 - 0.93 * on) * (1 - 0.62 * yield_) + 0.05 * on;
    const open = Math.tanh(d / 0.75);
    sl.push.to = open * (0.17 * amp + (d < 0 ? 0.36 : 0.30) * present * (Math.abs(d) < 0.5 ? 0 : 1)) * (1 + 0.2 * Math.exp(-Math.abs(d) / 3));
    sl.lean.to = -0.13 * d * Math.exp(-(d * d) / 5) * amp * (1 - on);
    sl.pitch.to = -0.26 * on - 0.05 * w;
    sl.fwd.to = 0.10 * w * (1 - on) * (1 - yield_) - 0.14 * yield_ + 0.33 * on;
    sl.major.to = major ? 1 : 0;
    sl.thick.to = thicknessFor(count);
    if (i === hidden) { sl.lift.to = -0.5; }
    if (snap) for (const s of sl.all) s.snap();
  };
  /** Before anyone touches the rack, a slow ripple runs along it as an invitation. */
  const idleWave = (i: number) => {
    if (idle < 1.6 || held) return 0;
    const at = -half - 6 + ((idle - 1.6) % 6.5) * 13;
    const d = i - scroll.x - at;
    return 0.13 * Math.exp(-(d * d) / 5);
  };

  const api = {
    group,
    get focus() { return focus; },
    get selected() { return sel(); },
    get present() { return present; },
    /** Has anyone run a finger along it yet? */
    get touched() { return touched; },
    get pull() { return pullY.x; },
    get speed() { return Math.abs(vel); },
    get packHeight() { return PACK_H * scale; },
    layout(v: { width: number; base: { x: number; y: number; z: number }; scale: number }) {
      width = v.width; base = v.base; scale = v.scale;
      step = 0.158 * scale;
      stepU.value = step;
      half = Math.min(SLOTS / 2 - 1, Math.ceil(Math.asin(Math.min(0.92, (width / 2 + 1.1) / RADIUS)) * RADIUS / step));
      tray.scale.setScalar(1);
    },
    setPack(n: number, m: boolean) {
      if (m !== major) for (const s of slots) s.major.tune(1.1 + 1.4 * Math.exp(-Math.abs(s.index - focus) / 6), 1);
      count = n; major = m;
      for (const s of slots) if (Math.abs(s.index - focus) < 14) s.thick.v += 0.35;
    },
    /** World x at the rack → continuous pack number. */
    indexAt(x: number) {
      const a = Math.asin(clamp((x - base.x) / RADIUS, -0.9, 0.9));
      return scroll.x + (a * RADIUS) / step;
    },
    /** Finger on the packs. `x` world units. */
    touch(x: number, dt: number) {
      const to = api.indexAt(x), was = focus;
      focus = ease(focus, to, 26, dt);
      vel = ease(vel, (focus - was) / Math.max(dt, 1e-3), 14, dt);
      // Near the edge of the screen the tray keeps coming.
      const n = (x - base.x) / (width / 2), edge = Math.sign(n) * Math.max(0, Math.abs(n) - 0.62) / 0.38;
      if (edge) { scroll.x += edge * 9 * dt; scroll.to = scroll.x; }
      ampTo = 1; held = true; idle = -4; touched = true;
    },
    /** Lift the finger: carry on in the same direction, then settle on a pack. */
    release(fling = true) {
      held = false;
      if (!fling) vel = 0;
      vel = clamp(vel, -46, 46);
    },
    /** Hovering mouse: like touch, but the tray stays put afterwards. */
    leave() { held = false; vel = 0; },
    nudge(n: number) {
      focus = sel() + n; vel = 0; ampTo = 1; held = false; idle = -4;
    },
    goTo(i: number) { focus = i; vel = 0; held = false; ampTo = 1; idle = -4; },
    scrollBy(d: number) { vel = clamp(vel + d, -40, 40); held = false; ampTo = 1; idle = -4; },
    /** Drag the presented pack upwards. */
    drag(up: number, side: number) { pulling = 1; pullY.to = up; sideways = side; pullX.to = side; },
    dropBack() { pulling = 0; pullY.to = 0; pullX.to = 0; },
    /** World pose of the presented pack (for handing over to the hero). */
    poseOf(i: number): PoseValues {
      const sl = slots[mod(i, SLOTS)];
      place(sl, i - scroll.x, tmp);
      return { ...tmp, x: tmp.x + base.x + pullX.x, y: tmp.y + base.y + pullY.x + sinkY(), z: tmp.z + base.z + pullY.x * 0.25, rz: tmp.rz + swing };
    },
    hide(i: number) { hidden = i; },
    show() { hidden = NaN; pullY.snap(0); pullX.snap(0); pullR.snap(0); pulling = 0; },
    raise(now = false) { sink.to = 0; if (now) sink.snap(); group.visible = true; idle = 0; },
    lower(now = false) { sink.to = 1; if (now) sink.snap(); },
    fixed(h: number) {
      if (!group.visible) return;
      sink.step(h);
      if (sink.to === 1 && sink.x > 0.97) { group.visible = false; return; }
      clock += h;
      idle += h;
      if (!held) {
        vel *= Math.exp(-h * 1.9);
        if (Math.abs(vel) > 1.1) focus += vel * h;
        else {
          vel = 0;
          focus = ease(focus, Math.round(focus), 11, h);
        }
        scroll.to = focus;
        scroll.step(h);
      }
      still = Math.abs(vel) < 1.6 ? still + h : 0;
      const want = still > 0.16 || pulling ? 1 : 0;
      present = ease(present, want, want ? 7 : 16, h);
      ampTo = Math.max(0, held ? 1 : Math.abs(vel) > 1 ? 1 : 0.55 * want + 0.45);
      amp = ease(amp, ampTo * (1 - 0.35 * present), 9, h);
      pullY.step(h); pullX.step(h);
      pullR.to = clamp((sideways - pullX.x) * -0.5, -0.4, 0.4) + (pulling ? -pullX.v * 0.05 : 0);
      pullR.step(h);
      swing = pullR.x;
      const t = sel();
      if (t !== ticked) {
        ticked = t;
        opts.onTick(t, clamp(Math.abs(vel) / 30));
      }
      const c = Math.round(scroll.x);
      for (let i = c - half; i <= c + half; i++) {
        const sl = slots[mod(i, SLOTS)], fresh = sl.index !== i;
        sl.index = i;
        targets(sl, i, fresh);
        for (const s of sl.all) s.step(h);
      }
    },
    update() {
      if (!group.visible) return;
      const c = Math.round(scroll.x), s = sel();
      let n = 0;
      const sy = sinkY();
      for (let i = c - half; i <= c + half; i++) {
        if (i === hidden) continue;
        const sl = slots[mod(i, SLOTS)], d = i - scroll.x, me = i === s;
        place(sl, d, tmp);
        const up = me ? pullY.x : 0;
        e.set(tmp.rx - up * 0.12, tmp.ry, tmp.rz + (me ? swing : 0));
        q.setFromEuler(e);
        p3.set(tmp.x + base.x + (me ? pullX.x : 0), tmp.y + base.y + up + sy, tmp.z + base.z + up * 0.25);
        s3.setScalar(tmp.s);
        m4.compose(p3, q, s3);
        const look = lookOf(i), far = Math.abs(arc(d) * RADIUS);
        const shade = (1 - 0.86 * clamp((far - width * 0.34) / (width * 0.42 + 0.5))) * (me ? 1 : 1 - 0.34 * present * Math.exp(-((i - focus) ** 2) / 40)) * (0.93 + 0.14 * hash(i * 3.3));
        mesh.set(n++, m4, look.layer, look.tone, clamp(sl.major.x), Math.max(0.01, sl.thick.x), Math.exp(-((i - focus) ** 2) / 2.4) * amp + (me ? present * 0.95 : 0), shade, (sl.lift.x + up) / scale);
      }
      mesh.commit(n);
      tray.position.set(base.x, base.y + sy, base.z);
      scrollU.value = scroll.x % 10;
      focusU.value = focus - scroll.x + scrollU.value;
      ampU.value = amp;
    },
    dispose() {
      mesh.dispose();
      trayGeo.dispose();
      trayMat.dispose();
    },
  };
  const sinkY = () => -sink.x * 3.2;
  return api;
}
export type Rack = ReturnType<typeof createRack>;
