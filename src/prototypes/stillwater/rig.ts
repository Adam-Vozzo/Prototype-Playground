import { rollers } from './rollers';
import { keepOnGlass, slide, spaSize } from './world';
import { installations } from './installations';
import { sentinels } from './sentinel';
import { walker } from './walker';
import { lighting } from './lighting';
import { arrivalTime, type Game } from './game';
import * as T from 'three';
const V = T.Vector3,
  up = new V(0, 1, 0);
export function makeStage(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 5, 5000);
  // Look straight down to give both players symmetric sight lines.
  // The glass plane spans 600 world units across every device.
  let altitude = 600;

  const fixtures = installations(scene);
  const light = lighting(renderer, scene, canvas.previousElementSibling as HTMLCanvasElement);
  const sun = new T.DirectionalLight(0xfff1d9, 3.1);
  sun.position.set(-4, 5, 6);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0x88adba, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 2.4;
  sun.shadow.camera.far = 2600;
  scene.add(sun.target);
  const receiver = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShadowMaterial({ color: 0x182929, opacity: 0.46, depthWrite: false }),
  );
  receiver.receiveShadow = true;
  receiver.renderOrder = 3;
  scene.add(receiver);
  const bot = walker(scene);
  const body = bot.body;
  scene.add(body);
  const legs = Array.from({ length: 4 }, (_, i) => {
    const a = (Math.PI * (i + 0.5)) / 2,
      dir = new V(Math.cos(a), Math.sin(a), 0);
    return { dir, ...bot.leg(scene), start: new V(), end: new V(), failed: false, phase: 1 };
  });
  body.traverse((o) => (o.castShadow = true));
  legs.forEach((l) => [l.foot, l.knee, ...l.links].forEach((o) => (o.castShadow = true)));
  function link(mesh: T.Mesh, a: T.Vector3, b: T.Vector3, r: number, length = 1) {
    const axis = b.clone().sub(a);
    mesh.position.lerpVectors(a, b, 0.5);
    mesh.scale.set(r, axis.length() * length, r);
    mesh.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  let next = 0,
    lastX = NaN,
    lastY = NaN,
    pace = 0;
  const stride = new V();
  let run: Game['experience'] | undefined;
  function walk(x: number, y: number, t: number, dt: number, dash: number, game: Game) {
    if (run !== game.experience) {
      run = game.experience;
      stride.set(0, 0, 0);
      next = pace = 0;
      lastX = lastY = NaN;
      for (const leg of legs) {
        leg.phase = 1;
        leg.foot.position.set(x + leg.dir.x * 55, -y + leg.dir.y * 55, 2);
      }
    }
    const death = game.collapse;
    const rise = game.state === 'intro' ? 1 : T.MathUtils.smoothstep(game.time, 0, 0.42);
    const fall = T.MathUtils.smoothstep(death, 0.14, 0.51);
    const settle = T.MathUtils.smoothstep(death, 0.5, 0.95);
    // Use actual travel, so pushing against cover never cycles the legs.
    const travel = Math.hypot(x - lastX, y - lastY);
    if (dt > 0) {
      if (Number.isFinite(travel) && travel < 45 && dash <= 0.37) {
        if (travel < 0.01) stride.set(0, 0, 0);
        else stride.lerp(new V((x - lastX) / dt, (lastY - y) / dt, 0), 1 - Math.exp(-dt * 20));
        pace += travel / 24;
      } else stride.set(0, 0, 0);
    }
    lastX = x;
    lastY = y;
    const speed = stride.length();
    body.position.set(
      x,
      -y,
      19 + 0.28 * Math.sin(t * 2.6) + 0.42 * Math.min(1, speed / 120) * Math.sin(pace * Math.PI * 2),
    );
    const bath = game.sites.find(
      (s) => s.kind === 'cache' && Math.abs(s.x - x) < 190 && Math.abs(s.y - y) < 150,
    );
    function depth(u: number, v: number) {
      if (!bath) return 0;
      const inset = Math.min(spaSize.w / 2 - Math.abs(bath.x - u), spaSize.h / 2 - Math.abs(bath.y - v));
      return 6 * T.MathUtils.smoothstep(inset, 2, 10) + 9 * T.MathUtils.smoothstep(inset, 32, 41);
    }
    body.position.z -= depth(x, y) * 0.68;
    const lean = 0.00135 * Math.min(1, 185 / Math.max(speed, 1));
    const hit = game.impact;
    const rock = Math.exp(-hit.age * 10) * Math.sin(28 * hit.age);
    body.position.z -= 5 * rock;
    body.rotation.set(-stride.y * lean + hit.y * 0.018 * rock, stride.x * lean + hit.x * 0.018 * rock, 0);
    // The damaged rear support takes less load. The shell dips on that beat
    // without taking speed or steering authority away from the pilot.
    const limp = game.limp;
    const sag = limp * (0.36 + 0.64 * Math.min(1, speed / 90) * Math.max(0, Math.sin(pace * 2.1)));
    body.position.z -= 5 * sag;
    body.rotation.x += 0.25 * sag;
    body.rotation.y -= 0.19 * sag;
    if (game.hp) body.position.z -= 6 * (1 - rise);
    if (!game.hp) {
      const bounce = Math.max(0, death - 0.51);
      body.position.z +=
        fall * (12 - depth(x, y) * 0.68 - body.position.z) +
        Math.sin(29 * bounce) * Math.exp(-11 * bounce) * 3;
      body.rotation.x += fall * (0.44 - 0.34 * settle - body.rotation.x);
      body.rotation.y += fall * (-0.27 + 0.19 * settle - body.rotation.y);
      body.rotation.z = -0.24 * fall + 0.07 * settle;
    }
    const busy = legs.some((l) => l.phase < 1);
    const opening = game.sites.find(
      (s) => s.kind === 'relay' && Math.abs(x - s.x) < 160 && Math.abs(y - s.y) < 160,
    );
    // Choose the landing on solid floor before measuring the stride. Clipping
    // only after the step makes a foot repeatedly reach into the same opening.
    function support(point: T.Vector3) {
      const floor = { x: point.x, y: -point.y };
      if (opening) keepOnGlass(opening, floor, 6);
      for (const wall of game.walls) slide(floor, wall, 4);
      point.x = floor.x;
      point.y = -floor.y;
    }
    // Alternate diagonal supports. Set each landing ahead of the hip and
    // hold the foot in world space until the other pair takes the load.
    const swing = Math.min(0.14, 16 / Math.max(1, speed));
    let stepped = false;
    legs.forEach(({ dir, foot, knee, links, start, end }, i) => {
      const leg = legs[i],
        p = foot.position;
      const lift = Math.sin(Math.PI * Math.min(1, Math.max(0, (0.6 - dash) / 0.21)));
      const rest = new V(x, -y, 2 + lift * 11).addScaledVector(dir, 55 - lift * 9);
      support(rest);
      rest.z -= depth(rest.x, -rest.y);
      if (dash > 0.37) {
        p.copy(rest);
        leg.phase = 1;
      }
      if (p.distanceTo(rest) > 82) {
        p.copy(rest);
        leg.phase = 1;
      }
      if (
        game.hp &&
        dash <= 0.37 &&
        !busy &&
        i % 2 === next &&
        dt > 0 &&
        p.distanceTo(rest) > (speed > 15 ? 10 : 1.5)
      ) {
        start.copy(p);
        end.copy(rest).addScaledVector(stride, swing * 1.24);
        support(end);
        end.z = 2 - depth(end.x, -end.y);
        leg.phase = 0;
        stepped = true;
      }
      if (!game.hp) {
        if (!leg.failed) {
          start.copy(p);
          leg.failed = true;
        }
        const delay = [0.23, 0.12, 0.02, 0.3][i];
        const fold = T.MathUtils.smoothstep(death, delay, delay + 0.49);
        const angle = [-0.45, 0.09, -0.55, 0.32][i];
        end
          .copy(dir)
          .applyAxisAngle(new V(0, 0, 1), angle)
          .multiplyScalar([41, 54, 36, 47][i])
          .add(new V(x, -y, 2));
        end.z -= depth(end.x, -end.y);
        p.lerpVectors(start, end, fold);
        p.addScaledVector(dir, Math.sin(fold * Math.PI) * 8);
        leg.phase = 1;
      } else leg.failed = false;
      if (leg.phase < 1) {
        leg.phase = Math.min(1, leg.phase + dt / (swing * (1 + (i === 2 ? 0.58 * limp : 0))));
        const u = leg.phase;
        p.lerpVectors(start, end, u * u * (3 - 2 * u));
        const arc = Math.sin(Math.PI * u) ** 2;
        p.z += arc * (i === 2 ? 7 - 5 * limp : 7);
        p.addScaledVector(dir, arc * 3);
      }
      // Keep the planted foot outside its knee even on a sharp reversal.
      const spread = (p.x - x) * dir.x + (p.y + y) * dir.y;
      if (game.hp && spread < 43) p.addScaledVector(dir, 43 - spread);
      support(p);
      // Intersect two spheres at the knee in the vertical plane through the hip and foot.
      // This keeps the two segments aligned in plan view as the chassis leans.
      const hip = dir.clone().multiplyScalar(17).applyQuaternion(body.quaternion).add(body.position);
      p.sub(hip).clampLength(7.01, 52.99).add(hip);
      const axis = p.clone().sub(hip),
        d = axis.length();
      axis.normalize();
      const pole = new V(0, 0, 1);
      if (!game.hp || rise < 1) {
        const hinge = game.hp
          ? 0.96 * (1 - rise)
          : T.MathUtils.smoothstep(death, 0.11 + i * 0.055, 0.57 + i * 0.055) * 1.46;
        const side = i % 2 ? 1 : -1;
        pole.set(-dir.y * side * Math.sin(hinge), dir.x * side * Math.sin(hinge), Math.cos(hinge));
      }
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      const along = (d * d + 23 ** 2 - 30 ** 2) / (2 * d);
      const k = knee.position
        .copy(hip)
        .addScaledVector(axis, along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, 23 ** 2 - along ** 2)));
      link(links[0], hip, k, 2.3);
      link(links[1], hip, k, 3.8, 0.68);
      link(links[2], k, p, 2);
      link(links[3], k, p, 3.75, 0.63);
    });
    // Give either diagonal pair a chance to settle after a short stop.
    if (stepped || (!busy && speed < 15 && dt > 0)) next = 1 - next;
  }
  const fleet = sentinels();
  const pack = rollers(scene);
  function drone(
    i: number,
    x: number,
    y: number,
    a: number,
    size: number,
    boss: boolean,
    t: number,
    hit: boolean,
    heavy: boolean,
    variant: number,
    age: number,
  ) {
    const arrival = boss ? Math.min(1, age / arrivalTime) : 1;
    const lift = 1 - T.MathUtils.smoothstep(arrival, 0.28, 1);
    const scale = boss ? 0.06 + 0.94 * T.MathUtils.smoothstep(arrival, 0, 0.54) : 1;
    fleet.place(
      i,
      x,
      y,
      45 + lift * 65 + 2 * Math.sin(t * 3 + x * 0.02),
      a + lift * 2.5,
      size * scale,
      boss,
      t,
      hit,
      heavy,
      false,
      variant,
      arrival,
    );
    return 45 + lift * 65;
  }
  return {
    walk,
    scaleAt: (z: number) => altitude / (altitude - z),
    drone,
    resize: (height: number, w: number, h: number) => {
      camera.aspect = 600 / height;
      altitude = height / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)));
      camera.far = altitude + 250;
      camera.updateProjectionMatrix();
      const span = Math.hypot(600, height) * 0.55;
      Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span });
      sun.shadow.camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    },
    draw: (n: number, x: number, y: number, game: Game, t: number) => {
      camera.position.set(x + 300, -y - game.h / 2, altitude);
      fixtures.update(game, t);
      light.update(game, t, x, y, altitude, camera);
      bot.aim(game);
      sun.target.position.set(x + 300, -y - game.h / 2, 0);
      sun.position.set(x + 300 - 540, -y - game.h / 2 + 820, 930);
      receiver.position.set(x + 300, -y - game.h / 2, 2.6);
      receiver.scale.set(600, game.h, 1);
      const warmth = light.warmth(game.bot.x, game.bot.y);
      sun.color.setRGB(1, 0.88 - 0.31 * warmth, 0.7 - 0.53 * warmth);
      sun.intensity = game.wave === 3 ? 1.1 : 2.6;
      fleet.setTheme(game.theme);
      fleet.flush(scene, n);
      pack.update(game);
      renderer.render(scene, camera);
    },
    dispose: () => {
      fixtures.dispose();
      light.dispose();
      fleet.dispose();
      pack.dispose();
      bot.dispose();
      sun.shadow.dispose();
      receiver.geometry.dispose();
      receiver.material.dispose();
      renderer.dispose();
    },
  };
}
