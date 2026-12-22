import * as T from 'three';
import { makeDog } from './dog';
import { makePark } from './park';
import { makeCanyon } from './canyon';
import { makeCourse } from './course';
import { makeBiscuits } from './biscuits';
import { makeHillside, makeMudSpray } from './meadow';
import { makeRides } from './rides-art';
import { treats } from './hillside';
import { colours, type Walk } from './game';
import { centerCamera } from './view';

function dispose(group: T.Object3D) {
  const materials = new Set<T.Material>();
  const geometries = new Set<T.BufferGeometry>();
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    if (o instanceof T.InstancedMesh) o.dispose();
    geometries.add(o.geometry);
    if (Array.isArray(o.material)) o.material.forEach((m) => materials.add(m));
    else materials.add(o.material);
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    if ('map' in m && m.map instanceof T.Texture) m.map.dispose();
    m.dispose();
  });
}

// Read the live ride positions so the dog follows a moving biscuit, and
// lose interest as soon as the team has collected it.
function nearestBiscuit({ park, body, found }: Walk) {
  if (!park) return;
  let nearest: (typeof park.treats)[number] | undefined;
  let distance = Infinity;
  for (let i = 0; i < park.treats.length; i++) {
    if (found.has(i)) continue;
    const treat = park.treats[i];
    const d = Math.hypot(treat.x - body.x, treat.y - body.y, treat.z - body.z);
    if (d < distance) {
      nearest = treat;
      distance = d;
    }
  }
  return nearest;
}

// A short, soft shadow underneath each sole makes the vertical separation
// readable independently of the longer directional shadows from the sun.
function contactShadows() {
  const image = document.createElement('canvas');
  image.width = image.height = 64;
  const c = image.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#251120ef');
  g.addColorStop(0.48, '#251120ba');
  g.addColorStop(0.76, '#2511204d');
  g.addColorStop(1, '#25112000');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  return colours.map(() => {
    const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    mesh.renderOrder = 2;
    return mesh;
  });
}

export function makeScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 65);
  const sun = new T.DirectionalLight(0xffedcf, 2.12);
  const sky = new T.HemisphereLight(0xfffaff, 0xc4b9cf, 1.82);
  sun.castShadow = true;
  const mobile = matchMedia('(pointer:coarse)').matches;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, far: 38 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.008;
  sun.shadow.bias = -0.00022;
  sun.shadow.radius = mobile ? 2 : 3.4;
  const shadows = contactShadows();
  scene.add(sun, sun.target, sky, ...shadows);
  let dog: ReturnType<typeof makeDog>;
  let world: T.Group | undefined;
  let biscuits: ReturnType<typeof makeBiscuits> | undefined;
  let rides: ReturnType<typeof makeRides> | undefined;
  let spray: ReturnType<typeof makeMudSpray> | undefined;
  let ppm = 1;
  const up = new T.Vector3(0, 1, 0),
    normal = new T.Vector3();
  function skin(robot: boolean, park: boolean) {
    if (park && world && biscuits) {
      world.remove(dog.root);
      dispose(dog.root);
      dog = makeDog(robot, colours);
      world.add(dog.root);
      return;
    }
    if (world) {
      scene.remove(world);
      dispose(world);
    }
    world = new T.Group();
    dog = makeDog(robot, colours);
    biscuits = park ? makeBiscuits(treats) : undefined;
    rides = park ? makeRides() : undefined;
    spray = park ? makeMudSpray() : undefined;
    if (biscuits && rides && spray) world.add(makeHillside(), rides.root, biscuits.root, spray.drops);
    else world.add(robot ? makeCanyon() : makePark(), makeCourse(robot));
    world.add(dog.root);
    scene.background = new T.Color(!park && robot ? 0x367883 : 0x8fb950);
    scene.add(world);
  }
  return {
    skin,
    resize(w: number, h: number, density: number) {
      // Keep every leg in reach in either orientation.
      const aspect = w / h;
      const span = biscuits
        ? Math.max(6.65, Math.min(7.65, 12.55 / aspect), 6.45 / aspect)
        : Math.max(5.48, Math.min(6.1, 10.65 / aspect), 5.25 / aspect);
      ppm = h / span;
      camera.top = span / 2;
      camera.bottom = -span / 2;
      camera.right = (span * aspect) / 2;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
      renderer.setSize(Math.round(w * density), Math.round(h * density), false);
      return ppm;
    },
    draw(game: Walk, t: number, heading: number) {
      const { body, yaw, pitch, roll, feet } = game;
      dog.update(body, yaw, pitch, roll, feet, t, nearestBiscuit(game));
      spray?.update(game.sliding ? t : 0, feet);
      if (game.park && rides && biscuits) {
        rides.wheel.rotation.y = -game.park.spin;
        rides.beam.rotation.z = game.park.tilt;
        biscuits.update(game.time, game.found, t === 0, game.park);
      }
      // Follow the torso exactly, including vertical motion. Smoothing the
      // camera separately would move the dog off-centre as players land.
      centerCamera(camera, body, heading);
      sun.target.position.copy(body);
      sun.position.set(body.x - 6, body.y + 12, body.z - 7.5);
      game.legs.forEach((l, i) => {
        const floor = l.floor,
          gap = Math.max(0, l.pos.y - floor);
        const radius = 0.43 + gap * 0.125;
        shadows[i].position.set(l.pos.x, floor + 0.011, l.pos.z);
        if (game.park) {
          const { x, z } = l.pos,
            sample = game.park.heightAt;
          const dx = sample(x - 0.04, z) - sample(x + 0.04, z),
            dz = sample(x, z - 0.04) - sample(x, z + 0.04);
          normal.set(Math.abs(dx) < 0.1 ? dx : 0, 0.08, Math.abs(dz) < 0.1 ? dz : 0).normalize();
          shadows[i].quaternion.setFromUnitVectors(up, normal);
        } else shadows[i].quaternion.identity();
        shadows[i].scale.set(radius, 1, radius * 0.88);
        shadows[i].material.opacity = Math.max(0.28, 0.6 - gap * 0.24);
      });
      renderer.render(scene, camera);
    },
    dispose() {
      dispose(scene);
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
