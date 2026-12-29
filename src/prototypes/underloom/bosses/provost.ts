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
import type { Entity, Hit, V3 } from '../game/types';
import { away, Cord, likeness, put, Wave } from './bits';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight } from './fight';
import { bellOf } from './provost-bell';

const lash = { tex: 'twist', tint: 0xf0e2c0, cell: 99, solid: false } as const satisfies Coat,
  /** What one sees of a note that does nobody any harm. */
  hum = { tex: 'plain', tint: 0xe0b070, glow: 0.75, cell: 99, solid: false } as const satisfies Coat,
  peal = { tex: 'plain', tint: 0xff432b, glow: 0.95, cell: 99, solid: false } as const satisfies Coat;
const R = 1.75,
  /** All the way down: it lies on its lip and on both its trumpets, and its crown is where a jump gets to. */
  LOW = 1.68;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);

type Bell = Awaited<ReturnType<typeof bellOf>>;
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

async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    home = middle(ring, 'provost'),
    b = await bellOf(ring),
    wave = new Wave(ring.m, peal),
    note = new Wave(ring.m, hum),
    echo = new Wave(ring.m, hum),
    heard = new T.Vector3(),
    crown = new T.Object3D(),
    string = new Cord(ring.m, lash, 0.09, 24, 24),
    mid = new T.Object3D(),
    from = new T.Vector3(),
    fwd = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3(),
    // Your own bell, the note of which it taught you.
    off = game.bus.on('toll', ({ at, radius, call }) => {
      if (!call && f.stage === 'warn' && listening() && deaf <= 0 && at.distanceTo(f.at) <= radius) topple();
    }),
    noise = game.bus.on('noise', ({ at, radius, kind, source }) => {
      if (f.stage !== 'roam' && f.stage !== 'warn' && f.stage !== 'spent') return;
      if (bait || !ring.box.containsPoint(at) || (source === f.hero && f.hero.crouch && kind === 'step')) return;
      // The sounding floor carries a footfall across the Court. A crash drowns out the next few steps.
      if (at.distanceTo(f.at) > radius * 3 || radius < 1) return;
      quiet = 0;
      heard.copy(at).y = f.floor;
      f.within(heard, 14);
      if (f.stage === 'warn' && listening() && deaf <= 0 && /^(dash|bell|smash|thud|break)$/.test(kind)) lure();
    }),
    pin = game.bus.on('pin', ({ at, kind }) => {
      if (f.stage !== 'warn' || bait || !listening() || deaf > 0 || (kind !== 'stick' && kind !== 'clink') || !ring.box.containsPoint(at)) return;
      quiet = 0;
      heard.copy(at).y = f.floor;
      f.within(heard, 14);
      lure();
    });
  let sinks = 0,
    quiet = 0,
    deaf = 0,
    bait = false,
    cross = false,
    pitch = 0,
    roll = 0,
    swing = 0,
    high = 0,
    spin = 0,
    walk = 0,
    time = 0,
    /** Seconds since it last rang under a blow, and how high up that was. */
    rang = 9,
    where = 1,
    /** A crown that has just been come down on goes down with it. */
    nod = 0;
  game.scene.add(mid, crown);
  const ring1 = (n: number) => game.bus.emit('bell', { at: mid.position.clone(), pitch: n, source: core });
  const listening = () => f.t < f.dur - (f.move.sure ?? 0.25);
  const lure = () => {
    bait = true;
    game.fx.burst('ring', heard, { size: 2.4, color: 0xffdf8b });
    game.sound.play('bell-mid', heard, { pitch: 1.3, gain: 0.6 });
  };
  const topple = () => {
    sinks = bait ? Math.atan2(heard.x - f.at.x, heard.z - f.at.z) : f.way;
    bait = cross = false;
    deaf = 9;
    f.down(4.6);
    f.wound(16);
    game.hitstop(0.09);
    game.fx.burst('spark', mid.position, { count: 12, speed: 6 });
    ring1(0.22);
  };
  // A single sweep can reach both ends of the fallen bell. Count it at one end only.
  let cut: typeof f.hero.attack = null, atCrown = false;
  const twice = (hit: Hit, top: boolean) => {
    if (hit.from !== f.hero || hit.kind !== 'strike' || !f.hero.attack) return false;
    if (cut === f.hero.attack) return top !== atCrown;
    cut = f.hero.attack;
    atCrown = top;
    return false;
  };
  const loud = (id: string) => id === 'hush' || id === 'peal' || id === 'peal2';
  // Once the note has left the lip, or it has tipped on its side, it already gives.
  const gives = () => f.open || (f.stage === 'blow' && (loud(f.id) || f.id === 'bow' || f.id === 'roll')) || (f.stage === 'warn' && f.id === 'roll' && f.k > 0.6);
  const core = f.part({
    name: 'bell',
    on: mid,
    radius: 1.35,
    height: 3.4,
    shade: 2.5,
    lock: true,
    wall: 1.5,
    pogo: true,
    soft: () => f.stage === 'down' ? 1.5 : gives() ? 1 : 0.2,
    struck(hit) {
      if (!f.on || hit.kind === 'pin') return;
      if (twice(hit, false)) return 'none';
      if (f.hero.notions.has('muffle') && hit.from === f.hero && hit.kind !== 'throw') {
        if (f.stage === 'warn' && listening() && deaf <= 0) topple();
        return;
      }
      ring1(gives() ? 0.5 : 0.8);
      // Upright it is a bell, and rings, and one sees it ring: it has gone all round it and not in. With its head down it gives.
      if (!gives()) {
        rang = 0;
        where = clamp(hit.at.y - f.floor, 0.5, 2.2);
      }
      f.voice?.says('struck');
      // Struck while it is standing there listening. Everybody heard that.
      if (!gives() && f.phase > 0) cross = true;
    },
  });
  core.skin = b.shell.skin;
  f.part({
    name: 'crown',
    on: crown,
    radius: 0.85,
    height: 0.9,
    pogo: true,
    live: () => gives() && crown.position.y < f.floor + 1.7,
    soft: (hit) => hit.kind === 'plunge' ? 2.4 : f.stage === 'down' ? 1.5 : 1,
    struck(hit) {
      if (twice(hit, true)) return 'none';
      if (!f.hero.notions.has('muffle')) ring1(0.4);
    },
  });
  // The two ear trumpets are the face. Keep both in the close-up.
  core.face = 2.6;
  ring.off(likeness(game, () => core, [b.shell]));
  // The words lie over the foot of the picture: in a talk one looks a little lower, so that it stands above them.
  core.focus = (o) => (f.stage === 'talks' ? o.copy(mid.position).setY(mid.position.y - 0.1) : o.copy(mid.position));
  // The ear trumpets. It leaps up in a third of a second to come down like a lid, so the picture is given that much room as soon as it bends for it.
  core.tops = (o) => o.copy(mid.position).setY(f.floor + (f.id === 'lid' && f.stage === 'warn' ? 8.2 : 4.3));

  return {
    core,
    pale: 1.5,
    turnAt: 1,
    struck(part, hit, soft) {
      if (part !== 'crown' || hit.kind !== 'plunge') return;
      nod = 1;
      game.hitstop(0.12);
      game.fx.burst('dust', v.copy(crown.position).setY(f.floor + 0.1), { count: 14, speed: 5 });
      game.fx.burst('spark', hit.at, { count: 10, speed: 6 });
      game.sound.play('clink', hit.at, { pitch: 0.5, gain: 0.7 });
      f.shake(0.35);
      void soft;
    },
    roam(dt) {
      const d = heard.distanceTo(f.at),
        to = Math.atan2(heard.x - f.at.x, heard.z - f.at.z);
      f.yaw += clamp(turnTo(f.yaw, to), -2.6 * dt, 2.6 * dt);
      const go = d < 3.6 ? 0 : 2.4;
      walk = go;
      f.at.x += Math.sin(to) * go * dt;
      f.at.z += Math.cos(to) * go * dt;
      f.within(f.at, 13);
    },
    listen(dt) {
      f.aim.copy(heard);
      const to = Math.atan2(heard.x - f.at.x, heard.z - f.at.z);
      f.way += clamp(turnTo(f.way, to), -f.turn * dt, f.turn * dt);
    },
    next(could) {
      if (!cross) return null;
      cross = false;
      f.voice?.says('call');
      return could.includes('peal') ? 'peal' : could.includes('hush') ? 'hush' : null;
    },
    warns(id) {
      from.copy(f.at);
      f.aim.copy(heard);
      bait = false;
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
      // It gets its breath with its head down, and beside whoever it was after, not on them.
      const q = Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z),
        off = turnTo(f.yaw, q);
      sinks = id === 'bow' || id === 'roll' ? f.yaw : q - (off < 0 ? -1 : 1) * 0.95;
      if (id === 'roll') f.within(f.at.addScaledVector(w.set(Math.sin(f.way), 0, Math.cos(f.way)), 16), 13);
    },
    turns(phase) {
      bait = cross = false;
      f.voice?.says(phase === 1 ? 'half' : 'low');
      game.fx.burst('dust', mid.position, { count: 20, speed: 5 });
      ring1(0.02);
    },
    update(dt) {
      time += dt;
      deaf = Math.max(0, deaf - dt);
      if (f.stage === 'wakes') f.within(heard.copy(f.hero.pos).setY(f.floor), 14);
      // In the silence between notes even a breath carries. Never turn once the lip has left the floor.
      if (f.on && (quiet += dt) >= 2.4 && !bait && (f.stage === 'roam' || f.stage === 'spent' || (f.stage === 'warn' && listening()))) {
        quiet = 0;
        f.within(heard.copy(f.hero.pos).setY(f.floor), 14);
        game.fx.burst('ring', heard, { size: 0.7, color: 0xffdf8b });
        game.sound.play('bell-mid', heard, { pitch: 1.7, gain: 0.18 });
      }
      // It pitches after the loudest note. Leave that spot before it commits and it goes right over.
      if (bait && f.stage === 'warn' && listening() && Math.hypot(heard.x - f.hero.pos.x, heard.z - f.hero.pos.z) > 2.35) topple();
      if (f.stage !== 'warn') bait = false;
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
        else if (blow) [to, quick] = [[LOW, 0, -0.6], 40];
      } else if (loud(id) && busy) {
        // Fills itself. You can see the tongue go back.
        if (warn) to = [-0.16 * p + 0.02 * Math.sin(time * 40) * p, 0.02 * Math.sin(time * 47) * p, -0.75 * p];
        else if (blow) [to, quick] = [[0.12 * Math.sin(k * 14) * (1 - k) + LOW * ease(k), 0, 0.55 * Math.cos(k * 14)], 24];
      } else if (id === 'tongue') {
        // Leans right back on its lip so that its mouth is towards you.
        if (warn) to = [-0.95 * p, 0, -0.9 * p];
        else if (blow) [to, quick] = [[-0.95, 0, 0.75], 30];
      } else if (id === 'string') {
        if (warn) to = [0.12 * p, 0.1 * Math.sin(time * 9) * p, 0];
      } else if (id === 'roll' && (busy || spent)) {
        lay = warn ? ease(clamp(k * 1.7)) : blow ? 1 : k < 0.72 ? 1 : 1 - ease((k - 0.72) / 0.28);
        if (blow) {
          x += fwd.x * 16 * k;
          z += fwd.z * 16 * k;
          spin += (16 / R / f.dur) * dt;
        } else if (warn && k > 0.6) spin -= dt * 1.4;
      }
      // Upright it is shut. After every one of them, and when it has heard itself, its head goes down, and that is when.
      if ((spent && id !== 'roll') || stage === 'down') {
        const up = 1 - 0.3 / dur;
        if (k < up) {
          to = [LOW + 0.03 * nod + 0.012 * Math.sin(time * 9) * (1 - k), 0, 0.3 * Math.sin(time * 4)];
          quick = stage === 'down' || id === 'bow' ? 12 : 8;
          f.yaw += turnTo(f.yaw, sinks) * damp(8, dt);
        } else to = [0, 0, 0];
      }
      if (stage === 'turns') to = [0.07 * Math.sin(time * 26) * (1 - k), 0.07 * Math.sin(time * 31) * (1 - k), 0.8 * Math.sin(time * 9) * (1 - k)];
      if (stage === 'wakes') to = [k < 0.5 ? 0 : -0.14, k > 0.3 ? 0.1 * Math.sin(k * 12) : 0, 0.3 * Math.sin(k * 14)];
      if (lost) to = [stage === 'ends' ? 0.24 * (1 - k) * Math.sin(k * 16) : 0.03, 0, 0];
      nod *= Math.exp(-dt * 6);
      rang += dt;
      const d = damp(quick, dt);
      pitch += (to[0] + (rang < 0.4 && !f.still ? 0.03 * Math.sin(rang * 60) * (1 - rang / 0.4) : 0) - pitch) * d;
      roll += (to[1] + f.flinch * 0.03 - roll) * d;
      swing += (to[2] - swing) * d;
      if (lay <= 0) spin += turnTo(spin, 0) * damp(6, dt);
      v.set(x, f.floor, z);
      // On its side it lies across the way it is going.
      if (lay > 0) lean(b, v, 0, f.way, 0, lay * 1.68, 0.2, spin);
      else lean(b, v, high, f.yaw, pitch, roll, swing);
      mid.position.set(0, 1.7, 0).applyMatrix4(b.shell.node.matrixWorld);
      crown.position.set(0, 3.5, 0).applyMatrix4(b.shell.node.matrixWorld);
      crown.updateMatrixWorld();
      if (warn && (bait || id === 'lid')) {
        echo.set(f.aim, bait ? 1.2 : 1.9, 0.09);
        if (id === 'lid') f.omen(f.aim, mix(0.6, 1.9, p), k);
      } else echo.hide();
      if (stage === 'down' && t >= 0.21 && t - dt < 0.21) {
        game.fx.burst('dust', w.copy(crown.position).setY(f.floor), { count: 22, speed: 6 });
        game.sound.play('clink', crown.position, { pitch: 0.45, gain: 0.9 });
        f.shake(0.4, crown.position);
      }
      // Lying down it is slimmer there, and leaves room for its crown.
      core.radius = gives() && crown.position.y < f.floor + 1.7 ? 1 : 1.35;
      if (rang < 0.32) note.set(w.copy(f.at).setY(f.floor + where), 1.3 + 1.2 * ease(rang / 0.32), 0.12 * (1 - rang / 0.32));
      else note.hide();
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
      bait = cross = false;
      cut = null;
      heard.copy(home.at);
      quiet = deaf = pitch = roll = swing = spin = nod = 0;
      rang = 9;
    },
    dispose() {
      off();
      noise();
      pin();
      away(b.shell, b.tongue);
      wave.dispose();
      note.dispose();
      echo.dispose();
      string.dispose();
      mid.removeFromParent();
      crown.removeFromParent();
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
  wakes: 2.4,
  turns: 1.25,
  ends: 3,
  palette: 'harness',
  phases: [
    {
      says: 'It would like you to stop, and it would like to put a lid on you.',
      hp: 125,
      rest: 0.3,
      moves: {
        lid: { does: 'Rocks back on its lip, hops, and comes down over you like a cover on a dish.', tell: 1.25, sure: 0.45, active: 0.14, recover: 3.9, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.9, high: 3 }], answers: ['away'], far: 14 },
        bow: { does: 'Bows to you, all the way down.', tell: 1, sure: 0.3, active: 0.16, recover: 3.6, harm: 1, danger: [{ kind: 'lane', long: 5, wide: 2.5, high: 3 }], answers: ['behind', 'away'], far: 5.2 },
        hush: { ...hush, does: 'Hushes you. It goes out along the floor on every side.', tell: 1.05, recover: 4.1 },
      },
    },
    {
      says: 'You are not quiet, so it will be louder: every blow you land when it isn\'t open is answered.',
      hp: 140,
      rest: 0.25,
      moves: {
        tongue: { does: 'Leans back to show you its mouth, and what is in it swings out over the floor.', tell: 1, active: 0.4, recover: 3.65, harm: 1, danger: [{ kind: 'sweep', long: 4.8, from: 70, to: -70, thick: 0.9, low: 0.92, high: 2.6 }], answers: ['duck', 'away', 'stitch'], far: 4.8 },
        string: { does: 'One of the strings of the court takes up under your feet, and lashes.', tell: 1.1, sure: 0.4, active: 0.24, recover: 3.7, harm: 1, danger: [{ kind: 'lane', long: 24, wide: 0.9, high: 1.1 }], answers: ['away', 'jump', 'stitch'], near: 3 },
        lid: { does: 'As before, sooner.', tell: 1.1, sure: 0.42, active: 0.14, recover: 3.85, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.9, high: 3 }], answers: ['away'], far: 14 },
        hush: { ...hush, does: 'HUSH.', tell: 0.9, recover: 4.1 },
      },
    },
    {
      says: 'It is so tired of listening that it lies down.',
      hp: 155,
      rest: 0.22,
      moves: {
        roll: { does: 'Lies down on its side and rolls through you, and has to be got up again.', tell: 1.25, sure: 0.35, active: 1, recover: 2.5, harm: 1, danger: [{ kind: 'lane', long: 16, wide: 3.4, high: 3.2, grows: true }], answers: ['away'], near: 2.4, far: 15 },
        peal: { ...hush, does: 'One.', tell: 0.95, recover: 0.5, then: 'peal2' },
        peal2: { ...hush, does: 'And another.', tell: 0.8, recover: 2.5, only: 'then' },
        tongue: { does: 'As before, sooner.', tell: 0.85, active: 0.36, recover: 2.5, harm: 1, danger: [{ kind: 'sweep', long: 4.8, from: 70, to: -70, thick: 0.9, low: 0.92, high: 2.6 }], answers: ['duck', 'away', 'stitch'], far: 4.8 },
        bow: { does: 'As before, sooner.', tell: 0.85, sure: 0.28, active: 0.16, recover: 2.5, harm: 1, danger: [{ kind: 'lane', long: 5, wide: 2.5, high: 3 }], answers: ['behind', 'away'], far: 5.2 },
      },
    },
  ],
  make,
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'palemarble', tint: 0xcfc8c0, cell: 6 });
    mark('provost', 0, 0, 0, 0);
  },
  async after(r) {
    const b = await bellOf(r),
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
