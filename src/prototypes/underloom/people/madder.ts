import * as T from 'three';
import { Arm, Cue, drift, Hands, Rota, Stance, stand, turn, type MakeActing, type Pose } from './acting';
import { ease, pulse, reach, Spring, toward, type Figure } from './figure';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const SIDES = ['L', 'R'] as const;
type Rect = [x: number, y: number, w: number, h: number];

/** One fleck of dye on undyed cloth: the grain stays, whatever goes over it. */
const dye = (p: Uint8ClampedArray, i: number, hex: number, k: number) => {
  const g = p[i] / 196;
  for (let c = 0; c < 3; c++) {
    const want = ((hex >> (16 - c * 8)) & 255) * g;
    p[i + c] += (want - p[i + c]) * k;
  }
};
const [RED, BLUE, YELLOW, GREEN, CREAM, PLUM] = [0x8a3b33, 0x3d5673, 0xa48f45, 0x55694c, 0xd8cba6, 0x64424a];
/** What has happened to them so far, painted over the grey. 1: ears dipped, badly. 2: awning stripes. 3: one colour, done properly. */
function dyed(from: T.Texture, tiles: Record<string, Rect>, stage: number) {
  const page = document.createElement('canvas');
  page.width = page.height = 256;
  const c = page.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(from.image as CanvasImageSource, 0, 0);
  const sheet = c.getImageData(0, 0, 256, 256);
  // The same runs every time: they have only been dipped once.
  const rough = (n: number) => Math.abs(Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1;
  for (const [name, [x0, y0, w, h]] of Object.entries(tiles)) {
    const ear = name.startsWith('card_ear') ? (name.endsWith('L') ? 1 : 2) : 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = ((y0 + y) * 256 + x0 + x) * 4,
          v = y / h;
        if (stage === 1) {
          if (ear) {
            const line = 0.36 + 0.13 * rough(x + ear * 40) * rough(x * 3) + 0.03 * Math.sin(x * 0.7);
            if (v > line) dye(sheet.data, i, ear === 1 ? RED : BLUE, 0.62 + 0.36 * Math.min(1, (v - line) * 2.4) - 0.3 * rough(x * 7 + (y >> 2)) * (v < 0.8 ? 1 : 0));
            else if (rough(x + y * 31) > 0.985) dye(sheet.data, i, ear === 1 ? BLUE : RED, 0.7);
          } else if (name === 'paw' && v > 0.4 + 0.08 * rough(x)) dye(sheet.data, i, YELLOW, 0.9);
          else if (name === 'muzzle' && rough(x * 5 + y) > 0.97) dye(sheet.data, i, RED, 0.8);
        } else if (stage === 2) {
          const n = ear ? ((y / 9) | 0) + ear : name === 'paw' ? (y / 5) | 0 : (x / 8) | 0,
            hue = ear === 1 ? [RED, CREAM, GREEN][n % 3] : ear ? [BLUE, YELLOW][n % 2] : name === 'paw' ? [YELLOW, GREEN][n % 2] : [RED, CREAM][n % 2];
          if (name !== 'muzzle' && name !== 'lid') dye(sheet.data, i, hue, 0.86 - 0.25 * rough(x * 3 + y * 17));
        } else {
          // Even as a good cloth, but for a small white place behind one ear, which they left on purpose.
          const left = (name === 'head' && Math.hypot((x / w - 0.84) * 3.4, (v - 0.13) * 2) < 0.2);
          if (left) dye(sheet.data, i, 0xe6e6e6, 1);
          else dye(sheet.data, i, PLUM, name === 'muzzle' ? 0.82 : 0.95);
        }
      }
  }
  c.putImageData(sheet, 0, 0);
  // Not from.clone(): a clone shares its picture with the first, and would dye that too.
  const map = new T.CanvasTexture(page);
  for (const k of ['flipY', 'colorSpace', 'magFilter', 'minFilter', 'wrapS', 'wrapT', 'generateMipmaps'] as const) (map as unknown as Record<string, unknown>)[k] = from[k];
  return map;
}

/** Every light in this place has a colour. On Madder it hasn't. */
function neutral(fig: Figure) {
  const mats: T.ShaderMaterial[] = [];
  const grey = new T.Color();
  fig.node.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material as T.ShaderMaterial;
    if (!m.uniforms?.map) return;
    mats.push(m);
    o.onBeforeRender = () => {
      for (const k of ['uAmbient', 'uKey']) {
        const c = m.uniforms[k].value as T.Color;
        c.lerp(grey.setScalar(c.r * 0.3 + c.g * 0.55 + c.b * 0.15), 0.6);
      }
    };
  });
  return mats;
}

/**
 * Madder: undyed, behind a mop. Looks: '1' ears down and dipped, '2' in stripes, '3' one good brown and no mop; none for the
 * beginning, ears pegged up in a loop. `unpeg` lets the ears down for good (until `wear`).
 */
export const madder: MakeActing = (fig, look) => {
  const { node, bones: b } = fig;
  const arm = (k: 'L' | 'R', s: number) => new Arm(b.root, b['arm' + k], b['fore' + k], b['hand' + k], 0.24, 0.23, V(-s * 0.026, -0.085, 0), V(s * 0.8, -0.7, -0.5)),
    arms = [arm('L', 1), arm('R', -1)] as const,
    hands = new Hands(arms),
    hand = hands.to.bind(hands);
  const jobs = new Rota<'mop' | 'back' | 'stand' | 'match' | 'taste' | 'peg'>([
    ['mop', 8],
    ['back', 3],
    ['mop', 3],
    ['stand', 4],
    ['match', 5],
    ['taste', 3.4],
    ['stand', 3],
    ['peg', 3],
  ]);
  const stance = new Stance(node, b.root, [V(0.075, 0.076, 0.02), V(-0.085, 0.076, -0.05)], 0.5, 0.05, 0.3),
    sway = [new Spring(26, 3), new Spring(23, 2.6)],
    flop = [new Spring(34, 3.4), new Spring(30, 3)],
    skirt = new Spring(40, 5),
    flinch = new Spring(80, 11),
    letting = new Cue();
  const at = V(0, 0, 0),
    to = V(0, 0, 0),
    end = V(0, 0, 0),
    along = V(0, 1, 0),
    front = V(0, 0, 1),
    knee = V(0, 0, 1),
    was = V(0, 0, 0);

  /* the ears, pegged and let down */
  const pegged: T.Quaternion[][] = SIDES.map((k) => [1, 2, 3, 4, 5].map((n) => b[`ear${k}${n}`].quaternion.clone())),
    e = new T.Euler(),
    down = SIDES.map((_, i) => [132, 32, 10, 3, 1].map((a, n) => new T.Quaternion().setFromEuler(e.set([-0.34, 0.2, 0.06, 0, 0][n], 0, ((i ? 1 : -1) * a * Math.PI) / 180, 'ZXY'))));

  const mats = neutral(fig),
    plain = mats[0]?.uniforms.map.value as T.Texture | undefined,
    coats: (T.Texture | undefined)[] = [plain];
  let stage = -1,
    loose = false,
    fall = 0;
  const wear = (l?: string) => {
    stage = Number(l) || 0;
    loose = stage > 0;
    fall = loose ? 1 : 0;
    if (plain) coats[stage] ??= dyed(plain, node.userData as Record<string, Rect>, stage);
    for (const m of mats) m.uniforms.map.value = coats[stage];
  };
  wear(look);

  let headY = 0,
    headX = 0,
    stroke = 0,
    wet = false;
  // Wrist, which way the fingers point, which way the palm faces.
  const loosely: Pose = [V(0.2, 0.74, 0.12), V(-0.3, -0.9, 0.3), V(-0.9, 0, -0.4)],
    wring: Pose = [V(0.05, 0.83, 0.27), V(-0.8, 0.2, 0.3), V(-0.2, 0, -1)],
    held: Pose = [V(0.12, 1.12, 0.4), V(-0.1, 1, 0.1), V(0, 0.1, -1)],
    finger: Pose = [V(0.07, 1.1, 0.27), V(-0.15, 0.95, -0.1), V(-0.3, 0, -1)],
    above: Pose = [V(0.05, 1.5, 0.2), V(-0.12, 1, 0.1), V(-1, 0, 0)],
    say: Pose = [V(0.2, 0.96, 0.32), V(0.05, 0.5, 0.9), V(-0.6, 0.7, 0)],
    point: Pose = [V(0.2, 1.08, 0.4), V(0, 0.05, 1), V(-0.8, -0.5, 0)],
    give: Pose = [V(0.1, 0.96, 0.4), V(-0.05, 0, 1), V(0, 1, 0)],
    wide: Pose = [V(0.36, 0.98, 0.22), V(0.7, 0.2, 0.6), V(0, 1, 0.2)],
    hush: Pose = [V(0.11, 1.14, 0.25), V(-0.35, 0.9, -0.1), V(-0.5, 0, -1)],
    ears: Pose = [V(0.17, 1.06, 0.16), V(0.3, 0.9, 0.1), V(1, 0, 0.2)];

  return {
    face: b.head,
    at: V(0, 0.13, 0.12),
    half: 0.34,
    wear,
    update(m) {
      const { dt, time: t, game: g } = m,
        alone = (1 - m.talk) * (1 - m.dread);
      jobs.step(m.talk > 0.5 ? 0 : dt, 3.6);
      if (m.talk > 0.5) jobs.to('stand');
      const bare = stage === 3 ? 1 : 0,
        mop = (1 - bare) * Math.max(jobs.of('mop') * alone * (1 - 0.7 * m.near), m.as('mop')),
        back = jobs.of('back') * alone * (1 - m.near),
        match = Math.max(jobs.of('match') * alone, m.as('match')),
        taste = jobs.of('taste') * alone,
        repeg = (loose ? 0 : 1) * jobs.of('peg') * alone,
        letT = letting.step(dt, m.as('unpeg')),
        reachUp = Math.max(repeg, loose && fall > 0.5 ? 0 : m.as('unpeg')),
        laugh = m.as('laugh'),
        sad = m.as('sad');
      if (letT > 1.1) loose = true;
      fall += ((loose ? 1 : 0) - fall) * toward(dt, 5);
      if (m.struck) {
        flinch.v += 5;
        for (const f of flop) f.v += 4;
      }
      const flat = flinch.step(dt, m.cross > 0.5 ? 0.25 : 0);

      const want = Math.max(-1.3, Math.min(1.3, m.yaw)) + 0.25 * mop * Math.sin(t * 0.35);
      if (stance.step(dt, want, 3)) {
        skirt.v += 0.7;
        // Big quiet feet, in clogs that aren't.
        if (m.near > 0.05) g.sound.play('step-wood', node.position, { gain: 0.16, pitch: 1.2 });
      }
      stroke += dt * (mop > 0.3 ? 3.6 : 0);
      const push = Math.sin(stroke),
        breath = Math.sin(t * 1.7),
        shift = 0.022 * Math.sin(t * 0.45);

      b.hips.position.x += shift - 0.02 * match;
      b.hips.position.y += -0.03 * mop - 0.05 * Math.max(0, flat) - 0.03 * sad - 0.02 * m.dread + 0.012 * laugh * Math.abs(Math.sin(t * 9));
      turn(b.hips, 0.16 * mop, 0.16 * mop * push, shift * 1.4);
      turn(b.chest, 0.05 + 0.2 * mop + 0.1 * sad + 0.12 * m.dread - 0.16 * flat + 0.1 * reachUp + 0.03 * laugh * Math.sin(t * 9), 0.2 * mop * push + 0.8 * back + 0.12 * match, -shift * 1.6 + 0.05 * m.as('shrug') * Math.sin(t * 4));
      b.chest.scale.setScalar(1 + 0.01 * breath);
      const lag = skirt.step(dt, 0.12 * mop * push);
      turn(b.hem, 0.05 * lag - 0.1 * mop, 0, 0.35 * lag);

      /* the head: mostly behind the mop, exact when there is a colour to look at */
      const aside = m.yaw - stance.yaw,
        seen = pulse(jobs.now === 'match' ? jobs.t % 2.4 : (t * 0.9) % 2.4, 0.7, 0.8),
        yaw = Math.max(-0.8, Math.min(0.8, aside)) * (1 - match * 0.7) * (1 - mop * 0.6) + 0.95 * back + (0.3 * drift(t * 0.9, 1) + 0.2 * mop * push) * (1 - m.near) - 0.3 * match * seen,
        tilt = m.tilt * 0.55 * (1 - mop) + 0.34 * mop + 0.12 * back + 0.3 * sad + 0.16 * match * (seen - 0.4) + 0.5 * reachUp * (1 - ease(letT - 1)) + 0.2 * m.dread - 0.12 * laugh - 0.1 * m.as('think') - 0.1 * taste;
      headY += (yaw - headY) * toward(dt, 6);
      headX += (tilt - headX) * toward(dt, 6);
      turn(
        b.head,
        headX + 0.14 * m.as('nod') * Math.sin(t * 7) + 0.02 * m.saying * Math.sin(t * 10),
        headY + 0.2 * m.as('shake') * Math.sin(t * 7.5),
        0.05 * Math.sin(t * 0.45) + 0.18 * match * (seen - 0.5) + 0.16 * m.as('think') + 0.14 * m.as('whisper') + 0.1 * taste,
      );
      // Shut, when they remember.
      const chew = taste * pulse(jobs.t, 1.9, 1) * Math.sin(t * 10);
      turn(b.jaw, m.saying * (0.1 + 0.22 * Math.abs(Math.sin(t * 9.7))) + 0.34 * laugh * (0.6 + 0.4 * Math.sin(t * 9)) + 0.16 * taste * pulse(jobs.t, 1.1, 0.4) + 0.05 * Math.abs(chew));
      const alarm = 0.3 * m.near + 0.5 * m.cross + 0.3 * m.dread;
      for (const [i, k] of SIDES.entries()) {
        turn(b['lid' + k], Math.max(1.35 * m.shut, 0.5 * laugh + 0.35 * sad + 0.6 * taste * pulse(jobs.t, 2, 0.8) - 0.3 * alarm));
        turn(b['eye' + k], 0.1 * mop + 0.05 * drift(t * 1.7), Math.max(-0.35, Math.min(0.35, headY * 0.3 + (i ? 0.26 : -0.26) * m.near)));
      }

      /* ears: whatever they do, they do a moment later */
      node.updateMatrixWorld(true);
      b.head.getWorldPosition(at);
      if (was.distanceToSquared(at) > 1) was.copy(at);
      const vx = (at.x - was.x) / Math.max(dt, 1e-3),
        vz = (at.z - was.z) / Math.max(dt, 1e-3),
        facing = node.rotation.y + stance.yaw,
        side = vx * Math.cos(facing) - vz * Math.sin(facing),
        fore = vx * Math.sin(facing) + vz * Math.cos(facing);
      was.copy(at);
      for (const [i, k] of SIDES.entries()) {
        const s = i ? -1 : 1,
          x = sway[i].step(dt, Math.max(-0.6, Math.min(0.6, -side * 0.5)) + 0.05 * drift(t * 1.6, i)),
          z = flop[i].step(dt, Math.max(-0.6, Math.min(0.6, fore * 0.5)) + 0.04 * drift(t * 1.3, i + 3));
        for (let n = 0; n < 5; n++) {
          const o = b[`ear${k}${n + 1}`],
            // Let go, they come down one after the other, and swing.
            f = ease(fall * 1.5 - i * 0.2 - n * 0.06);
          o.quaternion.slerpQuaternions(pegged[i][n], down[i][n], f);
          if (n) turn(o, z * 0.24 * (0.4 + f), 0, x * 0.2 * (n * 0.3 + 0.4) * (f > 0.5 ? -1 : 0.5));
          else turn(o, (reachUp * 1.25 + 0.12 * m.near * Math.sin(t * 0.8)) * (1 - f) - headX * 0.5 * f + 0.1 * z, 0, s * (0.1 * sad * f - 0.1 * laugh * f));
        }
      }
      b.root.updateWorldMatrix(true, true);
      if (fall < 0.4) {
        // The peg sits where the ears cross.
        b.root.worldToLocal(b.earL4.localToWorld(at.set(0, 0.03, 0)));
        b.root.worldToLocal(b.earR4.localToWorld(to.set(0, 0.03, 0)));
        at.lerp(to, 0.5);
        b.root.worldToLocal(b.head.localToWorld(to.set(0, 0.27, 0)));
        stand(b.peg, b.root, at, along.copy(at).sub(to), front);
        turn(b.peg, 0, 0, 0.12 * sway[0].x);
      } else {
        // Clipped to the bib, for later.
        b.root.worldToLocal(b.chest.localToWorld(at.set(0.075, 0.13, 0.098)));
        stand(b.peg, b.root, at, along.set(0.2, 1, 0.1), front);
      }

      for (const [i, k] of SIDES.entries()) {
        const spin = stance.foot(i, at),
          o = b['foot' + k];
        if (mop > 0.01 && !i) at.z += 0.05 * mop;
        knee.set(i ? -0.2 : 0.2, 0, 1);
        const q = reach(b.root, b['thigh' + k], b['shin' + k], 0.28, 0.29, at, knee, 1);
        o.quaternion.copy(q).invert();
        const air = stance.feet[i].t;
        turn(o, air < 1 ? 0.3 * Math.sin(air * Math.PI) : 0, spin + (i ? -0.24 : 0.2));
      }

      /* the mop */
      const free = Math.max(match, taste, reachUp, m.as('point'), m.as('offer'), m.as('shrug'), m.as('think'), m.as('whisper'), sad * 0.99);
      let curlL = 0.95 * (1 - bare) + 0.3 * bare,
        curlR = curlL;
      const lay = (i: number, pose: Pose, k: number, c = 0.15) => {
        hand(i, pose, k);
        if (i) curlR += (c - curlR) * Math.min(1, k);
        else curlL += (c - curlL) * Math.min(1, k);
      };
      if (!bare) {
        at.set(0.14 + 0.01 * breath + 0.2 * m.near, 0.03, 0.27 - 0.06 * m.near);
        along.set(-0.05 + 0.1 * m.near, 1, -0.02);
        end.set(0.34 * push, 0.05 + 0.02 * Math.cos(stroke * 2), 0.62 + 0.12 * Math.cos(stroke));
        at.lerp(end, mop);
        along.lerp(to.set(-0.24 * push + 0.12, 1, -0.5), mop).normalize();
        end.copy(at).addScaledVector(along, 0.75);
        stand(b.mop, b.root, end, along, front);
        turn(b.mopend, 0.25 * mop * Math.cos(stroke), 0, -0.3 * mop * Math.cos(stroke));
        const strew = 1 + 0.12 * mop + 0.02 * Math.sin(t);
        b.mopend.scale.set(strew, 1, strew);
        // Left hand low and right hand high, both on it, and most of them behind it.
        end.copy(at).addScaledVector(along, 0.92 - 0.16 * mop);
        arms[0].grip(end, along);
        end.copy(at).addScaledVector(along, 1.12 - 0.02 * mop);
        hand(1, loosely);
        arms[1].keep();
        arms[1].grip(end, along);
        if (free > 0.01) arms[1].mix(1 - free);
        curlR = 0.95 - 0.6 * free;
        if (mop > 0.6 && push > 0.7 !== wet) {
          wet = push > 0.7;
          if (wet && g.player.pos.distanceToSquared(node.position) < 120) g.sound.play('talk-madder', node.position, { gain: 0.12, pitch: 0.7 });
        }
      } else {
        // No mop. Hands that don't know where to go.
        b.mop.scale.setScalar(1e-4);
        const fidget = 0.5 + 0.5 * Math.sin(t * 0.6);
        for (const i of [0, 1]) {
          hand(i, loosely);
          lay(i, wring, ease(fidget * 1.6 - 0.2) * (1 - 0.6 * m.saying), 0.5);
        }
        lay(0, ears, 0.9 * jobs.of('peg') * alone, 0.7);
      }
      const talks = m.talk * m.saying * ease(Math.sin(t * 0.8) * 2);
      lay(1, say, talks * (1 - free), 0.2);
      if (match > 0.01) {
        held[0].set(0.12 + 0.03 * Math.sin(t * 0.7), 1.12 + 0.02 * Math.sin(t * 1.1), 0.42);
        lay(1, held, match, 0.05);
      }
      lay(1, finger, taste * ease(jobs.t * 1.6 - 0.4) * ease((2.6 - jobs.t) * 3), 0.5);
      if (reachUp > 0.01) {
        b.root.worldToLocal(b.peg.getWorldPosition(at));
        above[0].set(-at.x + 0.03, Math.min(at.y - 0.13, 1.52), at.z + 0.01);
        lay(1, above, reachUp * (letT ? 1 - ease((letT - 1.2) * 1.6) : 1), 0.6);
      }
      lay(1, point, m.as('point'), 0.12);
      lay(1, give, m.as('offer'), 0.1);
      lay(1, wide, m.as('shrug'), 0.1);
      lay(1, hush, Math.max(laugh * 0.99, m.as('whisper')), 0.25);
      lay(1, finger, m.as('think'), 0.7);
      lay(1, loosely, sad, 0.3);
      turn(b.gripL, 0, 0, -curlL * 1.4);
      turn(b.gripR, 0, 0, curlR * 1.4);
    },
  };
};
