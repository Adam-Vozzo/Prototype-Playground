import * as T from 'three';
import { Arm, drift, Rota, stand, turn, type MakeActing } from './acting';
import { ease, Foot, reach, Spring, toward } from './figure';

const LINES = 7,
  /** Seconds to write one line, and to go and fetch more ink. */
  LINE = 1.5,
  DIP = 2;

/** Quillon Tace: the lower hands keep the record and never stop; the upper pair polish, point and find his glasses. */
export const quillon: MakeActing = (fig) => {
  const { node, bones: b } = fig;
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const high = {
    L: new Arm(node, b.arm1L, b.fore1L, b.hand1L, 0.42, 0.46, V(-0.03, -0.1, 0), V(0.9, -0.5, -0.3), -Math.PI / 2),
    R: new Arm(node, b.arm1R, b.fore1R, b.hand1R, 0.42, 0.46, V(0.03, -0.1, 0), V(-0.9, -0.5, -0.3), Math.PI / 2),
  };
  const low = {
    L: new Arm(node, b.arm2L, b.fore2L, b.hand2L, 0.34, 0.4, V(-0.03, -0.1, 0), V(0.7, -0.7, -0.4), -Math.PI / 2),
    R: new Arm(node, b.arm2R, b.fore2R, b.hand2R, 0.34, 0.4, V(0.03, -0.11, 0), V(-0.9, -0.5, -0.3), Math.PI / 2),
  };
  const jobs = new Rota<'polish' | 'peer' | 'search'>([
    ['polish', 8],
    ['peer', 4.5],
    ['polish', 6],
    ['search', 5],
  ]);
  const feet = [new Foot(V(0.12, 0, 0.02), 0.5, 0.06, 0.5), new Foot(V(-0.12, 0, -0.02), 0.5, 0.06, 0.5)],
    calm = V(0, 0, 0);
  const slips = new Spring(46, 3),
    feel = [new Spring(90, 4), new Spring(110, 4)],
    flinch = new Spring(60, 9);
  const at = V(0, 0, 0),
    up = V(0, 1, 0),
    to = V(0, 0, 0),
    lens = V(0, 0, 0),
    book = V(0, 0, 0),
    tip = V(0, 0, 0),
    pen = V(0, 0, 0),
    sky = V(0, 1, 0),
    front = V(0, 0, 1),
    fingers = V(0, 0, 0),
    thumb = V(0, 0, 0),
    q = new T.Quaternion();
  let line = 0,
    along = 0,
    dip = 0,
    headYaw = 0,
    headTilt = 0;

  return {
    face: b.head,
    at: V(0, 0.02, 0.1),
    half: 0.3,
    update(m) {
      const { dt, time: t } = m;
      jobs.step(dt * (1 - m.talk), 2.6);
      if (m.struck) {
        flinch.v += 5;
        slips.v += 7;
        feel[0].v += 14;
        feel[1].v += 11;
      }
      if (m.blow) slips.v += 2;
      const back = flinch.step(dt, m.cross > 0.5 ? 0.5 : 0),
        flutter = slips.step(dt);

      // Weight goes from one stick to the other like somebody waiting for a kettle.
      const sway = drift(t * 0.9) * 0.022,
        bow = 0.05 + 0.16 * m.talk + 0.1 * m.near - 0.3 * back + 0.05 * m.dread;
      b.hips.position.x += sway;
      b.hips.position.y -= 0.02 + 0.012 * Math.abs(drift(t * 0.9)) + 0.05 * m.dread;
      turn(b.hips, bow * 0.3, 0.05 * drift(t, 3) + m.yaw * 0.1, -sway * 0.8);
      turn(b.waist, bow * 0.4, m.yaw * 0.1);
      turn(b.chest, bow * 0.5 + 0.01 * Math.sin(t * 1.4), m.yaw * 0.12, 0.05 * m.as('shrug') * Math.sin(t * 2));
      turn(b.skirt, -bow * 0.3 + flutter * 0.05, 0.03 * Math.sin(t * 1.1) + 0.1 * flutter, sway * 0.6 + 0.02 * Math.sin(t * 0.8));
      b.skirt.scale.set(1 + 0.1 * Math.abs(flutter), 1, 1 + 0.1 * Math.abs(flutter));
      for (const [i, side] of (['L', 'R'] as const).entries()) {
        feet[i].step(dt, node, calm, feet[1 - i].t >= 1);
        feet[i].local(node, at).setY(at.y + 0.056);
        const f = reach(node, b['thigh' + side], b['shin' + side], 0.54, 0.54, at, front, 1);
        b['foot' + side].quaternion.copy(f).invert();
      }

      /* the record */
      up.set(0.02 * Math.sin(t * 0.7), 0.95, -0.24).normalize();
      book.set(0.05 + sway, 1.4 - 0.04 * back - 0.1 * m.talk + 0.006 * Math.sin(t * 1.4), 0.45 - 0.12 * back);
      stand(b.ledger, node, book, up, front);
      q.copy(b.ledger.quaternion);
      fingers.set(-0.12, 0.12, 1);
      thumb.set(1, 0, 0);
      low.L.put(at.copy(book).add(to.set(0.1, -0.065, -0.12)), fingers, thumb);
      // He writes when you speak, when you stop, and when you leave. The pause at the Toll is for the count.
      const speed = 1 + 0.8 * m.talk - 0.85 * m.dread * (0.5 + 0.5 * Math.sin(t * 1.3));
      if (dip > 0) dip -= dt;
      else {
        along += (dt / LINE) * speed;
        if (along >= 1) {
          along = 0;
          if (++line >= LINES) {
            line = 0;
            dip = DIP;
          }
        }
      }
      const word = Math.sin(along * 60) * 0.006,
        lift = along < 0.06 ? 0.03 : Math.sin(along * 19) > 0.93 ? 0.012 : 0;
      tip.set(-0.035 - 0.17 * along, 0.036 + lift, 0.11 - line * 0.03 + word).applyQuaternion(q).add(book);
      const fetch = dip > 0 ? Math.sin(ease(dip / DIP) * Math.PI) : 0;
      tip.lerp(at.set(0.26 + sway, 1.22 + 0.16 * (1 - fetch), 0.08), fetch);
      pen.set(-0.42 + 0.06 * Math.sin(along * 60), 0.86, 0.26).normalize();
      stand(b.pen, node, tip, pen, front);
      low.R.grip(at.copy(tip).addScaledVector(pen, 0.06), pen);

      /* the glasses */
      const peer = jobs.of('peer') * (1 - m.talk),
        hunt = jobs.of('search') * (1 - m.talk),
        rub = jobs.of('polish') * (1 - m.talk);
      lens.set(-0.05, 1.84, 0.44).lerp(to.set(-0.07, 2.42, 0.62), peer).lerp(to.set(-0.34, 1.66, 0.42), Math.max(m.talk, hunt * 0.9));
      lens.y += 0.05 * back;
      up.set(0.08 * Math.sin(t * 0.6) - 0.3 * m.talk, 1, -0.1 - 0.25 * rub).normalize();
      stand(b.lens, node, lens, up, front);
      high.R.grip(at.copy(lens).add(to.set(-0.13, 0, 0)), up);

      const round = t * 5.5;
      at.copy(lens).add(to.set(0.075 + 0.028 * Math.cos(round), 0.028 * Math.sin(round), 0.03));
      // Off the glass, the left hand talks, or pats about for the pair he is wearing.
      const lost = 0.5 + 0.5 * Math.sin(t * 1.9),
        wag = m.saying * Math.sin(t * 4.4);
      to.set(0.36, 1.72 + 0.03 * wag, 0.42 + 0.2 * m.talk)
        .lerp(fingers.set(0.16 + 0.1 * lost, 2.34 + 0.2 * lost, 0.34 - 0.12 * lost), hunt)
        .lerp(fingers.set(0.44, 2.1 + 0.05 * wag, 0.76), Math.max(m.as('point'), 0.45 * m.talk * (0.5 + 0.5 * Math.sin(t * 0.8))))
        .lerp(fingers.set(0.17, 2.36, 0.46), m.as('think'))
        .lerp(fingers.set(0.66, 1.84, 0.6), m.as('shrug'))
        .lerp(fingers.set(0.28, 1.68, 0.86), m.as('offer'))
        .lerp(fingers.set(0.12, 1.95, 0.4), Math.max(0, back));
      at.lerp(to, 1 - rub);
      stand(b.rag, node, at, sky, front);
      fingers
        .set(-0.9, 0.3, 0.2)
        .lerp(thumb.set(-0.2, 1, 0.1), Math.max(m.as('point'), m.as('think'), hunt * 0.8, m.as('shrug') * 0.6) * (1 - rub))
        .lerp(thumb.set(-0.1, 0.1, 1), m.as('offer'));
      thumb.set(0.1, 1, 0.1).lerp(to.set(0.7, 0.2, -0.7), 1 - rub);
      high.L.put(at.addScaledVector(fingers.normalize(), -0.1), fingers, thumb);

      /* the head, which is mostly for looking down */
      const read = (1 - m.near) * (1 - peer),
        glance = m.talk * (Math.sin(t * 0.53) > 0.72 ? 1 : 0);
      const yaw = Math.max(-1.1, Math.min(1.1, m.yaw)) * (1 - glance) - 0.12 * read + 0.35 * hunt * Math.sin(t * 1.3),
        tilt = m.tilt * (1 - glance) + (0.42 + 0.04 * Math.sin(along * 12)) * Math.max(read * (1 - hunt), glance) - 0.3 * peer - 0.35 * m.dread * (1 - m.talk);
      const bob = m.saying * (0.035 * Math.sin(t * 6.1) + 0.02 * Math.sin(t * 13));
      headYaw += (yaw - headYaw) * toward(dt, 5);
      headTilt += (tilt - headTilt) * toward(dt, 5);
      turn(b.neck, headTilt * 0.35 - 0.3 * back - bow * 0.5, headYaw * 0.4);
      turn(
        b.head,
        headTilt * 0.65 + bob - 0.1 * back - 0.08 + 0.14 * m.as('nod') * Math.sin(t * 6),
        headYaw * 0.6 + 0.14 * m.as('shake') * Math.sin(t * 6.5),
        0.05 * drift(t, 6) + 0.2 * m.as('think') + 0.16 * peer - 0.14 * m.near * Math.sin(t * 0.4),
      );
      turn(b.jaw, 0.05 + m.saying * (0.16 + 0.14 * Math.sin(t * 19)) + 0.1 * Math.max(0, Math.sin(t * 2.2)) * read);
      const lids = -0.42 - 0.4 * m.cross + 0.3 * read + 0.3 * m.as('sad') + 1.3 * m.shut;
      turn(b.lidL, lids);
      turn(b.lidR, lids + 0.3 * peer);
      // One feeler is always listening to you. The other is broken and has its own views.
      const ear = -0.18 * m.near * Math.sign(m.yaw || 1);
      turn(b.feelL, -0.3 * m.cross - 0.25 * m.dread * Math.sin(t * 9) + feel[0].step(dt) * 0.06 + 0.06 * drift(t * 2, 1), 0, ear + 0.05 * drift(t * 1.7, 2) - 0.2 * m.cross);
      turn(b.feelR, 0.1 * drift(t * 1.6, 4) + feel[1].step(dt) * 0.07, 0, 0.12 * drift(t * 2.3, 5) + 0.3 * m.cross);
    },
  };
};
