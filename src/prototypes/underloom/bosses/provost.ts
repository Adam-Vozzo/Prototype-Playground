/**
 * The Provost, a bell four metres tall that has been listening for eleven generations and would like you to be quiet, please.
 *
 * Arena: 15 m of flat floor round the mark 'provost', nothing on it. It never needs more than 8 m of air.
 *   'provost'  the middle of it
 * A bell doesn't fly. It stands on its lip, rocks, hops, and in the end lies down and rolls.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { away, Cord, likeness, piece, put, Wave } from './bits';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';

const metal = { tex: 'bellmetal', tint: 0xb98f52, cell: 99, solid: false } as const satisfies Coat,
  pale = { tex: 'bellmetal', tint: 0xe6cb8c, cell: 99, solid: false } as const satisfies Coat,
  dark = { tex: 'bellmetal', tint: 0x3a2f2c, cell: 99, solid: false } as const satisfies Coat,
  felt = { tex: 'greyfelt', tint: 0xb9b4b8, cell: 99, solid: false } as const satisfies Coat,
  lash = { tex: 'twist', tint: 0xf0e2c0, cell: 99, solid: false } as const satisfies Coat,
  peal = { tex: 'plain', tint: 0xff432b, glow: 0.95, cell: 99, solid: false } as const satisfies Coat;
const R = 1.75;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);

/** The bell with its two ears, and its tongue. Both stand at the middle of its mouth. */
function bell(ring: Ring) {
  const { m } = ring,
    shell = piece(m, () => {
      m.lathe(0, 0, 0, [[0, 1.55], [0, R], [0.3, 1.72], [0.7, 1.46], [1.6, 1.16], [2.6, 1], [3.1, 0.9], [3.35, 0.55], [3.4, 0]], 20, metal, false);
      // Inside. It is dark in there and has a wind in it.
      m.lathe(0, 0, 0, [[3, 0], [2.9, 0.7], [1.6, 1], [0.7, 1.3], [0, 1.55]], 16, dark, false);
      for (const [y, r] of [[0.34, 1.75], [0.82, 1.46], [2.5, 1.06], [2.72, 1.04]]) m.lathe(0, y, 0, [[0, r - 0.06], [0, r + 0.03], [0.1, r + 0.03], [0.1, r - 0.06]], 20, pale, false);
      // Its crown, by which it isn't hung.
      for (const a of [0, 1, 2]) m.at(0, 3.3, 0, (a * Math.PI) / 3, () => (m.bar([-0.42, 0, 0], [-0.3, 0.55, 0], 0.11, pale, 6), m.bar([-0.3, 0.55, 0], [0.3, 0.55, 0], 0.11, pale, 6), m.bar([0.3, 0.55, 0], [0.42, 0, 0], 0.11, pale, 6)));
      // Two ears, for listening down.
      for (const s of [-1, 1]) {
        m.bar([s * 0.9, 2.3, 0.2], [s * 1.5, 2.75, 0.5], 0.13, pale, 8, 0.2);
        m.bar([s * 1.5, 2.75, 0.5], [s * 1.95, 3.35, 0.95], 0.2, pale, 10, 0.52);
        m.bar([s * 1.9, 3.29, 0.9], [s * 1.95, 3.35, 0.95], 0.44, dark, 10, 0.44);
      }
      // A mouth's worth of felt, tied on by somebody who meant it kindly. And the crack.
      m.lathe(0, 1.15, 0, [[0, 1.36], [0.05, 1.42], [0.42, 1.3], [0.46, 1.22]], 14, felt, false);
      const crack: [number, number, number][] = [[0.42, 0.05, 1.7], [0.3, 0.6, 1.52], [0.5, 1.0, 1.32], [0.38, 1.7, 1.12], [0.46, 2.2, 1.0]];
      for (let i = 0; i < 4; i++) m.bar(crack[i], crack[i + 1], 0.05, { ...dark, tex: 'plain', tint: 0x140d0c }, 4);
    }),
    tongue = piece(m, () => {
      m.bar([0, 0, 0], [0, -2.3, 0], 0.09, dark, 6);
      m.lathe(0, -2.75, 0, [[0, 0], [0, 0.2], [0.2, 0.42], [0.55, 0.34], [0.72, 0.1]], 10, pale);
    });
  return { shell, tongue };
}
type Bell = ReturnType<typeof bell>;
const euler = new T.Euler(0, 0, 0, 'YXZ'),
  hang = new T.Vector3(),
  over = new T.Quaternion();
/** Stand it, leaning so far forward and so far to its left. It turns on its lip, so the more it leans the higher its middle is. */
function lean(b: Bell, at: V3, high: number, yaw: number, pitch: number, roll: number, swing: number, spin = 0) {
  const up = high + R * Math.min(1, Math.sin(Math.min(Math.PI / 2, Math.hypot(pitch, roll))));
  put(b.shell.node, at, yaw, 0, up, 0, pitch, 0, roll);
  if (spin) b.shell.node.quaternion.multiply(over.setFromAxisAngle(hang.set(0, 1, 0), spin));
  b.shell.node.updateMatrixWorld(true);
  b.tongue.node.position.copy(hang.set(0, 2.95, 0)).applyMatrix4(b.shell.node.matrixWorld);
  // The tongue hangs straight down as far as the shell lets it, and then lies against it.
  b.tongue.node.quaternion.copy(b.shell.node.quaternion).multiply(over.setFromEuler(euler.set(clamp(-pitch - swing, -0.42, 0.42), 0, clamp(-roll, -0.42, 0.42))));
}

function make(f: Fight): Body {
  const { ring, game } = f,
    home = middle(ring, 'provost'),
    b = bell(ring),
    wave = new Wave(ring.m, peal),
    string = new Cord(ring.m, lash, 0.09, 24, 24),
    mid = new T.Object3D(),
    from = new T.Vector3(),
    fwd = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3(),
    // Your own bell, the note of which it taught you.
    off = game.bus.on('toll', ({ at, radius, call }) => {
      if (call || !f.on || deaf > 0 || at.distanceTo(f.at) > radius) return;
      deaf = 9;
      if (f.stage === 'warn') {
        f.down(2.8);
        f.wound(12);
      } else still = 2.4;
    });
  let deaf = 0,
    /** Seconds that it stands and listens. */
    still = 0,
    cross = false,
    pitch = 0,
    roll = 0,
    swing = 0,
    high = 0,
    spin = 0,
    walk = 0,
    time = 0;
  game.scene.add(mid);
  const ring1 = (n: number) => game.bus.emit('bell', { at: mid.position.clone(), pitch: n, source: core });
  const core = f.part({
    name: 'bell',
    on: mid,
    radius: 1.35,
    height: 3.4,
    shade: 2.5,
    lock: true,
    wall: 1.5,
    pogo: true,
    soft: () => (f.open ? 1 : 0.3),
    struck(hit) {
      if (!f.on || hit.kind === 'pin') return;
      ring1(f.open ? 0.5 : 0.8);
      f.voice?.says('struck');
      // Struck while it is standing there listening. Everybody heard that.
      if (!f.open && f.phase > 0) cross = true;
    },
  });
  core.skin = b.shell.skin;
  // The two ear trumpets are the face. Keep both in the close-up.
  core.face = 2.6;
  ring.off(likeness(game, () => core, [b.shell]));
  // The words lie over the foot of the picture: in a talk one looks a little lower, so that it stands above them.
  core.focus = (o) => (f.stage === 'talks' ? o.copy(mid.position).setY(mid.position.y - 0.1) : o.copy(mid.position));
  const loud = (id: string) => id === 'hush' || id === 'peal' || id === 'peal2';

  return {
    core,
    turnAt: 1,
    roam(dt) {
      const p = f.hero.pos,
        d = f.apart,
        to = Math.atan2(p.x - f.at.x, p.z - f.at.z);
      still = Math.max(0, still - dt);
      f.yaw += clamp(turnTo(f.yaw, to), -2.6 * dt, 2.6 * dt);
      const go = still > 0 || d < 3.6 ? 0 : 2.4;
      walk = go;
      f.at.x += Math.sin(to) * go * dt;
      f.at.z += Math.cos(to) * go * dt;
      f.within(f.at, 13);
      return still <= 0;
    },
    next(could) {
      if (!cross) return null;
      cross = false;
      f.voice?.says('call');
      return could.includes('peal') ? 'peal' : could.includes('hush') ? 'hush' : null;
    },
    warns(id) {
      from.copy(f.at);
      if (loud(id)) f.voice?.says('hush');
    },
    lands(id) {
      if (id === 'lid') {
        f.at.set(f.aim.x, f.at.y, f.aim.z);
        game.fx.burst('dust', f.aim, { count: 26, speed: 7 });
        f.shake(0.7, f.aim);
        ring1(0.15);
      } else if (id === 'bow') {
        f.shake(0.5);
        game.fx.burst('dust', v.copy(f.at).addScaledVector(w.set(Math.sin(f.way), 0, Math.cos(f.way)), 3.6), { count: 18, speed: 5 });
        ring1(0.35);
      } else if (loud(id)) {
        ring1(0.05);
        f.shake(0.3);
      } else if (id === 'string') {
        game.sound.play('pluck', f.aim, { pitch: 0.5 });
        f.shake(0.25);
      } else if (id === 'tongue') ring1(0.9);
    },
    spent(id) {
      if (id === 'roll') f.within(f.at.addScaledVector(w.set(Math.sin(f.way), 0, Math.cos(f.way)), 16), 13);
    },
    turns(phase) {
      cross = false;
      f.voice?.says(phase === 1 ? 'half' : 'low');
      game.fx.burst('dust', mid.position, { count: 20, speed: 5 });
      ring1(0.02);
    },
    update(dt) {
      time += dt;
      deaf = Math.max(0, deaf - dt);
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        spent = stage === 'spent',
        busy = warn || blow,
        p = ease(clamp(k * 1.4)),
        lost = /ends|over|settles|talks|asleep/.test(stage),
        sure = id && f.move ? (f.move.sure ?? 0.25) : 0,
        leap = clamp((t - (dur - sure)) / Math.max(sure, 0.01));
      let to = [0, 0, 0],
        quick = 9,
        x = f.at.x,
        z = f.at.z,
        lay = 0;
      high = 0;
      if (busy && id !== 'lid') f.yaw += turnTo(f.yaw, f.way) * damp(7, dt);
      fwd.set(Math.sin(f.way), 0, Math.cos(f.way));
      if (stage === 'roam') {
        // It walks as a barrel is walked, one side of its lip and then the other.
        const j = walk > 0 ? 1 : 0;
        to = [0.05 * Math.sin(time * 3.1), 0.17 * Math.sin(time * 6.2) * j + 0.02 * Math.sin(time * 2), 0.16 * Math.sin(time * 6.2 - 0.7) * j];
        if (still > 0) to = [0.16, 0.12, 0];
      } else if (id === 'lid' && busy) {
        if (warn && leap <= 0) to = [-0.42 * p, 0, -0.5 * p];
        else {
          const j = warn ? leap : 1;
          x = mix(from.x, f.aim.x, ease(j));
          z = mix(from.z, f.aim.z, ease(j));
          high = Math.sin(Math.min(1, j) * Math.PI) * 4 + (warn ? 0.6 * (1 - j) : 0);
          to = [0, 0, 0.3];
          quick = 16;
        }
      } else if (id === 'bow') {
        if (warn) to = [-0.5 * p, 0, 0.5 * p];
        else if (blow) [to, quick] = [[1.32, 0, -0.6], 40];
        else if (spent) to = k < 0.72 ? [1.32 + 0.015 * Math.sin(time * 31) * (1 - k), 0, 0] : [0, 0, 0];
      } else if (loud(id) && (busy || spent)) {
        // Fills itself. You can see the tongue go back.
        if (warn) to = [-0.16 * p + 0.02 * Math.sin(time * 40) * p, 0.02 * Math.sin(time * 47) * p, -0.75 * p];
        else if (blow) [to, quick] = [[0.12 * Math.sin(k * 14) * (1 - k), 0, 0.55 * Math.cos(k * 14)], 24];
      } else if (id === 'tongue') {
        // Leans right back on its lip so that its mouth is towards you.
        if (warn) to = [-0.95 * p, 0, -0.9 * p];
        else if (blow) [to, quick] = [[-0.95, 0, 0.75], 30];
        else if (spent) to = k < 0.7 ? [-0.85, 0, 0.25 * Math.cos(time * 5)] : [0, 0, 0];
      } else if (id === 'string') {
        if (warn) to = [0.12 * p, 0.1 * Math.sin(time * 9) * p, 0];
      } else if (id === 'roll') {
        lay = warn ? ease(clamp(k * 1.7)) : blow ? 1 : k < 0.6 ? 1 : 1 - ease((k - 0.6) / 0.4);
        if (blow) {
          x += fwd.x * 16 * k;
          z += fwd.z * 16 * k;
          spin += (16 / R / f.dur) * dt;
        } else if (warn && k > 0.6) spin -= dt * 1.4;
      }
      if (stage === 'down') to = [0.1 * Math.sin(time * 9) * (1 - k), 0.32 * Math.sin(time * 5) * (1 - k * 0.7), 0.5 * Math.sin(time * 5)];
      if (stage === 'turns') to = [0.07 * Math.sin(time * 26) * (1 - k), 0.07 * Math.sin(time * 31) * (1 - k), 0.8 * Math.sin(time * 9) * (1 - k)];
      if (stage === 'wakes') to = [k < 0.5 ? 0 : -0.14, k > 0.3 ? 0.1 * Math.sin(k * 12) : 0, 0.3 * Math.sin(k * 14)];
      if (lost) to = [stage === 'ends' ? 0.24 * (1 - k) * Math.sin(k * 16) : 0.03, 0, 0];
      const d = damp(quick, dt);
      pitch += (to[0] - pitch) * d;
      roll += (to[1] + f.flinch * 0.03 - roll) * d;
      swing += (to[2] - swing) * d;
      if (lay <= 0) spin += turnTo(spin, 0) * damp(6, dt);
      v.set(x, f.floor, z);
      // On its side it lies across the way it is going.
      if (lay > 0) lean(b, v, 0, f.way, 0, (lay * Math.PI) / 2, 0.2, spin);
      else lean(b, v, high, f.yaw, pitch, roll, swing);
      mid.position.set(0, 1.7, 0).applyMatrix4(b.shell.node.matrixWorld);
      if (lay > 0.9) mid.position.set(x, f.floor + 1.7, z);
      mid.updateMatrixWorld();
      if (blow && id === 'roll') game.fx.burst('dust', v, { count: 1, speed: 3 });

      const d0 = blow && loud(id) ? f.move.danger[0] : null;
      if (d0 && d0.kind === 'ring') wave.set(w.copy(f.at).setY(f.floor), mix(d0.from, d0.to, k), d0.high);
      else wave.hide();
      // One of the court's own strings: it lies along the floor, takes up, shivers, and lashes.
      string.node.visible = id === 'string' && (busy || (spent && k < 0.5));
      if (string.node.visible) {
        v.copy(f.at).addScaledVector(fwd, 1.6).y = f.floor + 0.09;
        w.copy(f.at).addScaledVector(fwd, 24).y = f.floor + 0.09;
        string.set(v, w, warn ? -0.05 * p * (1 + Math.sin(time * 60)) : blow ? -1.1 * Math.sin(k * Math.PI) : 0);
      }
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      cross = false;
      deaf = still = pitch = roll = swing = spin = 0;
    },
    dispose() {
      off();
      away(b.shell, b.tongue);
      wave.dispose();
      string.dispose();
      mid.removeFromParent();
    },
  };
}

const hush = { active: 0.95, harm: 1 as const, danger: [{ kind: 'ring' as const, on: 'it' as const, from: 1.6, to: 15, thick: 0.45, high: 0.62 }], answers: ['jump' as const, 'stitch' as const], far: 14 };
const plan: BossPlan = {
  id: 'provost',
  name: 'The Provost',
  flag: '#provost',
  wants: 'It has been listening for eleven generations and you are making a noise.',
  // The bell stitch, and its own note. Nothing else is sure, not even a dash.
  owns: ['bell', 'toll'],
  eager: ['bow', 'lid', 'string'],
  wakes: 2.4,
  turns: 2,
  ends: 3,
  palette: 'harness',
  phases: [
    {
      says: 'It would like you to stop, and it would like to put a lid on you.',
      hp: 150,
      rest: 1,
      moves: {
        lid: { does: 'Rocks back on its lip, hops, and comes down over you like a cover on a dish.', tell: 1.25, sure: 0.45, active: 0.14, recover: 1.7, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.9, high: 3 }], answers: ['away'], far: 14 },
        bow: { does: 'Bows to you, all the way down.', tell: 1, sure: 0.3, active: 0.16, recover: 1.8, harm: 1, danger: [{ kind: 'lane', long: 5, wide: 2.5, high: 3 }], answers: ['behind', 'away'], far: 5.2 },
        hush: { ...hush, does: 'Hushes you. It goes out along the floor on every side.', tell: 1.05, recover: 1.3 },
      },
    },
    {
      says: 'You are not quiet, so it will be louder: every blow you land when it isn\'t open is answered.',
      hp: 150,
      rest: 0.9,
      moves: {
        tongue: { does: 'Leans back to show you its mouth, and what is in it swings out over the floor.', tell: 1, active: 0.4, recover: 1.7, harm: 1, danger: [{ kind: 'sweep', long: 4.8, from: 70, to: -70, thick: 0.9, low: 0.92, high: 2.6 }], answers: ['duck', 'away', 'stitch'], far: 4.8 },
        string: { does: 'One of the strings of the court takes up under your feet, and lashes.', tell: 1.1, sure: 0.4, active: 0.24, recover: 1.1, harm: 1, danger: [{ kind: 'lane', long: 24, wide: 0.9, high: 1.1 }], answers: ['away', 'jump', 'stitch'], near: 3 },
        lid: { does: 'As before, sooner.', tell: 1.1, sure: 0.42, active: 0.14, recover: 1.5, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.9, high: 3 }], answers: ['away'], far: 14 },
        hush: { ...hush, does: 'HUSH.', tell: 0.9, recover: 1.1 },
      },
    },
    {
      says: 'It is so tired of listening that it lies down.',
      hp: 180,
      rest: 0.8,
      moves: {
        roll: { does: 'Lies down on its side and rolls through you, and has to be got up again.', tell: 1.25, sure: 0.35, active: 1, recover: 2.2, harm: 1, danger: [{ kind: 'lane', long: 16, wide: 3.4, high: 3.2, grows: true }], answers: ['away'], near: 2.4, far: 15 },
        peal: { ...hush, does: 'One.', tell: 0.95, recover: 0.5, then: 'peal2' },
        peal2: { ...hush, does: 'And another.', tell: 0.8, recover: 1.4, only: 'then' },
        tongue: { does: 'As before, sooner.', tell: 0.85, active: 0.36, recover: 1.5, harm: 1, danger: [{ kind: 'sweep', long: 4.8, from: 70, to: -70, thick: 0.9, low: 0.92, high: 2.6 }], answers: ['duck', 'away', 'stitch'], far: 4.8 },
        bow: { does: 'As before, sooner.', tell: 0.85, sure: 0.28, active: 0.16, recover: 1.6, harm: 1, danger: [{ kind: 'lane', long: 5, wide: 2.5, high: 3 }], answers: ['behind', 'away'], far: 5.2 },
      },
    },
  ],
  make: async (f) => make(f),
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'palemarble', tint: 0xcfc8c0, cell: 6 });
    mark('provost', 0, 0, 0, 0);
  },
  after(r) {
    const b = bell(r),
      { at, yaw } = middle(r, 'provost');
    let t = 0;
    r.off(() => away(b.shell, b.tongue));
    r.off(likeness(r.game, () => e, [b.shell]));
    const e: Entity = r.add({
      ...(thing('scenery', new T.Group(), [], at.clone()) as Entity),
      name: 'provost',
      yaw,
      face: 2.6,
      focus: (o) => o.copy(at).setY(at.y + 1.6),
      radius: 1.8,
      height: 3.4,
      update(dt: number) {
        t += dt;
        lean(b, at, 0, yaw, 0.02 * Math.sin(t * 0.8), 0, 0.03 * Math.sin(t * 0.8 - 1));
      },
    });
    return e;
  },
};
export default plan;
