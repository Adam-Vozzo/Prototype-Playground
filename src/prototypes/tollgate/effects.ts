import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createAudio, noiseBuffer } from '../../lib/audio';
import { hapticTick } from '../../lib/haptics';

type Cue = 'scan' | 'lock' | 'hurt' | 'chip' | 'pay' | 'mount' | 'boost' | 'click' | 'down' | 'win';
const JUICE = 1;
const rand = () => 0.94 + Math.random() * 0.12;

// One audio graph per mount, created on the first gesture. The motor's pitch
// follows actual speed, so scraping along a wall sounds different from cruising.
function audio(signal: AbortSignal) {
  const ctx = createAudio(signal);
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const noise = noiseBuffer(ctx, 4);
  const motor = ctx.createOscillator(),
    whine = ctx.createOscillator();
  const drive = ctx.createGain(),
    cell = ctx.createGain(),
    rain = ctx.createGain();
  drive.gain.value = cell.gain.value = 0;
  rain.gain.value = 0.045;
  motor.type = 'triangle';
  motor.connect(drive).connect(master);
  whine.connect(cell).connect(master);
  motor.start();
  whine.start();
  const wind = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  wind.buffer = noise;
  wind.loop = true;
  filter.frequency.value = 1450;
  wind.connect(filter).connect(rain).connect(master);
  wind.start();

  function pulse(hz: number, end: number, duration: number, volume: number, delay = 0, grit = false) {
    const t = ctx.currentTime + delay;
    const gain = ctx.createGain();
    const pitch = rand();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume * rand(), t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    gain.connect(master);
    const source = grit ? ctx.createBufferSource() : ctx.createOscillator();
    let frequency: AudioParam;
    if (source instanceof AudioBufferSourceNode) {
      source.buffer = noise;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      source.connect(band).connect(gain);
      frequency = band.frequency;
      source.start(t, Math.random() * 2);
    } else {
      source.type = 'triangle';
      source.connect(gain);
      frequency = source.frequency;
      source.start(t);
    }
    frequency.setValueAtTime(hz * pitch, t);
    frequency.exponentialRampToValueAtTime(end * pitch, t + duration);
    source.stop(t + duration);
  }

  let distance = 0,
    charged = false;
  const last = new Map<string, number>();
  function ready(name: string, gap: number) {
    if (ctx.currentTime - (last.get(name) ?? -1) < gap) return false;
    last.set(name, ctx.currentTime);
    return true;
  }
  return {
    ctx,
    master,
    update(dt: number, speed: number, riding: boolean, charge: number) {
      const t = ctx.currentTime;
      motor.frequency.setTargetAtTime(48 + speed * 4.3, t, 0.11);
      drive.gain.setTargetAtTime(riding ? 0.055 + Math.min(0.07, speed * 0.003) : 0, t, 0.09);
      rain.gain.setTargetAtTime(0.045 + speed * 0.002, t, 0.15);
      whine.frequency.setTargetAtTime(200 + charge * 535, t, 0.035);
      cell.gain.setTargetAtTime(charge > 0 ? 0.031 : 0, t, 0.025);
      if (charge >= 0.99 && !charged) pulse(1380, 1330, 0.13, 0.07);
      charged = charge >= 0.99;
      if (!riding) {
        distance += dt * speed;
        if (distance > 1.65) {
          distance = 0;
          pulse(130, 50, 0.12, 0.08);
          pulse(1900, 480, 0.17, 0.12, 0.012, true);
        }
      }
    },
    shot(enemy: boolean, hit: boolean) {
      if (!ready(enemy ? 'attack' : 'fire', 0.045)) return;
      const v = enemy ? 0.38 : 1;
      pulse(225, 38, 0.32, v * 0.38);
      pulse(3700, 140, 0.34, v * 0.61, 0, true);
      pulse(710, 68, 0.115, v * 0.16);
      pulse(1100, 205, 0.48, v * 0.12, 0.12, true);
      if (hit && !enemy) pulse(1760, 1080, 0.18, 0.11, 0.055);
    },
    cue(name: Cue) {
      if (!ready(name, 0.07)) return;
      switch (name) {
        case 'scan':
          pulse(375, 1760, 0.27, 0.08);
          break;
        case 'lock':
          pulse(1090, 980, 0.09, 0.1);
          pulse(1090, 980, 0.12, 0.09, 0.09);
          break;
        case 'hurt':
          pulse(140, 37, 0.46, 0.31);
          pulse(1200, 170, 0.33, 0.43, 0, true);
          break;
        case 'chip':
          pulse(870, 2100, 0.17, 0.11);
          pulse(2700, 750, 0.1, 0.22, 0.07, true);
          break;
        case 'pay':
        case 'win':
          for (let i = 0; i < 5; i++) pulse(1650, 560, 0.12, 0.24, i * 0.05, true);
          pulse(1340, 1330, 0.67, 0.115, 0.26);
          if (name === 'win') {
            pulse(85, 29, 1.7, 0.35);
            pulse(164, 2640, 1.8, 0.27, 0.23, true);
          }
          break;
        case 'mount':
          pulse(47, 195, 0.4, 0.22);
          pulse(900, 360, 0.13, 0.21, 0, true);
          break;
        case 'boost':
          pulse(410, 3200, 0.65, 0.35, 0, true);
          pulse(65, 280, 0.53, 0.18);
          break;
        case 'click':
          pulse(2050, 660, 0.073, 0.12, 0, true);
          break;
        case 'down':
          pulse(280, 30, 0.88, 0.16);
          pulse(980, 210, 0.4, 0.25, 0, true);
          break;
      }
    },
  };
}

// A service pistol retrofitted with a capacitor drum and a hinged reader.
// Batch the painted parts into a single mesh, leaving just the mechanisms live.
function pistol() {
  const root = new T.Group();
  const paint = 0xc9c1a5,
    rubber = 0x24272a,
    steel = 0x606c6c,
    orange = 0xd6551b;
  let parts: T.BufferGeometry[] = [];
  function part(g: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    const geo = g.index ? g.toNonIndexed() : g;
    const rgb = new T.Color(color);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    geo.translate(x, y, z);
    parts.push(geo);
  }
  function box(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    tilt = 0,
  ) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
    part(g.rotateX(tilt), color, x, y, z);
  }
  function drum(color: number, x: number, y: number, z: number, radius: number, length: number) {
    part(new T.CylinderGeometry(radius, radius, length, 12).rotateX(Math.PI / 2), color, x, y, z);
  }
  const surface = document.createElement('canvas');
  surface.width = surface.height = 128;
  const brush = surface.getContext('2d')!;
  brush.fillStyle = '#efefef';
  brush.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) {
    brush.fillStyle = i % 8 ? '#19171522' : '#211d1c70';
    brush.fillRect(Math.random() * 128, Math.random() * 128, i % 27 ? 1 : 5, 1);
  }
  const texture = new T.CanvasTexture(surface);
  const enamel = new T.MeshPhongMaterial({
    map: texture,
    vertexColors: true,
    shininess: 18,
    specular: 0x272a28,
  });
  function batch(parent: T.Group, material: T.Material = enamel) {
    parent.add(new T.Mesh(mergeGeometries(parts), material));
    parts.forEach((g) => g.dispose());
    parts = [];
  }
  // Insulated gauntlet, ribbed cuff and thumb.
  box(rubber, 0, -10, 2, 7, 13, 10, 2, 0.24);
  drum(0x454841, 1, -14, 10, 5.2, 13);
  drum(orange, 1, -14, 6, 5.5, 1.4);
  box(steel, -3.6, -6, 0, 2.8, 4, 9, 1, 0.28);
  for (let i = 0; i < 4; i++) box(rubber, -3, -6 - i * 1.7, -4, 4, 1.6, 4, 0.6);
  box(0x373e42, 0, -3, -10, 8.6, 5, 29, 0.8);
  box(rubber, 0, 0, -10, 8, 7, 26, 0.8);
  drum(steel, 0, 0, -25, 3.3, 9);
  for (let i = 0; i < 4; i++) drum(rubber, 0, 0, -24 - i * 1.5, 3.8, 0.8);
  box(paint, 0, 1, -15, 9, 7, 15, 0.8);
  box(orange, 0, 1, -19, 9.1, 7.1, 2, 0.6);
  for (let i = 0; i < 5; i++) box(rubber, -4.5, 1, -16 + i * 1.4, 0.23, 3, 0.72, 0.1, 0.24);
  box(steel, 0, 4.55, -13, 3.6, 0.4, 17);
  box(rubber, 0, 5, -21, 1.2, 1.8, 1.3);
  drum(rubber, 0, 0, 0, 5.4, 13);
  drum(steel, 0, 0, 0, 5.6, 3);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    drum(i % 3 ? 0x54473a : orange, Math.cos(a) * 5, Math.sin(a) * 5, -1, 0.85, 9);
  }
  drum(paint, 0, 0, 5.5, 5.7, 2);
  drum(rubber, 0, 0, 6.5, 4.65, 1.1);
  for (const sign of [-1, 1]) {
    box(steel, sign * 2, 5.3, 4, 2, 2.3, 3, 0.22);
    drum(steel, sign * 4.9, 0, 6.6, 0.45, 0.45);
  }
  batch(root);

  const panel = new T.Group();
  panel.position.set(-4, -2, 0);
  root.add(panel);
  box(rubber, -5.2, 0, 0, 11.3, 8.3, 2.5, 0.7);
  box(steel, -5.2, 0, 1.1, 10.6, 7.5, 0.7, 0.3);
  box(0x10282a, -5.2, 0, 1.5, 9.6, 6.4, 0.5);
  for (let i = 0; i < 5; i++) box(0x347973, -5.2, i - 2, 1.78, 8.8, 0.07, 0.1);
  batch(panel);
  function lamp(parent: T.Group, x: number, y: number, z: number, w: number, h: number, color: number) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, 0.14), new T.MeshBasicMaterial({ color }));
    parent.add(m);
    m.position.set(x, y, z);
    return m;
  }
  const sweep = lamp(panel, -5.2, 0, 2, 8.8, 0.21, 0x81ffed);
  for (let i = 0; i < 15; i++)
    box(0x51c5af, -9 + i * 0.55, 0, 1.9, 0.31, 1 + 2 * Math.sin(i * 2.5) ** 4, 0.14);
  batch(panel, new T.MeshBasicMaterial({ vertexColors: true }));
  const bars = Array.from({ length: 5 }, (_, i) =>
    lamp(root, 0, -2.4 + 1.2 * i, 7.15, i === 0 || i === 4 ? 4 : 6, 0.65, 0xffaf48),
  );
  for (const sign of [-1, 1]) lamp(root, sign * 2, 5.7, 5.55, 0.55, 0.55, 0xffbd62);
  const flash = new T.Mesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: 0xffe7a1 }));
  flash.position.set(0, 0, -31);
  root.add(flash);
  return { root, panel, sweep, bars, flash, texture };
}

export function createEffects(scene: T.Scene, camera: T.PerspectiveCamera, reduced: boolean) {
  const controller = new AbortController();
  let sound: ReturnType<typeof audio> | undefined;
  let muted = false,
    recoil = 0,
    unfold = 0,
    gait = 0,
    blast = 0,
    previousCharge = 0;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener(
    'change',
    (event) => {
      reduced = event.matches;
    },
    { signal: controller.signal },
  );
  const gun = pistol();
  gun.root.scale.setScalar(0.004);
  camera.add(gun.root);
  const pool = Array.from({ length: 80 }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    age: 0,
    life: 0,
    width: 0,
    length: 0,
    color: new T.Color(),
  }));
  const sparks = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ fog: false }),
    pool.length,
  );
  sparks.frustumCulled = false;
  sparks.count = 0;
  scene.add(sparks);
  let next = 0;
  const transform = new T.Object3D(),
    aim = new T.Vector3(),
    origin = new T.Vector3();
  function emit(start: T.Vector3, end: T.Vector3, color: number, width: number, tracer: boolean) {
    const p = pool[next++ % pool.length];
    p.age = 0;
    p.color.setHex(color);
    p.width = width;
    p.p.copy(start);
    if (tracer) {
      p.length = start.distanceTo(end);
      p.v.subVectors(end, start).normalize();
      p.p.lerp(end, 0.5);
      p.life = 0.084;
    } else {
      p.length = 0.22 * rand();
      p.v.randomDirection().multiplyScalar(3 + Math.random() * 6);
      p.v.y += 2;
      p.life = 0.18 + Math.random() * 0.16;
    }
  }
  function mute(value: boolean) {
    muted = value;
    if (sound) sound.master.gain.setTargetAtTime(value ? 0 : 0.75 * JUICE, sound.ctx.currentTime, 0.016);
  }
  return {
    unlock() {
      if (!window.AudioContext) return;
      if (!sound) {
        sound = audio(controller.signal);
        mute(muted);
      } else if (sound.ctx.state === 'suspended') void sound.ctx.resume();
    },
    mute,
    cue(name: Cue) {
      sound?.cue(name);
      if (name === 'chip' || name === 'pay' || name === 'hurt' || name === 'win') hapticTick();
    },
    shot(from: T.Vector3, to: T.Vector3, enemy: boolean, hit: boolean) {
      sound?.shot(enemy, hit);
      origin.copy(from);
      if (!enemy) {
        gun.flash.getWorldPosition(origin);
        recoil = (0.6 + 0.4 * previousCharge) * JUICE;
        blast = 0.055 * recoil;
        if (hit) hapticTick();
      }
      const color = enemy ? 0xff713a : 0xffef9e;
      // Near-camera impacts must not cover the player's eyes.
      if (enemy) aim.copy(to).lerp(origin, 0.06);
      else aim.copy(to);
      emit(origin, aim, color, 0.028, true);
      if (!enemy)
        for (let i = 0; i < (hit ? 12 : 5) * JUICE; i++)
          emit(to, to, i % 2 ? color : 0xff8c42, hit ? 0.043 : 0.023, false);
    },
    update(dt: number, time: number, speed: number, riding: boolean, scan: boolean, charge: number) {
      dt = Math.min(dt, 0.05);
      speed = Math.abs(speed);
      previousCharge = charge;
      sound?.update(dt, speed, riding, charge);
      const motionScale = reduced ? 0 : JUICE;
      gun.root.visible = !riding;
      gait += speed * dt * 1.9;
      const stride = Math.min(1, speed / 5) * motionScale;
      const kick = recoil * motionScale;
      const aspect = Math.min(1, camera.aspect);
      gun.root.position.set(
        0.004 * ((20 - 3 * charge) * aspect + Math.sin(gait) * stride),
        0.004 *
          (-18 +
            2 * charge +
            Math.sin(gait * 2) * stride * 0.75 +
            Math.sin(time * 2) * 0.3 * motionScale),
        0.004 * (-42 + kick * 4),
      );
      gun.root.rotation.set(0.075 + kick * 0.19, 0.16 * aspect, -0.12 + charge * 0.11 + kick * 0.04);
      gun.flash.visible = blast > 0;
      gun.flash.scale.set((6 * blast) / 0.055, (6 * blast) / 0.055, (10 * blast) / 0.055);
      recoil *= Math.exp(-dt / 0.065);
      blast = Math.max(0, blast - dt);
      unfold += (Number(scan) - unfold) * (reduced ? 1 : 1 - Math.exp(-dt / 0.055));
      gun.panel.visible = unfold > 0.01;
      gun.panel.rotation.y = (1 - unfold) * -1.57 + 0.24 * unfold;
      gun.sweep.position.y = reduced ? 0 : Math.sin(time * 7) * 2.6;
      gun.bars.forEach((bar, i) =>
        bar.material.color.setHex(charge >= 0.99 ? 0xffedab : i <= charge * 4 ? 0xff9327 : 0x623c24),
      );
      sparks.count = 0;
      for (const p of pool) {
        if (p.age >= p.life) continue;
        const f = 1 - p.age / p.life;
        transform.position.copy(p.p);
        transform.lookAt(aim.copy(p.p).add(p.v));
        transform.scale.set(p.width * f, p.width * f, p.length);
        transform.updateMatrix();
        sparks.setMatrixAt(sparks.count, transform.matrix);
        sparks.setColorAt(sparks.count++, p.color);
        if (p.life > 0.1) {
          p.p.addScaledVector(p.v, dt);
          p.v.y -= 18 * dt;
        }
        p.age += dt;
      }
      if (sparks.count) {
        sparks.instanceMatrix.needsUpdate = true;
        if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      controller.abort();
      gun.root.removeFromParent();
      gun.texture.dispose();
      gun.root.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      sparks.removeFromParent();
      sparks.dispose();
      sparks.material.dispose();
      sparks.geometry.dispose();
    },
  };
}
