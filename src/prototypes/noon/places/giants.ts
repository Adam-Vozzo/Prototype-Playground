/**
 * Things too big to be anywhere in particular. They are there to be seen from
 * three hours away and walked towards.
 */
import { Group, InstancedMesh, Matrix4, Mesh, PlaneGeometry, SphereGeometry } from 'three';
import { dress, Kit } from '../kit';
import { mat, plaster } from '../materials';
import { MOMENTS } from '../moments';
import { paletteCss } from '../palette';
import { clamp } from '../time';
import type { PlaceSpec } from '../types';

/* ---- The Door of the other half ------------------------------------------ */

const DW = 24, DH = 58;
/** Two doors on opposite sides of the clock, each full of the other's sky. */
function halfDay(id: string, x: number, z: number, toX: number, toZ: number, look: string, line: string): PlaceSpec {
  return {
    id, name: 'The Other Half', line, x, z, r: 40, flat: 30, days: [1, 2],
    build(b) {
      const y = b.y, k = b.kit(), to = toX / 100;
      for (const s of [-1, 1]) {
        k.box(look, x + s * (DW / 2 + 1.5), y - 1, z, 3, DH + 1, 4.4);
        b.solid({ kind: 'box', x: x + s * (DW / 2 + 1.5), z, hw: 1.5, hd: 2.2, y0: y - 1, y1: y + DH });
      }
      k.box(look, x, y + DH, z, DW + 6, 3.4, 4.4).box(look, x, y - 0.6, z, DW, 0.62, 5.4);
      b.add(k);
      const pane = mat({
        side: 2,
        after: `{float T=hourAt(${toX.toFixed(1)});vec3 d=normalize(vP-uCam);c=skyCol(d,T);
          float e=.012*sin(vP.x*.35)+.02*(vnoise(vec2(d.x*9.,3.))-.5);
          float g=smoothstep(.0015,-.0015,d.y+e);
          vec2 q=d.xz/max(.02,-d.y);
          vec3 gr=mix(pal(GA,T),pal(GB,T),step(.5,vnoise(q*.35+uCam.xz*.02)))*(pal(SUN,T)*.42+pal(AMB,T)*.62);
          gr=mix(gr,pal(HOR,T),smoothstep(-.14,0.,d.y));
          vec3 sd=sunDirAt(T);float dayl=smoothstep(-.05,.1,sd.y);
          float sa=acos(clamp(dot(d,sd),-1.,1.));
          c=mix(c,pal(SUN,T)*1.15+.1,(1.-smoothstep(.064,.068,sa))*dayl);
          /* stars, when it is night in there */
          vec2 sq=vec2(atan(d.x,d.z),asin(d.y))*30.;vec2 i=floor(sq),f=fract(sq)-.5;float s=h12(i);
          float px=fwidth(sq.y);float rr=.03+.06*pow(h12(i+17.),5.);
          c+=vec3(.86,.92,1.)*smoothstep(rr+px,rr-px*.2,length(f-(vec2(h12(i+5.),h12(i+11.))-.5)*.5))*step(.45,s)*(1.-dayl)*.9;
          c=mix(c,gr,g);}`,
      });
      const m = new Mesh(dress(new PlaneGeometry(DW, DH).translate(0, DH / 2, 0), { color: '#ffffff', glow: 1 }), pane);
      m.position.set(x, y, z);
      m.userData.noShadow = true;
      b.add(m, pane);
      // Afternoon falls out of it on both sides.
      if (to > 6 && to < 18) for (const s of [-1, 1]) b.lamp({ x, y: y + 24, z: z + s * 7, r: 96, color: '#ffe0a8', power: 9 });
      if (b.day === 2) return;
      let side = 0;
      return {
        update(f) {
          const now = Math.sign(f.z - z) || 1;
          if (side && now !== side && Math.abs(f.x - x) < DW / 2 && Math.abs(f.z - z) < 1.5) {
            side = 0;
            b.travel(toX + f.x - x, toZ + now * 1.4, f.yaw);
            return;
          }
          side = f.near < 24 ? now : 0;
        },
      };
    },
  };
}

/* ---- The Balance --------------------------------------------------------- */

const BX = 985, BZ = -84, BR = 27, BH = 44;
const balance: PlaceSpec = {
  id: 'balance', name: 'The Balance', line: 'It has not fallen yet, at this hour.', x: BX, z: BZ, r: 40, flat: 34,
  build(b) {
    const y = b.y, k = b.kit();
    k.lathe('#23306b', BX, y - 1, BZ, [[17, 0], [12, 3], [6.5, 12], [2.6, 27], [0.5, BH], [0.01, BH + 0.4]], 64);
    b.add(k);
    b.solid({ kind: 'cyl', x: BX, z: BZ, r: 12, y0: y - 1, y1: y + 6 });
    const g = new Group(), s = new Kit();
    // Four quarters and a belt, so you can see it turn.
    for (let i = 0; i < 4; i++) {
      const q = new SphereGeometry(BR, 40, 48, (i * Math.PI) / 2, Math.PI / 2);
      s.geo(q, i % 2 ? '#f6e9d0' : '#e58fa6');
    }
    s.ring('#23306b', 0, 0, 0, BR + 0.05, 0.7, 0, Math.PI * 2, 120);
    s.ball('#f0b64a', 0, BR + 1.6, 0, 1.8, 1, 0, 28);
    g.add(new Mesh(s.build(), plaster));
    b.add(g);
    return {
      reach: 1200,
      update(f) {
        // It rolls on its point as the hour moves, and swings back.
        const h = f.hour - BX / 100, tilt = b.day === 2 ? 0.9 : 0.34 * Math.sin(h * 1.7);
        const lift = b.day === 2 ? 26 : 0;
        g.rotation.set(0, h * 0.9, tilt, 'YXZ');
        g.position.set(BX - Math.sin(tilt) * 2.4, y + BH - 1 + BR + lift, BZ);
      },
    };
  },
};

/* ---- The Fold ------------------------------------------------------------ */

const FX = 1010, FW = 150, FR = 26, FT = 128, FZ = -368;
/** A cut edge, one pixel soft. A macro, because the vertex shader has no fwidth. */
const FOLD_LOOK = '#define fb(v,e) smoothstep(e-max(fwidth(v),1e-4)*.8,e+max(fwidth(v),1e-4)*.8,v)\n';
/** The ground turns a corner and goes on, up, with everything that was standing on it. */
const fold: PlaceSpec = {
  id: 'fold', name: 'The Fold', line: 'The map was put away badly.', x: FX, z: FZ + 34, r: 62, flat: 74, level: 2, days: [1, 2],
  build(b) {
    const y = b.y, up = b.day === 2 ? 40 : 0;
    // Along the paper: s metres from where the bend starts.
    const at = (s: number, off = 0): [number, number, number, number] => {
      const L = (Math.PI / 2) * FR;
      if (s < 0) return [y + off, FZ - s, 0, 0];
      if (s < L) {
        const a = s / FR;
        return [y + FR - Math.cos(a) * (FR - off), FZ - Math.sin(a) * (FR - off), a, 0];
      }
      return [y + FR + (s - L), FZ - FR + off, Math.PI / 2, 0];
    };
    const total = (Math.PI / 2) * FR + FT, g = new PlaneGeometry(FW, 1, 60, 70), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const s = (0.5 + P.getY(i)) * total, [py, pz] = at(s, 0.03), px = P.getX(i);
      // Torn along the top.
      const tear = s > total - 1 ? -Math.abs(Math.sin(px * 0.31) * 5 + Math.sin(px * 0.93) * 3) : 0;
      P.setXYZ(i, FX + px, py + tear, pz);
    }
    g.computeVertexNormals();
    dress(g, '#ffffff');
    const paper = mat({
      side: 2, head: FOLD_LOOK,
      fragment: `{float s=vP.z<${(FZ - FR + 0.5).toFixed(1)}?${((Math.PI / 2) * FR).toFixed(2)}+vP.y-${(y + FR).toFixed(2)}:${FR.toFixed(1)}*acos(clamp((${(y + FR).toFixed(2)}-vP.y)/${FR.toFixed(1)},-1.,1.));
        vec2 p=vec2(vP.x,${FZ.toFixed(1)}-s);float h=hourAt(P.x);
        float a=vnoise(p/61.+4.),q=vnoise(p/83.+31.)*.65+vnoise(p/37.+9.)*.35;
        alb=pal(GA,h);alb=mix(alb,pal(GC,h),fb(a,.52));alb=mix(alb,pal(GB,h),fb(q,.55)*(1.-fb(a,.7)));
        alb*=.97+.05*vnoise(p/7.);
        float hx=abs((fract(p.x*.01+.5)-.5)*100.),fw=max(fwidth(p.x),.001);
        alb=mix(alb,pal(INK,h),(1.-smoothstep(.12,.12+fw*1.3,hx))*.75);
        if(!gl_FrontFacing)alb=vec3(.86,.78,.62)*(.9+.1*step(.5,fract(p.y*.05)));}`,
    });
    const sheet = new Mesh(g, paper);
    sheet.position.y = up;
    b.add(sheet, paper);
    // Everything that was standing on it still is.
    const k = b.kit();
    const stand = (s: number, dx: number, make: (q: Kit) => void) => {
      const [py, pz, a] = at(s), q = new Kit();
      make(q);
      const m = new Mesh(q.build(), plaster);
      m.position.set(FX + dx, py + up, pz);
      m.rotation.x = a;
      b.add(m);
    };
    const tree = (h: number) => (q: Kit) => void q.lathe('#2b5a50', 0, -0.4, 0, [[0.2, 0], [0.24, 1.4], [1.5, 2.2], [1.8, 5], [1.1, h * 0.62], [0.01, h]], 24);
    for (const [s, dx, h] of [[50, -54, 17], [58, -46, 20], [52, -38, 15], [92, 30, 18], [100, 39, 22], [128, -20, 16], [24, 50, 14], [140, 58, 17]]) stand(s, dx, tree(h));
    stand(78, -8, (q) => q.box('#f6ead2', 0, -0.5, 0, 14, 9.5, 11).slab('#d9548a', 0, 9, 0, [[-8, 0], [8, 0], [0, 6]], 12).box('#23306b', -2.6, 0, 5.52, 2.6, 5, 0.1).box('#f0b64a', 3, 3.4, 5.52, 2.4, 2.6, 0.1).box('#f6ead2', 4.2, 11, -2, 1.6, 6, 1.6));
    stand(114, -48, (q) => q.cyl('#23306b', 0, 0, 0, 0.18, 9, 0.14, 12).ball('#f6ead2', 0, 9.4, 0, 0.9));
    // A table laid for one, twenty storeys up, and a chair pushed back from it.
    stand(118, 10, (q) => q.box('#3c6db0', 0, 4, 0, 8, 0.5, 5).box('#3c6db0', -3.4, 0, -2, 0.4, 4, 0.4).box('#3c6db0', 3.4, 0, -2, 0.4, 4, 0.4).box('#3c6db0', -3.4, 0, 2, 0.4, 4, 0.4).box('#3c6db0', 3.4, 0, 2, 0.4, 4, 0.4)
      .cyl('#f6ead2', 0, 4.5, 0, 1, 0.12, 1.1, 30).box('#f0b64a', 0, 2.2, 6, 3, 0.4, 3).box('#f0b64a', 0, 2.2, 7.4, 3, 4.6, 0.36).box('#f0b64a', -1.2, 0, 5, 0.3, 2.2, 0.3).box('#f0b64a', 1.2, 0, 5, 0.3, 2.2, 0.3));
    if (!k.empty) b.add(k);
    // You can start up it. It gets steep.
    for (let d = 1; d < 13; d++) b.solid({ kind: 'box', x: FX, z: FZ - d - 0.5, hw: FW / 2, hd: 0.5, y0: y - 1, y1: y + FR - Math.sqrt(FR * FR - (d + 0.5) ** 2) });
    b.solid({ kind: 'box', x: FX, z: FZ - 20, hw: FW / 2, hd: 7, y0: y - 1, y1: y + FT });
    return { reach: 0 };
  },
};

/* ---- The two hoops the sun goes through ----------------------------------- */

const hoop = (id: string, x: number, a: string, c: string): PlaceSpec => ({
  id, name: '', line: '', x, z: 0, r: 1, quiet: true, days: [0, 1],
  build(b) {
    const k = b.kit(), R = 432, n = 48;
    for (let i = 0; i < n; i++) k.ring(i % 2 ? a : c, x, 0, 0, R, 6, [(i / n) * Math.PI * 2, 0, Math.PI / 2], (Math.PI * 2) / n, 5);
    const m = b.add(k) as Mesh;
    m.userData.noShadow = true;
  },
});

/* ---- The Spare Moon ------------------------------------------------------ */

const MX = 128, MZ = -262, MR = 21;
const moon: PlaceSpec = {
  id: 'moon', name: 'The Spare', line: 'In case.', x: MX, z: MZ, r: 52, flat: 40, days: [1, 2],
  build(b) {
    const y = b.y;
    const m = mat({
      fragment: `float cr=smoothstep(.42,.6,vnoise(vL.xy*.16+vL.z*.11+7.));alb=mix(vec3(.93,.9,.8),vec3(.72,.76,.84),cr);
        float rim=0.;for(int i=0;i<7;i++){float f=float(i);vec3 o=normalize(vec3(h12(vec2(f,1.)),h12(vec2(f,2.)),h12(vec2(f,3.)))*2.-1.);float a=acos(clamp(dot(normalize(vL),o),-1.,1.)),r=.1+.16*h12(vec2(f,4.));rim+=smoothstep(.02,.0,abs(a-r))*.5;alb*=1.-.12*step(a,r);}
        alb+=rim*.12;`,
      after: 'c=alb*(.5+.2*N.y+.12*N.z);',
    });
    const parts = b.day === 2 ? [0, 1] : [0];
    for (const p of parts) {
      const g = b.day === 2 ? new SphereGeometry(MR, 40, 40, p * Math.PI, Math.PI) : new SphereGeometry(MR, 64, 40);
      const s = new Mesh(dress(g, { color: '#000000', glow: 0.9 }), m);
      s.position.set(MX + (b.day === 2 ? (p ? -9 : 9) : 0), y + MR - 2.4 + (b.day === 2 ? 8 : 0), MZ);
      s.rotation.y = b.day === 2 ? Math.PI / 2 : 0.4;
      b.add(s, m);
    }
    // Chocks, so it stays put, and the rope it was let down with.
    const k = b.kit();
    for (const s of [-1, 1]) k.slab('#8a6cb8', MX + s * 10.4, y - 0.3, MZ, [[-3.2, 0], [3.2, 0], [s * -3.2, 5]], 5, 0);
    k.bar('#d8c8a8', [MX, y + MR * 2 - 2.6, MZ], [MX, y + 190, MZ], 0.09, 0.09, 8);
    b.add(k);
    b.solid({ kind: 'cyl', x: MX, z: MZ, r: 13, y0: y - 1, y1: y + MR * 2 });
    b.lamp({ x: MX + 17, y: y + 10, z: MZ + 19, r: 92, color: '#cfd8ff', power: 1.1 });
    return;
  },
};

/* ---- The Last Room ------------------------------------------------------- */

const RX = 2316, RZ = -62;
/** At twenty-three hours, a room with the light left on, and on the table everything. */
const room: PlaceSpec = {
  id: 'room', name: 'The Last Room', line: 'Somebody has been keeping track.', x: RX, z: RZ, r: 22, flat: 20, days: [1, 2],
  build(b) {
    const y = b.y, k = b.kit(), W = 11, H = 6.4, D = 8, wall = '#4f9088', wall2 = '#447f7c';
    k.box('#e9c078', RX, y - 0.4, RZ, W, 0.5, D);
    for (let i = 0; i < 11; i++) k.box(i % 2 ? wall : wall2, RX - W / 2 + 0.5 + i, y, RZ - D / 2, 1, H, 0.3);
    k.box(wall, RX - W / 2, y, RZ, 0.3, H, D).box(wall, RX + W / 2, y, RZ, 0.3, H, D);
    k.box('#f6ead2', RX, y, RZ - D / 2 + 0.2, W, 0.5, 0.1).box('#f6ead2', RX - 2.6, y + 2.2, RZ - D / 2 + 0.2, 1.8, 2.2, 0.08).box('#23306b', RX - 2.6, y + 2.35, RZ - D / 2 + 0.25, 1.5, 1.9, 0.06);
    // The table.
    const tx = RX, tz = RZ + 0.6, ty = y + 1.02;
    k.box('#5a3a2c', tx, y + 0.86, tz, 7.6, 0.12, 2.6);
    for (const sx of [-3.5, 3.5]) for (const sz of [-1.1, 1.1]) k.box('#5a3a2c', tx + sx, y + 0.1, tz + sz, 0.14, 0.78, 0.14);
    k.box('#23306b', RX + 4, y + 0.1, RZ - 2.4, 1.1, 0.6, 1.1).box('#23306b', RX + 4, y + 0.6, RZ - 2.9, 1.1, 1.5, 0.12);
    k.bar('#23306b', [tx, y + H + 3, tz], [tx, y + 4.1, tz], 0.03).cone('#23306b', tx, y + 3.7, tz, 0.9, 0.6, 30).ball({ color: '#fff0c8', glow: 1 }, tx, y + 3.74, tz, 0.24, 1, 0, 16);
    // The whole day at one to three hundred and fifty, and a peg for everything in it. Gold where you have been.
    const sc = 7 / 2400, X = (x: number) => tx - 3.5 + x * sc, Z = (z: number) => tz + z * sc;
    for (let h = 0; h < 24; h++) k.box({ color: paletteCss(1, 'gA', h + 0.5) }, X(h * 100 + 50), ty - 0.04, tz, 0.2917, 0.08 + 0.02 * Math.sin(h * 1.9), 800 * sc);
    k.box('#f6ead2', X(1200), ty, Z(0), 0.035, 0.44, 0.02).ball('#f6ead2', X(985), ty + 0.24, Z(-84), 0.08, 1, 0, 14).cone('#23306b', X(985), ty, Z(-84), 0.05, 0.16, 12);
    for (const m of MOMENTS) {
      const s = SPOTS[m.id];
      if (!s) continue;
      const px = X(s[0]), pz = Z(s[1]), has = b.found(m.id);
      k.cyl('#23306b', px, ty, pz, 0.012, 0.26, 0.012, 8);
      if (has) k.ball({ color: '#ffb52e', glow: 0.55 }, px, ty + 0.3, pz, 0.055, 1, 0, 16);
      else k.ring('#23306b', px, ty + 0.045, pz, 0.05, 0.008, 0, Math.PI * 2, 20);
    }
    // A table on the table.
    k.box('#5a3a2c', X(RX), ty + 0.07, Z(RZ), 0.05, 0.008, 0.02);
    b.add(k);
    b.words('YOU ARE HERE', { x: RX + 2.4, y: y + 3.4, z: RZ - D / 2 + 0.3, size: 0.42, ink: '#f6ead2' });
    b.solid({ kind: 'box', x: RX, z: RZ - D / 2, hw: W / 2, hd: 0.2, y0: y - 1, y1: y + H });
    for (const s of [-1, 1]) b.solid({ kind: 'box', x: RX + (s * W) / 2, z: RZ, hw: 0.2, hd: D / 2, y0: y - 1, y1: y + H });
    b.solid({ kind: 'box', x: tx, z: tz, hw: 3.8, hd: 1.3, y0: y, y1: y + 1 });
    b.lamp({ x: tx, y: y + 3.5, z: tz + 0.3, r: 26, color: '#ffd9a0', power: 0.26 });
    // You, on the table, exactly where you are.
    const me = new Mesh(new Kit().cone('#d8301a', 0, 0, 0, 0.022, 0.11, 14).ball('#d8301a', 0, 0.13, 0, 0.022, 1, 0, 12).build(), plaster);
    b.add(me);
    return {
      update(f) {
        me.position.set(X(f.x), ty + 0.03, Z(clamp(f.z, -400, 400)));
        me.rotation.y = f.yaw;
      },
    };
  },
};
/** Where each moment is, for the pegs. */
const SPOTS: Record<string, [number, number]> = {
  midnight: [4, -372], voice: [220, -150], far: [420, -300], sleeper: [580, -80], orchard: [780, 120], stair: [1000, 230], dial: [1200, -60],
  vase: [1360, -150], parts: [1520, 180], well: [1700, 40], spire: [1830, -150], crowd: [2040, 120], theatre: [2200, -120],
};

/* ---- A thousand steps ---------------------------------------------------- */

const TX = 1905, TZ = 372;
/**
 * A single stair with nothing under it, up off the southern edge of the evening.
 * From the top the whole day can be seen at once, and how much of it you have
 * been to (the ground does that part: see uHigh in terrain.ts).
 */
const STEPS = 300;
const step = (i: number) => ({ x: TX + Math.sin((i / STEPS) * 5.2) * 26 * (i / STEPS), h: 0.4 + i * 0.5, z: TZ + 2 + i * 0.95 });
const ladder: PlaceSpec = {
  id: 'ladder', name: 'The Long Way Up', line: 'Bring something to eat.', x: TX, z: TZ - 10, r: 26, flat: 16, days: [1],
  build(b) {
    const y = b.y, m = new InstancedMesh(new Kit().box('#f0c890', 0, -0.35, 0, 5, 0.36, 1.1).build(), plaster, STEPS), M = new Matrix4();
    for (let i = 0; i < STEPS; i++) {
      const s = step(i);
      m.setMatrixAt(i, M.makeTranslation(s.x, y + s.h, s.z));
      b.solid({ kind: 'box', x: s.x, z: s.z, hw: 2.5, hd: 0.55, y0: y + s.h - 0.4, y1: y + s.h });
    }
    m.computeBoundingBox();
    m.computeBoundingSphere();
    b.add(m);
    // The landing: a wall with one instruction on it, and lunch.
    const e = step(STEPS - 1), top = y + e.h, X = e.x, Z = e.z + 4.5, k = b.kit();
    k.box('#f0c890', X, top - 0.5, Z, 17, 0.5, 8).box({ color: '#f7efdd', glow: 0.32 }, X, top, Z + 3.6, 17, 5.4, 0.8);
    b.solid({ kind: 'box', x: X, z: Z, hw: 8.5, hd: 4, y0: top - 0.5, y1: top });
    b.solid({ kind: 'box', x: X, z: Z + 3.6, hw: 8.5, hd: 0.4, y0: top, y1: top + 5.4 });
    b.words('TURN ROUND', { x: X, y: top + 2.8, z: Z + 3.17, rot: Math.PI, size: 1.7, ink: '#1d2a5e' });
    const tx = X + 5.4, tz = Z - 0.4;
    k.cyl('#f7efdd', tx, top + 0.76, tz, 0.85, 0.07, 0.85, 40).cyl('#1d2a5e', tx, top, tz, 0.07, 0.76, 0.07, 14).cyl('#1d2a5e', tx, top, tz, 0.42, 0.05, 0.42, 28);
    k.cyl('#e7a63c', tx - 0.3, top + 0.83, tz, 0.2, 0.03, 0.24, 28).cyl('#e7a63c', tx + 0.3, top + 0.83, tz, 0.2, 0.03, 0.24, 28).ball('#fdf6e6', tx - 0.3, top + 0.94, tz, 0.085, 1.3, 0, 20);
    b.solid({ kind: 'cyl', x: tx, z: tz, r: 0.7, y0: top, y1: top + 0.8 });
    for (const s of [-1, 1]) {
      const cx = tx + s * 1.35;
      k.box('#e59ab4', cx, top + 0.46, tz, 0.5, 0.07, 0.5).box('#e59ab4', cx + s * 0.23, top + 0.53, tz, 0.05, 0.6, 0.5);
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box('#1d2a5e', cx + u * 0.21, top, tz + v * 0.21, 0.05, 0.46, 0.05);
      b.solid({ kind: 'box', x: cx, z: tz, hw: 0.28, hd: 0.28, y0: top, y1: top + 0.53 });
    }
    b.add(k);
  },
};

export const GIANTS: PlaceSpec[] = [
  halfDay('half-night', 315, 222, 1515, 22, '#efe2ea', 'It is a quarter past three in there, too.'),
  halfDay('half-day', 1515, 22, 315, 222, '#23306b', 'It is a quarter past three in there, too.'),
  balance, fold, moon, room, ladder,
  hoop('hoop-dawn', 500, '#fff0dc', '#6a5a9c'), hoop('hoop-dusk', 1900, '#ffd9a0', '#54285e'),
];
