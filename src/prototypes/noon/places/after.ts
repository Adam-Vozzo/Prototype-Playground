/**
 * The day after tomorrow's midnight. Nothing has happened here yet, so the only
 * things standing are the ones you found, in white. As you walk, the last sun
 * goes over and down behind you, and your shadow runs out ahead. Then it gets up.
 */
import { DoubleSide, Group, Mesh, PlaneGeometry, type Object3D, type ShaderMaterial } from 'three';
import { figureKit } from '../figure';
import { dress, Kit } from '../kit';
import { mat } from '../materials';
import { MOMENTS } from '../moments';
import { clamp, DAY_NAMES, lerp, smooth, wordClock } from '../time';
import type { PlaceSpec } from '../types';

const W = '#fbf7ee', S = '#efe8dc', PENCIL = '#8b85a3';
/** How far your shadow has to reach before it can stand. */
const LONG = 15, H = 2.24;
/** How close it comes. */
const STAND = 2.5;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** What is left of each place, around (x, 0), with the path along z = 0. `s` is the side it stands on. */
const LEFT: Record<string, (k: Kit, x: number, s: number) => void> = {
  // The gap you walked through: it lies right across the way.
  midnight: (k, x) => { for (const e of [-1, 1]) k.box(W, x, 0, e * 15.4, 2.4, 34, 28); },
  // The nine, no higher than your knee, still bent over something.
  voice: (k, x, s) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, px = x + Math.sin(a) * 1.5, pz = s * 5 + Math.cos(a) * 1.5; k.lathe(W, px, 0, pz, [[0.001, 0], [0.2, 0], [0.15, 0.2], [0.1, 0.5], [0.1, 0.62], [0.03, 0.7], [0.001, 0.71]], 18, [-0.24, a, 0]).ball(W, px - Math.sin(a) * 0.2, 0.8, pz - Math.cos(a) * 0.2, 0.09, [0.9, 1.15, 0.95], 0, 14); } },
  far: (k, x, s) => { k.box(W, x, 0, s * 13, 0.7, 0.3, 0.7); let h = 0.9; for (let i = 0; i < 40; i++) { const w = 0.7 * 1.075 ** i, t = 0.16 + w * 0.03; k.box(i % 2 ? W : S, x, h, s * 13, w, t, w, i * 0.07); h += t * 1.45; } },
  // Only the lids, shut, as wide as a house.
  sleeper: (k, x, s) => { for (const e of [-1, 1]) { const px = x + e * 7, pz = s * 15; k.ball(W, px, 0, pz, 4.6, [1, 0.62, 0.8]); k.tube(S, Array.from({ length: 9 }, (_, i): [number, number, number] => { const a = Math.PI * (i / 8); return [px - Math.cos(a) * 4.9, 0.3 + Math.sin(a) * 0.35, pz - s * (0.4 + Math.sin(a) * 3.9)]; }), 0.2, 40); } },
  orchard: (k, x, s) => { for (const [dx, dz, h, r] of [[0, 11, 9, 3.6], [-5, 7, 3.4, 1.3], [4.5, 6, 2, 0.8], [6, 15, 5, 2], [-7, 17, 6, 2.3]]) k.cyl(S, x + dx, 0, s * dz, r * 0.07, h, r * 0.05, 14).ball(W, x + dx, h + r * 0.8, s * dz, r); },
  stair: (k, x, s) => { for (let i = 0; i < 22; i++) k.box(i % 2 ? S : W, x - 7 + i * 0.7, i * 0.5, s * (8 + i * 0.12), 0.72, 0.5, 5); },
  // Still telling the time, though there is only one left to tell.
  dial: (k, x, s) => k.box(W, x, 0, s * 9, 2.6, 62, 0.9),
  vase: (k, x, s) => k.lathe(W, x, 0, s * 7, [[0.001, 0], [0.9, 0], [1, 0.12], [1.7, 1.4], [2.05, 2.6], [1.75, 3.8], [0.86, 4.7], [0.7, 5.2], [0.95, 5.7], [1.05, 5.75], [0.8, 5.55], [0.55, 5]], 64),
  parts: (k, x, s) => { for (let i = 0; i < 27; i++) { const a = (i % 3) - 1, b = Math.floor(i / 3) % 3, c = Math.floor(i / 9) - 1; k.box(i % 2 ? S : W, x + a * 1.5, 0.35 + b * 1.5, s * 8 + c * 1.5, 1.22, 1.22, 1.22); } },
  well: (k, x, s) => { k.ring(W, x, 0.35, s * 8, 4.4, 0.6); for (let i = 1; i < 5; i++) k.ring(S, x, 0.04, s * 8, 4.4 - i * 0.95, 0.09); k.ball(W, x, 0.1, s * 8, 0.32); },
  spire: (k, x, s) => k.cyl(W, x, 0, s * 26, 1.5, 78, 0.06, 28),
  crowd: (k, x, s) => { for (let i = 0; i < 70; i++) { const a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 47.3) * 24634.6, u = a - Math.floor(a), v = b - Math.floor(b); k.box(i % 3 ? W : S, x + (u - 0.5) * 15, 0, s * (4 + v * 15), 0.34, 2.2 + 5 * v * u + u * 2.4, 0.07, u * 3 + v * 2); } },
  // The wall with you missing from it, in your own size. The way goes through.
  theatre: (k, x) => {
    const you: [number, number][] = [[0.85, 0], [0.72, 0.8], [0.52, 1.7], [0.5, 2.3], [0.42, 2.6], [0.2, 2.78], [0.34, 3.05], [0.36, 3.35], [0.2, 3.65], [0, 3.72]];
    const cut = [...you.map(([a, b]): [number, number] => [-a, b]), ...you.slice(0, -1).reverse()];
    k.slab(W, x, 0, 0, [[-7, 0], ...cut, [7, 0], [7, 5.2], [-7, 5.2]], 0.5, Math.PI / 2);
  },
};

export const after: PlaceSpec = {
  id: 'after', name: 'The day after', quiet: true, x: 0, z: 0, r: 60, days: [3],
  build(b) {
    const found = MOMENTS.filter((m) => b.found(m.id)), n = found.length;
    const from = 46, gap = n > 8 ? 25 : 30, end = Math.max(190, from + n * gap + 50);
    const way = new Group();
    b.add(way);

    const floor = new PlaneGeometry(1500, 900, 150, 24).rotateX(-Math.PI / 2).translate(260, 0, 0);
    const ground = b.add(new Mesh(dress(floor, '#f3ecdf'), mat({
      // One line drawn along the paper, which is all the direction there is.
      head: 'uniform float uWay;', uniforms: { uWay: { value: 0 } },
      fragment: `{float w=max(fwidth(vL.z),.001);float l=1.-smoothstep(.035,.035+w,abs(vL.z-uWay));alb=mix(alb,vec3(.30,.28,.42),l*.55*min(1.,.06/w+.2)*smoothstep(4.,30.,P.x)*(1.-smoothstep(${(end - 22).toFixed(1)},${(end - 10).toFixed(1)},P.x)));}`,
    }))) as Mesh;
    ground.userData.noShadow = true;

    const k = b.kit(), at: { x: number; id: string; sung: boolean; z?: number }[] = [];
    found.forEach((m, i) => {
      const x = from + i * gap;
      LEFT[m.id]?.(k, x, i % 2 ? 1 : -1);
      at.push({ x, id: m.id, sung: false });
    });
    if (!k.empty) way.add(new Mesh(k.build(), mat()));

    // Room for everything else: a plot marked out on the paper, with its hour standing in it.
    const rest = MOMENTS.filter((m) => !b.found(m.id)), free: [number, number][] = [];
    for (let x = 32; x < end - 26; x += 13) for (const s of [-1, 1]) {
      const taken = at.some((a, i) => Math.abs(a.x - x) < (a.id === 'midnight' ? 12 : 11) && (a.id === 'midnight' || a.id === 'theatre' || s === (i % 2 ? 1 : -1)));
      if (!taken) free.push([x, s]);
    }
    const plots = b.kit();
    rest.forEach((m, i) => {
      const [x, s] = free[Math.floor(((i + 0.5) * free.length) / rest.length)], z = s * (6.2 + (i % 3) * 1.6), r = 3.4;
      for (let e = 0; e < 4; e++) for (const o of [-2, 0, 2]) {
        const c = Math.cos((e * Math.PI) / 2), q = Math.sin((e * Math.PI) / 2);
        plots.box(PENCIL, x + c * r + q * o, 0, z + q * r + c * o, e % 2 ? 1.25 : 0.09, 0.025, e % 2 ? 0.09 : 1.25);
      }
      const hour = b.words(`${wordClock(m.hour).replace(' past ', '\npast ').replace(' to ', '\nto ')}${m.day === 0 || m.day === 2 ? `,\n${DAY_NAMES[m.day]}` : ''}`, { x, y: 1.5, z, rot: -Math.PI / 2, size: 0.82, ink: '#4d476b' }), ink = (hour as Mesh).material as ShaderMaterial;
      // The hours come up as you get near, so that the far ones never crowd each other.
      ink.fragmentShader = ink.fragmentShader.replace('alpha*=.92;', 'alpha*=.92*(1.-smoothstep(24.,40.,distance(cameraPosition,P)));');
      way.add(hour);
      at.push({ x, id: m.id, sung: false, z });
    });
    if (!plots.empty) way.add(new Mesh(plots.build(), mat()));

    // You, without you.
    const dark = { value: 1 }, flat = { value: 1 };
    const you = new Group(), lean = new Group();
    const body = new Mesh(figureKit(found.map((m) => m.id), '#fbf7ee').build(), mat({
      head: 'uniform float uDark,uFlat;', uniforms: { uDark: dark, uFlat: flat }, side: DoubleSide,
      // Exactly the colour of a shadow on this ground, until it is on its feet.
      after: 'vec3 sh=mix(vec3(.90,.84,.74),vec3(.85),.5)*pal(AMB,12.)*.66;c=mix(c,mix(sh*vec3(.42,.40,.52),sh,uFlat),uDark);',
    }));
    body.userData.noShadow = true;
    lean.add(body);
    you.add(lean);
    you.visible = false;
    b.add(you);

    let t = -1, met = 0, z0 = NaN, was = -1e3, told = false, over = false, px = 0, pz = 0, step = 0;
    let len = 1, hx = 1, hz = 0, lx = 0, lz = 0, away = 0;
    let own: Object3D | null = null;
    const mine = (on: boolean) => {
      own ??= way.parent?.parent?.parent?.children.find((o) => o.userData.figure) ?? null;
      own?.scale.setScalar(on ? 1 : 0.0001);
    };
    const reset = (z: number) => {
      z0 = clamp(z, -330, 330);
      way.position.z = z0;
      (ground.material as ReturnType<typeof mat>).uniforms.uWay.value = z0;
      t = -1;
      met = 0;
      over = false;
      you.visible = false;
      dark.value = 1;
      at.forEach((a) => (a.sung = false));
      mine(true);
    };
    return {
      reach: 1e5,
      update(f) {
        if (Number.isNaN(z0) || (f.x < 30 && (was - f.x > 40 || over || (t < 0 && Math.abs(f.z - z0) > 60)))) reset(f.z);
        was = f.x;
        // One last day, as long as the walk: the sun goes over and down behind you.
        const u = clamp((f.x - 10) / (end - LONG - 10), 0, 1), low = smooth(0.05, 1, u);
        f.sun.set(lerp(0.42, -1, low), lerp(0.8, 0.165, low), lerp(0.36, 0.02, low)).normalize();
        if (!told && f.x > 16) {
          told = true;
          b.say(!rest.length ? 'Everything you found is here.' : n ? 'What you found is here. There is room for the rest.' : 'Nothing is here yet, but there is room for it.');
        }
        for (const a of at) if (a.z !== undefined) {
          // An empty plot, if you stand in it, hums a little of what belongs there.
          const on = Math.abs(f.x - a.x) < 3.4 && Math.abs(f.z - z0 - a.z) < 3.4;
          if (on && !a.sung) b.sound(`of:${a.id}`, a.x, 1, z0 + a.z, 0.2);
          a.sung = on;
        } else if (!a.sung && f.x > a.x - 7) {
          a.sung = true;
          if (f.x < a.x + 12) b.sound(`of:${a.id}`, a.x, 2, z0, 0.42);
        }
        const vx = (f.x - lx) / Math.max(f.dt, 1e-3), vz = (f.z - lz) / Math.max(f.dt, 1e-3), pace = Math.min(16, Math.hypot(vx, vz));
        lx = f.x;
        lz = f.z;
        if (t < 0) {
          // At the end of the way, or sooner if you have passed everything and stand and wait.
          if (f.x > end - LONG || (low > 0.8 && f.still > 8 && f.x > from + (n - 1) * gap + 6)) {
            t = 0;
            px = f.x;
            pz = f.z;
            const flat2 = Math.hypot(f.sun.x, f.sun.z);
            len = Math.min(16, (H * flat2) / Math.max(0.1, f.sun.y));
            hx = -f.sun.x / flat2;
            hz = -f.sun.z / flat2;
            mine(false);
            b.sound('breath', f.x + 8, 1, f.z, 0.9);
          } else return;
        }
        t += f.dt;
        you.visible = true;
        if (t < 4.8) {
          // It slides off your feet, shortens, and gets up, looking away. Run, and it still keeps ahead.
          const go = smooth(0.4, 4.4, t), up = smooth(1.4, 4.6, t);
          px = Math.max(px, f.x);
          pz = f.z;
          you.position.set(px + hx * go * 12.5, 0.02, pz + hz * go * 12.5);
          you.rotation.y = Math.atan2(-hx, -hz);
          lean.rotation.x = -(1 - up) * (Math.PI / 2 - 0.004);
          flat.value = 1 - up;
          lean.scale.set(1, lerp(len / H, 1, smooth(0.6, 4.2, t)), lerp(0.02, 1, up));
          step = 0;
          away = 0;
          return;
        }
        lean.scale.setScalar(1);
        flat.value = 0;
        // Then it turns, and walks to meet you, and stops. Wherever you have got to, it comes round in front.
        let dx = you.position.x - f.x, dz = you.position.z - f.z;
        const near = Math.hypot(dx + vx * f.dt, dz + vz * f.dt);
        if (t > 5.2 && dx * vx + dz * vz < near * pace * 0.6) {
          // Beside or behind you while you go: it keeps up.
          const along = 1 - smooth(8, 16, near);
          dx += vx * f.dt * along;
          dz += vz * f.dt * along;
        }
        const d0 = Math.max(0.01, Math.hypot(dx, dz)), lost = away ? Math.max(0, (d0 - away) / Math.max(f.dt, 1e-3)) : 0;
        const going = t > (d0 > 17 ? 5.2 : 6.6) ? 1 : 0;
        const want = going * (clamp((d0 - STAND) * 1.6, 0, 3.2) + 12 * smooth(12.5, 19, d0) + (d0 > STAND ? Math.min(16, lost) : 0));
        const d = Math.max(2.1, d0 - want * f.dt);
        let at2 = Math.atan2(-dx, -dz);
        const off = wrap(f.yaw - at2);
        if (going && d < 8 && Math.abs(off) > (met ? 0.9 : 0.12)) at2 += clamp(off * 2, -1, 1) * f.dt * 1.9 * (1 - smooth(4.5, 8, d));
        dx = -Math.sin(at2) * d;
        dz = -Math.cos(at2) * d;
        away = d;
        const mx = f.x + dx - you.position.x, mz = f.z + dz - you.position.z, walked = Math.min(3 * f.dt, Math.hypot(mx, mz));
        you.position.set(f.x + dx, 0.02, f.z + dz);
        you.rotation.y += wrap(at2 + Math.PI - you.rotation.y) * Math.min(1, f.dt * (t < 6.6 ? 2.6 : 7));
        step += walked;
        const trot = Math.min(1, walked / Math.max(f.dt, 1e-3));
        if (trot > 0.3 && Math.floor(step / 1.5) !== Math.floor((step - walked) / 1.5)) b.sound('step', you.position.x, 0, you.position.z, 0.28, 1.6);
        lean.rotation.set(0, 0, Math.sin(step * 2.1) * 0.035 * trot);
        you.position.y = 0.02 + Math.abs(Math.sin(step * 2.1)) * 0.03 * trot;
        if (met || (d < STAND + 0.5 && t > 6.6 && Math.abs(off) < 0.8)) {
          if (!met) b.sound('chord', you.position.x, 2, you.position.z, 0.7);
          met += f.dt;
          // Close to, it is not dark at all.
          dark.value = 1 - 0.92 * smooth(0.8, 4.2, met);
          lean.rotation.x = -0.1 * smooth(1.4, 3, met) * (1 - smooth(3.6, 4.8, met));
          if (met > 5.2 && !over) {
            over = true;
            mine(true);
            b.finish();
          }
        }
      },
    };
  },
};
