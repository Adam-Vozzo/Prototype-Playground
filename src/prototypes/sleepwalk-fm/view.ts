import * as T from 'three';
import { crowd, captain } from './actors';
import { television } from './broadcast';
import { dreams } from './dreams';
import { Fold } from './fold';
import { planet } from './planet';
import { sheet } from './sheet';
import { scenery } from './meadow';
import { instances, mesh, tau } from './shapes';
import type { Flock } from './flock';

function dispose(scene: T.Scene) {
  scene.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) obj.dispose();
    if (obj instanceof T.Mesh) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });
  scene.clear();
}

// Draw the game once at console resolution, then pass the picture through a warped CRT.
export function display(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  });
  const camera = new T.PerspectiveCamera(58, 1, 0.12, 180);
  const target = new T.WebGLRenderTarget(2, 2, { magFilter: T.NearestFilter, minFilter: T.LinearFilter });
  const post = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const u = { frame: { value: target.texture }, t: { value: 0 }, warp: { value: 0 }, cut: { value: 0 } };
  mesh(
    post,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
      varying vec2 st;
      uniform float t,warp,cut;
      uniform sampler2D frame;
      void main(){
        vec2 p=st-.5;
        float r=dot(p,p);
        float rnd=fract(sin(dot(gl_FragCoord.xy+floor(t*18.),vec2(12.9898,78.233)))*43758.5453);
        vec2 q=.5+p*(.978+r*.048-cut*.57);
        q+=warp*r*.036*vec2(cos(t*3.+q.y*16.),sin(t*2.+q.x*13.));
        float bleed=smoothstep(.52,1.64,warp);
        q=mix(q,.5+abs(q-.5)*vec2(-1.,1.),bleed*smoothstep(.09,.32,r));
        vec2 s=p*(r*.009+warp*.008+cut*.12);
        vec3 col=sRGBTransferOETF(vec4(texture2D(frame,q+s).r,texture2D(frame,q).g,texture2D(frame,q-s).b,1.)).rgb;
        col*=1.065-.46*r;
        col+=.042*(rnd-.5)+.013*sin(gl_FragCoord.y*3.14159);
        col=mix(col,col.gbr,max(cut*.64,bleed*smoothstep(.03,.32,r)));
        gl_FragColor=vec4(mix(col,vec3(.07,.02,.145),smoothstep(.63,1.,cut)),1.);
      }`,
    }),
  );
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    const scale = Math.min(devicePixelRatio, 1200 / w, 760 / h);
    const iw = Math.round(w * scale),
      ih = Math.round(h * scale);
    renderer.setSize(iw, ih, false);
    target.setSize(iw, ih);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const world = new T.Scene();
  function build(dream: number) {
    dispose(world);
    world.fog = new T.FogExp2(dreams[dream].fog, 0.019);
    world.add(new T.HemisphereLight(0xfff9ff, 0xffa7e1, 1.67));
    const sun = new T.DirectionalLight(0xfff3ca, 2.18);
    sun.position.set(-5, 9, 5);
    world.add(sun);
    const fold = dreams[dream].width || dream === 7 ? new Fold(dream) : null;
    const drawField = fold ? null : scenery(world, dream);
    const drawSheet = fold ? (dream === 7 ? planet(world, fold) : sheet(world, fold)) : null;
    // Each rig keeps its local joint hierarchy. Its parent glues that hierarchy
    // to the moving floor without rotating the player's input a second time.
    const support = () => {
      const obj = new T.Group();
      world.add(obj);
      obj.matrixAutoUpdate = false;
      return obj;
    };
    const tvBase = support(),
      heroBase = support(),
      twinBase = support();
    const translate = new T.Matrix4(),
      basis = new T.Matrix4(),
      rotation = new T.Quaternion();
    function mount(base: T.Group, x: number, z: number) {
      if (!fold) return;
      base.matrix.multiplyMatrices(fold.frame(x, z), translate.makeTranslation(-x, 0, -z));
      base.matrixWorldNeedsUpdate = true;
    }
    const tv = television(tvBase),
      swarm = crowd(world),
      hero = captain(heroBase);
    const twin = dream === 2 || dream === 8 ? captain(twinBase, true) : null;
    const pulses = [0, 1, 2, 3].map((i) =>
      mesh(
        world,
        new T.RingGeometry(0.978, 1, 88).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({
          color: [0xf7ff69, 0xfff6c9, 0x44faff, 0xfff782][i],
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    const rivalWave =
      dream === 2
        ? mesh(
            world,
            new T.RingGeometry(0.963, 1, 70).rotateX(-Math.PI / 2),
            new T.MeshBasicMaterial({ color: 0xff38fa, transparent: true, depthWrite: false }),
          )
        : null;
    const flakes = instances(
      world,
      new T.OctahedronGeometry(0.076),
      new T.MeshBasicMaterial({ color: 0xfff29a }),
      120,
    );
    // The breadcrumbs live in walking coordinates. A destination that appears
    // two metres overhead may actually be forty metres along the sheet.
    const route = instances(world, new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: 0xffff8a }), 38);
    const star = new T.Object3D(),
      direction = new T.Vector3();
    let cx = 0,
      cz = 10,
      echo: Flock['echo'] = null,
      echoStart = -1,
      panic = 0,
      surge = 0;

    return (
      game: Flock,
      yaw: number,
      call: boolean,
      fling: boolean,
      t: number,
      dt: number,
      cut: number,
      calm: boolean,
      zoom: number,
      bend: number,
    ) => {
      const p = game.player;
      if (game.panic > panic + 1 && panic > 0) surge = 1;
      panic = game.panic;
      surge = Math.max(0, surge - dt * 0.63);
      const intensity = calm ? 0 : bend * (0.14 + surge * 1.55 + (call ? 0.15 : 0) + 0.13 * Math.min(2, dream));
      const follow = game.orbit ? 1 : 1 - Math.exp(-dt * 9);
      cx += (p.x - cx) * follow;
      cz += (p.z - cz) * follow;
      const portrait = camera.aspect < 1;

      fold?.update(game, t, dt, calm);
      const reach = game.orbit
        ? zoom * (portrait ? 1.34 : 0.93)
        : fold
          ? Math.min(zoom, 1.09) * (portrait ? 0.88 : 0.81)
          : zoom * (portrait ? 1.29 : 1);
      camera.position.set(
        Math.sin(yaw) * 8.25 * reach,
        (game.orbit ? 9.15 : 5.02) * reach,
        Math.cos(yaw) * 8.25 * reach,
      );
      camera.rotation.set(
        (game.orbit ? -0.671 : fold ? -0.219 : -0.273) - 0.016 * intensity * Math.sin(t * 1.6),
        yaw,
        intensity * 0.062 * Math.sin(t * 1.9),
        'YXZ',
      );
      if (fold) {
        basis.copy(fold.frame(cx, cz, dream === 6 ? 1.63 : 0.61));
        camera.position.applyMatrix4(basis);
        camera.quaternion.premultiply(rotation.setFromRotationMatrix(basis));
      } else {
        camera.position.x += cx;
        camera.position.z += cz;
      }
      camera.fov = (fold ? (portrait ? 78 : 68) : portrait ? 65 : 58) + intensity * 5 * Math.sin(t * 2.7);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      drawField?.(t, camera, intensity);
      drawSheet?.(game, camera, dt);
      mount(heroBase, p.x, p.z);
      mount(tvBase, game.tv.x, game.tv.z);
      if (game.rival) mount(twinBase, game.rival.x, game.rival.z);
      hero(p.x, p.z, p.angle, Math.hypot(p.vx, p.vz), t, call, fling && game.following > 0);
      const r = game.rival;
      if (twin && r) twin(r.x, r.z, Math.atan2(r.vx, r.vz), Math.hypot(r.vx, r.vz), t, true, false);
      if (rivalWave && r) {
        const phase = (game.time * 1.4) % 1;
        rivalWave.position.set(r.x, 0.048, r.z);
        rivalWave.scale.setScalar(3 - 0.7 * phase);
        (rivalWave.material as T.MeshBasicMaterial).opacity = 1 - phase;
      }
      tv(game, t, dt, yaw);
      swarm(game, yaw, calm ? 0 : surge, fold?.frame);
      if (game.echo !== echo) {
        echo = game.echo;
        echoStart = t;
      }
      pulses.forEach((m, i) => {
        const wave = i === 3 ? (t - echoStart) * 2.3 : i === 0 ? 1 : (t * 1.3 + i * 0.5) % 1;
        const size = i === 3 ? wave * 3.5 : game.radius * wave;
        m.visible = !fold && size > 0.1 && wave <= 1;
        m.scale.setScalar(size);
        m.position.set(i === 3 && echo ? echo.x : p.x, 0.052, i === 3 && echo ? echo.z : p.z);
        (m.material as T.MeshBasicMaterial).opacity = i === 0 ? 0.9 : 1 - wave;
      });
      for (let i = 0; i < 120; i++) {
        const angle = i * 2.4 + 0.27 * t;
        const q = (i * 0.618 + t * 0.65) % 1;
        const radius = call ? game.radius * (0.92 + 0.1 * q) : q * 18;
        star.position.set(
          p.x + radius * Math.cos(angle),
          call ? q * q * 2.6 : q * 6,
          p.z + radius * Math.sin(angle),
        );
        star.scale.set(0.64, 1.71, 0.64).multiplyScalar(Math.sin(q * tau * 0.5) * (call ? 1 : 0.59));
        if (fold) {
          const frame = fold.frame(star.position.x, star.position.z);
          star.position.set(0, star.position.y, 0).applyMatrix4(frame);
        }
        star.rotation.z = angle;
        star.updateMatrix();
        flakes.setMatrixAt(i, star.matrix);
      }
      flakes.instanceMatrix.needsUpdate = true;
      route.count = 0;
      if (fold && !game.inRange) {
        const dx = game.tv.x - p.x,
          dz = game.tv.z - p.z;
        const dist = Math.hypot(dx, dz);
        for (let j = 0; j < route.instanceMatrix.count; j++) {
          const length = 1.64 + j * 1.66;
          if (length > dist - 2.5) break;
          const pulse = Math.pow(0.5 + 0.5 * Math.cos(length * 0.95 - fold.t * 5.5), 3);
          const path = fold.frame(p.x + (dx * length) / dist, p.z + (dz * length) / dist);
          star.position.set(0, 0.19 + 0.17 * pulse, 0);
          star.rotation.set(0, Math.atan2(dx, dz), 0);
          star.scale.set(0.105 + pulse * 0.065, 0.14 + pulse * 0.16, 0.281);
          star.updateMatrix();
          route.setMatrixAt(route.count++, star.matrix.premultiply(path));
        }
        route.instanceMatrix.needsUpdate = true;
      }
      renderer.setRenderTarget(target);
      renderer.render(world, camera);
      renderer.setRenderTarget(null);
      u.t.value = t;
      u.warp.value = intensity;
      u.cut.value = cut;
      renderer.render(post, lens);
      direction.set(game.tv.x, 3.5, game.tv.z).applyMatrix4(tvBase.matrix).project(camera);
      return direction;
    };
  }
  return {
    build,
    dispose() {
      observer.disconnect();
      dispose(world);
      dispose(post);
      target.dispose();
      renderer.dispose();
    },
  };
}
