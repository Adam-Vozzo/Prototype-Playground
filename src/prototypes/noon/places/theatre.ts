/**
 * The Theatre. One lamp low on the boards, an enormous blank wall, and a full
 * house with nobody in it. The ball is set seventeen metres up. Your shadow is
 * as big as you are near the lamp, so you walk towards the light and grow.
 *
 * Afterwards the wall keeps the hole you made in it, and behind it is a small
 * theatre, with a lamp, and a wall, and somebody missing from that.
 *
 * Yesterday is the rehearsal. The bulbs round the frame go on one by one while
 * you are on the stage, and whatever you did there the wall does again today.
 */
import { Box3, BufferAttribute, BufferGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { figureKit } from '../figure';
import { Kit } from '../kit';
import { mat } from '../materials';
import { MOMENTS } from '../moments';
import { prefs } from '../save';
import { clamp, smooth } from '../time';
import type { PlaceSpec } from '../types';

const X = 2200, Z = -120;
/** Stage front, lamp, and the face of the wall. */
const FRONT = -127, LAMP = -130.4, WALL = -146;
const W = 19, TALL = 23, HIGH = 31;
/** Where the ball is on the wall, and the shape you leave in it. */
const BX = X + 8.5, BY = 17.2, SCALE = 8.2;

/** The rehearsal: x, z and heading, so many times a second, for so many seconds. */
const RATE = 8, FULL = 14;

/** The shader only follows the four nearest lamps. From further off, the set lights itself the same way. */
const OWN_LAMP = (x: number, y: number, z: number, reach: number, rgb: string) => `{vec3 L=vec3(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)});float seen=0.;
  for(int i=0;i<4;i++)if(uLamp[i].w>0.&&distance(uLamp[i].xyz,L)<.6)seen=1.;
  if(seen<.5){vec3 d=L-P;float q=length(d);if(q<${reach.toFixed(1)}){float f=1.-q/${reach.toFixed(1)};f*=f/(1.+q*q*.02);float m=max(dot(N,d/q),0.);emi+=alb*vec3(${rgb})*f*m/(m+.2)*1.2;}}}`;

const CREAM = '#f3e4c6', TEAL = '#146670', BLUE = '#2b3f93', PINK = '#e58fa0', BOARDS = '#b98a68', DEEP = '#1d2a5e';

/** A hanging curtain, drawn aside and tied: a sheet of folds. dir −1 left, 1 right. */
function curtain(dir: number, top: number, y0: number, y1: number, z: number): BufferGeometry {
  const U = 112, V = 30, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= V; j++) {
    const v = j / V, h = y0 + (y1 - y0) * v;
    // Wide at the rail, pinched at the tie, loose again at the floor.
    const tie = Math.exp(-(((v - 0.3) / 0.13) ** 2));
    const wide = 2.6 + (top - 2.6) * smooth(0.3, 1, v) ** 1.5 + 1.1 * smooth(0.3, 0, v) - 0.9 * tie;
    for (let i = 0; i <= U; i++) {
      const u = i / U, fold = Math.sin(u * Math.PI * 2 * 7 + v * 0.7) * (0.36 - 0.2 * tie);
      pos.push(X + dir * (W - 0.4 - u * wide), h, z + fold + 0.25 * Math.sin(u * 5 + v * 3));
    }
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
    const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1;
    if (dir < 0) idx.push(a, c, b, b, c, d);
    else idx.push(a, b, c, b, d, c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const theatre: PlaceSpec = {
  id: 'theatre',
  name: 'The Theatre',
  line: 'Every seat is empty but the show is on.',
  x: X, z: Z, r: 46, flat: 48,
  build(b) {
    const y = b.y, done = b.found('theatre'), day = b.day;
    const stage = y + 0.5;
    const open = { value: done && day > 0 ? 1 : 0 }, cheer = { value: 0 }, house = { value: day === 0 ? 0.25 : 0 }, play = { value: b.has('rehearsed') ? 1 : 0 };

    // ---- the frame, the boards, and the wall
    const k = b.kit();
    if (day !== 2) {
      k.box(BOARDS, X, y - 0.6, (FRONT + WALL) / 2, W * 2 + 12, 1.1, FRONT - WALL + 2);
      for (const s of [-1, 1]) {
        k.box(BLUE, X + s * (W + 3), y, FRONT - 1.6, 6, TALL + 6, 2.2);
        k.box(CREAM, X + s * (W + 0.25), stage, FRONT - 0.6, 0.5, TALL - 0.4, 0.5);
        k.box('#3a4a9a', X + s * (W + 2.2), stage, (FRONT + WALL) / 2 - 1, 0.6, HIGH, FRONT - WALL - 2);
        for (let i = 0; i < 15; i++) k.ball({ color: '#ffdca8', glow: 0.7 }, X + s * (W + 0.75), stage + 0.8 + i * 1.55, FRONT - 0.32, 0.17, 1, 0, 8);
        b.solid({ kind: 'box', x: X + s * (W + 3), z: FRONT - 1.6, hw: 3, hd: 1.1, y0: y, y1: y + TALL + 6 });
        b.solid({ kind: 'box', x: X + s * (W + 2.2), z: (FRONT + WALL) / 2 - 1, hw: 0.4, hd: 8.5, y0: y, y1: y + TALL });
      }
      k.box(BLUE, X, y + TALL, FRONT - 1.6, W * 2, 6, 2.2);
      k.box(CREAM, X, y + TALL - 0.4, FRONT - 0.6, W * 2 + 1, 0.5, 0.5);
      for (let i = -12; i <= 12; i++) k.ball({ color: '#ffdca8', glow: 0.7 }, X + i * 1.55, y + TALL + 0.45, FRONT - 0.32, 0.17, 1, 0, 8);
      for (let i = -9; i <= 9; i++) k.cyl(CREAM, X + i * 2, y + TALL - 1.2 - 0.5 * Math.cos((i / 9) * Math.PI * 3), FRONT - 0.9, 0.26, 1.2, 0.04, 10); // fringe
      b.solid({ kind: 'box', x: X, z: (FRONT + WALL) / 2, hw: W + 6, hd: (FRONT - WALL) / 2 + 0.6, y0: y - 1, y1: stage });
      for (const s of [-1, 1]) k.geo(curtain(s, 8.4, stage, y + TALL, FRONT - 1.3), TEAL);
      for (const s of [-1, 1]) k.ring(CREAM, X + s * (W - 1.5), stage + 6.7, FRONT - 1.3, 1.25, 0.14, [0.1, 0, s * 0.16]);
    }
    // The foot lamp: a shell with its back to the house.
    const lampY = stage + 0.55;
    k.cyl(DEEP, X, stage - (day === 2 ? 0.4 : 0), LAMP, 0.45, 0.16);
    k.ball({ color: '#ffe9c4', glow: 1 }, X, lampY, LAMP, 0.27, 1, 0, 20);
    k.lathe(BLUE, X, lampY - 0.1, LAMP + 0.12, [[0.1, 0], [0.42, 0.12], [0.62, 0.42], [0.66, 0.44], [0.46, 0.08], [0.12, -0.05]], 24, [-Math.PI / 2 - 0.35, 0, 0]);
    b.solid({ kind: 'cyl', x: X, z: LAMP, r: 0.45, y0: y, y1: stage + 1.1 });
    const LAMP_RGB = '20.4,12.9,6.2', own = OWN_LAMP(X, lampY, LAMP, 92, LAMP_RGB);
    const lamp = b.lamp({ x: X, y: lampY, z: LAMP, r: 92, color: '#ffcf94', power: day === 2 ? 1.6 : 3.4 });
    // Which bulbs are on yet: up the left side from the water, over the top, down the right.
    const bulbs = `if(vA.x>.6&&vA.x<.8){float up=clamp((P.y-12.)/${(y + TALL - 12).toFixed(2)},0.,1.);
      float s=P.x<${(X - W).toFixed(1)}?.3*up:P.x>${(X + W).toFixed(1)}?1.-.3*up:.3+.4*(P.x-${(X - W).toFixed(1)})/${(W * 2).toFixed(1)};
      emi-=vC*vA.x*2.2*.93*(1.-smoothstep(s-.004,s+.012,uPlay));}`;
    b.add(k, day === 0 ? mat({ head: 'uniform float uPlay;', uniforms: { uPlay: play }, fragment: own + bulbs }) : mat({ fragment: own }));

    if (day !== 2) {
      const w = b.kit();
      w.box(CREAM, X, stage, WALL - 0.4, W * 2 + 4, HIGH, 0.8);
      b.add(w, mat({
        head: 'uniform float uOpen;',
        uniforms: { uOpen: open },
        // The hole is your outline, thrown up the wall and cut out from the feet.
        fragment: own + `if(uOpen>0.){vec2 q=vec2(P.x-${BX.toFixed(2)},P.y-${stage.toFixed(2)})/${SCALE.toFixed(2)};float rr=youR(q.y);
          float top=uOpen*2.5;float cut=q.y<top&&q.y<2.243?rr:-1.;float e=abs(q.x)-cut;
          if(e<0.)discard;
          emi+=vec3(1.,.6,.28)*exp(-e*22.)*(1.-uOpen)*step(0.,cut)*2.;}`,
      }));
      // A room behind it, and in the room a small theatre.
      const r = b.kit(), rz = WALL - 9;
      if (day === 1 || done) {
        r.box('#e8b7a4', X + 4, stage, WALL - 17.4, W * 2 + 2, HIGH, 0.6);
        for (const s of [-1, 1]) r.box('#dba08f', X + 4 + s * W, stage, WALL - 9, 0.6, HIGH, 17);
        r.box('#dba08f', X + 4, stage + HIGH, WALL - 9, W * 2, 0.6, 17);
        r.box(BOARDS, X + 4, y - 0.6, WALL - 9.4, W * 2 + 2, 1.1, 17.6);
        r.cyl(CREAM, BX, stage, rz - 1, 1.1, 0.7, 1.1, 48);
        mini(r, BX, stage + 0.7, rz - 1, 0.045);
        b.solid({ kind: 'cyl', x: BX, z: rz - 1, r: 1.1, y0: stage, y1: stage + 1.6 });
        b.solid({ kind: 'box', x: X + 4, z: WALL - 9.4, hw: W + 1, hd: 8.8, y0: y - 1, y1: stage });
        b.solid({ kind: 'box', x: X + 4, z: WALL - 17.4, hw: W, hd: 0.4, y0: y, y1: y + TALL });
        for (const s of [-1, 1]) b.solid({ kind: 'box', x: X + 4 + s * W, z: WALL - 9, hw: 0.4, hd: 9, y0: y, y1: y + TALL });
        b.add(r, mat({ head: 'uniform float uOpen;', uniforms: { uOpen: open }, fragment: OWN_LAMP(BX, stage + 9, WALL - 9, 44, '10.2,4.7,2.6').replace('emi+=', 'emi+=uOpen*') }));
      }
    }
    const inner = b.lamp({ x: BX, y: stage + 9, z: WALL - 9, r: 44, color: '#ffb48a', power: open.value * 1.7 });
    const wallL = day !== 2 ? b.solid({ kind: 'box', x: 0, z: WALL - 0.4, hw: 1, hd: 0.5, y0: y, y1: y + TALL }) : null;
    const wallR = day !== 2 ? b.solid({ kind: 'box', x: 0, z: WALL - 0.4, hw: 1, hd: 0.5, y0: y, y1: y + TALL }) : null;
    const setWall = (gap: number) => {
      if (wallL?.kind !== 'box' || wallR?.kind !== 'box') return;
      const l = X - W - 2, r = X + W + 2;
      wallL.hw = (BX - gap - l) / 2;
      wallL.x = l + wallL.hw;
      wallR.hw = (r - BX - gap) / 2;
      wallR.x = r - wallR.hw;
    };
    setWall(done ? 2.7 : 0);

    // ---- the house
    const COLS = 10, ROWS = 9, seats: Matrix4[] = [], q = new Quaternion(), one = new Vector3(1, 1, 1);
    if (day !== 2) {
      for (let r = 0; r < ROWS; r++) {
        const z = -117 + r * 2.1;
        for (const s of [-1, 1]) {
          for (let i = 0; i < COLS; i++) seats.push(new Matrix4().compose(new Vector3(X + s * (1.9 + i * 0.86), y, z), q, one));
          b.solid({ kind: 'box', x: X + s * (1.9 + (COLS - 1) * 0.43), z: z + 0.05, hw: COLS * 0.43, hd: 0.3, y0: y, y1: y + 1.05 });
        }
      }
    } else {
      // The rows went up after the show, and you can follow them.
      for (let r = 0; r < 46; r++) {
        const z = -96 - r * 1.35, up = 0.5 * (r + 1);
        for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) seats.push(new Matrix4().compose(new Vector3(X - 4.6 + i * 1.84, y + up, z - 0.2), q, one));
        b.solid({ kind: 'box', x: X, z, hw: 5.6, hd: 0.7, y0: y + up - 0.35, y1: y + up });
      }
    }
    const back = new Kit(), pan = new Kit();
    back.slab(PINK, 0, 0.42, 0.24, [[-0.36, 0], [0.36, 0], [0.36, 0.5], [0.24, 0.66], [0, 0.72], [-0.24, 0.66], [-0.36, 0.5]], 0.12, [-0.12, 0, 0]);
    for (const s of [-1, 1]) back.box(DEEP, s * 0.41, 0, 0.02, 0.06, 0.66, 0.5);
    // The pan hangs from a hinge at the origin and stands folded.
    pan.box(PINK, 0, -0.05, -0.27, 0.7, 0.12, 0.5);
    const clap = `float sd=0.;
      #ifdef USE_INSTANCING
        sd=h12(instanceMatrix[3].xz*1.7);
        {float beat=fract(uTime*(1.7+sd*.8)+sd*7.);float on=smoothstep(sd*.55,sd*.55+.2,uCheer);float fold=1.45-1.45*on*(1.-smoothstep(0.,.12,beat)+smoothstep(.55,1.,beat));
        float c=cos(fold),s=sin(fold);p.yz=mat2(c,s,-s,c)*p.yz;n.yz=mat2(c,s,-s,c)*n.yz;}
      #endif
      p+=vec3(0.,.46,.2);`;
    const glow = `{float row=smoothstep(uHouse*24.,uHouse*24.-2.,P.z+118.);emi+=alb*vec3(.8,.42,.3)*row*step(.001,uHouse)*.42;}`;
    const seatM = mat({ head: 'uniform float uHouse;', uniforms: { uHouse: house }, fragment: glow });
    const panM = mat({ head: 'uniform float uHouse,uCheer;', uniforms: { uHouse: house, uCheer: cheer }, vertex: clap, fragment: glow });
    for (const [g, m] of [[back.build(), seatM], [pan.build(), panM]] as const) {
      const im = new InstancedMesh(g, m, seats.length);
      seats.forEach((s, i) => im.setMatrixAt(i, s));
      b.add(im);
    }
    if (day === 2) {
      const t = b.kit();
      for (let r = 0; r < 46; r++) t.box(r % 2 ? BLUE : CREAM, X, y + 0.5 * (r + 1) - 0.32, -96 - r * 1.35, 11.2, 0.32, 1.3);
      const tz = -96 - 46 * 1.35 - 4, top = y + 23.3;
      t.box(BLUE, X, top - 0.8, tz, 16, 0.8, 9);
      b.solid({ kind: 'box', x: X, z: tz, hw: 8, hd: 4.5, y0: top - 0.8, y1: top });
      // At the top the wall has become a door frame, your size.
      figure(t, X, top, tz - 3.4, CREAM);
      t.cyl(DEEP, X + 4.5, top, tz + 1, 0.4, 0.14);
      t.ball({ color: '#ffe9c4', glow: 1 }, X + 4.5, top + 0.5, tz + 1, 0.27, 1, 0, 20);
      b.add(t);
      b.lamp({ x: X + 4.5, y: top + 0.5, z: tz + 1, r: 40, color: '#ffcf94', power: 2 });
      const half = b.kit();
      half.box(CREAM, X, y - 0.3, -146, W * 2, 0.6, 16);
      b.add(half);
      return;
    }

    // ---- what you have become, thrown on the wall in full
    const ids = MOMENTS.filter((m) => b.found(m.id) && m.id !== 'theatre').map((m) => m.id);
    /** A figure's shadow on the wall, wherever you put the figure. */
    const thrown = () => {
      const at = new Vector3(), turn = { value: 0 };
      const mesh = new Mesh(figureKit(ids, '#ffffff').build(), mat({
        head: 'uniform vec3 uAtMe;uniform float uTurn,uOpen;',
        uniforms: { uAtMe: { value: at }, uTurn: turn, uOpen: open },
        vertex: `{float c=cos(uTurn),s=sin(uTurn);p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c);p+=uAtMe;
          vec3 L=vec3(${X.toFixed(1)},${lampY.toFixed(3)},${LAMP.toFixed(2)});float k=(L.z-(${(WALL + 0.06).toFixed(3)}))/max(L.z-p.z,.15);p=L+(p-L)*k;p.z=${(WALL + 0.06).toFixed(3)};n=vec3(0.,0.,1.);}`,
        fragment: `if(P.y<${stage.toFixed(2)}||P.y>${(y + HIGH).toFixed(2)}||abs(P.x-${X.toFixed(1)})>${(W + 1).toFixed(1)})discard;
          if(uOpen>0.){vec2 q=vec2(P.x-${BX.toFixed(2)},P.y-${stage.toFixed(2)})/${SCALE.toFixed(2)};if(q.y<min(uOpen*2.5,2.243)&&abs(q.x)<youR(q.y))discard;}`,
        after: 'c=vec3(.905,.78,.57)*pal(AMB,hourAt(P.x))*.66;',
      }));
      mesh.userData.noShadow = true;
      mesh.visible = false;
      // It is drawn on the wall, wherever its points say it is.
      mesh.geometry.boundingBox = new Box3(new Vector3(X - W, y, WALL), new Vector3(X + W, y + HIGH, LAMP));
      b.add(mesh);
      return { mesh, at, turn };
    };
    const shadow = ids.length && day === 1 ? thrown() : null;
    // You, yesterday, on the same boards.
    const ghost = day === 1 && b.has('rehearsed') ? thrown() : null;
    let take: number[] = [], clock = 0, bowed = false, run = 0, shows = 0, last = 0;

    const orb = b.orb({
      id: 'theatre', x: BX, y: BY + y, z: WALL + 0.9, r: 0.95, byHand: false,
      onTouch() {
        t = 0;
        b.sound('stone', BX, y + 6, WALL);
        b.sound('lamp', X, y + 8, -108);
      },
    });
    if (day === 0) orb.visible = false;
    let t = done ? 99 : -1, clapped = done, on = false;
    if (done && day === 1) house.value = 1;
    return {
      reach: 420,
      update(f) {
        if (t >= 0 && t < 40) {
          t += f.dt;
          open.value = clamp((t - 0.6) / 4.2, 0, 1);
          inner.power = 1.7 * smooth(1, 4.6, t);
          house.value = smooth(1.2, 5.2, t);
          cheer.value = t < 12 ? smooth(1.4, 4.4, t) : 1 - smooth(12, 15, t);
          if (t > 4.6) setWall(2.7);
          if (t > 1.6 && !clapped) {
            clapped = true;
            b.sound('applause', X, y + 1, -108, 1);
          }
        }
        const lit = f.z < LAMP - 0.35 && f.z > WALL && Math.abs(f.x - X) < W + 2;
        if (day === 0) {
          if (lit && !bowed) {
            clock += f.dt;
            if (clock * RATE >= take.length / 3) take.push(Math.round((f.x - X) * 100), Math.round(f.z * 100), Math.round(f.yaw * 100));
            play.value = Math.min(1.02, clock / FULL);
            if (clock > FULL) {
              bowed = true;
              prefs.set('rehearsal', take);
              b.set('rehearsed');
              b.sound('applause', X, 12, -108, 0.7, 0.7);
              b.say('Good. The real one is today.');
            }
          } else if (bowed && f.near > 75) {
            // Come back and you can do it better.
            bowed = false;
            clock = 0;
            take = [];
          }
        }
        if (ghost) {
          const quiet = !lit && (t < 0 || t >= 40) && f.near < 140;
          // Always the latest take, from the top, when you have been away.
          if (f.time - last > 1) run = 0;
          last = f.time;
          if (quiet && run === 0) take = prefs.get<number[]>('rehearsal', []);
          const long = take.length / 3 / RATE, free = quiet && take.length > 6;
          // It makes way for you, and starts again from the top.
          run = free ? run + f.dt : 0;
          if (run > long + 9) run = 0;
          ghost.mesh.visible = free && run < long;
          if (ghost.mesh.visible) {
            const i = Math.min(take.length / 3 - 2, Math.floor(run * RATE)) * 3, u = Math.min(1, run * RATE - i / 3);
            const cut = Math.hypot(take[i + 3] - take[i], take[i + 4] - take[i + 1]) > 250;
            const mix = (j: number) => (take[i + j] + (cut ? 0 : take[i + j + 3] - take[i + j]) * u) / 100;
            ghost.at.set(X + mix(0), stage, mix(1));
            const a = take[i + 2] / 100, d = take[i + 5] / 100 - a;
            ghost.turn.value = a + Math.atan2(Math.sin(d), Math.cos(d)) * u;
          }
          const over = run - long;
          if (t < 0 || t >= 40) cheer.value = free && over > 0 ? smooth(0, 0.8, over) * (1 - smooth(4, 6, over)) : 0;
          if (free && over > 0 && !shows) b.sound('applause', X, y + 1, -108, 0.8);
          if (over > 0) shows = 1;
        }
        // A lamp this size is never quite still.
        lamp.power = (day === 0 ? 2.6 : 3.4) * (1 + 0.035 * Math.sin(f.time * 7.3) * Math.sin(f.time * 2.1));
        if (!on && f.near < 60 && day === 1) {
          on = true;
          b.sound('lamp', X, lampY, LAMP, 0.7);
        }
        if (shadow) {
          shadow.mesh.visible = lit;
          shadow.at.set(f.x, f.y, f.z);
          shadow.turn.value = f.yaw;
        }
      },
    };
  },
};

/** The whole thing again, very small, with its wall already open. */
function mini(k: Kit, x: number, y: number, z: number, s: number) {
  const w = W * s, h = TALL * s, d = (FRONT - WALL) * s;
  k.box(BOARDS, x, y, z, w * 2.7, 0.03, d + 0.2);
  for (const e of [-1, 1]) k.box(BLUE, x + e * w * 1.16, y, z + d / 2, w * 0.3, h * 1.25, 0.08);
  k.box(BLUE, x, y + h, z + d / 2, w * 2.05, h * 0.25, 0.08);
  k.box(CREAM, x - w * 0.36, y + 0.03, z - d / 2, w * 1.28, h, 0.03);
  k.box(CREAM, x + w * 0.88, y + 0.03, z - d / 2, w * 0.24, h, 0.03);
  k.box({ color: '#ffd9a8', glow: 0.9 }, x + w * 0.5, y + 0.03, z - d / 2 - 0.05, w * 0.7, h, 0.02);
  k.ball({ color: '#ffe9c4', glow: 1 }, x, y + 0.06, z + d * 0.34, 0.022, 1, 0, 10);
  for (let r = 0; r < 5; r++) k.box(PINK, x, y, z + d / 2 + 0.12 + r * 0.085, w * 1.7, 0.05, 0.035);
}
/** A door frame cut to your outline. */
function figure(k: Kit, x: number, y: number, z: number, look: string) {
  const you: [number, number][] = [[-0.5, 0], [-0.42, 0.6], [-0.36, 1.45], [-0.3, 1.68], [-0.14, 1.8], [-0.24, 2], [-0.2, 2.2], [0, 2.32], [0.2, 2.2], [0.24, 2], [0.14, 1.8], [0.3, 1.68], [0.36, 1.45], [0.42, 0.6], [0.5, 0]];
  k.slab(look, x, y, z, [[-3, 0], ...you, [3, 0], [3, 6], [-3, 6]], 0.5);
}
