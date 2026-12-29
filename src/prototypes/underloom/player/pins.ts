import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import type { Bar, Mover, RayHit } from '../game/solids';
import { thing } from '../game/registry';
import { SURFACES } from '../game/surfaces';
import { applyElement, chemistry } from '../sim/elements';
import { Skin, worldMaterial } from '../look/materials';
import type { Bars } from './bars';
import type { Combat } from './combat';
import type { Eyes } from './eyes';
import type { Tricks } from './tricks';
import { clamp, damp, flat, headingOf, UP, type Me } from './me';

/** The three long pins: thrown, they are spears; stuck, they are poles. */
export interface Pins {
  /** Aim and throw. Before moving. */
  input(dt: number): void;
  /** Bring one back. */
  recall(pin: Entity): void;
  /** Bring them all back. False if none were out. `sharp`: through whoever is in the way. */
  recallAll(sharp?: boolean): boolean;
  /** The pole a stuck pin makes, if it is one just now. */
  barOf(pin: Entity): Bar | null;
  /** Pin in the hand and the mark where it would land. After the hero is posed. */
  draw(): void;
  /** Stop aiming without throwing. */
  lower(): void;
  dispose(): void;
}
type State = 'fly' | 'stuck' | 'flesh' | 'loose' | 'back';
interface Pin extends Entity {
  state: State;
  castFrom: V3;
  bar: Bar | null;
  /** It cuts on the way home. */
  sharp?: boolean;
  recall(): void;
}

const LONG = 1.5; // the whole pin
const GLINT = new T.Color(0xc5faff);
const heads = [0x4f9c9a, 0xb7577a, 0xe6dcc0, 0x6f8f4a, 0x7a6bb0, 0x3f6fa0];

/** Point at the origin, head at +Z. Cut from few faces; brass, a saffron whipping of thread and a glass bead. */
function pinShape(head: number): T.BufferGeometry {
  const pos: number[] = [],
    col: number[] = [];
  const c = new T.Color();
  const turn = (rows: [z: number, r: number, color: number][], n: number) => {
    for (let k = 1; k < rows.length; k++)
      for (let i = 0; i < n; i++) {
        const [z0, r0] = rows[k - 1],
          [z1, r1, hue] = rows[k];
        const at = (r: number, j: number, z: number) => [r * Math.cos((j / n) * Math.PI * 2), r * Math.sin((j / n) * Math.PI * 2), z];
        const a = at(r0, i, z0),
          b = at(r0, i + 1, z0),
          d = at(r1, i + 1, z1),
          e = at(r1, i, z1);
        pos.push(...a, ...b, ...d, ...a, ...d, ...e);
        // Light painted in: one bright flank, one dark.
        c.setHex(hue).multiplyScalar(0.72 + 0.4 * Math.max(0, Math.sin(((i + 0.5) / n) * Math.PI * 2)));
        for (let q = 0; q < 6; q++) col.push(c.r, c.g, c.b);
      }
  };
  const brass = 0xc99a52,
    dull = 0x8a6636,
    thread = 0xe9a83c;
  turn([[0, 0, brass], [0.16, 0.017, 0xe8d5a0], [0.7, 0.022, brass], [1.18, 0.024, dull], [1.2, 0.034, thread], [1.3, 0.034, thread], [1.32, 0.022, dull], [1.38, 0.022, brass]], 5);
  turn([[1.36, 0, head], [1.38, 0.05, head], [1.44, 0.072, head], [1.5, 0.05, head], [1.53, 0, 0xffffff]], 6);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}
const Z = new T.Vector3(0, 0, 1);

export function makePins(
  me: Me,
  parts: { eyes(): Eyes; bars(): Bars; combat(): Combat; tricks(): Tricks },
): Pins {
  const { p, g } = me;
  const out: Pin[] = [];
  const shapes = heads.map(pinShape);
  const inHand = new Skin(),
    handMesh = new T.Mesh(shapes[0], inHand.material(null));
  handMesh.visible = false;
  g.scene.add(handMesh);
  // The pole it would make. The reticle on screen marks the spot itself.
  const boneMat = worldMaterial(null, { double: true });
  const tinted = (geo: T.BufferGeometry, hex: number) => {
    const c = new T.Color(hex),
      n = geo.getAttribute('position').count;
    geo.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    return geo;
  };
  const ghost = new T.Mesh(tinted(new T.CylinderGeometry(0.012, 0.012, 1, 4).translate(0, 0.5, 0).rotateX(Math.PI / 2), 0xf2e8cc), boneMat);
  ghost.visible = false;
  g.scene.add(ghost);

  let count = 0,
    held = 0,
    wait = 0,
    thrown = false,
    called = false; // one is on its way because the hand went up empty
  const mark = { on: false, at: new T.Vector3(), out: new T.Vector3(), long: 0 };
  const from = new T.Vector3(),
    q = new T.Vector3(),
    q2 = new T.Vector3(),
    v = new T.Vector3();

  /** The way a pole stands out of a surface: mostly square to it, leaning a little toward where it came from. */
  function lean(n: V3, back: V3, to: V3): V3 {
    to.copy(n);
    if (Math.abs(n.y) < 0.6) to.setY(0).normalize();
    to.multiplyScalar(2.6).add(back).normalize();
    if (Math.abs(n.y) < 0.6) to.setY(clamp(to.y, 0, 0.1)).normalize();
    return to;
  }

  function shoulder(to: V3): V3 {
    me.hero.hand.getWorldPosition(to);
    q.copy(p.pos).addScaledVector(UP, Math.min(1.05, p.height * 0.85));
    // Arms can reach through walls; pins shouldn't start there.
    return to.distanceTo(q) > 1.4 || !g.solids.sight(q, to) ? to.copy(q) : to;
  }

  /* ---------- one pin ---------- */

  function make(start: V3, vel: V3): Pin {
    const skin = new Skin();
    const mesh = new T.Mesh(shapes[count++ % shapes.length], skin.material(null));
    const back = new T.Vector3().copy(vel).normalize().negate();
    let age = 0,
      still = 0,
      speed = 24,
      mover: Mover | null = null,
      host: Entity | null = null,
      warm = 0;
    const cut = new Set<Entity>();
    const la = new T.Vector3(),
      lb = new T.Vector3(),
      tip = new T.Vector3().copy(start),
      head = new T.Vector3();
    const e: Pin = {
      ...thing('pin', mesh, ['pin'], start),
      radius: 0.12,
      height: 0.12,
      state: 'fly',
      castFrom: start.clone(),
      bar: null,
      skin,
      mass: 2,
      vel: vel.clone(),
      matter: { wet: 0, heat: 0, charge: 0, snared: 0 },
      traits: { conductive: true },
      interact: {
        label: 'Take back the pin',
        radius: 1.7,
        ready: () => e.state !== 'fly' && e.state !== 'back' && !e.carriedBy,
        use: () => e.recall(),
      },
      scan: () => ({
        id: 'pin',
        title: 'Long Pin',
        sort: 'YOUR OWN',
        tone: 'use',
        text: 'Brass, with a bead of glass at the end so it can be found again. It was made to hold a hem in place. You have asked it to hold you.',
        facts: [e.bar ? 'Bears your weight' : 'Lying loose', 'Carries a spark'],
      }),
      focus: (o) => o.copy(head),
      recall() {
        if (e.state === 'back') return;
        letGo();
        // Out of a thief's claws, if it was in them.
        e.carriedBy = null;
        e.state = 'back';
        speed = 14;
        age = 0;
        g.sound.play('pin-recall', tip);
        g.bus.emit('pin', { at: tip.clone(), kind: 'recall' });
      },
      update,
      dispose() {
        letGo();
        skin.dispose();
        const i = out.indexOf(e);
        if (i >= 0) out.splice(i, 1);
      },
    };
    function letGo() {
      if (e.bar) g.solids.bars.delete(e.bar);
      e.bar = null;
      e.carry = false;
      host = null;
      mover = null;
      e.tags.delete('anchor');
    }
    /** Lying about, for anyone to pick up. */
    function loosen() {
      letGo();
      e.state = 'loose';
      e.carry = true;
      still = 0;
    }
    function pose() {
      mesh.position.copy(tip);
      mesh.quaternion.setFromUnitVectors(Z, back);
      head.copy(tip).addScaledVector(back, LONG - 0.1);
    }
    function charge(to: Entity) {
      if (me.notion('eyelet')) applyElement(to, 'charge', Math.min(1, 0.6 + 0.2 * me.notion('eyelet')), g, p);
    }

    function stick(h: RayHit) {
      const dir = lean(h.normal, back, new T.Vector3());
      // Room to stand out in?
      const free = g.solids.ray(q.copy(h.point).addScaledVector(h.normal, 0.03), dir, me.t.pin.out + 0.05);
      const long = free ? free.distance - 0.05 : me.t.pin.out;
      if (long < 0.45) return clatter(h.normal, h.point);
      e.state = 'stuck';
      e.carry = true; // for thieves: the hero calls pins back instead
      back.copy(dir);
      const a = h.point.clone(),
        b = a.clone().addScaledVector(dir, long);
      e.bar = { a, b, kind: 'pin', owner: e, load: 0 };
      g.solids.bars.add(e.bar);
      parts.bars().kick(e.bar, 1.6);
      e.tags.add('anchor');
      mover = h.mover;
      if (mover) {
        la.copy(a).applyMatrix4(mover.inverse);
        lb.copy(b).applyMatrix4(mover.inverse);
      }
      tip.copy(a).addScaledVector(dir, long - LONG);
      rest();
      g.sound.play('pin-stick', a);
      g.bus.emit('pin', { at: a.clone(), kind: 'stick' });
      g.fx.burst('pinhit', a, { dir: h.normal, count: 7 });
      me.noise(SURFACES[h.surface].soft ? 5 : 8, 'pin');
      charge(e);
    }
    /** Stuck: lie along the bar, bent by whatever stands on it. */
    function rest() {
      const b = e.bar!;
      if (mover) {
        b.a.copy(la).applyMatrix4(mover.matrix);
        b.b.copy(lb).applyMatrix4(mover.matrix);
      }
      const long = b.a.distanceTo(b.b);
      back.copy(b.b).sub(b.a);
      back.y -= b.load;
      back.normalize();
      tip.copy(b.a).addScaledVector(back, long - LONG);
      e.pos.copy(b.a).addScaledVector(back, long * 0.6);
      e.vel.set(0, 0, 0);
    }
    function clatter(n: V3, at: V3) {
      loosen();
      tip.copy(at).addScaledVector(n, 0.05);
      const into = e.vel.dot(n);
      e.vel.addScaledVector(n, -1.35 * into).multiplyScalar(0.22);
      e.vel.y = Math.max(e.vel.y, 2.5);
      g.sound.play('clink', at, { pitch: 1.3 });
      g.fx.burst('clink', at, { dir: n, count: 8, speed: 4 });
      g.bus.emit('pin', { at: at.clone(), kind: 'clink' });
      me.noise(10, 'clink');
    }

    function fly(dt: number) {
      e.vel.y -= me.t.pin.drop * dt;
      const step = e.vel.length() * dt;
      v.copy(e.vel).normalize();
      back.copy(v).negate();
      const wall = g.solids.ray(tip, v, step + 0.05);
      const far = wall ? wall.distance : step;
      // Bodies along the way, nearest first.
      let meat: Entity | null = null,
        when = far + 0.01;
      for (const o of g.things.near(q.copy(tip).addScaledVector(v, far / 2), far / 2 + 0.3)) {
        if (o === p || o.gone || !o.hit || o.tags.has('pin') || o === p.carrying) continue;
        const k = clamp(q.set(o.pos.x, 0, o.pos.z).sub(q2.copy(tip).setY(0)).dot(q2.copy(v).setY(0)) / (v.x * v.x + v.z * v.z || 1), 0, far);
        q.copy(tip).addScaledVector(v, k);
        if (Math.hypot(q.x - o.pos.x, q.z - o.pos.z) > o.radius + 0.09 || q.y < o.pos.y - 0.1 || q.y > o.pos.y + o.height + 0.1) continue;
        const enter = Math.max(0, k - o.radius);
        if (enter < when) {
          when = enter;
          meat = o;
        }
      }
      if (meat) {
        const at = tip.clone().addScaledVector(v, when);
        const r = parts.combat().strike(meat, 'pin', me.t.pin.damage * parts.tricks().worth(meat, 'pin', 1), v, me.t.combat.knock * 0.6, at, 1);
        if (r !== 'none') {
          charge(meat);
          if (r === 'hurt' && (meat.tags.has('creature') || meat.traits?.soft)) {
            e.state = 'flesh';
            host = meat;
            tip.copy(at).addScaledVector(v, 0.22);
            host.node.updateWorldMatrix(true, false);
            la.copy(tip);
            lb.copy(tip).add(back);
            host.node.worldToLocal(la);
            host.node.worldToLocal(lb);
            g.sound.play('pin-stick', at, { pitch: 0.8 });
            g.bus.emit('pin', { at, kind: 'flesh' });
          } else clatter(back, at);
          return;
        }
      }
      if (wall) {
        tip.copy(wall.point);
        if (SURFACES[wall.surface].soft) stick(wall);
        else clatter(wall.normal, wall.point);
        return;
      }
      tip.addScaledVector(v, step);
      e.pos.copy(tip);
      if (age > 2.6) e.recall();
    }
    function update(dt: number) {
      age += dt;
      if (e.carriedBy) {
        // A thief has it by the point, and the head trails. They move it.
        if (e.state !== 'loose') loosen();
        still = 0;
        back.set(-Math.sin(e.carriedBy.yaw) * 0.6, -0.8, -Math.cos(e.carriedBy.yaw) * 0.6).normalize();
        tip.copy(e.pos);
        light(dt);
        pose();
        return;
      }
      if (e.state === 'fly') fly(dt);
      else if (e.state === 'stuck') rest();
      else if (e.state === 'flesh') {
        if (!host || host.gone || (host.hp !== undefined && host.hp <= 0 && age > 1.5)) {
          loosen();
          e.vel.set(0, 2, 0);
        } else {
          host.node.updateWorldMatrix(true, false);
          tip.copy(la).applyMatrix4(host.node.matrixWorld);
          back.copy(lb).applyMatrix4(host.node.matrixWorld).sub(tip).normalize();
          e.pos.copy(tip).addScaledVector(back, LONG * 0.6);
        }
      } else if (e.state === 'loose') tumble(dt);
      else if (home(dt)) return;
      if (tip.y < g.area.floor) e.recall();
      light(dt);
      pose();
      if (me.notion('eyelet') && e.state === 'stuck' && (warm -= dt) < 0) {
        warm = 1.2;
        charge(e);
      }
    }
    function tumble(dt: number) {
      // Something has knocked it off its rest.
      if (still >= 0.4 && e.vel.lengthSq() > 1) still = 0;
      if (still < 0.4) {
        e.vel.y -= 30 * dt;
        const step = e.vel.length() * dt;
        if (step > 1e-5) {
          v.copy(e.vel).normalize();
          const h = g.solids.ray(tip, v, step + 0.04);
          if (h) {
            tip.copy(h.point).addScaledVector(h.normal, 0.04);
            const into = e.vel.dot(h.normal);
            e.vel.addScaledVector(h.normal, -1.35 * into).multiplyScalar(0.5);
            if (h.normal.y > 0.6 && Math.abs(into) < 2) still += 0.2;
          } else tip.addScaledVector(v, step);
        }
        // Tip over until it lies flat.
        back.applyAxisAngle(UP, dt * 5 * (1 - still * 2));
        back.y += (0.03 - back.y) * damp(7, dt);
        if (flat(back) < 0.1) back.x += 0.2;
        back.normalize();
        if (still >= 0.4) e.vel.set(0, 0, 0);
      }
      e.pos.copy(tip).addScaledVector(back, LONG * 0.5);
      if (age > 0.5 && p.move !== 'dead' && q.copy(p.pos).setY(p.pos.y + 0.4).distanceTo(e.pos) < 1.25) e.recall();
    }
    /** Flying home. True once it is in the hand. */
    function home(dt: number): boolean {
      shoulder(q2);
      speed += 70 * dt;
      q.copy(q2).sub(tip);
      const far = q.length();
      if (far < speed * dt + 0.5) {
        p.pins = Math.min(p.pinsMax, p.pins + 1);
        g.sound.play('grab', q2, { pitch: 1.4 });
        e.gone = true;
        return true;
      }
      if (e.sharp || me.notion('cushion'))
        for (const o of g.things.near(tip, 0.35 + speed * dt)) {
          if (cut.has(o) || o === p || o.gone || !o.hit || !o.tags.has('creature')) continue;
          cut.add(o);
          v.copy(q).normalize();
          const r = parts.combat().strike(o, 'pin', me.t.pin.damage, v, 2, tip.clone(), 0.6);
          if (r !== 'none') charge(o);
        }
      tip.addScaledVector(q.divideScalar(far), speed * dt);
      // Head first, spinning.
      back.lerp(q, damp(14, dt)).normalize();
      mesh.rotateZ(dt * 20);
      e.pos.copy(tip);
      return false;
    }
    function light(dt: number) {
      skin.light(g.light, q.copy(tip).addScaledVector(back, 0.8), dt);
      skin.matter(e.matter!);
    }
    pose();
    return e;
  }

  /* ---------- aiming ---------- */

  function launch() {
    thrown = true;
    wait = 0.26;
    if (p.pins <= 0) {
      // Nothing in the hand and nothing coming to it. Not the one underfoot: Crouch lets go of that.
      if (!called) g.sound.play('ui-no');
      return;
    }
    shoulder(from);
    const to = q2.copy(p.aim).sub(from),
      far = Math.max(1, to.length()),
      speed = me.t.pin.speed;
    // Raise the throw by what it will drop, so it goes where you look.
    v.copy(to).divideScalar(far).multiplyScalar(speed).y += (me.t.pin.drop * far) / speed / 2;
    const pin = make(from, v);
    p.pins--;
    out.push(pin);
    g.things.add(pin);
    p.yaw = headingOf(to);
    p.attack = { kind: 'throw', t: 0, dur: 0.28, hitAt: 0.04 };
    g.sound.play('pin-throw', from);
    g.bus.emit('pin', { at: from.clone(), kind: 'throw' });
    me.noise(4, 'throw');
  }
  /**
   * An empty hand going up brings one home at once, so that a single pin is a ladder: off it, hand up, look, let go. The one they are
   * standing on stays until they have left it.
   */
  function call() {
    if (called || p.pins > 0) return;
    const old = out.find((o) => o.state !== 'back' && o.state !== 'fly' && !(p.move === 'pole' && p.pole?.a.equals(o.bar?.a ?? UP)));
    if (!old) return;
    called = true;
    old.recall();
  }
  function input(dt: number) {
    const i = g.input;
    wait -= dt;
    const can =
      !me.frozen && me.stun <= 0 && !p.carrying && !p.seizedBy && ['ground', 'air', 'glide', 'pole'].includes(p.move) && (p.move !== 'pole' || p.pole?.stance === 'stand');
    const want = i.held('aim');
    if (!want && p.aiming) {
      if (can && !thrown) launch();
      p.aiming = false;
    }
    if (!want) {
      held = 0;
      thrown = called = false;
      return;
    }
    if (!can || i.pressed('dash')) {
      // Broken off: the button has to come up before aiming again.
      if (p.aiming) thrown = true;
      p.aiming = false;
      held = -1;
      return;
    }
    if (held < 0) return;
    if (!me.knows('tacking')) {
      // To the shoulder, where pins would be.
      if (i.pressed('aim')) me.fumble('tacking');
      return;
    }
    held += dt;
    p.aiming = true;
    call();
    if (i.buffered('strike', 0.2) && wait <= 0) {
      i.consume('strike');
      launch();
    }
  }

  function draw() {
    // Look nearly down the shaft when aiming. Catch the light across the
    // point as well as along it, even on the frame it leaves the hand.
    for (const pin of out) if (pin.state === 'fly') {
      const { strokes } = chemistry(g), tip = pin.pos;
      const span = Math.min(LONG * 1.5, pin.castFrom.distanceTo(tip));
      if (span > 0.01) {
        q.copy(pin.vel).normalize().multiplyScalar(-span).add(tip);
        strokes.line(tip, q, 0.1125, 'streak', 0, GLINT, 0.95, 0.45);
      }
      strokes.card(tip, 0.48, 'halo', 0, GLINT, 0.78, 0.75);
      q.copy(tip).addScaledVector(UP, 0.195);
      q2.copy(tip).addScaledVector(UP, -0.195);
      strokes.line(q, q2, 0.0825, 'streak', 0, GLINT, 1, 0.6);
    }
    const show = p.aiming && p.pins > 0 && wait <= 0;
    handMesh.visible = show;
    mark.on = false;
    if (p.aiming) {
      shoulder(from);
      v.copy(p.aim).sub(from);
      const far = v.length();
      v.divideScalar(far || 1);
      if (show) {
        const pull = clamp(held * 6, 0, 1);
        handMesh.position.copy(from).addScaledVector(v, 0.62 - pull * 0.24);
        handMesh.quaternion.setFromUnitVectors(Z, q.copy(v).negate());
        handMesh.geometry = shapes[count % shapes.length];
        inHand.light(g.light, from, 1 / 60);
      }
      if (!parts.eyes().aimed) {
        const h = g.solids.ray(from, v, far + 0.4);
        p.sticks = !!h && !!SURFACES[h.surface].soft;
        if (h) {
          mark.on = true;
          mark.at.copy(h.point).addScaledVector(h.normal, 0.02);
          lean(h.normal, q.copy(v).negate(), mark.out);
        }
      }
    }
    ghost.visible = mark.on && !!p.sticks && p.pins > 0;
    if (!ghost.visible) return;
    const far = mark.at.distanceTo(g.camera.position);
    ghost.position.copy(mark.at);
    ghost.quaternion.setFromUnitVectors(Z, mark.out);
    ghost.scale.set(Math.max(1, far * 0.12), Math.max(1, far * 0.12), me.t.pin.out);
  }

  return {
    input,
    recall: (e) => (e as Pin).recall?.(),
    recallAll(sharp = false) {
      const all = out.filter((o) => o.state !== 'back');
      for (const o of all) {
        o.sharp ||= sharp;
        o.recall();
      }
      return all.length > 0;
    },
    barOf: (e) => (e as Pin).bar ?? null,
    draw,
    lower() {
      if (p.aiming) thrown = true;
      p.aiming = false;
      held = -1;
    },
    dispose() {
      for (const s of shapes) s.dispose();
      for (const m of [handMesh, ghost]) m.removeFromParent();
      ghost.geometry.dispose();
      boneMat.dispose();
      inHand.dispose();
    },
  };
}
