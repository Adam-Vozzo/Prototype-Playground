/**
 * Mr Snell, the Finisher. He has taken off his hat, his coat and his gloves. He is fair, and exact, and sorry, and he opens.
 *
 * Arena: nothing but the edge of the cloth. The floor is one row wide, 5 m, and he brings the rest of it with him.
 *   'snell'  where he waits, turned to face the way the hero comes. Give it 12 m of row, 5 m wide, in front of it and 3 m behind
 * Behind him the row gets longer as they fight: two more lengths of 12 m each, straight back from the mark, are woven by the fight itself
 * and need nothing under them. Leave 32 m of air there. Whoever steps off the side is put back; that is the room's floor to say.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { Skin } from '../look/materials';
import url from '../models/Snell.glb?url';
import { turn, type Moment } from '../people/acting';
import { loadFigure } from '../people/figure';
import { snell as acting } from '../people/snell';
import { away, piece } from './bits';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';

const WIDE = 5,
  LONG = 12;
const row = { tex: 'fell', tint: 0xe9e0cc, cell: 4, solid: 'cloth' } as const satisfies Coat,
  selvedge = { tex: 'twist', tint: 0xe9b44c, cell: 99, solid: false } as const satisfies Coat;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);

/** Him, without the hat, the coat and the gloves, and how far each part of him is opened. */
async function him(ring: Ring) {
  const { game } = ring,
    skin = new Skin();
  skin.uniforms.uLift.value = 1.25;
  const fig = await loadFigure(url, skin, true),
    act = acting(fig, 'bare'),
    b = fig.bones,
    acts: Record<string, number> = {},
    m: Moment = { dt: 0, time: 0, game, yaw: 0, tilt: 0, near: 1, talk: 0, saying: 0, as: (k) => acts[k] ?? 0, cross: 0, struck: false, shut: 0 },
    now = { pitch: 0, split: 0, drop: 0, kick: 0, bill: 0, arms: 0, neck: 0, turn: 0 },
    at0 = new T.Vector3();
  type Pose = typeof now;
  game.scene.add(fig.node);
  return {
    fig,
    skin,
    acts,
    /** pitch: all of him, from the ankles. split: legs open fore and aft. drop: hips down. kick: one leg straight out. bill: how far that opens. */
    step(dt: number, at: V3, yaw: number, want: Partial<Pose>, quick: number, struck = false) {
      const d = damp(quick, dt);
      for (const k of Object.keys(now) as (keyof Pose)[]) now[k] += ((want[k] ?? 0) - now[k]) * d;
      fig.reset();
      Object.assign(m, { dt, time: m.time + dt, struck });
      fig.node.position.copy(at);
      fig.node.rotation.set(now.pitch, yaw, 0, 'YXZ');
      fig.node.updateMatrixWorld(true);
      act.update(m);
      b.hips.position.y -= now.drop;
      turn(b.thighL, -now.split - now.kick);
      turn(b.thighR, now.split);
      turn(b.shinR, now.split * 0.25);
      turn(b.billT, -now.bill * 0.55);
      turn(b.billB, now.bill * 0.55);
      turn(b.chest, 0, now.turn * 0.4);
      turn(b.neck, now.neck);
      turn(b.armL, -now.arms, 0, now.arms * 0.6);
      turn(b.armR, -now.arms, 0, -now.arms * 0.6);
      skin.light(game.light, at0.copy(at).setY(at.y + 1.4), dt);
      fig.node.updateMatrixWorld(true);
    },
    dispose() {
      fig.node.removeFromParent();
      fig.dispose();
      skin.dispose();
    },
  };
}

async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    { m } = ring,
    home = middle(ring, 'snell'),
    he = await him(ring),
    fwd = new T.Vector3(Math.sin(home.yaw), 0, Math.cos(home.yaw)),
    left = new T.Vector3(Math.cos(home.yaw), 0, -Math.sin(home.yaw)),
    /** What is woven behind him while they fight. It comes in from the side, as a pick does, and is beaten up. */
    more = [0, 1].map((i) => {
      const part = m.part(() => {
        m.box(0, -0.35, 0, WIDE, 0.35, LONG, row);
        for (const s of [-1, 1]) m.bar([s * (WIDE / 2), -0.05, -LONG / 2], [s * (WIDE / 2), -0.05, LONG / 2], 0.09, selvedge, 6);
      }, true);
      m.place(part, 0, 0, 0);
      part.node.rotation.set(0, home.yaw, 0);
      return { part, at: home.at.clone().addScaledVector(fwd, -(3 + LONG * (i + 0.5))), k: 0 };
    }),
    tape = piece(m, () => m.box(0, 0, 0.5, 0.16, 0.02, 1, { tex: 'plain', tint: 0xe8d9a0, cell: 99, solid: false })),
    mid = new T.Object3D(),
    pos = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3(),
    way = new T.Vector3();
  let time = 0,
    lunge = 0,
    high = 0,
    heat = 0,
    back = 0,
    flip = 1,
    spin = 0,
    hurt = false,
    from = 0;
  game.scene.add(mid);
  for (const q of more) q.part.skin.uniforms.uThin.value = 0;
  /** Along the row, and across it, from the mark. */
  const along = (p: V3) => (p.x - home.at.x) * fwd.x + (p.z - home.at.z) * fwd.z,
    across = (p: V3) => (p.x - home.at.x) * left.x + (p.z - home.at.z) * left.z,
    place = (o: V3, on: number, side: number) => o.copy(home.at).addScaledVector(fwd, on).addScaledVector(left, side),
    end = () => -1.6 - LONG * (more[1].k >= 1 ? 2 : more[0].k >= 1 ? 1 : 0);
  const core = f.part({
    name: 'him',
    on: mid,
    radius: 0.6,
    height: 2.6,
    lock: true,
    wall: 0.55,
    pogo: true,
    shade: 0.75,
    struck: (hit) => void (hit.kind !== 'pin' && ((hurt = true), f.open && f.rand() < 0.35 && f.voice?.says('struck'))),
  });
  core.skin = he.skin;
  core.focus = (o) => o.copy(pos).setY(f.floor + 1.9);
  // For the scene when it is over. He has a stool with him.
  let sits = false, grace = 0;
  Object.assign(core, { play: (act: string) => void (act === 'sit' && (sits = true)) });

  return {
    core,
    waitsForHero(dt) {
      // Let the ordinary rescue put her back on the last safe stitch.
      // The curtain takes another .35 s to clear after the midpoint.
      if (f.hero.pos.y < game.area.floor || (grace > 0 && game.ui.busy)) grace = 1.35;
      else grace = Math.max(0, grace - dt);
      if (grace > 0) tape.node.visible = false;
      return grace > 0;
    },
    roam(dt) {
      const p = f.hero.pos,
        to = Math.atan2(p.x - f.at.x, p.z - f.at.z),
        d = f.apart,
        go = d > 4.4 ? 2.5 : d < 2.4 ? -2 : 0;
      f.yaw += clamp(turnTo(f.yaw, to), -4 * dt, 4 * dt);
      const on = clamp(along(f.at) + (along(p) > along(f.at) ? go : -go) * dt, end(), 9),
        side = across(f.at) + (clamp(across(p), -1.2, 1.2) - across(f.at)) * damp(0.9, dt);
      place(f.at, on, side);
    },
    warns(id) {
      from = along(f.at);
      flip = f.rand() < 0.5 ? 1 : -1;
      if (id === 'clean') f.voice?.says('open');
      else if (id === 'needle' && f.rand() < 0.4) f.voice?.says('cut');
    },
    lands(id) {
      if (id === 'needle') {
        f.at.set(f.aim.x, f.at.y, f.aim.z);
        f.shake(0.35, f.aim);
        game.fx.burst('lint', f.aim, { count: 16, speed: 5 });
      } else if (id === 'nod' || id === 'nod2' || id === 'nod3') {
        game.sound.play('clink', f.at, { pitch: 1.3 });
        f.shake(0.2);
      } else game.sound.play('shears.snip', f.at);
    },
    spent(id) {
      if (lunge > 0.05 && (id === 'stride' || id === 'point' || id === 'clean')) {
        f.at.x += Math.sin(f.way) * lunge;
        f.at.z += Math.cos(f.way) * lunge;
        lunge = 0;
        place(f.at, clamp(along(f.at), end(), 10.4), clamp(across(f.at), -1.9, 1.9));
      }
    },
    turns(phase) {
      from = along(f.at);
      back = -3 - LONG * phase + 6;
      f.voice?.says(phase === 1 ? 'half' : 'low');
      more[phase - 1].k = 0.001;
      game.sound.play('reed.swish', more[phase - 1].at);
    },
    update(dt) {
      time += dt;
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        spent = stage === 'spent',
        busy = warn || blow,
        p = ease(clamp(k * 1.35)),
        dead = /ends|over|settles/.test(stage),
        want: Parameters<typeof he.step>[3] = {};
      let quick = 9,
        out = 0,
        up = 0,
        yaw = f.yaw;
      if (busy) f.yaw += turnTo(f.yaw, f.way) * damp(9, dt);
      for (const q of more) {
        if (q.k > 0 && q.k < 1) {
          const k0 = q.k;
          q.k = Math.min(1, q.k + dt / 1.1);
          if (k0 < 0.72 && q.k >= 0.72) f.shake(0.5), game.fx.burst('lint', v.copy(q.at).setY(f.floor + 0.4), { count: 20, speed: 5 });
        }
        const j = ease(clamp(q.k / 0.7));
        q.part.node.visible = q.k > 0;
        q.part.node.position.copy(q.at).addScaledVector(left, q.k > 0 ? 34 * (1 - j) : 0).y = f.floor - (q.k > 0 ? 0 : 60);
      }
      he.acts.open = 0;
      he.acts.bow = 0;
      he.acts.sit = sits ? 1 : 0;
      he.acts.stand = sits ? 0 : 1;

      if (/^nod/.test(id) && (busy || spent)) {
        // From the ankles, all in one piece. It is a bow, and then it is a pair of scissors.
        if (warn) Object.assign(want, { pitch: -0.32 * p, bill: 0.9 * p, arms: 0.7 * p });
        else if (blow) [quick, want.pitch, want.bill, want.arms, out] = [40, 1.18, 0, 1, 0.9];
        else if (k < 0.72) Object.assign(want, { pitch: 1.22, arms: 0.9 }), (out = 0.9);
      } else if (id === 'stride' && (busy || spent)) {
        if (warn) Object.assign(want, { drop: 0.34 * p, split: 0.3 * p, pitch: 0.12 * p, arms: 0.4 * p });
        else if (blow) [quick, want.split, want.drop, want.arms, out] = [30, 1.18, 0.82, 1.1, 7.5 * k];
        else if (k < 0.7) Object.assign(want, { split: 1.18, drop: 0.82, arms: 0.8 });
      } else if ((id === 'round' || id === 'round2') && (busy || spent)) {
        // One leg, out straight, at the height of a hat, and all the way round.
        if (warn) Object.assign(want, { kick: 1.45 * p, arms: 0.7 * p, pitch: -0.12 * p }), (yaw = f.yaw + flip * 1.6 * p);
        else if (blow) [quick, want.kick, want.arms] = [30, 1.5, 1], (yaw = f.yaw + flip * mix(1.6, -4.7, k));
        else (yaw = f.yaw + flip * -4.7 * (1 - ease(clamp(k * 1.5)))), (want.kick = 0.3 * (1 - k));
      } else if (id === 'point' && (busy || spent)) {
        if (warn) Object.assign(want, { pitch: 0.5 * p, drop: 0.2 * p, neck: 0.4 * p }), (out = -0.9 * p);
        else if (blow) [quick, want.pitch, want.neck, out] = [40, 1.3, 0.3, mix(-0.9, 8, ease(k))], (up = 0.5);
        else if (k < 0.7) Object.assign(want, { pitch: 1.05, neck: 0.4 }), (up = 0);
      } else if (id === 'needle' && busy) {
        const j = clamp((t - (dur - 0.42)) / 0.42);
        if (warn && j <= 0) Object.assign(want, { drop: 0.5 * p, arms: 0.4 * p, neck: -0.3 * p });
        else {
          quick = 20;
          want.arms = 2.2;
          v.copy(f.aim).sub(f.at).setY(0);
          out = warn ? v.length() * ease(j) : 0;
          up = warn ? Math.sin(j * Math.PI) * 3.4 + 0.6 * (1 - j) : 0;
          if (warn) f.omen(f.aim, 1, j);
        }
      } else if (id === 'needle' && spent) {
        if (k < 0.72) Object.assign(want, { drop: 0.1, arms: 0.5 + 0.2 * Math.sin(time * 17), pitch: 0.05 * Math.sin(time * 15) });
      } else if (id === 'clean' && (busy || spent)) {
        // He opens. Nobody has seen it.
        if (warn) (he.acts.open = 1), Object.assign(want, { bill: 1.1 * p, arms: 1.2 * p, pitch: -0.1 * p });
        else if (blow) [quick, want.split, want.drop, want.arms, out] = [40, 1.35, 0.95, 1.4, 11 * ease(k)];
        else if (k < 0.75) Object.assign(want, { split: 1.35, drop: 0.95, arms: 0.6 });
      }
      if (stage === 'down') Object.assign(want, { drop: 0.5, pitch: 0.2, arms: 0.4 });
      if (stage === 'wakes') he.acts.bow = k < 0.6 ? 1 : 0;
      if (stage === 'turns') {
        // Steps back on to what there wasn't, without looking, and it is there.
        const j = ease(clamp((k - 0.3) / 0.6));
        place(f.at, mix(from, back, j), across(f.at) * (1 - j));
        up = Math.sin(clamp((k - 0.3) / 0.6) * Math.PI) * 1.6;
        f.yaw += turnTo(f.yaw, Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z)) * damp(5, dt);
      }
      if (dead) stage === 'ends' && k < 0.35 ? Object.assign(want, { drop: 0.5, pitch: 0.15 }) : (he.acts.bow = sits ? 0 : 1);

      const jump = id === 'needle' && warn;
      lunge = (blow && out) || jump ? out : lunge + (out - lunge) * damp(blow ? 34 : 10, dt);
      high += (up - high) * damp(jump || stage === 'turns' ? 40 : 16, dt);
      way.set(Math.sin(f.way), 0, Math.cos(f.way));
      if (jump) way.copy(f.aim).sub(f.at).setY(0).normalize();
      pos.copy(f.at).addScaledVector(way, lunge).y = f.floor + high;
      heat += ((id === 'clean' && busy ? 0.55 : 0) - heat) * damp(7, dt);
      he.skin.uniforms.uHeat.value = heat;
      spin = yaw;
      he.step(dt, pos, spin, want, quick, hurt);
      hurt = false;
      mid.position.copy(pos).y += 1.3;
      if (id === 'stride' || id === 'clean') mid.position.y -= he.fig.bones.hips ? 0.3 : 0;
      mid.updateMatrixWorld();

      // The tape goes out along where it is going to be, because he is exact.
      const show = warn && (id === 'point' || id === 'needle') && k < 0.92;
      tape.node.visible = show;
      if (show) {
        w.copy(f.at).setY(f.floor + 0.03);
        tape.node.position.copy(w);
        const to = id === 'needle' ? Math.max(1, f.aim.distanceTo(f.at)) : 9;
        tape.node.rotation.set(0, id === 'needle' ? Math.atan2(f.aim.x - f.at.x, f.aim.z - f.at.z) : f.way, 0);
        tape.node.scale.set(1, 1, Math.max(0.1, to * ease(clamp(k * 2.4))));
      }
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      lunge = high = heat = 0;
      sits = false;
      grace = 0;
      for (const q of more) q.k = 0;
    },
    dispose() {
      he.dispose();
      away(tape);
      for (const q of more) {
        q.part.node.removeFromParent();
        if (q.part.mover) game.solids.removeMover(q.part.mover);
      }
      mid.removeFromParent();
    },
  };
}

const nod = { active: 0.14, harm: 1 as const, danger: [{ kind: 'lane' as const, long: 3.6, wide: 1.5, high: 2 }], answers: ['beat' as const, 'away' as const, 'dash' as const], beat: 0.24, far: 3.8 },
  stride = { active: 0.32, harm: 1 as const, danger: [{ kind: 'lane' as const, long: 8.5, wide: 6, high: 0.8, grows: true }], answers: ['jump' as const], far: 8.4 },
  round = { active: 0.5, harm: 1 as const, danger: [{ kind: 'sweep' as const, long: 3.4, from: 90, to: -270, thick: 0.5, low: 0.95, high: 2.4 }], answers: ['duck' as const, 'away' as const], far: 3.6 },
  point = { active: 0.3, harm: 1 as const, danger: [{ kind: 'lane' as const, long: 10, wide: 0.9, high: 2.2 }], answers: ['away' as const, 'dash' as const], near: 3, far: 10 },
  needle = { active: 0.14, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 1.15, high: 2.4 }], answers: ['away' as const] };
const plan: BossPlan = {
  id: 'snell',
  name: 'Mr Snell',
  flag: '#finisher',
  wants: 'He would like to finish, cleanly, and to have it be nobody\'s fault.',
  owns: ['running', 'catch', 'unpick'],
  eager: ['nod', 'nod2', 'stride', 'round', 'point'],
  wakes: 2.8,
  turns: 2.4,
  ends: 3.2,
  palette: 'reed',
  phases: [
    {
      says: 'He is shut. He bows, and it is the bow that cuts.',
      hp: 170,
      rest: 0.9,
      moves: {
        nod: { ...nod, does: 'He bows to you from the ankles. Strike as it falls and he will thank you.', tell: 0.9, sure: 0.28, recover: 1.5 },
        point: { ...point, does: 'He lays the tape along the row, and goes down it point first.', tell: 1, sure: 0.35, recover: 1.7 },
        stride: { ...stride, does: 'He opens his legs, one stride, and takes it along the floor.', tell: 0.95, recover: 1.5 },
        needle: { ...needle, does: 'He goes up, shut, and comes down like a needle through the cloth.', tell: 1.15, sure: 0.42, recover: 1.6 },
      },
    },
    {
      says: 'He opens. He asks you to stand back, and means it.',
      hp: 180,
      rest: 0.7,
      moves: {
        round: { ...round, does: 'One leg out straight, all the way round, at the height of a hat.', tell: 0.95, recover: 1.4 },
        stride: { ...stride, does: 'As before, sooner.', tell: 0.8, recover: 1.3 },
        nod: { ...nod, does: 'He bows,', tell: 0.75, sure: 0.26, recover: 0.5, then: 'nod2' },
        nod2: { ...nod, does: 'and bows again.', tell: 0.65, sure: 0.26, recover: 1.5, only: 'then' },
        point: { ...point, does: 'As before, sooner.', tell: 0.85, sure: 0.32, recover: 1.5 },
      },
    },
    {
      says: 'You are both tired. He would like to do it once.',
      hp: 190,
      rest: 0.7,
      moves: {
        clean: { does: 'Opens as far as he goes, and shuts along the whole of the row.', tell: 1.6, active: 0.4, recover: 2.3, harm: 2, danger: [{ kind: 'lane', long: 13, wide: 6, high: 1, grows: true }], answers: ['jump'], far: 13, weight: 1.2 },
        needle: { ...needle, does: 'As before, sooner.', tell: 0.95, sure: 0.4, recover: 0.5, then: 'round2' },
        round2: { ...round, does: 'And round, from where he lands.', tell: 0.8, recover: 1.6, only: 'then' },
        nod: { ...nod, does: 'He bows.', tell: 0.65, sure: 0.25, recover: 1.3 },
        round: { ...round, does: 'As before, sooner.', tell: 0.8, recover: 1.3 },
        point: { ...point, does: 'As before, sooner.', tell: 0.75, sure: 0.3, recover: 1.4 },
      },
    },
  ],
  make,
  yard(m, mark) {
    m.box(0, -0.35, 13, WIDE, 0.35, 34, row);
    mark('snell', 0, 0, 7, 0);
  },
  /** Shut again, and still sitting there. */
  async after(r) {
    const he = await him(r),
      { at, yaw } = middle(r, 'snell');
    he.acts.sit = 1;
    r.off(() => he.dispose());
    return r.add({ ...(thing('scenery', new T.Group(), [], at.clone()) as Entity), name: 'snell', radius: 0.5, height: 2.8, update: (dt: number) => he.step(dt, at, yaw, {}, 8) });
  },
};
export default plan;
