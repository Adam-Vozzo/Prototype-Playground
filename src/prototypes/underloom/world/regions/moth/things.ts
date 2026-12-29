/** What moves in Mothwood besides animals: the cup, the lamps that can be put out, the grub on its wall, the dark in the shaft, and her. */
import * as T from 'three';
import type { Entity, V3 } from '../../../game/types';
import { thing } from '../../../game/registry';
import { calm } from '../../../look/air';
import { Glows, shaft } from '../../../look/glow';
import type { Coat } from '../../../areas/mason';
import * as k from '../../kits/moth';
import { skin, steps } from './coats';
import { spline, tau, tube, type P } from './wood';
import type { Mark, P3, Room } from '../../types';

/** A mark in the room's own numbers. */
export function local(r: Room, m: Mark | V3): P3 {
  const o = r.p(0, 0, 0),
    a = 'at' in m ? m.at : m;
  return [a.x - o.x, a.y - o.y, a.z - o.z];
}
const ease = (u: number) => u * u * (3 - 2 * u);
const flat = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.z - b.z);
const loose = (tex: Coat['tex'], tint: number, more: Coat = {}): Coat => ({ tex, tint, solid: false, cell: 99, ...more });

/** Light standing in a hole, from `at` down. Turned off with the room. */
export function beam(r: Room, at: V3, down: V3, long: number, wide: number, color: number, level = 0.3) {
  const s = shaft(at, down.clone().normalize(), long, wide, color, level);
  r.game.scene.add(s);
  r.off(() => {
    s.removeFromParent();
    s.geometry.dispose();
    (s.material as T.Material).dispose();
  });
  return s;
}

/** One halo that can go out, or go somewhere. */
export function halo(r: Room, at: V3, color: number, size: number, level: number, waver = 0.2) {
  const g = new Glows();
  g.add(at, color, size, level, waver);
  g.show(r.game.scene);
  const spot = g.mesh.geometry.getAttribute('aAt') as T.InstancedBufferAttribute;
  r.off(() => {
    g.mesh.removeFromParent();
    g.mesh.geometry.dispose();
    g.mesh.material.dispose();
  });
  return {
    level: (v: number) => g.level(0, v),
    move(p: V3) {
      spot.setXYZ(0, p.x, p.y, p.z);
      spot.needsUpdate = true;
    },
  };
}

/** One piece missing from the lip, facing the road. Both sides of the
 * break are glazed, with the blue pattern cut short above the little face. */
function brokenCup(m: Room['m'], R: number) {
  const blue = 0x344e99, milk = 0xeee0cb, gold = 0xca8748,
    profile = [[3.65, 0.03], [3.64, 1.18], [3.46, 1.68], [2.66, 2.3], [1.22, 2.66], [0.1, 2.83], [0, 2.89], [0, 2.98], [0.07, 3.03], [0.19, 3], [0.26, 2.97], [0.42, 2.95], [1.1, 2.86], [1.23, 2.84], [2.42, 2.59], [3.12, 2.29], [3.63, 1.84], [3.9, 1.38], [4.18, 1.42], [4.24, 1.34], [4.18, 1.23], [4, 1.18], [4, 0.02]],
    angles = steps(0, tau, tau / 64),
    point = (a: number, j: number): P => {
      const [h, w] = profile[j], bite = Math.min(1, Math.max(0, (Math.cos(a - 0.73) - 0.63) * 5));
      return [w * Math.sin(a), h + bite * (1.06 + 0.11 * Math.sin(a * 9)) * Math.max(0, 1 - h / 2.66), R + w * Math.cos(a)];
    };
  skin(m, point, angles, profile.map((_, i) => i), { tex: 'plain', solid: 'glass', double: true }, {
    sampled: true, uv: (a, j) => [a * 2, j / 5],
    tint: (_, i) => i < 5 ? 0x796075 : i <= 8 || i === 19 ? gold : [10, 11, 13, 17, 18].includes(i) ? blue : milk,
    glow: (_, i) => i < 5 ? 0.04 : 0.13,
  });
  // A row of painted harebells. The neck of the handle grows out of it.
  skin(m, (a, j) => {
    const [x, y, z] = point(a, j);
    return [x * 1.004, y, R + (z - R) * 1.004];
  }, angles, [13, 14, 15, 16], { tex: 'china', solid: false, tint: 0xb6c7f1 }, { sampled: true, uv: (a, j) => [4 * a / tau, (j - 13) / 3] });
  const handle = spline([[2.84, 0.66, R], [4, 0.49, R], [4.65, 1.32, R], [4.36, 2.39, R], [3, 2.9, R], [2.14, 3.06, R]], 26);
  tube(m, handle, (t) => 0.21 + 0.16 * Math.cos(t * Math.PI) ** 6, { tex: 'plain', solid: 'glass', tint: blue, cell: 99 }, { n: 10 });
}

/**
 * A cup as big as a hut, upside down. Put your back under the rim and it goes up; let go too soon and it comes down, and the whole
 * wood has heard. A line on its handle does the same from further off. `free` runs once, when it is over on its side.
 */
export function cup(r: Room, at: Mark, o: { w: number; open: boolean; empty?(): boolean; free(): void }) {
  const { game: g } = r,
    R = o.w / 2,
    part = r.m.part(() => brokenCup(r.m, R), true),
    p = local(r, at);
  // Its hinge is the far side of the rim.
  r.m.place(part, p[0], p[1], p[2] - R);
  let up = o.open ? 1 : 0,
    hand = 0,
    helped = false,
    free = o.open,
    rang = 0,
    beat = 0;
  const handle = new T.Vector3(4.48, 2.58, 0);
  part.node.rotation.x = -ease(up) * 1.75;
  const e: Entity = {
      ...thing('cup', new T.Object3D(), free ? [] : ['interact', 'anchor'], at.at.clone().add(new T.Vector3(0, 0, R + 0.3))),
      radius: 0.8,
      height: 1.6,
      interact: free ? undefined : { label: 'Tap repeatedly to lift the rim', radius: 2.4, use: () => void (hand = 1.1) },
      focus: (out) => out.copy(at.at).add(handle),
      scan: () => ({ id: 'cup', title: 'A Teacup', sort: 'UPSIDE DOWN', tone: 'use', text: free ? 'On its side. The inside of it is covered in small scratches, in fives.' : o.empty?.() ? 'Two Tatters are guarding it. There is a button under the rim, on a thread, for somebody who buys buttons. Nobody has come for it yet.' : 'Someone’s trapped. Lift the rim several times.' }),
      update(dt) {
        if (free) {
          up = Math.min(1, up + dt / 1.1);
        } else {
          const near = flat(g.player.pos, e.pos) < 3,
            line = g.player.line?.target === e && (g.player.line.taut ?? 0) > 0.2;
          hand -= dt;
          // One heave lifts it a little; keep on, or it sinks.
          const heave = helped || (hand > 0 && near) || line;
          up = Math.max(0, Math.min(1, up + dt * (line ? 1.48 : heave ? 0.24 : -0.5)));
          if (heave && (rang -= dt) < 0) {
            rang = 0.8;
            g.sound.play('cling', at.at, { gain: 0.5, pitch: 0.7 });
          }
          if (!heave && up > 0 && up < 0.02 + dt) g.sound.play('bell-low', at.at, { gain: 0.6 });
          if (up > 0.5) {
            free = true;
            e.interact = undefined;
            e.tags.delete('interact');
            e.tags.delete('anchor');
            o.free();
          }
        }
        // Farthing kicks in threes. The little rocking of the rim is
        // independent of the heave, so it can never help to open the cup.
        const was = beat;
        beat = (beat + dt) % 3.1;
        if (!free && up === 0 && !o.empty?.() && beat < 0.99 && (beat < was || Math.floor(was / 0.33) !== Math.floor(beat / 0.33))) {
          g.sound.play('cling', at.at, { gain: 0.33, pitch: 1.35 });
        }
        const kick = !free && !o.empty?.() && beat < 0.99 ? Math.sin((beat % 0.33) / 0.33 * Math.PI) ** 2 : 0;
        part.node.rotation.x = -ease(up) * 1.75 - (1 - up) * (0.026 + 0.075 * kick);
        handle.set(4.48, 2.58, R).applyQuaternion(part.node.quaternion).z -= R;
      },
    };
  r.add(e);
  return { help: () => { helped = true; } };
}

/** A lamp on a post that can be put out, and lit again. The light and the halo go with it. */
export function snuffer(r: Room, at: Mark, lit: boolean, changed: () => void) {
  const { game: g } = r,
    p = local(r, at),
    part = r.m.part(() => {
      r.m.lathe(0, 0, 0, [[0, 0.3], [0.12, 0.26], [0.2, 0.09], [2.5, 0.07]], 7, loose('iron', 0x4c5262));
      r.m.lathe(0, 2.5, 0, [[0, 0.24], [0.06, 0.24], [0.1, 0.1]], 8, loose('iron', 0x4c5262));
      r.m.lathe(0, 3.02, 0, [[0, 0.26], [0.22, 0.04], [0.3, 0.05]], 8, loose('iron', 0x4c5262));
    }),
    fire = r.m.part(() => r.m.lathe(0, 2.6, 0, [[0, 0.06], [0.14, 0.13], [0.34, 0.02]], 7, loose('plain', 0xffe2ae, { glow: 1 }))),
    lamp = r.m.lamp(p[0], p[1] + 2.9, p[2], k.hue.lamp, 15, 2.2),
    glowAt = at.at.clone().add(new T.Vector3(0, 2.8, 0)),
    shine = halo(r, glowAt, k.hue.lamp, 1.7, lit ? 0.6 : 0);
  r.m.place(part, ...p);
  r.m.place(fire, ...p);
  let on = lit,
    now = lit ? 1 : 0;
  const e = r.add({
    ...thing('snuffer', new T.Object3D(), ['interact'], at.at),
    radius: 0.4,
    height: 3,
    get lit() {
      return on;
    },
    interact: {
      get label() {
        return on ? 'Put it out' : 'Light it';
      },
      radius: 1.9,
      use: () => {
        on = !on;
        g.sound.play(on ? 'hero.wick-light' : 'hero.wick-out', at.at, { gain: 0.8 });
        g.fx.burst('dust', glowAt, { count: 6, color: 0x9aa4b4 });
        changed();
      },
    },
    update(dt: number) {
      now += Math.max(-dt * 3, Math.min(dt * 3, (on ? 1 : 0) - now));
      lamp.on = now;
      fire.node.visible = now > 0.05;
      fire.node.scale.setScalar(0.5 + now * 0.5);
      shine.level(now * 0.6);
    },
  });
  return e as Entity & { lit: boolean };
}

/** Dam Tinea asleep, until the one who builds her has: white, the size of a house, breathing about four times a minute. */
export function sleeper(r: Room, at: Mark) {
  const { m } = r,
    fur = loose('silk', 0xf1eee6),
    wing = loose('wing', 0xe9ecef, { double: true }),
    body = m.part(() => {
      // Along +z: tail first, then the thorax, then the head on the floor.
      const rows: [number, number, number][] = [[-6.4, 0.3, 0.5], [-5.4, 1.1, 1], [-3.8, 1.8, 1.6], [-2, 2.1, 1.9], [-0.4, 2, 1.9], [1, 2.3, 2.1], [2.6, 2.3, 2], [3.8, 1.5, 1.5], [4.3, 1.3, 1.25], [5.2, 1.35, 1.25], [6, 1, 0.95], [6.5, 0.3, 0.7]],
        n = 12,
        pt = (i: number, a: number): P3 => {
          const [z, R, y] = rows[i],
            t = (a / n) * Math.PI * 2,
            ruff = 1 + (a % 2 ? 0.07 : 0);
          return [Math.sin(t) * R * ruff, Math.max(0.02, y + Math.cos(t) * R * 0.92 * ruff), z];
        };
      for (let i = 1; i < rows.length; i++) for (let a = 0; a < n; a++) m.quad(pt(i - 1, a), pt(i - 1, a + 1), pt(i, a + 1), pt(i, a), { ...fur, tint: i % 3 === 2 ? 0xd9d2c8 : fur.tint, solid: 'cloth' });
      for (const s of [-1, 1]) {
        m.lathe(s * 0.72, 1.35, 5.5, [[-0.36, 0.1], [-0.2, 0.4], [0.1, 0.44], [0.36, 0.16]], 9, loose('plain', 0x1a1c26));
        // Feelers, laid back.
        for (let i = 0; i < 6; i++) m.bar([s * (0.5 + i * 0.36), 2 + Math.sin(i * 0.5) * 0.9, 5.6 - i * 0.9], [s * (0.86 + i * 0.36), 2 + Math.sin(i * 0.5 + 0.5) * 0.9, 4.7 - i * 0.9], 0.09 - i * 0.01, loose('silk', 0xcfc8bc), 5);
      }
    }, true),
    wings = [-1, 1].map((s) =>
      m.part(() => {
        for (const [z0, z1, far, back] of [[2.8, -0.6, 7.6, -7], [0.6, -3.6, 5.6, -8.4]] as const) {
          const q: P3[] = [[0, 0, z0], [s * far * 0.6, -1.1, z0 - 2.4], [s * far, -2.9, back * 0.5], [s * far * 0.72, -3.1, back], [0, -0.6, z1]];
          m.poly(s > 0 ? q : [...q].reverse(), wing);
        }
      }),
    ),
    p = local(r, at);
  m.place(body, ...p, at.yaw);
  wings.forEach((w, i) => m.place(w, p[0] + Math.sin(at.yaw) * 0.8 + (i ? 0.9 : -0.9) * Math.cos(at.yaw), p[1] + 3.7, p[2] + Math.cos(at.yaw) * 0.8, at.yaw));
  const head = at.at.clone().add(new T.Vector3(Math.sin(at.yaw) * 6, 0, Math.cos(at.yaw) * 6));
  let t = 0;
  const e: Entity = {
    ...thing('tinea', body.node, [], head),
    yaw: at.yaw,
    radius: 1.6,
    height: 2.6,
    face: 1.6,
    name: 'Dam Tinea',
    scan: () => ({ id: 'tinea', title: 'Dam Tinea', sort: 'ASLEEP', tone: 'alive', text: 'Moth, and mother of everything here that chews. The lamps were brought by people who wanted to see how big she was. She has not slept well since.', facts: ['Wants: the dark', 'Every light in here is somebody else’s'] }),
    update(dt) {
      t += dt;
      const b = Math.sin((t / 15) * Math.PI * 2);
      body.node.scale.set(1 + b * 0.012, 1 + b * 0.03, 1);
      wings.forEach((w, i) => (w.node.rotation.z = (i ? 1 : -1) * (b * 0.03 + 0.02)));
    },
  };
  return r.add(e);
}

/** One grub learning to climb: up, wedge, slip, wedge. It gets there. Then it falls off, and has another go. Stands in for the real one. */
export function climber(r: Room, at: Mark, high: number) {
  const { m, game: g } = r,
    part = m.part(() => {
      for (let i = 0; i < 6; i++) m.lathe(0, i * 0.2, 0.24, [[0, 0.17], [0.1, 0.24 - i * 0.012], [0.2, 0.17]], 8, loose('silk', i % 2 ? 0xd8d6c4 : 0xe9e6d6));
      m.lathe(0, 1.2, 0.24, [[0, 0.17], [0.14, 0.2], [0.26, 0.08]], 8, loose('plain', 0x6a4b3c));
      // Two stitches in its fists, one a side.
      for (const s of [-1, 1]) m.bar([s * 0.18, 1.02, 0.18], [s * 0.42, 1.16, -0.04], 0.035, loose('iron', 0xb9b4a2), 5);
    }),
    p = local(r, at);
  let t = 0,
    y = 0,
    from = 0,
    beat = 0,
    fell = false;
  r.every((dt) => {
    t += dt;
    // One step a second and a bit: reach, wedge, slip.
    const u = t / 1.15;
    if (u >= 1) {
      t = 0;
      from = y;
      beat++;
      if (y > high - 0.6) fell = true;
      if (fell && y < 0.05) {
        fell = false;
        beat = 0;
      }
      if (!fell && g.player.pos.distanceTo(at.at) < 16) g.sound.play(beat % 4 ? 'step-cloth' : 'grub.idle', part.node.position, { gain: 0.35, pitch: 1.4 });
    }
    const v = Math.min(1, u);
    if (fell) y = Math.max(0, from - v * v * high * 1.1);
    else y = from + (v < 0.45 ? 0.95 * ease(v / 0.45) : v < 0.7 ? 0.95 : 0.95 - 0.38 * ease((v - 0.7) / 0.3));
    m.place(part, p[0] + Math.sin(beat * 2.1) * 0.05, p[1] + y, p[2] + (fell ? 0.5 : 0));
    part.node.rotation.z = fell ? v * 2 : Math.sin(u * Math.PI) * 0.16 * (beat % 2 ? 1 : -1);
  });
  return part.node;
}

/** The dark coming up the shaft at a walking pace, with one light in it that only wants to help. Gone when nobody is there. */
export function rising(r: Room, from: number, to: number, light: V3, web: T.Mesh) {
  const { m, game: g } = r,
    w = r.box.max.x - r.box.min.x - 1.4,
    sheets = [0, 1, 2].map((i) => {
      const mat = new T.MeshBasicMaterial({ color: 0x05070c, transparent: true, opacity: 0.62, depthWrite: false, fog: false, side: T.DoubleSide }),
        q = new T.Mesh(new T.PlaneGeometry(w, w), mat);
      q.rotation.x = -Math.PI / 2;
      q.renderOrder = 4 + i;
      g.scene.add(q);
      r.off(() => {
        q.removeFromParent();
        q.geometry.dispose();
        mat.dispose();
      });
      return q;
    }),
    lamp = m.lamp(0, 0, 0, k.hue.cold, 9, 1.6),
    shine = halo(r, light, k.hue.cold, 1.4, 0.8, 0.3),
    base = r.p(0, 0, 0);
  let y = from,
    t = 0;
  r.onEnter(() => (y = Math.max(from, Math.min(y, g.player.pos.y - base.y - 14))));
  r.every((dt) => {
    t += dt;
    const you = g.player.pos.y - base.y;
    // It never has you: it comes as near as your boots, and waits there politely.
    y += Math.max(-dt * 3, Math.min(dt * 1.3, Math.min(to, you - 5) - y));
    // Draw the web over the darkness only until it rises past the threads.
    sheets.forEach((q, i) => {
      q.position.set(base.x, base.y + y - i * 1.1 + Math.sin(t * 0.7 + i) * 0.16, base.z);
      q.renderOrder = (q.position.y < web.position.y ? 4 : 8) + i;
    });
    lamp.at.set(base.x + Math.sin(t * 0.3) * 4, base.y + y - 1.6, base.z + Math.cos(t * 0.23) * 4);
    shine.move(lamp.at);
  });
}

/** Tinea's children, once they are out: white, a great many, and in no hurry. One mesh, and nobody can touch them. */
export function swarm(r: Room, n: number, low: number, high: number, about?: { at: V3; w: number; d: number; big?: number }) {
  const geo = new T.BufferGeometry(),
    // Two wings, hinged on the body; a beat is the whole of it getting narrower and wider.
    v = [0, 0, -0.5, 0, 0, 0.35, 1, 0.5, 0.45, 0, 0, -0.5, 1, 0.5, 0.45, 0.8, 0.4, -0.6];
  geo.setAttribute('position', new T.Float32BufferAttribute([...v, ...v.map((q, i) => (i % 3 ? q : -q))], 3));
  const mat = new T.MeshBasicMaterial({ color: 0xf6f4e2, side: T.DoubleSide }),
    mesh = new T.InstancedMesh(geo, mat, n),
    at = new T.Matrix4(),
    p = new T.Vector3(),
    size = new T.Vector3(),
    turn = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    mid = about?.at ?? r.p(0, 0, 0),
    w = about?.w ?? (r.box.max.x - r.box.min.x) * 0.4,
    d = about?.d ?? (r.box.max.z - r.box.min.z) * 0.4;
  mesh.frustumCulled = false;
  r.game.scene.add(mesh);
  r.off(() => {
    mesh.removeFromParent();
    geo.dispose();
    mat.dispose();
    mesh.dispose();
  });
  let t = 40;
  r.every((dt) => {
    t += dt;
    for (let i = 0; i < n; i++) {
      const a = t * (0.09 + (i % 7) * 0.012) * (i % 2 ? 1 : -1) + i * 2.4,
        out = 0.35 + 0.65 * Math.abs(Math.sin(i * 12.9));
      p.set(mid.x + Math.sin(a) * w * out, mid.y + low + (high - low) * (0.5 + 0.5 * Math.sin(t * 0.13 + i * 1.7)) + Math.sin(t * 5 + i) * 0.12, mid.z + Math.cos(a) * d * out);
      turn.setFromAxisAngle(up, a + (i % 2 ? Math.PI / 2 : -Math.PI / 2));
      const s = (0.16 + (i % 5) * 0.05) * (about?.big ?? 1);
      at.compose(p, turn, size.set(s * (0.25 + 0.75 * Math.abs(Math.sin(t * (7 + (i % 4)) + i))), s, s));
      mesh.setMatrixAt(i, at);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
}

/**
 * The second lamp in the Hem: it is always as far ahead as you are slow. Stand still and it waits, and dips, as somebody would who was
 * holding it out to you. Where its way ends it goes out, and whatever was holding it has gone in under the cloth.
 */
export function leader(r: Room, pts: V3[], near = 7) {
  const g = r.game,
    long = [0];
  for (let i = 1; i < pts.length; i++) long.push(long[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const all = long[long.length - 1],
    at = (s: number, out: V3) => {
      const i = Math.max(1, long.findIndex((q) => q >= s));
      return out.copy(pts[i - 1]).lerp(pts[i], Math.min(1, Math.max(0, (s - long[i - 1]) / (long[i] - long[i - 1]))));
    },
    p = at(0, new T.Vector3()),
    big = halo(r, p, k.hue.cold, 2.6, 0.7, 0.4),
    core = halo(r, p, 0xf0faff, 0.5, 1, 0.2),
    lamp = r.m.lamp(0, 0, 0, k.hue.cold, 9, 1.8);
  let s = 6,
    level = 1,
    t = 0;
  r.onEnter(() => ((s = 6), (level = 1)));
  r.every((dt) => {
    t += dt;
    const far = p.distanceTo(g.player.pos);
    // Eight metres is the length of its patience; nearer than that it goes at whatever pace keeps it eight metres.
    if (far < 8) s = Math.min(all, s + dt * Math.min(6.5, 2 + (8 - far) * 1.6));
    if (s >= all && far < near && level === 1) g.sound.play('linkman.out', p, { gain: 0.5 }), (level = 0.99);
    if (level < 1) level = Math.max(0, level - dt * 1.4);
    at(s, p).y += 1.3 + Math.sin(t * 1.9) * 0.12 - Math.max(0, Math.sin(t * 0.7) - 0.8) * 1.6;
    for (const h of [big, core]) h.move(p);
    big.level(0.7 * level);
    core.level(level);
    lamp.at.copy(p);
    lamp.power = 1.8 * level;
  });
}

/** The wanderer, afterwards. It has stopped, and it lies where it used to go out: still cold, still polite. Come near and it gets up to bow. */
export function rested(r: Room, at: V3) {
  const g = r.game,
    p = at.clone(),
    big = halo(r, p, k.hue.cold, 3.4, 0.7, 0.2),
    core = halo(r, p, 0xf0faff, 0.6, 1, 0.12),
    lamp = r.m.lamp(0, 0, 0, k.hue.cold, 10, 1.8);
  let t = 0,
    up = 0;
  r.every((dt) => {
    t += dt;
    const near = p.distanceTo(g.player.pos) < 5 ? 1 : 0;
    up += Math.max(-dt * 0.5, Math.min(dt * 0.8, near - up));
    p.copy(at);
    p.y += 0.06 * Math.sin(t * 0.9) + up * (0.7 - 0.5 * Math.max(0, Math.sin(t * 1.1)) ** 3);
    for (const h of [big, core]) h.move(p);
    big.level(0.6 + 0.3 * up);
    lamp.at.copy(p);
    lamp.power = 1.6 + up * 0.8;
  });
}

/** One breath: how far along the air is at `t`, never backwards, and how hard it goes just then, 0..1. */
const LONG = 5.2,
  along = (t: number) => t + ((0.86 * LONG) / (2 * Math.PI)) * Math.sin((t / LONG) * 2 * Math.PI),
  hard = (t: number) => 0.5 + 0.5 * Math.cos((t / LONG) * 2 * Math.PI);
/**
 * Air that goes up a wall, so that one sees it: lint and ends of yarn go by, faster and slower as it breathes; what is tied on at the top stands up in
 * it and lies down again; and somebody's bonnet, as wide as a bell, has been going up and down in the first of them for years.
 */
export function breath(r: Room, feet: V3[], high: number, ends: { at: V3; tint: number; long: number }[]) {
  const scene = r.game.scene,
    geos = [new T.IcosahedronGeometry(1, 1), new T.CylinderGeometry(0.014, 0.014, 1, 4)],
    mats = [new T.MeshBasicMaterial({ color: 0xffffff }), new T.MeshBasicMaterial({ color: 0xffffff })],
    each = [80, 22],
    bits = geos.map((q, i) => new T.InstancedMesh(q, mats[i], each[i] * feet.length)),
    SEG = 11,
    pos = new Float32Array(ends.length * (SEG + 1) * 6),
    rgb = new Float32Array(pos.length),
    yarn = new T.BufferGeometry(),
    yarnMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    strands = new T.Mesh(yarn, yarnMat),
    c = new T.Color();
  const index: number[] = [];
  ends.forEach((e, n) => {
    for (let i = 0; i <= SEG; i++) {
      c.setHex(e.tint).multiplyScalar(0.72 + 0.1 * (i % 2));
      for (const j of [0, 1]) c.toArray(rgb, (n * (SEG + 1) + i) * 6 + j * 3);
      if (i < SEG) {
        const a = (n * (SEG + 1) + i) * 2;
        index.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
  });
  yarn.setAttribute('position', new T.BufferAttribute(pos, 3));
  yarn.setAttribute('color', new T.BufferAttribute(rgb, 3));
  yarn.setIndex(index);
  for (const [n, b] of bits.entries())
    for (let i = 0; i < b.count; i++) b.setColorAt(i, c.setHex(n ? [0xd84a7c, 0xe6dcc4, 0xd84a7c, 0x9cbca0][i % 4] : [0xe4e6d4, 0xc4d4c4, 0xd6c8cc][i % 3]).multiplyScalar(n ? 0.9 : 0.72));
  for (const q of [...bits, strands]) {
    q.frustumCulled = false;
    scene.add(q);
  }
  // Striped like the lining, and hollow: it holds the air as a bell would.
  const bonnet = r.m.part(() => {
      const rows: [number, number][] = [[0, 0.62], [0.1, 0.66], [0.32, 0.6], [0.56, 0.42], [0.68, 0.2], [0.72, 0.03]],
        n = 14,
        pt = (i: number, a: number): P3 => {
          const w = rows[i][1] * (i < 2 ? 1 + 0.07 * Math.cos(a * Math.PI) : 1);
          return [Math.sin((a / n) * Math.PI * 2) * w, rows[i][0], Math.cos((a / n) * Math.PI * 2) * w];
        };
      for (let i = 1; i < rows.length; i++) for (let a = 0; a < n; a++) r.m.quad(pt(i - 1, a), pt(i - 1, a + 1), pt(i, a + 1), pt(i, a), loose('wool', i === 1 ? 0xfff2dc : a % 2 ? 0xfff2dc : 0xff6a98, { double: true, glow: 0.3 }));
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) r.m.bar([s * (0.62 - i * 0.05), -i * 0.2, 0.05 * Math.sin(i * 2)], [s * (0.57 - i * 0.05), -(i + 1) * 0.2, 0.05 * Math.sin(i * 2 + 2)], 0.028, loose('twist', 0xff6a98, { glow: 0.3 }), 4);
    }),
    home = local(r, feet[0]);
  r.off(() => {
    for (const q of [...bits, strands]) q.removeFromParent();
    for (const b of bits) b.dispose();
    for (const q of [...geos, ...mats, yarn, yarnMat]) q.dispose();
  });
  const at = new T.Matrix4(),
    p = new T.Vector3(),
    q = new T.Quaternion(),
    turn = new T.Euler(),
    size = new T.Vector3();
  let t = 0;
  r.every((dt) => {
    t += dt;
    const go = along(t) * 2.5;
    for (const [n, b] of bits.entries()) {
      for (let i = 0; i < b.count; i++) {
        const f = feet[i % feet.length],
          h = Math.abs(Math.sin(i * 78.23 + n)),
          up = (go * (0.8 + 0.4 * h) + h * 97) % high,
          v = up / high,
          a = i * 2.4 + t * (0.4 + h * 0.5) + up * 0.3,
          // It is drawn in at the foot of the wall, and over the top it spreads.
          out = (0.25 + 0.75 * Math.abs(Math.sin(i * 12.9))) * (1.5 - 0.9 * Math.min(1, v * 4) + 1.1 * Math.max(0, v - 0.7) * 3),
          s = Math.min(1, v * 12, (1 - v) * 6) * (n ? 0.14 + 0.3 * h * h : 0.022 + 0.05 * h * h);
        p.set(f.x + Math.sin(a) * out, f.y + up, f.z + Math.cos(a) * out);
        q.setFromEuler(turn.set(n ? 0.5 * Math.sin(t * 1.3 + i) : t + i, i, n ? 0.6 * Math.cos(t + i * 2) : t * 0.7));
        b.setMatrixAt(i, at.compose(p, q, n ? size.set(1, s, 1) : size.set(s, s * 0.8, s * 1.2)));
      }
      b.instanceMatrix.needsUpdate = true;
    }
    ends.forEach((e, n) => {
      p.copy(e.at);
      for (let i = 0; i <= SEG; i++) {
        const v = i / SEG,
          // The air gets to the end of it a little later than to the root.
          L = hard(t - v * 0.7 - n * 0.05),
          lie = (1 - L) * (1.15 + 0.35 * Math.sin(n * 2.1)) * Math.min(1, v * 3) + 0.34 * Math.sin(t * 2.6 - i * 0.75 + n * 1.7) * v,
          w = 0.055 * (1 - 0.75 * v * v),
          k6 = (n * (SEG + 1) + i) * 6;
        pos.set([p.x, p.y, p.z - w, p.x, p.y, p.z + w], k6);
        const step = e.long / SEG;
        p.x -= Math.sin(lie) * step * 0.55;
        p.z += Math.sin(lie) * step * (n % 2 ? 0.8 : -0.8);
        p.y += Math.cos(lie) * step;
      }
    });
    yarn.attributes.position.needsUpdate = true;
    const u = (t / LONG) * 2 * Math.PI;
    r.m.place(bonnet, home[0] + 0.3 * Math.sin(t * 0.5), home[1] + 6.6 + 3.8 * Math.sin(u / 2 - 0.5), home[2] + 0.3 * Math.cos(t * 0.37), t * 0.35);
    bonnet.node.rotation.z = 0.16 * Math.sin(u * 1.5);
    bonnet.node.scale.set(1 - 0.08 * hard(t + 2), 1 + 0.12 * hard(t + 2), 1 - 0.08 * hard(t + 2));
  });
}

/** Something with a light of its own swims to where the way goes on under water, goes out by it, and comes back for the next one. */
export function diver(r: Room, pts: V3[]) {
  if (pts.length < 2) return;
  const line = new T.CatmullRomCurve3(pts),
    p = line.getPointAt(0),
    q = new T.Vector3(),
    body = new T.Mesh(new T.OctahedronGeometry(0.42).scale(0.45, 0.6, 1.7), new T.MeshBasicMaterial({ color: 0xffe2a8 })),
    big = halo(r, p, 0xffc070, 5.4, 1, 0.2),
    core = halo(r, p, 0xfff0d0, 1.6, 1, 0.1),
    lamp = r.m.lamp(0, 0, 0, 0xffc070, 11, 2.4);
  r.game.scene.add(body);
  r.off(() => {
    body.removeFromParent();
    body.geometry.dispose();
    body.material.dispose();
  });
  let t = 0;
  r.every((dt) => {
    t = (t + dt / 11) % 1;
    // It lingers at the door, and it is out while it goes back.
    const u = Math.min(1, t / 0.82),
      level = Math.min(1, t * 14) * Math.min(1, (1 - t) * 9);
    line.getPointAt(1 - (1 - u) ** 1.5, p);
    line.getPointAt(Math.min(1, 1 - (1 - u) ** 1.5 + 0.02), q);
    p.y += Math.sin(t * 40) * 0.16;
    q.y = p.y;
    body.position.copy(p);
    if (q.distanceToSquared(p) > 1e-5) body.lookAt(q);
    body.rotateY(Math.sin(t * 90) * 0.25);
    body.visible = level > 0.1;
    for (const h of [big, core]) h.move(p);
    big.level(level);
    core.level(level);
    lamp.at.copy(p);
    lamp.power = 2.4 * level;
  });
}

/** A draught through the last guest lifts the embroidered flowers from
 * the aisle in little flights. They settle at the hem of the bride. */
export function petals(r: Room) {
  const path = new T.CatmullRomCurve3([
    r.p(12, 0.09, 8), r.p(9, 1.8, 10.7), r.p(4.3, 1.1, 11.6),
    r.p(0.5, 2.8, 15.5), r.p(-1.5, 1.5, 20.8), r.p(-2.7, 1.36, 26.5),
  ]);
  const count = 21, geo = new T.OctahedronGeometry(1),
    mat = new T.MeshBasicMaterial({ color: 0xfff6dd }),
    flowers = new T.InstancedMesh(geo, mat, count),
    pose = new T.Object3D(), tint = new T.Color();
  geo.scale(0.14, 0.038, 0.235);
  for (let i = 0; i < count; i++) flowers.setColorAt(i, tint.set([0xffbb86, 0xff9279, 0xffedd0][i % 3]));
  flowers.frustumCulled = false;
  r.game.scene.add(flowers);
  r.off(() => {
    flowers.removeFromParent();
    flowers.dispose();
    mat.dispose();
    geo.dispose();
  });
  let time = 0;
  r.every((dt) => {
    time += dt * (calm ? 0.35 : 1);
    for (let i = 0; i < count; i++) {
      const t = (time / 4.8 + Math.floor(i / 7) / 3 + 0.018 * (i % 7)) % 1,
        a = time * 3 + 2.4 * i, lift = Math.min(1, 11 * t, 9 * (1 - t));
      path.getPoint(t, pose.position);
      pose.position.x += lift * Math.sin(a) * 0.58;
      pose.position.y += lift * (Math.cos(a * 0.69) * 0.42 + Math.sin(i * 23) * 0.25);
      pose.position.z += lift * Math.cos(a) * 0.56;
      pose.scale.setScalar(lift * (0.84 + 0.19 * Math.sin(i)));
      pose.rotation.set(a, i + t * 14, a * 0.6);
      pose.updateMatrix();
      flowers.setMatrixAt(i, pose.matrix);
    }
    flowers.instanceMatrix.needsUpdate = true;
  });
}

/** The cloth has been drinking: drops come off the water one by one and go up the ravelled ends, quicker as they go. */
export function drips(r: Room, n: number, y0: number, y1: number, ends: [number, number][]) {
  const geo = new T.OctahedronGeometry(0.09),
    mat = new T.MeshBasicMaterial({ color: 0xcfeaf6 }),
    mesh = new T.InstancedMesh(geo, mat, n),
    o = r.p(0, 0, 0),
    m4 = new T.Matrix4();
  geo.scale(1, 2.2, 1);
  mesh.frustumCulled = false;
  r.game.scene.add(mesh);
  r.off(() => {
    mesh.removeFromParent();
    geo.dispose();
    mat.dispose();
    mesh.dispose();
  });
  let t = 0;
  r.every((dt) => {
    t += dt;
    for (let i = 0; i < n; i++) {
      const u = (t * (0.05 + (i % 5) * 0.006) + i * 0.618) % 1,
        [x, z] = ends[i % ends.length],
        a = i * 2.4,
        // It hangs on the water a while before it lets go.
        up = Math.max(0, u - 0.18) / 0.82,
        s = 0.5 + ((i * 7) % 5) * 0.2;
      m4.makeScale(s, s * (0.5 + up * 1.4), s).setPosition(o.x + x + Math.sin(a) * 1.5, o.y + y0 + (y1 - y0) * up * up, o.z + z + Math.cos(a) * 1.5);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
}
